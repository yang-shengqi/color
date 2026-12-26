(function (OK) {
'use strict';
/* glcss · core/registry.js —— 通用注册中心（系统层，纯逻辑无 DOM）
 * 一切“分文件、只暴露接口”的模块都往这里注册；上层只按 namespace+id 取用，互不耦合。
 * 用法：import { GlRegistry } from './registry.js'
 *       GlRegistry.register('gradient', 'webgl.gossamer', {…接口})
 *       GlRegistry.get/list/ids/has/all
 */
const store = {};

const GlRegistry = {
  register(ns, id, def) { (store[ns] = store[ns] || {})[id] = def; return def; },
  get(ns, id) { return store[ns] && store[ns][id]; },
  list(ns) { return store[ns] ? Object.keys(store[ns]).map((k) => store[ns][k]) : []; },
  ids(ns) { return store[ns] ? Object.keys(store[ns]) : []; },
  has(ns, id) { return !!(store[ns] && store[ns][id]); },
  all() { return store; }
};

OK.core_registry = Object.assign(OK.core_registry || {}, { GlRegistry: GlRegistry });
})(window.OKC = window.OKC || {});
