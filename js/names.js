(function (OK) {
'use strict';
/* ============================================================
 * color/names.js —— 色库匹配器（纯算法，零 DOM）
 * 载入四套库（中国色/日式/莫兰迪/赛博），按 OKLab 距离取最近色名 + 相似度。
 * 对外接口：
 *   · LIBS / LIB_LABELS            各库调色板与中文名
 *   · ALL                          合并库（无限制色库）
 *   · nearest(hex, libKey)         → { name, hex, similarity, exact } | null
 *   · libLabel(libKey)             → 库显示名
 * ============================================================ */
const { hexToRgb, rgbToOklab } = OK.math;
const CN = OK.namesData.cn;
const JP = OK.namesData.jp;
const MORANDI = OK.namesData.morandi;
const CYBER = OK.namesData.cyber;

function build(raw) {
  return raw.map(([hex, name]) => {
    const rgb = hexToRgb(hex);
    return { hex: hex.toUpperCase(), name, lab: rgbToOklab(rgb) };
  });
}

const LIBS = { cn: build(CN), jp: build(JP), morandi: build(MORANDI), cyber: build(CYBER) };
const LIB_LABELS = { cn: '中式色', jp: '日式色', morandi: '莫兰迪', cyber: '赛博' };
const ALL_LABEL = '无限制色库';
const ALL = [...LIBS.cn, ...LIBS.jp, ...LIBS.morandi, ...LIBS.cyber];

function d2(a, b) { const x = a[0] - b[0], y = a[1] - b[1], z = a[2] - b[2]; return x * x + y * y + z * z; }

function libLabel(libKey) { return libKey && LIB_LABELS[libKey] ? LIB_LABELS[libKey] : ALL_LABEL; }

function nearest(hex, libKey) {
  const rgb = hexToRgb(hex); if (!rgb) return null;
  const lab = rgbToOklab(rgb);
  const pool = libKey && LIBS[libKey] ? LIBS[libKey] : ALL;
  let best = Infinity, m = null;
  for (const c of pool) { const d = d2(lab, c.lab); if (d < best) { best = d; m = c; } }
  if (!m) return null;
  const similarity = Math.max(0, 100 - Math.sqrt(best) * 100);
  return { name: m.name, hex: m.hex, similarity: similarity.toFixed(1) + '%', exact: similarity >= 99.5 };
}

OK.names = Object.assign(OK.names || {}, { LIBS, LIB_LABELS, ALL_LABEL, ALL, libLabel, nearest });
})(window.OKC = window.OKC || {});
