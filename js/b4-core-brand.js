(function (OK) {
'use strict';
/* ============================================================
 * glcss · core/brand.js —— 全局品牌 LOGO（唯一来源）
 * 换 logo 只改这一个文件：预览画布左上角 + 所有组件 + 导出页 一起生效。
 * 与业务模块解耦：console.js 只调用 inner()/html()/css()/injectExport()。
 * 这是「站点级品牌浮层」，不属于任何组件的 state，故不受“系统层零数值”约束——
 * 它本身就是存放 logo 数值的地方。
 * ============================================================ */
const GlBrand = {
  /* —— 开关与内容（想换 logo 改这里）—— */
  show: true,
  // 标记：内联 SVG（绿框 + 白点 + 白 G，尺寸对齐顶部导航 32px）。想用图片：把 img 填上路径即可（优先于 mark）。
  mark: '<svg viewBox="0 0 80 80" aria-hidden="true"><rect x="10" y="10" width="60" height="60" rx="8" fill="none" stroke="#10B981" stroke-width="6" stroke-linejoin="round" stroke-linecap="round" stroke-dasharray="150 90"><animate attributeName="stroke-dashoffset" from="0" to="240" dur="3s" repeatCount="indefinite"/></rect><circle r="4.5" fill="#ffffff"><animateMotion dur="3s" repeatCount="indefinite" path="M10 40 L40 70 L70 40 L40 10 Z"/></circle><text x="40" y="42" font-family="system-ui,-apple-system,Segoe UI,sans-serif" font-size="30" font-weight="800" fill="#ffffff" text-anchor="middle" dominant-baseline="central">G</text></svg>',
  img: '',             // 例：'images/logo.png'（填了就用图片替代 mark）
  text: 'Glcss.dev',   // 标记右侧文字；留 '' 则只显示图形

  /* —— 位置与尺寸（想调大小/边距改这里）—— */
  inset: 16,           // 距上 / 左边(px)——手机端(phone)用这个
  size: 32,            // 标记高度(px)——手机端用这个，与顶部导航 logo 一致
  insetLarge: 20,      // 非手机端(browser/laptop/tablet)边距（往里一点）
  sizeLarge: 34,       // 非手机端标记高度（SVG 整体 +2px）
  gap: 8,              // 标记与文字间距(px)
  color: '#ffffff',    // 文字颜色（白）
  font: 16,            // 文字字号(px)，与 body 默认一致
  weight: 800,         // 文字字重

  // 标记图形（图片或内联 SVG）
  _mark() {
    if (this.img) return '<span class="gl-brand__mark"><img src="' + this.img + '" alt=""></span>';
    return this.mark ? '<span class="gl-brand__mark">' + this.mark + '</span>' : '';
  },
  // 浮层内部（不含外层 div）：预览挂载用
  inner() {
    const t = this.text ? '<span class="gl-brand__text">' + this.text + '</span>' : '';
    return this._mark() + t;
  },
  // 完整浮层 HTML：导出注入用
  html() {
    if (!this.show) return '';
    return '<div class="gl-brand">' + this.inner() + '</div>';
  },
  // 样式。mode='canvas' → 绝对定位贴画布角；mode='export' → 固定定位贴页面角。
  css(mode) {
    const pos = mode === 'export' ? 'fixed' : 'absolute';
    let c = '.gl-brand{position:' + pos + ';top:' + this.inset + 'px;left:' + this.inset + 'px;z-index:9999;display:flex;align-items:center;gap:' + this.gap + 'px;pointer-events:none;user-select:none;line-height:1}' +
      '.gl-brand__mark{display:inline-flex;height:' + this.size + 'px;width:' + this.size + 'px;flex:0 0 auto}' +
      '.gl-brand__mark img{height:100%;width:auto;display:block}' +
      '.gl-brand__mark svg{height:100%;width:100%;display:block}' +
      '.gl-brand__text{font-family:system-ui,-apple-system,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif;font-size:' + this.font + 'px;font-weight:' + this.weight + ';letter-spacing:-.3px;color:' + this.color + ';white-space:nowrap}';
    if (mode === 'canvas') {   // 非手机端预览放大（phone 保持 inset/size）
      c += '.gl-canvas16:not([data-device="phone"]) .gl-brand{top:' + this.insetLarge + 'px;left:' + this.insetLarge + 'px}' +
        '.gl-canvas16:not([data-device="phone"]) .gl-brand__mark{height:' + this.sizeLarge + 'px;width:' + this.sizeLarge + 'px}';
    }
    return c;
  },
  // 导出注入：把 logo 塞进 html 片段与 all 整页（返回新对象，不改原 out）。
  injectExport(out) {
    if (!this.show) return out;
    const h = this.html(); if (!h) return out;
    const c = this.css('export');
    const o = Object.assign({}, out);
    if (o.html) o.html = h + o.html;
    if (o.all) {
      o.all = o.all.replace('</head>', '<style>' + c + '</style></head>');
      o.all = o.all.replace(/<body(\s[^>]*)?>/i, function (m) { return m + h; });
    }
    return o;
  }
};
GlBrand;

var __default = GlBrand;

OK.core_brand = Object.assign(OK.core_brand || {}, { GlBrand: GlBrand, default: __default });
})(window.OKC = window.OKC || {});
