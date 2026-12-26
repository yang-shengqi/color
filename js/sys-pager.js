(function (OK) {
'use strict';
/* ============================================================
 * system/pager.js —— 通用网格分页器（色卡/图标等 grid 通用）
 * 按网格实际列数 × rows 行算每页容量；超出出「上一页/下一页」分页条；
 * 窗口缩放自动重算（防抖，回调宿主的渲染函数）。
 * 对外接口：
 *   const pgr = createGridPager({ grid, pager, rows, onChange });
 *   const { page, pages, per } = pgr.begin(total);   // 渲染前：取本页切片参数
 *   ...渲染 items.slice((page-1)*per, page*per)...
 *   pgr.end();                                        // 渲染后：刷新分页条
 *   pgr.reset();                                      // 筛选变化：回到第 1 页
 * ============================================================ */
function bindOnce(el, attr, handler) {
  if (!el || el.dataset.bound) return; el.dataset.bound = '1';
  el.addEventListener('click', (e) => { const b = e.target.closest('[' + attr + ']'); if (b) handler(b); });
}

function createGridPager(opt) {
  const grid = opt.grid, pager = opt.pager, rows = opt.rows || 6;
  let page = 1, pages = 1, per = 0, rzT = 0;

  function begin(total) {
    const cols = Math.max(1, getComputedStyle(grid).gridTemplateColumns.split(' ').filter(Boolean).length);
    per = cols * rows;
    pages = Math.max(1, Math.ceil(total / per));
    if (page > pages) page = pages;
    return { page, pages, per };
  }

  function draw() {
    if (!pager) return;
    if (pages <= 1) { pager.hidden = true; pager.innerHTML = ''; return; }
    pager.hidden = false;
    pager.innerHTML = '<button type="button" data-pg="prev"' + (page <= 1 ? ' disabled' : '') + '>‹ 上一页</button>' +
      '<span class="gl-gridpager__info">第 ' + page + ' / ' + pages + ' 页</span>' +
      '<button type="button" data-pg="next"' + (page >= pages ? ' disabled' : '') + '>下一页 ›</button>';
  }

  bindOnce(pager, 'data-pg', (b) => { page += b.dataset.pg === 'next' ? 1 : -1; if (opt.onChange) opt.onChange(); });
  window.addEventListener('resize', () => { clearTimeout(rzT); rzT = setTimeout(() => { if (opt.onChange) opt.onChange(); }, 150); });

  return { begin, end: draw, reset() { page = 1; }, get page() { return page; } };
}

OK.pager = Object.assign(OK.pager || {}, { createGridPager: createGridPager });
})(window.OKC = window.OKC || {});
