(function (OK) {
'use strict';
/* ============================================================
 * color/harmony.js —— 配色方案（和声）模块
 * 主色 → OKLCH 色相环经典关系；每块标注 HEX + 角色/角度 + 色库匹配名。
 * 对外接口：
 *   · RULES
 *   · renderRules(el, active, onPick)
 *   · render(el, hex, ruleKey, libKey)
 * 依赖：math.js（算法）、names.js（色库匹配）、system/toast.js。全程无衬线。
 * ============================================================ */
const {  hexToOklch, oklchHex, fgTinted, lightnessLadder, grayLadder  } = OK.math;
const {  nearest, libLabel  } = OK.names;
const {  toast  } = { toast: OK.toast };
const initTabs = OK.tabs.init;
const {  badgeHTML, cardHTML, nearestPass  } = OK.wcag;
const {  RULES, schemeOf  } = { RULES: OK.schemes.RULES, schemeOf: OK.schemes.schemeOf, getColors: OK.ds.getColors, familyIndex: OK.fams.familyIndex, FAM_TABS: OK.fams.FAM_TABS, LIB_TABS: OK.ds.LIB_TABS };

function schemeColors(hex, ruleKey, libKey) {
  if (!hex) return [hex || '#10B981'];
  if (ruleKey === 'ladder') return lightnessLadder(hex).slice(0, 5).map((c) => c.hex);
  if (ruleKey === 'gray') return grayLadder(hex).slice(0, 5).map((c) => c.hex);
  if (ruleKey === 'mono') {
    const [L, , H] = hexToOklch(hex);
    return [hex, oklchHex(L, 0, H)];
  }
  const r = RULES.find((x) => x.key === ruleKey) || RULES[1];
  const cols = schemeOf(hex, r.key);
  return libKey ? cols.map((c) => { const m = nearest(c, libKey); return (m && m.hex) || c; }) : cols;
}
function copy(hex) {
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(hex).then(() => toast('已复制 ' + hex), () => toast('已复制 ' + hex));
  else toast('已复制 ' + hex);
}
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function renderRules(el, activeKey) {
  if (!el) return;
  if (!RULES.some((r) => r.key === activeKey)) activeKey = RULES[0].key;   /* 未匹配（含 undefined/外键）兜底，药丸有落点 */
  el.innerHTML = RULES.map((r) => '<button type="button"' + (r.key === activeKey ? ' class="is-active"' : '') + ' data-rule="' + r.key + '">' + r.name + '</button>').join('');
  initTabs(el);   /* 全站标准 tab：滑动药丸由 system/tabs.js 管理 */
}

function render(el, hex, ruleKey, libKey, onFix, onUse) {
  if (!el) return;
  if (!hex) { el.innerHTML = ''; return; }
  const r = RULES.find((x) => x.key === ruleKey) || RULES[0];
  /* 灰度（mono）：两张卡——主色原色 + 主色的灰度（清零彩度）；不做色库吸附（灰度必须保持灰） */
  let cols, roles, isMonoMode = false;
  if (r.key === 'mono') {
    const [L, , H] = hexToOklch(hex);
    cols = [hex, oklchHex(L, 0, H)];
    roles = ['主色', '灰度'];
    isMonoMode = true;
  } else {
    cols = schemeOf(hex, r.key);
    roles = r.roles;
  }
  const libName = libLabel(libKey);
  const cells = cols.map((c, i) => {
    /* 色库吸附：选了色库 → 色卡颜色直接用色库最近色（换色库即换颜色；灰度卡按明度就近吸附，保持灰阶结构）；无限制 → 纯色相旋转色 */
    const m = nearest(c, libKey);
    const shown = (libKey && m) ? m.hex : c;
    const hue = Math.round(hexToOklch(shown)[2]) || 0;
    const role = roles[i] || r.name;
    const roleLine = isMonoMode ? role : (r.offsets[i] === 0 ? role : role + ' ' + (r.offsets[i] > 0 ? '+' : '') + r.offsets[i] + '°') + '（实 ' + hue + '°）';
    const nameLine = m ? (m.name + (m.exact ? '' : ' ' + m.similarity) + ' · ' + libName) : libName;
    return '<button type="button" class="cl-harm__cell" data-copy="' + shown + '" title="复制 ' + shown + '">' +
      '<span class="cl-harm__face" style="background:' + shown + ';color:' + fgTinted(shown) + '">' +
      badgeHTML(shown) +
      '<span class="cl-harm__tile"></span>' +
      '<span class="cl-harm__info">' +
      '<b class="cl-harm__hex">' + shown + '</b>' +
      '<span class="cl-harm__role">' + esc(roleLine) + '</span>' +
      '<span class="cl-harm__name">' + esc(nameLine) + '</span>' +
      '</span>' +
      '</span>' +
      '<span class="cl-harm__meta">' + cardHTML(shown) + '</span>' +
      '</button>';
  }).join('');
  el.innerHTML = '<div class="cl-harm__strip">' + cells + '</div>';
  el.querySelectorAll('.cl-harm__cell').forEach((b) => b.addEventListener('click', (e) => {
    /* 交互分开：单击=复制；「设为主色」→ onUse；「换达标色」→ onFix（全站联动） */
    if (e.target.closest('[data-fix]')) {
      const fixed = nearestPass(b.dataset.copy);
      if (fixed && fixed !== b.dataset.copy) { if (onFix) onFix(fixed); }   // 已达标（返回原色）不动主色
      else if (!fixed) toast('当前色相/标识下无达标明度，请换色后再试');
      return;
    }
    if (e.target.closest('[data-primary]')) { if (onUse) onUse(b.dataset.copy); return; }
    copy(b.dataset.copy);
  }));
}

OK.harm = Object.assign(OK.harm || {}, { schemeColors: schemeColors, renderRules: renderRules, render: render });
})(window.OKC = window.OKC || {});
