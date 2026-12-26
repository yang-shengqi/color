(function (OK) {
'use strict';
/* ============================================================
 * glcss · controls/_base.js —— 控件层公共基座（纯工具，无业务）
 * 所有控件共用：DOM 速建、颜色规范化、数值安全。
 * ============================================================ */

/** 速建元素：el('div','cls','文本') */
function el(tag, cls, txt) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (txt != null) n.textContent = txt;
  return n;
}

/** 是否合法 hex（3/6 位） */
function isHex(v) { return /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(String(v || '').trim()); }

/** 归一为 6 位 hex，供 <input type=color>；非法返回 fallback */
function toHex6(v, fallback = '#000000') {
  let s = String(v || '').trim();
  if (/^#([0-9a-fA-F]{3})$/.test(s)) s = '#' + s.slice(1).split('').map((c) => c + c).join('');
  return /^#([0-9a-fA-F]{6})$/.test(s) ? s : fallback;
}

/** 安全数值 */
function num(v, d = 0) { const n = Number(v); return isFinite(n) ? n : d; }

/** HSL(h:0-360, s:0-100, l:0-100) → #rrggbb */
function hslToHex(h, s, l) {
  h = ((h % 360) + 360) % 360; s = Math.max(0, Math.min(100, s)) / 100; l = Math.max(0, Math.min(100, l)) / 100;
  const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = l - c / 2;
  let r = 0, g = 0, b = 0;
  if (h < 60) { r = c; g = x; } else if (h < 120) { r = x; g = c; } else if (h < 180) { g = c; b = x; }
  else if (h < 240) { g = x; b = c; } else if (h < 300) { r = x; b = c; } else { r = c; b = x; }
  const f = (v) => { const s2 = Math.round((v + m) * 255).toString(16); return s2.length < 2 ? '0' + s2 : s2; };
  return '#' + f(r) + f(g) + f(b);
}

/** hex → {h,s,l}（0-360 / 0-100） */
function hexToHsl(hex) {
  let h = String(hex || '').replace('#', ''); if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  const r = parseInt(h.slice(0, 2), 16) / 255, g = parseInt(h.slice(2, 4), 16) / 255, b = parseInt(h.slice(4, 6), 16) / 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2; let s = 0, hu = 0; const d = mx - mn;
  if (d) {
    s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn);
    if (mx === r) hu = (g - b) / d + (g < b ? 6 : 0); else if (mx === g) hu = (b - r) / d + 2; else hu = (r - g) / d + 4;
    hu *= 60;
  }
  return { h: Math.round(hu), s: Math.round(s * 100), l: Math.round(l * 100) };
}

/** 复制文本到剪贴板（带兜底），成功回调 */
function copyText(text, ok) {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(text).then(() => ok && ok()).catch(() => fallback()); }
    else fallback();
  } catch (e) { /* noop */ }
  function fallback() { const ta = el('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); ok && ok(); } catch (e2) {} ta.remove(); }
}

/** 图标按钮：统一走精灵 <use> */
function iconBtn(name, cls, label) {
  const b = el('button', cls); b.type = 'button'; b.setAttribute('aria-label', label || name);
  const svg = '<svg class="gl-ic" aria-hidden="true"><use href="#i-' + name + '"/></svg>';
  b.innerHTML = svg;
  return b;
}

OK.ctrl__base = Object.assign(OK.ctrl__base || {}, { el: el, isHex: isHex, toHex6: toHex6, num: num, hslToHex: hslToHex, hexToHsl: hexToHsl, copyText: copyText, iconBtn: iconBtn });
})(window.OKC = window.OKC || {});
