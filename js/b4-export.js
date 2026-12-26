(function (OK) {
'use strict';
/* ============================================================
 * color/export.js —— 代码导出（只管导出面板）
 * 生成（调 canvas.js 的 exportHero）+ 面板代码注入 + 复制。
 * 对外接口：renderExport({ hex, pv, lang }) / copyExport(lang)
 * 依赖：canvas.js（exportMV）、system/toast.js。
 * ============================================================ */
const { exportMV } = OK.canvasEngine;
const { toast } = OK.toastNs;

let exportData = null;

function renderExport(o) {
  try { exportData = exportMV(o.hex, o.pv, o.lang); } catch (e) { exportData = null; console.error('[glcss:export]', e && e.message); }
  const code = document.getElementById('clExportCode');
  if (code && exportData) code.textContent = exportData[o.lang] || '';
}

function copyExport(lang) {
  const code = exportData && exportData[lang];
  if (!code) { toast('无可导出代码'); return; }
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(code).then(() => toast('已复制 ' + lang.toUpperCase()), () => toast('复制失败'));
  else toast('复制失败');
}

OK.engineExport = Object.assign(OK.engineExport || {}, { renderExport: renderExport, copyExport: copyExport });
})(window.OKC = window.OKC || {});
