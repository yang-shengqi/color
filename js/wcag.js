(function (OK) {
'use strict';
/* ============================================================
 * color/wcag.js —— WCAG 2.2 对比度检测模块
 * 职责：主色对白底/黑底的对比度评级（AAA≥7 / AA≥4.5 / 大字·UI≥3 / 不合格）
 *       + 配色块角标 + 「换达标色」（保持色相与彩度，只调明度到最近达标档）。
 * 对外接口：
 *   · badgeHTML(hex)            配色块角标（harmony.js 引用）
 *   · render(el, hex, onFix)    检测条（配色方案尾部）
 *   · nearestPass(hex) → hex|null
 * 依赖：math.js（contrast/oklch）。评级背景：白 #ffffff / 深底 #0d0f14。
 * ============================================================ */
const {  contrast, hexToOklch, oklchHex, bestFg  } = OK.math;

const WHITE = '#ffffff', DARK = '#0d0f14';

/* 评级文案（取对比较优的一侧） */
function levelTag(r) {
  if (r >= 7) return '<b class="ok">AAA</b>';
  if (r >= 4.5) return '<b class="ok">AA</b>';
  if (r >= 3) return '<b class="mid">大字</b>';
  return '<b class="fail">不合格</b>';
}

/* 配色块角标：显示对比较优侧的等级，悬停看两组比值 */
function badgeHTML(hex) {
  const rw = contrast(hex, WHITE), rb = contrast(hex, DARK);
  const best = Math.max(rw, rb);
  const cls = best >= 4.5 ? 'ok' : best >= 3 ? 'mid' : 'fail';
  const txt = best >= 7 ? 'AAA' : best >= 4.5 ? 'AA' : best >= 3 ? '3:1' : '✗';
  return '<span class="gl-wcag__badge ' + cls + '" title="对比度：白底 ' + rw.toFixed(1) + ':1 · 黑底 ' + rb.toFixed(1) + ':1">' + txt + '</span>';
}

/* 卡内检测结果块：标题/描述/标签三段式（harmony 双层卡片下层用）
 * 注意：必须用 <span>（button/span 内不允许 div，div 会被解析器拆坏结构），块级感由 CSS display 实现 */
function cardHTML(hex) {
  const rw = contrast(hex, WHITE), rb = contrast(hex, DARK), best = Math.max(rw, rb);
  const chip = (label, pass) => '<span class="gl-chip">' + label + ' ' + (pass ? '✓' : '✗') + '</span>';
  return '<span class="cl-harm__wcag">' +
    '<span class="cl-harm__wlab">对比度 · WCAG 2.2 检测结果</span>' +
    '<span class="cl-harm__wrow">白底 ' + rw.toFixed(1) + ':1&ensp;黑底 ' + rb.toFixed(1) + ':1</span>' +
    '<span class="cl-harm__wsep"></span>' +
    '<span class="cl-harm__wtags">' + chip('正文 ≥4.5', best >= 4.5) + chip('大字 ≥3', best >= 3) + chip('UI ≥3', best >= 3) + '</span>' +
    '<span class="cl-harm__wsep"></span>' +
    '<span class="cl-harm__wbtns"><span class="cl-mini" data-primary>设为主色</span>' +
    '<span class="cl-rand" data-fix style="background:' + hex + ';color:' + bestFg(hex) + ';border-color:' + hex + '">' + (best >= 3 ? '已达标' : '换达标色') + '</span></span>' +
    '</span>';
}

/* 检测条：底色跟随主色由 color.js 的 syncRand 同类逻辑处理（此处样式走令牌） */
function render(el, hex, onFix) {
  if (!el) return;
  const rw = contrast(hex, WHITE), rb = contrast(hex, DARK), best = Math.max(rw, rb);
  const chip = (label, pass) => '<span class="gl-wcag__chip ' + (pass ? 'ok' : 'no') + '">' + label + ' ' + (pass ? '✓' : '✗') + '</span>';
  const needFix = best < 3;
  el.innerHTML =
    '<span class="gl-wcag__lab">对比度 · WCAG 2.2</span>' +
    '<span class="gl-wcag__pair">白底 ' + rw.toFixed(1) + ':1 ' + levelTag(rw) + '</span>' +
    '<span class="gl-wcag__pair">黑底 ' + rb.toFixed(1) + ':1 ' + levelTag(rb) + '</span>' +
    chip('正文 ≥4.5', best >= 4.5) +
    chip('大字 ≥3', best >= 3) +
    chip('UI ≥3', best >= 3) +
    '<button type="button" class="gl-wcag__fix"' + (needFix ? '' : ' data-ok') + '>' + (needFix ? '换达标色' : '已达标') + '</button>';
  el.onclick = (e) => { if (e.target.closest('.gl-wcag__fix') && onFix) onFix(needFix); };
}

/* 换达标色：保持 H/C，向最近的达标明度逼近（对比较优侧 ≥4.5） */
function nearestPass(hex) {
  const [L, C, H] = hexToOklch(hex);
  if (Math.max(contrast(hex, WHITE), contrast(hex, DARK)) >= 4.5) return hex;
  for (let step = 1; step <= 50; step++) {
    for (const dir of [1, -1]) {
      const nl = Math.min(1, Math.max(0, L + dir * step * 0.01));
      const cand = oklchHex(nl, C, H);
      if (Math.max(contrast(cand, WHITE), contrast(cand, DARK)) >= 4.5) return cand;
    }
  }
  return null;
}

OK.wcag = Object.assign(OK.wcag || {}, { badgeHTML: badgeHTML, cardHTML: cardHTML, render: render, nearestPass: nearestPass });
})(window.OKC = window.OKC || {});
