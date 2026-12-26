(function (OK) {
'use strict';
/* ============================================================
 * glcss · core/badge.js —— 徽章/标签样式（纯逻辑，零 DOM）
 * 忠实移植老站 web/js/system/badge.js（ToolHubBadge）。
 * 半透明底 + 同色描边 + backdrop 毛玻璃；badgeStyle 返回内联对象，badgeCss 供导出。
 * ============================================================ */

const { GlTokens } = OK.core_tokens;
const { num, hexA } = GlTokens;
const m4 = (p, pre) => `${num(p[pre + 'MT'], 0)}px ${num(p[pre + 'MR'], 0)}px ${num(p[pre + 'MB'], 0)}px ${num(p[pre + 'ML'], 0)}px`;

function style(p) {
  const a = (p.badgeOp != null ? p.badgeOp : 10) / 100;
  const bfs = num(p.badgeFontSize, 12);
  const bsize = p.textFluid === false ? `${bfs}px` : `clamp(${Math.round(bfs * 0.75)}px, ${(bfs * 0.26).toFixed(2)}cqw, ${bfs}px)`;
  return {
    display: p.badgeOn === false ? 'none' : 'inline-flex', alignItems: 'center', width: 'fit-content',
    padding: '6px 14px', borderRadius: `${p.badgeRadius}px`,
    fontFamily: p.badgeFontFamily, fontSize: bsize, fontWeight: p.badgeFontWeight, letterSpacing: `${p.badgeLetterSpacing}px`,
    background: hexA(p.badgeBg, a), border: `1px solid ${hexA(p.badgeBg, Math.min(1, a + 0.08))}`,
    backdropFilter: `blur(${p.badgeBlur}px)`, WebkitBackdropFilter: `blur(${p.badgeBlur}px)`,
    color: p.badgeColor, margin: m4(p, 'badge')
  };
}

function cssFor(p, sel) {
  const s = style(p);
  return `${sel}{display:${s.display};align-items:center;width:fit-content;padding:6px 14px;border-radius:${s.borderRadius};font-family:${s.fontFamily};font-size:${s.fontSize};font-weight:${s.fontWeight};letter-spacing:${s.letterSpacing};background:${s.background};border:${s.border};backdrop-filter:blur(${p.badgeBlur}px);-webkit-backdrop-filter:blur(${p.badgeBlur}px);color:${s.color};margin:${s.margin}}`;
}

const GlBadge = { hexA, style, cssFor };

OK.core_badge = Object.assign(OK.core_badge || {}, { GlBadge: GlBadge });
})(window.OKC = window.OKC || {});
