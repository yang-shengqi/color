(function (OK) {
'use strict';
/* ============================================================
 * color/link.js —— 页面 ⇄ 控制台 全局联动桥（唯一真源通道）
 * 主色：任何入口（色卡/图片/输入/随机/控制台取色/色相旋转）→ setPrimary → renderPage
 *       → syncEngine：引擎 hex/rule/lib/fam 同步 + 辅色池重建 + 控制台控件显示刷新（双向）。
 * 辅色：gradPool 唯一派生函数（配色派生 → 色库吸附 → 色系吸附 → 辅色插队 → 去重）。
 * 控制台比页面只多：角度/动画/色相/明度/饱和度/模糊 —— 全部作用在主色+辅色上：
 *   色相=全页增量旋转(cl:huedelta)；明度/饱和度=辅色行着色(cl:retint)；角度/动画/模糊=画布层。
 * 控制台的下拉绑定的是色彩页里的页签：配色⇄规则页签、色库⇄色库胶囊、色系⇄色系页签。
 * 系统层（console.js/controls/facets）零改动；本文件是页面层唯一联动入口。
 * ============================================================ */
const { hexToOklch, oklchHex } = OK.math;

let ctx = null;   // { state, setPrimary, renderPage, saveState, getBrowse, gradPool, resetHueTracker, renderRules, renderHarmony, fixHarmony, syncLibTabs, $ }

function initBridge(bridge) { ctx = bridge; bind(); }

/* 引擎实例（color.js 装配后挂 window.__mvConsole） */
const engine = () => (typeof window !== 'undefined' ? window.__mvConsole : null);

/* 拖拽状态：input 事件记下正在拖的控件 key，change/pointerup 释放。
 * 拖拽期间冻结「控件回写 + 整格重建」（销毁正在拖的元素=滑杆锁死），松手后统一补一次重建 */
let dragKey = null;
let pendingRebuild = false;
function watchDrag(app) {
  if (!app || app.__dragWatched) return;
  app.__dragWatched = true;
  app.root.addEventListener('input', (e) => { const cell = e.target.closest && e.target.closest('.gl-cell'); if (cell && cell.dataset.key) dragKey = cell.dataset.key; }, true);
  const release = () => {
    const k = dragKey; dragKey = null;
    if (pendingRebuild && app.rebuild) { pendingRebuild = false; app.rebuild(); }
    else if (k) { syncEngine(); }   // 松手后把冻结期间的显示补齐
  };
  app.root.addEventListener('change', release, true);
  app.root.addEventListener('pointerup', release, true);
}

/* 页面 → 控制台：状态同步 + 控件显示刷新 + 辅色池重建 */
function syncEngine() {
  const app = engine();
  if (!app || !ctx) return;
  watchDrag(app);
  const { state, getBrowse, gradPool } = ctx;
  app.state.hex = state.hex;
  app.state.rule = state.rule;
  app.state.lib = state.lib || '';
  app.state.fam = getBrowse() ? getBrowse().getState().fam : 'all';
  const pool = gradPool(state.hex, state.rule, state.lib, app.state.fam);
  const poolChanged = app.state.colors.join(',') !== pool.join(',');
  app.state.colors = pool;
  app.state.colorsCount = Math.max(2, Math.min(4, pool.length));
  /* 拖拽期间：跳过对被拖控件的回写（避免抢拖拽）与整格重建，只更新状态；松手后统一补 */
  if (app.syncKeys) ['hex', 'rule', 'lib', 'fam'].forEach((k) => { if (k !== dragKey) app.syncKeys([k]); });
  if (poolChanged && !dragKey && app.rebuild) app.rebuild();
  else if (poolChanged && dragKey) pendingRebuild = true;
  else if (app.syncKeys && !dragKey) app.syncKeys(['colors']);
  app.render();
}

function bind() {
  /* 控制台主色取色器 → 页面全链 */
  window.addEventListener('cl:primary', (e) => {
    if (e.detail && /^#[0-9a-fA-F]{6}$/.test(e.detail)) ctx.setPrimary(e.detail);
  });
  /* 控制台配色下拉 ⇄ 页面规则页签 */
  window.addEventListener('cl:rule', (e) => {
    ctx.state.rule = e.detail;
    ctx.renderRules(ctx.$('clRules'), ctx.state.rule);
    if (ctx.reinitTabs) ctx.reinitTabs(ctx.$('clRules'));   // innerHTML 重建后重跑滑动药丸
    ctx.renderHarmony(ctx.$('clHarm'), ctx.state.hex, ctx.state.rule, ctx.state.lib, ctx.fixHarmony);
    ctx.saveState(); ctx.renderPage(); syncEngine();
  });
  /* 控制台色库下拉 ⇄ 页面色库胶囊 */
  window.addEventListener('cl:lib', (e) => {
    ctx.state.lib = e.detail || null;
    ctx.syncLibTabs();
    const b = ctx.getBrowse(); if (b) b.setLib(ctx.state.lib || 'all');
    ctx.renderHarmony(ctx.$('clHarm'), ctx.state.hex, ctx.state.rule, ctx.state.lib, ctx.fixHarmony);
    ctx.saveState(); ctx.renderPage(); syncEngine();
  });
  /* 控制台色系下拉 ⇄ 页面色系页签 */
  window.addEventListener('cl:fam', (e) => { const b = ctx.getBrowse(); if (b) b.setFam(e.detail || 'all'); });
  /* 随机（控制台头部/页面按钮同源） */
  window.addEventListener('cl:random', () => { const b = ctx.getBrowse(); if (b) b.random(); });
  /* 色相 = 全页增量旋转：旋转主色 → setPrimary 全链，滑杆归零 */
  window.addEventListener('cl:huedelta', (e) => {
    const d = e.detail || 0;
    if (!d) return;
    const [L, C, H] = hexToOklch(ctx.state.hex);
    ctx.setPrimary(oklchHex(L, C, ((H + d) % 360 + 360) % 360));
    const app = engine(); if (app) app.state.hue = 0;
  });
  /* 明度/饱和度拖动 → 重建辅色色块行（colorArray 无 sync） */
  /* 明度/饱和度拖动 → 重建辅色色块行（colorArray 无 sync）。
   * 拖拽期间只放行画布渲染，重建延迟到松手（否则销毁正在拖的元素=滑杆锁死） */
  window.addEventListener('cl:retint', () => {
    const app = engine();
    if (!app) return;
    if (dragKey) { pendingRebuild = true; return; }
    if (app.rebuild) app.rebuild();
  });
}

OK.link = Object.assign(OK.link || {}, { initBridge: initBridge, syncEngine: syncEngine });
})(window.OKC = window.OKC || {});
