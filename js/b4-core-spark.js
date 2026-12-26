(function (OK) {
'use strict';
/* glcss · core/spark.js —— 点击礼花引擎（系统层唯一真源）
 * 提供两套，互不混淆：
 *   ① 整站点击效果（站点级、与组件无关，用户定制）：fire(x,y)/enable/disable —— 页面任意点击冒光棒；
 *      由 ui/click-spark.js 在 main.js boot 时 enable，全局监听 window。可用 gl:spark 事件外部开关。
 *   ② 按钮点击 burst（组件级、进导出）：PALETTE + buttonCode() —— 仅作用组件按钮。
 *      消费方 core/button.js（CLICK_PALETTE / clickJs）。
 * 预览=导出共用同一批常量/字符串，杜绝两套实现漂移。
 */
const { GlTokens } = OK.core_tokens;
const { hexA } = GlTokens;

// —— ① 整站点击效果常量（忠实老站：RANGE/FLY/DIE/LEN/N）——
const G = {
  RANGE: 22, N: 10, FLY: 200, DIE: 200, LEN: 6,
  STYLE_ID: 'gl-spark-style', STAGE_ID: 'gl-spark-stage',
  COLOR_DEFAULT: 'var(--brand-spark, #10B981)'
};

function reduce() {
  return !!(typeof window !== 'undefined' && window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
}

function injectStyle() {
  if (typeof document === 'undefined' || document.getElementById(G.STYLE_ID)) return;
  const st = document.createElement('style');
  st.id = G.STYLE_ID;
  st.textContent =
    '#' + G.STAGE_ID + '{position:fixed;inset:0;pointer-events:none;z-index:2147483647}' +
    '.gl-spark{position:absolute;left:0;top:0}' +
    '.gl-spark__bar{position:absolute;left:0;top:-0.5px;height:1.5px;background:' + G.COLOR_DEFAULT + ';transform-origin:left center}';
  document.head.appendChild(st);
}
function ensureStage() {
  if (typeof document === 'undefined') return null;
  injectStyle();
  let s = document.getElementById(G.STAGE_ID);
  if (!s) { s = document.createElement('div'); s.id = G.STAGE_ID; document.body.appendChild(s); }
  return s;
}
function fire(x, y, color) {
  if (reduce()) return;
  const host = ensureStage(); if (!host) return;
  const g = document.createElement('div');
  g.className = 'gl-spark';
  g.style.transform = 'translate(' + x + 'px,' + y + 'px)';
  const bars = [];
  for (let i = 0; i < G.N; i++) {
    const b = document.createElement('div');
    b.className = 'gl-spark__bar';
    if (color) b.style.background = color;
    g.appendChild(b);
    bars.push({ el: b, a: (i / G.N) * Math.PI * 2 });
  }
  host.appendChild(g);
  const t0 = performance.now();
  requestAnimationFrame(function frame(now) {
    const t = now - t0;
    if (t >= G.FLY + G.DIE) { g.remove(); return; }
    let len = G.LEN, o = 1, r;
    if (t < G.FLY) { r = (t / G.FLY) * G.RANGE; }
    else { const k = (t - G.FLY) / G.DIE; len = G.LEN * (1 - k); o = 1 - k; r = G.RANGE; }
    for (const p of bars) {
      p.el.style.width = len + 'px';
      p.el.style.opacity = o;
      p.el.style.transform = 'rotate(' + p.a + 'rad) translateX(' + (r - len) + 'px)';
    }
    requestAnimationFrame(frame);
  });
}

let bound = false;
const onClick = (e) => fire(e.clientX, e.clientY);
function enable() {
  if (bound || reduce() || typeof window === 'undefined') return;
  ensureStage();
  window.addEventListener('click', onClick);
  bound = true;
}
function disable() {
  if (!bound || typeof window === 'undefined') return;
  window.removeEventListener('click', onClick);
  bound = false;
}
// 外部开关：整站点击效果可通过 gl:spark 事件控制（解耦，不反向依赖调用方）
if (typeof window !== 'undefined') {
  window.addEventListener('gl:spark', (e) => {
    if (e && e.detail && e.detail.on === false) disable();
    else enable();
  });
}

// —— ② 按钮点击 burst（组件级）——
const PALETTE = ['#26ccff', '#a25afd', '#ff5e7b', '#88ff5a', '#fcff42', '#ffa62d', '#ff36ff', '#4ade80', '#ff6b6b', '#feca57', '#5f27cd', '#00d2d3'];
function buttonCode() {
  return "(function(){" +
    "function cols(b){try{var a=JSON.parse(b.getAttribute('data-pcolors')||'[]');return a&&a.length?a:['#edccff'];}catch(e){return ['#edccff'];}}" +
    "document.addEventListener('click',function(ev){" +
    "var b=ev.target.closest('.gl-content__btn');if(!b)return;" +
    "var r=b.getAttribute('data-click');if(r!=='ripple'&&r!=='particle'&&r!=='spark'&&r!=='bubble')return;" +
    "var rect=b.getBoundingClientRect();var x=ev.clientX-rect.left,y=ev.clientY-rect.top;" +
    "var cs=cols(b);" +
    "if(r==='ripple'){var d=Math.max(rect.width,rect.height)*2;var s=document.createElement('span');s.style.cssText='position:absolute;left:'+(x-d/2)+'px;top:'+(y-d/2)+'px;width:'+d+'px;height:'+d+'px;border-radius:50%;pointer-events:none;background:'+cs[0]+';opacity:.5';b.appendChild(s);s.animate([{transform:'scale(0)',opacity:.5},{transform:'scale(1)',opacity:0}],{duration:600,easing:'ease-out'}).onfinish=function(){s.remove();};return;}" +
    "var sp=(Number(b.getAttribute('data-spread'))||120);" +
    "var n=r==='spark'?24:(r==='bubble'?14:10);" +
    "for(var i=0;i<n;i++){var p=document.createElement('span');var ang=Math.random()*6.283,dist=sp*0.3+Math.random()*sp;var c=cs[i%cs.length];var sz=r==='spark'?(4+Math.random()*4):(r==='bubble'?(6+Math.random()*8):6);" +
    "var st='position:absolute;left:'+x+'px;top:'+y+'px;width:'+sz+'px;height:'+sz+'px;pointer-events:none;';" +
    "if(r==='spark'){st+='background:'+c+';border-radius:1px;height:'+(sz*(0.6+Math.random()))+'px';}" +
    "else if(r==='bubble'){st+='border:1.5px solid '+c+';border-radius:50%;background:rgba(255,255,255,.08)';}" +
    "else{st+='background:'+c+';border-radius:50%';}" +
    "p.style.cssText=st;b.appendChild(p);" +
    "var dx,dy;if(r==='bubble'){dx=(Math.random()-0.5)*sp*0.6;dy=-(sp*0.6+Math.random()*sp);}else{dx=Math.cos(ang)*dist;dy=Math.sin(ang)*dist-(r==='spark'?sp*0.3:0);}" +
    "p.animate([{transform:'translate(0,0) rotate(0deg)',opacity:1},{transform:'translate('+dx+'px,'+dy+'px) rotate('+(Math.random()*720-360)+'deg)',opacity:0}],{duration:700+Math.random()*400,easing:'cubic-bezier(.2,.7,.3,1)'}).onfinish=(function(el){return function(){el.remove();};})(p);}" +
    "},true);" +
    "})();";
}

const GlSpark = {
  PALETTE, BTN_TYPES: ['spark', 'particle', 'bubble', 'ripple'],
  reduce, injectStyle, ensureStage, fire, enable, disable, buttonCode, hexA
};

OK.core_spark = Object.assign(OK.core_spark || {}, { GlSpark: GlSpark });
})(window.OKC = window.OKC || {});
