/* oklch-color · 05-aliases.js —— 聚合别名（须在 ds/fams/schemes/toast 之后、b4 件之前加载） */
(function (OK) {
  'use strict';
  window.GL_BASE = window.GL_BASE || './';
  OK.toastNs = { toast: OK.toast };
  OK.libsdata = { LIB_TABS: OK.ds.LIB_TABS, FAM_TABS: OK.fams.FAM_TABS, RULES: OK.schemes.RULES, getColors: OK.ds.getColors, familyIndex: OK.fams.familyIndex };
})(window.OKC = window.OKC || {});
