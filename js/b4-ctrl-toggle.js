(function (OK) {
'use strict';
/* ============================================================
 * glcss · controls/toggle.js —— 开关控件（胶囊滑块）
 * 接口：export default { type, render(api) -> Node }
 * 值：boolean。键盘可达（原生 checkbox + 样式），联动 onTrue 由引擎处理。
 * ============================================================ */

var __default = {
  type: 'toggle',
  render({ ctrl, value, setValue, el: _el }) {
    const lab = _el('label', 'gl-cell__switch');
    const inp = document.createElement('input');
    inp.type = 'checkbox';
    inp.checked = !!value;
    inp.setAttribute('aria-label', ctrl.label || '开关');
    const track = _el('span', 'gl-cell__track');
    track.appendChild(_el('span', 'gl-cell__thumb'));
    inp.addEventListener('change', (e) => setValue(e.target.checked));
    lab.appendChild(inp); lab.appendChild(track);
    return lab;
  }
};

OK.ctrl_toggle = Object.assign(OK.ctrl_toggle || {}, { default: __default });
})(window.OKC = window.OKC || {});
