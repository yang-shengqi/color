(function (OK) {
'use strict';
/* ============================================================
 * js/system/screenshot.js —— 全站截图引擎（唯一真源，单一职责）
 * 三条路径自动路由，互不打架：
 *   ① canvas 2D / WebGL：直接 drawImage 放大重绘（最快最准）
 *   ② 纯 DOM/CSS 组件：html2canvas-pro 兜底（懒加载，支持 oklch 现代色彩）
 *   ③ 混合（DOM 里嵌 canvas）：html2canvas-pro 一并处理（其内部对 canvas 走 drawImage）
 * 对外 API：GlShot.capture(el, targetWidth)  → 0/空 = 1x，2560 = 2K，3840 = 4K
 * 依赖：js/system/lib/html2canvas-pro.min.js（首次点击截图才加载，不拖慢页面）
 * ============================================================ */
const { toast } = OK.toastNs;

const LIB = (typeof window !== 'undefined' && window.GL_BASE ? window.GL_BASE : '') + 'js/system/lib/html2canvas-pro.min.js';
let h2cPromise = null;
function loadH2C() {
  if (window.html2canvas) return Promise.resolve(window.html2canvas);
  if (!h2cPromise) {
    h2cPromise = new Promise(function (res, rej) {
      const sc = document.createElement('script');
      sc.src = LIB;
      sc.onload = function () { res(window.html2canvas); };
      sc.onerror = function () { h2cPromise = null; rej(new Error('引擎加载失败')); };
      document.head.appendChild(sc);
    });
  }
  return h2cPromise;
}
function download(url, name) { const a = document.createElement('a'); a.href = url; a.download = name; a.click(); }
/* WebGL 上下文探测：这类画布必须走原生 drawImage（html2canvas 对未保留缓冲区会截出黑图） */
function glCanvasIn(el) {
  const list = el.querySelectorAll('canvas');
  for (let i = 0; i < list.length; i++) {
    try { if (list[i].getContext('webgl') || list[i].getContext('webgl2')) return list[i]; } catch (e) { /* 已被占用返回 null，继续 */ }
  }
  return null;
}
function nativeShot(source, tw, th) {
  const out = document.createElement('canvas');
  out.width = tw; out.height = th;
  const ctx = out.getContext('2d');
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(source, 0, 0, tw, th);
  return out;
}
/* —— 3D 组件真像素截图（html2canvas 不支持 preserve-3d/perspective，会把 3D 拍平变形）——
 * 由组件在渲染根上打 data-shot3d 显式声明（避免误伤只含轻微 3D 的既有组件，如 3D 卡片）。 */
function wantsScreenShot(el) {
  return !!(el && ((el.getAttribute && el.getAttribute('data-shot3d')) || el.querySelector('[data-shot3d]')));
}
/* 动画渐变 + blur 辉光层（主视觉 hero）：html2canvas-pro 会拍平 → 走真像素通道（2026-12-25 同步自主站 screenshot.js） */
function hasGlowFx(el) {
  if (!el || !el.querySelector) return false;
  const bg = el.querySelector('.clv-bg');
  if (!bg) return false;
  const cs = getComputedStyle(bg);
  const blurred = cs.filter && cs.filter !== 'none' && cs.filter.indexOf('blur') >= 0;
  const animated = cs.animationName && cs.animationName !== 'none';
  return !!(blurred || animated);
}
/* —— SVG foreignObject 快照：浏览器原生渲染克隆 DOM，blur/渐变/oklch 无损，动画冻结当前帧，无弹窗 —— */
function svgShot(el, tw, th) {
  const er = el.getBoundingClientRect();
  const W = Math.round(er.width), H = Math.round(er.height);
  if (!W || !H) return Promise.reject(new Error('empty-rect'));
  const clone = el.cloneNode(true);
  let css = '';
  try {
    for (const st of document.querySelectorAll('style')) css += st.textContent + '\n';
    for (const link of document.querySelectorAll('link[rel="stylesheet"]')) {
      try { for (const r of link.sheet.cssRules) css += r.cssText + '\n'; } catch (e) { }
    }
  } catch (e) { }
  const src = el.querySelectorAll('*');
  const dst = clone.querySelectorAll('*');
  for (let i = 0; i < src.length; i++) {
    const cs = getComputedStyle(src[i]);
    let txt = '';
    for (let k = 0; k < cs.length; k++) {
      const p = cs[k];
      if (p === 'animation' || p === 'animation-name' || p === 'transition' || p === 'cursor' || p === 'pointer-events') continue;
      const v = cs.getPropertyValue(p);
      if (v && v !== 'initial' && v !== 'normal') txt += p + ':' + v + ';';
    }
    if (dst[i]) dst[i].setAttribute('style', txt + 'animation:none!important;transition:none!important;');
  }
  const rootCs = getComputedStyle(el);
  clone.setAttribute('style', 'width:' + W + 'px;height:' + H + 'px;position:relative;overflow:hidden;animation:none!important;transition:none!important;' + (rootCs.borderRadius && rootCs.borderRadius !== '0px' ? 'border-radius:' + rootCs.borderRadius + ';' : ''));
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + tw + '" height="' + th + '" viewBox="0 0 ' + W + ' ' + H + '">' +
    '<foreignObject width="100%" height="100%">' +
    '<div xmlns="http://www.w3.org/1999/xhtml" style="width:' + W + 'px;height:' + H + 'px;overflow:hidden;position:relative">' +
    '<style>' + css.replace(/<\/?style/gi, '') + '</style>' + clone.outerHTML +
    '</div></foreignObject></svg>';
  return new Promise(function (res, rej) {
    const img = new Image();
    img.onload = function () {
      const out = document.createElement('canvas'); out.width = tw; out.height = th;
      const ctx = out.getContext('2d');
      ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, 0, 0, tw, th);
      res(out);
    };
    img.onerror = function () { rej(new Error('svg-render-fail')); };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  });
}
/* 抓当前标签页真实画面：截图瞬间把目标元素临时铺满视口（fixed inset:0），抓整帧即元素本身，
 * 彻底避开「video 像素 ↔ CSS 坐标」比例映射误差（DPR/缩放/滚动都会让裁切错位）。抓完立即还原内联样式。 */
function tabShot(el, tw, th) {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) {
    return Promise.reject(new Error('no-getdisplaymedia'));
  }
  const prevStyle = el.getAttribute('style') || '';
  const FORCE = [['position', 'fixed'], ['inset', '0'], ['width', '100vw'], ['height', '100vh'], ['margin', '0'], ['border-radius', '0'], ['z-index', '2147483000']];
  const restore = function () { el.setAttribute('style', prevStyle); };
  FORCE.forEach(function (kv) { el.style.setProperty(kv[0], kv[1], 'important'); });
  // 触发一次重排，让画廊在新尺寸下重新居中
  void el.offsetWidth;
  return new Promise(function (res) { requestAnimationFrame(function () { setTimeout(res, 120); }); })
    .then(function () {
      return navigator.mediaDevices.getDisplayMedia({
        video: true, audio: false,
        preferCurrentTab: true, selfBrowserSurface: 'include', surfaceSwitching: 'include', monitorSurfaces: false
      });
    })
    .then(function (stream) {
      const track = stream.getVideoTracks()[0];
      const video = document.createElement('video');
      video.muted = true; video.playsInline = true; video.srcObject = stream;
      return new Promise(function (res) {
        let done = false; const fin = function () { if (!done) { done = true; res(); } };
        video.onloadedmetadata = function () { video.play().then(fin).catch(fin); };
        setTimeout(fin, 900); // 兜底：metadata 迟迟不来也继续
      }).then(function () {
        return new Promise(function (res) { setTimeout(res, 260); }); // 等真实帧上屏
      }).then(function () {
        const out = document.createElement('canvas'); out.width = tw; out.height = th;
        const ctx = out.getContext('2d');
        ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(video, 0, 0, video.videoWidth || tw, video.videoHeight || th, 0, 0, tw, th);
        try { track.stop(); } catch (e) {}
        restore();
        return out;
      });
    })
    .catch(function (e) { restore(); throw e; });
}
/* 画面是否有 canvas 之外的可视 DOM 覆盖层（hero 内容 / 图案 / 遮罩 / 鼠标光）→ 需要合成而非只截画布 */
function hasOverlayDom(el) {
  return !!(el.querySelector('.gl-content, .gl-pattern, .gl-mask, .gl-spotlight, .gl-grain, .gl-stops'));
}
/* DOM 覆盖层 → 透明画布（hero 钉回真实位置，绕开 h2c 的 flex 缺陷）。截图合成与录像共用。 */
function overlayShot(el, scale) {
  const er = el.getBoundingClientRect();
  const pinned = [];
  el.querySelectorAll('.gl-content > *').forEach(function (n) {
    const r = n.getBoundingClientRect();
    pinned.push({ left: r.left - er.left, top: r.top - er.top, w: r.width, h: r.height });
  });
  return loadH2C().then(function (h2c) {
    return h2c(el, {
      useCORS: true, scale: scale, backgroundColor: 'transparent',
      ignoreElements: function (n) {
        return !!(n.closest && n.closest('canvas')) ||
          !!(n.classList && (n.classList.contains('gl-menu') || n.classList.contains('gl-tb') || n.classList.contains('gl-brand') || n.classList.contains('gl-kernel-badge')));
      },
      onclone: function (doc) {
        try {
          const st = doc.createElement('style');
          st.textContent = '*{transition:none!important;animation-play-state:paused!important}';
          doc.head.appendChild(st);
          /* 覆盖层只画文字/形状：中和 screen/canvas 底色，否则不透明底会盖住底下的画布 */
          doc.querySelectorAll('.gl-screen, .gl-canvas, .gl-viewport').forEach(function (n) { n.style.background = 'transparent'; n.style.backgroundColor = 'transparent'; });
          /* 绝对定位钉回真实位置：只改 position/left/top，绝不覆盖 width/height（inline-flex 徽章/按钮会被压塌） */
          doc.querySelectorAll('.gl-content').forEach(function (c) {
            const kids = c.children;
            for (let i = 0; i < kids.length; i++) {
              const p = pinned[i]; if (!p || !p.w) continue;
              const k = kids[i];
              k.style.position = 'absolute';
              k.style.left = p.left + 'px';
              k.style.top = p.top + 'px';
              k.style.margin = '0';
            }
          });
        } catch (e) { /* 钉位失败也别让整层抛错丢失 */ }
      },
    });
  });
}

