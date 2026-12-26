(function (OK) {
'use strict';
/* ============================================================
 * color/state.js —— 页面状态真源：state / saveState / setPrimary / render / fixHarmony
 * 主色唯一写入口 setPrimary（全站联动全走它）；辅色池派生唯一在 link.syncEngine → gradPool。
 * 不碰 DOM 装配、不碰控制台实例（引擎经 window.__mvConsole 晚绑定）。
 * ============================================================ */
const { pvDefaults } = OK.canvasEngine;
const { syncEngine } = OK.link;
const { syncInputs, syncRand, renderMetrics } = OK.sync;
const { renderLadders } = OK.lad;
const { render: renderHarmony } = OK.harm;

const $ = (id) => document.getElementById(id);
const SAVE_KEY = 'oklch.color.v1';
/* 品牌 VI 主色（全站唯一真源 = tokens --brand-spark / logo 描边色）：重置回它 */
const VI_HEX = '#10B981';
let saved = {};
try { saved = JSON.parse(localStorage.getItem(SAVE_KEY) || '{}'); } catch (e) { saved = {}; }

/* 色库单一真源：state.lib（null=无限定/all）。旧存档的 bLib（browse 私有）合并进来，杜绝两份状态打架
   ⚠政策：主色不持久化（用户没那么忠实）——每次刷新从品牌 VI 起步；存档只记规则/色库/语言等偏好 */
const state = (() => {
  const lib = saved.lib != null ? saved.lib : (saved.bLib && saved.bLib !== 'all' ? saved.bLib : null);
  return { hex: VI_HEX, hasColor: true, rule: 'ladder', lib, pv: pvDefaults(VI_HEX), pvLang: saved.pvLang || 'html' };
})();

/* 色库面板晚绑定（browse-panel.js 装配后挂 window.__colorCtx） */
const browse = () => (typeof window !== 'undefined' && window.__colorCtx ? window.__colorCtx.browseApi : null);

function saveState() {
  try {
    const b = browse() ? browse().getState() : {};
    /* 主色/pv/规则不落盘（刷新恒回 VI+明度阶梯）；只持久化偏好：色库 / 面板语言 / 色系浏览偏好 */
    localStorage.setItem(SAVE_KEY, JSON.stringify({ lib: state.lib, pvLang: state.pvLang, fam: b.fam, sort: b.sort, bLib: b.lib }));
  } catch (e) { /* 隐私模式忽略 */ }
}

/* 主色唯一写入口：色卡/图片/输入/随机/控制台取色/色相旋转 全走这里 */
function setPrimary(hex) { state.hex = hex; state.hasColor = true; render(); syncRand(hex); saveState(); }

/* 「换达标色」回调（harmony 卡 WCAG 达标修正） */
const fixHarmony = (fixed) => setPrimary(fixed);

/* 总渲染：主色变了 → 全站联动（阶梯/指标/配色/画布/控制台） */
function render() {
  document.documentElement.style.setProperty('--primary', state.hex);
  syncInputs(state.hex);
  renderMetrics(state.hex);
  renderLadders(state.hex, (h) => setPrimary(h));
  renderHarmony($('clHarm'), state.hex, state.rule, state.lib, fixHarmony);
  syncEngine();   // 页面 → 控制台全局联动（link.js 唯一通道）
}

OK.engine = Object.assign(OK.engine || {}, { $: $, SAVE_KEY: SAVE_KEY, VI_HEX: VI_HEX, state: state, saveState: saveState, setPrimary: setPrimary, fixHarmony: fixHarmony, render: render });
})(window.OKC = window.OKC || {});
