// =============================================================================
// DATA MODEL
// =============================================================================
// A "deliverable" is a JSON document. The editor reads/writes it; the exporter
// consumes it. The shape mirrors the brief's spec — anything that needs to
// persist (text blocks, widget code, theme, conversation history) lives here.
// =============================================================================

export const DEFAULT_THEME = {
  // kitId is null on a fresh deliverable so the kit picker shows on first launch.
  // Once the user picks a kit, this gets set and the picker stops blocking.
  kitId: null,
  primaryColor: '#002B49',
  primaryDeep: '#001d33',
  primaryLight: '#5E8AB4',
  accentColor: '#0085CA',
  accentHover: '#0074b3',
  successColor: '#29702A',
  warningColor: '#CF7F00',
  dangerColor: '#c0392b',
  paperColor: '#FFFFFF',
  inkColor: '#1a1a1a',
  mutedColor: '#6b7280',
  borderColor: '#D9D9D9',
  fontHeading: 'Fraunces',
  fontBody: 'Inter Tight',
  fontMono: 'JetBrains Mono',
  companyName: 'Your Company',
  logoDataUri: null,
}

// ----- Block factories -------------------------------------------------------
// Each function returns a fresh block of the given type with placeholder text.
// Blocks always have a stable id so React can key them during reordering.

let _idCounter = 0
const newId = (prefix) => `${prefix}-${Date.now()}-${++_idCounter}`

export const newEyebrowBlock = () => ({
  id: newId('blk'),
  type: 'eyebrow',
  content: 'Section Label',
})

export const newTitleBlock = () => ({
  id: newId('blk'),
  type: 'title',
  content: 'Your headline goes here.',
})

export const newLedeBlock = () => ({
  id: newId('blk'),
  type: 'lede',
  content: 'A short paragraph that explains the value proposition in plain language.',
})

export const newBulletsBlock = () => ({
  id: newId('blk'),
  type: 'bullets',
  items: [
    { id: newId('bul'), text: 'First key point', detail: null },
    { id: newId('bul'), text: 'Second key point', detail: null },
    { id: newId('bul'), text: 'Third key point', detail: null },
  ],
})

export const newStatsBlock = () => ({
  id: newId('blk'),
  type: 'stats',
  items: [
    { id: newId('stat'), value: '00%', label: 'Metric one' },
    { id: newId('stat'), value: '0×', label: 'Metric two' },
    { id: newId('stat'), value: '00%', label: 'Metric three' },
  ],
})

export const newDividerBlock = () => ({
  id: newId('blk'),
  type: 'divider',
})

export const BLOCK_FACTORIES = {
  eyebrow: newEyebrowBlock,
  title: newTitleBlock,
  lede: newLedeBlock,
  bullets: newBulletsBlock,
  stats: newStatsBlock,
  divider: newDividerBlock,
}

export const BLOCK_LABELS = {
  eyebrow: 'Eyebrow',
  title: 'Title',
  lede: 'Lede',
  bullets: 'Bullet List',
  stats: 'Stat Row',
  divider: 'Divider',
}

// ----- Slide factories -------------------------------------------------------

export const newContentSlide = () => ({
  id: newId('slide'),
  type: 'content',
  textZone: {
    blocks: [
      newEyebrowBlock(),
      newTitleBlock(),
      newLedeBlock(),
      newBulletsBlock(),
      newStatsBlock(),
    ],
  },
  demoZone: {
    widgetCategory: null,
    prompt: '',
    widgetHtml: null,
    demoLabel: 'Live Demo',
    appUrl: 'demo.app.io',
    conversationHistory: [],
  },
})

export const newTitleSlide = () => ({
  id: newId('slide'),
  type: 'title',
  textZone: {
    blocks: [
      { id: newId('blk'), type: 'eyebrow', content: 'Executive Briefing' },
      { id: newId('blk'), type: 'title', content: 'Your deliverable\ntitle here.' },
      newLedeBlock(),
    ],
  },
  demoZone: null,
})

