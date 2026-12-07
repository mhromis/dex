// =============================================================================
// SLIDE RENDERER
// =============================================================================
// Turns a slide JSON object into HTML. Used in two places:
//   1. Live preview (rendered into an iframe in the editor)
//   2. Export (concatenated into the standalone HTML file)
//
// Both consumers get the same output, so what you see in the editor matches
// what you'll get in the exported file.
//
// The kitId is passed in by the caller (App or exporter) and added as a class
// on the .slide element so kit-specific CSS can target it.
// =============================================================================

// ----- HTML escape (defense against user-typed angle brackets in text) ------
function escapeHtml(str) {
  if (str == null) return ''
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;')
}

// Allow line breaks in title content (\n becomes <br>)
function formatTitleContent(str) {
  return escapeHtml(str).replace(/\n/g, '<br>')
}

// ----- Block renderers -------------------------------------------------------

function renderEyebrow(block) {
  return `<div class="eyebrow">${escapeHtml(block.content)}</div>`
}

function renderTitle(block) {
  return `<h2 class="title">${formatTitleContent(block.content)}</h2>`
}

function renderLede(block) {
  return `<p class="lede">${escapeHtml(block.content)}</p>`
}

function renderBullets(block) {
  const items = block.items
    .map((item) => {
      const safe = escapeHtml(item.text)
      // Bold the first phrase if there's an em-dash (matches v1 prototype style)
      const formatted = safe.replace(
        /^([^—–-]+)(\s*[—–-]\s*)(.*)$/,
        '<b>$1</b>$2$3'
      )
      return `      <li><span>${formatted}</span></li>`
    })
    .join('\n')
  return `<ul class="bullets">\n${items}\n    </ul>`
}

function renderStats(block) {
  const items = block.items
    .map((item) => {
      // Split a value like "94%" into "94" + "<sup>%</sup>"
      const match = String(item.value).match(/^(.+?)([%×+]+)?$/)
      const num = match ? match[1] : item.value
      const unit = match && match[2] ? `<sup>${escapeHtml(match[2])}</sup>` : ''
      return `      <div class="stat"><div class="stat-value">${escapeHtml(num)}${unit}</div><div class="stat-label">${escapeHtml(item.label)}</div></div>`
    })
    .join('\n')
  return `<div class="stat-row">\n${items}\n    </div>`
}

function renderDivider() {
  return `<hr class="block-divider">`
}

function renderBlock(block) {
  switch (block.type) {
    case 'eyebrow': return renderEyebrow(block)
    case 'title': return renderTitle(block)
    case 'lede': return renderLede(block)
    case 'bullets': return renderBullets(block)
    case 'stats': return renderStats(block)
    case 'divider': return renderDivider()
    default: return ''
  }
}

function renderBlocks(blocks) {
  return blocks.map(renderBlock).join('\n    ')
}

// ----- Slide renderers -------------------------------------------------------

function renderContentSlide(slide, slideIndex, kitClass) {
  const blocks = renderBlocks(slide.textZone.blocks)
  const widgetHtml = slide.demoZone?.widgetHtml || `
    <div class="demo-placeholder">
      <div class="demo-placeholder-icon">◇</div>
      <div class="demo-placeholder-text">Widget will render here</div>
      <div class="demo-placeholder-hint">Use the Demo tab to generate or paste a widget</div>
    </div>`
  const demoLabel = slide.demoZone?.demoLabel || 'Live Demo'
  const appUrl = slide.demoZone?.appUrl || 'demo.app.io'

  return `
<section class="slide${slideIndex === 0 ? ' active' : ''}${kitClass}" data-slide="${slideIndex}">
  <div class="slide-inner detail">
    <div class="detail-left">
    ${blocks}
    </div>
    <div class="detail-right">
      <div class="demo-label">${escapeHtml(demoLabel)}</div>
      <div class="demo-frame">
        <div class="demo-header">
          <span class="demo-dot r"></span><span class="demo-dot y"></span><span class="demo-dot g"></span>
          <span class="demo-header-title">${escapeHtml(appUrl)}</span>
        </div>
        ${widgetHtml}
      </div>
    </div>
  </div>
</section>`
}

function renderTitleSlide(slide, slideIndex, kitClass) {
  const blocks = renderBlocks(slide.textZone.blocks)
  return `
<section class="slide${slideIndex === 0 ? ' active' : ''}${kitClass}" data-slide="${slideIndex}">
  <div class="slide-inner cover">
    <div class="cover-center">
    ${blocks}
    </div>
  </div>
</section>`
}

function renderClosingSlide(slide, slideIndex, kitClass) {
  const blocks = renderBlocks(slide.textZone.blocks)
  return `
<section class="slide${slideIndex === 0 ? ' active' : ''}${kitClass}" data-slide="${slideIndex}">
  <div class="slide-inner closing">
    <div class="closing-inner">
    ${blocks}
    </div>
  </div>
</section>`
}

