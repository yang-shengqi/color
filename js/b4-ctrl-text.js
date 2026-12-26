(function (OK) {
'use strict';
/* ============================================================
 * glcss · controls/text.js —— 单行文本控件
 * 接口：export default { type, render(api) -> Node }；值：string。
 * ============================================================ */

var __default = {
  type: 'text',
  render({ ctrl, value, setValue, el: _el }) {
    const inp = _el('input', 'gl-cell__text');
    inp.type = 'text';
    inp.value = value != null ? value : '';
    inp.placeholder = ctrl.placeholder || '';
    inp.setAttribute('aria-label', ctrl.label || '文本');
    inp.addEventListener('input', (e) => setValue(e.target.value));
    return inp;
  },
  // 外部改值时刷新；正在输入（聚焦）时不动，避免抢光标
  sync(node, value) {
    if (document.activeElement === node) return;
    const v = value != null ? value : '';
    if (node.value !== String(v)) node.value = v;
  }
};

OK.ctrl_text = Object.assign(OK.ctrl_text || {}, { default: __default });
})(window.OKC = window.OKC || {});
