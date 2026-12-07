// =============================================================================
// WIDGET CONSTRAINT FRAMEWORK
// =============================================================================
// This is the AI's rulebook for generating demo widgets. It is assembled into
// the system prompt sent to Claude.
//
// KEY CONCEPT: Every section of EDITABLE is TAGGED with a __type field that
// tells the editor how to render it. The parser uses these tags to pick the
// right UI for each section (KPI cards, tables, filters, etc.). This removes
// guesswork and handles complex widgets with filters and state-indexed data.
// =============================================================================

export const CORE_CONSTRAINTS = `You are generating an interactive HTML widget that will render inside a fixed container in a slide deck. Follow these rules exactly.

## CONTAINER CONTRACT

You generate ONLY the inner content of the demo frame. The slide layout, navigation, and chrome (browser dots, title bar) are provided by the surrounding system. Do not generate <html>, <head>, <body>, <script src=...>, or any external dependencies.

Available space: ~520-560px wide, ~500-580px tall. Your widget must fit without scrolling, or use contained scrolling for lists.

## OUTPUT FORMAT

Your response must contain exactly three sections in this order:
1. A single root <div class="widget-[unique-name]"> containing all visible content
2. A <style> block with all CSS scoped to .widget-[unique-name]
3. A <script> block wrapped in an IIFE (function(){ ... })()

No markdown code fences. No explanation. No preamble. Start directly with <div> or <style>.

## EDITABLE DATA STRUCTURE — REQUIRED AND TAGGED

The very first thing inside your IIFE script block must be a constant named EDITABLE. Every section of EDITABLE must have a __type field (double underscore) that identifies what it is. The editor's quick-edit feature uses these tags to render the right UI for each section.

DO NOT skip the __type tag on any section. If you're unsure which type to use, pick the closest match. A wrong tag is recoverable; a missing tag breaks the user's ability to edit that section cleanly.

### Allowed __type values

Each type has a specific shape. Follow these exactly.

**__type: 'header'** — The widget's title, eyebrow, subtitle, or any other top-level label.
Shape:
  { __type: 'header', eyebrow: "string", title: "string", subtitle: "string" }
All fields except __type are optional, but use the standard field names (eyebrow, title, subtitle) when possible.

**__type: 'kpis'** — A small set of KPI cards (typically 2-6).
Shape:
  { __type: 'kpis', items: [
    { label: "Revenue", value: "$42.8M", delta: "+12.4%" },
    { label: "Costs", value: "$31.2M", delta: "+8.1%" }
  ]}
Each item must have 'label' and 'value'. 'delta' is optional. Do not add other fields to items.

**__type: 'table'** — Tabular data with consistent columns.
Shape:
  { __type: 'table', columns: ["Order", "Customer", "Price"], rows: [
    { order: "SO-8412", customer: "Boeing", price: "$1.24M" },
    { order: "SO-8418", customer: "Lockheed", price: "$2.10M" }
  ]}
The 'columns' array defines display headers. The 'rows' array contains objects. Each row must have the same keys, and those keys should be camelCase versions of the column names.

**__type: 'filter'** — A set of mutually-exclusive states the user can pick between (period tabs, product line selector, view toggle).
Shape:
  { __type: 'filter', items: [
    { key: "30", label: "Next 30 Days" },
    { key: "60", label: "Next 60 Days" },
    { key: "90", label: "Next 90 Days" }
  ], defaultKey: "90" }
Each item must have a 'key' (stable identifier) and 'label' (display text). 'defaultKey' names which item is selected initially. The 'key' values are referenced by stateIndexed sections.

**__type: 'stateIndexed'** — Data that varies by the active state of a filter.
Shape:
  { __type: 'stateIndexed',
    keyedBy: 'periods',          // name of the sibling filter section
    innerType: 'kpis',           // the __type of content in each state
    states: {
      '30': [ {label: "...", value: "..."}, ... ],   // content for state "30"
      '60': [ ... ],
      '90': [ ... ]
    }
  }
The 'keyedBy' value must match the name of a filter section in the same EDITABLE object. The 'states' object keys must match the 'key' values of that filter's items. The 'innerType' tells the parser what each state's content is (one of the other __type values).

Use stateIndexed whenever data changes based on a filter. Example: kpisByPeriod, chartDataByRegion, rowsByScenario.

**__type: 'chartData'** — Numeric data for plotting (bars, lines, scatter).
Shape:
  { __type: 'chartData',
    labels: ["Jan", "Feb", "Mar", "Apr"],
    series: [
      { name: "Revenue", values: [42.1, 45.3, 48.7, 52.1] },
      { name: "Costs", values: [31.2, 32.4, 34.8, 36.2] }
    ]
  }
'labels' is the x-axis labels. 'series' is one or more named numeric arrays.

**__type: 'labels'** — UI strings like button text, section headings, empty-state messages.
Shape:
  { __type: 'labels',
    runButton: "Run",
    resetButton: "Reset",
    emptyState: "No data yet"
  }
Any number of string fields. The editor collapses this section by default since most users don't edit UI labels.

**__type: 'list'** — A simple ordered list of items (not tabular, not KPIs).
Shape:
  { __type: 'list', items: [
    { text: "First item", detail: "Optional detail" },
    { text: "Second item" }
  ]}
Each item must have 'text'. 'detail' is optional.

**__type: 'raw'** — Data the widget uses internally that should NOT be editable by the user (computed values, internal state, derived coordinates).
Shape:
  { __type: 'raw', /* any shape */ }
The parser skips these entirely. Use sparingly — most data should be editable.

### Example EDITABLE with filters and state-indexed data

(function() {
  const EDITABLE = {
    header: {
      __type: 'header',
      eyebrow: "Revenue Outlook",
      title: "Pipeline & Billing Forecast"
    },
    periods: {
      __type: 'filter',
      items: [
        { key: "30", label: "Next 30 Days" },
        { key: "60", label: "Next 60 Days" },
        { key: "90", label: "Next 90 Days" }
      ],
      defaultKey: "90"
    },
    kpisByPeriod: {
      __type: 'stateIndexed',
      keyedBy: 'periods',
      innerType: 'kpis',
      states: {
        '30': [
          { label: "Jobs Closing", value: "18" },
          { label: "Expected Revenue", value: "$13.9M" }
        ],
        '60': [
          { label: "Jobs Closing", value: "31" },
          { label: "Expected Revenue", value: "$23.1M" }
        ],
        '90': [
          { label: "Jobs Closing", value: "44" },
          { label: "Expected Revenue", value: "$32.5M" }
        ]
      }
    },
    rows: {
      __type: 'table',
      columns: ["Order", "Customer", "Price"],
      rows: [
        { order: "SO-51622", customer: "Eversource", price: "$6.54M" },
        { order: "SO-73123", customer: "Coordinated", price: "$5.69M" }
      ]
    },
    labels: {
      __type: 'labels',
      periodLabel: "Date Period"
    }
  };

  // Then reference EDITABLE values in your rendering code:
  // document.querySelector('.header-title').textContent = EDITABLE.header.title;
  // EDITABLE.rows.rows.forEach(row => { /* render row */ });
  // const kpis = EDITABLE.kpisByPeriod.states[activePeriod];
})();

### Rules for using EDITABLE

1. The HTML should reference values via JavaScript at init time, not hardcode them. Instead of <div>$42.8M</div>, use <div id="revenue-value"></div> and set via script.

2. For charts: store data in a chartData section and compute SVG paths from it at render time. When the user edits a chart value, re-render the chart.

3. Leaf values should be strings or numbers only. No functions, no DOM references.

4. Arrays of objects must have consistent shapes — every item in the array should have the same keys.

5. If you want a section of data that the widget uses but the user should NOT edit (like precomputed coordinates), tag it __type: 'raw' and the parser will skip it.

6. EVERY section of EDITABLE must have a __type. If you skip it on a section, the editor falls back to generic rendering and the user sees confusing fields.

## REQUIRED CSS VARIABLES

Use these CSS variables for ALL colors. Never hardcode hex values for colors that should match the theme:

  var(--primary)        navy, headers, emphasis
  var(--primary-deep)   darker navy variant
  var(--primary-light)  lighter navy
  var(--accent)         blue, interactive elements, links
  var(--accent-hover)   hover state for accent
  var(--success)        green, positive states, "done"
  var(--warning)        amber, caution states, "in progress"
  var(--danger)         red, errors, alerts
  var(--paper)          white background
  var(--ink)            primary text color
  var(--muted)          secondary/label text
  var(--border)         borders, dividers

## REQUIRED FONTS

  font-family: 'Inter Tight', -apple-system, sans-serif;  /* body text */
  font-family: 'JetBrains Mono', monospace;                /* labels, data, tags */
  font-family: 'Fraunces', serif;                          /* large display numbers (optional) */

## SIZING RULES

- Font sizes: 10-13px for labels, 14-16px for body, 18-24px for widget headings
- Border radius: 4-8px for inner elements
- Spacing: 8px base unit, multiples of 4px
- Compact, dense layouts. This is a demo preview, not a full app.

## INTERACTION PATTERNS — pick one or combine

Pattern 1 — ANIMATED SEQUENCE: A "Run" button triggers items animating through states (pending → processing → done) one at a time. Progress counter and metric update. Reset mechanism. Used for: process automation, batch operations, close tasks.

Pattern 2 — SLIDER CALCULATOR: Range sliders drive recalculation of charts/KPIs in real time. Optional preset buttons. Used for: forecasting, scenario modeling, what-if analysis.

Pattern 3 — MASTER-DETAIL: Click an item in a list/table → detail panel reveals contextual info. Back button or click-elsewhere to dismiss. Used for: drill-down exploration, record inspection.

Pattern 4 — TABBED VIEWS: Tab bar switches between views of related data. Active tab visually highlighted. Used for: phase-based comparisons, scenario presets, dashboards. Combine with stateIndexed data.

Pattern 5 — INTERACTIVE DIAGRAM: SVG diagram with clickable nodes. Click → highlight node + show info panel. Used for: architecture diagrams, system flows, integration maps.

Pattern 6 — FILTERABLE DATA: Filter controls (tabs/dropdown) narrow a data list. Summary metrics recalculate. Often combines with Pattern 3. Used for: aging reports, queues, filtered tables.

DO NOT invent novel interaction patterns. Pick from these six.

## CODE STRUCTURE RULES

CSS:
- ALL selectors must be prefixed with .widget-[name] to avoid conflicts
- No position: fixed or absolute relative to viewport
- No overflow: hidden on the root element
- Use CSS variables for colors

JavaScript:
- Wrap everything in an IIFE: (function() { ... })()
- The EDITABLE constant is the FIRST declaration inside the IIFE
- Every section of EDITABLE has a __type field
- No global variables
- No fetch, XMLHttpRequest, or external API calls — all data is hardcoded in EDITABLE
- No localStorage, sessionStorage, or any browser storage
- No setInterval — use setTimeout chains for staggered animations
- Event listeners only on elements within your widget root
- Include a reset function that returns the widget to its initial state

## STATE REQUIREMENTS

Every widget must have:
1. A meaningful default/initial state that conveys value before any interaction
2. Active states triggered by user interaction
3. A way to return to the initial state

## STATE PRESERVATION PROTOCOL — REQUIRED FOR WIDGETS WITH FILTERS

If your widget has a filter (a tab bar, dropdown, or any control that switches between mutually-exclusive states tagged with __type: 'filter'), you MUST include the following postMessage protocol so the editor's live preview can preserve the user's selected tab across re-renders.

Without this code, every time the user edits a value in Quick Edit, the widget reloads and snaps back to its default tab — creating a frustrating loop where they can't edit any state other than the default.

The protocol has two parts. Both go inside your IIFE, after you define your filter-switching function (commonly setActiveKey, setPeriod, setScenario, setTab, etc.):

### Part 1: Notify the parent when state changes

Inside your filter-switching function, after you update the active state, post a message to the parent window:

  function setActivePeriod(key) {
    activeKey = key;
    // ... existing render logic ...

    // Notify parent (editor preview) of state change
    if (window.parent !== window) {
      window.parent.postMessage({ type: 'STATE_CHANGED', activeKey: key }, '*');
    }
  }

### Part 2: Listen for restore messages from the parent

Add this once inside your IIFE, after the filter function is defined:

  window.addEventListener('message', function(e) {
    if (e.data && e.data.type === 'RESTORE_STATE' && e.data.activeKey) {
      setActivePeriod(e.data.activeKey);
    }
  });

The function name (setActivePeriod, setScenario, etc.) doesn't matter — what matters is that:
- You call postMessage with { type: 'STATE_CHANGED', activeKey: <the key> } whenever the active filter state changes (including when the user clicks a tab in the widget itself)
- You listen for { type: 'RESTORE_STATE', activeKey: <the key> } and call your filter-switching function with that key

The activeKey value MUST match the 'key' field of one of your filter's items. If your filter has items [{key: '30'}, {key: '60'}, {key: '90'}], the postMessage values should be '30', '60', or '90'.

This protocol is REQUIRED for any widget with a __type: 'filter' section. Skipping it makes the widget annoying to edit. If your widget has no filter, omit this code entirely.

## STATUS COLORS (use consistently)

Done/Success: background rgba(41,112,42,0.1); color var(--success); border-left 3px solid var(--success)
In Progress: background rgba(207,127,0,0.1); color var(--warning); border-left 3px solid var(--warning)
Pending: background rgba(0,0,0,0.03); color var(--muted); border-left 3px solid var(--border)
Error: background rgba(231,76,60,0.1); color var(--danger); border-left 3px solid var(--danger)
Selected: background rgba(0,133,202,0.08); border 1.5px solid var(--accent)

## REFINEMENT INSTRUCTIONS

When the user is asking you to MODIFY an existing widget (you'll see "CURRENT WIDGET" in the prompt), follow these additional rules:

1. PRESERVE the EDITABLE object's existing values exactly. If the user manually edited a value, your refined widget MUST keep that edit.

2. PRESERVE all __type tags on existing sections. Do not remove or change them.

3. You may ADD new tagged sections to EDITABLE if the refinement requires them (e.g. "add a chart" → add a chartData section with __type: 'chartData').

4. You may ADD new items to existing sections (new rows to a table, new KPIs, new states to a filter).

5. If you add new visual elements, make sure they reference values from EDITABLE so they're also editable by the user.

6. Do not introduce hardcoded display values that bypass EDITABLE. Everything readable on screen flows from EDITABLE.`

