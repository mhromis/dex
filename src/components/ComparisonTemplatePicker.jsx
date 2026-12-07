// =============================================================================
// COMPARISON TEMPLATE PICKER
// =============================================================================
// Modal shown when the user clicks "+ Comparison slide" in the SlideManager.
// Displays the 6 starter templates from dataModel.js. Picking one creates a
// new slide with that template's placeholder content and closes the modal.
//
// Templates are listed in COMPARISON_TEMPLATE_ORDER (defined in dataModel.js)
// so display order is stable and intentional. Each template shows:
//   - A small structural preview (column blocks visualizing the layout)
//   - Template name
//   - One-line description
//   - Mode badge (Static or Drill-through)
// =============================================================================

import React from 'react'
import { COMPARISON_TEMPLATES, COMPARISON_TEMPLATE_ORDER } from '../lib/dataModel.js'

// Tiny visual preview of a template's column structure. Renders N rectangles
// at the right ratios so the user can see "this template is 3 columns 1:1:2"
// at a glance without needing to read the description.
function TemplatePreview({ template }) {
  // Parse the columnRatios string ('1:1:1', '2:1:1', etc.) into flex values.
  // Look up a sample slide from the factory to get the actual ratios — but
  // building one is cheap and gives us the source of truth.
  const sample = template.factory()
  const ratios = sample.layout.columnRatios.split(':').map(Number)
  const isDrill = template.mode === 'drillthrough'

  return (
    <div className="cmp-template-preview">
      {ratios.map((ratio, i) => {
        const isDrillTarget = isDrill && i === ratios.length - 1
        return (
          <div
            key={i}
            className={`cmp-template-preview-col ${isDrillTarget ? 'cmp-template-preview-target' : ''}`}
            style={{ flex: ratio }}
          >
            <div className="cmp-template-preview-line cmp-template-preview-line-header" />
            <div className="cmp-template-preview-line" />
            <div className="cmp-template-preview-line" />
            <div className="cmp-template-preview-line cmp-template-preview-line-short" />
          </div>
        )
      })}
    </div>
  )
}

export function ComparisonTemplatePicker({ onPick, onClose }) {
  const handlePick = (templateId) => {
    const template = COMPARISON_TEMPLATES[templateId]
    if (!template) return
    onPick(template.factory())
    onClose()
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="kit-picker-modal" onClick={(e) => e.stopPropagation()}>
        <div className="kit-picker-header">
          <div>
            <div className="kit-picker-title">Pick a comparison template</div>
            <div className="kit-picker-sub">
              Comparison slides display structured parallel content across 2-3 columns.
              Each template comes with placeholder text in brackets — fill in your own.
            </div>
          </div>
          <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
        </div>

        <div className="cmp-template-grid">
          {COMPARISON_TEMPLATE_ORDER.map((templateId) => {
            const template = COMPARISON_TEMPLATES[templateId]
            const isDrill = template.mode === 'drillthrough'
            return (
              <div
                key={templateId}
                className="cmp-template-card"
                onClick={() => handlePick(templateId)}
              >
                <TemplatePreview template={template} />
                <div className="cmp-template-meta">
                  <div className="cmp-template-name">
                    {template.label}
                    {isDrill && <span className="cmp-template-mode-badge">Drill-through</span>}
                  </div>
                  <div className="cmp-template-desc">{template.description}</div>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