// ----- Comparison slide ------------------------------------------------------

function renderComparisonHeader(header) {
  if (!header) return ''
  const eyebrow = header.eyebrow ? `<div class="cmp-eyebrow">${escapeHtml(header.eyebrow)}</div>` : ''
  const title = header.title ? `<div class="cmp-title">${formatTitleContent(header.title)}</div>` : ''
  const lede = header.lede ? `<div class="cmp-lede">${escapeHtml(header.lede)}</div>` : ''
  return `<div class="cmp-header">${eyebrow}${title}${lede}</div>`
}

// Render a single body item. Every item type shares the same clickable
// handling: when the column is clickable, the element gets .cmp-clickable,
// data-drill-id, data-source-col, and a chevron affordance. The item type
// determines the wrapper element and class only.
function renderComparisonItem(item, columnIndex, isClickable) {
  const safe = escapeHtml(item.text)
  // Em-dash auto-bold: "Discovery — scope and plan" becomes "<b>Discovery</b> — scope and plan".
  // Applied to bullet and plain items (short labels that benefit from a bold lead phrase).
  // Skipped for paragraph items — prose shouldn't get random bolding from stray dashes.
  const itemType = item.itemType || 'bullet'
  const formatted = itemType === 'paragraph'
    ? safe
    : safe.replace(/^([^—–-]+)(\s*[—–-]\s*)(.*)$/, '<b>$1</b>$2$3')
  const clickAttrs = isClickable
    ? ` data-drill-id="${escapeHtml(item.id)}" data-source-col="${columnIndex}"`
    : ''
  const chevron = isClickable ? '<span class="cmp-chevron">›</span>' : ''
  const clickableClass = isClickable ? ' cmp-clickable' : ''

  if (itemType === 'paragraph') {
    return `      <p class="cmp-item-paragraph${clickableClass}"${clickAttrs}>${formatted}${chevron}</p>`
  }
  if (itemType === 'plain') {
    return `      <div class="cmp-item-plain${clickableClass}"${clickAttrs}><span>${formatted}</span>${chevron}</div>`
  }
  // bullet (default)
  return `      <div class="cmp-bullet${clickableClass}"${clickAttrs}><span>${formatted}</span>${chevron}</div>`
}

function renderComparisonBody(body, columnIndex) {
  if (!body) return ''
  const isClickable = body.clickable === true
  const items = body.items
    .map((item) => renderComparisonItem(item, columnIndex, isClickable))
    .join('\n')
  return `<div class="cmp-body cmp-body-mixed${isClickable ? ' cmp-clickable-list' : ''}">\n${items}\n    </div>`
}

function renderComparisonFooter(footer) {
  if (!footer) return ''
  if (footer.type === 'caption') {
    return `<div class="cmp-footer cmp-footer-caption">${escapeHtml(footer.label)}</div>`
  }
  // stat
  const value = escapeHtml(footer.value)
  const label = escapeHtml(footer.label)
  return `<div class="cmp-footer cmp-footer-stat"><div class="cmp-stat-value">${value}</div><div class="cmp-stat-label">${label}</div></div>`
}

function renderComparisonColumn(column, columnIndex, isDrillTarget) {
  const header = renderComparisonHeader(column.header)
  const body = isDrillTarget ? '<div class="cmp-drill-target" data-drill-target="true"></div>' : renderComparisonBody(column.body, columnIndex)
  const footer = renderComparisonFooter(column.footer)
  return `    <div class="cmp-col cmp-col-${columnIndex}${isDrillTarget ? ' cmp-col-drill-target' : ''}">
      ${header}
      ${body}
      ${footer}
    </div>`
}

function renderComparisonSlide(slide, slideIndex, kitClass, context) {
  const { layout, columns } = slide
  const ratioClass = `cmp-ratio-${layout.columnRatios.replace(/:/g, '-')}`
  const modeClass = layout.mode === 'drillthrough' ? 'cmp-mode-drill' : 'cmp-mode-static'
  const isDrillthrough = layout.mode === 'drillthrough'
  const drillTargetIndex = isDrillthrough ? columns.length - 1 : -1

  const renderedColumns = columns
    .map((col, i) => renderComparisonColumn(col, i, i === drillTargetIndex))
    .join('\n')

  // For drill-through mode, embed the data needed by the click handler script
  let drillData = ''
  let drillScript = ''
  if (isDrillthrough) {
    const drillItems = {}
    columns.forEach((col, colIdx) => {
      if (colIdx === drillTargetIndex) return
      if (col.body?.clickable && Array.isArray(col.body.items)) {
        col.body.items.forEach((item) => {
          if (item.detail) {
            drillItems[item.id] = item.detail
          }
        })
      }
    })
    const drillJson = JSON.stringify(drillItems).replace(/</g, '\\u003c')
    drillData = `<script type="application/json" class="cmp-drill-data">${drillJson}</script>`
    drillScript = renderComparisonDrillScript(slide.id, context)
  }

  return `
<section class="slide${slideIndex === 0 ? ' active' : ''}${kitClass}" data-slide="${slideIndex}">
  <div class="slide-inner comparison ${ratioClass} ${modeClass}">
${renderedColumns}
  </div>
  ${drillData}
  ${drillScript}
</section>`
}