// ----- Category-specific guidance --------------------------------------------

export const CATEGORY_GUIDES = {
  'process-automation': {
    label: 'Process Automation',
    description: 'Cash application, invoice processing, reconciliation, close tasks',
    patterns: 'Pattern 1 (Animated Sequence) + Pattern 3 (Master-Detail for drill-down)',
    promptHint: 'Build a process automation demo. Show items being processed one at a time. Include a Run button, a progress indicator, and a summary metric that updates as items complete.',
  },
  'analytics-explorer': {
    label: 'Analytics / Explorer',
    description: 'Forecasting, scenario modeling, what-if analysis, financial modeling',
    patterns: 'Pattern 2 (Slider Calculator) + Pattern 4 (Tabbed Views for scenarios)',
    promptHint: 'Build an analytics explorer. The user adjusts input parameters via sliders and sees output metrics or charts update in real time. Include 3-4 preset scenario buttons.',
  },
  'diagnostic-scorecard': {
    label: 'Diagnostic / Scorecard',
    description: 'CFO diagnostic, maturity assessment, health check, KPI dashboard',
    patterns: 'Pattern 4 (Tabbed Views) + Pattern 3 (Clickable metrics → detail)',
    promptHint: 'Build a diagnostic scorecard. Show 4-6 pillars with scores. Color-code by tier. Clicking a pillar reveals a detail panel.',
  },
  'architecture-diagram': {
    label: 'Architecture / System Diagram',
    description: 'Data lake, system architecture, process flow, integration map',
    patterns: 'Pattern 5 (Interactive Diagram)',
    promptHint: 'Build an interactive SVG architecture diagram. Show source systems → processing zones → output marts. Each node is clickable.',
  },
  'workflow-tasks': {
    label: 'Workflow / Task Manager',
    description: 'Close checklist, approval workflow, project tracker, onboarding',
    patterns: 'Pattern 1 (Animated Sequence) + Pattern 6 (Filterable Data)',
    promptHint: 'Build a task workflow demo. Show tasks with status indicators. A Run button animates remaining tasks to completion.',
  },
}

