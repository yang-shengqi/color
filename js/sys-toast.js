(function (OK) {
'use strict';
/* ============================================================
 * glcss · ui/toast.js —— 全站通用轻提示（底部居中，唯一位置）
 * 用法：import { toast } from './toast.js'; toast('重置成功');
 * 样式见 preview.css 的 .gl-toast（令牌驱动）。同一时刻只显示一个，替换旧提示。
 * ============================================================ */
function toast(msg, ms = 1800) {
  const old = document.querySelector('.gl-toast');
  if (old) old.remove();
  const t = document.createElement('div');
  t.className = 'gl-toast';
  t.setAttribute('role', 'status');
  t.textContent = msg;
  (document.fullscreenElement || document.body).appendChild(t);
  setTimeout(() => t.remove(), ms);
}

OK.toast = toast;
})(window.OKC = window.OKC || {});
