(function (OK) {
'use strict';
/* ============================================================
 * glcss · controls/index.js —— 控件注册表（控件层唯一对外入口）
 * 约定：一个控件一个文件，导出 { type, render(api) }；在此登记后引擎即可按 type 调度。
 * 造控件的节奏：新建 xxx.js → 这里加一行 import + 进 CONTROLS → 验证 → 下一个。
 * ============================================================ */
const range = (OK.ctrl_range).default;
const select = (OK.ctrl_select).default;
const colorArray = (OK.ctrl_colorArray).default;
const buttonList = (OK.ctrl_buttonList).default;
const toggle = (OK.ctrl_toggle).default;
const nineDir = (OK.ctrl_nineDir).default;
const button = (OK.ctrl_button).default;
const dirMenu = (OK.ctrl_dirMenu).default;
const color = (OK.ctrl_color).default;
const text = (OK.ctrl_text).default;
const textarea = (OK.ctrl_textarea).default;
const pad4 = (OK.ctrl_pad4).default;
const upload = (OK.ctrl_upload).default;

const CONTROLS = {
  range,
  select,
  colorArray,
  buttonList,
  toggle,
  nineDir,
  button,
  dirMenu,
  color,
  text,
  textarea,
  pad4,
  upload
  // textArray, radius4  ← 逐个造好后登记
};

const GlControls = {
  get(type) { return CONTROLS[type] || null; },
  has(type) { return !!CONTROLS[type]; },
  types() { return Object.keys(CONTROLS); },
  register(ctrl) { if (ctrl && ctrl.type) CONTROLS[ctrl.type] = ctrl; return ctrl; }
};

OK.ctrl_index = Object.assign(OK.ctrl_index || {}, { GlControls: GlControls });
})(window.OKC = window.OKC || {});
