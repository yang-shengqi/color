(function (OK) {
'use strict';
/* glcss · core/gradient.js —— 渐变构建器（系统层，纯逻辑零 DOM）
 * linear / radial / mesh(极光) 三模式的「状态 → CSS 渐变字符串」唯一真源。
 * 页面层(modules/gradient.js)只喂 state，预览与导出共用同一批函数 → 预览=导出、不造轮子。
 * 移植自 hero(aurora.js) 光带几何，保持与老站效果一致。
 */
const { GlTokens } = OK.core_tokens;
const { GlAnim } = OK.core_animations;

const { adjustOklch, DIR_ANGLE, CENTERS, hexA } = GlTokens;

// 渲染常量（算法参数，改一处全局；非 CSS 令牌）
const G = {
  MESH_BLUR: 78,        // 网格容器模糊（hero blurR）
  BRIGHT: 105,          // 默认亮度
  FLOW_SIZE: 200,       // 线性/径向动画背景尺寸%
  BLOB_MIN: 3,          // 网格最少光斑
  DEFAULT_BG: '#0b0b14',// 深底默认（页面/导出兜底同源）
  // 光带几何（hero 原值）
  ELLIPSE: '68% 58%', STOP_A1: 0.72, STOP_A2: 0.34, STOP_PCT: 74,
  LAY_W: 68, LAY_WT: 22, LAY_H: 62, LAY_HT: 18
};

function centerNorm(dir) { const c = CENTERS[dir] || '50% 50%'; const [a, b] = c.split(' '); return { x: parseFloat(a) / 100, y: parseFloat(b) / 100 }; }
// 2D 点(x,y 0-100%) → 渐变色标位置(0-1)，按模式投影；归一化，与画布尺寸无关（预览=导出一致）
function pointToT(s, x, y) {
  const nx = x / 100, ny = y / 100;
  if (s.gradMode === 'radial') {
    const c = centerNorm(s.gradDir);
    let maxd = 0; for (const [cx, cy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) maxd = Math.max(maxd, Math.hypot(cx - c.x, cy - c.y));
    const R = ((s.gradSize != null ? s.gradSize : 100) / 100) * maxd || 1;
    return Math.hypot(nx - c.x, ny - c.y) / R;
  }
  const ang = (DIR_ANGLE[s.gradDir] != null ? DIR_ANGLE[s.gradDir] : 135) * Math.PI / 180;
  const dx = Math.sin(ang), dy = -Math.cos(ang);
  const denom = Math.abs(dx) + Math.abs(dy) || 1;
  return 0.5 + ((nx - 0.5) * dx + (ny - 0.5) * dy) / denom;
}

// 色标 → stops（按 t 排序 + 投影）
function sortedStops(s) {
  const n = s.gradColorsCount || 2;
  const cols = [];
  for (let i = 0; i < n; i++) cols.push(s.gradColors[i] || s.gradColors[0]);
  if (s.gradInvert) cols.reverse();
  const items = [];
  for (let i = 0; i < n; i++) {
    const pt = (s.gradPts && s.gradPts[i]) || { x: Math.round((i / (n - 1)) * 100), y: Math.round((i / (n - 1)) * 100) };
    let t = pointToT(s, pt.x, pt.y);
    t = Math.max(0, Math.min(1, t));
    items.push({ color: cols[i], t });
  }
  items.sort((a, b) => a.t - b.t);
  return { cols, items };
}

// linear / radial 背景字符串；mesh 返回 'none'（由光斑层绘制）
function buildGradient(s) {
  const { items } = sortedStops(s);
  const stops = items.map((it) => adjustOklch(it.color, { hue: s.gradHue || 0, light: s.gradLight != null ? s.gradLight : 100 }) + ' ' + Math.round(it.t * 100) + '%').join(', ');
  const size = s.gradSize != null ? s.gradSize : 100;
  if (s.gradMode === 'mesh') return 'none';
  if (s.gradMode === 'radial') return `radial-gradient(${size}% ${size}% at ${CENTERS[s.gradDir] || '50% 50%'}, ${stops})`;
  return `linear-gradient(${DIR_ANGLE[s.gradDir] != null ? DIR_ANGLE[s.gradDir] : 135}deg, ${stops})`;
}

// 极光光带布局 + 坐标映射（照搬 hero aurora.js）
function ribbonLayout(i, count) { const t = count <= 1 ? 0.5 : i / (count - 1); return { w: G.LAY_W - t * G.LAY_WT, h: G.LAY_H - t * G.LAY_HT }; }
function rootToAurora(rx, ry) { return { x: (rx + 25) * 2 / 3, y: (ry + 25) * 2 / 3 }; }

// 网格：每色标一团光斑（纯 CSS radial-gradient + blur + 漂移动画）。返回 { css }
function meshBlob(s, i, cols, count) {
  const pt = (s.gradPts && s.gradPts[i]) || { x: 50, y: 50 };
  const color = adjustOklch(cols[i] || cols[0], { hue: s.gradHue || 0, light: s.gradLight != null ? s.gradLight : 100 });
  const lay = ribbonLayout(i, count);
  const scale = (s.gradSize != null ? s.gradSize : 100) / 100;
  const bw = lay.w * scale, bh = lay.h * scale;
  const ac = rootToAurora(pt.x, pt.y);
  const anim = s.gradAnim && GlAnim.has(s.gradAnimType);
  let baseDur = 9 + i * 1.2;
  if (s.gradAnimRandom) baseDur = 6 + Math.abs((Math.sin(i * 12.9898) * 43758.5453) % 1) * 14;
  const dur = (baseDur / Math.max(0.05, s.gradAnimSpeedM || 1)).toFixed(2);
  const dir = s.gradAnimDir === 'alternate' ? (i % 2 === 0 ? 'normal' : 'reverse') : (s.gradAnimDir || 'normal');
  return {
    css: `position:absolute;left:${(ac.x - bw / 2).toFixed(1)}%;top:${(ac.y - bh / 2).toFixed(1)}%;width:${bw.toFixed(1)}%;height:${bh.toFixed(1)}%;` +
      `background:radial-gradient(ellipse ${G.ELLIPSE} at 50% 50%, ${hexA(color, G.STOP_A1)} 0%, ${hexA(color, G.STOP_A2)} 44%, transparent ${G.STOP_PCT}%);` +
      `opacity:${((s.gradOpacity != null ? s.gradOpacity : 100) / 100).toFixed(2)};` +
      (anim ? `animation:glMesh${s.gradAnimType} ${dur}s ease-in-out infinite ${dir};animation-delay:${-i * 2}s;` : '')
  };
}

const GlGradient = { G, centerNorm, pointToT, buildGradient, meshBlob, ribbonLayout, rootToAurora };

OK.core_gradient = Object.assign(OK.core_gradient || {}, { GlGradient: GlGradient });
})(window.OKC = window.OKC || {});
