(function (OK) {
'use strict';
/* ============================================================
 * glcss · core/shadow.js —— 阴影（系统层，纯逻辑，零默认数值）
 * 模型：方向(角度 0–360) + 大小(投射距离) → X/Y 偏移；模糊 blur、扩展 spread、透明度 opacity、内阴影 inset；
 *       悬停一套（开关/颜色/模糊/位移/扩展）。所有值由调用方 state 提供。
 * 很多地方复用（卡片、按钮、未来组件），故为系统层模块。
 * ============================================================ */
const { GlTokens } = OK.core_tokens;
const { num, hexA } = GlTokens;

// 角度(0=正上, 顺时针) + 距离 → box-shadow 的 X/Y 偏移
function offset(angDeg, dist) {
  const a = (num(angDeg, 180) * Math.PI) / 180;
  return { x: +(Math.sin(a) * num(dist, 0)).toFixed(1), y: +(-Math.cos(a) * num(dist, 0)).toFixed(1) };
}

// 生成一条 box-shadow 值；hover=true 用悬停值（缺省回落到基础值）
function shadowValue(p, hover) {
  const dist = hover ? (p.shadowHoverSize != null ? p.shadowHoverSize : p.shadowSize) : p.shadowSize;
  const ang = hover ? (p.shadowHoverDir != null ? p.shadowHoverDir : p.shadowDir) : p.shadowDir;
  const blur = hover ? (p.shadowHoverBlur != null ? p.shadowHoverBlur : p.shadowBlur) : p.shadowBlur;
  const spread = hover ? (p.shadowHoverSpread != null ? p.shadowHoverSpread : p.shadowSpread) : p.shadowSpread;
  const color = (hover && p.shadowHoverColor) ? p.shadowHoverColor : p.shadowColor;
  const op = num(p.shadowOpacity, 100) / 100;
  const o = offset(ang, dist);
  const inset = p.shadowInset ? 'inset ' : '';
  return `${inset}${o.x}px ${o.y}px ${num(blur, 0)}px ${num(spread, 0)}px ${hexA(color, op)}`;
}

// 生成 CSS（作用于选择器 sel；基础 + 悬停）
function css(p, sel) {
  sel = sel || '.gl-shadow';
  if (p.shadowOn === false) return '';
  let c = `${sel}{box-shadow:${shadowValue(p, false)}}`;
  if (p.shadowHoverOn !== false) c += `${sel}:hover{box-shadow:${shadowValue(p, true)};transition:box-shadow .3s ease}`;
  return c;
}

const GlShadow = { offset, shadowValue, css };

OK.core_shadow = Object.assign(OK.core_shadow || {}, { GlShadow: GlShadow });
})(window.OKC = window.OKC || {});
