(function (OK) {
'use strict';
/* ============================================================
 * glcss · controls/colorArray.js —— 多色控件（固定色环备选池 + 左−右+）
 * 接口：export default { type, render(api) -> Node }
 * 模型：state[key] = 预生成的 7 色和谐池（同明度、不同色相）；
 *       state[key+'Count'] = 当前显示数量（默认 2，范围 2–7）。
 *   − 收回最后一个（隐藏，仍在池里）；+ 请出池里下一个。点 +/- 就是“从备选里出来/回去”。
 *   每个显示的色块可单独编辑（改的是池里对应项）。
 * ============================================================ */
const { toHex6, copyText } = OK.ctrl__base;

const MIN = 2, MAX = 6;

var __default = {
  type: 'colorArray',
  render({ ctrl, value, setValue, setMeta, rebuild, state, toast, el: _el }) {
    const pool = Array.isArray(value) ? value : [];
    const countKey = ctrl.key + 'Count';
    const count = Math.max(MIN, Math.min(MAX, state[countKey] != null ? state[countKey] : MIN));
    const shown = pool.slice(0, count);

    const wrap = _el('div', 'gl-cell__colors');

    // 左：−（收回）
    const sub = _el('button', 'gl-cell__colorsub'); sub.type = 'button'; sub.textContent = '−';
    sub.setAttribute('aria-label', '减少显示颜色');
    if (count <= MIN) { sub.disabled = true; sub.classList.add('is-off'); }
    sub.addEventListener('click', () => { if (count > MIN) { setMeta(countKey, count - 1); rebuild(); } });
    wrap.appendChild(sub);

    // 中：显示的色块（编辑写回池内对应项）
    shown.forEach((col, i) => {
      const sw = document.createElement('input'); sw.type = 'color'; sw.className = 'gl-cell__colorsw';
      sw.value = toHex6(col);
      sw.addEventListener('input', (e) => { const next = pool.slice(); next[i] = e.target.value; setValue(next); });
      wrap.appendChild(sw);
    });

    // 右：+（请出下一个备选）
    const add = _el('button', 'gl-cell__coloradd'); add.type = 'button'; add.textContent = '+';
    add.setAttribute('aria-label', '增加显示颜色');
    if (count >= MAX || count >= pool.length) { add.disabled = true; add.classList.add('is-off'); }
    add.addEventListener('click', () => { if (count < MAX && count < pool.length) { setMeta(countKey, count + 1); rebuild(); } });
    wrap.appendChild(add);

    // 复制：把当前显示的色值拷进剪贴板 + toast
    const copy = _el('button', 'gl-cell__colorcopy'); copy.type = 'button'; copy.setAttribute('aria-label', '复制颜色');
    copy.innerHTML = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/></svg>';
    copy.addEventListener('click', () => copyText(shown.map((c) => toHex6(c)).join(', '), () => { if (toast) toast('已复制颜色'); }));
    wrap.appendChild(copy);

    return wrap;
  }
};

OK.ctrl_colorArray = Object.assign(OK.ctrl_colorArray || {}, { default: __default });
})(window.OKC = window.OKC || {});
