(function (OK) {
'use strict';
/* ============================================================
 * color/mvconsole.js —— 主视觉控制台装配（GlConsole 引擎 + 全局重置）
 * 引擎自管页签/控件/导出；onState 把引擎态回灌 state.pv 持久化。
 * 只依赖 state.js 与 canvas.js，不碰页面页签（那些在 tabs-wiring / link）。
 * ============================================================ */
const { GlConsole } = OK.GlConsoleNs;
const { mvModule, pvDefaults, resetHueTracker } = OK.canvasEngine;
const { toast } = OK.toastNs;
const { state, saveState, setPrimary, VI_HEX } = OK.engine;

function initConsole() {
  try {
    mvModule.state = Object.assign(pvDefaults(state.hex), state.pv);
    mvModule.state.hue = 0;   // 色相是增量旋转（用完归零），存档残留的 hue 一律作废，否则画布整体偏色
    /* 空文案兜底：旧存档/误清空导致的空字符串会覆盖默认文案，使导出内容层变空壳 */
    const dft = pvDefaults(state.hex);
    Object.keys(dft).forEach((k) => { if (typeof dft[k] === 'string' && dft[k] && mvModule.state[k] === '') mvModule.state[k] = dft[k]; });
    const mvApp = GlConsole.create(mvModule, document.querySelector('.gl-main'), {
      onState: (st) => { state.pv = st; saveState(); },
    });
    window.__mvConsole = mvApp;   // 调试台 + link.js 晚绑定
  } catch (e) { toast('主视觉控制台加载失败：' + (e && e.message)); }

  /* 全局重置：恢复 mvModule 全部默认值（主色回品牌 VI），hue 归零，页面同步。
   * 捕获阶段独占处理并 stopPropagation：引擎自带 _reset（冒泡）会把当前页签恢复成
   * 构造时的旧默认值，与全局重置打架（重置后主色被覆写回旧色的根因） */
  window.addEventListener('click', (e) => {
    if (!e.target.closest('[data-act="reset"]') || !window.__mvConsole) return;
    e.stopPropagation();
    const app = window.__mvConsole;
    const d = pvDefaults(VI_HEX);
    const b = window.__colorCtx && window.__colorCtx.browseApi;
    d.rule = state.rule; d.lib = state.lib; d.fam = b ? b.getState().fam : 'all';
    Object.assign(app.state, d);
    if (app.defaults) Object.assign(app.defaults, d);   // 同步引擎"重置基准"，杜绝旧默认值回灌
    resetHueTracker();
    if (app.rebuildTabs) app.rebuildTabs();
    if (app.rebuild) app.rebuild();
    app.render();
    state.pv = app.state; saveState();
    setPrimary(VI_HEX);   // 主色回 VI：走唯一入口，色卡/画布/辅色池/导出全链同帧刷新
  }, true);
}

OK.mvconsole = Object.assign(OK.mvconsole || {}, { initConsole: initConsole });
})(window.OKC = window.OKC || {});
