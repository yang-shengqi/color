(function (OK) {
'use strict';
/* ============================================================
 * color/libs.tabs.js —— 色库三个滑动 tab 的渲染（只管 tab，零数据逻辑）
 * 色系（全部+8族）/ 色库（全色库+四库，带计数）/ 排序（全部/明度/饱和度/色相）。
 * 选中态与滑动药丸由 system/tabs.js 管理；这里只出按钮与绑定回调。
 * 对外接口：renderFamTabs(el, active, onPick) / renderLibTabs(el, active, onPick) / renderSortTabs(el, active, onPick)
 * 依赖：system/tabs.js（滑动药丸）、libs.data.js（tab 定义）、names.js（计数）。
 * ============================================================ */
const initTabs = OK.tabs.init;
const {  LIB_TABS, FAM_TABS  } = { LIB_TABS: OK.ds.LIB_TABS, FAM_TABS: OK.fams.FAM_TABS };
const {  LIBS, ALL  } = OK.names;

function bindOnce(el, attr, handler) {
  if (el.dataset.bound) return; el.dataset.bound = '1';
  el.addEventListener('click', (e) => { const b = e.target.closest('[' + attr + ']'); if (b) handler(b); });
}

/* 色系滑动 tab：全部 + 8 族（渲染一次，选中态/药丸由 tabs.js 管理） */
function renderFamTabs(el, active, onPick) {
  if (!el) return;
  el.innerHTML = FAM_TABS.map((f) => '<button type="button"' + (f.key === (active || 'all') ? ' class="is-active"' : '') + ' data-fam="' + f.key + '">' + f.label + '</button>').join('');
  initTabs(el);
  bindOnce(el, 'data-fam', (b) => onPick(b.dataset.fam));
}

/* 色库滑动 tab：全色库 + 四库（带计数；默认莫兰迪） */
function renderLibTabs(el, active, onPick) {
  if (!el) return;
  el.innerHTML = LIB_TABS.map((t) => '<button type="button"' + (t.key === (active || 'all') ? ' class="is-active"' : '') + ' data-lib="' + t.key + '">' + t.label + '<em>' + (t.key === 'all' ? ALL.length : LIBS[t.key].length) + '</em></button>').join('');
  initTabs(el);
  bindOnce(el, 'data-lib', (b) => onPick(b.dataset.lib));
}

/* 排序滑动 tab：全部（库内原序）/ 明度 / 饱和度 / 色相（默认明度） */
function renderSortTabs(el, active, onPick) {
  if (!el) return;
  const a = active || 'all'; /* 空值统一归到默认「全部」，避免 tab 高亮与实际排序不一致 */
  el.innerHTML = '<button type="button"' + (a === 'all' ? ' class="is-active"' : '') + ' data-sort="all">全部</button>' +
    '<button type="button"' + (a === 'light' ? ' class="is-active"' : '') + ' data-sort="light">明度</button>' +
    '<button type="button"' + (active === 'chroma' ? ' class="is-active"' : '') + ' data-sort="chroma">饱和度</button>' +
    '<button type="button"' + (active === 'hue' ? ' class="is-active"' : '') + ' data-sort="hue">色相</button>';
  initTabs(el);
  bindOnce(el, 'data-sort', (b) => onPick(b.dataset.sort));
}

OK.libsTabs = Object.assign(OK.libsTabs || {}, { renderFamTabs: renderFamTabs, renderLibTabs: renderLibTabs, renderSortTabs: renderSortTabs });
})(window.OKC = window.OKC || {});
