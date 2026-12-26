/* oklch-color · palette.js —— classic 命名空间件（依赖按 <script> 顺序，勿改） */
(function (OK) {
'use strict';
/* js/palette.js —— 色卡 UI 复用件：swatch 生成 / 复制 / 对比度徽章 */
const {readableFg, wcag} = OK.oklch;

function copyText(t, done) {
  if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(t).then(done, done); return; }
  const ta = document.createElement('textarea'); ta.value = t; ta.style.position = 'fixed'; ta.style.opacity = '0';
  document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); } catch (e) {} document.body.removeChild(ta); done();
}
function swatch(hex, tag, sub, opts) {
  opts = opts || {};
  const w = wcag(hex);
  const badge = opts.badge ? '<span class="oc-wcag oc-wcag--' + w.level + '">' + w.level + '</span>' : '';
  return '<button type="button" class="oc-swatch" data-copy="' + hex + '" style="background:' + hex + ';color:' + readableFg(hex) + '">' +
    badge + '<span class="oc-swatch__tag">' + tag + '</span><b>' + hex + '</b><small>' + sub + '</small></button>';
}
function bindCopy(el, cb) {
  [].forEach.call(el.querySelectorAll('.oc-swatch'), b => b.addEventListener('click', () => {
    const tagEl = b.querySelector('b'); const done = () => { if (cb) cb(b.dataset.copy, b); else { const o = tagEl.textContent; tagEl.textContent = '已复制'; setTimeout(() => { tagEl.textContent = o; }, 900); } };
    copyText(b.dataset.copy, done);
  }));
}
function validHex(v) {
  v = (v || '').trim();
  if (/^#[0-9a-fA-F]{6}$/.test(v)) return v.toUpperCase();
  if (/^#?[0-9a-fA-F]{3}$/.test(v)) { v = v.replace('#', ''); return '#' + v.split('').map(c => c + c).join('').toUpperCase(); }
  if (/^[0-9a-fA-F]{6}$/.test(v)) return '#' + v.toUpperCase();
  return null;
}

OK.palette = Object.assign(OK.palette || {}, { copyText, swatch, bindCopy, validHex });
})(window.OKC = window.OKC || {});
