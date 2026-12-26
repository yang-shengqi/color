(function (OK) {
'use strict';
/* ============================================================
 * color/browse.js —— 色库浏览编排（独立模块，崩了不影响其它栏）
 * 职责：三个滑动 tab 的接线（色系 × 色库 × 排序）+ 分页（system/pager.js 通用
 * 网格分页：实际列数 × rows 行，超出出分页）+ 窗口缩放重排。
 * 内部自持状态，color.js 只装配。默认：全部色系 + 莫兰迪 + 明度。
 * 对外接口：create({ grid, pager, famTabs, libTabs, sortTabs, rows, onUse, onLib })
 *           → { refresh, random }
 * 依赖：libs.data.js（筛选计算）、libs.tabs.js（tab 渲染）、libs.grid.js（网格渲染）、
 *       system/pager.js（分页，独立）。
 * ============================================================ */
const {  getColors  } = OK.ds;
const {  renderFamTabs, renderLibTabs, renderSortTabs  } = OK.libsTabs;
const {  renderItems  } = OK.libsGrid;
const {  createGridPager  } = OK.pager;

function create(opt) {
  const grid = opt.grid, pager = opt.pager;
  if (!grid) return null;
  const st = { lib: opt.lib || 'morandi', fam: opt.fam || 'all', sort: opt.sort || 'all' };
  const pgr = createGridPager({ grid, pager, rows: opt.rows || 6, onChange: refresh });

  function refresh() {
    const items = getColors(st.lib, st.fam, st.sort);
    const pg = pgr.begin(items.length);
    renderItems(grid, items.slice((pg.page - 1) * pg.per, pg.page * pg.per), opt.onUse);
    pgr.end();
  }

  /* 三个滑动 tab（tab 选中态/药丸由 tabs.js 管理，这里只换数据）；随机在配色方案行，走 random() */
  function random() {
    const items = getColors(st.lib, st.fam, st.sort);
    if (items.length) opt.onUse(items[Math.floor(Math.random() * items.length)].hex);
  }
  renderFamTabs(opt.famTabs, st.fam, (k) => { st.fam = k; pgr.reset(); refresh(); if (opt.onStateChange) opt.onStateChange(); });
  renderLibTabs(opt.libTabs, st.lib, (k) => { st.lib = k; pgr.reset(); refresh(); if (opt.onLib) opt.onLib(k); if (opt.onStateChange) opt.onStateChange(); });
  renderSortTabs(opt.sortTabs, st.sort, (k) => { st.sort = k; pgr.reset(); refresh(); if (opt.onStateChange) opt.onStateChange(); });
  refresh();
  return {
    refresh, random,
    /* 控制台联动：外部设置色系/色库并同步页签选中态 */
    setFam(k) { st.fam = k || 'all'; pgr.reset(); renderFamTabs(opt.famTabs, st.fam, (n) => { st.fam = n; pgr.reset(); refresh(); if (opt.onStateChange) opt.onStateChange(); }); refresh(); if (opt.onStateChange) opt.onStateChange(); },
    setLib(k) { st.lib = k || 'morandi'; pgr.reset(); renderLibTabs(opt.libTabs, st.lib, (n) => { st.lib = n; pgr.reset(); refresh(); if (opt.onLib) opt.onLib(n); if (opt.onStateChange) opt.onStateChange(); }); refresh(); if (opt.onStateChange) opt.onStateChange(); },
    getState: () => ({ fam: st.fam, sort: st.sort, lib: st.lib }),
  };
}

OK.browse = Object.assign(OK.browse || {}, { create: create });
})(window.OKC = window.OKC || {});
