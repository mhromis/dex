Phase 2.1b Handoff — Content Slide Layout Selector
For: Claude Code session in the repo root
Scope: Add layout selector to content slides (three options: standard, widget-dominant, widget-only). Canvas dimensions flow into widget generation prompt.
Prerequisites: Phase 2.1a is shipped and on main. Verify git log shows the two 2.1a commits before starting.
Estimated scope: Multi-day build. Split into three commits described below. Budget a full day for commits 1+2 and another day (possibly two) for commit 3.

Context
Phase 2.1a added slide text context to the widget generation prompt. 2.1b extends this by letting the user pick how much of the slide the widget occupies, and tells the AI the actual canvas dimensions it has to work with.
Three layouts for content slides:

standard — current 50/50 side-by-side (text zone left, demo zone right). Existing behavior, no change.
widget-dominant — header strip at top (eyebrow + title + lede only), widget occupies ~80% of slide below. Demo label sits with the widget, not in the header.
widget-only — header strip at top (same content restrictions), widget occupies ~85% of slide below. Same structure as widget-dominant but more widget, less header.

Block type restrictions:

standard — all block types allowed (eyebrow, title, lede, bullets, stats, callout). No change from today.
widget-dominant — only eyebrow, title, lede allowed. Other block types hidden in editor and filtered in renderer.
widget-only — same restrictions as widget-dominant.

Preserve-but-hide behavior:
When user switches from standard to widget-dominant/widget-only, existing bullets/stats/callout blocks are NOT deleted. They stay in slide.textZone.blocks in the data model. The renderer and editor filter them out for the current layout. If the user switches back to standard, the blocks reappear.
Canvas dimensions in prompt:
The widget generation prompt gets a new piece of context: the actual pixel dimensions of the widget canvas for this slide's layout. The AI uses this to size its output correctly.

