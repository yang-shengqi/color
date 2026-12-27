(function (OK) {
'use strict';
/* ============================================================
 * color/grad-demo.js —— 主色渐变演示（自色彩页同步版 2026-12-25）
 * 三种非常规渐变：aurora=OKLCH 明度排序椭圆光斑叠加；mesh=圆周径向投射；glossy=双段高光带。
 * 平滑=每 2% 插一枚 OKLCH 中间色；自包含 MO 监听 --primary（rAF 节流）。
 * ============================================================ */
const { lightnessLadder, grayLadder, hexToOklch, oklchHex } = OK.math;
const initTabs = OK.tabs.init;
const copyText = OK.lad.copyText;
const createMeshGL = (OK.meshGL || {}).createMeshGL;

const DEFAULTS = { type: 'mesh', smooth: true, angle: 135, zoom: 100, x: 50, y: 50, mDist: 0.85, mSwirl: 0.35, mSpeed: 0.9, mRot: 0 };
const TYPES = [{ key: 'mesh', label: '网格' }, { key: 'aurora', label: '极光' }, { key: 'glossy', label: '光泽' }];
const MESH_SLIDERS = [
  { k: 'mDist', label: '扭曲强度', min: 0, max: 2, step: 0.05, unit: '' },
  { k: 'mSwirl', label: '漩涡强度', min: 0, max: 1.5, step: 0.05, unit: '' },
  { k: 'mSpeed', label: '速度', min: 0, max: 2, step: 0.05, unit: '' },
  { k: 'mRot', label: '旋转', min: 0, max: 360, step: 5, unit: '°' },
];
const SLIDERS = [
  { k: 'angle', label: '角度', min: 0, max: 360, step: 5, unit: '°' },
  { k: 'zoom', label: '缩放', min: 50, max: 300, step: 5, unit: '%' },
  { k: 'x', label: 'X轴', min: 0, max: 100, step: 1, unit: '%' },
  { k: 'y', label: 'Y轴', min: 0, max: 100, step: 1, unit: '%' },
];
const P = Object.assign({}, DEFAULTS);
let current = '';

function readPrimary() { const v = getComputedStyle(document.documentElement).getPropertyValue('--primary').trim(); return /^#[0-9a-fA-F]{6}$/.test(v) ? v.toUpperCase() : null; }

function mixOklch(a, b, t) {
  const A = hexToOklch(a), B = hexToOklch(b);
  let dH = B[2] - A[2]; if (dH > 180) dH -= 360; if (dH < -180) dH += 360;
  return oklchHex(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, ((A[2] + dH * t) % 360 + 360) % 360);
}

function expand(colors) {
  if (!P.smooth) return colors.map((hex, i) => ({ hex, pct: (i / (colors.length - 1)) * 100 }));
  const out = [];
  for (let i = 0; i < colors.length - 1; i++) {
    const pa = (i / (colors.length - 1)) * 100, pb = ((i + 1) / (colors.length - 1)) * 100;
    out.push({ hex: colors[i], pct: pa });
    const gap = pb - pa; if (gap <= 1) continue;
    const n = Math.floor(gap / 2);
    for (let s = 1; s < n; s++) out.push({ hex: mixOklch(colors[i], colors[i + 1], s / n), pct: pa + gap * (s / n) });
  }
  out.push({ hex: colors[colors.length - 1], pct: 100 });
  return out;
}

function buildSpec(colors) {
  const a = P.angle, len = colors.length, rad = (a * Math.PI) / 180;
  const z = P.zoom / 100;
  const dx = (P.x - 50) * 0.8, dy = (P.y - 50) * 0.8;
  const stops = expand(colors);
  const cl = (v) => Math.max(-30, Math.min(130, v));
  const base = { t: 'lin', a, stops: stops.map((s) => [s.hex, Math.round(s.pct * 10) / 10]) };
  if (P.type === 'mesh') {
    const layers = colors.map((hex, i) => {
      const off = (i / len) * Math.PI * 2;
      return { t: 'rad', shape: 'circle', x: cl(50 + 40 * z * Math.cos(rad + off) + dx), y: cl(50 + 40 * z * Math.sin(rad + off) + dy), fade: Math.round(55 * Math.max(0.4, z)), hex };
    });
    return layers.concat([base]);
  }
  if (P.type === 'aurora') {
    const sorted = colors.slice().sort((x, y) => hexToOklch(y)[0] - hexToOklch(x)[0]);
    const bright = sorted[0], dark = sorted[sorted.length - 1];
    const layers = [{ t: 'rad', shape: 'circle', x: cl(80 + dx * 0.5), y: cl(20 + dy * 0.5), fade: 55, hex: bright }];
    colors.forEach((hex, i) => {
      const ang = rad + (i / len) * Math.PI * 2;
      layers.push({ t: 'rad', shape: 'ellipse', x: cl(50 + 50 * z * Math.cos(ang) + dx), y: cl(50 + 50 * z * Math.sin(ang) + dy), fade: Math.round(65 * Math.max(0.4, z)), hex });
    });
    layers.push({ t: 'solid', hex: dark });
    return layers;
  }
  const light = hexToOklch(colors[Math.floor(colors.length / 2)] || current)[0] > 0.75;
  const rim = { t: 'lin', a: a + 15, stops: light
    ? [['rgba(0,0,0,0.26)', 0], ['rgba(0,0,0,0.05)', 45], ['rgba(255,255,255,0.6)', 60], ['rgba(0,0,0,0.14)', 100]]
    : [['rgba(255,255,255,0.7)', 0], ['rgba(255,255,255,0.1)', 45], ['rgba(0,0,0,0.2)', 60], ['rgba(255,255,255,0.4)', 100]] };
  const surf = { t: 'lin', a, stops: light ? [['rgba(0,0,0,0.08)', 0], ['transparent', 40]] : [['rgba(255,255,255,0.15)', 0], ['transparent', 40]] };
  return [rim, surf, base];
}

function cssFrom(spec) {
  return spec.map((L) => {
    if (L.t === 'solid') return 'linear-gradient(' + L.hex + ', ' + L.hex + ')';
    if (L.t === 'lin') return 'linear-gradient(' + L.a + 'deg, ' + L.stops.map((s) => s[0] + ' ' + s[1] + '%').join(', ') + ')';
    return 'radial-gradient(' + L.shape + ' at ' + L.x.toFixed(2) + '% ' + L.y.toFixed(2) + '%, ' + L.hex + ' 0%, transparent ' + L.fade + '%)';
  }).join(', ');
}

function buildCss(colors) { return cssFrom(buildSpec(colors)); }

function setFace(id, css) {
  const el = document.getElementById(id); if (!el) return;
  el.style.backgroundImage = css;
}

/* 网格模式 = WebGL 域扭曲(与色彩页同源,2026-12-26);导出仍纯 CSS */
const glMap = {};
function meshFace(id, colors, show) {
  const el = document.getElementById(id); if (!el) return;
  if (!show) {
    if (glMap[id]) { glMap[id].canvas.style.display = 'none'; glMap[id].gl.destroy(); glMap[id] = null; }
    return;
  }
  if (!glMap[id]) {
    const canvas = document.createElement('canvas');
    canvas.className = 'cl-grad__gl';
    el.appendChild(canvas);
    const gl = createMeshGL && createMeshGL(canvas);
    if (!gl) return;
    glMap[id] = { canvas, gl };
  }
  const { canvas, gl } = glMap[id];
  canvas.style.display = 'block';
  gl.setColors(colors);
  gl.setParams({ distortion: P.mDist, swirl: P.mSwirl, speed: P.mSpeed, rotation: P.mRot });
}

let onPaint = null;
function paint() {
  if (!current) return;
  const isMesh = P.type === 'mesh' && !!createMeshGL;
  const lc = lightnessLadder(current).map((r) => r.hex);
  const gc = grayLadder(current).map((r) => r.hex);
  setFace('clGradColor', buildCss(lc));
  setFace('clGradGray', buildCss(gc));
  meshFace('clGradColor', lc, isMesh);
  meshFace('clGradGray', gc, isMesh);
  if (onPaint) onPaint();
}

function typeCell() {
  return '<div class="gl-cell"><span class="gl-cell__label">模式</span>' +
    '<div class="gl-tabbar cl-grad__types" role="group" aria-label="渐变模式">' +
    TYPES.map((t) => '<button type="button" data-gtype="' + t.key + '"' + (t.key === P.type ? ' class="is-active"' : '') + '>' + t.label + '</button>').join('') +
    '</div></div>';
}
function toggleCell() {
  return '<label class="gl-cell"><span class="gl-cell__label">平滑</span>' +
    '<span class="gl-cell__ctrl"><span class="gl-cell__switch"><input type="checkbox" id="clGradSmooth"' + (P.smooth ? ' checked' : '') + '>' +
    '<span class="gl-cell__track"><span class="gl-cell__thumb"></span></span></span></span></label>';
}
function sliderCell(s) {
  return '<div class="gl-cell"><span class="gl-cell__label">' + s.label + '</span>' +
    '<span class="gl-cell__ctrl"><span class="gl-cell__rangewrap">' +
    '<input class="gl-cell__range" type="range" data-k="' + s.k + '" min="' + s.min + '" max="' + s.max + '" step="' + s.step + '" value="' + P[s.k] + '">' +
    '<output class="gl-cell__val" data-o="' + s.k + '">' + P[s.k] + s.unit + '</output>' +
    '</span></span></div>';
}

function initGradDemo() {
  const mount = document.getElementById('clGradConsole'); if (!mount) return;
  mount.innerHTML = typeCell() + toggleCell() + '<div id="clGradSliders"></div>';
  const host = mount.querySelector('#clGradSliders');
  const renderSliders = () => {
    const set = P.type === 'mesh' ? MESH_SLIDERS : SLIDERS;
    host.innerHTML = set.map(sliderCell).join('');
    bindSliders(host);
  };
  initTabs(mount.querySelector('.cl-grad__types'));
  mount.addEventListener('click', (e) => {
    const b = e.target.closest('[data-gtype]'); if (!b) return;
    P.type = b.dataset.gtype;
    mount.querySelectorAll('[data-gtype]').forEach((x) => x.classList.toggle('is-active', x === b));
    syncSmooth();
    renderSliders();
    paint();
  });
  const sm = document.getElementById('clGradSmooth');
  const syncSmooth = () => {
    if (!sm) return;
    sm.disabled = P.type === 'aurora' || P.type === 'mesh';
    const cell = sm.closest('.gl-cell');
    if (cell) cell.classList.toggle('is-off', sm.disabled);
    sm.title = sm.disabled ? '极光模式为光斑叠加，平滑过渡作用于网格/光泽的基线渐变' : '每 2% 插一枚 OKLCH 中间色，消除基线灰带';
  };
  syncSmooth();
  sm && sm.addEventListener('change', () => { P.smooth = sm.checked; paint(); });
  function bindSliders(root) {
    root.querySelectorAll('[data-k]').forEach((inp) => {
      const set = P.type === 'mesh' ? MESH_SLIDERS : SLIDERS;
      const cfg = set.filter((s) => s.k === inp.dataset.k)[0]; if (!cfg) return;
      inp.addEventListener('input', () => {
        P[cfg.k] = parseFloat(inp.value);
        const o = root.querySelector('[data-o="' + cfg.k + '"]'); if (o) o.textContent = inp.value + cfg.unit;
        paint();
      });
    });
  }
  renderSliders();
  current = readPrimary() || '#10B981';
  paint();
  function cssFor(key) {
    const colors = (key === 'color' ? lightnessLadder(current) : grayLadder(current)).map((r) => r.hex);
    return 'background: ' + colors[0] + ';\nbackground: ' + buildCss(colors) + ';';
  }
  function syncCodes() {
    const a = document.getElementById('clGradCodeColor'), b = document.getElementById('clGradCodeGray');
    if (a) a.textContent = cssFor('color');
    if (b) b.textContent = cssFor('gray');
  }
  onPaint = syncCodes;
  syncCodes();
  document.querySelectorAll('.cl-grad__cols [data-gcopy]').forEach((btn) => {
    btn.addEventListener('click', () => copyText(cssFor(btn.dataset.gcopy)));
  });
  if (typeof MutationObserver === 'function') {
    let raf = 0;
    new MutationObserver(() => {
      if (raf) return;
      raf = requestAnimationFrame(() => { raf = 0; const p = readPrimary(); if (p && p !== current) { current = p; paint(); } });
    }).observe(document.documentElement, { attributes: true, attributeFilter: ['style'] });
  }
}

OK.gradDemo = Object.assign(OK.gradDemo || {}, { initGradDemo: initGradDemo });
})(window.OKC = window.OKC || {});
