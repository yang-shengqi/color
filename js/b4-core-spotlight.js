(function (OK) {
'use strict';
/* glcss · core/spotlight.js —— 全局「鼠标光」聚光层（跟随鼠标的柔光）
 * 移植老站 web/js/system/spotlight.js；零依赖、纯 CSS + 极小 JS，预览=导出。
 * 可调：开关 / 叠加模式 / 颜色 / 半径 / 强度 / 柔和度 / 明度。
 */
const { GlTokens } = OK.core_tokens;
const BLENDS = [
  { v: 'auto', t: '自动(随背景深浅)' }, { v: 'screen', t: '滤色(亮/融入)' }, { v: 'lighten', t: '变亮(去暗底)' },
  { v: 'soft-light', t: '柔光(柔和)' }, { v: 'overlay', t: '叠加(强对比)' },
  { v: 'plus-lighter', t: '相加(最亮)' }, { v: 'normal', t: '普通(不混合)' }
];

const hexA = GlTokens.hexA;
function isLight(h) {
  if (!h || h.indexOf('#') === -1 || h.length < 7) return false;
  const n = parseInt(h.replace('#', ''), 16);
  return (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) > 160;
}
function blendOf(p) {
  const b = p.spotBlend || 'auto';
  if (b !== 'auto') return b;
  return isLight(p.bgColor) ? 'multiply' : 'screen';
}
function bgOf(p) {
  const a = (p.spotOp != null ? p.spotOp : 70) / 100;
  const soft = p.spotSoft != null ? p.spotSoft : 70;
  return 'radial-gradient(circle, ' + hexA(p.spotColor, a) + ' 0%, ' + hexA(p.spotColor, a * 0.5) + ' ' + (soft / 2) + '%, transparent ' + soft + '%)';
}

// 预览：在 host 上建/更新聚光层，mousemove 只绑一次
function apply(host, p) {
  if (!host) return;
  if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
  let el = host.querySelector('.gl-spotlight');
  if (!el) {
    el = document.createElement('div');
    el.className = 'gl-spotlight';
    el.setAttribute('aria-hidden', 'true');
    el.style.cssText = 'position:absolute;z-index:5;pointer-events:none;border-radius:50%;transform:translate(-50%,-50%);opacity:0;transition:opacity .25s ease;will-change:left,top';
    host.appendChild(el);
    host.addEventListener('mousemove', function (e) {
      if (host._spotOff) return;
      const r = host.getBoundingClientRect();
      // 设备模拟是「真机尺寸 + transform:scale 缩小」，rect 是缩放后视觉像素、left 是布局像素，须除以缩放系数 k 才对齐光标
      const k = (host.offsetWidth && r.width) ? (r.width / host.offsetWidth) : 1;
      el.style.left = ((e.clientX - r.left) / k) + 'px';
      el.style.top = ((e.clientY - r.top) / k) + 'px';
      el.style.opacity = '1';
    });
    host.addEventListener('mouseleave', function () { el.style.opacity = '0'; });
  }
  host._spotOff = p.spotOn === false;
  el.style.width = p.spotSize + 'px';
  el.style.height = p.spotSize + 'px';
  el.style.background = bgOf(p);
  el.style.filter = 'brightness(' + ((p.spotBright != null ? p.spotBright : 100) / 100) + ')';
  el.style.mixBlendMode = blendOf(p);
  el.style.display = p.spotOn ? 'block' : 'none';
}

// 导出 CSS
function cssFor(p, sel) {
  sel = sel || '.gl-spotlight';
  return sel + '{position:absolute;z-index:5;pointer-events:none;border-radius:50%;transform:translate(-50%,-50%);opacity:0;transition:opacity .25s ease;will-change:left,top;' +
    'width:' + p.spotSize + 'px;height:' + p.spotSize + 'px;background:' + bgOf(p) + ';filter:brightness(' + ((p.spotBright != null ? p.spotBright : 100) / 100) + ');mix-blend-mode:' + blendOf(p) + ';display:' + (p.spotOn ? 'block' : 'none') + '}';
}
// 导出 JS（跟随 host 鼠标）
function jsFor(p, hostSel, elSel) {
  if (!hostSel) return ''; elSel = elSel || '.gl-spotlight';   // 宿主由组件传入；.gl-spotlight 是本件自身类名
  return "(function(){var host=document.querySelector('" + hostSel + "');var sp=document.querySelector('" + elSel + "');if(!host||!sp)return;if(" + (p.spotOn ? 'true' : 'false') + "){host.addEventListener('mousemove',function(e){var r=host.getBoundingClientRect();var k=(host.offsetWidth&&r.width)?(r.width/host.offsetWidth):1;sp.style.left=((e.clientX-r.left)/k)+'px';sp.style.top=((e.clientY-r.top)/k)+'px';sp.style.opacity='1';});host.addEventListener('mouseleave',function(){sp.style.opacity='0';});}})();";
}

const GlSpotlight = { BLENDS, hexA, isLight, blendOf, bgOf, apply, cssFor, jsFor };

OK.core_spotlight = Object.assign(OK.core_spotlight || {}, { GlSpotlight: GlSpotlight });
})(window.OKC = window.OKC || {});
