// =============================================================================
// SLIDE MANAGER
// =============================================================================
// Left sidebar listing every slide in the deliverable. Click to select.
// Hover to show delete button. Add buttons at bottom for new slides.
// =============================================================================

import React from 'react'
import {
  newContentSlide,
  newTitleSlide,
  newClosingSlide,
} from '../lib/dataModel.js'

function getSlideTitle(slide) {
  // Comparison slides: derive from first column's title or eyebrow
  if (slide.type === 'comparison' && Array.isArray(slide.columns) && slide.columns.length > 0) {
    const first = slide.columns[0]
    const text = first?.header?.title || first?.header?.eyebrow
    if (text) return String(text).replace(/\n/g, ' ').slice(0, 40)
    return 'Comparison Slide'
  }
  // Find the first title block, or fall back to type label
  const titleBlock = slide.textZone?.blocks?.find((b) => b.type === 'title')
  if (titleBlock?.content) {
    return titleBlock.content.replace(/\n/g, ' ').slice(0, 40)
  }
  return slide.type === 'title' ? 'Title Slide' : slide.type === 'closing' ? 'Closing Slide' : 'Untitled'
}

export function SlideManager({ slides, currentSlideId, onSelect, onAdd, onAddComparison, onDelete, onMove }) {
  return (
    <div className="slide-manager">
      <div className="slide-manager-header">
        <span>Slides</span>
        <span>{slides.length}</span>
      </div>

      <div className="slide-list">
        {slides.map((slide, i) => (
          <div
            key={slide.id}
            className={`slide-item ${slide.id === currentSlideId ? 'active' : ''}`}
            onClick={() => onSelect(slide.id)}
          >
            <div className="slide-item-num">{String(i + 1).padStart(2, '0')}</div>
            <div className="slide-item-title">{getSlideTitle(slide)}</div>
            <div className="slide-item-type">{slide.type}</div>
            <div className="slide-item-actions">
              <button
                className="slide-item-action"
                onClick={(e) => {
                  e.stopPropagation()
                  onMove && onMove(slide.id, -1)
                }}
                disabled={i === 0}
                title="Move up"
              >
                ↑
              </button>
              <button
                className="slide-item-action"
                onClick={(e) => {
                  e.stopPropagation()
                  onMove && onMove(slide.id, 1)
                }}
                disabled={i === slides.length - 1}
                title="Move down"
              >
                ↓
              </button>
              {slides.length > 1 && (
                <button
                  className="slide-item-action"
                  onClick={(e) => {
                    e.stopPropagation()
                    if (confirm('Delete this slide?')) onDelete(slide.id)
                  }}
                  title="Delete slide"
                >
                  ×
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      <div className="slide-add">
        <button className="slide-add-btn" onClick={() => onAdd(newContentSlide())}>
          + Content slide
        </button>
        <button className="slide-add-btn" onClick={() => onAddComparison && onAddComparison()}>
          + Comparison slide
        </button>
        <button className="slide-add-btn" onClick={() => onAdd(newTitleSlide())}>
          + Title slide
        </button>
        <button className="slide-add-btn" onClick={() => onAdd(newClosingSlide())}>
          + Closing slide
        </button>
      </div>
    </div>
  )
}
