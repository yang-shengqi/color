(function (OK) {
'use strict';
/* ============================================================
 * glcss · core/text.js —— 标题/描述文字样式（纯逻辑，零 DOM）
 * 忠实移植老站 web/js/system/text-style.js（ToolHubTextStyle）。
 * 8 款跟随系统字体栈；titleStyle/descStyle 返回可直接内联的样式对象；
 * titleCss/descCss 供导出（同一真源）。
 * ============================================================ */

const { GlTokens } = OK.core_tokens;
const { num } = GlTokens;
// 四向外边距平铺键 → CSS margin（pre: 'title' | 'desc'）
const m4 = (p, pre) => `${num(p[pre + 'MT'], 0)}px ${num(p[pre + 'MR'], 0)}px ${num(p[pre + 'MB'], 0)}px ${num(p[pre + 'ML'], 0)}px`;

const FONTS = [
  { v: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "PingFang SC", "Microsoft YaHei", sans-serif', t: '无衬线' },
  { v: 'Georgia, "Times New Roman", "Songti SC", "SimSun", serif', t: '衬线' },
  { v: '"SF Mono", "Cascadia Code", Consolas, "Liberation Mono", Menlo, monospace', t: '等宽' },
  { v: '"Songti SC", SimSun, "STSong", "Noto Serif SC", "Source Han Serif SC", serif', t: '宋体' },
  { v: '"Yuanti SC", "圆体-简", "HYQiHei", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif', t: '圆体' },
  { v: '"Segoe Print", "Bradley Hand", "Chalkboard SE", "Comic Sans MS", cursive', t: '手写体' },
  { v: '"Snell Roundhand", "Apple Chancery", "Lucida Handwriting", "Palace Script MT", cursive', t: '花体' },
  { v: 'Impact, "Papyrus", "Trattatello", fantasy', t: '装饰体' }
];

const ALIGN = [{ v: 'left', t: '左对齐' }, { v: 'center', t: '居中' }, { v: 'right', t: '右对齐' }];

function titleStyle(p) {
  return {
    margin: m4(p, 'title'),
    fontFamily: p.fontFamily, fontSize: p.textFluid === false ? `${p.h1Size}px` : `clamp(${Math.round(p.h1Size * 0.36)}px, 5cqw, ${p.h1Size}px)`,
    lineHeight: p.lineHeight, letterSpacing: `${p.letterSpacing}px`, fontWeight: p.h1Weight,
    color: p.textColor, width: '100%', textAlign: p.align, overflowWrap: 'break-word',
    display: p.titleOn === false ? 'none' : 'block'
  };
}
function descStyle(p) {
  return {
    margin: m4(p, 'desc'), maxWidth: '54ch',
    fontFamily: p.descFontFamily, fontSize: p.textFluid === false ? `${p.descFontSize}px` : `clamp(${Math.round(p.descFontSize * 0.62)}px, ${(p.descFontSize * 0.24).toFixed(2)}cqw, ${p.descFontSize}px)`, fontWeight: p.descFontWeight,
    letterSpacing: `${p.descLetterSpacing}px`, lineHeight: p.descLineHeight, color: p.textDescColor,
    textAlign: p.descAlign || 'center',
    display: p.descOn === false ? 'none' : 'block'
  };
}

// 导出 CSS（sel 为元素选择器）
function titleCss(p, sel) {
  const s = titleStyle(p);
  return `${sel}{margin:${s.margin};font-family:${s.fontFamily};font-size:${s.fontSize};line-height:${s.lineHeight};letter-spacing:${s.letterSpacing};font-weight:${s.fontWeight};color:${s.color};width:100%;text-align:${s.textAlign};overflow-wrap:break-word;display:${s.display}}`;
}
function descCss(p, sel) {
  const s = descStyle(p);
  return `${sel}{margin:${s.margin};max-width:${s.maxWidth};font-family:${s.fontFamily};font-size:${s.fontSize};font-weight:${s.fontWeight};letter-spacing:${s.letterSpacing};line-height:${s.lineHeight};color:${s.color};text-align:${s.textAlign};display:${s.display}}`;
}

const GlText = { FONTS, ALIGN, titleStyle, descStyle, titleCss, descCss };

OK.core_text = Object.assign(OK.core_text || {}, { GlText: GlText });
})(window.OKC = window.OKC || {});
