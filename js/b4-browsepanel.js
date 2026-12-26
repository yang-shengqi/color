(function (OK) {
'use strict';
/* ============================================================
 * color/browse-panel.js —— 色库面板：规则页签 / 色库胶囊 / 色卡区(browse) / 随机
 * 控制台的下拉绑定这里的页签（联动在 link.js）。
 * ============================================================ */
const { create: createBrowse } = OK.browse;
const { render: renderHarmony, renderRules } = OK.harm;
const { init: initTabs } = OK.tabs;
const { syncEngine } = OK.link;
const { setPrimary, saveState, state, $ } = OK.engine;

/* 页签胶囊初始化（innerHTML 重建后必须重跑，否则滑动药丸/样式丢失） */
function reinit(el) { if (el) initTabs(el); }

const LIB_ROWS = 6;   // 色库网格可视行数，超出分页

const LIB_OPTS = [{ key: null, label: '无限定' }, { key: 'morandi', label: '莫兰迪' }, { key: 'cn', label: '中式色' }, { key: 'jp', label: '日式色' }, { key: 'cyber', label: '赛博' }];

function bindTabbar(el, attr, onPick) {
  if (!el) return;
  el.addEventListener('click', (e) => { const b = e.target.closest('[' + attr + ']'); if (b) onPick(b.getAttribute(attr)); });
  initTabs(el);
}

/* 色库胶囊（页面侧；渲染一次，控制台联动后由 link→syncLibTabs 刷新） */
function syncLibTabs() { if ($('clLibs')) { $('clLibs').innerHTML = LIB_OPTS.map((o) => '<button type="button"' + ((o.key || null) === state.lib ? ' class="is-active"' : '') + ' data-lib="' + (o.key || 'all') + '">' + o.label + '</button>').join(''); reinit($('clLibs')); } }

function initBrowsePanel() {
  // 配色规则页签
  renderRules($('clRules'), state.rule);
  reinit($('clRules'));
  bindTabbar($('clRules'), 'data-rule', (k) => { state.rule = k; renderHarmony($('clHarm'), state.hex, state.rule, state.lib, (h) => setPrimary(h)); saveState(); syncEngine(); });
  // 色库胶囊
  syncLibTabs();
  bindTabbar($('clLibs'), 'data-lib', (k) => { state.lib = k === 'all' ? null : k; renderHarmony($('clHarm'), state.hex, state.rule, state.lib, (h) => setPrimary(h)); saveState(); syncEngine(); });
  // 色卡区（色系×色库×排序 + 分页）——色库与 state.lib 单一真源对齐
  const browseApi = createBrowse({ grid: $('clLibGrid'), pager: $('clLibPager'), famTabs: $('clFamTabs'), libTabs: $('clLibTabs'), sortTabs: $('clSortTabs'), rows: LIB_ROWS, lib: state.lib || 'all', fam: window.__savedFam || 'all', sort: window.__savedSort || 'all', onUse: (hex) => setPrimary(hex), onLib: (k) => { state.lib = k === 'all' ? null : k; syncLibTabs(); renderHarmony($('clHarm'), state.hex, state.rule, state.lib, (h) => setPrimary(h)); saveState(); syncEngine(); }, onStateChange: () => { saveState(); syncEngine(); } });
  window.__colorCtx = { browseApi };   // state.js saveState 晚绑定
  // 随机（页面按钮 + 控制台头部，同源）
  if ($('clRand')) $('clRand').addEventListener('click', () => browseApi.random());
  if ($('clConsoleRand')) $('clConsoleRand').addEventListener('click', () => browseApi.random());
  return browseApi;
}

OK.browsePanel = Object.assign(OK.browsePanel || {}, { LIB_ROWS: LIB_ROWS, LIB_OPTS: LIB_OPTS, syncLibTabs: syncLibTabs, initBrowsePanel: initBrowsePanel });
})(window.OKC = window.OKC || {});
