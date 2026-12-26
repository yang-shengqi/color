/* oklch-color · 90-boot.js —— 只接线，不做业务；单模块崩只缺该功能 */
(function (OK) {
  'use strict';
  function ready(fn) { document.readyState !== 'loading' ? fn() : document.addEventListener('DOMContentLoaded', fn); }
  ready(function () {
    OK.safe('theme', function () { OK.theme.initTheme(); });
    OK.safe('nav', function () { OK.nav.initNav(); });
    OK.safe('hero', function () { OK.hero.initHero(); });
    OK.safe('hero-fx', function () { OK.heroFx.initHeroFx(); });
    OK.safe('visual', function () { OK.visual.initVisual(); });
    OK.safe('search', function () { OK.search.initSearch(); });
  });
})(window.OKC = window.OKC || {});
