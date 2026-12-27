(function (OKC) {
'use strict';
/* ============================================================
 * js/mesh-gl.js —— 主色渐变演示「网格」模式 WebGL 管线（同步自色彩页 2026-12-26）
 * shader 逐字复刻 mesh-gradient 组件（域扭曲+漩涡+颗粒通道），固定 5 色 fit=cover。
 * ============================================================ */
const MAX = 5;

/* —— 组件 VERTEX 原样(仅 MAX_COLORS→5) —— */
const VERT = `#version 300 es
precision highp float;
in vec2 a_position;
uniform vec2 u_resolution;
uniform float u_fit;
uniform float u_scale;
uniform float u_rotation;
uniform float u_offsetX;
uniform float u_offsetY;
uniform float u_originX;
uniform float u_originY;
uniform float u_worldWidth;
uniform float u_worldHeight;
out vec2 v_objectUV;
const float PI = 3.14159265358979323846;
void main() {
  gl_Position = vec4(a_position, 0., 1.);
  vec2 uv = a_position * .5;
  float canvasAspect = u_resolution.x / max(1., u_resolution.y);
  float objectAspect = (u_worldWidth > 0. && u_worldHeight > 0.) ? u_worldWidth / u_worldHeight : canvasAspect;
  vec2 boxSize;
  if (u_fit == 1.) { boxSize.x = min(u_resolution.x / objectAspect, u_resolution.y) * objectAspect; }
  else if (u_fit == 2.) { boxSize.x = max(u_resolution.x / objectAspect, u_resolution.y) * objectAspect; }
  else { boxSize.x = u_resolution.y * objectAspect; }
  boxSize.y = boxSize.x / objectAspect;
  vec2 boxScale = u_resolution / boxSize;
  vec2 p = uv * boxScale;
  vec2 boxOrigin = vec2(.5 - u_originX, u_originY - .5);
  p += boxOrigin * (boxScale - 1.);
  p += vec2(-u_offsetX, u_offsetY);
  p /= max(.01, u_scale);
  float r = u_rotation * PI / 180.;
  p = mat2(cos(r), sin(r), -sin(r), cos(r)) * p;
  v_objectUV = p;
}`;

/* —— 组件 FRAGMENT 原样(MAX_COLORS→5) —— */
const FRAG = `#version 300 es
precision highp float;
uniform float u_time;
uniform vec4 u_colors[${MAX}];
uniform float u_colorsCount;
uniform float u_distortion;
uniform float u_swirl;
uniform float u_grainMixer;
uniform float u_grainOverlay;
uniform float u_opacity;
in vec2 v_objectUV;
out vec4 fragColor;
float hash21(vec2 p) {
  p = fract(p * vec2(0.3183099, 0.3678794)) + 0.1;
  p += dot(p, p + 19.19);
  return fract(p.x * p.y);
}
float valueNoise(vec2 st) {
  vec2 i = floor(st);
  vec2 f = fract(st);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  vec2 u = f * f * (3.0 - 2.0 * f);
  float x1 = mix(a, b, u.x);
  float x2 = mix(c, d, u.x);
  return mix(x1, x2, u.y);
}
vec2 rotate(vec2 uv, float th) { return mat2(cos(th), sin(th), -sin(th), cos(th)) * uv; }
vec2 getPosition(int i, float t) {
  float a = float(i) * .37;
  float b = .6 + fract(float(i) / 3.) * .9;
  float c = .8 + fract(float(i + 1) / 4.);
  float x = sin(t * b + a);
  float y = cos(t * c + a * 1.5);
  return .5 + .5 * vec2(x, y);
}
void main() {
  vec2 uv = v_objectUV;
  uv += .5;
  vec2 grainUV = uv * 1000.;
  float mixerGrain = 0.;
  if (u_grainMixer > 0.) {
    mixerGrain = .4 * u_grainMixer * (valueNoise(grainUV) - .5);
  }
  const float firstFrameOffset = 41.5;
  float t = .5 * (u_time + firstFrameOffset);
  float radius = smoothstep(0., 1., length(uv - .5));
  float center = 1. - radius;
  for (float i = 1.; i <= 2.; i++) {
    uv.x += u_distortion * center / i * sin(t + i * .4 * smoothstep(.0, 1., uv.y)) * cos(.2 * t + i * 2.4 * smoothstep(.0, 1., uv.y));
    uv.y += u_distortion * center / i * cos(t + i * 2. * smoothstep(.0, 1., uv.x));
  }
  vec2 uvRotated = uv;
  uvRotated -= vec2(.5);
  float angle = 3. * u_swirl * radius;
  uvRotated = rotate(uvRotated, -angle);
  uvRotated += vec2(.5);
  vec3 color = vec3(0.);
  float opacity = 0.;
  float totalWeight = 0.;
  for (int i = 0; i < ${MAX}; i++) {
    if (i >= int(u_colorsCount)) break;
    vec2 pos = getPosition(i, t) + mixerGrain;
    vec3 colorFraction = u_colors[i].rgb * u_colors[i].a;
    float opacityFraction = u_colors[i].a;
    float dist = length(uvRotated - pos);
    dist = pow(dist, 3.5);
    float weight = 1. / (dist + 1e-3);
    color += colorFraction * weight;
    opacity += opacityFraction * weight;
    totalWeight += weight;
  }
  color /= max(1e-4, totalWeight);
  opacity /= max(1e-4, totalWeight);
  if (u_grainOverlay > 0.) {
    float grainOverlay = valueNoise(rotate(grainUV, 1.) + vec2(3.));
    grainOverlay = mix(grainOverlay, valueNoise(rotate(grainUV, 2.) + vec2(-1.)), .5);
    grainOverlay = pow(grainOverlay, 1.3);
    float grainOverlayV = grainOverlay * 2. - 1.;
    vec3 grainOverlayColor = vec3(step(0., grainOverlayV));
    float grainOverlayStrength = u_grainOverlay * abs(grainOverlayV);
    grainOverlayStrength = pow(grainOverlayStrength, .8);
    color = mix(color, grainOverlayColor, .35 * grainOverlayStrength);
    opacity += .5 * grainOverlayStrength;
  }
  opacity = clamp(opacity * u_opacity, 0., 1.);
  fragColor = vec4(color, opacity);
}`;

function createMeshGL(canvas) {
  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: false, antialias: false, preserveDrawingBuffer: true });
  if (!gl) return null;
  function sh(type, src) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.error('[mesh-gl]', gl.getShaderInfoLog(s)); return null; }
    return s;
  }
  const v = sh(gl.VERTEX_SHADER, VERT), f = sh(gl.FRAGMENT_SHADER, FRAG);
  if (!v || !f) return null;
  const prog = gl.createProgram();
  gl.attachShader(prog, v); gl.attachShader(prog, f); gl.linkProgram(prog);
  gl.useProgram(prog);
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'a_position');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = (n) => gl.getUniformLocation(prog, n);
  const u = {
    resolution: U('u_resolution'), fit: U('u_fit'), scale: U('u_scale'), rotation: U('u_rotation'),
    offsetX: U('u_offsetX'), offsetY: U('u_offsetY'), originX: U('u_originX'), originY: U('u_originY'),
    worldWidth: U('u_worldWidth'), worldHeight: U('u_worldHeight'),
    time: U('u_time'), colors: U('u_colors[0]'), count: U('u_colorsCount'),
    distortion: U('u_distortion'), swirl: U('u_swirl'), grainMixer: U('u_grainMixer'),
    grainOverlay: U('u_grainOverlay'), opacity: U('u_opacity')
  };
  const st = { colors: ['#ffffff', '#cccccc', '#999999', '#555555', '#111111'], distortion: 0.85, swirl: 0.4, speed: 0.9, rotation: 0, scale: 1, grainMixer: 0, grainOverlay: 0, opacity: 1 };
  let time = 0, raf = 0, last = 0, dead = false, visible = true;
  const hex2 = (h) => { const n = parseInt(String(h).replace('#', ''), 16); return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255, 1]; };

  function draw(now) {
    raf = 0;
    if (dead) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.round(canvas.clientWidth * dpr)), h = Math.max(1, Math.round(canvas.clientHeight * dpr));
    if (w < 2 || h < 2) { raf = requestAnimationFrame(draw); return; }
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    gl.viewport(0, 0, w, h);
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now;
    if (visible) time += dt * st.speed;
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(u.resolution, w, h);
    gl.uniform1f(u.fit, 2);                       /* cover */
    gl.uniform1f(u.scale, st.scale);
    gl.uniform1f(u.rotation, st.rotation);
    gl.uniform1f(u.offsetX, 0); gl.uniform1f(u.offsetY, 0);
    gl.uniform1f(u.originX, 0.5); gl.uniform1f(u.originY, 0.5);
    gl.uniform1f(u.worldWidth, 0); gl.uniform1f(u.worldHeight, 0);
    gl.uniform1f(u.time, time);
    gl.uniform1f(u.count, st.colors.length);
    gl.uniform4fv(u.colors, new Float32Array(st.colors.slice(0, MAX).flatMap(hex2)));
    gl.uniform1f(u.distortion, st.distortion);
    gl.uniform1f(u.swirl, st.swirl);
    gl.uniform1f(u.grainMixer, st.grainMixer);
    gl.uniform1f(u.grainOverlay, st.grainOverlay);
    gl.uniform1f(u.opacity, st.opacity);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (visible && st.speed > 0) raf = requestAnimationFrame(draw);
  }
  function wake() { if (!dead && !raf) { last = performance.now(); raf = requestAnimationFrame(draw); } }
  let io = null;
  if (typeof IntersectionObserver !== 'undefined') {
    io = new IntersectionObserver((es) => { visible = es.some((e) => e.isIntersecting); if (visible) wake(); });
    io.observe(canvas);
  }
  wake();
  return {
    setColors(list) { st.colors = list.slice(0, MAX); wake(); },
    setParams(p) { Object.assign(st, p); wake(); },
    wake,
    destroy() { dead = true; cancelAnimationFrame(raf); if (io) io.disconnect(); }
  };
}

OKC.meshGL = Object.assign(OKC.meshGL || {}, { createMeshGL: createMeshGL });
})(window.OKC = window.OKC || {});
