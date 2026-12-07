# Dex: Deliverable Builder

Slide decks are still built for paper: static, crowded, and hard to explore.
Dex is an editor for building **interactive HTML presentations**, where a
crowded timeline or data table becomes a clean slide you can click into.

<!-- Add a screenshot or GIF of the editor here -->

## What it does

- **Three-pane editor:** slide list, content editor, and a live preview that
  updates as you type.
- **AI-generated demo widgets:** describe an interactive chart, table, or
  dashboard, and Dex assembles a constrained prompt to generate it. Refine
  the widget in plain English without losing manual edits.
- **Quick Edit:** generated widgets expose a structured `EDITABLE` model, so
  numbers and labels can be edited directly without regenerating.
- **Comparison and drill-through slides:** multi-column slides where each
  column opens into detail.
- **Brand kits:** six theme presets (colors, fonts, and an aesthetic brief
  that also steers the AI), each fully customizable.
- **Portable output:** save work as JSON, export a single standalone HTML
  file that runs anywhere with no server.

## How it was built

Dex was built with an agent-driven workflow:

- **Claude Code** as the builder, working from written specs and handoff
  documents with explicit acceptance checks.
- A **research agent** studying how presentations are designed and used.
- A **skeptic agent** challenging design and architecture decisions before
  they were committed.
- **Adversarial QA** designed to break layouts and catch lost work.

See [DEV-PROCESS.md](./DEV-PROCESS.md) for the full workflow, and the
`phase2-*` documents for real specs and handoffs from the build.

## Architecture

- React + Vite, no backend.
- One shared renderer (`src/lib/slideRenderer.js`) drives both the live
  preview and the HTML export, so what you see is what ships.
- AI providers sit behind a swappable interface (`src/lib/useProvider.js`):
  a manual paste flow for development, with a direct API provider stubbed in.
- Widget quality is governed by a constraint framework and few-shot examples
  (`src/lib/constraintFramework.js`) assembled into one system prompt.
- Widget state (active tabs, filters) survives live-preview rebuilds through
  a `postMessage` protocol.

[CLAUDE.md](./CLAUDE.md) has the detailed architecture notes.

## Quick start

```bash
npm install
npm run dev
```

The browser opens to http://localhost:5173. New to Node? See
[SETUP.md](./SETUP.md).

## Status

Working MVP. Development is paused: a major AI vendor shipped an overlapping
product, so further investment was deprioritized. Known issues and parked
scope are tracked in [phase2-backlog.md](./phase2-backlog.md).
