/* oklch-color · b4-bridge.js —— 引擎桥（须最后加载，b4-color 装配前生效）
 * 1) .oc-wrap 挂 gl-main 类（GlConsole 挂载点契约）
 * 2) OKC.state（迷你 pub-sub）升级为引擎门面：setBase → engine.setPrimary（唯一写入口），
 *    引擎渲染后经 --primary 变更通知旧 UI 订阅者（hero/aurora 等），双向无环。 */
(function (OK) {
  'use strict';
  var wrap = document.querySelector('.oc-wrap') || document.querySelector('main');
  if (wrap) wrap.classList.add('gl-main');
  var mini = OK.state, eng = OK.engine;
  var subs = [], last = '';
  /* 捕获旧 UI 已注册的订阅（原 onBase 数组不可见 → 用 --primary 观察驱动） */
  function notify(hex) { if (hex === last) return; last = hex; subs.forEach(function (fn) { try { fn({ hex: hex }); } catch (e) { console.error('[b4-bridge]', e); } }); }
  var origOn = mini.onBase, origSet = mini.setBase, origGet = mini.getBase;
  mini.getBase = function () { return { hex: eng.state.hex }; };
  mini.setBase = function (p) { if (p && p.hex && p.hex.toUpperCase() !== eng.state.hex) eng.setPrimary(p.hex.toUpperCase()); };
  mini.onBase = function (fn) { subs.push(fn); origOn(fn); };
  /* 引擎 → 旧 UI：--primary 变化广播（引擎 render 已写 --primary） */
  if (typeof MutationObserver === 'function') {
    var raf = 0;
    new MutationObserver(function () { if (raf) return; raf = requestAnimationFrame(function () { raf = 0; notify(getComputedStyle(document.documentElement).getPropertyValue('--primary').trim().toUpperCase()); }); })
      .observe(document.documentElement, { attributes: true, attributeFilter: ['style'] });
  }
  notify((document.documentElement.style.getPropertyValue('--primary') || eng.state.hex).trim().toUpperCase());
})(window.OKC = window.OKC || {});
