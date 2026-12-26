(function (OK) {
'use strict';
/* ============================================================
 * glcss · core/module.js —— 模块契约（单一真源，纯逻辑无 DOM）
 * defineModule(def) 校验并规范化「组件模块」结构，字段漂移当场报错。
 * 契约：
 *   { id, name, state:{...}, layers:[{ id, label, optional?, controls:[ctrl] }],
 *     apply(el, state, api), export(state)->{html,css,js,all},
 *     onChange?(key,value,state), bundles? }
 *   ctrl = { key, label, type, ... }（type 是否已注册由引擎渲染时校验，保持 core 纯净）
 * 校验失败：console.error 汇总，但仍返回（调试台便于边改边看，不硬崩）。
 * ============================================================ */

function defineModule(def) {
  const errors = [];
  if (!def || typeof def !== 'object') { console.error('[defineModule] 模块必须是对象'); return def; }
  if (!def.id) errors.push('缺少 id');
  if (!def.name) errors.push('缺少 name');
  if (!def.state || typeof def.state !== 'object') errors.push('缺少 state 对象');
  if (typeof def.apply !== 'function') errors.push('apply(el,state,api) 必须是函数');
  if (typeof def.export !== 'function') errors.push('export(state) 必须是函数');
  if (!Array.isArray(def.layers) || !def.layers.length) errors.push('layers 必须是非空数组');

  (def.layers || []).forEach((L, li) => {
    if (!L.id) errors.push(`layer[${li}] 缺少 id`);
    if (!L.label) errors.push(`layer[${L.id || li}] 缺少 label`);
    if (L.controls && !Array.isArray(L.controls)) errors.push(`layer[${L.id}] controls 必须是数组`);
    (L.controls || []).forEach((c) => {
      if (!c.key) errors.push(`layer[${L.id}] 有控件缺少 key`);
      if (!c.label) errors.push(`控件[${c.key}] 缺少 label`);
      if (!c.type) errors.push(`控件[${c.key}] 缺少 type`);
      if (c.showIf && typeof c.showIf !== 'function') errors.push(`控件[${c.key}] showIf 必须是函数`);
    });
  });

  if (errors.length) console.error(`[defineModule:${def.id}] 契约问题：\n - ` + errors.join('\n - '));

  return {
    onChange: null,
    bundles: {},
    ...def
  };
}

OK.core_module = Object.assign(OK.core_module || {}, { defineModule: defineModule });
})(window.OKC = window.OKC || {});