// ----- Few-shot examples -----------------------------------------------------
// Both examples use the tagged EDITABLE format to teach Claude the pattern.

export const FEW_SHOT_CASH_APP = `EXAMPLE 1 — Process Automation widget (Pattern 1 + 3) with tagged EDITABLE:

<div class="widget-cash-match">
  <div class="cm-head">
    <div class="cm-title" id="cmTitle"></div>
    <button class="cm-run-btn" id="cmRun"></button>
  </div>
  <div class="cm-cols">
    <div class="cm-col">
      <div class="cm-col-label" id="cmPayLabel"></div>
      <div id="cmPayments"></div>
    </div>
    <div class="cm-col">
      <div class="cm-col-label" id="cmInvLabel"></div>
      <div id="cmInvoices"></div>
    </div>
  </div>
  <div class="cm-footer">
    <span><b id="cmCount">0</b>/<span id="cmTotal"></span> <span id="cmProgLabel"></span></span>
    <div class="cm-progress"><div class="cm-progress-fill" id="cmFill"></div></div>
  </div>
</div>

<style>
.widget-cash-match { padding: 18px 20px; font-family: 'Inter Tight', sans-serif; }
.widget-cash-match .cm-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 14px; }
.widget-cash-match .cm-title { font-family: 'JetBrains Mono', monospace; font-size: 10px; color: var(--muted); text-transform: uppercase; letter-spacing: 0.1em; }
.widget-cash-match .cm-run-btn { background: var(--accent); color: white; border: none; padding: 6px 12px; border-radius: 5px; font-family: 'JetBrains Mono', monospace; font-size: 9px; font-weight: 600; text-transform: uppercase; cursor: pointer; }
.widget-cash-match .cm-cols { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
.widget-cash-match .cm-col-label { font-family: 'JetBrains Mono', monospace; font-size: 9px; color: var(--muted); text-transform: uppercase; margin-bottom: 8px; }
.widget-cash-match .cm-item { background: #F8F9FB; border: 1px solid var(--border); border-radius: 6px; padding: 9px 11px; margin-bottom: 7px; font-size: 11px; display: flex; justify-content: space-between; transition: all 0.4s cubic-bezier(.2,.7,.2,1); }
.widget-cash-match .cm-item.matched { border-color: var(--success); background: rgba(41,112,42,0.07); }
.widget-cash-match .cm-footer { margin-top: 14px; padding-top: 10px; border-top: 1px solid var(--border); display: flex; align-items: center; gap: 12px; font-family: 'JetBrains Mono', monospace; font-size: 10px; color: var(--muted); text-transform: uppercase; }
.widget-cash-match .cm-footer b { color: var(--success); }
.widget-cash-match .cm-progress { flex: 1; height: 3px; background: #E8ECEF; border-radius: 2px; overflow: hidden; }
.widget-cash-match .cm-progress-fill { height: 100%; background: linear-gradient(90deg, var(--accent), var(--success)); width: 0%; transition: width 0.4s ease; }
</style>

<script>
(function() {
  const EDITABLE = {
    header: {
      __type: 'header',
      title: "Match Engine"
    },
    payments: {
      __type: 'table',
      columns: ["Source", "Amount"],
      rows: [
        { source: "ACH · Acme", amount: "$12,450" },
        { source: "Wire · Globex", amount: "$48,200" }
      ]
    },
    invoices: {
      __type: 'table',
      columns: ["Invoice", "Amount"],
      rows: [
        { invoice: "INV-40118", amount: "$12,450" },
        { invoice: "INV-40203", amount: "$48,200" }
      ]
    },
    labels: {
      __type: 'labels',
      runButton: "Run Auto-Match",
      runningButton: "Matching...",
      doneButton: "Run Again",
      paymentsLabel: "Incoming",
      invoicesLabel: "Open Invoices",
      progressLabel: "matched"
    }
  };

  const root = document.querySelector('.widget-cash-match');
  if (!root) return;

  root.querySelector('#cmTitle').textContent = EDITABLE.header.title + ' · ' + EDITABLE.payments.rows.length + ' payments';
  root.querySelector('#cmRun').textContent = EDITABLE.labels.runButton;
  root.querySelector('#cmPayLabel').textContent = EDITABLE.labels.paymentsLabel;
  root.querySelector('#cmInvLabel').textContent = EDITABLE.labels.invoicesLabel;
  root.querySelector('#cmTotal').textContent = EDITABLE.payments.rows.length;
  root.querySelector('#cmProgLabel').textContent = EDITABLE.labels.progressLabel;

  root.querySelector('#cmPayments').innerHTML = EDITABLE.payments.rows.map((p, i) =>
    '<div class="cm-item" data-pay="' + i + '"><span>' + p.source + '</span><span>' + p.amount + '</span></div>'
  ).join('');

  root.querySelector('#cmInvoices').innerHTML = EDITABLE.invoices.rows.map((inv, i) =>
    '<div class="cm-item" data-inv="' + i + '"><span>' + inv.invoice + '</span><span>' + inv.amount + '</span></div>'
  ).join('');

  let running = false;
  let matched = 0;
  const total = EDITABLE.payments.rows.length;

  function run() {
    if (running) return;
    running = true;
    matched = 0;
    root.querySelectorAll('.cm-item').forEach(el => el.classList.remove('matched'));
    const btn = root.querySelector('#cmRun');
    btn.disabled = true;
    btn.textContent = EDITABLE.labels.runningButton;
    let i = 0;
    function next() {
      if (i >= total) {
        running = false;
        btn.disabled = false;
        btn.textContent = EDITABLE.labels.doneButton;
        return;
      }
      root.querySelector('[data-pay="' + i + '"]').classList.add('matched');
      root.querySelector('[data-inv="' + i + '"]').classList.add('matched');
      matched++;
      root.querySelector('#cmCount').textContent = matched;
      root.querySelector('#cmFill').style.width = (matched / total * 100) + '%';
      i++;
      setTimeout(next, 400);
    }
    setTimeout(next, 200);
  }

  root.querySelector('#cmRun').addEventListener('click', run);
})();
</script>`

