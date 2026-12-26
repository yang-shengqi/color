(function (OK) {
'use strict';
/* ============================================================
 * color/wcag-panel.js —— WCAG 2.2 检测结果（独立模块，配色方案之后）
 * 复用现有卡片：.cl-r2-card / .cl-panel__t / .cl-panel / .cl-harm__cell/.cl-harm__face / .gl-wcag__badge / .gl-chip / .gl-btn。
 * 布局：① 对比矩阵（1×4 色样瓦片，比值+徽章同行：数值左、结果右，避免白底白徽章消失）；② 判定(左 1×2) + 逐色(右 2×2) 并一栏。
 * 背景/前景走 CSS 变量 --wc-bg/--wc-fg，绕开系统 contrast.js 自动纠色。自包含：监听 --primary 与 #clHarm，不碰共享 render()。
 * ============================================================ */
const {  contrast  } = OK.math;
const {  nearestPass  } = OK.wcag;

const WHITE = '#ffffff', DARK = '#0d0f14';
let setPrimary = null;

function grade(r) { return r >= 7 ? ['ok', 'AAA'] : r >= 4.5 ? ['ok', 'AA'] : r >= 3 ? ['mid', '3:1'] : ['fail', '✕']; }
/* 瓦片：上层色样(仅 Aa)，下层一行=比值(左)+徽章(右)，再下=说明 */
function tile(bg, fg, label, ratio) {
  const [c, t] = grade(ratio);
  return '<div class="cl-harm__cell"><div class="cl-harm__face wcag-tile" style="--wc-bg:' + bg + ';--wc-fg:' + fg + '">' +
    '<i class="cl-harm__tile" aria-hidden="true"></i>' +
    '<span class="wcag-aa" aria-hidden="true">Aa</span>' +
    '</div>' +
    '<div class="wcag-body">' +
    '<div class="wcag-row"><b class="wcag-ratio">' + ratio.toFixed(2) + ':1</b><span class="gl-wcag__badge ' + c + '">' + t + '</span></div>' +
    '<span class="cl-harm__role">' + label + '</span>' +
    '</div></div>';
}

function render(hex, palette) {
  const el = document.getElementById('wcagPanel');
  if (!el || !hex) return;
  const rw = contrast(hex, WHITE), rd = contrast(hex, DARK), best = Math.max(rw, rd);
  let h = '';
  h += '<div class="cl-panel__t">对比矩阵 · 主色 ' + hex + '</div><div class="cl-harm__strip">' +
    tile(hex, WHITE, '主色底 · 白字', rw) +
    tile(hex, DARK, '主色底 · 黑字', rd) +
    tile(WHITE, hex, '白底 · 主色字', rw) +
    tile(DARK, hex, '深底 · 主色字', rd) +
    '</div>';
  // 配色方案逐色（通栏，2 列网格）
  if (palette && palette.length) {
    h += '<div class="cl-panel__t">配色方案逐色</div><div class="cl-harm__strip cl-wcag-colors">' +
      palette.map((c) => { const cr = contrast(c, WHITE), cd = contrast(c, DARK); return tile(c, cr >= cd ? WHITE : DARK, c, Math.max(cr, cd)); }).join('') +
      '</div>';
  }
  if (best < 4.5) {
    const fix = nearestPass(hex);
    h += '<div class="cl-wcag-actions"><button type="button" class="gl-btn gl-btn--primary" id="wcagFix"' + (fix ? '' : ' disabled') + '>' + (fix ? ('换达标色 → ' + fix) : '无达标明度可换') + '</button></div>';
  }
  el.innerHTML = h;
  const fb = document.getElementById('wcagFix');
  if (fb) fb.addEventListener('click', () => { const fix = nearestPass(hex); if (fix && setPrimary) setPrimary(fix); });
}

function currentHex() { const v = getComputedStyle(document.documentElement).getPropertyValue('--primary').trim(); return /^#[0-9a-fA-F]{6}$/.test(v) ? v : null; }
function paletteColors() { return [...document.querySelectorAll('#clHarm .cl-harm__cell[data-copy]')].map((c) => c.dataset.copy).filter((h) => /^#[0-9a-fA-F]{6}$/.test(h)); }

function initWcagPanel(sp) {
  setPrimary = typeof sp === 'function' ? sp : null;
  let hex = currentHex() || '#10B981';
  render(hex, paletteColors());
  if (typeof MutationObserver === 'function') {
    let raf = 0;
    const later = () => { if (raf) return; raf = requestAnimationFrame(() => { raf = 0; const h = currentHex(); if (h) hex = h; render(hex, paletteColors()); }); };  // 取色器拖动时每帧最多重建一次
    const mo = new MutationObserver(later);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['style'] });
    const harm = document.getElementById('clHarm'); if (harm) mo.observe(harm, { childList: true, subtree: true });
  }
}

OK.wcagPanel = Object.assign(OK.wcagPanel || {}, { initWcagPanel: initWcagPanel });
})(window.OKC = window.OKC || {});
