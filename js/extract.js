(function (OK) {
'use strict';
/* ============================================================
 * color/upload.js —— 导入图片模块
 * 只管"图片来源"：拖拽 / 点击 / 粘贴 / 示例图，产出 { hex, palette, url, name, w, h, size }
 *   · palette = 占比最高的前 5 个色（去重后），每项 { hex, pct }
 *   · hex     = palette[0].hex（主色）
 * 通过 onFile 回调交给 app。不碰其它模块、不持有全局状态、不控制显示切换。
 * ============================================================ */
const {  rgbToHex, hexToOklch, clamp  } = OK.math;

/* 示例图片（上传区「用示例图片试试」按钮用）：换图只改这一行 */
const DEMO_IMG = 'images/color/case-diagram.webp';

/* 量化取主色 + 前 5 色（对齐 color-picker-oklch 老算法：居中裁方 200×200、RGB STEP=24 粗桶、桶内均值；再按 OKLCH 距离去重） */
function extract(img){
  const N=200, STEP=24;
  const nw=img.naturalWidth||img.width, nh=img.naturalHeight||img.height;
  const cv=document.createElement('canvas');cv.width=N;cv.height=N;
  const ctx=cv.getContext('2d',{willReadFrequently:true});
  /* 居中裁剪为正方形，覆盖整张图（老算法同款） */
  const ar=nw/nh;
  let sw,sh,sx,sy;
  if(ar>1){sw=nh;sh=nh;sx=(nw-sw)/2;sy=0;}else{sw=nw;sh=nw;sx=0;sy=(nh-sh)/2;}
  ctx.drawImage(img,sx,sy,sw,sh,0,0,N,N);
  let d;try{d=ctx.getImageData(0,0,N,N).data;}catch(e){return null;}
  const buckets=new Map();
  for(let i=0;i<d.length;i+=4){
    if(d[i+3]<128)continue;
    const r=d[i],g=d[i+1],b=d[i+2];
    const key=((r/STEP|0)*STEP)+','+((g/STEP|0)*STEP)+','+((b/STEP|0)*STEP);
    const bk=buckets.get(key);
    if(bk){bk.n++;bk.r+=r;bk.g+=g;bk.b+=b;}else{buckets.set(key,{n:1,r,g,b});}
  }
  const list=[];let total=0;
  buckets.forEach(v=>{list.push({n:v.n,r:v.r/v.n,g:v.g/v.n,b:v.b/v.n});total+=v.n;});
  list.sort((a,b)=>b.n-a.n);
  /* 感知聚类：OKLCH 距离 <0.09 的桶合并成色簇再排名。
     裸计数偏向平滑暗部（水面/阴影挤进少数桶，亮部纹理碎成多桶）——聚类后按簇计数，主色符合肉眼主导色。 */
  const clusters=[];
  for(const c of list){
    const hex=rgbToHex([clamp(Math.round(c.r),0,255),clamp(Math.round(c.g),0,255),clamp(Math.round(c.b),0,255)]);
    const [L,C,H]=hexToOklch(hex);
    const ax=C*Math.cos(H*Math.PI/180), ay=C*Math.sin(H*Math.PI/180);
    let hit=null;
    for(const p of clusters){
      const dist=Math.sqrt((L-p.L)**2+(ax-p.ax)**2+(ay-p.ay)**2);
      if(dist<0.09){hit=p;break;}
    }
    if(hit){hit.n+=c.n;hit.sr+=c.r*c.n;hit.sg+=c.g*c.n;hit.sb+=c.b*c.n;hit.sn+=c.n;}
    else clusters.push({hex,L,ax,ay,n:c.n,sr:c.r*c.n,sg:c.g*c.n,sb:c.b*c.n,sn:c.n});
  }
  /* 视觉占比 = 感知权重占比：w = n × max(L, 0.15)（暗色感知权重低；下限保纯黑图不崩）。
     排名与显示占比同源——人眼看大面积的亮色（果绿）排第一、占比也最大。 */
  let wsum = 0;
  clusters.forEach(p => { p.w = p.n * Math.max(p.L, 0.15); wsum += p.w; });
  clusters.sort((a, b) => b.w - a.w);
  const picked = clusters.slice(0, 5).map(p => ({
    hex: rgbToHex([clamp(Math.round(p.sr / p.sn), 0, 255), clamp(Math.round(p.sg / p.sn), 0, 255), clamp(Math.round(p.sb / p.sn), 0, 255)]),
    n: p.w,
    pctRaw: p.n
  }));
  if (!picked.length) return null;
  const palette = picked.map(p => ({ hex: p.hex, pct: wsum ? p.n / wsum : 0 }));
  return { hex: palette[0].hex, palette };
}

function create({ onFile }){
  const $id=(i)=>document.getElementById(i);
  const drop=$id('clDrop'), file=$id('clFile');
  const BASE=(window.GL_BASE||'../../');

  function emit(img, name, size){
    const res=extract(img);
    if(onFile) onFile({ hex:res&&res.hex, palette:(res&&res.palette)||[], url:img.src, name, w:img.naturalWidth, h:img.naturalHeight, size:size||0 });
  }
  function handleFile(f){
    if(!f||!/^image\//.test(f.type))return;
    const url=URL.createObjectURL(f);const img=new Image();
    img.onload=()=>emit(img, f.name, f.size);
    img.src=url;
  }
  function openPicker(){ if(file) file.click(); }

  ['clUpload','clChange'].forEach((id)=>{const b=$id(id);if(b)b.addEventListener('click',(e)=>{e.stopPropagation();openPicker();});});
  if(drop){
    drop.addEventListener('click',openPicker);
    ['dragover','dragenter'].forEach((ev)=>drop.addEventListener(ev,(e)=>{e.preventDefault();drop.classList.add('is-over');}));
    ['dragleave','drop'].forEach((ev)=>drop.addEventListener(ev,(e)=>{e.preventDefault();drop.classList.remove('is-over');}));
    drop.addEventListener('drop',(e)=>{const f=e.dataTransfer&&e.dataTransfer.files[0];handleFile(f);});
  }
  if(file)file.addEventListener('change',(e)=>handleFile(e.target.files[0]));
  document.addEventListener('paste',(e)=>{const it=[...(e.clipboardData&&e.clipboardData.items||[])].find((x)=>x.type&&x.type.startsWith('image/'));if(it)handleFile(it.getAsFile());});

  const demo=$id('clDemo');
  if(demo)demo.addEventListener('click',(e)=>{e.stopPropagation();const img=new Image();img.onload=()=>emit(img,'示例图片.webp',0);img.src=OK.demoImg||BASE+DEMO_IMG;});
}

OK.extract = Object.assign(OK.extract || {}, { create: create });
})(window.OKC = window.OKC || {});
