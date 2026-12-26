(function (OK) {
'use strict';
/* glcss · core/tokens.js —— 核心底层公共层（纯逻辑，无 DOM）
 * 结构常量（叠加模式/方向/类型/动画）+ 色彩数学(hex↔hsl) + 色标淡出排布 + 流行渐变预设库。
 * 只暴露工具与数据；组件 DEFAULTS 仍可覆盖。
 */
const BLEND = [
  { v: 'normal', t: '正常' }, { v: 'multiply', t: '正片叠底' }, { v: 'screen', t: '滤色' },
  { v: 'overlay', t: '叠加' }, { v: 'darken', t: '变暗' }, { v: 'lighten', t: '变亮' },
  { v: 'color', t: '颜色' }, { v: 'luminosity', t: '亮度(Luminosity)' }
];
const DIRS = [
  { v: 'top-left', t: '左上' }, { v: 'top', t: '上' }, { v: 'top-right', t: '右上' },
  { v: 'left', t: '左' }, { v: 'center', t: '中' }, { v: 'right', t: '右' },
  { v: 'bottom-left', t: '左下' }, { v: 'bottom', t: '下' }, { v: 'bottom-right', t: '右下' }
];
const GTYPES = [{ v: 'radial', t: '径向' }, { v: 'linear', t: '线性' }];
const GANIMS = [
  { v: 'flow', t: '流动（位置漂移）' }, { v: 'hue', t: '色相流转' },
  { v: 'breathe', t: '呼吸（明暗）' }, { v: 'pan', t: '横扫位移' }, { v: 'spin', t: '旋扫' }
];
const CENTERS = {
  'top-left': '0% 0%', 'top': '50% 0%', 'top-right': '100% 0%', 'left': '0% 50%',
  'center': '50% 50%', 'right': '100% 50%', 'bottom-left': '0% 100%', 'bottom': '50% 100%', 'bottom-right': '100% 100%'
};
// 九点方向 → 线性渐变角度（CSS 0deg 朝上、顺时针；方向=首色标所在角，从该角流向对角）。与 DIRS 同处，避免方向数据劈成两半。
const DIR_ANGLE = { top: 180, 'top-right': 225, right: 270, 'bottom-right': 315, bottom: 0, 'bottom-left': 45, left: 90, 'top-left': 135, center: 315 };

function num(v, d) { v = Number(v); return isFinite(v) ? v : d; }
function cap(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; }
function centerToPct(v) { return CENTERS[v] || '50% 50%'; }

function hexToRgb(hex) {
  if (!hex || String(hex).indexOf('#') !== 0) return [0, 0, 0];
  let h = String(hex).slice(1); if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  return [parseInt(h.slice(0, 2), 16) / 255, parseInt(h.slice(2, 4), 16) / 255, parseInt(h.slice(4, 6), 16) / 255];
}
// #hex → rgba(r,g,b,a)：全站唯一实现（各 core 模块共用，禁止再各自写副本）。非法/缺失回退白。
function hexA(hex, a) {
  let h = String(hex == null ? '' : hex).replace('#', '');
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  if (h.length !== 6 || /[^0-9a-fA-F]/.test(h)) h = 'ffffff';
  const n = parseInt(h, 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}
function hexToHsl(hex) {
  const c = hexToRgb(hex); if (!c) return null;
  const mx = Math.max(c[0], c[1], c[2]), mn = Math.min(c[0], c[1], c[2]); const l = (mx + mn) / 2; let s = 0, h = 0; const d = mx - mn;
  if (d) {
    s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn);
    if (mx === c[0]) h = (c[1] - c[2]) / d + (c[1] < c[2] ? 6 : 0);
    else if (mx === c[1]) h = (c[2] - c[0]) / d + 2; else h = (c[0] - c[1]) / d + 4;
    h *= 60;
  }
  return { h: Math.round(h), s: Math.round(s * 100), l: Math.round(l * 100) };
}

// HSL → #rrggbb
function hslToHex(h, s, l) {
  h = ((h % 360) + 360) % 360; s = Math.max(0, Math.min(100, s)) / 100; l = Math.max(0, Math.min(100, l)) / 100;
  const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = l - c / 2;
  let r = 0, g = 0, b = 0;
  if (h < 60) { r = c; g = x; } else if (h < 120) { r = x; g = c; } else if (h < 180) { g = c; b = x; }
  else if (h < 240) { g = x; b = c; } else if (h < 300) { r = x; b = c; } else { r = c; b = x; }
  const f = (v) => { const s2 = Math.round((v + m) * 255).toString(16); return s2.length < 2 ? '0' + s2 : s2; };
  return '#' + f(r) + f(g) + f(b);
}

// ---- OKLCH（感知均匀）：等 L = 人眼等明度 ----
function srgbToLinear(c) { return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
function linearToSrgb(c) { c = c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055; return Math.max(0, Math.min(1, c)); }
function rgb01ToOklch(r, g, b) {
  const rl = srgbToLinear(r), gl = srgbToLinear(g), bl = srgbToLinear(b);
  const l = Math.cbrt(0.4122214708 * rl + 0.5363325363 * gl + 0.0514459929 * bl);
  const m = Math.cbrt(0.2119034982 * rl + 0.6806995451 * gl + 0.1073969566 * bl);
  const s = Math.cbrt(0.0883024619 * rl + 0.2817188376 * gl + 0.6299787005 * bl);
  const L = 0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s;
  const A = 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s;
  let H = Math.atan2(B, A) * 180 / Math.PI; if (H < 0) H += 360;
  return { L, C: Math.sqrt(A * A + B * B), H };
}
function oklchToHex(L, C, H) {
  const h = (H % 360 + 360) % 360 * Math.PI / 180;
  const a = C * Math.cos(h), bb = C * Math.sin(h);
  const l_ = L + 0.3963377774 * a + 0.2158037573 * bb;
  const m_ = L - 0.1055613458 * a - 0.0638541728 * bb;
  const s_ = L - 0.0894841775 * a - 1.2914855480 * bb;
  const l = l_ * l_ * l_, m = m_ * m_ * m_, s = s_ * s_ * s_;
  const rgb = [
    linearToSrgb(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
    linearToSrgb(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
    linearToSrgb(-0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s)
  ];
  const f = (v) => { const s2 = Math.round(v * 255).toString(16); return s2.length < 2 ? '0' + s2 : s2; };
  return '#' + f(rgb[0]) + f(rgb[1]) + f(rgb[2]);
}

// 从锚点色生成 n 个「OKLCH 等明度、等彩度、色相步进」的和谐色环（人眼看着明度一致）
function hueRamp(hex, n = 7, step = 40) {
  const rgb = hexToRgb(hex);
  const base = rgb01ToOklch(rgb[0], rgb[1], rgb[2]);
  const L = Math.max(0.5, Math.min(0.85, base.L));
  const C = Math.max(0.06, Math.min(0.16, base.C || 0.12));
  const out = [];
  for (let i = 0; i < n; i++) out.push(oklchToHex(L, C, base.H + i * step));
  return out;
}

// 按 OKLCH 调整颜色：hue 旋转(度)、light 明度缩放(%)、chroma 彩度缩放(%)；感知均匀
function adjustOklch(hex, opts) {
  opts = opts || {};
  const rgb = hexToRgb(hex);
  const o = rgb01ToOklch(rgb[0], rgb[1], rgb[2]);
  const H = o.H + (opts.hue || 0);
  const L = Math.max(0, Math.min(1, o.L * ((opts.light != null ? opts.light : 100) / 100)));
  const C = Math.max(0, Math.min(0.4, o.C * ((opts.chroma != null ? opts.chroma : 100) / 100)));
  return oklchToHex(L, C, H);
}
// 把 stops 排到 [start..end]，可选反相 + 整体色相偏移 → CSS 色标串数组
function fadeStops(stops, start, end, hue, invert) {
  const st = (Array.isArray(stops) && stops.length ? stops.slice() : ['#6366f1', '#a855f7']);
  if (invert) st.reverse();
  const s = num(start, 0); let e = num(end, 100); if (e <= s) e = Math.min(100, s + 1);
  const span = e - s, shift = num(hue, 0);
  return st.map((c, i) => {
    const t = st.length <= 1 ? 0 : i / (st.length - 1);
    const at = (s + t * span).toFixed(1) + '%';
    if (shift) { const hsl = hexToHsl(c); if (hsl) { hsl.h = (hsl.h + shift + 360) % 360; return 'hsl(' + hsl.h + ',' + hsl.s + '%,' + hsl.l + '%) ' + at; } }
    return c + ' ' + at;
  });
}

// 流行渐变预设（trending 配色组合）—— 静态 8
const GRADIENT_PRESETS = {
  sunset:   { label: 'Sunset 落日',   stops: ['#ff512f', '#f09819', '#ff9966'] },
  ocean:    { label: 'Ocean 海洋',    stops: ['#2193b0', '#6dd5ed', '#1f7a8c'] },
  grape:    { label: 'Grape 葡萄',    stops: ['#7f00ff', '#e100ff', '#4776e6'] },
  fire:     { label: 'Fire 火焰',     stops: ['#f12711', '#f5af19', '#ff512f'] },
  mint:     { label: 'Mint 薄荷',     stops: ['#00b09b', '#96c93d', '#11998e'] },
  candy:    { label: 'Candy 糖果',    stops: ['#fc466b', '#3f5efb', '#ff758c'] },
  peach:    { label: 'Peach 蜜桃',    stops: ['#ffb88c', '#ff6a88', '#ff99ac'] },
  midnight: { label: 'Midnight 午夜', stops: ['#0f2027', '#203a43', '#2c5364'] }
};
// 动态 5（含运动方向/动画）
const DYNAMIC_PRESETS = {
  aurora: { label: 'Aurora 极光', anim: 'flow', stops: ['#00c6ff', '#0072ff', '#7a5cff', '#00e0a4'] },
  mesh:   { label: 'Mesh Flow 网格流动', anim: 'pan', stops: ['#ff6ec7', '#7873f5', '#4adede', '#f6d365'] },
  huedrift: { label: 'Hue Drift 色相流转', anim: 'hue', stops: ['#ee0979', '#ff6a00', '#ffd200', '#11998e'] },
  wave:   { label: 'Wave 波浪', anim: 'flow', stops: ['#4facfe', '#00f2fe', '#43e97b'] },
  neon:   { label: 'Neon Pulse 霓虹脉冲', anim: 'breathe', stops: ['#f857a6', '#ff5858', '#a855f7'] }
};

const GlTokens = {
  BLEND, DIRS, GTYPES, GANIMS, CENTERS, DIR_ANGLE,
  num, cap, centerToPct, hexToRgb, hexA, hexToHsl, hslToHex, hueRamp, adjustOklch, oklchToHex, rgb01ToOklch, fadeStops,
  GRADIENT_PRESETS, DYNAMIC_PRESETS
};

OK.core_tokens = Object.assign(OK.core_tokens || {}, { GlTokens: GlTokens });
})(window.OKC = window.OKC || {});
