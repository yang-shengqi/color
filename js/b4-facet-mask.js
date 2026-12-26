(function (OK) {
'use strict';
/* glcss · ui/facet/mask.js —— 遮罩面板（暗角/光照叠加，算法在 core/mask.js） */
const { GlMask } = OK.core_mask;
const { GlTokens } = OK.core_tokens;

const maskOff = (s) => s.maskOn === false;
const isRadial = (s) => !maskOff(s) && s.mask === 'radial';
const isLinear = (s) => !maskOff(s) && s.mask === 'linear';

const GlFacetMask = {
  id: 'mask', label: '遮罩',
  // 数值已移至各组件 state（本 facet 只保留控件与逻辑，零默认数值）
  controls: [
    { key: 'maskOn', label: '遮罩开关', type: 'toggle', onTrue: { mask: 'radial' } },
    { key: 'maskInvert', label: '遮罩反相', type: 'toggle', disableIf: maskOff },
    { key: 'mask', label: '遮罩预设', type: 'select', options: GlMask.types, disableIf: maskOff },
    { key: 'maskDir', label: '遮罩方向', type: 'dirMenu', options: GlTokens.DIRS, disableIf: maskOff },
    { key: 'maskColor', label: '遮罩颜色', type: 'color', disableIf: maskOff },
    { key: 'maskCenter', label: '遮罩中心', type: 'range', min: 0, max: 100, step: 1, unit: '%', disableIf: maskOff },
    { key: 'maskFade', label: '淡出范围', type: 'range', min: 0, max: 100, step: 1, unit: '%', showIf: isRadial },
    { key: 'maskSoft', label: '柔和度', type: 'range', min: 0, max: 100, step: 1, unit: '%', showIf: isRadial },
    { key: 'maskLinear', label: '遮罩线性', type: 'range', min: 0, max: 100, step: 1, unit: '%', showIf: isLinear },
    { key: 'maskBright', label: '遮罩明度', type: 'range', min: 0.2, max: 2, step: 0.05, disableIf: maskOff }
  ],
  apply(ctx, s) {
    const { screen } = ctx;
    let mk = screen.querySelector('.gl-mask');
    if (s.maskOn !== false) {
      if (!mk) { mk = document.createElement('div'); mk.className = 'gl-mask'; screen.appendChild(mk); }
      const md = GlMask.css(s);
      mk.style.backgroundImage = md.img; mk.style.backgroundSize = md.size; mk.style.backgroundPosition = md.pos;
      mk.style.opacity = String(md.op); mk.style.filter = `brightness(${s.maskBright != null ? s.maskBright : 1})`;
    } else if (mk) { mk.remove(); }
  },
  exportHtml(s) {
    if (s.maskOn === false) return '';
    const md = GlMask.css(s);
    return '\n<div class="gl-mask" style="background-image:' + md.img + ';background-size:' + md.size + ';background-position:' + md.pos + ';opacity:' + md.op + ';filter:brightness(' + (s.maskBright != null ? s.maskBright : 1) + ')"></div>';
  }
};
GlFacetMask;

var __default = GlFacetMask;

OK.facet_mask = Object.assign(OK.facet_mask || {}, { GlFacetMask: GlFacetMask, default: __default });
})(window.OKC = window.OKC || {});
