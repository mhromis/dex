// =============================================================================
// DEMO EDITOR
// =============================================================================
// The widget editor. Renders differently depending on the active provider:
//   - Manual paste: shows the prompt to copy, a textarea to paste the response
//   - API (future): shows just the prompt input + Generate button
//
// After a widget exists, also renders a QuickEdit panel for inline editing
// of values, labels, and text without going through Claude.
//
// Refinements automatically embed the current widget code (with any manual
// edits) so Claude sees the latest state and preserves user changes.
// =============================================================================

import React, { useState } from 'react'
import { provider } from '../lib/useProvider.js'
import { buildSystemPrompt } from '../lib/promptBuilder.js'
import { CATEGORY_GUIDES } from '../lib/constraintFramework.js'
import { PROVIDER_MODES } from '../providers/providerInterface.js'
import { QuickEdit } from './QuickEdit.jsx'

export function DemoEditor({ slide, demoZone, theme, onDemoZoneChange }) {
  const [pendingState, setPendingState] = useState(null)
  const [pasteResponse, setPasteResponse] = useState('')
  const [showCode, setShowCode] = useState(false)
  const [copied, setCopied] = useState(false)

  const updateField = (key, value) => {
    onDemoZoneChange({ ...demoZone, [key]: value })
  }

  // Handle widget code updates from QuickEdit
  const handleWidgetEdit = (newWidgetHtml) => {
    onDemoZoneChange({ ...demoZone, widgetHtml: newWidgetHtml })
  }

  // Generate or refine. Refinements include the current widget code so
  // manual edits made via QuickEdit are preserved.
  const handleGenerate = async () => {
    if (!demoZone.prompt?.trim()) {
      alert('Enter a description of the widget you want to build.')
      return
    }

    const systemPrompt = buildSystemPrompt({
      category: demoZone.widgetCategory,
      theme,
      slide,
    })

    // If a widget already exists, this is a refinement — pass the current
    // widget HTML so Claude sees the latest state (including manual edits).
    const currentWidget = demoZone.widgetHtml || null

    if (provider.mode === PROVIDER_MODES.MANUAL) {
      const result = await provider.generate({
        systemPrompt,
        userMessage: demoZone.prompt,
        conversationHistory: demoZone.conversationHistory || [],
        currentWidget,
      })
      setPendingState(result)
      setPasteResponse('')
    } else {
      try {
        const result = await provider.generate({
          systemPrompt,
          userMessage: demoZone.prompt,
          conversationHistory: demoZone.conversationHistory || [],
          currentWidget,
        })
        onDemoZoneChange({
          ...demoZone,
          widgetHtml: result.widgetHtml,
          conversationHistory: result.conversationHistory,
          prompt: '', // clear prompt after successful generation
        })
      } catch (err) {
        alert('API generation failed: ' + err.message)
      }
    }
  }

  const handleSubmitPaste = () => {
    if (!pasteResponse.trim()) {
      alert('Paste the response from Claude before submitting.')
      return
    }
    if (provider.mode !== PROVIDER_MODES.MANUAL) return

    const result = provider.submitResponse({
      rawResponse: pasteResponse,
      pendingUserMessage: pendingState.pendingUserMessage,
      conversationHistory: pendingState.conversationHistory,
      pendingCurrentWidget: pendingState.pendingCurrentWidget,
    })

    onDemoZoneChange({
      ...demoZone,
      widgetHtml: result.widgetHtml,
      conversationHistory: result.conversationHistory,
      prompt: '', // clear prompt after successful paste
    })

    setPendingState(null)
    setPasteResponse('')
  }

  const handleCancelPaste = () => {
    setPendingState(null)
    setPasteResponse('')
  }

  const handleCopyPrompt = async () => {
    if (!pendingState?.fullPrompt) return
    try {
      await navigator.clipboard.writeText(pendingState.fullPrompt)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch (err) {
      alert('Could not copy. Select the text and copy manually.')
    }
  }

  const handleClearWidget = () => {
    if (!confirm('Clear the current widget? This also clears refinement history.')) return
    onDemoZoneChange({
      ...demoZone,
      widgetHtml: null,
      conversationHistory: [],
    })
  }

  const isRefinement = !!demoZone.widgetHtml

  return (
    <div className="demo-editor">
      <div>
        <div className="field-label">Demo Label</div>
        <input
          type="text"
          className="field-input"
          value={demoZone.demoLabel || ''}
          onChange={(e) => updateField('demoLabel', e.target.value)}
          placeholder="Live Demo · Match Engine"
        />
      </div>

      <div>
        <div className="field-label">App URL (shown in browser chrome)</div>
        <input
          type="text"
          className="field-input"
          value={demoZone.appUrl || ''}
          onChange={(e) => updateField('appUrl', e.target.value)}
          placeholder="cash-engine.app.io / matching"
        />
      </div>

      <div>
        <div className="field-label">Widget Category</div>
        <select
          className="field-select"
          value={demoZone.widgetCategory || ''}
          onChange={(e) => updateField('widgetCategory', e.target.value || null)}
        >
          <option value="">— Auto-detect from description —</option>
          {Object.entries(CATEGORY_GUIDES).map(([key, guide]) => (
            <option key={key} value={key}>{guide.label}</option>
          ))}
        </select>
      </div>

      <div>
        <div className="field-label">
          {isRefinement ? 'Refinement Request' : 'Describe the Widget'}
        </div>
        <textarea
          className="field-textarea"
          value={demoZone.prompt || ''}
          onChange={(e) => updateField('prompt', e.target.value)}
          placeholder={
            isRefinement
              ? 'Describe a change to the existing widget. Manual edits are preserved automatically.'
              : 'Describe what the widget should do, what data it shows, and how the user interacts with it.'
          }
        />
      </div>

      {!pendingState && (
        <div className="demo-actions">
          <button className="btn btn-primary" onClick={handleGenerate}>
            {isRefinement ? 'Refine Widget' : 'Generate Widget'}
          </button>
          {demoZone.widgetHtml && (
            <button className="btn btn-danger" onClick={handleClearWidget}>
              Clear
            </button>
          )}
        </div>
      )}

      {pendingState && provider.mode === PROVIDER_MODES.MANUAL && (
        <div className="paste-flow">
          <div className="paste-flow-step">
            <div className="paste-flow-step-title">
              <span className="paste-flow-step-num">1</span>
              Copy this prompt
            </div>
            <div className="paste-flow-step-body">
              <div className="prompt-box">{pendingState.fullPrompt}</div>
              <button
                className={`copy-btn ${copied ? 'copied' : ''}`}
                onClick={handleCopyPrompt}
              >
                {copied ? '✓ Copied' : 'Copy to clipboard'}
              </button>
            </div>
          </div>

          <div className="paste-flow-step">
            <div className="paste-flow-step-title">
              <span className="paste-flow-step-num">2</span>
              Paste it into Claude.ai and copy the response
            </div>
            <div className="paste-flow-step-body" style={{ fontSize: 11, color: 'var(--ed-text-dim)' }}>
              Open <a href="https://claude.ai" target="_blank" rel="noreferrer" style={{ color: 'var(--ed-accent)' }}>claude.ai</a> in
              a new tab, paste the prompt, wait for the response, then copy the entire response.
            </div>
          </div>

          <div className="paste-flow-step">
            <div className="paste-flow-step-title">
              <span className="paste-flow-step-num">3</span>
              Paste the response here
            </div>
            <div className="paste-flow-step-body">
              <textarea
                className="field-textarea"
                style={{ minHeight: 120 }}
                value={pasteResponse}
                onChange={(e) => setPasteResponse(e.target.value)}
                placeholder="Paste Claude's full response here. Code fences will be stripped automatically."
              />
              <div className="demo-actions" style={{ marginTop: 8 }}>
                <button className="btn btn-primary" onClick={handleSubmitPaste}>
                  Use this widget
                </button>
                <button className="btn btn-ghost" onClick={handleCancelPaste}>
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Quick Edit panel — appears once a widget exists */}
      {demoZone.widgetHtml && !pendingState && (
        <QuickEdit
          widgetHtml={demoZone.widgetHtml}
          onWidgetChange={handleWidgetEdit}
        />
      )}

      {/* Raw code preview (existing feature, still useful for power users) */}
      {demoZone.widgetHtml && !pendingState && (
        <div>
          <div className="code-preview-header">
            <div className="field-label" style={{ marginBottom: 0 }}>
              Raw Widget Code
              {isRefinement && demoZone.conversationHistory?.length > 0 && (
                <span style={{ marginLeft: 8, color: 'var(--ed-text-faint)', textTransform: 'none', letterSpacing: 0 }}>
                  ({Math.floor(demoZone.conversationHistory.length / 2)} turn{demoZone.conversationHistory.length / 2 !== 1 ? 's' : ''})
                </span>
              )}
            </div>
            <button className="code-preview-toggle" onClick={() => setShowCode(!showCode)}>
              {showCode ? 'Hide' : 'Show'}
            </button>
          </div>
          {showCode && (
            <div className="code-preview">{demoZone.widgetHtml}</div>
          )}
        </div>
      )}
    </div>
  )
}
