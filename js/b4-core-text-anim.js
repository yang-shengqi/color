(function (OK) {
'use strict';
/* glcss · core/text-anim.js —— 标题动画（多类型预设；逐字/逐词粒度；各类型带核心参数）
 * 纯 CSS keyframes + 逐单元/整块，零依赖，导出=预览。粒子/悬停翻转等另议。
 * 类型：扫描点亮/淡入/模糊渐显/遮罩擦除/流光文字/文字抖动/浮动文字/弹性波动/打字机（均 CSS）
 */

const TYPES = [
  { v: 'scan', t: '扫描点亮（CSS）' },
  { v: 'fade', t: '淡入显现（CSS）' },
  { v: 'blur', t: '模糊渐显（CSS）' },
  { v: 'reveal', t: '遮罩擦除（CSS）' },
  { v: 'shine', t: '流光文字（CSS）' },
  { v: 'chalk', t: '文字抖动（CSS）' },
  { v: 'float', t: '浮动文字（CSS）' },
  { v: 'liquid', t: '弹性波动（CSS）' },
  { v: 'type', t: '打字机（CSS）' }
];

const GRAN = [{ v: 'char', t: '逐字' }, { v: 'word', t: '逐词' }];

const DIRS = [
  { v: 'left', t: '从左擦入' }, { v: 'right', t: '从右擦入' },
  { v: 'top', t: '从上擦入' }, { v: 'bottom', t: '从下擦入' }
];

// 逐单元类型（支持粒度 + 逐字间隔）
const PER_UNIT = ['scan', 'fade', 'blur', 'reveal', 'chalk', 'float', 'liquid'];

const KEYFRAMES =
  '@keyframes glTitleScan{0%{opacity:0}5%{opacity:1;text-shadow:0 0 8px currentColor;transform:scale(1.08) translateY(-2px)}22%{opacity:.25}100%{opacity:0}}' +
  '@keyframes glTitleIn{0%{opacity:0;transform:translateY(.4em) scale(1.06);filter:blur(6px)}55%{opacity:1;text-shadow:0 0 10px currentColor}100%{opacity:1;transform:none;filter:blur(0);text-shadow:none}}' +
  '@keyframes glFadeIn{from{opacity:0}to{opacity:1}}' +
  '@keyframes glBlurIn{from{opacity:0;filter:blur(var(--tb,12px))}to{opacity:1;filter:blur(0)}}' +
  '@keyframes glReveal{from{clip-path:inset(var(--ri,0 100% 0 0))}to{clip-path:inset(0 0 0 0)}}' +
  '@keyframes glTypeW{to{width:100%}}' +
  '@keyframes glCaret{0%,100%{border-color:currentColor}50%{border-color:transparent}}' +
  '@keyframes glCaretHide{to{border-color:transparent}}' +
  '@keyframes glShine{0%{background-position:120% 0}100%{background-position:-120% 0}}' +
  '@keyframes glJitter{0%,50%,100%{transform:rotate(0deg) scale(1)}25%{transform:rotate(var(--ja,4deg)) scale(.98)}75%{transform:rotate(calc(-1 * var(--ja,4deg))) scale(1.02)}}' +
  '@keyframes glFloat{0%,100%{transform:translateY(0)}50%{transform:translateY(var(--fh,-10px))}}' +
  '@keyframes glLiquid{0%{transform:scale(1);text-shadow:0 0 0 currentColor}100%{transform:scale(1.18);text-shadow:0 0 var(--lg,12px) currentColor}}';

const BASE = '.gl-title__ch{display:inline-block;will-change:transform,opacity,filter}' +
  '.gl-title__shine{position:relative;display:inline-block}' +
  '.gl-title__shine::before{content:attr(data-text);position:absolute;left:0;top:0;white-space:inherit;pointer-events:none;background:linear-gradient(100deg,transparent calc(50% - var(--sh-size,14%)),var(--sh-hl,#0b0b14) 50%,transparent calc(50% + var(--sh-size,14%)));background-size:250% 100%;background-position:120% 0;-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;filter:blur(var(--sh-blur,0));animation:glShine var(--sh-dur,3s) linear infinite;will-change:background-position}';

const DIR_INSET = { left: '0 100% 0 0', right: '0 0 0 100%', top: '0 0 100% 0', bottom: '100% 0 0 0' };

function chars(text) { return Array.from(String(text == null ? '' : text)); }
function esc(c) { return c.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
function num(v, d) { const n = Number(v); return isFinite(n) ? n : d; }
function attr(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

// 按粒度切成单元；空格/空白不单独动画（保持排版）
function splitUnits(text, gran) {
  const s = String(text == null ? '' : text);
  const out = [];
  let idx = 0;
  if (gran === 'word') {
    s.split(/(\s+)/).forEach((t) => {
      if (t === '') return;
      if (/^\s+$/.test(t)) out.push({ t: t, anim: false });
      else out.push({ t: t, anim: true, i: idx++ });
    });
  } else {
    Array.from(s).forEach((c) => {
      if (c === ' ') out.push({ t: '\u00A0', anim: false });
      else out.push({ t: c, anim: true, i: idx++ });
    });
  }
  return out;
}

// 逐单元生成 span；animFor(i, delay) 返回 animation 值；extra 给每个 span 附加内联样式
function perUnit(raw, o, animFor, extra) {
  const st = Math.max(0, num(o.stagger, 0.05));
  const inner = splitUnits(raw, o.gran).map((u) => {
    if (!u.anim) return esc(u.t);
    const delay = (u.i * st).toFixed(3);
    return '<span class="gl-title__ch" style="display:inline-block;' + (extra || '') + 'animation:' + animFor(u.i, delay) + '">' + esc(u.t) + '</span>';
  }).join('');
  return '<span class="gl-title__wrap" style="display:inline-block">' + inner + '</span>';
}

function html(text, o) {
  const type = o.type || 'scan';
  const dur = Math.max(0.1, num(o.dur, 2.5));
  const loop = !!o.loop;
  const raw = String(text == null ? '' : text);
  const e = esc(raw);
  const ease = 'cubic-bezier(.16,1,.3,1)';
  const it = loop ? 'infinite' : '1';

  switch (type) {
    case 'scan':
      return perUnit(raw, o, (i, d) => loop
        ? 'glTitleScan ' + dur + 's linear ' + d + 's infinite'
        : 'glTitleIn ' + dur + 's ' + ease + ' ' + d + 's forwards');
    case 'fade':
      return perUnit(raw, o, (i, d) => 'glFadeIn ' + dur + 's ' + ease + ' ' + d + 's ' + (loop ? 'infinite' : 'forwards'));
    case 'blur':
      return perUnit(raw, o, (i, d) => 'glBlurIn ' + dur + 's ' + ease + ' ' + d + 's ' + (loop ? 'infinite' : 'forwards'), '--tb:' + Math.max(0, num(o.blur, 12)) + 'px;');
    case 'reveal': {
      const ri = DIR_INSET[o.dir] || DIR_INSET.left;
      return perUnit(raw, o, (i, d) => 'glReveal ' + dur + 's ' + ease + ' ' + d + 's ' + (loop ? 'infinite' : 'forwards'), '--ri:' + ri + ';clip-path:inset(' + ri + ');');
    }
    case 'chalk':
      return perUnit(raw, o, (i, d) => 'glJitter ' + dur + 's ease-in-out ' + d + 's alternate ' + it, '--ja:' + Math.max(0, num(o.jitAngle, 4)) + 'deg;');
    case 'float':
      return perUnit(raw, o, (i, d) => 'glFloat ' + dur + 's ease-in-out ' + d + 's ' + it, '--fh:-' + Math.max(1, num(o.floHeight, 10)) + 'px;');
    case 'liquid':
      return perUnit(raw, o, (i, d) => 'glLiquid ' + dur + 's ease-in-out ' + d + 's alternate ' + it, '--lg:' + Math.max(0, num(o.glow, 12)) + 'px;');
    case 'shine': {
      const sz = Math.max(2, num(o.shineSize, 14));
      const sb = Math.max(0, num(o.shineBlur, 0));
      const hl = o.shineColor || '#0b0b14';
      return '<span class="gl-title__shine" data-text="' + attr(raw) + '" style="--sh-hl:' + hl + ';--sh-size:' + sz + '%;--sh-blur:' + sb + 'px;--sh-dur:' + dur + 's">' + e + '</span>';
    }
    case 'type': {
      const n = Math.max(1, chars(raw).length);
      const caret = Math.max(0.2, num(o.caret, 0.7));
      const anim = 'glTypeW ' + dur + 's steps(' + n + ',end) ' + (loop ? 'infinite' : 'forwards') +
        ',glCaret ' + caret + 's step-end infinite' +
        (loop ? '' : ',glCaretHide 0s linear ' + dur + 's forwards');
      return '<span class="gl-title__tw" style="display:inline-block;overflow:hidden;white-space:nowrap;vertical-align:bottom;border-right:.12em solid currentColor;width:0;animation:' + anim + '">' + e + '</span>';
    }
    default:
      return e;
  }
}

function apply(el, text, o) { el.innerHTML = html(text, o); }
function css() { return BASE + KEYFRAMES; }

const GlTextAnim = { TYPES, GRAN, DIRS, PER_UNIT, KEYFRAMES, BASE, html, apply, css };

OK.core_text_anim = Object.assign(OK.core_text_anim || {}, { GlTextAnim: GlTextAnim });
})(window.OKC = window.OKC || {});
