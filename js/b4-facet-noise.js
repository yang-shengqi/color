(function (OK) {
'use strict';
/* glcss · ui/facet/noise.js —— 噪点面板（胶片颗粒，算法在 core/grain.js） */
const { GlGrain } = OK.core_grain;

const GlFacetNoise = {
  id: 'noise', label: '噪点',
  // 数值已移至各组件 state（本 facet 只保留控件与逻辑，零默认数值）
  controls: [
    { key: 'grainOn', label: '噪点开关', type: 'toggle' },
    { key: 'grainOp', label: '噪点强度', type: 'range', min: 0, max: 100, step: 1, unit: '%', disableIf: (s) => s.grainOn === false },
    { key: 'grainSize', label: '噪点大小', type: 'range', min: 40, max: 600, step: 10, unit: 'px', disableIf: (s) => s.grainOn === false },
    { key: 'grainBright', label: '噪点明度', type: 'range', min: 0.2, max: 2, step: 0.05, disableIf: (s) => s.grainOn === false }
  ],
  apply(ctx, s) {
    const { screen } = ctx;
    let gr = screen.querySelector('.gl-grain');
    if (s.grainOn !== false) {
      if (!gr) { gr = document.createElement('div'); gr.className = 'gl-grain'; screen.appendChild(gr); }
      const gs = GlGrain.style(s);
      gr.style.backgroundImage = gs.backgroundImage; gr.style.backgroundSize = gs.backgroundSize;
      gr.style.opacity = gs.opacity; gr.style.filter = gs.filter; gr.style.mixBlendMode = gs.mixBlendMode;
    } else if (gr) { gr.remove(); }
  },
  exportHtml(s) {
    if (s.grainOn === false) return '';
    const gs = GlGrain.style(s);
    // 修复：噪点底图是 url("data:…")，双引号会截断 style="…" 属性 → 转义（预览走 JS 赋值不受影响）
    const styleVal = 'background-image:' + gs.backgroundImage + ';background-size:' + gs.backgroundSize + ';opacity:' + gs.opacity + ';filter:' + gs.filter + ';mix-blend-mode:' + gs.mixBlendMode;
    return '\n<div class="gl-grain" style="' + styleVal.replace(/"/g, '&quot;') + '"></div>';
  }
};
GlFacetNoise;

var __default = GlFacetNoise;

OK.facet_noise = Object.assign(OK.facet_noise || {}, { GlFacetNoise: GlFacetNoise, default: __default });
})(window.OKC = window.OKC || {});
