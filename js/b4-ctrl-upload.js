(function (OK) {
'use strict';
/* ============================================================
 * glcss · controls/upload.js —— 图片上传控件（一个功能一个 js，全站复用）
 * 接口：export default { type:'upload', render(api) -> Node }；值：string（dataURL）。
 * 只走「选本地图片 → FileReader 转 dataURL → 浏览器内预览」，不接受/显示 URL。
 * ============================================================ */

var __default = {
  type: 'upload',
  render({ ctrl, value, setValue, el: _el, toast }) {
    const wrap = _el('span', 'gl-cell__upload');
    const btn = _el('button', 'gl-cell__uploadbtn'); btn.type = 'button';
    btn.textContent = '上传图片';
    const name = _el('span', 'gl-cell__uploadname');
    name.textContent = value ? '' : '未选择';
    name.style.display = value ? 'none' : '';   /* 已上传不占位，不挤压控制栏 */
    const inp = _el('input', 'gl-cell__uploadfile'); inp.type = 'file'; inp.accept = 'image/*'; inp.style.display = 'none';
    inp.setAttribute('aria-label', ctrl.label || '上传图片');
    btn.addEventListener('click', () => inp.click());
    inp.addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      inp.value = '';                                   // 复位：允许再次选同一文件也能触发（借鉴 twentytwenty）
      name.style.display = 'none';   /* 上传后立即隐藏文件名 */
      const reader = new FileReader();
      reader.onload = (ev) => { setValue(ev.target.result); };
      reader.onerror = () => { if (toast) toast('读取失败'); };
      reader.readAsDataURL(file);
    });
    wrap.appendChild(btn); wrap.appendChild(name); wrap.appendChild(inp);
    return wrap;
  },
  sync(node, value) {
    const name = node.querySelector('.gl-cell__uploadname');
    if (name) { name.textContent = value ? '' : '未选择'; name.style.display = value ? 'none' : ''; }
  }
};

OK.ctrl_upload = Object.assign(OK.ctrl_upload || {}, { default: __default });
})(window.OKC = window.OKC || {});
