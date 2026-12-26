(function (OK) {
'use strict';
/* ============================================================
 * color/pickers.js —— 取色接线：图片导入 / 手动输入 / 移除
 * 所有取色入口只调 state.js 的 setPrimary（主色唯一写入口）。
 * ============================================================ */
const { create: createUpload } = OK.extract;
const { showLoaded, showEmpty } = OK.analysis;
const { setPrimary, state } = OK.engine;
const { toast } = OK.toastNs;

function initPickers() {
  /* 上传模块：拿到图片 → 先渲染阶梯、成功后切预览；无有效色则保持拖拽框 */
  const CTX = { onUse: (hex) => setPrimary(hex), getLib: () => state.lib };
  const clr = document.getElementById('clClearTop5');
  if (clr) clr.addEventListener('click', () => showEmpty(CTX));
  createUpload({ onFile: (info) => {
    if (!info.hex) { toast(location.protocol === 'file:' ? 'file:// 直开时示例图取色受浏览器限制——用本地服务器打开，或直接导入本地图片' : '这张图读不出颜色，换一张试试'); return; }
    setPrimary(info.hex);   // 同步所有取色器 + 渲染
    showLoaded(info, CTX);  // 再把第一栏切成预览
  } });

  /* 按钮 / 手动输入（所有取色器双向同步） */
  document.querySelectorAll('.cl-color-in').forEach((inp) => { if (inp.closest('#clPv')) return; inp.addEventListener('input', (e) => setPrimary(e.target.value.toUpperCase())); });
  document.querySelectorAll('.cl-hex-in').forEach((inp) => { if (inp.closest('#clPv')) return; inp.addEventListener('change', (e) => { const v = e.target.value.trim(); if (/^#?[0-9a-fA-F]{6}$/.test(v)) setPrimary((v[0] === '#' ? v : '#' + v).toUpperCase()); }); });
}

OK.pickers = Object.assign(OK.pickers || {}, { initPickers: initPickers });
})(window.OKC = window.OKC || {});
