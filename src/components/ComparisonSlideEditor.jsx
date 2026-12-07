// =============================================================================
// COMPARISON SLIDE EDITOR
// =============================================================================
// The editor for comparison slides. Renders N column editors side by side
// (matching the slide's columnRatios so the editor visually mirrors the
// preview), each with controls for header, body, and footer.
//
// SCOPE: Mode A (static) only. Mode B drill-through detail editing is
// Checkpoint 4. For Mode B columns we still render the bullets normally
// but ignore the `detail` payload and don't show clickable affordance in
// the editor — that's all the live preview's job for now.
//
// Column count is fixed at slide creation. No add/delete column buttons.
// Each column body must always have at least one item; the last × disables.
// New bullets soft-capped at 6 to prevent visual overflow.
// =============================================================================

import React, { useState } from 'react'
import {
  newBulletItem,
  newComparisonFooter,
  newDrillDetail,
} from '../lib/dataModel.js'

const SUB_BULLET_CAP = 4

// ----- Helpers ---------------------------------------------------------------

// Immutably update a single column inside the slide.columns array.
function updateColumnAt(slide, idx, updates) {
  return {
    ...slide,
    columns: slide.columns.map((col, i) =>
      i === idx ? { ...col, ...updates } : col
    ),
  }
}

// ----- Header editor ---------------------------------------------------------

function HeaderEditor({ header, onChange }) {
  return (
    <div className="cmp-edit-section">
      <div className="cmp-edit-label">Header</div>
      <input
        type="text"
        className="cmp-edit-input"
        value={header.eyebrow ?? ''}
        onChange={(e) => onChange({ ...header, eyebrow: e.target.value || null })}
        placeholder="Eyebrow (e.g. Phase 1)"
      />
      <input
        type="text"
        className="cmp-edit-input cmp-edit-input-title"
        value={header.title ?? ''}
        onChange={(e) => onChange({ ...header, title: e.target.value || null })}
        placeholder="Column title"
      />
      <input
        type="text"
        className="cmp-edit-input"
        value={header.lede ?? ''}
        onChange={(e) => onChange({ ...header, lede: e.target.value || null })}
        placeholder="Lede — short subtitle (optional)"
      />
    </div>
  )
}

// ----- Detail editor (Mode B drill-through payload) -------------------------

function DetailEditor({ detail, onChange }) {
  const updateField = (field, value) => {
    onChange({ ...detail, [field]: value })
  }
  const updateSubBullet = (idx, text) => {
    const next = detail.subBullets.map((s, i) => (i === idx ? text : s))
    onChange({ ...detail, subBullets: next })
  }
  const removeSubBullet = (idx) => {
    onChange({
      ...detail,
      subBullets: detail.subBullets.filter((_, i) => i !== idx),
    })
  }
  const moveSubBullet = (idx, dir) => {
    const newIdx = idx + dir
    if (newIdx < 0 || newIdx >= detail.subBullets.length) return
    const next = [...detail.subBullets]
    const [item] = next.splice(idx, 1)
    next.splice(newIdx, 0, item)
    onChange({ ...detail, subBullets: next })
  }
  const addSubBullet = () => {
    if (detail.subBullets.length >= SUB_BULLET_CAP) return
    onChange({ ...detail, subBullets: [...detail.subBullets, 'New point'] })
  }

  return (
    <div className="cmp-edit-detail">
      <div className="cmp-edit-detail-field">
        <div className="cmp-edit-label">Detail title</div>
        <input
          type="text"
          className="cmp-edit-input"
          value={detail.title ?? ''}
          onChange={(e) => updateField('title', e.target.value)}
          placeholder="Short title"
        />
      </div>
      <div className="cmp-edit-detail-field">
        <div className="cmp-edit-label">Detail body</div>
        <textarea
          className="cmp-edit-input cmp-edit-detail-body"
          value={detail.body ?? ''}
          onChange={(e) => updateField('body', e.target.value)}
          placeholder="1-3 sentence paragraph"
          rows={3}
        />
      </div>
      <div className="cmp-edit-detail-field">
        <div className="cmp-edit-label">
          Sub-bullets <span className="cmp-edit-label-sub">({detail.subBullets.length}/{SUB_BULLET_CAP})</span>
        </div>
        <div className="cmp-edit-items">
          {detail.subBullets.map((text, idx) => (
            <div key={idx} className="cmp-edit-item">
              <input
                type="text"
                value={text}
                onChange={(e) => updateSubBullet(idx, e.target.value)}
                placeholder="Sub-bullet"
              />
              <div className="cmp-edit-item-actions">
                <button
                  className="cmp-edit-icon-btn"
                  onClick={() => moveSubBullet(idx, -1)}
                  disabled={idx === 0}
                  title="Move up"
                >↑</button>
                <button
                  className="cmp-edit-icon-btn"
                  onClick={() => moveSubBullet(idx, 1)}
                  disabled={idx === detail.subBullets.length - 1}
                  title="Move down"
                >↓</button>
                <button
                  className="cmp-edit-icon-btn danger"
                  onClick={() => removeSubBullet(idx)}
                  title="Remove sub-bullet"
                >×</button>
              </div>
            </div>
          ))}
          <button
            className="cmp-edit-add-btn"
            onClick={addSubBullet}
            disabled={detail.subBullets.length >= SUB_BULLET_CAP}
          >
            {detail.subBullets.length >= SUB_BULLET_CAP ? 'Sub-bullet limit reached' : '+ Add sub-bullet'}
          </button>
        </div>
      </div>
    </div>
  )
}

