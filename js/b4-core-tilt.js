(function (OK) {
'use strict';
/* glcss · core/tilt.js —— 3D 倾斜引擎（系统层唯一真源，可被卡片/图/其他组件复用）
 * 归类：「悬停通道」的一种效果（与提亮/上浮/流光等并列）。
 * 注意：镜面高光(glare) = 鼠标光，直接复用 core/spotlight 的径向光（bgOf），此处不再自写渐变。
 * 设计：运行时从元素 data-* 实时读参数 → 单次注入即可，切换/调参无需重绑（避免预览重复监听、避免导出漂移）。
 * 对外：DEFAULTS / datasetAttrs(p) / baseStyle(p, sel) / runtime(hostSel, cardSel)
 */
const { GlSpotlight } = OK.core_spotlight;

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

function datasetAttrs(p) {
  return {
    'data-tilt': p.tiltOn ? '1' : '0',
    'data-tilt-sens': String(p.tiltSensitivity ?? 0),
    'data-tilt-lift': String(p.tiltLift ?? 0),
    'data-tilt-scale': String(p.tiltScale ?? 1),
    'data-glare': p.glareOn ? '1' : '0'
  };
}

// 静态样式：本体 transform 由 CSS 变量驱动 + glare 遮罩层（.gl-glare 为 glare 元素类名）
function baseStyle(p, sel) {
  const dur = p.tiltDuration ?? 0;
  const persp = p.tiltPerspective;
  let s = '';
  if (p.tiltOn) {
    s += sel + '{position:relative;transform:perspective(' + persp + 'px) rotateX(var(--gl-rx,0deg)) rotateY(var(--gl-ry,0deg)) translateY(var(--gl-ty,0px)) scale(var(--gl-sc,1));transition:transform ' + dur + 's cubic-bezier(.22,1,.36,1);will-change:transform;}';
    s += sel + '.is-tilting{transition:transform 90ms linear;}';
  } else {
    s += sel + '{position:relative;}';
  }
  if (p.glareOn) {
    // 镜面高光 = 鼠标光：径向光晕直接复用 core/spotlight 的 bgOf（单一真源），仅把圆心换成跟随变量
    const glareGrad = GlSpotlight.bgOf({ spotColor: p.glareColor, spotOp: 100, spotSoft: 60 }).replace('radial-gradient(circle,', 'radial-gradient(circle at var(--gl-gx,50%) var(--gl-gy,50%),');
    s += sel + '>.gl-glare{position:absolute;inset:0;pointer-events:none;z-index:6;border-radius:inherit;opacity:0;transition:opacity .5s;background:' + glareGrad + ';mix-blend-mode:screen;}';
    s += sel + ':hover>.gl-glare{opacity:' + (clamp(p.glareOpacity ?? 0, 0, 100) / 100) + ';}';
    s += sel + '.is-tilting>.gl-glare{transition:opacity .16s;}';
  }
  return s;
}

// 运行时时从元素 data-* 读参数（无烘焙值）→ 预览/导出共用同一段。支持多卡：按指针命中的卡片各自 tilt。
function runtime(hostSel, cardSel) {
  if (!cardSel) return '';   // 目标卡片选择器由组件传入（系统层不写死 .gl-card）
  return "(function(){var host=document;" +
    "if(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches)return;" +
    "var CARDS='" + cardSel + "';var raf=null,cur={},tgt={};" +
    "function key(c){return c.dataset.tiltId||(c.dataset.tiltId='t'+Math.random().toString(36).slice(2));}" +
    "function num(c,a,d){var n=parseFloat(c.getAttribute(a));return isFinite(n)?n:d;}" +
    "function tick(){var act=false;for(var k in tgt){var t=tgt[k],c=cur[k];if(!c){c=cur[k]={rx:0,ry:0,gx:50,gy:50};}" +
    "var el=t.el;if(!el||!el.isConnected){delete tgt[k];delete cur[k];continue;}" +
    "c.rx+=(t.rx-c.rx)*.18;c.ry+=(t.ry-c.ry)*.18;c.gx+=(t.gx-c.gx)*.2;c.gy+=(t.gy-c.gy)*.2;" +
    "el.style.setProperty('--gl-rx',c.rx.toFixed(3)+'deg');el.style.setProperty('--gl-ry',c.ry.toFixed(3)+'deg');" +
    "var S=num(el,'data-tilt-sens',18),m=(Math.abs(c.rx)+Math.abs(c.ry))/(2*S||1);var L=num(el,'data-tilt-lift',0),SC=num(el,'data-tilt-scale',1);" +
    "el.style.setProperty('--gl-ty',(-L*Math.min(1,m)).toFixed(2)+'px');el.style.setProperty('--gl-sc',(1+(SC-1)*Math.min(1,m)).toFixed(3));" +
    "if(el.getAttribute('data-glare')==='1'){el.style.setProperty('--gl-gx',c.gx.toFixed(2)+'%');el.style.setProperty('--gl-gy',c.gy.toFixed(2)+'%');}" +
    "if(Math.abs(t.rx-c.rx)>.05||Math.abs(t.ry-c.ry)>.05)act=true;}" +
    "if(act){raf=requestAnimationFrame(tick);}else{raf=null;}}" +
    "function mv(e){if(e.pointerType&&e.pointerType!=='mouse')return;var card=e.target&&e.target.closest?e.target.closest(CARDS):null;if(!card||card.getAttribute('data-tilt')!=='1')return;" +
    "var r=card.getBoundingClientRect();if(!r.width)return;var kk=key(card),S=num(card,'data-tilt-sens',18);" +
    "var px=Math.min(Math.max((e.clientX-r.left)/r.width,0),1),py=Math.min(Math.max((e.clientY-r.top)/r.height,0),1);" +
    "var t=tgt[kk]||(tgt[kk]={el:card,rx:0,ry:0,gx:50,gy:50});cur[kk]||(cur[kk]={rx:0,ry:0,gx:50,gy:50});" +
    "t.el=card;t.ry=(px-.5)*-2*S;t.rx=(py-.5)*2*S;t.gx=px*100;t.gy=py*100;card.classList.add('is-tilting');if(raf===null)raf=requestAnimationFrame(tick);}" +
    "function lv(e){var card=e.target&&e.target.closest?e.target.closest(CARDS):null;if(!card)return;var kk=key(card);if(tgt[kk]){tgt[kk].rx=0;tgt[kk].ry=0;card.classList.remove('is-tilting');if(raf===null)raf=requestAnimationFrame(tick);}}" +
    "host.addEventListener('pointermove',mv);host.addEventListener('pointerout',lv);host.addEventListener('pointerleave',lv);" +
    "})();";
}

const GlTilt = { clamp, datasetAttrs, baseStyle, runtime };

OK.core_tilt = Object.assign(OK.core_tilt || {}, { GlTilt: GlTilt });
})(window.OKC = window.OKC || {});
