// =============================================================================
// BRAND KITS
// =============================================================================
// The five preset visual languages. Each kit defines a complete look — colors,
// fonts, status colors, and metadata. When the user picks a kit, the values
// here are written into the theme object on the deliverable.
//
// To add a new kit later: add an entry to BRAND_KITS with a unique id, a label,
// a tagline, an aesthetic description (used in the AI prompt), and the full
// theme preset. Then add matching CSS rules in src/templates/slideTemplate.js
// under a `.kit-{id}` selector.
// =============================================================================

export const BRAND_KITS = {
  editorial: {
    id: 'editorial',
    label: 'Editorial',
    tagline: 'Gravitas. Considered. Reads like HBR.',
    description: 'Old-line consulting, finance, PE, anyone who needs to feel weighty and trustworthy.',
    aesthetic: 'serif headlines with italic accents, generous whitespace, navy and blue, dense data tables with monospace labels, editorial magazine feel',
    preset: {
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
    },
  },

  'modern-tech': {
    id: 'modern-tech',
    label: 'Modern Tech',
    tagline: 'Stripe docs. Linear. Vercel. Confidently digital.',
    description: 'Tech-forward consultancies, ops practices, digital transformation, anything SaaS-adjacent.',
    aesthetic: 'no serifs anywhere, monospace numbers in stat callouts, electric green accent on near-black primary, dense compact spacing, arrow bullets, technical and modern',
    preset: {
      primaryColor: '#0a0a0f',
      primaryDeep: '#000000',
      primaryLight: '#52525b',
      accentColor: '#00d97e',
      accentHover: '#00b86a',
      successColor: '#00d97e',
      warningColor: '#fbbf24',
      dangerColor: '#ef4444',
      paperColor: '#fafafa',
      inkColor: '#18181b',
      mutedColor: '#71717a',
      borderColor: '#e4e4e7',
      fontHeading: 'Inter',
      fontBody: 'Inter',
      fontMono: 'JetBrains Mono',
    },
  },

  boutique: {
    id: 'boutique',
    label: 'Boutique',
    tagline: 'Unhurried. Premium. Strategy boutique aesthetic.',
    description: 'Strategy boutiques, design consultancies, anyone selling unhurried craft and premium positioning.',
    aesthetic: 'display serif italic headlines, warm cream backgrounds, earth-tone accent, generous letter-spacing on labels, decorative em-dash dividers, premium and unhurried',
    preset: {
      primaryColor: '#2d2620',
      primaryDeep: '#1a1612',
      primaryLight: '#5a4f44',
      accentColor: '#8b6f47',
      accentHover: '#735a38',
      successColor: '#5a7a3d',
      warningColor: '#c9a56e',
      dangerColor: '#a85a3d',
      paperColor: '#faf7f2',
      inkColor: '#2d2620',
      mutedColor: '#8a7e70',
      borderColor: '#e8dfd0',
      fontHeading: 'Cormorant Garamond',
      fontBody: 'Inter',
      fontMono: 'JetBrains Mono',
    },
  },

  brutalist: {
    id: 'brutalist',
    label: 'Brutalist Minimal',
    tagline: 'Loud. Honest. Refuses to be ignored.',
    description: 'Progressive firms, design-led consultancies, anyone who wants to look like they don\'t care about looking nice.',
    aesthetic: 'sharp 90-degree corners everywhere, no gradients or shadows, flat orange accent on black and white, hard 2px borders, numbered list items, all-caps section labels, heavy display sans, brutalist and confident',
    preset: {
      primaryColor: '#000000',
      primaryDeep: '#000000',
      primaryLight: '#404040',
      accentColor: '#ff3c00',
      accentHover: '#e63600',
      successColor: '#00aa44',
      warningColor: '#ff3c00',
      dangerColor: '#cc0000',
      paperColor: '#ffffff',
      inkColor: '#000000',
      mutedColor: '#666666',
      borderColor: '#000000',
      fontHeading: 'Archivo',
      fontBody: 'Archivo',
      fontMono: 'JetBrains Mono',
    },
  },

  'corporate-standard': {
    id: 'corporate-standard',
    label: 'Corporate Standard',
    tagline: 'Safe. Predictable. Won\'t get questioned.',
    description: 'Risk-averse buyers, anyone whose compliance department has opinions, the safe default.',
    aesthetic: 'deep forest green and warm gold, gentle shadows, rounded corners, checkmark bullets in soft circles, professional and predictable, the look of a Big Four advisory deck',
    preset: {
      primaryColor: '#0a5c3e',
      primaryDeep: '#063b27',
      primaryLight: '#3d8262',
      accentColor: '#c8a456',
      accentHover: '#b08a3a',
      successColor: '#16a34a',
      warningColor: '#f59e0b',
      dangerColor: '#ef4444',
      paperColor: '#ffffff',
      inkColor: '#1e293b',
      mutedColor: '#64748b',
      borderColor: '#e2e8f0',
      fontHeading: 'Source Sans 3',
      fontBody: 'Source Sans 3',
      fontMono: 'JetBrains Mono',
    },
  },

  'warm-modern': {
    id: 'warm-modern',
    label: 'Warm Modern',
    tagline: 'Approachable. Confident. Made by humans, for humans.',
    description: 'Founder pitches, brand strategy, internal team docs — anything that should feel human and warm without losing professional polish.',
    aesthetic: 'humanist geometric sans, warm off-white backgrounds, stone-warm near-black text, confident coral accent, small filled-square bullets, generous spacing, softly rounded corners, the feel of a thoughtful founder pitch deck',
    preset: {
      primaryColor: '#1C1917',
      primaryDeep: '#0C0A09',
      primaryLight: '#57534E',
      accentColor: '#E85D3C',
      accentHover: '#C9573D',
      successColor: '#2D5F5D',
      warningColor: '#D4A436',
      dangerColor: '#C9573D',
      paperColor: '#FCFAF7',
      inkColor: '#1C1917',
      mutedColor: '#78716C',
      borderColor: '#E7E2DA',
      fontHeading: 'DM Sans',
      fontBody: 'DM Sans',
      fontMono: 'JetBrains Mono',
    },
  },
}

// Ordered list for the picker UI (so display order is stable and intentional)
export const KIT_ORDER = ['editorial', 'modern-tech', 'boutique', 'brutalist', 'corporate-standard', 'warm-modern']

// Apply a kit's preset to a theme object. Preserves the companyName and
// logoDataUri (those aren't part of the kit) but overwrites everything else.
export function applyKit(theme, kitId) {
  const kit = BRAND_KITS[kitId]
  if (!kit) return theme
  return {
    ...theme,
    ...kit.preset,
    kitId,
  }
}

// Get the currently-active kit from a theme object, or fall back to editorial.
export function getActiveKit(theme) {
  return BRAND_KITS[theme?.kitId] || BRAND_KITS.editorial
}