export const newClosingSlide = () => ({
  id: newId('slide'),
  type: 'closing',
  textZone: {
    blocks: [
      { id: newId('blk'), type: 'eyebrow', content: 'Next Step' },
      { id: newId('blk'), type: 'title', content: "Let's talk." },
      newLedeBlock(),
    ],
  },
  demoZone: null,
})

// =============================================================================
// COMPARISON SLIDES
// =============================================================================
// Multi-column structured comparison slides. See comparison-slide-spec.md for
// the full design rationale. Authored manually from starter templates — no AI
// generation, no refinement.
//
// Data shape:
//   {
//     id, type: 'comparison', templateId,
//     layout: { columnCount: 2|3, columnRatios: '1:1:1' etc., mode: 'static'|'drillthrough' },
//     columns: [ { id, header, body, footer }, ... ]
//   }
// =============================================================================

// ----- Slot factories --------------------------------------------------------

export const newComparisonHeader = (eyebrow, title, lede) => ({
  eyebrow: eyebrow ?? null,
  title: title ?? null,
  lede: lede ?? null,
})

// Item factories. All three item types share the same shape — the itemType
// field is what the renderer and editor dispatch on. detail is null in Mode A,
// populated in Mode B when the column has clickable: true.
export const newBulletItem = (text, detail = null) => ({
  id: newId('citem'),
  itemType: 'bullet',
  text,
  detail,
})

export const newPlainItem = (text, detail = null) => ({
  id: newId('citem'),
  itemType: 'plain',
  text,
  detail,
})

export const newParagraphItem = (text, detail = null) => ({
  id: newId('citem'),
  itemType: 'paragraph',
  text,
  detail,
})

export const newDrillDetail = (title, body, subBullets = []) => ({
  title,
  body,
  subBullets,
})

// Body holds a list of mixed-type items. The body-level `type` field from
// pre-Checkpoint-6 is gone — each item carries its own itemType. `clickable`
// is still a per-column flag: when true, every item in the column is a
// drill-through target regardless of item type.
export const newComparisonBody = (items, clickable = false) => ({
  clickable,
  items,
})

export const newComparisonFooter = (type, value, label) => {
  if (type === null) return null
  return { type, value, label }
}

const newComparisonColumn = (header, body, footer) => ({
  id: newId('col'),
  header,
  body,
  footer,
})

// ----- Migration for pre-Checkpoint-6 comparison slides --------------------
// Old shape: body.type was 'bullets' | 'paragraphs', items had no itemType.
// Old shape: header had no lede field.
// This runs forward-only — saved files written by Checkpoint 6 builds will
// not open cleanly in pre-Checkpoint-6 builds. That's acceptable per project
// decisions.
export function migrateComparisonSlide(slide) {
  if (!slide || slide.type !== 'comparison') return slide
  const migratedColumns = (slide.columns || []).map((col) => {
    const header = col.header || {}
    const migratedHeader = {
      eyebrow: header.eyebrow ?? null,
      title: header.title ?? null,
      lede: header.lede ?? null,
    }
    const oldBody = col.body || { items: [] }
    // Determine default itemType for items that don't already have one
    const defaultItemType = oldBody.type === 'paragraphs' ? 'paragraph' : 'bullet'
    const migratedItems = (oldBody.items || []).map((item) => ({
      id: item.id,
      itemType: item.itemType || defaultItemType,
      text: item.text ?? '',
      detail: item.detail ?? null,
    }))
    const migratedBody = {
      clickable: oldBody.clickable === true,
      items: migratedItems,
    }
    return {
      ...col,
      header: migratedHeader,
      body: migratedBody,
    }
  })
  return { ...slide, columns: migratedColumns }
}

// ----- Template factories ----------------------------------------------------
// Each returns a fully-formed comparison slide with placeholder content.
// Placeholders use [bracketed] convention so users see what to replace.

