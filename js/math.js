(function (OK) {
'use strict';
/* ============================================================
 * color/math.js —— 纯色彩算法（零 DOM）
 * 对外只暴露接口：hex/rgb/OKLab/OKLCH 转换、对比度、阶梯/色阶生成。
 * ============================================================ */
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

function hexToRgb(h){h=h.replace('#','');if(h.length===3)h=h.split('').map(c=>c+c).join('');const n=parseInt(h,16);return[(n>>16)&255,(n>>8)&255,n&255];}
function rgbToHex(r){return '#'+r.map(v=>clamp(Math.round(v),0,255).toString(16).padStart(2,'0')).join('').toUpperCase();}
const s2l=c=>c<=0.04045?c/12.92:Math.pow((c+0.055)/1.055,2.4);
const l2s=c=>c<=0.0031308?c*12.92:1.055*Math.pow(c,1/2.4)-0.055;

function rgbToOklab(rgb){const[r,g,b]=rgb.map(v=>s2l(v/255));
  const l=Math.cbrt(0.4122214708*r+0.5363325363*g+0.0514459929*b);
  const m=Math.cbrt(0.2119034982*r+0.6806995451*g+0.1073969566*b);
  const s=Math.cbrt(0.0883024619*r+0.2817188376*g+0.6299787005*b);
  return[0.2104542553*l+0.7936177850*m-0.0040720468*s,1.9779984951*l-2.4285922050*m+0.4505937099*s,0.0259040371*l+0.7827717662*m-0.8086757660*s];}
function oklabToRgb(L,a,b){const l=(L+0.3963377774*a+0.2158037573*b)**3,m=(L-0.1055613458*a-0.0638541728*b)**3,s=(L-0.0894841775*a-1.2914855480*b)**3;
  return[4.0767416621*l-3.3077115913*m+0.2309699292*s,-1.2684380046*l+2.6097574011*m-0.3413193965*s,-0.0041960863*l-0.7034186147*m+1.7076147010*s].map(v=>l2s(clamp(v,0,1))*255);}
function inGamut(L,a,b){const l=(L+0.3963377774*a+0.2158037573*b)**3,m=(L-0.1055613458*a-0.0638541728*b)**3,s=(L-0.0894841775*a-1.2914855480*b)**3;
  const R=4.0767416621*l-3.3077115913*m+0.2309699292*s,G=-1.2684380046*l+2.6097574011*m-0.3413193965*s,B=-0.0041960863*l-0.7034186147*m+1.7076147010*s;
  return[R,G,B].every(v=>v>=-0.0001&&v<=1.0001);}
function hexToOklch(h){const[a,b,c]=rgbToOklab(hexToRgb(h));return[a,Math.hypot(b,c),(Math.atan2(c,b)*180/Math.PI+360)%360];}
function oklchHex(L,C,H){const rad=H*Math.PI/180;let lo=0,hi=C;const ok=c=>inGamut(L,c*Math.cos(rad),c*Math.sin(rad));
  if(ok(hi))return rgbToHex(oklabToRgb(L,hi*Math.cos(rad),hi*Math.sin(rad)));
  for(let i=0;i<20;i++){const m=(lo+hi)/2;if(ok(m))lo=m;else hi=m;}return rgbToHex(oklabToRgb(L,lo*Math.cos(rad),lo*Math.sin(rad)));}

function lum(hex){const[r,g,b]=hexToRgb(hex).map(v=>s2l(v/255));return 0.2126*r+0.7152*g+0.0722*b;}
function contrast(a,b){const l1=lum(a),l2=lum(b);return(Math.max(l1,l2)+0.05)/(Math.min(l1,l2)+0.05);}
function bestFg(hex){return contrast(hex,'#ffffff')>=contrast(hex,'#0d0f14')?'#ffffff':'#0d0f14';}
/* 色相保留的前景色：对比余量足（≥7:1）时往白/黑里掺 10% 底色，去掉纯黑白的生硬感；余量不足仍用纯色保达标 */
function mixHex(fg, bg, w){const a=hexToRgb(fg),b=hexToRgb(bg);return '#'+a.map((v,i)=>Math.round(v*(1-w)+b[i]*w).toString(16).padStart(2,'0')).join('');}
function fgTinted(hex){
  const side = bestFg(hex);
  if (contrast(hex, side) < 7) return side;
  return mixHex(side, hex, 0.10);
}

/* 阶梯步序 10–90 */
const STEPS = [10,20,30,40,50,60,70,80,90];
const LADDER_TAGS = ['极浅','浅','主色','深','极深'];

/* 5 档感知明度 L（主色为中间值，clamp 到 [0.15,0.97] → 永不爆明度） */
function ladderLs(L){
  const L1=Math.min(L+0.35,0.97); let L2=Math.min(L+0.15,0.85); let L4=Math.max(L-0.15,0.25); const L5=Math.max(L-0.35,0.15);
  if(L2<=L) L2=L+(L1-L)*0.5;   // 防倒挂 1
  if(L4>=L) L4=L-(L-L5)*0.5;   // 防倒挂 2
  return [L1,L2,L,L4,L5];
}
/* 明度阶梯：锁色相 H，彩度拱形（越浅越降彩度，主色档=原彩度） */
function lightnessLadder(hex){const[L,C,H]=hexToOklch(hex);const Ls=ladderLs(L);const arch=[0.3,0.6,1,0.8,0.5];
  return Ls.map((l,i)=>({L:l,pct:Math.round(l*100),h:H,tag:LADDER_TAGS[i],hex:oklchHex(l,C*arch[i],H)}));}
/* 灰度阶梯：同 5 档 L、彩度压到近灰（主色微染），同样中间锚定 */
function grayLadder(hex){const[L,C,H]=hexToOklch(hex);const Ls=ladderLs(L);const g=Math.min(0.025,C*0.12);const arch=[0.25,0.6,1,0.6,0.25];
  return Ls.map((l,i)=>({L:l,pct:Math.round(l*100),h:H,tag:LADDER_TAGS[i],hex:oklchHex(l,g*arch[i],H)}));}

OK.math = Object.assign(OK.math || {}, { clamp, hexToRgb, rgbToHex, rgbToOklab, oklabToRgb, inGamut, hexToOklch, oklchHex, lum, contrast, bestFg, mixHex, fgTinted, STEPS, LADDER_TAGS, lightnessLadder, grayLadder });
})(window.OKC = window.OKC || {});
