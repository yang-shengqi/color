(function (OK) {
'use strict';
/* ============================================================
 * glcss · core/animations.js —— 全站动画注册表（纯数据，一处定义，所有组件复用）
 * 目标：新增/删除一种动画只改这里；组件按 id 取用，永不各写各的（"不要再去修改每个组件"）。
 * 每种动画含两套关键帧：mesh(光斑 transform 漂移) + bg(背景 background-position 漂移)。
 * 用法：
 *   import { GlAnim } from './animations.js';
 *   GlAnim.list()            // [{v,t}...] 直接喂给 select.options
 *   GlAnim.get('A')          // { id, label, mesh, bg }
 *   GlAnim.cssText()         // 全部 @keyframes 文本（注入预览 <style> / 导出内联）
 *   GlAnim.register({...})   // 追加新动画
 * ============================================================ */

const ANIMS = [];
const byId = {};

const GlAnim = {
  register(a) {
    if (!a || !a.id || !a.label || byId[a.id]) return a && a.id ? a : null;
    ANIMS.push(a); byId[a.id] = a; return a;
  },
  get(id) { return byId[id] || null; },
  has(id) { return !!byId[id]; },
  ids() { return ANIMS.map((a) => a.id); },
  list() { return ANIMS.map((a) => ({ v: a.id, t: a.label })); },
  // 导出/预览用：把某动画的某套关键帧取出
  keyframes(id, kind) { const a = byId[id]; return a ? (a[kind] || '') : ''; },
  cssText() { return ANIMS.map((a) => a.mesh + '\n' + a.bg).join('\n'); }
};

// —— 内置 4 种漂移（移植老 hero；mesh=光斑 transform，bg=背景位移）——
GlAnim.register({ id: 'A', label: '斜线流动',
  mesh: '@keyframes glMeshA { 0% { transform: translate3d(-28%,-26%,0) scale(1); } 50% { transform: translate3d(28%,26%,0) scale(1.16); } 100% { transform: translate3d(-28%,-26%,0) scale(1); } }',
  bg: '@keyframes glBgA { 0% { background-position: 0% 0%; } 50% { background-position: 100% 100%; } 100% { background-position: 0% 0%; } }' });
GlAnim.register({ id: 'B', label: '横向飘逸',
  mesh: '@keyframes glMeshB { 0% { transform: translate3d(-46%,4%,0) scale(1.06); } 50% { transform: translate3d(46%,-4%,0) scale(0.94); } 100% { transform: translate3d(-46%,4%,0) scale(1.06); } }',
  bg: '@keyframes glBgB { 0% { background-position: 0% 50%; } 50% { background-position: 100% 50%; } 100% { background-position: 0% 50%; } }' });
GlAnim.register({ id: 'C', label: '纵向起伏',
  mesh: '@keyframes glMeshC { 0% { transform: translate3d(-4%,-42%,0) scale(1); } 50% { transform: translate3d(4%,42%,0) scale(1.14); } 100% { transform: translate3d(-4%,-42%,0) scale(1); } }',
  bg: '@keyframes glBgC { 0% { background-position: 50% 0%; } 50% { background-position: 50% 100%; } 100% { background-position: 50% 0%; } }' });
GlAnim.register({ id: 'D', label: '环绕轨迹',
  mesh: '@keyframes glMeshD { 0% { transform: rotate(0) translateX(26%) rotate(0) scale(1); } 100% { transform: rotate(360deg) translateX(26%) rotate(-360deg) scale(1); } }',
  bg: '@keyframes glBgD { 0% { background-position: 0% 0%; } 25% { background-position: 100% 0%; } 50% { background-position: 100% 100%; } 75% { background-position: 0% 100%; } 100% { background-position: 0% 0%; } }' });

OK.core_animations = Object.assign(OK.core_animations || {}, { GlAnim: GlAnim });
})(window.OKC = window.OKC || {});
