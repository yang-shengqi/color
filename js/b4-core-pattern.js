(function (OK) {
'use strict';
/* ============================================================
 * glcss · core/pattern.js —— 可平铺图案层（纯逻辑，零 DOM）
 * 忠实移植老站 web/js/system/pattern-fx.js（ToolHubPatternFx）。
 * 11 种图案：网格/圆点/点阵/虚线/条纹/棋盘/格纹/十字/蜂窝/交错点/波浪。
 * 方向：条纹(lines)作为渐变角度；其余旋转整块（旋转时 oversize 放大防露角）。
 * ============================================================ */

function hex2rgba(hex, a) {
  if (!hex || hex.indexOf('#') === -1) return hex;
  const r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r},${g},${b},${a})`;
}

const types = [
  { v: 'none', t: '无' },
  { v: 'grid', t: '网格' }, { v: 'dots', t: '圆点' }, { v: 'lines', t: '条纹' }, { v: 'plaid', t: '格纹' },
  { v: 'cross', t: '十字' }, { v: 'honeycomb', t: '蜂窝' }, { v: 'wave', t: '波浪' },
  { v: 'checker', t: '棋盘格' }, { v: 'crossdot', t: '交错点' },
  { v: 'dotgrid', t: '点阵网格' }, { v: 'dashgrid', t: '虚线网格' }
];

// 计算图案背景（返回 { img, size, pos, transform, oversize }）
// 中性兜底：组件 state 漏播种某键时，回退到对应控件的滑杆最小值，杜绝 undefined 泄进导出 CSS
function css(p) {
  const n = (v, d) => (v == null || v === '' || Number.isNaN(parseFloat(v)) ? d : parseFloat(v));
  const c = p.patternColor || '#ffffff';
  const stroke = n(p.patternStroke, 1);
  const step = n(p.patternSize, 8) + n(p.patternGap, 0);
  const dir = n(p.patternDir, 0);
  const a = n(p.patternOp, 100) / 100, rgba = hex2rgba(c, a);
  let out;
  if (p.pattern === 'grid') out = { img: `linear-gradient(to right, ${rgba} ${stroke}px, transparent ${stroke}px), linear-gradient(to bottom, ${rgba} ${stroke}px, transparent ${stroke}px)`, size: `${step}px ${step}px`, pos: 'center' };
  else if (p.pattern === 'dots') { const r = Math.max(1, stroke); out = { img: `radial-gradient(circle, ${rgba} ${r}px, transparent ${r}px)`, size: `${step}px ${step}px`, pos: 'center' }; }
  else if (p.pattern === 'dotgrid') {
    const dot = Math.max(0.5, stroke * 0.5), line = Math.max(1, stroke * 0.5), lineRgba = hex2rgba(c, a * 0.5);
    out = { img: `radial-gradient(circle, ${rgba} ${dot}px, transparent ${dot + 0.5}px), linear-gradient(90deg, ${lineRgba} ${line}px, transparent ${line}px), linear-gradient(${lineRgba} ${line}px, transparent ${line}px)`, size: `${step}px ${step}px, ${step}px ${step}px, ${step}px ${step}px`, pos: '0 0, 0 0, 0 0' };
  }
  else if (p.pattern === 'dashgrid') out = { img: `conic-gradient(at 1px 4px, transparent 75%, ${rgba} 0), conic-gradient(at 4px 1px, transparent 75%, ${rgba} 0)`, size: `${step}px ${Math.max(4, step * 0.25)}px, ${Math.max(4, step * 0.25)}px ${step}px`, pos: 'center, center' };
  else if (p.pattern === 'lines') out = { img: `repeating-linear-gradient(${dir || 0}deg, ${rgba} 0, ${rgba} ${stroke}px, transparent ${stroke}px, transparent ${step}px)`, size: 'auto', pos: 'center' };
  else if (p.pattern === 'checker') { const half = step / 2; out = { img: `linear-gradient(45deg, ${rgba} 25%, transparent 25%), linear-gradient(-45deg, ${rgba} 25%, transparent 25%), linear-gradient(45deg, transparent 75%, ${rgba} 75%), linear-gradient(-45deg, transparent 75%, ${rgba} 75%)`, size: `${step}px ${step}px`, pos: `0 0, 0 ${half}px, ${half}px -${half}px, -${half}px 0` }; }
  else if (p.pattern === 'plaid') { const half2 = step / 2; out = { img: `linear-gradient(${rgba} ${stroke}px, transparent ${stroke}px), linear-gradient(90deg, ${rgba} ${stroke}px, transparent ${stroke}px), linear-gradient(${hex2rgba(c, a * 0.6)} ${stroke}px, transparent ${stroke}px), linear-gradient(90deg, ${hex2rgba(c, a * 0.6)} ${stroke}px, transparent ${stroke}px)`, size: `${step}px ${step}px, ${step}px ${step}px, ${half2}px ${half2}px, ${half2}px ${half2}px`, pos: `0 0, 0 0, ${half2 / 2}px ${half2 / 2}px, ${half2 / 2}px ${half2 / 2}px` }; }
  else if (p.pattern === 'cross') { const halfC = step / 2, arm = Math.max(2, step * 0.18); const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${step}' height='${step}' viewBox='0 0 ${step} ${step}'><path d='M${halfC - arm},${halfC} H${halfC + arm} M${halfC},${halfC - arm} V${halfC + arm}' stroke='${c}' stroke-opacity='${a}' stroke-width='${stroke}' stroke-linecap='round'/></svg>`; out = { img: `url("data:image/svg+xml;utf8,${encodeURIComponent(svg)}")`, size: `${step}px ${step}px`, pos: 'center' }; }
  else if (p.pattern === 'honeycomb') {
    const s = Math.max(4, step), hexW = Math.sqrt(3) * s, tileH = 3 * s;
    const hexPath = (cx, cy) => { const pts = []; for (let k = 0; k < 6; k++) { const ang = Math.PI / 180 * (60 * k - 90); pts.push(`${(cx + s * Math.cos(ang)).toFixed(2)},${(cy + s * Math.sin(ang)).toFixed(2)}`); } return 'M' + pts.join(' L') + ' Z'; };
    const d = hexPath(hexW / 2, 0) + ' ' + hexPath(0, 1.5 * s) + ' ' + hexPath(hexW, 1.5 * s) + ' ' + hexPath(hexW / 2, 3 * s);
    const svgH = `<svg xmlns='http://www.w3.org/2000/svg' width='${hexW.toFixed(2)}' height='${tileH.toFixed(2)}' viewBox='0 0 ${hexW.toFixed(2)} ${tileH.toFixed(2)}'><path d='${d}' fill='none' stroke='${c}' stroke-opacity='${a}' stroke-width='${stroke}' stroke-linejoin='round'/></svg>`;
    out = { img: `url("data:image/svg+xml;utf8,${encodeURIComponent(svgH)}")`, size: `${hexW.toFixed(2)}px ${tileH.toFixed(2)}px`, pos: 'center' };
  }
  else if (p.pattern === 'crossdot') { const svgD = `<svg xmlns='http://www.w3.org/2000/svg' width='${step}' height='${step}' viewBox='0 0 ${step} ${step}'><circle cx='${step / 4}' cy='${step / 4}' r='${Math.max(1, stroke * 0.5)}' fill='${c}' fill-opacity='${a}'/><circle cx='${step * 3 / 4}' cy='${step * 3 / 4}' r='${Math.max(1, stroke * 0.5)}' fill='${c}' fill-opacity='${a}'/></svg>`; out = { img: `url("data:image/svg+xml;utf8,${encodeURIComponent(svgD)}")`, size: `${step}px ${step}px`, pos: 'center' }; }
  else if (p.pattern === 'wave') { const w = step * 2, h = step; const svgW = `<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}' viewBox='0 0 ${w} ${h}'><path d='M0,${h / 2} Q${w / 4},${h * 0.14} ${w / 2},${h / 2} T${w},${h / 2}' fill='none' stroke='${c}' stroke-opacity='${a}' stroke-width='${stroke}' stroke-linecap='round'/></svg>`; out = { img: `url("data:image/svg+xml;utf8,${encodeURIComponent(svgW)}")`, size: `${w}px ${h}px`, pos: 'center' }; }
  else out = { img: 'none', size: 'auto', pos: 'center' };

  const rot = (p.pattern === 'lines') ? 0 : (dir || 0);
  out.transform = rot ? `rotate(${rot}deg)` : '';
  out.oversize = !!rot;
  return out;
}

// 导出 CSS 字符串（sel 为层选择器）
function cssFor(p, sel) {
  const d = css(p);
  const layout = d.oversize
    ? `position:absolute;inset:-100%;transform:rotate(${p.patternDir || 0}deg);transform-origin:center center;`
    : 'position:absolute;inset:0;';
  return `${sel}{${layout}z-index:2;pointer-events:none;background-repeat:repeat;background-image:${d.img};background-size:${d.size};background-position:${d.pos};opacity:${p.patternOn && p.pattern !== 'none' ? 1 : 0};filter:brightness(${p.patternBright != null ? p.patternBright : 1})${p.patternBlur ? ` blur(${p.patternBlur}px)` : ''}}`;
}

const GlPattern = { types, css, cssFor };

OK.core_pattern = Object.assign(OK.core_pattern || {}, { GlPattern: GlPattern });
})(window.OKC = window.OKC || {});
