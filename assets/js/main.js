/* SparkOps / 星火智运维 — 极简交互脚本
   仅负责移动端菜单与滚动阴影，无第三方依赖。 */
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

  // ---------- 语言偏好：手动选择优先于浏览器语言自动识别 ----------
  // 首页 head 的内联脚本据此决定是否自动跳中文；此处只负责记录用户点击。
  var LANG_KEY = 'sparkops-lang';
  var rememberLang = function (value) {
    try { window.localStorage.setItem(LANG_KEY, value); } catch (e) {}
  };
  document.addEventListener('click', function (event) {
    var target = event.target;
    var link = target && target.closest && target.closest('a[hreflang], a[lang]');
    if (!link) return;
    var tag = (link.getAttribute('hreflang') || link.getAttribute('lang') || '').toLowerCase();
    if (tag.indexOf('zh') === 0) rememberLang('zh');
    else if (tag.indexOf('en') === 0) rememberLang('en');
  });
})();
