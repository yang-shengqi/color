(function (OK) {
'use strict';
/* ============================================================
 * color/sync.js —— 主色同步（只管“主色变了，界面跟着变”的显示层）
 * 指标 1×4 / 全部取色器（浮动层/控制台/主色卡）/ 随机按钮底色（WCAG 自动黑/白字）。
 * 对外接口：syncInputs(hex) / syncRand(hex) / renderMetrics(hex)
 * 依赖：math.js（hexToOklch/bestFg）。
 * ============================================================ */
const {  hexToOklch, fgTinted  } = OK.math;

const $ = (id) => document.getElementById(id);

function syncInputs(hex) {
  document.querySelectorAll('.cl-color-in').forEach((i) => { i.value = hex.toLowerCase(); });
  document.querySelectorAll('.cl-hex-in').forEach((i) => { if (document.activeElement !== i) i.value = hex; });
  document.querySelectorAll('.cl-hex-chip').forEach((c) => { c.style.background = hex; });
  const mHex = $('clMetricHex'); if (mHex) mHex.textContent = hex;
}

/* 随机按钮（色库段 + 配色方案，联动）：底色跟随主色，文字色按 WCAG 2.2 对比度自动取黑/白 */
function syncRand(hex) {
  document.querySelectorAll('.cl-rand').forEach((b) => { b.style.background = hex; b.style.color = fgTinted(hex); b.style.borderColor = hex; });
}

function renderMetrics(hex) {
  const [L, C, H] = hexToOklch(hex);
  const mL = $('clMetricL'), mC = $('clMetricC'), mH = $('clMetricH');
  if (mL) mL.textContent = (L * 100).toFixed(1) + '%';
  if (mC) mC.textContent = C.toFixed(3);
  if (mH) mH.textContent = H.toFixed(1) + '°';
}

OK.sync = Object.assign(OK.sync || {}, { syncInputs: syncInputs, syncRand: syncRand, renderMetrics: renderMetrics });
})(window.OKC = window.OKC || {});
