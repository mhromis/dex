// =============================================================================
// SLIDE TEMPLATE CSS
// =============================================================================
// This is the styling that wraps all rendered slides. It uses CSS variables
// that are populated from the theme settings, so changing brand colors in the
// editor flows through to both the live preview and the exported HTML file.
//
// Structure:
//   1. Base styles - layout, typography, components (theme-driven)
//   2. Kit-specific overrides - .kit-{id} selectors that customize the base
//
// The kit class is added to the .slide element by the slide renderer, so kit
// rules use selectors like `.kit-brutalist .title { ... }` to override the
// base treatment.
// =============================================================================

export function buildSlideStyles(theme) {
  return `
:root {
  --primary: ${theme.primaryColor};
  --primary-deep: ${theme.primaryDeep};
  --primary-light: ${theme.primaryLight};
  --accent: ${theme.accentColor};
  --accent-hover: ${theme.accentHover};
  --success: ${theme.successColor};
  --warning: ${theme.warningColor};
  --danger: ${theme.dangerColor};
  --paper: ${theme.paperColor};
  --ink: ${theme.inkColor};
  --muted: ${theme.mutedColor};
  --border: ${theme.borderColor};
  --bg: #F5F3EE;
  --font-heading: '${theme.fontHeading}', -apple-system, sans-serif;
  --font-body: '${theme.fontBody}', -apple-system, sans-serif;
  --font-mono: '${theme.fontMono}', 'SF Mono', monospace;
}

* { box-sizing: border-box; margin: 0; padding: 0; }

html, body {
  height: 100%;
  background: var(--bg);
  font-family: '${theme.fontBody}', -apple-system, sans-serif;
  color: var(--ink);
  -webkit-font-smoothing: antialiased;
  overflow: hidden;
}

body {
  background-image:
    radial-gradient(circle at 20% 10%, rgba(0, 133, 202, 0.04) 0%, transparent 50%),
    radial-gradient(circle at 80% 90%, rgba(0, 43, 73, 0.05) 0%, transparent 50%);
}

/* ============ DECK LAYOUT ============ */
.deck {
  position: fixed;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 30px 40px;
}

.slide {
  position: absolute;
  width: min(1280px, calc(100vw - 80px));
  height: min(720px, calc(100vh - 80px));
  background: var(--paper);
  border-radius: 16px;
  box-shadow:
    0 1px 2px rgba(0,43,73,0.08),
    0 20px 60px rgba(0,43,73,0.18),
    0 50px 120px rgba(0,43,73,0.12);
  overflow: hidden;
  opacity: 0;
  transform: translateY(20px) scale(0.98);
  transition: opacity 0.5s cubic-bezier(.2,.7,.2,1), transform 0.5s cubic-bezier(.2,.7,.2,1);
  pointer-events: none;
}

.slide.active {
  opacity: 1;
  transform: translateY(0) scale(1);
  pointer-events: auto;
}

.slide-inner {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  position: relative;
}

/* ============ TYPOGRAPHY (BASE — kits override below) ============ */
.eyebrow {
  font-family: '${theme.fontMono}', monospace;
  font-size: 11px;
  letter-spacing: 0.2em;
  text-transform: uppercase;
  color: var(--accent);
  margin-bottom: 16px;
  font-weight: 500;
}

h2.title {
  font-family: '${theme.fontHeading}', serif;
  font-weight: 400;
  font-size: clamp(36px, 4vw, 56px);
  line-height: 1.02;
  letter-spacing: -0.025em;
  color: var(--primary);
  margin-bottom: 20px;
  font-variation-settings: "opsz" 144;
}

h2.title em {
  font-style: italic;
  color: var(--accent);
  font-weight: 400;
}

.lede {
  font-size: 17px;
  line-height: 1.55;
  color: var(--muted);
  max-width: 52ch;
  font-weight: 400;
  margin-bottom: 32px;
}

.bullets {
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 14px;
  margin-bottom: 32px;
}

.bullets li {
  display: flex;
  gap: 14px;
  font-size: 14px;
  line-height: 1.5;
  color: var(--ink);
}

.bullets li::before {
  content: "";
  flex-shrink: 0;
  width: 6px;
  height: 6px;
  background: var(--accent);
  border-radius: 50%;
  margin-top: 8px;
}

.bullets li b {
  color: var(--primary);
  font-weight: 600;
}

.stat-row {
  display: flex;
  gap: 28px;
  padding-top: 24px;
  border-top: 1px solid var(--border);
}

.stat {
  display: flex;
  flex-direction: column;
}

.stat-value {
  font-family: '${theme.fontHeading}', serif;
  font-weight: 500;
  font-size: 32px;
  color: var(--primary);
  line-height: 1;
  letter-spacing: -0.02em;
}

.stat-value sup {
  font-size: 16px;
  color: var(--accent);
  font-weight: 400;
}

.stat-label {
  font-family: '${theme.fontMono}', monospace;
  font-size: 9px;
  text-transform: uppercase;
  letter-spacing: 0.12em;
  color: var(--muted);
  margin-top: 6px;
}

.block-divider {
  border: none;
  border-top: 1px solid var(--border);
  margin: 24px 0;
}

/* ============ DETAIL LAYOUT (side-by-side content slides) ============ */
.detail {
  display: grid;
  grid-template-columns: 0.95fr 1.05fr;
  height: 100%;
}

.detail-left {
  padding: 90px 60px 60px 60px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  background: var(--paper);
  position: relative;
  overflow-y: auto;
}

.detail-right {
  background: linear-gradient(160deg, #F8FAFC 0%, #EEF2F6 100%);
  padding: 80px 50px 60px 50px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  position: relative;
  overflow: hidden;
  border-left: 1px solid var(--border);
}

.detail-right::before {
  content: "";
  position: absolute;
  inset: 0;
  background-image:
    linear-gradient(rgba(0,43,73,0.04) 1px, transparent 1px),
    linear-gradient(90deg, rgba(0,43,73,0.04) 1px, transparent 1px);
  background-size: 24px 24px;
  pointer-events: none;
}

.demo-label {
  position: absolute;
  top: 32px;
  left: 50px;
  font-family: '${theme.fontMono}', monospace;
  font-size: 10px;
  letter-spacing: 0.14em;
  color: var(--muted);
  text-transform: uppercase;
  z-index: 5;
}

.demo-label::before {
  content: "◆";
  color: var(--accent);
  margin-right: 8px;
  font-size: 8px;
}

.demo-frame {
  background: var(--paper);
  border-radius: 12px;
  box-shadow: 0 20px 50px rgba(0,43,73,0.12), 0 4px 10px rgba(0,43,73,0.06);
  overflow: hidden;
  position: relative;
  z-index: 2;
  border: 1px solid var(--border);
}

.demo-header {
  background: var(--primary);
  padding: 10px 14px;
  display: flex;
  align-items: center;
  gap: 8px;
}

.demo-dot { width: 9px; height: 9px; border-radius: 50%; }
.demo-dot.r { background: #ff5f57; }
.demo-dot.y { background: #febc2e; }
.demo-dot.g { background: #28c840; }

.demo-header-title {
  margin-left: 10px;
  font-family: '${theme.fontMono}', monospace;
  font-size: 10px;
  color: rgba(255,255,255,0.7);
  letter-spacing: 0.06em;
}

.demo-placeholder {
  padding: 60px 20px;
  text-align: center;
  color: var(--muted);
}
.demo-placeholder-icon {
  font-size: 36px;
  color: var(--border);
  margin-bottom: 12px;
}
.demo-placeholder-text {
  font-family: '${theme.fontMono}', monospace;
  font-size: 11px;
  text-transform: uppercase;
  letter-spacing: 0.12em;
  color: var(--muted);
  margin-bottom: 6px;
}
.demo-placeholder-hint {
  font-size: 11px;
  color: var(--muted);
  opacity: 0.7;
}

/* ============ COVER (title) SLIDE ============ */
.cover {
  padding: 80px;
  justify-content: center;
  background:
    radial-gradient(ellipse at top right, rgba(94, 138, 180, 0.12), transparent 60%),
    linear-gradient(180deg, #FFFFFF 0%, #F8F9FB 100%);
}
.cover-center {
  max-width: 80%;
}
.cover .title {
  font-size: clamp(48px, 6vw, 88px);
  line-height: 0.95;
}

/* ============ CLOSING SLIDE ============ */
.closing {
  background: linear-gradient(135deg, var(--primary-deep) 0%, var(--primary) 100%);
  color: white;
  padding: 80px;
  justify-content: center;
}
.closing-inner {
  max-width: 80%;
}
.closing .eyebrow { color: rgba(255,255,255,0.7); }
.closing .title { color: white; }
.closing .title em { color: var(--accent); }
.closing .lede { color: rgba(255,255,255,0.75); }

/* ============ NAVIGATION ============ */
.nav {
  position: fixed;
  bottom: 24px;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  align-items: center;
  gap: 16px;
  background: rgba(255,255,255,0.9);
  padding: 8px 16px;
  border-radius: 24px;
  box-shadow: 0 4px 16px rgba(0,43,73,0.1);
  backdrop-filter: blur(10px);
}
.nav-btn {
  background: none;
  border: none;
  color: var(--primary);
  cursor: pointer;
  padding: 4px;
  display: flex;
  align-items: center;
  border-radius: 4px;
}
.nav-btn:hover { background: rgba(0,43,73,0.05); }
.nav-dots { display: flex; gap: 6px; }
.nav-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--border);
  border: none;
  cursor: pointer;
  padding: 0;
  transition: all 0.2s;
}
.nav-dot.active {
  background: var(--accent);
  transform: scale(1.3);
}

/* =============================================================================
   KIT OVERRIDES
   =============================================================================
   Each kit class lives on .slide. Selectors target descendants to override
   the base treatments above. Order matters: later rules win, and these come
   after the base.
   ============================================================================= */

/* ----- Kit: Modern Tech ----- */
.slide.kit-modern-tech .eyebrow {
  letter-spacing: 0.05em;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-weight: 600;
}
.slide.kit-modern-tech .eyebrow::before {
  content: "";
  width: 6px;
  height: 6px;
  background: var(--accent);
  border-radius: 50%;
  display: inline-block;
}
.slide.kit-modern-tech h2.title {
  font-weight: 700;
  letter-spacing: -0.035em;
  line-height: 1.05;
}
.slide.kit-modern-tech h2.title em {
  font-style: normal;
  color: var(--muted);
  font-weight: 400;
}
.slide.kit-modern-tech .bullets li::before {
  content: "→";
  background: none;
  width: auto;
  height: auto;
  color: var(--accent);
  font-weight: 700;
  font-family: '${theme.fontMono}', monospace;
  margin-top: 0;
}
.slide.kit-modern-tech .stat-value {
  font-family: '${theme.fontMono}', monospace;
  font-weight: 600;
}
.slide.kit-modern-tech .stat-label {
  font-family: '${theme.fontBody}', sans-serif;
  letter-spacing: 0.08em;
  font-weight: 500;
}
.slide.kit-modern-tech .detail-right {
  background: #f4f4f5;
}
.slide.kit-modern-tech .detail-right::before {
  display: none;
}

/* ----- Kit: Boutique ----- */
.slide.kit-boutique .eyebrow {
  letter-spacing: 0.3em;
  display: flex;
  align-items: center;
  gap: 12px;
  font-family: '${theme.fontBody}', sans-serif;
}
.slide.kit-boutique .eyebrow::before,
.slide.kit-boutique .eyebrow::after {
  content: "";
  flex: 0 0 16px;
  height: 1px;
  background: var(--accent);
  opacity: 0.6;
}
.slide.kit-boutique h2.title {
  font-weight: 400;
  letter-spacing: -0.01em;
  line-height: 1.05;
}
.slide.kit-boutique h2.title em {
  font-weight: 300;
}
.slide.kit-boutique .lede {
  font-family: '${theme.fontBody}', sans-serif;
  font-weight: 300;
  line-height: 1.7;
}
.slide.kit-boutique .bullets {
  font-family: '${theme.fontBody}', sans-serif;
}
.slide.kit-boutique .bullets li {
  font-weight: 300;
  padding-left: 18px;
  position: relative;
}
.slide.kit-boutique .bullets li::before {
  content: "—";
  background: none;
  width: auto;
  height: auto;
  color: var(--accent);
  position: absolute;
  left: 0;
  margin-top: 0;
}
.slide.kit-boutique .bullets li b {
  font-weight: 500;
}
.slide.kit-boutique .stat-value {
  font-weight: 400;
}
.slide.kit-boutique .stat-value sup {
  font-style: italic;
}
.slide.kit-boutique .stat-label {
  letter-spacing: 0.18em;
  font-family: '${theme.fontBody}', sans-serif;
}
.slide.kit-boutique .detail-right {
  background: #f3ede3;
}
.slide.kit-boutique .detail-right::before {
  display: none;
}
.slide.kit-boutique .demo-frame {
  border-radius: 4px;
}
.slide.kit-boutique .cover {
  background:
    radial-gradient(ellipse at top right, rgba(139, 111, 71, 0.10), transparent 60%),
    linear-gradient(180deg, #faf7f2 0%, #f3ede3 100%);
}

/* ----- Kit: Brutalist Minimal ----- */
.slide.kit-brutalist {
  border-radius: 0;
}
.slide.kit-brutalist .eyebrow {
  background: var(--accent);
  color: var(--ink);
  padding: 4px 8px;
  display: inline-block;
  align-self: flex-start;
  font-weight: 800;
  letter-spacing: 0.05em;
  font-family: '${theme.fontHeading}', sans-serif;
}
.slide.kit-brutalist h2.title {
  font-weight: 900;
  letter-spacing: -0.04em;
  line-height: 0.92;
  text-transform: uppercase;
}
.slide.kit-brutalist h2.title em {
  font-style: normal;
  color: var(--accent);
}
.slide.kit-brutalist .lede {
  font-weight: 500;
  border-top: 2px solid var(--ink);
  border-bottom: 2px solid var(--ink);
  padding: 12px 0;
  color: var(--ink);
}
.slide.kit-brutalist .bullets {
  counter-reset: brutb;
  gap: 0;
}
.slide.kit-brutalist .bullets li {
  padding: 12px 0;
  border-bottom: 1px solid #ddd;
  font-weight: 500;
  display: grid;
  grid-template-columns: 24px 1fr;
  gap: 8px;
}
.slide.kit-brutalist .bullets li::before {
  content: counter(brutb, decimal-leading-zero);
  counter-increment: brutb;
  background: none;
  width: auto;
  height: auto;
  color: var(--accent);
  font-weight: 800;
  font-size: 11px;
  margin-top: 0;
}
.slide.kit-brutalist .bullets li b {
  font-weight: 800;
  text-transform: uppercase;
}
.slide.kit-brutalist .stat-row {
  border-top: 2px solid var(--ink);
}
.slide.kit-brutalist .stat-value {
  font-weight: 900;
  letter-spacing: -0.04em;
}
.slide.kit-brutalist .stat-label {
  font-family: '${theme.fontHeading}', sans-serif;
  font-weight: 700;
  color: var(--ink);
}
.slide.kit-brutalist .detail-right {
  background: var(--paper);
}
.slide.kit-brutalist .detail-right::before {
  display: none;
}
.slide.kit-brutalist .detail-left {
  border-right: 2px solid var(--ink);
}
.slide.kit-brutalist .demo-frame {
  border: 2px solid var(--ink);
  border-radius: 0;
  box-shadow: none;
}
.slide.kit-brutalist .demo-label {
  background: var(--accent);
  color: var(--ink);
  padding: 4px 8px;
  font-weight: 800;
}
.slide.kit-brutalist .demo-label::before {
  display: none;
}

/* ----- Kit: Corporate Standard ----- */
.slide.kit-corporate-standard .eyebrow {
  letter-spacing: 0.1em;
  font-family: '${theme.fontBody}', sans-serif;
  font-weight: 600;
}
.slide.kit-corporate-standard h2.title {
  font-weight: 700;
  letter-spacing: -0.02em;
  line-height: 1.1;
}
.slide.kit-corporate-standard h2.title em {
  font-style: normal;
  color: var(--accent);
}
.slide.kit-corporate-standard .bullets li::before {
  content: "✓";
  background: rgba(200, 164, 86, 0.18);
  color: var(--accent);
  border-radius: 50%;
  width: 18px;
  height: 18px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 10px;
  font-weight: 700;
  margin-top: 1px;
}
.slide.kit-corporate-standard .stat-value {
  font-weight: 700;
}
.slide.kit-corporate-standard .stat-label {
  font-family: '${theme.fontBody}', sans-serif;
  letter-spacing: 0.06em;
  font-weight: 600;
}
.slide.kit-corporate-standard .detail-right {
  background: linear-gradient(180deg, #f6faf7 0%, #e8f1eb 100%);
}
.slide.kit-corporate-standard .detail-right::before {
  display: none;
}
.slide.kit-corporate-standard .demo-frame {
  border-radius: 8px;
}

/* ----- Kit: Warm Modern ----- */
.slide.kit-warm-modern .eyebrow {
  font-family: '${theme.fontMono}', monospace;
  letter-spacing: 0.16em;
  font-weight: 500;
  color: var(--accent);
}
.slide.kit-warm-modern h2.title {
  font-family: 'DM Sans', sans-serif;
  font-weight: 500;
  letter-spacing: -0.025em;
  line-height: 1.08;
  color: var(--primary);
}
.slide.kit-warm-modern h2.title em {
  font-style: normal;
  color: var(--accent);
  font-weight: 500;
}
.slide.kit-warm-modern .lede {
  font-family: 'DM Sans', sans-serif;
  line-height: 1.65;
  color: var(--primary-light);
}
.slide.kit-warm-modern .bullets {
  gap: 16px;
}
.slide.kit-warm-modern .bullets li {
  padding-left: 18px;
  position: relative;
  font-family: 'DM Sans', sans-serif;
  line-height: 1.55;
}
.slide.kit-warm-modern .bullets li::before {
  content: "";
  background: var(--accent);
  width: 8px;
  height: 8px;
  border-radius: 0;
  position: absolute;
  left: 0;
  top: 7px;
  margin-top: 0;
}
.slide.kit-warm-modern .bullets li b {
  color: var(--primary);
  font-weight: 600;
}
.slide.kit-warm-modern .stat-row {
  border-top: 1px solid var(--border);
  padding-top: 26px;
  gap: 32px;
}
.slide.kit-warm-modern .stat-value {
  font-family: 'DM Sans', sans-serif;
  font-weight: 500;
  letter-spacing: -0.03em;
  color: var(--primary);
}
.slide.kit-warm-modern .stat-value sup {
  color: var(--accent);
  font-weight: 500;
}
.slide.kit-warm-modern .stat-label {
  font-family: '${theme.fontMono}', monospace;
  letter-spacing: 0.14em;
  color: var(--muted);
  font-weight: 500;
  margin-top: 8px;
}
.slide.kit-warm-modern .detail-right {
  background: linear-gradient(160deg, #FCFAF7 0%, #F5F0E8 100%);
}
.slide.kit-warm-modern .detail-right::before {
  display: none;
}
.slide.kit-warm-modern .demo-frame {
  border-radius: 10px;
  box-shadow: 0 24px 60px rgba(28, 25, 23, 0.10), 0 4px 12px rgba(28, 25, 23, 0.04);
  border: 1px solid var(--border);
}
.slide.kit-warm-modern .demo-label {
  font-family: '${theme.fontMono}', monospace;
  letter-spacing: 0.14em;
  color: var(--muted);
}
.slide.kit-warm-modern .demo-label::before {
  content: "▪";
  color: var(--accent);
  margin-right: 8px;
}
.slide.kit-warm-modern .cover {
  background:
    radial-gradient(ellipse at top right, rgba(232, 93, 60, 0.08), transparent 60%),
    linear-gradient(180deg, #FCFAF7 0%, #F5F0E8 100%);
}

/* ----- Kit: Editorial (default — minor cleanups for explicitness) ----- */
.slide.kit-editorial h2.title em {
  font-style: italic;
}

/* ============================================================================
   COMPARISON SLIDES
   ============================================================================
   Multi-column structured slides. No widget zone. Layout is driven by
   ratio class (cmp-ratio-1-1-1, cmp-ratio-2-1-1, etc.) and mode class
   (cmp-mode-static or cmp-mode-drill). Per-kit overrides come after.
   ============================================================================ */

.slide-inner.comparison {
  display: grid;
  gap: 28px;
  padding: 56px 64px;
  height: 100%;
  width: 100%;
}

/* Column ratio classes */
.cmp-ratio-1-1     { grid-template-columns: 1fr 1fr; }
.cmp-ratio-2-1     { grid-template-columns: 2fr 1fr; }
.cmp-ratio-1-2     { grid-template-columns: 1fr 2fr; }
.cmp-ratio-1-1-1   { grid-template-columns: 1fr 1fr 1fr; }
.cmp-ratio-2-1-1   { grid-template-columns: 2fr 1fr 1fr; }
.cmp-ratio-1-2-1   { grid-template-columns: 1fr 2fr 1fr; }
.cmp-ratio-1-1-2   { grid-template-columns: 1fr 1fr 2fr; }

.cmp-col {
  display: flex;
  flex-direction: column;
  min-width: 0;
  gap: 18px;
}

.cmp-header {
  border-bottom: 1px solid var(--border);
  padding-bottom: 12px;
}

.cmp-eyebrow {
  font-family: var(--font-mono);
  font-size: 10px;
  text-transform: uppercase;
  letter-spacing: 0.14em;
  color: var(--accent);
  font-weight: 600;
  margin-bottom: 6px;
}

.cmp-title {
  font-family: var(--font-heading);
  font-size: 22px;
  line-height: 1.15;
  color: var(--primary);
  font-weight: 500;
  letter-spacing: -0.01em;
}

.cmp-lede {
  font-family: var(--font-body);
  font-size: 13px;
  line-height: 1.45;
  color: var(--muted);
  margin-top: 8px;
  font-weight: 400;
}

.cmp-body {
  flex: 1;
  font-family: var(--font-body);
  font-size: 13px;
  line-height: 1.55;
  color: var(--ink);
}

/* Mixed body — holds bullet / plain / paragraph items in any order.
   Replaces the old .cmp-body-bullets (ul) and .cmp-body-paragraphs (div). */
.cmp-body-mixed {
  display: flex;
  flex-direction: column;
  gap: 12px;
  list-style: none;
  padding: 0;
  margin: 0;
}

.cmp-bullet {
  position: relative;
  padding-left: 16px;
}
.cmp-bullet::before {
  content: "";
  position: absolute;
  left: 0;
  top: 8px;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--accent);
}
.cmp-bullet b {
  color: var(--primary);
  font-weight: 600;
}

/* Plain item — standalone line, no bullet marker. Used for things like a
   role or topic name that reads as a header rather than a list entry. */
.cmp-item-plain {
  position: relative;
  color: var(--primary);
  font-weight: 500;
}
.cmp-item-plain b {
  color: var(--primary);
  font-weight: 600;
}

/* Paragraph item — block of prose. Slightly tighter line-height than bullets
   because a paragraph carries its own visual weight. */
.cmp-item-paragraph {
  position: relative;
  margin: 0;
  line-height: 1.55;
}
.cmp-item-paragraph b {
  color: var(--primary);
  font-weight: 600;
}

/* Mode B: clickable bullets */
.cmp-clickable {
  cursor: pointer;
  padding: 8px 28px 8px 16px;
  border-radius: 5px;
  transition: background 0.15s;
}
.cmp-clickable:hover {
  background: rgba(0, 0, 0, 0.03);
}
.cmp-clickable.cmp-active {
  background: rgba(0, 0, 0, 0.05);
}
.cmp-clickable .cmp-chevron {
  position: absolute;
  right: 10px;
  top: 50%;
  transform: translateY(-50%);
  color: var(--accent);
  font-size: 18px;
  font-weight: 400;
  opacity: 0.7;
}
.cmp-clickable.cmp-active .cmp-chevron {
  opacity: 1;
}

/* Hotfix: .cmp-clickable adds 8px vertical padding, which pushes the bullet
   dot out of alignment with the text. Each kit's .cmp-bullet::before rule
   uses its own top value, so every kit that overrides the dot needs a
   matching clickable override. Formula: clickable-top = base-top + 8px. */
.cmp-bullet.cmp-clickable::before {
  top: 16px;
}

/* Mode B: drill target column */
.cmp-col-drill-target {
  background: rgba(0, 0, 0, 0.025);
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 24px 22px;
  gap: 14px;
}
.cmp-drill-target {
  flex: 1;
  font-family: var(--font-body);
}
.cmp-drill-empty {
  color: var(--muted);
  font-style: italic;
  font-size: 12px;
}
.cmp-drill-title {
  font-family: var(--font-heading);
  font-size: 17px;
  font-weight: 500;
  color: var(--primary);
  margin-bottom: 10px;
  line-height: 1.2;
}
.cmp-drill-body {
  font-size: 13px;
  line-height: 1.55;
  color: var(--ink);
  margin: 0 0 12px 0;
}
.cmp-drill-sub {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.cmp-drill-sub li {
  position: relative;
  padding-left: 14px;
  font-size: 12px;
  line-height: 1.5;
  color: var(--ink);
}
.cmp-drill-sub li::before {
  content: "";
  position: absolute;
  left: 0;
  top: 7px;
  width: 4px;
  height: 4px;
  border-radius: 50%;
  background: var(--accent);
}

/* Footer slots */
.cmp-footer {
  border-top: 1px solid var(--border);
  padding-top: 14px;
}
.cmp-footer-stat .cmp-stat-value {
  font-family: var(--font-heading);
  font-size: 28px;
  font-weight: 500;
  color: var(--primary);
  letter-spacing: -0.02em;
  line-height: 1;
}
.cmp-footer-stat .cmp-stat-label {
  font-family: var(--font-mono);
  font-size: 9px;
  text-transform: uppercase;
  letter-spacing: 0.12em;
  color: var(--muted);
  margin-top: 6px;
}
.cmp-footer-caption {
  font-family: var(--font-body);
  font-size: 12px;
  color: var(--muted);
  font-style: italic;
  line-height: 1.5;
}

/* ----- Per-kit comparison overrides ----- */

/* Editorial: italic emphasis on titles */
.slide.kit-editorial .cmp-title { font-style: normal; }
.slide.kit-editorial .cmp-title em { font-style: italic; color: var(--accent); }
.slide.kit-editorial .cmp-lede { font-style: italic; }

/* Modern Tech: arrow bullets, no italics, dense */
.slide.kit-modern-tech .cmp-bullet::before {
  border-radius: 0;
  width: 6px;
  height: 6px;
  background: none;
  border-left: 2px solid var(--accent);
  border-bottom: 2px solid var(--accent);
  transform: rotate(-45deg);
  top: 7px;
}
.slide.kit-modern-tech .cmp-bullet.cmp-clickable::before { top: 15px; }
.slide.kit-modern-tech .cmp-footer-stat .cmp-stat-value { font-family: var(--font-mono); font-weight: 600; }
.slide.kit-modern-tech .cmp-lede { color: var(--muted); font-weight: 400; }

/* Boutique: italic display headers, em-dash dividers */
.slide.kit-boutique .cmp-title { font-style: italic; font-weight: 400; }
.slide.kit-boutique .cmp-header { border-bottom: none; padding-bottom: 0; }
.slide.kit-boutique .cmp-body { padding-top: 8px; }
.slide.kit-boutique .cmp-lede { font-style: italic; color: var(--muted); }

/* Brutalist: hard borders, numbered list, all-caps headers */
.slide.kit-brutalist .slide-inner.comparison { gap: 0; }
.slide.kit-brutalist .cmp-col { border: 2px solid var(--primary); padding: 22px 20px; }
.slide.kit-brutalist .cmp-col + .cmp-col { border-left: 0; }
.slide.kit-brutalist .cmp-title { text-transform: uppercase; font-weight: 900; letter-spacing: -0.02em; }
.slide.kit-brutalist .cmp-body-mixed { counter-reset: cmp-bullet; }
.slide.kit-brutalist .cmp-bullet { padding-left: 28px; counter-increment: cmp-bullet; }
.slide.kit-brutalist .cmp-bullet::before {
  content: counter(cmp-bullet, decimal-leading-zero);
  background: none;
  width: auto;
  height: auto;
  border-radius: 0;
  font-family: var(--font-mono);
  font-size: 11px;
  font-weight: 700;
  color: var(--accent);
  top: 0;
}
.slide.kit-brutalist .cmp-bullet.cmp-clickable::before { top: 8px; }
.slide.kit-brutalist .cmp-col-drill-target { border-radius: 0; background: var(--accent); color: var(--primary); }
.slide.kit-brutalist .cmp-lede { font-family: var(--font-mono); text-transform: uppercase; font-size: 11px; letter-spacing: 0.08em; color: var(--accent); }

/* Corporate Standard: checkmark bullets in soft circles */
.slide.kit-corporate-standard .cmp-bullet::before {
  content: "✓";
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: rgba(200, 164, 86, 0.18);
  color: var(--accent);
  font-size: 10px;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
  top: 2px;
}
.slide.kit-corporate-standard .cmp-bullet.cmp-clickable::before { top: 10px; }
.slide.kit-corporate-standard .cmp-bullet { padding-left: 24px; }
.slide.kit-corporate-standard .cmp-lede { color: var(--muted); }

/* Warm Modern: small filled-square coral bullets, generous spacing */
.slide.kit-warm-modern .slide-inner.comparison { gap: 36px; padding: 64px 72px; }
.slide.kit-warm-modern .cmp-bullet::before {
  border-radius: 0;
  width: 8px;
  height: 8px;
  background: var(--accent);
  top: 7px;
}
.slide.kit-warm-modern .cmp-bullet.cmp-clickable::before { top: 15px; }
.slide.kit-warm-modern .cmp-bullet { padding-left: 18px; }
.slide.kit-warm-modern .cmp-lede { color: var(--muted); font-weight: 400; }
.slide.kit-warm-modern .cmp-title em { font-style: normal; color: var(--accent); }
.slide.kit-warm-modern .cmp-col-drill-target {
  background: linear-gradient(160deg, #FCFAF7 0%, #F5F0E8 100%);
  border-radius: 10px;
}

/* Warm Modern: closing slide override.
   The default closing slide uses a dark gradient + white text. Warm Modern's
   primary color (#1C1917) is near-black, so dark-on-dark would be invisible.
   Override to a light cream background with dark text — keeps the kit's
   warm/approachable identity consistent through to the final slide. */
.slide.kit-warm-modern .closing {
  background: linear-gradient(160deg, #FCFAF7 0%, #F5F0E8 100%);
  color: var(--ink);
}
.slide.kit-warm-modern .closing .eyebrow {
  color: var(--accent);
  font-family: var(--font-mono);
  letter-spacing: 0.16em;
  font-weight: 500;
}
.slide.kit-warm-modern .closing .title {
  color: var(--primary);
  font-family: 'DM Sans', sans-serif;
  font-weight: 500;
  letter-spacing: -0.025em;
}
.slide.kit-warm-modern .closing .title em {
  color: var(--accent);
  font-style: normal;
}
.slide.kit-warm-modern .closing .lede {
  color: var(--primary-light);
}
`
}

