/* oklch-color · state.js —— classic 命名空间件（依赖按 <script> 顺序，勿改） */
(function (OK) {
'use strict';
/* js/state.js —— 共享主色状态（引擎与色卡之间的唯一真源，发布/订阅，模块解耦） */
const subs=[];
let base={ hex:'#10B981', hue:162, chroma:0.15, light:0.70 };
function getBase(){ return { ...base }; }
function setBase(p){ base={ ...base, ...p }; subs.forEach(fn=>fn(getBase())); }
function onBase(fn){ subs.push(fn); fn(getBase()); }

OK.state = Object.assign(OK.state || {}, { getBase, setBase, onBase });
})(window.OKC = window.OKC || {});
