(function (OK) {
'use strict';
/* glcss · ui/facet/hover.js —— 悬停（系统层共享模块）：3D 倾斜 + 镜面高光（引擎 core/tilt.js）。
 * 「加到哪个 tab 就对哪个 tab 起作用」：作用于组件指定目标（默认 .gl-card，可传 sel）。零默认数值。 */
const { GlTilt } = OK.core_tilt;

const tiltOn = (s) => s.tiltOn !== false;
const glareOn = (s) => s.tiltOn !== false && s.glareOn !== false;

const GlFacetHover = {
  id: 'hover', label: '悬停',
  controls: [
    { key: 'tiltOn', label: '3D倾斜', type: 'toggle' },
    { key: 'tiltSensitivity', label: '倾斜灵敏度', type: 'range', min: 4, max: 40, step: 1, unit: '°', showIf: tiltOn },
    { key: 'tiltPerspective', label: '透视景深', type: 'range', min: 400, max: 2400, step: 50, unit: 'px', showIf: tiltOn },
    { key: 'tiltLift', label: '悬停抬升', type: 'range', min: 0, max: 40, step: 1, unit: 'px', showIf: tiltOn },
    { key: 'tiltScale', label: '悬停缩放', type: 'range', min: 1, max: 1.2, step: 0.01, unit: 'x', showIf: tiltOn },
    { key: 'tiltDuration', label: '回弹时长', type: 'range', min: 0.2, max: 1, step: 0.02, unit: 's', showIf: tiltOn },
{ key: 'tiltOffsetX', label: 'X 轴偏移', type: 'range', min: -160, max: 160, step: 2, unit: 'px', showIf: tiltOn },
{ key: 'tiltOffsetY', label: 'Y 轴偏移', type: 'range', min: -160, max: 160, step: 2, unit: 'px', showIf: tiltOn },
    { key: 'glareOn', label: '镜面高光', type: 'toggle', showIf: tiltOn },
    { key: 'glareColor', label: '高光颜色', type: 'color', showIf: glareOn },
    { key: 'glareOpacity', label: '高光强度', type: 'range', min: 0, max: 100, step: 2, unit: '%', showIf: glareOn }
  ],
  sync(target, glareEl, s, sel) {
    if (!sel) return;   // 目标选择器由组件传入
    Object.entries(GlTilt.datasetAttrs(s)).forEach(([k, v]) => target.setAttribute(k, v));
    if (glareEl) glareEl.style.display = (s.glareOn && s.tiltOn) ? '' : 'none';
    let styleEl = document.getElementById('gl-hover-tilt');
    if (!styleEl) { styleEl = document.createElement('style'); styleEl.id = 'gl-hover-tilt'; document.head.appendChild(styleEl); }
    styleEl.textContent = GlTilt.baseStyle(s, sel);
    if (!document.getElementById('gl-hover-tilt-js')) {
      const sc = document.createElement('script'); sc.id = 'gl-hover-tilt-js';
      sc.textContent = GlTilt.runtime(sel, sel);
      document.body.appendChild(sc);
    }
  },
  attrs(s) { return GlTilt.datasetAttrs(s); },
  css(s, sel) { return sel ? GlTilt.baseStyle(s, sel) : ''; },
  js(s, sel) { return sel ? GlTilt.runtime(sel, sel) : ''; }
};
GlFacetHover;

var __default = GlFacetHover;

OK.facet_hover = Object.assign(OK.facet_hover || {}, { GlFacetHover: GlFacetHover, default: __default });
})(window.OKC = window.OKC || {});
