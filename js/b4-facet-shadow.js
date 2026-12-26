(function (OK) {
'use strict';
/* glcss · ui/facet/shadow.js —— 阴影面板（系统层：结构与逻辑，零默认数值）
 * 组件把要打阴影的元素加上 class="gl-shadow-target"，本件即对它施加 box-shadow（基础 + 悬停）。 */
const { GlShadow } = OK.core_shadow;

const shadowOff = (s) => s.shadowOn === false;
const hoverOn = (s) => s.shadowOn !== false && s.shadowHoverOn !== false;
const SEL = '.gl-shadow-target';

const GlFacetShadow = {
  id: 'shadow', label: '阴影',
  controls: [
    { key: 'shadowOn', label: '阴影开关', type: 'toggle' },
    { key: 'shadowColor', label: '阴影颜色', type: 'color', disableIf: shadowOff },
    { key: 'shadowDir', label: '阴影方向', type: 'range', min: 0, max: 360, step: 1, unit: '°', disableIf: shadowOff },
    { key: 'shadowSize', label: '阴影大小', type: 'range', min: 0, max: 120, step: 1, unit: 'px', disableIf: shadowOff },
    { key: 'shadowBlur', label: '阴影模糊', type: 'range', min: 0, max: 120, step: 1, unit: 'px', disableIf: shadowOff },
    { key: 'shadowSpread', label: '阴影扩展', type: 'range', min: -40, max: 60, step: 1, unit: 'px', disableIf: shadowOff },
    { key: 'shadowOpacity', label: '阴影透明度', type: 'range', min: 0, max: 100, step: 1, unit: '%', disableIf: shadowOff },
    { key: 'shadowHoverOn', label: '悬停阴影', type: 'toggle', disableIf: shadowOff },
    { key: 'shadowHoverColor', label: '悬停颜色', type: 'color', showIf: hoverOn },
    { key: 'shadowHoverDir', label: '悬停方向', type: 'range', min: 0, max: 360, step: 1, unit: '°', showIf: hoverOn },
    { key: 'shadowHoverSize', label: '悬停大小', type: 'range', min: 0, max: 120, step: 1, unit: 'px', showIf: hoverOn },
    { key: 'shadowHoverBlur', label: '悬停模糊', type: 'range', min: 0, max: 120, step: 1, unit: 'px', showIf: hoverOn },
    { key: 'shadowHoverSpread', label: '悬停扩展', type: 'range', min: -40, max: 60, step: 1, unit: 'px', showIf: hoverOn }
  ],
  apply(ctx, s) {
    const t = ctx.shadowTarget; if (!t) return;
    t.classList.add('gl-shadow-target');
    if (s.shadowOn === false) { t.style.boxShadow = 'none'; }
    else { t.style.boxShadow = ''; }   /* 开启时清内联：基础+悬停都走样式表规则，:hover 才能变色 */
    let sh = document.getElementById('gl-shadow-style');
    if (!sh) { sh = document.createElement('style'); sh.id = 'gl-shadow-style'; document.head.appendChild(sh); }
    sh.textContent = (s.shadowHoverOn !== false) ? GlShadow.css(s, SEL) : '';
  },
  exportCss(s) { return '\n' + GlShadow.css(s, SEL); }
};
GlFacetShadow;

var __default = GlFacetShadow;

OK.facet_shadow = Object.assign(OK.facet_shadow || {}, { GlFacetShadow: GlFacetShadow, default: __default });
})(window.OKC = window.OKC || {});
