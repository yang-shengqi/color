(function (OK) {
'use strict';
/* ============================================================
 * glcss · controls/color.js —— 单色控件（色块 + hex 输入 + 复制）
 * 接口：export default { type, render(api) -> Node, sync }
 * 值：颜色字符串（#rrggbb / rgba()）。复制走 api.toast。
 * ============================================================ */
const { toHex6, isHex, copyText } = OK.ctrl__base;

var __default = {
  type: 'color',
  render({ ctrl: _ctrl, value, setValue, toast, el: _el }) {
    const g = _el('div', 'gl-cell__color');
    const sw = document.createElement('input'); sw.type = 'color'; sw.className = 'gl-cell__colorsw';
    sw.value = toHex6(value, '#000000');
    const hex = _el('input', 'gl-cell__colorhex'); hex.type = 'text'; hex.value = value || '#000000'; hex.spellcheck = false;
    const copy = _el('button', 'gl-cell__colorcopy'); copy.type = 'button'; copy.setAttribute('aria-label', '复制颜色值');
    copy.innerHTML = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/></svg>';
    sw.addEventListener('input', (e) => { hex.value = e.target.value; setValue(e.target.value); });
    hex.addEventListener('change', (e) => { const v = e.target.value.trim(); if (isHex(v)) { sw.value = toHex6(v); setValue(v); } else { e.target.value = sw.value; } });
    copy.addEventListener('click', () => copyText(hex.value, () => { if (toast) toast('已复制颜色'); }));
    g.appendChild(sw); g.appendChild(hex); g.appendChild(copy);
    return g;
  },
  sync(node, value) {
    const sw = node.querySelector('.gl-cell__colorsw'), hex = node.querySelector('.gl-cell__colorhex');
    if (sw) sw.value = toHex6(value, '#000000');
    if (hex) hex.value = value || '';
  }
};

OK.ctrl_color = Object.assign(OK.ctrl_color || {}, { default: __default });
})(window.OKC = window.OKC || {});