export const newComparisonChallengesApproachImpact = () => ({
  id: newId('slide'),
  type: 'comparison',
  templateId: 'challenges-approach-impact',
  layout: { columnCount: 3, columnRatios: '1:1:1', mode: 'static' },
  columns: [
    newComparisonColumn(
      newComparisonHeader('Challenges', '[Current state]'),
      newComparisonBody([
        newBulletItem('[First challenge with brief context]'),
        newBulletItem('[Second challenge with brief context]'),
        newBulletItem('[Third challenge with brief context]'),
      ]),
      newComparisonFooter('stat', '[00]', '[metric]')
    ),
    newComparisonColumn(
      newComparisonHeader('Approach', '[What we did]'),
      newComparisonBody([
        newBulletItem('[First action with brief context]'),
        newBulletItem('[Second action with brief context]'),
        newBulletItem('[Third action with brief context]'),
      ]),
      newComparisonFooter('stat', '[00]', '[metric]')
    ),
    newComparisonColumn(
      newComparisonHeader('Impact', '[Outcome]'),
      newComparisonBody([
        newBulletItem('[First outcome with brief context]'),
        newBulletItem('[Second outcome with brief context]'),
        newBulletItem('[Third outcome with brief context]'),
      ]),
      newComparisonFooter('stat', '[00]', '[metric]')
    ),
  ],
})

export const newComparisonBeforeAfter = () => ({
  id: newId('slide'),
  type: 'comparison',
  templateId: 'before-after',
  layout: { columnCount: 2, columnRatios: '1:1', mode: 'static' },
  columns: [
    newComparisonColumn(
      newComparisonHeader('Today', '[Current state]'),
      newComparisonBody([
        newBulletItem('[Pain point one]'),
        newBulletItem('[Pain point two]'),
        newBulletItem('[Pain point three]'),
        newBulletItem('[Pain point four]'),
      ]),
      newComparisonFooter('stat', '[00]', '[metric]')
    ),
    newComparisonColumn(
      newComparisonHeader('With This Solution', '[Future state]'),
      newComparisonBody([
        newBulletItem('[Improvement one]'),
        newBulletItem('[Improvement two]'),
        newBulletItem('[Improvement three]'),
        newBulletItem('[Improvement four]'),
      ]),
      newComparisonFooter('stat', '[00]', '[metric]')
    ),
  ],
})


export const newComparisonOptions = () => ({
  id: newId('slide'),
  type: 'comparison',
  templateId: 'option-a-b-recommendation',
  layout: { columnCount: 3, columnRatios: '1:1:2', mode: 'static' },
  columns: [
    newComparisonColumn(
      newComparisonHeader('Option A', '[Path one]'),
      newComparisonBody([
        newBulletItem('[Tradeoff one]'),
        newBulletItem('[Tradeoff two]'),
        newBulletItem('[Tradeoff three]'),
      ]),
      null
    ),
    newComparisonColumn(
      newComparisonHeader('Option B', '[Path two]'),
      newComparisonBody([
        newBulletItem('[Tradeoff one]'),
        newBulletItem('[Tradeoff two]'),
        newBulletItem('[Tradeoff three]'),
      ]),
      null
    ),
    newComparisonColumn(
      newComparisonHeader('Recommendation', '[What we recommend]'),
      newComparisonBody([
        newBulletItem('[Reason one with rationale]'),
        newBulletItem('[Reason two with rationale]'),
        newBulletItem('[Reason three with rationale]'),
        newBulletItem('[Reason four with rationale]'),
      ]),
      null
    ),
  ],
})

