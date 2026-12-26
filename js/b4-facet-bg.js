(function (OK) {
'use strict';
/* glcss · ui/facet/bg.js —— 背景面板（屏幕底色） */
const { GlGradient } = OK.core_gradient;

const GlFacetBg = {
  id: 'bg', label: '背景',
  controls: [
    { key: 'bgOn', label: '背景开关', type: 'toggle' },
    { key: 'bgTransparent', label: '背景透明', type: 'toggle', showIf: (s) => s.bgOn !== false },
    { key: 'bgColor', label: '背景色', type: 'color', showIf: (s) => s.bgOn !== false && !s.bgTransparent }
  ],
  /* 调用即得全量背景控件；bgKey 用于映射底色键（如卡片 canvasBg），零默认数值 */
  controlsFor(bgKey) {
    return [
      { key: 'bgOn', label: '背景开关', type: 'toggle' },
      { key: 'bgTransparent', label: '背景透明', type: 'toggle', showIf: (s) => s.bgOn !== false },
      { key: bgKey || 'bgColor', label: '背景色', type: 'color', showIf: (s) => s.bgOn !== false && !s.bgTransparent }
    ];
  },
  applyBg(ctx, s) {
    /* 透明=清空内联，让 .gl-screen 自带棋盘格透出（设 'transparent' 会连棋盘格一起盖掉） */
    ctx.screen.style.background = (s.bgOn !== false && !s.bgTransparent) ? (s.bgColor || GlGradient.G.DEFAULT_BG) : '';
  }
};
GlFacetBg;

var __default = GlFacetBg;

OK.facet_bg = Object.assign(OK.facet_bg || {}, { GlFacetBg: GlFacetBg, default: __default });
})(window.OKC = window.OKC || {});
