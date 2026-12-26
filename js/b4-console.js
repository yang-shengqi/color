(function (OK) {
'use strict';
/* ============================================================
 * glcss · ui/console.js —— GlConsole 引擎（DOM 层，无业务）
 * 职责：把「模块定义」渲染成控制台（页签 + 控件），维护 state，
 *       走 apply(预览) → export(代码) 单向数据流；只认 schema，不懂渐变/文字等业务。
 * 模块契约（由 modules/* 注册进 GlRegistry）：
 *   { id, name, state:{...}, layers:[{ id, label, optional?, controls:[ctrl] }],
 *     apply(el, state), export(state) -> {html,css,js,all} }
 * ctrl = { key, label, type, def, min?,max?,step?,unit?, options?:[{v,t}],
 *          showIf?(state), disableIf?(state), mutex?, onTrue?:{k:v}, bundle? }
 * 分层：引擎不 import 业务；业务通过参数注入。
 * ============================================================ */
const { init: initTabs } = OK.tabs;
const { GlControls } = OK.ctrl_index;
const { toast } = OK.toastNs;
const { GlBrand } = OK.core_brand;

// 固定主页签（母版）：所有组件共用同一套；组件不提供的页签自动灰显。
// 注：图片/悬停 不在此列——它们是卡片专属（走 dynamicTabs 的“内卡片”），避免给 hero 平白多出分页。
const MASTER_TABS = [
  { id: 'preset', label: '预设' }, { id: 'bg', label: '背景' }, { id: 'gradient', label: '渐变' },
  { id: 'noise', label: '噪点' }, { id: 'pattern', label: '图案' }, { id: 'mask', label: '遮罩' },
  { id: 'title', label: '标题' }, { id: 'desc', label: '描述' },
  { id: 'badge', label: '徽章' }, { id: 'button', label: '按钮' }, { id: 'spot', label: '鼠标光' }
];

function el(tag, cls, txt) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (txt != null) n.textContent = txt;
  return n;
}
function clone(o) { return (typeof structuredClone === 'function') ? structuredClone(o) : JSON.parse(JSON.stringify(o)); }

class GlConsoleInstance {
  constructor(module, root, opts) {
    opts = opts || {};
    this.opts = opts;                       // 保留 opts（onState 等钩子）
    this.presets = opts.presets || null;   // [{ type, module, items:[{label,state}] }]
    this.onPick = opts.onPick || null;      // (module, state) => void
    this.module = module;
    this.root = root;
    /* 系统层动画劫持：工具栏 ⏸ → gl:pause → 转发给当前模块的 onPause 钩子（组件引擎据此停帧） */
    window.addEventListener('gl:pause', (e) => {
      const p = !!(e.detail && e.detail.paused);
      if (this.module && typeof this.module.onPause === 'function') { try { this.module.onPause(p); } catch (err) {} }
    });
    this.state = clone(module.state);
    this.defaults = clone(module.state);
    this.layers = module.layers || [];
    this.active = (this.layers[0] && this.layers[0].id) || null;
    this.tabbar = root.querySelector('.gl-ctabs');
    this.grid = root.querySelector('.gl-console__grid');
    this.previewEl = root.querySelector('.gl-canvas') || root.querySelector('.gl-screen');
    this.exportEl = root.querySelector('.gl-export__code');
    this.exportLang = 'html';
    this._buildTabs();
    this._bindTabs();
    this._computeDeps();
    this._buildControls();
    this._bindExport();
    this._bindReset();
    this._bindResize();
    this.render();
  }

  /* ---- 页签（固定主页签，不随组件变化；组件不支持的页签灰显） ---- */
  _tabHasControls(id, supported) {
    if (id === 'preset') return true; // 预设页恒在（含类型切换）
    const L = supported[id];
    return !!(L && L.controls && L.controls.length);
  }

  _buildTabs() {
    const bar = this.tabbar;
    if (!bar) return;
    bar.innerHTML = '';
    // 模块动态页签（如卡片的「卡片」tab），按 state 计算，插入到「遮罩」之后
    const dyn = (this.module && typeof this.module.dynamicTabs === 'function') ? this.module.dynamicTabs(this.state) : [];
    this._dynTabs = dyn;
    const supported = {}; this.layers.forEach((L) => { supported[L.id] = L; });
    // 约定：每个 facet 的第一个控件即该层「开关」(toggle) → 用它判定灰/亮，引擎不写死业务键名
    const onKeys = new Set(); this._onKeys = onKeys;
    const st = this.state;
    const tabState = (id) => {
      if (id === 'preset') return 'on';
      if (!this.module) return 'dim';                     // 「无」态：没内容 → 主页签全灰显（显示最全骨架，不禁用）
      const L = supported[id];
      const c = L && L.controls;
      if (!c || !c.length) return 'locked';           // 组件真不提供这层 → 锁定（无内容可看）
      const c0 = c[0];
      if (c0 && c0.type === 'toggle') { onKeys.add(c0.key); if (st[c0.key] === false) return 'dim'; }
      return 'on';
    };
    // 主页签集：模块可用 masterTabs 覆写（如主视觉只要 背景/渐变/动画/图案/效果），默认母版不变
    const MASTER = (this.module && this.module.masterTabs) || MASTER_TABS;
    const order = [];
    MASTER.forEach((t) => {
      order.push({ id: t.id, label: t.label });
      if (t.id === 'bg') dyn.forEach((d) => order.push({ id: d.id, label: d.label, dyn: d }));
    });
    const stateOf = (o) => (o.dyn ? 'on' : tabState(o.id));
    const clickable = (o) => stateOf(o) !== 'locked';
    if (!clickable(order.find((o) => o.id === this.active) || {}) && this.active !== 'preset') {
      const first = order.find(clickable); this.active = first ? first.id : 'preset';
    }
    order.forEach((o) => {
      const s = stateOf(o);
      const b = el('button', '', o.label); b.dataset.layer = o.id; b.type = 'button';
      if (o.id === this.active) b.classList.add('is-active');
      // dim 只变暗、仍可点开；只有 locked（组件无此层）才禁用
      if (s === 'locked') { b.disabled = true; b.setAttribute('aria-disabled', 'true'); }
      else if (s === 'dim') b.classList.add('is-optional');
      bar.appendChild(b);
    });
    const more = el('button', 'gl-more', '更多'); more.type = 'button'; bar.appendChild(more);
    /* 手机端第 3 按钮：重置（桌面端隐藏，头部原有重置保留——tabs.css 控制） */
    const rst = el('button', 'gl-reset', '重置'); rst.type = 'button'; rst.dataset.act = 'reset'; bar.appendChild(rst);
    initTabs(bar);
  }

  // 页签点击：一次性绑定（切换组件重建页签时不重复叠加监听）
  _bindTabs() {
    const bar = this.tabbar; if (!bar || this._tabsBound) return;
    this._tabsBound = true;
    bar.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-layer]'); if (!b || b.disabled) return;
      if (!this.module && b.dataset.layer !== 'preset') return;   // 「无」态：灰 tab 不跳转（没内容可配），只有预设页可操作
      this.active = b.dataset.layer;
      this._buildControls();
      this.render();
    });
  }

  // 清场：移除上一组件写入预览区的节点/内联样式（跨组件切换不串味）
  _clearStage() {
    const screen = this.root.querySelector('.gl-screen') || document.querySelector('.gl-screen');
    if (screen) {
      screen.style.background = '';
      ['.gl-mesh', '.gl-pattern', '.gl-grain', '.gl-mask', '.gl-content', '.gl-stops', '.gl-spotlight'].forEach((sel) => {
        screen.querySelectorAll(sel).forEach((n) => n.remove());
      });
    }
    const c = this.root.querySelector('.gl-canvas') || document.querySelector('.gl-canvas');
    if (c) { c.innerHTML = ''; c.removeAttribute('style'); }
  }

  // 切换组件（预设）：null = 无/清空（保留预设页签 + 空画布提示语）
  setModule(module, presetState) {
    this._clearStage();
    if (!module) {
      this.module = null; this.layers = []; this._dynTabs = []; this.active = 'preset';
      this._buildTabs();
      this._buildControls();
      this._showPrompt();
      if (this.exportEl) this.exportEl.textContent = '';
      return;
    }
    this.module = module;
    this.state = clone(module.state);
    if (presetState) Object.assign(this.state, presetState);
    this.defaults = clone(module.state);
    this.layers = module.layers || [];
    this.active = (this.active === 'preset') ? 'preset' : null;
    this.exportLang = 'html';
    this._buildTabs();
    this._computeDeps();
    this._buildControls();
    this._renderExport();
    this.render();
  }

  // 空画布提示语（无 状态）：结构在 JS，样式全部走 canvas.css 的 .gl-empty__*（方便你直接改数值）
  _showPrompt() {
    const c = this.root.querySelector('.gl-canvas') || document.querySelector('.gl-canvas');
    if (!c) return;
    c.style.cssText = 'position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:#000;padding:24px';
    c.innerHTML =
      '<div class="gl-empty">' +
        '<div class="gl-empty__title">请从预设里选你要设计的组件类型</div>' +
        '<div class="gl-empty__title-en">Please choose the type of component you want to design from the presets.</div>' +
        '<div class="gl-empty__hints"><span>英雄区 / Hero</span><span>手机区 / App</span><span>卡片区 / Card</span><span>更多 / More</span></div>' +
      '</div>';
  }

  // 预设页签：预设类型（无/英雄区/卡片）+ 预设（随类型，如 英雄区预设 / 卡片预设）
  _renderPresetPicker(grid) {
    /* 组件自带预设（module.selfPresets）：预设页只放本组件的，绝不混入全局目录 */
    if (this.module && this.module.selfPresets && typeof this.module.presetRows === 'function') {
      try {
        const self = this;
        this.module.presetRows({
          cell: (label, opts) => grid.appendChild(self._presetCell(label, opts)),
          state: this.state,
          render: () => self.render(),
          rebuild: () => { self._buildTabs(); self._buildControls(); },
          syncKeys: (keys) => (keys || []).forEach((k) => self._syncControl(k)),
        });
      } catch (e) { console.warn('presetRows error', e); }
      return;
    }
    const catalog = this.presets || [];
    const curType = this._curType();
    // 1) 预设类型
    grid.appendChild(this._presetCell('预设类型', {
      options: [{ v: '无', t: '无' }].concat(catalog.map((g) => ({ v: g.type, t: g.type }))),
      value: curType,
      onChange: (v) => this._pickType(v)
    }));
    // 2) 预设（仅当选了具体类型）
    const grp = catalog.find((g) => g.type === curType);
    if (grp) {
      const items = (grp.presets || []).map((p, i) => ({ v: String(i), t: p.label }));
      const idx = grp.presets.some((_, i) => String(i) === this._presetIdx) ? this._presetIdx : '0';
      grid.appendChild(this._presetCell(grp.type + '预设', {
        options: items, value: idx,
        onChange: (v) => { this._presetIdx = v; this._applyPreset(grp, grp.presets[Number(v)]); }
      }));
    }
    /* 3) 模块自定义预设页行（公开钩子，纯新增）：module.presetRows(api)，
       api = { cell(label, opts) 追加一行, state, render(), rebuild() }。不传则行为与旧版完全一致 */
    if (this.module && typeof this.module.presetRows === 'function') {
      try {
        const self = this;
        this.module.presetRows({
          cell: (label, opts) => grid.appendChild(self._presetCell(label, opts)),
          state: this.state,
          render: () => self.render(),
          rebuild: () => { self._buildTabs(); self._buildControls(); },
        });
      } catch (e) { console.warn('presetRows error', e); }
    }
  }

  _curType() {
    if (!this.module) return '无';
    const g = (this.presets || []).find((x) => x.module === this.module);
    if (g) return g.type;
    const g2 = (this.presets || []).find((x) => (x.presets || []).some((p) => p.module === this.module));
    return g2 ? g2.type : '无';
  }

  _pickType(v) {
    if (v === '无') { this._presetIdx = '0'; this.setModule(null); return; }
    const grp = (this.presets || []).find((g) => g.type === v);
    if (grp) { this._presetIdx = '0'; this._applyPreset(grp, (grp.presets || [])[0]); }
  }

  _applyPreset(grp, preset) {
    // 预设自带内容（如「粉紫渐变」的标题/描述），不清空——还原预设本来的样子
    const st = Object.assign({}, (preset && preset.state) || {});
    this.setModule((preset && preset.module) || grp.module, st);   // 预设可自带模块（如卡片区的「定价卡」是双层卡，独立模块），否则用类型模块
  }

  // 用标准 select 控件渲染一个 meta 单元格（样式与业务控件完全统一，不另造）
  _presetCell(label, ctrl) {
    const cell = el('div', 'gl-cell');
    cell.appendChild(el('span', 'gl-cell__label', label));
    const ctrlEl = el('span', 'gl-cell__ctrl');
    const C = GlControls.get('select');
    const api = {
      ctrl, value: ctrl.value, state: {}, el,
      num: (v, _d) => v, setValue: (v) => ctrl.onChange(v), setMeta: () => {},
      rebuild: () => this._buildControls(), render: () => {}, toast
    };
    const node = C && C.render(api);
    if (node) ctrlEl.appendChild(node);
    cell.appendChild(ctrlEl);
    return cell;
  }

  _layer() { return this.layers.find((l) => l.id === this.active) || this.layers[0]; }

  /* ---- 控件渲染 ---- */
  _buildControls() {
    const grid = this.grid; if (!grid) return;
    grid.innerHTML = '';
    if (this.active === 'preset') { this._renderPresetPicker(grid); return; }
    const dyn = this._dynTabs && this._dynTabs.find((d) => d.id === this.active);
    if (dyn) { (dyn.controls || []).forEach((c) => this._renderControl(grid, c)); return; }
    const layer = this._layer(); if (!layer) return;
    (layer.controls || []).forEach((c) => this._renderControl(grid, c));
  }

  // 单个控件单元格（业务控件页 & 预设页结构控制共用 → 不重复造）
  _renderControl(grid, c) {
    if (c.showIf && !c.showIf(this.state)) return;
    /* 组件级控件覆写：module.ctrlOptions[key] 提供专属 options（不污染共享 facet 的静态控件） */
    if (this.module && this.module.ctrlOptions && this.module.ctrlOptions[c.key]) {
      c = Object.assign({}, c, { options: this.module.ctrlOptions[c.key] });
    }
    const cell = el('div', 'gl-cell');
    cell.dataset.key = c.key;
    cell.appendChild(el('span', 'gl-cell__label', c.label));
    const ctrl = el('span', 'gl-cell__ctrl');
    const C = GlControls.get(c.type);
    if (C) {
      const api = {
        ctrl: c, value: this.state[c.key], state: this.state, el,
        num: (v, d) => { const n = Number(v); return isFinite(n) ? n : (d || 0); },
        setValue: (v) => this.updateParam(c.key, v),
        setMeta: (k, v) => this.setMeta(k, v),
        rebuild: () => this._buildControls(),
        render: () => this.render(),
        toast
      };
      const node = C.render(api);
      if (node) ctrl.appendChild(node);
    } else if (this['_render_' + c.type]) {
      this['_render_' + c.type](c, ctrl);
    } else {
      console.warn(`[GlConsole] 控件类型 "${c.type}"（key=${c.key}）未注册`);
    }
    cell.appendChild(ctrl);
    if (c.span) cell.classList.add('gl-cell--span' + c.span);
    if (c.disableIf && c.disableIf(this.state)) cell.classList.add('is-disabled');
    grid.appendChild(cell);
  }

  _render_range(c, ctrl) {
    const r = el('input', 'gl-cell__range'); r.type = 'range';
    r.min = c.min; r.max = c.max; r.step = c.step || 1; r.value = this.state[c.key];
    const val = el('span', 'gl-cell__val', this.state[c.key] + (c.unit || ''));
    r.addEventListener('input', (e) => { const v = parseFloat(e.target.value); val.textContent = v + (c.unit || ''); this.updateParam(c.key, v); });
    ctrl.appendChild(r); ctrl.appendChild(val);
  }

  _render_text(c, ctrl) {
    const i = el('input', 'gl-cell__text'); i.type = 'text'; i.value = this.state[c.key] || '';
    i.addEventListener('input', (e) => this.updateParam(c.key, e.target.value));
    ctrl.appendChild(i);
  }
  _render_textarea(c, ctrl) { this._render_text(c, ctrl); }

  /* ---- 状态流 ---- */
  // 仅更新某个非控件键（如“显示数量”）→ 只刷新预览/导出，不重建 DOM
  setMeta(key, value) { this.state[key] = value; this.render(); }

  updateParam(key, value) {
    this.state[key] = value;
    // 模块可选钩子：处理特殊联动（如选“随机”时重算、改值转自定义），返回被改动的其它键以便轻量 sync
    let changedByModule = null;
    if (this.module.onChange) { try { changedByModule = this.module.onChange(key, value, this.state); } catch (e) { console.warn('onChange error', e); } }
    const ctrl = this._findCtrl(key);
    // bundle：选某值 = 把该 bundle 整套写入（除自身），如“预设”联动模式+配色+点布局；改了多键需重建
    let bundleApplied = false;
    if (ctrl && ctrl.bundle && this.module.bundles && this.module.bundles[ctrl.bundle] && this.module.bundles[ctrl.bundle][value]) {
      const b = this.module.bundles[ctrl.bundle][value];
      Object.keys(b).forEach((k) => { if (k !== key && k !== '_label') this.state[k] = b[k]; });
      bundleApplied = true;
    }
    // 改任意非预设参数 → 由模块 onChange 处理（引擎不硬编码业务键名）
    // onTrue：开关置 true 时补默认配套值
    if (ctrl && ctrl.onTrue && value === true) {
      Object.keys(ctrl.onTrue).forEach((k) => {
        const cur = this.state[k];
        if (cur === undefined || cur === null || cur === '' || cur === 'none') this.state[k] = ctrl.onTrue[k];
      });
    }
    // mutex：同组开关互斥
    let mutexTouched = false;
    if (ctrl && ctrl.mutex && value === true) {
      this._allCtrls().forEach((cc) => { if (cc.mutex && cc.mutex === ctrl.mutex && cc.key && cc.key !== key) this.state[cc.key] = false; });
      mutexTouched = true;
    }
    // 是否需重建控件：仅当该键被某个 showIf/disableIf 引用，或触发互斥
    const needsRebuild = mutexTouched || bundleApplied || (this._deps && this._deps.has(key));
    if (needsRebuild) this._buildControls();
    // 该键是某层的「开关」→ 重算页签灰/亮（打开即点亮、关掉即变灰），灰 tab 始终可点
    if (this._onKeys && this._onKeys.has(key)) this._buildTabs();
    // onChange 改动的其它键：轻量刷新其控件显示（不整片重建，不打断正在进行的拖拽）
    if (Array.isArray(changedByModule) && !needsRebuild) changedByModule.forEach((k) => this._syncControl(k));
    if (this.opts && typeof this.opts.onState === 'function') { try { this.opts.onState(this.state, key); } catch (e) { /* 钩子失败不影响 */ } }
    this.render();
  }

  _syncControl(k) {
    const cell = this.grid && this.grid.querySelector(`.gl-cell[data-key="${k}"]`); if (!cell) return;
    let c = this._findCtrl(k);
    if (c && this.module && this.module.ctrlOptions && this.module.ctrlOptions[c.key]) c = Object.assign({}, c, { options: this.module.ctrlOptions[c.key] });
    const C = c && GlControls.get(c.type);
    const host = cell.querySelector('.gl-cell__ctrl');
    if (C && typeof C.sync === 'function' && host && host.firstChild) C.sync(host.firstChild, this.state[k], c);
  }

  // 预计算：所有 showIf/disableIf 引用到的 state 键（只有这些键变化才需重建控件）
  _computeDeps() {
    const deps = new Set();
    const probe = new Proxy({}, { get(t, k) { if (typeof k === 'string') deps.add(k); return undefined; } });
    this._allCtrls().forEach((c) => {
      [c.showIf, c.disableIf].forEach((fn) => { if (typeof fn === 'function') { try { fn(probe); } catch (e) {} } });
    });
    this._deps = deps;
  }

  _findCtrl(key) { return this._allCtrls().find((c) => c.key === key); }
  _allCtrls() { const a = []; if (this.module && this.module.presetControls) a.push(...this.module.presetControls); this.layers.forEach((L) => (L.controls || []).forEach((c) => a.push(c))); (this._dynTabs || []).forEach((L) => (L.controls || []).forEach((c) => a.push(c))); return a; }

  /* ---- 公开契约（页面层联动入口，勿直接调 _ 前缀私有方法） ---- */
  rebuild() { this._buildControls(); }                 // 重建当前页签控件网格（外部改了 state 结构/色块等无 sync 的控件后调用）
  syncKeys(keys) { (keys || []).forEach((k) => this._syncControl(k)); }   // 轻量刷新指定控件显示（不重建、不打断拖拽）
  rebuildTabs() { this._buildTabs(); }                 // 重建页签（模块态整体替换后调用）

  /* ---- 渲染：预览 + 导出（rAF 节流，避免拖动掉帧） ---- */
  render() {
    if (this._raf) return;
    this._raf = requestAnimationFrame(() => {
      this._raf = 0;
      if (this.module && this.module.apply && this.previewEl) {
        const api = { setValue: (k, v) => this.updateParam(k, v), rebuild: () => this._buildControls(), state: this.state };
        try { this.module.apply(this.previewEl, this.state, api); } catch (e) { console.warn('apply error', e); }
      }
      this._mountBrand();
      this._renderExport();
    });
  }

  // 全局 logo 浮层：挂在 .gl-canvas 的同级（.gl-screen 内），组件重渲染只动 .gl-canvas，冲不掉它。
  _mountBrand() {
    const screen = (this.previewEl && this.previewEl.parentElement) || this.root.querySelector('.gl-screen');
    if (!screen) return;
    let st = document.getElementById('gl-brand-style');
    const inner = GlBrand.show ? GlBrand.inner() : '';
    if (!inner) { if (st) st.textContent = ''; const ex = screen.querySelector('.gl-brand'); if (ex) ex.remove(); return; }
    if (!st) { st = document.createElement('style'); st.id = 'gl-brand-style'; document.head.appendChild(st); }
    st.textContent = GlBrand.css('canvas');
    let b = screen.querySelector(':scope > .gl-brand');
    if (!b) { b = document.createElement('div'); b.className = 'gl-brand'; screen.appendChild(b); }
    if (b.dataset.v !== inner) { b.innerHTML = inner; b.dataset.v = inner; }
  }

  _renderExport() {
    if (!this.module || !this.module.export) return;
    let out;
    try { out = this.module.export(this.state); } catch (e) { out = { css: '/* export error */' }; }
    out = GlBrand.injectExport(out);   // 全局 logo：导出 html/all 均带上（唯一来源 core/brand.js）
    this._exportData = out;
    // 系统层通用规则：某语言无内容 → 该页签置灰不可点；当前页签失效则自动切到首个可用
    const tabs = this.root.querySelectorAll('.gl-export__tabs button[data-lang]');
    let firstAvail = null;
    tabs.forEach((b) => {
      const has = out[b.dataset.lang] && String(out[b.dataset.lang]).trim();
      b.classList.toggle('is-disabled', !has);
      b.disabled = !has;
      b.setAttribute('aria-disabled', String(!has));
      if (has && !firstAvail) firstAvail = b.dataset.lang;
    });
    if (!out[this.exportLang] || !String(out[this.exportLang]).trim()) this.exportLang = firstAvail || 'css';
    if (this.exportEl) this.exportEl.textContent = out[this.exportLang] || '';
  }

  _bindResize() {
    // 视口尺寸 / 设备切换会改变画布 box → 重新 apply，让内容自适应缩放按新尺寸重算（设备模拟响应式关键）
    const r = () => this.render();
    window.addEventListener('resize', r);
    window.addEventListener('gl:refresh', r);
  }

  _spinIcon(btn) {
    const ic = btn && btn.querySelector('.gl-ic'); if (!ic) return;
    ic.classList.remove('is-spin'); void ic.offsetWidth; ic.classList.add('is-spin');
    ic.addEventListener('animationend', function h() { ic.classList.remove('is-spin'); ic.removeEventListener('animationend', h); });
  }

  _bindReset() {
    /* 页签行与头部各有一个重置（手机/桌面互补），全量绑定 */
    this.root.querySelectorAll('[data-act="reset"]').forEach((btn) => {
      btn.addEventListener('click', () => { this._spinIcon(btn); this._reset(); });
    });
  }

  // 重置（全站通用规则）：整个画布+控制台恢复到组件默认 state，零残留——非默认键（如运行时动态添加的）一并清除
  _reset() {
    const defaults = this.defaults || {};
    Object.keys(this.state).forEach((k) => { if (k in defaults) this.state[k] = clone(defaults[k]); else delete this.state[k]; });
    this._presetIdx = '0';
    this._buildControls();
    this.render();
    toast('已重置为默认状态');
  }

  _bindExport() {
    const tabs = this.root.querySelector('.gl-export__tabs');
    if (tabs) tabs.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-lang]'); if (!b || b.disabled) return;
      this.exportLang = b.dataset.lang;
      this._renderExport();
    });
    const copy = this.root.querySelector('[data-act="copy"]');
    if (copy) copy.addEventListener('click', () => {
      const code = this.exportEl ? this.exportEl.textContent : '';
      if (!code) { toast('没有可复制的代码'); return; }
      this._spinIcon(copy);
      this._copyText(code, () => this._flashCopied(copy));
    });
  }

  // 复制兜底：优先异步 Clipboard API，被拒（失焦/无权限/不支持）时退回 execCommand，两者都失败才提示。
  _copyText(code, onOk) {
    const done = () => { toast('已复制代码'); if (onOk) onOk(); };
    const fallback = () => {
      try {
        const ta = document.createElement('textarea');
        ta.value = code;
        ta.setAttribute('readonly', '');
        ta.style.cssText = 'position:fixed;top:0;left:-9999px;width:1px;height:1px;opacity:0';
        document.body.appendChild(ta);
        ta.focus(); ta.select();
        ta.setSelectionRange(0, ta.value.length);
        const ok = document.execCommand('copy');
        ta.remove();
        if (ok) done(); else toast('复制失败');
      } catch (e) {
        toast('复制失败');
      }
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(code).then(done, fallback);
    } else {
      fallback();
    }
  }

  // 复制成功反馈：图标切成对勾 + 文案变「已复制」，1.4s 后还原
  _flashCopied(btn) {
    const use = btn.querySelector('use'); if (!use) return;
    const ic = btn.querySelector('.gl-ic'); const label = btn.querySelector('.gl-export__copy-label');
    const origHref = use.getAttribute('href'); const origLabel = label ? label.textContent : '';
    use.setAttribute('href', '#i-check'); if (ic) ic.style.color = 'var(--color-success)';
    if (label) label.textContent = '已复制';
    clearTimeout(this._copyT);
    this._copyT = setTimeout(() => {
      use.setAttribute('href', origHref); if (ic) ic.style.color = ''; if (label) label.textContent = origLabel;
    }, 1400);
  }
}

function create(module, root, opts) {
  return new GlConsoleInstance(module, root, opts);
}

const GlConsole = { create };

OK.GlConsoleNs = Object.assign(OK.GlConsoleNs || {}, { create: create, GlConsole: GlConsole });
})(window.OKC = window.OKC || {});
