(function (OK) {
'use strict';
/* ============================================================
 * color/plaid-demo.js —— 主色网格演示（自色彩页同步版 2026-12-25）
 * 同一 plaid 几何双卡对照：左=黑条纹+主色底，右=白条纹+主色底；300vmax 壳承接旋转缩放。
 * 自包含：MO 监听 --primary（rAF 节流）。
 * ============================================================ */
const copyText = OK.lad.copyText;
const DEFAULTS = { angle: 45, width: 24, gap: 48, rot: 0, zoom: 1 };
const SLIDERS = [
  { k: 'width', label: '宽度', min: 4, max: 80, step: 1, unit: 'px' },
  { k: 'gap', label: '间隔', min: 16, max: 200, step: 2, unit: 'px' },
  { k: 'rot', label: '旋转', min: 0, max: 360, step: 5, unit: '°' },
  { k: 'zoom', label: '缩放', min: 0.5, max: 3, step: 0.1, unit: 'x' },
];
const P = Object.assign({}, DEFAULTS);
let current = '';

function readPrimary() { const v = getComputedStyle(document.documentElement).getPropertyValue('--primary').trim(); return /^#[0-9a-fA-F]{6}$/.test(v) ? v.toUpperCase() : null; }

function plaidCss(stripe) {
  return 'repeating-linear-gradient(' + P.angle + 'deg, transparent 0, transparent ' + P.width + 'px, ' + stripe + ' ' + P.width + 'px, ' + stripe + ' ' + P.gap + 'px),' +
    'repeating-linear-gradient(' + (-P.angle) + 'deg, transparent 0, transparent ' + P.width + 'px, ' + stripe + ' ' + P.width + 'px, ' + stripe + ' ' + P.gap + 'px)';
}

function paint() {
  if (!current) return;
  const shell = 'rotate(' + P.rot + 'deg) scale(' + P.zoom + ')';
  const dark = document.getElementById('clPdDark');
  const light = document.getElementById('clPdLight');
  if (dark) { dark.style.backgroundColor = current; dark.style.backgroundImage = plaidCss('rgba(0,0,0,0.15)'); dark.style.transform = shell; }
  if (light) { light.style.backgroundColor = current; light.style.backgroundImage = plaidCss('rgba(255,255,255,0.15)'); light.style.transform = shell; }
}

function sliderCell(s) {
  return '<div class="gl-cell"><span class="gl-cell__label">' + s.label + '</span>' +
    '<span class="gl-cell__ctrl"><span class="gl-cell__rangewrap">' +
    '<input class="gl-cell__range" type="range" data-k="' + s.k + '" min="' + s.min + '" max="' + s.max + '" step="' + s.step + '" value="' + P[s.k] + '">' +
    '<output class="gl-cell__val" data-o="' + s.k + '">' + P[s.k] + s.unit + '</output>' +
    '</span></span></div>';
}

function initPlaidDemo() {
  const mount = document.getElementById('clPdConsole'); if (!mount) return;
  mount.innerHTML = SLIDERS.map(sliderCell).join('');
  mount.querySelectorAll('[data-k]').forEach((inp) => {
    const cfg = SLIDERS.filter((s) => s.k === inp.dataset.k)[0]; if (!cfg) return;
    inp.addEventListener('input', () => {
      P[cfg.k] = parseFloat(inp.value);
      const o = mount.querySelector('[data-o="' + cfg.k + '"]'); if (o) o.textContent = inp.value + cfg.unit;
      paint();
    });
  });
  function cssFor(key) {
    const stripe = key === 'dark' ? 'rgba(0,0,0,0.15)' : 'rgba(255,255,255,0.15)';
    return 'background: ' + current + ';\nbackground-image: ' + plaidCss(stripe) + ';';
  }
  function syncCodes() {
    const a = document.getElementById('clPdCodeDark'), b = document.getElementById('clPdCodeLight');
    if (a) a.textContent = cssFor('dark');
    if (b) b.textContent = cssFor('light');
  }
  const origPaint = paint;
  paint = function () { origPaint(); syncCodes(); };
  current = readPrimary() || '#10B981';
  paint();
  document.querySelectorAll('#clPdCols [data-pcopy]').forEach((btn) => {
    btn.addEventListener('click', () => copyText(cssFor(btn.dataset.pcopy)));
  });
  if (typeof MutationObserver === 'function') {
    let raf = 0;
    new MutationObserver(() => {
      if (raf) return;
      raf = requestAnimationFrame(() => { raf = 0; const p = readPrimary(); if (p && p !== current) { current = p; paint(); } });
    }).observe(document.documentElement, { attributes: true, attributeFilter: ['style'] });
  }
}

OK.plaidDemo = Object.assign(OK.plaidDemo || {}, { initPlaidDemo: initPlaidDemo });
})(window.OKC = window.OKC || {});
