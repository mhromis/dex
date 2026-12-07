// =============================================================================
// HTML EXPORTER
// =============================================================================
// Takes a deliverable JSON object and produces a single standalone HTML file
// with everything inlined: styles, slides, widgets, navigation, fonts.
//
// The file works offline (except for Google Fonts which load on first open).
// Open it in any browser, navigate with arrow keys or the dot navigation,
// interact with the demo widgets — same experience as the live preview.
// =============================================================================

import { renderSlide } from '../lib/slideRenderer.js'
import { buildSlideStyles, DECK_NAV_SCRIPT } from './slideTemplate.js'

// Single Google Fonts URL covering every font used by every kit. Including
// them all up front means kit switches don't cause a font flash.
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

export function exportDeliverable(deliverable) {
  const { theme, slides, title } = deliverable

  const slideStyles = buildSlideStyles(theme)
  const slidesHtml = slides.map((s, i) => renderSlide(s, i, theme.kitId, 'export')).join('\n')

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(title)}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="${buildFontsUrl()}" rel="stylesheet">
  <style>
${slideStyles}
  </style>
</head>
<body>
  <div class="deck">
${slidesHtml}
  </div>

  <div class="nav">
    <button class="nav-btn" onclick="prev()" aria-label="Previous">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M15 18l-6-6 6-6"/></svg>
    </button>
    <div class="nav-dots" id="navDots"></div>
    <button class="nav-btn" onclick="next()" aria-label="Next">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 18l6-6-6-6"/></svg>
    </button>
  </div>

  <script>
${DECK_NAV_SCRIPT}
  </script>
</body>
</html>`
}

function escapeHtml(str) {
  if (str == null) return ''
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;')
}

// Trigger download of the exported HTML.
export function downloadDeliverable(deliverable) {
  const html = exportDeliverable(deliverable)
  const blob = new Blob([html], { type: 'text/html' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  const safeTitle = (deliverable.title || 'deliverable')
    .replace(/[^a-z0-9-_]/gi, '-')
    .toLowerCase()
  a.download = `${safeTitle}.html`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

// Save the deliverable JSON itself (for reload-later workflow).
export function downloadJson(deliverable) {
  const json = JSON.stringify(deliverable, null, 2)
  const blob = new Blob([json], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  const safeTitle = (deliverable.title || 'deliverable')
    .replace(/[^a-z0-9-_]/gi, '-')
    .toLowerCase()
  a.download = `${safeTitle}.json`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}
