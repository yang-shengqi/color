/* oklch-color · demo-img.js —— 默认示例图改为外链文件（2026-12-25 用户定案：方便随时换图、避免 base64 糊图）
   换图方式：直接替换 images/case-diagram.webp 即可，无需改代码。
   注意：file:// 直开时外链图会污染 canvas（取色受限）；localhost / 静态服务器下无此问题。 */
(function (OK) {
'use strict';
OK.demoImg = 'images/case-diagram.webp';
})(window.OKC = window.OKC || {});
