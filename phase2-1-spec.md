# Phase 2.1 — Widget Quality
SHIPPED AND DONE 4.16.2026 
**Status:** Approved, pending dev process setup before build starts.

**Goal.** Three small but cohesive changes that together unblock continued
real-deck building and meaningfully improve every widget the tool produces.
Ships as one round.

---

## Scope

Three changes:

1. Slide context flows into widget generation prompt (A1)
2. Demo zone layout selector with size flowing into prompt (A2)
3. Auto-selected bullet on export changes to no-selection-with-placeholder (B1)

---

## Change 1: Slide context in widget prompt

**What.** When the user clicks "Generate widget," the prompt sent to the AI
now includes the narrative text from that slide — eyebrow, title, lede,
bullets, stats from the text zone. The user's own widget prompt remains the
primary instruction; the slide's text is included as context.

**Why.** Currently the AI invents data when generating widgets. Users
typically type narrative first then generate the widget, so the AI invents
fake versions of content the user has already authored. Including slide
text means the AI references real numbers, real role names, real product
names, real framing rather than inventing plausible substitutes.

**Files touched.**
- `src/lib/constraintFramework.js` — prompt assembly adds a "Slide context"
  section before the user's prompt.

**Prompt format (proposal).**
This widget will appear on a slide with the following content:
Section: [eyebrow text]
Title: [title text]
Lede: [lede text if present]
Key points:

[bullet 1 text]
[bullet 2 text]
[bullet 3 text]
Stats:
[stat 1 value] [stat 1 label]
[stat 2 value] [stat 2 label]

