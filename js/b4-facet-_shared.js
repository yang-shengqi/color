(function (OK) {
'use strict';
/* glcss · ui/facet/_shared.js —— facet 之间的共享工具（≥2 处复用才上移此）
 * esc：HTML 转义；selfOf：flex 对齐值；marginControls：外边距控件组（锁定四边同值/否则四向）。
 * 标题·描述·徽章·按钮都用 marginControls → 单一实现，改一处全站生效。
 */

const esc = (t) => String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const selfOf = (a) => (a === 'left' ? 'flex-start' : a === 'right' ? 'flex-end' : 'center');

// 外边距控件组：pre = 'title' | 'desc' | 'badge' | 'btn'；off = disableIf 谓词
function marginControls(pre, off) {
  const lockOn = (s) => !!s[pre + 'Lock'];
  const lockOff = (s) => !s[pre + 'Lock'];
  const R = (k, label, showIf) => ({ key: pre + k, label, type: 'range', min: 0, max: 120, step: 1, unit: 'px', valInput: true, showIf, disableIf: off });
  return [
    { key: pre + 'Lock', label: '外边距锁定', type: 'toggle', disableIf: off },
    R('MT', '外边距', lockOn),
    R('MT', '上', lockOff),
    R('MB', '下', lockOff),
    R('ML', '左', lockOff),
    R('MR', '右', lockOff)
  ];
}

// 内边距四向控件（键 pre+'PadT/R/B/L'）
function padControls(pre, off) {
  const R = (k, label) => ({ key: pre + 'Pad' + k, label, type: 'range', min: 0, max: 60, step: 1, unit: 'px', valInput: true, disableIf: off });
  return [R('T', '内上'), R('R', '内右'), R('B', '内下'), R('L', '内左')];
}


OK.facet__shared = Object.assign(OK.facet__shared || {}, { esc: esc, selfOf: selfOf, marginControls: marginControls, padControls: padControls });
})(window.OKC = window.OKC || {});
