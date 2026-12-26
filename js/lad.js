(function (OK) {
'use strict';
/* ============================================================
 * color/ladder.js —— 明度 / 灰度阶梯（双层卡形态，与配色卡同视觉语言）
 * 每档：色面（等级角标）+ 信息条（L%/HEX/档位）；点击复制。
 * 对外接口：renderLadders(hex)、copyText(text)
 * 依赖：math.js、wcag.js（badgeHTML）、system/toast.js。
 * ============================================================ */
const {  lightnessLadder, grayLadder, fgTinted  } = OK.math;
const {  toast  } = { toast: OK.toast };

function copyText(text) {
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(() => toast('已复制 ' + text), () => toast('已复制 ' + text));
  else toast('已复制 ' + text);
}

function paintLadder(el, arr) {
  if (!el) return;
  el.innerHTML = arr.map((c) => { const fg = fgTinted(c.hex);
    return '<button type="button" class="cl-lad-hero" data-copy="' + c.hex + '" title="点击复制 ' + c.hex + '" style="background:' + c.hex + ';color:' + fg + '">' +
      '<b>' + c.hex + '</b><small>' + c.tag + ' · L ' + c.pct + '%</small>' +
      '</button>'; }).join('');
}

function renderLadders(hex, onUse) {
  const $ = (id) => document.getElementById(id);
  paintLadder($('clLadLight'), lightnessLadder(hex));
  paintLadder($('clLadGray'), grayLadder(hex));
  document.querySelectorAll('.cl-lad-hero[data-copy]').forEach((card) => card.addEventListener('click', () => {
    const hex = card.dataset.copy;
    if (onUse) onUse(hex);            /* 全局联动：点击 = 设为当前主色（全站跟随） */
    copyText(hex);
    const label = card.querySelector('b'); const o = label.textContent; label.textContent = '已应用 ✓'; setTimeout(() => { label.textContent = o; }, 1100);
  }));
}

OK.lad = Object.assign(OK.lad || {}, { copyText: copyText, renderLadders: renderLadders });
})(window.OKC = window.OKC || {});
