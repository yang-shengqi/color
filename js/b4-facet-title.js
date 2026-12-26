(function (OK) {
'use strict';
/* glcss · ui/facet/title.js —— 标题面板（样式走 core/text.js，逐字动画走 core/text-anim.js） */
const { GlText } = OK.core_text;
const { GlTextAnim } = OK.core_text_anim;
const { esc } = OK.facet__shared;

const titleOff = (s) => s.titleOn === false;
const animOn = (s) => s.titleOn !== false && s.titleAnimOn !== false;

const opts = (s) => ({ type: s.titleAnimType, gran: s.titleAnimGran, loop: s.titleAnimLoop !== false, dur: s.titleAnimDur, stagger: s.titleAnimStagger, blur: s.titleAnimBlur, dir: s.titleAnimDir, caret: s.titleAnimCaret, shineSize: s.titleAnimShineSize, shineBlur: s.titleAnimShineBlur, shineColor: s.titleAnimShineColor, jitAngle: s.titleAnimJitAngle, floHeight: s.titleAnimFloHeight, glow: s.titleAnimGlow });

const GlFacetTitle = {
  id: 'title', label: '标题',
  // 数值已移至各组件 state（本 facet 只保留控件与逻辑，零默认数值）
  controls: [
    { key: 'titleOn', label: '标题开关', type: 'toggle' },
    { key: 'titleText', label: '标题文字', type: 'textarea', rows: 2, disableIf: titleOff },
    { key: 'textColor', label: '标题颜色', type: 'color', disableIf: titleOff },
    { key: 'fontFamily', label: '标题字体', type: 'select', options: GlText.FONTS, disableIf: titleOff },
    { key: 'h1Size', label: '标题字号', type: 'range', min: 16, max: 120, step: 1, unit: 'px', disableIf: titleOff },
    { key: 'h1Weight', label: '标题字重', type: 'range', min: 100, max: 900, step: 100, disableIf: titleOff },
    { key: 'letterSpacing', label: '标题字距', type: 'range', min: -10, max: 20, step: 0.5, unit: 'px', disableIf: titleOff },
    { key: 'lineHeight', label: '标题行距', type: 'range', min: 0.8, max: 2.4, step: 0.05, disableIf: titleOff },
    { key: 'titleAnimOn', label: '标题动画', type: 'toggle', disableIf: titleOff },
    { key: 'titleAnimType', label: '动画类型', type: 'select', options: GlTextAnim.TYPES, showIf: animOn },
    { key: 'titleAnimGran', label: '粒度', type: 'select', options: GlTextAnim.GRAN, showIf: (s) => animOn(s) && GlTextAnim.PER_UNIT.indexOf(s.titleAnimType) > -1 },
    { key: 'titleAnimDur', label: '动画时长', type: 'range', min: 0.5, max: 8, step: 0.1, unit: 's', showIf: (s) => animOn(s) && s.titleAnimType && s.titleAnimType !== 'none' },
    { key: 'titleAnimStagger', label: '逐单元间隔', type: 'range', min: 0, max: 0.2, step: 0.005, unit: 's', showIf: (s) => animOn(s) && GlTextAnim.PER_UNIT.indexOf(s.titleAnimType) > -1 },
    { key: 'titleAnimBlur', label: '模糊强度', type: 'range', min: 0, max: 30, step: 1, unit: 'px', showIf: (s) => animOn(s) && s.titleAnimType === 'blur' },
    { key: 'titleAnimDir', label: '擦除方向', type: 'select', options: GlTextAnim.DIRS, showIf: (s) => animOn(s) && s.titleAnimType === 'reveal' },
    { key: 'titleAnimCaret', label: '光标闪烁', type: 'range', min: 0.2, max: 1.5, step: 0.05, unit: 's', showIf: (s) => animOn(s) && s.titleAnimType === 'type' },
    { key: 'titleAnimShineSize', label: '光带大小', type: 'range', min: 2, max: 60, step: 1, unit: '%', showIf: (s) => animOn(s) && s.titleAnimType === 'shine' },
    { key: 'titleAnimShineBlur', label: '光带模糊', type: 'range', min: 0, max: 20, step: 0.5, unit: 'px', showIf: (s) => animOn(s) && s.titleAnimType === 'shine' },
    { key: 'titleAnimShineColor', label: '光带颜色', type: 'color', showIf: (s) => animOn(s) && s.titleAnimType === 'shine' },
    { key: 'titleAnimJitAngle', label: '抖动幅度', type: 'range', min: 0, max: 15, step: 0.5, unit: '°', showIf: (s) => animOn(s) && s.titleAnimType === 'chalk' },
    { key: 'titleAnimFloHeight', label: '浮动高度', type: 'range', min: 2, max: 30, step: 1, unit: 'px', showIf: (s) => animOn(s) && s.titleAnimType === 'float' },
    { key: 'titleAnimGlow', label: '发光强度', type: 'range', min: 0, max: 40, step: 1, unit: 'px', showIf: (s) => animOn(s) && s.titleAnimType === 'liquid' },
    { key: 'titleAnimLoop', label: '循环播放', type: 'toggle', showIf: (s) => animOn(s) && s.titleAnimType && s.titleAnimType !== 'none' },
    { key: 'align', label: '对齐（联动 标题/描述/徽章/按钮）', type: 'select', options: GlText.ALIGN, disableIf: titleOff }
  ],
  onChange(key, value, s) {
    // 单个「对齐」联动标题/描述/徽章/按钮：把 align 同步写入各元素自己的对齐键
    if (key === 'align') { s.descAlign = value; s.badgeAlign = value; s.btnAlign = value; return ['descAlign', 'badgeAlign', 'btnAlign']; }
    return [];
  },
  apply(ctx, s) {
    const c = ctx.refs.cTitle;
    if (s.titleAnimOn !== false) GlTextAnim.apply(c, s.titleText, opts(s));
    else c.textContent = s.titleText || '';
    Object.assign(c.style, GlText.titleStyle(s));
  },
  exportCss(s) {
    if (s.titleOn === false) return '';
    let c = '\n' + GlText.titleCss(s, '.gl-content__title');
    if (s.titleAnimOn !== false && s.titleAnimType && s.titleAnimType !== 'none') c += '\n' + GlTextAnim.css();
    return c;
  },
  exportHtml(s) {
    if (s.titleOn === false) return '';
    const inner = s.titleAnimOn !== false ? GlTextAnim.html(s.titleText, opts(s)) : esc(s.titleText);
    return '\n  <h1 class="gl-content__title">' + inner + '</h1>';
  }
};
GlFacetTitle;

var __default = GlFacetTitle;

OK.facet_title = Object.assign(OK.facet_title || {}, { GlFacetTitle: GlFacetTitle, default: __default });
})(window.OKC = window.OKC || {});
