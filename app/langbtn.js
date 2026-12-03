/* 语言开关：切换＝换一套页面重载，不在当前页面上改字。
   英文界面是打包时生成好的（app/en），所以这里只管跳转。 */
(function () {
  function cur() {
    var m = /(?:^|[?&])lang=([^&]*)/.exec(location.search);
    return m && decodeURIComponent(m[1]) === 'en' ? 'en' : 'zh';
  }

  function go(lang) {
    var u = new URL(location.href);
    u.searchParams.set('lang', lang);
    location.replace(u.toString());
  }

  function mount() {
    var host = document.querySelector('.top-right');
    if (!host || document.getElementById('lang-btn')) return;
    var b = document.createElement('button');
    b.id = 'lang-btn';
    b.className = 'iconbtn lang-btn';
    b.type = 'button';
    var self = cur();
    b.innerHTML = '<span class="lb">' + (self === 'en' ? 'ZH' : '中') +
      '</span><span class="lb-bar">|</span><span class="lb">EN</span>';
    b.setAttribute('data-cur', self);
    b.title = self === 'en' ? 'Switch language' : 'Switch language / 切换语言';
    b.addEventListener('click', function (ev) {
      ev.preventDefault();
      ev.stopPropagation();
      go(cur() === 'en' ? 'zh' : 'en');
    });
    host.insertBefore(b, host.firstChild);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
  else mount();
  // app.js 偶尔整块重绘右上角，按钮掉了就补回来
  setInterval(mount, 1500);
})();
