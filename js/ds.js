(function (OK) {
'use strict';
var LIB_TABS = [{ key: 'all', label: '全部' }, { key: 'morandi', label: '莫兰迪' }, { key: 'cn', label: '中式色' }, { key: 'jp', label: '日式色' }, { key: 'cyber', label: '赛博' }];
/* ============================================================
 * datasets/distribution.js —— 色彩分布（色系∩色库 过滤 + 排序，唯一真源）
 * ============================================================ */
const { LIBS, ALL } = OK.names;
const { hexToOklch } = OK.math;
const { FAM_TABS, familyIndex } = OK.fams;
const { getSort } = OK.sorts;

const BW = 8;

/* 色库池：'all' 或未知 key → 全色库 */
function pool(libKey) { return libKey && LIBS[libKey] ? LIBS[libKey] : ALL; }

function getColors(libKey, famKey, sort) {
  let arr = pool(libKey);
  if (famKey !== 'all') arr = arr.filter((c) => familyIndex(c.hex) === FAM_TABS.findIndex((f) => f.key === famKey));
  const m = {
    L: (c) => hexToOklch(c.hex)[0],
    C: (c) => hexToOklch(c.hex)[1],
    H: (c) => hexToOklch(c.hex)[2],
  };
  m.wl = (c) => (m.H(c) - 345 + 360) % 360;   // 红色跨 0 点，顺时针序
  arr = arr.slice();
  if (sort === 'all') return arr;             // 全部 = 库内原序
  arr.sort(getSort(sort).cmp.bind(null) && ((a, b) => getSort(sort).cmp(a, b, m)));
  return arr;
}


OK.ds = Object.assign(OK.ds || {}, { LIB_TABS: LIB_TABS, BW: BW, getColors: getColors });
})(window.OKC = window.OKC || {});
