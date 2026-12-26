/* oklch-color · hero.js —— classic 命名空间件（依赖按 <script> 顺序，勿改） */
(function (OK) {
'use strict';
/* js/hero.js —— Hero 极光 + OKLCH 引擎卡（滑杆→极光/标题渐变/5档色阶/发布主色，点击复制） */
const {createAurora} = OK.aurora;
const {oklchStops, heroRamp, oklchHex, readableFg, clamp} = OK.oklch;
const {setBase} = OK.state;
function initHero(){
  const host=document.querySelector('.oc-hero__aurora');
  let aurora=null;
  if(host && !window.matchMedia('(prefers-reduced-motion: reduce)').matches){
    try{ aurora=createAurora(host,{preset:'custom',mouseInteraction:false}); }catch(e){ console.warn('[hero] aurora skip:',e); }
  }
  const card=document.querySelector('.oc-engine'); if(!card) return;
  const root=document.documentElement;
  const read=card.querySelector('[data-read]');
  const grid=card.querySelector('.oc-engine__lad-grid');
  const hueEl=document.getElementById('hh-hue'), chEl=document.getElementById('hh-chroma'), ltEl=document.getElementById('hh-light');
  const st={hue:162,chroma:0.19,light:0.64,spec:[[123,0.51],[0,0.82],[123,0.51]],dirty:false};   /* 默认=紫电：中间 VI 绿主色亮带，两边补色暗带（=桌面 默认.html 节奏） */
  const setVal=(k,t)=>{const v=card.querySelector('[data-val="'+k+'"]'); if(v)v.textContent=t;};
  let raf=0;
  function paint(){
    const {hue,chroma,light}=st;
    const baseHex=oklchHex(clamp(light,0.05,0.99),clamp(chroma,0,0.4),((hue%360)+360)%360);
    setBase({ hex:baseHex, hue, chroma, light });
    if(st.dirty) root.style.setProperty('--brand', oklchHex(0.72,clamp(chroma+0.03,0.02,0.32),hue));   /* 初始不动 VI 绿，用户主动调色后联动全站 */
    if(aurora){
      const stops=oklchStops(hue,chroma,light,st.spec);
      aurora.setParams({colorStops:stops,glow:clamp(0.5+chroma*1.6,0.3,1.15),blend:0.55,height:0.55});
      /* 背景直接透明（2026-12-25 用户定案）：波谷透页面底色，不垫深色底 */
    }
    if(read) read.textContent='oklch('+light.toFixed(2)+' '+chroma.toFixed(2)+' '+Math.round(hue)+'°)';
    if(grid){
      const ramp=heroRamp(hue,chroma,light);
      if(grid.childElementCount!==ramp.length){
        grid.innerHTML=ramp.map(()=>'<button type="button" class="oc-lad"><b></b><small></small></button>').join('');
        [].forEach.call(grid.children,btn=>btn.addEventListener('click',()=>{const hex=btn.dataset.copy; if(!hex)return; const done=()=>{const b=btn.querySelector('b');const o=b.textContent;b.textContent='已复制 ✓';setTimeout(()=>b.textContent=o,1100);};
          if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(hex).then(done,done);
          else{const ta=document.createElement('textarea');ta.value=hex;ta.style.position='fixed';ta.style.opacity='0';document.body.appendChild(ta);ta.select();try{document.execCommand('copy');}catch(e){}document.body.removeChild(ta);done();}}));
      }
      [].forEach.call(grid.children,(btn,i)=>{        const c=ramp[i];const fg=readableFg(c.hex);
        btn.style.background=c.hex;btn.style.color=fg;btn.dataset.copy=c.hex;btn.setAttribute('aria-label','复制 '+c.tag+' '+c.hex);
        btn.querySelector('b').textContent=c.hex.toUpperCase();btn.querySelector('small').textContent=c.tag+' · L'+c.pct;});
    }
  }
  const schedule=()=>{cancelAnimationFrame(raf);raf=requestAnimationFrame(paint);};
  const bind=(el,key,fmt)=>el&&el.addEventListener('input',()=>{st[key]=parseFloat(el.value);st.dirty=true;setVal(key,fmt(st[key]));schedule();});
  bind(hueEl,'hue',v=>Math.round(v)+'°'); bind(chEl,'chroma',v=>v.toFixed(2)); bind(ltEl,'light',v=>v.toFixed(2));
  card.querySelectorAll('[data-hue]').forEach(chip=>chip.addEventListener('click',()=>{
    /* 预设 chip = 纯极光换色（2026-12-25 用户定案）：只 setParams 换色带，不动 st/滑杆/色阶卡/全站 --brand → 无缝切换 */
    const hue=+chip.dataset.hue, chroma=+chip.dataset.chroma, light=+chip.dataset.light;
    const spec=chip.dataset.spec?JSON.parse(chip.dataset.spec):undefined;
    if(aurora) aurora.setParams({colorStops:oklchStops(hue,chroma,light,spec),glow:0.8,blend:0.55,height:0.55});
    card.querySelectorAll('.oc-chip').forEach(c=>c.classList.toggle('is-active',c===chip));
  }));
  paint();
}

OK.hero = Object.assign(OK.hero || {}, { initHero });
})(window.OKC = window.OKC || {});
