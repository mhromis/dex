// =============================================================================
// QUICK EDIT (TAG-AWARE)
// =============================================================================
// Renders the parsed widget as editable UI. Each section is rendered using a
// category-specific renderer based on its type:
//
//   header     → form with title field prominent
//   kpis       → grid of edit cards
//   table      → real editable table with rows and add/remove
//   filter     → tab bar at top of state-indexed sections (not editable inline)
//   stateIndexed → nested under filter tabs, switches with active state
//   chartData  → compact data-entry table for series values
//   labels     → collapsed form for UI strings
//   list       → vertical editable list
//   generic    → fallback flat-fields form
//
// All edits go through the path-based patcher. Each input knows its own path
// into the EDITABLE object, so updates are precise even for deeply nested
// state-indexed data.
//
// Tabs in QuickEdit are INDEPENDENT from tabs in the live preview — the
// user mentally tracks which state they're editing. Simpler than bridging
// the iframe, and gives the user explicit control.
// =============================================================================

import React, { useState, useEffect, useRef } from 'react'
import { parseWidget } from '../lib/widgetParser.js'
import { patchSingle, addArrayItem, removeArrayItem } from '../lib/widgetPatcher.js'

const DEBOUNCE_MS = 300

// =============================================================================
// MAIN COMPONENT
// =============================================================================

