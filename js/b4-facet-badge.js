(function (OK) {
'use strict';
/* glcss · ui/facet/badge.js —— 徽章面板（样式走 core/badge.js） */
const { GlBadge } = OK.core_badge;
const { GlText } = OK.core_text;
const { esc, selfOf } = OK.facet__shared;

const badgeOff = (s) => s.badgeOn === false;

const GlFacetBadge = {
  id: 'badge', label: '徽章',
  // 数值已移至各组件 state（本 facet 只保留控件与逻辑，零默认数值）
  controls: [
    { key: 'badgeOn', label: '徽章开关', type: 'toggle' },
    { key: 'badgeText', label: '徽章文字', type: 'textarea', rows: 1, disableIf: badgeOff },
    { key: 'badgeBg', label: '徽章颜色', type: 'color', disableIf: badgeOff },
    { key: 'badgeOp', label: '徽章透明度', type: 'range', min: 0, max: 100, step: 1, unit: '%', disableIf: badgeOff },
    { key: 'badgeBlur', label: '徽章模糊', type: 'range', min: 0, max: 30, step: 1, unit: 'px', disableIf: badgeOff },
    { key: 'badgeColor', label: '徽章文字色', type: 'color', disableIf: badgeOff },
    { key: 'badgeFontFamily', label: '徽章字体', type: 'select', options: GlText.FONTS, disableIf: badgeOff },
    { key: 'badgeFontSize', label: '徽章字号', type: 'range', min: 8, max: 28, step: 1, unit: 'px', disableIf: badgeOff },
    { key: 'badgeFontWeight', label: '徽章字重', type: 'range', min: 100, max: 900, step: 100, disableIf: badgeOff },
    { key: 'badgeLetterSpacing', label: '徽章字距', type: 'range', min: -2, max: 8, step: 0.1, unit: 'px', disableIf: badgeOff },
    { key: 'badgeRadius', label: '徽章圆角', type: 'range', min: 0, max: 999, step: 1, unit: 'px', disableIf: badgeOff }
  ],
  apply(ctx, s) {
    const c = ctx.refs.cBadge;
    c.textContent = s.badgeText || '';
    Object.assign(c.style, GlBadge.style(s));
    c.style.alignSelf = selfOf(s.badgeAlign);
  },
  exportCss(s) {
    if (s.badgeOn === false) return '';
    return GlBadge.cssFor(s, '.gl-content__badge') + '\n.gl-content__badge{align-self:' + selfOf(s.badgeAlign) + '}';
  },
  exportHtml(s) {
    if (s.badgeOn === false) return '';
    return '\n  <span class="gl-content__badge">' + esc(s.badgeText) + '</span>';
  }
};
GlFacetBadge;

var __default = GlFacetBadge;

OK.facet_badge = Object.assign(OK.facet_badge || {}, { GlFacetBadge: GlFacetBadge, default: __default });
})(window.OKC = window.OKC || {});
