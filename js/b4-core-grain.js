(function (OK) {
'use strict';
/* ============================================================
 * glcss · core/grain.js —— 胶片噪点层（纯逻辑，零 DOM）
 * 忠实移植老站 web/js/system/grain.js（ToolHubGrain）。
 * 统一 feTurbulence 底图 + style(params) 计算样式；渲染/定位由调用方负责。
 * ============================================================ */

// 240px 无缝噪点底图（fractalNoise / baseFrequency 0.78 / numOctaves 3 / rect opacity 0.16）
const BG = 'url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'240\' height=\'240\' viewBox=\'0 0 240 240\'%3E%3Cfilter id=\'n\'%3E%3CfeTurbulence type=\'fractalNoise\' baseFrequency=\'0.78\' numOctaves=\'3\' stitchTiles=\'stitch\'/%3E%3C/filter%3E%3Crect width=\'240\' height=\'240\' filter=\'url(%23n)\' opacity=\'0.16\'/%3E%3C/svg%3E")';

// 默认值统一由 facet/noise.js 持有（面板层给数值，core 只留逻辑+底图）

// 计算噪点层样式（返回可直接赋给 element.style 的键值；off 时 opacity 0）
function style(p) {
  const size = p.grainSize || 240;
  return {
    backgroundImage: BG,
    backgroundRepeat: 'repeat',
    backgroundSize: `${size}px ${size}px`,
    opacity: p.grainOn === false ? '0' : String((p.grainOp != null ? p.grainOp : 16) / 100),
    filter: `brightness(${p.grainBright != null ? p.grainBright : 1})`,
    mixBlendMode: p.grainBlend || 'overlay'
  };
}

// 导出 CSS 字符串（sel 为层选择器）
function cssFor(p, sel) {
  const s = style(p);
  return `${sel}{position:absolute;inset:0;pointer-events:none;background-image:${s.backgroundImage};background-repeat:repeat;background-size:${s.backgroundSize};mix-blend-mode:${s.mixBlendMode};opacity:${s.opacity};filter:${s.filter}}`;
}

const GlGrain = { BG, style, cssFor };

OK.core_grain = Object.assign(OK.core_grain || {}, { GlGrain: GlGrain });
})(window.OKC = window.OKC || {});
