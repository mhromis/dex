Phase 2.1a — Slide context in widget prompt + explicit export detection
Two changes from the Phase 2.1 spec (phase2-1-spec.md). Change 2 (layout selector) is deferred to Phase 2.1b. Read phase2-1-spec.md before starting — the "why" is in there, this document is the "how."
Before you write anything
Read these files end-to-end first. Do not skim. The Phase 1 lesson was that partial reads lead to broken changes.

src/lib/constraintFramework.js — you're adding to the prompt body
src/lib/promptBuilder.js — you're changing the function signature
src/lib/slideRenderer.js — you're adding a parameter and branching the drill script
src/components/LivePreview.jsx — passes 'preview' to the renderer
src/templates/exporter.js — passes 'export' to the renderer
src/components/DemoEditor.jsx — needs the slide object, not just demoZone
src/App.jsx — passes the slide to DemoEditor

Propose a plan before writing code. Wait for approval.
Change 1 — Slide context flows into widget generation prompt
Data flow
Today DemoEditor receives demoZone and theme. It calls buildSystemPrompt({ category, theme }). The slide's text zone never reaches the prompt.
New flow: App.jsx passes the whole current slide into DemoEditor. DemoEditor passes it into buildSystemPrompt. The prompt builder extracts the textZone blocks and formats a "Slide context" section.
Pass the whole slide, not individual fields. Phase 2.1b will need more slide fields (layout) and this avoids re-plumbing then.
Changes
src/App.jsx — pass slide to DemoEditor:
jsx<DemoEditor
  slide={currentSlide}
  demoZone={currentSlide.demoZone}
  theme={deliverable.theme}
  onDemoZoneChange={updateDemoZone}
