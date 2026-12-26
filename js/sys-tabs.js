(function (OK) {
'use strict';
/* glcss · ui/tabs.js —— 标签滑动胶囊（复刻 pill-nav glide）：primary 药丸随 active 弹性滑动
   手机端「更多」下拉：不新增 DOM 层（保持 bar > button 两层）——展开时由 JS 给隐藏按钮写
   --i（序号）与 --drop-h（面板高），tabs.css 用它们把按钮绝对定位成浮层列 */
function init(container) {
  if (!container) return null;
  /* 监听只绑一次（console 每次重建页签都会调 init，重复绑定会让「更多」一次点击被 toggle 偶数次） */
  if (!container.__glTabs) {
    container.addEventListener('click', function (e) {
      const b = e.target.closest('button'); if (!b) return;
      if (b.classList.contains('gl-more')) { toggleDrop(container); requestAnimationFrame(() => move(container)); return; }
      if (b.dataset.act === 'reset') { container.classList.remove('is-open'); requestAnimationFrame(() => move(container)); return; }
      container.querySelectorAll('button:not(.gl-more)').forEach((x) => { x.classList.toggle('is-active', x === b); });
      container.classList.remove('is-open');
      requestAnimationFrame(() => move(container));
    });
    window.addEventListener('resize', () => move(container));
    /* 任何 is-active 类变化（含异步数据加载后的激活）都让药丸跟随 */
    new MutationObserver(() => move(container)).observe(container, { attributes: true, subtree: true, attributeFilter: ['class'] });
    container.__glTabs = { move: () => move(container) };   /* 无参调用兼容（老组件 glide.move()） */
  }
  /* 药丸：console._buildTabs 会 innerHTML='' 清掉 glide——每次 init 都补建（幂等），move() 现查现用 */
  if (!container.querySelector(':scope > .gl-glide')) {
    const glide = document.createElement('span');
    glide.className = 'gl-glide';
    container.insertBefore(glide, container.firstChild);
  }
  /* 悬停 ghost 药丸：淡色提亮块平滑滑向悬停项，移开淡出（2026-12-25 微交互补全） */
  if (!container.querySelector(':scope > .gl-glide--ghost')) {
    const ghost = document.createElement('span');
    ghost.className = 'gl-glide gl-glide--ghost';
    container.insertBefore(ghost, container.firstChild);
    let gr = 0;
    const moveGhost = (btn) => {
      if (!btn) { ghost.style.opacity = '0'; return; }
      ghost.style.width = btn.offsetWidth + 'px';
      ghost.style.transform = 'translateX(' + btn.offsetLeft + 'px)';
      ghost.style.opacity = '.16';
    };
    container.addEventListener('pointerover', function (e) {
      if (gr) return; gr = requestAnimationFrame(function () { gr = 0; moveGhost(e.target.closest('button:not(.gl-more):not(.gl-reset)')); });
    }, { passive: true });
    container.addEventListener('pointerleave', function () { moveGhost(null); }, { passive: true });
  }
  /* 标准约定：每条都有「更多」——手机端收成 [当前页签][更多(][重置)]；桌面隐藏（CSS 管） */
  if (!container.querySelector(':scope > .gl-more')) {
    const more = document.createElement('button');
    more.type = 'button'; more.className = 'gl-more'; more.textContent = '更多';
    const rst = container.querySelector(':scope > .gl-reset');
    if (rst) container.insertBefore(more, rst); else container.appendChild(more);
  }
  /* 标准约定：条上必须有当前页签——没有则点亮第一个可见业务按钮（药丸有落点） */
  if (!container.querySelector('button.is-active')) {
    const first = Array.from(container.querySelectorAll(':scope > button')).find((b) =>
      !b.classList.contains('gl-more') && !b.classList.contains('gl-reset') && getComputedStyle(b).display !== 'none');
    if (first) first.classList.add('is-active');
  }
  move(container);
  requestAnimationFrame(() => move(container));
  return container.__glTabs;
}

function move(container) {
  const glide = container.querySelector(':scope > .gl-glide');
  const a = container.querySelector('button.is-active');
  if (!glide || !a) return;
  glide.style.width = a.offsetWidth + 'px';
  glide.style.transform = 'translateX(' + a.offsetLeft + 'px)';
}

/* 更多下拉：展开时给「条上隐藏的按钮」编号（--i）并算面板高（--drop-h），收起时清掉——零 DOM 层级变化 */
function toggleDrop(container) {
  const opening = !container.classList.contains('is-open');
  const hidden = Array.from(container.querySelectorAll(':scope > button')).filter((b) =>
    !b.classList.contains('gl-more') && !b.classList.contains('gl-reset') && !b.classList.contains('is-active'));
  container.classList.toggle('is-open', opening);
  if (!opening) { container.style.removeProperty('--drop-h'); return; }
  hidden.forEach((b, i) => { b.style.setProperty('--i', i); });
  const h = hidden.length ? hidden[0].offsetHeight + 8 : 40;
  container.style.setProperty('--drop-h', (hidden.length * h + 8) + 'px');
}

function ready(fn) { document.readyState !== 'loading' ? fn() : document.addEventListener('DOMContentLoaded', fn); }
ready(function () { document.querySelectorAll('.gl-tabbar').forEach(init); });

OK.tabs = Object.assign(OK.tabs || {}, { init: init });
})(window.OKC = window.OKC || {});
