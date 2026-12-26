/* oklch-color · data-schemes.js —— 六大配色规则（B1 移植） */
(function (OK) {
'use strict';
var RULES = [{ key: 'mono', name: '灰度', en: 'Monochrome', offsets: [0, 90, 180, 270], mono: true }, { key: 'comp', name: '互补', en: 'Complementary', offsets: [0, 180], roles: ['主色', '补色'] }, { key: 'analog', name: '类似', en: 'Analogous', offsets: [0, 30], roles: ['主色', '类似色'] }, { key: 'triad', name: '三角', en: 'Triadic', offsets: [0, 120, 240], roles: ['主色', '三角', '三角'] }, { key: 'split', name: '分裂互补', en: 'Split-Complementary', offsets: [0, 150, 210], roles: ['主色', '分裂', '分裂'] }, { key: 'tetrad', name: '四方', en: 'Tetradic', offsets: [0, 90, 180, 270], roles: ['主色', '四方', '四方', '四方'] }];
function schemeOf(hex, ruleKey) {
  var r = RULES.filter(function (x) { return x.key === ruleKey; })[0] || RULES[1];
  var t = OK.math.hexToOklch(hex); var L = t[0], C = t[1], H = t[2];
  return r.offsets.map(function (o) { return OK.math.oklchHex(L, C, (((H + o) % 360) + 360) % 360); });
}
OK.schemes = { RULES: RULES, schemeOf: schemeOf };
})(window.OKC = window.OKC || {});