/* 整屏单趟（DOM-only 组件的帧源 / 截图兜底）：h2c 画整屏含画布，hero 钉位 */
function fullShot(el, scale) {
  return loadH2C().then(function (h2c) {
    const er = el.getBoundingClientRect();
    const pinned = [];
    el.querySelectorAll('.gl-content > *').forEach(function (n) { const r = n.getBoundingClientRect(); pinned.push({ left: r.left - er.left, top: r.top - er.top, w: r.width, h: r.height }); });
    return h2c(el, {
      useCORS: true, scale: scale, backgroundColor: getComputedStyle(el).backgroundColor || '#0b0b14',
      ignoreElements: function (n) { return !!(n.classList && (n.classList.contains('gl-menu') || n.classList.contains('gl-tb') || n.classList.contains('gl-brand') || n.classList.contains('gl-kernel-badge'))); },
      onclone: function (doc) {
        try {
          const st = doc.createElement('style');
          st.textContent = '*{transition:none!important;animation-play-state:paused!important}';
          doc.head.appendChild(st);
          doc.querySelectorAll('.gl-content').forEach(function (c) {
            const kids = c.children;
            for (let i = 0; i < kids.length; i++) { const p = pinned[i]; if (!p || !p.w) continue; const k = kids[i]; k.style.position = 'absolute'; k.style.left = p.left + 'px'; k.style.top = p.top + 'px'; k.style.margin = '0'; }
          });
        } catch (e) { /* 兜底也吃钉位失败 */ }
      },
    });
  });
}

