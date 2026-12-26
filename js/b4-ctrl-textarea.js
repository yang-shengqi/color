(function (OK) {
'use strict';
/* ============================================================
 * glcss · controls/textarea.js —— 多行文本控件
 * 接口：export default { type, render(api) -> Node }；值：string。
 * ============================================================ */

var __default = {
  type: 'textarea',
  render({ ctrl, value, setValue, el: _el }) {
    const ta = _el('textarea', 'gl-cell__textarea');
    ta.value = value != null ? value : '';
    ta.rows = ctrl.rows || 2;
    ta.placeholder = ctrl.placeholder || '';
    ta.setAttribute('aria-label', ctrl.label || '文本');
    ta.addEventListener('input', (e) => setValue(e.target.value));
    return ta;
  },
  // 外部改值时刷新；正在输入（聚焦）时不动，避免抢光标
  sync(node, value) {
    if (document.activeElement === node) return;
    const v = value != null ? value : '';
    if (node.value !== String(v)) node.value = v;
  }
};

OK.ctrl_textarea = Object.assign(OK.ctrl_textarea || {}, { default: __default });
})(window.OKC = window.OKC || {});
