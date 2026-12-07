// =============================================================================
// WIDGET PARSER (TAG-AWARE)
// =============================================================================
// Parses a generated widget into a structured representation that the
// QuickEdit UI can render. Uses two strategies in priority order:
//
//   1. TAGGED — looks for the EDITABLE object and reads the __type field on
//      each section. Tags are authoritative: if a section says __type: 'kpis',
//      it's rendered as KPIs even if its shape is unusual.
//
//   2. INFERENCE FALLBACK — for sections without a __type tag (or for legacy
//      widgets without EDITABLE entirely), the parser guesses the category
//      from shape and naming. Less reliable but ensures every widget has
//      some editing support.
//
// The output is a normalized parse result:
//   {
//     mode: 'tagged' | 'mixed' | 'heuristic' | 'none',
//     filter: { sectionKey, items, defaultKey } | null,
//     sections: [
//       { key, label, type, ... category-specific fields ... }
//     ],
//     _raw: { editable, block }   // for the patcher
//   }
//
// 'mode' tells the UI which badge to show. 'tagged' = green, 'mixed' = green
// with note, 'heuristic' = yellow, 'none' = grey/empty.
// =============================================================================

// ----- Source extraction -----------------------------------------------------

function extractScriptBody(widgetHtml) {
  if (!widgetHtml) return null
  const match = widgetHtml.match(/<script[^>]*>([\s\S]*?)<\/script>/i)
  return match ? match[1] : null
}