// ----- Item type labels and factory dispatch -------------------------------

const ITEM_TYPE_LABELS = {
  bullet: 'Bullet',
  plain: 'Plain',
  paragraph: 'Para',
}
const ITEM_TYPES = ['bullet', 'plain', 'paragraph']

// ----- Item type selector (segmented control) ------------------------------

function ItemTypeSelector({ currentType, onChange }) {
  return (
    <div className="cmp-edit-item-type-selector">
      {ITEM_TYPES.map((t) => (
        <button
          key={t}
          className={`cmp-edit-item-type-btn ${currentType === t ? 'active' : ''}`}
          onClick={() => onChange(t)}
          title={`Change to ${ITEM_TYPE_LABELS[t]}`}
        >
          {ITEM_TYPE_LABELS[t]}
        </button>
      ))}
    </div>
  )
}

// ----- Single item editor ---------------------------------------------------
// Handles all three item types (bullet / plain / paragraph). When the column
// is clickable (Mode B), also shows the detail expand/collapse UI. The
// expansion state is local — switching slides resets it. Detail data lives
// on the item itself in slide.columns.

function ItemEditor({
  item,
  isClickable,
  onChange,
  onRemove,
  onMoveUp,
  onMoveDown,
  canMoveUp,
  canMoveDown,
  canRemove,
  autoExpand,
}) {
  const [expanded, setExpanded] = useState(autoExpand)
  const hasDetail = item.detail != null
  const itemType = item.itemType || 'bullet'

  const changeType = (newType) => {
    onChange({ ...item, itemType: newType })
  }
  const changeText = (text) => {
    onChange({ ...item, text })
  }
  const addDetail = () => {
    onChange({ ...item, detail: newDrillDetail('', '', []) })
    setExpanded(true)
  }
  const clearDetail = () => {
    if (!confirm('Clear this item\'s detail content?')) return
    onChange({ ...item, detail: null })
    setExpanded(false)
  }
  const updateDetail = (newDetail) => {
    onChange({ ...item, detail: newDetail })
  }

  const subCount = hasDetail ? item.detail.subBullets.length : 0
  const summary = hasDetail
    ? `Edit detail${subCount > 0 ? ` · ${subCount} sub-bullet${subCount === 1 ? '' : 's'}` : ''}`
    : null

  // Text input: textarea for paragraph, single-line input for bullet/plain
  const textInput = itemType === 'paragraph' ? (
    <textarea
      value={item.text}
      onChange={(e) => changeText(e.target.value)}
      placeholder="Paragraph text"
      rows={3}
    />
  ) : (
    <input
      type="text"
      value={item.text}
      onChange={(e) => changeText(e.target.value)}
      placeholder={itemType === 'plain' ? 'Line text' : 'Bullet text'}
    />
  )

  return (
    <div className={`cmp-edit-item-wrap${isClickable ? ' cmp-edit-item-wrap-clickable' : ''}`}>
      <div className="cmp-edit-item-header">
        <ItemTypeSelector currentType={itemType} onChange={changeType} />
        <div className="cmp-edit-item-actions">
          <button className="cmp-edit-icon-btn" onClick={onMoveUp} disabled={!canMoveUp} title="Move up">↑</button>
          <button className="cmp-edit-icon-btn" onClick={onMoveDown} disabled={!canMoveDown} title="Move down">↓</button>
          <button className="cmp-edit-icon-btn danger" onClick={onRemove} disabled={!canRemove} title="Remove item">×</button>
        </div>
      </div>
      <div className={`cmp-edit-item cmp-edit-item-${itemType}`}>
        {textInput}
      </div>

      {isClickable && (
        <div className="cmp-edit-detail-row">
          {!hasDetail && (
            <button className="cmp-edit-detail-toggle" onClick={addDetail}>
              + Add detail
            </button>
          )}
          {hasDetail && (
            <>
              <button
                className="cmp-edit-detail-toggle"
                onClick={() => setExpanded(!expanded)}
              >
                {expanded ? '▾' : '▸'} {summary}
              </button>
              <button
                className="cmp-edit-icon-btn danger"
                onClick={clearDetail}
                title="Clear detail"
              >×</button>
            </>
          )}
        </div>
      )}

      {isClickable && hasDetail && expanded && (
        <DetailEditor detail={item.detail} onChange={updateDetail} />
      )}
    </div>
  )
}

