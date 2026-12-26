(function (OK) {
'use strict';
/* ============================================================
 * glcss · controls/range.js —— 滑杆控件（样板）
 * 控件接口：export default { type, render(api) -> Node }
 *   api = {
 *     ctrl,          // 控件定义 { key, label, min, max, step, unit, ... }
 *     value,         // 当前值（来自 state[key]）
 *     setValue(v),   // 写回（触发引擎 updateParam → apply/export）
 *     el, num        // 公共工具（来自 _base）
 *   }
 * 约定：render 返回一个节点，被放进 .gl-cell__ctrl；控件自管 DOM 与事件。
 * ============================================================ */
const { num } = OK.ctrl__base;

var __default = {
  type: 'range',
  render({ ctrl, value, setValue, el: _el, num: _num }) {
    const _num2 = _num || num;
    const min = ctrl.min, max = ctrl.max, step = ctrl.step || 1;
    const v0 = _num2(value, min || 0);
    const input = _el('input', 'gl-cell__range');
    input.type = 'range'; input.min = min; input.max = max; input.step = step; input.value = v0;
    const wrap = _el('span', 'gl-cell__rangewrap');
    if (ctrl.valInput) {
      // 滑杆 + 可输入数值框（+ 单位）：既能拖也能直接打字
      const box = _el('input', 'gl-cell__rangeval');
      box.type = 'number'; box.min = min; box.max = max; box.step = step; box.value = v0; box.setAttribute('aria-label', ctrl.label || '数值');
      const unit = ctrl.unit ? _el('span', 'gl-cell__rangeunit', ctrl.unit) : null;
      input.addEventListener('input', () => { const v = parseFloat(input.value); box.value = v; setValue(v); });
      box.addEventListener('input', () => { let v = parseFloat(box.value); if (!isFinite(v)) return; v = Math.min(max, Math.max(min, v)); input.value = v; setValue(v); });
      box.addEventListener('focus', () => box.select());
      wrap.appendChild(input); wrap.appendChild(box); if (unit) wrap.appendChild(unit);
    } else {
      const val = _el('span', 'gl-cell__val', v0 + (ctrl.unit || ''));
      input.addEventListener('input', (e) => { const v = parseFloat(e.target.value); val.textContent = v + (ctrl.unit || ''); setValue(v); });
      wrap.appendChild(input); wrap.appendChild(val);
    }
    return wrap;
  },
  // 轻量刷新：外部（如 onChange 锁定同步）改了该键值，同步滑杆位置与数值，不重建；聚焦中的框不打断输入
  sync(node, value, ctrl) {
    const input = node.querySelector('.gl-cell__range'); if (!input) return;
    const v = num(value, ctrl.min || 0);
    if (document.activeElement !== input) input.value = v;
    const box = node.querySelector('.gl-cell__rangeval');
    if (box) { if (document.activeElement !== box) box.value = v; }
    else { const val = node.querySelector('.gl-cell__val'); if (val) val.textContent = v + (ctrl.unit || ''); }
  }
};

OK.ctrl_range = Object.assign(OK.ctrl_range || {}, { default: __default });
})(window.OKC = window.OKC || {});