export const newComparisonRolesResponsibilities = () => ({
  id: newId('slide'),
  type: 'comparison',
  templateId: 'roles-responsibilities',
  layout: { columnCount: 3, columnRatios: '1:1:2', mode: 'drillthrough' },
  columns: [
    newComparisonColumn(
      newComparisonHeader('Sponsor Group', '[Executive ownership]'),
      newComparisonBody([
        newBulletItem('[Sponsor role one]', newDrillDetail(
          '[Sponsor role one]',
          '[1-3 sentences describing what this role owns and how they engage with the program.]',
          ['[Sub-responsibility one]', '[Sub-responsibility two]', '[Sub-responsibility three]']
        )),
        newBulletItem('[Sponsor role two]', newDrillDetail(
          '[Sponsor role two]',
          '[1-3 sentences describing what this role owns and how they engage with the program.]',
          ['[Sub-responsibility one]', '[Sub-responsibility two]', '[Sub-responsibility three]']
        )),
      ], true),
      null
    ),
    newComparisonColumn(
      newComparisonHeader('Working Team', '[Day-to-day delivery]'),
      newComparisonBody([
        newBulletItem('[Working role one]', newDrillDetail(
          '[Working role one]',
          '[1-3 sentences describing what this role owns and how they engage with the program.]',
          ['[Sub-responsibility one]', '[Sub-responsibility two]', '[Sub-responsibility three]']
        )),
        newBulletItem('[Working role two]', newDrillDetail(
          '[Working role two]',
          '[1-3 sentences describing what this role owns and how they engage with the program.]',
          ['[Sub-responsibility one]', '[Sub-responsibility two]', '[Sub-responsibility three]']
        )),
        newBulletItem('[Working role three]', newDrillDetail(
          '[Working role three]',
          '[1-3 sentences describing what this role owns and how they engage with the program.]',
          ['[Sub-responsibility one]', '[Sub-responsibility two]', '[Sub-responsibility three]']
        )),
      ], true),
      null
    ),
    // Column 3 is the drill-through display zone — content driven by clicks
    newComparisonColumn(
      newComparisonHeader('Detail', null),
      newComparisonBody([]),  // empty body — populated at runtime
      null
    ),
  ],
})

// Fixed + Interactive: a 3-column drill-through slide where column 1 is
// static framing (not clickable) and column 2 holds the clickable items.
// Use case: present fixed context (principles, approach, framework) alongside
// a list of interactive workstreams or topics that reveal detail on click.
export const newComparisonFixedInteractive = () => ({
  id: newId('slide'),
  type: 'comparison',
  templateId: 'fixed-interactive',
  layout: { columnCount: 3, columnRatios: '1:1:2', mode: 'drillthrough' },
  columns: [
    // Column 1 — static context (not clickable)
    newComparisonColumn(
      newComparisonHeader('Approach', '[Our framework]'),
      newComparisonBody([
        newBulletItem('[Principle one]'),
        newBulletItem('[Principle two]'),
        newBulletItem('[Principle three]'),
      ]),
      null
    ),
    // Column 2 — clickable items with detail payloads
    newComparisonColumn(
      newComparisonHeader('Workstreams', '[Click to explore]'),
      newComparisonBody([
        newBulletItem('[Workstream one]', newDrillDetail(
          '[Workstream one]',
          '[1-3 sentences describing what this workstream covers and why it matters.]',
          ['[Key activity one]', '[Key activity two]', '[Key activity three]']
        )),
        newBulletItem('[Workstream two]', newDrillDetail(
          '[Workstream two]',
          '[1-3 sentences describing what this workstream covers and why it matters.]',
          ['[Key activity one]', '[Key activity two]', '[Key activity three]']
        )),
        newBulletItem('[Workstream three]', newDrillDetail(
          '[Workstream three]',
          '[1-3 sentences describing what this workstream covers and why it matters.]',
          ['[Key activity one]', '[Key activity two]', '[Key activity three]']
        )),
      ], true),
      null
    ),
    // Column 3 — drill-through display zone
    newComparisonColumn(
      newComparisonHeader('Detail', null),
      newComparisonBody([]),
      null
    ),
  ],
})