// ----- Mixed body editor ----------------------------------------------------
// Replaces the Checkpoint 3/4 split between BulletsBodyEditor and
// ParagraphsBodyEditor. All items live in one list; each item carries its
// own type. New items default to 'bullet'. The soft cap on total items is
// 6 (was 6 for bullets, 4 for paragraphs — unified to 6).

function MixedBodyEditor({ body, onChange }) {
  const isClickable = body.clickable === true
  // Track the most recently added item id so we can auto-expand its detail
  // editor after the user clicks "+ Add item" then "+ Add detail" on a
  // clickable column.
  const [justAddedId, setJustAddedId] = useState(null)

  const updateItem = (idx, updated) => {
    onChange({
      ...body,
      items: body.items.map((it, i) => (i === idx ? updated : it)),
    })
  }
  const removeItem = (idx) => {
    if (body.items.length <= 1) return
    onChange({ ...body, items: body.items.filter((_, i) => i !== idx) })
  }
  const moveItem = (idx, dir) => {
    const newIdx = idx + dir
    if (newIdx < 0 || newIdx >= body.items.length) return
    const next = [...body.items]
    const [item] = next.splice(idx, 1)
    next.splice(newIdx, 0, item)
    onChange({ ...body, items: next })
  }
  const addItem = () => {
    // Default to bullet — user can change type via the segmented control
    const fresh = newBulletItem('New item')
    setJustAddedId(fresh.id)
    onChange({ ...body, items: [...body.items, fresh] })
  }

  return (
    <div className="cmp-edit-items">
      {body.items.map((item, idx) => (
        <ItemEditor
          key={item.id}
          item={item}
          isClickable={isClickable}
          onChange={(updated) => updateItem(idx, updated)}
          onRemove={() => removeItem(idx)}
          onMoveUp={() => moveItem(idx, -1)}
          onMoveDown={() => moveItem(idx, 1)}
          canMoveUp={idx > 0}
          canMoveDown={idx < body.items.length - 1}
          canRemove={body.items.length > 1}
          autoExpand={item.id === justAddedId}
        />
      ))}
      <button
        className="cmp-edit-add-btn"
        onClick={addItem}
      >
        + Add item
      </button>
    </div>
  )
}

function BodyEditor({ body, onChange }) {
  return (
    <div className="cmp-edit-section">
      <div className="cmp-edit-label">
        Body <span className="cmp-edit-label-sub">({body.items.length} item{body.items.length === 1 ? '' : 's'})</span>
      </div>
      <MixedBodyEditor body={body} onChange={onChange} />
    </div>
  )
}

// ----- Footer editor ---------------------------------------------------------

