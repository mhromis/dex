# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

A single-page React + Vite editor for authoring interactive HTML deliverables — slide decks with embedded interactive demo widgets — for client-facing presentations. No backend. The editor produces JSON (for saving/reloading) and standalone HTML (the shipped artifact).

## Commands

- `npm install` — install dependencies
- `npm run dev` — Vite dev server on http://localhost:5173 (auto-opens browser)
- `npm run build` — production build (rarely needed; deliverables are exported as standalone HTML, not deployed)
- `npm run preview` — preview a production build

No test runner, linter, or typechecker is configured. There is no CI.

## Dev workflow

See DEV-PROCESS.md for how code is written, committed, and pushed in this repo — including the Claude Code workflow, common git commands, and recovery procedures when things go wrong.

## Architecture

### The deliverable is the central data structure
Everything in the editor mutates a single `deliverable` JSON object owned by `App.jsx`. Shape and factories live in `src/lib/dataModel.js`. Save = serialize that object; Load = parse + migrate it; Export HTML = render it. When adding features, think in terms of the deliverable shape first, then UI.

### Slides come in three types
- `title` and `closing` — text blocks only (eyebrow/title/lede). `demoZone` is `null`.
- `content` — side-by-side text + AI-generated demo widget. Has `textZone.blocks` and `demoZone`.
- `comparison` — multi-column structured slides authored from starter templates (`COMPARISON_TEMPLATES`). No AI, no refinement — hand-authored only. Supports `static` and `drillthrough` modes.

### Three rendering surfaces share one renderer
`src/lib/slideRenderer.js` produces the HTML for a slide. Both the live preview (`LivePreview.jsx`, rendered into a sandboxed iframe) and the exporter (`src/templates/exporter.js`, producing standalone HTML) call into it. Keep rendering logic there, not in UI components, so editor and export stay in sync.

### Theming is kit-driven
`src/lib/brandKits.js` defines a handful of presets (Editorial, Modern Tech, etc.). Each kit supplies a full color/font preset plus an `aesthetic` description used in the AI prompt. Picking a kit writes its preset into `deliverable.theme`; the user can then customize individual values. Slide CSS is in `src/templates/slideTemplate.js` — base styles parameterized by CSS variables, with `.kit-{id}` selectors for per-kit overrides. Adding a kit means: entry in `BRAND_KITS` + `.kit-{id}` CSS rules.

### AI widget generation is provider-abstracted
`src/lib/useProvider.js` is the single swap point between providers. Providers implement the `providerInterface.js` contract (`generate`, `submitResponse`, `mode`). V1 default is `manualPasteProvider` (mode `manual`): assembles a prompt for the user to paste into claude.ai and paste the response back. `anthropicApiProvider` is a stub for a future direct-API path. The editor checks `provider.mode` to decide between paste flow and direct generation.

### Prompt assembly is centralized
`src/lib/promptBuilder.js` composes the system prompt from five parts: core constraints, active kit aesthetic, category guide, theme colors, and few-shot examples. Both providers receive identical prompts — only transport differs. The rulebook itself lives in `src/lib/constraintFramework.js` (`CORE_CONSTRAINTS` + few-shots + category guides). Editing this file is the highest-leverage way to change widget output quality.

### EDITABLE convention enables Quick Edit
Generated widgets must expose a top-level `EDITABLE` object inside their IIFE, with every section tagged by a `__type` field (e.g. `'header'`, `'kpis'`, `'table'`). `widgetParser.js` reads these tags to build a structured model; `widgetPatcher.js` writes user edits back by path (e.g. `['kpis','items',2,'value']`) and re-serializes EDITABLE into the widget source. This is why refinements preserve manual edits — the provider re-sends the current widget source, not the last-generated version. Untagged/legacy widgets fall back to heuristic inference.

### Runtime state preservation via postMessage
The live-preview iframe rebuilds on every edit, which would normally reset widget state (active tab, filter). `LivePreview.jsx` maintains a module-level `slideRuntimeState` Map keyed by slide id. Widgets post `STATE_CHANGED` when their filter changes; the preview replays the last state via `RESTORE_STATE` after each iframe load. Comparison drill-through slides use the same protocol. The constraint framework requires new widgets to implement this — older widgets will snap back on edit until regenerated.

### Forward-only migrations on load
`App.jsx` `handleFileSelected` runs migrations unconditionally when loading JSON (e.g. `migrateComparisonSlide`, default `kitId` for pre-kit saves). Migrations are idempotent and one-way — files saved by newer builds are not guaranteed to open in older builds. That tradeoff is accepted.

## Conventions

- No TypeScript. Plain JSX + JS modules.
- Files lead with a banner-style comment block explaining purpose; preserve that style when editing.
- Stable block/slide IDs are required for React keys during reordering — use the `newId` helper in `dataModel.js`.
- All user-typed text that flows into rendered HTML must go through `escapeHtml` in `slideRenderer.js`. Widget HTML from the AI is trusted and inserted as-is.
- `.env.local` holds the Anthropic API key when the API provider is enabled (never committed; already in `.gitignore`).

## Setup for new developers

Prerequisites: Node 18+, npm, and git.

First-time setup:
1. `git clone <repo-url> && cd deliverable-builder`
2. `npm install`
3. `npm run dev` — opens http://localhost:5173 automatically

## Known-parked bugs and scope notes

See `phase2-backlog.md` for deferred bugs (comparison drill-through snap-back, QuickEdit cross-state snap-back, widget prompt persistence) and Phase 2 scope items. These are intentionally not fixed — check the backlog before spending time on what might be a parking-lot item.
