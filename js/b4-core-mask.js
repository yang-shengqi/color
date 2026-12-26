(function (OK) {
'use strict';
/* ============================================================
 * glcss · core/mask.js —— 遮罩/暗角叠加层（纯逻辑，零 DOM）
 * 忠实移植老站 web/js/system/mask-fx.js（ToolHubMaskFx）。
 * 径向/线性蒙版，方向 9 点定位（maskDir），支持反相 / 明度 / 淡出 / 柔和度。
 * 位置由 maskDir 推导（maskX/maskY 存在时优先，供后续可拖中心点用）。
 * ============================================================ */

const MASK_POS = {
  'top-left': '0% 0%', 'top': '50% 0%', 'top-right': '100% 0%', 'left': '0% 50%', 'center': '50% 50%',
  'right': '100% 50%', 'bottom-left': '0% 100%', 'bottom': '50% 100%', 'bottom-right': '100% 100%'
};

const types = [{ v: 'radial', t: '径向' }, { v: 'linear', t: '线性' }];

function hex2rgba(hex, a) {
  if (!hex || hex.indexOf('#') === -1) return hex;
  const r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r},${g},${b},${a})`;
}

// 计算遮罩背景（返回 { img, size, pos, op }）
function css(p) {
  const q = (p.mask === 'none') ? Object.assign({}, p, { mask: 'radial' }) : p;
  const inv = !!q.maskInvert;
  const a0 = inv ? 1 : 0, a1 = inv ? 0 : 1;
  const mp = MASK_POS[q.maskDir] || '50% 50%';
  const mx = (typeof q.maskX === 'number' && isFinite(q.maskX)) ? q.maskX : parseFloat(mp);
  const my = (typeof q.maskY === 'number' && isFinite(q.maskY)) ? q.maskY : parseFloat(mp.split(' ')[1]);
  const at = `${mx}% ${my}%`;
  if (q.mask === 'radial') {
    const inner = q.maskCenter, fade = q.maskFade, soft = q.maskSoft;
    return { img: `radial-gradient(ellipse at ${at}, ${hex2rgba(q.maskColor, a0)} 0%, ${hex2rgba(q.maskColor, a0)} ${inner}%, ${hex2rgba(q.maskColor, a1)} ${Math.min(100, inner + fade + (100 - soft) * 0.2)}%, ${hex2rgba(q.maskColor, a1)} 100%)`, size: '100% 100%', pos: 'center', op: 1 };
  }
  if (q.mask === 'linear') {
    const deg = (180 + Math.atan2(mx - 50, 50 - my) * 180 / Math.PI + 360) % 360;
    const inner2 = q.maskCenter, solidEndL = Math.min(100, Math.max(q.maskLinear, inner2));
    return { img: `linear-gradient(${Math.round(deg)}deg, ${hex2rgba(q.maskColor, a0)} 0%, ${hex2rgba(q.maskColor, a0)} ${inner2}%, ${hex2rgba(q.maskColor, a1)} ${solidEndL}%, ${hex2rgba(q.maskColor, a1)} 100%)`, size: '100% 100%', pos: 'center', op: 1 };
  }
  return { img: 'none', size: '100% 100%', pos: 'center', op: 0 };
}

// 导出 CSS 字符串（sel 为层选择器）
function cssFor(p, sel) {
  const d = css(p);
  return `${sel}{position:absolute;inset:0;z-index:1;pointer-events:none;background-repeat:no-repeat;background-image:${d.img};background-size:${d.size};background-position:${d.pos};opacity:${p.maskOn ? d.op : 0};filter:brightness(${p.maskBright})}`;
}

const GlMask = { MASK_POS, types, css, cssFor };

OK.core_mask = Object.assign(OK.core_mask || {}, { GlMask: GlMask });
})(window.OKC = window.OKC || {});
