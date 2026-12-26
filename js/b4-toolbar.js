(function (OK) {
'use strict';
/* glcss · ui/canvas-toolbar.js —— 画布工具栏：设备真实尺寸+适配 / 全屏 / 检测本机动画 / 暂停 / 刷新 / 截图 / 录像
 * 工具栏在画布外；只操作画布 DOM，走浏览器原生 API。 */
const { toast } = OK.toastNs;
const { GlShot } = OK.GlShotNs;
function ready(fn) { document.readyState !== 'loading' ? fn() : document.addEventListener('DOMContentLoaded', fn); }
function readDev() { const cs = getComputedStyle(document.documentElement); const n = (k) => parseFloat(cs.getPropertyValue(k)) || 0; return { browser: null, laptop: [n('--dev-laptop-w'), n('--dev-laptop-h')], tablet: [n('--dev-tablet-w'), n('--dev-tablet-h')], phone: [n('--dev-phone-w'), n('--dev-phone-h')] }; }

function init(root) {
  root = root || document;
  const tb = root.querySelector('.gl-tb');
  const canvas = root.querySelector('.gl-canvas16');
  const device = root.getElementById('device');
  if (!tb || !canvas || !device) return;
  const screen = device.querySelector('.gl-screen');
  const tag = root.getElementById('sizeTag');
  const badge = root.getElementById('animBadge');
  /* 内核徽章（WEBGL/CANVAS/SVG/CSS/DOM）：与 LIVE 同行排排坐（flex · gap 8px）。
     wrapper 定位一次到位，LIVE 与徽章在文档流内自然排列——无需任何 JS 测量定位；
     wrapper 在 screen 之外 → 截图/录像天然不含；pointer-events:none 不挡交互 */
  const liveEl = root.querySelector('.gl-live');
  const kernelBadge = (function () {
    var kb = root.getElementById('kernelBadge');
    if (kb) return kb;
    kb = document.createElement('span');
    kb.id = 'kernelBadge';
    kb.className = 'gl-kernel-badge';
    if (liveEl) {
      var wrap = document.createElement('div');
      wrap.className = 'gl-live-row';
      liveEl.parentNode.insertBefore(wrap, liveEl);
      wrap.appendChild(liveEl);
      wrap.appendChild(kb);
    } else if (screen) {
      screen.appendChild(kb);
    }
    return kb;
  })();
  function updateKernelBadge() {
    if (!kernelBadge) return;
    var k = 'DOM';
    /* 页面层指定类型优先（PAGE_COMPONENT.canvas），无指定再自动探测 */
    var pc = window.PAGE_COMPONENT || {};
    if (pc.canvas) {
      k = String(pc.canvas).toUpperCase();
    } else {
      var cv = screen.querySelector('canvas');
      if (cv) {
        try { if (cv.getContext('webgl2')) k = 'WEBGL'; else if (cv.getContext('2d')) k = 'CANVAS'; } catch (e) {}
      } else if (screen.querySelector('svg')) {
        k = 'SVG';
      } else {
        var host = screen.querySelector('.gl-canvas') || screen;
        var bi = getComputedStyle(host).backgroundImage;
        if (bi && bi !== 'none') k = 'CSS';
      }
    }
    kernelBadge.textContent = k;
  }
  updateKernelBadge();
  window.addEventListener('gl:refresh', updateKernelBadge);
  /* 引擎画布是 boot 时才插入 screen 的（探测可能跑在它之前）→ 监听 screen 子树变化，canvas 一出现立即重探 */
  if (screen && window.MutationObserver) {
    var kmo = new MutationObserver(function () { updateKernelBadge(); });
    kmo.observe(screen, { childList: true, subtree: false });
  }
  window.addEventListener('load', updateKernelBadge);
  const DEV = readDev();
  let paused = false, chunks = [];
  // 设备切换组的滑动胶囊（复用 tab 弹入）
  const devGroup = tb.querySelector('.gl-tb__group--dev');
  let glide = null;
  if (devGroup) { glide = document.createElement('span'); glide.className = 'gl-glide'; devGroup.insertBefore(glide, devGroup.firstChild); }
  function moveGlide() {
    if (!glide || !devGroup) return;
    const a = devGroup.querySelector('[data-device].is-active');
    if (!a) return;
    glide.style.width = a.offsetWidth + 'px';
    glide.style.transform = 'translateX(' + a.offsetLeft + 'px)';
  }

  function setAddr(txt) { const a = device.querySelector('.gl-titlebar .addr'); if (a) a.textContent = txt; }
  function fit() {
    const d = device.getAttribute('data-device'), dim = DEV[d];
    const vp = canvas.querySelector('.gl-viewport');
    device.style.transform = '';
    if (!dim) { // 电脑/浏览器：满画布无框
      if (vp) vp.classList.add('no-frame');
      setAddr('glcss.app');
      if (tag) tag.textContent = Math.round(vp.clientWidth) + 'px';
      return;
    }
    if (vp) vp.classList.remove('no-frame');
    const padX = 24;
    // 上下留白：取 10% 与 80px 的较小值（保证 ≤80px）
    const gap = Math.min(vp.clientHeight * 0.1, 80);
    const usableH = Math.max(40, vp.clientHeight - gap * 2);
    const scale = Math.min(1, (vp.clientWidth - padX) / dim[0], usableH / dim[1]);
    device.style.transform = 'translate(-50%, -50%) scale(' + scale.toFixed(3) + ')';
    setAddr(dim[0] + ' × ' + dim[1]);
    if (tag) tag.textContent = Math.round(vp.clientWidth) + 'px';
  }
  function setDevice(d) {
    device.setAttribute('data-device', d);
    canvas.setAttribute('data-device', d);
    tb.querySelectorAll('[data-device]').forEach((b) => { b.classList.toggle('is-active', b.dataset.device === d); });
    requestAnimationFrame(function () { fit(); moveGlide(); window.dispatchEvent(new CustomEvent('gl:refresh', { detail: { device: d } })); });
  }
  // 检测本机是否开启动画（系统 prefers-reduced-motion）
  function detect() {
    const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (badge) { badge.textContent = reduce ? '关' : '开'; badge.classList.add('show'); badge.dataset.reduce = reduce ? '1' : '0'; }
    return reduce;
  }
  function canvasAnims() { try { return document.getAnimations().filter((a) => { const t = a.effect && a.effect.target; return t && canvas.contains(t); }); } catch (e) { return []; } }
  function togglePause() {
    paused = !paused;
    canvasAnims().forEach((a) => { paused ? a.pause() : a.play(); });
    /* 系统层动画劫持：广播暂停态 → console 转发当前模块 onPause 钩子 → 组件引擎停帧（WebGL rAF 不受 WAAPI 管辖） */
    window.dispatchEvent(new CustomEvent('gl:pause', { detail: { paused: paused } }));
    const pb = tb.querySelector('[data-act="pause"]');
    if (pb) { pb.classList.toggle('is-active', paused); }
  }
  function refresh() {
    canvasAnims().forEach((a) => { try { a.cancel(); a.play(); } catch (e) {} });
    window.dispatchEvent(new CustomEvent('gl:refresh', { detail: { device: device.getAttribute('data-device') } }));
    paused = false; const pb = tb.querySelector('[data-act="pause"]'); if (pb) { pb.classList.remove('is-active'); }
    window.dispatchEvent(new CustomEvent('gl:pause', { detail: { paused: false } }));
    fit();
    const ric = (tb.querySelector('[data-act="refresh"]') || {}).querySelector && tb.querySelector('[data-act="refresh"]').querySelector('.gl-ic');
    if (ric) { ric.classList.remove('is-spin'); void ric.offsetWidth; ric.classList.add('is-spin'); ric.addEventListener('animationend', function h() { ric.classList.remove('is-spin'); ric.removeEventListener('animationend', h); }); }
    toast('已刷新画布内容');
  }
  function fullscreen() {
    const ed = root.getElementById('editor') || canvas;
    if (document.fullscreenElement) { if (document.exitFullscreen) document.exitFullscreen(); }
    else if (ed.requestFullscreen) ed.requestFullscreen();
  }
  function download(url, name) { const a = document.createElement('a'); a.href = url; a.download = name; a.click(); }
  function shotMenu(btn) {
    const old = document.querySelector('.gl-menu--popup'); if (old) { old.remove(); return; }
    const m = document.createElement('div'); m.className = 'gl-menu gl-menu--popup';
    m.innerHTML = '<button class="gl-menu__item is-active" data-w="0">1x</button><button class="gl-menu__item" data-w="2560">2K</button><button class="gl-menu__item" data-w="3840">4K</button>';
    (document.fullscreenElement || document.body).appendChild(m);
    const r = btn.getBoundingClientRect();
    m.style.left = Math.min(r.left, innerWidth - 150) + 'px'; m.style.top = (r.bottom + 6) + 'px';
    m.addEventListener('click', function (e) { const b = e.target.closest('[data-w]'); if (b) { GlShot.capture(screen, +b.dataset.w || 0); m.remove(); } });
    setTimeout(function () { document.addEventListener('click', function h(ev) { if (!m.contains(ev.target)) { m.remove(); document.removeEventListener('click', h); } }); }, 0);
  }
  // 录像：1x / 2K / 4K。统一引擎·全组件兼容（WebGL/canvas2D 画布逐帧 + DOM 层节流重抓；纯 CSS/SVG 组件整屏为帧）——边改边录。
  let recRaf = 0;
  function startRecord(targetW, btn) {
    if (!window.MediaRecorder) { toast('浏览器不支持 MediaRecorder'); return; }
    const cv = screen.querySelector('canvas');   // 可为 null：纯 CSS/SVG 组件走整屏帧
    const w = screen.clientWidth, h = screen.clientHeight;
    if (!w || !h) { toast('画布尚未就绪'); return; }
    const tw = targetW || Math.max(w, cv ? cv.width : w), scale = tw / w, th = Math.round(h * scale);
    const out = document.createElement('canvas'); out.width = tw; out.height = th;
    const octx = out.getContext('2d');
    let overlay = null, refreshing = false, timer = 0, mo = null;
    /* DOM 层帧源：有画布 → 透明覆盖层（画布另逐帧画）；无画布 → 整屏就是帧 */
    function refreshOverlay() {
      if (refreshing) return;
      refreshing = true;
      const p = cv ? GlShot.overlayShot(screen, scale) : GlShot.fullShot(screen, scale);
      p.then(function (ov) { overlay = ov; refreshing = false; }).catch(function () { refreshing = false; });
    }
    (function loop() {
      const bgc = getComputedStyle(screen).backgroundColor;
      if (bgc && bgc !== 'rgba(0, 0, 0, 0)' && bgc !== 'transparent') { octx.fillStyle = bgc; octx.fillRect(0, 0, tw, th); }
      if (cv) octx.drawImage(cv, 0, 0, tw, th);
      if (overlay) octx.drawImage(overlay, 0, 0, tw, th);
      recRaf = requestAnimationFrame(loop);
    })();
    const stream = out.captureStream(30);
    function begin() {
      if (btn._rec) return;
      let rec;
      try { rec = new MediaRecorder(stream, { mimeType: 'video/webm' }); } catch (e) { stopPump(); toast('不支持 MediaRecorder'); return; }
      chunks = [];
      rec.ondataavailable = function (e) { if (e.data.size) chunks.push(e.data); };
      rec.onstop = function () { stopPump(); download(URL.createObjectURL(new Blob(chunks, { type: 'video/webm' })), 'glcss-' + tw + 'x' + th + '.webm'); btn.classList.remove('is-rec'); toast('录像成功 · ' + tw + '×' + th); };
      rec.start(); btn.classList.add('is-rec'); btn._rec = rec;
      toast('开始录像 · ' + tw + '×' + th + (cv ? '' : '（DOM 组件约 5-10fps）'));
    }
    /* 边改边录：控制台一改（MutationObserver 防抖 150ms）立即重抓 DOM 层；另设 500ms 安全轮询兜底 CSS 动画类变化 */
    function stopPump() { cancelAnimationFrame(recRaf); clearInterval(timer); if (mo) mo.disconnect(); }
    refreshOverlay();
    timer = setInterval(refreshOverlay, 500);
    mo = new MutationObserver(function () { clearTimeout(mo._t); mo._t = setTimeout(refreshOverlay, 150); });
    mo.observe(screen, { subtree: true, childList: true, attributes: true, attributeFilter: ['style', 'class'] });
    begin();
  }
  function recordMenu(btn) {
    if (btn._rec && btn._rec.state === 'recording') { btn._rec.stop(); btn._rec = null; return; }
    const old = document.querySelector('.gl-menu--popup'); if (old) { old.remove(); return; }
    const m = document.createElement('div'); m.className = 'gl-menu gl-menu--popup';
    m.innerHTML = '<button class="gl-menu__item is-active" data-w="0">1x</button><button class="gl-menu__item" data-w="2560">2K</button><button class="gl-menu__item" data-w="3840">4K</button>';
    (document.fullscreenElement || document.body).appendChild(m);
    const r = btn.getBoundingClientRect(); m.style.left = Math.min(r.left, innerWidth - 150) + 'px'; m.style.top = (r.bottom + 6) + 'px';
    m.addEventListener('click', function (e) { const b = e.target.closest('[data-w]'); if (b) { startRecord(+b.dataset.w || 0, btn); m.remove(); } });
    setTimeout(function () { document.addEventListener('click', function h(ev) { if (!m.contains(ev.target)) { m.remove(); document.removeEventListener('click', h); } }); }, 0);
  }

  tb.addEventListener('click', function (e) {
    const dev = e.target.closest('[data-device]'); if (dev) { setDevice(dev.dataset.device); return; }
    const act = e.target.closest('[data-act]'); if (!act) return;
    const a = act.dataset.act;
    if (a === 'fullscreen') fullscreen();
    else if (a === 'detect') { const r = detect(); toast(r ? '本机已开启「减少动态效果」→ 动画关闭' : '本机动画已开启'); }
    else if (a === 'pause') togglePause();
    else if (a === 'refresh') refresh();
    else if (a === 'shot') shotMenu(act);
    else if (a === 'record') recordMenu(act);
  });

  window.addEventListener('resize', function () { fit(); moveGlide(); });
  // 全屏切换：图标在 放大/缩小 间互换，全屏时该按钮即“退出全屏”
  document.addEventListener('fullscreenchange', function () {
    const fs = !!document.fullscreenElement;
    const use = tb.querySelector('[data-act="fullscreen"] use');
    if (use) use.setAttribute('href', fs ? '#i-minimize' : '#i-maximize');
    const fb = tb.querySelector('[data-act="fullscreen"]');
    if (fb) { fb.title = fs ? '退出全屏' : '全屏'; fb.setAttribute('aria-label', fs ? '退出全屏' : '全屏'); }
  });
  // 画布尺寸（含切设备的宽高比过渡）变化时重新适配，避免用旧高度算缩放
  if (window.ResizeObserver) { const ro = new ResizeObserver(function () { fit(); }); const _vp = canvas.querySelector('.gl-viewport'); if (_vp) ro.observe(_vp); }
  if (window.matchMedia) { const mq = matchMedia('(prefers-reduced-motion: reduce)'); detect(); if (mq.addEventListener) mq.addEventListener('change', detect); }
  requestAnimationFrame(function () { fit(); moveGlide(); });
  return { fit, setDevice };
}

ready(function () { init(document); });

OK.canvasToolbar = Object.assign(OK.canvasToolbar || {}, { init: init });
})(window.OKC = window.OKC || {});