// Browse + Inspect: a 2-column master/detail pattern. Column 1 is a list of
// clickable items, column 2 is the drill-target showing the selected item's
// detail. Use case: a short catalog where each item has non-trivial detail
// the reader might want to drill into (personas, engagement types, tiers).
export const newComparisonBrowseInspect = () => ({
  id: newId('slide'),
  type: 'comparison',
  templateId: 'browse-inspect',
  layout: { columnCount: 2, columnRatios: '1:1', mode: 'drillthrough' },
  columns: [
    // Column 1 — clickable list
    newComparisonColumn(
      newComparisonHeader('[Category]', '[Browse options]'),
      newComparisonBody([
        newBulletItem('[First option]', newDrillDetail(
          '[First option]',
          '[1-3 sentences describing this option in depth.]',
          ['[Key detail one]', '[Key detail two]', '[Key detail three]']
        )),
        newBulletItem('[Second option]', newDrillDetail(
          '[Second option]',
          '[1-3 sentences describing this option in depth.]',
          ['[Key detail one]', '[Key detail two]', '[Key detail three]']
        )),
        newBulletItem('[Third option]', newDrillDetail(
          '[Third option]',
          '[1-3 sentences describing this option in depth.]',
          ['[Key detail one]', '[Key detail two]', '[Key detail three]']
        )),
        newBulletItem('[Fourth option]', newDrillDetail(
          '[Fourth option]',
          '[1-3 sentences describing this option in depth.]',
          ['[Key detail one]', '[Key detail two]', '[Key detail three]']
        )),
      ], true),
      null
    ),
    // Column 2 — drill-through display zone
    newComparisonColumn(
      newComparisonHeader('Detail', null),
      newComparisonBody([]),
      null
    ),
  ],
})

// Map of templateId → factory, for the template picker (Checkpoint 2)
export const COMPARISON_TEMPLATES = {
  'before-after': {
    factory: newComparisonBeforeAfter,
    label: 'Before → After',
    description: 'Two states side by side. Today\'s reality vs. the world you\'re proposing.',
    mode: 'static',
    columnCount: 2,
  },
  'browse-inspect': {
    factory: newComparisonBrowseInspect,
    label: 'Browse + Inspect',
    description: 'A list of items on the left, detail view on the right. Click any item to inspect it.',
    mode: 'drillthrough',
    columnCount: 2,
  },
  'challenges-approach-impact': {
    factory: newComparisonChallengesApproachImpact,
    label: 'Challenges → Approach → Impact',
    description: 'The classic project spotlight. Frame the problem, show the work, prove the outcome.',
    mode: 'static',
    columnCount: 3,
  },
  'option-a-b-recommendation': {
    factory: newComparisonOptions,
    label: 'Option A / Option B / Recommendation',
    description: 'Lay out alternatives, then make the case for one. Recommendation column is wider.',
    mode: 'static',
    columnCount: 3,
  },
  'fixed-interactive': {
    factory: newComparisonFixedInteractive,
    label: 'Fixed + Interactive',
    description: 'Static context on the left, clickable items in the middle, detail on the right.',
    mode: 'drillthrough',
    columnCount: 3,
  },
  'roles-responsibilities': {
    factory: newComparisonRolesResponsibilities,
    label: 'Roles & Responsibilities',
    description: 'Who does what, with click-through detail on each role. Both role columns are interactive.',
    mode: 'drillthrough',
    columnCount: 3,
  },
}

export const COMPARISON_TEMPLATE_ORDER = [
  'before-after',
  'browse-inspect',
  'challenges-approach-impact',
  'option-a-b-recommendation',
  'fixed-interactive',
  'roles-responsibilities',
]

// ----- Deliverable factory ---------------------------------------------------

export const newDeliverable = () => ({
  version: 1,
  title: 'Untitled Deliverable',
  theme: { ...DEFAULT_THEME },
  slides: [
    newTitleSlide(),
    newContentSlide(),
    newClosingSlide(),
  ],
})
