// =============================================================================
// APP
// =============================================================================
// Top-level component. Owns the deliverable state and passes slices down to
// child components. Handles slide selection, the editor tabs, theme modal,
// kit picker, and the export / save / load actions in the header.
// =============================================================================

import React, { useState, useRef, useEffect } from 'react'
import { newDeliverable, migrateComparisonSlide } from './lib/dataModel.js'
import { applyKit, BRAND_KITS } from './lib/brandKits.js'
import { downloadDeliverable, downloadJson } from './templates/exporter.js'
import { SlideManager } from './components/SlideManager.jsx'
import { BlockEditor } from './components/BlockEditor.jsx'
import { DemoEditor } from './components/DemoEditor.jsx'
import { LivePreview } from './components/LivePreview.jsx'
import { ThemeSettings } from './components/ThemeSettings.jsx'
import { KitPicker } from './components/KitPicker.jsx'
import { ComparisonTemplatePicker } from './components/ComparisonTemplatePicker.jsx'
import { ComparisonSlideEditor } from './components/ComparisonSlideEditor.jsx'

export default function App() {
  const [deliverable, setDeliverable] = useState(() => newDeliverable())
  const [currentSlideId, setCurrentSlideId] = useState(() => deliverable.slides[0].id)
  const [activeTab, setActiveTab] = useState('text')
  const [showThemeModal, setShowThemeModal] = useState(false)
  const [showKitPicker, setShowKitPicker] = useState(false)
  const [showComparisonPicker, setShowComparisonPicker] = useState(false)
  const fileInputRef = useRef(null)

  const currentSlide = deliverable.slides.find((s) => s.id === currentSlideId) || deliverable.slides[0]

  // ----- Force kit picker on first launch -----------------------------------
  // If the deliverable has no kit selected, show the picker as a blocking modal.
  // The user can't dismiss it without picking — this is the forced first decision
  // that protects output quality.
  const needsKitPick = !deliverable.theme.kitId
  useEffect(() => {
    if (needsKitPick) setShowKitPicker(true)
  }, [needsKitPick])

  // ----- Mutators ------------------------------------------------------------

  const updateDeliverable = (updates) => {
    setDeliverable({ ...deliverable, ...updates })
  }

  const updateCurrentSlide = (updates) => {
    setDeliverable({
      ...deliverable,
      slides: deliverable.slides.map((s) =>
        s.id === currentSlideId ? { ...s, ...updates } : s
      ),
    })
  }

  const updateBlocks = (blocks) => {
    updateCurrentSlide({
      textZone: { ...currentSlide.textZone, blocks },
    })
  }

  const updateDemoZone = (demoZone) => {
    updateCurrentSlide({ demoZone })
  }

  const addSlide = (newSlide) => {
    setDeliverable({
      ...deliverable,
      slides: [...deliverable.slides, newSlide],
    })
    setCurrentSlideId(newSlide.id)
  }

  const deleteSlide = (id) => {
    if (deliverable.slides.length <= 1) return
    const remaining = deliverable.slides.filter((s) => s.id !== id)
    setDeliverable({ ...deliverable, slides: remaining })
    if (id === currentSlideId) {
      setCurrentSlideId(remaining[0].id)
    }
  }

  // Reorder a slide by direction (-1 = up, +1 = down). No-op if the move
  // would go off the ends of the list. Does not change which slide is
  // currently selected — the user's active slide stays active even after
  // its position in the list changes.
  const moveSlide = (id, direction) => {
    const idx = deliverable.slides.findIndex((s) => s.id === id)
    if (idx === -1) return
    const newIdx = idx + direction
    if (newIdx < 0 || newIdx >= deliverable.slides.length) return
    const next = [...deliverable.slides]
    const [moved] = next.splice(idx, 1)
    next.splice(newIdx, 0, moved)
    setDeliverable({ ...deliverable, slides: next })
  }

  // ----- Kit handling --------------------------------------------------------

  const handlePickKit = (kitId) => {
    // Capture whether this is the user's FIRST kit selection (i.e., they
    // were forced through the picker because no kit was set yet). If so,
    // we'll route them through Customize next as a one-time onboarding step
    // so they discover the customization feature.
    const isInitialPick = !deliverable.theme.kitId

    // If we're switching from one kit to another (not the initial pick),
    // confirm because it overwrites color/font customizations.
    if (deliverable.theme.kitId && deliverable.theme.kitId !== kitId) {
      const ok = confirm(
        'Switching kits will replace your current colors and fonts with the new kit\'s defaults. Block content (text, widgets) will be preserved. Continue?'
      )
      if (!ok) return
    }
    setDeliverable({
      ...deliverable,
      theme: applyKit(deliverable.theme, kitId),
    })
    setShowKitPicker(false)

    // After a first-launch kit pick, automatically open Customize so the
    // user discovers brand customization. They can tweak colors or just
    // close — either way, they've been shown the feature exists.
    if (isInitialPick) {
      setShowThemeModal(true)
    }
  }

  // ----- File operations -----------------------------------------------------

  const handleExportHtml = () => downloadDeliverable(deliverable)
  const handleSaveJson = () => downloadJson(deliverable)
  const handleLoadJson = () => fileInputRef.current?.click()

  const handleFileSelected = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      const text = await file.text()
      const loaded = JSON.parse(text)
      if (!loaded.slides || !Array.isArray(loaded.slides)) {
        throw new Error('Invalid file: missing slides array')
      }
      // Migration: older saved files won't have a kitId. Default to editorial
      // so they don't trigger the picker on load.
      if (loaded.theme && !loaded.theme.kitId) {
        loaded.theme = applyKit(loaded.theme, 'editorial')
      }
      // Migration: Checkpoint 6 reshapes comparison slides. Forward-only —
      // runs unconditionally on every load, safe on already-migrated data.
      loaded.slides = loaded.slides.map((s) =>
        s.type === 'comparison' ? migrateComparisonSlide(s) : s
      )
      setDeliverable(loaded)
      setCurrentSlideId(loaded.slides[0]?.id)
    } catch (err) {
      alert('Failed to load file: ' + err.message)
    }
    e.target.value = ''
  }

  // ----- Render --------------------------------------------------------------

  const isContentSlide = currentSlide?.type === 'content'
  const isComparisonSlide = currentSlide?.type === 'comparison'
  const hasBlocks = currentSlide?.textZone?.blocks != null
  const activeKit = BRAND_KITS[deliverable.theme.kitId]

  return (
    <div className="app">
      <header className="app-header">
        <div className="app-title">
          <span className="app-title-mark"></span>
          <input
            type="text"
            className="app-title-name"
            value={deliverable.title}
            onChange={(e) => updateDeliverable({ title: e.target.value })}
          />
        </div>
        <div className="app-actions">
          {activeKit && (
            <button className="btn btn-ghost" onClick={() => setShowKitPicker(true)}>
              <span style={{ opacity: 0.6, marginRight: 4 }}>Kit:</span>
              {activeKit.label}
            </button>
          )}
          <button className="btn btn-ghost" onClick={() => setShowThemeModal(true)}>
            Customize
          </button>
          <button className="btn btn-ghost" onClick={handleLoadJson}>
            Load
          </button>
          <button className="btn btn-ghost" onClick={handleSaveJson}>
            Save .json
          </button>
          <button className="btn btn-primary" onClick={handleExportHtml}>
            Export HTML
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json"
            style={{ display: 'none' }}
            onChange={handleFileSelected}
          />
        </div>
      </header>

      <div className="zones">
        <SlideManager
          slides={deliverable.slides}
          currentSlideId={currentSlideId}
          onSelect={setCurrentSlideId}
          onAdd={addSlide}
          onAddComparison={() => setShowComparisonPicker(true)}
          onDelete={deleteSlide}
          onMove={moveSlide}
        />

        <div className="editor-panel">
          {isContentSlide && (
            <div className="editor-tabs">
              <button
                className={`editor-tab ${activeTab === 'text' ? 'active' : ''}`}
                onClick={() => setActiveTab('text')}
              >
                Text
              </button>
              <button
                className={`editor-tab ${activeTab === 'demo' ? 'active' : ''}`}
                onClick={() => setActiveTab('demo')}
              >
                Demo Widget
              </button>
            </div>
          )}

          <div className="editor-content">
            {isComparisonSlide && (
              <ComparisonSlideEditor
                slide={currentSlide}
                onSlideChange={(updated) => updateCurrentSlide(updated)}
              />
            )}
            {!isComparisonSlide && (activeTab === 'text' || !isContentSlide) && hasBlocks && (
              <BlockEditor
                blocks={currentSlide.textZone.blocks}
                onBlocksChange={updateBlocks}
              />
            )}
            {activeTab === 'demo' && isContentSlide && (
              <DemoEditor
                slide={currentSlide}
                demoZone={currentSlide.demoZone}
                theme={deliverable.theme}
                onDemoZoneChange={updateDemoZone}
              />
            )}
          </div>
        </div>

        <LivePreview slide={currentSlide} theme={deliverable.theme} />
      </div>

      {showKitPicker && (
        <KitPicker
          currentKitId={deliverable.theme.kitId}
          onPickKit={handlePickKit}
          onClose={() => setShowKitPicker(false)}
          blocking={needsKitPick}
        />
      )}

      {showThemeModal && (
        <ThemeSettings
          theme={deliverable.theme}
          onThemeChange={(theme) => updateDeliverable({ theme })}
          onClose={() => setShowThemeModal(false)}
        />
      )}

      {showComparisonPicker && (
        <ComparisonTemplatePicker
          onPick={(newSlide) => addSlide(newSlide)}
          onClose={() => setShowComparisonPicker(false)}
        />
      )}
    </div>
  )
}
