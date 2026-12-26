(function (OK) {
'use strict';
/* glcss · ui/facet/pattern.js —— 图案面板（可平铺，算法在 core/pattern.js） */
const { GlPattern } = OK.core_pattern;

const GlFacetPattern = {
  id: 'pattern', label: '图案',
  // 数值已移至各组件 state（本 facet 只保留控件与逻辑，零默认数值）
  controls: [
    { key: 'patternOn', label: '图案开关', type: 'toggle' },
    { key: 'pattern', label: '图案预设', type: 'select', options: GlPattern.types, disableIf: (s) => s.patternOn === false },
    { key: 'patternColor', label: '图案颜色', type: 'color', disableIf: (s) => s.patternOn === false },
    { key: 'patternStroke', label: '图案粗细', type: 'range', min: 1, max: 20, step: 1, unit: 'px', disableIf: (s) => s.patternOn === false },
    { key: 'patternOp', label: '图案可见度', type: 'range', min: 0, max: 100, step: 1, unit: '%', disableIf: (s) => s.patternOn === false },
    { key: 'patternSize', label: '图案大小', type: 'range', min: 8, max: 120, step: 1, unit: 'px', disableIf: (s) => s.patternOn === false },
    { key: 'patternGap', label: '图案间距', type: 'range', min: 0, max: 60, step: 1, unit: 'px', disableIf: (s) => s.patternOn === false },
    { key: 'patternDir', label: '图案方向', type: 'range', min: 0, max: 360, step: 1, unit: '°', disableIf: (s) => s.patternOn === false },
    { key: 'patternBright', label: '图案明度', type: 'range', min: 0.2, max: 2, step: 0.05, disableIf: (s) => s.patternOn === false },
    { key: 'patternBlur', label: '图案模糊', type: 'range', min: 0, max: 8, step: 0.5, unit: 'px', disableIf: (s) => s.patternOn === false }
  ],
  onChange(key, value, s) {
    const changed = [];
    if (key === 'pattern' && value === 'lines' && (s.patternDir == null || s.patternDir === 0)) { s.patternDir = 45; changed.push('patternDir'); }
    return changed;
  },
  apply(ctx, s) {
    const { screen } = ctx;
    let pat = screen.querySelector('.gl-pattern');
    if (s.patternOn !== false && s.pattern !== 'none') {
      if (!pat) { pat = document.createElement('div'); pat.className = 'gl-pattern'; screen.appendChild(pat); }
      const pd = GlPattern.css(s);
      pat.style.backgroundImage = pd.img; pat.style.backgroundSize = pd.size; pat.style.backgroundPosition = pd.pos;
      pat.style.filter = `brightness(${s.patternBright != null ? s.patternBright : 1})` + (s.patternBlur ? ` blur(${s.patternBlur}px)` : '');
      if (pd.oversize) { pat.style.inset = '-100%'; pat.style.transformOrigin = 'center center'; pat.style.transform = pd.transform; }
      else { pat.style.inset = ''; pat.style.transform = ''; pat.style.transformOrigin = ''; }
    } else if (pat) { pat.remove(); }
  },
  exportHtml(s) {
    if (!(s.patternOn !== false && s.pattern !== 'none')) return '';
    const pd = GlPattern.css(s);
    const lay = pd.oversize ? `position:absolute;inset:-100%;transform:${pd.transform};transform-origin:center center;` : 'position:absolute;inset:0;';
    // 修复：SVG 图案的 background-image 是 url("data:…")，内层双引号会截断 style="…" 属性 → 转义为 &quot;（预览走 JS 赋值，不受影响）
    const styleVal = lay + 'background-image:' + pd.img + ';background-size:' + pd.size + ';background-position:' + pd.pos + ';filter:brightness(' + (s.patternBright != null ? s.patternBright : 1) + ')' + (s.patternBlur ? ' blur(' + s.patternBlur + 'px)' : '');
    return '\n<div class="gl-pattern" style="' + styleVal.replace(/"/g, '&quot;') + '"></div>';
  }
};
GlFacetPattern;

var __default = GlFacetPattern;

OK.facet_pattern = Object.assign(OK.facet_pattern || {}, { GlFacetPattern: GlFacetPattern, default: __default });
})(window.OKC = window.OKC || {});
