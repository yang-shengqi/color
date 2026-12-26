(function (OK) {
'use strict';
/* ============================================================
 * color/preview.js —— 上传区状态（只管第一栏导入/预览切换）
 * 载入态 / 空态切换 + 色彩分布前五（点击 = 用作主色；选中色库时吸附库色）。
 * 对外接口：showLoaded(info, ctx) / showEmpty(ctx)
 *   ctx = { onUse(hex), getLib() }   由 color.js 注入（联动 + 当前色库）
 * 依赖：ladder.js（copyText）、names.js（nearest 吸附）。
 * ============================================================ */
const {  copyText  } = { copyText: OK.palette.copyText };
const {  nearest  } = OK.names;

const $ = (id) => document.getElementById(id);

function fmtSize(b) { if (!b) return ''; return b >= 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB'; }

/* 「前五」标题（清除/示例按钮在静态模板 .cl-top5__tools 里，见 pickers.js 绑定） */
const TOP = '<div class="cl-top5__head">色彩分布 · 前五</div>';

/* 空态骨架：色彩分布前五的灰显占位行 */
function skeleton() {
  const row = '<div class="cl-top5__row is-skel"><span class="cl-top5__dot"></span><span class="cl-top5__hex">，，，，，，，，</span><span class="cl-top5__track"></span><span class="cl-top5__pct">，</span><span class="cl-mini" data-primary>设为主色</span></div>';
  return TOP + row.repeat(5);
}

/* 色彩分布前五（放在隐私说明下方）：选中色库时吸附库色，点击用作主色 */
function renderTop5(palette, ctx) {
  const el = $('clTop5'); if (!el) return;
  if (!palette || !palette.length) { el.innerHTML = skeleton(); return; }
  const lib = ctx && ctx.getLib ? ctx.getLib() : null;
  el.innerHTML = TOP + palette.map((c) => {
    const m = lib ? nearest(c.hex, lib) : null;
    const shown = (lib && m) ? m.hex : c.hex;
    const pct = Math.max(c.pct * 100, 0.4);
    return '<div class="cl-top5__row" data-copy="' + shown + '" title="点击复制 ' + shown + '"><span class="cl-top5__dot" style="background:' + shown + '"></span><span class="cl-top5__hex">' + shown + '</span><span class="cl-top5__track"><span class="cl-top5__fill" style="width:' + pct.toFixed(1) + '%;background:' + shown + '"></span></span><span class="cl-top5__pct">' + (c.pct * 100).toFixed(1) + '%</span><span class="cl-mini" data-primary>设为主色</span></div>';
  }).join('');
  el.querySelectorAll('[data-copy]').forEach((r) => r.addEventListener('click', (e) => {
    /* 交互分开：单击=复制；「设为主色」→ onUse 全站联动 */
    if (e.target.closest('[data-primary]')) { if (ctx && ctx.onUse) ctx.onUse(r.dataset.copy); return; }
    copyText(r.dataset.copy);
  }));
}

function showLoaded(info, ctx) {
  const img = $('clPreviewBg'), ph = $('clPreviewPh');
  if (img && info.url) img.src = info.url;
  if (img) img.hidden = false; if (ph) ph.hidden = true;
  const nm = $('clName'); if (nm) nm.textContent = info.name || '未命名';
  const mt = $('clMeta'); if (mt) mt.textContent = (info.w && info.h ? info.w + ' × ' + info.h : '本地图片') + (info.size ? ' · ' + fmtSize(info.size) : '');
  renderTop5(info.palette, ctx);
}

function showEmpty(ctx) {
  const img = $('clPreviewBg'), ph = $('clPreviewPh');
  if (img) img.hidden = true; if (ph) ph.hidden = false;
  const nm = $('clName'); if (nm) nm.textContent = '未命名';
  const mt = $('clMeta'); if (mt) mt.textContent = '—';
  const f = $('clFile'); if (f) f.value = '';
  renderTop5(null, ctx);
}

OK.analysis = Object.assign(OK.analysis || {}, { showLoaded: showLoaded, showEmpty: showEmpty });
})(window.OKC = window.OKC || {});
