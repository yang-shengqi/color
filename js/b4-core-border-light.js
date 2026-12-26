(function (OK) {
'use strict';
/* ============================================================
 * glcss · core/border-light.js —— 边框灯（全站共用·系统层）
 * 效果：鼠标跟随的发光边框环（radial mask 只点亮靠近鼠标那段边）。
 * 【系统层规则·边框粗细"内外加"】厚度 T 一律居中压边：inset:-T/2 + border:T + radius:R+T/2，
 *   一半朝内一半朝外，卡片/组件外尺寸不变——禁止只朝内(inset:0)或只朝外(outline)。
 * 只放逻辑，所有可调值(on/width/color/opacity/reveal/radius)由调用方(state)传入，不写死。
 * ============================================================ */
const { GlTokens } = OK.core_tokens;
const { hexA } = GlTokens;
const kebab = (o) => Object.entries(o).map(([k, v]) => k.replace(/([A-Z])/g, '-$1').toLowerCase() + ':' + v).join(';');

const GlBorderLight = {
  // 居中压边的环样式（预览内联 / 导出 CSS 共用）
  // 关键：环是「有 border 的卡片」的子元素，绝对定位 inset 以 padding 盒为基准，须再外移「卡片自身边框宽 cb」，
  //   才能让厚度 T 的环重新压在卡片外沿正中（内外各 T/2）——否则整圈落进边框内侧＝丢掉内外加＝被盖住看不见。
  ringStyle(s) {
    // 数值一律由调用方(state)提供，core 不写死任何可调默认
    const t = Number(s.borderLightWidth);
    const cb = Number(s.cardBorder || 0);
    const R = Number(s.radius);
    const a = Number(s.borderLightOpacity) / 100;
    return {
      position: 'absolute', inset: (-(cb + t / 2)) + 'px',
      border: t + 'px solid ' + hexA(s.borderLightColor, a),
      borderRadius: (R + cb + t / 2) + 'px', pointerEvents: 'none',
      opacity: '0', transition: 'opacity .3s ease', zIndex: '6'
    };
  },
  // 预览：环样式 + 挂一次 mousemove（委托在 host，靠 host.__glBl 去重），reveal 半径实时同步
  mount(host, ring, s) {
    if (!host || !ring) return;
    ring.style.cssText = kebab(this.ringStyle(s));
    if (s.borderLightOn === false) { ring.style.opacity = '0'; return; }
    if (!host.__glBl) {
      host.__glBl = true;
      host.addEventListener('mousemove', (e) => {
        const r = host.getBoundingClientRect(); if (!r.width) return;
        const x = e.clientX - r.left, y = e.clientY - r.top;
        const rad = Number(host.__glBlReveal) / 2;
        const mask = 'radial-gradient(circle ' + rad + 'px at ' + x + 'px ' + y + 'px, #000 0%, #000 40%, transparent 72%)';
        ring.style.webkitMaskImage = mask; ring.style.maskImage = mask; ring.style.opacity = '1';
      });
      host.addEventListener('mouseleave', () => { ring.style.opacity = '0'; });
    }
    host.__glBlReveal = s.borderLightReveal;
  },
  // 导出 CSS（字面色值，不依赖令牌）
  css(ringSel, s) { return ringSel + '{' + kebab(this.ringStyle(s)) + '}'; },
  // 导出 JS（自带 mousemove 遮罩，reveal 半径由调用方传入后烘焙成字面）
  js(hostSel, ringSel, s) {
    const rad = Number(s.borderLightReveal) / 2;
    return '(function(){var h=document.querySelector(' + JSON.stringify(hostSel) + '),g=document.querySelector(' + JSON.stringify(ringSel) + ');if(!h||!g)return;'
      + 'h.addEventListener("mousemove",function(e){var r=h.getBoundingClientRect();if(!r.width)return;var x=e.clientX-r.left,y=e.clientY-r.top;'
      + 'var m="radial-gradient(circle ' + rad + 'px at "+x+"px "+y+"px, #000 0%, #000 40%, transparent 72%)";g.style.webkitMaskImage=m;g.style.maskImage=m;g.style.opacity="1";});'
      + 'h.addEventListener("mouseleave",function(){g.style.opacity="0";});})();';
  }
};
GlBorderLight;

var __default = GlBorderLight;

OK.core_border_light = Object.assign(OK.core_border_light || {}, { GlBorderLight: GlBorderLight, default: __default });
})(window.OKC = window.OKC || {});
