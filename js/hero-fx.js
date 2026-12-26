/* oklch-color · hero-fx.js —— classic 命名空间件（依赖按 <script> 顺序，勿改） */
(function (OK) {
'use strict';
/* js/hero-fx.js —— 引擎卡 3D：桌面=鼠标悬停倾斜；手机 ≤768=陀螺仪驱动（iOS 首次触摸授权一次）。
   数值同首页 card3d：sens18/persp1000/lift6。 */
function initHeroFx(){
  const eng=document.querySelector('.oc-engine'); if(!eng) return;
  const isDesktop=()=>window.matchMedia('(min-width:769px)').matches && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isMobile=()=>window.matchMedia('(max-width:768px)').matches && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const SENS=18,PERSP=1000,LIFT=6;
  const apply=(rx,ry,gx,gy)=>{
    eng.classList.add('is-tilt');
    eng.style.transform='perspective('+PERSP+'px) rotateX('+rx.toFixed(2)+'deg) rotateY('+ry.toFixed(2)+'deg) translateY(-'+LIFT+'px)';
    eng.style.setProperty('--gx',(gx*100).toFixed(1)+'%'); eng.style.setProperty('--gy',(gy*100).toFixed(1)+'%');
  };
  const reset=()=>{eng.classList.remove('is-tilt');eng.style.transform='';};
  eng.addEventListener('pointermove',e=>{
    if(!isDesktop()){reset();return;}
    const r=eng.getBoundingClientRect(); const px=(e.clientX-r.left)/r.width, py=(e.clientY-r.top)/r.height;
    const ry=(px-0.5)*-2*SENS, rx=(py-0.5)*2*SENS;
    apply(rx,ry,px,py);
  },{passive:true});
  eng.addEventListener('pointerleave',reset);

  /* —— 手机端陀螺仪：beta 基准 40°（自然竖持），gamma 左右；映射到 ±SENS —— */
  const clampN=(v,a,b)=>Math.min(b,Math.max(a,v));
  function onOri(e){
    if(!isMobile()) return;
    const g=clampN(e.gamma||0,-30,30);                       /* 左右倾斜 */
    const b=clampN((e.beta||40)-40,-30,30);                  /* 前后倾斜（竖持基准 40°） */
    const gx=0.5+(g/30)*0.4, gy=0.5+(b/30)*0.4;
    apply((b/30)*SENS,(g/30)*-SENS,gx,gy);
  }
  window.addEventListener('deviceorientation',onOri,{passive:true});
  /* iOS 13+ 权限：首次触摸手势内请求一次 */
  document.addEventListener('touchend',function once(){
    if(window.DeviceOrientationEvent && typeof DeviceOrientationEvent.requestPermission==='function'){
      DeviceOrientationEvent.requestPermission().catch(function(){});
    }
    document.removeEventListener('touchend',once);
  },{once:true,passive:true});
}

OK.heroFx = Object.assign(OK.heroFx || {}, { initHeroFx });
})(window.OKC = window.OKC || {});
