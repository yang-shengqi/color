(function (OK) {
'use strict';
/* ============================================================
 * color/libs.grid.js —— 色卡网格渲染（只管格子，零筛选逻辑）
 * 色卡格：色名 + HEX，点击 = 用作主色 + 复制；空态提示。
 * 对外接口：renderItems(el, items, onUse)
 * 依赖：math.js（bestFg）、system/toast.js。
 * ============================================================ */
const {  fgTinted  } = OK.math;
const {  toast  } = { toast: OK.toast };

function copy(hex) {
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(hex).then(() => toast('已复制 ' + hex), () => toast('已复制 ' + hex));
  else toast('已复制 ' + hex);
}

function renderItems(el, items, onUse) {
  if (!el) return;
  el.innerHTML = items.length ? items.map((c) => {
    const fg = fgTinted(c.hex);
    return '<button type="button" class="cl-lib__cell" data-copy="' + c.hex + '" style="background:' + c.hex + ';color:' + fg + '" title="点击：用作主色并复制 ' + c.hex + '">' +
      '<span class="cl-lib__name">' + c.name + '</span><span class="cl-lib__hex">' + c.hex + '</span></button>';
  }).join('') : '<p class="cl-empty">该筛选下暂无色卡</p>';
  if (el.dataset.bound) return; el.dataset.bound = '1';
  el.addEventListener('click', (e) => { const b = e.target.closest('[data-copy]'); if (b) { copy(b.dataset.copy); if (onUse) onUse(b.dataset.copy); } });
}

OK.libsGrid = Object.assign(OK.libsGrid || {}, { renderItems: renderItems });
})(window.OKC = window.OKC || {});
