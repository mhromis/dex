// =============================================================================
// WIDGET PATCHER (PATH-BASED)
// =============================================================================
// Writes user edits back into the widget code. The strategy:
//
//   1. Clone the original EDITABLE object that the parser kept a reference to
//   2. Apply the user's edit at a specific path inside the clone
//   3. Re-serialize the entire EDITABLE as a JS object literal
//   4. Replace the old EDITABLE block in the widget HTML
//
// Edits are expressed as paths so we can target nested locations cleanly.
// Examples of paths:
//
//   ['header', 'title']                            → EDITABLE.header.title
//   ['kpis', 'items', 2, 'value']                  → EDITABLE.kpis.items[2].value
//   ['kpisByPeriod', 'states', '90', 0, 'value']   → state-indexed nested edit
//
// The QuickEdit UI computes these paths based on which field the user is
// editing. The patcher just walks the path and sets the value.
// =============================================================================

// ----- Object literal serialization ------------------------------------------
// Pretty-prints a JS value back as a JS object literal string. Strings get
// double quotes, keys are unquoted when valid identifiers, indentation is
// 2 spaces.

function serializeLiteral(value, depth = 1) {
  if (value === null || value === undefined) return 'null'
  if (typeof value === 'number') return String(value)
  if (typeof value === 'boolean') return String(value)
  if (typeof value === 'string') return JSON.stringify(value)

  const pad = (n) => '  '.repeat(n)

  if (Array.isArray(value)) {
    if (value.length === 0) return '[]'
    const items = value.map((v) => pad(depth + 1) + serializeLiteral(v, depth + 1))
    return '[\n' + items.join(',\n') + '\n' + pad(depth) + ']'
  }

  if (typeof value === 'object') {
    const keys = Object.keys(value)
    if (keys.length === 0) return '{}'
    const props = keys.map((k) => {
      // __type stays unquoted (it's a valid identifier with leading underscore)
      const safeKey = /^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(k) ? k : JSON.stringify(k)
      return pad(depth + 1) + safeKey + ': ' + serializeLiteral(value[k], depth + 1)
    })
    return '{\n' + props.join(',\n') + '\n' + pad(depth) + '}'
  }

  return 'null'
}

// ----- Deep clone ------------------------------------------------------------
// Cheap and reliable for the kind of data EDITABLE holds (strings, numbers,
// nested arrays and objects, no functions or class instances). JSON
// round-trip is fine here.

function deepClone(value) {
  return JSON.parse(JSON.stringify(value))
}

// ----- Path traversal --------------------------------------------------------
// Walk a path into an object and either get or set the value at that path.
// Path is an array of keys/indices. Indices can be numbers or numeric strings.

function setAtPath(obj, path, newValue) {
  if (path.length === 0) return
  let cursor = obj
  for (let i = 0; i < path.length - 1; i++) {
    const key = path[i]
    if (cursor[key] == null) {
      // Auto-create intermediate object/array if missing.
      // Look ahead to decide which.
      const nextKey = path[i + 1]
      cursor[key] = typeof nextKey === 'number' ? [] : {}
    }
    cursor = cursor[key]
  }
  cursor[path[path.length - 1]] = newValue
}

// ----- Main patcher ----------------------------------------------------------

export function patchWidget(widgetHtml, edits, parsed) {
  if (!widgetHtml || !parsed || !parsed._raw) return widgetHtml
  if (!edits || edits.length === 0) return widgetHtml

  // Start from a clone of the original EDITABLE object
  const updated = deepClone(parsed._raw.editable)

  // Apply each edit. An edit is { path: [...], value: any }
  for (const edit of edits) {
    if (!edit.path || edit.path.length === 0) continue
    setAtPath(updated, edit.path, edit.value)
  }

  // Serialize back to a JS object literal
  const newLiteral = serializeLiteral(updated, 1)

  // Replace the old EDITABLE block in the widget HTML
  const oldFullMatch = parsed._raw.block.fullMatch
  const declarationMatch = oldFullMatch.match(/^((?:const|let|var)\s+EDITABLE\s*=\s*)/)
  if (!declarationMatch) return widgetHtml

  const newFullMatch = declarationMatch[1] + newLiteral
  return widgetHtml.replace(oldFullMatch, newFullMatch)
}

// Convenience: apply a single edit by path. Used by the QuickEdit UI when
// the user changes one field at a time.
export function patchSingle(widgetHtml, parsed, path, value) {
  return patchWidget(widgetHtml, [{ path, value }], parsed)
}

// Convenience: apply multiple edits in one shot (used when adding/removing
// items from a table or KPI list).
export function patchMany(widgetHtml, parsed, edits) {
  return patchWidget(widgetHtml, edits, parsed)
}

// Special-case mutators for structural changes that don't fit the
// "single value at path" model. These take the parsed result, mutate the
// underlying object, and return new widget HTML.

export function addArrayItem(widgetHtml, parsed, sectionPath, templateItem) {
  if (!parsed?._raw) return widgetHtml
  const updated = deepClone(parsed._raw.editable)
  let cursor = updated
  for (const key of sectionPath) {
    if (cursor[key] == null) return widgetHtml
    cursor = cursor[key]
  }
  if (!Array.isArray(cursor)) return widgetHtml
  cursor.push(deepClone(templateItem))

  const newLiteral = serializeLiteral(updated, 1)
  const oldFullMatch = parsed._raw.block.fullMatch
  const declarationMatch = oldFullMatch.match(/^((?:const|let|var)\s+EDITABLE\s*=\s*)/)
  if (!declarationMatch) return widgetHtml
  return widgetHtml.replace(oldFullMatch, declarationMatch[1] + newLiteral)
}

export function removeArrayItem(widgetHtml, parsed, sectionPath, index) {
  if (!parsed?._raw) return widgetHtml
  const updated = deepClone(parsed._raw.editable)
  let cursor = updated
  for (const key of sectionPath) {
    if (cursor[key] == null) return widgetHtml
    cursor = cursor[key]
  }
  if (!Array.isArray(cursor)) return widgetHtml
  if (cursor.length <= 1) return widgetHtml // refuse to remove last item
  cursor.splice(index, 1)

  const newLiteral = serializeLiteral(updated, 1)
  const oldFullMatch = parsed._raw.block.fullMatch
  const declarationMatch = oldFullMatch.match(/^((?:const|let|var)\s+EDITABLE\s*=\s*)/)
  if (!declarationMatch) return widgetHtml
  return widgetHtml.replace(oldFullMatch, declarationMatch[1] + newLiteral)
}
