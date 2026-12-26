/* oklch-color · oklch.js —— classic 命名空间件（依赖按 <script> 顺序，勿改） */
(function (NS) {
'use strict';
/* js/landing/oklch.js —— 首页/实验页共用：OKLCH 色彩工具（零依赖，隔离层自带一份）。
 * 注意：这是 color/math.js 中「5 档感知明度阶梯」算法的忠实镜像（ladderLs + 彩度拱形 + gamut 钳制），
 *       改档数/公式须与 color/math.js 同步。landing 层约定不 import 组件库，故各自保有一份。 */

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

const s2l = (c) => c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
const l2s = (c) => c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;

function hexToRgb(h) { h = h.replace('#', ''); if (h.length === 3) h = h.split('').map((c) => c + c).join(''); const n = parseInt(h, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
function rgbToHex(r) { return '#' + r.map((v) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0')).join('').toUpperCase(); }

function rgbToOklab(rgb) { const [r, g, b] = rgb.map((v) => s2l(v / 255));
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s, 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s]; }
function oklabToRgb(L, a, b) { const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.2914855480 * b) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s].map((v) => l2s(clamp(v, 0, 1)) * 255); }
function inGamut(L, a, b) { const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.2914855480 * b) ** 3;
  const R = 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, G = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, B = -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s;
  return [R, G, B].every((v) => v >= -0.0001 && v <= 1.0001); }
function hexToOklch(h) { const [a, b, c] = rgbToOklab(hexToRgb(h)); return [a, Math.hypot(b, c), (Math.atan2(c, b) * 180 / Math.PI + 360) % 360]; }
/* 取深/浅两种前景中对比度更高的一种（WCAG 相对亮度），保证色卡文字始终可读 */
function readableFg(hex) { const [r, g, b] = hexToRgb(hex).map((v) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); });
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b; const cWhite = 1.05 / (lum + 0.05), cBlack = (lum + 0.05) / 0.05;
  return cBlack >= cWhite ? 'rgba(11,11,16,.92)' : 'rgba(255,255,255,.92)'; }
/* gamut 钳制的 OKLCH→hex（与 color/math.js oklchHex 完全一致） */
function oklchHex(L, C, H) { const rad = H * Math.PI / 180; let lo = 0, hi = C; const ok = (c) => inGamut(L, c * Math.cos(rad), c * Math.sin(rad));
  if (ok(hi)) return rgbToHex(oklabToRgb(L, hi * Math.cos(rad), hi * Math.sin(rad)));
  for (let i = 0; i < 20; i++) { const m = (lo + hi) / 2; if (ok(m)) lo = m; else hi = m; } return rgbToHex(oklabToRgb(L, lo * Math.cos(rad), lo * Math.sin(rad))); }

/* —— 5 档感知明度阶梯（镜像 color/math.js）—— */
const LADDER_TAGS = ['极浅', '浅', '主色', '深', '极深'];
function ladderLs(L) {
  const L1 = Math.min(L + 0.35, 0.97); let L2 = Math.min(L + 0.15, 0.85); let L4 = Math.max(L - 0.15, 0.25); const L5 = Math.max(L - 0.35, 0.15);
  if (L2 <= L) L2 = L + (L1 - L) * 0.5;
  if (L4 >= L) L4 = L - (L - L5) * 0.5;
  return [L1, L2, L, L4, L5];
}
function lightnessLadder(hex) { const [L, C, H] = hexToOklch(hex); const Ls = ladderLs(L); const arch = [0.3, 0.6, 1, 0.8, 0.5];
  return Ls.map((l, i) => ({ L: l, pct: Math.round(l * 100), h: H, tag: LADDER_TAGS[i], hex: oklchHex(l, C * arch[i], H) })); }
/* 由 hue/chroma/light 直接取 5 档阶梯（先合成基准色 hex，再走同款 ladder） */
function heroRamp(hue, chroma, light) { return lightnessLadder(oklchHex(clamp(light, 0.05, 0.99), clamp(chroma, 0, 0.4), ((hue % 360) + 360) % 360)); }

/* 由基准 hue/chroma/light 生成一组极光色带（色相扇形展开，供 aurora setParams）。
   默认用「紧色相扇」——围绕基准色相 ±10° 小幅展开、主要靠明度错落，避免串到青色，保持 VI 绿一致。 */
function oklchStops(hue, chroma, light, spec) {
  const SP = spec || [[-6, .62], [-2, .70], [0, .76], [3, .66], [6, .56]];
  return SP.map(([dh, lm]) => oklchHex(clamp(lm * (0.7 + light * 0.5), 0.2, 0.92), clamp(chroma, 0, 0.34), (hue + dh + 360) % 360));
}

