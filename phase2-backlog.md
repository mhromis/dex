# Phase 2 Backlog

Items surfaced during Phase 1 real-use testing and deferred to Phase 2 with
deliberate scope discipline. Captured here so we're not tracking them in
chat scrollback.

## Parking lot — known bugs (deferred, not fixed)

### Comparison drill-through default state snap-back
When the user clicks a non-first clickable item in a Mode B comparison slide,
then edits any text field in the editor, the live preview iframe rebuilds
and the drill-target column snaps back to the first item's detail instead of
preserving the user's active selection. Data lands correctly — only the
visible state reverts.

Same class of bug as the QuickEdit cross-state snap-back (both parked). The
fix is likely in `renderComparisonDrillScript`: the init-time `setActive`
call posts `STATE_CHANGED` synchronously, racing the parent's
`RESTORE_STATE` message and overwriting the stored active id. Candidate fix:
suppress the `STATE_CHANGED` post during init (flag-guarded), let genuine
clicks be the only source of state mutation.

Parked because two fix attempts eat a day minimum and the workaround (click
the target item again after an edit) is acceptable.

### QuickEdit cross-state edit snap-back (from Phase 1 handoff docs)
Edit on tab A → switch to tab B → edit on B → QuickEdit tab snaps back to A.
Data lands correctly, just visually annoying. Three fix attempts failed.
Has a manual workaround. Should be diagnosed with `console.log`
instrumentation when revisited.

### Warm Modern kit thumbnail intermittent rendering
Cosmetic only, not blocking. Spontaneously resolved after Vite dev server
restart last time. Re-investigate only if it returns.

### Widget prompt persistence across slide navigation
`DemoEditor` component doesn't preserve its draft prompt when the user
switches slides and comes back. Small UX annoyance, not blocking. Fix
probably lives in `DemoEditor`'s state — move draft prompt to
`slide.demoZone` or a module-level Map keyed by slide id (same pattern as
`slideRuntimeState`).

## Feature requests — scope changes

### Multiple stats in comparison footer
Current footer shape is `{stat|caption|null}`, singular. Real testing showed
demand for a stat row like content slides have (multiple stats under a
column header). Shape change: `{stats[]|caption|null}` or similar. Touches
data model, renderer, per-kit CSS for all 6 kits, editor footer UI. Probably
half a day of work. Call it "richer footers" when scoping.

### Slide counter on rendered slides
Small, self-contained. Decisions needed: where (bottom-right is standard),
on all slides or optional per-slide, all kits or per-kit styling. Probably
~1-2 hours of work including per-kit CSS.

### Company logo upload
"Force logos to be shown in template ways to again be in control of output."
Aligns with bounded-creativity principle. Probably lives in ThemeSettings,
gets rendered in a bounded position per kit (cover slide eyebrow area,
closing slide, maybe content slide footer). Needs spec for where on each
slide type the logo can appear.

### User text included in widget generation prompt
Users type narrative text first, then generate the widget. The text they
already wrote should be passed to Claude as context when the widget prompt
is constructed. Small change to the prompt assembly in the constraint
framework. Fits the product philosophy (AI has more context about what it's
building).

### Chart aspect ratio reliability
Generated widgets sometimes produce charts with weird compression or
stretching. The demo zone has a known width/height ratio; the constraint
framework should guarantee widgets respect it. Fix is in the system prompt
and few-shot examples, not in slide code.

### Chart interval editing in QuickEdit
QuickEdit lets you change x-axis values but not the number of intervals.
Park until a user says they need it. Don't build speculatively.

## Phase 2 planning notes

After the above, Phase 2 also has whatever Dex surfaces from continued real
use. The right way to start Phase 2 is another recreate-a-real-deck test
session to see which of the above hurt most and which the above backlog is
missing.