// The deck navigation script — same in preview and export.
export const DECK_NAV_SCRIPT = `
const slides = document.querySelectorAll('.slide');
const totalSlides = slides.length;
let current = 0;
const dotsContainer = document.getElementById('navDots');
if (dotsContainer) {
  slides.forEach((_, i) => {
    const dot = document.createElement('button');
    dot.className = 'nav-dot' + (i === 0 ? ' active' : '');
    dot.onclick = () => goTo(i);
    dot.setAttribute('aria-label', 'Go to slide ' + (i + 1));
    dotsContainer.appendChild(dot);
  });
}
const dots = document.querySelectorAll('.nav-dot');
function goTo(n) {
  if (n < 0 || n >= totalSlides || n === current) return;
  slides[current].classList.remove('active');
  if (dots[current]) dots[current].classList.remove('active');
  current = n;
  slides[current].classList.add('active');
  if (dots[current]) dots[current].classList.add('active');
}
function next() { goTo((current + 1) % totalSlides); }
function prev() { goTo((current - 1 + totalSlides) % totalSlides); }
document.addEventListener('keydown', (e) => {
  if (['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)) return;
  if (e.key === 'ArrowRight') { e.preventDefault(); next(); }
  else if (e.key === 'ArrowLeft') { e.preventDefault(); prev(); }
  else if (e.key === 'Home') goTo(0);
  else if (e.key === 'End') goTo(totalSlides - 1);
});
`
