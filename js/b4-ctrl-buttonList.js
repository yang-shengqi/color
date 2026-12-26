(function (OK) {
'use strict';
/* ============================================================
 * glcss · controls/buttonList.js —— 按钮列表控件（文字池 + 左−右+，仿 colorArray，不写死个数）
 * 模型：state[key] = 按钮文字数组（池，预留若干槽位）；state[key+'Count'] = 当前显示数量。
 *   − 收回最后一个（隐藏，仍在池里）；+ 请出池里下一个。每个显示的按钮文字可单独编辑。
 * 接口：export default { type, render(api) -> Node }
 * ============================================================ */
const MIN = 1, MAX = 6;

var __default = {
  type: 'buttonList',
  render({ ctrl, value, setValue, setMeta, rebuild, state, el: _el }) {
    const pool = Array.isArray(value) ? value.slice() : [];
    const countKey = ctrl.key + 'Count';
    const count = Math.max(MIN, Math.min(MAX, state[countKey] != null ? state[countKey] : MIN));
    const shown = pool.slice(0, count);

    const wrap = _el('div', 'gl-cell__btnlist');

    const sub = _el('button', 'gl-cell__colorsub'); sub.type = 'button'; sub.textContent = '−';
    sub.setAttribute('aria-label', '减少按钮');
    if (count <= MIN) { sub.disabled = true; sub.classList.add('is-off'); }
    sub.addEventListener('click', () => { if (count > MIN) { setMeta(countKey, count - 1); rebuild(); } });
    wrap.appendChild(sub);

    shown.forEach((txt, i) => {
      const inp = document.createElement('input');
      inp.type = 'text'; inp.className = 'gl-cell__btnitem'; inp.value = txt || '';
      inp.addEventListener('input', (e) => { const next = pool.slice(); next[i] = e.target.value; setValue(next); });
      wrap.appendChild(inp);
    });

    const add = _el('button', 'gl-cell__coloradd'); add.type = 'button'; add.textContent = '+';
    add.setAttribute('aria-label', '增加按钮');
    if (count >= MAX || count >= pool.length) { add.disabled = true; add.classList.add('is-off'); }
    add.addEventListener('click', () => { if (count < MAX && count < pool.length) { setMeta(countKey, count + 1); rebuild(); } });
    wrap.appendChild(add);

    return wrap;
  }
};

OK.ctrl_buttonList = Object.assign(OK.ctrl_buttonList || {}, { default: __default });
})(window.OKC = window.OKC || {});
