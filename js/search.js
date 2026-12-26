/* oklch-color · search.js —— classic 命名空间件（依赖按 <script> 顺序，勿改） */
(function (OK) {
'use strict';
/* js/search.js —— 导航搜索：搜本页区块，滚动定位 */
function initSearch(){
  const input=document.querySelector('.oc-search input');
  const wrap=document.querySelector('.oc-search');
  if(!input||!wrap) return;
  const panel=document.createElement('div'); panel.className='oc-search__results'; panel.hidden=true; wrap.appendChild(panel);
  const targets=()=>[...document.querySelectorAll('section[id] .oc-sec__title, section[id] .oc-hero__title')].map(el=>{const sec=el.closest('section[id]');return {label:(el.textContent||'').replace(/\s+/g,' ').trim(),id:sec?sec.id:''};}).filter(x=>x.label&&x.id);
  let list=[];
  const close=()=>{panel.hidden=true;};
  const go=(id)=>{const el=document.getElementById(id); if(el) el.scrollIntoView({behavior:'smooth',block:'start'}); close(); input.blur();};
  const render=()=>{const q=input.value.trim().toLowerCase(); if(!q){close();return;} list=targets().filter(t=>t.label.toLowerCase().includes(q)).slice(0,8);
    panel.innerHTML=list.length?list.map(t=>'<a class="oc-search__item" href="#'+t.id+'" data-id="'+t.id+'">'+t.label+'</a>').join(''):'<div class="oc-search__empty">无匹配区块</div>';
    panel.hidden=false; panel.querySelectorAll('[data-id]').forEach(a=>a.addEventListener('click',e=>{e.preventDefault();go(a.dataset.id);}));};
  input.addEventListener('input',render);
  input.addEventListener('focus',()=>{if(input.value.trim())render();});
  input.addEventListener('keydown',e=>{if(e.key==='Escape')close(); else if(e.key==='Enter'&&list[0])go(list[0].id);});
  document.addEventListener('click',e=>{if(!wrap.contains(e.target))close();});
}

OK.search = Object.assign(OK.search || {}, { initSearch });
})(window.OKC = window.OKC || {});
