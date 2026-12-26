(function (OK) {
'use strict';
/* glcss · ui/facet/spot.js —— 鼠标光面板（聚光引擎在 core/spotlight.js） */
const { GlSpotlight } = OK.core_spotlight;

const spotOff = (s) => s.spotOn === false;

const GlFacetSpot = {
  id: 'spot', label: '鼠标光',
  // 数值已移至各组件 state（本 facet 只保留控件与逻辑，零默认数值）
  controls: [
    { key: 'spotOn', label: '鼠标光', type: 'toggle' },
    { key: 'spotBlend', label: '叠加模式', type: 'select', options: GlSpotlight.BLENDS, disableIf: spotOff },
    { key: 'spotColor', label: '光斑颜色', type: 'color', disableIf: spotOff },
    { key: 'spotSize', label: '光斑半径', type: 'range', min: 50, max: 900, step: 10, unit: 'px', disableIf: spotOff },
    { key: 'spotOp', label: '聚光强度', type: 'range', min: 0, max: 100, step: 1, unit: '%', disableIf: spotOff },
    { key: 'spotSoft', label: '柔和度', type: 'range', min: 0, max: 100, step: 1, unit: '%', disableIf: spotOff },
    { key: 'spotBright', label: '明度', type: 'range', min: 50, max: 200, step: 5, unit: '%', disableIf: spotOff }
  ],
  apply(ctx, s) { GlSpotlight.apply(ctx.screen, s); },
  exportCss(s) { return '\n' + GlSpotlight.cssFor(s, '.gl-spotlight'); },
  exportHtml(s) { return s.spotOn !== false ? '\n<div class="gl-spotlight"></div>' : ''; },
  exportJs(s, hostSel) { return hostSel ? GlSpotlight.jsFor(s, hostSel, '.gl-spotlight') : ''; }
};
GlFacetSpot;

var __default = GlFacetSpot;

OK.facet_spot = Object.assign(OK.facet_spot || {}, { GlFacetSpot: GlFacetSpot, default: __default });
})(window.OKC = window.OKC || {});
