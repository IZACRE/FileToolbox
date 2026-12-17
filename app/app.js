function _regeneratorValues(e) { if (null != e) { var t = e["function" == typeof Symbol && Symbol.iterator || "@@iterator"], r = 0; if (t) return t.call(e); if ("function" == typeof e.next) return e; if (!isNaN(e.length)) return { next: function next() { return e && r >= e.length && (e = void 0), { value: e && e[r++], done: !e }; } }; } throw new TypeError(_typeof(e) + " is not iterable"); }
function _createForOfIteratorHelper(r, t) { var e = "undefined" != typeof Symbol && r[Symbol.iterator] || r["@@iterator"]; if (!e) { if (Array.isArray(r) || (e = _unsupportedIterableToArray(r)) || t && r && "number" == typeof r.length) { e && (r = e); var _n = 0, F = function F() {}; return { s: F, n: function n() { return _n >= r.length ? { done: !0 } : { done: !1, value: r[_n++] }; }, e: function e(r) { throw r; }, f: F }; } throw new TypeError("Invalid attempt to iterate non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method."); } var o, a = !0, i = !1; return { s: function s() { e = e.call(r); }, n: function n() { var r = e.next(); return a = r.done, r; }, e: function e(r) { i = !0, o = r; }, f: function f() { try { if (!a) { var r = e.return; if (null != r && (r = r.call(e), Object(r) !== r)) throw TypeError("iterator result is not an object"); } } finally { if (i) throw o; } } }; }
function _slicedToArray(r, e) { return _iterableToArrayLimit(r, e) || _unsupportedIterableToArray(r, e) || _nonIterableRest(); }
function _nonIterableRest() { throw new TypeError("Invalid attempt to destructure non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method."); }
function _iterableToArrayLimit(r, l) { var t = null == r ? null : "undefined" != typeof Symbol && r[Symbol.iterator] || r["@@iterator"]; if (Array.isArray(r) && (null == t || t === ("undefined" != typeof Symbol && [][Symbol.iterator]) || t === []["@@iterator"])) return r; if (null != t) { var e, n, i, a, o = [], u = !0, f = !1; try { if (i = (t = t.call(r)).next, 0 === l) { if (Object(t) !== t) return; u = !1; } else for (; !(u = (e = i.call(t)).done) && (o.push(e.value), o.length !== l); u = !0); } catch (r) { f = !0, n = r; } finally { try { if (!u && null != (a = t.return) && (a = a.call(t), Object(a) !== a)) return; } finally { if (f) throw n; } } return o; } }
function _toConsumableArray(r) { var a = _iterableToArray(r); return a === r ? _arrayLikeToArray(r) : a || _unsupportedIterableToArray(r) || _nonIterableSpread(); }
function _nonIterableSpread() { throw new TypeError("Invalid attempt to spread non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method."); }
function _unsupportedIterableToArray(r, a) { if (r) { if ("string" == typeof r) return _arrayLikeToArray(r, a); var t = {}.toString.call(r).slice(8, -1); return "Object" === t && r.constructor && (t = r.constructor.name), "Map" === t || "Set" === t ? Array.from(r) : "Arguments" === t || /^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(t) ? _arrayLikeToArray(r, a) : void 0; } }
function _iterableToArray(r) { var e = "undefined" != typeof Symbol && r[Symbol.iterator] || r["@@iterator"]; if (Array.isArray(r) && (null == e || e === ("undefined" != typeof Symbol && [][Symbol.iterator]) || e === []["@@iterator"])) return r; if (null != e) { for (var t, o = [], a = e.call(r); !(t = a.next()).done;) o.push(t.value); return o; } }
function _arrayLikeToArray(r, a) { (null == a || a > r.length) && (a = r.length); for (var e = 0, n = Array(a); e < a; e++) n[e] = r[e]; return n; }
function _regenerator() { /*! regenerator-runtime -- Copyright (c) 2014-present, Facebook, Inc. -- license (MIT): https://github.com/babel/babel/blob/main/packages/babel-helpers/LICENSE */ var e, t, r = "function" == typeof Symbol ? Symbol : {}, n = r.iterator || "@@iterator", o = r.toStringTag || "@@toStringTag"; function i(r, n, o, i) { var c = n && n.prototype instanceof Generator ? n : Generator, u = Object.create(c.prototype); return _regeneratorDefine2(u, "_invoke", function (r, n, o) { var i, c, u, f = 0, p = o || [], y = !1, G = { p: 0, n: 0, v: e, a: d, f: d.bind(e, 4), d: function d(t, r) { return i = t, c = 0, u = e, G.n = r, a; } }; function d(r, n) { for (c = r, u = n, t = 0; !y && f && !o && t < p.length; t++) { var o, i = p[t], d = G.p, l = i[2]; r > 3 ? (o = l === n) && (u = i[(c = i[4]) ? 5 : (c = 3, 3)], i[4] = i[5] = e) : i[0] <= d && ((o = r < 2 && d < i[1]) ? (c = 0, G.v = n, G.n = i[1]) : d < l && (o = r < 3 || i[0] > n || n > l) && (i[4] = r, i[5] = n, G.n = l, c = 0)); } if (o || r > 1) return a; throw y = !0, n; } return function (o, p, l) { if (f > 1) throw TypeError("Generator is already running"); for (y && 1 === p && d(p, l), c = p, u = l; (t = c < 2 ? e : u) || !y;) { i || (c ? (c > 1 && (G.n = c < 3 ? -1 : u), d(c, u)) : G.v = u); try { if (f = 2, i) { if (c || (o = "next"), t = i[o]) { if (!(t = t.call(i, u))) throw TypeError("iterator result is not an object"); if (!t.done) return t; u = t.value, c < 2 && (c = 0); } else 1 === c && (t = i.return) && t.call(i), c < 2 && (u = TypeError("The iterator does not provide a '" + o + "' method"), c = 1); i = e; } else if ((t = (y = G.n < 0) ? u : r.call(n, G)) !== a) break; } catch (t) { i = e, c = 1, u = t; } finally { f = 1; } } return { value: t, done: y }; }; }(r, o, i), !0), u; } var a = {}; function Generator() {} function GeneratorFunction() {} function GeneratorFunctionPrototype() {} t = Object.getPrototypeOf; var c = [][n] ? t(t([][n]())) : (_regeneratorDefine2(t = {}, n, function () { return this; }), t), u = GeneratorFunctionPrototype.prototype = Generator.prototype = Object.create(c); function f(e) { return Object.setPrototypeOf ? Object.setPrototypeOf(e, GeneratorFunctionPrototype) : (e.__proto__ = GeneratorFunctionPrototype, _regeneratorDefine2(e, o, "GeneratorFunction")), e.prototype = Object.create(u), e; } return GeneratorFunction.prototype = GeneratorFunctionPrototype, _regeneratorDefine2(u, "constructor", GeneratorFunctionPrototype), _regeneratorDefine2(GeneratorFunctionPrototype, "constructor", GeneratorFunction), GeneratorFunction.displayName = "GeneratorFunction", _regeneratorDefine2(GeneratorFunctionPrototype, o, "GeneratorFunction"), _regeneratorDefine2(u), _regeneratorDefine2(u, o, "Generator"), _regeneratorDefine2(u, n, function () { return this; }), _regeneratorDefine2(u, "toString", function () { return "[object Generator]"; }), (_regenerator = function _regenerator() { return { w: i, m: f }; })(); }
function _regeneratorDefine2(e, r, n, t) { var i = Object.defineProperty; try { i({}, "", {}); } catch (e) { i = 0; } _regeneratorDefine2 = function _regeneratorDefine(e, r, n, t) { function o(r, n) { _regeneratorDefine2(e, r, function (e) { return this._invoke(r, n, e); }); } r ? i ? i(e, r, { value: n, enumerable: !t, configurable: !t, writable: !t }) : e[r] = n : (o("next", 0), o("throw", 1), o("return", 2)); }, _regeneratorDefine2(e, r, n, t); }
function asyncGeneratorStep(n, t, e, r, o, a, c) { try { var i = n[a](c), u = i.value; } catch (n) { return void e(n); } i.done ? t(u) : Promise.resolve(u).then(r, o); }
function _asyncToGenerator(n) { return function () { var t = this, e = arguments; return new Promise(function (r, o) { var a = n.apply(t, e); function _next(n) { asyncGeneratorStep(a, r, o, _next, _throw, "next", n); } function _throw(n) { asyncGeneratorStep(a, r, o, _next, _throw, "throw", n); } _next(void 0); }); }; }
function _typeof(o) { "@babel/helpers - typeof"; return _typeof = "function" == typeof Symbol && "symbol" == typeof Symbol.iterator ? function (o) { return typeof o; } : function (o) { return o && "function" == typeof Symbol && o.constructor === Symbol && o !== Symbol.prototype ? "symbol" : typeof o; }, _typeof(o); }
/* 在浏览器窗口里打开时，顶部挂一行说明；内嵌窗口不显示这行 */
var IN_BROWSER = /(^|[?&])w=browser(&|$)/.test(String(location.search || ""));
(function () {
  var q = String(location.search || "");
  if (!/(^|[?&])w=browser(&|$)/.test(q)) return;
  function show() {
    if (document.getElementById("bn-bar")) return;
    var d = document.createElement("div");
    d.id = "bn-bar";
    d.textContent = "当前在浏览器窗口里运行，功能与内嵌窗口一致；要拖文件，拖到「FileToolbox 投递口」小窗即可。";
    d.style.cssText = "position:fixed;left:0;right:0;top:0;z-index:99999;background:#eef2f7;color:#4b5563;" + "box-sizing:border-box;height:26px;line-height:19px;overflow:hidden;" + "font:12px/19px 'Microsoft YaHei',system-ui,sans-serif;text-align:center;padding:3px 12px;" + "border-bottom:1px solid #dde3ea";
    document.body.appendChild(d);
    // 让出这 26px：整块往下挪，高度相应减掉，两种布局都不会被压住、也不出滚动条
    var rail = document.querySelector("aside.rail");
    var main = document.querySelector("main.stage") || document.querySelector(".stage");
    if (rail) {
      rail.style.marginTop = "26px";
      rail.style.height = "calc(100vh - 26px)";
    }
    if (main) {
      main.style.marginTop = "26px";
      main.style.height = "calc(100vh - 26px)";
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", show);else show();
})();

/* 文件工具箱 · 界面逻辑
   规矩：任何一个控件找不到，只跳过它自己，绝不能让整段脚本停掉。
   上一版就是因为一个被删掉的勾选框，让后面所有按钮都没绑上。 */

(function () {
  'use strict';

  var TOKEN = new URLSearchParams(location.search).get('t') || '';
  var $ = function $(s) {
    var el = arguments.length > 1 && arguments[1] !== undefined ? arguments[1] : document;
    return el.querySelector(s);
  };
  var $$ = function $$(s) {
    var el = arguments.length > 1 && arguments[1] !== undefined ? arguments[1] : document;
    return Array.from(el.querySelectorAll(s));
  };

  /* 绑事件，元素不存在就安静跳过 */
  function on(sel, ev, fn) {
    var el = typeof sel === 'string' ? $(sel) : sel;
    if (!el) return null;
    el.addEventListener(ev, fn);
    return el;
  }

  /* 按钮忙起来：防止连点，也给个"在干活"的反馈 */
  function btnBusy(sel, busy, text) {
    var b = typeof sel === 'string' ? $(sel) : sel;
    if (!b) return;
    if (busy) {
      b.dataset.rest = b.textContent;
      b.disabled = true;
      if (text) b.textContent = text;
    } else {
      b.disabled = false;
      b.textContent = b.dataset.rest || text || b.textContent;
    }
  }

  /* ---------- 接口 ---------- */

  var lastOut = '';

  // 设置里的导出文件夹；ST 在文件偏后才定义，直接从存的设置里取，免得起太早踩到
  function stOut() {
    try {
      var v = (JSON.parse(localStorage.getItem('ftb.settings') || '{}') || {}).out || '';
      return String(v).trim();
    } catch (e) {
      return '';
    }
  }

  // 设置里填了「导出文件夹」：这几个接口没单独特指位置时，默认就往那儿放
  var OUT_APIS = ['/api/convert', '/api/img', '/api/pdfsplit', '/api/wordsplit', '/api/xlssplit'];
  function withOut(path, body) {
    if (!body || _typeof(body) !== 'object') return body;
    if (OUT_APIS.indexOf(path) < 0) return body;
    var cur = typeof body.out === 'string' ? body.out.trim() : '';
    if (cur) return body;
    var o = stOut();
    if (!o) return body;
    return Object.assign({}, body, {
      out: o
    });
  }
  function api(_x, _x2) {
    return _api.apply(this, arguments);
  }
  function _api() {
    _api = _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee62(path, body) {
      var opt, r, _loop2, attempt, j, cand, _t27;
      return _regenerator().w(function (_context63) {
        while (1) switch (_context63.p = _context63.n) {
          case 0:
            opt = {
              method: body === undefined ? 'GET' : 'POST',
              headers: {
                'X-Token': TOKEN,
                'X-Lang': (document.documentElement.lang || '').toLowerCase().startsWith('en') ? 'en' : 'zh'
              }
            };
            if (body !== undefined) {
              opt.headers['Content-Type'] = 'application/json';
              opt.body = JSON.stringify(withOut(path, body) || {});
            }
            // 本地服务偶尔会被系统调度卡一下，重试两次再判定"真断了"，
            // 别一次抖动就报 Failed to fetch 把人吓一跳。
            _loop2 = /*#__PURE__*/_regenerator().m(function _loop2(attempt) {
              var _t26;
              return _regenerator().w(function (_context62) {
                while (1) switch (_context62.p = _context62.n) {
                  case 0:
                    _context62.p = 0;
                    _context62.n = 1;
                    return fetch(path, opt);
                  case 1:
                    r = _context62.v;
                    return _context62.a(2, 1);
                  case 2:
                    _context62.p = 2;
                    _t26 = _context62.v;
                    if (!(attempt >= 2)) {
                      _context62.n = 3;
                      break;
                    }
                    throw new Error('后台没响应了（可能刚重启），把窗口关掉重新双击 exe 就好');
                  case 3:
                    _context62.n = 4;
                    return new Promise(function (res) {
                      return setTimeout(res, 400 * (attempt + 1));
                    });
                  case 4:
                    return _context62.a(2);
                }
              }, _loop2, null, [[0, 2]]);
            });
            attempt = 0;
          case 1:
            return _context63.d(_regeneratorValues(_loop2(attempt)), 2);
          case 2:
            if (!_context63.v) {
              _context63.n = 3;
              break;
            }
            return _context63.a(3, 4);
          case 3:
            attempt++;
            _context63.n = 1;
            break;
          case 4:
            _context63.p = 4;
            _context63.n = 5;
            return r.json();
          case 5:
            j = _context63.v;
            _context63.n = 7;
            break;
          case 6:
            _context63.p = 6;
            _t27 = _context63.v;
            throw new Error("\u63A5\u53E3 ".concat(path, " \u6CA1\u8FD4\u56DE\u6B63\u5E38\u6570\u636E\uFF08HTTP ").concat(r.status, "\uFF09"));
          case 7:
            if (j.ok) {
              _context63.n = 8;
              break;
            }
            throw new Error(j.error || '没成功，但没给原因');
          case 8:
            // 记下这次产出的位置，完成弹窗里就能直接「打开所在位置」
            cand = j.out || j.outdir || j.report || j.container || '';
            if (typeof cand === 'string' && cand) lastOut = cand;
            return _context63.a(2, j);
        }
      }, _callee62, null, [[4, 6]]);
    }));
    return _api.apply(this, arguments);
  }
  var thumbUrl = function thumbUrl(p) {
    return "/api/thumb?p=".concat(encodeURIComponent(p), "&t=").concat(encodeURIComponent(TOKEN));
  };

  /* ---------- 日志 / 状态 ---------- */

  var logEl = $('#log');
  var dock = $('#dock');
  // 运行记录每次启动都默认收起：只有用户本次手动点箭头才展开。
  // 不再把“展开”持久化——否则上次展开过，下次打开/刷新没点它也会自动摊开。
  function setDockFolded(fold) {
    if (!dock) return;
    dock.classList.toggle('is-folded', !!fold);
    syncDockLast();
  }
  function initDockFold() {
    setDockFolded(true);
  }
  var pill = $('#pill');
  var dot = $('.dot');
  function stamp() {
    var d = new Date();
    var p = function p(n) {
      return String(n).padStart(2, '0');
    };
    return "".concat(p(d.getHours()), ":").concat(p(d.getMinutes()), ":").concat(p(d.getSeconds()));
  }

  // 折叠态那一行只放"结果"，过程类（拖进来 / 开始跑 / 正在读）直接跳过
  var PROC_RE = /^(——|拖进来|拖入|开始|正在|准备|读取|排队|已添加|已选中)/;
  // 后端把「[失败] 找不到 xxx」当普通文本回来，折叠行也得跟着红
  var ERR_RE = /\[失败\]|出错|失败|错误|找不到|打不开|没有权限|密码不对|不支持|无法|拒绝/;
  function syncDockLast() {
    var el = $('#dock-last');
    if (!el || !logEl) return;
    var lines = logEl.querySelectorAll('div');
    var strip = function strip(t) {
      return t.replace(/^\s*\d{1,2}:\d{2}:\d{2}\s*/, '').trim();
    };
    var pick = '',
      bad = false,
      pickIdx = -1,
      endLine = '',
      endIdx = -1;
    for (var i = lines.length - 1; i >= 0; i--) {
      var body = strip(lines[i].textContent);
      if (!body) continue;
      if (!pick) {
        pick = body;
        bad = isBadLog(lines[i]);
        pickIdx = i;
      } // 兜底：一条结果都没有时才显示最近的过程
      // "—— 测速 结束，用了 4.7 秒" 这种也算结果，别再被当成过程藏掉
      if (endIdx < 0 && /结束，用了/.test(body)) {
        endLine = body;
        endIdx = i;
      }
      if (!PROC_RE.test(body)) {
        pick = body;
        bad = isBadLog(lines[i]);
        pickIdx = i;
        break;
      }
    }
    // 谁的时间更靠后就用谁：后面的"结束，用了 N 秒"要盖掉更早那条错误，
    // 反过来，新出现的错误也不能被旧的结果行盖住。
    if (endIdx >= 0 && endIdx > pickIdx) {
      pick = endLine;
      bad = false;
    }
    el.textContent = pick;
    el.classList.toggle('bad', bad);
    el.title = lines.length ? lines[lines.length - 1].textContent : '';
  }

  // 直接定简版条该显示什么：结果是成功就写成功，别让上一条错误一直挂着
  function dockSay(text, bad) {
    var el = $('#dock-last');
    if (!el || !text) return;
    el.textContent = String(trText(text)).trim();
    el.classList.toggle('bad', !!bad);
  }
  function isBadLog(node) {
    if (!node) return false;
    if (/l-err/.test(node.className || '')) return true;
    return ERR_RE.test(node.textContent || '');
  }

  // 英文界面下把后端来的整句过一遍词典，认得的翻掉，认不得的原样留着
  function trText(text) {
    try {
      if (window.FTLang && window.FTLang.get && window.FTLang.get() === 'en' && typeof text === 'string') {
        return window.FTLang.T(text);
      }
    } catch (e) {}
    return text;
  }
  function log(text) {
    var kind = arguments.length > 1 && arguments[1] !== undefined ? arguments[1] : '';
    if (!logEl) return;
    text = trText(text);
    if (logEl.dataset.empty !== '0') {
      logEl.textContent = '';
      logEl.dataset.empty = '0';
    }
    var line = document.createElement('div');
    if (!kind && ERR_RE.test(text)) kind = 'l-err';
    if (kind) line.className = kind;
    line.textContent = "".concat(stamp(), "  ").concat(text);
    logEl.appendChild(line);
    logEl.scrollTop = logEl.scrollHeight;
    // 出错/提醒这类"当场给你的话"要盖住简版那一行，
    // 否则简版会一直挂着上一次的旧错误，看着像没修。
    if (kind === 'l-err') {
      dockSay(text, true);
      return;
    }
    if (kind === 'l-ok') {
      dockSay(text, false);
      return;
    }
    syncDockLast(); // 收起时，标题旁边就显示这一行
  }
  function setState(text, cls) {
    if (pill) {
      pill.textContent = text;
      pill.className = 'pill' + (cls ? ' ' + cls : '');
    }
    if (dot) dot.className = 'dot' + (cls === 'busy' ? ' busy' : cls === 'ok' ? ' ok' : cls === 'bad' ? ' bad' : '');
  }

  /* 超过 2 秒才亮进度条：一闪而过的活不用给它加戏 */
  var progTimer = null;
  var runTick = null;
  function showProg(on) {
    var p = $('#prog');
    if (!p) return;
    clearTimeout(progTimer);
    if (on) progTimer = setTimeout(function () {
      p.hidden = false;
    }, 2000);else {
      p.hidden = true;
    }
  }

  /* 干完活的提示。detail 里出现的绝对路径，能直接打开所在文件夹 */
  var donePath = '';

  /* 从结果文字里认出"到底输到哪了"。
     只认三种：盘符路径、UNC 路径、/ 开头的多段路径；带中文标点的一律不算
     （以前会把日志里 "样式/页眉页脚沿用…" 这种句子错认成路径，点开就报找不到）。 */
  function pickDonePath(detail) {
    var text = String(detail || '');
    var tagged = [];
    text.split('\n').forEach(function (ln) {
      var m = ln.match(/(?:输出|保存到|存到|生成到|输出到|位置|目录)[：:]\s*(.+?)\s*$/) || ln.match(/[→]\s*(.+?)\s*$/);
      if (m) tagged.push(m[1]);
    });
    var rest = [];
    (text.match(/[A-Za-z]:\\[^\r\n"'<>|*?，。；、()（）]+/g) || []).forEach(function (x) {
      return rest.push(x);
    });
    (text.match(/\\\\[^\r\n"'<>|*?，。；、()（）]+/g) || []).forEach(function (x) {
      return rest.push(x);
    });
    (text.match(/\/(?:[^\s"'<>|*?，。；、\\/()（）]+\/)+[^\s"'<>|*?，。；、\\/()（）]+/g) || []).forEach(function (x) {
      return rest.push(x);
    });
    var clean = function clean(x) {
      return String(x).trim().replace(/[。，；、)）\]]+$/, '');
    };
    var looks = function looks(x) {
      return x && /[\\/]/.test(x) && !/[；，。、]/.test(x);
    };
    var t = tagged.map(clean).filter(looks);
    if (t.length) return t[t.length - 1];
    var r = rest.map(clean).filter(looks);
    return r.length ? r[r.length - 1] : '';
  }
  function finishBox(title, msg, detail) {
    var mask = $('#done-mask');
    if (!mask) return;
    // 中文里「扫描 完成」这种夹空格看着别扭：汉字之间不留缝；英文照旧留着
    if (document.documentElement.lang !== 'en') {
      var _t = function _t(x) {
        return (x || '').replace(/([\u4e00-\u9fa5])\s+(?=[\u4e00-\u9fa5])/g, '$1');
      };
      title = _t(title);
      msg = _t(msg);
      detail = detail ? _t(detail) : detail;
    }
    var t = $('#done-title'),
      m = $('#done-msg'),
      d = $('#done-detail'),
      open = $('#done-open');
    if (t) t.textContent = title || '搞定';
    if (m) m.textContent = msg || '';
    if (d) {
      if (detail) {
        d.textContent = detail;
        d.hidden = false;
      } else {
        d.hidden = true;
      }
    }
    // 从文字里挑一条真实存在的路径（后端日志都会把输出位置打出来）
    donePath = pickDonePath(detail + '\n' + (msg || '')); // 路径可能被写进摘要里
    if (open) open.hidden = !donePath;
    mask.classList.add('is-on');
  }
  function closeFinish() {
    var mask = $('#done-mask');
    if (mask) mask.classList.remove('is-on');
    var msg = $('#done-msg');
    if (msg) msg.style.color = '';
    var d = $('#done-detail'),
      box = $('#done-mask .doc-box');
    if (d) d.classList.remove('raw', 'big');
    if (box) box.classList.remove('is-raw');
  }

  /* 不弹窗的活（测速、自检）也要在收起的记录条上留一句人话 */
  function dockSummary(label, text) {
    var el = $('#dock-last');
    if (!el) return;
    var t = String(text || '');
    var wr = t.match(/顺序写[：:]\s*([\d.]+)\s*MB\/s/);
    var rd = t.match(/顺序读[：:]\s*([\d.]+)\s*MB\/s/);
    var head = '';
    if (wr || rd) {
      head = [wr ? "\u5199 ".concat(wr[1]) : '', rd ? "\u8BFB ".concat(rd[1]) : ''].filter(Boolean).join(' · ') + ' MB/s';
    } else {
      var good = (t.match(/^\s*[√✓]/gm) || []).length;
      var bad = (t.match(/^\s*[×✗]/gm) || []).length;
      if (good || bad) head = bad ? "".concat(good, " \u9879\u6B63\u5E38\uFF0C").concat(bad, " \u9879\u8981\u7559\u610F") : "".concat(good, " \u9879\u5168\u90E8\u6B63\u5E38");
    }
    if (!head) {
      var first = t.split('\n').map(function (x) {
        return x.trim();
      }).filter(function (x) {
        return x && !/^[-=_]{3,}$/.test(x);
      });
      head = (first[0] || '').slice(0, 70) || '做完了';
    }
    el.textContent = "".concat(String(label).replace(/^开始/, ''), " \xB7 ").concat(head);
    el.classList.toggle('bad', ERR_RE.test(head));
    el.title = t.slice(0, 400);
  }
  function run(_x3, _x4, _x5) {
    return _run.apply(this, arguments);
  }
  function _run() {
    _run = _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee63(label, fn, opt) {
      var raw, silent, t0, msg, sec, one, text, good, bad, head, wr, rd, first, d, box, op, lines, errLine, miss, _head, rest, detail, showDetail, title, _t28;
      return _regenerator().w(function (_context64) {
        while (1) switch (_context64.p = _context64.n) {
          case 0:
            raw = !!(opt && opt.raw); // 结果本身就是一份报告：全文摊开弹出来
            silent = !!(opt && opt.silent); // 结果已经摆在页面上了（搜索），别再弹一遍
            // 不再自动展开：折叠态只更新右侧那一行摘要，用户自己点箭头才展开
            setState('正在跑', 'busy');
            // 一开工就把右下角那行换成本次动作，别让它挂着上一次的结果——
            // 用户瞄一眼会以为"这次压根没跑"，尤其后面还要排队等好几秒的时候。
            dockSay("".concat(label, "\u4E2D\u2026"), false);
            t0 = performance.now();
            lastOut = '';
            showProg(true);
            // 秒表：解压大包 / 算大文件时会安静好几分钟，界面一动不动最容易被当成卡死。
            // 每过一秒把已用时间写进状态栏，让人看得见它还在走。
            clearInterval(runTick);
            runTick = setInterval(function () {
              var sec = Math.round((performance.now() - t0) / 1000);
              if (sec >= 1) setState("\u6B63\u5728\u8DD1 ".concat(sec, "s"), 'busy');
            }, 1000);
            _context64.p = 1;
            _context64.n = 2;
            return fn();
          case 2:
            msg = _context64.v;
            sec = ((performance.now() - t0) / 1000).toFixed(1);
            clearInterval(runTick);
            showProg(false);
            setState('完成', 'ok');
            if (msg && !silent) log(msg);
            log("\u2014\u2014 ".concat(label, " \u7ED3\u675F\uFF0C\u7528\u4E86 ").concat(sec, " \u79D2"), 'l-dim');
            if (!silent) {
              _context64.n = 3;
              break;
            }
            one = String(msg || '').split('\n').map(function (x) {
              return x.trim();
            }).filter(Boolean);
            dockSay(one.length ? one[one.length - 1].replace(/^\[(完成|提示|错误)\]\s*/, '') : "".concat(label, " \u5B8C\u6210"), /\[错误\]|出错|失败|测不了/.test(String(msg || '')));
            return _context64.a(2, msg || true);
          case 3:
            if (raw) {
              // 自检 / 读配置这类，结果就是给人看的，别只丢进日志
              text = String(msg || '');
              good = (text.match(/^\s*[√✓]/gm) || []).length;
              bad = (text.match(/^\s*[×✗]/gm) || []).length;
              wr = text.match(/顺序写[：:]\s*([\d.]+)\s*MB\/s/);
              rd = text.match(/顺序读[：:]\s*([\d.]+)\s*MB\/s/);
              if (wr && rd) {
                head = "\u987A\u5E8F\u5199 ".concat(wr[1], " \xB7 \u987A\u5E8F\u8BFB ").concat(rd[1], " MB/s");
              } else if (good || bad) {
                head = bad ? "".concat(good, " \u9879\u6B63\u5E38\uFF0C").concat(bad, " \u9879\u8981\u7559\u610F\uFF08\u4E0B\u9762\u5199\u6E05\u4E86\u600E\u4E48\u5F04\uFF09") : "".concat(good, " \u9879\u5168\u90E8\u6B63\u5E38\uFF0C\u80FD\u76F4\u63A5\u5F00\u7528");
              } else {
                first = text.split('\n').map(function (x) {
                  return x.trim();
                }).filter(function (x) {
                  return x && !/^[-=_]{3,}$/.test(x);
                });
                head = first[0] || '结果出来了';
                if (head.length > 60) head = head.slice(0, 60) + '…';
              }
              finishBox("".concat(label, " \u7ED3\u679C"), head || '结果出来了', text);
              d = $('#done-detail');
              box = $('#done-mask .doc-box');
              if (d) {
                d.classList.add('raw');
                d.classList.toggle('big', text.split('\n').length > 8);
              }
              if (box) box.classList.add('is-raw'); // 报告要宽一点，别把三列挤断行
              op = $('#done-open');
              if (op) op.hidden = true; // 报告没有"输出位置"这回事
            } else {
              lines = String(msg || '').split('\n').filter(Boolean); // 后端把「[错误] 路径不存在」当普通文本回来，这里得认出来，别报「完成」
              errLine = lines.find(function (x) {
                return /\[错误\]|\[失败\]|路径不存在|找不到|不存在|出错|无法|不支持|没有权限|密码不对|失败/.test(x);
              });
              if (errLine) setState('出错了', 'bad');
              // 有"没转成"的一律先说这个：用户要的是结果，不是过程
              miss = errLine || lines.find(function (x) {
                return /没转|不在了|失败|没成功|跳过/.test(x);
              });
              _head = miss ? '没转成 · ' + miss.replace(/^\s*\[?(没转|跳过|失败)\]?\s*/, '')
              // 后端明确标了 [完成] 的那句才是结论；不然会抓到"已写出：某个文件"这种过程行
              : lines.find(function (x) {
                return /^\[完成\]/.test(x);
              }) || lines.find(function (x) {
                return /完成|建好|改好|转好|已|取出|打好/.test(x);
              }) || lines[0] || '已完成';
              _head = _head.trimStart();
              if (!miss) _head = _head.replace(/^\[(完成|提示)\]\s*/, '');
              // 第一行只是个文件名（编码检测这类逐文件报告）：把下一行的结论接上
              if (lines.length > 1 && _head.length < 40 && !/[：:，。]/.test(_head)) {
                _head = "".concat(_head, " \xB7 ").concat(lines[1].replace(/^\s+/, ''));
              }
              // 首行是个秃标题（"建好 8 个："）就把后面几条名字接上去，别只留一个冒号
              if (/[:：]$/.test(_head) && lines.length > 1) {
                rest = lines.filter(function (x) {
                  return x !== _head;
                }).slice(0, 4).map(function (x) {
                  return x.replace(/^\s*[+·•]\s*/, '').trim();
                }).join('、');
                _head = _head.replace(/[:：]$/, '：') + rest + (lines.length > 5 ? ' …' : '');
              }
              if (_head.length > 170) _head = _head.slice(0, 170) + '…';
              // 明细里去掉 [完成] 这类标签，跟摘要重复的那行也没必要再列一遍
              detail = lines.map(function (x) {
                return x.replace(/^\[(完成|提示|错误|警告)\]\s*/, '');
              }).filter(function (x) {
                return x && x !== _head;
              }); // 成功就只给一句话，别在弹窗里堆补充说明；只有没做成/跳过时才摊开明细。
              // 详细过程一直在下面的运行记录里，想翻随时能翻。
              showDetail = (!!errLine || !!miss) && detail.length;
              title = errLine ? "".concat(label, " \u6CA1\u505A\u6210") : miss ? "".concat(label, " \xB7 \u6CA1\u8F6C\u6210") : "".concat(label, " \u5B8C\u6210");
              dockSay(_head, !!errLine || !!miss);
              finishBox(title, _head, showDetail ? detail.join('\n') : '');
              if (lastOut && $('#done-open')) $('#done-open').hidden = false;
              if (lastOut) donePath = lastOut;
            }
            return _context64.a(2, true);
          case 4:
            _context64.p = 4;
            _t28 = _context64.v;
            clearInterval(runTick);
            showProg(false);
            setState('出错了', 'bad');
            log("".concat(label, "\uFF1A").concat(_t28.message), 'l-err');
            dockSay("".concat(label, "\uFF1A").concat(_t28.message), true);
            finishBox("".concat(label, " \u6CA1\u505A\u6210"), _t28.message || '出错了', '');
            return _context64.a(2, false);
        }
      }, _callee63, null, [[1, 4]]);
    }));
    return _run.apply(this, arguments);
  }
  /* ---------- 图片处理 ---------- */
  var imPaths = [];
  var imList = $('#im-list');
  var imEmpty = $('#im-empty');
  var IMG_RE = /\.(jpe?g|png|bmp|gif|tiff?|webp)$/i;
  var imBytes = 0; // 加进来的图片总共多大
  var imCount = 0;
  function refreshImgSize() {
    return _refreshImgSize.apply(this, arguments);
  }
  function _refreshImgSize() {
    _refreshImgSize = _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee64() {
      var tag, j, _t29;
      return _regenerator().w(function (_context65) {
        while (1) switch (_context65.p = _context65.n) {
          case 0:
            tag = $('#im-size');
            if (imPaths.length) {
              _context65.n = 1;
              break;
            }
            imBytes = 0;
            imCount = 0;
            if (tag) tag.hidden = true;
            paintEst();
            return _context65.a(2);
          case 1:
            _context65.p = 1;
            _context65.n = 2;
            return api('/api/imgsize', {
              paths: imPaths
            });
          case 2:
            j = _context65.v;
            imCount = j.count || 0;
            imBytes = j.bytes || 0;
            if (tag) {
              tag.hidden = false;
              tag.textContent = "".concat(imCount, " \u5F20 \xB7 ").concat(size(imBytes));
              tag.className = 'kindtag ok';
            }
            _context65.n = 4;
            break;
          case 3:
            _context65.p = 3;
            _t29 = _context65.v;
          case 4:
            paintEst();
          case 5:
            return _context65.a(2);
        }
      }, _callee64, null, [[1, 3]]);
    }));
    return _refreshImgSize.apply(this, arguments);
  }
  /* 滑块填充色跟着圆点走。圆点中心在 thumb 宽度的半个处起步，
     所以直接按百分比算会有半个 thumb 的偏差，这里按实际轨道宽度换算。 */
  var THUMB_W = 17;
  function paintRange(el) {
    if (!el || el.type !== 'range') return;
    var min = Number(el.min) || 0,
      max = Number(el.max) || 100;
    var v = Number(el.value);
    var pct = max > min ? Math.max(0, Math.min(1, (v - min) / (max - min))) : 0;
    var w = el.clientWidth || 0;
    if (!w) {
      el.style.setProperty('--fill', (pct * 100).toFixed(2) + '%');
      return;
    }
    var pos = THUMB_W / 2 + pct * Math.max(0, w - THUMB_W);
    el.style.setProperty('--fill', (pos / w * 100).toFixed(2) + '%');
  }
  function paintAllRanges() {
    document.querySelectorAll('input[type=range]').forEach(paintRange);
  }
  // 任何滑块一动就重画，不靠调用方记得调
  document.addEventListener('input', function (e) {
    if (e.target.type === 'range') paintRange(e.target);
  });
  window.addEventListener('resize', paintAllRanges);

  /* 压缩后的体积是估的：拿原体积当底，按格式和质量外推。
     JPEG/WEBP 走「质量越低越瘦」，PNG 无损基本不变但要给个数，
     BMP 不压缩必然变大 —— 每种都得有数字，光说「不起作用」等于没说。 */
  function paintEst() {
    var hint = $('#im-est');
    if (!hint) return;
    var to = (($('#im-to') || {}).value || 'jpg').toLowerCase();
    var q = Number(($('#im-q') || {}).value || 88);
    var side = parseInt(($('#im-side') || {}).value || '0', 10) || 0;
    if (!imPaths.length) {
      hint.textContent = '转好的放在原文件夹旁边的「转为…」里，不动原图';
      return;
    }
    if (!imBytes) {
      hint.textContent = '正在算体积…';
      return;
    }
    var extOf2 = function extOf2(x) {
      var e = (x.split('.').pop() || '').toLowerCase();
      return e === 'jpeg' ? 'jpg' : e;
    };
    var exts = new Set(imPaths.map(extOf2));
    var sameFmt = exts.size === 1 && exts.has(to); // 放进来就是这格式，又转成它自己
    if (sameFmt && side === 0 && q >= 100) {
      hint.textContent = "".concat(size(imBytes), " \u2192 \u5927\u5C0F\u4E0D\u53D8 \xB7 \u5DF2\u7ECF\u662F ").concat(to.toUpperCase(), "\uFF0C\u8D28\u91CF 100 \u538B\u4E0D\u52A8\uFF0C\u4E0D\u4F1A\u91CD\u65B0\u7F16\u7801");
      return;
    }
    var est, why;
    if (to === 'png') {
      est = imBytes * 1.02;
      why = 'PNG 无损，质量条不影响大小';
    } else if (to === 'bmp') {
      est = imBytes * 2.2;
      why = 'BMP 不压缩，会变大';
    } else if (to === 'gif') {
      est = imBytes * 0.75;
      why = 'GIF 最多 256 色';
    } else {
      est = imBytes * 0.72 * Math.pow(q / 88, 1.6); // 88 是默认档，实测多数照片能省三成左右
      why = "\u8D28\u91CF ".concat(q);
    }
    if (side > 0) {
      est *= 0.7;
      why += '，且缩到 ' + side + 'px';
    }
    est = Math.max(1024, est);
    if (sameFmt && side === 0 && q >= 92) why += '（接近拉满，省不了多少）';
    var up = est > imBytes * 1.03 ? '↑ 比原图大，' : '';
    hint.textContent = "".concat(size(imBytes), " \u2192 \u7EA6 ").concat(size(est), " \xB7 ").concat(up).concat(why);
  }
  function renderImg() {
    if (imEmpty) imEmpty.hidden = imPaths.length > 0;
    var cnt = $('#im-count');
    if (cnt) cnt.textContent = imPaths.length;
    var tag = $('#im-kind');
    if (tag) {
      var nF = imPaths.filter(function (p) {
        return !IMG_RE.test(p);
      }).length; // 多半是文件夹
      if (!imPaths.length) {
        tag.hidden = true;
      } // 空的时候下面那框已经说清楚了，别重复
      else if (nF) {
        tag.textContent = "\u542B ".concat(nF, " \u4E2A\u6587\u4EF6\u5939");
        tag.className = 'kindtag ok';
        tag.hidden = false;
      } else {
        tag.hidden = true;
      } // 都是图片时，右边"4 张 · 108 KB"已经说清楚了
    }
    refreshImgSize();
    if (!imList) return;
    imList.innerHTML = '';
    imPaths.forEach(function (p, i) {
      var li = document.createElement('li');
      var grip = document.createElement('span');
      grip.className = 'grip';
      grip.textContent = '⋮⋮';
      grip.title = '按住拖，换这一条的先后';
      var idx = document.createElement('span');
      idx.className = 'idx';
      idx.textContent = i + 1;
      var img = document.createElement('img');
      img.className = 'th';
      img.src = thumbUrl(p);
      img.alt = '';
      img.onerror = function () {
        img.style.visibility = 'hidden';
      };
      var fn = document.createElement('span');
      fn.className = 'fn';
      fn.textContent = p.split(/[\\/]/).pop();
      fn.title = p;
      var rm = document.createElement('button');
      rm.className = 'rm';
      rm.textContent = '×';
      rm.title = '拿掉';
      rm.onclick = function () {
        imPaths.splice(i, 1);
        renderImg();
      };
      li.append(grip, idx, img, fn, rm);
      imList.appendChild(li);
    });
  }
  pointerSort(imList, {
    handle: '.grip',
    arr: function arr() {
      return imPaths;
    },
    after: function after() {
      return renderImg();
    }
  });
  var IMG_EXT = 'jpg,jpeg,png,bmp,gif,tif,tiff,webp,heic';
  function addImgs(_x6) {
    return _addImgs.apply(this, arguments);
  }
  function _addImgs() {
    _addImgs = _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee65(kind) {
      var j, d, dir, r, paths;
      return _regenerator().w(function (_context66) {
        while (1) switch (_context66.n) {
          case 0:
            if (!(kind === 'folder')) {
              _context66.n = 4;
              break;
            }
            _context66.n = 1;
            return dirPick({
              mode: 'folder'
            });
          case 1:
            d = _context66.v;
            dir = (d.paths || [])[0];
            if (dir) {
              _context66.n = 2;
              break;
            }
            return _context66.a(2, false);
          case 2:
            _context66.n = 3;
            return api('/api/ls', {
              path: dir,
              files: 1,
              ext: IMG_EXT,
              recursive: 1
            });
          case 3:
            r = _context66.v;
            j = {
              paths: (r.files || []).map(function (f) {
                return f.path;
              })
            };
            _context66.n = 6;
            break;
          case 4:
            _context66.n = 5;
            return dirPick({
              mode: 'files',
              ext: IMG_EXT
            });
          case 5:
            j = _context66.v;
          case 6:
            paths = j.paths || [];
            if (paths.length) {
              _context66.n = 7;
              break;
            }
            return _context66.a(2, false);
          case 7:
            paths.forEach(function (p) {
              if (!imPaths.includes(p)) imPaths.push(p);
            });
            renderImg();
            paintRange($('#im-q'));
            log("\u52A0\u8FDB\u6765 ".concat(paths.length, " \u9879"));
            return _context66.a(2, true);
        }
      }, _callee65);
    }));
    return _addImgs.apply(this, arguments);
  }
  on('#im-add', 'click', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee() {
    var _t2;
    return _regenerator().w(function (_context) {
      while (1) switch (_context.p = _context.n) {
        case 0:
          _context.p = 0;
          _context.n = 1;
          return addImgs('files');
        case 1:
          _context.n = 3;
          break;
        case 2:
          _context.p = 2;
          _t2 = _context.v;
          log("\u6DFB\u52A0\u56FE\u7247\uFF1A".concat(_t2.message), 'l-err');
        case 3:
          return _context.a(2);
      }
    }, _callee, null, [[0, 2]]);
  })));
  on('#im-dir', 'click', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee2() {
    var _t3;
    return _regenerator().w(function (_context2) {
      while (1) switch (_context2.p = _context2.n) {
        case 0:
          _context2.p = 0;
          _context2.n = 1;
          return addImgs('folder');
        case 1:
          _context2.n = 3;
          break;
        case 2:
          _context2.p = 2;
          _t3 = _context2.v;
          log("\u6DFB\u52A0\u6587\u4EF6\u5939\uFF1A".concat(_t3.message), 'l-err');
        case 3:
          return _context2.a(2);
      }
    }, _callee2, null, [[0, 2]]);
  })));
  on('#im-clear', 'click', function () {
    imPaths.length = 0;
    renderImg();
  });
  // 质量条只对 JPG / TIF 有用；PNG、BMP、GIF 拖它也不变，直接灰掉
  function imQLock() {
    var to = (($('#im-to') || {}).value || 'jpg').toLowerCase();
    var q = $('#im-q');
    var lab = $('#im-qv');
    if (!q) return;
    var mute = to === 'png' || to === 'bmp' || to === 'gif';
    q.disabled = mute;
    if (lab) lab.textContent = mute ? '不适用' : q.value;
    q.style.opacity = mute ? '.45' : '';
  }
  on('#im-to', 'change', function () {
    imQLock();
    paintEst();
  });
  imQLock();
  on('#im-side', 'input', function () {
    return paintEst();
  });
  on('#im-q', 'input', function (e) {
    var v = $('#im-qv');
    if (v) v.textContent = e.target.value;
    paintRange(e.target);
    paintEst();
  });
  function doImg() {
    return _doImg.apply(this, arguments);
  }
  function _doImg() {
    _doImg = _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee67() {
      var to, side, q;
      return _regenerator().w(function (_context68) {
        while (1) switch (_context68.n) {
          case 0:
            if (imPaths.length) {
              _context68.n = 1;
              break;
            }
            log('先把图片加进来', 'l-err');
            return _context68.a(2);
          case 1:
            to = ($('#im-to') || {}).value || 'jpg';
            side = parseInt(($('#im-side') || {}).value || '0', 10) || 0;
            q = parseInt(($('#im-q') || {}).value || '88', 10) || 88;
            log("\u5F00\u59CB\u5904\u7406 ".concat(imPaths.length, " \u9879 \u2192 ").concat(to.toUpperCase()).concat(side ? '，最长边 ' + side : ''));
            _context68.n = 2;
            return run('图片处理', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee66() {
              var j, lines, bad, tail, b, af, pct, say;
              return _regenerator().w(function (_context67) {
                while (1) switch (_context67.n) {
                  case 0:
                    _context67.n = 1;
                    return api('/api/img', {
                      paths: imPaths,
                      to: to,
                      side: side,
                      quality: q
                    });
                  case 1:
                    j = _context67.v;
                    if (j.log) {
                      lines = j.log.split('\n').map(function (s) {
                        return s.trim();
                      }).filter(Boolean);
                      bad = lines.filter(function (s) {
                        return s.startsWith('[失败]') || s.startsWith('跳过');
                      });
                      if (bad.length) bad.slice(0, 3).forEach(function (s) {
                        return log(s, 'l-err');
                      });
                    }
                    tail = "\u5171 ".concat(j.count, " \u5F20 \u2192 ").concat(j.to.toUpperCase());
                    if (j.before && j.after) {
                      b = j.before, af = j.after;
                      pct = b > 0 ? 100 - af / b * 100 : 0;
                      tail += "\uFF0C".concat(size(b), " \u2192 ").concat(size(af)) + (pct > 0 ? "\uFF08\u5C0F\u4E86 ".concat(pct.toFixed(0), "%\uFF09") : '');
                    }
                    if (j.outdir) tail += "\n[\u8F93\u51FA] ".concat(j.outdir);else if (j.count) {
                      say = (j.log || '').split('\n').map(function (x) {
                        return x.trim();
                      }).filter(Boolean).join(' ');
                      tail += "\n[\u8BF4\u660E] ".concat(say || '没有生成新文件，原图保持不动');
                    }
                    return _context67.a(2, tail);
                }
              }, _callee66);
            })));
          case 2:
            return _context68.a(2);
        }
      }, _callee67);
    }));
    return _doImg.apply(this, arguments);
  }
  /* ---------- 导航 ---------- */
  var META = {
    batch: ['批量处理', '合并文档、批量改名、批量建文件夹。'],
    merge: ['合并文档', ''],
    // 容器页里的子页，只用来显示名字，不在导航里
    unzip: ['解压', ''],
    vault: ['加密保险柜', '把东西锁成一个文件，输密码或者恢复码都能开。'],
    rename: ['批量改名', '选好规则，改之前先给你看一遍。'],
    arc: ['压缩解压', '打包和解压，zip / 7z / rar 都行。'],
    ocr: ['文字识别', '图片和 PDF 都能认成文字，认出来直接改、直接复制。'],
    convert: ['格式转换', '音乐、视频换格式，文档转 PDF，图片转格式、改尺寸。'],
    mkdir: ['批量建文件夹', '一行一个，序号可以自动展开。'],
    compare: ['文件对比', '两份 Word / Excel / PDF / 文本，差在哪儿，一行一行告诉你。'],
    scan: ['文件夹扫描', '看清一个文件夹到底被什么占着。'],
    split: ['拆分', '一个 PDF 拆成多个，按页、按份数都行。'],
    fill: ['表格互填', 'Word 表格和 Excel 按表头对应互相填。'],
    settings: ['设置', '外观、插件、导出位置，都在这儿。']
  };

  /* ---------- 首屏三个快捷入口：最近用过的，新的排前面 ---------- */
  var NAV_ICON = {
    batch: 'i-merge',
    vault: 'i-vault',
    arc: 'i-unzip',
    convert: 'i-audio',
    split: 'i-split',
    fill: 'i-table',
    scan: 'i-scan',
    settings: 'i-gear'
  };
  var RECENT_DESC = {
    batch: '合并 / 改名 / 建文件夹',
    convert: '音视频、文档、图片',
    arc: 'zip / 7z / rar',
    vault: '锁成一个文件',
    split: '拆 PDF / Word / Excel',
    fill: 'Word 和 Excel 互填',
    scan: '看谁占着空间',
    settings: '外观和导出位置'
  };
  var RECENT_KEY = 'ftb.recent';
  var recent = [];
  try {
    recent = (JSON.parse(localStorage.getItem(RECENT_KEY) || '[]') || []).filter(function (x) {
      return typeof x === 'string' && META[x] && NAV_ICON[x];
    });
  } catch (e) {
    recent = [];
  }
  if (!recent.length) recent = ['batch', 'convert', 'arc'];
  // 图片处理、文本编码都并进格式转换了，旧记录里留着也别再显示
  recent = recent.filter(function (x) {
    return x !== 'img' && x !== 'text';
  });
  function paintRecent() {
    var box = $('#nav-recent');
    if (!box) return;
    box.textContent = '';
    recent.slice(0, 3).forEach(function (p) {
      var title = (META[p] || [p])[0];
      var desc = RECENT_DESC[p] || '';
      var b = document.createElement('button');
      b.className = 'recent-item';
      b.dataset.recent = p;
      var ic = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      var us = document.createElementNS('http://www.w3.org/2000/svg', 'use');
      us.setAttribute('href', '#' + (NAV_ICON[p] || 'i-file'));
      ic.appendChild(us);
      var tx = document.createElement('span');
      tx.className = 'rt';
      var bb = document.createElement('b');
      bb.textContent = title;
      var ii = document.createElement('i');
      ii.textContent = desc || '';
      tx.append(bb, ii);
      b.append(ic, tx);
      b.addEventListener('click', function () {
        go(p);
      });
      box.appendChild(b);
    });
  }
  function touchRecent(p) {
    if (!META[p] || !NAV_ICON[p] || p === 'settings') return;
    if (recent[0] === p) return; // 已经排第一，别无谓重绘
    recent = [p].concat(recent.filter(function (x) {
      return x !== p;
    })).slice(0, 5);
    try {
      localStorage.setItem(RECENT_KEY, JSON.stringify(recent));
    } catch (e) {}
    paintRecent();
  }
  var g_page = 'batch'; // 当前停在哪一页
  var g_sub = 'merge'; // 批量处理里停在哪一格

  function switchSub(boxId, tab, onClass) {
    var box = $(boxId);
    if (!box) return;
    box.querySelectorAll('.subpage').forEach(function (d) {
      d.classList.toggle('is-on', d.id === onClass);
    });
    box.querySelectorAll('.seg-btn:not([data-fmt])').forEach(function (b) {
      b.classList.toggle('is-on', b.dataset.btab === tab || b.dataset.atab === tab || b.dataset.stab === tab || b.dataset.ctab === tab || b.dataset.itab === tab);
    });
  }

  /* 保险柜页不留痕迹：密码、柜子路径、要锁的路径、恢复码，切走就抹掉。
     别人凑过来点两下也看不到你上次锁了什么。 */
  function vaultWipe() {
    ['#v-pw', '#vo-pw', '#v-paths', '#v-box', '#vo-box', '#vo-rec', '#vo-out'].forEach(function (sel) {
      var el = $(sel);
      if (el) el.value = '';
    });
    var rec = $('#v-rec');
    if (rec) rec.hidden = true;
    var code = $('#v-rec-code');
    if (code) code.textContent = '';
    // 运行记录里那条"保险柜建好了：E:\...\xxx.fvault"也别留着给旁人看
    var last = $('#dock-last');
    if (last && /保险柜|柜子|\.fvault/i.test(last.textContent || '')) {
      last.textContent = '保险柜：明细已收起，不留在界面上';
      last.classList.remove('bad');
    }
    var logBox = $('#log');
    if (logBox) {
      _toConsumableArray(logBox.children).forEach(function (li) {
        if (/保险柜|柜子|\.fvault/i.test(li.textContent || '')) li.remove();
      });
    }
    $$('#p-vault .inp-wrap.has-x').forEach(function (w) {
      return w.classList.remove('has-x');
    });
  }

  /* 打包/解压页的密码框同样用完即清：打包成功后、切走页面时都不留明文。 */
  function pwWipe() {
    ['#zip-pw', '#uz-pw'].forEach(function (sel) {
      var el = $(sel);
      if (el) el.value = '';
    });
  }
  function go(page) {
    if (page && page !== 'vault') vaultWipe();
    if (page) pwWipe();
    if (page && page !== 'scan') resetScan(); // 去了别的功能，上次的扫描结果就别留着了
    if (page) g_page = page;
    touchRecent(page);
    $$('.nav-item').forEach(function (a) {
      return a.classList.toggle('is-on', a.dataset.page === page);
    });
    $$('.page').forEach(function (s) {
      return s.classList.toggle('is-on', s.id === 'p-' + page);
    });
    var _ref3 = META[page] || ['', ''],
      _ref4 = _slicedToArray(_ref3, 1),
      t = _ref4[0];
    if ($('#page-title')) $('#page-title').textContent = t;

    // 进去就用第一格
    if (page === 'batch') {
      if (!g_sub || ['merge', 'rename', 'mkdir'].indexOf(g_sub) < 0) g_sub = 'merge';
      switchSub('#p-batch', g_sub, 'p-' + g_sub);
    }
    if (page === 'arc') {
      g_sub = 'unzip';
      switchSub('#p-arc', 'unzip', 'sp-unzip');
    }
    if (page === 'convert') {
      switchSub('#p-convert', g_ctab, 'cv-' + (g_ctab === 'topdf' ? 'pdf' : g_ctab));
      stFillOut();
    }
    if (page === 'split') stFillOut();
    if (page === 'split') {
      switchSub('#p-split', 'pdf', 's-pdf');
    }

    // 走到这页才去问识别引擎在不在，顺带把"为什么没有这一页"说清楚
    if (page === 'ocr' && typeof ocEngine === 'function') setTimeout(ocEngine, 30);
    var sc = $('.scroll');
    if (sc) sc.scrollTop = 0;
    // 刚显示出来的滑块才有真实宽度，翻页后补画一次填充
    requestAnimationFrame(function () {
      document.querySelectorAll('.page.is-on input[type=range]').forEach(paintRange);
    });
  }

  // 子菜单切换
  $$('[data-vtab]').forEach(function (b) {
    return b.addEventListener('click', function () {
      ['#v-pw', '#vo-pw', '#vo-rec'].forEach(function (sel) {
        var el = $(sel);
        if (el) el.value = '';
      });
      var rec = $('#v-rec');
      if (rec) rec.hidden = true;
    });
  });

  // 刚打开界面时先抹一遍：浏览器有时会把上次的表单值恢复出来
  setTimeout(vaultWipe, 0);
  window.addEventListener('pagehide', vaultWipe);
  // 故意不在"切到别的程序"时清：那样你正去复制恢复码，回来密码就没了

  $$('[data-btab]').forEach(function (b) {
    return b.addEventListener('click', function () {
      g_sub = b.dataset.btab;
      switchSub('#p-batch', g_sub, 'p-' + g_sub);
    });
  });
  $$('[data-stab]').forEach(function (b) {
    return b.addEventListener('click', function () {
      switchSub('#p-split', b.dataset.stab, 's-' + b.dataset.stab);
    });
  });
  var g_ctab = 'audio'; // 格式转换里停在哪一格，切走再回来还在原处
  try {
    // 链接里带了 ?ctab=text 就直接落那一格
    var _c = new URLSearchParams(location.search).get('ctab');
    if (['audio', 'topdf', 'img', 'text'].includes(_c)) g_ctab = _c;
  } catch (e) {/* 老浏览器不支持就算 */}
  $$('[data-ctab]').forEach(function (b) {
    return b.addEventListener('click', function () {
      g_ctab = b.dataset.ctab;
      switchSub('#p-convert', b.dataset.ctab, 'cv-' + (b.dataset.ctab === 'topdf' ? 'pdf' : b.dataset.ctab));
    });
  });
  $$('[data-atab]').forEach(function (b) {
    return b.addEventListener('click', function () {
      var t = b.dataset.atab;
      g_sub = t === 'zip' ? 'zip' : 'unzip';
      switchSub('#p-arc', t, t === 'zip' ? 'sp-zip' : 'sp-unzip');
    });
  });
  $$('.nav-item').forEach(function (a) {
    return a.addEventListener('click', function () {
      return go(a.dataset.page);
    });
  });

  // 地址里带 ?page=split 就直接进那个功能，方便做快捷方式和截图
  try {
    var qp = new URLSearchParams(location.search).get('page');
    if (qp && document.getElementById('p-' + qp)) setTimeout(function () {
      return go(qp);
    }, 0);
  } catch (e) {}

  /* 说明里的邮箱：点了就起系统自带的邮件程序，收件人和标题都填好 */
  $$('.doc-help a.mail').forEach(function (a) {
    return a.addEventListener('click', /*#__PURE__*/function () {
      var _ref5 = _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee3(ev) {
        var addr, mask, _t4, _t5;
        return _regenerator().w(function (_context3) {
          while (1) switch (_context3.p = _context3.n) {
            case 0:
              ev.preventDefault();
              addr = a.dataset.mail || a.textContent.trim();
              mask = $('#doc-mask'); // 收起说明，让底下的结果能看见
              if (mask) mask.classList.remove('is-on');
              _context3.p = 1;
              _context3.n = 2;
              return api('/api/mailto', {
                to: addr
              });
            case 2:
              dockSay("\u5DF2\u7ECF\u53EB\u8D77\u90AE\u4EF6\u7A0B\u5E8F\uFF0C\u6536\u4EF6\u4EBA\u586B\u597D\u4E86\uFF1A".concat(addr), false);
              _context3.n = 8;
              break;
            case 3:
              _context3.p = 3;
              _t4 = _context3.v;
              _context3.p = 4;
              _context3.n = 5;
              return navigator.clipboard.writeText(addr);
            case 5:
              _context3.n = 7;
              break;
            case 6:
              _context3.p = 6;
              _t5 = _context3.v;
            case 7:
              dockSay("\u8FD9\u53F0\u673A\u5668\u6CA1\u627E\u5230\u90AE\u4EF6\u7A0B\u5E8F\uFF0C".concat(addr, " \u5DF2\u590D\u5236\uFF0C\u7C98\u5230\u7F51\u9875\u90AE\u7BB1\u4E5F\u80FD\u53D1"), true);
            case 8:
              return _context3.a(2);
          }
        }, _callee3, null, [[4, 6], [1, 3]]);
      }));
      return function (_x7) {
        return _ref5.apply(this, arguments);
      };
    }());
  });

  /* 版本说明一个版本一长串，看着累：超过 3 条就折起来，只留前三条 */
  (function foldChangelog() {
    var body = document.querySelector('#doc-mask .doc-body');
    if (!body) return;
    body.querySelectorAll('h3').forEach(function (h) {
      // 只管版本号那几段（1.1、1.0…），功能清单不折
      if (!/^\s*\d+(\.\d+)+\s*$/.test(h.textContent || '')) return;
      var ul = h.nextElementSibling;
      while (ul && ul.tagName !== 'UL') ul = ul.nextElementSibling;
      if (!ul) return;
      var lis = _toConsumableArray(ul.children).filter(function (x) {
        return x.tagName === 'LI';
      });
      if (lis.length <= 3) return;
      var rest = lis.slice(3);
      rest.forEach(function (li) {
        return li.classList.add('fold-item');
      });
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'fold-more';
      var setLabel = function setLabel(open) {
        btn.textContent = open ? '收起' : '展开';
        btn.title = open ? '收起来' : "\u8FD8\u6709 ".concat(rest.length, " \u6761");
        rest.forEach(function (li) {
          li.hidden = !open;
        });
        btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      };
      setLabel(false);
      btn.addEventListener('click', function () {
        return setLabel(btn.getAttribute('aria-expanded') !== 'true');
      });
      ul.after(btn);
    });
  })();

  /* 版本号点开说明书 */
  (function () {
    var mask = $('#doc-mask');
    if (!mask) return;
    var open = function open() {
      return mask.classList.add('is-on');
    };
    var shut = function shut() {
      return mask.classList.remove('is-on');
    };
    var v = $('#ver');
    if (v) {
      v.style.cursor = 'pointer';
      v.addEventListener('click', open);
    }
    var c = $('#doc-close');
    if (c) c.addEventListener('click', shut);
    mask.addEventListener('click', function (e) {
      if (e.target === mask) shut();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') shut();
    });
  })();

  /* ---------- 回车 = 确定 ----------
     ① 打开的模态弹窗里，回车点它的主确定按钮（知道了 / 解出来 / 就选这个）。
     ② 主页面只给密码 / 凭证框开回车：填完密码直接提交对应的加密 / 解锁 / 加密打包。
        其余主页面参数框（路径、序号、模板、页码等）回车不触发，一律点按钮——
        那些是批处理、加解密，填表中途误按回车容易直接跑起来。
     已有自己回车行为的框（目录跳转、筛选、命令、动态密码框），以及勾选/滑块/多行文本/下拉，这里不抢。 */
  var PW_SUBMIT = {
    'v-pw': 'vault',
    // 保险柜加密
    'vo-pw': 'vaultopen',
    // 解锁密码
    'vo-rec': 'vaultopen',
    // 解锁恢复码
    'zip-pw': 'zipmake' // 加密打包
  };
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' || e.repeat) return;
    var t = e.target;
    if (!t || !t.closest) return;
    var tag = t.tagName;
    if (tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (t.closest('.ask-mask')) return; // 动态密码框自带回车/取消
    if (t.closest('#dir-path,#dir-find,#uz-q,#con-cmd')) return; // 专用框自有回车行为
    if (tag === 'INPUT' && /^(checkbox|radio|range|number)$/.test(t.type)) return;
    if (e.defaultPrevented) return;

    // ① 静态弹窗：点弹窗里的主确定按钮
    var mask = document.querySelector('.doc-mask.is-on');
    if (mask) {
      var btn = mask.querySelector('.btn.primary:not([disabled])');
      if (btn) {
        e.preventDefault();
        btn.click();
      }
      return;
    }
    // ② 主页面密码 / 凭证框：回车提交对应操作
    if (tag === 'INPUT' && PW_SUBMIT[t.id]) {
      var _btn = document.querySelector("[data-run=\"".concat(PW_SUBMIT[t.id], "\"]"));
      if (_btn && !_btn.disabled) {
        e.preventDefault();
        _btn.click();
      }
    }
  });

  /* ---------- 选择框 ---------- */
  // 文件夹和文件都用自带的浏览器：系统对话框在这台机器上要走 PowerShell，
  // 等两秒，还弹成英文的「选择文件」。这里一次 scandir 把子目录和文件一起列出来。
  var dirMask = $('#dir-mask'),
    dirList = $('#dir-list'),
    dirPath = $('#dir-path');
  var dirDrives = $('#dir-drives'),
    dirNote = $('#dir-note'),
    dirFind = $('#dir-find');
  var dirOkBtn = $('#dir-ok'),
    dirTitle = $('#dir-title');
  var dirCur = '',
    dirParent = '',
    dirTarget = null;
  var dirMode = 'folder',
    dirExt = '',
    dirDirs = [],
    dirFiles = [],
    dirTotal = 0;
  var dirResolve = null;
  var dirSel = new Set();
  function dirFoot() {
    if (dirMode === 'files') {
      dirOkBtn.textContent = dirSel.size ? "\u9009\u8FD9 ".concat(dirSel.size, " \u4E2A") : '选文件';
      dirNote.textContent = "".concat(dirDirs.length, " \u4E2A\u6587\u4EF6\u5939 \xB7 ").concat(dirTotal, " \u4E2A\u6587\u4EF6") + (dirTotal > dirFiles.length ? "\uFF08\u53EA\u5217\u4E86\u524D ".concat(dirFiles.length, " \u4E2A\uFF0C\u7528\u7B5B\u9009\u6846\u7F29\u5C0F\uFF09") : '') + (dirSel.size ? " \xB7 \u5DF2\u9009 ".concat(dirSel.size) : '');
    } else {
      dirOkBtn.textContent = '就选这个';
      dirNote.textContent = (dirCur ? "\u5F53\u524D ".concat(dirCur, " \xB7 ") : '') + "".concat(dirDirs.length, " \u4E2A\u6587\u4EF6\u5939") + (dirCur ? '' : '（点上面一个盘）');
    }
  }
  function dirPaint() {
    var kw = (dirFind && dirFind.value || '').trim().toLowerCase();
    dirList.innerHTML = '';
    var ds = dirDirs.filter(function (d) {
      return !kw || d.name.toLowerCase().includes(kw);
    });
    var fs = dirMode === 'files' ? dirFiles.filter(function (f) {
      return !kw || f.name.toLowerCase().includes(kw);
    }) : [];
    if (!ds.length && !fs.length) {
      var e = document.createElement('div');
      e.className = 'dir-empty';
      e.textContent = dirCur ? kw ? '没有匹配的' : '这里是空的' : '没有可用的盘';
      dirList.appendChild(e);
      return;
    }
    ds.forEach(function (it) {
      var row = document.createElement('div');
      row.className = 'dir-row';
      row.innerHTML = '<svg class="se-ico"><use href="#i-folder"/></svg>';
      var nm = document.createElement('span');
      nm.className = 'nm';
      nm.textContent = it.name;
      var go = document.createElement('span');
      go.className = 'go';
      go.textContent = '进入';
      row.append(nm, go);
      row.addEventListener('click', function () {
        return dirGo(it.path);
      });
      dirList.appendChild(row);
    });
    fs.forEach(function (it) {
      var row = document.createElement('div');
      row.className = 'dir-row' + (dirSel.has(it.path) ? ' is-sel' : '');
      row.innerHTML = '<svg class="se-ico"><use href="#i-file"/></svg>';
      var nm = document.createElement('span');
      nm.className = 'nm';
      nm.textContent = it.name;
      nm.title = it.path;
      var sz = document.createElement('span');
      sz.className = 'go';
      sz.textContent = size(it.size);
      row.append(nm, sz);
      row.addEventListener('click', function () {
        if (dirSel.has(it.path)) dirSel.delete(it.path);else dirSel.add(it.path);
        row.classList.toggle('is-sel', dirSel.has(it.path));
        dirFoot();
      });
      dirList.appendChild(row);
    });
  }
  function dirGo(_x8) {
    return _dirGo.apply(this, arguments);
  }
  function _dirGo() {
    _dirGo = _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee69(p) {
      var body, j, _t30;
      return _regenerator().w(function (_context70) {
        while (1) switch (_context70.p = _context70.n) {
          case 0:
            _context70.p = 0;
            body = {
              path: p || ''
            };
            if (dirMode === 'files') {
              body.files = 1;
              if (dirExt) body.ext = dirExt;
            }
            _context70.n = 1;
            return api('/api/ls', body);
          case 1:
            j = _context70.v;
            dirCur = j.path || '';
            dirParent = j.parent || '';
            dirPath.value = dirCur;
            dirDirs = j.dirs || [];
            dirFiles = j.files || [];
            dirTotal = j.file_total || dirFiles.length;
            if (!dirCur) dirDirs = (j.drives || []).map(function (d) {
              return {
                name: d,
                path: d
              };
            });
            dirDrives.innerHTML = '';
            (j.drives || []).forEach(function (d) {
              var b = document.createElement('button');
              b.textContent = d;
              b.classList.toggle('is-on', !!dirCur && dirCur.toUpperCase().startsWith(d.toUpperCase()));
              b.addEventListener('click', function () {
                return dirGo(d);
              });
              dirDrives.appendChild(b);
            });
            placesPaint('#dir-places', /*#__PURE__*/function () {
              var _ref66 = _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee68(pth) {
                var nm;
                return _regenerator().w(function (_context69) {
                  while (1) switch (_context69.n) {
                    case 0:
                      _context69.n = 1;
                      return dirGo(pth);
                    case 1:
                      nm = (PLACES.find(function (x) {
                        return x.path === pth;
                      }) || {}).name || pth;
                      dirNote.textContent = dirMode === 'folder' ? "\u5DF2\u8DF3\u5230\u300C".concat(nm, "\u300D\uFF0C\u70B9\u53F3\u4E0B\u89D2\u5C31\u9009\u8FD9\u4E2A") : "\u5DF2\u8DF3\u5230\u300C".concat(nm, "\u300D\uFF0C\u70B9\u6587\u4EF6\u6311");
                      $('#dir-places').querySelectorAll('button').forEach(function (x) {
                        return x.classList.toggle('is-on', x.title === pth);
                      });
                    case 2:
                      return _context69.a(2);
                  }
                }, _callee68);
              }));
              return function (_x18) {
                return _ref66.apply(this, arguments);
              };
            }());
            dirPaint();
            dirFoot();
            _context70.n = 3;
            break;
          case 2:
            _context70.p = 2;
            _t30 = _context70.v;
            dirNote.textContent = _t30.message;
            log('浏览目录：' + _t30.message, 'l-err');
          case 3:
            return _context70.a(2);
        }
      }, _callee69, null, [[0, 2]]);
    }));
    return _dirGo.apply(this, arguments);
  }
  function dirOpen(btn) {
    dirTarget = btn;
    dirMode = btn.dataset.pick === 'files' ? 'files' : 'folder';
    dirExt = btn.dataset.ext || '';
    dirSel.clear();
    if (dirFind) dirFind.value = '';
    if (dirTitle) dirTitle.textContent = dirMode === 'files' ? '选文件（点一下选中，再点取消）' : '选一个文件夹';
    var t = document.getElementById(btn.dataset.target);
    var start = (t && t.value || '').trim().split('\n')[0].trim();
    if (start && !/^[A-Za-z]:|^[\\/]|^\\\\/.test(start)) start = '';
    // 框里存的是上次挑的那个文件，从它所在的文件夹开始找，别再拿文件当目录
    if (start && /\.[a-z0-9]{1,6}$/i.test(start) && !/[/\\]$/.test(start)) {
      start = start.replace(/[/\\][^/\\]*$/, '');
    }
    if (!start) {
      try {
        start = localStorage.getItem('ftb.lastDir') || '';
      } catch (e) {}
    }
    dirMask.classList.add('is-on');
    dirGo(start);
  }

  // 代码里要"弹一下让用户挑"也走这里，不再叫系统框
  function dirPick(opts) {
    return new Promise(function (resolve) {
      dirResolve = resolve;
      dirTarget = null;
      dirMode = (opts && opts.mode) === 'files' ? 'files' : 'folder';
      dirExt = opts && opts.ext || '';
      dirSel.clear();
      if (dirFind) dirFind.value = '';
      if (dirTitle) dirTitle.textContent = dirMode === 'files' ? '选文件（点一下选中，再点取消）' : '选一个文件夹';
      dirMask.classList.add('is-on');
      dirGo(opts && opts.start || '');
    });
  }
  function dirClose(result) {
    dirMask.classList.remove('is-on');
    dirCur = '';
    dirParent = '';
    dirTarget = null;
    dirSel.clear();
    if (dirResolve) {
      var r = dirResolve;
      dirResolve = null;
      r(result || {
        paths: []
      });
    }
  }
  on('#dir-up', 'click', function () {
    return dirGo(dirParent || '');
  });
  on('#dir-cancel', 'click', dirClose);
  on('#dir-x', 'click', dirClose);
  on('#dir-mask', 'click', function (e) {
    if (e.target === dirMask) dirClose();
  });
  on('#dir-path', 'keydown', function (e) {
    if (e.key === 'Enter') dirGo(dirPath.value.trim());
  });
  if (dirFind) dirFind.addEventListener('input', function () {
    dirPaint();
    dirFoot();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && dirMask.classList.contains('is-on')) dirClose();
  });
  on('#dir-ok', 'click', function () {
    if (dirMode === 'files') {
      var picked = _toConsumableArray(dirSel);
      if (!picked.length) return log('点文件行选中，再点一次取消', 'l-err');
      var _t6 = dirTarget ? document.getElementById(dirTarget.dataset.target) : null;
      if (_t6) {
        if (_t6.tagName === 'INPUT') _t6.value = picked[0];else {
          var has = _t6.value.trim();
          _t6.value = has ? has + '\n' + picked.join('\n') : picked.join('\n');
        }
        _t6.dispatchEvent(new Event('input', {
          bubbles: true
        }));
        _t6.dispatchEvent(new Event('change', {
          bubbles: true
        }));
      }
      try {
        localStorage.setItem('ftb.lastDir', dirCur);
      } catch (e) {}
      if (!_t6) log("\u5DF2\u52A0\u5165 ".concat(picked.length, " \u4E2A\u6587\u4EF6"), 'l-ok');
      var sizes = picked.map(function (p) {
        return (dirFiles.find(function (f) {
          return f.path === p;
        }) || {}).size || 0;
      });
      dirClose({
        paths: picked,
        sizes: sizes
      });
      return;
    }
    var v = dirCur || (dirPath.value || '').trim();
    if (!v) return log('先挑一个文件夹', 'l-err');
    var t = dirTarget ? document.getElementById(dirTarget.dataset.target) : null;
    var selfBox = $('#rn-self');
    if (t && t.id === 'rn-folder' && selfBox && selfBox.checked) {
      var ta = $('#rn-files');
      if (ta) {
        var have = ta.value.split('\n').map(function (x) {
          return x.trim();
        }).filter(Boolean);
        if (!have.includes(v)) have.push(v);
        ta.value = have.join('\n');
        ta.dispatchEvent(new Event('change', {
          bubbles: true
        }));
        log("\u5DF2\u52A0\u5165\u6587\u4EF6\u5939\uFF1A".concat(v.split(/[/\\]/).pop()), 'l-ok');
      }
      try {
        localStorage.setItem('ftb.lastDir', v);
      } catch (e) {}
      dirClose({
        paths: [v]
      });
      return;
    }
    if (t) {
      t.value = v;
      t.dispatchEvent(new Event('input', {
        bubbles: true
      }));
      t.dispatchEvent(new Event('change', {
        bubbles: true
      }));
    }
    try {
      localStorage.setItem('ftb.lastDir', v);
    } catch (e) {}
    dirClose({
      paths: [v]
    });
  });

  /* 输入框里的 ×：有内容才出现，点一下清空 */
  function xSync(id) {
    var el = document.getElementById(id);
    if (!el) return;
    var btn = document.querySelector(".x-clear[data-clear=\"".concat(id, "\"]"));
    if (btn) btn.hidden = !el.value.trim();
  }
  $$('.x-clear').forEach(function (b) {
    var el = document.getElementById(b.dataset.clear);
    if (!el) return;
    b.addEventListener('click', function () {
      el.value = '';
      el.dispatchEvent(new Event('input', {
        bubbles: true
      }));
      el.dispatchEvent(new Event('change', {
        bubbles: true
      }));
      xSync(b.dataset.clear);
      el.focus();
    });
    el.addEventListener('input', function () {
      return xSync(b.dataset.clear);
    });
    el.addEventListener('change', function () {
      return xSync(b.dataset.clear);
    });
    xSync(b.dataset.clear);
  });
  $$('[data-pick]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      return dirOpen(btn);
    });
  });

  /* 全站的框都带一个 ×：有字才冒出来，点一下清空。
     已经手写了 .x-clear 的（填表那两个）跳过，别叠两层。 */
  function xWrapAll() {
    var sel = 'input[type=text], input[type=number], input:not([type]), textarea';
    $$(sel).forEach(function (inp) {
      if (inp.dataset.xw) return;
      if (inp.closest('.inp-wrap')) {
        inp.dataset.xw = '1';
        return;
      }
      if (inp.disabled || inp.readOnly || inp.hidden) return; // 藏着的别包，包了会白占一块宽度
      var wrap = document.createElement('span');
      wrap.className = 'inp-wrap' + (inp.tagName === 'TEXTAREA' ? ' is-ta' : '');
      inp.parentNode.insertBefore(wrap, inp);
      wrap.appendChild(inp);
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'x-clear';
      b.textContent = '×';
      b.title = '清空';
      b.hidden = !inp.value;
      b.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        inp.value = '';
        inp.dispatchEvent(new Event('input', {
          bubbles: true
        }));
        inp.dispatchEvent(new Event('change', {
          bubbles: true
        }));
        b.hidden = true;
        inp.focus();
      });
      wrap.appendChild(b);
      inp.dataset.xw = '1';
      inp.addEventListener('input', function () {
        b.hidden = !inp.value;
      });
      inp.addEventListener('change', function () {
        b.hidden = !inp.value;
      });
    });
  }
  xWrapAll();

  /* 代码里直接赋值不会触发 input，隔一会儿对一遍显隐，几十个节点不心疼 */
  setInterval(function () {
    $$('[data-xw]').forEach(function (inp) {
      var b = inp.parentNode && inp.parentNode.querySelector('.x-clear');
      if (b) b.hidden = !inp.value || inp.disabled;
    });
  }, 700);

  /* 桌面 / 文档 / 下载：两个地方都用，取一次就够 */
  var PLACES = null;
  function placesGet() {
    return _placesGet.apply(this, arguments);
  }
  function _placesGet() {
    _placesGet = _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee70() {
      var _t31, _t32;
      return _regenerator().w(function (_context71) {
        while (1) switch (_context71.p = _context71.n) {
          case 0:
            if (!PLACES) {
              _context71.n = 1;
              break;
            }
            return _context71.a(2, PLACES);
          case 1:
            _context71.p = 1;
            _context71.n = 2;
            return api('/api/places');
          case 2:
            _t31 = _context71.v.places;
            if (_t31) {
              _context71.n = 3;
              break;
            }
            _t31 = [];
          case 3:
            PLACES = _t31;
            _context71.n = 5;
            break;
          case 4:
            _context71.p = 4;
            _t32 = _context71.v;
            PLACES = [];
          case 5:
            return _context71.a(2, PLACES);
        }
      }, _callee70, null, [[1, 4]]);
    }));
    return _placesGet.apply(this, arguments);
  }
  function placesPaint(_x9, _x0) {
    return _placesPaint.apply(this, arguments);
  }
  function _placesPaint() {
    _placesPaint = _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee71(box, onPick) {
      var el, list;
      return _regenerator().w(function (_context72) {
        while (1) switch (_context72.n) {
          case 0:
            el = typeof box === 'string' ? $(box) : box;
            if (el) {
              _context72.n = 1;
              break;
            }
            return _context72.a(2);
          case 1:
            _context72.n = 2;
            return placesGet();
          case 2:
            list = _context72.v;
            el.innerHTML = '';
            list.forEach(function (p) {
              var b = document.createElement('button');
              b.textContent = p.name;
              b.title = p.path;
              b.addEventListener('click', function () {
                return onPick(p.path);
              });
              el.appendChild(b);
            });
            if (!list.length) el.hidden = true;
          case 3:
            return _context72.a(2);
        }
      }, _callee71);
    }));
    return _placesPaint.apply(this, arguments);
  }
  /* ---------- 设置 ---------- */
  var ST_KEY = 'ftb.settings';
  var ST = {
    theme: 'light',
    accent: '#12a594',
    dark: '#0e8b7d',
    out: ''
  };
  function stLoad() {
    try {
      Object.assign(ST, JSON.parse(localStorage.getItem(ST_KEY) || '{}'));
    } catch (e) {}
  }
  function stSave() {
    try {
      localStorage.setItem(ST_KEY, JSON.stringify(ST));
    } catch (e) {}
  }
  function stRgb(h) {
    var t = String(h || '#12a594').replace('#', '');
    return [parseInt(t.slice(0, 2), 16) || 0, parseInt(t.slice(2, 4), 16) || 0, parseInt(t.slice(4, 6), 16) || 0];
  }
  function stApply() {
    var dark = ST.theme === 'dark';
    document.body.classList.toggle('dark', dark);
    var root = document.documentElement.style;
    var _stRgb = stRgb(ST.accent),
      _stRgb2 = _slicedToArray(_stRgb, 3),
      r = _stRgb2[0],
      g = _stRgb2[1],
      b = _stRgb2[2];
    root.setProperty('--brand', ST.accent);
    root.setProperty('--brand-2', ST.dark || ST.accent);
    root.setProperty('--brand-rgb', "".concat(r, ",").concat(g, ",").concat(b));
    // 暗色下要一个提亮版，否则在深底上看不清
    var lt = [0, 1, 2].map(function (i) {
      return Math.round([r, g, b][i] * .45 + 255 * .55);
    });
    root.setProperty('--brand-lt', "rgb(".concat(lt[0], ",").concat(lt[1], ",").concat(lt[2], ")"));
    root.setProperty('--brand-bg', "rgba(".concat(r, ",").concat(g, ",").concat(b, ",").concat(dark ? .18 : .10, ")"));
    root.setProperty('--card', dark ? '#1a2430' : '#ffffff');
  }
  function stSync() {
    $$('#st-theme .seg-btn').forEach(function (b) {
      return b.classList.toggle('is-on', b.dataset.theme === ST.theme);
    });
    $$('#st-accent .sw').forEach(function (b) {
      return b.classList.toggle('is-on', b.dataset.color === ST.accent);
    });
    var out = $('#st-out');
    if (out && !out.value) out.value = ST.out || '';
  }
  // 记住哪些框里的路径是我们自动填进去的：设置改了（包括清空），
  // 只要框里还是我们填的那个值，就跟着改；用户手改过的不动。
  var outPainted = {};
  var OUT_FIELDS = ['#cv-out', '#sp-out', '#ws-out', '#xs-out', '#vo-out'];
  function stFillOut() {
    OUT_FIELDS.forEach(function (sel) {
      var el = $(sel);
      if (!el) return;
      var cur = el.value.trim();
      var auto = outPainted[sel];
      if (!cur || cur === auto) {
        var next = ST.out || '';
        if (cur === next) return;
        el.value = next;
        outPainted[sel] = next;
        el.dispatchEvent(new Event('input', {
          bubbles: true
        }));
      }
    });
  }
  var plugOn = {}; // key → 是否已装，图片页的格式选项要按它来放
  function stPlugins() {
    return _stPlugins.apply(this, arguments);
  }
  function _stPlugins() {
    _stPlugins = _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee72() {
      var box, j, items, canMg, mgGroup, imSel, live, miss, row, sum, det, sm, _t33;
      return _regenerator().w(function (_context73) {
        while (1) switch (_context73.p = _context73.n) {
          case 0:
            box = $('#st-plugins');
            if (box) {
              _context73.n = 1;
              break;
            }
            return _context73.a(2);
          case 1:
            box.textContent = '正在检测…';
            _context73.p = 2;
            _context73.n = 3;
            return api('/api/caps');
          case 3:
            j = _context73.v;
            items = j.plugins && j.plugins.items || [];
            box.innerHTML = '';
            plugOn = {};
            items.forEach(function (it) {
              plugOn[it.key] = !!it.on;
            });
            canMg = !!plugOn.magick;
            mgGroup = $('#im-to .mg-only');
            if (mgGroup) {
              // 没装 ImageMagick 时整组隐藏（WEBP/PSD 等 Windows 内置 GDI+ 不支持），
              // 不能只灰着让用户选了才报错；若当前选中的正是扩展格式，回退到 JPG。
              mgGroup.disabled = !canMg;
              mgGroup.hidden = !canMg;
              if (!canMg) {
                imSel = $('#im-to');
                if (imSel && mgGroup.querySelector('option[value="' + imSel.value + '"]')) {
                  imSel.value = 'jpg';
                }
              }
            }
            live = items.filter(function (i) {
              return i.on;
            });
            miss = items.filter(function (i) {
              return !i.on;
            });
            if (items.length) {
              _context73.n = 4;
              break;
            }
            box.textContent = '这台机器没认出能借用的软件，内置的照样能用。';
            return _context73.a(2);
          case 4:
            row = function row(it) {
              var d = document.createElement('div');
              d.className = 'plug' + (it.on ? ' on' : '');
              var dot = document.createElement('span');
              dot.className = 'dot';
              var nm = document.createElement('span');
              nm.className = 'nm';
              nm.textContent = it.name;
              var v = document.createElement('span');
              v.className = 'v';
              v.textContent = it.on ? '已在用' : '没装';
              var tabs = document.createElement('span');
              tabs.className = 'tabs';
              tabs.textContent = '用在：' + (it.tabs || '');
              var g2 = document.createElement('span');
              g2.className = 'gain';
              g2.textContent = it.gain || '';
              d.append(dot, nm, v, tabs, g2);
              if (it.on && it.where && /[\\/]/.test(it.where)) {
                var w = document.createElement('span');
                w.className = 'path';
                w.textContent = it.where;
                d.appendChild(w);
              }
              return d;
            };
            sum = document.createElement('p');
            sum.className = 'plug-sum';
            sum.textContent = live.length ? "\u8BA4\u5230 ".concat(live.length, " \u4E2A\uFF0C\u5DF2\u7ECF\u5728\u4E0B\u9762\u8FD9\u4E9B\u529F\u80FD\u91CC\u9876\u4E0A\u4E86 \u2014\u2014 \u4E0D\u7528\u53E6\u5916\u6253\u5F00\u5B83\u4EEC\uFF0C\u4E5F\u4E0D\u7528\u5728\u8FD9\u91CC\u70B9\u5F00\u5173\u3002") : '一个都没装，内置引擎照样能用；下面几个装了会自动接管对应功能。';
            box.appendChild(sum);
            live.forEach(function (it) {
              return box.appendChild(row(it));
            });
            if (miss.length) {
              det = document.createElement('details');
              det.className = 'plug-more';
              sm = document.createElement('summary');
              sm.textContent = "\u8FD8\u5DEE ".concat(miss.length, " \u4E2A\u80FD\u529B\uFF0C\u88C5\u4E86\u81EA\u52A8\u751F\u6548\uFF08\u70B9\u5F00\u770B\u80FD\u591A\u5E72\u4EC0\u4E48\uFF09");
              det.appendChild(sm);
              miss.forEach(function (it) {
                return det.appendChild(row(it));
              });
              box.appendChild(det);
            }
            _context73.n = 6;
            break;
          case 5:
            _context73.p = 5;
            _t33 = _context73.v;
            box.textContent = '检测不了：' + _t33.message;
          case 6:
            return _context73.a(2);
        }
      }, _callee72, null, [[2, 5]]);
    }));
    return _stPlugins.apply(this, arguments);
  }
  stLoad();
  stApply();
  stSync();
  $$('#st-theme .seg-btn').forEach(function (b) {
    return b.addEventListener('click', function () {
      ST.theme = b.dataset.theme;
      stSave();
      stApply();
      stSync();
    });
  });
  $$('#st-accent .sw').forEach(function (b) {
    return b.addEventListener('click', function () {
      ST.accent = b.dataset.color;
      ST.dark = b.dataset.dark;
      stSave();
      stApply();
      stSync();
    });
  });
  on('#st-out', 'input', function () {
    ST.out = ($('#st-out').value || '').trim();
    stSave();
    stFillOut(); // 这边清空/改了，功能页里预填的旧路径跟着走
  });
  // 磁盘速度：只列盘符，点一下就定那块盘
  function dsDrives() {
    return _dsDrives.apply(this, arguments);
  }
  function _dsDrives() {
    _dsDrives = _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee73() {
      var box, list, busy, _t34, _t35;
      return _regenerator().w(function (_context74) {
        while (1) switch (_context74.p = _context74.n) {
          case 0:
            box = $('#ds-drives');
            if (box) {
              _context74.n = 1;
              break;
            }
            return _context74.a(2);
          case 1:
            list = [];
            _context74.p = 2;
            _context74.n = 3;
            return api('/api/ls', {
              path: ''
            });
          case 3:
            _t34 = _context74.v.drives;
            if (_t34) {
              _context74.n = 4;
              break;
            }
            _t34 = [];
          case 4:
            list = _t34;
            _context74.n = 6;
            break;
          case 5:
            _context74.p = 5;
            _t35 = _context74.v;
          case 6:
            box.innerHTML = '';
            busy = false;
            list.forEach(function (d) {
              var b = document.createElement('button');
              b.textContent = d;
              b.className = '';
              // 点一下就是这块盘：不用先选、再点开始
              b.addEventListener('click', function () {
                if (busy) return;
                busy = true;
                box.querySelectorAll('button').forEach(function (x) {
                  return x.classList.remove('is-on');
                });
                b.classList.add('is-on');
                var inp = $('#sy-path');
                if (inp) {
                  inp.value = d;
                  inp.dispatchEvent(new Event('input', {
                    bubbles: true
                  }));
                }
                var go2 = $('#ds-run');
                if (go2) {
                  go2.click();
                  setTimeout(function () {
                    busy = false;
                  }, 800);
                } else busy = false;
              });
              box.appendChild(b);
            });
          case 7:
            return _context74.a(2);
        }
      }, _callee73, null, [[2, 5]]);
    }));
    return _dsDrives.apply(this, arguments);
  }
  dsDrives();
  placesPaint('#st-places', function (pth) {
    var el = $('#st-out');
    if (!el) return;
    el.value = pth;
    el.dispatchEvent(new Event('input', {
      bubbles: true
    }));
  });
  on('#st-plug-refresh', 'click', stPlugins);
  stPlugins();

  /* ---------- 体积 ---------- */

  function size(n) {
    if (!n) return '';
    var u = ['B', 'KB', 'MB', 'GB', 'TB'];
    var i = 0,
      v = n;
    while (v >= 1024 && i < u.length - 1) {
      v /= 1024;
      i++;
    }
    return "".concat(v < 10 && i > 0 ? v.toFixed(1) : Math.round(v), " ").concat(u[i]);
  }

  /* ---------- 合并文档：放进来自己认格式 ---------- */

  var KIND_BY_EXT = {
    docx: 'word',
    doc: 'word',
    xlsx: 'xlsx',
    xls: 'xlsx',
    pdf: 'pdf'
  };
  var KIND_NAME = {
    word: 'Word',
    xlsx: 'Excel',
    pdf: 'PDF'
  };
  var mfiles = [];
  var mgList = $('#mg-list');
  var mgEmpty = $('#mg-empty');
  var mgCount = $('#mg-count');
  var mgKind = $('#mg-kind');
  var extOf = function extOf(p) {
    return (p.split('.').pop() || '').toLowerCase();
  };
  function detectKind() {
    var kinds = new Set(mfiles.map(function (f) {
      return KIND_BY_EXT[extOf(f.path)];
    }).filter(Boolean));
    if (kinds.size === 0) return null;
    if (kinds.size === 1) return _toConsumableArray(kinds)[0];
    return 'mixed';
  }
  function renderMerge() {
    if (!mgList) return;
    if (mgEmpty) mgEmpty.hidden = mfiles.length > 0;
    if (mgCount) mgCount.textContent = mfiles.length;
    var k = detectKind();
    if (mgKind) {
      if (!mfiles.length) {
        mgKind.hidden = true; // 空态下面已有提示，不再重复挂一句
      } else if (k === 'mixed') {
        mgKind.hidden = false;
        var tally = {};
        mfiles.forEach(function (f) {
          var t = KIND_BY_EXT[extOf(f.path)] || '?';
          tally[t] = (tally[t] || 0) + 1;
        });
        mgKind.textContent = '格式混了：' + Object.entries(tally).map(function (_ref6) {
          var _ref7 = _slicedToArray(_ref6, 2),
            t = _ref7[0],
            n = _ref7[1];
          return "".concat(KIND_NAME[t] || t, " ").concat(n);
        }).join(' / ');
        mgKind.className = 'kindtag bad';
      } else {
        mgKind.hidden = false;
        mgKind.textContent = "".concat(KIND_NAME[k], " \xD7 ").concat(mfiles.length);
        mgKind.className = 'kindtag ok';
      }
    }
    mgList.innerHTML = '';
    mfiles.forEach(function (f, i) {
      var li = document.createElement('li');
      li.dataset.i = i;
      var grip = document.createElement('span');
      grip.className = 'grip';
      grip.textContent = '⋮⋮';
      grip.title = '按住拖，换这一条的先后';

      // 文件多的时候不用拖，直接敲数字挪位置
      var idx = document.createElement('input');
      idx.type = 'number';
      idx.className = 'idx';
      idx.min = 1;
      idx.max = mfiles.length;
      idx.value = i + 1;
      idx.title = '输入数字，直接挪到第几位';
      idx.onclick = function (e) {
        e.stopPropagation();
        idx.select();
      };
      idx.onchange = function () {
        if (!idx.isConnected) return; // 列表已经重画过，这次是余波，不理
        var to = Math.max(1, Math.min(mfiles.length, Number(idx.value) || 1)) - 1;
        if (to === i) {
          idx.value = i + 1;
          return;
        }
        var _mfiles$splice = mfiles.splice(i, 1),
          _mfiles$splice2 = _slicedToArray(_mfiles$splice, 1),
          moved = _mfiles$splice2[0];
        mfiles.splice(to, 0, moved);
        renderMerge();
      };
      var fn = document.createElement('span');
      fn.className = 'fn';
      fn.textContent = f.path.split(/[\\/]/).pop();
      fn.title = f.path;
      var fs = document.createElement('span');
      fs.className = 'fs';
      fs.textContent = size(f.size);
      var rm = document.createElement('button');
      rm.className = 'rm';
      rm.innerHTML = '<svg><use href="#i-x"/></svg>';
      rm.onclick = function () {
        mfiles.splice(i, 1);
        renderMerge();
      };
      li.append(grip, idx, fn, fs, rm);
      mgList.appendChild(li);
    });
  }

  /* 拖拽调顺序：走指针事件，WebView2 里也稳 */
  pointerSort(mgList, {
    handle: '.grip',
    arr: function arr() {
      return mfiles;
    },
    after: function after() {
      return renderMerge();
    }
  });
  on('#mg-add', 'click', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee4() {
    var j, paths, sizes, bad, _t7;
    return _regenerator().w(function (_context4) {
      while (1) switch (_context4.p = _context4.n) {
        case 0:
          _context4.p = 0;
          _context4.n = 1;
          return dirPick({
            mode: 'files',
            ext: 'docx,doc,xlsx,xls,pdf'
          });
        case 1:
          j = _context4.v;
          paths = j.paths || [];
          sizes = j.sizes || [];
          bad = 0;
          paths.forEach(function (p, i) {
            if (!KIND_BY_EXT[extOf(p)]) {
              bad++;
              return;
            }
            if (mfiles.some(function (f) {
              return f.path === p;
            })) return;
            mfiles.push({
              path: p,
              size: sizes[i] || 0
            });
          });
          if (bad) log("\u8DF3\u8FC7 ".concat(bad, " \u4E2A\u4E0D\u662F Word/Excel/PDF \u7684\u6587\u4EF6"), 'l-dim');
          renderMerge();
          _context4.n = 3;
          break;
        case 2:
          _context4.p = 2;
          _t7 = _context4.v;
          log('加不进来：' + _t7.message, 'l-err');
        case 3:
          return _context4.a(2);
      }
    }, _callee4, null, [[0, 2]]);
  })));
  on('#mg-clear', 'click', function () {
    mfiles = [];
    renderMerge();
  });
  on('[data-run="merge"]', 'click', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee6() {
    var k;
    return _regenerator().w(function (_context6) {
      while (1) switch (_context6.n) {
        case 0:
          k = detectKind();
          if (!(mfiles.length < 2)) {
            _context6.n = 1;
            break;
          }
          return _context6.a(2, log('至少要 2 个文件才能合', 'l-err'));
        case 1:
          if (!(k === 'mixed' || !k)) {
            _context6.n = 2;
            break;
          }
          return _context6.a(2, log('现在混着好几种格式，同样格式的放一起才能合', 'l-err'));
        case 2:
          _context6.n = 3;
          return run('合并', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee5() {
            var out, j;
            return _regenerator().w(function (_context5) {
              while (1) switch (_context5.n) {
                case 0:
                  // 输出框留空：后端默认放到第一个源文件旁边、沿用源名（xxx_合并）。
                  // 只有用户显式选/填了路径才传；若填的是文件夹，后端会在里面自动命名。
                  out = $('#mg-out') && $('#mg-out').value.trim() || '';
                  _context5.n = 1;
                  return api('/api/merge', {
                    kind: k,
                    files: mfiles.map(function (f) {
                      return f.path;
                    }),
                    out: out || null
                  });
                case 1:
                  j = _context5.v;
                  return _context5.a(2, j.log);
              }
            }, _callee5);
          })));
        case 3:
          return _context6.a(2);
      }
    }, _callee6);
  })));
  renderMerge();

  /* ---------- 文件对比 ---------- */

  on('[data-run="compare"]', 'click', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee8() {
    var a, b, style;
    return _regenerator().w(function (_context8) {
      while (1) switch (_context8.n) {
        case 0:
          a = $('#cp-a') && $('#cp-a').value.trim() || '';
          b = $('#cp-b') && $('#cp-b').value.trim() || '';
          if (!(!a || !b)) {
            _context8.n = 1;
            break;
          }
          return _context8.a(2, log('左右两个文件都填上才能比', 'l-err'));
        case 1:
          style = $('#cp-style') && $('#cp-style').value || 'mark';
          _context8.n = 2;
          return run('对比', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee7() {
            var j;
            return _regenerator().w(function (_context7) {
              while (1) switch (_context7.n) {
                case 0:
                  _context7.n = 1;
                  return api('/api/compare', {
                    a: a,
                    b: b,
                    style: style
                  });
                case 1:
                  j = _context7.v;
                  if (!j.fallback) {
                    _context7.n = 2;
                    break;
                  }
                  return _context7.a(2, "\u6807\u6CE8\u7248\u505A\u4E0D\u4E86\uFF1A".concat(j.fallback, "\n\u5DF2\u6539\u51FA\u5DEE\u5F02\u6E05\u5355").concat(j.report ? '：' + j.report : ''));
                case 2:
                  if (!j.marked) {
                    _context7.n = 3;
                    break;
                  }
                  return _context7.a(2, "\u6807\u6CE8\u7248\uFF1A".concat(j.marked));
                case 3:
                  return _context7.a(2, j.report ? "\u62A5\u544A\u5DF2\u751F\u6210\uFF1A".concat(j.report) : '对比完成');
              }
            }, _callee7);
          })));
        case 2:
          return _context8.a(2);
      }
    }, _callee8);
  })));

  /* ---------- 文件夹扫描 ---------- */

  var scanReport = ''; // var：go() 在文件更早的位置也会调到 resetScan()
  var scanBusy = false;
  var scanSrc = ''; // 这份结果是对哪个路径扫出来的

  function resetScan() {
    if (scanBusy) return; // 正在扫就别清，扫完自己会画上去
    scanReport = '';
    scanSrc = '';
    var out = $('#scan-out');
    if (out) out.hidden = true;
    var hold = $('#scan-hold');
    if (hold) hold.hidden = false;
    var st = $('#scan-stats');
    if (st) st.innerHTML = '';
    var tx = $('#scan-text');
    if (tx) tx.textContent = '';
    var ob = $('#scan-open');
    if (ob) ob.disabled = true;
  }

  /* 路径那一格被叉掉、或者改成了别的路径，上次扫出来的东西就不作数 */
  (function watchScanPath() {
    var el = $('#scan-path');
    if (!el) return;
    var onChange = function onChange() {
      if (scanBusy) return;
      var v = el.value.trim();
      if (!v || scanSrc && v !== scanSrc) resetScan();
    };
    el.addEventListener('input', onChange);
    el.addEventListener('change', onChange);
  })();
  on('[data-run="scan"]', 'click', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee0() {
    var path;
    return _regenerator().w(function (_context0) {
      while (1) switch (_context0.n) {
        case 0:
          path = $('#scan-path') && $('#scan-path').value.trim() || '';
          if (path) {
            _context0.n = 1;
            break;
          }
          return _context0.a(2, log('先选一个文件夹', 'l-err'));
        case 1:
          scanBusy = true;
          _context0.n = 2;
          return run('扫描', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee9() {
            var j, ob;
            return _regenerator().w(function (_context9) {
              while (1) switch (_context9.n) {
                case 0:
                  _context9.n = 1;
                  return api('/api/scan', {
                    path: path
                  });
                case 1:
                  j = _context9.v;
                  scanSrc = path;
                  if ($('#scan-out')) $('#scan-out').hidden = false;
                  if ($('#scan-hold')) $('#scan-hold').hidden = true;
                  if ($('#scan-text')) $('#scan-text').textContent = j.log || '（没有输出）';
                  renderScanStats(j.log || '');
                  scanReport = j.report || '';
                  ob = $('#scan-open');
                  if (ob) ob.disabled = !scanReport;
                  return _context9.a(2, j.report ? "\u62A5\u544A\u5DF2\u751F\u6210\uFF1A".concat(j.report) : '扫描完成');
              }
            }, _callee9);
          }))).finally(function () {
            scanBusy = false;
          });
        case 2:
          return _context0.a(2);
      }
    }, _callee0);
  })));
  function scanStats(text) {
    var out = [];
    var m = text.match(/文件\s*(\d+)\s*个[，,]\s*共\s*([\d.]+\s*\w+)/);
    if (m) {
      out.push(['文件数', m[1], '个']);
      out.push(['总大小', m[2].replace(/\s+/, ' ')]);
    }
    if (m = text.match(/子文件夹\s*(\d+)\s*个/)) out.push(['子文件夹', m[1], '个']);
    if (m = text.match(/空文件夹\s*(\d+)\s*个/)) out.push(['空文件夹', m[1], '个', m[1] !== '0']);
    // 类型统计只认「（根目录）」下面那几行，子文件夹的分类会重复算进来
    var types = [];
    var inRoot = false;
    var _iterator = _createForOfIteratorHelper(text.split('\n')),
      _step;
    try {
      var _loop = function _loop() {
          var line = _step.value;
          if (/[（(]根目录[)）]/.test(line)) {
            inRoot = true;
            return 0; // continue
          }
          if (!inRoot) return 0; // continue
          var t = line.match(/^\s{2,}(\S+)\s+(\d+)\s*(张|件|个|份)/);
          if (!t) {
            if (line.trim() && !/^\s{2,}/.test(line)) inRoot = false;
            return 0; // continue
          }
          if (/^(文件|子文件夹|空文件夹)$/.test(t[1])) return 0; // continue
          if (types.some(function (x) {
            return x[0] === t[1];
          })) return 0; // continue
          types.push([t[1], t[2], t[3]]);
          if (types.length >= 4) return 1; // break
        },
        _ret;
      for (_iterator.s(); !(_step = _iterator.n()).done;) {
        _ret = _loop();
        if (_ret === 0) continue;
        if (_ret === 1) break;
      }
    } catch (err) {
      _iterator.e(err);
    } finally {
      _iterator.f();
    }
    return out.concat(types);
  }
  function renderScanStats(text) {
    var box = $('#scan-stats');
    if (!box) return;
    box.innerHTML = '';
    var _iterator2 = _createForOfIteratorHelper(scanStats(text)),
      _step2;
    try {
      for (_iterator2.s(); !(_step2 = _iterator2.n()).done;) {
        var _step2$value = _slicedToArray(_step2.value, 4),
          k = _step2$value[0],
          v = _step2$value[1],
          unit = _step2$value[2],
          hot = _step2$value[3];
        var d = document.createElement('div');
        d.className = 'stat' + (hot ? ' hot' : '');
        d.innerHTML = '<div class="k"></div><div class="v"></div>';
        d.children[0].textContent = k;
        d.children[1].textContent = v;
        if (unit) {
          var s = document.createElement('small');
          s.textContent = unit;
          d.children[1].appendChild(s);
        }
        box.appendChild(d);
      }
    } catch (err) {
      _iterator2.e(err);
    } finally {
      _iterator2.f();
    }
  }
  on('#scan-open', 'click', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee1() {
    var _t8;
    return _regenerator().w(function (_context1) {
      while (1) switch (_context1.p = _context1.n) {
        case 0:
          if (scanReport) {
            _context1.n = 1;
            break;
          }
          return _context1.a(2, log('还没有报告，先扫一次', 'l-err'));
        case 1:
          _context1.p = 1;
          _context1.n = 2;
          return api('/api/reveal', {
            path: scanReport
          });
        case 2:
          setState('已打开', 'ok');
          _context1.n = 4;
          break;
        case 3:
          _context1.p = 3;
          _t8 = _context1.v;
          log('打不开：' + _t8.message, 'l-err');
        case 4:
          return _context1.a(2);
      }
    }, _callee1, null, [[1, 3]]);
  })));
  on('#scan-copy', 'click', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee10() {
    var t, _t9;
    return _regenerator().w(function (_context10) {
      while (1) switch (_context10.p = _context10.n) {
        case 0:
          t = $('#scan-text');
          if (t) {
            _context10.n = 1;
            break;
          }
          return _context10.a(2);
        case 1:
          _context10.p = 1;
          _context10.n = 2;
          return navigator.clipboard.writeText(t.textContent);
        case 2:
          setState('已复制', 'ok');
          _context10.n = 4;
          break;
        case 3:
          _context10.p = 3;
          _t9 = _context10.v;
          log('浏览器不让复制，手动选一下吧', 'l-err');
        case 4:
          return _context10.a(2);
      }
    }, _callee10, null, [[1, 3]]);
  })));

  /* ---------- 批量改名：规则用下拉，不让人手写 ---------- */

  var rnFolder = $('#rn-folder');
  var rnFiles = $('#rn-files');
  var rnPrefix = $('#rn-prefix');
  var rnTpl = $('#rn-tpl');
  var rnStart = $('#rn-start');
  var rnDigits = $('#rn-digits');
  var rnSeq = $('#rn-seq');
  var rnSort = $('#rn-sort');
  var rnList = $('#rn-list');
  var rnEmpty = $('#rn-empty');
  var rnCount = $('#rn-count');
  var rnWarn = $('#rn-warn');
  var rnGo = $('#rn-go');
  var rnAll = $('#rn-all');
  var rnXls = $('#rn-xls');
  var rnListNames = []; // 表格第一列读进来的名字

  var rnDirs = []; // 一次拖进来好几个文件夹时，全记在这
  var rnSelfTouched = false; // 用户自己点过「改文件夹名」就不再替他改
  var previewTimer = 0;
  var rnRows = []; // 每行：{path, old, new, edit, size, thumb, conflict, checked}
  var rnManual = []; // 拖过顺序：按拖完的先后记住绝对路径
  // 用户点 × 从这批里剔掉的路径。文件夹是整目录扫出来的，光删屏幕上的行
  // 没用，下次重扫又回来，所以得记住"这些不要"，重扫时按它过滤。
  var rnDropped = new Set(); // 预览里点 × 剔掉的条目，执行时不再算进去
  var rnTarget = ''; // 这份预览是按哪个文件夹扫出来的；同一个目标重填一遍不该让剔掉的复活
  var rnNote = ''; // 按名单改时，有多少对上了、多少没对上

  // 三种来路：手写的模板（序号能放到中间，像 第{n}卷）> 名字框 + 序号 > 原名 + 序号
  function currentTemplate() {
    var tpl = rnTpl && rnTpl.value.trim() || '';
    if (tpl) return tpl;
    var p = rnPrefix && rnPrefix.value.trim() || '';
    // 序号直接接在后面，不垫下划线：要分隔符自己写在名字里（第{n}卷 那种也行）
    return p ? p + '{n}' : '{name}{n}';
  }
  function byList() {
    return !!(rnXls && rnXls.value.trim());
  }
  function syncModeUi() {
    var list = byList();
    var seqRow = $('#rn-seq-row');
    var cellRow = $('#rn-cell-row');
    if (seqRow) seqRow.hidden = list; // 按表格改的时候，序号那几项不该还亮着
    var tplRow = $('#rn-tpl-row');
    if (tplRow) tplRow.hidden = list; // 名字都来自表格了，模板也没用
    if (cellRow) cellRow.hidden = !list;
  }
  function rnDirHint() {
    if (!rnFolder) return;
    var n = rnDirs.length;
    rnFolder.placeholder = n > 1 ? "\u5DF2\u9009 ".concat(n, " \u4E2A\u6587\u4EF6\u5939\uFF08\u8FD9\u91CC\u663E\u793A\u7B2C\u4E00\u4E2A\uFF09") : '要改名的文件夹';
    rnFolder.title = n > 1 ? rnDirs.join('\n') : '';
  }
  function rnPaths() {
    var raw = rnFiles && rnFiles.value || '';
    return raw.split('\n').map(function (x) {
      return x.trim();
    }).filter(Boolean);
  }
  function rnBody() {
    var manual = rnSort && rnSort.value === 'manual' && rnManual.length ? rnManual.slice() : null;
    return {
      folder: manual ? '' : rnFolder && rnFolder.value.trim() || '',
      folders: !manual && rnDirs.length > 1 ? rnDirs : [],
      paths: manual || rnPaths(),
      template: currentTemplate(),
      start: Number(rnStart && rnStart.value) || 1,
      digits: Number(rnDigits && rnDigits.value) || 2,
      seq: rnSeq && rnSeq.value || 'num',
      keep_ext: true,
      case: '',
      sort: manual ? 'manual' : rnSort && rnSort.value || 'name',
      set_ext: '',
      names: rnListNames.join('\n')
    };
  }

  // 拖动换顺序：立刻在界面上挪，同时把顺序记下来重算序号
  function moveRow(from, to) {
    if (from < 0 || from === to || from >= rnRows.length) return;
    var row = rnRows.splice(from, 1)[0];
    rnRows.splice(to > from ? to - 1 : to, 0, row);
    rnManual = rnRows.map(function (r) {
      return r.path;
    });
    if (rnSort) rnSort.value = 'manual';
    var ul = rnList;
    if (ul) {
      var lis = _toConsumableArray(ul.querySelectorAll('li'));
      ul.innerHTML = '';
      rnRows.forEach(function (_, i) {
        if (lis[i]) ul.appendChild(lis[i]);
      });
      _toConsumableArray(ul.querySelectorAll('li')).forEach(function (li, i) {
        li.dataset.i = String(i);
      });
    }
    invalidate(); // 序号要跟着新顺序重算
  }

  /* 改名预览：按住左边 ⋮⋮ 拖。指针事件实现，宿主抢不了 */
  pointerSort($('#rn-list'), {
    handle: '.grip',
    arr: function arr() {
      return rnRows;
    },
    after: function after() {
      rnManual = rnRows.map(function (r) {
        return r.path;
      });
      if (rnSort) rnSort.value = 'manual';
      var ul = $('#rn-list');
      if (ul) _toConsumableArray(ul.querySelectorAll('li')).forEach(function (li, i) {
        li.dataset.i = String(i);
      });
      invalidate();
    }
  });

  /* WebView2 里宿主的文件拖放会抢走 HTML5 的 draggable，draggable="true"
     常常变成摆设（拖了没反应）。所以列表内排序一律自己用鼠标事件算：
     按下 → 移动超过 5 像素才算开拖 → 经过谁就插到谁旁边 → 松手收尾。 */
  function pointerSort(ul, opts) {
    if (!ul || ul.dataset.psort === '1') return;
    ul.dataset.psort = '1';
    var handleSel = opts.handle || '';
    var getArr = opts.arr;
    var from = -1,
      startY = 0,
      active = false;
    var pick = function pick(el) {
      return el && el.closest ? el.closest('li') : null;
    };
    ul.addEventListener('mousedown', function (ev) {
      if (ev.button !== 0) return;
      var li = pick(ev.target);
      if (!li || li.parentElement !== ul) return;
      if (handleSel) {
        if (!ev.target.closest(handleSel)) return;
      } else if (ev.target.closest('input,textarea,select,button,a,.idx,.rm')) {
        return; // 输入框、删除键这些别当成拖动
      }
      from = _toConsumableArray(ul.children).indexOf(li);
      startY = ev.clientY;
      active = false;
      ev.preventDefault(); // 顺手别把文字选上
    });
    document.addEventListener('mousemove', function (ev) {
      if (from < 0) return;
      var li = ul.children[from];
      if (!li) {
        from = -1;
        return;
      }
      if (!active) {
        if (Math.abs(ev.clientY - startY) < 5) return;
        active = true;
        li.classList.add('dragging');
        ul.classList.add('psorting');
      }
      ev.preventDefault();
      var box = ul.getBoundingClientRect(); // 拖到边缘自动滚，文件多也拖得到头
      if (ev.clientY < box.top + 26) ul.scrollTop -= 14;else if (ev.clientY > box.bottom - 26) ul.scrollTop += 14;
      var over = pick(document.elementFromPoint(ev.clientX, ev.clientY));
      if (!over || over === li || over.parentElement !== ul) return;
      var r = over.getBoundingClientRect();
      var before = ev.clientY - r.top < r.height / 2;
      ul.insertBefore(li, before ? over : over.nextElementSibling);
      var to = _toConsumableArray(ul.children).indexOf(li);
      var arr = getArr();
      var _arr$splice = arr.splice(from, 1),
        _arr$splice2 = _slicedToArray(_arr$splice, 1),
        row = _arr$splice2[0];
      arr.splice(to, 0, row);
      from = to;
    });
    document.addEventListener('mouseup', function () {
      if (from < 0) return;
      var li = ul.children[from];
      var moved = active;
      from = -1;
      active = false;
      if (li) li.classList.remove('dragging');
      ul.classList.remove('psorting');
      if (moved && opts.after) opts.after();
    });
  }

  /* 老接口留着：数组跟着换，换完调 after 重画 */
  function sortableList(ul, _arr, after) {
    pointerSort(ul, {
      arr: function arr() {
        return _arr;
      },
      after: after
    });
  }
  function clearDropMarks() {
    if (!rnList) return;
    rnList.querySelectorAll('li').forEach(function (li) {
      return li.classList.remove('drop-before', 'drop-after');
    });
  }
  function invalidate() {
    clearTimeout(previewTimer);
    if (rnGo) rnGo.disabled = true;
    previewTimer = setTimeout(refreshPreview, 260);
  }
  function refreshPreview() {
    return _refreshPreview.apply(this, arguments);
  }
  function _refreshPreview() {
    _refreshPreview = _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee74() {
      var body, j, _t36;
      return _regenerator().w(function (_context75) {
        while (1) switch (_context75.p = _context75.n) {
          case 0:
            body = rnBody();
            if (!(!body.folder && !body.paths.length)) {
              _context75.n = 1;
              break;
            }
            rnRows = [];
            rnNote = '';
            paintNote();
            if (rnList) rnList.innerHTML = '';
            if (rnEmpty) rnEmpty.hidden = false;
            if (rnCount) rnCount.textContent = '—';
            if (rnWarn) rnWarn.textContent = '';
            if (rnGo) rnGo.disabled = true;
            return _context75.a(2);
          case 1:
            if (!(byList() && cellConflict())) {
              _context75.n = 2;
              break;
            }
            rnRows = [];
            rnNote = '';
            paintNote();
            if (rnList) rnList.innerHTML = '';
            if (rnEmpty) {
              rnEmpty.hidden = false;
              setEmptyTip('两格不在同一列：把「到哪结束」改成跟「从哪开始」同一个字母');
            }
            if (rnCount) rnCount.textContent = '—';
            if (rnWarn) rnWarn.textContent = '';
            if (rnGo) rnGo.disabled = true;
            return _context75.a(2);
          case 2:
            if (!(byList() && !body.names.trim())) {
              _context75.n = 3;
              break;
            }
            rnRows = [];
            rnNote = '';
            paintNote();
            if (rnList) rnList.innerHTML = '';
            if (rnEmpty) rnEmpty.hidden = false;
            if (rnCount) rnCount.textContent = '—';
            if (rnWarn) {
              rnWarn.textContent = '先选一个表格，再填从哪格到哪格';
              rnWarn.style.color = '';
            }
            if (rnGo) rnGo.disabled = true;
            return _context75.a(2);
          case 3:
            _context75.p = 3;
            _context75.n = 4;
            return api(byList() ? '/api/rename/bylist' : '/api/rename/preview', body);
          case 4:
            j = _context75.v;
            rnTarget = byList() ? '' : body.folder || '';
            rnNote = j.note || '';
            renderPreview(j);
            _context75.n = 6;
            break;
          case 5:
            _context75.p = 5;
            _t36 = _context75.v;
            rnRows = [];
            if (rnList) rnList.innerHTML = '';
            if (rnWarn) {
              rnWarn.textContent = /不在了/.test(_t36.message) ? '这几项已经不在了（可能刚改完名或被移走），重新拖一次就行' : _t36.message;
              rnWarn.style.color = 'var(--danger)';
            }
            if (rnGo) rnGo.disabled = true;
          case 6:
            return _context75.a(2);
        }
      }, _callee74, null, [[3, 5]]);
    }));
    return _refreshPreview.apply(this, arguments);
  }
  function paintNote() {
    var el = $('#rn-note');
    if (!el) return;
    var txt = byList() ? rnNote : '';
    el.hidden = !txt;
    el.textContent = txt;
  }
  function previewStats() {
    var picked = rnRows.filter(function (r) {
      return r.checked;
    });
    var ready = picked.filter(function (r) {
      return (r.edit || '').trim() && r.edit !== r.old;
    });
    var bad = picked.filter(function (r) {
      return r.bad;
    });
    if (rnCount) rnCount.textContent = rnRows.length ? "".concat(picked.length, "/").concat(rnRows.length) : '0';
    if (rnWarn) {
      if (bad.length) {
        rnWarn.textContent = "".concat(bad.length, " \u4E2A\u65B0\u540D\u5B57\u649E\u4E0A\u4E86");
        rnWarn.style.color = 'var(--danger)';
      } else {
        rnWarn.textContent = ready.length ? "\u8981\u6539 ".concat(ready.length, " \u4E2A") : '';
        rnWarn.style.color = '';
      }
    }
    if (rnGo) rnGo.disabled = ready.length === 0 || bad.length > 0 || byList() && cellConflict();
    paintNote();
  }
  function buildRow(r, i) {
    var li = document.createElement('li');
    li.dataset.i = i;
    var grip = document.createElement('span');
    grip.className = 'grip';
    grip.textContent = '⋮⋮';
    grip.title = '按住拖，换这一条的先后（序号会跟着变）';
    var ck = document.createElement('label');
    ck.className = 'ck';
    var box = document.createElement('input');
    box.type = 'checkbox';
    box.checked = r.checked !== false;
    box.onchange = function () {
      r.checked = box.checked;
      li.classList.toggle('off', !box.checked);
      if (rnAll) rnAll.checked = rnRows.every(function (x) {
        return x.checked;
      });
      previewStats();
    };
    ck.appendChild(box);
    var thumb = document.createElement('div');
    thumb.className = 'thumb ph';
    thumb.textContent = (r.old.split('.').pop() || '—').slice(0, 4).toUpperCase();
    if (r.thumb) {
      var img = document.createElement('img');
      img.className = 'thumb';
      img.loading = 'lazy';
      img.src = thumbUrl(r.path);
      img.onerror = function () {
        return img.replaceWith(thumb);
      };
      li.appendChild(img);
    } else {
      li.appendChild(thumb);
    }
    var o = document.createElement('div');
    o.className = 'nm old';
    o.textContent = r.old;
    o.title = r.old;
    var a = document.createElement('span');
    a.className = 'arrow';
    a.textContent = '→';
    var inp = document.createElement('input');
    inp.className = 'newname';
    inp.value = r.edit != null ? r.edit : r.new;
    inp.spellcheck = false;
    inp.title = '点这里直接改这一条的名字';
    var check = function check() {
      r.edit = inp.value.trim();
      var dup = rnRows.some(function (x) {
        return x !== r && x.checked && (x.edit || '').trim() === r.edit && r.edit;
      });
      r.bad = dup || !r.edit;
      inp.classList.toggle('bad', r.bad);
      previewStats();
    };
    inp.addEventListener('input', check);
    inp.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') {
        inp.blur();
        e.preventDefault();
      }
    });
    var m = document.createElement('span');
    m.className = 'meta';
    m.textContent = size(r.size);
    var del = document.createElement('button');
    del.type = 'button';
    del.className = 'row-del';
    del.textContent = '×';
    del.title = '把这一条从这批里去掉（不会删磁盘上的文件）';
    del.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      rnDropped.add(r.path);
      // 手动拖进来的文件：清单里那一行也得去掉，不然重新拉一次又冒出来
      var ta = $('#rn-files');
      if (ta && ta.value.trim()) {
        var keep = ta.value.split('\n').map(function (x) {
          return x.trim();
        }).filter(function (x) {
          return x && x !== r.path;
        });
        ta.value = keep.join('\n');
        try {
          ta.dispatchEvent(new Event('change', {
            bubbles: true
          }));
        } catch (err) {}
      }
      var k = rnRows.indexOf(r);
      if (k >= 0) rnRows.splice(k, 1);
      drawRows();
      invalidate(); // 让后端也按新的批次重算一遍名字
    });
    li.append(grip, ck, o, a, inp, m, del);
    li.title = '按住左边的 ⋮⋮ 拖动换顺序；右边的 × 是把这条去掉';
    return li;
  }
  function setEmptyTip(s) {
    var el = $('#rn-empty');
    if (!el) return;
    var p = el.querySelector('p');
    if (p) p.textContent = s;else el.textContent = s;
  }
  function renderPreview(j) {
    var rows = (j.rows || []).filter(function (r) {
      return !rnDropped.has(r.path);
    });
    // 同一个文件之前被手改过名字的，重新拉取时沿用改后的，别一把冲回自动生成的。
    // 删掉一行会让后面的序号重排，这时最需要保住这些手改的名字。
    var prev = new Map(rnRows.map(function (r) {
      return [r.path, r];
    }));
    rnRows = rows.map(function (r) {
      var was = prev.get(r.path);
      return {
        path: r.path,
        old: r.old,
        new: r.new,
        edit: was && was.edit ? was.edit : r.new,
        size: r.size,
        thumb: r.thumb,
        checked: was ? was.checked !== false : true,
        bad: false
      };
    });
    if (rnEmpty) {
      rnEmpty.hidden = rows.length > 0;
      // 里面真空的时候别只留一句"选个文件夹"，说清楚是目录里没东西
      var tip = rnEmpty.querySelector('.rn-empty-tip') || rnEmpty;
      if (!rows.length && j && j.note) {
        tip.textContent = j.note;
      } else if (!rows.length && j && j.folder) {
        tip.textContent = '这个文件夹里是空的（子文件夹也会列出来的）';
      } else if (!rows.length) {
        tip.textContent = '选个文件夹，这里会一行一行列出改完的样子；按住左边的 ⋮⋮ 能拖着换顺序';
      }
    }
    if (rnAll) rnAll.checked = true;
    drawRows();
  }

  // 只画列表，不去后端要数据 —— 删掉一行、拖动换序之后直接用它重画，
  // 这样别人手改的名字不会被一次重新拉取冲掉。
  function drawRows() {
    // 一屏能放几行就放几行：前几条 + 一条省略 + 最后一条，不用往下翻也能看见收尾那个
    var ul = rnList;
    if (ul) ul.innerHTML = ''; // 没东西也要抹干净，不然上一批的行会留在下面
    if (ul && rnRows.length) {
      var probe = buildRow(rnRows[0], 0);
      ul.appendChild(probe);
      var rowH = probe.offsetHeight || 44;
      var avail = window.innerHeight - ul.getBoundingClientRect().top - 56;
      ul.innerHTML = '';
      ul.classList.remove('open');
      ul.style.maxHeight = '';
      var total = rnRows.length;
      var head = 3;
      if (total <= head + 1) {
        // 就几条，全都摆出来
        rnRows.forEach(function (r, i) {
          return ul.appendChild(buildRow(r, i));
        });
      } else {
        rnRows.slice(0, head).forEach(function (r, i) {
          return ul.appendChild(buildRow(r, i));
        });
        var fold = document.createElement('li');
        fold.className = 'fold';
        fold.innerHTML = '<span class="tri">▾</span><span>展开</span>';
        fold.addEventListener('click', function () {
          ul.classList.add('open');
          ul.style.maxHeight = Math.max(160, avail) + 'px';
          ul.innerHTML = '';
          rnRows.forEach(function (r, i) {
            return ul.appendChild(buildRow(r, i));
          });
        });
        ul.appendChild(fold);
        ul.appendChild(buildRow(rnRows[total - 1], total - 1));
      }
    }
    // 先把冲突算一遍（同名）
    rnRows.forEach(function (r, i) {
      var dup = rnRows.some(function (x, k) {
        return k !== i && x.new === r.new;
      });
      r.bad = dup;
      var li = rnList && rnList.querySelector("li[data-i=\"".concat(i, "\"]"));
      if (li) {
        li.classList.toggle('bad', dup);
        var inp = li.querySelector('.newname');
        if (inp) inp.classList.toggle('bad', dup);
      }
    });
    previewStats();
  }
  function dropManual() {
    if (!rnManual.length) return;
    rnManual = [];
    if (rnSort && rnSort.value === 'manual') rnSort.value = 'name'; // 换了来源，顺序做废
  }
  if (rnFolder) {
    rnFolder.addEventListener('input', function () {
      if (rnDirs.length && rnFolder.value.trim() !== rnDirs[0]) {
        rnDirs = [];
        rnDirHint();
      }
      // 换了目标，上一批剔掉的名单就不适用了；但同一个文件夹重填一遍不算换
      if (rnFolder.value.trim() !== rnTarget) rnDropped.clear();
      // 换了文件夹，上一次拖进来的文件名单就作废了 —— 不清的话预览还挂着旧文件
      var self = $('#rn-self');
      if (!self || !self.checked) {
        var ta = $('#rn-files');
        if (ta && ta.value.trim()) {
          ta.value = '';
          rnManual = [];
        }
      }
    });
  }

  /* 中文序号不用位数，灰掉免得白填 */
  function rnSeqUi() {
    if (!rnDigits || !rnSeq) return;
    var cn = rnSeq.value !== 'num';
    rnDigits.disabled = cn;
    rnDigits.parentNode.classList.toggle('off', cn);
    rnDigits.title = cn ? '中文序号不用位数' : '';
  }
  [rnFolder, rnPrefix, rnTpl, rnStart, rnDigits].forEach(function (el) {
    if (el) el.addEventListener('input', function () {
      dropManual();
      invalidate();
    });
  });
  if (rnFiles) rnFiles.addEventListener('change', function () {
    dropManual();
    invalidate();
  });
  if (rnSeq) {
    rnSeq.addEventListener('change', function () {
      rnSeqUi();
      invalidate();
    });
    rnSeqUi();
  }
  var rnSelfBox = $('#rn-self');
  if (rnSelfBox) {
    rnSelfBox.addEventListener('change', function () {
      rnSelfTouched = true;
      if (rnSelfBox.checked && $('#rn-folder')) {
        // 改文件夹名：上面那个框指着哪，就把它自己加进名单
        var v = $('#rn-folder').value.trim();
        var ta = $('#rn-files');
        if (v && ta) {
          var have = ta.value.split('\n').map(function (x) {
            return x.trim();
          }).filter(Boolean);
          if (!have.includes(v)) have.push(v);
          ta.value = have.join('\n');
          $('#rn-folder').value = '';
          ta.dispatchEvent(new Event('change', {
            bubbles: true
          }));
        }
      }
      invalidate();
    });
  }
  // 排序：切回按名字/时间/大小就丢掉手动顺序；留"拖的顺序"则照用
  if (rnSort) {
    rnSort.addEventListener('change', function () {
      if (rnSort.value !== 'manual') rnManual = [];
      invalidate();
    });
  }
  if (rnAll) {
    rnAll.addEventListener('change', function () {
      rnRows.forEach(function (r) {
        r.checked = rnAll.checked;
      });
      if (rnList) {
        rnList.querySelectorAll('li').forEach(function (li, i) {
          li.classList.toggle('off', !rnAll.checked);
          var b = li.querySelector('input[type=checkbox]');
          if (b) b.checked = rnAll.checked;
        });
      }
      previewStats();
    });
  }
  on(rnGo, 'click', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee12() {
    var picked, items;
    return _regenerator().w(function (_context12) {
      while (1) switch (_context12.n) {
        case 0:
          picked = rnRows.filter(function (r) {
            return r.checked && (r.edit || '').trim() && r.edit !== r.old;
          });
          if (picked.length) {
            _context12.n = 1;
            break;
          }
          return _context12.a(2, log('勾选的行里没有改过的名字', 'l-err'));
        case 1:
          // 手写的新名字不带后缀时，后缀照旧（不让人手打扩展名）
          items = picked.map(function (r) {
            var ext = (r.old.match(/\.[^.\\/]+$/) || [''])[0];
            var to = String(r.edit).trim();
            if (ext && !/\.[^.\\/]+$/.test(to)) to += ext;
            return {
              from: r.path,
              to: to
            };
          });
          _context12.n = 2;
          return run('改名', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee11() {
            var j;
            return _regenerator().w(function (_context11) {
              while (1) switch (_context11.n) {
                case 0:
                  _context11.n = 1;
                  return api('/api/rename/apply', {
                    items: items
                  });
                case 1:
                  j = _context11.v;
                  // 文件已经换名字了，清单也得换成新路径，否则下一轮预览会问"这些文件还在不在"
                  if (j.paths && j.paths.length && rnFiles && rnFiles.value.trim()) {
                    rnFiles.value = j.paths.join('\n');
                    rnManual = j.paths.slice();
                    if (rnSort) rnSort.value = 'manual';
                  }
                  _context11.n = 2;
                  return refreshPreview();
                case 2:
                  return _context11.a(2, j.log);
              }
            }, _callee11);
          })));
        case 2:
          return _context12.a(2);
      }
    }, _callee12);
  })));

  /* 名单：拖一个表格进来，指定从哪个单元格读到哪个单元格 */
  function paintNames(j) {
    var cnt = $('#rn-names-count');
    if (!cnt) return;
    cnt.textContent = rnListNames.length ? j && j.note ? j.note : "\u8BFB\u5230 ".concat(rnListNames.length, " \u4E2A\u540D\u5B57") : '';
  }
  function cellCol(s) {
    var m = /^\s*([A-Za-z]{1,3})\s*\d*\s*$/.exec(s || '');
    return m ? m[1].toUpperCase() : null;
  }
  function cellNum(s) {
    var m = /\d+\s*$/.exec(String(s || '').replace(/[^0-9]/g, ''));
    return m ? m[0] : '';
  }

  // 列已经由「从哪开始」定死了：结束格只填行号，省得两列对不上
  function lockToCell() {
    var from = $('#rn-cell-from');
    var to = $('#rn-cell-to');
    if (!from || !to) return;
    var col = cellCol(from.value);
    if (!col) return;
    var cur = String(to.value || '').trim();
    var num = cellNum(cur);
    var want = col + num;
    if (cur.toUpperCase() !== want) to.value = want;
  }

  // 只有列字母都填了、行号也填了还真的不一样，才当没填对（正常情况锁列后不会出现）
  function cellConflict() {
    return false;
  }
  var cellTimer = 0;
  function readCellsSoon() {
    clearTimeout(cellTimer);
    cellTimer = setTimeout(readCells, 350);
  }
  var cellSeq = 0; // 连着改两个格子会发两次请求，旧的回来晚了不能盖掉新的
  function readCells() {
    return _readCells.apply(this, arguments);
  }
  function _readCells() {
    _readCells = _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee75() {
      var my, file, from, to, cnt, j, _t37;
      return _regenerator().w(function (_context76) {
        while (1) switch (_context76.p = _context76.n) {
          case 0:
            my = ++cellSeq;
            file = rnXls && rnXls.value.trim() || '';
            syncModeUi();
            if (file) {
              _context76.n = 1;
              break;
            }
            rnListNames = [];
            paintNames();
            invalidate();
            return _context76.a(2);
          case 1:
            from = $('#rn-cell-from') && $('#rn-cell-from').value.trim() || '';
            to = $('#rn-cell-to') && $('#rn-cell-to').value.trim() || '';
            cnt = $('#rn-names-count');
            if (!cellConflict()) {
              _context76.n = 2;
              break;
            }
            rnListNames = [];
            paintNames();
            if (cnt) cnt.textContent = '两格不在同一列';
            invalidate();
            return _context76.a(2);
          case 2:
            _context76.p = 2;
            _context76.n = 3;
            return api('/api/xls/cells', {
              file: file,
              from: from,
              to: to
            });
          case 3:
            j = _context76.v;
            if (!(my !== cellSeq)) {
              _context76.n = 4;
              break;
            }
            return _context76.a(2);
          case 4:
            // 已经有更新的一次在读，这次的结果作废
            rnListNames = j.names || [];
            paintNames(j);
            if (rnListNames.length) {
              _context76.n = 5;
              break;
            }
            return _context76.a(2);
          case 5:
            invalidate();
            _context76.n = 8;
            break;
          case 6:
            _context76.p = 6;
            _t37 = _context76.v;
            if (!(my !== cellSeq)) {
              _context76.n = 7;
              break;
            }
            return _context76.a(2);
          case 7:
            rnListNames = [];
            paintNames();
            if (cnt) cnt.textContent = _t37.message;
            invalidate();
          case 8:
            return _context76.a(2);
        }
      }, _callee75, null, [[2, 6]]);
    }));
    return _readCells.apply(this, arguments);
  }
  if (rnXls) rnXls.addEventListener('change', function () {
    readCells();
  });
  ['#rn-cell-from', '#rn-cell-to'].forEach(function (sel) {
    var el = $(sel);
    if (el) el.addEventListener('input', function () {
      dropManual();
      lockToCell();
      readCellsSoon();
    });
  });
  // 点标签就把占位符插到光标处，省得记 {n} 这种写法
  document.querySelectorAll('.rn-chips .chip').forEach(function (c) {
    c.addEventListener('click', function () {
      var _rnTpl$selectionStart, _rnTpl$selectionEnd;
      if (!rnTpl) return;
      var ins = c.getAttribute('data-ins') || '';
      var s = (_rnTpl$selectionStart = rnTpl.selectionStart) !== null && _rnTpl$selectionStart !== void 0 ? _rnTpl$selectionStart : rnTpl.value.length;
      var e = (_rnTpl$selectionEnd = rnTpl.selectionEnd) !== null && _rnTpl$selectionEnd !== void 0 ? _rnTpl$selectionEnd : s;
      rnTpl.value = rnTpl.value.slice(0, s) + ins + rnTpl.value.slice(e);
      rnTpl.focus();
      rnTpl.selectionStart = rnTpl.selectionEnd = s + ins.length;
      rnTpl.dispatchEvent(new Event('input', {
        bubbles: true
      }));
    });
  });
  on('#rn-xls-clear', 'click', function () {
    rnListNames = [];
    rnDropped.clear();
    if (rnXls) rnXls.value = '';
    ['#rn-cell-from', '#rn-cell-to'].forEach(function (sel) {
      var el = $(sel);
      if (el) el.value = '';
    });
    ['#rn-cell-from', '#rn-cell-to'].forEach(function (sel) {
      var el = $(sel);
      if (el) el.classList.remove('bad');
    });
    syncModeUi();
    paintNames();
    invalidate();
  });
  paintNames();
  syncModeUi();

  /* ---------- 批量建文件夹 ---------- */

  var mkNames = $('#mk-names');
  var mkCount = $('#mk-count');
  function countNames() {
    if (!mkNames || !mkCount) return;
    var lines = mkNames.value.split('\n').map(function (x) {
      return x.trim();
    }).filter(Boolean);
    var n = 0,
      hasRange = false;
    var _iterator3 = _createForOfIteratorHelper(lines),
      _step3;
    try {
      for (_iterator3.s(); !(_step3 = _iterator3.n()).done;) {
        var l = _step3.value;
        var m = l.match(/\{(\d+)\s*-\s*(\d+)\}/);
        if (m) {
          hasRange = true;
          var a = +m[1],
            b = +m[2];
          n += b >= a ? b - a + 1 : 1;
        } else n += 1;
      }
    } catch (err) {
      _iterator3.e(err);
    } finally {
      _iterator3.f();
    }
    mkCount.textContent = n ? "\u4F1A\u5EFA ".concat(n, " \u4E2A").concat(hasRange ? '（含展开的序号）' : '') : '';
  }
  on(mkNames, 'input', countNames);

  /* ---------- 批量建文件夹：给个名字和数量就行 ---------- */

  var mkNames2 = []; // 从表格读出来的名单

  function pad(n, width) {
    return String(n).padStart(width, '0');
  }

  /* 中文序号：1→一，10→十，11→十一，21→二十一；大写同理 壹/拾/佰 */
  function cnNum(n, big) {
    var D = big ? ['零', '壹', '贰', '叁', '肆', '伍', '陆', '柒', '捌', '玖'] : ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
    var U = big ? ['', '拾', '佰', '仟'] : ['', '十', '百', '千'];
    if (n <= 0) return D[0];
    if (n < 10) return D[n];
    if (n < 20) return (big ? '壹拾' : '十') + (n % 10 ? D[n % 10] : '');
    var s = String(n);
    var out = '';
    for (var i = 0; i < s.length; i++) {
      var d = +s[i];
      if (!d) {
        if (out && !/零$/.test(out)) out += '零';
        continue;
      }
      out += D[d] + U[s.length - 1 - i];
    }
    return out.replace(/零$/, '');
  }

  // 模板里的 {name} 换成名字、{n} 换成序号：序号能放中间（第{n}卷_现场照片）
  function fillTpl(tpl, base, seq) {
    var t = String(tpl || '');
    if (!/\{(name|名字|n|序号)\}|\{\}/.test(t)) t += '{n}';
    return t.replace(/\{(name|名字)\}/g, base).replace(/\{(n|序号)\}|\{\}/g, seq);
  }
  function mkTpl() {
    var mode = $('#mk-mode') && $('#mk-mode').value || '{name}{n}';
    if (mode === '__custom') return ($('#mk-tpl') && $('#mk-tpl').value || '').trim() || '{name}{n}';
    return mode;
  }

  // 现场照片 + 12 个 → 现场照片01 … 现场照片12（位数自己定；也能排成 一、二 / 壹、贰）
  function buildSeries(base, count, style, digits, tpl) {
    var mode = style || 'num';
    var w = mode === 'num' ? Math.max(1, Math.min(6, Number(digits) || 1)) : 0;
    var shape = tpl || '{name}{n}';
    var out = [];
    for (var i = 1; i <= count; i++) {
      var seq = mode === 'num' ? pad(i, w) : cnNum(i, mode === 'cnb');
      out.push(fillTpl(shape, base, seq));
    }
    return out;
  }
  function mkOpts() {
    var style = $('#mk-style') && $('#mk-style').value || 'num';
    var digits = Number($('#mk-pad') && $('#mk-pad').value || 1);
    return {
      style: style,
      digits: digits
    };
  }
  function mkPreview() {
    var base = $('#mk-name') && $('#mk-name').value.trim() || '';
    var count = Math.max(1, Math.min(999, Number($('#mk-num') && $('#mk-num').value || 1)));
    var hint = $('#mk-count');
    if (!hint) return;
    if (!base) {
      hint.textContent = '填个名字，比如「现场照片」';
      return;
    }
    var o = mkOpts();
    var list = buildSeries(base, count, o.style, o.digits, mkTpl());
    hint.textContent = "\u4F1A\u5EFA ".concat(count, " \u4E2A\uFF1A").concat(list.slice(0, 3).join('、')).concat(count > 3 ? ' …… ' + list[list.length - 1] : '');
  }
  function mkPadUi() {
    var padEl = $('#mk-pad');
    if (!padEl) return;
    var cn = ($('#mk-style') && $('#mk-style').value) !== 'num';
    padEl.disabled = cn;
    padEl.title = cn ? '中文序号不用位数' : '';
    padEl.parentNode.classList.toggle('off', cn);
  }
  function mkModeUi() {
    var m = $('#mk-mode') && $('#mk-mode').value || '';
    var row = $('#mk-tpl-row');
    if (row) row.hidden = m !== '__custom';
  }
  // 模板里点一下插进去，跟批量改名那边一个用法
  $$('#mk-chips [data-mkins]').forEach(function (b) {
    return b.addEventListener('click', function () {
      var box = $('#mk-tpl');
      if (!box) return;
      if (($('#mk-mode') || {}).value !== '__custom') return;
      var at = box.selectionStart == null ? box.value.length : box.selectionStart;
      box.value = box.value.slice(0, at) + b.dataset.mkins + box.value.slice(at);
      box.focus();
      box.selectionStart = box.selectionEnd = at + b.dataset.mkins.length;
      mkPreview();
    });
  });
  ['#mk-name', '#mk-num', '#mk-pad', '#mk-style', '#mk-mode', '#mk-tpl'].forEach(function (sel) {
    var el = $(sel);
    if (!el) return;
    el.addEventListener('input', function () {
      mkPadUi();
      mkModeUi();
      mkPreview();
    });
    el.addEventListener('change', function () {
      mkPadUi();
      mkModeUi();
      mkPreview();
    });
  });
  mkPadUi();
  mkModeUi();
  mkPreview();
  on('[data-run="manifest"]', 'click', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee14() {
    var p;
    return _regenerator().w(function (_context14) {
      while (1) switch (_context14.n) {
        case 0:
          p = $('#scan-path') && $('#scan-path').value.trim() || '';
          if (p) {
            _context14.n = 1;
            break;
          }
          return _context14.a(2, log('先选一个文件夹', 'l-err'));
        case 1:
          _context14.n = 2;
          return run('导出清单', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee13() {
            var j;
            return _regenerator().w(function (_context13) {
              while (1) switch (_context13.n) {
                case 0:
                  _context13.n = 1;
                  return api('/api/manifest', {
                    path: p,
                    hash: false
                  });
                case 1:
                  j = _context13.v;
                  return _context13.a(2, j.log);
              }
            }, _callee13);
          })));
        case 2:
          return _context14.a(2);
      }
    }, _callee14);
  })));
  on('[data-run="mkdir"]', 'click', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee16() {
    var parent, base, count, o, names;
    return _regenerator().w(function (_context16) {
      while (1) switch (_context16.n) {
        case 0:
          parent = $('#mk-parent') && $('#mk-parent').value.trim() || '';
          base = $('#mk-name') && $('#mk-name').value.trim() || '';
          count = Math.max(1, Math.min(999, Number($('#mk-num') && $('#mk-num').value || 1)));
          if (parent) {
            _context16.n = 1;
            break;
          }
          return _context16.a(2, log('先选个上级文件夹', 'l-err'));
        case 1:
          if (base) {
            _context16.n = 2;
            break;
          }
          return _context16.a(2, log('先填文件夹名', 'l-err'));
        case 2:
          o = mkOpts();
          names = buildSeries(base, count, o.style, o.digits, mkTpl()).join('\n');
          _context16.n = 3;
          return run('建文件夹', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee15() {
            return _regenerator().w(function (_context15) {
              while (1) switch (_context15.n) {
                case 0:
                  _context15.n = 1;
                  return api('/api/mkdirs', {
                    parent: parent,
                    names: names
                  });
                case 1:
                  return _context15.a(2, _context15.v.log);
              }
            }, _callee15);
          })));
        case 3:
          return _context16.a(2);
      }
    }, _callee16);
  })));

  /* 名单模式：拖一个表格进来，按第一列建 */
  function renderMkList() {
    var ul = $('#mk-list'),
      empty = $('#mk-empty'),
      cnt = $('#mk-list-count'),
      go = $('#mk-go-list');
    if (!ul) return;
    if (empty) empty.hidden = mkNames2.length > 0;
    if (cnt) cnt.textContent = mkNames2.length ? "\u5171 ".concat(mkNames2.length, " \u4E2A") : '';
    if (go) go.disabled = mkNames2.length === 0;
    ul.innerHTML = '';
    ul.classList.remove('open');
    ul.style.maxHeight = '';
    var total = mkNames2.length;
    if (!total) return;
    var makeLi = function makeLi(n, i) {
      var li = document.createElement('li');
      var idx = document.createElement('span');
      idx.className = 'idx2';
      idx.textContent = i + 1;
      var fn = document.createElement('span');
      fn.className = 'fn';
      fn.textContent = n;
      li.append(idx, fn);
      return li;
    };
    var drawAll = function drawAll() {
      ul.innerHTML = '';
      ul.classList.add('open');
      ul.style.maxHeight = '220px';
      mkNames2.slice(0, 300).forEach(function (n, i) {
        return ul.appendChild(makeLi(n, i));
      });
      if (total > 300) {
        var li = document.createElement('li');
        li.className = 'fold';
        li.textContent = "\u8FD8\u5269 ".concat(total - 300, " \u4E2A\u5148\u4E0D\u5217");
        ul.appendChild(li);
      }
    };
    var head = 3;
    if (total <= head + 1) {
      mkNames2.forEach(function (n, i) {
        return ul.appendChild(makeLi(n, i));
      });
      return;
    }
    // 多了就折起来：前 3 个 + 最后 1 个
    mkNames2.slice(0, head).forEach(function (n, i) {
      return ul.appendChild(makeLi(n, i));
    });
    var fold = document.createElement('li');
    fold.className = 'fold';
    fold.innerHTML = '<span class="tri">▾</span><span>展开</span>';
    fold.addEventListener('click', drawAll);
    ul.appendChild(fold);
    ul.appendChild(makeLi(mkNames2[total - 1], total - 1));
  }
  function loadXlsNames(_x1) {
    return _loadXlsNames.apply(this, arguments);
  }
  function _loadXlsNames() {
    _loadXlsNames = _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee76(file) {
      var j, _t38;
      return _regenerator().w(function (_context77) {
        while (1) switch (_context77.p = _context77.n) {
          case 0:
            if (file) {
              _context77.n = 1;
              break;
            }
            return _context77.a(2);
          case 1:
            _context77.p = 1;
            _context77.n = 2;
            return api('/api/xls/names', {
              file: file
            });
          case 2:
            j = _context77.v;
            mkNames2 = j.names || [];
            if (mkNames2.length) {
              _context77.n = 3;
              break;
            }
            log('这个表格第一列是空的', 'l-err');
            return _context77.a(2);
          case 3:
            renderMkList();
            log("\u4ECE\u8868\u683C\u8BFB\u5230 ".concat(mkNames2.length, " \u4E2A\u540D\u5B57\uFF1A").concat(mkNames2.slice(0, 3).join('、')).concat(mkNames2.length > 3 ? ' …' : ''));
            _context77.n = 5;
            break;
          case 4:
            _context77.p = 4;
            _t38 = _context77.v;
            log('表格读不了：' + _t38.message, 'l-err');
          case 5:
            return _context77.a(2);
        }
      }, _callee76, null, [[1, 4]]);
    }));
    return _loadXlsNames.apply(this, arguments);
  }
  var mkXls = $('#mk-xls');
  if (mkXls) {
    mkXls.addEventListener('change', function () {
      return loadXlsNames(mkXls.value.trim());
    });
  }
  on('#mk-list-clear', 'click', function () {
    mkNames2 = [];
    if (mkXls) mkXls.value = '';
    renderMkList();
  });
  on('#mk-go-list', 'click', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee18() {
    var parent, names;
    return _regenerator().w(function (_context18) {
      while (1) switch (_context18.n) {
        case 0:
          parent = $('#mk-parent') && $('#mk-parent').value.trim() || '';
          if (parent) {
            _context18.n = 1;
            break;
          }
          return _context18.a(2, log('先选个上级文件夹', 'l-err'));
        case 1:
          if (mkNames2.length) {
            _context18.n = 2;
            break;
          }
          return _context18.a(2);
        case 2:
          names = mkNames2.join('\n');
          _context18.n = 3;
          return run('建文件夹', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee17() {
            return _regenerator().w(function (_context17) {
              while (1) switch (_context17.n) {
                case 0:
                  _context17.n = 1;
                  return api('/api/mkdirs', {
                    parent: parent,
                    names: names
                  });
                case 1:
                  return _context17.a(2, _context17.v.log);
              }
            }, _callee17);
          })));
        case 3:
          return _context18.a(2);
      }
    }, _callee18);
  })));
  renderMkList();
  mkPreview();

  /* ---------- 解压 ---------- */

  /* 密码框：不提前摆出来。解压碰到加密包，后端回一句「要密码」，
     这里才弹。确定加密的场景只给「填密码 / 取消」，不提供空密码硬试。 */
  function askPassword(names, wrong, title, opts) {
    var noEmpty = !!(opts && opts.noEmpty);
    return new Promise(function (resolve) {
      var mask = document.createElement('div');
      mask.className = 'ask-mask';
      var box = document.createElement('div');
      box.className = 'ask-box';
      var t = document.createElement('div');
      t.className = 'ask-title';
      t.textContent = title || (wrong ? '密码不对，再试一次' : '这个压缩包有密码');
      var sub = document.createElement('div');
      sub.className = 'ask-sub';
      sub.textContent = names && names.length ? names.join('、') : '输入密码后解锁';
      var inp = document.createElement('input');
      // 不用 type=password：浏览器会把密码记下来，下次弹「保存的信息」盖住界面
      inp.type = 'text';
      inp.className = 'ask-input pw';
      inp.placeholder = '输入密码';
      inp.autocomplete = 'off';
      inp.spellcheck = false;
      if (typeof noHist === 'function') noHist(inp);
      var bar = document.createElement('div');
      bar.className = 'ask-btns';
      var mk = function mk(txt, cls, val) {
        var b = document.createElement('button');
        b.className = 'btn ' + cls;
        b.textContent = txt;
        b.addEventListener('click', function () {
          done(val === '!in' ? inp.value : val);
        });
        return b;
      };
      var closed = false;
      var onKey = function onKey(e) {
        if (closed) return;
        if (e.key === 'Enter') {
          e.preventDefault();
          done(inp.value);
        } else if (e.key === 'Escape') {
          e.preventDefault();
          done(null);
        }
      };
      var done = function done(v) {
        if (closed) return;
        // 确定需要密码的场景（noEmpty）不允许空提交：空密码点解锁/回车时
        // 留在弹窗里、红框提示，而不是被当成“没密码，硬试一次”。
        if (noEmpty && v === '') {
          inp.style.borderColor = 'var(--danger,#e5484d)';
          try {
            inp.focus();
          } catch (_) {}
          setTimeout(function () {
            inp.style.borderColor = '';
          }, 600);
          return;
        }
        closed = true;
        document.removeEventListener('keydown', onKey, true);
        mask.remove();
        resolve(v);
      };
      bar.append(mk('取消', 'ghost', null));
      // 保险柜一定有密码（建的时候至少 4 位），"没有密码"这个出口在这儿只会让人犯迷糊
      if (!noEmpty) bar.append(mk('没有密码', 'ghost', ''));
      bar.append(mk('解锁', 'primary', '!in'));
      box.append(t, sub, inp, bar);
      mask.append(box);
      document.body.append(mask);
      // 弹出来就能直接敲。WebView2 里刚插进 DOM 的那一帧有时吃不到焦点，
      // 所以同步点一次、下一帧再点一次、60ms 再补一次，别让人还得拿鼠标点进去。
      var grab = function grab() {
        try {
          inp.focus();
        } catch (_) {}
      };
      grab();
      requestAnimationFrame(grab);
      setTimeout(function () {
        grab();
        try {
          inp.select();
        } catch (_) {}
      }, 60);
      inp.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') done(inp.value);
        if (e.key === 'Escape') done(null);
      });
      // 焦点万一没落在输入框上（切了窗口、点了别处），回车也得能当确定用
      document.addEventListener('keydown', onKey, true);
      mask.addEventListener('click', function (e) {
        if (e.target === mask) done(null);
      });
    });
  }

  /* 解压/解密密码弹窗：Office 文档与压缩包用不同标题；
     Office 加密是确定的，不提供“没有密码”出口（避免误点）。 */
  function askExtractPw(j) {
    var office = j.kind === 'office';
    var title = j.wrong ? office ? '文档密码不对，再试一次' : '密码不对，再试一次' : office ? '这个 Word/Excel 文档有打开密码' : '这个压缩包有密码';
    // 能走到这里都是已确定加密（标志位/AES/引擎明确报密码错），
    // 不再给“没有密码”出口；没加密的包根本不会弹这个框。
    return askPassword(j.names, !!j.wrong, title, {
      noEmpty: true
    });
  }

  /* 确认后真正去解，带密码重试 */
  function extractNow(_x10, _x11, _x12) {
    return _extractNow.apply(this, arguments);
  }
  function _extractNow() {
    _extractNow = _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee78(paths, out, keep) {
      return _regenerator().w(function (_context79) {
        while (1) switch (_context79.n) {
          case 0:
            _context79.n = 1;
            return run('解压', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee77() {
              var pw, i, j, ans;
              return _regenerator().w(function (_context78) {
                while (1) switch (_context78.n) {
                  case 0:
                    pw = '';
                    i = 0;
                  case 1:
                    if (!(i < 4)) {
                      _context78.n = 7;
                      break;
                    }
                    _context78.n = 2;
                    return api('/api/extract', {
                      paths: paths,
                      out: out,
                      password: pw,
                      keep: !!keep
                    });
                  case 2:
                    j = _context78.v;
                    if (j.need_password) {
                      _context78.n = 3;
                      break;
                    }
                    return _context78.a(2, j.log);
                  case 3:
                    _context78.n = 4;
                    return askExtractPw(j);
                  case 4:
                    ans = _context78.v;
                    if (!(ans === null)) {
                      _context78.n = 5;
                      break;
                    }
                    return _context78.a(2, '已经取消，压缩包没动');
                  case 5:
                    pw = ans;
                  case 6:
                    i++;
                    _context78.n = 1;
                    break;
                  case 7:
                    return _context78.a(2, '密码试了四次都不行');
                }
              }, _callee77);
            })));
          case 1:
            return _context79.a(2);
        }
      }, _callee78);
    }));
    return _extractNow.apply(this, arguments);
  }
  /* 拖进来就解，不先问一句：解到包旁边，原包不动，有密码才弹密码框 */
  function quickExtractInDrop(_x13) {
    return _quickExtractInDrop.apply(this, arguments);
  }
  function _quickExtractInDrop() {
    _quickExtractInDrop = _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee79(arcs) {
      var keep;
      return _regenerator().w(function (_context80) {
        while (1) switch (_context80.n) {
          case 0:
            if ($('#uz-paths')) $('#uz-paths').value = arcs.join('\n');
            // 拖拽即解同样尊重“解完保留压缩包”勾选；默认勾选，原包不动。
            keep = !!($('#uz-keep') && $('#uz-keep').checked);
            _context80.n = 1;
            return extractNow(arcs, null, keep);
          case 1:
            return _context80.a(2);
        }
      }, _callee79);
    }));
    return _quickExtractInDrop.apply(this, arguments);
  }
  on('[data-run="extract"]', 'click', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee20() {
    var raw, paths, out, keep;
    return _regenerator().w(function (_context20) {
      while (1) switch (_context20.n) {
        case 0:
          raw = $('#uz-paths') && $('#uz-paths').value.trim() || '';
          if (raw) {
            _context20.n = 1;
            break;
          }
          return _context20.a(2, log('先选压缩包', 'l-err'));
        case 1:
          paths = raw.split('\n').map(function (s) {
            return s.trim();
          }).filter(Boolean);
          out = null; // 一律解到包旁边，不让人先挑位置
          keep = !!($('#uz-keep') && $('#uz-keep').checked);
          _context20.n = 2;
          return run('解压', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee19() {
            var pw, i, j, ans;
            return _regenerator().w(function (_context19) {
              while (1) switch (_context19.n) {
                case 0:
                  pw = '';
                  i = 0;
                case 1:
                  if (!(i < 4)) {
                    _context19.n = 7;
                    break;
                  }
                  _context19.n = 2;
                  return api('/api/extract', {
                    paths: paths,
                    out: out,
                    password: pw,
                    keep: keep
                  });
                case 2:
                  j = _context19.v;
                  if (j.need_password) {
                    _context19.n = 3;
                    break;
                  }
                  return _context19.a(2, j.log);
                case 3:
                  _context19.n = 4;
                  return askExtractPw(j);
                case 4:
                  ans = _context19.v;
                  if (!(ans === null)) {
                    _context19.n = 5;
                    break;
                  }
                  return _context19.a(2, '已经取消，压缩包没动');
                case 5:
                  pw = ans;
                case 6:
                  i++;
                  _context19.n = 1;
                  break;
                case 7:
                  return _context19.a(2, '密码试了四次都不对，先停下');
              }
            }, _callee19);
          })));
        case 2:
          return _context20.a(2);
      }
    }, _callee20);
  })));

  /* ---------- 保险柜：进来的是柜子就开，不是就锁 ---------- */

  $$('.seg-btn[data-vtab]').forEach(function (b) {
    b.addEventListener('click', function () {
      $$('.seg-btn[data-vtab]').forEach(function (x) {
        return x.classList.toggle('is-on', x === b);
      });
      var lock = $('#v-lock');
      var open = $('#v-open');
      if (lock) lock.hidden = b.dataset.vtab !== 'lock';
      if (open) open.hidden = b.dataset.vtab !== 'open';
    });
  });
  var vPaths = $('#v-paths');
  var vHint = $('#v-hint');
  function autoVaultMode() {
    if (!vPaths) return;
    var paths = vPaths.value.split('\n').map(function (s) {
      return s.trim();
    }).filter(Boolean);
    if (!paths.length) return;
    var allBox = paths.every(function (p) {
      return p.toLowerCase().endsWith('.fvault');
    });
    var btn = $(".seg-btn[data-vtab=\"".concat(allBox ? 'open' : 'lock', "\"]"));
    if (btn) btn.click();
    if (allBox && $('#vo-box')) {
      $('#vo-box').value = paths[0];
      if (vHint) vHint.textContent = '这是加密过的柜子，输密码就能解出来';
    } else if (vHint) {
      vHint.textContent = "\u8981\u52A0\u5BC6 ".concat(paths.length, " \u9879");
    }
  }
  on(vPaths, 'change', autoVaultMode);
  on('[data-run="vault"]', 'click', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee22() {
    var raw, pw, paths;
    return _regenerator().w(function (_context22) {
      while (1) switch (_context22.n) {
        case 0:
          raw = vPaths && vPaths.value.trim() || '';
          if (raw) {
            _context22.n = 1;
            break;
          }
          return _context22.a(2, log('先选要锁的东西', 'l-err'));
        case 1:
          pw = $('#v-pw') && $('#v-pw').value || '';
          if (!(pw.length < 4)) {
            _context22.n = 2;
            break;
          }
          return _context22.a(2, log('密码至少 4 位', 'l-err'));
        case 2:
          paths = raw.split('\n').map(function (s) {
            return s.trim();
          }).filter(Boolean);
          _context22.n = 3;
          return run('加密', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee21() {
            var j, box, code;
            return _regenerator().w(function (_context21) {
              while (1) switch (_context21.n) {
                case 0:
                  _context21.n = 1;
                  return api('/api/vault', {
                    paths: paths,
                    password: pw,
                    container: $('#v-box') && $('#v-box').value.trim() || '',
                    wipe: !!($('#v-wipe') && $('#v-wipe').checked)
                  });
                case 1:
                  j = _context21.v;
                  box = $('#v-rec'), code = $('#v-rec-code');
                  if (j.recovery && box && code) {
                    code.textContent = j.recovery;
                    box.hidden = false;
                  }
                  return _context21.a(2, j.log);
              }
            }, _callee21);
          })));
        case 3:
          return _context22.a(2);
      }
    }, _callee22);
  })));
  on('[data-run="vaultopen"]', 'click', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee25() {
    var box, _typed0, rec, out, typed, typedRec;
    return _regenerator().w(function (_context25) {
      while (1) switch (_context25.n) {
        case 0:
          box = $('#vo-box') && $('#vo-box').value.trim() || '';
          _typed0 = $('#vo-pw') && $('#vo-pw').value || ''; // 先落一行，证明点击真的进来了。点完没这行说明按钮被挡住或没绑上
          log("\u70B9\u4E86\u300C\u89E3\u9501\u89E3\u51FA\u300D\uFF1A\u67DC\u5B50=".concat(box ? box.split(/[\\/]/).pop() : '(空)', "\uFF0C") + "\u5BC6\u7801=".concat(_typed0 ? '已填' : '空'), 'l-dim');
          if (box) {
            _context25.n = 1;
            break;
          }
          return _context25.a(2, log('先选柜子文件', 'l-err'));
        case 1:
          rec = $('#vo-rec') && $('#vo-rec').value.trim() || '';
          out = $('#vo-out') && $('#vo-out').value.trim() || null;
          typed = $('#vo-pw') && $('#vo-pw').value || ''; // 用了恢复码，或者已经在框里填了密码：直接开
          if (!(rec || typed)) {
            _context25.n = 3;
            break;
          }
          typedRec = looksRecoveryCode(typed) ? typed : '';
          _context25.n = 2;
          return run('解锁', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee23() {
            return _regenerator().w(function (_context23) {
              while (1) switch (_context23.n) {
                case 0:
                  _context23.n = 1;
                  return api('/api/vault/open', {
                    container: box,
                    password: typedRec ? '' : typed,
                    recovery: rec || typedRec,
                    out: out
                  });
                case 1:
                  return _context23.a(2, _context23.v.log);
              }
            }, _callee23);
          })));
        case 2:
          return _context25.a(2);
        case 3:
          _context25.n = 4;
          return run('解锁', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee24() {
            var name, wrong, i, pw, j, _t0;
            return _regenerator().w(function (_context24) {
              while (1) switch (_context24.p = _context24.n) {
                case 0:
                  name = box.split(/[\\/]/).pop();
                  wrong = false;
                  i = 0;
                case 1:
                  if (!(i < 3)) {
                    _context24.n = 9;
                    break;
                  }
                  _context24.n = 2;
                  return askPassword([name], wrong, '输入柜子密码', {
                    noEmpty: true
                  });
                case 2:
                  pw = _context24.v;
                  if (!(pw === null)) {
                    _context24.n = 3;
                    break;
                  }
                  return _context24.a(2, '已经取消，柜子没动');
                case 3:
                  if (pw) {
                    _context24.n = 4;
                    break;
                  }
                  return _context24.a(2, '柜子必须有密码才能开');
                case 4:
                  _context24.p = 4;
                  _context24.n = 5;
                  return api('/api/vault/open', {
                    container: box,
                    password: pw,
                    out: out
                  });
                case 5:
                  j = _context24.v;
                  return _context24.a(2, j.log);
                case 6:
                  _context24.p = 6;
                  _t0 = _context24.v;
                  if (!/密码|口令|password|校验|MAC/i.test(_t0.message || '')) {
                    _context24.n = 7;
                    break;
                  }
                  wrong = true;
                  return _context24.a(3, 8);
                case 7:
                  throw _t0;
                case 8:
                  i++;
                  _context24.n = 1;
                  break;
                case 9:
                  return _context24.a(2, '密码试了三次都不对');
              }
            }, _callee24, null, [[4, 6]]);
          })));
        case 4:
          return _context25.a(2);
      }
    }, _callee25);
  })));
  on('[data-run="img"]', 'click', doImg);

  /* ---------- 图片转文字（OCR） ---------- */
  var ocPaths = [];
  function ocPaint() {
    var ul = $('#oc-list');
    if (!ul) return;
    ul.innerHTML = '';
    ocPaths.forEach(function (p, i) {
      var li = document.createElement('li');
      var nm = document.createElement('span');
      nm.className = 'ol-name';
      nm.textContent = p;
      var x = document.createElement('button');
      x.type = 'button';
      x.className = 'ol-x';
      x.textContent = '×';
      x.title = '移除';
      x.addEventListener('click', function () {
        ocPaths.splice(i, 1);
        ocPaint();
      });
      li.appendChild(nm);
      li.appendChild(x);
      ul.appendChild(li);
    });
    var c = $('#oc-count');
    if (c) c.textContent = String(ocPaths.length);
    var e = $('#oc-empty');
    if (e) e.hidden = ocPaths.length > 0;
  }
  function ocAdd(list) {
    (list || []).forEach(function (p) {
      if (p && !ocPaths.includes(p)) ocPaths.push(p);
    });
    ocPaint();
  }
  on('#oc-add', 'click', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee26() {
    var r;
    return _regenerator().w(function (_context26) {
      while (1) switch (_context26.n) {
        case 0:
          _context26.n = 1;
          return dirPick({
            mode: 'files',
            ext: '.jpg,.jpeg,.png,.bmp,.tif,.tiff,.webp,.gif,.pdf'
          });
        case 1:
          r = _context26.v;
          ocAdd(r && r.paths);
        case 2:
          return _context26.a(2);
      }
    }, _callee26);
  })));
  on('#oc-adddir', 'click', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee27() {
    var r;
    return _regenerator().w(function (_context27) {
      while (1) switch (_context27.n) {
        case 0:
          _context27.n = 1;
          return dirPick({
            mode: 'folder'
          });
        case 1:
          r = _context27.v;
          ocAdd(r && r.paths);
        case 2:
          return _context27.a(2);
      }
    }, _callee27);
  })));
  on('#oc-clear', 'click', function () {
    ocPaths = [];
    ocPaint();
  });
  on('#oc-copy', 'click', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee28() {
    var ta, _t1;
    return _regenerator().w(function (_context28) {
      while (1) switch (_context28.p = _context28.n) {
        case 0:
          ta = $('#oc-result');
          if (!(!ta || !ta.value.trim())) {
            _context28.n = 1;
            break;
          }
          return _context28.a(2, log('还没有文字可复制', 'l-err'));
        case 1:
          _context28.p = 1;
          _context28.n = 2;
          return navigator.clipboard.writeText(ta.value);
        case 2:
          log('已经复制到剪贴板', 'l-ok');
          _context28.n = 4;
          break;
        case 3:
          _context28.p = 3;
          _t1 = _context28.v;
          ta.select();
          log('浏览器不让直接写剪贴板，已经全选，按 Ctrl+C 就行', 'l-err');
        case 4:
          return _context28.a(2);
      }
    }, _callee28, null, [[1, 3]]);
  })));
  // 选"表格"才说表格那套话，选文字时别拿表格的规则来烦人
  on('#oc-mode', 'change', function () {
    var tip = $('#oc-mode-tip');
    if (!tip) return;
    var isTable = ($('#oc-mode') || {}).value === 'table';
    tip.hidden = !isTable;
  });
  on('[data-run="ocr"]', 'click', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee30() {
    var save, mode, card, ta;
    return _regenerator().w(function (_context30) {
      while (1) switch (_context30.n) {
        case 0:
          if (ocPaths.length) {
            _context30.n = 1;
            break;
          }
          return _context30.a(2, log('先把要识别的图片加进来', 'l-err'));
        case 1:
          save = $('#oc-save') && $('#oc-save').value.trim() || '';
          mode = $('#oc-mode') && $('#oc-mode').value || 'text';
          card = $('#oc-result-card');
          ta = $('#oc-result');
          _context30.n = 2;
          return run('识别', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee29() {
            var j;
            return _regenerator().w(function (_context29) {
              while (1) switch (_context29.n) {
                case 0:
                  _context29.n = 1;
                  return api('/api/ocr', {
                    paths: ocPaths,
                    save: save,
                    mode: mode
                  });
                case 1:
                  j = _context29.v;
                  if (!(mode === 'table')) {
                    _context29.n = 2;
                    break;
                  }
                  // 出表格时结果是 xlsx，页面上没东西可贴，只把话说清楚
                  if (ta) ta.value = '';
                  if (card) card.hidden = true;
                  if (j.saved) log("\u8868\u683C\u5B58\u5230 ".concat(j.saved), 'l-ok');
                  return _context29.a(2, j.log);
                case 2:
                  if (ta) ta.value = j.text || '';
                  if (card) card.hidden = !(j.text || '').trim();
                  if ((j.text || '').trim()) {
                    _context29.n = 3;
                    break;
                  }
                  return _context29.a(2, '没认出文字（图太糊或者不是文字图？）');
                case 3:
                  return _context29.a(2, j.log);
              }
            }, _callee29);
          })), {
            silent: true
          });
        case 2:
          return _context30.a(2);
      }
    }, _callee30);
  })));
  // 这页顶上写清"现在用的是哪家的识别"，出问题先看这行
  function ocEngine() {
    return _ocEngine.apply(this, arguments);
  }
  function _ocEngine() {
    _ocEngine = _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee80() {
      var el, j, o, runBtn, _t39;
      return _regenerator().w(function (_context81) {
        while (1) switch (_context81.p = _context81.n) {
          case 0:
            el = $('#oc-engine');
            if (el) {
              _context81.n = 1;
              break;
            }
            return _context81.a(2);
          case 1:
            _context81.p = 1;
            _context81.n = 2;
            return api('/api/caps');
          case 2:
            j = _context81.v;
            o = j && j.ocr || {};
            runBtn = document.querySelector('[data-run="ocr"]');
            if (o.supported) {
              _context81.n = 3;
              break;
            }
            // 不支持就把原因写在页面上，菜单照留。
            // 以前是把整页藏掉，结果用户以为功能被删了，比不能用还糟。
            el.textContent = trText(o.why || '这台系统不支持文字识别');
            el.hidden = false;
            if (runBtn) {
              runBtn.disabled = true;
              runBtn.title = trText('这台系统不支持文字识别');
            }
            return _context81.a(2);
          case 3:
            el.textContent = trText('这台机器用的是') + ' ' + o.name + (o.note ? ' · ' + trText(o.note) : '');
            el.hidden = false;
            if (runBtn) {
              runBtn.disabled = false;
              runBtn.title = '';
            }
            _context81.n = 5;
            break;
          case 4:
            _context81.p = 4;
            _t39 = _context81.v;
            el.hidden = true;
          case 5:
            return _context81.a(2);
        }
      }, _callee80, null, [[1, 4]]);
    }));
    return _ocEngine.apply(this, arguments);
  }
  setTimeout(ocEngine, 500);

  /* ---------- 拆分 ---------- */

  on('[data-run="split"]', 'click', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee32() {
    var f, one, mode, pages, every, out;
    return _regenerator().w(function (_context32) {
      while (1) switch (_context32.n) {
        case 0:
          f = $('#sp-file') && $('#sp-file').value.trim() || '';
          if (f) {
            _context32.n = 1;
            break;
          }
          return _context32.a(2, log('先选一个 PDF', 'l-err'));
        case 1:
          one = f.split('\n')[0].trim();
          mode = ($('#sp-mode') || {}).value || 'auto';
          pages = $('#sp-pages') && $('#sp-pages').value.trim() || '';
          every = parseInt($('#sp-every') && $('#sp-every').value || '1', 10) || 1;
          out = $('#sp-out') && $('#sp-out').value.trim() || '';
          _context32.n = 2;
          return run('拆分', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee31() {
            var pw, i, j, ans;
            return _regenerator().w(function (_context31) {
              while (1) switch (_context31.n) {
                case 0:
                  pw = '';
                  i = 0;
                case 1:
                  if (!(i < 3)) {
                    _context31.n = 8;
                    break;
                  }
                  _context31.n = 2;
                  return api('/api/pdfsplit', {
                    file: one,
                    mode: mode,
                    pages: pages,
                    every: every,
                    out: out,
                    password: pw
                  });
                case 2:
                  j = _context31.v;
                  if (j.need_password) {
                    _context31.n = 3;
                    break;
                  }
                  return _context31.a(2, j.log);
                case 3:
                  _context31.n = 4;
                  return askExtractPw(j);
                case 4:
                  ans = _context31.v;
                  if (!(ans === null)) {
                    _context31.n = 5;
                    break;
                  }
                  return _context31.a(2, '已经取消，PDF 没动');
                case 5:
                  if (!(ans === '')) {
                    _context31.n = 6;
                    break;
                  }
                  return _context31.a(2, '这个 PDF 不给密码拆不开');
                case 6:
                  pw = ans;
                case 7:
                  i++;
                  _context31.n = 1;
                  break;
                case 8:
                  return _context31.a(2, '密码试了三次都不对，先停下');
              }
            }, _callee31);
          })));
        case 2:
          return _context32.a(2);
      }
    }, _callee32);
  })));

  /* Word / Excel 拆分：模式不同，右侧要填的东西跟着换 */
  function splitModeShow() {
    var sm = ($('#sp-mode') || {}).value || 'auto';
    if ($('#sp-pages-field')) $('#sp-pages-field').hidden = sm !== 'pages';
    if ($('#sp-every-field')) $('#sp-every-field').hidden = sm !== 'pages';
    if ($('#sp-tip')) $('#sp-tip').hidden = sm === 'pages';
    var wm = ($('#ws-mode') || {}).value || 'auto';
    if ($('#ws-pages-field')) $('#ws-pages-field').hidden = wm !== 'pages';
    if ($('#ws-mark-field')) $('#ws-mark-field').hidden = wm !== 'marker';
    if ($('#ws-tip')) {
      $('#ws-tip').hidden = wm !== 'auto';
    }
    var xm = ($('#xs-mode') || {}).value || 'col';
    if ($('#xs-col-field')) $('#xs-col-field').hidden = xm !== 'col';
    if ($('#xs-every-field')) $('#xs-every-field').hidden = xm !== 'rows';
    if ($('#xs-header-field')) $('#xs-header-field').hidden = xm === 'sheet';
    if ($('#xs-tip')) $('#xs-tip').hidden = xm === 'col' || xm === 'rows' || xm === 'sheet';
  }
  on('#sp-mode', 'change', splitModeShow);
  on('#ws-mode', 'change', splitModeShow);
  on('#xs-mode', 'change', splitModeShow);
  splitModeShow();
  on('[data-run="wordsplit"]', 'click', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee34() {
    var all, mode, pages, marker, out, one;
    return _regenerator().w(function (_context34) {
      while (1) switch (_context34.n) {
        case 0:
          all = (($('#ws-file') || {}).value || '').trim().split('\n').map(function (x) {
            return x.trim();
          }).filter(Boolean);
          if (all.length) {
            _context34.n = 1;
            break;
          }
          return _context34.a(2, log('先选一个 Word 文档', 'l-err'));
        case 1:
          mode = ($('#ws-mode') || {}).value || 'auto';
          pages = (($('#ws-pages') || {}).value || '').trim();
          marker = (($('#ws-marker') || {}).value || '').trim();
          if (!(mode === 'marker' && !marker)) {
            _context34.n = 2;
            break;
          }
          return _context34.a(2, log('按标记拆要填那行字，比如 拆分', 'l-err'));
        case 2:
          out = (($('#ws-out') || {}).value || '').trim();
          one = all.length === 1;
          _context34.n = 3;
          return run('拆分 Word', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee33() {
            var logs, _iterator4, _step4, f, dir, stem, tag, j, _t10, _t11;
            return _regenerator().w(function (_context33) {
              while (1) switch (_context33.p = _context33.n) {
                case 0:
                  logs = [];
                  _iterator4 = _createForOfIteratorHelper(all);
                  _context33.p = 1;
                  _iterator4.s();
                case 2:
                  if ((_step4 = _iterator4.n()).done) {
                    _context33.n = 7;
                    break;
                  }
                  f = _step4.value;
                  // 多份一起拆时各自建一个子文件夹。不然两份都叫「xxx_01.docx」时，
                  // 后拆的会把先拆的顶掉，看着就像「两份只拆出三份」。
                  dir = out;
                  if (dir && !one) {
                    stem = (f.split(/[\\/]/).pop() || 'split').replace(/\.docx$/i, '');
                    dir = dir.replace(/[\\/]+$/, '') + '/' + stem + '_拆分';
                  }
                  tag = all.length > 1 ? '【' + f.split(/[\\/]/).pop() + '】\n' : '';
                  _context33.p = 3;
                  _context33.n = 4;
                  return api('/api/wordsplit', {
                    file: f,
                    mode: mode,
                    pages: pages,
                    marker: marker,
                    out: dir
                  });
                case 4:
                  j = _context33.v;
                  logs.push(tag + j.log);
                  _context33.n = 6;
                  break;
                case 5:
                  _context33.p = 5;
                  _t10 = _context33.v;
                  // 一份失败不该把后面几份一起带停：记下原因，接着拆下一个
                  logs.push(tag + '[错误] 这一份没拆成：' + (_t10.message || _t10));
                case 6:
                  _context33.n = 2;
                  break;
                case 7:
                  _context33.n = 9;
                  break;
                case 8:
                  _context33.p = 8;
                  _t11 = _context33.v;
                  _iterator4.e(_t11);
                case 9:
                  _context33.p = 9;
                  _iterator4.f();
                  return _context33.f(9);
                case 10:
                  return _context33.a(2, logs.join('\n'));
              }
            }, _callee33, null, [[3, 5], [1, 8, 9, 10]]);
          })));
        case 3:
          return _context34.a(2);
      }
    }, _callee34);
  })));
  on('[data-run="xlssplit"]', 'click', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee36() {
    var f, mode, colVal, every, header, out;
    return _regenerator().w(function (_context36) {
      while (1) switch (_context36.n) {
        case 0:
          f = (($('#xs-file') || {}).value || '').trim().split('\n')[0].trim();
          if (f) {
            _context36.n = 1;
            break;
          }
          return _context36.a(2, log('先选一个 Excel 文件', 'l-err'));
        case 1:
          mode = ($('#xs-mode') || {}).value || 'col';
          colVal = (($('#xs-col') || {}).value || 'A').trim() || 'A';
          every = parseInt(($('#xs-every') || {}).value || '50', 10) || 50;
          header = parseInt(($('#xs-header') || {}).value || '1', 10);
          out = (($('#xs-out') || {}).value || '').trim();
          _context36.n = 2;
          return run('拆分表格', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee35() {
            var j;
            return _regenerator().w(function (_context35) {
              while (1) switch (_context35.n) {
                case 0:
                  _context35.n = 1;
                  return api('/api/xlssplit', {
                    file: f,
                    mode: mode,
                    col: colVal,
                    every: every,
                    header: header,
                    out: out
                  });
                case 1:
                  j = _context35.v;
                  return _context35.a(2, j.log);
              }
            }, _callee35);
          })));
        case 2:
          return _context36.a(2);
      }
    }, _callee36);
  })));

  /* ---------- 转 PDF ---------- */

  var tpPaths = [];
  function renderTp() {
    var ul = $('#tp-list');
    if ($('#tp-empty')) $('#tp-empty').hidden = tpPaths.length > 0;
    if ($('#tp-count')) $('#tp-count').textContent = tpPaths.length;
    if (!ul) return;
    ul.innerHTML = '';
    tpPaths.forEach(function (p, i) {
      var li = document.createElement('li');
      var idx = document.createElement('span');
      idx.className = 'idx';
      idx.textContent = i + 1;
      var fn = document.createElement('span');
      fn.className = 'fn';
      fn.textContent = p.split(/[\\/]/).pop();
      fn.title = p;
      var rm = document.createElement('button');
      rm.className = 'rm';
      rm.textContent = '×';
      rm.onclick = function () {
        tpPaths.splice(i, 1);
        renderTp();
      };
      li.append(idx, fn, rm);
      ul.appendChild(li);
    });
  }
  on('#tp-add', 'click', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee37() {
    var j, _t12;
    return _regenerator().w(function (_context37) {
      while (1) switch (_context37.p = _context37.n) {
        case 0:
          _context37.p = 0;
          _context37.n = 1;
          return dirPick({
            mode: 'files',
            ext: 'docx,doc,xlsx,xls,pptx,ppt'
          });
        case 1:
          j = _context37.v;
          (j.paths || []).forEach(function (p) {
            if (!tpPaths.includes(p)) tpPaths.push(p);
          });
          renderTp();
          _context37.n = 3;
          break;
        case 2:
          _context37.p = 2;
          _t12 = _context37.v;
          log(_t12.message, 'l-err');
        case 3:
          return _context37.a(2);
      }
    }, _callee37, null, [[0, 2]]);
  })));
  on('#tp-clear', 'click', function () {
    tpPaths.length = 0;
    renderTp();
  });
  on('[data-run="topdf"]', 'click', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee39() {
    return _regenerator().w(function (_context39) {
      while (1) switch (_context39.n) {
        case 0:
          if (tpPaths.length) {
            _context39.n = 1;
            break;
          }
          return _context39.a(2, log('先把要转的文件加进来', 'l-err'));
        case 1:
          _context39.n = 2;
          return run('转 PDF', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee38() {
            return _regenerator().w(function (_context38) {
              while (1) switch (_context38.n) {
                case 0:
                  _context38.n = 1;
                  return api('/api/topdf', {
                    paths: tpPaths
                  });
                case 1:
                  return _context38.a(2, _context38.v.log);
              }
            }, _callee38);
          })));
        case 2:
          return _context39.a(2);
      }
    }, _callee39);
  })));

  /* ---------- 表格互填 ---------- */

  // 方向不让人选：源文件是 Word 就 Word → Excel，是 Excel 就 Excel → Word。
  // 选错方向只会得到一句"格式不对"，不如直接看文件后缀。
  function flRev() {
    var f = $('#fl-file') && $('#fl-file').value.trim().split('\n')[0].trim() || '';
    return /\.(xlsx|xlsm)$/i.test(f);
  }
  function flDirHint() {
    var el = $('#fl-dir');
    if (!el) return;
    var f = $('#fl-file') && $('#fl-file').value.trim().split('\n')[0].trim() || '';
    if (!f) {
      el.textContent = '源文件填 Word 就填进 Excel，填 Excel 就填进 Word 表格——方向看文件本身，不用选。';
    } else if (flRev()) {
      el.textContent = '方向：Excel → Word 表格（源文件是 Excel，拿着它的数据去填 Word 里的表）。';
    } else {
      el.textContent = '方向：Word → Excel（源文件是 Word，把它的表格内容填进 Excel 模板）。';
    }
  }
  on('[data-run="fill"]', 'click', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee41() {
    var f;
    return _regenerator().w(function (_context41) {
      while (1) switch (_context41.n) {
        case 0:
          f = $('#fl-file') && $('#fl-file').value.trim() || '';
          if (f) {
            _context41.n = 1;
            break;
          }
          return _context41.a(2, log('先选源文件', 'l-err'));
        case 1:
          _context41.n = 2;
          return run('表格互填', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee40() {
            return _regenerator().w(function (_context40) {
              while (1) switch (_context40.n) {
                case 0:
                  _context40.n = 1;
                  return api('/api/fill', {
                    file: f.split('\n')[0].trim(),
                    into: $('#fl-into') && $('#fl-into').value.trim() || '',
                    map: $('#fl-map') && $('#fl-map').value.trim() || '',
                    out: $('#fl-out') && $('#fl-out').value.trim() || '',
                    x2w: flRev()
                  });
                case 1:
                  return _context40.a(2, _context40.v.log);
              }
            }, _callee40);
          })));
        case 2:
          return _context41.a(2);
      }
    }, _callee41);
  })));

  /* ---------- 表格互填：双排对照 ----------
     左边 Word 的列、右边 Excel 的表头，各点一下就配成一对。
     配好的同色，对应关系直接填进「表头对应」，也能一键复制。 */

  var CMP_COLORS = ['#12a594', '#e8863c', '#5b8def', '#c2579e', '#8a6bd1', '#2f9e44', '#c9a227', '#e05a5a'];
  var cmpData = {
    word: [],
    excel: []
  };
  var cmpPairs = []; // [{ w: '号码', e: '序号', c: 0 }]
  var cmpPick = null; // 选中的左边列名
  var cmpTimer = 0;
  var cmpRev = false; // 反向（Excel → Word）时左右两边要换个位置

  var cmpBox = $('#fl-cmp');
  var cmpWord = $('#fl-cmp-word');
  var cmpExcel = $('#fl-cmp-excel');
  var cmpTip = $('#fl-cmp-tip');
  var cmpCopy = $('#fl-cmp-copy');
  var cmpReset = $('#fl-cmp-reset');
  var cmpPairsBox = $('#fl-cmp-pairs');
  var flMap = $('#fl-map');
  function cmpColor(pairs, key, val) {
    var p = pairs.find(function (x) {
      return x[key] === val;
    });
    return p ? CMP_COLORS[p.c % CMP_COLORS.length] : '';
  }
  function cmpPairOfW(name) {
    return cmpPairs.find(function (p) {
      return p.w === name;
    });
  }
  function cmpPairOfE(name) {
    return cmpPairs.find(function (p) {
      return p.e === name;
    });
  }
  function cmpRow(label, sub, n, color, link, sel, sample) {
    var li = document.createElement('li');
    if (sel) li.classList.add('sel');
    if (color) li.classList.add('on');
    var dot = document.createElement('span');
    dot.className = 'cmp-dot';
    if (color) dot.style.background = color;
    var nm = document.createElement('span');
    nm.className = 'cmp-name';
    nm.innerHTML = label;
    if (sample && sample.length) {
      var sm = document.createElement('small');
      sm.className = 'cmp-sample';
      sm.textContent = sample.join(' · ');
      nm.appendChild(sm);
    }
    var cnt = document.createElement('span');
    cnt.className = 'cmp-n';
    cnt.textContent = n ? n + (sub || '') : '';
    li.append(dot, nm, cnt);
    if (link) {
      var lk = document.createElement('span');
      lk.className = 'cmp-link';
      lk.textContent = link;
      li.append(lk);
    }
    return li;
  }
  function cmpRender() {
    if (!cmpWord || !cmpExcel) return;
    cmpWord.innerHTML = '';
    cmpExcel.innerHTML = '';
    if (!cmpData.word.length) {
      var d = document.createElement('div');
      d.className = 'cmp-empty';
      d.textContent = '左边这个文件里没读到表格列';
      cmpWord.appendChild(d);
    }
    cmpData.word.forEach(function (c) {
      var p = cmpPairOfW(c.name);
      var li = cmpRow("<b>".concat(escapeHtml(c.name), "</b>"), ' 条', c.n, p ? CMP_COLORS[p.c % CMP_COLORS.length] : '', p ? '→ ' + p.e : '', cmpPick === c.name, c.sample);
      li.addEventListener('click', function () {
        return cmpClickW(c.name);
      });
      cmpWord.appendChild(li);
    });
    if (!cmpData.excel.length) {
      var _d = document.createElement('div');
      _d.className = 'cmp-empty';
      _d.textContent = '模板里还没读到表头行';
      cmpExcel.appendChild(_d);
    }
    cmpData.excel.forEach(function (c) {
      var p = cmpPairOfE(c.name);
      var label = c.name ? "<span class=\"cmp-n\" style=\"margin-right:6px\">".concat(escapeHtml(c.col), "</span><b>").concat(escapeHtml(c.name), "</b>") : "<span class=\"cmp-n\" style=\"margin-right:6px\">".concat(escapeHtml(c.col), "</span>\uFF08\u7A7A\u8868\u5934\uFF09");
      var li = cmpRow(label, ' 行', c.n, p ? CMP_COLORS[p.c % CMP_COLORS.length] : '', p ? '← ' + p.w : '', false, c.sample);
      li.addEventListener('click', function () {
        return cmpClickE(c.name);
      });
      cmpExcel.appendChild(li);
    });
    if (cmpTip) {
      cmpTip.textContent = cmpPairs.length ? "\u5DF2\u914D\u4E0A ".concat(cmpPairs.length, " \u5BF9") : cmpPick ? "\u5DF2\u9009\u300C".concat(cmpPick, "\u300D\uFF0C\u70B9\u53F3\u8FB9\u4E00\u5217") : '点左边一列，再点右边一列';
      cmpTip.className = 'kindtag' + (cmpPairs.length ? ' ok' : '');
    }
    cmpRenderPairs();
    var hint = $('#fl-cmp-hint');
    if (hint) hint.textContent = cmpRev ? '反向：左边是 Excel 的列，右边是生成 Word 时用的列名；配一对就是改这一列的标题。' : '点中的两列同色，配好的逐条列在下面；上面「表头对应」里你手写过的内容不会被覆盖。';
    if (cmpCopy) cmpCopy.disabled = !cmpPairs.length;
    if (cmpReset) cmpReset.disabled = !cmpPairs.length && !cmpPick;
    cmpSyncMap();
  }
  function escapeHtml(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
      }[c];
    });
  }
  function cmpMapText() {
    // 正向 map 是「Excel 表头=Word 字段」；反向是「Excel 列=Word 列名」，左右正好对调
    return cmpPairs.map(function (p) {
      return cmpRev ? "".concat(p.w, "=").concat(p.e) : "".concat(p.e, "=").concat(p.w);
    }).join(',');
  }
  var cmpAutoMap = ''; // 上一次由程序写进去的内容，用来判断用户有没有手改

  function cmpSyncMap() {
    if (!flMap) return;
    var text = cmpMapText();
    var cur = flMap.value.trim();
    // 用户手写过（和程序上次写的对不上）就不覆盖，配对结果改为列在下面
    if (cur && cur !== cmpAutoMap) return;
    flMap.value = text;
    cmpAutoMap = text;
  }
  function cmpRenderPairs() {
    if (!cmpPairsBox) return;
    cmpPairsBox.innerHTML = '';
    cmpPairsBox.hidden = !cmpPairs.length;
    cmpPairs.forEach(function (p) {
      var li = document.createElement('li');
      var dot = document.createElement('span');
      dot.className = 'pp-dot';
      dot.style.background = CMP_COLORS[p.c % CMP_COLORS.length];
      var tx = document.createElement('span');
      tx.innerHTML = "<b>".concat(escapeHtml(p.e || '（空表头）'), "</b>") + "<span class=\"pp-from\"> \u2190 ".concat(escapeHtml(p.w), "</span>");
      var x = document.createElement('button');
      x.className = 'pp-x';
      x.title = '拆掉这一对';
      x.textContent = '×';
      x.addEventListener('click', function () {
        cmpPairs = cmpPairs.filter(function (o) {
          return o !== p;
        });
        if (cmpPairs.length === 0 && flMap) {
          flMap.value = '';
          cmpAutoMap = '';
        }
        cmpRender();
      });
      li.append(dot, tx, x);
      cmpPairsBox.appendChild(li);
    });
  }
  function cmpFreeColor() {
    var used = new Set(cmpPairs.map(function (p) {
      return p.c % CMP_COLORS.length;
    }));
    for (var i = 0; i < CMP_COLORS.length; i++) if (!used.has(i)) return i;
    return cmpPairs.length % CMP_COLORS.length;
  }
  function cmpClickW(name) {
    if (cmpPick === name) {
      cmpPick = null;
      cmpRender();
      return;
    }
    // 点已配对的左项 = 想改配，先把旧的那对拆掉
    var old = cmpPairOfW(name);
    if (old) cmpPairs = cmpPairs.filter(function (p) {
      return p !== old;
    });
    cmpPick = name;
    cmpRender();
  }
  function cmpClickE(name) {
    if (!cmpPick) {
      // 没先选左边：如果这列已配对，点它就是拆掉
      var old = cmpPairOfE(name);
      if (old) {
        cmpPairs = cmpPairs.filter(function (p) {
          return p !== old;
        });
        cmpRender();
      } else if (cmpTip) cmpTip.textContent = '先在左边点一列';
      return;
    }
    // 一列 Excel 只能对一列 Word，先清掉旧关系
    cmpPairs = cmpPairs.filter(function (p) {
      return p.e !== name && p.w !== cmpPick;
    });
    cmpPairs.push({
      w: cmpPick,
      e: name,
      c: cmpFreeColor()
    });
    cmpPick = null;
    cmpRender();
  }
  function cmpLoad() {
    return _cmpLoad.apply(this, arguments);
  }
  function _cmpLoad() {
    _cmpLoad = _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee81() {
      var f, into, rev, lb, j, t, lt, rt, manual, _t40;
      return _regenerator().w(function (_context82) {
        while (1) switch (_context82.p = _context82.n) {
          case 0:
            if (cmpBox) {
              _context82.n = 1;
              break;
            }
            return _context82.a(2);
          case 1:
            f = $('#fl-file') && $('#fl-file').value.trim().split('\n')[0].trim() || '';
            into = $('#fl-into') && $('#fl-into').value.trim() || '';
            rev = flRev();
            cmpRev = rev;
            lb = $('#fl-into-label');
            if (lb) lb.textContent = rev ? '对照用的 Word（选了才能预览列名）' : '填进哪个 Excel 模板';
            if (!(!f || !into)) {
              _context82.n = 2;
              break;
            }
            cmpBox.hidden = true;
            return _context82.a(2);
          case 2:
            _context82.p = 2;
            _context82.n = 3;
            return api('/api/fill/cols', rev ? {
              file: into,
              into: f
            } : {
              file: f,
              into: into
            });
          case 3:
            j = _context82.v;
            if (rev) {
              t = j.word;
              j.word = j.excel;
              j.excel = t;
            }
            cmpData = {
              word: j.word || [],
              excel: j.excel || []
            };
            lt = $('#fl-cmp-left-title'), rt = $('#fl-cmp-right-title');
            if (lt) lt.textContent = rev ? "Excel \u8868\u5934 \xB7 ".concat(cmpData.word.length, " \u5217") : "Word \u5B57\u6BB5 \xB7 ".concat(cmpData.word.length, " \u5217");
            if (rt) rt.textContent = rev ? "Word \u5217\u540D \xB7 ".concat(cmpData.excel.length, " \u5217") : "Excel \u8868\u5934 \xB7 ".concat(cmpData.excel.length, " \u5217").concat(j.sheet ? '（' + j.sheet + '）' : '');
            cmpBox.hidden = !(cmpData.word.length || cmpData.excel.length);
            cmpSig = cmpNowSig();
            // 已经手写过对应关系的，尽量按文字还原成配对
            manual = flMap && flMap.value.trim() || '';
            if (!cmpPairs.length && manual) {
              manual.split(/[,，;；]/).forEach(function (pair) {
                var bits = pair.split('=');
                if (bits.length < 2) return;
                var left = bits[0].trim(),
                  right = bits[1].trim();
                if (cmpData.word.some(function (c) {
                  return c.name === left;
                }) && cmpData.excel.some(function (c) {
                  return c.name === right;
                })) {
                  cmpPairs.push({
                    w: left,
                    e: right,
                    c: cmpPairs.length
                  });
                }
              });
            }
            cmpRender();
            _context82.n = 5;
            break;
          case 4:
            _context82.p = 4;
            _t40 = _context82.v;
            cmpBox.hidden = true;
          case 5:
            return _context82.a(2);
        }
      }, _callee81, null, [[2, 4]]);
    }));
    return _cmpLoad.apply(this, arguments);
  }
  var cmpSig = '';
  function cmpNowSig() {
    var f = $('#fl-file') && $('#fl-file').value.trim() || '';
    var into = $('#fl-into') && $('#fl-into').value.trim() || '';
    return f + '|' + into + '|' + (flRev() ? '1' : '0');
  }
  function cmpLater() {
    clearTimeout(cmpTimer);
    cmpTimer = setTimeout(function () {
      // 框只是失焦（值没换）就别把已经点好的配对清掉
      if (cmpNowSig() === cmpSig) {
        cmpLoad();
        return;
      }
      cmpPairs = [];
      cmpPick = null;
      cmpLoad();
    }, 420);
  }
  ['#fl-file', '#fl-into'].forEach(function (sel) {
    var el = $(sel);
    if (el) {
      el.addEventListener('input', cmpLater);
      el.addEventListener('change', cmpLater);
    }
  });
  ['#fl-file', '#fl-into'].forEach(function (sel) {
    var el = $(sel);
    if (el) {
      el.addEventListener('input', flDirHint);
      el.addEventListener('change', flDirHint);
    }
  });
  flDirHint();
  on('#fl-cmp-reset', 'click', function () {
    cmpPairs = [];
    cmpPick = null;
    cmpAutoMap = '';
    if (flMap) flMap.value = '';
    cmpRender();
  });
  on('#fl-cmp-copy', 'click', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee42() {
    var text, t, _t13;
    return _regenerator().w(function (_context42) {
      while (1) switch (_context42.p = _context42.n) {
        case 0:
          text = cmpMapText();
          if (text) {
            _context42.n = 1;
            break;
          }
          return _context42.a(2);
        case 1:
          _context42.p = 1;
          _context42.n = 2;
          return navigator.clipboard.writeText(text);
        case 2:
          log("\u5BF9\u5E94\u5173\u7CFB\u5DF2\u590D\u5236\uFF1A".concat(text), 'l-ok');
          if (cmpCopy) {
            cmpCopy.textContent = '已复制';
            setTimeout(function () {
              cmpCopy.textContent = '复制对应关系';
            }, 1500);
          }
          _context42.n = 4;
          break;
        case 3:
          _context42.p = 3;
          _t13 = _context42.v;
          // 老内核可能不给剪贴板权限，退一步用临时框选住
          t = document.createElement('textarea');
          t.value = text;
          document.body.appendChild(t);
          t.select();
          try {
            document.execCommand('copy');
            log("\u5BF9\u5E94\u5173\u7CFB\u5DF2\u590D\u5236\uFF1A".concat(text), 'l-ok');
          } catch (e) {
            log('复制没成功，手动选中上面的「表头对应」也行', 'l-err');
          }
          document.body.removeChild(t);
        case 4:
          return _context42.a(2);
      }
    }, _callee42, null, [[1, 3]]);
  })));

  /* ---------- 文本编码 ---------- */

  var txPaths = [];
  var txInfo = new Map(); // 路径 → 探测结果

  var ENC_CN = {
    'utf-8': 'UTF-8',
    'utf-8-sig': 'UTF-8 BOM',
    'gb18030': 'GBK / GB18030',
    'gbk': 'GBK',
    'cp936': 'CP936',
    'big5': 'BIG5',
    'utf-16-le': 'UTF-16 LE',
    'utf-16-be': 'UTF-16 BE',
    'utf-16': 'UTF-16',
    'utf-32-le': 'UTF-32 LE',
    'utf-32-be': 'UTF-32 BE',
    'cp1252': 'Win-1252',
    'latin-1': 'Latin-1',
    'ascii': 'ASCII'
  };
  function encCn(e) {
    return ENC_CN[e] || String(e || '').toUpperCase();
  }
  function txBadge(p) {
    var b = document.createElement('span');
    var info = txInfo.get(p);
    if (!info || info.pending) {
      b.className = 'encbadge pend';
      b.textContent = '在看…';
      return b;
    }
    if (info.ok === false) {
      b.className = 'encbadge bad';
      b.textContent = info.error || '读不了';
      b.title = info.error || '';
      return b;
    }
    if (info.binary) {
      b.className = 'encbadge bad';
      b.textContent = '不是文本';
      b.title = '里面有大量二进制字节，转码会把它弄坏';
      return b;
    }
    // 编码名词对用户没意义，直接说结论：要修，还是不用管
    var v = info.verdict || 'fix';
    if (v === 'ok') {
      b.className = 'encbadge ok';
      b.textContent = '不用动';
    } else if (v === 'rescue') {
      b.className = 'encbadge ok';
      b.textContent = '能救回来';
    } else if (v === 'broken') {
      b.className = 'encbadge bad';
      b.textContent = '救不回来';
    } else if (v === 'binary') {
      b.className = 'encbadge bad';
      b.textContent = '不是文本';
    } else {
      b.className = 'encbadge warn';
      b.textContent = '要修';
    }
    b.title = [info.say, info.why ? '依据：' + info.why : '', info.preview ? '例：' + info.preview : ''].filter(Boolean).join('\n');
    return b;
  }
  function txSum() {
    var row = $('#tx-sum-row'),
      el = $('#tx-sum');
    if (!row || !el) return;
    var done = txPaths.map(function (p) {
      return txInfo.get(p);
    }).filter(function (x) {
      return x && !x.pending;
    });
    if (!done.length) {
      row.hidden = true;
      return;
    }
    row.hidden = false;
    var cnt = {},
      need = [];
    done.forEach(function (x) {
      if (!x.ok || x.binary) return;
      cnt[x.enc] = (cnt[x.enc] || 0) + 1;
      if (x.enc !== 'utf-8' && x.enc !== 'utf-8-sig') need.push(x.name);
    });
    var fix = done.filter(function (x) {
      return x.ok && !x.binary && x.verdict === 'fix';
    }).length;
    var broken = done.filter(function (x) {
      return x.ok && !x.binary && x.verdict === 'broken';
    }).length;
    // 每段都写成独立的完整字面量，英文版才能整句换掉（词典按整个字符串查表）
    var nfix = done.filter(function (x) {
      return x.ok && !x.binary && x.verdict === 'fix';
    }).length;
    var nres = done.filter(function (x) {
      return x.ok && !x.binary && x.verdict === 'rescue';
    }).length;
    var nbad = done.filter(function (x) {
      return x.ok && !x.binary && x.verdict === 'broken';
    }).length;
    var bits = [];
    if (nfix) bits.push(nfix + ' 个是别的编码，转一下就不乱码');
    if (nres) bits.push(nres + ' 个被存成了乱码字，能按行反推修好');
    if (nbad) bits.push(nbad + ' 个当初就把字顶掉了，救不回来');
    el.textContent = bits.length ? txPaths.length + ' 个文件里 ' + bits.join('；') + '（原件先备份成 .bak）' : txPaths.length + ' 个文件都不用动：它们本来就是好的，' + '看着乱是打开它的软件认错了编码';
  }
  function renderTx() {
    var ul = $('#tx-list');
    if ($('#tx-empty')) $('#tx-empty').hidden = txPaths.length > 0;
    if ($('#tx-count')) $('#tx-count').textContent = txPaths.length;
    if (!ul) return;
    ul.innerHTML = '';
    txPaths.forEach(function (p, i) {
      var li = document.createElement('li');
      var idx = document.createElement('span');
      idx.className = 'idx';
      idx.textContent = i + 1;
      var fn = document.createElement('span');
      fn.className = 'fn';
      fn.textContent = p.split(/[\\/]/).pop();
      fn.title = p;
      var info = txInfo.get(p);
      var sz = document.createElement('span');
      sz.className = 'tx-size';
      sz.textContent = info && info.size ? size(info.size) : '';
      li.append(idx, fn, txBadge(p), sz);
      var rm = document.createElement('button');
      rm.className = 'rm';
      rm.textContent = '×';
      rm.onclick = function () {
        txPaths.splice(i, 1);
        txInfo.delete(p);
        renderTx();
      };
      li.append(rm);
      ul.appendChild(li);
    });
    txSum();
    if (typeof txBtnWord === 'function') txBtnWord();
  }

  // 拖进来/选完立刻探一遍编码，不等点按钮
  function txProbe() {
    return _txProbe.apply(this, arguments);
  }
  function _txProbe() {
    _txProbe = _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee82() {
      var todo, j, _t41;
      return _regenerator().w(function (_context83) {
        while (1) switch (_context83.p = _context83.n) {
          case 0:
            todo = txPaths.filter(function (p) {
              return !txInfo.has(p);
            });
            if (todo.length) {
              _context83.n = 1;
              break;
            }
            renderTx();
            return _context83.a(2);
          case 1:
            todo.forEach(function (p) {
              return txInfo.set(p, {
                pending: true
              });
            });
            renderTx();
            _context83.p = 2;
            _context83.n = 3;
            return api('/api/enc/detect', {
              paths: todo
            });
          case 3:
            j = _context83.v;
            (j.files || []).forEach(function (f) {
              return txInfo.set(f.path, f);
            });
            _context83.n = 5;
            break;
          case 4:
            _context83.p = 4;
            _t41 = _context83.v;
            todo.forEach(function (p) {
              return txInfo.delete(p);
            });
            log('看不清编码：' + _t41.message, 'l-err');
          case 5:
            renderTx();
          case 6:
            return _context83.a(2);
        }
      }, _callee82, null, [[2, 4]]);
    }));
    return _txProbe.apply(this, arguments);
  }
  on('#tx-add', 'click', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee43() {
    var j, _t14;
    return _regenerator().w(function (_context43) {
      while (1) switch (_context43.p = _context43.n) {
        case 0:
          _context43.p = 0;
          _context43.n = 1;
          return dirPick({
            mode: 'files',
            ext: 'txt,csv,tsv,log,md,json,xml,yml,yaml,ini,conf,srt,ass,vtt,html,sql'
          });
        case 1:
          j = _context43.v;
          (j.paths || []).forEach(function (p) {
            if (!txPaths.includes(p)) txPaths.push(p);
          });
          _context43.n = 2;
          return txProbe();
        case 2:
          _context43.n = 4;
          break;
        case 3:
          _context43.p = 3;
          _t14 = _context43.v;
          log(_t14.message, 'l-err');
        case 4:
          return _context43.a(2);
      }
    }, _callee43, null, [[0, 3]]);
  })));
  on('#tx-clear', 'click', function () {
    txPaths.length = 0;
    txInfo.clear();
    renderTx();
  });

  // 编码在拖进来的时候就报了（txProbe），这个按钮只干一件事：按选定的编码写回文件
  on('[data-run="text"]', 'click', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee45() {
    return _regenerator().w(function (_context45) {
      while (1) switch (_context45.n) {
        case 0:
          if (txPaths.length) {
            _context45.n = 1;
            break;
          }
          return _context45.a(2, log('先把文本文件加进来', 'l-err'));
        case 1:
          _context45.n = 2;
          return run('写回文件', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee44() {
            return _regenerator().w(function (_context44) {
              while (1) switch (_context44.n) {
                case 0:
                  _context44.n = 1;
                  return api('/api/enc', {
                    paths: txPaths,
                    convert: true,
                    to: 'auto',
                    // 转成什么由程序判断，不问用户
                    newline: 'keep' // 原来 CRLF 的还 CRLF，不擅自改
                  });
                case 1:
                  return _context44.a(2, _context44.v.log);
              }
            }, _callee44);
          })));
        case 2:
          txInfo.clear(); // 写回后编码变了，重新报一遍
          txProbe();
        case 3:
          return _context45.a(2);
      }
    }, _callee45);
  })));

  /* ---------- 打包 ---------- */

  on('[data-run="zipmake"]', 'click', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee47() {
    var raw, paths, pw, on, fmt;
    return _regenerator().w(function (_context47) {
      while (1) switch (_context47.n) {
        case 0:
          raw = $('#zip-paths') && $('#zip-paths').value.trim() || '';
          if (raw) {
            _context47.n = 1;
            break;
          }
          return _context47.a(2, log('先选要打包的东西', 'l-err'));
        case 1:
          paths = raw.split('\n').map(function (s) {
            return s.trim();
          }).filter(Boolean);
          pw = $('#zip-pw') && $('#zip-pw').value || '';
          on = $('#zip-fmt .seg-btn.is-on');
          fmt = on && on.dataset.fmt || 'zip';
          _context47.n = 2;
          return run('打包', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee46() {
            var j, zp;
            return _regenerator().w(function (_context46) {
              while (1) switch (_context46.n) {
                case 0:
                  _context46.n = 1;
                  return api('/api/zipmake', {
                    paths: paths,
                    password: pw,
                    fmt: fmt
                  });
                case 1:
                  j = _context46.v;
                  // 打包成功后立即抹掉密码，不在输入框里留着；失败则保留以便改了重试
                  zp = $('#zip-pw');
                  if (zp) zp.value = '';
                  return _context46.a(2, j.log);
              }
            }, _callee46);
          })));
        case 2:
          return _context47.a(2);
      }
    }, _callee47);
  })));

  /* ---------- 本机状况 ---------- */

  // 一整块文字 → 键值列表，省得看一堆等号
  function renderKv(el, text) {
    if (!el) return;
    el.innerHTML = '';
    String(text).split('\n').forEach(function (ln) {
      var s = ln.trim();
      if (!s) return;
      if (s === '运行环境' || s === '硬件与系统') return; // 卡片标题已经写了，不重复
      var m = s.match(/^([^：:]{1,16})[：:]\s*(.+)$/);
      var row = document.createElement('div');
      row.className = 'kv-row';
      if (m) {
        var k = document.createElement('span');
        k.className = 'kv-k';
        k.textContent = m[1].trim();
        var v = document.createElement('span');
        v.className = 'kv-v';
        v.textContent = m[2].trim();
        row.append(k, v);
      } else {
        row.classList.add('kv-full');
        var _v = document.createElement('span');
        _v.className = 'kv-v';
        _v.textContent = s;
        row.append(_v);
      }
      el.appendChild(row);
    });
  }
  $$('[data-sys]').forEach(function (btn) {
    btn.addEventListener('click', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee49() {
      var what, label, out, text, box, pre, hold;
      return _regenerator().w(function (_context49) {
        while (1) switch (_context49.n) {
          case 0:
            what = btn.dataset.sys;
            label = btn.textContent.trim(); // 自检结果页面上本来就有，不再弹窗
            _context49.n = 1;
            return run(label, /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee48() {
              return _regenerator().w(function (_context48) {
                while (1) switch (_context48.n) {
                  case 0:
                    _context48.n = 1;
                    return api('/api/sysinfo', {
                      what: what,
                      path: $('#sy-path') && $('#sy-path').value.trim() || ''
                    });
                  case 1:
                    return _context48.a(2, _context48.v.log);
                }
              }, _callee48);
            })), {
              silent: true
            });
          case 1:
            out = _context49.v;
            if (out) {
              _context49.n = 2;
              break;
            }
            return _context49.a(2);
          case 2:
            text = typeof out === 'string' ? out : ''; // 自检 / 配置 / 测速的结果直接铺在页面上，省得去翻日志
            box = what === 'envcheck' ? $('#check-out') : what === 'sysinfo' ? $('#sys-out') : what === 'diskspeed' ? $('#ds-out') : null;
            pre = what === 'envcheck' ? $('#check-text') : what === 'sysinfo' ? $('#sys-text') : what === 'diskspeed' ? $('#ds-text') : null;
            if (box && pre && text) {
              renderKv(pre, text);
              box.hidden = false;
              hold = what === 'envcheck' ? $('#check-hold') : what === 'sysinfo' ? $('#sys-hold') : what === 'diskspeed' ? $('#ds-hold') : null;
              if (hold) hold.hidden = true;
            }
            if (text) dockSummary(label, text); // 测速/自检这种，摘要比第一行有用
          case 3:
            return _context49.a(2);
        }
      }, _callee49);
    })));
  });

  /* ---------- 后台运行 ---------- */
  var conSeq = 0;
  function setConState(running) {
    var el = $('#con-state');
    if (!el) return;
    // 这行每 600ms 刷一次，交给语言包直接出词，别让翻译层在后面追着改，
    // 否则英文界面会一直"空闲 / Idle"来回闪。
    var t = function t(s) {
      return window.FTLang && FTLang.T ? FTLang.T(s) : s;
    };
    el.textContent = running ? t('正在跑') : t('空闲');
    el.className = 'kindtag' + (running ? ' ok' : '');
  }
  function conAppend(text) {
    var box = $('#con-out');
    if (!box || !text) return;
    var lines = text.split('\n');
    lines.forEach(function (ln, i) {
      if (ln === '__DONE__') {
        setConState(false);
        return;
      }
      if (!ln) {
        if (i === lines.length - 1) return;
      }
      var d = document.createElement('div');
      var cls = '';
      if (ln.startsWith('> ')) cls = 'cl-cmd';else if (/\[错误\]|\[失败\]|出错|不对|没有|找不到/.test(ln)) cls = 'cl-er';else if (/\[完成\]|\[OK\]|完成|成功/.test(ln)) cls = 'cl-ok';else if (/^\s{2,}|^—/.test(ln)) cls = 'cl-dim';
      if (cls) d.className = cls;
      d.textContent = ln || ' ';
      box.appendChild(d);
    });
    box.scrollTop = box.scrollHeight;
  }
  function pollConsole() {
    return _pollConsole.apply(this, arguments);
  }
  function _pollConsole() {
    _pollConsole = _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee83() {
      var j, _t42;
      return _regenerator().w(function (_context84) {
        while (1) switch (_context84.p = _context84.n) {
          case 0:
            _context84.p = 0;
            _context84.n = 1;
            return api('/api/console/poll', {
              since: conSeq
            });
          case 1:
            j = _context84.v;
            if (j.text) {
              conSeq = j.seq;
              conAppend(j.text);
            } else if (j.seq > conSeq) conSeq = j.seq;
            setConState(!!j.running);
            _context84.n = 3;
            break;
          case 2:
            _context84.p = 2;
            _t42 = _context84.v;
          case 3:
            return _context84.a(2);
        }
      }, _callee83, null, [[0, 2]]);
    }));
    return _pollConsole.apply(this, arguments);
  }
  setInterval(pollConsole, 600);
  pollConsole();
  on('#con-cmd', 'keydown', /*#__PURE__*/function () {
    var _ref54 = _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee50(e) {
      var v, _t15;
      return _regenerator().w(function (_context50) {
        while (1) switch (_context50.p = _context50.n) {
          case 0:
            if (!(e.key !== 'Enter')) {
              _context50.n = 1;
              break;
            }
            return _context50.a(2);
          case 1:
            v = e.target.value.trim();
            if (v) {
              _context50.n = 2;
              break;
            }
            return _context50.a(2);
          case 2:
            e.target.value = '';
            _context50.p = 3;
            _context50.n = 4;
            return api('/api/console/run', {
              cmd: v
            });
          case 4:
            _context50.n = 6;
            break;
          case 5:
            _context50.p = 5;
            _t15 = _context50.v;
            log(_t15.message, 'l-err');
          case 6:
            return _context50.a(2);
        }
      }, _callee50, null, [[3, 5]]);
    }));
    return function (_x14) {
      return _ref54.apply(this, arguments);
    };
  }());
  on('#con-clear', 'click', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee51() {
    var box, _t16;
    return _regenerator().w(function (_context51) {
      while (1) switch (_context51.p = _context51.n) {
        case 0:
          _context51.p = 0;
          _context51.n = 1;
          return api('/api/console/clear', {});
        case 1:
          box = $('#con-out');
          if (box) box.innerHTML = '';
          conSeq = 0;
          _context51.n = 3;
          break;
        case 2:
          _context51.p = 2;
          _t16 = _context51.v;
          log(_t16.message, 'l-err');
        case 3:
          return _context51.a(2);
      }
    }, _callee51, null, [[0, 2]]);
  })));
  on('#con-help', 'click', function () {
    conAppend('\n常用：\n' + '  scan "E:\\备份"                     看这个文件夹被什么占着\n' + '  imgconv "D:\\照片" --to png         整夹转格式\n' + '  word merge --kind pdf --files a.pdf b.pdf\n' + '  vault new 柜子.fvault "D:\\资料" --password 你的密码\n' + '  mkdir seq --parent "D:\\项目" --count 12\n' + '  doctor                              在本机把所有功能真跑一遍\n');
  });

  /* ---------- 拖到 exe 图标上进来的东西 ---------- */
  // 窗口里拖放拿不到磁盘路径（浏览器的规矩），但拖到图标上可以——
  // 启动器把路径写进 drop.txt，这里取回来，按当前页就位。

  var dropSeq = 0;
  var acted = false; // 用户自己点过导航没有
  $$('.nav-item').forEach(function (a) {
    return a.addEventListener('click', function () {
      acted = true;
    });
  });
  var ZIP_RE = /\.(zip|7z|rar|tar|gz|tgz|bz2|xz)$/i;
  // 装了什么压缩软件，就往这里加它能解的格式；后端也会按文件头再认一遍
  var ARC_EXTS = ['zip', 'zipx', '7z', 'rar', 'tar', 'gz', 'tgz', 'bz2', 'tbz', 'tbz2', 'xz', 'txz', 'zst', 'lz', 'lzma', 'cab', 'iso', 'arj', 'lzh', 'lha', 'alz', '001', 'zpaq', 'wim', 'cpio', 'rpm', 'deb'];
  function isArcPath(p) {
    var m = /\.([A-Za-z0-9]{1,8})$/.exec(p || '');
    return !!m && ARC_EXTS.indexOf(m[1].toLowerCase()) >= 0;
  }
  var PIC_RE = /\.(jpe?g|png|bmp|gif|tiff?|webp)$/i;
  var DOC_RE = /\.(docx?|xlsx?|pdf)$/i;

  // 柜子是「成品」，拖它进来只可能是要解开，不管当前停在哪一页
  // 只有两类东西不用管你停在哪：自家的柜子（拖进来就解锁）、压缩包（拖进来就问解不解）
  function forcedPage(entries) {
    if (!entries.length) return '';
    if (entries.every(function (e) {
      return /\.fvault$/i.test(e.path);
    })) return 'vault';
    if (entries.every(function (e) {
      return !e.isdir && isArcPath(e.path);
    })) return 'unzip';
    return '';
  }

  /* 拖进来的东西该去哪，只看扩展名，不看你现在停在哪一页。
     以前这里带着「这页已经操作过就留在本页」的判断，结果拖两个 Excel
     到图片页，就往图片列表里塞 —— 完全跑偏。 */
  var EXT_KIND = {
    // 只有「合并文档」真能吃的那几种
    doc: ['doc', 'docx', 'xls', 'xlsx', 'pdf', 'ppt', 'pptx'],
    // 纯文本走「文本编码」，塞进合并页它也吃不下去
    text: ['txt', 'md', 'log', 'csv', 'ini', 'json', 'xml', 'yml', 'yaml', 'rtf', 'odt', 'ods', 'et', 'wps', 'html', 'htm', 'srt', 'ass', 'tsv'],
    img: ['jpg', 'jpeg', 'png', 'bmp', 'gif', 'tif', 'tiff', 'webp', 'heic', 'avif'],
    arc: ARC_EXTS,
    aud: ['mp3', 'wav', 'flac', 'ogg', 'oga', 'aiff', 'aif', 'aifc', 'au', 'w64', 'caf', 'voc', 'm4a', 'aac', 'wma', 'opus'],
    vid: ['mp4', 'mkv', 'mov', 'avi', 'wmv', 'flv', 'webm', 'm4v', 'ts', 'mpg', 'mpeg', 'rmvb', '3gp'],
    // 自家柜子文件，不写在这里日志会标「(不认识)」，看着像识别失败
    vault: ['fvault']
  };
  function hasExt(p) {
    return /\.[A-Za-z0-9]{1,8}$/.test(p || '');
  }
  function kindOf(p) {
    var m = /\.([A-Za-z0-9]+)$/.exec(p || '');
    if (!m) return ''; // 没扩展名就是认不出，别默认当文档
    var e = m[1].toLowerCase();
    for (var k in EXT_KIND) if (EXT_KIND[k].indexOf(e) >= 0) return k;
    return ''; // 有扩展名但不认识
  }

  // 返回页面名；返回空串表示「这东西没有对应功能」，别硬塞进某一页
  function pageForDrop(entries) {
    var list = entries || [];
    var first = list[0] || {};
    var p = first.path || '';
    if (/\.(fvault|toolenc|ftenc)$/i.test(p)) return 'vault';

    // 文件夹（或者路径没有扩展名的）当成要打包的东西
    var files = list.filter(function (e) {
      return !e.isdir && hasExt(e.path);
    });
    var dirs = list.filter(function (e) {
      return e.isdir || !hasExt(e.path);
    });
    if (!files.length && dirs.length) return 'unzip';
    if (!files.length) return '';
    var kinds = files.map(function (f) {
      return kindOf(f.path);
    });

    // 一水儿同一种
    if (kinds.every(function (k) {
      return k === kinds[0];
    })) {
      var k = kinds[0];
      if (k === 'doc') return 'merge';
      if (k === 'text') return 'convert';
      if (k === 'img') return 'convert';
      if (k === 'arc') return 'unzip';
      if (k === 'aud' || k === 'vid') return 'convert';
      return '';
    }
    // 混着来：文档归文档，图片归图片，音视频归格式转换
    if (kinds.every(function (k) {
      return k === 'doc';
    })) return 'merge';
    if (kinds.every(function (k) {
      return k === 'text';
    })) return 'convert';
    if (kinds.every(function (k) {
      return k === 'img';
    })) return 'convert';
    if (kinds.every(function (k) {
      return k === 'doc' || k === 'text';
    })) return 'merge';
    if (kinds.every(function (k) {
      return k === 'img' || k === 'aud' || k === 'vid';
    })) return 'convert';
    if (kinds.every(function (k) {
      return k === 'aud' || k === 'vid';
    })) return 'convert';
    return '';
  }

  /* 只有"完整路径"才算数。以前 PowerShell 吐出来的 True、
     或者别的什么字符串混进来，会被当成文件塞进列表，最后报"找不到 True"。 */
  function isRealPath(p) {
    return typeof p === 'string' && /^[A-Za-z]:[\\/]|^\\\\|^\//.test(p);
  }

  /* 看着像恢复码：24 位 base32（横线空格不计）。贴进密码框也能直接开。 */
  function looksRecoveryCode(s) {
    var n = (s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    return n.length === 24 && /^[A-Z2-7]{24}$/.test(n);
  }

  /* 拖一个 .fvault 进来，或者点「解锁解出」都走这里：
     问密码 → 开柜 → 错了再问。返回给 run() 的文字。 */
  function openVaultFlow(_x15) {
    return _openVaultFlow.apply(this, arguments);
  }
  function _openVaultFlow() {
    _openVaultFlow = _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee84(box) {
      var name, wrong, i, pw, rec, j, _t43;
      return _regenerator().w(function (_context85) {
        while (1) switch (_context85.p = _context85.n) {
          case 0:
            if (!document.querySelector('.ask-mask')) {
              _context85.n = 1;
              break;
            }
            return _context85.a(2, '');
          case 1:
            name = box.split(/[\\/]/).pop();
            wrong = false;
            i = 0;
          case 2:
            if (!(i < 3)) {
              _context85.n = 10;
              break;
            }
            _context85.n = 3;
            return askPassword([name], wrong, '输入柜子密码', {
              noEmpty: true
            });
          case 3:
            pw = _context85.v;
            if (!(pw === null)) {
              _context85.n = 4;
              break;
            }
            return _context85.a(2, '已经取消，柜子没动');
          case 4:
            if (pw) {
              _context85.n = 5;
              break;
            }
            log('柜子必须有密码才能开', 'l-err');
            return _context85.a(2, '');
          case 5:
            _context85.p = 5;
            rec = looksRecoveryCode(pw) ? pw : null;
            _context85.n = 6;
            return api('/api/vault/open', {
              container: box,
              password: rec ? '' : pw,
              recovery: rec
            });
          case 6:
            j = _context85.v;
            return _context85.a(2, j.log);
          case 7:
            _context85.p = 7;
            _t43 = _context85.v;
            if (!/密码|口令|password|校验|MAC/i.test(_t43.message || '')) {
              _context85.n = 8;
              break;
            }
            wrong = true;
            return _context85.a(3, 9);
          case 8:
            throw _t43;
          case 9:
            i++;
            _context85.n = 2;
            break;
          case 10:
            return _context85.a(2, '密码试了三次都不对');
        }
      }, _callee84, null, [[5, 7]]);
    }));
    return _openVaultFlow.apply(this, arguments);
  }
  /* 每页只吃自己那类东西。拖错了要当场说清楚，
     以前是默默塞进去、列表还是空的，看着就像程序没反应。 */
  var ACCEPT = {
    img: {
      re: /\.(jpe?g|png|bmp|gif|tiff?|webp|heic|avif)$/i,
      name: '图片'
    },
    ocr: {
      re: /\.(jpe?g|png|bmp|gif|tiff?|webp|pdf)$/i,
      name: '图片 / PDF'
    },
    convert: {
      re: /\.(mp3|wav|flac|ogg|oga|aiff?|aifc|au|w64|caf|voc|m4a|aac|wma|opus|mp4|mkv|mov|avi|wmv|flv|webm|m4v|ts|rmvb)$/i,
      name: '音频 / 视频'
    },
    merge: {
      re: /\.(docx?|xlsx?|pdf|pptx?)$/i,
      name: 'Word / Excel / PDF / PPT'
    },
    text: null,
    // 编码页什么都能看：先探清楚再说什么能不能转
    split: {
      re: /\.(pdf|docx?|xlsx?|xlsm)$/i,
      name: 'PDF / Word / Excel'
    },
    topdf: {
      re: /\.(docx?|xlsx?|pptx?)$/i,
      name: 'Word / Excel / PPT'
    },
    fill: {
      re: /\.(docx?|xlsx?)$/i,
      name: 'Word 表格或 Excel'
    },
    compare: {
      re: /\.(docx?|xlsx?|xlsm|csv|pdf|txt|md|log|ini)$/i,
      name: 'Word / Excel / PDF / 文本'
    }
  };
  function fillDrop(page, entries, item) {
    var paths = entries.map(function (e) {
      return e.path;
    }).filter(isRealPath);
    if (!paths.length) {
      log('拖进来的不是文件，没认出来（试试从资源管理器里拖文件）', 'l-err');
      return;
    }
    var acc = ACCEPT[page];
    if (acc) {
      var bad = paths.filter(function (p) {
        return !acc.re.test(p);
      });
      if (bad.length) {
        var nm = bad.slice(0, 3).map(function (p) {
          return p.split(/[\\/]/).pop();
        }).join('、');
        log("".concat(nm).concat(bad.length > 3 ? ' 等' : '', "\u4E0D\u662F\u8FD9\u4E00\u9875\u80FD\u5904\u7406\u7684\uFF08\u8FD9\u9875\u53EA\u5403").concat(acc.name, "\uFF09\uFF0C\u6CA1\u653E\u8FDB\u6765"), 'l-err');
        paths = paths.filter(function (p) {
          return acc.re.test(p);
        });
        if (!paths.length) return;
      }
    }
    if (page === 'vault') {
      var box = paths.find(function (p) {
        return /\.fvault$/i.test(p);
      });
      if (box) {
        if ($('#vo-box')) $('#vo-box').value = box;
        $$('.seg-btn').forEach(function (b) {
          return b.classList.toggle('is-on', b.dataset.vtab === 'open');
        });
        if ($('#v-lock')) $('#v-lock').hidden = true;
        if ($('#v-open')) $('#v-open').hidden = false;
        // 拖柜子进来就是要开它，别让用户再点一次按钮；
        // 走 run() 才有人负责结果：成功弹「取出到哪」，失败弹「为什么没打开」
        setTimeout(function () {
          if (typeof openVaultFlow === 'function') run('解锁', function () {
            return openVaultFlow(box);
          });
        }, 160);
      } else {
        if ($('#v-paths')) $('#v-paths').value = paths.join('\n');
        if (typeof autoVaultMode === 'function') autoVaultMode();
      }
    } else if (page === 'unzip') {
      // 压缩包进「解压」框，文件夹和普通文件进「打包压缩」框
      var arcs = [],
        others = [];
      paths.forEach(function (p) {
        (isArcPath(p) ? arcs : others).push(p);
      });
      if (arcs.length && $('#uz-paths')) $('#uz-paths').value = arcs.join('\n');
      if (others.length && $('#zip-paths')) $('#zip-paths').value = others.join('\n');
      if (others.length && !arcs.length) log('已填进「打包压缩」，点开始打包就行', 'l-ok');
      // 只拖了压缩包：先把包里有什么摊开看，别闷头就解
      if (arcs.length && !others.length) {
        var ub = $('[data-atab="unzip"]');
        if (ub) ub.click();
        setTimeout(function () {
          return openPeek(arcs[0]);
        }, 160);
      } else if (others.length) {
        var zb = $('[data-atab="zip"]');
        if (zb) zb.click();
      }
    } else if (page === 'rename') {
      // 文件夹 → 整目录改；一堆文件 → 只改这几个。先分好，才判断表格是干嘛的。
      var dirs = (entries || []).filter(function (e) {
        return e.isdir;
      }).map(function (e) {
        return e.path;
      });
      var files = paths.filter(function (p) {
        return !dirs.includes(p);
      });

      // 上面已经有文件夹了，再拖进来一个表格 → 它只能是名单；
      // 上面空着，拖进来的表格就是普通文件，跟别的文件一起改名。
      var sheet = files.find(function (q) {
        return /\.(xlsx|xls|csv)$/i.test(q);
      });
      var hasFolder = !!($('#rn-folder') && $('#rn-folder').value.trim());
      // 松手的位置决定它是什么：丢在「按表格改名」那一行 = 名单，
      // 丢在别处 = 一个待改名的普通文件。老外壳不给坐标，就按老规矩
      // （上面已经有文件夹时默认当名单）兜底。
      var at = dropPoint(item);
      var onSheetRow = at ? inBox($('#rn-xls'), at, 6) : false;
      if ($('#rn-xls')) $('#rn-xls').classList.remove('drop-here');
      if (at && onSheetRow && !sheet) {
        log('这一行只收表格（.xlsx / .xls / .csv）——其它文件丢到别处才是改名', 'l-err');
        return;
      }
      if (sheet && !dirs.length && (onSheetRow || (at ? false : hasFolder))) {
        if (rnXls) rnXls.value = sheet;
        readCells();
        var rest = files.filter(function (p) {
          return p !== sheet;
        });
        if (rest.length) {
          var ta = $('#rn-files');
          if (ta) {
            var have = ta.value.split('\n').map(function (x) {
              return x.trim();
            }).filter(Boolean);
            rest.forEach(function (p) {
              if (!have.includes(p)) have.push(p);
            });
            ta.value = have.join('\n');
            ta.dispatchEvent(new Event('change', {
              bubbles: true
            }));
          }
        }
        log("\u8868\u683C\u5F53\u540D\u5355\u7528\u4E86\uFF1A".concat(sheet.split(/[\\/]/).pop()), 'l-ok');
        invalidate();
        return;
      }
      if (sheet && !dirs.length && !hasFolder && !onSheetRow && byList()) {
        // 文件夹清空了，这张表就不该还当名单挂着，不然拖进来改的是表自己却按名单改
        rnListNames = [];
        if (rnXls) rnXls.value = '';
        syncModeUi();
        paintNames();
      }
      var selfBox = $('#rn-self');
      // 一个文件夹 → 改里面的文件（单个文件夹名你自己手动改更快）
      // 好几个文件夹 → 改这些文件夹自己的名字
      if (selfBox && dirs.length && !files.length && !rnSelfTouched) selfBox.checked = dirs.length > 1;
      if (selfBox && selfBox.checked && dirs.length) {
        var _ta = $('#rn-files');
        if (_ta) {
          var _have = _ta.value.split('\n').map(function (x) {
            return x.trim();
          }).filter(Boolean);
          dirs.forEach(function (p) {
            if (!_have.includes(p)) _have.push(p);
          });
          _ta.value = _have.join('\n');
          _ta.dispatchEvent(new Event('change', {
            bubbles: true
          }));
        }
        if (files.length) log("\u6587\u4EF6\u5939 ".concat(dirs.length, " \u4E2A\u90FD\u52A0\u8FDB\u53BB\u4E86\uFF1B\u8981\u6539\u91CC\u9762\u7684\u6587\u4EF6\uFF0C\u5148\u628A\u300C\u6539\u6587\u4EF6\u5939\u540D\u300D\u53D6\u6D88\u52FE\u9009"), 'l-ok');else log("\u62D6\u8FDB\u6765 ".concat(dirs.length, " \u4E2A\u6587\u4EF6\u5939\uFF0C\u6539\u7684\u662F\u6587\u4EF6\u5939\u81EA\u5DF1\u7684\u540D\u5B57"), 'l-ok');
        return;
      }
      if (files.length) {
        var _ta2 = $('#rn-files');
        if (_ta2) {
          var _have2 = _ta2.value.split('\n').map(function (x) {
            return x.trim();
          }).filter(Boolean);
          files.forEach(function (p) {
            if (!_have2.includes(p)) _have2.push(p);
          });
          _ta2.value = _have2.join('\n');
          _ta2.dispatchEvent(new Event('change', {
            bubbles: true
          }));
        }
        if ($('#rn-folder')) $('#rn-folder').value = '';
        log("\u62D6\u8FDB\u6765 ".concat(files.length, " \u4E2A\u6587\u4EF6\uFF0C\u4E0B\u9762\u9010\u6761\u6539"));
        invalidate();
      } else if (dirs.length) {
        rnDirs = dirs.slice();
        if ($('#rn-folder')) {
          $('#rn-folder').value = dirs[0];
          $('#rn-folder').dispatchEvent(new Event('input', {
            bubbles: true
          }));
          $('#rn-folder').dispatchEvent(new Event('change', {
            bubbles: true
          }));
        }
        if ($('#rn-files')) $('#rn-files').value = '';
        rnDirHint();
        invalidate(); // 拖进来就立刻扫一遍，别让预览空着等
        if (dirs.length > 1) log("\u62D6\u8FDB\u6765 ".concat(dirs.length, " \u4E2A\u6587\u4EF6\u5939\uFF0C\u5E8F\u53F7\u4ECE\u7B2C\u4E00\u4E2A\u6587\u4EF6\u5939\u63A5\u7740\u5F80\u4E0B\u6392"), 'l-ok');
      }
    } else if (page === 'convert') {
      // 音乐 / 视频、图片、纯文本现在都在这一页，按拖进来的东西自己挑标签
      var kindsAll = paths.map(function (p) {
        return kindOf(p);
      });
      if (kindsAll.every(function (k) {
        return k === 'img';
      })) {
        g_ctab = 'img';
        switchSub('#p-convert', 'img', 'cv-img');
        paths.forEach(function (p) {
          if (!imPaths.includes(p)) imPaths.push(p);
        });
        renderImg();
      } else if (kindsAll.every(function (k) {
        return k === 'text';
      })) {
        g_ctab = 'text';
        switchSub('#p-convert', 'text', 'cv-text');
        paths.forEach(function (p) {
          if (!txPaths.includes(p)) txPaths.push(p);
        });
        txProbe();
      } else {
        g_ctab = 'audio';
        switchSub('#p-convert', 'audio', 'cv-audio');
        paths.forEach(function (p) {
          if (!cvPaths.includes(p)) cvPaths.push(p);
        });
        renderCv();
      }
    } else if (page === 'ocr') {
      ocAdd(paths);
      log("\u52A0\u8FDB\u6765 ".concat(paths.length, " \u4E2A\uFF0C\u70B9\u300C\u5F00\u59CB\u8BC6\u522B\u300D\u5C31\u884C"), 'l-ok');
    } else if (page === 'merge') {
      var skipped = 0;
      paths.forEach(function (p) {
        if (!KIND_BY_EXT[extOf(p)]) {
          skipped++;
          return;
        }
        if (mfiles.some(function (f) {
          return f.path === p;
        })) return;
        mfiles.push({
          path: p,
          size: 0
        });
      });
      if (skipped) log("\u5408\u5E76\u4E0D\u4E86 PPT\uFF08".concat(skipped, " \u4E2A\u6CA1\u653E\u8FDB\u6765\uFF09\uFF0CPPT \u7528\u300C\u683C\u5F0F\u8F6C\u6362 \u2192 \u6587\u6863\u8F6C PDF\u300D"), 'l-err');
      renderMerge();
    } else if (page === 'mkdir') {
      // 表格 → 当名单读；文件夹 → 当"建在哪"
      var xls = paths.find(function (p) {
        return /\.(xlsx|xls|csv)$/i.test(p);
      });
      if (xls) {
        if ($('#mk-xls')) $('#mk-xls').value = xls;
        loadXlsNames(xls);
      } else if ($('#mk-parent')) {
        $('#mk-parent').value = entries[0].path;
      }
    } else if (page === 'compare') {
      // 拖进来两个：先来的进左（原稿），后来的进右（改后的）
      var a = $('#cp-a'),
        b = $('#cp-b');
      var _files = paths.slice(0, 2);
      if (a && !a.value.trim() && _files[0]) a.value = _files[0];
      if (b && !b.value.trim()) {
        var used = a ? a.value.trim() : '';
        var _rest = _files.filter(function (q) {
          return q !== used;
        });
        if (_rest[0]) b.value = _rest[0];
      }
    } else if (page === 'scan') {
      resetScan(); // 换了目标文件夹，旧结果别赖着
      if ($('#scan-path')) $('#scan-path').value = entries[0].path;
    } else if (page === 'topdf') {
      paths.forEach(function (p) {
        if (!tpPaths.includes(p)) tpPaths.push(p);
      });
      renderTp();
    } else if (page === 'split') {
      var one = paths[0] || '';
      var low = one.toLowerCase();
      var docs = paths.filter(function (q) {
        return /\.docx$/i.test(q);
      });
      if (docs.length) {
        // 拖进来几个就拆几个，以前只认第一个，第二份等于白拖。
        if ($('#ws-file')) $('#ws-file').value = docs.join('\n');
        var t = $('[data-stab="word"]');
        if (t) t.click();
        log("\u62D6\u8FDB\u6765 ".concat(docs.length, " \u4E2A Word\uFF0C\u5207\u5230\u300CWord\u300D\u9875"), 'l-ok');
      } else if (/\.xlsx?$|\.xlsm$/.test(low)) {
        if ($('#xs-file')) $('#xs-file').value = one;
        var _t17 = $('[data-stab="excel"]');
        if (_t17) _t17.click();
        log('拖进来 1 个 Excel，切到「Excel」页', 'l-ok');
      } else if ($('#sp-file')) {
        $('#sp-file').value = one;
        var _t18 = $('[data-stab="pdf"]');
        if (_t18) _t18.click();
      }
    } else if (page === 'fill') {
      // 源文件空着就放源文件，已经有源文件就往模板里放
      var src = $('#fl-file'),
        tpl = $('#fl-into');
      var full = 0;
      paths.forEach(function (p) {
        // 哪个空就填哪个：源文件有了就填模板，模板有了就回头填源文件
        if (src && !src.value.trim()) src.value = p;else if (tpl && !tpl.value.trim()) tpl.value = p;else full++;
      });
      [src, tpl].forEach(function (el) {
        if (el) {
          el.dispatchEvent(new Event('input', {
            bubbles: true
          }));
          xSync(el.id);
        }
      });
      if (full) log('两个框都满了，要换哪个先点它右边的 ×', 'l-err');else log('已填入：' + ['源文件', '模板'].filter(function (_, i) {
        return [src, tpl][i] && [src, tpl][i].value.trim();
      }).join(' + '), 'l-ok');
    } else {
      // 没有再静默吞掉：说清楚这页接不住，别让人以为程序没反应
      log("\u300C".concat((META[page] || ['这一页', ''])[0], "\u300D\u6536\u4E0D\u4E86\u62D6\u8FDB\u6765\u7684\u6587\u4EF6"), 'l-err');
    }
  }
  var _lastDropSig = '',
    _lastDropAt = 0;
  // 把外壳报上来的落点换算成页面坐标。外壳给的是客户区物理像素 + 当时的缩放比，
  // 网页这边要的是 CSS 像素，直接除一下就是。
  function dropPoint(item) {
    if (!item || typeof item.px !== 'number' || typeof item.py !== 'number') return null;
    var dpr = item.dpr || window.devicePixelRatio || 1;
    return {
      x: item.px / dpr,
      y: item.py / dpr
    };
  }

  // 点在不在这个控件上（四周放宽几像素，贴着边松手也算）
  function inBox(el, pt, pad) {
    if (!el || !pt) return false;
    var r = el.getBoundingClientRect();
    var m = pad == null ? 6 : pad;
    return pt.x >= r.left - m && pt.x <= r.right + m && pt.y >= r.top - m && pt.y <= r.bottom + m;
  }

  // 拖到「按表格改名」那一行上方时点亮它，让人知道松手会发生什么
  function markSheetRow(pt) {
    var box = $('#rn-xls');
    if (!box) return;
    var on = inBox(box, pt, 4);
    box.classList.toggle('drop-here', on);
    if (on && !box.__dropTip) {
      box.__dropTip = 1;
    }
  }
  function handleDrop(item) {
    var entries = item.entries || (item.paths || []).map(function (p) {
      return {
        path: p,
        isdir: false
      };
    });
    entries = entries.filter(function (e) {
      return isRealPath(e.path);
    });
    if (!entries.length) {
      log('拖进来的不是文件，没认出来（试试从资源管理器里拖文件）', 'l-err');
      return;
    }
    // 外壳会同时走 WebMessage 即时推送和 drop.txt 轮询两条通道，
    // 同一批文件可能在几秒内各到一次，这里按路径签名短期去重，避免重复填充。
    var sig = entries.map(function (e) {
      return e.path;
    }).sort().join('|');
    var nowMs = Date.now();
    if (sig === _lastDropSig && nowMs - _lastDropAt < 3000) return;
    _lastDropSig = sig;
    _lastDropAt = nowMs;
    // 按菜单栏来：你停在哪一页，拖进去就进哪一页。
    // 只有 .fvault 例外（那是自家柜子，拖进来就是要解密，直接跳到保险柜）。
    // 以前是按扩展名乱跳，拖个 Excel 想压缩却飞去了「合并成一份」。
    // 容器页（批量处理 / 压缩解压）按里面当前选中的那一格来
    var here = g_page;
    if (here === 'batch') here = g_sub || 'merge';
    if (here === 'arc') here = 'unzip'; // 解压页自己会按包/普通文件分流
    // 格式转换页有两个标签：停在「文档转 PDF」就把 Office 文件留给它，
    // 不能按「音频/视频」那套白名单把 docx 当外人挡回去（以前就是这么丢的）
    if (here === 'convert') {
      var onTab = document.querySelector('#p-convert .seg-btn.is-on');
      if (onTab && onTab.dataset.ctab === 'topdf') here = 'topdf';
    }
    var CUR_OK = ['merge', 'vault', 'unzip', 'rename', 'convert', 'topdf', 'ocr', 'split', 'fill', 'mkdir', 'scan', 'compare'];
    var page = forcedPage(entries) || (CUR_OK.indexOf(here) >= 0 ? here : pageForDrop(entries));
    if (!page) {
      var bad = entries.slice(0, 3).map(function (e) {
        return e.path.split(/[\\/]/).pop();
      }).join('、');
      log("\u8FD9\u51E0\u4E2A\u7C7B\u578B\u8FD8\u6CA1\u6709\u5BF9\u5E94\u529F\u80FD\uFF1A".concat(bad).concat(entries.length > 3 ? ' …' : ''), 'l-err');
      return;
    }
    // 子页不属于独立菜单，不能拿它去 go()，否则整页会切空
    var SUB_OF = {
      merge: 'batch',
      rename: 'batch',
      mkdir: 'batch',
      unzip: 'arc',
      topdf: 'convert'
    };
    if (SUB_OF[page]) {
      if (g_page !== SUB_OF[page]) go(SUB_OF[page]);
      if (SUB_OF[page] === 'batch') {
        g_sub = page;
        switchSub('#p-batch', page, 'p-' + page);
      }
      if (page === 'topdf') {
        var tb = document.querySelector('#p-convert .seg-btn[data-ctab="topdf"]');
        if (tb && !tb.classList.contains('is-on')) tb.click();
      }
    } else if (page !== g_page) {
      go(page);
    }
    fillDrop(page, entries, item);
    var KIND_CN = {
      doc: '文档',
      text: '文本',
      img: '图片',
      arc: '压缩包',
      aud: '音乐',
      vid: '视频',
      vault: '柜子'
    };
    var seen = entries.slice(0, 4).map(function (e) {
      var nm = e.path.split(/[\\/]/).pop();
      var k = e.isdir || !hasExt(e.path) ? '文件夹' : KIND_CN[kindOf(e.path)] || '不认识';
      return "".concat(nm, "(").concat(k, ")");
    }).join('、');
    log("\u62D6\u8FDB\u6765 ".concat(entries.length, " \u9879\uFF1A").concat(seen).concat(entries.length > 4 ? ' …' : '', " \u2192 \u300C").concat((META[page] || ['', ''])[0], "\u300D"), 'l-ok');
  }
  function pollDrop() {
    return _pollDrop.apply(this, arguments);
  }
  function _pollDrop() {
    _pollDrop = _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee85() {
      var j, _t44;
      return _regenerator().w(function (_context86) {
        while (1) switch (_context86.p = _context86.n) {
          case 0:
            _context86.p = 0;
            _context86.n = 1;
            return api('/api/drop/poll');
          case 1:
            j = _context86.v;
            (j.items || []).forEach(function (it) {
              if (it.seq > dropSeq) {
                dropSeq = it.seq;
                handleDrop(it);
              }
            });
            _context86.n = 3;
            break;
          case 2:
            _context86.p = 2;
            _t44 = _context86.v;
          case 3:
            return _context86.a(2);
        }
      }, _callee85, null, [[0, 2]]);
    }));
    return _pollDrop.apply(this, arguments);
  }
  pollDrop();
  setInterval(pollDrop, 1500);

  /* ---------- 窗口本体推来的文件（真路径） ----------
     拖进窗口时，Windows 把路径交给窗口（C 那层），窗口再推给这里。
     网页自己是拿不到磁盘路径的，这是唯一能拿到真路径的办法。 */
  if (window.chrome && window.chrome.webview && typeof window.chrome.webview.addEventListener === 'function') {
    window.chrome.webview.addEventListener('message', function (e) {
      var d = e && e.data;
      if (typeof d === 'string') {
        try {
          d = JSON.parse(d);
        } catch (_unused3) {
          return;
        }
      }
      if (!d) return;
      if (d.type === 'drag-enter') {
        showVeil(true);
        return;
      }
      if (d.type === 'drag-over') {
        markSheetRow(dropPoint(d));
        return;
      }
      if (d.type === 'drag-leave') {
        showVeil(false);
        var b = $('#rn-xls');
        if (b) b.classList.remove('drop-here');
        return;
      }
      if (d.type === 'drop' && d.entries && d.entries.length) {
        showVeil(false);
        handleDrop(d);
      }
    });
  }

  /* ---------- 右上角：后台抽屉 ---------- */
  var drawer = $('#drawer-console');
  var dmask = $('#drawer-mask');
  function openDrawer(on) {
    if (!drawer) return;
    drawer.classList.toggle('is-open', on);
    if (dmask) dmask.classList.toggle('is-on', on);
    drawer.setAttribute('aria-hidden', on ? 'false' : 'true');
    if (on) {
      if ($('#con-out')) $('#con-out').scrollTop = $('#con-out').scrollHeight;
      // 打开就把光标放进命令框，不用再点一下
      setTimeout(function () {
        var c = $('#con-cmd');
        if (c) c.focus();
      }, 90);
    }
  }
  on('#btn-console', 'click', function () {
    return openDrawer(true);
  });
  on('#con-close', 'click', function () {
    return openDrawer(false);
  });
  on('#drawer-mask', 'click', function () {
    return openDrawer(false);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') openDrawer(false);
  });

  /* ---------- 拖着文件进窗口：整窗亮一下 ---------- */
  var veil = $('#drop-veil');
  var veilTimer = 0;
  function showVeil(on) {
    if (!veil) return;
    clearTimeout(veilTimer);
    if (on) {
      veil.classList.add('is-on');
    } else {
      // 拖到窗口边上会抖动一下，晚一点收，别闪
      veilTimer = setTimeout(function () {
        return veil.classList.remove('is-on');
      }, 60);
    }
  }

  /* ---------- 格式转换 ---------- */
  var cvList = $('#cv-list');
  var cvEmpty = $('#cv-empty');
  var cvCount = $('#cv-count');
  var cvKind = $('#cv-kind');
  var cvPaths = [];
  var AUDIO_RE = /\.(flac|wav|mp3|ogg|oga|aiff?|aifc|au|w64|caf|voc)$/i;
  var VIDEO_RE = /\.(mp4|mkv|mov|avi|wmv|flv|webm|m4v|ts|rmvb)$/i;
  var CV_VIDEO_TO = ['mp4', 'mkv', 'avi', 'mov', 'flv', 'wmv', 'ts', 'gif'];
  var CV_NOTE = {
    mp4: '哪都能播，压得最狠',
    mkv: '只换壳，原画质不重编码',
    avi: '老设备、老播放器都认',
    mov: '苹果和剪辑软件用',
    flv: '老网站、老播放器',
    wmv: 'Windows 老播放器',
    ts: '电视和剪辑中转',
    gif: '无声动图，发聊天用',
    m4a: '只留声音，苹果爱用',
    mp3: '最通用，手机车机都认',
    flac: '无损，体积大',
    wav: '不压缩，做后期用',
    ogg: '小，部分老设备不认',
    aiff: '苹果那套'
  };
  var cvInfo = {
    count: 0,
    bytes: 0,
    seconds: 0,
    w: 0,
    h: 0
  };
  var cvSeq = 0;

  /* 视频的「转完大概多大」：按分辨率给基础码率，质量条再乘系数。
     不重编码的 MKV 直接按原大小报，说了算。 */
  function cvEstimate() {
    var to = (($('#cv-to') || {}).value || 'mp3').toLowerCase();
    var q = Number(($('#cv-q') || {}).value || 75);
    var nVid = cvPaths.filter(function (p) {
      return VIDEO_RE.test(p);
    }).length;
    if (!cvPaths.length) return '转好的放在原文件旁边，不动原文件';
    if (!nVid) return '音频换格式，几乎无损，体积跟原来差不多';
    if (!cvInfo.seconds) return '正在读时长…';
    var secs = cvInfo.seconds;
    var bytes = cvInfo.bytes || 0;
    var h = cvInfo.h || 0;
    var base = h >= 2000 ? 16e6 : h >= 1300 ? 8e6 : h >= 900 ? 4e6 : h >= 600 ? 2.2e6 : 1.2e6;
    var k = Math.pow(q / 75, 1.4); // 75 是默认档
    var est, why;
    if (to === 'mkv') {
      est = bytes * 1.01;
      why = '只换壳，不重编码，一秒一个';
    } else if (to === 'gif') {
      var perSec = q >= 85 ? 420e3 : q >= 60 ? 250e3 : 150e3;
      est = perSec * secs;
      why = 'GIF 动图 · 12 帧';
    } else if (to === 'wmv') {
      est = (Math.max(2, Math.round(q / 12)) * 1e6 + 192e3) * secs / 8;
      why = "WMV \xB7 \u8D28\u91CF ".concat(q);
    } else if (to === 'avi') {
      est = (base * 1.15 * k + 192e3) * secs / 8;
      why = "AVI \xB7 \u8D28\u91CF ".concat(q);
    } else if (to === 'flv') {
      est = (base * 0.9 * k + 128e3) * secs / 8;
      why = "FLV \xB7 \u8D28\u91CF ".concat(q);
    } else if (to === 'ts') {
      est = (base * k + 192e3) * secs / 8 * 1.05;
      why = "TS \xB7 \u8D28\u91CF ".concat(q);
    } else if (to === 'mp4' || to === 'mov') {
      est = (base * k + 192e3) * secs / 8;
      why = "H.264 \xB7 \u8D28\u91CF ".concat(q);
    } else if (to === 'mp3' || to === 'm4a') {
      est = 192e3 * secs / 8;
      why = '只留声音，192 kbps';
    } else {
      return '抽出音轨，只留声音，体积很小';
    }
    est = Math.max(64 * 1024, est);
    var mm = Math.floor(secs / 60),
      ss = Math.round(secs % 60);
    var dur = mm ? "".concat(mm, " \u5206 ").concat(ss, " \u79D2") : "".concat(ss, " \u79D2");
    var up = bytes && est > bytes * 1.05 ? '↑ 比原视频大，' : '';
    return "".concat(size(bytes), " \u2192 \u7EA6 ").concat(size(est), " \xB7 ").concat(up).concat(why, " \xB7 ").concat(dur);
  }

  /* 拖进来的是视频就自动切到 MP4，是音频就别停在视频格式上 */
  function syncCvTarget() {
    var sel = $('#cv-to');
    if (!sel || !cvPaths.length) return;
    var hasVid = cvPaths.some(function (p) {
      return VIDEO_RE.test(p);
    });
    if (hasVid && !CV_VIDEO_TO.includes(sel.value)) sel.value = 'mp4';
    if (!hasVid && CV_VIDEO_TO.includes(sel.value)) {
      var o = _toConsumableArray(sel.options).find(function (x) {
        return x.value === 'mp3';
      });
      if (o) sel.value = 'mp3';
    }
  }
  function paintCv() {
    var est = $('#cv-est');
    if (est) est.textContent = cvEstimate();
    var qrow = $('#cv-qrow'),
      q = $('#cv-q'),
      qv = $('#cv-qv');
    var to = (($('#cv-to') || {}).value || '').toLowerCase();
    var hasVid = cvPaths.some(function (p) {
      return VIDEO_RE.test(p);
    });
    if (qrow) qrow.hidden = !hasVid || !CV_VIDEO_TO.includes(to);
    if (q && qv) qv.textContent = q.value;
    if (q) {
      var off = to === 'mkv';
      q.disabled = off;
      q.style.opacity = off ? .4 : 1;
    }
  }
  var cvSig = '';
  function cvProbe() {
    return _cvProbe.apply(this, arguments);
  }
  function _cvProbe() {
    _cvProbe = _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee86() {
      var vids, sig, my, j, _t45;
      return _regenerator().w(function (_context87) {
        while (1) switch (_context87.p = _context87.n) {
          case 0:
            vids = cvPaths.filter(function (p) {
              return VIDEO_RE.test(p);
            });
            sig = vids.join('|');
            if (!(sig === cvSig)) {
              _context87.n = 1;
              break;
            }
            paintCv();
            return _context87.a(2);
          case 1:
            // 只是排序/删除别的东西，不用再问一遍
            cvSig = sig;
            my = ++cvSeq;
            if (vids.length) {
              _context87.n = 2;
              break;
            }
            cvInfo = {
              count: 0,
              bytes: 0,
              seconds: 0,
              w: 0,
              h: 0
            };
            paintCv();
            return _context87.a(2);
          case 2:
            _context87.p = 2;
            _context87.n = 3;
            return api('/api/vidsize', {
              paths: vids
            });
          case 3:
            j = _context87.v;
            if (!(my !== cvSeq)) {
              _context87.n = 4;
              break;
            }
            return _context87.a(2);
          case 4:
            // 期间又拖了新的，丢掉这次结果
            cvInfo = j || cvInfo;
            _context87.n = 6;
            break;
          case 5:
            _context87.p = 5;
            _t45 = _context87.v;
            cvInfo = {
              count: 0,
              bytes: 0,
              seconds: 0,
              w: 0,
              h: 0
            };
          case 6:
            paintCv();
          case 7:
            return _context87.a(2);
        }
      }, _callee86, null, [[2, 5]]);
    }));
    return _cvProbe.apply(this, arguments);
  }
  function renderCv() {
    if (!cvList) return;
    if (cvEmpty) cvEmpty.hidden = cvPaths.length > 0;
    if (cvCount) cvCount.textContent = cvPaths.length;
    if (cvKind) {
      var audio = cvPaths.filter(function (p) {
        return AUDIO_RE.test(p);
      }).length;
      var video = cvPaths.filter(function (p) {
        return VIDEO_RE.test(p);
      }).length;
      if (!cvPaths.length) {
        cvKind.hidden = true; // 同上，空态那块已经有说明
      } else if (video && !audio) {
        cvKind.hidden = false;
        cvKind.textContent = "\u89C6\u9891 ".concat(video, " \u4E2A");
        cvKind.className = 'kindtag ok';
      } else if (video) {
        cvKind.hidden = false;
        cvKind.textContent = "\u97F3\u9891 ".concat(audio, " \xB7 \u89C6\u9891 ").concat(video);
        cvKind.className = 'kindtag ok';
      } else {
        cvKind.hidden = false;
        cvKind.textContent = "\u97F3\u9891 ".concat(audio, " \u4E2A");
        cvKind.className = 'kindtag ok';
      }
    }
    cvList.innerHTML = '';
    cvPaths.forEach(function (path, i) {
      var li = document.createElement('li');
      var grip = document.createElement('span');
      grip.className = 'grip';
      grip.textContent = '⋮⋮';
      grip.title = '按住拖，换这一条的先后';
      var idx = document.createElement('span');
      idx.className = 'idx';
      idx.textContent = i + 1;
      var fn = document.createElement('span');
      fn.className = 'fn';
      fn.textContent = path.split(/[\\/]/).pop();
      fn.title = path;
      var fmt = document.createElement('span');
      fmt.className = 'fmt';
      var m = path.match(/\.([a-z0-9]+)$/i);
      fmt.textContent = m ? m[1].toUpperCase() : '?';
      var rm = document.createElement('button');
      rm.className = 'rm';
      rm.innerHTML = '<svg><use href="#i-x"/></svg>';
      rm.onclick = function () {
        cvPaths.splice(i, 1);
        renderCv();
      };
      li.append(grip, idx, fn, fmt, rm);
      cvList.appendChild(li);
    });
    syncCvTarget();
    cvNote();
    paintCv();
    cvProbe();
  }
  sortableList(cvList, cvPaths, function () {
    return renderCv();
  });
  on('#cv-add', 'click', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee52() {
    var j, _t19;
    return _regenerator().w(function (_context52) {
      while (1) switch (_context52.p = _context52.n) {
        case 0:
          _context52.p = 0;
          _context52.n = 1;
          return dirPick({
            mode: 'files',
            ext: 'flac,wav,mp3,ogg,aiff,aif,mp4,mkv,mov,avi,wmv'
          });
        case 1:
          j = _context52.v;
          (j.paths || []).forEach(function (p) {
            if (!cvPaths.includes(p)) cvPaths.push(p);
          });
          renderCv();
          _context52.n = 3;
          break;
        case 2:
          _context52.p = 2;
          _t19 = _context52.v;
          log(_t19.message, 'l-err');
        case 3:
          return _context52.a(2);
      }
    }, _callee52, null, [[0, 2]]);
  })));
  on('#cv-clear', 'click', function () {
    cvPaths = [];
    renderCv();
  });
  on('#cv-go', 'click', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee53() {
    var to, out, quality, j, _t20;
    return _regenerator().w(function (_context53) {
      while (1) switch (_context53.p = _context53.n) {
        case 0:
          if (cvPaths.length) {
            _context53.n = 1;
            break;
          }
          return _context53.a(2, log('先把歌拖进来，或者点「添加文件」', 'l-err'));
        case 1:
          to = ($('#cv-to') || {}).value || 'mp3';
          out = (($('#cv-out') || {}).value || '').trim();
          quality = Number(($('#cv-q') || {}).value || 75);
          btnBusy('#cv-go', true, '正在转…');
          _context53.p = 2;
          _context53.n = 3;
          return api('/api/convert', {
            files: cvPaths,
            to: to,
            out: out,
            quality: quality
          });
        case 3:
          j = _context53.v;
          (j.rows || []).forEach(function (r) {
            var pct = r.old ? Math.round(r.new / r.old * 100) : 0;
            log("\u8F6C\u597D ".concat(r.dst.split(/[\\/]/).pop(), "\u3000").concat(size(r.old), " \u2192 ").concat(size(r.new), "\uFF08").concat(pct, "%\uFF09"), 'l-ok');
          });
          (j.failed || []).forEach(function (f) {
            return log("".concat(f[0], "\uFF1A").concat(f[1]), 'l-err');
          });
          if ((j.rows || []).length) log("\u4E00\u5171\u8F6C\u4E86 ".concat(j.rows.length, " \u4E2A"), 'l-ok');
          _context53.n = 5;
          break;
        case 4:
          _context53.p = 4;
          _t20 = _context53.v;
          log(_t20.message, 'l-err');
        case 5:
          _context53.p = 5;
          btnBusy('#cv-go', false, '开始转');
          return _context53.f(5);
        case 6:
          return _context53.a(2);
      }
    }, _callee53, null, [[2, 4, 5, 6]]);
  })));
  renderCv();

  /* 格式代号在下拉里，长说明挪到旁边小字：框只有"MP3"那么宽，箭头自然贴字 */
  function cvNote() {
    var sel = $('#cv-to'),
      n = $('#cv-note');
    if (!sel || !n) return;
    n.textContent = CV_NOTE[sel.value] || '';
  }
  cvNote();
  if ($('#cv-to')) $('#cv-to').addEventListener('change', function () {
    cvNote();
    paintCv();
  });
  if ($('#cv-q')) $('#cv-q').addEventListener('input', paintCv);

  /* 音频格式按这台机器的内核来摆：写不出来的直接摘掉，免得点了才报错 */
  _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee54() {
    var j, can, vcan, sel, _t21;
    return _regenerator().w(function (_context54) {
      while (1) switch (_context54.p = _context54.n) {
        case 0:
          _context54.p = 0;
          _context54.n = 1;
          return api('/api/caps');
        case 1:
          j = _context54.v;
          can = j.audio || [];
          vcan = j.video || [];
          sel = $('#cv-to');
          if (sel) {
            _context54.n = 2;
            break;
          }
          return _context54.a(2);
        case 2:
          _toConsumableArray(sel.options).forEach(function (o) {
            // ffmpeg 也能转音频，两边任意一个认这个格式就留着
            if (vcan.indexOf(o.value) < 0 && can.indexOf(o.value) < 0) o.remove();
          });
          cvNote();
          _context54.n = 4;
          break;
        case 3:
          _context54.p = 3;
          _t21 = _context54.v;
        case 4:
          return _context54.a(2);
      }
    }, _callee54, null, [[0, 3]]);
  }))();

  /* 打包格式按这台机器装了什么来摆：没装的直接灰掉，不给点了才报错 */
  (function () {
    var box = $('#zip-fmt'),
      hint = $('#zip-hint'),
      rf = $('#zip-refresh');
    if (!box) return;
    var btns = _toConsumableArray(box.querySelectorAll('[data-fmt]'));
    btns.forEach(function (b) {
      return b.addEventListener('click', function () {
        if (b.disabled) return;
        btns.forEach(function (o) {
          return o.classList.toggle('is-on', o === b);
        });
      });
    });
    // 每次进这一页都重新问一遍，别拿开机时的旧结论糊弄人
    function loadZipCaps(_x16) {
      return _loadZipCaps.apply(this, arguments);
    }
    function _loadZipCaps() {
      _loadZipCaps = _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee56(refresh) {
        var j, pack, lack, say, _t22;
        return _regenerator().w(function (_context56) {
          while (1) switch (_context56.p = _context56.n) {
            case 0:
              _context56.p = 0;
              _context56.n = 1;
              return api('/api/caps', refresh ? {
                refresh: 1
              } : undefined);
            case 1:
              j = _context56.v;
              pack = j.pack || {
                zip: '内置'
              };
              lack = [];
              btns.forEach(function (b) {
                var fmt = b.dataset.fmt;
                var by = pack[fmt] || '';
                b.disabled = !by;
                if (!by) {
                  b.title = fmt === '7z' ? '没找到 7-Zip 或 Bandizip 的命令行工具' : 'rar 只有 WinRAR 能打，Bandizip 只能解不能打';
                  lack.push(fmt);
                  if (b.classList.contains('is-on')) {
                    b.classList.remove('is-on');
                    var z = btns.find(function (o) {
                      return o.dataset.fmt === 'zip';
                    });
                    if (z) z.classList.add('is-on');
                  }
                } else {
                  b.title = fmt === 'zip' ? '内置，不依赖任何软件' : '由 ' + by + ' 打包';
                }
              });
              if (hint) {
                say = [];
                if (!pack['7z']) say.push('7z 要 7-Zip 或 Bandizip 的命令行工具（bz.exe），本机没找到');else say.push('7z 由 ' + pack['7z'] + ' 打');
                if (!pack['rar']) say.push('rar 只有 WinRAR 能打，Bandizip 只能解不能打');else say.push('rar 由 ' + pack['rar'] + ' 打');
                hint.textContent = say.join('；') + '。';
              }
              _context56.n = 3;
              break;
            case 2:
              _context56.p = 2;
              _t22 = _context56.v;
              // 探测失败时绝不能把 rar / 7z 全放开：放开了用户一点就是一句报错。
              // 这时只留 zip，它是内置的，不依赖任何外部软件。
              btns.forEach(function (b) {
                if (b.dataset.fmt === 'zip') return;
                b.disabled = true;
                b.title = '没探测到对应的压缩软件，这次只提供 zip';
                if (b.classList.contains('is-on')) {
                  b.classList.remove('is-on');
                  var z = btns.find(function (o) {
                    return o.dataset.fmt === 'zip';
                  });
                  if (z) z.classList.add('is-on');
                }
              });
              if (hint) hint.textContent = '没探测到这台机器装了什么压缩软件，这次只提供 zip（内置，不依赖任何软件）。';
            case 3:
              return _context56.a(2);
          }
        }, _callee56, null, [[0, 2]]);
      }));
      return _loadZipCaps.apply(this, arguments);
    }
    if (rf) rf.addEventListener('click', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee55() {
      var old;
      return _regenerator().w(function (_context55) {
        while (1) switch (_context55.n) {
          case 0:
            rf.disabled = true;
            old = rf.textContent;
            rf.textContent = '正在检测…';
            _context55.n = 1;
            return loadZipCaps(true);
          case 1:
            rf.disabled = false;
            rf.textContent = old;
          case 2:
            return _context55.a(2);
        }
      }, _callee55);
    })));
    document.querySelectorAll('[data-page="arc"]').forEach(function (b) {
      return b.addEventListener('click', function () {
        return loadZipCaps(false);
      });
    });
    loadZipCaps(false);
  })();

  /* ---------- 拦住拖进来的文件 ---------- */
  // 以前要看 dataTransfer.types 里有没有 "Files" 才拦，有些来源那一项是空的，
  // 拦不住，浏览器就直接把这文件当网址打开了（就是"拖进来弹浏览器"）。
  // 现在一律拦死：不让它导航，也不让它弹任何东西。
  // 只拦「从资源管理器拖进来的文件」，列表内部拖动排序（纯文本）要放行，
  // 以前一律 preventDefault，把排序也一起拦死了。
  var killDrag = function killDrag(e) {
    var dt = e.dataTransfer;
    var types = dt && dt.types ? Array.from(dt.types) : [];
    if (!types.includes('Files')) return true; // 内部排序，别管
    e.preventDefault();
    return false;
  };
  ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(function (ev) {
    window.addEventListener(ev, killDrag, true);
    document.addEventListener(ev, killDrag, true);
    document.body.addEventListener(ev, killDrag, false);
  });
  window.addEventListener('drop', function (e) {
    // 列表内部排序的落点不做提示
    if (e.target && e.target.closest && e.target.closest('.preview')) return;
    e.preventDefault();
    var n = e.dataTransfer && e.dataTransfer.files ? e.dataTransfer.files.length : 0;
    log(n ? IN_BROWSER ? "\u62D6\u8FDB\u6765 ".concat(n, " \u4E2A\uFF1A\u6D4F\u89C8\u5668\u8BFB\u4E0D\u5230\u78C1\u76D8\u8DEF\u5F84\u3002\u70B9\u300C\u6DFB\u52A0\u6587\u4EF6\u300D\uFF0C\u6216\u8005\u62D6\u5230\u300CFileToolbox \u6295\u9012\u53E3\u300D\u5C0F\u7A97") : "\u62D6\u8FDB\u6765 ".concat(n, " \u4E2A\uFF1A\u8FD9\u4E00\u5C42\u8BFB\u4E0D\u5230\u78C1\u76D8\u8DEF\u5F84\u3002\u70B9\u300C\u6DFB\u52A0\u6587\u4EF6\u300D\uFF0C\u6216\u8005\u628A\u6587\u4EF6\u62D6\u5230\u684C\u9762\u4E0A\u7684 exe \u56FE\u6807\u4E0A") : IN_BROWSER ? '这里不支持把东西拖进来，用按钮选，或者拖到「FileToolbox 投递口」小窗' : '这里不支持把东西拖进来，用按钮选，或者拖到 exe 图标上', 'l-err');
  }, false);

  /* ---------- 密码框一律不留历史 ----------
     Chromium 看到 placeholder 带"密码"就当密码字段，autocomplete=off 会被忽略，
     下拉的「保存的信息」正好盖住输入框。这里三招一起上：随机 name、off 全写一遍、
     首帧 readonly（自动填充不会往 readonly 里灌），点进去那一下再放开。 */
  function noHist(el) {
    if (!el || el.__noHist) return el;
    el.__noHist = true;
    el.setAttribute('autocomplete', 'new-password');
    el.setAttribute('autocorrect', 'off');
    el.setAttribute('autocapitalize', 'off');
    el.setAttribute('spellcheck', 'false');
    el.setAttribute('data-lpignore', 'true');
    try {
      el.name = 'nh' + Math.random().toString(36).slice(2, 10);
    } catch (e) {}
    if (!el.readOnly) {
      el.readOnly = true;
      var unlock = function unlock() {
        el.readOnly = false;
        try {
          el.name = 'nh' + Math.random().toString(36).slice(2, 10);
        } catch (e) {}
      };
      el.addEventListener('focus', unlock);
      el.addEventListener('pointerdown', unlock, true);
      el.addEventListener('blur', function () {
        el.readOnly = true;
      });
    }
    return el;
  }
  var PW_SEL = '#zip-pw,#v-pw,#vo-pw,#vo-rec,#uz-pw,.pw';
  $$(PW_SEL).forEach(noHist);
  window.__noHist = noHist;

  /* ---------- 解压前先看包里有什么 ---------- */
  var peekPath = '',
    peekItems = [],
    peekSel = new Set(),
    peekOpen = false;
  // 预览时验证通过的密码只留在内存里，按包路径缓存，供紧接着的勾选解压复用；
  // 解压成功立即删除，不落盘、不跨进程。
  var peekPwCache = {};
  function peekRender() {
    var box = $('#uz-pop-list');
    if (!box) return;
    var q = (($('#uz-q') || {}).value || '').trim().toLowerCase();
    var rows = peekItems.filter(function (it) {
      return !q || it.name.toLowerCase().includes(q);
    });
    box.textContent = '';
    var cap = 600;
    rows.slice(0, cap).forEach(function (it) {
      var d = document.createElement('label');
      d.className = 'peek-row' + (it.isdir ? ' is-dir' : '') + (peekSel.has(it.name) ? ' is-sel' : '');
      var cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = peekSel.has(it.name);
      cb.addEventListener('change', function () {
        if (cb.checked) peekSel.add(it.name);else peekSel.delete(it.name);
        d.classList.toggle('is-sel', cb.checked);
        peekStat();
      });
      var nm = document.createElement('span');
      nm.className = 'pk-name';
      nm.textContent = it.name;
      var sz = document.createElement('span');
      sz.className = 'pk-size';
      sz.textContent = it.isdir ? '' : size(it.size);
      d.append(cb, nm, sz);
      box.appendChild(d);
    });
    if (rows.length > cap) {
      var more = document.createElement('p');
      more.className = 'hint-line';
      more.textContent = "\u8FD8\u6709 ".concat(rows.length - cap, " \u9879\u6CA1\u5217\u51FA\u6765\uFF0C\u7528\u4E0A\u9762\u7684\u641C\u7D22\u6846\u7F29\u5C0F\u8303\u56F4");
      box.appendChild(more);
    }
    peekStat();
  }
  function peekStat() {
    var el = $('#uz-pop-count');
    if (el) el.textContent = peekSel.size ? "".concat(peekSel.size, " / ").concat(peekItems.length) : String(peekItems.length);
    var go = $('#uz-pop-go');
    if (go) go.textContent = peekSel.size ? "\u89E3\u51FA\u8FD9 ".concat(peekSel.size, " \u4E2A") : '解出来';
  }
  function closePeek() {
    peekOpen = false;
    var m = $('#uz-pop');
    if (m) m.classList.remove('is-on');
  }

  // 拖进来、点「先看看」都走这里：先列清楚，默认全选，一键就能整包解
  function openPeek(_x17) {
    return _openPeek.apply(this, arguments);
  }
  function _openPeek() {
    _openPeek = _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee87(f) {
      var nm, pw, listed, i, j, ans, noPreviewNote, m, _t46;
      return _regenerator().w(function (_context88) {
        while (1) switch (_context88.p = _context88.n) {
          case 0:
            if (f) {
              _context88.n = 1;
              break;
            }
            return _context88.a(2);
          case 1:
            nm = f.split(/[\\/]/).pop();
            peekPath = f;
            peekSel.clear();
            peekItems = [];
            // 加密包：先输对密码才列内容，避免预览半天、解压时才失败并留下空目录。
            pw = peekPwCache[f] || '';
            listed = false;
            i = 0;
          case 2:
            if (!(i < 4)) {
              _context88.n = 13;
              break;
            }
            j = void 0;
            _context88.p = 3;
            _context88.n = 4;
            return api('/api/arclist', {
              path: f,
              password: pw
            });
          case 4:
            j = _context88.v;
            _context88.n = 6;
            break;
          case 5:
            _context88.p = 5;
            _t46 = _context88.v;
            log('列不出来：' + _t46.message + '（那就直接点「开始解压」整包解）', 'l-err');
            return _context88.a(2);
          case 6:
            if (!j.need_password) {
              _context88.n = 9;
              break;
            }
            _context88.n = 7;
            return askExtractPw(j);
          case 7:
            ans = _context88.v;
            if (!(ans === null)) {
              _context88.n = 8;
              break;
            }
            log('已取消，没有预览这个包', 'l-dim');
            return _context88.a(2);
          case 8:
            pw = ans;
            peekPwCache[f] = pw;
            return _context88.a(3, 12);
          case 9:
            if (!(j.preview === false)) {
              _context88.n = 10;
              break;
            }
            // 有压缩软件但列不了目录（如只有 Bandizip 的 bc.exe）：不弹预览窗、不甩红色错误，
            // 直接告诉用户整包解压即可；单文件会在后端自动平铺。
            noPreviewNote = '当前压缩软件不支持勾选预览，直接点「开始解压」即可，单个文件会自动平铺到压缩包旁边';
            log("".concat(nm, "\uFF1A").concat(j.note || noPreviewNote), 'l-dim');
            return _context88.a(2);
          case 10:
            peekItems = j.items || [];
            if (peekItems.length) {
              _context88.n = 11;
              break;
            }
            log("".concat(nm, "\uFF1A\u8FD9\u4E2A\u5305\u662F\u7A7A\u7684"), 'l-err');
            return _context88.a(2);
          case 11:
            peekItems.forEach(function (it) {
              if (!it.isdir) peekSel.add(it.name);
            });
            if ($('#uz-q')) $('#uz-q').value = '';
            peekRender();
            m = $('#uz-pop');
            if (m) m.classList.add('is-on');
            peekOpen = true;
            log("".concat(nm, "\uFF1A").concat(j.count, " \u9879\uFF0C").concat(size(j.bytes || 0), "\uFF0C\u70B9\u300C\u89E3\u51FA\u8FD9 N \u4E2A\u300D\u5C31\u5F00\u89E3"));
            if (j.encrypted) log("".concat(nm, "\uFF1A\u5BC6\u7801\u6B63\u786E\uFF0C\u5DF2\u5217\u51FA\u5185\u5BB9"), 'l-ok');
            listed = true;
            return _context88.a(3, 13);
          case 12:
            i++;
            _context88.n = 2;
            break;
          case 13:
            if (!listed) log("".concat(nm, "\uFF1A\u5BC6\u7801\u8BD5\u4E86\u56DB\u6B21\u90FD\u4E0D\u5BF9"), 'l-err');
          case 14:
            return _context88.a(2);
        }
      }, _callee87, null, [[3, 5]]);
    }));
    return _openPeek.apply(this, arguments);
  }
  if ($('#uz-peek')) {
    on('#uz-peek', 'click', function () {
      var f = (($('#uz-paths') || {}).value || '').split('\n').map(function (x) {
        return x.trim();
      }).filter(Boolean)[0];
      if (!f) return log('先把压缩包放进上面的框', 'l-err');
      openPeek(f);
    });
    on('#uz-pop-x', 'click', closePeek);
    on('#uz-pop-later', 'click', closePeek);
    on('#uz-pop', 'click', function (e) {
      if (e.target && e.target.id === 'uz-pop') closePeek();
    });
    on('#uz-q', 'input', peekRender);
    on('#uz-pop-all', 'click', function () {
      peekItems.forEach(function (it) {
        if (!it.isdir) peekSel.add(it.name);
      });
      peekRender();
    });
    on('#uz-pop-none', 'click', function () {
      peekSel.clear();
      peekRender();
    });
    on('#uz-pop-go', 'click', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee58() {
      var picked, path, flat;
      return _regenerator().w(function (_context58) {
        while (1) switch (_context58.n) {
          case 0:
            picked = _toConsumableArray(peekSel);
            if (picked.length) {
              _context58.n = 1;
              break;
            }
            return _context58.a(2, log('一个都没勾', 'l-err'));
          case 1:
            path = peekPath;
            flat = !!($('#uz-flat') && $('#uz-flat').checked);
            closePeek();
            _context58.n = 2;
            return run('解压', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee57() {
              var pw, i, j, ans;
              return _regenerator().w(function (_context57) {
                while (1) switch (_context57.n) {
                  case 0:
                    // 预览阶段已验证过密码，直接复用，不再重复弹框。
                    pw = peekPwCache[path] || '';
                    i = 0;
                  case 1:
                    if (!(i < 4)) {
                      _context57.n = 7;
                      break;
                    }
                    _context57.n = 2;
                    return api('/api/arcpick', {
                      path: path,
                      items: picked,
                      out: null,
                      flat: flat,
                      password: pw
                    });
                  case 2:
                    j = _context57.v;
                    if (j.need_password) {
                      _context57.n = 3;
                      break;
                    }
                    delete peekPwCache[path]; // 解压成功，密码用完即清
                    return _context57.a(2, j.log);
                  case 3:
                    _context57.n = 4;
                    return askExtractPw(j);
                  case 4:
                    ans = _context57.v;
                    if (!(ans === null)) {
                      _context57.n = 5;
                      break;
                    }
                    return _context57.a(2, '已经取消，压缩包没动');
                  case 5:
                    pw = ans;
                    peekPwCache[path] = pw;
                  case 6:
                    i++;
                    _context57.n = 1;
                    break;
                  case 7:
                    return _context57.a(2, '密码试了四次都不行');
                }
              }, _callee57);
            })));
          case 2:
            return _context58.a(2);
        }
      }, _callee58);
    })));
  }

  /* ---------- 完成弹窗 ---------- */
  on('#done-ok', 'click', closeFinish);
  on('#done-close', 'click', closeFinish);
  on('#done-mask', 'click', function (e) {
    if (e.target && e.target.id === 'done-mask') closeFinish();
  });
  on('#done-open', 'click', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee59() {
    var m, _t23;
    return _regenerator().w(function (_context59) {
      while (1) switch (_context59.p = _context59.n) {
        case 0:
          if (donePath) {
            _context59.n = 1;
            break;
          }
          return _context59.a(2);
        case 1:
          _context59.p = 1;
          _context59.n = 2;
          return api('/api/reveal', {
            path: donePath
          });
        case 2:
          closeFinish();
          _context59.n = 4;
          break;
        case 3:
          _context59.p = 3;
          _t23 = _context59.v;
          // 别静默：就地显示原因，不然看起来就是"点了没反应"
          m = $('#done-msg');
          if (m) {
            m.textContent = '打不开：' + _t23.message + '（' + donePath + '）';
            m.style.color = 'var(--danger)';
          }
          log('打不开：' + _t23.message, 'l-err');
        case 4:
          return _context59.a(2);
      }
    }, _callee59, null, [[1, 3]]);
  })));

  /* ---------- 日志坞 / 退出 ---------- */

  initDockFold();
  paintRecent();
  paintAllRanges();
  on('#dock-toggle', 'click', function () {
    if (!dock) return;
    setDockFolded(!dock.classList.contains('is-folded'));
  });
  on('#dock-clear', 'click', function () {
    if (!logEl) return;
    logEl.textContent = '';
    logEl.dataset.empty = '1';
    syncDockLast();
  });

  /* ---------- 心跳 ---------- */

  var beatFailed = 0;
  api('/api/ping', {}).catch(function () {}); // 立刻打一次，刷新后才不会被当成窗口关闭
  setInterval(/*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee60() {
    var _t24;
    return _regenerator().w(function (_context60) {
      while (1) switch (_context60.p = _context60.n) {
        case 0:
          _context60.p = 0;
          _context60.n = 1;
          return api('/api/ping', {});
        case 1:
          beatFailed = 0;
          _context60.n = 3;
          break;
        case 2:
          _context60.p = 2;
          _t24 = _context60.v;
          beatFailed++;
          if (beatFailed === 2) log('和后端的连接断了，关掉窗口重新双击 exe', 'l-err');
        case 3:
          return _context60.a(2);
      }
    }, _callee60, null, [[0, 2]]);
  })), 5000);
  window.addEventListener('pagehide', function () {
    try {
      navigator.sendBeacon("/api/bye?t=".concat(encodeURIComponent(TOKEN)));
    } catch (_unused6) {}
  });

  /* ---------- 起手 ---------- */

  _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee61() {
    var info, _t25;
    return _regenerator().w(function (_context61) {
      while (1) switch (_context61.p = _context61.n) {
        case 0:
          if (logEl) logEl.dataset.empty = '1';
          // 整页跳转 / 刷新回来先打个招呼，取消后端可能挂着的待退出定时器
          api('/api/ping').catch(function () {});
          go('batch');
          _context61.p = 1;
          _context61.n = 2;
          return api('/api/info');
        case 2:
          info = _context61.v;
          if ($('#ver')) $('#ver').textContent = "v".concat(info.version);
          setState('就绪', 'ok');
          log("\u754C\u9762\u5C31\u7EEA\uFF0C\u7248\u672C ".concat(info.version, "\uFF0CPython ").concat(info.python), 'l-ok');
          log('选文件用「添加文件」按钮。', 'l-dim');
          // 显示环境自检：视口和缩放比，方便判断界面尺寸有没有对
          try {
            log('视口 ' + innerWidth + '×' + innerHeight + '，缩放比 ' + (devicePixelRatio || 1).toFixed(3) + '，屏幕 ' + screen.width + '×' + screen.height, 'l-dim');
          } catch (_) {}
          _context61.n = 4;
          break;
        case 3:
          _context61.p = 3;
          _t25 = _context61.v;
          setState('连不上', 'bad');
          log('本地服务没响应：' + _t25.message, 'l-err');
        case 4:
          return _context61.a(2);
      }
    }, _callee61, null, [[1, 3]]);
  }))();
})();