// Click-to-update JS embedded in drill-through comparison slides.
// Runs on slide mount, listens for clicks on .cmp-clickable bullets, swaps
// the drill-target column's content, and posts STATE_CHANGED for preservation.
//
// Initial render differs by context:
//   - 'preview': auto-select the first clickable item so authors can see the
//     populated state while editing.
//   - 'export':  render the empty-state placeholder and wait for a click, so
//     the exported deliverable opens with a clean layered-reveal.
function renderComparisonDrillScript(slideId, context) {
  return `<script>
(function() {
  var slideEl = document.querySelector('section[data-slide] .cmp-mode-drill');
  if (!slideEl) return;
  var section = slideEl.closest('section');
  var dataEl = section.querySelector('.cmp-drill-data');
  if (!dataEl) return;
  var drillItems = {};
  try { drillItems = JSON.parse(dataEl.textContent); } catch (e) { return; }
  var target = section.querySelector('[data-drill-target]');
  if (!target) return;

  function escapeHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#039;');
  }

  function renderDetail(detail) {
    if (!detail) {
      target.innerHTML = '<div class="cmp-drill-empty">Click an item to view details</div>';
      return;
    }
    var sub = '';
    if (Array.isArray(detail.subBullets) && detail.subBullets.length > 0) {
      sub = '<ul class="cmp-drill-sub">' +
        detail.subBullets.map(function(b) { return '<li>' + escapeHtml(b) + '</li>'; }).join('') +
        '</ul>';
    }
    target.innerHTML =
      '<div class="cmp-drill-title">' + escapeHtml(detail.title) + '</div>' +
      '<p class="cmp-drill-body">' + escapeHtml(detail.body) + '</p>' +
      sub;
  }

  var activeId = null;
  function setActive(id) {
    activeId = id;
    var detail = drillItems[id];
    if (!detail) {
      // Active id no longer exists (e.g. user deleted the bullet in the editor).
      // Fall back to the first available item rather than rendering empty.
      var ids = Object.keys(drillItems);
      if (ids.length > 0) {
        activeId = ids[0];
        detail = drillItems[activeId];
      }
    }
    section.querySelectorAll('.cmp-clickable').forEach(function(el) {
      el.classList.toggle('cmp-active', el.getAttribute('data-drill-id') === activeId);
    });
    renderDetail(detail);
    if (window.parent !== window) {
      window.parent.postMessage({ type: 'STATE_CHANGED', activeDrillItem: activeId }, '*');
    }
  }

  section.querySelectorAll('.cmp-clickable').forEach(function(el) {
    el.addEventListener('click', function() {
      setActive(el.getAttribute('data-drill-id'));
    });
  });

  window.addEventListener('message', function(e) {
    if (e.data && e.data.type === 'RESTORE_STATE' && e.data.activeDrillItem) {
      setActive(e.data.activeDrillItem);
    }
  });

  // Initial render — context-dependent. In the editor preview we auto-select
  // the first clickable so authors see the populated state. In exported HTML
  // we show the placeholder and wait for the reader to click.
  if (${JSON.stringify(context)} === 'preview') {
    var firstClickable = section.querySelector('.cmp-clickable');
    if (firstClickable) {
      setActive(firstClickable.getAttribute('data-drill-id'));
    } else {
      renderDetail(null);
    }
  } else {
    renderDetail(null);
  }
})();
</script>`
}

// `context` is 'preview' (editor live preview) or 'export' (standalone HTML).
// Defaults to 'preview' so any forgotten caller gets the more permissive
// behavior rather than an accidentally-blank export. Currently only affects
// drill-through comparison slides' initial-render behavior.
export function renderSlide(slide, slideIndex, kitId, context = 'preview') {
  // Build the kit class string. If no kit, no class.
  const kitClass = kitId ? ` kit-${kitId}` : ''
  switch (slide.type) {
    case 'content': return renderContentSlide(slide, slideIndex, kitClass)
    case 'title': return renderTitleSlide(slide, slideIndex, kitClass)
    case 'closing': return renderClosingSlide(slide, slideIndex, kitClass)
    case 'comparison': return renderComparisonSlide(slide, slideIndex, kitClass, context)
    default: return ''
  }
}