// Walk the script body to find `const EDITABLE = {...}` and return the
// matched range. Tracks string literals and escapes so braces inside strings
// don't confuse the depth counter.
function findEditableBlock(scriptBody) {
  if (!scriptBody) return null

  const declRegex = /(?:const|let|var)\s+EDITABLE\s*=\s*(\{)/
  const match = scriptBody.match(declRegex)
  if (!match) return null

  const startIdx = match.index + match[0].length - 1
  let depth = 0
  let inString = null
  let escaped = false

  for (let i = startIdx; i < scriptBody.length; i++) {
    const ch = scriptBody[i]
    if (escaped) { escaped = false; continue }
    if (ch === '\\') { escaped = true; continue }
    if (inString) {
      if (ch === inString) inString = null
      continue
    }
    if (ch === '"' || ch === "'" || ch === '`') {
      inString = ch
      continue
    }
    if (ch === '{') depth++
    else if (ch === '}') {
      depth--
      if (depth === 0) {
        return {
          fullMatch: scriptBody.slice(match.index, i + 1),
          objectLiteral: scriptBody.slice(startIdx, i + 1),
          startIdx: match.index,
          endIdx: i + 1,
        }
      }
    }
  }

  return null
}

// Evaluate an object literal string into a JS object. Uses Function so we
// support unquoted keys, trailing commas, etc. Safe because the input came
// from our own widget code, not user input.
function parseObjectLiteral(literal) {
  try {
    // eslint-disable-next-line no-new-func
    const fn = new Function('return (' + literal + ')')
    return fn()
  } catch (err) {
    console.warn('Failed to parse EDITABLE object:', err.message)
    return null
  }
}

// ----- Humanization ----------------------------------------------------------

function humanize(str) {
  return String(str)
    .replace(/_/g, ' ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/^./, (s) => s.toUpperCase())
}

// Strip "ByX" / "By X" suffixes from labels — these are implementation hints
// (data is keyed by X) but the user already sees that via the filter tabs,
// so the section label shouldn't repeat it.
function cleanSectionLabel(rawKey) {
  const cleaned = String(rawKey).replace(/ByPeriod|ByScenario|ByRegion|ByMonth|ByQuarter|ByYear|By[A-Z]\w*$/, '')
  return humanize(cleaned)
}

// ----- Tag-based section builders --------------------------------------------
// Each builder takes the raw section object from EDITABLE and produces the
// normalized representation the UI consumes.

function buildHeader(key, raw) {
  const fields = []
  for (const [k, v] of Object.entries(raw)) {
    if (k === '__type') continue
    if (typeof v === 'string' || typeof v === 'number') {
      fields.push({ key: k, label: humanize(k), value: v })
    }
  }
  return { key, label: cleanSectionLabel(key), type: 'header', fields }
}

function buildKpis(key, raw) {
  const items = Array.isArray(raw.items) ? raw.items : []
  return {
    key,
    label: cleanSectionLabel(key),
    type: 'kpis',
    items: items.map((item, i) => ({
      _index: i,
      label: item.label ?? '',
      value: item.value ?? '',
      delta: item.delta ?? null,
    })),
  }
}

function buildTable(key, raw) {
  const columns = Array.isArray(raw.columns) ? raw.columns : []
  const rows = Array.isArray(raw.rows) ? raw.rows : []
  // Derive field keys from the first row (Claude should keep them consistent)
  const fieldKeys = rows.length > 0 ? Object.keys(rows[0]) : []
  return {
    key,
    label: cleanSectionLabel(key),
    type: 'table',
    columns,
    fieldKeys,
    rows: rows.map((row, i) => ({ _index: i, ...row })),
  }
}

function buildFilter(key, raw) {
  const items = Array.isArray(raw.items) ? raw.items : []
  return {
    key,
    label: cleanSectionLabel(key),
    type: 'filter',
    items: items.map((item, i) => ({
      _index: i,
      key: item.key ?? String(i),
      label: item.label ?? item.key ?? String(i),
    })),
    defaultKey: raw.defaultKey ?? (items[0]?.key),
  }
}

function buildStateIndexed(key, raw) {
  // Each state's content is itself a section. We recursively build each one
  // using the innerType. The UI renders these nested under the filter tabs.
  //
  // CRITICAL: when the underlying state data is a bare array (e.g. states["30"]
  // is [...] directly rather than {items:[...]}), the parser SYNTHESIZES a
  // wrapper for the inner builder's convenience — but the wrapper doesn't
  // exist in the actual EDITABLE object. Each built state therefore carries
  // a `_wasWrapped` flag so the renderer knows whether to skip the synthetic
  // wrapper key when constructing edit paths.
  const innerType = raw.innerType
  const states = raw.states || {}
  const builtStates = {}
  for (const [stateKey, stateData] of Object.entries(states)) {
    const { wrapped, wasWrapped } = wrapInnerData(innerType, stateData)
    const synthetic = { __type: innerType, ...wrapped }
    const built = buildTaggedSection(key + ':' + stateKey, synthetic)
    if (built) {
      built._wasWrapped = wasWrapped
    }
    builtStates[stateKey] = built
  }
  return {
    key,
    label: cleanSectionLabel(key),
    type: 'stateIndexed',
    keyedBy: raw.keyedBy,
    innerType,
    states: builtStates,
  }
}

// stateIndexed states often hold raw data that doesn't match the inner type's
// expected shape (e.g. innerType='kpis' but state holds an array directly,
// not {items: [...]}). This wraps state data into the shape its inner type
// expects, AND returns a flag indicating whether wrapping happened. The
// renderer uses that flag to skip the synthetic wrapper key in paths.
function wrapInnerData(innerType, stateData) {
  if (innerType === 'kpis' && Array.isArray(stateData)) {
    return { wrapped: { items: stateData }, wasWrapped: true }
  }
  if (innerType === 'list' && Array.isArray(stateData)) {
    return { wrapped: { items: stateData }, wasWrapped: true }
  }
  if (innerType === 'table' && Array.isArray(stateData)) {
    const cols = stateData.length > 0 ? Object.keys(stateData[0]).map(humanize) : []
    return { wrapped: { columns: cols, rows: stateData }, wasWrapped: true }
  }
  return { wrapped: stateData, wasWrapped: false }
}

function buildChartData(key, raw) {
  const labels = Array.isArray(raw.labels) ? raw.labels : []
  const series = Array.isArray(raw.series) ? raw.series : []
  return {
    key,
    label: cleanSectionLabel(key),
    type: 'chartData',
    labels,
    series: series.map((s, i) => ({
      _index: i,
      name: s.name ?? `Series ${i + 1}`,
      values: Array.isArray(s.values) ? [...s.values] : [],
    })),
  }
}

function buildLabels(key, raw) {
  const fields = []
  for (const [k, v] of Object.entries(raw)) {
    if (k === '__type') continue
    if (typeof v === 'string' || typeof v === 'number') {
      fields.push({ key: k, label: humanize(k), value: v })
    }
  }
  return { key, label: cleanSectionLabel(key), type: 'labels', fields }
}

function buildList(key, raw) {
  const items = Array.isArray(raw.items) ? raw.items : []
  return {
    key,
    label: cleanSectionLabel(key),
    type: 'list',
    items: items.map((item, i) => {
      if (typeof item === 'string') {
        return { _index: i, text: item, detail: null }
      }
      return { _index: i, text: item.text ?? '', detail: item.detail ?? null }
    }),
  }
}

// Dispatch to the right builder based on the __type tag.
function buildTaggedSection(key, raw) {
  switch (raw.__type) {
    case 'header': return buildHeader(key, raw)
    case 'kpis': return buildKpis(key, raw)
    case 'table': return buildTable(key, raw)
    case 'filter': return buildFilter(key, raw)
    case 'stateIndexed': return buildStateIndexed(key, raw)
    case 'chartData': return buildChartData(key, raw)
    case 'labels': return buildLabels(key, raw)
    case 'list': return buildList(key, raw)
    case 'raw': return null  // explicitly skipped
    default: return null     // unknown tag — caller decides
  }
}

// ----- Inference fallback ----------------------------------------------------
// For untagged sections. Looks at shape and key name to guess a category.
// Conservative — when in doubt, falls through to generic.

function inferSection(key, raw) {
  if (raw == null) return null

  const lowerKey = String(key).toLowerCase()

  // Top-level scalar
  if (typeof raw === 'string' || typeof raw === 'number' || typeof raw === 'boolean') {
    return {
      key,
      label: cleanSectionLabel(key),
      type: 'generic',
      fields: [{ key, label: humanize(key), value: raw }],
    }
  }

  // Array
  if (Array.isArray(raw)) {
    if (raw.length === 0) return null
    const first = raw[0]

    // Array of primitives — render as list
    if (typeof first === 'string' || typeof first === 'number') {
      return {
        key,
        label: cleanSectionLabel(key),
        type: 'list',
        items: raw.map((v, i) => ({ _index: i, text: String(v), detail: null })),
      }
    }

    // Array of objects
    if (typeof first === 'object') {
      const itemKeys = Object.keys(first)

      // Looks like KPIs?
      if ((itemKeys.includes('label') && itemKeys.includes('value')) &&
          raw.length <= 6 &&
          /kpi|metric|stat|tile|headline/.test(lowerKey)) {
        return buildKpis(key, { items: raw })
      }

      // Looks like a filter?
      if (itemKeys.includes('key') && itemKeys.includes('label') && raw.length <= 8) {
        return buildFilter(key, { items: raw, defaultKey: raw[0].key })
      }

      // Default: render as table with derived columns
      const cols = itemKeys.map(humanize)
      return buildTable(key, { columns: cols, rows: raw })
    }
  }

  // Object
  if (typeof raw === 'object') {
    // Object of arrays/objects — possibly state-indexed data
    const values = Object.values(raw)
    const allArrays = values.length > 0 && values.every((v) => Array.isArray(v))
    const allObjects = values.length > 0 && values.every((v) => v && typeof v === 'object' && !Array.isArray(v))

    if (allArrays && /By[A-Z]/.test(key)) {
      // Heuristic state-indexed: build a synthetic stateIndexed section.
      // We don't know the keyedBy filter name, so leave it null — UI handles.
      return {
        key,
        label: cleanSectionLabel(key),
        type: 'stateIndexed',
        keyedBy: null,
        innerType: 'kpis', // best guess
        states: Object.fromEntries(
          Object.entries(raw).map(([k, v]) => [
            k,
            buildKpis(`${key}:${k}`, { items: v }),
          ])
        ),
      }
    }

    if (allObjects && /By[A-Z]/.test(key)) {
      return {
        key,
        label: cleanSectionLabel(key),
        type: 'stateIndexed',
        keyedBy: null,
        innerType: 'generic',
        states: Object.fromEntries(
          Object.entries(raw).map(([k, v]) => [
            k,
            inferSection(`${key}:${k}`, v),
          ]).filter(([, sec]) => sec != null)
        ),
      }
    }

    // Single-key wrapper object (Claude sometimes does { activePeriod: { activePeriod: '90' } })
    // Auto-flatten so the user doesn't see a confusing nested field.
    const objKeys = Object.keys(raw)
    if (objKeys.length === 1 && objKeys[0] === key) {
      const inner = raw[objKeys[0]]
      if (typeof inner === 'string' || typeof inner === 'number') {
        return {
          key,
          label: cleanSectionLabel(key),
          type: 'generic',
          fields: [{ key, label: humanize(key), value: inner }],
        }
      }
    }

    // Looks like a labels section?
    const isAllStrings = Object.values(raw).every((v) => typeof v === 'string')
    if (isAllStrings && /label|text|copy|ui|i18n/.test(lowerKey)) {
      return buildLabels(key, raw)
    }

    // Looks like a header section?
    if (/header|meta|title|intro/.test(lowerKey)) {
      return buildHeader(key, raw)
    }

    // Default: generic flat-fields rendering
    const fields = []
    for (const [k, v] of Object.entries(raw)) {
      if (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') {
        fields.push({ key: k, label: humanize(k), value: v })
      }
    }
    if (fields.length === 0) return null
    return {
      key,
      label: cleanSectionLabel(key),
      type: 'generic',
      fields,
    }
  }

  return null
}

// ----- Main entry point ------------------------------------------------------

export function parseWidget(widgetHtml) {
  if (!widgetHtml || typeof widgetHtml !== 'string') {
    return { mode: 'none', sections: [], filter: null }
  }

  const scriptBody = extractScriptBody(widgetHtml)
  if (!scriptBody) {
    return { mode: 'none', sections: [], filter: null }
  }

  const block = findEditableBlock(scriptBody)
  if (!block) {
    return { mode: 'none', sections: [], filter: null }
  }

  const editable = parseObjectLiteral(block.objectLiteral)
  if (!editable || typeof editable !== 'object') {
    return { mode: 'none', sections: [], filter: null }
  }

  // Walk the top-level keys. For each, prefer the tag if present, otherwise
  // fall back to inference. Track whether we used tags so we can set the
  // overall mode appropriately.
  const sections = []
  let taggedCount = 0
  let untaggedCount = 0

  for (const [key, raw] of Object.entries(editable)) {
    if (raw == null) continue

    if (raw && typeof raw === 'object' && raw.__type) {
      const built = buildTaggedSection(key, raw)
      if (built) {
        sections.push(built)
        taggedCount++
      } else if (raw.__type === 'raw') {
        // Skipped intentionally — don't count toward untagged
        taggedCount++
      }
    } else {
      const inferred = inferSection(key, raw)
      if (inferred) {
        sections.push(inferred)
        untaggedCount++
      }
    }
  }

  // Find a filter section if one exists. The first one wins (widgets typically
  // have at most one filter; if Claude generated multiple, the rest get
  // rendered as ordinary sections).
  const filterSection = sections.find((s) => s.type === 'filter') || null

  // Determine mode based on tag coverage
  let mode
  if (taggedCount > 0 && untaggedCount === 0) mode = 'tagged'
  else if (taggedCount > 0 && untaggedCount > 0) mode = 'mixed'
  else if (untaggedCount > 0) mode = 'heuristic'
  else mode = 'none'

  return {
    mode,
    sections,
    filter: filterSection,
    _raw: { editable, block },
  }
}