User's widget request:
[user's typed prompt]

Empty sections omitted. If slide has no text content, no context section
added — prompt looks identical to today's behavior.

**Edge case to flag.** If slide has mostly placeholder text
(`[Headline goes here]`, etc.), the AI will see placeholders and likely
make conservative guesses. Not a v1 concern, but worth surfacing in the UI
eventually as "best results when slide is filled in first."

**Verification.** Generate a widget on a fully-authored content slide vs
the same widget on an empty content slide. First should produce content
referencing the actual narrative; second should produce a generic widget.

---

## Change 2: Demo zone layout selector

**What.** Content slides gain a layout selector with three options:

- **Standard** — current behavior. ~50/50 split text/demo. Text on left,
  demo on right.
- **Widget-dominant** — text zone shrinks to a header strip
  (eyebrow + title + optional lede) across the top. Demo takes ~80% of slide
  vertically below it.
- **Widget-only** — header strip only (eyebrow + title). No body text.
  Demo takes ~85% of slide.

Selected layout's pixel dimensions are passed into the widget prompt so the
AI designs to the actual canvas it will render in.

**Why.** Real testing showed the AI generates great widgets that get
squeezed by the standard layout. Users need a way to give widgets more room
when widget is the primary content. Without this, users either accept
squeezed widgets or author around the limitation.

The "widget-only with header" variant exists because pure widget slides
without framing text feel decontextualized to the reader. Header strip
provides anchor text without taking real estate.

**Data model change.**

```js
{
  type: 'content',
  layout: 'standard' | 'widget-dominant' | 'widget-only',  // new, default 'standard'
  textZone: { blocks: [...] },
  demoZone: { ... }
}
```

For `widget-only` and `widget-dominant`: textZone restricted to eyebrow +
title + lede blocks only (no bullets, stats, divider). Editor enforces by
hiding "+ Add block" buttons for unsupported types.

**Migration.** Old content slides without `layout` field default to
`'standard'`. Forward-compatible, no breaking changes.

**Files touched.**
- `src/lib/dataModel.js` — `newContentSlide` factory adds default
  `layout: 'standard'`. New helper `getDemoZoneDimensions(layout)`.
- `src/lib/slideRenderer.js` — `renderContentSlide` switches markup based
  on layout. Three different layout templates.
- `src/templates/slideTemplate.js` — CSS for two new layouts. Per-kit work
  for all 6 kits. **The slow part.** ~60-80 lines per kit × 6 = 360-480
  new CSS lines.
- `src/components/BlockEditor.jsx` — when slide layout is widget-dominant
  or widget-only, hide disallowed block types from "+ Add block."
- `src/components/DemoEditor.jsx` — adds layout selector control.
- `src/lib/constraintFramework.js` — widget prompt assembly includes
  canvas dimensions.
- `src/App.jsx` — possibly small wiring change.

**Pixel dimensions to commit to (proposal, calibrate during build).**

| Layout | Demo zone width | Demo zone height |
|---|---|---|
| Standard | ~600px | ~500px |
| Widget-dominant | ~1200px | ~480px |
| Widget-only | ~1200px | ~580px |

**Confirmation needed during build:** widget-dominant has header strip
across the *top*, not on the side. Approved by Max in the spec conversation.

**Verification.** Create a content slide. Switch between three layouts.
Generate widget on each. Verify:
- Widget renders without overflow
- Generated widget visually matches canvas size
- Block editor hides bullets/stats/divider in widget-only and
  widget-dominant
- All 6 kits render all 3 layouts correctly

---

## Change 3: Auto-selected bullet on export

**What.** Mode B comparison slides change initial state behavior:

- **Live preview (editor):** Auto-select first item on render. Author needs
  to see populated state to verify slide works.
- **Exported HTML:** No initial selection. Drill-target shows placeholder
  ("Click an item to view detail" or similar). User clicks to populate.

**Why.** Current behavior front-loads info dump on first item, defeating
layered-reveal point of drill-through. In reading mode, reader should
control when detail appears.

**Files touched.**
- `src/lib/slideRenderer.js` — `renderComparisonDrillScript` becomes
  context-aware.

**Implementation approach (approved by Max).** Script is self-aware at
runtime: `if (window.parent !== window) { /* preview */ } else { /* export */ }`.
Live preview iframe has parent (editor); exported HTML opens at top level
with no parent. No API change needed, no caller updates, script handles
itself.

**Verification.** Open Mode B comparison slide in live preview — first item
auto-selects. Export deliverable to HTML, open file, navigate to comparison
slide — drill-target empty with placeholder until clicked.

---

## Files touched (consolidated)

| File | Change |
|---|---|
| `src/lib/dataModel.js` | Layout field on content slides, helper for canvas dimensions |
| `src/lib/slideRenderer.js` | New layout markup paths; drill script context awareness |
| `src/templates/slideTemplate.js` | CSS for two new content slide layouts × 6 kits |
| `src/lib/constraintFramework.js` | Slide context + canvas dimensions in widget prompt |
| `src/components/DemoEditor.jsx` | Layout selector control |
| `src/components/BlockEditor.jsx` | Hide disallowed blocks per layout |
| `src/App.jsx` | Wire layout through if needed |

**Untouched.** ComparisonSlideEditor, SlideManager, ComparisonTemplatePicker,
KitPicker, ThemeSettings, LivePreview.

---

## Estimated lift

One focused build session for engineering + one verification round for Max,
possibly a small bug-fix round. Per-kit CSS is the slow part. If something
goes sideways with per-kit CSS, add another half-round.

---

## Open items to resolve during build

1. Calibrate exact pixel dimensions from actual slide template constants
   (the proposal numbers are estimates).
2. Read `constraintFramework.js` end-to-end before writing prompt-assembly
   changes (Phase 1 lesson — read whole files first).
3. Verify the `getSlideTitle` function in SlideManager handles
   `widget-only` and `widget-dominant` layouts correctly (eyebrow/title
   may live in different blocks).

---

## What's NOT in scope

- Card grid slide type (Phase 2.2)
- Tabular slides (Phase 2.3)
- Timeline / flowmap slides (Phase 2.4)
- Image upload (separate Phase 2 thread)
- Multi-stat footers (Phase 2 backlog, lower priority)
- Any constraint framework changes beyond prompt assembly
- Quick Edit field-level editability for state-indexed widgets
  (Phase 2 backlog)