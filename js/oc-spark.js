(function (OK) {
'use strict';
/* ============================================================
 * oc-spark.js —— 点击礼花特效 + 返回顶部（自 glcss 系统层移植，VI 色定制 2026-12-25）
 * 礼花：core/spark.js ①段同款算法（RANGE22/N10/FLY200/DIE200/LEN6），光棒颜色=var(--brand) VI 色；
 * 返回顶部：滚动超 240px 浮现，VI 色底，平滑回顶；reduced-motion 双守卫。
 * ============================================================ */
var G = { RANGE: 22, N: 10, FLY: 200, DIE: 200, LEN: 6, STAGE_ID: 'gl-spark-stage', STYLE_ID: 'gl-spark-style' };

function reduce() { return !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); }

function injectStyle() {
  if (document.getElementById(G.STYLE_ID)) return;
  var st = document.createElement('style');
  st.id = G.STYLE_ID;
  st.textContent =
    '#' + G.STAGE_ID + '{position:fixed;inset:0;pointer-events:none;z-index:2147483647}' +
    '.gl-spark{position:absolute;left:0;top:0}' +
    '.gl-spark__bar{position:absolute;left:0;top:-0.5px;height:1.5px;background:var(--brand);transform-origin:left center}';
  document.head.appendChild(st);
}
function ensureStage() {
  injectStyle();
  var s = document.getElementById(G.STAGE_ID);
  if (!s) { s = document.createElement('div'); s.id = G.STAGE_ID; document.body.appendChild(s); }
  return s;
}
function fire(x, y, color) {
  if (reduce()) return;
  var host = ensureStage(); if (!host) return;
  var g = document.createElement('div');
  g.className = 'gl-spark';
  g.style.transform = 'translate(' + x + 'px,' + y + 'px)';
  var bars = [];
  for (var i = 0; i < G.N; i++) {
    var b = document.createElement('div');
    b.className = 'gl-spark__bar';
    if (color) b.style.background = color;
    g.appendChild(b);
    bars.push({ el: b, a: (i / G.N) * Math.PI * 2 });
  }
  host.appendChild(g);
  var t0 = performance.now();
  requestAnimationFrame(function frame(now) {
    var t = now - t0;
    if (t >= G.FLY + G.DIE) { g.remove(); return; }
    var len = G.LEN, o = 1, r;
    if (t < G.FLY) { r = (t / G.FLY) * G.RANGE; }
    else { var k = (t - G.FLY) / G.DIE; len = G.LEN * (1 - k); o = 1 - k; r = G.RANGE; }
    for (var q = 0; q < bars.length; q++) {
      var p = bars[q];
      p.el.style.width = len + 'px';
      p.el.style.opacity = o;
      p.el.style.transform = 'rotate(' + p.a + 'rad) translateX(' + (r - len) + 'px)';
    }
    requestAnimationFrame(frame);
  });
}

var bound = false;
function onClick(e) { fire(e.clientX, e.clientY); }
function enable() {
  if (bound || reduce()) return;
  ensureStage();
  window.addEventListener('click', onClick);
  bound = true;
}
function disable() { if (!bound) return; window.removeEventListener('click', onClick); bound = false; }

/* —— 返回顶部（VI 色） —— */
function mountTotop() {
  if (document.querySelector('.oc-totop')) return;
  var btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'oc-totop';
  btn.setAttribute('aria-label', '返回顶部');
  btn.title = '返回顶部';
  btn.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M5 12l7-7 7 7"/></svg>';
  document.body.appendChild(btn);
  btn.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: reduce() ? 'auto' : 'smooth' }); });
  var onScroll = function () { btn.classList.toggle('is-visible', window.scrollY > 240); };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
}

function boot() { enable(); mountTotop(); }
document.readyState !== 'loading' ? boot() : document.addEventListener('DOMContentLoaded', boot);

OK.spark = Object.assign(OK.spark || {}, { fire: fire, enable: enable, disable: disable });
})(window.OKC = window.OKC || {});
