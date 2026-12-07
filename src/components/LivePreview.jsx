// =============================================================================
// LIVE PREVIEW
// =============================================================================
// Renders the currently selected slide inside an iframe. Using an iframe
// gives us isolation: the AI-generated widget's CSS and JS can't leak into
// or break the editor UI. The iframe content is rebuilt whenever the slide
// or theme changes.
//
// We render JUST the current slide (not the whole deck) so the user always
// sees what they're editing without having to navigate.
//
// RUNTIME STATE PRESERVATION (postMessage protocol):
// When the user edits a value via Quick Edit, we rebuild the iframe with the
// new HTML — which would normally reset the widget's runtime state (which
// filter tab is active, etc.). To avoid that, we use a tiny postMessage
// handshake:
//
//   1. The widget posts STATE_CHANGED whenever its filter changes.
//   2. We listen and remember the latest state per slide.
//   3. After every iframe load, we post RESTORE_STATE with the remembered
//      key, and the widget restores itself to that state.
//
// Widgets generated AFTER this update include the protocol code automatically
// (the constraint framework requires it). Older widgets don't have it and
// will continue to snap back to the default — regenerate to fix.
// =============================================================================

import React, { useEffect, useRef } from 'react'
import { renderSlide } from '../lib/slideRenderer.js'
import { buildSlideStyles } from '../templates/slideTemplate.js'

// Persistent map of slide id → last known runtime state. Lives outside the
// component so it survives unmounts (switching slides and back) and is
// shared across all LivePreview instances. The values are whatever the
// widget posted in its STATE_CHANGED message.
const slideRuntimeState = new Map()

function buildFontsUrl() {
  return 'https://fonts.googleapis.com/css2?' +
    'family=Fraunces:opsz,wght@9..144,300;9..144,400;9..144,500;9..144,600&' +
    'family=Inter+Tight:wght@300;400;500;600;700&' +
    'family=JetBrains+Mono:wght@400;500;600&' +
    'family=Cormorant+Garamond:wght@300;400;500;600&' +
    'family=Inter:wght@300;400;500;600;700&' +
    'family=Source+Sans+3:wght@300;400;500;600;700&' +
    'family=Archivo:wght@400;500;600;700;800;900&' +
    'family=DM+Sans:wght@400;500;600;700&' +
    'display=swap'
}

function buildPreviewHtml(slide, theme) {
  const styles = buildSlideStyles(theme)
  const slideHtml = renderSlide(slide, 0, theme.kitId, 'preview')

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="${buildFontsUrl()}" rel="stylesheet">
  <style>
${styles}

/* Preview-specific overrides: fit slide to iframe */
html, body { background: var(--bg); }
.deck { position: static; padding: 16px; height: 100vh; }
.slide {
  position: relative;
  width: 100%;
  height: 100%;
  max-width: none;
  max-height: none;
  opacity: 1 !important;
  transform: none !important;
  pointer-events: auto !important;
}
  </style>
</head>
<body>
  <div class="deck">
    ${slideHtml}
  </div>
</body>
</html>`
}

export function LivePreview({ slide, theme }) {
  const iframeRef = useRef(null)
  const slideIdRef = useRef(slide?.id)

  // Keep slideIdRef in sync so the message listener (which captures it via
  // closure once) can read the latest value without re-binding.
  useEffect(() => {
    slideIdRef.current = slide?.id
  }, [slide?.id])

  // Global message listener for STATE_CHANGED events from widgets.
  // We attach once on mount and detach on unmount. The handler reads the
  // current slide id from the ref, so it always associates incoming state
  // with the correct slide.
  useEffect(() => {
    const handler = (e) => {
      if (!e.data || typeof e.data !== 'object') return
      if (e.data.type !== 'STATE_CHANGED') return
      const slideId = slideIdRef.current
      if (!slideId) return
      // Store the entire state payload (excluding the type field) so we
      // can restore multiple state values in the future if widgets need them.
      const { type, ...payload } = e.data
      const existing = slideRuntimeState.get(slideId) || {}
      slideRuntimeState.set(slideId, { ...existing, ...payload })
    }
    window.addEventListener('message', handler)
    return () => window.removeEventListener('message', handler)
  }, [])

  // Rebuild the iframe whenever slide or theme changes. After the new
  // content loads, post RESTORE_STATE so the widget can restore its
  // last-known runtime state (which filter tab was active, etc.).
  useEffect(() => {
    if (!iframeRef.current || !slide) return
    const iframe = iframeRef.current
    const html = buildPreviewHtml(slide, theme)

    const onLoad = () => {
      const restored = slideRuntimeState.get(slide.id)
      if (restored && iframe.contentWindow) {
        // Small delay to ensure widget IIFEs have finished initializing
        // their event listeners. Most widgets register the message handler
        // synchronously during the IIFE, so this is usually not needed,
        // but the delay protects against widgets that defer setup.
        setTimeout(() => {
          try {
            iframe.contentWindow.postMessage(
              { type: 'RESTORE_STATE', ...restored },
              '*'
            )
          } catch (err) {
            // Cross-origin or destroyed iframe — ignore silently
          }
        }, 0)
      }
    }

    iframe.addEventListener('load', onLoad)
    iframe.srcdoc = html

    return () => {
      iframe.removeEventListener('load', onLoad)
    }
  }, [slide, theme])

  return (
    <div className="preview-zone">
      <div className="preview-header">
        <span className="preview-label">Live Preview</span>
        <span className="preview-label" style={{ color: 'var(--ed-text-faint)' }}>
          {slide?.type || ''}
        </span>
      </div>
      <div className="preview-zone-iframe-wrap">
        <iframe
          ref={iframeRef}
          className="preview-iframe"
          title="Slide preview"
          sandbox="allow-scripts allow-same-origin"
        />
      </div>
    </div>
  )
}