function FooterEditor({ footer, onChange }) {
  // Current type: 'stat' | 'caption' | 'none'
  const currentType = footer ? footer.type : 'none'

  const handleTypeChange = (newType) => {
    if (newType === currentType) return
    if (newType === 'none') {
      onChange(null)
    } else if (newType === 'stat') {
      onChange(newComparisonFooter('stat', '00', 'metric'))
    } else if (newType === 'caption') {
      onChange(newComparisonFooter('caption', null, 'Caption text'))
    }
  }

  return (
    <div className="cmp-edit-section">
      <div className="cmp-edit-label">Footer</div>
      <div className="cmp-edit-footer-types">
        {['stat', 'caption', 'none'].map((t) => (
          <button
            key={t}
            className={`cmp-edit-type-btn ${currentType === t ? 'active' : ''}`}
            onClick={() => handleTypeChange(t)}
          >
            {t === 'none' ? 'None' : t.charAt(0).toUpperCase() + t.slice(1)}
          </button>
        ))}
      </div>
      {currentType === 'stat' && (
        <div className="cmp-edit-footer-fields">
          <input
            type="text"
            className="cmp-edit-input cmp-edit-input-stat-value"
            value={footer.value ?? ''}
            onChange={(e) => onChange({ ...footer, value: e.target.value })}
            placeholder="00"
          />
          <input
            type="text"
            className="cmp-edit-input"
            value={footer.label ?? ''}
            onChange={(e) => onChange({ ...footer, label: e.target.value })}
            placeholder="Stat label"
          />
        </div>
      )}
      {currentType === 'caption' && (
        <div className="cmp-edit-footer-fields">
          <input
            type="text"
            className="cmp-edit-input"
            value={footer.label ?? ''}
            onChange={(e) => onChange({ ...footer, label: e.target.value })}
            placeholder="Caption text"
          />
        </div>
      )}
    </div>
  )
}

// ----- Single column editor --------------------------------------------------

function ColumnEditor({ column, columnIndex, columnCount, isDrillTarget, onChange }) {
  return (
    <div className="cmp-edit-col">
      <div className="cmp-edit-col-header">
        <span className="cmp-edit-col-num">Column {columnIndex + 1} of {columnCount}</span>
        {isDrillTarget && (
          <span className="cmp-edit-col-badge" title="This column displays drill-through detail at runtime.">
            Drill target
          </span>
        )}
      </div>

      {isDrillTarget ? (
        <>
          {/* Drill-target columns only expose the eyebrow as an editable field.
              Title and lede are intentionally omitted because the drilled-in
              detail already carries its own title — showing both creates
              redundant stacked titles. Body is runtime-driven (not editable).
              Footer stays null. */}
          <div className="cmp-edit-section">
            <div className="cmp-edit-label">Header (eyebrow only)</div>
            <input
              type="text"
              className="cmp-edit-input"
              value={column.header?.eyebrow ?? ''}
              onChange={(e) => onChange({
                ...column,
                header: { ...column.header, eyebrow: e.target.value || null },
              })}
              placeholder="Eyebrow (e.g. Detail)"
            />
          </div>
          <div className="cmp-edit-drill-notice">
            This column is the drill-through target. At runtime it displays the
            detail of whichever item the user clicks in the source columns.
            Detail content is edited under each item in the source columns.
          </div>
        </>
      ) : (
        <>
          <HeaderEditor
            header={column.header}
            onChange={(header) => onChange({ ...column, header })}
          />
          <BodyEditor
            body={column.body}
            onChange={(body) => onChange({ ...column, body })}
          />
          <FooterEditor
            footer={column.footer}
            onChange={(footer) => onChange({ ...column, footer })}
          />
        </>
      )}
    </div>
  )
}

// ----- Top-level editor ------------------------------------------------------

export function ComparisonSlideEditor({ slide, onSlideChange }) {
  const { layout, columns } = slide
  const isDrillthrough = layout.mode === 'drillthrough'
  // Mode B: last column is the drill-through target (matches renderer convention)
  const drillTargetIndex = isDrillthrough ? columns.length - 1 : -1

  const updateColumn = (idx, updatedColumn) => {
    onSlideChange({
      ...slide,
      columns: slide.columns.map((c, i) => (i === idx ? updatedColumn : c)),
    })
  }

  return (
    <div className="cmp-edit-root">
      <div className="cmp-edit-meta">
        <div className="cmp-edit-meta-template">{slide.templateId}</div>
        <div className="cmp-edit-meta-info">
          {layout.columnCount} columns · {layout.columnRatios} ·{' '}
          {isDrillthrough ? 'Drill-through' : 'Static'}
        </div>
      </div>

      <div className="cmp-edit-grid">
        {columns.map((col, i) => (
          <ColumnEditor
            key={col.id}
            column={col}
            columnIndex={i}
            columnCount={columns.length}
            isDrillTarget={i === drillTargetIndex}
            onChange={(updated) => updateColumn(i, updated)}
          />
        ))}
      </div>
    </div>
  )
}
