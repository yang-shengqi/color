(function (OK) {
'use strict';
/* ============================================================
 * glcss · controls/button.js —— 动作按钮控件（如“随机/换一组/重置”）
 * 接口：export default { type, render(api) -> Node }
 * ctrl = { key?, label, variant?, onClick(api) }
 * onClick 收到完整 api（state/setValue/setMeta/rebuild/render），自行处理动作。
 * ============================================================ */
var __default = {
  type: 'button',
  render(api) {
    const { ctrl, el } = api;
    const b = el('button', 'gl-cell__btn' + (ctrl.variant ? ' gl-cell__btn--' + ctrl.variant : ''), ctrl.label);
    b.type = 'button';
    if (typeof ctrl.onClick === 'function') b.addEventListener('click', () => ctrl.onClick(api));
    return b;
  }
};

OK.ctrl_button = Object.assign(OK.ctrl_button || {}, { default: __default });
})(window.OKC = window.OKC || {});
