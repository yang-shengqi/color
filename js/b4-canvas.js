(function (OK) {
'use strict';
/* ============================================================
 * color/canvas.js —— 主视觉画布引擎 v3（GlConsole 标准模块）
 * 复用 app.html 成熟控制台：tab 分页（背景/渐变/动画/图案/效果）+ gl-cell 控件
 * （select 下拉 / toggle 开关 / range 滑杆 / color 取色 / colorArray 颜色组 / nineDir 九点）。
 * 进入模块 → 打开开关 → 功能生效，全部由 GlConsole 引擎驱动，本文件只做：
 *   · pvDefaults(hex)      默认状态
 *   · mvModule             模块定义（masterTabs + layers + apply + export）
 *   · render(canvas, hex, pv)   渲染画布（apply 调它）
 * 依赖：math.js、core/brand.js、core/animations.js（GlAnim，hero 四种）、core/pattern.js（GlPattern，hero 图案）。
 * ============================================================ */
const { hexToOklch, oklchHex, lightnessLadder, clamp } = OK.math;
const { GlBrand } = OK.core_brand;
const { GlAnim } = OK.core_animations;
const { GlPattern } = OK.core_pattern;
const { GlFacetTitle } = OK.facet_title;
const { GlFacetDesc } = OK.facet_desc;
const { GlFacetBadge } = OK.facet_badge;
const { GlFacetButton } = OK.facet_button;
const { schemeColors } = OK.harm;
const { LIB_TABS, FAM_TABS, getColors, RULES } = OK.libsdata;

/* ── 画布品牌 LOGO：全站唯一真源 core/brand.js ── */
function mountBrand(screen) {
  if (!screen) return;
  let st = document.getElementById('gl-brand-style');
  const inner = GlBrand.show ? GlBrand.inner() : '';
  if (!inner) { if (st) st.textContent = ''; const ex = screen.querySelector(':scope > .gl-brand'); if (ex) ex.remove(); return; }
  if (!st) { st = document.createElement('style'); st.id = 'gl-brand-style'; document.head.appendChild(st); }
  st.textContent = GlBrand.css('canvas');
  let b = screen.querySelector(':scope > .gl-brand');
  if (!b) { b = document.createElement('div'); b.className = 'gl-brand'; screen.appendChild(b); }
  b.innerHTML = inner;
}

/* ── 预设定义（全部喂 gl-tabbar，结构统一） ── */
const GRAD_MODES = [
  { id: 'aurora', label: '极光' },
  { id: 'mesh', label: '网格' },
  { id: 'glossy', label: '光泽' },
];
/* 方向 9 点： anchor=[x%,y%] 径向圆心；angle 线性角度（从对侧穿过中心） */
const DIR9 = [
  { id: 'tl', label: '左上', ax: 22, ay: 28, ang: 135 },
  { id: 'tc', label: '上',   ax: 50, ay: 24, ang: 180 },
  { id: 'tr', label: '右上', ax: 78, ay: 28, ang: 225 },
  { id: 'ml', label: '左',   ax: 26, ay: 50, ang: 90 },
  { id: 'c',  label: '中心', ax: 50, ay: 50, ang: 135 },
  { id: 'mr', label: '右',   ax: 74, ay: 50, ang: 270 },
  { id: 'bl', label: '左下', ax: 22, ay: 78, ang: 45 },
  { id: 'bc', label: '下',   ax: 50, ay: 76, ang: 0 },
  { id: 'br', label: '右下', ax: 78, ay: 78, ang: 315 },
];

function pvDefaults(hex) {
  /* 渐变层：跟随色卡区（rule=配色规则 / lib=色库吸附 / fam=色系联动）；标题/描述/按钮/徽章四层复用系统 facet 契约 */
  return {
    hex, rule: 'ladder', lib: '', fam: 'all',
    colors: gradPool(hex, 'ladder', '', 'all'), colorsCount: 3,
    bgOn: true, bgTransparent: false,
    gradOn: true, mode: 'mesh', ang: 135,
    hue: 0, lum: 180, sat: 180, blur: 24,
    animOn: true, anim: 'B', animSpeed: 1,
    patOn: true, pattern: 'cross', patColor: '#ffffff', patSize: 1, patDir: 45, patGap: 12, patOp: 10,
    mask: true, hover: true, click: true,
    /* 标题 */
    titleOn: true, titleText: 'Bring your palette to a real hero', textColor: '#ffffff',
    fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "PingFang SC", "Microsoft YaHei", sans-serif',
    h1Size: 56, h1Weight: 700, letterSpacing: -1, lineHeight: 1.08, align: 'center',
    titleLock: false, titleMT: 0, titleMR: 0, titleMB: 14, titleML: 0,
    titleAnimOn: false, titleAnimType: 'scan', titleAnimGran: 'char', titleAnimLoop: true, titleAnimDur: 2.5, titleAnimStagger: 0.05, titleAnimBlur: 12, titleAnimDir: 'left', titleAnimCaret: 0.7, titleAnimShineSize: 14, titleAnimShineBlur: 0, titleAnimShineColor: '#0b0b14', titleAnimJitAngle: 4, titleAnimFloHeight: 10, titleAnimGlow: 12,
    /* 描述 */
    descOn: true, descText: 'Primary color drives gradient, buttons, pattern & glow, tune everything live in the console.',
    textDescColor: 'rgba(248,250,252,0.76)',
    descFontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "PingFang SC", "Microsoft YaHei", sans-serif',
    descFontSize: 17, descFontWeight: 400, descLetterSpacing: 0, descLineHeight: 1.6, descAlign: 'center',
    descLock: false, descMT: 0, descMR: 0, descMB: 24, descML: 0,
    /* 徽章 */
    badgeOn: true, badgeText: 'GLCSS · HERO', badgeBg: '#ffffff', badgeOp: 10, badgeBlur: 6, badgeColor: '#ffffff',
    badgeFontFamily: 'system-ui, -apple-system, "Segoe UI", sans-serif', badgeFontSize: 12, badgeFontWeight: 600, badgeLetterSpacing: 0, badgeRadius: 999, badgeAlign: 'center',
    badgeLock: false, badgeMT: 0, badgeMR: 0, badgeMB: 18, badgeML: 0,
    /* 按钮（hero=2：主按钮实心、副按钮玻璃） */
    btnOn: true, btnCount: 2,
    btn1_name: 'Primary', btn1_text: 'Get Started', btn1_bg: '#ffffff', btn1_color: '#0f172a', btn1_w: 0, btn1_h: 0, btn1_radius: 10, btn1_padT: 9, btn1_padR: 17, btn1_padB: 9, btn1_padL: 17, btn1_mt: 0, btn1_mr: 0, btn1_mb: 0, btn1_ml: 0, btn1_borderWidth: 0, btn1_borderColor: '#ffffff', btn1_opacity: 100, btn1_blur: 0,
    btn2_name: 'Secondary', btn2_text: 'Learn More', btn2_bg: '#0d0f14', btn2_color: '#ffffff', btn2_w: 0, btn2_h: 0, btn2_radius: 10, btn2_padT: 9, btn2_padR: 17, btn2_padB: 9, btn2_padL: 17, btn2_mt: 0, btn2_mr: 0, btn2_mb: 0, btn2_ml: 0, btn2_borderWidth: 0, btn2_borderColor: '#0d0f14', btn2_opacity: 100, btn2_blur: 0,
    btnAlign: 'center', btnLock: false,
    btnFontFamily: 'system-ui, -apple-system, "Segoe UI", sans-serif', btnFontSize: 14, btnFontWeight: 400, btnLetterSpacing: 0,
    tryOn: false, tryText: '',
    btnHoverOn: true, btnHoverType: 'shrink', btnHoverBright: 15, btnHoverBg: '#10B981', btnHoverColor: '#ffffff', btnHoverDir: 'left', btnHoverScale: 92, btnHoverShineColor: '#edccff', btnHoverShineDur: 0.8, btnHoverLift: 4, btnHoverShadow: 18, btnHoverJitter: 3, btnActiveOn: true,
    btnClickType: 'shrink', btnClickShrink: 90, btnClickColor: '#edccff', btnClickShineDur: 0.6,
    btnSparkColors: ['#26ccff', '#a25afd', '#ff5e7b', '#88ff5a'], btnParticleColors: ['#26ccff', '#a25afd', '#ff5e7b', '#88ff5a'], btnBubbleColors: ['#26ccff', '#a25afd', '#ff5e7b', '#88ff5a'], btnRippleColors: ['#26ccff', '#a25afd', '#ff5e7b', '#88ff5a'],
  };
}

/* ── 色彩变换：色相 0-360°旋转 / 明度 180=不变 / 饱和度 180=不变 ── */
function tint(hex, pv) {
  const [L, C, H] = hexToOklch(hex);
  const L2 = clamp(L + (pv.lum - 180) / 180 * 0.28, 0, 1);
  const C2 = clamp(C * (pv.sat / 180), 0, 0.37);
  return oklchHex(L2, C2, (H + pv.hue) % 360);
}
function tuned(colors, pv) { return (colors || []).map((c) => tint(c, pv)); }

/* ── 渐变背景串（模式 × 9 点 × 方向开关 × 颜色组） ── */
/* ── 渐变背景串（角度 × 模式 × 颜色组，支持 5 色阶梯） ── */
function gradStops(colors) {
  const n = colors.length;
  if (n < 2) return colors[0] || '';
  return colors.map((c, i) => `${c} ${Math.round((i / (n - 1)) * 100)}%`).join(', ');
}
/* 渐变颜色池：配色派生（主色占独立一栏，不入池）；辅色行 = 派生辅色（≤4），去重。
 * 明度/灰度阶梯 = 主色+4，辅色行正好 4 格；其它配色按派生数。色系吸附照常。 */
function gradPool(hex, rule, lib, fam, acc, tint) {
  const cols = schemeColors(hex, rule, lib || '').slice(1);
  const out = [];
  if (acc && !out.includes(acc)) out.push(acc);
  cols.forEach((c) => { if (!out.includes(c)) out.push(c); });
  if (fam && fam !== 'all') {
    const pool = getColors(lib || 'all', fam, 'light').map((x) => x.hex);
    if (pool.length) {
      return out.map((c) => {
        const [L1, C1, H1] = hexToOklch(c);
        let best = c, bd = Infinity;
        pool.forEach((p) => { const [L2, C2, H2] = hexToOklch(p); const d = Math.abs(L1 - L2) * 2 + Math.abs(C1 - C2) + Math.min(Math.abs(H1 - H2), 360 - Math.abs(H1 - H2)) / 180; if (d < bd) { bd = d; best = p; } });
        return best;
      }).filter((c, i, a) => a.indexOf(c) === i).slice(0, 4);
    }
  }
  return tuned(out, tint || { hue: 0, lum: 180, sat: 180 }).slice(0, 4);
}
function angCenter(ang) { const r = (ang * Math.PI) / 180; return [50 + 28 * Math.cos(r), 50 - 28 * Math.sin(r)]; }
function gradientCSS(colors, pv, deep) {
  const ang = Number(pv.ang) || 0;
  const [cx, cy] = angCenter(ang);
  const [c1, c2, c3] = [colors[0] || deep, colors[1] || colors[0] || deep, colors[2] || colors[0] || deep];
  if (pv.mode === 'aurora') return `linear-gradient(${ang}deg, ${gradStops(colors)}),radial-gradient(46% 58% at ${cx.toFixed(1)}% ${cy.toFixed(1)}%, ${c1} 0, transparent 64%),${deep}`;
  if (pv.mode === 'mesh') return `radial-gradient(36% 46% at ${cx.toFixed(1)}% ${cy.toFixed(1)}%, ${c1} 0, transparent 72%),radial-gradient(36% 46% at ${(100 - cx).toFixed(1)}% ${(cy + 6).toFixed(1)}%, ${c2} 0, transparent 72%),radial-gradient(42% 54% at 50% ${(100 - cy).toFixed(1)}%, ${c3} 0, transparent 72%),${deep}`;
  return `linear-gradient(${ang}deg, ${c1} 0, ${deep} 52%, ${c2} 100%)`;
}

/* ── 渲染主视觉 ── */
/* 效果开关键（遮罩/悬停/点击，固定内建行为）：dataset 用 */
const TOGGLES = [{ key: 'mask' }, { key: 'hover' }, { key: 'click' }];

/* 内容层骨架（与系统 facet 的 gl-content 契约对齐；1440px 设计稿等比缩放） */
const CONTENT_BASE = '.clv-content{position:absolute;inset:0;z-index:6;display:flex;flex-direction:column;justify-content:center;align-items:center;padding:clamp(16px,6%,48px) clamp(16px,5%,32px);box-sizing:border-box}';

/* 黑按钮（第 2 枚）悬停流光：页面默认交互，不进控制台。scope 传预览/导出容器选择器 */
function btnShineCss(scope) {
  const sel = scope + ' .gl-content__actions .gl-content__btn:nth-child(2)';
  return '@keyframes glMvShine{0%{left:-80%}100%{left:130%}}' +
    sel + '{position:relative;overflow:hidden}' +
    sel + '::after{content:"";position:absolute;top:0;bottom:0;left:-80%;width:55%;transform:skewX(-20deg);pointer-events:none;background:linear-gradient(105deg,transparent,rgba(255,255,255,.55),transparent)}' +
    sel + ':hover::after{animation:glMvShine .9s ease}';
}

function heroHTML() {
  return '<div class="clv-bg" aria-hidden="true"></div>' +
    '<div class="clv-pat" aria-hidden="true"></div>';
}

const CONTENT_HTML =
  '<div class="clv-content">' +
    '<span class="gl-content__badge"></span>' +
    '<h1 class="gl-content__title"></h1>' +
    '<p class="gl-content__desc"></p>' +
    '<div class="gl-content__actions"><a class="gl-content__btn" href="#start"></a><a class="gl-content__btn" href="#docs"></a></div>' +
  '</div>';

/* 响应式（对齐 app.html 母版）：字号走 GlText 流式 clamp+cqw（画布声明 container-type）；
 * 缩放仅兜底——内容溢出屏幕时才 scale（下限 0.7），正常不缩 */
function contentFit(content, canvasEl) {
  content.style.transformOrigin = 'center center';
  content.style.transform = '';
  const kids = content.children;
  if (!kids.length) return;
  let top = Infinity, bot = -Infinity, left = Infinity, right = -Infinity;
  for (let i = 0; i < kids.length; i++) { const r = kids[i].getBoundingClientRect(); if (r.height || r.width) { top = Math.min(top, r.top); bot = Math.max(bot, r.bottom); left = Math.min(left, r.left); right = Math.max(right, r.right); } }
  const sr = canvasEl.getBoundingClientRect();
  const k = Math.min(1, sr.height / ((bot - top) || 1), sr.width / ((right - left) || 1));
  if (k < 1) content.style.transform = 'scale(' + Math.max(0.7, k).toFixed(3) + ')';
}

function render(canvasEl, hex, pv) {
  if (!canvasEl || !pv) return;
  /* 骨架先建后查：.clv-bg/.clv-content 必须在下面 querySelector 之前就存在，
     否则首次渲染 bg=null → 背景与动画整段被跳过（曾导致"强刷无动画、点刷新才出来"） */
  if (!canvasEl.querySelector('.clv-bg')) canvasEl.insertAdjacentHTML('afterbegin', heroHTML());
  if (!canvasEl.querySelector('.clv-content')) canvasEl.insertAdjacentHTML('beforeend', CONTENT_HTML);
  const lt = lightnessLadder(hex);
  const deep = lt[4].hex;
  /* 渐变颜色组 = 跟随上方色卡选择（互补→主色+互补色 / 灰度→主色+灰度 …），再过色相/明度/饱和变换 */
  const colors = tuned(schemeColors(hex, pv.rule, pv.lib), pv);
  /* 背景：底色随主色深档走（背景色控件已移除） */
  canvasEl.style.background = (pv.bgOn && !pv.bgTransparent) ? deep : 'transparent';
  const bg = canvasEl.querySelector('.clv-bg');
  if (bg) {
    if (pv.gradOn) {
      bg.style.background = gradientCSS(colors, pv, deep);
      const extra = pv.mode === 'aurora' ? 30 : 0;
      bg.style.filter = pv.blur || extra ? `blur(${extra + (pv.blur || 0)}px)` : '';
      bg.style.opacity = '1';
      bg.style.animation = pv.animOn ? `glMesh${pv.anim} ${Math.max(2, 18 / (pv.animSpeed || 1))}s ease-in-out infinite alternate` : '';
    } else {
      bg.style.background = 'transparent'; bg.style.filter = ''; bg.style.opacity = '0'; bg.style.animation = '';
    }
  }
  /* 动画 keyframes 注入（四种 glMesh* 全量注入，切预设即联动） */
  let ast = document.getElementById('clv-anim-style');
  if (!ast) { ast = document.createElement('style'); ast.id = 'clv-anim-style'; document.head.appendChild(ast); }
  ast.textContent = GlAnim.cssText();
  /* 图案层：GlPattern.cssFor 注入一条规则（单一真源 core/pattern.js） */
  let pst = document.getElementById('clv-pat-style');
  if (!pst) { pst = document.createElement('style'); pst.id = 'clv-pat-style'; document.head.appendChild(pst); }
  pst.textContent = GlPattern.cssFor({
    pattern: pv.patOn ? pv.pattern : 'none', patternOn: pv.patOn,
    patternColor: pv.patColor, patternStroke: pv.patSize, patternSize: pv.patSize, patternGap: pv.patGap,
    patternOp: pv.patOp, patternDir: pv.patDir || 0, patternBright: 1, patternBlur: 0,
  }, '.cl-canvas .clv-pat');
  /* 效果开关 + 主色变量（按钮/徽章用） */
  TOGGLES.forEach((t) => { if (pv[t.key]) canvasEl.dataset[t.key] = '1'; else delete canvasEl.dataset[t.key]; });
  canvasEl.style.setProperty('--pc', colors[0]);
  canvasEl.style.setProperty('--pc-deep', deep);
  /* 内容层：facet 契约（refs）+ 内容基础 CSS（标题/描述/按钮/徽章可编辑） */
  let cst = document.getElementById('clv-content-style');
  if (!cst) { cst = document.createElement('style'); cst.id = 'clv-content-style'; document.head.appendChild(cst); }
  cst.textContent = CONTENT_BASE + btnShineCss('.cl-canvas') + GlFacetBadge.exportCss(pv) + GlFacetTitle.exportCss(pv) + GlFacetDesc.exportCss(pv) + GlFacetButton.exportCss(pv);
  const content = canvasEl.querySelector('.clv-content');
  const ctx = { refs: {
    cBadge: content.querySelector('.gl-content__badge'),
    cTitle: content.querySelector('.gl-content__title'),
    cDesc: content.querySelector('.gl-content__desc'),
    cActions: content.querySelector('.gl-content__actions'),
    cBtn: content.querySelector('.gl-content__btn'),
  } };
  GlFacetBadge.apply(ctx, pv);
  GlFacetTitle.apply(ctx, pv);
  GlFacetDesc.apply(ctx, pv);
  GlFacetButton.apply(ctx, pv);
  /* 画布作为 cqw 容器：流式字号（clamp+cqw）随画布宽缩放 */
  canvasEl.style.containerType = 'inline-size';
  contentFit(content, canvasEl);
}

/* ============================================================
 * 控制台（五组控件，全部 gl-tabbar + 系统滑块/取色，结构统一）
 * renderConsole(el, pv, onChange)：onChange() 由外层统一 联动+持久化。
 * ============================================================ */
/* ============================================================
 * mvModule —— GlConsole 标准模块（进入模块 → 打开开关 → 功能生效）
 * masterTabs 覆写母版：背景 / 渐变 / 动画 / 图案 / 效果 五个分页。
 * 控件全部用系统注册表（GlControls）：toggle/select/range/color/colorArray/nineDir/button。
 * ============================================================ */
const ANIM_OPTS = GlAnim.list();                       // hero 四种：斜线流动/横向飘逸/纵向起伏/环绕轨迹
const PAT_OPTS = GlPattern.types;
let _lastHue = 0;                                      // 色相增量旋转的基准（滑杆每次归零）
function resetHueTracker() { _lastHue = 0; }
const RULE_OPTS = [{ v: 'ladder', t: '明度阶梯' }, { v: 'gray', t: '灰度阶梯' }]   // 两条阶梯打头（各 5 色）
  .concat(RULES.map((r) => ({ v: r.key, t: r.name })));                            // 跟随色卡的色相规则随后，次序不变
const LIB_OPTS = LIB_TABS.map((l) => ({ v: l.key === 'all' ? '' : l.key, t: l.label }));   // 次序=色卡区页签：全色库|莫兰迪|中式色|日式色|赛博
const FAM_OPTS = FAM_TABS.map((f) => ({ v: f.key, t: f.label }));

const mvModule = {
  id: 'mv', name: '主视觉',
  masterTabs: [
    { id: 'gradient', label: '渐变' }, { id: 'anim', label: '动画' }, { id: 'pattern', label: '图案' },
    { id: 'title', label: '标题' }, { id: 'desc', label: '描述' }, { id: 'button', label: '按钮' }, { id: 'badge', label: '徽章' },
  ],
  state: pvDefaults('#10B981'),
  layers: [
    { id: 'gradient', label: '渐变', controls: [
      { key: 'gradOn', type: 'toggle', label: '渐变开关' },
      { key: 'hex', type: 'color', label: '主色' },
      { key: 'colors', type: 'colorArray', label: '辅色' },
      { key: 'rule', type: 'select', label: '选择配色', options: RULE_OPTS },
      { key: 'lib', type: 'select', label: '选择色库', options: LIB_OPTS },
      { key: 'fam', type: 'select', label: '选择色系', options: FAM_OPTS },
      { key: 'mode', type: 'select', label: '渐变模式', options: GRAD_MODES.map((m) => ({ v: m.id, t: m.label })) },
      { key: 'ang', type: 'range', label: '渐变角度', min: 0, max: 360, unit: '°' },
      { key: 'hue', type: 'range', label: '色相', min: 0, max: 360, unit: '°' },
      { key: 'lum', type: 'range', label: '明度', min: 0, max: 360, unit: '' },
      { key: 'sat', type: 'range', label: '饱和度', min: 0, max: 360, unit: '' },
      { key: 'blur', type: 'range', label: '模糊', min: 0, max: 60, unit: 'px' },
    ] },
    { id: 'anim', label: '动画', controls: [
      { key: 'animOn', type: 'toggle', label: '动画开关' },
      { key: 'anim', type: 'select', label: '动画预设', options: ANIM_OPTS },
      { key: 'animSpeed', type: 'range', label: '动画速度', min: 0.25, max: 3, step: 0.25, unit: 'x' },
    ] },
    { id: 'pattern', label: '图案', controls: [
      { key: 'patOn', type: 'toggle', label: '图案开关' },
      { key: 'pattern', type: 'select', label: '图案预设', options: PAT_OPTS },
      { key: 'patColor', type: 'color', label: '图案颜色' },
      { key: 'patSize', type: 'range', label: '线宽', min: 1, max: 8, unit: 'px' },
      { key: 'patDir', type: 'range', label: '图案角度', min: 0, max: 360, unit: '°' },
      { key: 'patGap', type: 'range', label: '间距', min: 4, max: 40, unit: 'px' },
      { key: 'patOp', type: 'range', label: '不透明度', min: 0, max: 100, unit: '%' },
    ] },
    { id: 'title', label: '标题', controls: GlFacetTitle.controls },
    { id: 'desc', label: '描述', controls: GlFacetDesc.controls },
    { id: 'button', label: '按钮', controls: GlFacetButton.controls(pvDefaults('#10B981')) },
    { id: 'badge', label: '徽章', controls: GlFacetBadge.controls },
  ],
  /* onChange：facet 联动（外边距锁等）+ 主色/规则回流页面 */
  onChange(key, value, s) {
    let out;
    [GlFacetTitle, GlFacetDesc, GlFacetBadge, GlFacetButton].forEach((f) => {
      if (!f.onChange) return;
      const c = f.onChange(key, value, s);
      if (c && c.length) { out = out || []; out = out.concat(c); }
    });
    if (key === 'hex') window.dispatchEvent(new CustomEvent('cl:primary', { detail: value }));
    if (key === 'rule') window.dispatchEvent(new CustomEvent('cl:rule', { detail: value }));
    if (key === 'lib') window.dispatchEvent(new CustomEvent('cl:lib', { detail: value || '' }));
    if (key === 'fam') window.dispatchEvent(new CustomEvent('cl:fam', { detail: value || 'all' }));
    /* 主色/辅色/配色/色库/色系变化 → 重建颜色池并派发重建事件（colorArray 无 sync，只能整格重建） */
    if (['hex', 'rule', 'lib', 'fam'].indexOf(key) > -1) {
      s.colors = gradPool(s.hex, s.rule, s.lib, s.fam, null, s);
      s.colorsCount = Math.max(2, Math.min(6, s.colors.length));   // 显示数自动跟随池长
      window.dispatchEvent(new CustomEvent('cl:retint'));
    }
    /* 色相 = 全页旋转（主色+辅色一起转）：增量旋转主色后滑杆归零，画布不做二次叠加 */
    if (key === 'hue') {
      const delta = value - _lastHue;
      _lastHue = 0;
      if (delta) window.dispatchEvent(new CustomEvent('cl:huedelta', { detail: delta }));
      s.hue = 0;
      (out = out || []).push('hue');
    }
    /* 明度/饱和度 → 池子已含变换（gradPool 内 tuned），仅重建色块行 */
    if (key === 'lum' || key === 'sat') {
      window.dispatchEvent(new CustomEvent('cl:retint'));
    }
    return out || [];
  },
  /* apply：预览渲染（previewEl = .gl-screen，画布在其中） */
  apply(previewEl, st) {
    const canvas = previewEl && (previewEl.querySelector('.cl-canvas') || previewEl.querySelector('.gl-screen') || previewEl);
    render(canvas, st.hex || '#10B981', st);
  },
  export(st) {
    const out = exportMV(st.hex || '#10B981', st, 'html');
    return { html: out, css: exportMV(st.hex || '#10B981', st, 'css'), js: exportMV(st.hex || '#10B981', st, 'js'), all: exportMV(st.hex || '#10B981', st, 'all') };
  },
};

/* ── 代码导出：脱离站点令牌的独立 HTML/CSS（颜色烘焙成字面值） ── */
function kfFor(anim) { return GlAnim.keyframes(anim, 'mesh') || ''; }
function exportMV(hex, pv, lang) {
  const lt = lightnessLadder(hex);
  const deep = lt[4].hex;
  const colors = tuned(schemeColors(hex, pv.rule, pv.lib), pv);
  const bg = pv.bgOn && !pv.bgTransparent ? deep : 'transparent';
  const dur = Math.max(2, 18 / (pv.animSpeed || 1)).toFixed(2);
  const css = [
    '.mv{position:relative;overflow:hidden;aspect-ratio:16/9;background:' + bg + ';color:#fff;font-family:system-ui,-apple-system,"Segoe UI","PingFang SC",sans-serif}',
    '.mv__bg{position:absolute;inset:0;z-index:0;' + (pv.gradOn ? 'background:' + gradientCSS(colors, pv, deep) + ';' : '') +
      (pv.gradOn && (pv.blur || pv.mode === 'aurora') ? 'filter:blur(' + ((pv.mode === 'aurora' ? 30 : 0) + (pv.blur || 0)) + 'px);' : '') +
      (pv.gradOn && pv.animOn ? 'animation:glMesh' + pv.anim + ' ' + dur + 's ease-in-out infinite alternate;' : '') + '}',
    kfFor(pv.anim),
    pv.patOn && pv.pattern ? GlPattern.cssFor({ pattern: pv.pattern, patternOn: true, patternColor: pv.patColor, patternStroke: pv.patSize, patternSize: pv.patSize, patternGap: pv.patGap, patternOp: pv.patOp, patternDir: pv.patDir || 0, patternBright: 1, patternBlur: 0 }, '.mv__pat') : '',
    pv.mask ? '.mv__bg::after{content:"";position:absolute;inset:0;background:radial-gradient(120% 90% at 20% 90%,' + deep + 'd9,transparent 70%)}' : '',
    /* 内容层：1440px 设计稿等比缩放（cqw = 画布宽百分比；1440 设计宽 → 1px = 0.0694cqw） */
    '.mv{container-type:inline-size}',
    '.mv__content{position:absolute;inset:0;z-index:3;display:flex;flex-direction:column;justify-content:center;align-items:center;padding:2.2cqw 2.2cqw;box-sizing:border-box}',
    CONTENT_BASE,
    btnShineCss('.mv__content'),
    GlFacetBadge.exportCss(pv) + GlFacetTitle.exportCss(pv) + GlFacetDesc.exportCss(pv) + GlFacetButton.exportCss(pv),
    pv.hover ? '.mv__content .gl-content__btn:hover{transform:translateY(-2px);filter:brightness(1.08)}' : '',
    pv.click ? '.mv__content .gl-content__btn:active{transform:scale(.94)}' : '',
  ].filter(Boolean).join('\n');
  const badgeHtml = pv.badgeOn === false ? '' : GlFacetBadge.exportHtml(pv);
  const titleHtml = pv.titleOn === false ? '' : GlFacetTitle.exportHtml(pv);
  const descHtml = pv.descOn === false ? '' : GlFacetDesc.exportHtml(pv);
  const btnsHtml = pv.btnOn === false ? '' : GlFacetButton.exportHtml(pv);
  const body = '<div class="mv"><div class="mv__bg"></div><div class="mv__pat"></div>' +
    '<div class="mv__content">' + badgeHtml + titleHtml + descHtml + btnsHtml + '</div></div>';
  /* js 件套（对齐母版）：FIT 等比缩放兜底 + 按钮点击特效 */
  const FIT_JS = "(function(){var c=document.querySelector('.mv__content');if(!c)return;function f(){c.style.transformOrigin='center center';c.style.transform='';var k=c.children;if(!k.length)return;var t=1e9,b=-1e9,l=1e9,r=-1e9;for(var i=0;i<k.length;i++){var rc=k[i].getBoundingClientRect();if(rc.height||rc.width){t=Math.min(t,rc.top);b=Math.max(b,rc.bottom);l=Math.min(l,rc.left);r=Math.max(r,rc.right);}}var p=(c.parentElement||document.body).getBoundingClientRect();var s=Math.min(1,p.height/((b-t)||1),p.width/((r-l)||1));if(s<1)c.style.transform='scale('+Math.max(.7,s).toFixed(3)+')';}f();window.addEventListener('resize',f);})();";
  const js = FIT_JS + (pv.btnOn !== false ? GlFacetButton.exportJs(pv) : '');
  /* 整页=断网可跑单文件：hero 铺满视口（母版配方），fixed logo 才有正确边距 */
  const RESET = '*{box-sizing:border-box}html,body{margin:0;height:100%}body{background:' + bg + ';color:#fff;font-family:system-ui,-apple-system,"Segoe UI","PingFang SC",sans-serif}';
  const FIT = '.mv{position:fixed;inset:0;width:100vw;height:100vh;max-width:none;aspect-ratio:auto;border-radius:0}';
  const all = '<!DOCTYPE html>\n<html lang="zh">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>glcss · 主视觉导出</title>\n<style>\n' + RESET + '\n' + css + '\n' + FIT + '\n</style>\n</head>\n<body>\n' + body + '\n<script>\n' + js + '\n</script>\n</body>\n</html>';
  if (lang === 'css') return css;
  if (lang === 'js') return js;
  if (lang === 'all') return all;
  return body;
}

OK.canvasEngine = Object.assign(OK.canvasEngine || {}, { mountBrand: mountBrand, GRAD_MODES: GRAD_MODES, DIR9: DIR9, pvDefaults: pvDefaults, tuned: tuned, gradPool: gradPool, render: render, resetHueTracker: resetHueTracker, mvModule: mvModule, exportMV: exportMV });
})(window.OKC = window.OKC || {});
