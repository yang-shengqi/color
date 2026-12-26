/* oklch-color · data-sorts.js —— 明度/彩度/色相排序（B1 移植） */
(function (OK) {
'use strict';
var SORTS = [{ key: 'light', label: '明度', cmp(a, b, m) { return m.L(b) - m.L(a) || m.C(b) - m.C(a) || m.wl(a) - m.wl(b); } }, { key: 'chroma', label: '彩度', cmp(a, b, m) { return m.C(b) - m.C(a) || m.L(b) - m.L(a) || m.wl(a) - m.wl(b); } }, { key: 'hue', label: '色相', cmp(a, b, m) { return m.wl(a) - m.wl(b) || m.L(b) - m.L(a) || m.C(b) - m.C(a); } }];
var getSort = function (key) { return SORTS.filter(function (s) { return s.key === key; })[0] || SORTS[0]; };
OK.sorts = { SORTS: SORTS, getSort: getSort };
})(window.OKC = window.OKC || {});
