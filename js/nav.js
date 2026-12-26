/* oklch-color · nav.js —— classic 命名空间件（依赖按 <script> 顺序，勿改） */
(function (OK) {
'use strict';
/* js/nav.js —— 移动端汉堡菜单 + 滚动态（过 Hero 后导航变实底，避免内容透出） */
function initNav(){
  const nav=document.querySelector('.oc-nav');
  const btn=document.querySelector('[data-act="menu"]');
  if(btn&&nav) btn.addEventListener('click',()=>nav.classList.toggle('is-open'));
  document.querySelectorAll('.oc-nav__menu a').forEach(a=>a.addEventListener('click',()=>nav&&nav.classList.remove('is-open')));
  if(!nav) return;
  let ticking=false;
  const apply=()=>{ const hero=document.querySelector('.oc-hero'); const th=hero?hero.offsetHeight*0.7:160;
    nav.classList.toggle('is-solid', window.scrollY>th); ticking=false; };
  window.addEventListener('scroll',()=>{ if(!ticking){ ticking=true; requestAnimationFrame(apply); } },{passive:true});
  apply();
}

OK.nav = Object.assign(OK.nav || {}, { initNav });
})(window.OKC = window.OKC || {});
