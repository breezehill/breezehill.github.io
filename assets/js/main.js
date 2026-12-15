/* Spark SmartOps / 星火智运维 — 极简交互脚本
   仅负责移动端菜单、滚动阴影与截图浮层，无第三方依赖。 */
(function () {
  'use strict';

  // ---------- 移动端导航 ----------
  var toggle = document.getElementById('navToggle');
  var links = document.getElementById('navLinks');
  var header = document.querySelector('.site-header');

  if (toggle && links) {
    var setOpen = function (open) {
      links.classList.toggle('open', open);
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    };
    var isOpen = function () {
      return links.classList.contains('open');
    };

    toggle.addEventListener('click', function () {
      setOpen(!isOpen());
    });

    // 点击菜单项后自动收起
    links.addEventListener('click', function (event) {
      if (event.target.closest && event.target.closest('a')) {
        setOpen(false);
      }
    });

    // Esc 关闭并把焦点还给按钮
    document.addEventListener('keydown', function (event) {
      if ((event.key === 'Escape' || event.key === 'Esc') && isOpen()) {
        setOpen(false);
        toggle.focus();
      }
    });

    // 点击菜单外部关闭
    document.addEventListener('click', function (event) {
      if (!isOpen()) return;
      if (header && header.contains(event.target)) return;
      setOpen(false);
    });

    // 视口放大到桌面时复位
    window.addEventListener('resize', function () {
      if (window.innerWidth > 640 && isOpen()) {
        setOpen(false);
      }
    }, { passive: true });
  }

  // ---------- 滚动后为吸顶导航增加阴影 ----------
  if (header) {
    var update = function () {
      header.classList.toggle('scrolled', window.scrollY > 12);
    };
    window.addEventListener('scroll', update, { passive: true });
    update();
  }

})();

/* ---------- 截图放大浮层 ----------
   点 .shot-link 在站内放大，× 按钮 / 点空白 / Esc 还原；
   同一图组内可用 ← → 或左右滑动切换。
   承载元素是原生 <dialog>：modal 进入顶层，不会再被吸顶导航盖住，
   焦点陷阱、Esc 与背景 inert 都由浏览器负责。
   href 指向原图，JS 不可用时退化为新标签页打开。 */
(function () {
  'use strict';

  var links = Array.prototype.slice.call(document.querySelectorAll('.shot-link'));
  if (!links.length) return;

  var zh = (document.documentElement.lang || '').toLowerCase().indexOf('zh') === 0;
  var T = zh
    ? { close: '关闭', prev: '上一张', next: '下一张', hint: '← → 切换 · Esc 关闭' }
    : { close: 'Close', prev: 'Previous', next: 'Next', hint: '← → to switch · Esc to close' };

  var SVG = {
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    prev: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>',
    next: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg>'
  };

  var box = document.createElement('dialog');
  box.className = 'lb';
  box.setAttribute('aria-label', zh ? '截图预览' : 'Screenshot preview');

  // 不支持 showModal 的老浏览器保持原有行为（点击即新标签页打开原图）
  if (typeof box.showModal !== 'function') return;

  box.innerHTML =
    '<button class="lb-btn lb-close" type="button" aria-label="' + T.close + '">' + SVG.close + '</button>' +
    '<button class="lb-btn lb-prev" type="button" aria-label="' + T.prev + '">' + SVG.prev + '</button>' +
    '<button class="lb-btn lb-next" type="button" aria-label="' + T.next + '">' + SVG.next + '</button>' +
    '<figure class="lb-stage">' +
      '<img class="lb-img" alt="">' +
      '<figcaption class="lb-cap"><b></b><span class="lb-count"></span><span class="lb-hint">' + T.hint + '</span></figcaption>' +
    '</figure>';
  document.body.appendChild(box);

  var lbImg = box.querySelector('.lb-img');
  var lbTitle = box.querySelector('.lb-cap b');
  var lbCount = box.querySelector('.lb-count');
  var closeBtn = box.querySelector('.lb-close');

  var items = [];
  var idx = 0;
  var opener = null;
  var isOpen = false;

  function render() {
    var a = items[idx];
    if (!a) return;
    var img = a.querySelector('img');
    lbImg.src = a.getAttribute('href') || (img ? img.src : '');
    lbImg.alt = img ? (img.getAttribute('alt') || '') : '';
    var fig = a.closest('figure');
    var b = fig ? fig.querySelector('figcaption b') : null;
    lbTitle.textContent = b ? b.textContent : '';
    lbTitle.style.display = b ? '' : 'none';
    lbCount.textContent = items.length > 1 ? (idx + 1) + ' / ' + items.length : '';
    box.classList.toggle('single', items.length < 2);
  }

  function open(list, i, from) {
    items = list; idx = i; opener = from;
    render();
    isOpen = true;
    document.body.classList.add('lb-lock');
    if (!box.open) box.showModal();
    closeBtn.focus();
  }

  // 复位：解除滚动锁、清掉图片地址、焦点交还触发它的链接
  function cleanup() {
    document.body.classList.remove('lb-lock');
    lbImg.removeAttribute('src');
    var from = opener;
    opener = null;
    if (from && from.focus) from.focus();
  }

  function close() {
    if (box.open) box.close();
    if (isOpen) { isOpen = false; cleanup(); }
  }

  // 原生关闭路径（部分环境不派发 close 事件，故由 close() 直接复位，这里只兜底）
  box.addEventListener('close', function () {
    if (isOpen) { isOpen = false; cleanup(); }
  });

  function step(d) {
    if (items.length < 2) return;
    idx = (idx + d + items.length) % items.length;
    render();
  }

  links.forEach(function (a) {
    a.addEventListener('click', function (event) {
      // 组合键 / 中键仍交给浏览器（新标签页打开原图）
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
      var group = a.closest('.shot-grid, .shots');
      var list = group
        ? Array.prototype.slice.call(group.querySelectorAll('.shot-link'))
        : links;
      event.preventDefault();
      open(list, list.indexOf(a), a);
    });
  });

  closeBtn.addEventListener('click', close);
  box.querySelector('.lb-prev').addEventListener('click', function () { step(-1); });
  box.querySelector('.lb-next').addEventListener('click', function () { step(1); });

  // 点空白处还原；点图片或说明本身不关闭，避免误触
  box.addEventListener('click', function (event) {
    if (event.target === box) close();
  });

  box.addEventListener('keydown', function (event) {
    var key = event.key;
    if (key === 'Escape' || key === 'Esc') { event.preventDefault(); close(); return; }
    if (key === 'ArrowLeft') { event.preventDefault(); step(-1); return; }
    if (key === 'ArrowRight') { event.preventDefault(); step(1); }
  });

  // 触屏左右滑动切换
  var startX = 0;
  box.addEventListener('touchstart', function (e) {
    startX = e.touches[0].clientX;
  }, { passive: true });
  box.addEventListener('touchend', function (e) {
    var dx = e.changedTouches[0].clientX - startX;
    if (Math.abs(dx) > 60) step(dx < 0 ? 1 : -1);
  }, { passive: true });
})();