export function QuickEdit({ widgetHtml, onWidgetChange }) {
  const [expanded, setExpanded] = useState(false)
  const [parsed, setParsed] = useState({ mode: 'none', sections: [], filter: null })
  const [activeFilterKey, setActiveFilterKeyRaw] = useState(null)
  const activeFilterKeyRef = useRef(null)
  const setActiveFilterKey = (key) => {
    activeFilterKeyRef.current = key
    setActiveFilterKeyRaw(key)
  }
  const [labelsExpanded, setLabelsExpanded] = useState(false)
  const debounceRef = useRef(null)
  const localStateRef = useRef({}) // tracks pending edits between debounces

  // Re-parse whenever the widget HTML changes externally.
  //
  // IMPORTANT: this effect runs after EVERY edit. We must NOT reset
  // activeFilterKey if the user has already chosen a valid one. We read the
  // current key from a REF (not React state) to avoid a race where the user
  // clicks a tab and immediately starts typing — React hasn't flushed the
  // tab-click setState yet, so reading from state would see stale data and
  // overwrite the user's tab choice with the previous tab.
  useEffect(() => {
    const result = parseWidget(widgetHtml)
    setParsed(result)

    if (result.filter) {
      const current = activeFilterKeyRef.current
      const stillValid = current && result.filter.items.some((i) => i.key === current)
      if (!stillValid) {
        const fallback = result.filter.defaultKey || result.filter.items[0]?.key || null
        setActiveFilterKey(fallback)
      }
      // If stillValid, do nothing — leave the user's choice alone.
    } else {
      setActiveFilterKey(null)
    }
    // Note: we deliberately do NOT clear localStateRef here. The debounce
    // timer (in applyEdit) clears it after each batch is applied.
  }, [widgetHtml])

  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current)
    }
  }, [])

  // Debounced edit application. Each call replaces any pending edit for the
  // same path so rapid keystrokes don't queue up.
  const applyEdit = (path, value) => {
    const pathKey = path.join('.')
    localStateRef.current[pathKey] = { path, value }

    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => {
      // Apply all pending edits in one shot
      let next = widgetHtml
      for (const edit of Object.values(localStateRef.current)) {
        next = patchSingle(next, parseWidget(next), edit.path, edit.value)
      }
      localStateRef.current = {}
      if (next !== widgetHtml) {
        onWidgetChange(next)
      }
    }, DEBOUNCE_MS)
  }

  // Structural edits (add/remove items) bypass the debounce since they
  // change the document shape — we want them to commit immediately.
  const handleAddItem = (sectionPath, templateItem) => {
    const next = addArrayItem(widgetHtml, parsed, sectionPath, templateItem)
    if (next !== widgetHtml) onWidgetChange(next)
  }

  const handleRemoveItem = (sectionPath, index) => {
    const next = removeArrayItem(widgetHtml, parsed, sectionPath, index)
    if (next !== widgetHtml) onWidgetChange(next)
  }

  // ----- Render ------------------------------------------------------------

  if (!widgetHtml) return null

  const hasContent = parsed.sections.length > 0

  const badgeText = parsed.mode === 'tagged' ? 'Tagged'
    : parsed.mode === 'mixed' ? 'Partially Tagged'
    : parsed.mode === 'heuristic' ? 'Auto-detected'
    : 'Not editable'
  const badgeClass = parsed.mode === 'tagged' ? 'badge-good'
    : parsed.mode === 'mixed' ? 'badge-good'
    : parsed.mode === 'heuristic' ? 'badge-warn'
    : 'badge-faint'

  // Split sections: filter goes to top, stateIndexed goes inside filter tabs,
  // labels go to collapsible bottom, everything else goes in the middle.
  const sharedSections = parsed.sections.filter(
    (s) => s.type !== 'filter' && s.type !== 'stateIndexed' && s.type !== 'labels'
  )
  const stateIndexedSections = parsed.sections.filter((s) => s.type === 'stateIndexed')
  const labelsSections = parsed.sections.filter((s) => s.type === 'labels')

  return (
    <div className="quick-edit">
      <button className="quick-edit-toggle" onClick={() => setExpanded(!expanded)}>
        <span>{expanded ? '▼' : '▶'} Quick Edit</span>
        <span className={`quick-edit-badge ${badgeClass}`}>{badgeText}</span>
      </button>

      {expanded && (
        <div className="quick-edit-body">
          {!hasContent && (
            <div className="quick-edit-empty">
              This widget doesn't expose editable fields. Use the refinement field above to ask Claude to change values, or regenerate the widget for full edit support.
            </div>
          )}

          {parsed.mode === 'heuristic' && hasContent && (
            <div className="quick-edit-warning">
              Auto-detected fields. Some values may not be editable. Regenerate this widget for full quick-edit support.
            </div>
          )}

          {/* Shared sections (header, tables, kpis without state, charts without state, etc.) */}
          {sharedSections.map((section) => (
            <SectionRenderer
              key={section.key}
              section={section}
              path={[section.key]}
              onEdit={applyEdit}
              onAddItem={handleAddItem}
              onRemoveItem={handleRemoveItem}
            />
          ))}

          {/* Filter + state-indexed sections */}
          {parsed.filter && stateIndexedSections.length > 0 && (
            <div className="quick-edit-filter-group">
              <FilterTabBar
                filter={parsed.filter}
                activeKey={activeFilterKey}
                onChange={setActiveFilterKey}
              />
              <div className="quick-edit-filter-body">
                {stateIndexedSections.map((section) => {
                  const stateSection = section.states?.[activeFilterKey]
                  if (!stateSection) return null
                  return (
                    <div key={section.key} className="quick-edit-state-section">
                      <div className="quick-edit-section-label">
                        {section.label}
                        <span className="quick-edit-state-tag">
                          {parsed.filter.items.find((i) => i.key === activeFilterKey)?.label}
                        </span>
                      </div>
                      <SectionRenderer
                        section={stateSection}
                        path={[section.key, 'states', activeFilterKey]}
                        onEdit={applyEdit}
                        onAddItem={handleAddItem}
                        onRemoveItem={handleRemoveItem}
                        skipLabel
                      />
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {/* State-indexed sections without a matching filter (heuristic edge case) */}
          {!parsed.filter && stateIndexedSections.map((section) => (
            <div key={section.key} className="quick-edit-section">
              <div className="quick-edit-section-label">{section.label}</div>
              <div className="quick-edit-warning">
                State-indexed data without a matching filter. Editing each state individually.
              </div>
              {Object.entries(section.states).map(([stateKey, stateSection]) => (
                <div key={stateKey} className="quick-edit-state-section">
                  <div className="quick-edit-state-tag-standalone">{stateKey}</div>
                  <SectionRenderer
                    section={stateSection}
                    path={[section.key, 'states', stateKey]}
                    onEdit={applyEdit}
                    onAddItem={handleAddItem}
                    onRemoveItem={handleRemoveItem}
                    skipLabel
                  />
                </div>
              ))}
            </div>
          ))}

          {/* Labels sections (collapsed by default) */}
          {labelsSections.length > 0 && (
            <div className="quick-edit-labels-group">
              <button
                className="quick-edit-labels-toggle"
                onClick={() => setLabelsExpanded(!labelsExpanded)}
              >
                {labelsExpanded ? '▼' : '▶'} UI Labels &amp; Text
              </button>
              {labelsExpanded && labelsSections.map((section) => (
                <SectionRenderer
                  key={section.key}
                  section={section}
                  path={[section.key]}
                  onEdit={applyEdit}
                  onAddItem={handleAddItem}
                  onRemoveItem={handleRemoveItem}
                  skipLabel
                />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

// =============================================================================
// FILTER TAB BAR
// =============================================================================

function FilterTabBar({ filter, activeKey, onChange }) {
  return (
    <div className="quick-edit-filter-tabs">
      <div className="quick-edit-filter-label">{filter.label} · viewing</div>
      <div className="quick-edit-filter-tab-row">
        {filter.items.map((item) => (
          <button
            key={item.key}
            className={`quick-edit-filter-tab ${activeKey === item.key ? 'active' : ''}`}
            onClick={() => onChange(item.key)}
          >
            {item.label}
          </button>
        ))}
      </div>
    </div>
  )
}

// =============================================================================
// SECTION DISPATCHER
// =============================================================================
// Picks the right renderer based on the section's type.
//
// PATH HANDLING: when a section was synthesized by the parser from bare-array
// state data (parser wrapped a [] into {items:[]} for builder convenience),
// the synthetic wrapper key DOES NOT exist in the underlying EDITABLE object.
// Renderers must skip the wrapper when constructing edit paths. The
// `section._wasWrapped` flag indicates this case; we forward it to renderers
// as `skipWrapper` so they can build the right path.

// Helper: build a path by inserting a wrapper key only if needed.
// pathTo(['a','b'], 'items', false, 3, 'value') -> ['a','b','items',3,'value']
// pathTo(['a','b'], 'items', true,  3, 'value') -> ['a','b',3,'value']
function pathTo(basePath, wrapperKey, skipWrapper, ...rest) {
  return skipWrapper
    ? [...basePath, ...rest]
    : [...basePath, wrapperKey, ...rest]
}

function SectionRenderer({ section, path, onEdit, onAddItem, onRemoveItem, skipLabel }) {
  if (!section) return null

  const renderer = {
    header: HeaderSection,
    kpis: KpisSection,
    table: TableSection,
    chartData: ChartDataSection,
    labels: LabelsSection,
    list: ListSection,
    generic: GenericSection,
  }[section.type] || GenericSection

  const skipWrapper = section._wasWrapped === true

  return (
    <div className="quick-edit-section">
      {!skipLabel && (
        <div className="quick-edit-section-label">{section.label}</div>
      )}
      {React.createElement(renderer, { section, path, onEdit, onAddItem, onRemoveItem, skipWrapper })}
    </div>
  )
}

// =============================================================================
// CATEGORY-SPECIFIC RENDERERS
// =============================================================================

function HeaderSection({ section, path, onEdit }) {
  return (
    <div className="quick-edit-fields">
      {section.fields.map((field) => (
        <div key={field.key} className="quick-edit-field">
          <div className="quick-edit-field-label">{field.label}</div>
          <FieldInput
            value={field.value}
            onChange={(v) => onEdit([...path, field.key], v)}
          />
        </div>
      ))}
    </div>
  )
}

function KpisSection({ section, path, onEdit, onAddItem, onRemoveItem, skipWrapper }) {
  return (
    <div>
      <div className="quick-edit-kpi-grid">
        {section.items.map((item, idx) => (
          <div key={idx} className="quick-edit-kpi-card">
            <div className="quick-edit-kpi-header">
              <span className="quick-edit-kpi-num">KPI {String(idx + 1).padStart(2, '0')}</span>
              {section.items.length > 1 && (
                <button
                  className="quick-edit-remove-btn"
                  onClick={() => onRemoveItem(pathTo(path, 'items', skipWrapper), idx)}
                  title="Remove KPI"
                >×</button>
              )}
            </div>
            <div className="quick-edit-field">
              <div className="quick-edit-field-label">Label</div>
              <FieldInput
                value={item.label}
                onChange={(v) => onEdit(pathTo(path, 'items', skipWrapper, idx, 'label'), v)}
              />
            </div>
            <div className="quick-edit-field">
              <div className="quick-edit-field-label">Value</div>
              <FieldInput
                value={item.value}
                onChange={(v) => onEdit(pathTo(path, 'items', skipWrapper, idx, 'value'), v)}
                large
              />
            </div>
            {item.delta !== null && item.delta !== undefined && (
              <div className="quick-edit-field">
                <div className="quick-edit-field-label">Delta</div>
                <FieldInput
                  value={item.delta}
                  onChange={(v) => onEdit(pathTo(path, 'items', skipWrapper, idx, 'delta'), v)}
                />
              </div>
            )}
          </div>
        ))}
      </div>
      <button
        className="quick-edit-add-btn"
        onClick={() => {
          const template = section.items[section.items.length - 1] || {}
          const newItem = {
            label: 'New KPI',
            value: '0',
            ...(template.delta !== undefined && template.delta !== null ? { delta: '0%' } : {}),
          }
          onAddItem(pathTo(path, 'items', skipWrapper), newItem)
        }}
      >
        + Add KPI
      </button>
    </div>
  )
}

function TableSection({ section, path, onEdit, onAddItem, onRemoveItem, skipWrapper }) {
  if (section.fieldKeys.length === 0) {
    return <div className="quick-edit-empty">No rows in this table.</div>
  }
  return (
    <div>
      <div className="quick-edit-table-wrap">
        <table className="quick-edit-table">
          <thead>
            <tr>
              {section.columns.map((col, i) => (
                <th key={i}>{col}</th>
              ))}
              <th style={{ width: 24 }}></th>
            </tr>
          </thead>
          <tbody>
            {section.rows.map((row, rowIdx) => (
              <tr key={rowIdx}>
                {section.fieldKeys.map((fieldKey) => (
                  <td key={fieldKey}>
                    <FieldInput
                      value={row[fieldKey]}
                      onChange={(v) => onEdit(pathTo(path, 'rows', skipWrapper, rowIdx, fieldKey), v)}
                      compact
                    />
                  </td>
                ))}
                <td>
                  {section.rows.length > 1 && (
                    <button
                      className="quick-edit-remove-btn"
                      onClick={() => onRemoveItem(pathTo(path, 'rows', skipWrapper), rowIdx)}
                      title="Remove row"
                    >×</button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <button
        className="quick-edit-add-btn"
        onClick={() => {
          const template = section.rows[section.rows.length - 1] || {}
          const newRow = {}
          for (const k of section.fieldKeys) {
            const v = template[k]
            newRow[k] = typeof v === 'number' ? 0 : ''
          }
          onAddItem(pathTo(path, 'rows', skipWrapper), newRow)
        }}
      >
        + Add row
      </button>
    </div>
  )
}

function ChartDataSection({ section, path, onEdit, onAddItem, onRemoveItem }) {
  return (
    <div>
      <div className="quick-edit-field">
        <div className="quick-edit-field-label">Labels (x-axis)</div>
        <div className="quick-edit-chart-labels">
          {section.labels.map((label, i) => (
            <FieldInput
              key={i}
              value={label}
              onChange={(v) => onEdit([...path, 'labels', i], v)}
              compact
            />
          ))}
        </div>
      </div>
      {section.series.map((series, sIdx) => (
        <div key={sIdx} className="quick-edit-chart-series">
          <div className="quick-edit-field-label">{series.name}</div>
          <div className="quick-edit-chart-values">
            {series.values.map((v, vIdx) => (
              <FieldInput
                key={vIdx}
                value={v}
                onChange={(nv) => onEdit([...path, 'series', sIdx, 'values', vIdx], nv)}
                compact
              />
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

function LabelsSection({ section, path, onEdit }) {
  return (
    <div className="quick-edit-fields">
      {section.fields.map((field) => (
        <div key={field.key} className="quick-edit-field">
          <div className="quick-edit-field-label">{field.label}</div>
          <FieldInput
            value={field.value}
            onChange={(v) => onEdit([...path, field.key], v)}
          />
        </div>
      ))}
    </div>
  )
}

function ListSection({ section, path, onEdit, onAddItem, onRemoveItem, skipWrapper }) {
  return (
    <div>
      <div className="quick-edit-list">
        {section.items.map((item, idx) => (
          <div key={idx} className="quick-edit-list-item">
            <div className="quick-edit-list-num">{String(idx + 1).padStart(2, '0')}</div>
            <div className="quick-edit-list-fields">
              <FieldInput
                value={item.text}
                onChange={(v) => onEdit(pathTo(path, 'items', skipWrapper, idx, 'text'), v)}
              />
              {item.detail !== null && item.detail !== undefined && (
                <FieldInput
                  value={item.detail}
                  onChange={(v) => onEdit(pathTo(path, 'items', skipWrapper, idx, 'detail'), v)}
                  compact
                />
              )}
            </div>
            {section.items.length > 1 && (
              <button
                className="quick-edit-remove-btn"
                onClick={() => onRemoveItem(pathTo(path, 'items', skipWrapper), idx)}
                title="Remove item"
              >×</button>
            )}
          </div>
        ))}
      </div>
      <button
        className="quick-edit-add-btn"
        onClick={() => onAddItem(pathTo(path, 'items', skipWrapper), { text: 'New item' })}
      >
        + Add item
      </button>
    </div>
  )
}

function GenericSection({ section, path, onEdit }) {
  return (
    <div className="quick-edit-fields">
      {(section.fields || []).map((field) => (
        <div key={field.key} className="quick-edit-field">
          <div className="quick-edit-field-label">{field.label}</div>
          <FieldInput
            value={field.value}
            onChange={(v) => onEdit([...path, field.key], v)}
          />
        </div>
      ))}
    </div>
  )
}

// =============================================================================
// FIELD INPUT
// =============================================================================
// Single text input that handles strings and numbers. Numbers stay as numbers
// when the underlying value was a number, so the patcher serializes them
// correctly (no quotes).

function FieldInput({ value, onChange, large, compact }) {
  const isNumber = typeof value === 'number'
  const [local, setLocal] = useState(String(value ?? ''))

  useEffect(() => {
    setLocal(String(value ?? ''))
  }, [value])

  const handleChange = (e) => {
    const next = e.target.value
    setLocal(next)
    if (isNumber) {
      const parsed = parseFloat(next)
      if (!isNaN(parsed)) {
        onChange(parsed)
      } else if (next === '' || next === '-' || next === '.') {
        return
      }
    } else {
      onChange(next)
    }
  }

  const className = 'quick-edit-input' +
    (large ? ' quick-edit-input-large' : '') +
    (compact ? ' quick-edit-input-compact' : '')

  return (
    <input
      type="text"
      className={className}
      value={local}
      onChange={handleChange}
    />
  )
}
