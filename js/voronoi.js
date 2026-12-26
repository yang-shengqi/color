(function (OK) {
'use strict';
/* ============================================================
 * color/voronoi.js —— Voronoi WebGL2 引擎（移植自 MY-ToolHub/voronoi.js，改 ES module）
 * 自包含：createVoronoi(canvas, container, params, shaders) → { setParams, prepareSnapshot, restoreSnapshot, destroy }
 * 已内置：ResizeObserver 自适应、IntersectionObserver 离屏暂停、visibilitychange、quality 分辨率因子、destroy 全量回收。
 * 配色页 harmony-vor.js 调用它；颜色由上方色卡自动注入。
 * ============================================================ */
const QUAD_VERTEX = `#version 300 es
in vec2 aPosition;
void main() {
  gl_Position = vec4(aPosition, 0.0, 1.0);
}`;

const COMMON = `#version 300 es
precision highp float;
const float PI = 3.14159265;
const float TAU = 6.28318531;
const float HALF_PI = 1.5707963;
`;

const VORONOI_FRAG = `${COMMON}
uniform vec2 uView;
uniform vec2 uOffset;
uniform float uScale;
uniform float uRotation;
uniform float uTime;

uniform vec4 uColors[5];
uniform float uColorsCount;
uniform float uStepsPerColor;
uniform vec4 uColorGlow;
uniform vec4 uColorGap;
uniform float uDistortion;
uniform float uGap;
uniform float uGlow;
uniform float uOpacity;
uniform vec2 uMousePx;
uniform float uMouseOn;

out vec4 fragColor;

vec2 randomGB(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return vec2(fract((p3.x + p3.y) * p3.z), fract((p3.x + p3.z) * p3.y));
}

vec4 voronoi(vec2 x, float t) {
  vec2 ip = floor(x);
  vec2 fp = fract(x);

  vec2 mg, mr;
  float md = 8.0;
  float rand = 0.0;

  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      vec2 g = vec2(float(i), float(j));
      vec2 o = randomGB(ip + g);
      float raw_hash = o.x;
      o = 0.5 + uDistortion * sin(t + TAU * o);
      vec2 r = g + o - fp;
      float d = dot(r, r);

      if (d < md) {
        md = d;
        mr = r;
        mg = g;
        rand = raw_hash;
      }
    }
  }

  md = 8.0;
  for (int j = -2; j <= 2; j++) {
    for (int i = -2; i <= 2; i++) {
      vec2 g = mg + vec2(float(i), float(j));
      vec2 o = randomGB(ip + g);
      o = 0.5 + uDistortion * sin(t + TAU * o);
      vec2 r = g + o - fp;
      if (dot(mr - r, mr - r) > 0.00001) {
        md = min(md, dot(0.5 * (mr + r), normalize(r - mr)));
      }
    }
  }

  return vec4(md, mr, rand);
}

void main() {
  vec2 coord = gl_FragCoord.xy - 0.5 * uView + uOffset;
  float c = cos(uRotation);
  float sn = sin(uRotation);
  coord = mat2(c, -sn, sn, c) * coord;

  coord /= max(1.0, uView.y) * max(0.01, uScale);

  vec2 shape_uv = coord;
  shape_uv *= 1.25;

  float t = uTime;
  vec4 voronoiRes = voronoi(shape_uv, t);

  /* 悬停微交互：光标所在细胞整体提亮 + 径向柔和辉光覆盖临近细胞（跨边界平滑过渡，不闪断） */
  vec2 cellCenter = shape_uv + voronoiRes.yz;
  vec2 mcoord = uMousePx - 0.5 * uView + uOffset;
  mcoord = mat2(c, -sn, sn, c) * mcoord;
  mcoord /= max(1.0, uView.y) * max(0.01, uScale);
  mcoord *= 1.25;
  vec4 mres = voronoi(mcoord, t);
  vec2 mouseCenter = mcoord + mres.yz;
  float same = 1.0 - smoothstep(0.0, 0.03, length(cellCenter - mouseCenter)); // 命中整个细胞（同细胞 d≈0）
  float halo = smoothstep(1.0, 0.0, length(shape_uv - mcoord));               // 径向柔和辉光，溢出到临近细胞
  float hov = clamp(same * 0.9 + halo * 0.45, 0.0, 1.0) * uMouseOn;

  float shape = clamp(voronoiRes.w, 0.0, 1.0);
  float mixer = (shape - 0.5 / uColorsCount) * uColorsCount;
  float steps = max(1.0, uStepsPerColor);

  vec4 gradient = uColors[0];
  gradient.rgb *= gradient.a;

  for (int i = 1; i < 5; i++) {
    if (i >= int(uColorsCount)) break;
    float localT = clamp(mixer - float(i - 1), 0.0, 1.0);
    localT = round(localT * steps) / steps;
    vec4 cc = uColors[i];
    cc.rgb *= cc.a;
    gradient = mix(gradient, cc, localT);
  }

  if ((mixer < 0.0) || (mixer > (uColorsCount - 1.0))) {
    float localT = mixer + 1.0;
    if (mixer > (uColorsCount - 1.0)) {
      localT = mixer - (uColorsCount - 1.0);
    }
    localT = round(localT * steps) / steps;
    vec4 cFst = uColors[0];
    cFst.rgb *= cFst.a;
    vec4 cLast = uColors[int(uColorsCount - 1.0)];
    cLast.rgb *= cLast.a;
    gradient = mix(cLast, cFst, localT);
  }

  vec3 cellColor = gradient.rgb;
  float cellOpacity = gradient.a;

  float glows = length(voronoiRes.yz * uGlow);
  glows = pow(glows, 1.5);

  vec3 color = mix(cellColor, uColorGlow.rgb * uColorGlow.a, uColorGlow.a * glows);
  float opacity = cellOpacity + uColorGlow.a * glows;

  float edge = voronoiRes.x;
  float smoothEdge = 0.0025 / max(0.05, uScale);
  edge = smoothstep(uGap - smoothEdge, uGap + smoothEdge, edge);

  color = mix(uColorGap.rgb * uColorGap.a, color, edge);
  opacity = mix(uColorGap.a, opacity, edge);

  color = clamp(color + vec3(hov * 0.30), 0.0, 1.0);

  fragColor = vec4(color, opacity * uOpacity);
}`;

const COMPOSITE = `${COMMON}
uniform sampler2D uScene;
uniform vec2 uResolution;
uniform float uOpacity;
out vec4 outColor;
void main() {
  vec2 uv = gl_FragCoord.xy / uResolution;
  vec4 c = texture(uScene, uv);
  outColor = vec4(c.rgb, c.a * uOpacity);
}`;

const SHADERS = { vertex: QUAD_VERTEX, scene: VORONOI_FRAG, composite: COMPOSITE };

const DEFAULTS = {
  colorCount: 5,
  color1: '#ff8247', color2: '#ffe53d', color3: '#99cc33', color4: '#33cc33', color5: '#33cc99',
  colorGlow: '#ffffff', colorGap: '#2e0000',
  stepsPerColor: 3, distortion: 0.40, gap: 0.00, glow: 0.00,
  mouseX: 0, mouseY: 0, mouseOn: 0,
  speed: 0.50, scale: 0.10, rotationDeg: 0,
  xOffset: 0, yOffset: 0, opacity: 1, quality: 1
};

const MAX_LIGHT_PIXELS = 8300000;
const MIN_SCENE_RATIO = 0.6;

function clamp(value, min, max) { return Math.min(max, Math.max(min, value)); }

function createVoronoi(canvas, container, rawParams, shaders) {
  if (!canvas || !container) return null;
  const settings = Object.assign({}, DEFAULTS, rawParams || {});

  const colorProbe = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const colorCache = new Map();
  function parseColor(input) {
    const key = String(input == null ? '#ffffff' : input);
    if (colorCache.has(key)) return colorCache.get(key);
    let rgba = [1, 1, 1, 1];
    if (colorProbe) {
      colorProbe.clearRect(0, 0, 1, 1); colorProbe.fillStyle = '#000000'; colorProbe.fillStyle = key; colorProbe.fillRect(0, 0, 1, 1);
      const d = colorProbe.getImageData(0, 0, 1, 1).data; rgba = [d[0] / 255, d[1] / 255, d[2] / 255, d[3] / 255];
    }
    colorCache.set(key, rgba); return rgba;
  }

  let gl = null, programs = null, buffer = null, vao = null, sceneTarget = null, floatTargets = false;
  const view = { width: 1, height: 1, sceneWidth: 1, sceneHeight: 1 };
  const state = { time: 0 };
  let raf = 0, last = 0, visible = true, destroyed = false, resizeObserver = null, intersectionObserver = null;

  function compileShader(context, type, source) {
    const shader = context.createShader(type); if (!shader) return null;
    context.shaderSource(shader, source); context.compileShader(shader);
    if (context.getShaderParameter(shader, context.COMPILE_STATUS)) return shader;
    console.error('[voronoi] 着色器编译失败：', context.getShaderInfoLog(shader)); context.deleteShader(shader); return null;
  }
  function linkProgram(context, fragmentSource) {
    const vs = compileShader(context, context.VERTEX_SHADER, shaders.vertex);
    const fs = compileShader(context, context.FRAGMENT_SHADER, fragmentSource);
    if (!vs || !fs) { if (vs) context.deleteShader(vs); if (fs) context.deleteShader(fs); return null; }
    const prog = context.createProgram(); if (!prog) { context.deleteShader(vs); context.deleteShader(fs); return null; }
    context.attachShader(prog, vs); context.attachShader(prog, fs); context.bindAttribLocation(prog, 0, 'aPosition'); context.linkProgram(prog);
    context.deleteShader(vs); context.deleteShader(fs);
    if (context.getProgramParameter(prog, context.LINK_STATUS)) {
      const uniforms = {}; const count = context.getProgramParameter(prog, context.ACTIVE_UNIFORMS);
      for (let i = 0; i < count; i++) { const info = context.getActiveUniform(prog, i); if (info) uniforms[info.name] = context.getUniformLocation(prog, info.name); }
      return { program: prog, uniforms: uniforms };
    }
    context.deleteProgram(prog); return null;
  }
  function createTarget(context) { return { texture: context.createTexture(), framebuffer: context.createFramebuffer(), width: 0, height: 0 }; }
  function sizeTarget(context, target, width, height) {
    if (target.width === width && target.height === height) return;
    target.width = width; target.height = height;
    context.bindTexture(context.TEXTURE_2D, target.texture);
    if (floatTargets) context.texImage2D(context.TEXTURE_2D, 0, context.RGBA16F, width, height, 0, context.RGBA, context.HALF_FLOAT, null);
    else context.texImage2D(context.TEXTURE_2D, 0, context.RGBA, width, height, 0, context.RGBA, context.UNSIGNED_BYTE, null);
    context.texParameteri(context.TEXTURE_2D, context.TEXTURE_MIN_FILTER, context.LINEAR);
    context.texParameteri(context.TEXTURE_2D, context.TEXTURE_MAG_FILTER, context.LINEAR);
    context.texParameteri(context.TEXTURE_2D, context.TEXTURE_WRAP_S, context.CLAMP_TO_EDGE);
    context.texParameteri(context.TEXTURE_2D, context.TEXTURE_WRAP_T, context.CLAMP_TO_EDGE);
    context.bindFramebuffer(context.FRAMEBUFFER, target.framebuffer);
    context.framebufferTexture2D(context.FRAMEBUFFER, context.COLOR_ATTACHMENT0, context.TEXTURE_2D, target.texture, 0);
  }
  function run(entry, target, width, height) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, target ? target.framebuffer : null);
    gl.viewport(0, 0, width, height); gl.useProgram(entry.program); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function bindTexture(entry, name, unit, texture) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, texture); gl.uniform1i(entry.uniforms[name], unit); }
  function setColorUniform(entry, name, values) { const loc = entry.uniforms[name]; if (loc) gl.uniform4f(loc, values[0], values[1], values[2], values[3]); }
  function uploadColors(entry, s) {
    const count = clamp(Math.round(s.colorCount || 1), 1, 5);
    const flat = new Float32Array(20);
    for (let i = 0; i < 5; i++) { const rgba = parseColor(s['color' + (i + 1)]); flat[i * 4] = rgba[0]; flat[i * 4 + 1] = rgba[1]; flat[i * 4 + 2] = rgba[2]; flat[i * 4 + 3] = rgba[3]; }
    const loc = entry.uniforms['uColors[0]'] || entry.uniforms['uColors']; if (loc) gl.uniform4fv(loc, flat);
    if (entry.uniforms.uColorsCount) gl.uniform1f(entry.uniforms.uColorsCount, count);
  }
  function render() {
    if (!gl || destroyed) return;
    const s = settings; gl.bindVertexArray(vao); sizeTarget(gl, sceneTarget, view.sceneWidth, view.sceneHeight);
    const scene = programs.scene; const u = scene.uniforms; gl.useProgram(scene.program);
    gl.uniform2f(u.uView, view.width, view.height);
    gl.uniform2f(u.uOffset, s.xOffset, s.yOffset);
    gl.uniform1f(u.uScale, Math.max(0.01, s.scale));
    gl.uniform1f(u.uRotation, (s.rotationDeg * Math.PI) / 180);
    gl.uniform1f(u.uTime, state.time);
    gl.uniform1f(u.uStepsPerColor, Math.max(1, s.stepsPerColor));
    gl.uniform1f(u.uDistortion, clamp(s.distortion, 0, 0.5));
    gl.uniform1f(u.uGap, clamp(s.gap, 0, 0.1));
    gl.uniform1f(u.uGlow, clamp(s.glow, 0, 1));
    gl.uniform1f(u.uOpacity, clamp(s.opacity, 0, 1));
    gl.uniform2f(u.uMousePx, s.mouseX, s.mouseY);
    gl.uniform1f(u.uMouseOn, clamp(s.mouseOn, 0, 1));
    uploadColors(scene, s); setColorUniform(scene, 'uColorGlow', parseColor(s.colorGlow)); setColorUniform(scene, 'uColorGap', parseColor(s.colorGap));
    run(scene, sceneTarget, view.sceneWidth, view.sceneHeight);
    const composite = programs.composite; gl.useProgram(composite.program);
    gl.uniform2f(composite.uniforms.uResolution, canvas.width, canvas.height);
    gl.uniform1f(composite.uniforms.uOpacity, 1);
    bindTexture(composite, 'uScene', 0, sceneTarget.texture);
    run(composite, null, canvas.width, canvas.height);
    gl.bindVertexArray(null);
  }
  function frame(now) {
    raf = 0; if (!visible || document.hidden || destroyed) return;
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60; last = now;
    state.time += dt * settings.speed; render(); raf = window.requestAnimationFrame(frame);
  }
  function wake() { if (destroyed) return; if (!raf && visible && !document.hidden) raf = window.requestAnimationFrame(frame); }
  function resize() {
    if (!canvas || destroyed) return;
    const s = settings;
    const width = Math.max(1, container.clientWidth), height = Math.max(1, container.clientHeight);
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    view.width = width; view.height = height;
    canvas.width = Math.max(1, Math.round(width * ratio)); canvas.height = Math.max(1, Math.round(height * ratio));
    let scale = clamp(s.quality, 0.25, 1);
    const need = canvas.width * canvas.height * scale * scale;
    if (need > MAX_LIGHT_PIXELS) { const cap = Math.sqrt(MAX_LIGHT_PIXELS / (canvas.width * canvas.height)); scale = Math.max(cap, MIN_SCENE_RATIO); }
    view.sceneWidth = Math.max(1, Math.round(canvas.width * scale)); view.sceneHeight = Math.max(1, Math.round(canvas.height * scale));
    render(); wake();
  }
  function onVisibility() { last = 0; wake(); }

  gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  if (!gl) { console.warn('[voronoi] 当前浏览器不支持 WebGL2。'); return null; }
  floatTargets = !!gl.getExtension('EXT_color_buffer_float');
  programs = { scene: linkProgram(gl, shaders.scene), composite: linkProgram(gl, shaders.composite) };
  if (Object.keys(programs).some((k) => !programs[k])) { Object.keys(programs).forEach((k) => { if (programs[k]) gl.deleteProgram(programs[k].program); }); gl = null; return null; }
  buffer = gl.createBuffer(); vao = gl.createVertexArray();
  gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ARRAY_BUFFER, null); gl.bindVertexArray(null);
  sceneTarget = createTarget(gl);
  document.addEventListener('visibilitychange', onVisibility);
  if (typeof window.ResizeObserver === 'function') { resizeObserver = new window.ResizeObserver(() => resize()); resizeObserver.observe(container); } else { window.addEventListener('resize', resize); }
  if (typeof window.IntersectionObserver === 'function') { intersectionObserver = new window.IntersectionObserver((entries) => { visible = entries.some((e) => e.isIntersecting); if (visible) { last = 0; wake(); } }, { threshold: 0 }); intersectionObserver.observe(container); }
  resize(); wake();

  return {
    setParams(patch) {
      if (!patch || destroyed) return;
      Object.keys(patch).forEach((key) => { if (key in DEFAULTS && patch[key] !== undefined && patch[key] !== null) settings[key] = patch[key]; });
      if ('quality' in patch) resize(); render(); wake();
    },
    prepareSnapshot() { render(); },
    restoreSnapshot() { wake(); },
    destroy() {
      if (destroyed) return; destroyed = true;
      if (raf) window.cancelAnimationFrame(raf); raf = 0;
      if (resizeObserver) resizeObserver.disconnect();
      if (intersectionObserver) intersectionObserver.disconnect();
      window.removeEventListener('resize', resize); document.removeEventListener('visibilitychange', onVisibility);
      if (gl) {
        if (sceneTarget) { gl.deleteTexture(sceneTarget.texture); gl.deleteFramebuffer(sceneTarget.framebuffer); }
        Object.keys(programs).forEach((k) => { if (programs[k]) gl.deleteProgram(programs[k].program); });
        if (buffer) gl.deleteBuffer(buffer); if (vao) gl.deleteVertexArray(vao);
        if (!canvas.isConnected) { const ext = gl.getExtension('WEBGL_lose_context'); if (ext) ext.loseContext(); }
      }
      sceneTarget = null; programs = null; buffer = null; vao = null; gl = null;
    }
  };
}

OK.voronoi = Object.assign(OK.voronoi || {}, { SHADERS: SHADERS, DEFAULTS: DEFAULTS, createVoronoi: createVoronoi });
})(window.OKC = window.OKC || {});
