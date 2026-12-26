(function (OK) {
'use strict';
/* ============================================================
 * color/harmony-vor.js —— 配色方案·下方 Voronoi 画布（通栏，高:宽 = 0.3:1）
 * 颜色自动取自上方色卡(#clHarm .cl-harm__cell)，随配色/主色变化实时更新；控制台不给 +/-。
 * 控制台（.gl-cell 标准，自有容器类）：扭曲 / 缝隙 / 速度 / 缩放 / 旋转 / 画质。
 * 自包含：MutationObserver 监听 #clHarm，不碰共享 render()；pagehide 时 destroy 停 WebGL（离屏由引擎 IO 暂停）。
 * ============================================================ */
const {  createVoronoi, SHADERS  } = OK.voronoi;

const SLIDERS = [
  { k: 'distortion',  label: '扭曲', min: 0,    max: 0.5, step: 0.01,  fmt: (v) => (+v).toFixed(2) },
  { k: 'gap',         label: '缝隙', min: 0,    max: 0.1, step: 0.001, fmt: (v) => (+v).toFixed(3) },
  { k: 'speed',       label: '速度', min: 0,    max: 2,   step: 0.01,  fmt: (v) => (+v).toFixed(2) },
  { k: 'scale',       label: '缩放', min: 0.1,  max: 5,   step: 0.01,  fmt: (v) => (+v).toFixed(2) },
  { k: 'rotationDeg', label: '旋转', min: 0,    max: 360, step: 1,     fmt: (v) => v + '°' },
  { k: 'quality',     label: '画质', min: 0.25, max: 1,   step: 0.01,  fmt: (v) => Math.round(v * 100) + '%' },
];
const P = { distortion: 0.40, gap: 0.02, speed: 0.50, scale: 0.12, rotationDeg: 0, quality: 1 };

function paletteColors() {
  const cells = document.querySelectorAll('#clHarm .cl-harm__cell[data-copy]');
  const list = [];
  cells.forEach((c) => { const h = c.dataset.copy; if (/^#[0-9a-fA-F]{6}$/.test(h) && list.length < 5) list.push(h.toUpperCase()); });
  return list.length ? list : ['#10B981'];
}
function colorParams() {
  const cols = paletteColors(); const out = { colorCount: cols.length };
  for (let i = 0; i < 5; i++) out['color' + (i + 1)] = cols[Math.min(i, cols.length - 1)];
  return out;
}

function initHarmonyVor() {
  const wrap = document.querySelector('.cl-harm-vor'); if (!wrap) return;
  const container = wrap.querySelector('.cl-harm-vor__canvas');
  const canvas = document.getElementById('vorCanvas');
  const mount = document.getElementById('vorConsole');
  const harm = document.getElementById('clHarm');
  if (!container || !canvas || !mount) return;

  // 控制台（标准 .gl-cell，自有容器类）
  mount.innerHTML = SLIDERS.map((s) =>
    '<div class="gl-cell"><span class="gl-cell__label">' + s.label + '</span>' +
    '<span class="gl-cell__ctrl"><span class="gl-cell__rangewrap">' +
    '<input class="gl-cell__range" type="range" data-vk="' + s.k + '" min="' + s.min + '" max="' + s.max + '" step="' + s.step + '" value="' + P[s.k] + '">' +
    '<output class="gl-cell__val" data-vo="' + s.k + '">' + s.fmt(P[s.k]) + '</output>' +
    '</span></span></div>').join('');

  const engine = createVoronoi(canvas, container, Object.assign({
    colorGlow: '#ffffff', colorGap: '#0d0e12', stepsPerColor: 3, glow: 0.12, opacity: 1,
  }, P, colorParams()), SHADERS);

  if (!engine) { container.innerHTML = '<div class="cl-harm-vor__fallback">当前浏览器不支持 WebGL2，无法显示 Voronoi 预览。</div>'; return; }

  mount.querySelectorAll('[data-vk]').forEach((inp) => {
    const s = SLIDERS.find((x) => x.k === inp.dataset.vk);
    inp.addEventListener('input', () => { P[s.k] = parseFloat(inp.value); const o = mount.querySelector('[data-vo="' + s.k + '"]'); if (o) o.textContent = s.fmt(inp.value); engine.setParams({ [s.k]: P[s.k] }); });
  });

  // 悬停微交互：把光标位置（画布像素，WebGL y 轴向上）喂给引擎，提亮所在细胞
  canvas.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const sx = canvas.width / r.width, sy = canvas.height / r.height;
    engine.setParams({
      mouseX: (e.clientX - r.left) * sx,
      mouseY: canvas.height - (e.clientY - r.top) * sy,
      mouseOn: 1,
    });
  });
  canvas.addEventListener('pointerleave', () => engine.setParams({ mouseOn: 0 }));

  // 色卡变化 → 自动重取颜色（不碰共享 render；rAF 节流：拖动时每帧最多喂一次）
  let raf = 0;
  function syncColors() { if (raf) return; raf = requestAnimationFrame(() => { raf = 0; engine.setParams(colorParams()); }); }
  syncColors();
  if (harm && typeof MutationObserver === 'function') {
    const mo = new MutationObserver(() => syncColors());
    mo.observe(harm, { childList: true, subtree: true });
  }

  // 离开页面彻底停 WebGL
  window.addEventListener('pagehide', () => engine.destroy());
}

OK.harmonyVor = Object.assign(OK.harmonyVor || {}, { initHarmonyVor: initHarmonyVor });
})(window.OKC = window.OKC || {});
