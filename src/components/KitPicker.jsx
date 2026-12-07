// =============================================================================
// KIT PICKER
// =============================================================================
// Modal for picking a brand kit. Shown:
//   - Automatically on first launch when theme.kitId is null (forceful)
//   - Manually when the user clicks "Change kit" in the header (dismissible)
//
// The picker shows each kit as a card with a thumbnail preview, label, and
// tagline. Picking a kit calls onPickKit with the kit id; the parent applies
// it via applyKit() from brandKits.js.
// =============================================================================

import React from 'react'
import { BRAND_KITS, KIT_ORDER } from '../lib/brandKits.js'

// Each kit needs a thumbnail. Rather than ship image files, we render a
// miniature CSS preview that conveys the kit's personality. Same approach
// as the brand-kits-preview.html artifact, just smaller.
function KitThumbnail({ kitId }) {
  // We render a tiny inline preview using each kit's signature elements.
  // It's a simplified version of the slide so the picker can show
  // distinct personalities at a glance.
  return (
    <div className={`kit-thumb kit-thumb-${kitId}`}>
      <div className="kit-thumb-eyebrow">Section</div>
      <div className="kit-thumb-title">Headline</div>
      <div className="kit-thumb-rule"></div>
      <div className="kit-thumb-stats">
        <div className="kit-thumb-stat">00%</div>
        <div className="kit-thumb-stat">0×</div>
      </div>
    </div>
  )
}

export function KitPicker({ currentKitId, onPickKit, onClose, blocking }) {
  const handlePick = (kitId) => {
    onPickKit(kitId)
    if (onClose) onClose()
  }

  return (
    <div className={`modal-backdrop ${blocking ? 'blocking' : ''}`} onClick={blocking ? undefined : onClose}>
      <div className="kit-picker-modal" onClick={(e) => e.stopPropagation()}>
        <div className="kit-picker-header">
          <div>
            <div className="kit-picker-title">Pick a brand kit</div>
            <div className="kit-picker-sub">
              {blocking
                ? 'Choose a starting style for your deliverable. You can customize colors and switch kits later.'
                : 'Switching kits will overwrite your current colors and fonts. Block content stays the same.'}
            </div>
          </div>
          {!blocking && (
            <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
          )}
        </div>

        <div className="kit-grid">
          {KIT_ORDER.map((kitId) => {
            const kit = BRAND_KITS[kitId]
            const isActive = currentKitId === kitId
            return (
              <div
                key={kitId}
                className={`kit-card ${isActive ? 'active' : ''}`}
                onClick={() => handlePick(kitId)}
              >
                <KitThumbnail kitId={kitId} />
                <div className="kit-card-meta">
                  <div className="kit-card-name">{kit.label}</div>
                  <div className="kit-card-tagline">{kit.tagline}</div>
                  <div className="kit-card-desc">{kit.description}</div>
                </div>
                {isActive && <div className="kit-card-badge">Current</div>}
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
