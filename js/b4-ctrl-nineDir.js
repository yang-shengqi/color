(function (OK) {
'use strict';
/* ============================================================
 * glcss · controls/nineDir.js —— 九点方向控件（3×3 网格）
 * 接口：export default { type, render(api) -> Node }
 * 值：单个 key（来自 ctrl.options 的 9 项，如 top-left/center/bottom-right）。
 * 用途：渐变方向、遮罩中心、阴影方向等。
 * ============================================================ */

var __default = {
  type: 'nineDir',
  render({ ctrl, value, setValue, el: _el }) {
    const grid = _el('div', 'gl-cell__nine');
    grid.setAttribute('role', 'radiogroup');
    (ctrl.options || []).forEach((o) => {
      const active = String(o.v) === String(value);
      const b = _el('button', 'gl-cell__nine-dot' + (active ? ' is-active' : ''));
      b.type = 'button';
      b.setAttribute('role', 'radio');
      b.setAttribute('aria-checked', String(active));
      b.setAttribute('aria-label', o.t || o.v);
      b.title = o.t || o.v;
      b.addEventListener('click', () => setValue(o.v));
      grid.appendChild(b);
    });
    return grid;
  }
};

OK.ctrl_nineDir = Object.assign(OK.ctrl_nineDir || {}, { default: __default });
})(window.OKC = window.OKC || {});
