(function (OK) {
'use strict';
/* glcss · ui/facet/gradient.js —— 渐变面板（模式/方向/色标/动画 + 画布色点编辑器）
 * 渲染算法在 core/gradient.js（GlGradient）；本文件只负责：预设数据、控件、预览写 el 背景/网格、色点编辑、导出。
 */
const { GlTokens } = OK.core_tokens;
const { GlAnim } = OK.core_animations;
const { GlGradient } = OK.core_gradient;

const { hueRamp, adjustOklch, DIRS, DIR_ANGLE } = GlTokens;

const POOL = 6;
const DOT_MARGIN = 16; // 色点距边安全像素（编辑器交互用）

// 把预设色补满到 POOL（前段原色，后段 OKLCH 同明度和谐色延伸），保证能继续加、不被锁死
function padPool(colors, n) {
  const out = (colors || []).slice(0, n);
  if (out.length < n) {
    const ramp = hueRamp(out[0] || '#4f7fd6', n);
    for (let i = out.length; i < n; i++) out.push(ramp[i]);
  }
  return out;
}
// 默认色点：移植 hero defaultStopPos（横向铺开 + 上下交错）
function defaultStopPos(i, count) {
  if (count <= 1) return { x: 50, y: 45 };
  const t = i / (count - 1);
  const x = Math.round(16 + t * 68);
  const y = Math.round((i % 2 === 0 ? 30 : 68) + (t - 0.5) * 14);
  return { x: Math.min(88, Math.max(12, x)), y: Math.min(84, Math.max(16, y)) };
}
const MODE_CN = { linear: '线性', radial: '径向', mesh: '网格' };
// 预设：1 线性 + 1 径向 + 6 网格（网格照搬 hero-studio 真实预设）
const PRESETS = [
  { id: 'lin', label: '破晓', mode: 'linear', dir: 'bottom-right', colors: ['#ff9a5c', '#f12711'] },
  { id: 'rad', label: '聚光', mode: 'radial', dir: 'center', size: 120, colors: ['#7a5cff', '#ff6ec7'] },
  { id: 'm-midnight', label: '深空星云', mode: 'mesh', bgColor: '#090914', colors: ['#6366f1', '#a855f7', '#ec4899'], blur: 78, bright: 105 },
  { id: 'm-aurora', label: '极地极光', mode: 'mesh', bgColor: '#060b19', colors: ['#22d3ee', '#34d399', '#818cf8'], blur: 72, bright: 105 },
  { id: 'm-cyber', label: '赛博霓虹', mode: 'mesh', bgColor: '#070612', colors: ['#f43f5e', '#06b6d4', '#8b5cf6', '#f59e0b'], blur: 68, bright: 112 },
  { id: 'm-abyss', label: '深海微光', mode: 'mesh', bgColor: '#040d1a', colors: ['#2563eb', '#38bdf8', '#2dd4bf', '#6366f1'], blur: 80, bright: 104 },
  { id: 'm-jade', label: '翡翠薄雾', mode: 'mesh', bgColor: '#04120e', colors: ['#14b8a6', '#10b981', '#84cc16'], blur: 74, bright: 100 },
  { id: 'm-peach', label: '暖桃晨光', mode: 'mesh', bgColor: '#fdf8f3', colors: ['#fb923c', '#fb7185', '#facc15'], blur: 82, bright: 96 }
];

// 预设 bundle：套用 模式 + 配色 + 色数 + 方向/大小 + 点布局 + 背景色/模糊/亮度
const bundles = {
  presets: PRESETS.reduce((m, p) => {
    m[p.id] = {
      gradMode: p.mode, gradColors: padPool(p.colors, POOL), gradColorsCount: p.colors.length,
      gradDir: p.dir || 'bottom-right', gradSize: p.size || 100,
      gradPts: Array.from({ length: p.colors.length }, (_, i) => defaultStopPos(i, p.colors.length)),
      bgColor: p.bgColor || GlGradient.G.DEFAULT_BG, gradBlur: p.blur || 78, gradBright: p.bright != null ? p.bright : 105
    };
    return m;
  }, {})
};

const on = (s) => s.gradOn !== false;

// hsl → #rrggbb（随机配色用）
function hslHex(h, sat, light) {
  const s2 = sat / 100, l2 = light / 100;
  const k = (n) => (n + h / 30) % 12;
  const a = s2 * Math.min(l2, 1 - l2);
  const f = (n) => l2 - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  const hx = (x) => Math.round(255 * x).toString(16).padStart(2, '0');
  return '#' + hx(f(0)) + hx(f(8)) + hx(f(4));
}
// “随机渐变”：只在当前模式内随机（不跨线性/径向/网格）
function randomize(api) {
  const s = api.state;
  const same = PRESETS.filter((p) => p.mode === s.gradMode);
  if (same.length <= 1) {
    // 线性/径向预设太少 → 生成随机配色，保证每次都不一样
    const n = 2 + Math.floor(Math.random() * 2);
    const base = Math.floor(Math.random() * 360);
    const cols = [];
    for (let i = 0; i < n; i++) cols.push(hslHex((base + i * (90 + Math.floor(Math.random() * 90))) % 360, 60 + Math.floor(Math.random() * 25), 44 + Math.floor(Math.random() * 18)));
    s.gradColors = padPool(cols, POOL);
    s.gradColorsCount = n;
    s.gradPreset = 'custom';
  } else {
    const p = same[Math.floor(Math.random() * same.length)];
    if (p) {
      s.gradColors = padPool(p.colors, POOL);
      s.gradColorsCount = p.colors.length;
      if (p.pts) s.gradPts = p.pts.map((o) => ({ x: o.x, y: o.y }));
      s.gradPreset = p.id;
    }
  }
  if (s.gradMode !== 'mesh') { const dirs = Object.keys(DIR_ANGLE); s.gradDir = dirs[Math.floor(Math.random() * dirs.length)]; }
  s.gradHue = 0;
  s.gradLight = 100;
  const ids = GlAnim.ids();
  s.gradAnimType = ids[Math.floor(Math.random() * ids.length)];
  s.gradAnimRandom = true;
  api.rebuild();
  api.render();
}

// 画布色点（可拖动改色标位置）
function makeDot(layer, i, api) {
  const d = document.createElement('div');
  d.className = 'gl-stop';
  d.dataset.i = i;
  const tip = document.createElement('span');
  tip.className = 'gl-stop__tip';
  tip.textContent = '色标 ' + (i + 1);
  d.appendChild(tip);
  const onMove = (e) => {
    const r = layer.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const s = api.state;
    const mx = Math.min(40, DOT_MARGIN / r.width * 100), my = Math.min(40, DOT_MARGIN / r.height * 100);
    const x = Math.round(Math.max(mx, Math.min(100 - mx, (e.clientX - r.left) / r.width * 100)));
    const y = Math.round(Math.max(my, Math.min(100 - my, (e.clientY - r.top) / r.height * 100)));
    const next = s.gradPts.slice(); next[i] = { x, y };
    api.setValue('gradPts', next);
  };
  const onUp = () => {
    d.classList.remove('is-dragging');
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('pointercancel', onUp);
  };
  d.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    d.classList.add('is-dragging');
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  });
  return d;
}

