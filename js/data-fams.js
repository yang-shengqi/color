/* oklch-color · data-fams.js —— 色系区间与归属判定（B1 移植，区间为 2026-12-25 实测标定值） */
(function (OK) {
'use strict';
var FAMS = [{  key: 'red', label: '红色', range: [345, 42]  }, {  key: 'orange', label: '橙色', range: [42, 63]  }, {  key: 'yellow', label: '黄色', range: [63, 113]  }, {  key: 'green', label: '绿色', range: [113, 165]  }, {  key: 'cyan', label: '青色', range: [165, 205]  }, {  key: 'blue', label: '蓝色', range: [205, 272]  }, {  key: 'purple', label: '紫色', range: [272, 345]  }];
var BW = 8;
var FAM_TABS = [{ key: 'all', label: '全部' }].concat(FAMS, [{ key: 'bw', label: '黑白' }]);   /* bw 位于索引 8，与 familyIndex 的 BW=8 严格对应 */
function familyIndex(hex) {
  var t = OK.math.hexToOklch(hex); var L = t[0], C = t[1], H = t[2];
  if (C < 0.015 || L < 0.06 || L > 0.985) return BW;
  for (var i = 1; i <= 7; i++) { var a = FAMS[i - 1].range[0], b = FAMS[i - 1].range[1]; if (a > b ? (H >= a || H < b) : (H >= a && H < b)) return i; }
  return BW;
}
OK.fams = { FAMS: FAMS, BW: BW, FAM_TABS: FAM_TABS, familyIndex: familyIndex };
})(window.OKC = window.OKC || {});
