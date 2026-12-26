(function (OK) {
'use strict';
/* ============================================================
 * glcss · controls/dirMenu.js —— 方向选择（触发器 + 弹出九点网格）
 * 接口：export default { type, render(api) -> Node }
 * 说明：九点若内联会撑破控件栏；这里做成「按钮 + 弹出面板」，面板内是 3×3 网格。
 * 值：单个 key（ctrl.options 的 9 项）。
 * ============================================================ */

var __default = {
  type: 'dirMenu',
  render({ ctrl, value, setValue, el: _el }) {
    const opts = ctrl.options || [];
    const cur = opts.find((o) => String(o.v) === String(value)) || opts[0];

    const btn = _el('button', 'gl-select');
    btn.type = 'button';
    btn.setAttribute('aria-haspopup', 'true');
    btn.setAttribute('aria-expanded', 'false');
    const label = _el('span', 'gl-select__label', cur ? cur.t : (ctrl.placeholder || '选择方向'));
    const chev = _el('span', 'gl-select__chev');
    chev.innerHTML = '<svg viewBox="0 0 12 12" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 5l3 3 3-3"/></svg>';
    btn.appendChild(label); btn.appendChild(chev);

    let menu = null;
    function close() { if (!menu) return; menu.remove(); menu = null; btn.setAttribute('aria-expanded', 'false'); document.removeEventListener('mousedown', out, true); }
    function out(e) { if (menu && !menu.contains(e.target) && !btn.contains(e.target)) close(); }
    function open() {
      if (menu) { close(); return; }
      menu = _el('div', 'gl-menu gl-menu--popup gl-dirmenu');
      const grid = _el('div', 'gl-cell__nine gl-cell__nine--menu');
      opts.forEach((o) => {
        const d = _el('button', 'gl-cell__nine-dot' + (String(o.v) === String(value) ? ' is-active' : ''));
        d.type = 'button'; d.title = o.t; d.setAttribute('aria-label', o.t);
        d.addEventListener('click', () => { label.textContent = o.t; setValue(o.v); close(); });
        grid.appendChild(d);
      });
      menu.appendChild(grid);
      (document.fullscreenElement || document.body).appendChild(menu);
      const r = btn.getBoundingClientRect();
      menu.style.left = Math.min(r.left, innerWidth - menu.offsetWidth - 8) + 'px';
      menu.style.top = (r.bottom + 4) + 'px';
      btn.setAttribute('aria-expanded', 'true');
      setTimeout(() => document.addEventListener('mousedown', out, true), 0);
    }
    btn.addEventListener('click', open);
    return btn;
  }
};

OK.ctrl_dirMenu = Object.assign(OK.ctrl_dirMenu || {}, { default: __default });
})(window.OKC = window.OKC || {});
