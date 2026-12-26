(function (OK) {
'use strict';
/* ============================================================
 * glcss · core/button.js —— 按钮（系统层：只给结构与逻辑，零默认数值）
 * 模型：组件在各自 js 里写 state.buttons = [按钮1, 按钮2, …]（数量无上限，控制台不显示数量）。
 *   每个按钮 = 独立的一套盒子配置：{ text, w, h, radius, padT/R/B/L, mt/mr/mb/ml, bg, color, borderWidth, borderColor, opacity, blur }。
 *   文字样式（字体/字号/字重/字边距/字外边距）复用「文字模块」——由调用方把文字模块的字体值传进来（font 参数），按钮只引用不重复造。
 * 悬停/点击：走 core/spark.js（burst）+ 本文件 CSS。
 * ============================================================ */
const { GlTokens } = OK.core_tokens;
const { GlSpark } = OK.core_spark;

const { hexA, num } = GlTokens;

const HOVER_TYPES = [
  { v: 'brighten', t: '提亮' }, { v: 'color', t: '变色' }, { v: 'shrink', t: '缩小' },
  { v: 'shine', t: '流光' }, { v: 'lift', t: '上浮' }, { v: 'jitter', t: '抖动' }
];
const HOVER_DIR_ANGLE = { left: 90, right: 270, top: 180, bottom: 0 };
const CLICK_TYPES = [
  { v: 'shrink', t: '缩小' }, { v: 'bounce', t: '回弹' }, { v: 'shine', t: '流光' },
  { v: 'spark', t: '礼花' }, { v: 'particle', t: '粒子' }, { v: 'bubble', t: '气泡' }, { v: 'ripple', t: '涟漪' }
];

// 单个按钮的盒子样式（item=该按钮配置，font=文字模块的字体值，state=共享的悬停/点击值）
function buttonStyle(item, font, _state) {
  const it = item || {};
  const f = font || {};
  const bw = num(it.borderWidth, 0);
  const fs = num(f.size, 14);
  const fluid = f.fluid !== false;   // 卡片（transform scale 等比）传 false → 固定 px；hero 未设 → fluid
  const pad = fluid
    ? `${(num(it.padT, 9) / fs).toFixed(3)}em ${(num(it.padR, 17) / fs).toFixed(3)}em ${(num(it.padB, 9) / fs).toFixed(3)}em ${(num(it.padL, 17) / fs).toFixed(3)}em`
    : `${num(it.padT, 9)}px ${num(it.padR, 17)}px ${num(it.padB, 9)}px ${num(it.padL, 17)}px`;
  const fsize = fluid ? `clamp(${Math.round(fs * 0.8)}px, ${(fs * 0.32).toFixed(2)}cqw, ${fs}px)` : `${fs}px`;
  const op = it.opacity != null ? num(it.opacity, 100) / 100 : 1;
  const st = {
    display: 'inline-flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center', lineHeight: '1',
    width: it.w ? num(it.w, 0) + 'px' : 'auto',
    height: it.h ? num(it.h, 0) + 'px' : 'auto',
    padding: pad,
    margin: `${num(it.mt, 0)}px ${num(it.mr, 0)}px ${num(it.mb, 0)}px ${num(it.ml, 0)}px`,
    borderRadius: num(it.radius, 10) + 'px',
    background: it.bg, color: it.color,
    border: bw > 0 ? `${bw}px solid ${it.borderColor || 'transparent'}` : '0 none',
    opacity: String(op),
    fontFamily: f.family, fontSize: fsize, fontWeight: num(f.weight, 600),
    letterSpacing: num(f.letterSpacing, 0) + 'px',
    textDecoration: 'none', cursor: 'pointer', whiteSpace: 'nowrap', boxSizing: 'border-box',
    transition: 'transform .2s ease, box-shadow .2s ease, filter .2s ease, background .2s ease, color .2s ease'
  };
  const bl = num(it.blur, 0);
  if (bl > 0) { st.backdropFilter = `blur(${bl}px)`; st.WebkitBackdropFilter = `blur(${bl}px)`; }
  return st;
}
// try 链接（可选，母版 .c3d-try 风格）
function tryStyle(tryCfg, font) {
  const t = tryCfg || {}; const f = font || {}; const fs = num(f.size, 14);
  const fsize = f.fluid === false ? `${fs}px` : `clamp(${Math.round(fs * 0.8)}px, ${(fs * 0.32).toFixed(2)}cqw, ${fs}px)`;
  return {
    display: 'inline-flex', alignItems: 'center', gap: '6px', whiteSpace: 'nowrap',
    fontSize: fsize, color: t.color || 'inherit', textDecoration: 'none', cursor: 'pointer',
    transition: 'gap .25s ease, color .25s ease'
  };
}

function styleToCss(o) { return Object.entries(o).map(([k, v]) => `${k.replace(/([A-Z])/g, '-$1').toLowerCase()}:${v}`).join(';'); }
function cssFor(item, font, state, sel) { return `${sel}{${styleToCss(buttonStyle(item, font, state))}}`; }
function tryCssFor(tryCfg, font, sel) { const s = tryStyle(tryCfg, font); return `${sel}{${styleToCss(s)}}${sel}:hover{gap:11px;color:${(tryCfg && tryCfg.hoverColor) || 'inherit'}}`; }

function hoverCss(p, sel) {
  sel = sel || '.gl-content__btn';
  let c = '';
  if (p.btnHoverOn !== false) {
    const t = p.btnHoverType || 'shrink';   /* 全站默认：悬停=缩小 */
    const N = (v, d) => { const n = Number(v); return isFinite(n) ? n : d; };
    if (t === 'brighten') c += `${sel}:hover{filter:brightness(${1 + N(p.btnHoverBright, 15) / 100})}`;
    else if (t === 'color') {
      const ang = HOVER_DIR_ANGLE[p.btnHoverDir] != null ? HOVER_DIR_ANGLE[p.btnHoverDir] : 90;
      c += `${sel}{background-image:linear-gradient(${ang}deg,${p.btnHoverBg || 'transparent'} 50%,transparent 50%)!important;background-size:200% 200%!important;background-position:100% 100%!important;transition:background-position .4s ease}`;
      c += `${sel}:hover{background-position:0 0!important;color:${p.btnHoverColor || 'inherit'}!important}`;
    } else if (t === 'shrink') c += `${sel}:hover{transform:scale(${N(p.btnHoverScale, 92) / 100})}`;
    else if (t === 'shine') {
      c += `@keyframes glBtnShine{0%{background-position:120% 0}100%{background-position:-120% 0}}`;
      c += `${sel}:hover{background-image:linear-gradient(45deg,transparent 40%,${p.btnHoverShineColor || 'transparent'} 50%,transparent 60%)!important;background-size:250% 100%!important;background-position:120% 0;animation:glBtnShine ${N(p.btnHoverShineDur, 0.8)}s linear infinite}`;
    } else if (t === 'lift') {
      const lift = N(p.btnHoverLift, 4), sh = N(p.btnHoverShadow, 18);
      c += `${sel}:hover{transform:translateY(-${lift}px);box-shadow:0 ${lift + 4}px ${sh}px rgba(0,0,0,.35)}`;
    } else if (t === 'jitter') {
      const a = N(p.btnHoverJitter, 3);
      c += `@keyframes glBtnShake{0%,100%{transform:translateX(0)}20%{transform:translateX(-${a}px)}40%{transform:translateX(${a}px)}60%{transform:translateX(-${a}px)}80%{transform:translateX(${a}px)}}`;
      c += `${sel}:hover{animation:glBtnShake .4s ease}`;
    }
  }
  if (p.btnActiveOn !== false) c += `${sel}:active{transform:translateY(0) scale(.97)}`;
  return c;
}
function clickCss(p, sel) {
  sel = sel || '.gl-content__btn';
  if (p.btnActiveOn === false) return '';
  const t = p.btnClickType || 'shrink';
  const N = (v, d) => { const n = Number(v); return isFinite(n) ? n : d; };
  if (t === 'shrink') return `${sel}:active{transform:scale(${N(p.btnClickShrink, 90) / 100})}`;
  if (t === 'bounce') return `${sel}{transition:transform .35s cubic-bezier(.34,1.56,.64,1)}${sel}:active{transform:scale(${N(p.btnClickShrink, 86) / 100})}`;
  if (t === 'shine') return `@keyframes glBtnClickShine{0%{background-position:120% 0}100%{background-position:-120% 0}}${sel}:active{background-image:linear-gradient(45deg,transparent 40%,${p.btnClickColor || 'transparent'} 50%,transparent 60%)!important;background-size:250% 100%!important;background-position:120% 0;animation:glBtnClickShine ${N(p.btnClickShineDur, 0.6)}s linear}`;
  if (t === 'particle' || t === 'spark' || t === 'bubble' || t === 'ripple') return `${sel}{position:relative}`;
  return '';
}
const CLICK_PALETTE = GlSpark.PALETTE;
function clickJs() { return GlSpark.buttonCode(); }

const GlButton = { HOVER_TYPES, CLICK_TYPES, CLICK_PALETTE, hexA, buttonStyle, tryStyle, cssFor, tryCssFor, hoverCss, clickCss, clickJs };

OK.core_button = Object.assign(OK.core_button || {}, { GlButton: GlButton });
})(window.OKC = window.OKC || {});