/* —— WCAG 相对亮度 / 对比度 / 达标等级（供色卡、配色、主视觉复用）—— */
function relLum(hex) { const [r, g, b] = hexToRgb(hex).map((v) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; }
function contrastRatio(a, b) { const l1 = relLum(a), l2 = relLum(b); const hi = Math.max(l1, l2), lo = Math.min(l1, l2); return (hi + 0.05) / (lo + 0.05); }
/* 与深/浅文字中更优一方的对比度，返回 {ratio, level} —— 达标以前景可读为准 */
function wcag(hex) { const r = Math.max(contrastRatio(hex, '#ffffff'), contrastRatio(hex, '#0b0b10')); return { ratio: r, level: r >= 7 ? 'AAA' : r >= 4.5 ? 'AA' : r >= 3 ? 'lv3' : 'low' }; }

/* —— 配色关系（OKLCH 色相环衍生）：以主色 L/C/H 为基准 —— */
const OK = (L, C, H) => oklchHex(clamp(L, 0.05, 0.98), clamp(C, 0, 0.4), ((H % 360) + 360) % 360);
function harmony(baseHex, rule) {
  const [L, C, H] = hexToOklch(baseHex);
  const R = {
    complementary: [[H, '主色'], [H + 180, '互补']],
    analogous: [[H - 30, '类似 -'], [H, '主色'], [H + 30, '类似 +']],
    triadic: [[H, '主色'], [H + 120, '三角 1'], [H + 240, '三角 2']],
    split: [[H, '主色'], [H + 150, '分裂 1'], [H + 210, '分裂 2']],
    tetradic: [[H, '主色'], [H + 90, '方 1'], [H + 180, '方 2'], [H + 270, '方 3']],
    monochrome: [[H, L + 0.22], [H, L + 0.11], [H, L], [H, L - 0.11], [H, L - 0.22]],
  };
  const items = R[rule] || R.analogous;
  if (rule === 'monochrome') return items.map(([h, l], i) => ({ hex: OK(clamp(l, 0.1, 0.96), C, h), role: 'L' + Math.round(clamp(l, 0.1, 0.96) * 100) }));
  return items.map(([h, role]) => ({ hex: OK(L, C, h), role }));
}
const RULES = [['analogous', '类似色'], ['complementary', '互补色'], ['split', '分裂互补'], ['triadic', '三角配色'], ['tetradic', '四方配色'], ['monochrome', '单色阶']];

/* 在色板里找与给定色感知距离最近的一个（OKLab 欧氏距离，用于色库吸附） */
function nearest(hex, pool) { const [L, a, b] = rgbToOklab(hexToRgb(hex)); let best = pool[0], bd = Infinity; for (const c of pool) { const [l2, a2, b2] = rgbToOklab(hexToRgb(c)); const d = (L - l2) ** 2 + (a - a2) ** 2 + (b - b2) ** 2; if (d < bd) { bd = d; best = c; } } return best; }

/* 从图像提取主色 + Top5（原站 color/upload.js 同款算法）：居中裁方 200×200、RGB STEP=24 粗桶取桶内均值、OKLCH 距离<0.09 感知聚类、视觉权重 n×max(L,.15) 排名与占比同源。返回 { hex, palette:[{hex,pct}] }，pct 为 0–1。 */
function extractPalette(img) {
  const N = 200, STEP = 24;
  const nw = img.naturalWidth || img.width, nh = img.naturalHeight || img.height;
  const cv = document.createElement('canvas'); cv.width = N; cv.height = N;
  const ctx = cv.getContext('2d', { willReadFrequently: true });
  const ar = nw / nh; let sw, sh, sx, sy;
  if (ar > 1) { sw = nh; sh = nh; sx = (nw - sw) / 2; sy = 0; } else { sw = nw; sh = nw; sx = 0; sy = (nh - sh) / 2; }
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, N, N);
  let d; try { d = ctx.getImageData(0, 0, N, N).data; } catch (e) { return null; }
  const buckets = new Map();
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 128) continue;
    const r = d[i], g = d[i + 1], b = d[i + 2];
    const key = ((r / STEP | 0) * STEP) + ',' + ((g / STEP | 0) * STEP) + ',' + ((b / STEP | 0) * STEP);
    const bk = buckets.get(key);
    if (bk) { bk.n++; bk.r += r; bk.g += g; bk.b += b; } else { buckets.set(key, { n: 1, r, g, b }); }
  }
  const list = []; buckets.forEach(v => list.push({ n: v.n, r: v.r / v.n, g: v.g / v.n, b: v.b / v.n }));
  list.sort((a, b) => b.n - a.n);
  const clusters = [];
  for (const c of list) {
    const hex = rgbToHex([clamp(Math.round(c.r), 0, 255), clamp(Math.round(c.g), 0, 255), clamp(Math.round(c.b), 0, 255)]);
    const [L, C, H] = hexToOklch(hex);
    const ax = C * Math.cos(H * Math.PI / 180), ay = C * Math.sin(H * Math.PI / 180);
    let hit = null;
    for (const p of clusters) { if (Math.sqrt((L - p.L) ** 2 + (ax - p.ax) ** 2 + (ay - p.ay) ** 2) < 0.09) { hit = p; break; } }
    if (hit) { hit.n += c.n; hit.sr += c.r * c.n; hit.sg += c.g * c.n; hit.sb += c.b * c.n; hit.sn += c.n; }
    else clusters.push({ hex, L, ax, ay, n: c.n, sr: c.r * c.n, sg: c.g * c.n, sb: c.b * c.n, sn: c.n });
  }
  let wsum = 0;
  clusters.forEach(p => { p.w = p.n * Math.max(p.L, 0.15); wsum += p.w; });
  clusters.sort((a, b) => b.w - a.w);
  const picked = clusters.slice(0, 5);
  if (!picked.length) return null;
  const palette = picked.map(p => ({ hex: rgbToHex([clamp(Math.round(p.sr / p.sn), 0, 255), clamp(Math.round(p.sg / p.sn), 0, 255), clamp(Math.round(p.sb / p.sn), 0, 255)]), pct: wsum ? p.w / wsum : 0 }));
  return { hex: palette[0].hex, palette };
}

NS.oklch = Object.assign(NS.oklch || {}, { clamp, hexToRgb, rgbToHex, hexToOklch, readableFg, oklchHex, lightnessLadder, heroRamp, oklchStops, relLum, contrastRatio, wcag, harmony, RULES, nearest, extractPalette });
})(window.OKC = window.OKC || {});
