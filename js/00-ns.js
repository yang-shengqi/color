/* oklch-color · 00-ns.js —— 全局命名空间与隔离器（必须最先加载） */
(function () {
  var OK = window.OKC = window.OKC || {};
  OK.safe = function (name, fn) { try { fn(); } catch (e) { if (window.console) console.error('[oklch-color:' + name + ']', e); } };
  OK.$ = function (s, r) { return (r || document).querySelector(s); };
  OK.$$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
})();
