(function (OK) {
'use strict';
/* glcss · ui/facet/button.js —— 按钮面板（系统层：结构与逻辑，零默认数值）
 * 组件在各自 js 写 state.buttons = [按钮1, 按钮2, …]（数量无上限、控制台不显示数量）。
 * 每个按钮独立一套盒子；文字样式引用「文字模块」的字体值（state.btnFont）。悬停/点击共享一套。
 * 本件导出 controls(state) 供组件按自己的按钮数量生成控件。 */
const { GlButton } = OK.core_button;
const { GlText } = OK.core_text;
const { GlTokens } = OK.core_tokens;
const { esc, selfOf } = OK.facet__shared;

const { num } = GlTokens;
const btnOff = (s) => s.btnOn === false;
const hoverOn = (s) => s.btnOn !== false && s.btnHoverOn !== false;
const clickOn = (s) => s.btnOn !== false && s.btnActiveOn !== false;

const FIELDS = ['text', 'w', 'h', 'radius', 'padT', 'padR', 'padB', 'padL', 'mt', 'mr', 'mb', 'ml', 'bg', 'color', 'borderWidth', 'borderColor', 'opacity', 'blur'];
// 从扁平键 btnN_* + 隐藏数量 btnCount 还原按钮列表（数量无上限，由组件给）
function items(s) {
  if (s.btnOn === false) return [];
  const n = Math.max(0, num(s.btnCount, 0));
  const out = [];
  for (let i = 1; i <= n; i++) {
    const b = {};
    FIELDS.forEach((k) => { const v = s['btn' + i + '_' + k]; if (v !== undefined) b[k] = v; });
    if (b.text == null || String(b.text).trim() === '') continue;
    out.push(b);
  }
  return out;
}
function clickAttr(s) {
  const pcolors = s.btnClickType === 'spark' ? (s.btnSparkColors || []) : (s.btnClickType === 'particle' ? (s.btnParticleColors || []) : (s.btnClickType === 'bubble' ? (s.btnBubbleColors || []) : (s.btnClickType === 'ripple' ? (s.btnRippleColors || []) : [])));
  const spread = s.btnClickType === 'spark' ? s.btnSparkSpread : (s.btnClickType === 'particle' ? s.btnParticleSpread : (s.btnClickType === 'bubble' ? s.btnBubbleSpread : 120));
  return { pcolors, spread };
}
function fontOf(s) { return { family: s.btnFontFamily, size: s.btnFontSize, weight: s.btnFontWeight, letterSpacing: s.btnLetterSpacing, fluid: s.textFluid !== false }; }

// —— 按组件的隐藏数量 btnCount 生成 按钮1/按钮2/… 控件（数量不显示、无上限）——
function controls(s) {
  const n = Math.max(1, num(s.btnCount, 1));
  const box = (i) => {
    const nm = (s['btn' + i + '_name'] || ('按钮' + i));
    const P = (k, label, min, max, unit, step) => ({ key: `btn${i}_${k}`, label: `${nm}·${label}`, type: 'range', min, max, step: step || 1, unit, valInput: true, disableIf: btnOff });
    return [
      { key: `btn${i}_text`, label: `${nm}·文字`, type: 'textarea', rows: 1, disableIf: btnOff },
      { key: `btn${i}_bg`, label: `${nm}·颜色`, type: 'color', disableIf: btnOff },
      { key: `btn${i}_color`, label: `${nm}·文字色`, type: 'color', disableIf: btnOff },
      P('w', '宽', 0, 360, 'px', 2), P('h', '长', 0, 90, 'px'),
      P('radius', '圆角', 0, 40, 'px'),
      P('borderWidth', '边框大小', 0, 8, 'px'), { key: `btn${i}_borderColor`, label: `${nm}·边框色`, type: 'color', disableIf: btnOff },
      P('opacity', '透明度', 0, 100, '%'), P('blur', '模糊', 0, 30, 'px')
    ];
  };
  const groups = [];
  for (let i = 1; i <= n; i++) groups.push(...box(i));
  return [
    { key: 'btnOn', label: '按钮开关', type: 'toggle' },
    ...groups,
    { key: 'btnFontFamily', label: '字体', type: 'select', options: GlText.FONTS, disableIf: btnOff },
    { key: 'btnFontSize', label: '字号', type: 'range', min: 10, max: 32, step: 1, unit: 'px', disableIf: btnOff },
    { key: 'btnFontWeight', label: '字重', type: 'range', min: 100, max: 900, step: 100, disableIf: btnOff },
    { key: 'btnLetterSpacing', label: '字距', type: 'range', min: -2, max: 8, step: 0.1, unit: 'px', disableIf: btnOff },
    { key: 'btnHoverOn', label: '悬停开关', type: 'toggle', disableIf: btnOff },
    { key: 'btnHoverType', label: '悬停预设', type: 'select', options: GlButton.HOVER_TYPES, showIf: hoverOn },
    { key: 'btnHoverBright', label: '提亮幅度', type: 'range', min: 0, max: 60, step: 1, unit: '%', showIf: (s) => hoverOn(s) && s.btnHoverType === 'brighten' },
    { key: 'btnHoverBg', label: '悬停底色', type: 'color', showIf: (s) => hoverOn(s) && s.btnHoverType === 'color' },
    { key: 'btnHoverColor', label: '悬停文字色', type: 'color', showIf: (s) => hoverOn(s) && s.btnHoverType === 'color' },
    { key: 'btnHoverDir', label: '变色方向', type: 'select', options: [{ v: 'left', t: '从左' }, { v: 'right', t: '从右' }, { v: 'top', t: '从上' }, { v: 'bottom', t: '从下' }], showIf: (s) => hoverOn(s) && s.btnHoverType === 'color' },
    { key: 'btnHoverScale', label: '缩小比例', type: 'range', min: 70, max: 100, step: 1, unit: '%', showIf: (s) => hoverOn(s) && s.btnHoverType === 'shrink' },
    { key: 'btnHoverShineColor', label: '流光颜色', type: 'color', showIf: (s) => hoverOn(s) && s.btnHoverType === 'shine' },
    { key: 'btnHoverShineDur', label: '流光速度', type: 'range', min: 0.3, max: 3, step: 0.1, unit: 's', showIf: (s) => hoverOn(s) && s.btnHoverType === 'shine' },
    { key: 'btnHoverLift', label: '上浮高度', type: 'range', min: 0, max: 16, step: 1, unit: 'px', showIf: (s) => hoverOn(s) && s.btnHoverType === 'lift' },
    { key: 'btnHoverShadow', label: '阴影强度', type: 'range', min: 0, max: 40, step: 1, unit: 'px', showIf: (s) => hoverOn(s) && s.btnHoverType === 'lift' },
    { key: 'btnHoverJitter', label: '抖动幅度', type: 'range', min: 1, max: 10, step: 1, unit: 'px', showIf: (s) => hoverOn(s) && s.btnHoverType === 'jitter' },
    { key: 'btnActiveOn', label: '点击开关', type: 'toggle', disableIf: btnOff },
    { key: 'btnClickType', label: '点击预设', type: 'select', options: GlButton.CLICK_TYPES, showIf: clickOn },
    { key: 'btnClickShrink', label: '按压缩放', type: 'range', min: 70, max: 100, step: 1, unit: '%', showIf: (s) => clickOn(s) && (s.btnClickType === 'shrink' || s.btnClickType === 'bounce') },
    { key: 'btnClickColor', label: '流光颜色', type: 'color', showIf: (s) => clickOn(s) && s.btnClickType === 'shine' },
    { key: 'btnClickShineDur', label: '流光速度', type: 'range', min: 0.3, max: 2, step: 0.1, unit: 's', showIf: (s) => clickOn(s) && s.btnClickType === 'shine' },
    { key: 'btnSparkColors', label: '礼花颜色', type: 'colorArray', showIf: (s) => clickOn(s) && s.btnClickType === 'spark' },
    { key: 'btnParticleColors', label: '粒子颜色', type: 'colorArray', showIf: (s) => clickOn(s) && s.btnClickType === 'particle' },
    { key: 'btnBubbleColors', label: '气泡颜色', type: 'colorArray', showIf: (s) => clickOn(s) && s.btnClickType === 'bubble' },
    { key: 'btnRippleColors', label: '涟漪颜色', type: 'colorArray', showIf: (s) => clickOn(s) && s.btnClickType === 'ripple' },
    { key: 'btnSparkSpread', label: '范围', type: 'range', min: 40, max: 400, step: 5, unit: 'px', showIf: (s) => clickOn(s) && s.btnClickType === 'spark' },
    { key: 'btnParticleSpread', label: '范围', type: 'range', min: 40, max: 400, step: 5, unit: 'px', showIf: (s) => clickOn(s) && s.btnClickType === 'particle' },
    { key: 'btnBubbleSpread', label: '范围', type: 'range', min: 40, max: 400, step: 5, unit: 'px', showIf: (s) => clickOn(s) && s.btnClickType === 'bubble' }
  ];
}

function apply(ctx, s) {
  const { refs } = ctx;
  const list = items(s);
  const font = fontOf(s);
  refs.cActions.style.justifyContent = selfOf(s.btnAlign);
  refs.cActions.style.alignSelf = selfOf(s.btnAlign);
  refs.cActions.style.margin = `${num(s.btnMT, 0)}px ${num(s.btnMR, 0)}px ${num(s.btnMB, 0)}px ${num(s.btnML, 0)}px`;
  let html = '';
  list.forEach(() => { html += '<a class="gl-content__btn" href="#start"></a>'; });
  refs.cActions.innerHTML = html;
  const { pcolors, spread } = clickAttr(s);
  const btns = refs.cActions.querySelectorAll('.gl-content__btn');
  list.forEach((b, i) => {
    const el = btns[i]; if (!el) return;
    el.textContent = b.text;
    Object.assign(el.style, GlButton.buttonStyle(b, font, s));
    el.setAttribute('data-click', s.btnActiveOn !== false ? (s.btnClickType || '') : '');
    el.setAttribute('data-pcolors', JSON.stringify(pcolors || []));
    el.setAttribute('data-spread', String(spread || 120));
  });
  let bh = document.getElementById('gl-btn-hover');
  if (!bh) { bh = document.createElement('style'); bh.id = 'gl-btn-hover'; document.head.appendChild(bh); }
  bh.textContent = GlButton.hoverCss(s) + GlButton.clickCss(s);
  if (!document.getElementById('gl-btn-click-js')) { const sc = document.createElement('script'); sc.id = 'gl-btn-click-js'; sc.textContent = GlButton.clickJs(); document.body.appendChild(sc); }
}

function exportCss(s) {
  const list = items(s); const font = fontOf(s);
  const jc = selfOf(s.btnAlign), as = selfOf(s.btnAlign);
  let c = '\n.gl-content__actions{display:flex;gap:12px;flex-wrap:wrap;justify-content:' + jc + ';align-self:' + as + ';margin:' + num(s.btnMT, 0) + 'px ' + num(s.btnMR, 0) + 'px ' + num(s.btnMB, 0) + 'px ' + num(s.btnML, 0) + 'px}';
  if (list.length) {
    list.forEach((b, i) => { c += '\n' + GlButton.cssFor(b, font, s, `.gl-content__btn:nth-of-type(${i + 1})`); });
    c += '\n' + GlButton.hoverCss(s, '.gl-content__btn') + '\n' + GlButton.clickCss(s, '.gl-content__btn');
  }
  return c;
}
function exportHtml(s) {
  const list = items(s);
  const { pcolors, spread } = clickAttr(s);
  const cAttr = s.btnActiveOn !== false ? ' data-click="' + (s.btnClickType || '') + '" data-pcolors="' + JSON.stringify(pcolors).replace(/"/g, '&quot;') + '" data-spread="' + (spread || 120) + '"' : '';
  let inner = '';
  list.forEach((b) => { inner += '\n    <a class="gl-content__btn" href="#start"' + cAttr + '>' + esc(b.text) + '</a>'; });
  return '\n  <div class="gl-content__actions">' + inner + '\n  </div>';
}

const GlFacetButton = {
  id: 'button', label: '按钮',
  controls, apply, exportCss, exportJs(_s) { return GlButton.clickJs(); }, exportHtml
};
GlFacetButton;

var __default = GlFacetButton;

OK.facet_button = Object.assign(OK.facet_button || {}, { GlFacetButton: GlFacetButton, default: __default });
})(window.OKC = window.OKC || {});
