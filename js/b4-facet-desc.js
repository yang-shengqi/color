(function (OK) {
'use strict';
/* glcss · ui/facet/desc.js —— 描述/副标题面板（样式走 core/text.js） */
const { GlText } = OK.core_text;
const { esc, selfOf } = OK.facet__shared;

const descOff = (s) => s.descOn === false;

const GlFacetDesc = {
  id: 'desc', label: '描述',
  // 数值已移至各组件 state（本 facet 只保留控件与逻辑，零默认数值）
  controls: [
    { key: 'descOn', label: '副标题开关', type: 'toggle' },
    { key: 'descText', label: '副标题文字', type: 'textarea', rows: 2, disableIf: descOff },
    { key: 'textDescColor', label: '副标题颜色', type: 'color', disableIf: descOff },
    { key: 'descFontFamily', label: '副标题字体', type: 'select', options: GlText.FONTS, disableIf: descOff },
    { key: 'descFontSize', label: '副标题字号', type: 'range', min: 12, max: 40, step: 1, unit: 'px', disableIf: descOff },
    { key: 'descFontWeight', label: '副标题字重', type: 'range', min: 100, max: 900, step: 100, disableIf: descOff },
    { key: 'descLetterSpacing', label: '副标题字距', type: 'range', min: -5, max: 10, step: 0.1, unit: 'px', disableIf: descOff },
    { key: 'descLineHeight', label: '副标题行距', type: 'range', min: 1, max: 2.6, step: 0.05, disableIf: descOff }
  ],
  apply(ctx, s) {
    const c = ctx.refs.cDesc;
    c.textContent = s.descText || '';
    Object.assign(c.style, GlText.descStyle(s));
    c.style.alignSelf = selfOf(s.descAlign);
  },
  exportCss(s) {
    if (s.descOn === false) return '';
    return '\n' + GlText.descCss(s, '.gl-content__desc') + '\n.gl-content__desc{align-self:' + selfOf(s.descAlign) + '}';
  },
  exportHtml(s) {
    if (s.descOn === false) return '';
    return '\n  <p class="gl-content__desc">' + esc(s.descText) + '</p>';
  }
};
GlFacetDesc;

var __default = GlFacetDesc;

OK.facet_desc = Object.assign(OK.facet_desc || {}, { GlFacetDesc: GlFacetDesc, default: __default });
})(window.OKC = window.OKC || {});
