(function (OK) {
'use strict';
/* ============================================================
 * color.js —— 色彩引擎页装配器（薄壳）
 * 职责：按序初始化各模块，每个模块 try/catch 隔离 —— 崩一个 js，全局只是少一个功能。
 * 逻辑分布：
 *   state.js        页面状态真源（state/setPrimary/render/saveState）
 *   link.js         页面 ⇄ 控制台全局联动桥（唯一联动入口）
 *   canvas.js       主视觉画布 + mvModule（控制台模块契约）
 *   mvconsole.js    控制台装配 + 全局重置
 *   browse-panel.js 规则/色库/色系页签 + 色卡区 + 随机
 *   pickers.js      图片取色 / 手动输入
 *   ladder/harmony/wcag/sync/upload/preview/export… 各功能自持
 * ============================================================ */
const { showEmpty } = OK.analysis;
const { render: renderHarmony, renderRules } = OK.harm;
const { gradPool, resetHueTracker } = OK.canvasEngine;
const { initBridge } = OK.link;
const { state, saveState, setPrimary, render, $ } = OK.engine;
const { initConsole } = OK.mvconsole;
const { initBrowsePanel, syncLibTabs } = OK.browsePanel;
const { init: initTabs } = OK.tabs;
const { initPickers } = OK.pickers;
const { initGridDemo } = OK.gridDemo;
const { initGradDemo } = OK.gradDemo;
const { initPlaidDemo } = OK.plaidDemo;
const { initHarmonyVor } = OK.harmonyVor;
const { initWcagPanel } = OK.wcagPanel;
/* side-effect: ../../system/canvas-toolbar.js */

/* 模块隔离器：单个模块崩溃 → toast 提示，不影响其它功能 */
function safe(name, fn) { try { fn(); } catch (e) { if (window.console && console.error) console.error('[color:' + name + ']', e); } }

safe('console', initConsole);
safe('browse', initBrowsePanel);
safe('pickers', initPickers);
safe('grid', () => initGridDemo(setPrimary));
safe('grad-demo', initGradDemo);
safe('plaid-demo', initPlaidDemo);
safe('harmony-vor', initHarmonyVor);
safe('wcag-panel', () => initWcagPanel(setPrimary));
safe('showEmpty', () => showEmpty({ onUse: (hex) => setPrimary(hex), getLib: () => state.lib }));
safe('bridge', () => initBridge({
  state, setPrimary, renderPage: render, saveState,
  getBrowse: () => window.__colorCtx ? window.__colorCtx.browseApi : null,
  gradPool, resetHueTracker,
  renderRules, renderHarmony, fixHarmony: (fixed) => setPrimary(fixed), syncLibTabs, $,
  reinitTabs: (el) => initTabs(el),
}));
safe('boot', () => { render(); });

OK.colorBoot = Object.assign(OK.colorBoot || {}, {  });
})(window.OKC = window.OKC || {});
