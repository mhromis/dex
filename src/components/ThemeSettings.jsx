// =============================================================================
// THEME SETTINGS
// =============================================================================
// Modal for tweaking the active brand kit. Two modes:
//
//   SIMPLE (default) — primary color, accent color, company name, logo. This is
//   the only customization most users need. The active kit handles everything
//   else.
//
//   ADVANCED — exposes the full 12-color theme editor for power users. Hidden
//   behind a button labeled "Advanced" so it doesn't overwhelm the typical user.
//
// To switch the underlying kit, use the kit picker (header button), not this
// modal.
// =============================================================================

import React, { useState } from 'react'
import { BRAND_KITS } from '../lib/brandKits.js'

const ALL_COLOR_FIELDS = [
  { key: 'primaryColor', label: 'Primary' },
  { key: 'primaryDeep', label: 'Primary Deep' },
  { key: 'primaryLight', label: 'Primary Light' },
  { key: 'accentColor', label: 'Accent' },
  { key: 'accentHover', label: 'Accent Hover' },
  { key: 'successColor', label: 'Success' },
  { key: 'warningColor', label: 'Warning' },
  { key: 'dangerColor', label: 'Danger' },
  { key: 'paperColor', label: 'Paper' },
  { key: 'inkColor', label: 'Ink' },
  { key: 'mutedColor', label: 'Muted' },
  { key: 'borderColor', label: 'Border' },
]

export function ThemeSettings({ theme, onThemeChange, onClose }) {
  const [showAdvanced, setShowAdvanced] = useState(false)
  const activeKit = BRAND_KITS[theme.kitId]

  const updateField = (key, value) => {
    onThemeChange({ ...theme, [key]: value })
  }

  const resetToKit = () => {
    if (!activeKit) return
    if (!confirm('Reset all colors and fonts to the kit defaults?')) return
    onThemeChange({
      ...theme,
      ...activeKit.preset,
    })
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <span className="modal-title">Customize</span>
          <button className="btn btn-ghost" onClick={onClose}>Close</button>
        </div>

        {activeKit && (
          <div className="kit-indicator">
            <div className="field-label">Active Kit</div>
            <div className="kit-indicator-row">
              <div>
                <div className="kit-indicator-name">{activeKit.label}</div>
                <div className="kit-indicator-sub">{activeKit.tagline}</div>
              </div>
              <button className="btn btn-ghost" onClick={resetToKit}>Reset to kit</button>
            </div>
          </div>
        )}

        <div className="theme-field" style={{ marginTop: 20, marginBottom: 16 }}>
          <div className="field-label">Company Name</div>
          <input
            type="text"
            className="field-input"
            value={theme.companyName || ''}
            onChange={(e) => updateField('companyName', e.target.value)}
          />
        </div>

        <div className="theme-grid" style={{ marginBottom: 20 }}>
          <div className="theme-field">
            <div className="field-label">Primary Color</div>
            <div className="color-input">
              <input
                type="color"
                value={theme.primaryColor}
                onChange={(e) => updateField('primaryColor', e.target.value)}
              />
              <input
                type="text"
                value={theme.primaryColor}
                onChange={(e) => updateField('primaryColor', e.target.value)}
              />
            </div>
          </div>
          <div className="theme-field">
            <div className="field-label">Accent Color</div>
            <div className="color-input">
              <input
                type="color"
                value={theme.accentColor}
                onChange={(e) => updateField('accentColor', e.target.value)}
              />
              <input
                type="text"
                value={theme.accentColor}
                onChange={(e) => updateField('accentColor', e.target.value)}
              />
            </div>
          </div>
        </div>

        <div className="advanced-section">
          <button
            className="btn btn-ghost advanced-toggle"
            onClick={() => setShowAdvanced(!showAdvanced)}
          >
            {showAdvanced ? '▼' : '▶'} Advanced — full theme editor
          </button>
          {showAdvanced && (
            <div className="advanced-body">
              <div className="advanced-warning">
                Editing these directly overrides the kit's defaults. Use "Reset to kit" above to revert.
              </div>
              <div className="theme-grid">
                {ALL_COLOR_FIELDS.map((field) => (
                  <div key={field.key} className="theme-field">
                    <div className="field-label">{field.label}</div>
                    <div className="color-input">
                      <input
                        type="color"
                        value={theme[field.key]}
                        onChange={(e) => updateField(field.key, e.target.value)}
                      />
                      <input
                        type="text"
                        value={theme[field.key]}
                        onChange={(e) => updateField(field.key, e.target.value)}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
