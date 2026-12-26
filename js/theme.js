/* oklch-color · theme.js —— classic 命名空间件（依赖按 <script> 顺序，勿改） */
(function (OK) {
'use strict';
/* js/theme.js —— 昼夜切换（记忆 localStorage） */
function initTheme(){
  const KEY='oklch-color-theme';
  let saved=null; try{saved=localStorage.getItem(KEY);}catch(e){}
  if(saved==='light'||saved==='dark') document.documentElement.setAttribute('data-theme',saved);
  const btn=document.querySelector('[data-act="theme"]');
  if(btn) btn.addEventListener('click',()=>{
    const cur=document.documentElement.getAttribute('data-theme')==='light'?'light':'dark';
    const next=cur==='light'?'dark':'light';
    document.documentElement.setAttribute('data-theme',next);
    try{localStorage.setItem(KEY,next);}catch(e){}
  });
}

OK.theme = Object.assign(OK.theme || {}, { initTheme });
})(window.OKC = window.OKC || {});