/>
src/components/DemoEditor.jsx — accept slide prop, pass to prompt builder:
jsxexport function DemoEditor({ slide, demoZone, theme, onDemoZoneChange }) {
  // ...
  const systemPrompt = buildSystemPrompt({
    category: demoZone.widgetCategory,
    theme,
    slide,
  })
src/lib/promptBuilder.js — accept slide, produce a context section:
jsexport function buildSystemPrompt({ category, theme, slide }) {
  // ... existing logic ...
  return `${CORE_CONSTRAINTS}
${formatKitAesthetic(theme)}
${formatCategoryGuide(category)}
${formatThemeContext(theme)}
${formatSlideContext(slide)}

---

${fewShotSection}
// ...`
}
Write a new formatSlideContext(slide) function in promptBuilder.js that extracts text from the slide's textZone blocks. Format per the spec's proposal:
## SLIDE CONTEXT

This widget will appear on a slide with the following content:

Section: [eyebrow text]
Title: [title text]
Lede: [lede text]

Key points:
- [bullet 1]
- [bullet 2]
- [bullet 3]

Stats:
- [stat 1 value] [stat 1 label]
- [stat 2 value] [stat 2 label]

The user's widget request below is the primary instruction. Use this context to inform the data the widget shows — reference real values from the slide when they're relevant, rather than inventing substitutes.
Edge cases to handle explicitly

Slide is null or undefined. Return empty string. Don't add a context section.
Slide has no textZone. Title and closing slides have textZone, but be defensive. Return empty string if textZone.blocks is missing or empty.
Slide type is 'comparison'. Comparison slides don't have textZone — they have columns. Don't try to extract context from them. Return empty string. (Though in practice widget generation only happens on content slides, so this case shouldn't hit — but be defensive.)
Blocks with empty content. A block with content: '' or items array [] should be omitted from the output. Don't emit "Section: " with nothing after it.
Divider blocks. Skip entirely.
Title block content with line breaks. \n characters in title content should become spaces in the prompt (prompt is plain text, not HTML). Don't pass raw newlines that could confuse the AI about prompt structure.

Verification
Two manual tests:

Fully-authored slide. Create a content slide, fill in eyebrow ("Pipeline Health"), title ("Q3 Forecast"), lede, three bullets with real text, two stats. Click Generate Widget. Inspect the prompt in the paste-flow step 1 — the "Slide Context" section should appear and contain all the authored text. The generated widget should reference this content.
Empty content slide. Create a fresh content slide (placeholder text only). Generate a widget. Prompt should include placeholder text as context (acceptable — the spec's "edge case to flag" about placeholder mode). Widget should be generic.
Smoke test: comparison slide doesn't crash anything. Navigate to a comparison slide. We don't generate widgets on comparison slides so this is just a "nothing breaks" check.

Change 3 — Explicit export detection in drill-through init
Per Max's decision: do not use the window.parent !== window heuristic. Make it explicit via a renderer parameter.
Current state
renderSlide(slide, slideIndex, kitId) is called from two places:

src/components/LivePreview.jsx (editor preview)
src/templates/exporter.js (standalone HTML export)

The drill-through init in renderComparisonDrillScript currently calls setActive(firstClickable.getAttribute('data-drill-id')) unconditionally, which races with RESTORE_STATE on first render and also defeats the layered-reveal pattern in export.
Target behavior

Preview context: auto-select first clickable item (current behavior — authors need to see the populated state).
Export context: no initial selection. Drill-target renders a placeholder ("Click an item to view detail").

Changes
src/lib/slideRenderer.js
Add a context parameter to renderSlide:
jsexport function renderSlide(slide, slideIndex, kitId, context = 'preview') {
  // ...
  case 'comparison': return renderComparisonSlide(slide, slideIndex, kitClass, context)
  // ...
}
Default to 'preview' for safety — any caller that forgets to pass the arg gets the more permissive behavior, not an accidentally-blank export.
Thread context through renderComparisonSlide → renderComparisonDrillScript(slideId, context).
In renderComparisonDrillScript, branch the init block:
js// Initial render — context-dependent
if (${JSON.stringify(context)} === 'preview') {
  var firstClickable = section.querySelector('.cmp-clickable');
  if (firstClickable) {
    setActive(firstClickable.getAttribute('data-drill-id'));
  } else {
    renderDetail(null);
  }
} else {
  // Export context — show placeholder, wait for click
  renderDetail(null);
}
Note the JSON.stringify(context) — context is a build-time value being embedded into a runtime script string, so it needs to be properly quoted.
src/components/LivePreview.jsx
Update the renderSlide call in buildPreviewHtml:
jsconst slideHtml = renderSlide(slide, 0, theme.kitId, 'preview')
src/templates/exporter.js
Update the renderSlide call in exportDeliverable:
jsconst slidesHtml = slides.map((s, i) => renderSlide(s, i, theme.kitId, 'export')).join('\n')
Edge cases

renderDetail(null) already exists in renderComparisonDrillScript and handles the empty-state placeholder ("Click an item to view details"). You should not need to add new rendering code, just change when it's called.
STATE_CHANGED postMessage on init. Currently setActive posts STATE_CHANGED synchronously, which is part of the backlog snap-back bug. For Change 3, we do NOT need to fix that bug — it's a separate backlog item. Just preserve the current preview behavior. In export context, setActive never runs on init, so the bug is moot there anyway.
activeDrillItem still needs to be restorable in preview. The existing RESTORE_STATE listener stays untouched. A user who clicks item 3, then edits text, should still see item 3 restored. Export HTML doesn't have a parent window so RESTORE_STATE messages never arrive — but leaving the listener in the export script is harmless.

Verification

Preview unchanged. Open a Mode B comparison slide in the editor. First clickable item is auto-selected, drill-target shows its detail. Click item 3. Edit slide text. Preview rebuilds — item 3's detail stays visible (existing RESTORE_STATE behavior is preserved).
Export shows placeholder. Export HTML. Open the file. Navigate to Mode B slide. Drill-target column shows "Click an item to view details" (or equivalent). Click any item. Detail appears.
Test every drill-through template. The six comparison templates that include drill-through are: browse-inspect, roles-responsibilities, fixed-interactive. Create one of each, export, verify each shows placeholder on export.

Files touched — consolidated
FileWhat changessrc/App.jsxPass currentSlide to DemoEditorsrc/components/DemoEditor.jsxAccept slide prop, pass to buildSystemPromptsrc/lib/promptBuilder.jsNew formatSlideContext(slide) helper, threaded into prompt bodysrc/lib/slideRenderer.jsrenderSlide accepts context, threaded to drill script; init branchsrc/components/LivePreview.jsxPass 'preview' to renderSlidesrc/templates/exporter.jsPass 'export' to renderSlide
Untouched. dataModel.js (no shape change), constraintFramework.js (the rulebook itself doesn't change — only the prompt assembly does), all comparison editor components, kit files, CSS.
Commit messages
Small, honest, one-per-concern. Suggest:

Phase 2.1a: pass slide context into widget generation prompt
Phase 2.1a: explicit context param in renderSlide; export shows drill placeholder

Not "Phase 2.1a done" or "various fixes." Each commit should be independently revertable.
What's NOT in scope here

Layout selector (Phase 2.1b, separate round)
Fixing the drill-through default-state snap-back bug (backlog)
Any change to constraintFramework.js rulebook text
Any data model change
Any CSS change
Quick Edit changes

If you find yourself touching any of these, stop and ask.
When you're done
Report back with:

What changed (list of commits)
Any deviations from this spec and why
Any edge cases you hit that this spec didn't anticipate
What you tested manually

Max will do the verification pass against both change sections above.