Architectural decisions (already made, don't rehash)

Hidden blocks stay in textZone.blocks. Do NOT add a separate hiddenBlocks field or stash. Single source of truth. Filtering happens in two places: renderer (for output) and block editor (for UI).
Editor shows a banner when blocks are hidden. At the top of the block editor panel, when current layout has blocks that are being hidden: show a non-dismissible banner reading: "Layout hides some blocks. Switch to Standard to edit them." Plain text, no styling drama.
Demo label stays with the widget, not in the header strip. In widget-dominant and widget-only, the demo label floats above the demo frame as it does in standard. It's part of the widget's chrome, not part of the slide's text.
Header strip is fixed-height per layout, not auto-sized. Widget-dominant: ~20% of slide height for header. Widget-only: ~15% of slide height for header. These are calibration targets, not hard contracts — final pixel values will emerge during commit 3. What matters: the split is committed to a fixed ratio, not auto-computed from content. This gives the AI a predictable canvas size.
Canvas dimensions belong in promptBuilder.js, NOT constraintFramework.js. The original spec said constraintFramework.js gets canvas dimensions. That was wrong. constraintFramework.js is the stable rulebook. Canvas dimensions are per-slide context. They belong in formatSlideContext(slide) or a sibling helper in promptBuilder.js.
Three-commit split. Described in detail below. Don't collapse them into one. Each commit should leave the app in a working, revertable state.


Data model changes
Add a layout field to content slides:
js// In dataModel.js — createContentSlide
{
  id: ...,
  type: 'content',
  layout: 'standard',  // NEW. Values: 'standard' | 'widget-dominant' | 'widget-only'
  textZone: { ... },
  demoZone: { ... }
}
Migration: Existing content slides without a layout field should be treated as standard. Add a migration helper (migrateContentSlide or extend existing migration) that sets layout: 'standard' if missing. Apply on load, same pattern as migrateComparisonSlide.
Block type allowlist per layout — add a helper (put it in dataModel.js or a new small file, your call):
jsexport const LAYOUT_ALLOWED_BLOCK_TYPES = {
  'standard': ['eyebrow', 'title', 'lede', 'bullets', 'stats', 'callout'],
  'widget-dominant': ['eyebrow', 'title', 'lede'],
  'widget-only': ['eyebrow', 'title', 'lede'],
};

export function getAllowedBlockTypes(layout) {
  return LAYOUT_ALLOWED_BLOCK_TYPES[layout] || LAYOUT_ALLOWED_BLOCK_TYPES['standard'];
}

export function getHiddenBlocks(slide) {
  if (slide.type !== 'content') return [];
  const allowed = getAllowedBlockTypes(slide.layout || 'standard');
  return (slide.textZone?.blocks || []).filter(b => !allowed.includes(b.type));
}

Canvas dimensions per layout
Add a helper in promptBuilder.js (or sibling file, your call — I lean toward keeping it in promptBuilder.js since it's prompt context):
js// Slide canvas dimensions for widget generation prompt.
// Values are the approximate widget canvas area for each layout, assuming standard slide dimensions.
// These are the dimensions the AI should target; adjust if base slide dimensions change.
export const LAYOUT_CANVAS_DIMS = {
  'standard': { width: 600, height: 540 },          // ~50% width, most of height
  'widget-dominant': { width: 1200, height: 440 },  // ~full width, ~80% height (below header strip)
  'widget-only': { width: 1200, height: 480 },      // ~full width, ~85% height
};
These exact numbers are starting values. Calibrate during commit 3 based on actual rendered CSS. The key is that the prompt tells the AI the right pixel area, and that area matches what the rendered slide gives it.
The formatSlideContext helper from 2.1a should be extended to include canvas dimensions:
js// In promptBuilder.js
function formatSlideContext(slide) {
  // ... existing 2.1a code that adds slide text ...

  // NEW: append canvas dimensions for content slides
  if (slide.type === 'content') {
    const layout = slide.layout || 'standard';
    const dims = LAYOUT_CANVAS_DIMS[layout];
    sections.push(`## CANVAS DIMENSIONS\nThe widget will render in a container approximately ${dims.width}px wide by ${dims.height}px tall. Size your widget to fit comfortably within these dimensions.`);
  }

  return sections.join('\n\n');
}
Add this as the LAST section in slide context, after the existing slide text section (same ordering principle as 2.1a).

Commit 1 — Data model + renderer skeleton
Goal: App still works. New slides default to standard. Switching layouts in data doesn't crash, but UI doesn't exist yet. Rough CSS for new layouts so they render without being pretty.
Files:

src/lib/dataModel.js — add layout field default, getAllowedBlockTypes, getHiddenBlocks, migration helper
src/lib/slideRenderer.js — branch on slide.layout for content slides. Add renderContentSlideStandard(), renderContentSlideWidgetDominant(), renderContentSlideWidgetOnly(). Rough CSS classes for new layouts. Hidden blocks filtered out of rendered output.
src/templates/slideTemplate.js — add base CSS for .layout-widget-dominant and .layout-widget-only (header strip + widget zone structure, plain flexbox, no kit-specific styling yet)
src/App.jsx — ensure migration runs on load
src/lib/promptBuilder.js — add LAYOUT_CANVAS_DIMS, extend formatSlideContext to append canvas dims

Acceptance for commit 1:

App loads without errors
All existing content slides render exactly as before (they default to standard)
Manually editing a slide's layout in data (via temp button or dev console) renders widget-dominant/widget-only with plain-looking but non-broken output
Prompt now includes ## CANVAS DIMENSIONS section with correct numbers per layout

Don't do in commit 1: Layout selector UI. Block editor changes. Banner. Per-kit CSS calibration.

Commit 2 — Editor UI
Goal: User can switch layouts via UI. Block editor hides disallowed blocks. Banner shows when blocks are hidden.
Files:

src/components/DemoEditor.jsx — add layout selector (three-option segmented control or dropdown). When layout changes, update slide.layout. Do not touch slide.textZone.blocks (preserve-but-hide).
src/components/BlockEditor.jsx (or wherever block editing lives) — filter available block types by getAllowedBlockTypes(slide.layout). Hide disallowed block entries from the rendered block list in the editor. "+ Add block" menu only shows allowed types.
Banner component — at top of editor panel when getHiddenBlocks(slide).length > 0, render: "Layout hides some blocks. Switch to Standard to edit them." Non-dismissible, plain text, small.

Acceptance for commit 2:

Layout selector visible when editing content slides
Switching to widget-dominant hides bullets/stats/callout entries in editor
Switching back to standard shows them again
Banner appears when switching to restrictive layout with existing blocks of hidden types
Banner disappears when switching back to standard
No data loss at any point

Don't do in commit 2: Per-kit CSS. Polish.

Commit 3 — Per-kit CSS calibration
Goal: All 6 kits × 3 layouts (18 states) look deliberate and on-brand.
Scope signal: Budget ~40-60 lines of CSS per new kit-layout combo. 6 kits × 2 new layouts = 12 combos. That's roughly 500-700 lines of new CSS, plus possibly some base CSS refinements.
Per kit, per new layout, expect to decide:

Header strip background (matches kit's existing header treatment? Different?)
Header strip typography (same type scale as standard, or adjusted for the compressed space?)
Demo frame positioning below header (same demo-label/chrome treatment, or slight adjustment for the dominant widget zone?)
Spacing between header strip and widget zone
Any kit-specific quirks (warm-modern already has a closing-slide override pattern — expect similar one-off tweaks here)

Files:

src/templates/slideTemplate.js — bulk of the CSS additions. Organize by kit, then by layout, so it's navigable.
Possibly src/lib/brandKits.js — if any kit needs new tokens for the header strip treatment.

Acceptance for commit 3:

All 6 kits render widget-dominant and widget-only with deliberate styling that matches the kit's voice
Max manually steps through all 18 states (6 kits × 3 layouts) in preview and signs off
Exported HTML renders identically to preview for all 18 states

Iteration note: This commit will likely need multiple rounds. That's fine. Keep commits small within this work — commit per kit, or commit per kit-layout pair, so individual CSS decisions can be reverted without losing the others.

Files explicitly NOT touched

src/lib/constraintFramework.js — the rulebook stays stable. Canvas dims go in promptBuilder.js.
src/lib/widgetParser.js, src/lib/widgetPatcher.js — EDITABLE/Quick Edit logic unaffected.
Comparison slide code — untouched.
Title/closing slide code — untouched.


Things that might tempt you to overreach — don't

Don't fix the drill-through snap-back bug. It's parked. Stay in scope.
Don't rename textZone/demoZone even if widget-dominant makes the names feel awkward. Renaming is a data-model migration and not in scope.
Don't "improve" the 2.1a formatSlideContext helper beyond adding the canvas dims section. It works.
Don't add a fourth layout even if the header strip structure suggests obvious variants. Scope.
Don't auto-switch layout based on content (e.g., "no blocks → switch to widget-only"). User-driven only.


Questions to resolve before starting
Before writing code, propose a plan and confirm:

Which file will hold getAllowedBlockTypes, getHiddenBlocks, LAYOUT_ALLOWED_BLOCK_TYPES? (dataModel.js is my recommendation.)
Which file will hold LAYOUT_CANVAS_DIMS? (promptBuilder.js is my recommendation.)
What's the exact layout selector UI — segmented control, dropdown, radio buttons? (Segmented control recommended; pick based on what fits the existing DemoEditor visual language.)
For commit 1's "rough CSS" — propose your minimal approach (plain flexbox, kit-agnostic) so commit 3 has a foundation to layer on.

Propose the plan. Wait for approval. Then build commit 1. After commit 1 verification, build commit 2. After commit 2 verification, build commit 3 iteratively.

Verification pattern (same as 2.1a)
After each commit, Max will:

Pull and run locally
Step through scenarios (layout switching, data preservation, prompt generation)
Confirm or flag issues

Don't batch commits. Ship, verify, then next.