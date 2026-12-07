// =============================================================================
// BLOCK EDITOR
// =============================================================================
// The text zone editor. Renders the current slide's blocks as editable
// inputs, lets the user add/remove/reorder blocks, and edits the content
// of each block in place.
//
// Each block type has its own sub-renderer because the inputs differ:
//   - eyebrow / title / lede: single text input
//   - bullets: list of items, each with text + optional detail
//   - stats: list of items, each with value + label
//   - divider: no inputs
// =============================================================================

import React from 'react'
import { BLOCK_FACTORIES, BLOCK_LABELS } from '../lib/dataModel.js'

// ----- Sub-editors per block type -------------------------------------------

function EyebrowEditor({ block, onChange }) {
  return (
    <input
      type="text"
      className="block-input"
      value={block.content}
      onChange={(e) => onChange({ ...block, content: e.target.value })}
      placeholder="Section eyebrow (e.g. Offering 01)"
    />
  )
}

function TitleEditor({ block, onChange }) {
  return (
    <textarea
      className="block-input title-input"
      value={block.content}
      onChange={(e) => onChange({ ...block, content: e.target.value })}
      placeholder="Your headline. Use line breaks for layout."
      rows={2}
    />
  )
}

function LedeEditor({ block, onChange }) {
  return (
    <textarea
      className="block-input lede-input"
      value={block.content}
      onChange={(e) => onChange({ ...block, content: e.target.value })}
      placeholder="A short paragraph explaining the value proposition."
    />
  )
}

function BulletsEditor({ block, onChange }) {
  const updateItem = (idx, updates) => {
    const items = block.items.map((item, i) => (i === idx ? { ...item, ...updates } : item))
    onChange({ ...block, items })
  }
  const addItem = () => {
    const newItem = { id: `bul-${Date.now()}`, text: 'New bullet', detail: null }
    onChange({ ...block, items: [...block.items, newItem] })
  }
  const removeItem = (idx) => {
    if (block.items.length <= 1) return
    onChange({ ...block, items: block.items.filter((_, i) => i !== idx) })
  }

  return (
    <div className="bullet-list">
      {block.items.map((item, idx) => (
        <div key={item.id} className="bullet-item">
          <input
            type="text"
            value={item.text}
            onChange={(e) => updateItem(idx, { text: e.target.value })}
            placeholder="Bullet text — use em-dash to bold the lead phrase"
          />
          <button
            className="icon-btn"
            onClick={() => removeItem(idx)}
            title="Remove bullet"
            disabled={block.items.length <= 1}
          >
            ×
          </button>
        </div>
      ))}
      <button className="add-item-btn" onClick={addItem}>
        + Add bullet
      </button>
    </div>
  )
}

function StatsEditor({ block, onChange }) {
  const updateItem = (idx, updates) => {
    const items = block.items.map((item, i) => (i === idx ? { ...item, ...updates } : item))
    onChange({ ...block, items })
  }
  const addItem = () => {
    if (block.items.length >= 4) return
    const newItem = { id: `stat-${Date.now()}`, value: '00%', label: 'New metric' }
    onChange({ ...block, items: [...block.items, newItem] })
  }
  const removeItem = (idx) => {
    if (block.items.length <= 1) return
    onChange({ ...block, items: block.items.filter((_, i) => i !== idx) })
  }

  return (
    <div className="stat-list">
      {block.items.map((item, idx) => (
        <div key={item.id} className="stat-item">
          <input
            type="text"
            value={item.value}
            onChange={(e) => updateItem(idx, { value: e.target.value })}
            placeholder="94%"
          />
          <input
            type="text"
            value={item.label}
            onChange={(e) => updateItem(idx, { label: e.target.value })}
            placeholder="Metric label"
          />
          <button
            className="icon-btn"
            onClick={() => removeItem(idx)}
            title="Remove stat"
            disabled={block.items.length <= 1}
          >
            ×
          </button>
        </div>
      ))}
      {block.items.length < 4 && (
        <button className="add-item-btn" onClick={addItem}>
          + Add stat
        </button>
      )}
    </div>
  )
}

function DividerEditor() {
  return <div style={{ color: 'var(--ed-text-faint)', fontSize: 11 }}>Visual separator</div>
}

// ----- Block dispatcher ------------------------------------------------------

function BlockBody({ block, onChange }) {
  switch (block.type) {
    case 'eyebrow': return <EyebrowEditor block={block} onChange={onChange} />
    case 'title': return <TitleEditor block={block} onChange={onChange} />
    case 'lede': return <LedeEditor block={block} onChange={onChange} />
    case 'bullets': return <BulletsEditor block={block} onChange={onChange} />
    case 'stats': return <StatsEditor block={block} onChange={onChange} />
    case 'divider': return <DividerEditor />
    default: return <div>Unknown block type: {block.type}</div>
  }
}

// ----- Top-level block list with controls ----------------------------------

export function BlockEditor({ blocks, onBlocksChange }) {
  const updateBlock = (id, updated) => {
    onBlocksChange(blocks.map((b) => (b.id === id ? updated : b)))
  }
  const removeBlock = (id) => {
    if (blocks.length <= 1) return
    onBlocksChange(blocks.filter((b) => b.id !== id))
  }
  const moveBlock = (id, direction) => {
    const idx = blocks.findIndex((b) => b.id === id)
    if (idx === -1) return
    const newIdx = idx + direction
    if (newIdx < 0 || newIdx >= blocks.length) return
    const next = [...blocks]
    const [item] = next.splice(idx, 1)
    next.splice(newIdx, 0, item)
    onBlocksChange(next)
  }
  const addBlock = (type) => {
    const factory = BLOCK_FACTORIES[type]
    if (!factory) return
    onBlocksChange([...blocks, factory()])
  }

  return (
    <div>
      {blocks.map((block, idx) => (
        <div key={block.id} className="block">
          <div className="block-header">
            <span className="block-type">{BLOCK_LABELS[block.type] || block.type}</span>
            <div className="block-actions">
              <button
                className="block-action"
                onClick={() => moveBlock(block.id, -1)}
                disabled={idx === 0}
                title="Move up"
              >
                ↑
              </button>
              <button
                className="block-action"
                onClick={() => moveBlock(block.id, 1)}
                disabled={idx === blocks.length - 1}
                title="Move down"
              >
                ↓
              </button>
              <button
                className="block-action danger"
                onClick={() => removeBlock(block.id)}
                disabled={blocks.length <= 1}
                title="Delete block"
              >
                ×
              </button>
            </div>
          </div>
          <BlockBody block={block} onChange={(updated) => updateBlock(block.id, updated)} />
        </div>
      ))}

      <div className="add-block-section">
        <div className="add-block-label">Add block</div>
        <div className="add-block-grid">
          {Object.keys(BLOCK_FACTORIES).map((type) => (
            <button
              key={type}
              className="add-block-btn"
              onClick={() => addBlock(type)}
            >
              + {BLOCK_LABELS[type]}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
