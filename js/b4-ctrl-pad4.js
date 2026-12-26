(function (OK) {
'use strict';
/* ============================================================
 * glcss · controls/pad4.js —— 四向外边距（上/右/下/左）+ 联动开关
 * 接口：export default { type, render(api) -> Node }；值：{ t, r, b, l }（px）。
 * 联动：开启后改任一边，四边同步。用于快速定位内容层。
 * ============================================================ */

const LINK_SVG = '<svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6.6 9.4l2.8-2.8"/><path d="M5.2 8L3.9 9.3a2 2 0 002.8 2.8L8 10.8"/><path d="M10.8 8l1.3-1.3a2 2 0 00-2.8-2.8L8 5.2"/></svg>';
const KEYS = ['t', 'r', 'b', 'l'];
const LAB = { t: '上', r: '右', b: '下', l: '左' };

var __default = {
  type: 'pad4',
  render({ value, setValue, el: _el }) {
    const m = (value && typeof value === 'object') ? { t: +value.t || 0, r: +value.r || 0, b: +value.b || 0, l: +value.l || 0 } : { t: 0, r: 0, b: 0, l: 0 };
    let linked = false;
    const wrap = _el('div', 'gl-cell__pad4');
    const link = _el('button', 'gl-cell__pad4-link'); link.type = 'button'; link.title = '四边联动'; link.setAttribute('aria-label', '四边联动'); link.setAttribute('aria-pressed', 'false'); link.innerHTML = LINK_SVG;
    link.addEventListener('click', () => { linked = !linked; link.classList.toggle('is-on', linked); link.setAttribute('aria-pressed', String(linked)); });
    const grid = _el('div', 'gl-cell__pad4-grid');
    const inputs = {};
    KEYS.forEach((k) => {
      const cell = _el('div', 'gl-cell__pad4-cell');
      cell.appendChild(_el('span', 'gl-cell__pad4-lab', LAB[k]));
      const inp = document.createElement('input');
      inp.type = 'number'; inp.className = 'gl-cell__pad4-inp'; inp.value = m[k]; inp.setAttribute('aria-label', LAB[k] + '边距');
      inp.addEventListener('focus', () => inp.select());
      inp.addEventListener('input', (e) => {
        const v = Math.round(+e.target.value || 0);
        if (linked) { m.t = m.r = m.b = m.l = v; KEYS.forEach((kk) => { inputs[kk].value = v; }); }
        else { m[k] = v; }
        setValue({ ...m });
      });
      inputs[k] = inp; cell.appendChild(inp); grid.appendChild(cell);
    });
    wrap.appendChild(link); wrap.appendChild(grid);
    return wrap;
  },
  // 外部改值刷新；正在输入（聚焦）时不动，避免抢焦点
  sync(node, value) {
    if (document.activeElement && node.contains(document.activeElement)) return;
    const m = (value && typeof value === 'object') ? value : { t: 0, r: 0, b: 0, l: 0 };
    const inps = node.querySelectorAll('.gl-cell__pad4-inp');
    KEYS.forEach((k, i) => { const v = Math.round(+m[k] || 0); if (inps[i] && +inps[i].value !== v) inps[i].value = v; });
  }
};

OK.ctrl_pad4 = Object.assign(OK.ctrl_pad4 || {}, { default: __default });
})(window.OKC = window.OKC || {});
