(function (OK) {
'use strict';
/* ============================================================
 * glcss · controls/select.js —— 下拉控件（自定义，复用 .gl-menu 统一皮肤）
 * 接口：export default { type, render(api) -> Node }
 * 说明：原生 <select> 弹出层是系统白底+蓝高亮，与站点皮肤冲突；
 *       这里用 .gl-menu 自绘下拉，全站统一深色+选中高亮，键盘/ARIA 可达。
 * ============================================================ */

var __default = {
  type: 'select',
  render({ ctrl, value, setValue, state, el: _el }) {
    const opts = typeof ctrl.options === 'function' ? ctrl.options(state) : (ctrl.options || []);
    const cur = opts.find((o) => String(o.v) === String(value)) || opts[0];

    const btn = _el('button', 'gl-select');
    btn.type = 'button';
    btn.setAttribute('aria-haspopup', 'listbox');
    btn.setAttribute('aria-expanded', 'false');
    const label = _el('span', 'gl-select__label', cur ? cur.t : (ctrl.placeholder || '请选择'));
    const chev = _el('span', 'gl-select__chev');
    chev.innerHTML = '<svg viewBox="0 0 12 12" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 5l3 3 3-3"/></svg>';
    btn.appendChild(label); btn.appendChild(chev);

    let menu = null, idx = Math.max(0, opts.findIndex((o) => String(o.v) === String(value)));

    function close() {
      if (!menu) return;
      menu.remove(); menu = null;
      btn.setAttribute('aria-expanded', 'false');
      document.removeEventListener('mousedown', onOutside, true);
    }
    function onOutside(e) { if (menu && !menu.contains(e.target) && !btn.contains(e.target)) close(); }
    function commit(i) {
      const o = opts[i]; if (!o) return;
      label.textContent = o.t; idx = i;
      setValue(o.v);
      paintActive();
    }
    function paintActive() {
      if (!menu) return;
      menu.querySelectorAll('.gl-menu__item').forEach((it, i) => it.classList.toggle('is-active', i === idx));
    }
    function open() {
      if (menu) { close(); return; }
      menu = _el('div', 'gl-menu gl-menu--popup gl-select__menu');
      menu.setAttribute('role', 'listbox');
      opts.forEach((o, i) => {
        const it = _el('button', 'gl-menu__item' + (i === idx ? ' is-active' : ''), o.t);
        it.type = 'button'; it.setAttribute('role', 'option');
        it.addEventListener('click', () => { commit(i); close(); btn.focus(); });
        menu.appendChild(it);
      });
      (document.fullscreenElement || document.body).appendChild(menu);
      const r = btn.getBoundingClientRect();
      const mh = menu.offsetHeight, mw = Math.max(menu.offsetWidth, r.width);
      menu.style.minWidth = r.width + 'px';
      let top = r.bottom + 4;
      if (top + mh > innerHeight - 8) top = Math.max(8, r.top - mh - 4);
      menu.style.left = Math.min(r.left, innerWidth - mw - 8) + 'px';
      menu.style.top = top + 'px';
      btn.setAttribute('aria-expanded', 'true');
      setTimeout(() => document.addEventListener('mousedown', onOutside, true), 0);
    }

    btn.addEventListener('click', open);
    btn.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { close(); return; }
      if (!menu && (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); open(); return; }
      if (menu) {
        if (e.key === 'ArrowDown') { e.preventDefault(); idx = Math.min(opts.length - 1, idx + 1); paintActive(); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); idx = Math.max(0, idx - 1); paintActive(); }
        else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); commit(idx); close(); }
      }
    });

    return btn;
  },
  // 轻量刷新：外部（如 onChange 转自定义）改了值，只更新显示文字，不重建
  sync(node, value, ctrl) {
    if (typeof ctrl.options === 'function') return; // 动态选项：靠重建刷新，sync 不处理
    const label = node.querySelector('.gl-select__label'); if (!label) return;
    const o = (ctrl.options || []).find((x) => String(x.v) === String(value));
    if (o) label.textContent = o.t;
  }
};

OK.ctrl_select = Object.assign(OK.ctrl_select || {}, { default: __default });
})(window.OKC = window.OKC || {});