const GlShot = {
  /* el = 截图目标（.gl-screen），targetWidth = 0/2560/3840 */
  capture(el, targetWidth) {
    const w = el.clientWidth, h = el.clientHeight;
    if (!w || !h) { toast('画布尚未就绪'); return; }
    const scale = targetWidth ? Math.max(1, targetWidth / w) : (window.devicePixelRatio || 1);
    const tw = Math.round(w * scale), th = Math.round(h * scale);

    /* 路径①：目标本身就是 canvas（canvas/WebGL 组件的画布节点） */
    if (el.tagName === 'CANVAS') {
      try { download(nativeShot(el, tw, th).toDataURL('image/png'), 'glcss-' + tw + 'x' + th + '.png'); toast('截图成功 · ' + tw + '×' + th); }
      catch (e) { toast('截图失败：画布跨域受限'); }
      return;
    }
    /* 路径⓪：3D DOM 组件 → 屏幕捕获真像素（html2canvas 会把 preserve-3d 拍平变形） */
    if (wantsScreenShot(el)) {
      toast('正在捕获 3D 画面（弹窗请选「当前标签页」）…');
      tabShot(el, tw, th).then(function (cv) {
        download(cv.toDataURL('image/png'), 'glcss-' + tw + 'x' + th + '.png');
        toast('截图成功 · ' + tw + '×' + th);
      }).catch(function (err) {
        if (err && (err.name === 'NotAllowedError' || err.name === 'AbortError')) { toast('已取消捕获，未截图'); return; }
        toast('3D 捕获不可用，改用近似渲染…');
        fullShot(el, scale).then(function (full) { download(full.toDataURL('image/png'), 'glcss-' + tw + 'x' + th + '.png'); toast('截图成功（兜底）· ' + tw + '×' + th); }).catch(function () { toast('截图失败'); });
      });
      return;
    }
    /* 路径⓪b：动画渐变/辉光层（hero）→ SVG 快照（光效无损、无弹窗），失败降级 h2c 近似 */
    if (!wantsScreenShot(el) && hasGlowFx(el)) {
      toast('正在渲染光效截图…');
      window.__shotPath = 'svg';
      svgShot(el, tw, th).then(function (cv) {
        download(cv.toDataURL('image/png'), 'glcss-' + tw + 'x' + th + '.png');
        toast('截图成功（光效无损）· ' + tw + '×' + th);
      }).catch(function () {
        toast('快照降级为近似渲染…');
        return fullShot(el, scale).then(function (full) { download(full.toDataURL('image/png'), 'glcss-' + tw + 'x' + th + '.png'); toast('截图成功（兜底）· ' + tw + '×' + th); }).catch(function () { toast('截图失败：渲染引擎加载失败'); });
      });
      return;
    }
    /* 路径③：DOM 里含 canvas */
    const inner = el.querySelector('canvas');
    if (inner && (glCanvasIn(el) || el.querySelectorAll('canvas').length === 1)) {
      /* ③b 合成：画布是背景、上面还有 hero/图案/遮罩等 DOM 层 →
         canvas 原生 drawImage 作底（避免 h2c 把 WebGL 截黑），DOM 覆盖层用 h2c 抓透明层叠加。
         h2c 不支持 flex 的 align/justify-center，会塌成块流 → 先量真实位置，onclone 里绝对定位钉回。 */
      if (hasOverlayDom(el)) {
        toast('正在合成画面截图…');
        let base;
        try {
          base = document.createElement('canvas'); base.width = tw; base.height = th;
          const bctx = base.getContext('2d');
          const bg = getComputedStyle(el).backgroundColor;
          if (bg && bg !== 'rgba(0, 0, 0, 0)' && bg !== 'transparent') { bctx.fillStyle = bg; bctx.fillRect(0, 0, tw, th); }
          bctx.drawImage(inner, 0, 0, tw, th);
        } catch (e) { toast('截图失败：画布跨域受限'); return; }
        /* 覆盖层（hero 钉位逻辑在 overlayShot 内，截图/录像共用一份） */
        overlayShot(el, scale).then(function (domCv) {
          const bctx = base.getContext('2d');
          bctx.drawImage(domCv, 0, 0, tw, th);
          download(base.toDataURL('image/png'), 'glcss-' + tw + 'x' + th + '.png');
          toast('截图成功 · ' + tw + '×' + th);
        }).catch(function () {
          /* 叠层失败 → 整屏单趟兜底（hero 必含；WebGL 画布因 preserveDrawingBuffer 也能被 h2c 读出） */
          fullShot(el, scale).then(function (full) {
            download(full.toDataURL('image/png'), 'glcss-' + tw + 'x' + th + '.png');
            toast('截图成功（单趟兜底）· ' + tw + '×' + th);
          }).catch(function () { toast('截图失败：渲染引擎加载失败'); });
        });
        return;
      }
      /* ③a 纯画布组件（无 DOM 覆盖层）→ 原生直拷 */
      try { download(nativeShot(inner, tw, th).toDataURL('image/png'), 'glcss-' + tw + 'x' + th + '.png'); toast('截图成功 · ' + tw + '×' + th); return; }
      catch (e) { /* 跨域污染等，落到 h2c 兜底 */ }
    }
    /* 路径②：纯 DOM/CSS 组件 → html2canvas-pro */
    toast('正在渲染 DOM 画面…');
    loadH2C().then(function (h2c) {
      return h2c(el, {
        useCORS: true,
        scale: scale,
        backgroundColor: getComputedStyle(el).backgroundColor || '#0b0b14',
        ignoreElements: function (n) { return !!(n.classList && (n.classList.contains('gl-menu') || n.classList.contains('gl-tb') || n.classList.contains('gl-brand') || n.classList.contains('gl-kernel-badge'))); },
        onclone: function (doc) {
          const st = doc.createElement('style');
          st.textContent = '*{transition:none!important;animation-play-state:paused!important}';
          doc.head.appendChild(st);
        },
      });
    }).then(function (cv) {
      download(cv.toDataURL('image/png'), 'glcss-' + tw + 'x' + th + '.png');
      toast('截图成功 · ' + tw + '×' + th);
    }).catch(function () { toast('截图失败：内容含跨域资源'); });
  },
  /* DOM 覆盖层（hero 钉位）→ 透明画布。录像合成用：开录时抓一次静态层，逐帧 drawImage 叠加 */
  overlayShot(el, scale) { return overlayShot(el, scale); },
  /* 整屏单趟（DOM-only 组件帧源 / 截图兜底） */
  fullShot(el, scale) { return fullShot(el, scale); },
};
window.GlShot = GlShot;

OK.GlShotNs = Object.assign(OK.GlShotNs || {}, { GlShot: GlShot });
})(window.OKC = window.OKC || {});
