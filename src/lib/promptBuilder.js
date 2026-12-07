// =============================================================================
// PROMPT BUILDER
// =============================================================================
// Assembles the system prompt sent to Claude (whether via manual paste or
// future API). The prompt has five parts:
//
//   1. Core constraints (always included)
//   2. Active kit aesthetic (so the widget matches the kit's visual language)
//   3. Category-specific guidance (if user picked a category)
//   4. Theme context (the user's brand colors as CSS variable values)
//   5. One or two few-shot examples (selected by category)
//
// Keeping prompt assembly in one place means the manual provider and the
// future API provider both get identical prompts. The only difference is
// transport.
// =============================================================================

import {
  CORE_CONSTRAINTS,
  CATEGORY_GUIDES,
  FEW_SHOT_CASH_APP,
  FEW_SHOT_SCORECARD,
} from './constraintFramework.js'
import { BRAND_KITS } from './brandKits.js'

// Pick the most relevant few-shot example(s) based on category.
function selectFewShots(category) {
  switch (category) {
    case 'process-automation':
    case 'workflow-tasks':
      return [FEW_SHOT_CASH_APP]
    case 'diagnostic-scorecard':
      return [FEW_SHOT_SCORECARD]
    case 'analytics-explorer':
      return [FEW_SHOT_SCORECARD, FEW_SHOT_CASH_APP]
    case 'architecture-diagram':
      return [FEW_SHOT_SCORECARD]
    default:
      return [FEW_SHOT_CASH_APP]
  }
}

function formatThemeContext(theme) {
  if (!theme) return ''
  return `
## CURRENT THEME (these are the actual values your CSS variables will resolve to)

  --primary:        ${theme.primaryColor}
  --primary-deep:   ${theme.primaryDeep}
  --primary-light:  ${theme.primaryLight}
  --accent:         ${theme.accentColor}
  --accent-hover:   ${theme.accentHover}
  --success:        ${theme.successColor}
  --warning:        ${theme.warningColor}
  --danger:         ${theme.dangerColor}
  --paper:          ${theme.paperColor}
  --ink:            ${theme.inkColor}
  --muted:          ${theme.mutedColor}
  --border:         ${theme.borderColor}

Still reference colors via the CSS variables — the values above are just so you can visualize the result.`
}

function formatKitAesthetic(theme) {
  if (!theme?.kitId) return ''
  const kit = BRAND_KITS[theme.kitId]
  if (!kit) return ''
  return `
## ACTIVE BRAND KIT: ${kit.label}

The widget you generate must match this aesthetic: ${kit.aesthetic}

Heading font: ${kit.preset.fontHeading}
Body font: ${kit.preset.fontBody}
Mono font: ${kit.preset.fontMono}

Honor the kit's personality. A widget for the "${kit.label}" kit should not look like a widget for any other kit — even with the same data, the visual treatment should reflect the kit's character.`
}

function formatCategoryGuide(category) {
  if (!category || !CATEGORY_GUIDES[category]) return ''
  const guide = CATEGORY_GUIDES[category]
  return `
## CATEGORY: ${guide.label}

Best for: ${guide.description}
Recommended patterns: ${guide.patterns}

Hint: ${guide.promptHint}`
}

// Pulls authored text off the slide's textZone so the AI can reference the
// actual content of the slide (eyebrow, title, lede, bullets, stats) when
// generating the widget — instead of inventing substitute data. Only the
// pieces that have user-entered content are emitted; empty blocks, dividers,
// and slides without a textZone (e.g. comparison) are skipped.
function formatSlideContext(slide) {
  if (!slide) return ''
  if (slide.type === 'comparison') return ''
  const blocks = slide.textZone?.blocks
  if (!Array.isArray(blocks) || blocks.length === 0) return ''

  const lines = []
  for (const block of blocks) {
    switch (block.type) {
      case 'eyebrow': {
        const v = (block.content || '').trim()
        if (v) lines.push(`Section: ${v}`)
        break
      }
      case 'title': {
        // Title blocks allow \n for two-line display in HTML. In plain-text
        // prompt context, collapse newlines to spaces so they don't confuse
        // the AI about where prompt sections begin/end.
        const v = (block.content || '').replace(/\s*\n\s*/g, ' ').trim()
        if (v) lines.push(`Title: ${v}`)
        break
      }
      case 'lede': {
        const v = (block.content || '').trim()
        if (v) lines.push(`Lede: ${v}`)
        break
      }
      case 'bullets': {
        const items = (block.items || [])
          .map((it) => (it.text || '').trim())
          .filter(Boolean)
        if (items.length > 0) {
          lines.push('')
          lines.push('Key points:')
          items.forEach((t) => lines.push(`- ${t}`))
        }
        break
      }
      case 'stats': {
        const items = (block.items || [])
          .map((it) => {
            const value = (it.value == null ? '' : String(it.value)).trim()
            const label = (it.label || '').trim()
            if (!value && !label) return null
            return [value, label].filter(Boolean).join(' ')
          })
          .filter(Boolean)
        if (items.length > 0) {
          lines.push('')
          lines.push('Stats:')
          items.forEach((t) => lines.push(`- ${t}`))
        }
        break
      }
      // divider: skipped intentionally
      default:
        break
    }
  }

  if (lines.length === 0) return ''

  return `
## SLIDE CONTEXT

This widget will appear on a slide with the following content:

${lines.join('\n')}

The user's widget request below is the primary instruction. Use this context to inform the data the widget shows — reference real values from the slide when they're relevant, rather than inventing substitutes.`
}

export function buildSystemPrompt({ category, theme, slide }) {
  const fewShots = selectFewShots(category)
  const fewShotSection = fewShots
    .map((ex, i) => `## EXAMPLE ${i + 1}\n\n${ex}`)
    .join('\n\n---\n\n')

  return `${CORE_CONSTRAINTS}
${formatKitAesthetic(theme)}
${formatCategoryGuide(category)}
${formatThemeContext(theme)}
${formatSlideContext(slide)}

---

${fewShotSection}

---

Now generate the requested widget. Follow all rules above. Output code only.`
}
