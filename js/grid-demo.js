(function (OK) {
'use strict';
/* ============================================================
 * color/grid-demo.js —— 明度阶梯·网格演示（新版：双层卡片 1:0.3 画布 + 1×3 控制台 + 预设下拉）
 * 本模块不依赖 state：init 由装配器注入 setPrimary，自含 MutationObserver 监听 --primary（rAF 节流）。
 * ============================================================ */
const { grayLadder } = OK.math;

const DEFAULTS = { bg: '', size: 40, angle: 45, wA: 40, wB: 20, rot: 0, zoom: 1 };   /* bg 空=跟随主题（2026-12-25 昼夜适配），用户选色后固定 */
function themeBg() { const v = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim(); return /^#[0-9a-fA-F]{6}$/.test(v) ? v.toUpperCase() : '#0F1015'; }
const SLIDERS = [
  { k: 'size',  label: '网格', min: 10,  max: 100, step: 2,   unit: 'px' },
  { k: 'angle', label: '角度', min: 0,   max: 180, step: 5,   unit: '°' },
  { k: 'wA',    label: '线A',  min: 5,   max: 95,  step: 5,   unit: '%' },
  { k: 'wB',    label: '线B',  min: 5,   max: 95,  step: 5,   unit: '%' },
  { k: 'rot',   label: '旋转', min: 0,   max: 360, step: 5,   unit: '°' },
  { k: 'zoom',  label: '缩放', min: 0.5, max: 3,   step: 0.1, unit: 'x' },
];
const P = Object.assign({}, DEFAULTS);
let current = '#10B981';
let mode = 'light';            // light=主色(明度) / gray=灰度，仅影响本画布
let setPrimary = null;
let paintHL = null;

function hexRgb(hex) { hex = (hex || '').replace('#', ''); if (hex.length === 3) hex = hex.split('').map((c) => c + c).join(''); const n = parseInt(hex, 16) || 0; return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
function normHex(v) { v = (v || '').trim(); if (/^#[0-9a-fA-F]{6}$/.test(v)) return v.toUpperCase(); if (/^[0-9a-fA-F]{6}$/.test(v)) return '#' + v.toUpperCase(); if (/^#?[0-9a-fA-F]{3}$/.test(v)) { v = v.replace('#', ''); return '#' + v.split('').map((c) => c + c).join('').toUpperCase(); } return null; }
function lineHex() { if (mode === 'gray') { const g = grayLadder(current); return (g && g[2] && g[2].hex) || '#8A8A8A'; } return current; }

function paint() {
  const cv = document.getElementById('gdCanvas'); if (!cv) return;
  cv.style.background = P.bg || themeBg();
  const [r, g, b] = hexRgb(lineHex()); const gc = 'rgba(' + r + ', ' + g + ', ' + b + ', 0.85)';
  const inner = cv.querySelector('.gd-inner'); if (!inner) return;
  inner.style.transform = 'rotate(' + P.rot + 'deg) scale(' + P.zoom + ')';
  inner.style.backgroundImage = 'linear-gradient(' + P.angle + 'deg, ' + gc + ', transparent ' + P.wA + '%), linear-gradient(-90deg, ' + gc + ', transparent ' + P.wB + '%)';
  inner.style.backgroundSize = P.size + 'px ' + P.size + 'px';
  if (paintHL) paintHL();
}

function colorCell(id, label, val) {
  return '<div class="gl-cell"><span class="gl-cell__label">' + label + '</span>' +
    '<span class="gl-cell__color"><input class="gl-cell__colorsw" type="color" data-cpick="' + id + '" value="' + val + '">' +
    '<input class="gl-cell__colorhex" data-chex="' + id + '" type="text" spellcheck="false" value="' + val.toUpperCase() + '"></span></div>';
}
function sliderCell(s) {
  return '<div class="gl-cell"><span class="gl-cell__label">' + s.label + '</span>' +
    '<span class="gl-cell__ctrl"><span class="gl-cell__rangewrap">' +
    '<input class="gl-cell__range" type="range" data-k="' + s.k + '" min="' + s.min + '" max="' + s.max + '" step="' + s.step + '" value="' + P[s.k] + '">' +
    '<output class="gl-cell__val" data-o="' + s.k + '">' + P[s.k] + s.unit + '</output>' +
    '</span></span></div>';
}

function syncSeg() {
  document.querySelectorAll('[data-gdmode]').forEach((b) => b.classList.toggle('is-active', b.dataset.gdmode === mode));
  const lab = document.querySelector('#gdPreset .gl-select__label'); if (lab) lab.textContent = mode === 'gray' ? '灰度阶梯' : '明度阶梯';
  const act = document.querySelector('.gd-preset-menu .gl-menu__item[data-v="' + mode + '"]');
  document.querySelectorAll('.gd-preset-menu .gl-menu__item').forEach((x) => x.classList.toggle('is-active', x === act));
}
function readPrimary() { const v = getComputedStyle(document.documentElement).getPropertyValue('--primary').trim(); return /^#[0-9a-fA-F]{6}$/.test(v) ? v : null; }
function applyPrimary(hex) {
  if (!hex) return; current = hex;
  const mount = document.getElementById('gdConsole'); if (!mount) { paint(); return; }
  const lnPick = mount.querySelector('[data-cpick="line"]'), lnHex = mount.querySelector('[data-chex="line"]');
  if (lnPick && lnPick.value.toLowerCase() !== hex.toLowerCase()) lnPick.value = hex;
  if (lnHex && lnHex !== document.activeElement) lnHex.value = hex.toUpperCase();
  paint();
}

function initGridDemo(sp) {
  setPrimary = typeof sp === 'function' ? sp : null;
  const mount = document.getElementById('gdConsole'); if (!mount) return;
  mount.innerHTML =
    '<div class="gl-cell"><span class="gl-cell__label">预设</span><span class="gl-cell__ctrl"><button type="button" class="gl-select" id="gdPreset" aria-haspopup="listbox" aria-expanded="false"><span class="gl-select__label">明度阶梯</span><span class="gl-select__chev"><svg viewBox="0 0 12 12" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 5l3 3 3-3"/></svg></span></button></span></div>' +
    colorCell('bg', '背景', P.bg || themeBg()) +
    colorCell('line', '主色', current) +
    SLIDERS.map(sliderCell).join('');

  /* 预设下拉：复刻控制台 .gl-select + .gl-menu 皮肤，弹层逻辑自持 */
  const preset = document.getElementById('gdPreset');
  function closePreset() { const old = document.querySelector('.gd-preset-menu'); if (old) old.remove(); if (preset) preset.setAttribute('aria-expanded', 'false'); }
  preset && preset.addEventListener('click', (e) => {
    e.stopPropagation();
    const was = document.querySelector('.gd-preset-menu'); closePreset(); if (was) return;
    const r = preset.getBoundingClientRect();
    const m = document.createElement('div');
    m.className = 'gl-menu gl-menu--popup gd-preset-menu';
    m.style.left = Math.max(8, Math.min(r.left, window.innerWidth - 190)) + 'px';
    m.style.top = (r.bottom + 6) + 'px';
    m.setAttribute('role', 'listbox');
    m.innerHTML = '<button type="button" class="gl-menu__item" data-v="light">明度阶梯</button><button type="button" class="gl-menu__item" data-v="gray">灰度阶梯</button>';
    document.body.appendChild(m);
    preset.setAttribute('aria-expanded', 'true');
    syncSeg();
    m.addEventListener('click', (ev) => {
      const it = ev.target.closest('[data-v]'); if (!it) return;
      mode = it.dataset.v; closePreset(); syncSeg(); paint();
    });
  });
  document.addEventListener('click', (e) => { if (!e.target.closest('.gd-preset-menu') && !e.target.closest('#gdPreset')) closePreset(); });
  window.addEventListener('scroll', closePreset, { passive: true });

  const bgPick = mount.querySelector('[data-cpick="bg"]'), bgHex = mount.querySelector('[data-chex="bg"]');
  const setBg = (h) => { P.bg = h; if (bgPick) bgPick.value = h; if (bgHex && bgHex !== document.activeElement) bgHex.value = h.toUpperCase(); paint(); };
  bgPick && bgPick.addEventListener('input', () => setBg(bgPick.value));
  bgHex && bgHex.addEventListener('change', () => { const h = normHex(bgHex.value); if (h) setBg(h); else bgHex.value = (P.bg || themeBg()).toUpperCase(); });

  const lnPick = mount.querySelector('[data-cpick="line"]'), lnHex = mount.querySelector('[data-chex="line"]');
  const applyLine = (h) => { if (setPrimary) setPrimary(h); };
  lnPick && lnPick.addEventListener('input', () => applyLine(lnPick.value));
  lnHex && lnHex.addEventListener('change', () => { const h = normHex(lnHex.value); if (h) applyLine(h); else lnHex.value = current.toUpperCase(); });

  mount.querySelectorAll('[data-k]').forEach((inp) => {
    const cfg = SLIDERS.find((s) => s.k === inp.dataset.k);
    inp.addEventListener('input', () => { P[inp.dataset.k] = parseFloat(inp.value); const o = mount.querySelector('[data-o="' + inp.dataset.k + '"]'); if (o) o.textContent = inp.value + cfg.unit; paint(); });
  });

  document.querySelectorAll('[data-gdmode]').forEach((b) => b.addEventListener('click', () => { mode = b.dataset.gdmode; syncSeg(); paint(); }));
  syncSeg();
  const reset = document.querySelector('[data-gdreset]');
  reset && reset.addEventListener('click', () => {
    Object.assign(P, DEFAULTS); mode = 'light';
    if (bgPick) bgPick.value = themeBg(); if (bgHex) bgHex.value = themeBg().toUpperCase();
    SLIDERS.forEach((s) => { const inp = mount.querySelector('[data-k="' + s.k + '"]'); const o = mount.querySelector('[data-o="' + s.k + '"]'); if (inp) inp.value = P[s.k]; if (o) o.textContent = P[s.k] + s.unit; });
    syncSeg(); paint();
  });

  /* 悬停点亮：逆变换算光标所在格子，同变换覆盖层整块点亮 */
  const cv = document.getElementById('gdCanvas');
  const hl = document.getElementById('gdHl');
  const hlCell = document.getElementById('gdHlCell');
  if (cv && hl && hlCell) {
    let lastX = 0, lastY = 0, hovering = false;
    const place = () => {
      const rect = cv.getBoundingClientRect(); if (!rect.width || !rect.height) return;
      const bw = hl.offsetWidth, bh = hl.offsetHeight, s = Math.max(1, P.size);
      const cx = rect.width / 2, cy = rect.height / 2;
      const ux = (lastX - cx) / (P.zoom || 1), uy = (lastY - cy) / (P.zoom || 1);
      const rad = -P.rot * Math.PI / 180, co = Math.cos(rad), si = Math.sin(rad);
      const lx = bw / 2 + (ux * co - uy * si);
      const ly = bh / 2 + (ux * si + uy * co);
      const col = Math.floor(lx / s), row = Math.floor(ly / s);
      hlCell.style.left = (col * s) + 'px'; hlCell.style.top = (row * s) + 'px';
      hlCell.style.width = s + 'px'; hlCell.style.height = s + 'px';
    };
    cv.addEventListener('pointerenter', (e) => { const r = cv.getBoundingClientRect(); lastX = e.clientX - r.left; lastY = e.clientY - r.top; hovering = true; cv.classList.add('is-hover'); place(); });
    cv.addEventListener('pointermove', (e) => { const r = cv.getBoundingClientRect(); lastX = e.clientX - r.left; lastY = e.clientY - r.top; if (hovering) place(); });
    cv.addEventListener('pointerleave', () => { hovering = false; cv.classList.remove('is-hover'); });
    paintHL = () => { hl.style.transform = 'rotate(' + P.rot + 'deg) scale(' + P.zoom + ')'; if (hovering) place(); };
  }

  const p0 = readPrimary(); if (p0) current = p0;
  try { let raf = 0; const mo = new MutationObserver(() => { if (raf) return; raf = requestAnimationFrame(() => { raf = 0; const p = readPrimary(); if (p && p.toLowerCase() !== current.toLowerCase()) applyPrimary(p); else if (!P.bg) paint(); }); }); mo.observe(document.documentElement, { attributes: true, attributeFilter: ['style', 'data-theme'] }); } catch (e) {}

  paint();
}

function renderGridDemo(hex) {
  if (!hex) return; current = hex;
  const mount = document.getElementById('gdConsole'); if (!mount) { paint(); return; }
  const lnPick = mount.querySelector('[data-cpick="line"]'), lnHex = mount.querySelector('[data-chex="line"]');
  if (lnPick && lnPick.value.toLowerCase() !== hex.toLowerCase()) lnPick.value = hex;
  if (lnHex && lnHex !== document.activeElement) lnHex.value = hex.toUpperCase();
  paint();
}

OK.gridDemo = Object.assign(OK.gridDemo || {}, { initGridDemo: initGridDemo, renderGridDemo: renderGridDemo });
})(window.OKC = window.OKC || {});