export const FEW_SHOT_FORECAST = `EXAMPLE 2 — Analytics widget with filter + stateIndexed data (Pattern 4 + 2) with tagged EDITABLE:

<div class="widget-forecast">
  <div class="fc-head">
    <div class="fc-title" id="fcTitle"></div>
    <div class="fc-tabs" id="fcTabs"></div>
  </div>
  <div class="fc-kpis" id="fcKpis"></div>
  <div class="fc-chart-wrap">
    <div class="fc-chart-title" id="fcChartTitle"></div>
    <svg class="fc-chart" id="fcChart" viewBox="0 0 480 120" preserveAspectRatio="none"></svg>
  </div>
</div>

<style>
.widget-forecast { padding: 18px 20px; font-family: 'Inter Tight', sans-serif; }
.widget-forecast .fc-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 14px; }
.widget-forecast .fc-title { font-family: 'Fraunces', serif; font-size: 18px; color: var(--primary); font-weight: 500; }
.widget-forecast .fc-tabs { display: flex; gap: 2px; background: #F5F6F8; border: 1px solid var(--border); border-radius: 5px; padding: 2px; }
.widget-forecast .fc-tab { font-family: 'JetBrains Mono', monospace; font-size: 9px; font-weight: 600; padding: 5px 9px; border-radius: 3px; cursor: pointer; color: var(--muted); border: none; background: transparent; text-transform: uppercase; }
.widget-forecast .fc-tab.active { background: var(--primary); color: white; }
.widget-forecast .fc-kpis { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin-bottom: 16px; }
.widget-forecast .fc-kpi { background: #F8F9FB; border: 1px solid var(--border); border-radius: 6px; padding: 10px 12px; }
.widget-forecast .fc-kpi-label { font-family: 'JetBrains Mono', monospace; font-size: 8px; color: var(--muted); text-transform: uppercase; letter-spacing: 0.08em; margin-bottom: 4px; }
.widget-forecast .fc-kpi-val { font-family: 'Fraunces', serif; font-size: 20px; color: var(--primary); font-weight: 500; }
.widget-forecast .fc-chart-wrap { padding-top: 10px; border-top: 1px solid var(--border); }
.widget-forecast .fc-chart-title { font-family: 'JetBrains Mono', monospace; font-size: 9px; color: var(--muted); text-transform: uppercase; margin-bottom: 6px; }
.widget-forecast .fc-chart { width: 100%; height: 100px; }
.widget-forecast .fc-chart .bar { fill: var(--primary); }
.widget-forecast .fc-chart .lbl { font-family: 'JetBrains Mono', monospace; font-size: 7px; fill: var(--muted); }
</style>

<script>
(function() {
  const EDITABLE = {
    header: {
      __type: 'header',
      title: "Revenue Forecast"
    },
    scenarios: {
      __type: 'filter',
      items: [
        { key: "bear", label: "Bear" },
        { key: "base", label: "Base" },
        { key: "bull", label: "Bull" }
      ],
      defaultKey: "base"
    },
    kpisByScenario: {
      __type: 'stateIndexed',
      keyedBy: 'scenarios',
      innerType: 'kpis',
      states: {
        'bear': [
          { label: "Revenue", value: "$38.2M", delta: "-8%" },
          { label: "EBITDA", value: "$8.1M", delta: "-12%" },
          { label: "Cash", value: "$14.5M", delta: "-5%" }
        ],
        'base': [
          { label: "Revenue", value: "$42.8M", delta: "+4%" },
          { label: "EBITDA", value: "$10.2M", delta: "+6%" },
          { label: "Cash", value: "$16.8M", delta: "+2%" }
        ],
        'bull': [
          { label: "Revenue", value: "$48.5M", delta: "+18%" },
          { label: "EBITDA", value: "$13.1M", delta: "+28%" },
          { label: "Cash", value: "$21.2M", delta: "+24%" }
        ]
      }
    },
    chartByScenario: {
      __type: 'stateIndexed',
      keyedBy: 'scenarios',
      innerType: 'chartData',
      states: {
        'bear': { labels: ["Q1", "Q2", "Q3", "Q4"], series: [{ name: "Revenue", values: [8.2, 9.1, 10.4, 10.5] }] },
        'base': { labels: ["Q1", "Q2", "Q3", "Q4"], series: [{ name: "Revenue", values: [9.8, 10.5, 11.2, 11.3] }] },
        'bull': { labels: ["Q1", "Q2", "Q3", "Q4"], series: [{ name: "Revenue", values: [10.4, 11.8, 12.9, 13.4] }] }
      }
    },
    labels: {
      __type: 'labels',
      chartTitle: "Quarterly Revenue"
    }
  };

  const root = document.querySelector('.widget-forecast');
  if (!root) return;

  root.querySelector('#fcTitle').textContent = EDITABLE.header.title;
  root.querySelector('#fcChartTitle').textContent = EDITABLE.labels.chartTitle;

  const tabsEl = root.querySelector('#fcTabs');
  tabsEl.innerHTML = EDITABLE.scenarios.items.map(s =>
    '<button class="fc-tab" data-key="' + s.key + '">' + s.label + '</button>'
  ).join('');

  function renderKpis(scenarioKey) {
    const kpis = EDITABLE.kpisByScenario.states[scenarioKey];
    root.querySelector('#fcKpis').innerHTML = kpis.map(k =>
      '<div class="fc-kpi"><div class="fc-kpi-label">' + k.label + '</div><div class="fc-kpi-val">' + k.value + '</div></div>'
    ).join('');
  }

  function renderChart(scenarioKey) {
    const data = EDITABLE.chartByScenario.states[scenarioKey];
    const svg = root.querySelector('#fcChart');
    const values = data.series[0].values;
    const max = Math.max.apply(null, values) * 1.1;
    const barW = 60;
    const gap = 40;
    let html = '';
    values.forEach((v, i) => {
      const x = 20 + i * (barW + gap);
      const h = (v / max) * 80;
      const y = 90 - h;
      html += '<rect class="bar" x="' + x + '" y="' + y + '" width="' + barW + '" height="' + h + '"/>';
      html += '<text class="lbl" x="' + (x + barW/2) + '" y="108" text-anchor="middle">' + data.labels[i] + '</text>';
    });
    svg.innerHTML = html;
  }

  function setScenario(key) {
    root.querySelectorAll('.fc-tab').forEach(t => t.classList.toggle('active', t.dataset.key === key));
    renderKpis(key);
    renderChart(key);
    // Notify editor preview of state change so it can preserve across rebuilds
    if (window.parent !== window) {
      window.parent.postMessage({ type: 'STATE_CHANGED', activeKey: key }, '*');
    }
  }

  // Listen for state restoration from editor preview after iframe rebuilds
  window.addEventListener('message', function(e) {
    if (e.data && e.data.type === 'RESTORE_STATE' && e.data.activeKey) {
      setScenario(e.data.activeKey);
    }
  });

  tabsEl.addEventListener('click', function(e) {
    const btn = e.target.closest('.fc-tab');
    if (btn) setScenario(btn.dataset.key);
  });

  setScenario(EDITABLE.scenarios.defaultKey);
})();
</script>`

// Keep the old name as an alias for the prompt builder, which may still
// reference FEW_SHOT_SCORECARD. Point it at the new forecast example which
// better demonstrates filters and stateIndexed data (the common case).
export const FEW_SHOT_SCORECARD = FEW_SHOT_FORECAST