const GlFacetGradient = {
  id: 'gradient', label: '渐变', bundles,
  // 数值已移至各组件 state（本 facet 只保留控件、预设数据与逻辑，零默认数值）
  controls: [
    { key: 'gradOn', label: '渐变开关', type: 'toggle' },
    { key: 'gradPreset', label: '渐变预设', type: 'select', bundle: 'presets', showIf: on,
      options: PRESETS.map((p) => ({ v: p.id, t: p.label + '（' + MODE_CN[p.mode] + '）' })).concat([{ v: 'custom', t: '自定义' }]) },
    { key: 'gradMode', label: '渐变模式', type: 'select', showIf: on, options: [{ v: 'linear', t: '线性' }, { v: 'radial', t: '径向' }, { v: 'mesh', t: '网格' }] },
    { key: 'gradDir', label: '渐变方向', type: 'dirMenu', showIf: (s) => on(s) && s.gradMode !== 'mesh', options: DIRS },
    { key: 'gradSize', label: '渐变大小', type: 'range', min: 10, max: 200, step: 1, unit: '%', showIf: (s) => on(s) && s.gradMode !== 'linear' },
    { key: 'gradRandom', label: '随机渐变', type: 'button', variant: 'ghost', showIf: on, onClick: randomize },
    { key: 'gradColors', label: '渐变颜色', type: 'colorArray', showIf: on },
    { key: 'gradInvert', label: '渐变反相', type: 'toggle', showIf: on },
    { key: 'gradHue', label: '渐变色相', type: 'range', min: 0, max: 360, step: 1, unit: '°', showIf: on },
    { key: 'gradBright', label: '渐变亮度', type: 'range', min: 50, max: 150, step: 1, unit: '%', showIf: on },
    { key: 'gradLight', label: '渐变明度', type: 'range', min: 0, max: 200, step: 1, unit: '%', showIf: on },
    { key: 'gradOpacity', label: '渐变透明度', type: 'range', min: 0, max: 100, step: 1, unit: '%', showIf: on },
    { key: 'gradBlur', label: '渐变模糊', type: 'range', min: 0, max: 40, step: 1, unit: 'px', showIf: on },
    { key: 'gradAnim', label: '渐变动画', type: 'toggle', showIf: on },
    { key: 'gradAnimType', label: '动画类型', type: 'select', showIf: (s) => on(s) && !!s.gradAnim, options: () => GlAnim.list() },
    { key: 'gradAnimDir', label: '动画方向', type: 'select', showIf: (s) => on(s) && !!s.gradAnim, options: [{ v: 'alternate', t: '交替往返' }, { v: 'normal', t: '正向' }, { v: 'reverse', t: '反向' }] },
    { key: 'gradAnimSpeed', label: '动画速度', type: 'range', min: 1, max: 30, step: 1, unit: 's', showIf: (s) => on(s) && !!s.gradAnim && s.gradMode !== 'mesh' },
    { key: 'gradAnimSpeedM', label: '动画速度', type: 'range', min: 0.2, max: 3, step: 0.1, unit: 'x', showIf: (s) => on(s) && !!s.gradAnim && s.gradMode === 'mesh' }
  ],
  onChange(key, value, s) {
    const changed = [];
    if (!GlAnim.has(s.gradAnimType)) s.gradAnimType = GlAnim.ids()[0] || 'A';
    if (key !== 'gradPreset' && key.indexOf('grad') === 0 && s.gradPreset && s.gradPreset !== 'custom') { s.gradPreset = 'custom'; changed.push('gradPreset'); }
    return changed;
  },
  // 预览：canvas 背景（线性/径向）或网格光斑层
  applyBg(ctx, s) {
    const { el, screen } = ctx;
    const n = s.gradColorsCount || 2;
    const cols = [];
    for (let i = 0; i < n; i++) cols.push(s.gradColors[i] || s.gradColors[0]);
    if (s.gradInvert) cols.reverse();
    let mesh = el.querySelector('.gl-mesh');
    if (s.gradMode === 'mesh') {
      el.style.background = 'none'; el.style.opacity = ''; el.style.filter = '';
      el.style.webkitMaskImage = ''; el.style.maskImage = ''; el.style.animation = ''; el.style.backgroundSize = '';
      if (!mesh) { mesh = document.createElement('div'); mesh.className = 'gl-mesh'; el.appendChild(mesh); }
      const cw = el.clientWidth || screen.clientWidth || 1200;
      const blurPx = Math.round((s.gradBlur || GlGradient.G.MESH_BLUR) * Math.max(0.35, Math.min(1.25, cw / 1200)));
      mesh.style.filter = `blur(${blurPx}px) brightness(${((s.gradBright != null ? s.gradBright : GlGradient.G.BRIGHT) / 100).toFixed(2)})`;
      mesh.innerHTML = '';
      const mcount = Math.max(GlGradient.G.BLOB_MIN, n);
      for (let i = 0; i < n; i++) { const sp = document.createElement('span'); sp.className = 'gl-mesh-blob'; sp.style.cssText = GlGradient.meshBlob(s, i, cols, mcount).css; mesh.appendChild(sp); }
      ctx.cols = cols;
    } else {
      if (mesh) mesh.remove();
      el.style.background = GlGradient.buildGradient(s);
      el.style.borderRadius = '';
      el.style.opacity = String(s.gradOpacity / 100);
      const br = (s.gradBright != null ? s.gradBright : GlGradient.G.BRIGHT) / 100;
      el.style.filter = `${s.gradBlur ? `blur(${s.gradBlur}px) ` : ''}brightness(${br.toFixed(2)})`;
      el.style.webkitMaskImage = ''; el.style.maskImage = '';
      if (s.gradAnim && GlAnim.has(s.gradAnimType)) {
        let sdur = s.gradAnimSpeed || 8;
        if (s.gradAnimRandom) sdur = +(sdur * (0.6 + Math.abs((Math.sin(s.gradColorsCount * 12.9898) * 43758.5453) % 1) * 0.8)).toFixed(2);
        const sdir = s.gradAnimDir || 'alternate';
        el.style.backgroundSize = `${GlGradient.G.FLOW_SIZE}% ${GlGradient.G.FLOW_SIZE}%`;
        el.style.animation = `glBg${s.gradAnimType} ${sdur}s ease-in-out infinite ${sdir}`;
      } else {
        el.style.backgroundSize = '';
        el.style.animation = '';
      }
      ctx.cols = cols;
    }
  },
  // 预览：色点编辑器（内容层之后追加到 screen 顶层）
  applyDots(ctx, s, api) {
    const { screen, dots, cols } = ctx;
    const n = s.gradColorsCount || 2;
    let dc = dots || screen.querySelector('.gl-stops');
    if (!dc) { dc = document.createElement('div'); dc.className = 'gl-stops'; screen.appendChild(dc); }
    while (dc.children.length > n) dc.removeChild(dc.lastChild);
    while (dc.children.length < n) dc.appendChild(makeDot(dc, dc.children.length, api));
    const hueShift = s.gradHue || 0;
    const rect = screen.getBoundingClientRect();
    const mx = Math.min(40, DOT_MARGIN / (rect.width || 1) * 100), my = Math.min(40, DOT_MARGIN / (rect.height || 1) * 100);
    for (let i = 0; i < n; i++) {
      const d = dc.children[i];
      const pt = (s.gradPts && s.gradPts[i]) || { x: Math.round((i / (n - 1)) * 100), y: Math.round((i / (n - 1)) * 100) };
      d.style.left = Math.max(mx, Math.min(100 - mx, pt.x)) + '%';
      d.style.top = Math.max(my, Math.min(100 - my, pt.y)) + '%';
      d.style.background = adjustOklch(cols[i], { hue: hueShift, light: s.gradLight != null ? s.gradLight : 100 });
    }
  },
  exportCss(s, sel) {
    if (!sel) return '';   // 目标选择器必须由组件传入（系统层不写死 .gl-canvas/.gl-card）
    if (s.gradOn === false) return sel + ' {\n  /* 渐变开关关闭 */\n}';
    const br = ((s.gradBright != null ? s.gradBright : GlGradient.G.BRIGHT) / 100).toFixed(2);
    if (s.gradMode === 'mesh') {
      const kf = s.gradAnim ? GlAnim.keyframes(s.gradAnimType, 'mesh') : '';
      const bgc = (s.bgOn !== false && !s.bgTransparent) ? (s.bgColor || GlGradient.G.DEFAULT_BG) : 'transparent';
      let css = sel + ' { border-radius: ' + s.radius + 'px; background-color: ' + bgc + '; }\n.gl-mesh { position: absolute; inset: -25%; pointer-events: none; filter: blur(' + (s.gradBlur || GlGradient.G.MESH_BLUR) + 'px) brightness(' + br + '); }\n.gl-mesh-blob { position: absolute; border-radius: 999px; will-change: transform; animation-timing-function: ease-in-out; animation-iteration-count: infinite; }';
      if (kf) css += '\n' + kf;
      return css;
    }
    const anim = s.gradAnim && GlAnim.has(s.gradAnimType);
    let css = sel + ' {\n  background: ' + GlGradient.buildGradient(s) + ';\n  border-radius: ' + s.radius + 'px;\n  opacity: ' + (s.gradOpacity / 100).toFixed(2) + ';';
    css += `\n  filter: ${s.gradBlur ? `blur(${s.gradBlur}px) ` : ''}brightness(${br});`;
    if (anim) css += `\n  background-size: ${GlGradient.G.FLOW_SIZE}% ${GlGradient.G.FLOW_SIZE}%;\n  animation: glBg${s.gradAnimType} ${s.gradAnimSpeed || 8}s ease-in-out infinite ${s.gradAnimDir || 'alternate'};`;
    css += '\n}';
    if (anim) css += '\n\n' + GlAnim.keyframes(s.gradAnimType, 'bg');
    return css;
  },
  exportHtml(s) {
    if (!(s.gradMode === 'mesh' && s.gradOn !== false)) return '';
    const n = s.gradColorsCount || 2;
    const cols = [];
    for (let i = 0; i < n; i++) cols.push(s.gradColors[i] || s.gradColors[0]);
    if (s.gradInvert) cols.reverse();
    const mcount = Math.max(GlGradient.G.BLOB_MIN, n);
    let blobs = '';
    for (let i = 0; i < n; i++) blobs += '\n  <span class="gl-mesh-blob" style="' + GlGradient.meshBlob(s, i, cols, mcount).css + '"></span>';
    return '<div class="gl-mesh">' + blobs + '\n</div>';
  }
};
GlFacetGradient;

var __default = GlFacetGradient;

OK.facet_gradient = Object.assign(OK.facet_gradient || {}, { GlFacetGradient: GlFacetGradient, default: __default });
})(window.OKC = window.OKC || {});
