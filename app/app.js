function _regeneratorValues(e) { if (null != e) { var t = e["function" == typeof Symbol && Symbol.iterator || "@@iterator"], r = 0; if (t) return t.call(e); if ("function" == typeof e.next) return e; if (!isNaN(e.length)) return { next: function next() { return e && r >= e.length && (e = void 0), { value: e && e[r++], done: !e }; } }; } throw new TypeError(_typeof(e) + " is not iterable"); }
function _defineProperty(e, r, t) { return (r = _toPropertyKey(r)) in e ? Object.defineProperty(e, r, { value: t, enumerable: !0, configurable: !0, writable: !0 }) : e[r] = t, e; }
function _toPropertyKey(t) { var i = _toPrimitive(t, "string"); return "symbol" == _typeof(i) ? i : i + ""; }
function _toPrimitive(t, e) { if ("object" != _typeof(t) && "function" != typeof t || !t) return t; for (var i, o, r = _toPrimitive.call, n = "undefined" != typeof Symbol && null != (i = t[Symbol.toPrimitive]), f = n ? 1 : 2; f--;) if ((n || "function" == typeof (i = "string" === e == !f ? t.valueOf : t.toString)) && ("object" != _typeof(o = n ? r.call(i, t, e || "default") : r.call(i, t)) && "function" != typeof o || !o)) return o; throw new TypeError(n ? "@@toPrimitive must return a primitive value." : "Cannot convert object to primitive value"); }
function _slicedToArray(r, e) { return _iterableToArrayLimit(r, e) || _unsupportedIterableToArray(r, e) || _nonIterableRest(); }
function _nonIterableRest() { throw new TypeError("Invalid attempt to destructure non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method."); }
function _iterableToArrayLimit(r, l) { var t = null == r ? null : "undefined" != typeof Symbol && r[Symbol.iterator] || r["@@iterator"]; if (Array.isArray(r) && (null == t || t === ("undefined" != typeof Symbol && [][Symbol.iterator]) || t === []["@@iterator"])) return r; if (null != t) { var e, n, i, a, o = [], u = !0, f = !1; try { if (i = (t = t.call(r)).next, 0 === l) { if (Object(t) !== t) return; u = !1; } else for (; !(u = (e = i.call(t)).done) && (o.push(e.value), o.length !== l); u = !0); } catch (r) { f = !0, n = r; } finally { try { if (!u && null != (a = t.return) && (a = a.call(t), Object(a) !== a)) return; } finally { if (f) throw n; } } return o; } }
function _toConsumableArray(r) { var a = _iterableToArray(r); return a === r ? _arrayLikeToArray(r) : a || _unsupportedIterableToArray(r) || _nonIterableSpread(); }
function _nonIterableSpread() { throw new TypeError("Invalid attempt to spread non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method."); }
function _iterableToArray(r) { var e = "undefined" != typeof Symbol && r[Symbol.iterator] || r["@@iterator"]; if (Array.isArray(r) && (null == e || e === ("undefined" != typeof Symbol && [][Symbol.iterator]) || e === []["@@iterator"])) return r; if (null != e) { for (var t, o = [], a = e.call(r); !(t = a.next()).done;) o.push(t.value); return o; } }
function _regenerator() { /*! regenerator-runtime -- Copyright (c) 2014-present, Facebook, Inc. -- license (MIT): https://github.com/babel/babel/blob/main/packages/babel-helpers/LICENSE */ var e, t, r = "function" == typeof Symbol ? Symbol : {}, n = r.iterator || "@@iterator", o = r.toStringTag || "@@toStringTag"; function i(r, n, o, i) { var c = n && n.prototype instanceof Generator ? n : Generator, u = Object.create(c.prototype); return _regeneratorDefine2(u, "_invoke", function (r, n, o) { var i, c, u, f = 0, p = o || [], y = !1, G = { p: 0, n: 0, v: e, a: d, f: d.bind(e, 4), d: function d(t, r) { return i = t, c = 0, u = e, G.n = r, a; } }; function d(r, n) { for (c = r, u = n, t = 0; !y && f && !o && t < p.length; t++) { var o, i = p[t], d = G.p, l = i[2]; r > 3 ? (o = l === n) && (u = i[(c = i[4]) ? 5 : (c = 3, 3)], i[4] = i[5] = e) : i[0] <= d && ((o = r < 2 && d < i[1]) ? (c = 0, G.v = n, G.n = i[1]) : d < l && (o = r < 3 || i[0] > n || n > l) && (i[4] = r, i[5] = n, G.n = l, c = 0)); } if (o || r > 1) return a; throw y = !0, n; } return function (o, p, l) { if (f > 1) throw TypeError("Generator is already running"); for (y && 1 === p && d(p, l), c = p, u = l; (t = c < 2 ? e : u) || !y;) { i || (c ? (c > 1 && (G.n = c < 3 ? -1 : u), d(c, u)) : G.v = u); try { if (f = 2, i) { if (c || (o = "next"), t = i[o]) { if (!(t = t.call(i, u))) throw TypeError("iterator result is not an object"); if (!t.done) return t; u = t.value, c < 2 && (c = 0); } else 1 === c && (t = i.return) && t.call(i), c < 2 && (u = TypeError("The iterator does not provide a '" + o + "' method"), c = 1); i = e; } else if ((t = (y = G.n < 0) ? u : r.call(n, G)) !== a) break; } catch (t) { i = e, c = 1, u = t; } finally { f = 1; } } return { value: t, done: y }; }; }(r, o, i), !0), u; } var a = {}; function Generator() {} function GeneratorFunction() {} function GeneratorFunctionPrototype() {} t = Object.getPrototypeOf; var c = [][n] ? t(t([][n]())) : (_regeneratorDefine2(t = {}, n, function () { return this; }), t), u = GeneratorFunctionPrototype.prototype = Generator.prototype = Object.create(c); function f(e) { return Object.setPrototypeOf ? Object.setPrototypeOf(e, GeneratorFunctionPrototype) : (e.__proto__ = GeneratorFunctionPrototype, _regeneratorDefine2(e, o, "GeneratorFunction")), e.prototype = Object.create(u), e; } return GeneratorFunction.prototype = GeneratorFunctionPrototype, _regeneratorDefine2(u, "constructor", GeneratorFunctionPrototype), _regeneratorDefine2(GeneratorFunctionPrototype, "constructor", GeneratorFunction), GeneratorFunction.displayName = "GeneratorFunction", _regeneratorDefine2(GeneratorFunctionPrototype, o, "GeneratorFunction"), _regeneratorDefine2(u), _regeneratorDefine2(u, o, "Generator"), _regeneratorDefine2(u, n, function () { return this; }), _regeneratorDefine2(u, "toString", function () { return "[object Generator]"; }), (_regenerator = function _regenerator() { return { w: i, m: f }; })(); }
function _regeneratorDefine2(e, r, n, t) { var i = Object.defineProperty; try { i({}, "", {}); } catch (e) { i = 0; } _regeneratorDefine2 = function _regeneratorDefine(e, r, n, t) { function o(r, n) { _regeneratorDefine2(e, r, function (e) { return this._invoke(r, n, e); }); } r ? i ? i(e, r, { value: n, enumerable: !t, configurable: !t, writable: !t }) : e[r] = n : (o("next", 0), o("throw", 1), o("return", 2)); }, _regeneratorDefine2(e, r, n, t); }
function _createForOfIteratorHelper(r, t) { var e = "undefined" != typeof Symbol && r[Symbol.iterator] || r["@@iterator"]; if (!e) { if (Array.isArray(r) || (e = _unsupportedIterableToArray(r)) || t && r && "number" == typeof r.length) { e && (r = e); var _n = 0, F = function F() {}; return { s: F, n: function n() { return _n >= r.length ? { done: !0 } : { done: !1, value: r[_n++] }; }, e: function e(r) { throw r; }, f: F }; } throw new TypeError("Invalid attempt to iterate non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method."); } var o, a = !0, i = !1; return { s: function s() { e = e.call(r); }, n: function n() { var r = e.next(); return a = r.done, r; }, e: function e(r) { i = !0, o = r; }, f: function f() { try { if (!a) { var r = e.return; if (null != r && (r = r.call(e), Object(r) !== r)) throw TypeError("iterator result is not an object"); } } finally { if (i) throw o; } } }; }
function _unsupportedIterableToArray(r, a) { if (r) { if ("string" == typeof r) return _arrayLikeToArray(r, a); var t = {}.toString.call(r).slice(8, -1); return "Object" === t && r.constructor && (t = r.constructor.name), "Map" === t || "Set" === t ? Array.from(r) : "Arguments" === t || /^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(t) ? _arrayLikeToArray(r, a) : void 0; } }
function _arrayLikeToArray(r, a) { (null == a || a > r.length) && (a = r.length); for (var e = 0, n = Array(a); e < a; e++) n[e] = r[e]; return n; }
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
  // 一次操作如果只产出一份、而且用户八成想直接看，后端会给 openFile
  var lastFile = '';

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
  var writeInflight = 0; // 正在飞的写请求数：>0 说明后端在忙，后来的要排队
  function api(_x, _x2) {
    return _api.apply(this, arguments);
  }
  function _api() {
    _api = _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee87(path, body) {
      var isWrite, queued, opt, waitTip, r, _loop2, attempt, j, cand, _t35;
      return _regenerator().w(function (_context88) {
        while (1) switch (_context88.p = _context88.n) {
          case 0:
            isWrite = body !== undefined; // 只有「已经有别的写请求在跑」才算真排队；单个慢活（比如校对 3 秒）
            // 自己就是那条任务，不能提示"上一个还没跑完"。
            queued = isWrite && writeInflight > 0;
            if (isWrite) writeInflight++;
            opt = {
              method: isWrite ? 'POST' : 'GET',
              headers: {
                'X-Token': TOKEN,
                'X-Lang': (document.documentElement.lang || '').toLowerCase().startsWith('en') ? 'en' : 'zh'
              }
            };
            if (isWrite) {
              opt.headers['Content-Type'] = 'application/json';
              opt.body = JSON.stringify(withOut(path, body) || {});
            }
            // 排队 1.2 秒还没轮到，就在状态栏说一声，免得用户以为点漏了又点一遍。
            waitTip = 0;
            if (queued) {
              waitTip = setTimeout(function () {
                setState('排队中', 'busy');
                log('上一个任务还没跑完，这条在后面排队…', 'l-dim');
              }, 1200);
            }
            _context88.p = 1;
            // 本地服务偶尔会被系统调度卡一下，重试两次再判定"真断了"，
            // 别一次抖动就报 Failed to fetch 把人吓一跳。
            _loop2 = /*#__PURE__*/_regenerator().m(function _loop2(attempt) {
              var _t34;
              return _regenerator().w(function (_context87) {
                while (1) switch (_context87.p = _context87.n) {
                  case 0:
                    _context87.p = 0;
                    _context87.n = 1;
                    return fetch(path, opt);
                  case 1:
                    r = _context87.v;
                    return _context87.a(2, 1);
                  case 2:
                    _context87.p = 2;
                    _t34 = _context87.v;
                    if (!(attempt >= 2)) {
                      _context87.n = 3;
                      break;
                    }
                    throw new Error('后台没响应了（可能刚重启），把窗口关掉重新双击 exe 就好');
                  case 3:
                    _context87.n = 4;
                    return new Promise(function (res) {
                      return setTimeout(res, 400 * (attempt + 1));
                    });
                  case 4:
                    return _context87.a(2);
                }
              }, _loop2, null, [[0, 2]]);
            });
            attempt = 0;
          case 2:
            return _context88.d(_regeneratorValues(_loop2(attempt)), 3);
          case 3:
            if (!_context88.v) {
              _context88.n = 4;
              break;
            }
            return _context88.a(3, 5);
          case 4:
            attempt++;
            _context88.n = 2;
            break;
          case 5:
            _context88.p = 5;
            _context88.n = 6;
            return r.json();
          case 6:
            j = _context88.v;
            _context88.n = 8;
            break;
          case 7:
            _context88.p = 7;
            _t35 = _context88.v;
            throw new Error("\u63A5\u53E3 ".concat(path, " \u6CA1\u8FD4\u56DE\u6B63\u5E38\u6570\u636E\uFF08HTTP ").concat(r.status, "\uFF09"));
          case 8:
            if (j.ok) {
              _context88.n = 9;
              break;
            }
            throw new Error(j.error || '没成功，但没给原因');
          case 9:
            // 记下这次产出的位置，完成弹窗里就能直接「打开所在位置」
            // 每次都重算：不给就用空，别让上一次的产物路径串到这一次（会指错地方）
            cand = j.out || j.outdir || j.report || j.container || '';
            lastOut = typeof cand === 'string' ? cand : '';
            lastFile = typeof j.openFile === 'string' ? j.openFile : '';
            return _context88.a(2, j);
          case 10:
            _context88.p = 10;
            clearTimeout(waitTip);
            if (isWrite) writeInflight--;
            return _context88.f(10);
          case 11:
            return _context88.a(2);
        }
      }, _callee87, null, [[5, 7], [1,, 10, 11]]);
    }));
    return _api.apply(this, arguments);
  }
  var thumbUrl = function thumbUrl(p) {
    return "/api/thumb?p=".concat(encodeURIComponent(p), "&t=").concat(encodeURIComponent(TOKEN));
  };
  var bindPageUrl = function bindPageUrl(p, n) {
    return "/api/bindpage?p=".concat(encodeURIComponent(p), "&n=").concat(encodeURIComponent(n || 1), "&t=").concat(encodeURIComponent(TOKEN));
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

  // 带变量句子的翻译：模板里的 {0} {1} 换成实际值。
  // 中文界面词典没启用，模板原样返回，填完就是原来那句话
  function trtpl(tpl) {
    for (var _len = arguments.length, vals = new Array(_len > 1 ? _len - 1 : 0), _key = 1; _key < _len; _key++) {
      vals[_key - 1] = arguments[_key];
    }
    var out = tpl;
    try {
      if (window.FTLang && window.FTLang.get && window.FTLang.get() === 'en' && window.FTLang.T) {
        out = window.FTLang.T(tpl);
      }
    } catch (e) {}
    return String(out).replace(/\{(\d+)\}/g, function (m, i) {
      return vals[+i] !== undefined ? vals[+i] : m;
    });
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

  // 一行一直在变的东西（清理进度这种）：原地刷新，别每 300ms 往记录里塞一条
  var liveEl = null;
  function logLive(text) {
    var kind = arguments.length > 1 && arguments[1] !== undefined ? arguments[1] : '';
    if (!logEl) return;
    text = trText(text);
    if (logEl.dataset.empty !== '0') {
      logEl.textContent = '';
      logEl.dataset.empty = '0';
    }
    if (!liveEl || !liveEl.isConnected) {
      liveEl = document.createElement('div');
      liveEl.className = 'l-live' + (kind ? ' ' + kind : '');
      logEl.appendChild(liveEl);
    }
    liveEl.textContent = "".concat(stamp(), "  ").concat(text);
    logEl.scrollTop = logEl.scrollHeight;
    dockSay(text, false); // 收起状态那行也跟着动
  }
  // 收尾：把这一行定成普通记录，下一次再起新的实时行
  function logLiveDone(text) {
    if (!liveEl || !liveEl.isConnected) {
      log(text);
      return;
    }
    liveEl.className = '';
    liveEl.textContent = "".concat(stamp(), "  ").concat(trText(text));
    liveEl = null;
    dockSay(trText(text), false);
  }
  function setState(text, cls) {
    if (pill) {
      pill.textContent = trText(text);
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
    _run = _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee88(label, fn, opt) {
      var raw, silent, t0, msg, sec, one, text, good, bad, head, wr, rd, first, d, box, op, lines, errLine, miss, _head, rest, detail, showDetail, title, softOk, mSize, brief, _t36;
      return _regenerator().w(function (_context89) {
        while (1) switch (_context89.p = _context89.n) {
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
            _context89.p = 1;
            _context89.n = 2;
            return fn();
          case 2:
            msg = _context89.v;
            sec = ((performance.now() - t0) / 1000).toFixed(1);
            clearInterval(runTick);
            showProg(false);
            setState('完成', 'ok');
            if (msg && !silent) log(msg);
            log(trtpl('—— {0} 结束，用了 {1} 秒', trText(label), sec), 'l-dim');
            if (!silent) {
              _context89.n = 3;
              break;
            }
            one = String(msg || '').split('\n').map(function (x) {
              return x.trim();
            }).filter(Boolean);
            dockSay(one.length ? one[one.length - 1].replace(/^\[(完成|提示|错误)\]\s*/, '') : trtpl('{0} 完成', trText(label)), /\[错误\]|出错|失败|测不了|找不到|不存在|没有权限|跳过\s*[1-9]\d*/.test(String(msg || '')));
            return _context89.a(2, msg || true);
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
              // 有"没转成"的一律先说这个：用户要的是结果，不是过程。
              // 但「跳过 N 个」「没合进来」「没读进来」属于部分完成——产物是有的，
              // 标题不能再说成「没做成」，否则用户会以为整件事白干了。
              miss = errLine || lines.find(function (x) {
                return /没转|不在了|没成功|没合进来|没读进来/.test(x) || /跳过\s*[1-9]\d*\s*(项|个)/.test(x);
              }); // 标题已经写了"XX 没做成"，这里别再统一挂"没转成"（解压/加密/拆分都不是转）
              _head = miss ? miss.replace(/^\s*\[?(没转成?|跳过|失败|错误)\]?\s*/, '')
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
              title = errLine ? trtpl('{0} 没做成', trText(label)) : miss ? trtpl('{0} · 有一部分没做成', trText(label)) : trtpl('{0} 完成', trText(label));
              dockSay(_head, !!errLine || !!miss);
              // 干得干净利落、一句话能说完的，就用顶部小抽屉报一下，不占满屏逼着点确定；
              // 出错 / 有东西没做成 / 话长得多，还是老老实实弹窗，让人看清要处理什么。
              // 分界线是"这件事要不要把东西摆给用户看"：
              // 顺利做完 → 顶部抽屉闪一下就完（建文件夹、合并、改名都是这一档）；
              // 没做成 / 有东西跳过 / 得看原因和位置 → 老老实实弹窗说清楚。
              // 但凡是生成了东西（清单、文档、CSV、压缩包…）就得弹窗：
              // 那里有「打开所在位置」，是下一步动作的入口，抽屉给不了。
              // 成功就是成功：不管有没有产物，都用顶部抽屉报；产物的话抽屉右边带「打开所在位置」
              softOk = !errLine && !miss;
              if (softOk) {
                // 抽屉只报结论，一句话说完：清单、逐条明细、路径都别往里塞，
                // 明细在下面的运行记录里，路径有右边那个按钮。
                mSize = _head.match(/[（(]\s*([\d.]+\s*(?:B|KB|MB|GB))\s*[）)]/i);
                brief = _head.replace(/\s*·\s*\d+\..*$/, '') // "· 1. 甲.docx（…）" 这类清单尾巴
                .replace(/[：:]\s*[^：:]*、.*$/, '') // 冒号后点名的清单
                .replace(/[，,]\s*[^，,]*、.*$/, '').replace(/[：:]\s*$/, '').trim(); // 括号里那串细节（几个文件、几个内容块…）都砍掉，只留大小
                brief = brief.replace(/[（(]([^）)]*)[）)]/g, function (mm, inner) {
                  var sz = inner.match(/[\d.]+\s*(?:B|KB|MB|GB)/i);
                  return sz ? "\uFF08".concat(sz[0], "\uFF09") : '';
                }).trim();
                if (lastOut && /[\\/]/.test(brief)) brief = "".concat(label, "\u5B8C\u6210"); // 带路径的只说完成了
                if (brief.length > 24) brief = "".concat(label, "\u5B8C\u6210"); // 还长就只留结论
                if (mSize && !/[（(]/.test(brief)) brief += "\uFF08".concat(mSize[1], "\uFF09"); // 最多补个大小
                toast(brief, lastFile || lastOut ? {
                  file: lastFile,
                  open: lastOut
                } : undefined);
              } else {
                finishBox(title, _head, showDetail ? detail.join('\n') : '');
                if (lastOut && $('#done-open')) $('#done-open').hidden = false;
                if (lastOut) donePath = lastOut;
              }
            }
            return _context89.a(2, true);
          case 4:
            _context89.p = 4;
            _t36 = _context89.v;
            clearInterval(runTick);
            showProg(false);
            setState('出错了', 'bad');
            log("".concat(label, "\uFF1A").concat(_t36.message), 'l-err');
            dockSay("".concat(label, "\uFF1A").concat(_t36.message), true);
            finishBox("".concat(label, " \u6CA1\u505A\u6210"), _t36.message || '出错了', '');
            return _context89.a(2, false);
        }
      }, _callee88, null, [[1, 4]]);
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
    _refreshImgSize = _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee89() {
      var tag, j, _t37;
      return _regenerator().w(function (_context90) {
        while (1) switch (_context90.p = _context90.n) {
          case 0:
            tag = $('#im-size');
            if (imPaths.length) {
              _context90.n = 1;
              break;
            }
            imBytes = 0;
            imCount = 0;
            if (tag) tag.hidden = true;
            paintEst();
            return _context90.a(2);
          case 1:
            _context90.p = 1;
            _context90.n = 2;
            return api('/api/imgsize', {
              paths: imPaths
            });
          case 2:
            j = _context90.v;
            imCount = j.count || 0;
            imBytes = j.bytes || 0;
            if (tag) {
              tag.hidden = false;
              tag.textContent = "".concat(imCount, " \u5F20 \xB7 ").concat(size(imBytes));
              tag.className = 'kindtag ok';
            }
            _context90.n = 4;
            break;
          case 3:
            _context90.p = 3;
            _t37 = _context90.v;
          case 4:
            paintEst();
          case 5:
            return _context90.a(2);
        }
      }, _callee89, null, [[1, 3]]);
    }));
    return _refreshImgSize.apply(this, arguments);
  }
  /* 滑块填充色跟着圆点走。圆点中心在 thumb 宽度的半个处起步，
     所以直接按百分比算会有半个 thumb 的偏差，这里按实际轨道宽度换算。 */
  var THUMB_W = 17;
  // 只算百分比，不碰 DOM：读宽度和写样式必须分开。
  // 以前是「读一个 clientWidth → 写一个 --fill → 再读下一个」，读和写交替，
  // 每写一次样式就让下一次读宽度作废，浏览器被迫重排几十遍 —— 首屏光这一项
  // 就吃掉 100ms 以上（CPU 采样实测 105ms）。
  function rangeFill(el, w) {
    var min = Number(el.min) || 0,
      max = Number(el.max) || 100;
    var v = Number(el.value);
    var pct = max > min ? Math.max(0, Math.min(1, (v - min) / (max - min))) : 0;
    if (!w) return (pct * 100).toFixed(2) + '%';
    var pos = THUMB_W / 2 + pct * Math.max(0, w - THUMB_W);
    return (pos / w * 100).toFixed(2) + '%';
  }
  function paintRange(el) {
    if (!el || el.type !== 'range') return;
    var w = el.clientWidth || 0;
    el.style.setProperty('--fill', rangeFill(el, w));
  }
  /* 一批一起画：先把所有宽度读完（一次布局），再统一写样式。
     隐藏着的页不用画，宽度是 0，画了也看不见，还白搭一次布局。 */
  function paintRanges(list) {
    var els = [];
    var _iterator = _createForOfIteratorHelper(list),
      _step;
    try {
      for (_iterator.s(); !(_step = _iterator.n()).done;) {
        var el = _step.value;
        if (el && el.type === 'range' && el.offsetParent) els.push(el);
      }
    } catch (err) {
      _iterator.e(err);
    } finally {
      _iterator.f();
    }
    var ws = els.map(function (el) {
      return el.clientWidth || 0;
    });
    for (var i = 0; i < els.length; i++) els[i].style.setProperty('--fill', rangeFill(els[i], ws[i]));
  }
  function paintAllRanges() {
    paintRanges(document.querySelectorAll('input[type=range]'));
  }
  // 任何滑块一动就重画，不靠调用方记得调
  document.addEventListener('input', function (e) {
    if (e.target.type === 'range') paintRange(e.target);
  });
  var rangeFitPending = 0;
  window.addEventListener('resize', function () {
    // 拖窗口时别每像素都重算
    if (rangeFitPending) return;
    rangeFitPending = requestAnimationFrame(function () {
      rangeFitPending = 0;
      paintAllRanges();
    });
  });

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
    _addImgs = _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee90(kind) {
      var j, d, dir, r, paths;
      return _regenerator().w(function (_context91) {
        while (1) switch (_context91.n) {
          case 0:
            if (!(kind === 'folder')) {
              _context91.n = 4;
              break;
            }
            _context91.n = 1;
            return dirPick({
              mode: 'folder'
            });
          case 1:
            d = _context91.v;
            dir = (d.paths || [])[0];
            if (dir) {
              _context91.n = 2;
              break;
            }
            return _context91.a(2, false);
          case 2:
            _context91.n = 3;
            return api('/api/ls', {
              path: dir,
              files: 1,
              ext: IMG_EXT,
              recursive: 1
            });
          case 3:
            r = _context91.v;
            j = {
              paths: (r.files || []).map(function (f) {
                return f.path;
              })
            };
            _context91.n = 6;
            break;
          case 4:
            _context91.n = 5;
            return dirPick({
              mode: 'files',
              ext: IMG_EXT
            });
          case 5:
            j = _context91.v;
          case 6:
            paths = j.paths || [];
            if (paths.length) {
              _context91.n = 7;
              break;
            }
            return _context91.a(2, false);
          case 7:
            paths.forEach(function (p) {
              if (!imPaths.includes(p)) imPaths.push(p);
            });
            renderImg();
            paintRange($('#im-q'));
            log("\u52A0\u8FDB\u6765 ".concat(paths.length, " \u9879"));
            return _context91.a(2, true);
        }
      }, _callee90);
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
    _doImg = _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee92() {
      var to, side, q;
      return _regenerator().w(function (_context93) {
        while (1) switch (_context93.n) {
          case 0:
            if (imPaths.length) {
              _context93.n = 1;
              break;
            }
            log('先把图片加进来', 'l-err');
            return _context93.a(2);
          case 1:
            to = ($('#im-to') || {}).value || 'jpg';
            side = parseInt(($('#im-side') || {}).value || '0', 10) || 0;
            q = parseInt(($('#im-q') || {}).value || '88', 10) || 88;
            log("\u5F00\u59CB\u5904\u7406 ".concat(imPaths.length, " \u9879 \u2192 ").concat(to.toUpperCase()).concat(side ? '，最长边 ' + side : ''));
            _context93.n = 2;
            return run('图片处理', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee91() {
              var j, lines, bad, tail, b, af, pct, say;
              return _regenerator().w(function (_context92) {
                while (1) switch (_context92.n) {
                  case 0:
                    _context92.n = 1;
                    return api('/api/img', {
                      paths: imPaths,
                      to: to,
                      side: side,
                      quality: q
                    });
                  case 1:
                    j = _context92.v;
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
                    return _context92.a(2, tail);
                }
              }, _callee91);
            })));
          case 2:
            return _context93.a(2);
        }
      }, _callee92);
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
    imggroup: ['图片分组', '整页图片按表头切成一组一组，数出每组几张，能按组改名。'],
    convert: ['格式转换', '音乐、视频换格式，文档转 PDF，图片转格式、改尺寸。'],
    mkdir: ['批量建文件夹', '一行一个，序号可以自动展开。'],
    compare: ['文件校对 / 对比', '一份文件查标点、序号、空缺等问题；两份文件比出差异，一行一行告诉你。'],
    bind: ['装订检测', '看扫描页四周白边够不够装订，逐页告诉你哪一页会切到字。'],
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
    ['#v-pw', '#vo-pw', '#v-paths', '#vo-box', '#vo-rec'].forEach(function (sel) {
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

  // 路径框跟着内容长：一句话就一行高（跟按钮齐平），一行一个路径往上加，最多六行再自己滚
  function agPath(el) {
    if (!el || !el.classList || !el.classList.contains('pathbox')) return;
    el.style.height = ''; // 先交回样式表：一行的时候就按 36 走，跟按钮齐平
    var cs = getComputedStyle(el);
    var lh = parseFloat(cs.lineHeight) || 20;
    var pad = (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0);
    var max = lh * 6 + pad + 2;
    var need = (el.scrollHeight || 0) + 2; // scrollHeight 不含上下边框
    if (need > 38) {
      // 两行以上才自己长
      el.style.height = Math.min(need, max) + 'px';
      el.style.overflowY = need > max ? 'auto' : 'hidden';
    } else {
      el.style.overflowY = 'hidden';
    }
  }
  function agAll() {
    document.querySelectorAll('textarea.pathbox').forEach(agPath);
  }
  document.addEventListener('input', function (e) {
    return agPath(e.target);
  });
  document.addEventListener('focusin', function (e) {
    return agPath(e.target);
  });
  function go(page) {
    if (page && page !== 'vault') vaultWipe();
    if (page) pwWipe();
    if (page && page !== 'scan') resetScan(); // 去了别的功能，上次的扫描结果就别留着了
    if (page) g_page = page;
    $$('.nav-item').forEach(function (a) {
      return a.classList.toggle('is-on', a.dataset.page === page);
    });
    $$('.page').forEach(function (s) {
      return s.classList.toggle('is-on', s.id === 'p-' + page);
    });
    var _ref3 = META[page] || ['', ''],
      _ref4 = _slicedToArray(_ref3, 1),
      t = _ref4[0];
    if ($('#page-title')) $('#page-title').textContent = trText(t);

    // 进去就用第一格
    if (page === 'batch') {
      if (!g_sub || ['merge', 'rename', 'mkdir', 'delete'].indexOf(g_sub) < 0) g_sub = 'merge';
      switchSub('#p-batch', g_sub, 'p-' + g_sub);
    }
    if (page === 'arc') {
      g_sub = 'unzip';
      switchSub('#p-arc', 'unzip', 'sp-unzip');
    }
    if (page === 'convert') {
      switchSub('#p-convert', g_ctab, 'cv-' + (g_ctab === 'topdf' ? 'pdf' : g_ctab));
    }
    if (page === 'split') {
      switchSub('#p-split', 'pdf', 's-pdf');
    }

    // 走到这页才去问识别引擎在不在，顺带把"为什么没有这一页"说清楚
    if (page === 'ocr' && typeof ocEngine === 'function') setTimeout(ocEngine, 30);
    var sc = $('.scroll');
    if (sc) sc.scrollTop = 0;
    dockAlign(); // 这一页有没有滚动条，决定了记录条右边该留多少
    // 刚显示出来的滑块才有真实宽度，翻页后补画一次填充
    requestAnimationFrame(function () {
      paintRanges(document.querySelectorAll('.page.is-on input[type=range]'));
      agAll(); // 拖进来的路径、上次留下的路径，按内容把框撑到该有的高度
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
      var tab = b.dataset.stab;
      var box = b.closest('.page');
      var boxId = box && box.id === 'p-fill' ? '#p-fill' : '#p-split';
      switchSub(boxId, tab, 's-' + tab);
    });
  });
  var g_ctab = 'audio'; // 格式转换里停在哪一格，切走再回来还在原处
  try {
    // 链接里带了 ?ctab=text 就直接落那一格
    var _c = new URLSearchParams(location.search).get('ctab');
    if (['any', 'audio', 'topdf', 'img', 'text'].includes(_c)) g_ctab = _c;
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

  /* 说明里的邮箱：点了直接复制到剪贴板（机器上不一定有邮件程序） */
  $$('.doc-help .mail').forEach(function (el) {
    return el.addEventListener('click', /*#__PURE__*/function () {
      var _ref5 = _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee3(ev) {
        var addr, ok, ta, mask, prefix, _t4;
        return _regenerator().w(function (_context3) {
          while (1) switch (_context3.p = _context3.n) {
            case 0:
              ev.preventDefault();
              addr = el.dataset.mail || el.textContent.trim();
              ok = false;
              _context3.p = 1;
              _context3.n = 2;
              return navigator.clipboard.writeText(addr);
            case 2:
              ok = true;
              _context3.n = 4;
              break;
            case 3:
              _context3.p = 3;
              _t4 = _context3.v;
              try {
                ta = document.createElement('textarea');
                ta.value = addr;
                ta.style.position = 'fixed';
                ta.style.opacity = '0';
                document.body.appendChild(ta);
                ta.select();
                ok = document.execCommand('copy');
                ta.remove();
              } catch (_) {}
            case 4:
              mask = $('#doc-mask'); // 收起说明，让底下的结果能看见
              if (mask) mask.classList.remove('is-on');
              prefix = ok ? '邮箱已复制：' : '复制失败，手动抄一下：';
              toast(prefix + addr);
            case 5:
              return _context3.a(2);
          }
        }, _callee3, null, [[1, 3]]);
      }));
      return function (_x7) {
        return _ref5.apply(this, arguments);
      };
    }());
  });

  /* 版本说明一个版本一长串，看着累：条数很多时才折起来 */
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
      if (lis.length <= 12) return; // 2.3 起每条只写一行，整段放得下就不再折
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
    var rv = $('#rm-ver'); // 左下「v2.1 · ZACRE」也走同一套
    if (rv) rv.addEventListener('click', open);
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
    _dirGo = _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee94(p) {
      var body, j, _t38;
      return _regenerator().w(function (_context95) {
        while (1) switch (_context95.p = _context95.n) {
          case 0:
            _context95.p = 0;
            body = {
              path: p || ''
            };
            if (dirMode === 'files') {
              body.files = 1;
              if (dirExt) body.ext = dirExt;
            }
            _context95.n = 1;
            return api('/api/ls', body);
          case 1:
            j = _context95.v;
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
              var _ref95 = _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee93(pth) {
                var nm;
                return _regenerator().w(function (_context94) {
                  while (1) switch (_context94.n) {
                    case 0:
                      _context94.n = 1;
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
                      return _context94.a(2);
                  }
                }, _callee93);
              }));
              return function (_x20) {
                return _ref95.apply(this, arguments);
              };
            }());
            dirPaint();
            dirFoot();
            _context95.n = 3;
            break;
          case 2:
            _context95.p = 2;
            _t38 = _context95.v;
            dirNote.textContent = _t38.message;
            log('浏览目录：' + _t38.message, 'l-err');
          case 3:
            return _context95.a(2);
        }
      }, _callee94, null, [[0, 2]]);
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
      var _t5 = dirTarget ? document.getElementById(dirTarget.dataset.target) : null;
      if (_t5) {
        if (_t5.tagName === 'INPUT') _t5.value = picked[0];else {
          var has = _t5.value.trim();
          _t5.value = has ? has + '\n' + picked.join('\n') : picked.join('\n');
        }
        _t5.dispatchEvent(new Event('input', {
          bubbles: true
        }));
        _t5.dispatchEvent(new Event('change', {
          bubbles: true
        }));
      }
      try {
        localStorage.setItem('ftb.lastDir', dirCur);
      } catch (e) {}
      if (!_t5) log("\u5DF2\u52A0\u5165 ".concat(picked.length, " \u4E2A\u6587\u4EF6"), 'l-ok');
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
    // 路径框支持直接粘贴磁盘路径：去引号后回填，触发预览/校验
    var t = document.getElementById(btn.dataset.target);
    if (t && !t.dataset.pasteBound) {
      t.dataset.pasteBound = '1';
      t.addEventListener('paste', function (e) {
        var txt = (e.clipboardData || window.clipboardData).getData('text');
        if (!txt) return;
        var clean = txt.trim().replace(/^["']+|["']+$/g, '');
        if (/[\\/]|^[A-Za-z]:|\.[A-Za-z0-9]+$/.test(clean)) {
          e.preventDefault();
          t.value = clean;
          t.dispatchEvent(new Event('input', {
            bubbles: true
          }));
          t.dispatchEvent(new Event('change', {
            bubbles: true
          }));
        }
      });
    }
  });

  /* 全站的框都带一个 ×：有字才冒出来，点一下清空。
     已经手写了 .x-clear 的（填表那两个）跳过，别叠两层。 */
  function xWrapAll() {
    var sel = 'input[type=text], input[type=number], input:not([type]), textarea';
    $$(sel).forEach(function (inp) {
      if (inp.dataset.xw) return;
      if (inp.id === 'bind-pos') return; // 只填序号的窄框，别叠个叉
      if (inp.id === 'bind-loosepct') return; // 百分比设置，叉没意义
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
    _placesGet = _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee95() {
      var _t39, _t40;
      return _regenerator().w(function (_context96) {
        while (1) switch (_context96.p = _context96.n) {
          case 0:
            if (!PLACES) {
              _context96.n = 1;
              break;
            }
            return _context96.a(2, PLACES);
          case 1:
            _context96.p = 1;
            _context96.n = 2;
            return api('/api/places');
          case 2:
            _t39 = _context96.v.places;
            if (_t39) {
              _context96.n = 3;
              break;
            }
            _t39 = [];
          case 3:
            PLACES = _t39;
            _context96.n = 5;
            break;
          case 4:
            _context96.p = 4;
            _t40 = _context96.v;
            PLACES = [];
          case 5:
            return _context96.a(2, PLACES);
        }
      }, _callee95, null, [[1, 4]]);
    }));
    return _placesGet.apply(this, arguments);
  }
  function placesPaint(_x9, _x0) {
    return _placesPaint.apply(this, arguments);
  }
  function _placesPaint() {
    _placesPaint = _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee96(box, onPick) {
      var el, list;
      return _regenerator().w(function (_context97) {
        while (1) switch (_context97.n) {
          case 0:
            el = typeof box === 'string' ? $(box) : box;
            if (el) {
              _context97.n = 1;
              break;
            }
            return _context97.a(2);
          case 1:
            _context97.n = 2;
            return placesGet();
          case 2:
            list = _context97.v;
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
            return _context97.a(2);
        }
      }, _callee96);
    }));
    return _placesPaint.apply(this, arguments);
  }
  /* ---------- 设置 ---------- */
  var ST_KEY = 'ftb.settings';
  var ST = {
    theme: 'light',
    accent: '#12a594',
    dark: '#0e8b7d',
    out: '',
    bubble: true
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
  var plugOn = {}; // key → 是否已装，图片页的格式选项要按它来放
  function stPlugins() {
    return _stPlugins.apply(this, arguments);
  }
  function _stPlugins() {
    _stPlugins = _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee97() {
      var box, j, items, canMg, mgGroup, imSel, live, miss, row, sum, det, sm, _t41;
      return _regenerator().w(function (_context98) {
        while (1) switch (_context98.p = _context98.n) {
          case 0:
            box = $('#st-plugins');
            if (box) {
              _context98.n = 1;
              break;
            }
            return _context98.a(2);
          case 1:
            box.textContent = '正在检测…';
            _context98.p = 2;
            _context98.n = 3;
            return api('/api/caps');
          case 3:
            j = _context98.v;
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
              _context98.n = 4;
              break;
            }
            box.textContent = '这台机器没认出能借用的软件，内置的照样能用。';
            return _context98.a(2);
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
              v.textContent = it.on ? trText('已在用') : trText('没装');
              var tabs = document.createElement('span');
              tabs.className = 'tabs';
              tabs.textContent = trText('用在：') + (it.tabs || '');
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
            sum.textContent = live.length ? trtpl('认到 {0} 个，已经在下面这些功能里顶上了 —— 不用另外打开它们，也不用在这里点开关。', live.length) : trText('一个都没装，内置引擎照样能用；下面几个装了会自动接管对应功能。');
            box.appendChild(sum);
            live.forEach(function (it) {
              return box.appendChild(row(it));
            });
            if (miss.length) {
              det = document.createElement('details');
              det.className = 'plug-more';
              sm = document.createElement('summary');
              sm.textContent = trtpl('还差 {0} 个能力，装了自动生效（点开看能多干什么）', miss.length);
              det.appendChild(sm);
              miss.forEach(function (it) {
                return det.appendChild(row(it));
              });
              box.appendChild(det);
            }
            _context98.n = 6;
            break;
          case 5:
            _context98.p = 5;
            _t41 = _context98.v;
            box.textContent = '检测不了：' + _t41.message;
          case 6:
            return _context98.a(2);
        }
      }, _callee97, null, [[2, 5]]);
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
  });
  // 磁盘速度：只列盘符，点一下就定那块盘
  function dsDrives() {
    return _dsDrives.apply(this, arguments);
  }
  function _dsDrives() {
    _dsDrives = _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee98() {
      var box, list, busy, _t42, _t43;
      return _regenerator().w(function (_context99) {
        while (1) switch (_context99.p = _context99.n) {
          case 0:
            box = $('#ds-drives');
            if (box) {
              _context99.n = 1;
              break;
            }
            return _context99.a(2);
          case 1:
            list = [];
            _context99.p = 2;
            _context99.n = 3;
            return api('/api/ls', {
              path: ''
            });
          case 3:
            _t42 = _context99.v.drives;
            if (_t42) {
              _context99.n = 4;
              break;
            }
            _t42 = [];
          case 4:
            list = _t42;
            _context99.n = 6;
            break;
          case 5:
            _context99.p = 5;
            _t43 = _context99.v;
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
            return _context99.a(2);
        }
      }, _callee98, null, [[2, 5]]);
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

  /* 文档类扩展名只写一处：模板、带宏、老二进制、WPS 自家的格式都算 */
  var DOC_EXT = 'doc,docx,docm,dot,dotx,dotm,wps,wpt,rtf,odt';
  var SHEET_EXT = 'xls,xlsx,xlsm,xlt,xltx,xltm,et,ett,ods,csv';
  var PPT_EXT = 'ppt,pptx,pptm,pps,ppsx,dps,dpt';
  var OFFICE_EXT = DOC_EXT + ',' + SHEET_EXT + ',' + PPT_EXT;
  var ttSet = function ttSet(x) {
    return x.split(',').map(function (v) {
      return '.' + v;
    });
  };
  var DOC_SET = ttSet(DOC_EXT);
  var SHEET_SET = ttSet(SHEET_EXT);
  var PPT_SET = ttSet(PPT_EXT);

  /* ---------- 合并文档：放进来自己认格式 ---------- */

  var KIND_BY_EXT = {};
  DOC_EXT.split(',').forEach(function (e) {
    KIND_BY_EXT[e] = 'word';
  });
  SHEET_EXT.split(',').forEach(function (e) {
    KIND_BY_EXT[e] = 'xlsx';
  });
  KIND_BY_EXT.pdf = 'pdf';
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
    var j, paths, sizes, bad, _t6;
    return _regenerator().w(function (_context4) {
      while (1) switch (_context4.p = _context4.n) {
        case 0:
          _context4.p = 0;
          _context4.n = 1;
          return dirPick({
            mode: 'files',
            ext: DOC_EXT + ',' + SHEET_EXT + ',pdf'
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
          _t6 = _context4.v;
          log('加不进来：' + _t6.message, 'l-err');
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
            var j;
            return _regenerator().w(function (_context5) {
              while (1) switch (_context5.n) {
                case 0:
                  _context5.n = 1;
                  return api('/api/merge', {
                    kind: k,
                    files: mfiles.map(function (f) {
                      return f.path;
                    })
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

  /* ---------- 全局中转站：文件 / 文件夹进回收站 ---------- */

  var trashBag = [];
  var trashPage = 1;
  var TRASH_PAGE_SIZE = 8;
  var trashList = $('#trash-list'),
    trashEmpty = $('#trash-empty'),
    trashCount = $('#trash-count');
  var trashPager = $('#trash-pager'),
    trashPrev = $('#trash-prev'),
    trashNext = $('#trash-next'),
    trashPageInfo = $('#trash-page-info');
  function renderTrash() {
    var total = trashBag.length;
    if (trashEmpty) trashEmpty.hidden = total > 0;
    if (trashCount) trashCount.textContent = trtpl('{0} 项', total);
    var badge = $('#btn-trash .trash-badge');
    if (badge) {
      badge.hidden = total === 0;
      badge.textContent = total > 99 ? '99+' : String(total);
    }
    var pages = Math.max(1, Math.ceil(total / TRASH_PAGE_SIZE));
    if (trashPage > pages) trashPage = pages;
    if (trashPage < 1) trashPage = 1;
    if (trashPager) trashPager.hidden = total === 0 || pages <= 1;
    if (trashPageInfo) trashPageInfo.textContent = "".concat(trashPage, " / ").concat(pages);
    if (trashPrev) trashPrev.disabled = trashPage <= 1;
    if (trashNext) trashNext.disabled = trashPage >= pages;
    if (!trashList) return;
    trashList.innerHTML = '';
    var start = (trashPage - 1) * TRASH_PAGE_SIZE;
    trashBag.slice(start, start + TRASH_PAGE_SIZE).forEach(function (f, k) {
      var i = start + k;
      var li = document.createElement('li');
      var idx = document.createElement('span');
      idx.className = 'tr-idx';
      idx.textContent = i + 1;
      var fn = document.createElement('span');
      fn.className = 'fn';
      fn.textContent = f.path.split(/[\\/]/).pop();
      fn.title = f.path;
      var fs = document.createElement('span');
      fs.className = 'fs';
      fs.textContent = f.isdir ? f.files != null ? "\u6587\u4EF6\u5939 \xB7 ".concat(f.files, " \u9879") : '文件夹' : f.size ? size(f.size) : '文件';
      var rm = document.createElement('button');
      rm.className = 'rm';
      rm.innerHTML = '<svg><use href="#i-x"/></svg>';
      rm.onclick = function () {
        trashBag.splice(i, 1);
        refreshTrashPreview();
      };
      li.append(idx, fn, fs, rm);
      li.tabIndex = 0;
      li.addEventListener('keydown', function (e) {
        if (e.key === 'Delete' || e.key === 'Backspace') {
          e.preventDefault();
          trashBag.splice(i, 1);
          refreshTrashPreview();
        }
      });
      trashList.appendChild(li);
    });
  }
  on('#trash-prev', 'click', function () {
    if (trashPage > 1) {
      trashPage--;
      renderTrash();
    }
  });
  on('#trash-next', 'click', function () {
    var pages = Math.max(1, Math.ceil(trashBag.length / TRASH_PAGE_SIZE));
    if (trashPage < pages) {
      trashPage++;
      renderTrash();
    }
  });
  function refreshTrashPreview() {
    return _refreshTrashPreview.apply(this, arguments);
  }
  function _refreshTrashPreview() {
    _refreshTrashPreview = _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee99() {
      var j, by, _t44;
      return _regenerator().w(function (_context100) {
        while (1) switch (_context100.p = _context100.n) {
          case 0:
            if (trashBag.length) {
              _context100.n = 1;
              break;
            }
            renderTrash();
            return _context100.a(2);
          case 1:
            _context100.p = 1;
            _context100.n = 2;
            return api('/api/delete/preview', {
              files: trashBag.map(function (x) {
                return x.path;
              })
            });
          case 2:
            j = _context100.v;
            by = {};
            (j.result.items || []).forEach(function (it) {
              by[it.path] = it;
            });
            trashBag.forEach(function (f) {
              var it = by[f.path];
              if (it) {
                f.isdir = it.is_dir;
                f.files = it.files;
                f.bytes = it.bytes;
                f.msg = it.msg;
              }
            });
            _context100.n = 4;
            break;
          case 3:
            _context100.p = 3;
            _t44 = _context100.v;
          case 4:
            renderTrash();
          case 5:
            return _context100.a(2);
        }
      }, _callee99, null, [[1, 3]]);
    }));
    return _refreshTrashPreview.apply(this, arguments);
  }
  var trashDrawer = $('#drawer-trash');
  function openTrash(on) {
    if (!trashDrawer) return;
    trashDrawer.classList.toggle('is-open', on);
    var mask = $('#drawer-mask');
    if (mask) mask.classList.toggle('is-on', on);
    trashDrawer.setAttribute('aria-hidden', on ? 'false' : 'true');
  }
  on('#btn-trash', 'click', function () {
    refreshTrashPreview();
    openTrash(true);
  });
  on('#trash-close', 'click', function () {
    return openTrash(false);
  });
  on('#trash-delete', 'click', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee8() {
    return _regenerator().w(function (_context8) {
      while (1) switch (_context8.n) {
        case 0:
          if (trashBag.length) {
            _context8.n = 1;
            break;
          }
          return _context8.a(2, log('中转站是空的', 'l-err'));
        case 1:
          _context8.n = 2;
          return run('删除', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee7() {
            var j;
            return _regenerator().w(function (_context7) {
              while (1) switch (_context7.n) {
                case 0:
                  _context7.n = 1;
                  return api('/api/delete', {
                    files: trashBag.map(function (x) {
                      return x.path;
                    })
                  });
                case 1:
                  j = _context7.v;
                  return _context7.a(2, j.log);
              }
            }, _callee7);
          })), {
            toast: true
          });
        case 2:
          trashBag = [];
          renderTrash();
        case 3:
          return _context8.a(2);
      }
    }, _callee8);
  })));
  on('#trash-clear', 'click', function () {
    if (!trashBag.length) return log('中转站是空的', 'l-err');
    // 清列表只是把待删清单倒掉，文件一个都不动，不用再问一遍
    var n = trashBag.length;
    trashBag = [];
    trashPage = 1;
    renderTrash();
    log("\u4E2D\u8F6C\u7AD9\u5217\u8868\u5DF2\u6E05\u7A7A\uFF08".concat(n, " \u9879\uFF09\uFF0C\u6587\u4EF6\u90FD\u8FD8\u5728\u539F\u5904"), 'l-ok');
  });

  // 解析序号/区间清单：1,3,5 或 1-5 或混排
  function dlNums(s) {
    var set = new Set();
    (s || '').split(/[,，;；\s]+/).forEach(function (seg) {
      if (!seg) return;
      var m = seg.match(/^(\d+)\s*[-~–—]\s*(\d+)$/);
      if (m) {
        for (var i = +m[1]; i <= +m[2]; i++) set.add(i);
      } else if (/^\d+$/.test(seg)) set.add(+seg);
    });
    return set;
  }

  // 解析点号语法：表号.右部，分号分组；表号省略=1；右部自动判别序号/区域
  function dlParseTarget() {
    var text = ($('#dl-target').value || '').trim();
    var groups = [];
    if (!text) return groups;
    text.split(/[;；]/).forEach(function (seg) {
      if (!seg.trim()) return;
      var sheets = [1],
        right = seg;
      if (seg.includes('.')) {
        var parts = seg.split('.', 2);
        var t = dlNums(parts[0]);
        if (t.size) sheets = _toConsumableArray(t).sort(function (a, b) {
          return a - b;
        });
        right = parts[1];
      }
      var isCell = /[A-Za-z]/.test(right);
      sheets.forEach(function (s) {
        return groups.push({
          sheet: s,
          right: right.trim(),
          isCell: isCell
        });
      });
    });
    return groups;
  }
  function dlEsc(s) {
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
  function dlPreview() {
    return _dlPreview.apply(this, arguments);
  }
  function _dlPreview() {
    _dlPreview = _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee100() {
      var f, box, j, st, axis, unit, groups, lines, _t45;
      return _regenerator().w(function (_context101) {
        while (1) switch (_context101.p = _context101.n) {
          case 0:
            f = $('#dl-file') && $('#dl-file').value.trim() || '';
            box = $('#dl-structure');
            if (f) {
              _context101.n = 1;
              break;
            }
            if (box) box.hidden = true;
            return _context101.a(2);
          case 1:
            _context101.p = 1;
            _context101.n = 2;
            return api('/api/delete/preview', {
              file: f
            });
          case 2:
            j = _context101.v;
            st = j.structure;
            axis = $('#dl-axis') && $('#dl-axis').value || 'rows';
            unit = axis === 'cols' ? '列' : '行';
            groups = dlParseTarget();
            if (st.kind === 'word') {
              lines = (st.tables || []).map(function (t, i) {
                var tg = groups.find(function (g) {
                  return g.sheet === i + 1 && !g.isCell;
                });
                if (!tg) return "\u8868".concat(i + 1, "\uFF08").concat(t.rows, " \u884C \xD7 ").concat(t.cols, " \u5217\uFF09");
                var idxs = dlNums(tg.right);
                if (axis === 'cols') return "\u8868".concat(i + 1, " \u5220").concat(unit, "\uFF1A\u5E8F\u53F7 ").concat(_toConsumableArray(idxs).sort(function (a, b) {
                  return a - b;
                }).join(', '));
                var rows = (t.rows_text || []).filter(function (r) {
                  return idxs.has(r.no);
                });
                var desc = rows.map(function (r) {
                  return "\u7B2C".concat(r.no, "\u884C\u300C").concat(dlEsc(r.text || '（空）'), "\u300D");
                }).join('、');
                return "\u8868".concat(i + 1, " \u5220").concat(unit, "\uFF1A").concat(desc || '序号超出范围');
              });
              box.innerHTML = lines.length ? lines.join('<br>') : '这个 Word 里没有表格';
            } else {
              box.innerHTML = (st.sheets || []).map(function (s) {
                var sample = (s.sample || []).slice(0, 4).map(function (r) {
                  return "\u7B2C".concat(r.no, "\u884C\u300C").concat(dlEsc(r.text || '（空）'), "\u300D");
                }).join('、');
                return "\u8868\u300C".concat(dlEsc(s.name), "\u300D\uFF1A").concat(s.rows, " \u884C \xD7 ").concat(s.cols, " \u5217") + (sample ? "\uFF1B\u9996\u5217\uFF1A".concat(sample) : '');
              }).join('<br>');
            }
            box.hidden = false;
            _context101.n = 4;
            break;
          case 3:
            _context101.p = 3;
            _t45 = _context101.v;
            if (box) box.hidden = true;
            log(_t45.message, 'l-err');
          case 4:
            return _context101.a(2);
        }
      }, _callee100, null, [[1, 3]]);
    }));
    return _dlPreview.apply(this, arguments);
  }
  on('#dl-file', 'change', dlResetOnFile);
  on('#dl-target', 'input', function () {
    dlValidate();
    dlPreview();
  });
  on('#dl-axis', 'change', dlPreview);

  // 换了文件：旧语法不跨类型复用，清空输入框 / 校验条 / 旧预览，再按新类型刷新
  function dlResetOnFile() {
    var target = $('#dl-target');
    var f = ($('#dl-file').value || '').trim();
    var isExcel = /\.(xlsx|xls|csv)$/i.test(f);
    if (target) {
      target.value = '';
      target.classList.remove('bad');
      target.placeholder = isExcel ? '1.A1:A2,B3:B5（工作表号.区域；多表 2.A1:B2;3.C1:D4）' : '1.1,3,5（表1 的 1/3/5 行或列）；多表 2.3-5;3.1-2';
    }
    var v = $('#dl-validate');
    if (v) {
      v.hidden = true;
      v.textContent = '';
      v.style.color = '';
    }
    var box = $('#dl-structure');
    if (box) box.hidden = true;
    dlPreview();
  }

  // 点号语法即时校验：类型互斥（Word 禁区域）+ 格式合法性
  function dlValidate() {
    var v = $('#dl-validate');
    var target = $('#dl-target');
    var text = (target && target.value || '').trim();
    var f = $('#dl-file').value || '';
    var isExcel = /\.(xlsx|xls|csv)$/i.test(f);
    var msg = '';
    if (text) {
      var _iterator2 = _createForOfIteratorHelper(dlParseTarget()),
        _step2;
      try {
        for (_iterator2.s(); !(_step2 = _iterator2.n()).done;) {
          var g = _step2.value;
          if (!isExcel && g.isCell) {
            msg = 'Word 用序号，不支持 A1 单元格区域';
            break;
          }
          if (g.isCell) {
            g.right.split(/[,，]/).forEach(function (cs) {
              cs = cs.trim();
              if (cs && !/^[A-Za-z]{1,3}\d+\s*[:\-]\s*[A-Za-z]{1,3}\d+$/.test(cs)) msg = '区域格式不对：形如 A1:Z27';
            });
          } else if (/[^0-9,，;；\s\-~–—.]/.test(g.right)) {
            msg = '序号格式不对：用 1.1,3,5；多表 2.3-5;3.1-2';
          }
        }
      } catch (err) {
        _iterator2.e(err);
      } finally {
        _iterator2.f();
      }
    }
    if (target) target.classList.toggle('bad', !!msg);
    if (v) {
      v.hidden = !msg;
      v.textContent = msg;
      v.style.color = msg ? 'var(--danger)' : '';
    }
  }
  on('#dl-target', 'input', dlValidate);
  on('[data-run="delete-doc"]', 'click', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee0() {
    var f, target, axis, isCell, what;
    return _regenerator().w(function (_context0) {
      while (1) switch (_context0.n) {
        case 0:
          f = $('#dl-file') && $('#dl-file').value.trim() || '';
          if (f) {
            _context0.n = 1;
            break;
          }
          return _context0.a(2, log('先选要处理的文档', 'l-err'));
        case 1:
          target = ($('#dl-target').value || '').trim();
          if (target) {
            _context0.n = 2;
            break;
          }
          return _context0.a(2, log('请填表/行/列/区域', 'l-err'));
        case 2:
          axis = $('#dl-axis').value;
          isCell = /[A-Za-z]\d/.test(target);
          what = isCell ? '清空区域内容（行列与合并保留）' : "\u6309".concat(axis === 'rows' ? '行' : '列', "\u5220\u9664");
          if (confirm("\u5C06".concat(what, "\uFF0C\u751F\u6210\u4E00\u4EFD\u526F\u672C\uFF08\u539F\u4EF6\u4FDD\u7559\uFF09\u3002\u7EE7\u7EED\uFF1F"))) {
            _context0.n = 3;
            break;
          }
          return _context0.a(2);
        case 3:
          _context0.n = 4;
          return run('文档删除', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee9() {
            var j;
            return _regenerator().w(function (_context9) {
              while (1) switch (_context9.n) {
                case 0:
                  _context9.n = 1;
                  return api('/api/delete', {
                    file: f,
                    axis: axis,
                    target: target
                  });
                case 1:
                  j = _context9.v;
                  return _context9.a(2, j.log);
              }
            }, _callee9);
          })));
        case 4:
          return _context0.a(2);
      }
    }, _callee0);
  })));
  renderTrash();

  /* ---------- 文件对比 / 校对 ---------- */

  function cpSyncMode() {
    var b = $('#cp-b') && $('#cp-b').value.trim() || '';
    var cmp = !!b;
    var btn = $('#cp-btn-text');
    $$('#cp-checks input').forEach(function (c) {
      c.disabled = cmp;
    });
    var cf = $('#cp-checks-field');
    if (cf) cf.style.opacity = cmp ? '.45' : '1';
  }
  ['cp-a', 'cp-b'].forEach(function (id) {
    var el = $('#' + id);
    if (el) el.addEventListener('input', cpSyncMode);
  });
  cpSyncMode();

  // 大类勾选联动：勾大类=组内全勾；细项半勾时大类显示 indeterminate
  var CP_GROUPS = {
    'cp-g-basic': ['cp-punct', 'cp-seq', 'cp-space', 'cp-blank', 'cp-case', 'cp-neg'],
    'cp-g-consist': ['cp-consist', 'cp-unit', 'cp-pair', 'cp-typo']
  };
  function cpSyncGroup(gid) {
    var g = $('#' + gid);
    if (!g) return;
    var items = CP_GROUPS[gid].map(function (id) {
      return $('#' + id);
    }).filter(Boolean);
    var on = items.filter(function (i) {
      return i.checked;
    }).length;
    g.checked = on === items.length;
    g.indeterminate = on > 0 && on < items.length;
  }
  Object.entries(CP_GROUPS).forEach(function (_ref13) {
    var _ref14 = _slicedToArray(_ref13, 2),
      gid = _ref14[0],
      ids = _ref14[1];
    var g = $('#' + gid);
    if (!g) return;
    g.addEventListener('change', function () {
      ids.forEach(function (id) {
        var el = $('#' + id);
        if (el) el.checked = g.checked;
      });
    });
    ids.forEach(function (id) {
      var el = $('#' + id);
      if (el) el.addEventListener('change', function () {
        return cpSyncGroup(gid);
      });
    });
    cpSyncGroup(gid);
  });

  // 大类折叠：点竖线展开/收起组内小项；收起时只显示大类名称
  $$('.chk-caret').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var box = document.querySelector("[data-items=\"".concat(btn.dataset.fold, "\"]"));
      if (!box) return;
      var open = box.hidden;
      box.hidden = !open;
      btn.setAttribute('aria-expanded', String(open));
      btn.classList.toggle('is-open', open);
    });
  });

  /* ---------- 对比结果面板：左差异清单，右上下两份原文对照 ---------- */
  var cvState = null;
  var cvCur = -1;
  function cvRow(it, i) {
    var d = document.createElement('div');
    d.className = 'cv-item';
    d.dataset.i = String(i);
    var head = document.createElement('div');
    head.className = 'cv-item-h';
    var pos = document.createElement('i');
    pos.textContent = (it.sheet ? it.sheet + ' · ' : '') + (it.pos || '');
    head.appendChild(pos);
    // 「改了」两个字不写了（绝大多数都是改了，摆在那儿只占地方）；
    // 只有左边 / 右边新加 / 只改格式还得留个记号
    if (it.kind && it.cat && it.cat !== 'chg') {
      var kd = document.createElement('span');
      kd.className = 'cv-kind' + (it.cat === 'left' ? ' is-left' : it.cat === 'right' ? ' is-right' : it.cat === 'fmt' ? ' is-fmt' : ' is-chg');
      kd.textContent = it.kind;
      head.appendChild(kd);
    }
    // 看完这条就收起来（跟校对面板那个叉一样）
    var x = document.createElement('button');
    x.className = 'cv-mark';
    x.type = 'button';
    x.title = '这条不用细看，收进上方';
    x.setAttribute('aria-label', '收起这条');
    x.innerHTML = '<svg viewBox="0 0 16 16" aria-hidden="true">' + '<path d="M4.2 4.2 11.8 11.8M11.8 4.2 4.2 11.8"/></svg>';
    x.addEventListener('click', function (e) {
      e.stopPropagation();
      if (cvSkip.has(i)) cvSkip.delete(i);else cvSkip.add(i);
      cvUpdFold();
    });
    head.appendChild(x);
    d.appendChild(head);
    // 一条下面写「加粗表头：内容」，跟原稿不一样的字画成红色
    var pairs = Array.isArray(it.pairs) ? it.pairs : [];
    if (pairs.length) {
      pairs.forEach(function (pr) {
        var row = document.createElement('div');
        row.className = 'cv-pair';
        var b = document.createElement('b');
        b.textContent = pr.name || '';
        row.appendChild(b);
        row.appendChild(document.createTextNode('：'));
        // 只写改后的值，用户看不出原来是啥（尤其「内容：9」这种只剩一个字的）
        // 两句都写：原来什么样、改成什么样
        var av = String(pr.a == null ? '' : pr.a).trim();
        var bv = String(pr.b == null ? '' : pr.b).trim();
        var diff = cvNorm(av) !== cvNorm(bv);
        if (av && bv && diff) {
          row.appendChild(document.createTextNode(av + '，改成 '));
          var sp = document.createElement('span');
          sp.innerHTML = pr.html || bv;
          row.appendChild(sp);
        } else if (av && !bv) {
          row.appendChild(document.createTextNode(av));
          var em = document.createElement('span');
          em.className = 'cv-old';
          em.textContent = '（右边没有）';
          row.appendChild(em);
        } else if (!av && bv) {
          var _em = document.createElement('span');
          _em.className = 'cv-old';
          _em.textContent = '（左边没有），右边是 ';
          row.appendChild(_em);
          var _sp = document.createElement('span');
          _sp.innerHTML = pr.html || bv;
          row.appendChild(_sp);
        } else {
          var _sp2 = document.createElement('span');
          _sp2.innerHTML = pr.html || '';
          row.appendChild(_sp2);
        }
        d.appendChild(row);
      });
    } else {
      if (it.a) {
        var a = document.createElement('div');
        a.className = 'cv-snip is-a';
        a.textContent = it.a;
        d.appendChild(a);
      }
      if (it.b) {
        var b2 = document.createElement('div');
        b2.className = 'cv-snip is-b';
        b2.textContent = it.b;
        d.appendChild(b2);
      }
    }
    d.addEventListener('click', function () {
      return cvJump(i);
    });
    return d;
  }

  // ---- 右栏两栏铺整篇原文：跟校对面板同一个做法 ----
  // 面板一打开就把原稿、改后各整篇取回来（只取一次），
  // 之后点哪一条，就在这份整篇上把那一处标黄、滚到眼前，不再重画一篇。
  var cvFull = {
    a: '',
    b: ''
  };
  var cvFullSeq = 0;
  function cvPrefetch() {
    return _cvPrefetch.apply(this, arguments);
  }
  function _cvPrefetch() {
    _cvPrefetch = _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee102() {
      var seq, one, _yield$Promise$all, _yield$Promise$all2, ha, hb;
      return _regenerator().w(function (_context103) {
        while (1) switch (_context103.n) {
          case 0:
            if (cvState) {
              _context103.n = 1;
              break;
            }
            return _context103.a(2);
          case 1:
            seq = ++cvFullSeq;
            one = /*#__PURE__*/function () {
              var _ref96 = _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee101(path) {
                var j, _t46;
                return _regenerator().w(function (_context102) {
                  while (1) switch (_context102.p = _context102.n) {
                    case 0:
                      if (path) {
                        _context102.n = 1;
                        break;
                      }
                      return _context102.a(2, '');
                    case 1:
                      _context102.p = 1;
                      _context102.n = 2;
                      return api('/api/peek', {
                        path: path,
                        text: ''
                      });
                    case 2:
                      j = _context102.v;
                      return _context102.a(2, j && j.html || '');
                    case 3:
                      _context102.p = 3;
                      _t46 = _context102.v;
                      return _context102.a(2, '');
                  }
                }, _callee101, null, [[1, 3]]);
              }));
              return function one(_x21) {
                return _ref96.apply(this, arguments);
              };
            }();
            _context103.n = 2;
            return Promise.all([one(cvState.a_path), one(cvState.b_path)]);
          case 2:
            _yield$Promise$all = _context103.v;
            _yield$Promise$all2 = _slicedToArray(_yield$Promise$all, 2);
            ha = _yield$Promise$all2[0];
            hb = _yield$Promise$all2[1];
            if (!(seq !== cvFullSeq || !cvState)) {
              _context103.n = 3;
              break;
            }
            return _context103.a(2);
          case 3:
            // 早就换了一份文件，这批不要了
            cvFull = {
              a: ha,
              b: hb
            };
            if (cvCur >= 0) cvJump(cvCur); // 取回来了补画一次
          case 4:
            return _context103.a(2);
        }
      }, _callee102);
    }));
    return _cvPrefetch.apply(this, arguments);
  }
  var cvNorm = function cvNorm(t) {
    return String(t || '').replace(/\s+/g, '');
  };
  function cvFullHtml(side, it) {
    var html = cvFull[side];
    if (!html) {
      return '<p class="cv-para">正在把原文铺上来…</p>';
    }
    var box = document.createElement('div');
    box.innerHTML = html;
    // 这一条在这一侧到底变了哪几处：按「表头：内容」里存的两侧原文去对，
    // 命中哪一块，再拿对面的原文跟它逐字比，把变掉的字单独描出来
    var pairs = (Array.isArray(it.pairs) ? it.pairs : []).map(function (p) {
      return {
        n: cvNorm(side === 'a' ? p.a : p.b),
        o: side === 'a' ? p.b || '' : p.a || ''
      };
    }).filter(function (p) {
      return p.n;
    });
    if (!pairs.length) {
      var mine = side === 'a' ? it.a_full : it.b_full;
      var other = side === 'a' ? it.b_full : it.a_full;
      if (cvNorm(mine)) pairs.push({
        n: cvNorm(mine),
        o: other || ''
      });
    }
    // 表格里按「格」判，段落按「段」判；只标命中那一块，别整篇发黄
    var mark = function mark(el) {
      var t = cvNorm(el.textContent);
      if (!t) return;
      // 只认「这一块里有这段字」：反着判（这段字里有这一块）会把 "1" 这种
      // 只有一两个字的格子全标黄
      var hit = pairs.filter(function (x) {
        return x.n.length >= 4 && t.includes(x.n);
      });
      if (!hit.length) return;
      // 一句话可能同时落在好几个格子里（比如整列都写了「并加装…」），
      // 取「跟对面原文差得最少」的那一块，也就是真正被改动的那一格
      var core = t.replace(/^\s+|\s+$/g, '');
      var best = hit[0],
        bestD = Infinity;
      hit.forEach(function (x) {
        var _cvDiffEx = cvDiffEx(core, String(x.o || '').replace(/[ \t]+/g, ' ').trim()),
          mask = _cvDiffEx.mask,
          gaps = _cvDiffEx.gaps;
        var d = mask.filter(Boolean).length + gaps.reduce(function (s, g) {
          return s + g.text.length;
        }, 0);
        if (d < bestD) {
          bestD = d;
          best = x;
        }
      });
      el.classList.add('pk-hit');
      cvPaintWords(el, best.o, side);
    };
    box.querySelectorAll('.pv-td').forEach(mark);
    box.querySelectorAll('p').forEach(function (el) {
      if (el.closest('.pv-td')) return; // 格子里的段落不单独标
      mark(el);
    });
    // 表格：整行逐列对上才算这一行，再拿两侧逐列比，只标真不一样的那几格。
    // 短值（「4」「9」「赵六」）靠这条定位，不然按字面包含去捞会把整列都染黄
    if (!box.querySelector('.pk-hit') && it.tbl) {
      var splitVals = function splitVals(v) {
        return String(v == null ? '' : v).split('|').map(function (x) {
          return cvNorm(x);
        });
      };
      var _mine = splitVals(side === 'a' ? it.a_full : it.b_full);
      var _other = splitVals(side === 'a' ? it.b_full : it.a_full);
      var trs = Array.prototype.slice.call(box.querySelectorAll('.pv-tr'));
      var tr = null;
      if (_mine.filter(Boolean).length) {
        tr = trs.find(function (t) {
          var tds = Array.prototype.slice.call(t.querySelectorAll('.pv-td')).map(function (td) {
            return cvNorm(td.textContent);
          });
          if (tds.length < _mine.length) return false;
          // 每一列都得对上（空值不参与），宁可找不到也不乱标
          return _mine.every(function (v, k) {
            return !v || tds[k] === v;
          });
        }) || null;
      }
      if (tr) {
        var tds = Array.prototype.slice.call(tr.querySelectorAll('.pv-td'));
        var n = 0;
        _mine.forEach(function (v, k) {
          if (cvNorm(_other[k] || '') === v) return; // 这一列两边一样，不标
          if (tds[k]) {
            tds[k].classList.add('pk-hit');
            cvPaintWords(tds[k], _other[k] || '', side);
            n++;
          }
        });
        // 整行这一侧根本没有（新增/删除）或一列都没标上，就整行给个底
        if (!n) {
          tr.classList.add('pk-hit-row');
          tds.forEach(function (td) {
            return td.classList.add('pk-hit');
          });
        }
      }
    }
    return box.innerHTML;
  }

  // moveX 只让其中一栏算横向位置（算出来两栏一起挪），另一栏只管纵向，
  // 否则两边各算各的，scrollLeft 不一样，上下就错开了
  // 逐字比：返回 { mask, gaps }
  //   mask[i] === true  这边第 i 个字是变的
  //   gaps[]            对面有、这边没有的那几个字，记在这边第几个字之前
  function cvDiffEx(a, b) {
    var n = a.length,
      m = b.length;
    if (!n) return {
      mask: [],
      gaps: m ? [{
        at: 0,
        text: b
      }] : []
    };
    if (!m) return {
      mask: new Array(n).fill(true),
      gaps: []
    };
    if (n * m > 400000) return {
      mask: new Array(n).fill(true),
      gaps: []
    };
    var w = m + 1;
    var dp = new Int16Array((n + 1) * w);
    for (var _i = n - 1; _i >= 0; _i--) {
      for (var _j = m - 1; _j >= 0; _j--) {
        dp[_i * w + _j] = a[_i] === b[_j] ? dp[(_i + 1) * w + _j + 1] + 1 : Math.max(dp[(_i + 1) * w + _j], dp[_i * w + _j + 1]);
      }
    }
    var mask = new Array(n).fill(true);
    var gaps = [];
    var addGap = function addGap(at, ch) {
      var last = gaps[gaps.length - 1];
      if (last && last.at === at) last.text += ch;else gaps.push({
        at: at,
        text: ch
      });
    };
    var i = 0,
      j = 0;
    while (i < n && j < m) {
      if (a[i] === b[j]) {
        mask[i] = false;
        i++;
        j++;
      } else if (dp[(i + 1) * w + j] >= dp[i * w + j + 1]) i++;else {
        addGap(i, b[j]);
        j++;
      }
    }
    while (j < m) {
      addGap(n, b[j]);
      j++;
    }
    return {
      mask: mask,
      gaps: gaps
    };
  }

  // 把这一块里的字按「旧绿新红」上色，其余原样黑：
  //   原稿这一侧，被改掉/替换掉的那几个字 — 绿（看得出原来写的是什么）
  //   改后这一侧，新写上去的那几个字 — 红
  //   改后这一侧，原稿里有、这里删掉的字 — 绿字补在原位
  // 其余所有没问题的字保持原来的墨色，不铺底、不加粗
  function cvPaintWords(el, other, side) {
    var t = el.textContent || '';
    if (!t || t.length > 4000) return;
    var isA = side === 'a';
    var o = String(other || '').replace(/[ \t]+/g, ' ').trim();
    // 原文段落常带缩进空白；空白不参与比对，比完原样还回去
    var lead = t.length - t.replace(/^\s+/, '').length;
    var tail = t.length - t.replace(/\s+$/, '').length;
    var core = t.slice(lead, t.length - tail);
    var _cvDiffEx2 = cvDiffEx(core, o),
      mask = _cvDiffEx2.mask,
      gaps = _cvDiffEx2.gaps;
    if (!mask.some(Boolean) && !(gaps.length && isA)) return;
    var gapAt = {};
    gaps.forEach(function (g) {
      gapAt[g.at] = (gapAt[g.at] || '') + g.text;
    });
    var frag = document.createDocumentFragment();
    if (lead) frag.appendChild(document.createTextNode(t.slice(0, lead)));
    var buf = '',
      cur = null;
    var flush = function flush() {
      if (!buf) return;
      if (cur) {
        var sp = document.createElement('span');
        sp.className = cur;
        sp.textContent = buf;
        frag.appendChild(sp);
      } else {
        frag.appendChild(document.createTextNode(buf));
      }
      buf = '';
    };
    // 对面有、这边没有的字：原稿这侧只放一道绿线把位置点出来
    // （正文里本来就短一截，不点一下就完全看不出这里被动过）；
    // 改后那侧不补旧字，那边只留红，免得红绿混在一起分不清
    var putGap = function putGap(at) {
      if (!isA || !gapAt[at]) return;
      flush();
      var sp = document.createElement('span');
      sp.className = 'pk-ins';
      sp.title = '原稿这里没有，是改后新加的';
      frag.appendChild(sp);
    };
    for (var k = 0; k <= core.length; k++) {
      putGap(k);
      if (k === core.length) break;
      var cls = mask[k] ? isA ? 'pk-old' : 'pk-red' : null;
      if (cls !== cur) {
        flush();
        cur = cls;
      }
      buf += core[k];
    }
    flush();
    if (tail) frag.appendChild(document.createTextNode(t.slice(t.length - tail)));
    el.textContent = '';
    el.appendChild(frag);
  }
  function cvScrollToHit(box, moveX) {
    var hit = box.querySelector('.pk-hit');
    if (!hit) return;
    // 命中的格如果在表格里，先横向把那一列挪进来——两栏一起挪，上下才对得齐
    var tb = moveX ? hit.closest('.pv-tb') : null;
    // 那一列本来就在视野里就别动：一动整张表就歪了，反而看不清是哪一行
    if (tb && hit.classList.contains('pv-td')) {
      var tr = tb.getBoundingClientRect();
      var hr = hit.getBoundingClientRect();
      if (hr.left < tr.left || hr.right > tr.right) {
        var x = Math.max(0, hr.left - tr.left + tb.scrollLeft);
        cvScrollX(x);
      }
    }
    // 竖向用容器自己的偏移，别让 scrollIntoView 把整个面板带着跳
    var bb = box.getBoundingClientRect();
    var hb = hit.getBoundingClientRect();
    var delta = hb.top - bb.top - (bb.height / 2 - hb.height / 2);
    box.scrollTop = Math.max(0, box.scrollTop + delta);
  }

  // 上下两栏各滚各的会错行：这里把两栏里「命中那一块」在各自视口里的纵向位置
  // 拉成同一处，一行一行才对得起来（先让下面那栏让步，它滚到边界了再让上面退）
  function cvSyncV() {
    var a = $('#dv-a');
    var b = $('#dv-b');
    if (!a || !b) return;
    var ha = a.querySelector('.pk-hit');
    var hb = b.querySelector('.pk-hit');
    if (!ha || !hb) return;
    var gapY = function gapY() {
      var ra = a.getBoundingClientRect();
      var rb = b.getBoundingClientRect();
      return ha.getBoundingClientRect().top - ra.top - (hb.getBoundingClientRect().top - rb.top);
    };
    for (var k = 0; k < 3; k++) {
      var d = gapY();
      if (Math.abs(d) < 1) return;
      var before = b.scrollTop;
      b.scrollTop = Math.max(0, b.scrollTop - d);
      if (Math.abs(b.scrollTop - before) < 0.5) break; // 滚不动了
    }
    for (var _k = 0; _k < 3; _k++) {
      var _d = gapY();
      if (Math.abs(_d) < 1) return;
      var _before = a.scrollTop;
      a.scrollTop = Math.max(0, a.scrollTop + _d);
      if (Math.abs(a.scrollTop - _before) < 0.5) return;
    }
  }

  // 收起来的条目：跟校对面板一样，列表顶上一行「已收起 N 条」，点开才铺回来
  var cvSkip = new Set();
  var cvFoldOpen = false;
  function cvUpdFold() {
    var list = $('#dv-list');
    if (!list) return;
    var done = 0;
    $$('#dv-list .cv-item').forEach(function (el) {
      var on = cvSkip.has(+el.dataset.i);
      el.classList.toggle('is-fold', on);
      if (on) done++;
    });
    var bar = $('#dv-fold');
    if (!done) {
      if (bar) bar.remove();
      list.classList.remove('is-open');
      cvFoldOpen = false;
      return;
    }
    if (!bar) {
      bar = document.createElement('div');
      bar.className = 'cv-fold';
      bar.id = 'dv-fold';
      bar.addEventListener('click', function (e) {
        e.stopPropagation();
        cvFoldOpen = !cvFoldOpen;
        $('#dv-list').classList.toggle('is-open', cvFoldOpen);
        cvUpdFold();
      });
      list.insertBefore(bar, list.firstChild);
    } else if (bar !== list.firstElementChild) {
      list.insertBefore(bar, list.firstChild);
    }
    bar.classList.add('is-on');
    bar.classList.toggle('is-open', cvFoldOpen);
    bar.innerHTML = '<span>已收起 ' + done + ' 条</span>' + '<em>' + (cvFoldOpen ? '收起 ▴' : '展开 ▾') + '</em>';
  }
  function cvJump(i) {
    if (!cvState) return;
    var it = cvState.issues[i];
    if (!it) return;
    cvCur = i;
    $$('#dv-list .cv-item').forEach(function (el) {
      el.classList.toggle('is-on', Number(el.dataset.i) === i);
    });
    // 右上下两栏跟校对面板一样：铺的是整篇原文，只把这一处标黄，然后滚过去
    var a = $('#dv-a');
    var b = $('#dv-b');
    // 先把两栏都铺好，列宽也统一了，最后再滚——先滚后改列宽，
    // 换行一变高度就变，滚到的位置又漂了
    if (a) {
      a.innerHTML = cvFullHtml('a', it);
      a.classList.toggle('is-empty', !it.a);
    }
    if (b) {
      b.innerHTML = cvFullHtml('b', it);
      b.classList.toggle('is-empty', !it.b);
    }
    var wa = $('#dv-a-name');
    var wb = $('#dv-b-name');
    if (wa) wa.textContent = it.a ? (it.sheet ? it.sheet + ' · ' : '') + (it.pos || '') : '这一处左边没有';
    if (wb) wb.textContent = it.b ? (it.sheet ? it.sheet + ' · ' : '') + (it.pos || '') : '这一处右边没有';
    cvSyncCols();
    var ta0 = $('#dv-a .pv-tb');
    if (ta0 && $('#dv-b .pv-tb')) cvScrollX(ta0.scrollLeft);
    cvBindTblScroll();
    if (a) cvScrollToHit(a, true);
    if (b) cvScrollToHit(b, false);
    cvSyncV();
    // 列宽/字体稳定之后高度还会微调一下，隔一帧和稍后再各对齐一次
    requestAnimationFrame(function () {
      return cvSyncV();
    });
    setTimeout(function () {
      return cvSyncV();
    }, 160);
  }

  // 上下两栏各按自己的内容排表，列宽一定不一样；这里先把宽放开量一遍自然宽，
  // 每列取两边最宽的那个，再把两边都设成同一个宽度，逐列才对得齐
  function cvSyncCols() {
    var A = $$('#dv-a .pv-tb');
    var B = $$('#dv-b .pv-tb');
    var rowsOf = function rowsOf(t) {
      return Array.prototype.slice.call(t.querySelectorAll('.pv-tr'));
    };
    A.forEach(function (ta, i) {
      var tb = B[i];
      if (!tb) return;
      var tables = [ta, tb];
      tables.forEach(function (t) {
        t.querySelectorAll('.pv-td').forEach(function (c) {
          c.style.width = '';
          c.style.minWidth = '';
          c.style.maxWidth = '';
        });
      });
      var n = 0;
      tables.forEach(function (t) {
        return rowsOf(t).forEach(function (r) {
          n = Math.max(n, r.children.length);
        });
      });
      if (!n) return;
      var w = new Array(n).fill(80);
      // 量之前先让浏览器按内容排一次（读布局会强制回流）
      tables.forEach(function (t) {
        return rowsOf(t).forEach(function (r) {
          Array.prototype.forEach.call(r.children, function (c, k) {
            w[k] = Math.max(w[k], Math.round(c.getBoundingClientRect().width));
          });
        });
      });
      tables.forEach(function (t) {
        return rowsOf(t).forEach(function (r) {
          Array.prototype.forEach.call(r.children, function (c, k) {
            c.style.width = w[k] + 'px';
            c.style.minWidth = w[k] + 'px';
            c.style.maxWidth = w[k] + 'px';
          });
        });
      });
    });
  }

  // 表格行多、列宽：把当前这一行（和真正变了的那格）滚进视野。
  // 列宽由后端按两侧一起定死，所以上下两栏可以滚到同一个位置，列能对齐。
  // 上下两栏横向摆到同一位置（列宽一致，才对得齐）
  function cvScrollX(x) {
    cvLockScroll = true;
    ['#dv-a .pv-tb', '#dv-b .pv-tb'].forEach(function (sel) {
      var t = $(sel);
      if (t) t.scrollLeft = x;
    });
    requestAnimationFrame(function () {
      cvLockScroll = false;
    });
  }

  // 手动拖动其中一侧，另一侧跟着走
  var cvLockScroll = false;
  function cvBindTblScroll() {
    var ta = $('#dv-a .pv-tb');
    var tb = $('#dv-b .pv-tb');
    if (!ta || !tb) return;
    [[ta, tb], [tb, ta]].forEach(function (_ref15) {
      var _ref16 = _slicedToArray(_ref15, 2),
        x = _ref16[0],
        y = _ref16[1];
      x.addEventListener('scroll', function () {
        if (cvLockScroll) return;
        cvLockScroll = true;
        y.scrollLeft = x.scrollLeft;
        requestAnimationFrame(function () {
          cvLockScroll = false;
        });
      });
    });
  }
  function cvOpen(dv) {
    var mask = $('#dv-mask');
    if (!mask || !dv) return;
    cvState = dv;
    cvCur = -1;
    cvSkip = new Set();
    cvFoldOpen = false;
    var c = dv.counts || {};
    var cnt = $('#dv-count');
    if (cnt) {
      cnt.textContent = "\u5171 ".concat(dv.total, " \u5904 \xB7 \u6539\u4E86 ").concat(c.chg || 0, " \xB7 \u53EA\u6709\u5DE6\u8FB9 ").concat(c.left || 0) + " \xB7 \u53EA\u6709\u53F3\u8FB9 ".concat(c.right || 0) + (dv.capped ? '（只列前 1200 处）' : '');
    }
    var st = $('#dv-stat');
    if (st) st.textContent = dv.stats || '';
    var nm = $('#dv-names');
    if (nm) nm.textContent = (dv.a_name || '') + '  ⇄  ' + (dv.b_name || '');
    var an = $('#dv-a-name');
    var bn = $('#dv-b-name');
    if (an) an.textContent = dv.a_name || '';
    if (bn) bn.textContent = dv.b_name || '';
    var list = $('#dv-list');
    if (list) {
      list.innerHTML = '';
      if (!dv.issues || !dv.issues.length) {
        var e = document.createElement('div');
        e.className = 'cv-empty';
        e.textContent = '两边内容完全一致，没有可看的差异。';
        list.appendChild(e);
      } else {
        dv.issues.forEach(function (it, i) {
          return list.appendChild(cvRow(it, i));
        });
      }
    }
    var a = $('#dv-a');
    var b = $('#dv-b');
    if (a) a.innerHTML = '';
    if (b) b.innerHTML = '';
    cvFull = {
      a: '',
      b: ''
    };
    mask.classList.add('is-on');
    cvPrefetch();
    if (dv.issues && dv.issues.length) setTimeout(function () {
      return cvJump(0);
    }, 60);
  }
  function cvHide() {
    var m = $('#dv-mask');
    if (m) m.classList.remove('is-on');
  }

  // 只保留「最小化」一种收起方式：关掉会把这份结果连同清单一起丢掉，
  // 用户要的是「收起、随时能点开」，那就别留两条路
  function cvClose() {
    cvHide();
    cvState = null;
    cvCur = -1;
  }

  // 收起来（不是关掉）：结果留着，点左下角那个小条还能原样展开
  function cvMin() {
    cvHide(); // 收起，结果留在暂存里，点「查看暂存」能原样展开
  }
  // 收起后再打开：还停在原来那条差异上，不从头来
  function cvResume() {
    var m = $('#dv-mask');
    if (!m || !cvState) return;
    m.classList.add('is-on');
    if (cvCur < 0) cvJump(0);
  }
  on('#dv-min', 'click', cvMin);
  // 点面板外的蒙层 = 收起来，不关：误触一下不该把刚算出来的对比结果弄丢
  var dvMaskEl = $('#dv-mask');
  if (dvMaskEl) {
    dvMaskEl.addEventListener('click', function (e) {
      if (e.target === dvMaskEl && cvState) cvMin();
    });
  }
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    var m = $('#dv-mask');
    if (m && m.classList.contains('is-on')) {
      cvMin(); // 跟「最小化」一个行为：收起来，结果留着
      e.stopPropagation();
    }
  });
  on('[data-run="compare"]', 'click', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee10() {
    var a, b, checks;
    return _regenerator().w(function (_context10) {
      while (1) switch (_context10.n) {
        case 0:
          a = $('#cp-a') && $('#cp-a').value.trim() || '';
          b = $('#cp-b') && $('#cp-b').value.trim() || '';
          if (a) {
            _context10.n = 1;
            break;
          }
          return _context10.a(2, log('先选要处理的文件', 'l-err'));
        case 1:
          checks = $$('#cp-checks input[data-c]:checked').map(function (c) {
            return c.value;
          });
          _context10.n = 2;
          return run(b ? '对比' : '校对', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee1() {
            var j, n, d;
            return _regenerator().w(function (_context1) {
              while (1) switch (_context1.n) {
                case 0:
                  _context1.n = 1;
                  return api('/api/compare', {
                    a: a,
                    b: b,
                    checks: checks
                  });
                case 1:
                  j = _context1.v;
                  if (!(j.style === 'proofread')) {
                    _context1.n = 2;
                    break;
                  }
                  if (j.preview && j.preview.issues && j.preview.issues.length) pvOpen(j.preview, checks);
                  n = j.preview && j.preview.issues ? j.preview.issues.length : 0;
                  return _context1.a(2, n ? trtpl('查出 {0} 处需留意，右边逐条看、逐条改', n) : trText('没查出问题，这份看着挺干净'));
                case 2:
                  if (j.diffview && j.diffview.total) cvOpen(j.diffview);
                  d = j.diffview && j.diffview.total || 0;
                  return _context1.a(2, d ? "\u5171 ".concat(d, " \u5904\u5DEE\u5F02") : '两边一样，没找出差异');
              }
            }, _callee1);
          })));
        case 2:
          return _context10.a(2);
      }
    }, _callee10);
  })));

  /* ---------- 装订检测：白边够不够 ---------- */
  // 只看白边：把一页当黑白图，找到有笔画的那块外框，框到纸边的距离就是留白。
  // 上下按纸高比，左右按纸宽比，最后都换成毫米，跟你量的尺子对得上。
  var bindSize = 'small';
  var bindSide = 'left';
  var bindJudge = 'strict'; // strict 严格（默认）/ loose 宽松
  var bindLoosePct = 0.5; // 宽松时允许线内墨迹占多大比例
  var BIND_MM = {
    small: 15,
    medium: 20,
    large: 25
  };
  function bindNeedMm() {
    var el = $('#bind-custom');
    var raw = el ? String(el.value || '').trim() : '';
    var v = parseFloat(raw);
    if (raw && v > 0) return v;
    return BIND_MM[bindSize] || 15;
  }
  $$('#bind-size .seg-btn').forEach(function (b) {
    return b.addEventListener('click', function () {
      bindSize = b.dataset.bsz;
      $$('#bind-size .seg-btn').forEach(function (o) {
        return o.classList.toggle('is-on', o === b);
      });
    });
  });
  $$('#bind-side .seg-btn').forEach(function (b) {
    return b.addEventListener('click', function () {
      bindSide = b.dataset.bside;
      $$('#bind-side .seg-btn').forEach(function (o) {
        return o.classList.toggle('is-on', o === b);
      });
    });
  });

  // 严格：线内有一点墨迹就不算过；宽松：线内零星一小块（占比不超这个数）放过
  function bindPaintJudge() {
    // 严格时这一项根本用不上，整个收起来；宽松时才露出来填百分比
    var field = document.querySelector('.bind-loosepct');
    if (field) field.hidden = bindJudge === 'strict';
  }
  $$('#bind-judge .seg-btn').forEach(function (b) {
    return b.addEventListener('click', function () {
      bindJudge = b.dataset.bjudge;
      $$('#bind-judge .seg-btn').forEach(function (o) {
        return o.classList.toggle('is-on', o === b);
      });
      bindPaintJudge();
    });
  });
  var bindPctEl = $('#bind-loosepct');
  if (bindPctEl) {
    bindPctEl.addEventListener('input', function () {
      var raw = String(bindPctEl.value).replace(/[^0-9.]/g, '');
      if (raw !== bindPctEl.value) bindPctEl.value = raw;
      var v = parseFloat(raw);
      bindLoosePct = isFinite(v) && v >= 0 ? v : 0.5; // 框里空着就按 0.5 走，但别把字填进去
    });
    bindPctEl.addEventListener('blur', function () {
      if (!String(bindPctEl.value).trim()) bindPctEl.value = ''; // 留空就留空，占位小字还在
    });
  }
  bindPaintJudge();

  // 整份结果留在 bindAll 里（原始顺序）；左边列表按四种看法筛一遍，右边永远显示当前这一张。
  // 图上两条线——虚线是「要求留到的位置」，红线是「实际内容顶到哪」，中间的红块就是被装订吃掉的部分。
  var bindAll = [];
  var bindList = [];
  var bindSort = 'asc'; // asc 正序 / desc 倒序
  var bindFilter = 'bad'; // all 全部 / ok 符合装订 / bad 不符合装订
  var bindIdx = 0;
  var bindNeedVal = 15;
  var bindSideNow = 'left';
  var bindFolder = '';
  var BIND_FILTER_CN = {
    all: '全部',
    ok: '符合装订',
    bad: '不符合装订'
  };
  function bindItemHtml(r, i) {
    var gap = r.soft ? '<span class="bi-gap is-soft">零星 ' + r.got_mm.toFixed(1) + ' mm</span>' : r.ok ? '<span class="bi-gap is-ok">够</span>' : '<span class="bi-gap">差 <b>' + (bindNeedVal - r.got_mm).toFixed(1) + '</b> mm</span>';
    return '<button class="bind-item' + (r.ok ? ' is-okitem' : '') + '" type="button" data-i="' + i + '">' + '<span class="bi-line"><span class="bi-file">' + r.file + '</span>' + gap + '</span>' + '<span class="bi-meta">第 ' + r.page + ' 页</span>' + '</button>';
  }

  // 排序和筛选是两件事，可以叠着用：不符合装订 + 倒序 也成立
  function bindPick() {
    var arr;
    if (bindFilter === 'ok') arr = bindAll.filter(function (r) {
      return r.ok;
    });else if (bindFilter === 'bad') arr = bindAll.filter(function (r) {
      return !r.ok;
    });else arr = bindAll.slice();
    if (bindSort === 'desc') arr = arr.slice().reverse();
    return arr;
  }
  function bindSyncViews() {
    $$('#bind-sort .seg-btn').forEach(function (b) {
      return b.classList.toggle('is-on', b.dataset.sort === bindSort);
    });
    $$('#bind-filter .seg-btn').forEach(function (b) {
      return b.classList.toggle('is-on', b.dataset.filter === bindFilter);
    });
  }
  function bindRenderList() {
    var names = $('#bind-names');
    var okN = bindAll.filter(function (r) {
      return r.ok;
    }).length;
    var badN = bindAll.length - okN;
    var okEl = $('#bind-okn'),
      badEl = $('#bind-badn');
    if (okEl) okEl.textContent = okN;
    if (badEl) badEl.textContent = badN;
    // 这一档一条都没有时，右栏还是要留着：空纸 + 那两条参考线，别整块空掉
    {
      var stage = $('#bind-stage');
      if (stage) stage.hidden = false;
      if (!bindList.length) bindShowEmpty();
    }
    if (!names) return;
    if (!bindList.length) {
      names.innerHTML = '<div class="bind-none">这一档里没有</div>';
      return;
    }
    names.innerHTML = bindList.map(function (r, i) {
      return bindItemHtml(r, i);
    }).join('');
    if (badN === 0 && bindFilter === 'bad') names.innerHTML = '<div class="bind-none">全部够装订</div>';
  }

  // 结果卡顶到视野最上面；只在这几秒的窗口里生效，免得翻页时页面乱跳
  var bindFocusUntil = 0;
  // 布局会随列表和图不断长高，逐帧盯两秒半：卡片没顶到上面就再对一次，比定时器可靠
  function bindFocusWatch() {
    var t0 = Date.now();
    var _tick = function tick() {
      var box = $('#bind-out');
      if (!box || box.hidden) return;
      if (box.getBoundingClientRect().top > 80) bindFocusOut();
      if (Date.now() - t0 < 2500) requestAnimationFrame(_tick);
    };
    requestAnimationFrame(_tick);
  }
  function bindFocusOut() {
    if (Date.now() > bindFocusUntil) return;
    var box = $('#bind-out');
    if (!box || box.hidden) return;
    try {
      box.scrollIntoView({
        block: 'start'
      });
    } catch (e) {}
  }
  function bindRender(j) {
    var out = $('#bind-out');
    var stage = $('#bind-stage');
    var hold = $('#bind-hold');
    if (!out) return;
    bindNeedVal = j.need_mm;
    bindSideNow = j.side;
    bindFolder = j.folder || '';
    var rows = (j.rows || []).filter(function (r) {
      return !r.err;
    });
    bindAll = rows.map(function (r, i) {
      return Object.assign({}, r, {
        seq: i + 1
      });
    });
    var _cnt = {};
    bindAll.forEach(function (r) {
      _cnt[r.file] = (_cnt[r.file] || 0) + 1;
    });
    bindAll.forEach(function (r) {
      r.fileCount = _cnt[r.file] || 1;
    });
    bindSort = 'asc';
    bindFilter = 'bad';
    bindSyncViews();
    if (j.skipped) log('超过 ' + j.limit + ' 页的部分这次没看，可以分两趟', 'l-warn');
    if (!bindAll.length) {
      if (hold) hold.hidden = true;
      out.hidden = false;
      bindList = [];
      bindRenderList();
      if (stage) stage.hidden = true;
      return;
    }
    out.hidden = false;
    if (hold) hold.hidden = true;
    bindApply(0);
    // 结果出来就把这张大卡拉到眼前，上面那截不用看了。
    // 图是异步加载的，图一出来卡片高度会变、还会被 scroll anchoring 拽回去，
    // 所以开个时间窗：这几秒里不管谁触发，都把卡片顶对齐一次
    bindFocusUntil = Date.now() + 2500;
    bindFocusOut();
    bindFocusWatch();
  }

  // seq 给了就定位到那一条，没给就停在第 0 条
  function bindApply(seq) {
    bindList = bindPick();
    bindRenderList();
    var stage = $('#bind-stage');
    if (stage) stage.hidden = false; // 筛空了也留着：右栏是空纸加参考线
    if (!bindList.length) return;
    var i = 0;
    if (seq) {
      for (var k = 0; k < bindList.length; k++) if (bindList[k].seq === seq) {
        i = k;
        break;
      }
    }
    bindShow(i);
  }
  function bindShow(i) {
    if (!bindList.length) return;
    bindIdx = Math.max(0, Math.min(bindList.length - 1, i));
    var r = bindList[bindIdx];
    var img = $('#bind-img');
    var zone = $('#bind-zone');
    var cut = $('#bind-cut');
    var edge = $('#bind-edge');
    var pos = $('#bind-pos');
    var prev = $('#bind-prev');
    var next = $('#bind-next');
    if (!img || !zone || !cut || !edge) return;
    var frameBox = $('#bind-frame');
    if (frameBox) frameBox.classList.remove('is-empty');
    // 右栏直接取这一页的整图（不靠检测时存的小缩略图）
    if (r.path) {
      img.style.visibility = 'visible';
      img.onload = function () {
        bindFocusOut();
      }; // 图一撑开高度就补一次，防止被拽回顶部
      img.src = bindPageUrl(r.path, r.page);
    } else {
      img.removeAttribute('src');
      img.style.visibility = 'hidden';
    }
    var side = r.side || bindSideNow;
    var horiz = side === 'left' || side === 'right'; // 线是竖的
    var flip = side === 'right' || side === 'bottom'; // 从反方向量
    var p = function p(v) {
      return Math.max(0, Math.min(100, flip ? 100 - v : v));
    };
    var A = p(r.need_pct || 0); // 虚线：要求
    var B = p(r.got_pct || 0); // 红线：实际
    var lo = Math.min(A, B);
    var hi = Math.max(A, B);
    var place = function place(el, from, size) {
      el.style.left = el.style.top = el.style.width = el.style.height = '';
      if (horiz) {
        el.style.top = '0';
        el.style.bottom = '0';
        el.style.left = from + '%';
        el.style.width = size + '%';
      } else {
        el.style.left = '0';
        el.style.right = '0';
        el.style.top = from + '%';
        el.style.height = size + '%';
      }
    };
    cut.className = 'bind-cut ' + (horiz ? 'is-v' : 'is-h');
    edge.className = 'bind-edge ' + (horiz ? 'is-v' : 'is-h');
    var t1 = $('#bind-tag1');
    var t2 = $('#bind-tag2');
    place(zone, lo, Math.max(0, hi - lo));
    place(cut, A, 0);
    place(edge, B, 0);
    // 两个标签放到图外，别压在图上挡字
    if (t1) t1.textContent = '装订要求 ' + (bindNeedVal % 1 ? bindNeedVal.toFixed(1) : bindNeedVal) + ' mm';
    if (t2) {
      t2.textContent = (r.soft ? '零星墨迹 ' : '实际距离 ') + r.got_mm.toFixed(1) + ' mm';
      t2.classList.remove('is-none');
      t2.classList.toggle('is-bad', !r.ok);
      t2.classList.toggle('is-soft', !!r.soft);
    }
    if (pos && document.activeElement !== pos) pos.value = bindIdx + 1;
    // 两条线之间那块：够就是富余（淡绿），不够就是缺口（淡红），一眼能看出来
    zone.style.background = r.ok ? 'rgba(18,165,148,.13)' : '';
    var namesBox = $('#bind-names');
    document.querySelectorAll('#bind-names .bind-item').forEach(function (el, i) {
      el.classList.toggle('is-on', i === bindIdx);
      if (i !== bindIdx || !namesBox) return;
      // 只滚容器，别把整个页面带着跳
      var a = el.getBoundingClientRect(),
        b = namesBox.getBoundingClientRect();
      if (a.top < b.top) namesBox.scrollTop -= b.top - a.top + 6;else if (a.bottom > b.bottom) namesBox.scrollTop += a.bottom - b.bottom + 6;
    });
    if (prev) prev.disabled = bindIdx <= 0;
    if (next) next.disabled = bindIdx >= bindList.length - 1;
  }

  // 这一档筛空了也要有东西看：一张白纸、要求线、红区，只是没有实际值
  function bindShowEmpty() {
    var img = $('#bind-img'),
      zone = $('#bind-zone'),
      cut = $('#bind-cut'),
      edge = $('#bind-edge');
    var frame = $('#bind-frame'),
      pos = $('#bind-pos');
    var prev = $('#bind-prev'),
      next = $('#bind-next');
    if (!img || !zone || !cut || !edge) return;
    img.removeAttribute('src');
    img.style.visibility = 'hidden';
    if (frame) frame.classList.add('is-empty');
    var side = bindSideNow || 'left';
    var horiz = side === 'left' || side === 'right';
    var flip = side === 'right' || side === 'bottom';
    var base = horiz ? 210 : 297; // 空态按 A4 估个纸宽/纸高
    var p = function p(v) {
      return Math.max(0, Math.min(100, flip ? 100 - v : v));
    };
    var A = p(bindNeedVal / base * 100);
    var B = p(0); // 实际当 0，红区就铺满到要求线
    var lo = Math.min(A, B),
      hi = Math.max(A, B);
    var place = function place(el, from, size) {
      el.style.left = el.style.top = el.style.width = el.style.height = '';
      if (horiz) {
        el.style.top = '0';
        el.style.bottom = '0';
        el.style.left = from + '%';
        el.style.width = size + '%';
      } else {
        el.style.left = '0';
        el.style.right = '0';
        el.style.top = from + '%';
        el.style.height = size + '%';
      }
    };
    cut.className = 'bind-cut ' + (horiz ? 'is-v' : 'is-h');
    edge.className = 'bind-edge ' + (horiz ? 'is-v' : 'is-h');
    place(zone, lo, Math.max(0, hi - lo));
    place(cut, A, 0);
    place(edge, B, 0);
    var t1 = $('#bind-tag1'),
      t2 = $('#bind-tag2');
    if (t1) t1.textContent = '装订要求 ' + (bindNeedVal % 1 ? bindNeedVal.toFixed(1) : bindNeedVal) + ' mm';
    if (t2) {
      t2.textContent = '实际距离 —';
      t2.classList.remove('is-bad');
      t2.classList.add('is-none');
    }
    if (pos) pos.value = '';
    if (prev) prev.disabled = true;
    if (next) next.disabled = true;
  }

  // 中间那个数字可以直接改：填第几张，回车就跳过去，左边列表跟着滚到那一条
  function bindJump() {
    var el = $('#bind-pos');
    if (!el || !bindList.length) return;
    var n = parseInt(String(el.value).replace(/[^0-9]/g, ''), 10);
    if (!n) {
      el.value = bindIdx + 1;
      return;
    }
    var i = Math.max(0, Math.min(bindList.length - 1, n - 1));
    bindShow(i);
    el.value = i + 1;
  }
  on('#bind-pos', 'input', function (e) {
    var v = String(e.target.value || '').replace(/[^0-9]/g, '');
    if (v !== e.target.value) e.target.value = v;
  });
  on('#bind-pos', 'keydown', function (e) {
    if (e.key === 'Enter') {
      e.preventDefault();
      bindJump();
      e.target.blur();
    } else if (e.key === 'Escape') {
      e.target.value = bindIdx + 1;
      e.target.blur();
    }
  });
  on('#bind-pos', 'blur', function () {
    return bindJump();
  });

  // 两个开关：左筛选、右排序，各管各的，能叠着用
  on('#bind-sort', 'click', function (e) {
    var b = e.target.closest ? e.target.closest('.seg-btn') : null;
    if (!b || b.dataset.sort === bindSort) return;
    bindSort = b.dataset.sort;
    bindSyncViews();
    bindApply(0);
  });
  on('#bind-filter', 'click', function (e) {
    var b = e.target.closest ? e.target.closest('.seg-btn') : null;
    if (!b || b.dataset.filter === bindFilter) return;
    bindFilter = b.dataset.filter;
    bindSyncViews();
    bindApply(0);
  });
  on('#bind-names', 'click', function (e) {
    var b = e.target.closest ? e.target.closest('.bind-item') : null;
    if (!b) return;
    bindShow(Number(b.dataset.i));
  });
  // 导出当前这一份清单（带着现在的筛选和排序）成 Excel
  on('#bind-export', 'click', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee11() {
    var rows, raw, outDir, first, parts, r, _t7;
    return _regenerator().w(function (_context11) {
      while (1) switch (_context11.p = _context11.n) {
        case 0:
          if (bindList.length) {
            _context11.n = 1;
            break;
          }
          return _context11.a(2, toast('这份清单是空的，没得导', {
            err: true
          }));
        case 1:
          rows = bindList.map(function (r) {
            return {
              name: r.page > 1 || r.fileCount > 1 ? r.file + ' 第 ' + r.page + ' 页' : r.file,
              ok: !!r.ok,
              gap: (bindNeedVal - r.got_mm).toFixed(1),
              soft: !!r.soft,
              softSpan: r.soft ? r.soft_span : 0
            };
          });
          raw = ($('#bind-paths') && $('#bind-paths').value || '').split(/\r?\n/).map(function (x) {
            return x.trim();
          }).filter(Boolean);
          outDir = '';
          if (raw.length) {
            first = raw[0];
            parts = first.split(/[\\/]/);
            outDir = parts.length > 1 ? parts.slice(0, -1).join('/') : '';
            if (!bindFolder) {
              // 单文件：导出到文件所在目录
            } else {
              outDir = first;
            }
          }
          _context11.p = 2;
          setState('导出中', 'run');
          _context11.n = 3;
          return api('/api/bindexport', {
            rows: rows,
            folder: bindFolder,
            outDir: outDir
          });
        case 3:
          r = _context11.v;
          setState('已导出', 'ok');
          log('导出好了：' + r.path, 'l-ok');
          toast('已导出：' + r.path, {
            open: r.path
          });
          _context11.n = 5;
          break;
        case 4:
          _context11.p = 4;
          _t7 = _context11.v;
          setState('导出没成', 'err');
          log('导出没成：' + _t7.message, 'l-err');
          toast('导出没成：' + _t7.message, {
            err: true
          });
        case 5:
          return _context11.a(2);
      }
    }, _callee11, null, [[2, 4]]);
  })));
  on('#bind-prev', 'click', function () {
    return bindShow(bindIdx - 1);
  });
  on('#bind-next', 'click', function () {
    return bindShow(bindIdx + 1);
  });
  document.addEventListener('keydown', function (e) {
    var stage = $('#bind-stage');
    var page = $('#p-bind');
    if (!stage || stage.hidden || !page || !page.classList.contains('is-on')) return;
    if (e.key === 'ArrowLeft') {
      bindShow(bindIdx - 1);
      e.preventDefault();
    }
    if (e.key === 'ArrowRight') {
      bindShow(bindIdx + 1);
      e.preventDefault();
    }
  });
  on('[data-run="bind"]', 'click', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee13() {
    var ta, paths;
    return _regenerator().w(function (_context13) {
      while (1) switch (_context13.n) {
        case 0:
          ta = $('#bind-paths');
          paths = ta ? String(ta.value || '') : '';
          if (paths.trim()) {
            _context13.n = 1;
            break;
          }
          return _context13.a(2, log('先选要检测的文件或文件夹', 'l-err'));
        case 1:
          _context13.n = 2;
          return run('装订检测', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee12() {
            var j, pctBox;
            return _regenerator().w(function (_context12) {
              while (1) switch (_context12.n) {
                case 0:
                  _context12.n = 1;
                  return api('/api/bind', {
                    paths: paths,
                    size: bindSize,
                    side: bindSide,
                    custom_mm: bindNeedMm(),
                    judge: bindJudge,
                    loose_pct: bindLoosePct
                  });
                case 1:
                  j = _context12.v;
                  if (j.judge) bindJudge = j.judge;
                  if (typeof j.loose_pct === 'number') bindLoosePct = j.loose_pct;
                  pctBox = $('#bind-loosepct');
                  if (pctBox && !String(pctBox.value).trim()) pctBox.value = '';
                  bindPaintJudge();
                  bindRender(j);
                  return _context12.a(2, j.bad ? '看了 ' + j.pages + ' 页，' + j.bad + ' 页白边不够 ' + j.need_mm + ' mm' : '看了 ' + j.pages + ' 页，白边都够 ' + j.need_mm + ' mm');
              }
            }, _callee12);
          })));
        case 2:
          return _context13.a(2);
      }
    }, _callee13);
  })));

  /* ---------- 统一转换：丢什么进来，就列它能转成什么 ---------- */

  var ANY_T = {
    image: ['pdf', 'jpg', 'png', 'bmp', 'tif', 'webp', 'gif'],
    pdf: ['png', 'jpg', 'txt', 'docx', 'xlsx'],
    word: ['pdf', 'txt'],
    excel: ['pdf', 'csv'],
    ppt: ['pdf'],
    text: ['pdf', 'docx']
  };
  var ANY_KIND = {
    image: '图片',
    pdf: 'PDF',
    word: 'Word',
    excel: '表格',
    ppt: 'PPT',
    text: '文本'
  };
  var ANY_EXT = 'jpg,jpeg,png,bmp,gif,tif,tiff,webp,pdf,' + OFFICE_EXT + ',txt,md,log';
  var anyPaths = [];
  function anyKindOf(p) {
    var m = String(p || '').match(/\.[a-z0-9]+$/i);
    var e = m ? m[0].toLowerCase() : '';
    if (['.jpg', '.jpeg', '.png', '.bmp', '.gif', '.tif', '.tiff', '.webp'].includes(e)) return 'image';
    if (e === '.pdf') return 'pdf';
    if (DOC_SET.includes(e)) return 'word';
    if (SHEET_SET.includes(e)) return 'excel';
    if (PPT_SET.includes(e)) return 'ppt';
    if (['.txt', '.md', '.log'].includes(e)) return 'text';
    return '';
  }

  /* 所有文件都能去的方向才列出来：混着放也不会给你一个转一半就报错的目标 */
  function anyTargets() {
    if (!anyPaths.length) return [];
    // 并集：混着放也能选，转不了的那些会跳过并写清楚是哪几个
    var seen = [];
    anyPaths.forEach(function (pp) {
      var k = anyKindOf(pp);
      (ANY_T[k] || []).forEach(function (t) {
        if (!seen.includes(t)) seen.push(t);
      });
    });
    return seen;
  }
  function renderAny() {
    var list = $('#any-list');
    var cnt = $('#any-count');
    var empty = $('#any-empty');
    if (cnt) cnt.textContent = String(anyPaths.length);
    if (empty) empty.hidden = anyPaths.length > 0;
    if (!list) return;
    list.innerHTML = '';
    anyPaths.forEach(function (path, i) {
      var li = document.createElement('li');
      li.className = 'order';
      var idx = document.createElement('span');
      idx.className = 'idx';
      idx.textContent = i + 1;
      var fn = document.createElement('span');
      fn.className = 'fn';
      fn.textContent = path.split(/[\\/]/).pop();
      fn.title = path;
      var fmt = document.createElement('span');
      fmt.className = 'fmt';
      var k = anyKindOf(path);
      fmt.textContent = k ? ANY_KIND[k] || k : '?';
      var rm = document.createElement('button');
      rm.className = 'rm';
      rm.innerHTML = '<svg><use href="#i-x"/></svg>';
      rm.onclick = function () {
        anyPaths.splice(i, 1);
        renderAny();
      };
      li.append(idx, fn, fmt, rm);
      list.appendChild(li);
    });
    var sel = $('#any-to');
    var note = $('#any-note');
    var targets = anyTargets();
    if (sel) {
      var keep = sel.value;
      sel.innerHTML = '';
      targets.forEach(function (t) {
        var o = document.createElement('option');
        o.value = t;
        o.textContent = t.toUpperCase();
        sel.appendChild(o);
      });
      if (targets.includes(keep)) sel.value = keep;
      if (!targets.length) {
        var o = document.createElement('option');
        o.value = '';
        o.textContent = anyPaths.length ? '没有共同的目标' : '先加文件';
        sel.appendChild(o);
      }
      sel.disabled = !targets.length;
    }
    if (note) {
      // 空态时下拉框已经写着「先加文件」，旁边再来一句就是同一句话说两遍
      note.style.display = anyPaths.length ? '' : 'none';
      if (!anyPaths.length) note.textContent = '先加文件';else if (!targets.length) note.textContent = '这些文件没有共同可转的格式，挑一种类型再来';else if (targets.length === 1 && targets[0] === 'pdf' && anyPaths.every(function (p) {
        return anyKindOf(p) === 'image';
      })) {
        note.textContent = "\u8FD9 ".concat(anyPaths.length, " \u5F20\u4F1A\u5408\u6210\u4E00\u4E2A PDF");
      } else if (anyPaths.every(function (p) {
        return anyKindOf(p) === 'pdf';
      }) && ['docx', 'xlsx'].includes(targets[0])) {
        note.textContent = 'PDF 里没有段落和表格结构，只能把文字搬出来重排，版式不还原';
      } else {
        var cur = sel ? sel.value : '';
        var can = anyPaths.filter(function (pp) {
          return (ANY_T[anyKindOf(pp)] || []).includes(cur);
        }).length;
        var miss = anyPaths.length - can;
        note.textContent = miss > 0 ? "\u8FD9\u4E9B\u6587\u4EF6\u80FD\u53BB\u7684\u90FD\u5217\u5728\u8FD9\uFF1B\u9009 ".concat(cur.toUpperCase(), " \u65F6\u6709 ").concat(miss, " \u4E2A\u8F6C\u4E0D\u4E86\uFF0C\u4F1A\u8DF3\u8FC7\u5E76\u8BF4\u660E") : '这些文件都能转成上面选的格式';
      }
    }
  }
  on('#any-add', 'click', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee14() {
    var j, _t8;
    return _regenerator().w(function (_context14) {
      while (1) switch (_context14.p = _context14.n) {
        case 0:
          _context14.p = 0;
          _context14.n = 1;
          return dirPick({
            mode: 'files',
            ext: ANY_EXT
          });
        case 1:
          j = _context14.v;
          (j.paths || []).forEach(function (p) {
            if (!anyPaths.includes(p)) anyPaths.push(p);
          });
          renderAny();
          _context14.n = 3;
          break;
        case 2:
          _context14.p = 2;
          _t8 = _context14.v;
          log(_t8.message, 'l-err');
        case 3:
          return _context14.a(2);
      }
    }, _callee14, null, [[0, 2]]);
  })));
  on('#any-clear', 'click', function () {
    anyPaths = [];
    renderAny();
  });
  on('#any-go', 'click', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee15() {
    var to, out, j, _t9;
    return _regenerator().w(function (_context15) {
      while (1) switch (_context15.p = _context15.n) {
        case 0:
          if (anyPaths.length) {
            _context15.n = 1;
            break;
          }
          return _context15.a(2, log('先把文件加进来', 'l-err'));
        case 1:
          to = (($('#any-to') || {}).value || '').trim();
          if (to) {
            _context15.n = 2;
            break;
          }
          return _context15.a(2, log('这些文件没有能转的目标格式', 'l-err'));
        case 2:
          out = ST.out || '';
          btnBusy('#any-go', true, '正在转…');
          _context15.p = 3;
          _context15.n = 4;
          return api('/api/doc-convert', {
            files: anyPaths,
            to: to,
            out: out
          });
        case 4:
          j = _context15.v;
          log(j.log || '转换完成', 'l-ok');
          toast("\u8F6C\u597D\u4E86\uFF1A".concat(to.toUpperCase()), out || anyPaths[0]);
          renderAny();
          _context15.n = 6;
          break;
        case 5:
          _context15.p = 5;
          _t9 = _context15.v;
          log(_t9.message, 'l-err');
          finishBox('格式转换 没做成', _t9.message, '');
        case 6:
          _context15.p = 6;
          btnBusy('#any-go', false, '开始转换');
          return _context15.f(6);
        case 7:
          return _context15.a(2);
      }
    }, _callee15, null, [[3, 5, 6, 7]]);
  })));
  renderAny();

  /* ---------- 校对结果分屏：左边问题，右边原文 ---------- */

  var pvDocEl = null;

  /* 片段里【】是问题处，转成红色加粗 */
  function pvSnip(t) {
    return String(t || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/\u3010([^\u3011]*)\u3011/g, '<i>$1</i>');
  }

  // 编辑框只放这一条的字，一句话就别撑成一整片空白：按内容长，最多到视口的 1/3
  function pvBoxFit() {
    var box = $('#pv-editbox');
    if (!box) return;
    box.style.height = 'auto';
    var cap = Math.max(60, Math.min(window.innerHeight * 0.34, 280));
    var h = Math.max(40, Math.min(box.scrollHeight + 2, cap));
    box.style.height = h + 'px';
  }
  function pvEditBar() {
    var bar = $('#pv-editbar');
    var pane = $('#pv-edit');
    var on = !!(pvState && pvCur >= 0);
    if (bar) bar.classList.toggle('is-on', on);
    if (pane) pane.classList.toggle('is-on', on);
    if (!on) return;
    setTimeout(pvBoxFit, 0);
    var it = pvState.issues[pvCur];
    var h = $('#pv-edit-hint');
    if (h) {
      var can = !!(it && (it.fixlabel || it.fix));
      var line = can ? '建议修改：' + (it.fixlabel || (it.text || '') + '，改成 ' + it.fix) : '这条没有现成改法，在下面框里自己改';
      h.textContent = line;
      h.title = line;
      h.classList.toggle('is-fix', can);
    }
    var where = $('#pv-edit-where');
    if (where) {
      where.textContent = it ? (it.pos || '') + (it.kind ? ' · ' + it.kind : '') : '这一条';
    }
    pvPlaceSuggest();
  }

  // 「按建议改」挂在下面那条操作栏里，只有这条有确定改法时才亮
  function pvPlaceSuggest() {
    var btn = $('#pv-sug');
    if (!btn) return;
    var it = pvState && pvCur >= 0 ? pvState.issues[pvCur] : null;
    var on = !!(it && it.fix && !pvState.dec[pvCur]);
    btn.style.display = on ? '' : 'none';
  }

  // 「按建议改」：把这条的建议直接落到右边那一段上，并算这条改好
  function pvApplySuggest(i) {
    if (!pvState || !pvDocEl) return;
    var it = pvState.issues[i];
    if (!it || !it.fix) return;
    var box = $('#pv-editbox');
    if (!box) return;
    if (pvApplied[i]) return log('这条的建议已经填好了，核对后直接点「修改」', 'l-ok');
    var cur = (box.innerText || '').replace(/\u00a0/g, ' ');
    var at = cur.indexOf(it.text);
    if (at < 0) return log('下面框里找不到这一处，可能已经改过了', 'l-err');
    pvSnap();
    box.textContent = cur.slice(0, at) + it.fix + cur.slice(at + it.text.length);
    box.focus();
    var node = box.firstChild;
    if (node && node.nodeType === 3) {
      var r = document.createRange();
      r.setStart(node, at);
      r.setEnd(node, Math.min(at + it.fix.length, node.nodeValue.length));
      var sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(r);
    }
    pvApplied[i] = 1;
    pvSeen = (box.innerText || '').replace(/\u00a0/g, ' ');
    // 只把建议摆进去，不算改完：得点「修改」或回车，才进折叠栏
    pvPlaceSuggest();
    // 填进去要给个看得见的手感：框闪一下，下一步的「修改」亮一下
    box.classList.add('is-filled');
    setTimeout(function () {
      return box.classList.remove('is-filled');
    }, 900);
    var okBtn = $('#pv-edit-ok');
    if (okBtn) {
      okBtn.classList.add('is-pulse');
      setTimeout(function () {
        return okBtn.classList.remove('is-pulse');
      }, 1400);
    }
    log('建议已填进下面框，改动处已选中，核对无误点「修改」', 'l-ok');
  }
  var pvPrevEd = null;
  var pvEditEl = null;

  // 表格行按行定锚，真正动手（读写文字）只落在出错的那一格上，
  // 往行容器写 innerText 会把整行每格的结构抹平
  var pvCellIdx = {}; // 问题键 -> 这一格在本行里的第几个：认过一次就一直认它
  function pvTargetEl(anchorEl, item) {
    if (!anchorEl || !anchorEl.classList || !anchorEl.classList.contains('pv-tr')) return anchorEl;
    var want = item && item.text ? String(item.text).trim() : '';
    var kids = Array.prototype.slice.call(anchorEl.children);
    // 这一格只要被认出来过一次，就把位置钉住。
    // 靠"文字反查"是不行的：这格的字一改，原文字就没了，之后撤销、还原
    // 都会以为"这格不在了"而放弃 —— 这就是回退回不到原来那格的原因
    var kk = item && item.anchor ? pvKey(item.anchor, item) : '';
    if (kk && pvCellIdx[kk] != null && pvCellIdx[kk] < kids.length) return kids[pvCellIdx[kk]];
    if (want) {
      // 先认一字不差的格；都找不到才退回「包含」。否则序号 2 会撞上日期 20260712
      var exact = kids.find(function (c) {
        return (c.innerText || '').replace(/\u00a0/g, ' ').trim() === want;
      });
      if (exact) {
        if (kk) pvCellIdx[kk] = kids.indexOf(exact);
        return exact;
      }
      var hit = kids.find(function (c) {
        return (c.innerText || '').replace(/\u00a0/g, ' ').includes(want);
      });
      if (hit) {
        if (kk) pvCellIdx[kk] = kids.indexOf(hit);
        return hit;
      }
      // 按列号认一次（合并格、渲染差异时会用到）
      var ci = item && item.loc && typeof item.loc.col === 'number' ? item.loc.col : -1;
      if (ci >= 0 && ci < kids.length) {
        if (kk) pvCellIdx[kk] = ci;
        return kids[ci];
      }
      // 全对不上就交回 null：调用方不许写。以前这里回 kids[0]，
      // 于是"这一格找不到"就静默改写行首的序号格，越改越乱
      return null;
    }
    return kids[0] || anchorEl;
  }

  // 一条问题在「原文底稿」里的键：行锚点 + 这条自己的位置和原文。
  // 同一行里常常有好几条（空格、标点、日期），只拿行锚点做键会串到上一格去。
  function pvKey(anchorId, it) {
    return anchorId + '|' + (it ? it.pos || '' : '') + '|' + (it ? it.text || '' : '');
  }

  // 当前右栏预览落在哪张表上：滚到哪张、或者点了哪条，就认哪张
  var pvTblNow = 0;
  function pvTblFromView() {
    var doc = $('#pv-doc');
    if (!doc) return 0;
    var tbs = Array.prototype.slice.call(doc.querySelectorAll('.pv-tb[data-tbl]'));
    if (!tbs.length) return 0;
    var box = doc.getBoundingClientRect();
    var mid = box.top + Math.min(box.height * 0.45, 260); // 视口偏上一点，别被底栏带偏
    var best = null,
      bestD = Infinity;
    tbs.forEach(function (tb) {
      var r = tb.getBoundingClientRect();
      if (r.bottom < box.top || r.top > box.bottom) return;
      var d = r.top <= mid && r.bottom >= mid ? 0 : Math.min(Math.abs(r.top - mid), Math.abs(r.bottom - mid));
      if (d < bestD) {
        bestD = d;
        best = tb;
      }
    });
    return best ? parseInt(best.dataset.tbl, 10) || 0 : 0;
  }
  var pvTblPinnedAt = 0; // 刚点过条目：这一小段时间以点击的那条为准，滚动别抢
  function pvTblTip() {
    var btn = $('#pv-seqfix');
    if (!btn) return;
    btn.title = pvTblNow ? "\u53EA\u987A\u5F53\u524D\u9884\u89C8\u7684\u7B2C ".concat(pvTblNow, " \u5F20\u8868\uFF1A\u6309\u884C\u5E8F\u6392\u6210 1\u30012\u30013\u2026\uFF0C\u53EA\u52A8\u5E8F\u53F7\u90A3\u4E00\u5217") : '点一条表格里的问题，或滚到那张表，再点这里：只顺当前看的那张表';
  }
  function pvTblSync() {
    // 点了条目就按那条的表来；只有用户自己滚到别的表上，才改目标
    if (Date.now() - pvTblPinnedAt < 1200) {
      pvTblTip();
      return;
    }
    var t = pvTblFromView();
    if (t) pvTblNow = t;
    pvTblTip();
  }
  function pvJump(anchorId, itemEl, idx) {
    if (!pvDocEl || !anchorId) return;
    // 离开上一条时，框里没回车的字先记下来
    {
      var ob = $('#pv-editbox');
      if (ob && pvCur >= 0 && (idx === undefined || idx !== pvCur)) pvDraft[pvCur] = ob.innerText;
    }
    var el = pvDocEl.querySelector('[id="' + anchorId + '"]');
    if (!el) return;
    pvDocEl.querySelectorAll('.pv-hit').forEach(function (n) {
      return n.classList.remove('pv-hit');
    });
    pvDocEl.querySelectorAll('.pv-hit-row').forEach(function (n) {
      return n.classList.remove('pv-hit-row');
    });
    pvDocEl.querySelectorAll('.pv-cell').forEach(function (n) {
      return n.classList.remove('pv-cell');
    });
    // 表格行：整行不铺底，只有真正出错的那一格标黄
    {
      var itS = pvState && idx !== undefined ? pvState.issues[idx] : null;
      var tS = pvTargetEl(el, itS);
      if (tS) tS.classList.add('pv-hit');else el.classList.add('pv-hit-row');
    }
    // 上面只预览，改字在下边那个框里；表格里落到出错的那一格，行容器不动
    var itNow = pvState && idx !== undefined ? pvState.issues[idx] : null;
    var edEl = pvTargetEl(el, itNow) || el;
    // 对不上具体某一格时只能给整行：这时候不许落字，免得把整行写成一段
    pvEditEl = itNow && itNow.loc && itNow.loc.table && edEl === el ? null : edEl;
    // 表格按行定锚，再把范围收窄到出错的那一格，不然一整行都是黄的看不出哪格
    if (edEl !== el) edEl.classList.add('pv-cell');
    el.scrollIntoView({
      block: 'center',
      behavior: 'smooth'
    });
    $$('#pv-list .pv-item').forEach(function (n) {
      return n.classList.remove('is-on');
    });
    if (itemEl) itemEl.classList.add('is-on');
    if (idx !== undefined) {
      pvCur = idx;
      pvCurEl = el;
      var tbOf = itNow && itNow.loc && itNow.loc.table || 0;
      if (tbOf) {
        pvTblNow = tbOf;
        pvTblPinnedAt = Date.now();
        pvTblTip(); // 点哪条，按钮上的提示就跟着换成那张表
      }
      // 同一行里可能有好几条问题，锚点（行）一样，落到的格子不一样：
      // 键里必须带上这条自己的位置和原文，不然第二条会沿用上一格的原文
      var k = pvKey(anchorId, itNow);
      if (!(k in pvBaseMap)) pvBaseMap[k] = (edEl.innerText || '').replace(/\u00a0/g, ' ');
      pvBase = pvBaseMap[k];
      // 框里先摆原文：建议要不要用、怎么用，让用户自己按「按建议改」
      var box = $('#pv-editbox');
      if (box) box.textContent = pvBase;
      pvHisReset(pvBase);
      if (idx !== undefined) delete pvApplied[idx];
      pvEditBar();
      pvBoxFit();
      pvPlaceSuggest();
      pvFit(); // 换条目后按内容重新贴一下高度，别一直占满 86vh
    }
  }
  function pvEditOk() {
    var box = $('#pv-editbox');
    if (!pvState || pvCur < 0 || !box) return;
    {
      // 表格里这一格没在预览里对上（合并格/文字被前面的改动带走）：不许落字，
      // 否则会整行或整格写到别人头上 —— 之前"改完冒出两个日期、还错行"就是这么来的
      var itc = pvState.issues[pvCur];
      if (itc && itc.loc && itc.loc.table && !pvEditEl) {
        return log('这一格在右栏没对上，先在右栏点它、再改；这次没写', 'l-err');
      }
    }
    var clean = function clean(t) {
      return String(t || '').replace(/\u00a0/g, ' ').replace(/\r/g, '').trim();
    };
    var now = clean(box.innerText);
    var old = clean(pvBase);
    // 序号列只该是 1、2、3 这样的短数字。把日期、长编号填进序号列，
    // 整表就会串成两格日期、后面全错行 —— 这一条必须当场挡住
    {
      var itc0 = pvState.issues[pvCur];
      if (itc0 && /序号|Numbering/i.test(itc0.kind || '') && now) {
        if (!/^\d{1,4}[.、)）]?$/.test(now)) {
          return log(trtpl('这一列是序号，只填 1、2、3 这种短数字；「{0}」看着像日期或长编号，日期请写在日期列', now), 'l-err');
        }
      }
    }
    // 快照必须在这一条被改动之前拍：先拍再写 pvCustom / dec，
    // 否则记下的是"改后"的状态，撤销就成了原地不动
    pvStepPush(pvCur);
    if (now === old) {
      // 一个字都没动就按了回车：当成"这条不用管"，跟点取消键（忽略）一个效果
      log('这条没动，按「忽略」记：收进折叠条，接着看下一条', 'l-info');
      pvState.dec[pvCur] = 'skip';
      delete pvDraft[pvCur];
      pvRerender();
      pvEditBar();
      pvNextTodo(pvCur);
      return;
    }
    pvCustom[pvCur] = {
      old: old,
      new: now
    };
    pvState.dec[pvCur] = 'fix';
    delete pvDraft[pvCur];
    pvRerender();
    pvEditBar();
    pvPaintOne(pvCur);
    pvNextTodo(pvCur);
  }

  // 整段都按用户写的来：把这一段全文当成这条的改法，同段其他条一并算已处理
  function pvClose() {
    var m = $('#pv-mask');
    if (m) m.classList.remove('is-on');
    // 只是收起来，当前停在哪条、框里写到一半的字都留着
    {
      var ob = $('#pv-editbox');
      if (ob && pvCur >= 0) pvDraft[pvCur] = ob.innerText;
    }
    pvEditBar();
    if (pvPrevEd) {
      pvPrevEd.removeAttribute('contenteditable');
      pvPrevEd = null;
    }
    var sg = $('#pv-sug');
    if (sg) sg.style.display = 'none';
    var dd = $('#pv-doc');
    if (dd) {
      dd.classList.remove('has-sug');
      dd.style.removeProperty('--sugw');
    }
  }

  // 处理过的（改完 / 忽略）一律收进顶部那条折叠条，不占列表；默认收起，点一下能重看。
  // 列表里只剩还没处理的，所以「自动跳下一条」才有意义。
  var pvFoldOpen = false;
  function pvUpdFold() {
    var list = $('#pv-list');
    if (!list || !pvState) return;
    var done = 0;
    $$('#pv-list .pv-item').forEach(function (r) {
      var d = !!pvState.dec[+r.dataset.i];
      r.classList.toggle('is-done', d);
      r.classList.toggle('is-fold', d);
      if (d) done++;
    });
    var bar = $('#pv-fold');
    if (!done) {
      if (bar) bar.remove();
      pvFoldOpen = false;
      list.classList.remove('is-open');
      return;
    }
    list.classList.toggle('is-open', pvFoldOpen);
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'pv-fold';
      bar.className = 'pv-fold is-on';
      var s = document.createElement('span');
      var em = document.createElement('em');
      bar.appendChild(s);
      bar.appendChild(em);
      bar.addEventListener('click', function () {
        pvFoldOpen = !pvFoldOpen;
        pvUpdFold();
      });
      list.insertBefore(bar, list.firstChild);
    }
    bar.querySelector('span').textContent = pvFoldOpen ? "\u5DF2\u5904\u7406 ".concat(done, " \u6761\uFF0C\u90FD\u644A\u5728\u8FD9\u513F") : "\u5DF2\u6536\u8D77 ".concat(done, " \u6761\uFF08\u6539\u8FC7 / \u5FFD\u7565\u7684\uFF09\uFF0C\u70B9\u5F00\u91CD\u770B");
    bar.querySelector('em').textContent = pvFoldOpen ? '收起' : '展开';
  }

  // 这条弄完就往下走一条，不用自己再找
  function pvNextTodo(from) {
    if (!pvState) return;
    var n = pvState.issues.length;
    // 只往后走：走到最后一条就停下。绕回第一条会让人以为"跳到第一个了"
    for (var i = from + 1; i < n; i++) {
      if (!pvState.dec[i]) {
        var row = $('#pv-list .pv-item[data-i="' + i + '"]');
        pvFoldOpen = false; // 顺手把折叠条收回去
        pvUpdFold();
        if (row) pvJump(pvState.issues[i].anchor, row, i);
        return;
      }
    }
    // 没有下一条了：停在这一条，别把高亮和右栏丢掉
    $$('#pv-list .pv-item').forEach(function (n) {
      return n.classList.remove('is-on');
    });
    var stay = $('#pv-list .pv-item[data-i="' + from + '"]');
    if (stay) stay.classList.add('is-on');
    var left = pvState.issues.filter(function (_, k) {
      return !pvState.dec[k];
    }).length;
    if (left) {
      log(trtpl('这条是最后一条，前面还有 {0} 条没处理', left), 'l-info');
    } else {
      log('从头到尾都过了一遍，点右上角「完成」写文件', 'l-info');
    }
  }

  // 标题行右边的符号键：键盘打不出来的括号、序号、单位，点一下落到光标处
  var PV_SYMS = [['标点', '，。、；：？！“”‘’（）【】《》〈〉「」『』—…·～'], ['不好打的', '｛｝［］〔〕〖〗﹙﹚﹝﹞‰℃°※№§¶†‡'], ['序号', '①②③④⑤⑥⑦⑧⑨⑩⑪⑫⑴⑵⑶⑷⒈⒉⒊ⅠⅡⅢⅣⅤ'], ['数学与量', '±×÷≠≈≤≥∞√∑∏πµΩ％‰′″½¼¾¹²³'], ['箭头与其他', '→←↑↓↔⇒★☆○●△▲□■◇◆©®™√']];
  // 编辑框里的逐步撤销：每动一下先存一份，点「撤销」退一步
  var pvHis = []; // 逐步撤销：从旧到新的历史文本
  // 撤销按「做过的事」走，不按「现在停在哪条」走：改完自动跳了下一条，
  // 点撤销也照样能退回刚处理的那一条，并滚回它。
  var pvUndoStack = []; // 每次处理前记一份 {i, dec, custom}
  var pvSeqCovered = {}; // 被整表顺号覆盖掉的序号条目（清单里记已处理，落盘交给补丁）
  var pvSeqPatch = {}; // 一键重排只改预览：{表号: {rows:[{para,row,col,old,new}]}}，点「完成」才落盘
  var pvRedoStack = []; // 撤销过的，按右箭头顺序拾回来
  var pvSeen = null; // 上一次看到的文本，用来判「刚才是从什么变成什么」
  function pvSnap() {
    var box = $('#pv-editbox');
    if (!box) return;
    var t = (box.innerText || '').replace(/\u00a0/g, ' ');
    if (pvSeen === null || pvSeen === t) {
      pvSeen = t;
      return;
    }
    if (pvHis[pvHis.length - 1] !== pvSeen) pvHis.push(pvSeen);
    if (pvHis.length > 80) pvHis.shift();
    pvRedoStack = []; // 又动手改了：之前撤掉的那条路就作废
    pvSeen = t;
  }
  function pvHisReset(t) {
    pvHis = [];
    pvSeen = String(t == null ? '' : t);
  } // 恢复栈不在这儿清：跳条目时撤掉的东西还要能拾回来
  function pvCaretEnd(box) {
    box.focus();
    var r = document.createRange();
    r.selectNodeContents(box);
    r.collapse(false);
    var sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(r);
  }
  // 一条处理前的样子：撤销就是把「处理状态 + 右栏改后的字」一起退回去
  function pvSnapOf(i) {
    return {
      i: i,
      dec: pvState && pvState.dec[i] || '',
      custom: pvCustom[i] ? Object.assign({}, pvCustom[i]) : null
    };
  }
  function pvStepPush(i) {
    if (!pvState || i == null || i < 0) return;
    pvUndoStack.push(pvSnapOf(i));
    if (pvUndoStack.length > 200) pvUndoStack.shift();
    pvRedoStack = [];
  }
  // 「还原」也是一步操作：整份状态先拍下来，误点还原后按「撤销」能整套拾回来
  function pvStateSnapshot() {
    var cp = function cp(o) {
      return JSON.parse(JSON.stringify(o || {}));
    };
    return {
      all: 1,
      dec: pvState ? pvState.dec.slice() : [],
      custom: cp(pvCustom),
      applied: cp(pvApplied),
      put: cp(pvPut),
      draft: cp(pvDraft),
      patch: cp(pvSeqPatch),
      covered: cp(pvSeqCovered),
      cur: pvCur
    };
  }
  function pvRestoreAll(s) {
    if (!pvState || !s) return;
    pvState.dec = (s.dec || []).slice();
    pvCustom = s.custom || {};
    pvApplied = s.applied || {};
    pvPut = s.put || {};
    pvDraft = s.draft || {};
    pvSeqPatch = s.patch || {};
    pvSeqCovered = s.covered || {};
    // 右栏：先全部按原文铺回，再把"已改"的按改后画上
    pvState.issues.forEach(function (_, i) {
      return pvPaintBack(i);
    });
    pvState.issues.forEach(function (it, i) {
      if (pvState.dec[i] === 'fix' && pvCustom[i]) pvPaintOne(i);
    });
    // 一键重排改过的格也要照着补丁再画一遍
    Object.keys(pvSeqPatch).forEach(function (t) {
      var rows = pvSeqPatch[t] && pvSeqPatch[t].rows || [];
      rows.forEach(function (r) {
        var cell = pvSeqCell(r);
        if (!cell) return;
        cell.textContent = r.new;
        cell.classList.add('pv-changed');
      });
    });
    pvRerender();
    pvUpdFold();
    pvTally();
    pvEditBar();
    var i = s.cur != null && s.cur >= 0 ? s.cur : -1;
    var row = i >= 0 ? $('#pv-list .pv-item[data-i="' + i + '"]') : null;
    if (row) {
      if (pvState.dec[i]) {
        pvFoldOpen = true;
        pvUpdFold();
      }
      pvJump(pvState.issues[i].anchor, row, i);
    }
    pvBoxFit();
  }
  function pvSnapApply(s) {
    if (!pvState || !s || !pvState.issues[s.i]) return;
    pvState.dec[s.i] = s.dec;
    if (s.custom) pvCustom[s.i] = s.custom;else delete pvCustom[s.i];
    delete pvApplied[s.i];
    delete pvPut[s.i]; // 自动填过的标记也退掉，撤销后能重新「按建议改」
    delete pvDraft[s.i]; // 草稿不留，回来就是原文
    if (s.dec) pvPaintOne(s.i);else pvPaintBack(s.i);
    pvRerender();
    pvUpdFold();
    pvTally();
    pvEditBar();
    var row = $('#pv-list .pv-item[data-i="' + s.i + '"]');
    if (row && s.dec) {
      // 恢复回来的这条是"已处理"，躺在折叠条里，先摊开才看得见
      pvFoldOpen = true;
      pvUpdFold();
    }
    if (row) pvJump(pvState.issues[s.i].anchor, row, s.i); // 撤到哪条，右栏就滚到哪条
  }
  // 「撤销」：退掉最近处理过的那一条，不看你此刻停在哪一条。
  // 改完会自动跳到下一条，按"当前这条"撤就永远撤不动 —— 这就是之前撤不了的根因。
  // 预览是一行行 div（行 id 就是校对时的行号 wlN），按行号+列号拿那一格
  function pvSeqCell(r) {
    if (!pvDocEl || !r) return null;
    var tr = pvDocEl.querySelector('[id="wl' + r.para + '"]');
    if (!tr) return null;
    var tds = tr.querySelectorAll('.pv-td');
    var ci = typeof r.col === 'number' ? r.col : 0;
    var at = ci >= 0 && ci < tds.length ? tds[ci] : null;
    var txt = at ? (at.innerText || '').replace(/\u00a0/g, ' ').trim() : null;
    if (at && (!r.old || txt === String(r.old).trim())) return at;
    // 列号对不上（合并格、空列）：这一行里找文字正好是原来那个号的那一格
    for (var k = 0; k < tds.length; k++) {
      if ((tds[k].innerText || '').replace(/\u00a0/g, ' ').trim() === String(r.old == null ? '' : r.old).trim()) {
        return tds[k];
      }
    }
    // 原文对不上任何一格：宁可这行不写，也不能退回「列号那个格子」盲写，
    // 否则会把别的列（日期、姓名）覆盖成序号 —— 就是之前"序号格冒出日期"的来路
    return null;
  }
  function pvUndoStep() {
    if (!pvState) return;
    var box = $('#pv-editbox');
    var clean = function clean(t) {
      return String(t == null ? '' : t).replace(/\u00a0/g, ' ');
    };
    if (!pvUndoStack.length) {
      // 一条都还没处理过，但框里被手改过：至少把框退回原文
      if (box && clean(box.innerText) !== clean(pvBase)) {
        box.textContent = pvBase;
        pvSeen = clean(box.innerText);
        pvPlaceSuggest();
        pvCaretEnd(box);
        pvBoxFit();
        return log('撤销：框里回到原文', 'l-ok');
      }
      return log('还没处理过哪一条，没得撤', 'l-err');
    }
    var back = pvUndoStack.pop();
    if (back && back.all) {
      // 这一步撤的是「还原」：整份状态搬回去
      pvRedoStack.push(pvStateSnapshot());
      pvRestoreAll(back);
      return log('撤销：回到点「还原」之前，刚改的都还在', 'l-ok');
    }
    pvRedoStack.push(pvSnapOf(back.i)); // 记着处理后的样子，右箭头要拾回来
    pvSnapApply(back);
    var it = pvState.issues[back.i];
    log(trtpl('撤销：{0}这一条退回没处理', it && it.pos ? it.pos + ' · ' : ''), 'l-ok');
    pvBoxFit();
  }
  // 撤销的反向：「恢复」把刚撤掉的那一条按处理过的样子摆回去
  function pvRedoStep() {
    if (!pvState) return;
    if (!pvRedoStack.length) return log('还没有撤过东西，没得恢复', 'l-err');
    var fwd = pvRedoStack.pop();
    if (fwd && fwd.all) {
      // 拾回来的是「还原」那一步
      pvUndoStack.push(pvStateSnapshot());
      pvRestoreAll(fwd);
      return log('恢复：又把整份退回还原之后的样子', 'l-ok');
    }
    pvUndoStack.push(pvSnapOf(fwd.i));
    pvSnapApply(fwd);
    pvBoxFit();
    log('恢复：这一条又回到刚处理过的样子', 'l-ok');
  }
  // 「还原」：整份回到刚校对完的样子 —— 清单、右栏、已改/忽略、历史一起清
  function pvResetAll() {
    if (!pvState) return;
    var before = pvStateSnapshot(); // 先拍一份，误点了还能按「撤销」退回来
    pvState.issues.forEach(function (_, i) {
      if (pvCustom[i]) pvPaintBack(i); // 动过的块按原文铺回去
    });
    // 一键重排改的预览格也要按原来的字铺回去
    Object.keys(pvSeqPatch).forEach(function (t) {
      var rows = pvSeqPatch[t] && pvSeqPatch[t].rows || [];
      rows.forEach(function (r) {
        var cell = pvSeqCell(r);
        if (!cell) return;
        cell.textContent = r.old;
        cell.classList.remove('pv-changed');
      });
    });
    pvSeqPatch = {};
    pvSeqCovered = {};
    pvState.dec = pvState.issues.map(function () {
      return '';
    });
    pvCustom = {};
    pvApplied = {};
    pvDraft = {};
    pvPut = {};
    pvHisReset('');
    pvUndoStack.push(before);
    pvRedoStack = []; // 还原本身也是一步，按「撤销」先退它，再往前退逐条
    pvFoldOpen = false;
    pvRerender();
    pvUpdFold();
    pvTally();
    var first = $('#pv-list .pv-item');
    if (first) first.click();
    log('已还原到最初状态：清单和右栏都回到刚校对完的样子（点错了按「撤销」能退回来）', 'l-info');
  }
  function pvInsertSym(ch) {
    var box = $('#pv-editbox');
    if (!box) return;
    var sel = window.getSelection();
    var done = false;
    if (sel && sel.rangeCount) {
      var r = sel.getRangeAt(0);
      if (box.contains(r.commonAncestorContainer) || r.commonAncestorContainer === box) {
        r.deleteContents();
        var t = document.createTextNode(ch);
        r.insertNode(t);
        r.setStartAfter(t);
        r.collapse(true);
        sel.removeAllRanges();
        sel.addRange(r);
        done = true;
      }
    }
    if (!done) {
      box.appendChild(document.createTextNode(ch));
      var _r = document.createRange();
      _r.selectNodeContents(box);
      _r.collapse(false);
      sel.removeAllRanges();
      sel.addRange(_r);
    }
    box.focus();
    box.dispatchEvent(new Event('input', {
      bubbles: true
    }));
  }
  function pvSymInit() {
    var pop = $('#pv-sym-pop'),
      btn = $('#pv-sym');
    if (!pop || !btn || pop.dataset.ready) return;
    pop.dataset.ready = '1';
    var seen = {};
    PV_SYMS.forEach(function (g) {
      var t = document.createElement('div');
      t.className = 'pv-sym-g';
      t.textContent = g[0];
      pop.appendChild(t);
      var grid = document.createElement('div');
      grid.className = 'pv-sym-grid';
      Array.from(g[1]).forEach(function (ch) {
        if (seen[ch]) return;
        seen[ch] = 1;
        var b = document.createElement('button');
        b.type = 'button';
        b.textContent = ch;
        // 按下就拦住默认行为，编辑框里的光标位置才不会丢
        b.addEventListener('mousedown', function (e) {
          return e.preventDefault();
        });
        b.addEventListener('click', function (e) {
          e.stopPropagation();
          pvInsertSym(ch);
        });
        grid.appendChild(b);
      });
      pop.appendChild(grid);
    });
    btn.addEventListener('mousedown', function (e) {
      return e.preventDefault();
    });
    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      var on = pop.classList.toggle('is-on');
      btn.classList.toggle('is-on', on);
    });
    document.addEventListener('click', function (e) {
      if (!pop.classList.contains('is-on')) return;
      if (pop.contains(e.target) || btn.contains(e.target)) return;
      pop.classList.remove('is-on');
      btn.classList.remove('is-on');
    });
  }
  var PV_ICO_X = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4.2 4.2l7.6 7.6M11.8 4.2l-7.6 7.6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';
  var PV_ICO_OK = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.6 8.4l3 3 5.8-6.4" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  function pvRow(it, i) {
    var can = !!(it.fix || it.fixlabel);
    var dec = pvState && pvState.dec[i] || '';
    var b = document.createElement('div');
    b.className = 'pv-item lv-' + (it.level === 'error' ? 'error' : 'warn') + (dec === 'skip' ? ' is-skip' : '') + (dec === 'fix' ? ' is-fix' : '') + (pvCustom[i] ? ' is-hand' : '');
    b.dataset.i = String(i);
    var markTitle = dec === 'fix' ? '这条已处理，点一下撤销' : dec === 'skip' ? '已标为忽略，点一下恢复' : '忽略这条（不用改，只做标记）';
    b.innerHTML = "<button type=\"button\" class=\"pv-mark".concat(dec === 'fix' ? ' is-fix' : '', "\"") + " data-a=\"".concat(dec === 'skip' ? 'undo' : dec === 'fix' ? 'undo' : 'skip', "\" title=\"").concat(markTitle, "\">") + (dec === 'fix' ? PV_ICO_OK : PV_ICO_X) + "</button>" + "<div class=\"pv-meta\">".concat(it.pos, " \xB7 ").concat(it.kind, "</div>") + "<div class=\"pv-snip\">".concat(pvSnip(it.snip), "</div>") + "<div class=\"pv-tip\">".concat(pvSnip(it.suggest), "</div>");
    ;
    b.querySelector('.pv-mark').addEventListener('click', function (e) {
      e.stopPropagation();
      if (!pvState) return;
      var cur = pvState.dec[i];
      pvStepPush(i); // 忽略 / 取消忽略都能撤
      var skipped = false;
      if (cur === 'skip' || cur === 'fix') {
        pvState.dec[i] = '';
        delete pvCustom[i];
        pvPaintBack(i);
      } else {
        // × 就是「这条没问题、跳过」：标成忽略，然后自己走到下一条，
        // 不用再点一次别的条目
        pvState.dec[i] = 'skip';
        skipped = true;
      }
      pvRerender();
      pvEditBar();
      if (skipped) {
        pvNextTodo(i);
      } else {
        // 撤销/恢复标记之后，右栏要跟着回到这一条：不然点了像没反应
        var row2 = $('#pv-list .pv-item[data-i="' + i + '"]');
        if (row2) pvJump(it.anchor, row2, i);
      }
    });
    b.addEventListener('click', function () {
      return pvJump(it.anchor, b, i);
    });
    return b;
  }

  // 面板高度按内容贴合，最多到 88vh：内容少不空一大片，内容多到顶后内部滚动，
  // 底部「还原 / 修改」那一栏始终贴在最下
  function pvFit() {
    var win = $('#pv-win'),
      doc = $('#pv-doc');
    if (!win || !doc) return;
    // 和 CSS 里 .pv-win 的 74vh / 780px 上限对齐，内容再高也不许把浮窗顶到全屏
    var max = Math.max(420, Math.min(window.innerHeight * 0.74, 780));
    // 改字框已按内容自适高（一句话就一行），这里只要不让面板矮到框和列表贴一起
    var floor = pvState && pvCur >= 0 ? 460 : 420;
    win.style.height = 'auto';
    doc.classList.add('is-auto');
    var want = Math.ceil(win.getBoundingClientRect().height);
    doc.classList.remove('is-auto');
    win.style.height = Math.max(floor, Math.min(want, max)) + 'px';
  }
  function pvOpen(pv, checks) {
    var mask = $('#pv-mask');
    if (!mask) return;
    pvDocEl = $('#pv-doc');
    var list = $('#pv-list');
    pvFile = pv && pv.file || '';
    pvSeqPatch = {}; // 换了结果，上一份顺号的预览补丁就作废
    pvSeqCovered = {};
    lastPv = pv || lastPv;
    var sub = $('#pv-sub');
    var cnt = $('#pv-count');
    if (sub) {
      var nm = pv.file ? pv.file.split(/[\\/]/).pop() : '';
      sub.textContent = nm;
    }
    if (cnt && !cnt.textContent.trim()) cnt.textContent = '';
    if (pvDocEl) {
      pvDocEl.innerHTML = pv.html || '';
    }
    if (!list) return;
    list.innerHTML = '';
    // 把这次勾了哪些检查项记下来：点「完成」要按同一套重跑，
    // 不然前后条数不一样，会误报「文件在中间被改过」
    pvState = {
      issues: pv.issues,
      file: pv.file || '',
      checks: Array.isArray(checks) ? checks.slice() : null,
      dec: pv.issues.map(function () {
        return '';
      })
    };
    pvCur = -1;
    pvCurEl = null;
    pvBase = '';
    pvCustom = {};
    pvBaseMap = {};
    pvPut = {};
    pvCellIdx = {};
    pvApplied = {};
    pvDraft = {};
    // 预览此刻还是原始样子：先把每条问题所在格的原文记下来。
    // 不先记的话，一键重排或改过之后再点回这一条，会把改后的字当成"原文"，
    // 后面「撤销 / 还原」就只能回到改后的样子，回不到最初
    if (pvDocEl) {
      pv.issues.forEach(function (it) {
        if (!it.anchor) return;
        var el = pvDocEl.querySelector('[id="' + it.anchor + '"]');
        if (!el) return;
        var k = pvKey(it.anchor, it);
        if (!(k in pvBaseMap)) {
          var cel = pvTargetEl(el, it) || el;
          pvBaseMap[k] = (cel.innerText || '').replace(/\u00a0/g, ' ');
        }
      });
    }
    pvEditBar();
    pv.issues.forEach(function (it, i) {
      return list.appendChild(pvRow(it, i));
    });
    pvFoldOpen = false;
    list.classList.remove('is-open');
    pvUpdFold();
    pvTally();
    mask.classList.add('is-on');
    // 打开就落在第一处，省得自己先点一下
    var first = list.querySelector('.pv-item');
    if (first) setTimeout(function () {
      first.click();
      pvTblSync();
    }, 60);
  }
  var pvFile = '';
  var lastPv = null;
  var pvState = null; // { issues, file, dec: [] }  dec[i] = 'fix' | 'skip' | ''
  var pvCur = -1; // 当前在右边改的是哪一条
  var pvCurEl = null; // 那一条对应的预览元素
  var pvBase = ''; // 当前这块的原文（第一次打开它时的样子）
  var pvBaseMap = {}; // 锚点 -> 原文：同一段改了几次，都拿最初那份做底
  var pvPut = {}; // 已经先把自动改法填进预览的条目，别重复填
  var pvCustom = {}; // i -> { old, new }  用户手工改成的样子
  var pvApplied = {}; // i -> 1  建议已经填进编辑框，还没点「修改」
  var pvDraft = {}; // i -> 框里改到一半、还没回车的字；收起再回来接着写

  function pvTally() {
    if (!pvState) return;
    var tot = pvState.issues.length;
    var fix = pvState.dec.filter(function (d) {
      return d === 'fix';
    }).length;
    var skip = pvState.dec.filter(function (d) {
      return d === 'skip';
    }).length;
    var cnt = $('#pv-count');
    if (cnt) cnt.textContent = trtpl('共 {0} 条 · 已改 {1} · 忽略 {2}', tot, fix, skip);
  }
  // 改完之后右侧要跟着变：把那格/那段的字换成改后的样子，
  // 不然左边写着"已改"、右边还是老文字，看着像没生效
  function pvPaintOne(i) {
    if (!pvState || !pvDocEl) return;
    var it = pvState.issues[i],
      c = pvCustom[i];
    if (!it || !c) return;
    var el = pvDocEl.querySelector('[id="' + it.anchor + '"]');
    if (!el) return;
    var cell = pvTargetEl(el, it);
    if (!c.whole && !cell) return; // 这一格在预览里没对上：宁可不画，也不能写到别的格上
    var box = c.whole ? el : cell;
    box.innerText = c.new;
    box.classList.add('pv-changed');
    var ed = $('#pv-editbox');
    if (ed && pvCur === i) ed.textContent = c.new;
  }
  function pvPaintBack(i) {
    if (!pvState || !pvDocEl) return;
    var it = pvState.issues[i];
    if (!it) return;
    var el = pvDocEl.querySelector('[id="' + it.anchor + '"]');
    if (!el) return;
    var cell = pvTargetEl(el, it);
    if (!cell) return;
    cell.classList.remove('pv-changed');
    cell.innerText = pvBaseMap[pvKey(it.anchor, it)] || cell.innerText;
  }
  // 收起再打开：右栏还停在原来那一条，框里没回车的字也还在
  function pvResume() {
    var mask = $('#pv-mask');
    if (!mask || !pvState) return;
    mask.classList.add('is-on');
    var box = $('#pv-editbox');
    if (pvCur >= 0 && pvState.issues[pvCur]) {
      var it = pvState.issues[pvCur];
      pvJump(it.anchor, $('#pv-list .pv-item[data-i="' + pvCur + '"]'), pvCur);
    } else {
      var first = $('#pv-list .pv-item:not(.is-fold)');
      if (first) first.click();
    }
    var b2 = $('#pv-editbox');
    if (b2 && pvCur >= 0) {
      var keep = pvDraft[pvCur] !== undefined ? pvDraft[pvCur] : pvCustom[pvCur] ? pvCustom[pvCur].new : null;
      if (keep !== null) {
        b2.textContent = keep;
      }
      pvHisReset(b2.innerText);
    }
    pvEditBar();
    pvBoxFit();
    pvFit();
  }
  function pvRerender() {
    var list = $('#pv-list');
    if (!list || !pvState) return;
    list.innerHTML = '';
    pvState.issues.forEach(function (it, i) {
      var row = pvRow(it, i);
      var d = pvState.dec[i];
      if (d) {
        row.classList.toggle('is-fix', d === 'fix');
        row.classList.toggle('is-skip', d === 'skip');
        var btn = row.querySelector(".pv-act button[data-a=\"".concat(d, "\"]"));
        if (btn) btn.classList.add('is-on');
      }
      list.appendChild(row);
    });
    pvUpdFold();
    pvTally();
  }

  // 完成：到这一步才真的写文件
  function pvDone() {
    return _pvDone.apply(this, arguments);
  }
  function _pvDone() {
    _pvDone = _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee103() {
      var picks, seq, src, isDone, suf, out, customs, j, r, covered, left, idle, _t47;
      return _regenerator().w(function (_context104) {
        while (1) switch (_context104.p = _context104.n) {
          case 0:
            if (pvState) {
              _context104.n = 1;
              break;
            }
            return _context104.a(2);
          case 1:
            picks = [];
            pvState.dec.forEach(function (d, i) {
              if (d === 'fix' && !pvSeqCovered[i]) picks.push(i); // 序号那条交给整表补丁
            });
            // 一键重排只改了预览，这里连同逐条改动一起落盘
            seq = Object.keys(pvSeqPatch).map(function (t) {
              return {
                table: +t,
                rows: pvSeqPatch[t] && pvSeqPatch[t].rows || []
              };
            }).filter(function (x) {
              return x.rows.length;
            });
            if (!picks.length && !seq.length) {
              // 一条都没改也照样出副本：点「完成」就是要一份文件，不该被拦下来
              log('这一条都没挑，照样给你出一份「（已校对）」副本，内容和原件一致', 'l-info');
            }
            src = pvState.file;
            isDone = /（已校对）/.test(src);
            suf = '（已校对）';
            out = isDone ? src : src.replace(/(\.[^.\\/]+)$/, suf + '$1'); // 用户自己在右边改过的，按他改的落盘
            customs = {};
            Object.keys(pvCustom).forEach(function (k) {
              var i = +k;
              if (pvState.dec[i] === 'fix') customs[k] = pvCustom[k];
            });
            _context104.p = 2;
            _context104.n = 3;
            return api('/api/proofread-fix', {
              file: src,
              out: out,
              picks: picks,
              total: pvState.issues.length,
              customs: customs,
              seq: seq,
              checks: pvState.checks || null
            });
          case 3:
            j = _context104.v;
            r = j && j.result || {};
            log("\u5B8C\u6210\uFF1A\u6539\u4E86 ".concat(r.done || 0, " \u6761 \u2192 ").concat(r.out || out).concat(r.note ? '（' + r.note + '）' : ''), 'l-ok');
            if (r.drift) log('这份文件在扫描后有了变化，已按每条的原文逐条对过，对不上的那几条没动', 'l-warn');
            covered = Object.keys(pvSeqCovered).length;
            left = Math.max(0, pvState.issues.length - picks.length - covered);
            if (left > 0) log("\u53E6\u6709 ".concat(left, " \u6761\u6309\u4F60\u7684\u9009\u62E9\u6CA1\u52A8"), 'l-warn');
            idle = pvState.issues.filter(function (_, i) {
              return pvPut[i] && !pvState.dec[i];
            }).length;
            if (idle > 0) log("\u6709 ".concat(idle, " \u6761\u53F3\u8FB9\u5DF2\u7ECF\u586B\u597D\u3001\u4F46\u6CA1\u6309\u56DE\u8F66\u786E\u8BA4\uFF0C\u8FD9\u6B21\u6CA1\u5199\u8FDB\u53BB"), 'l-warn');
            log('原件没动，只多出一份「（已校对）」副本；没按回车确认的条目这次不写进去', 'l-info');
            pvSeqPatch = {};
            pvSeqCovered = {};
            pvClose();
            pvState = null;
            lastPv = null;
            _context104.n = 5;
            break;
          case 4:
            _context104.p = 4;
            _t47 = _context104.v;
            log('没写成：' + (_t47 && _t47.message ? _t47.message : _t47), 'l-err');
          case 5:
            return _context104.a(2);
        }
      }, _callee103, null, [[2, 4]]);
    }));
    return _pvDone.apply(this, arguments);
  }
  pvSymInit();
  {
    var ub = $('#pv-undo');
    if (ub) ub.addEventListener('click', pvUndoStep);
    var rb = $('#pv-redo');
    if (rb) rb.addEventListener('click', pvRedoStep);
    var eb = $('#pv-editbox');
    if (eb) {
      eb.addEventListener('input', function () {
        pvSnap();
        pvBoxFit();
      });
      eb.addEventListener('paste', function () {
        return setTimeout(pvSnap, 0);
      });
    }
  }
  var pvMask = $('#pv-mask');
  if (pvMask) {
    // 点蒙层空白处：跟对比面板一样收起来，不关掉
    pvMask.addEventListener('click', function (e) {
      if (e.target !== pvMask || !pvState) return;
      pvClose(); // 结果留在暂存里，回来还在
    });
    var done = $('#pv-done');
    if (done) done.addEventListener('click', pvDone);
    var eok = $('#pv-edit-ok');
    if (eok) eok.addEventListener('click', pvEditOk);
    // 「还原」＝整份回到最初：清单、右栏、改过/忽略的记录一并清掉
    var eundo = $('#pv-edit-undo');
    if (eundo) eundo.addEventListener('click', pvResetAll);
    var min = $('#pv-min');
    if (min) min.addEventListener('click', function () {
      pvClose(); // 收起，不销毁：点「查看暂存」原样回来
    });
    // 右侧那颗「按建议改」跟着内容滚
    document.addEventListener('scroll', function (e) {
      if (e.target && e.target.id === 'pv-doc') {
        pvPlaceSuggest();
        pvTblSync();
      }
    }, true);
    var sug = $('#pv-sug');
    if (sug) sug.addEventListener('click', function () {
      if (pvCur >= 0) pvApplySuggest(pvCur);
    });

    // 导出报告：按界面上这份清单出 Word，处理状态、改后文字都在里面
    on('#pv-export', 'click', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee17() {
      var rows, stats, _t0;
      return _regenerator().w(function (_context17) {
        while (1) switch (_context17.p = _context17.n) {
          case 0:
            if (!(!pvState || !pvState.issues.length)) {
              _context17.n = 1;
              break;
            }
            return _context17.a(2, log('先把校对结果打开，再导出报告', 'l-err'));
          case 1:
            rows = pvState.issues.map(function (it, i) {
              var c = pvCustom[i];
              var dec = pvState.dec[i] || '';
              return {
                pos: it.pos || '',
                kind: it.kind || '',
                snip: it.snip || '',
                suggest: it.suggest || '',
                state: dec,
                after: dec === 'fix' ? c && c.new || it.fix || '' : ''
              };
            });
            stats = {
              fix: pvState.dec.filter(function (d) {
                return d === 'fix';
              }).length,
              skip: pvState.dec.filter(function (d) {
                return d === 'skip';
              }).length
            };
            _context17.p = 2;
            _context17.n = 3;
            return run('导出报告', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee16() {
              var j;
              return _regenerator().w(function (_context16) {
                while (1) switch (_context16.n) {
                  case 0:
                    _context16.n = 1;
                    return api('/api/proofread-report', {
                      file: pvState.file,
                      rows: rows,
                      stats: stats
                    });
                  case 1:
                    j = _context16.v;
                    toast('报告已导出');
                    return _context16.a(2, "\u6821\u5BF9\u62A5\u544A\uFF1A".concat(j.out));
                }
              }, _callee16);
            })));
          case 3:
            _context17.n = 5;
            break;
          case 4:
            _context17.p = 4;
            _t0 = _context17.v;
            log('报告没导出来：' + (_t0 && _t0.message ? _t0.message : _t0), 'l-err');
          case 5:
            return _context17.a(2);
        }
      }, _callee17, null, [[2, 4]]);
    })));

    // 一键重排序号：只把右栏预览里那张表的序号顺好，不生成文件；
    // 点「完成」时才跟别的改动一起写进「（已校对）」副本
    on('#pv-seqfix', 'click', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee19() {
      var src, cur, tb;
      return _regenerator().w(function (_context19) {
        while (1) switch (_context19.n) {
          case 0:
            src = pvState && pvState.file || lastPv && lastPv.file || '';
            if (src) {
              _context19.n = 1;
              break;
            }
            return _context19.a(2, log('先点「开始校对/对比」校对一份文件', 'l-err'));
          case 1:
            // 目标表：刚点过哪条就是哪条所在的表；没点过就看右栏当前滚到哪张
            cur = pvState && pvCur >= 0 ? pvState.issues[pvCur] || null : null;
            tb = 0;
            if (Date.now() - pvTblPinnedAt < 1200 && pvTblNow) tb = pvTblNow;else tb = pvTblFromView() || pvTblNow || cur && cur.loc && cur.loc.table || 0;
            if (tb) {
              _context19.n = 2;
              break;
            }
            return _context19.a(2, log('先点左边一条表格里的问题（右栏跳到那张表），再点「一键重排序号」', 'l-err'));
          case 2:
            _context19.n = 3;
            return run('排序号', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee18() {
              var j, rows, painted, prev, keep;
              return _regenerator().w(function (_context18) {
                while (1) switch (_context18.n) {
                  case 0:
                    _context18.n = 1;
                    return api('/api/seq-plan', {
                      file: src,
                      table: tb
                    });
                  case 1:
                    j = _context18.v;
                    rows = j.tables && j.tables[0] && j.tables[0].rows || [];
                    if (rows.length) {
                      _context18.n = 2;
                      break;
                    }
                    return _context18.a(2, log(trtpl('第 {0} 张表的序号本来就顺，没有要改的', tb), 'l-info'));
                  case 2:
                    // 直接在预览里改那一格，文件一个字都不动
                    painted = 0;
                    rows.forEach(function (r) {
                      var cell = pvSeqCell(r);
                      if (!cell) return;
                      cell.textContent = r.new;
                      cell.classList.add('pv-changed');
                      painted++;
                    });
                    prev = pvSeqPatch[tb] || {
                      rows: []
                    }; // 同一行重排两次就覆盖，别在补丁里堆两份
                    keep = prev.rows.filter(function (x) {
                      return !rows.some(function (r) {
                        return r.para === x.para;
                      });
                    });
                    pvSeqPatch[tb] = {
                      rows: keep.concat(rows)
                    };
                    // 这张表里的序号问题已经被整表顺号管了：清单里也记成处理过，
                    // 免得左边还挂着几条"没改"。落盘只走 seq 补丁，不重复写。
                    pvState.issues.forEach(function (it, i) {
                      var l2 = it.loc || {};
                      if (+l2.table !== +tb) return;
                      if (!/序号|Numbering/i.test(it.kind || '')) return;
                      pvState.dec[i] = 'fix';
                      pvSeqCovered[i] = true;
                    });
                    pvRerender();
                    pvUpdFold();
                    pvTally();
                    // 顺号之后，之前那些条目的撤销顺序接不上了：清掉，免得撤到别的条目上
                    pvUndoStack = [];
                    pvRedoStack = [];
                    log(painted < rows.length ? trtpl('已在右栏把第 {0} 张表的 {1} 行序号顺好（另有 {2} 行没在预览里对上）；点「完成」才写进文件', tb, painted, rows.length - painted) : trtpl('已在右栏把第 {0} 张表的 {1} 行序号顺好；点「完成」才写进文件', tb, painted), 'l-ok');
                    return _context18.a(2, j.log);
                }
              }, _callee18);
            })));
          case 3:
            return _context19.a(2);
        }
      }, _callee19);
    })));
    var pvDoc = $('#pv-editbox');
    if (pvDoc) pvDoc.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        pvEditOk();
      }
    });
    // 换了文件，上一份的结果就作废：面板收掉，小条也收起
    document.addEventListener('input', function (e) {
      if (!e.target || e.target.id !== 'cp-a') return;
      // 选择栏空了，对比结果就没有对象了：面板和右下角气泡一并收掉
      if (!String(e.target.value || '').trim() && cvState) cvClose();
      pvClose();
      pvState = null;
      lastPv = null;
    });
    var reopen = $('#cp-reopen');
    if (reopen) reopen.addEventListener('click', function () {
      // 暂存还在就原样展开，重建一遍会把改到一半的条目全清掉
      if (pvState) {
        pvResume();
        return;
      }
      if (cvState) {
        cvResume();
        return;
      }
      if (lastPv && lastPv.issues && lastPv.issues.length) pvOpen(lastPv, lastPv.checks);else log('还没有暂存的东西：先点「开始校对/对比」跑一遍，改到一半收起也不会丢', 'l-err');
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && pvMask.classList.contains('is-on')) pvClose();
    });
  }

  /* ---------- 帮助面板 ---------- */
  var HELP_DATA = [["先看这儿", [["这个工具能干什么", "把零散的办公杂活收在一个窗口里：校对错别字和标点、比两个文件的差异、给扫描件量装订留白、把整页图片按版式分组、批量改名和建文件夹、删文件和表格行列、合并文档、表格互填与回填、格式转换与转 PDF、压缩解压、加密保险柜、文件夹扫描、清理维护。用完直接关，不装服务，不注册。"], ["装在什么系统上能用", "Windows 7 SP1 及以上都能用：Win7 和 Server 2008 R2 请用文件名里带 win7 的包，其余 Windows 版本用普通包。Linux x86_64 用 .run 安装包，龙芯 LoongArch64 用 .deb 安装包。绿色包解开就能用，配置和日志都写在程序自己的目录里，换电脑拷走整个文件夹即可。"], ["文件会不会传到网上", "不会。校对、对比、装订检测、格式转换、压缩解压全在这台电脑上算，断网也一样用。程序不会主动连接互联网，也不做联网的更新检查，文件不出这台电脑。"], ["生成的东西存在哪", "统一放在「设置 → 输出位置」那个文件夹，各页面不再单独问存到哪。产物都是新的一份，名字带「（已校对）」「（已排序号）」「（合并）」这类后缀，原文件一个字都不动。"], ["怎么知道它正在干什么", "窗口底部那行「运行记录」是实时进度和结果。点右上角「后台」能看到更细的过程，包括每一步调了什么，Esc 关掉。跑到一半想停，按弹窗里的取消即可，已经写完的文件不会回滚。"], ["快捷键", "Esc 关掉当前弹窗，F1 打开这个帮助。校对面板里：回车＝提交修改，Shift+回车＝在框里换行，Ctrl+Z 撤销，Ctrl+Shift+Z 恢复。列表、搜索框、改名预览里按 ↑↓ 可以在条目之间连着走，改名预览里双击可全选一条。"], ["文件怎么放进去", "三种都行：直接把文件或文件夹拖进窗口；点旁边的「选择文件」「选文件夹」；或者把路径粘进地址框（多个路径用换行分开）。拖文件夹时，功能支持文件夹就直接接，不支持会提示你先选里面的文件。"], ["弄坏了怎么恢复", "原文件全程只读，改出来的都是副本，所以最坏情况是删掉产物重跑一遍。删错的东西先在中转站里，确认前都能拿回来；确认删除时进系统回收站，还能再还原。设置里还有「清理维护」，只清本程序自己的临时残留和空文件夹。"]]], ["批量处理", [["几份文档怎么合成一份", "「批量处理 → 合并文档」，把要合的文件一起拖进来（同类型最好），按住左边的 ⋮⋮ 拖动排顺序，选合并后的格式（Word / Excel / PPT / PDF / 文本），点「合并」。生成的是一份新文件，原来的几份都不动。"], ["合并的顺序按什么算", "默认按你放进列表的先后，拖 ⋮⋮ 可以改；也可以点列表上方按文件名排序。合并按从上到下的顺序拼接，第一份的页面设置（纸张、页边距）通常决定整份的样子。"], ["不同格式能不能混着合", "能，但只能搬得动的内容：文字、表格这些会按顺序拼进去，图片和复杂版式以第一份为准。要版式整齐，建议先转成同一种格式再合。"], ["改名模板怎么写", "「批量处理 → 批量改名」，把文件加进来，在模板框里写新名字，用占位符自动编号：原名、序号、日期、扩展名都能插进去。右边会一行行预览改完的样子，不满意就改模板，预览跟着变。"], ["顺序怎么调、单条怎么改", "按住条目左边的 ⋮⋮ 可以拖动换位置，序号会跟着重排。想单独改某一条，双击它的名字直接编辑，回车确认；按 Tab 或 ↓ 可以连着改下一条。末尾的 × 是把这条从列表里剔掉，不动文件。"], ["改完能撤回吗", "能。执行完在结果里点「撤销改名」，最近一次改名会按记录倒回去，包括编号顺序。改过很多轮以后只能回退最后一轮，重要文件建议先试跑一小批。"], ["拿一张表当名单改名", "在改名页选「按名单改名」，把 Excel 或文本名单放进去，选哪一列是新名字，预览确认后执行。名单行数和文件数不一样会提示，不会自己猜着配。"], ["一次建一批文件夹", "「批量处理 → 批量建文件夹」，选父目录，一行写一个名字，或者写一个模板加数量（序号可放开头、中间、末尾）。先看预览，重名的会标出来并被跳过，确认后创建。"], ["文件、文件夹怎么删", "把要删的拖到右上角「中转站」或直接拖进窗口，列表里核对一遍，点确认才真删。删除先进系统回收站，误删可以还原；中转站里点「清除列表」只是清空待删清单，不代表已删。"], ["文档里的表格行、列怎么删", "在「批量删除」里选文档类型，写清楚删哪里：例如「表2.序号3」删第 2 张表序号为 3 的那一行，或者用区域写法删一段。可以先预览命中的行，确认后生成一份副本，原件不动。Word 表格有合并单元格时，按合并后的实际行算。"]]], ["加密保险柜", [["文件怎么锁进去", "「加密保险柜」里把文件加进来，设一个密码（建议再记下恢复码），点锁定，生成一个加密柜文件。柜子可以随便拷走，只有密码或恢复码能打开。"], ["怎么拿出来、密码忘了怎么办", "选中柜子输入密码解锁，文件会按原来的名字解出来。密码和恢复码都丢了就打不开，没有后门，也没有客服能帮你要回来——设密码时务必把恢复码抄在别处。"]]], ["压缩解压", [["怎么压缩", "把文件或文件夹拖进「压缩解压」，选 zip 或 7z，需要的话设密码、分卷大小，点开始。产物默认沿用第一个文件的名字。"], ["怎么解压", "把压缩包丢进去，先看包里的清单，可以只勾其中几个再解。加密包会先问密码，密码不对不会解开半个文件。解压默认放到压缩包旁边新建的文件夹里。"], ["rar 为什么只能解不能压", "rar 的压缩算法不开放，程序里带的是解压库，所以能解 rar 但不能生成 rar。要打 rar 请装 WinRAR；打 zip 和 7z 不需要装任何东西。"]]], ["格式转换", [["什么能转成什么", "把文件丢进「格式转换」，右边会按它实际是什么类型列出可选项：PDF 转图片 / 纯文本 / Word / 表格，图片转图片（含 iPhone 的 HEIC），图片合成 PDF，Word、表格、PPT 转 PDF，表格转 CSV，文本转 Word，音乐换格式。列出来的就是能做的，没列的不硬做。"], ["PDF 转 Word 为什么版式会变", "PDF 本身没有段落和表格结构，只有一行行摆好位置的文字。转出来的 Word 是把文字重新排进段落，字体、行距、分栏都可能变；扫描件要先做文字识别才有文字。要求版式一模一样时，别用转 Word，直接用 PDF。"], ["老格式和 WPS 格式怎么办", ".doc、.wps、.wpt、.et、.ett、.dps 这些可以直接拖进来。Windows 上会先借用本机的 WPS 或 Office 转一份临时文件再处理，没有就退到 LibreOffice；临时文件用完即删，原文件不动。"]]], ["文字识别", [["图片里的字怎么取出来", "「文字识别」里加图片或 PDF（可以多张），选识别语言（中文、英文、中英混排），点开始。结果按页给出，可以复制，也可以存成 txt。"], ["表格能还原成表格吗", "能，识别到表格线时会按行列还原；表格线不清楚、单元格里有换行的，行列可能串，出来以后核对一遍再拿去用。"], ["识别不准怎么办", "清晰、正的扫描件最准；手机斜着拍的、光照不均的、字很小的会差一些。可以先旋转摆正、调高对比度再识别；非常重要的内容建议人工过一遍，别直接当定稿。"]]], ["图片分组", [["按什么分组", "只看版式，不认字：每组第一页（表头那一页）长得像一个模子，续页是另一种样子。程序用表格线位置、顶部标题墨迹、整幅版式轮廓三条线索互相印证，再决定在哪里切组。卷内目录、公文合同、票据证书、连续书页都能分。"], ["PDF 怎么算", "单页 PDF 当成一张整页图参与分组，分组后改名改的是这个 PDF 的文件名；多页 PDF 请先到「拆分文件」拆成一页一份再来。"], ["分错了怎么改", "结果页可以先把分组的边界拖一下，或者把某张图拖到别的组、合并两组。确认之后再改名，改名规则是「组名_页序」，比如 1、1_1、1_2，主名永远排在前面，张数过 9 会补零。"]]], ["拆分文件", [["按什么拆", "PDF 按页拆；Word 可以按分页符、按标题或按固定段数拆；表格按行数或按某一列的值拆。选好规则先看预览，确认每一份从哪开始到哪结束。"], ["拆出来怎么命名", "默认是「原名_序号」，序号补零保证排序不乱；也可以带上每份的标题。拆出来的文件放在原文件旁边的子文件夹里。"]]], ["表格互填 / 回填", [["互填怎么用", "选目标表和来源表，程序按表头名字把来源的列填进目标对应的列，表头写法不同（姓名 / 员工姓名）也能对上。先看预览里哪一列对哪一列，没问题再写出新的一份。"], ["回填怎么用", "把 Word 里合并过的表格（一格横跨几行那种）放进来，程序按合并关系还原成规整的 Excel：一行一条记录，合并单元格的值向下填满。多张表可以拼成一张，每张表名前加一列来源。"]]], ["校对 / 对比", [["校对怎么做", "「校对 / 对比」里把文件放进第一个框，第二个框留空；勾要查的项目（标点、序号、空缺、格式、日期负数、易错词、一致性），点「开始校对/对比」。几秒后弹出面板，左边一条条列问题。"], ["右边那一块怎么用", "点左边任意一条，右边就滚到那一处并标黄，出错的那一格可以直接改字。改完按回车（或点「修改」）这条就算处理了，右栏立刻显示改后的文字。一个字都没动就按回车，按「忽略」记，收进折叠条、接着看下一条；走到最后一条就停住，不会绕回第一条。"], ["面板上的按钮各管什么", "「修改」提交这一条的改动；条目右上角的 × 是「这条不用改」，标成忽略并自动跳到下一条；「撤销」把当前这条退回没处理，「恢复」把刚撤掉的那条拾回来；「还原」是整份回到刚校对完的样子，清单和右栏一起清空；「一键重排序号」按行序把表里的序号顺成连续；「导出报告」按当前清单出一份 docx；「完成」才真正写文件；「收起」把面板关小但状态留着，「查看暂存」能原样回来。"], ["改完的字什么时候写进文件", "点「完成」才写。写的时候生成一份「（已校对）」副本，手改的字按原来那一段的格式写回去，加粗、斜体、字号都跟着，原文件不动。中途收起、最小化、切页面，回来内容都还在。"], ["这条不想改", "点条目右上角的 ×，标成忽略，自动跳到下一条。处理过的条目（改完的和忽略的）都收进列表顶上的折叠条，不再占列表；想重看就点折叠条展开。忽略只影响报告和计数，原文件一个字不动。"], ["撤销、恢复、还原差在哪", "「撤销」针对当前这一条：把它从已处理退回没处理，右栏回到原文，清单也回到待处理，并滚回这一条。「恢复」是撤销的反向，把刚撤掉的那一条连同改后的文字一起拾回来。「还原」是整份重来：所有改过的、忽略的都清掉，清单和右栏回到刚校对完的样子。"], ["序号那几条在说什么", "「缺号」是中间跳过去了；「重号」是两条一个号；「回退到 1」是又从 1 开始。从 1 重新开始时，如果前面正好是新表、新标题或空行，算新的一段，不提示；否则会让你核对是不是漏了。"], ["一键重排序号会顺哪张表", "先点中那条断号的问题，再点面板顶上的「一键重排序号」，只顺它所在的那张表；没点中哪条就是整份文件里的表都顺一遍。只动序号那一列，别的字和格式不碰，结果是新的一份「（已排序号）」。"], ["导出报告里有什么", "七列：序号、位置、类型、原文、建议、处理、改后；页首写明共几条、已改几条、忽略几条。导的是当前这份清单（筛过、排过序的都算），另存成「（校对报告）」，原件不动。"], ["对比怎么用", "第一个框放原稿，第二个框放改后那份，点「开始校对/对比」。左边列差异，右边上下两栏对照原文，点一条两栏一起滚到同一处。对比只读，不生成任何文件，也不改原件；只在这一侧出现的内容，另一栏会写「这一处右侧没有」。"], ["校对查不出来的东西", "它按规则查字面：标点、序号、空格、日期、单位、配对符号、易错词、前后一致性。事实对不对、逻辑通不通、语气合不合适，这些要靠人。专用名词和行业术语如果被误报，可以加进忽略，别硬改。"]]], ["装订检测", [["怎么检测", "「装订检测」里把扫描件、照片、整份 PDF 或者整个文件夹放进去，选页间距档位和装订方向，点「开始检测」。左边逐页列出不够的，右边看大图。"], ["量的是什么", "从装订那一侧的纸边往里量，到第一处墨迹为止的空白有多少毫米，再和你要的标准比。够了标绿，不够标红并写出差多少；两条线会画在图上，一条是要的标准，一条是实际量到的。"], ["三档页间距怎么选", "小 15 mm、中 20 mm、大 25 mm，也可以自己填。按你实际装订方式选：胶装一般要留得多，骑马钉和活页可以少一些。同一批稿子用同一个标准，结论才好比。"], ["严格和宽松差在哪", "严格：标准范围内只要有一点墨迹就算不够。宽松：该范围内非白像素占比低于你填的百分比（默认 0.5%）就放过，适合带装订孔、扫描噪点、手写划痕的稿子。拿不准时先用严格跑一遍，再看误报。"], ["为什么一次只看一边", "装订只吃一条边。左边装订就只看左边，右边同时有内容也不算不合格；上下装订同理。要两边都保证，就分两次跑。"], ["结果怎么带走", "右边「导出 Excel」导的是正在看的这份清单：筛过、排过序的都算，A 列序号、B 列名称、C 列结论。整个文件夹丢进来时，表头会写上文件夹名。"]]], ["文件夹扫描", [["扫描能看出什么", "选一个目录，程序列出里面的文件数、占用大小、按类型分布，以及重复文件和空文件夹。适合先看清一个盘或一个项目文件夹到底被什么占着，再决定删什么。"], ["会不会误删", "扫描本身只读，不动任何文件。要删得你自己在中转站里确认；程序也不会去扫系统盘根目录这类位置，避免手滑。"]]], ["设置与维护", [["输出位置", "所有产物的落点都在「设置 → 输出位置」，点一下能直接跳到那个文件夹。换位置只影响以后生成的，已经生成的不动。"], ["界面语言", "右上角的地球按钮切中文 / English，切完整个界面和生成的文件名都跟着变，不用重启。"], ["外观", "设置里可以跟系统深浅色，也可以手动固定浅色或深色。窗口大小、最近文件夹这些也会记住。"], ["清理维护", "只扫你选的目录，找本程序留下的临时残留和空文件夹，列出来让你确认，确认后进回收站，能还原。不碰系统文件，也不做「一键全盘清理」这种事。"], ["回收站和中转站", "中转站是待删清单：东西拖进去还没删，点确认才删。删除先进系统回收站，误删去系统回收站还原。中转站的「清除列表」只是把清单清空，不删文件。"], ["环境自检", "侧栏的「环境自检」会查运行时、字体、图片引擎、压缩工具、Office/WPS 借用情况这些，哪一项缺了会写清楚，方便判断某个功能为什么用不了。"]]], ["出问题怎么办", [["双击没反应、只有白窗口", "先看程序目录里的 boot.log，最后几行通常写着卡在哪一步。Win7 和 Server 2008 R2 请确认用的是文件名带 win7 的包，普通包在 Win7 上起不来。仍然打不开时，把 boot.log 最后二十行发我。"], ["提示读不到磁盘路径", "说明现在打开的是浏览器窗口，不是应用窗口。浏览器出于安全拿不到本地路径，拖文件请在应用窗口里拖，或者用「选择文件」按钮。"], ["一批文件跑到一半失败", "看运行记录里第一条红色的。最常见是某个文件正被 Word 或 Excel 打开着，关掉那个文件再跑一次；其次是文件在移动硬盘或网络盘上掉线，拷到本地再试。"], ["很慢", "校对和装订检测都是多线程，几百页一般十几秒。特别慢先看文件是不是在网络盘上、扫描分辨率是不是特别大（600 dpi 的彩扫会比 200 dpi 慢好几倍），必要时先压一下图片再来。"], ["提示 No module named 'docx'", "这是 2.3 之前的包缺了 Word 读写库。换 2.3 及以后的安装包即可，不用装 Python，也不用装 Office。"], ["界面变成了英文 / 想换回来", "右上角地球按钮切换，切完立即生效。切到英文后，生成的文件名也会是英文，方便发给别人。"]]]];
  var helpCat = 0;
  function helpRender() {
    var nav = $('#help-nav'),
      doc = $('#help-doc');
    if (!nav || !doc) return;
    nav.innerHTML = '';
    HELP_DATA.forEach(function (g, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = trText(g[0]);
      if (i === helpCat) b.className = 'is-on';
      b.addEventListener('click', function () {
        helpCat = i;
        helpRender();
      });
      nav.appendChild(b);
    });
    var g = HELP_DATA[helpCat] || HELP_DATA[0];
    var dl = document.createElement('dl');
    var html = '<h4>' + trText(g[0]) + '</h4>';
    // 小标题一行一句，正文单独一段：扫一眼就知道这条讲什么，不用整段读
    g[1].forEach(function (qa) {
      html += '<h5>' + trText(qa[0]) + '</h5><p>' + trText(qa[1]) + '</p>';
    });
    doc.innerHTML = html;
    doc.scrollTop = 0;
  }
  function helpOpen(on) {
    var m = $('#help-mask');
    if (!m) return;
    if (on) {
      helpRender();
      m.classList.add('is-on');
    } else m.classList.remove('is-on');
  }
  var helpBtn = $('#btn-help');
  if (helpBtn) helpBtn.addEventListener('click', function () {
    return helpOpen(true);
  });
  var helpX = $('#help-x');
  if (helpX) helpX.addEventListener('click', function () {
    return helpOpen(false);
  });
  var helpMask = $('#help-mask');
  if (helpMask) helpMask.addEventListener('click', function (e) {
    if (e.target === helpMask) helpOpen(false);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'F1') {
      e.preventDefault();
      helpOpen(true);
    } else if (e.key === 'Escape' && helpMask && helpMask.classList.contains('is-on')) helpOpen(false);
  });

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
  on('[data-run="scan"]', 'click', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee21() {
    var path;
    return _regenerator().w(function (_context21) {
      while (1) switch (_context21.n) {
        case 0:
          path = $('#scan-path') && $('#scan-path').value.trim() || '';
          if (path) {
            _context21.n = 1;
            break;
          }
          return _context21.a(2, log('先选一个文件夹', 'l-err'));
        case 1:
          scanBusy = true;
          _context21.n = 2;
          return run('扫描', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee20() {
            var j, ob;
            return _regenerator().w(function (_context20) {
              while (1) switch (_context20.n) {
                case 0:
                  _context20.n = 1;
                  return api('/api/scan', {
                    path: path
                  });
                case 1:
                  j = _context20.v;
                  scanSrc = path;
                  if ($('#scan-out')) $('#scan-out').hidden = false;
                  if ($('#scan-hold')) $('#scan-hold').hidden = true;
                  if ($('#scan-text')) $('#scan-text').textContent = j.log || '（没有输出）';
                  renderScanStats(j.log || '');
                  scanReport = j.report || '';
                  ob = $('#scan-open');
                  if (ob) ob.disabled = !scanReport;
                  return _context20.a(2, j.report ? "\u62A5\u544A\u5DF2\u751F\u6210\uFF1A".concat(j.report) : '扫描完成');
              }
            }, _callee20);
          }))).finally(function () {
            scanBusy = false;
          });
        case 2:
          return _context21.a(2);
      }
    }, _callee21);
  })));

  /* ---------- 清理维护（设置页） ---------- */
  var clPreview = {
    junk_files: [],
    empty_dirs: []
  };
  function clWhat() {
    var w = [];
    if ($('#cl-what-junk') && $('#cl-what-junk').checked) w.push('junk');
    if ($('#cl-what-empty') && $('#cl-what-empty').checked) w.push('empty');
    return w;
  }
  function clIsRoot(p) {
    return /^[A-Za-z]:[\\/]?$/.test(p) || p === '/' || p === '\\';
  }
  function clGuard() {
    var path = $('#cl-path') && $('#cl-path').value.trim() || '';
    if (!path) {
      log('先选一个文件夹', 'l-err');
      return null;
    }
    if (clIsRoot(path)) {
      log('不允许扫描整个盘或根目录，请选一个具体的文件夹', 'l-err');
      return null;
    }
    if (!clWhat().length) {
      log('至少勾选一类要清理', 'l-err');
      return null;
    }
    return path;
  }
  function clRenderPreview(j) {
    var hold = $('#cl-hold'),
      out = $('#cl-out');
    if (!out) return;
    clPreview = j || {
      junk_files: [],
      empty_dirs: []
    };
    var junk = clPreview.junk_files || [];
    var empty = clPreview.empty_dirs || [];
    var jsum = clPreview.summary && clPreview.summary.junk || junk.length;
    var esum = clPreview.summary && clPreview.summary.empty || empty.length;
    if (hold) hold.hidden = !!(jsum || esum);
    out.hidden = !(jsum || esum);
    out.innerHTML = '';
    var group = function group(title, list, total) {
      if (!total) return;
      var g = document.createElement('div');
      g.className = 'cl-group';
      var h = document.createElement('div');
      h.className = 'cl-group-head';
      h.textContent = "".concat(title, " \xB7 ").concat(total);
      g.appendChild(h);
      list.slice(0, 3).forEach(function (x) {
        var row = document.createElement('div');
        row.className = 'cl-row';
        row.textContent = x.name;
        row.title = x.path;
        g.appendChild(row);
      });
      if (total > list.length) {
        var more = document.createElement('div');
        more.className = 'cl-row dim';
        more.textContent = "\u2026 \u5176\u4F59 ".concat(total - list.length, " \u9879");
        g.appendChild(more);
      }
      out.appendChild(g);
    };
    group('临时残留', junk, jsum);
    group('空文件夹', empty, esum);
  }
  on('[data-run="clean-preview"]', 'click', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee23() {
    var path;
    return _regenerator().w(function (_context23) {
      while (1) switch (_context23.n) {
        case 0:
          path = clGuard();
          if (path) {
            _context23.n = 1;
            break;
          }
          return _context23.a(2);
        case 1:
          _context23.n = 2;
          return run('清理预览', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee22() {
            var j, n;
            return _regenerator().w(function (_context22) {
              while (1) switch (_context22.n) {
                case 0:
                  _context22.n = 1;
                  return api('/api/clean/preview', {
                    path: path,
                    what: clWhat().join(',')
                  });
                case 1:
                  j = _context22.v;
                  clRenderPreview(j);
                  n = j.summary && j.summary.junk + j.summary.empty || 0;
                  return _context22.a(2, n ? "\u547D\u4E2D ".concat(n, " \u9879\uFF0C\u786E\u8BA4\u540E\u624D\u8FDB\u56DE\u6536\u7AD9") : '这个文件夹没有可清理项');
              }
            }, _callee22);
          })));
        case 2:
          return _context23.a(2);
      }
    }, _callee23);
  })));
  on('[data-run="clean"]', 'click', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee24() {
    var path, what, p, tail, pv, _t1, _t10, _t11;
    return _regenerator().w(function (_context24) {
      while (1) switch (_context24.p = _context24.n) {
        case 0:
          path = clGuard();
          if (path) {
            _context24.n = 1;
            break;
          }
          return _context24.a(2);
        case 1:
          what = clWhat().join(',');
          _context24.p = 2;
          _context24.n = 3;
          return api('/api/clean/start', {
            path: path,
            what: what
          });
        case 3:
          _context24.n = 5;
          break;
        case 4:
          _context24.p = 4;
          _t1 = _context24.v;
          log(String(_t1.message || _t1), 'l-err');
          return _context24.a(2);
        case 5:
          // 进度直接写在运行记录里：共多少项、已清理多少项，数字一直动
          p = null;
        case 6:
          _context24.n = 7;
          return new Promise(function (r) {
            return setTimeout(r, 280);
          });
        case 7:
          _context24.p = 7;
          _context24.n = 8;
          return api('/api/clean/progress');
        case 8:
          p = _context24.v;
          _context24.n = 10;
          break;
        case 9:
          _context24.p = 9;
          _t10 = _context24.v;
          return _context24.a(3, 12);
        case 10:
          if (!p.error) {
            _context24.n = 11;
            break;
          }
          logLiveDone("\u6E05\u7406\u6CA1\u505A\u6210\uFF1A".concat(p.error));
          return _context24.a(2);
        case 11:
          if (p.stage === 'scan') {
            logLive("\u6E05\u7406\u7EF4\u62A4\uFF1A\u6B63\u5728\u7EDF\u8BA1\u53EF\u6E05\u7406\u9879\uFF08\u5DF2\u626B ".concat(p.seen, " \u4E2A\u6587\u4EF6\u5939\uFF09"));
          } else {
            tail = p.name ? " \xB7 \u6B63\u5728\u5904\u7406 ".concat(p.name) : '';
            logLive("\u6E05\u7406\u7EF4\u62A4\uFF1A\u5171 ".concat(p.total, " \u9879\uFF0C\u5DF2\u6E05\u7406 ").concat(p.done, " \u9879").concat(tail));
          }
          if (p.running) {
            _context24.n = 12;
            break;
          }
          return _context24.a(3, 13);
        case 12:
          _context24.n = 6;
          break;
        case 13:
          logLiveDone("\u6E05\u7406\u5B8C\u6210\uFF1A\u6E05\u8D70 ".concat(p.cleaned, " \u9879") + (p.skip ? "\uFF0C\u8DF3\u8FC7 ".concat(p.skip, " \u9879") : '') + '（都在回收站，能还原）');
          _context24.p = 14;
          _context24.n = 15;
          return api('/api/clean/preview', {
            path: path,
            what: what
          });
        case 15:
          pv = _context24.v;
          clRenderPreview(pv);
          _context24.n = 17;
          break;
        case 16:
          _context24.p = 16;
          _t11 = _context24.v;
        case 17:
          toast("\u6E05\u7406\u5B8C\u6210\uFF1A".concat(p.cleaned, " \u9879") + (p.skip ? "\uFF08\u8DF3\u8FC7 ".concat(p.skip, "\uFF09") : ''));
        case 18:
          return _context24.a(2);
      }
    }, _callee24, null, [[14, 16], [7, 9], [2, 4]]);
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
    var _iterator3 = _createForOfIteratorHelper(text.split('\n')),
      _step3;
    try {
      var _loop = function _loop() {
          var line = _step3.value;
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
      for (_iterator3.s(); !(_step3 = _iterator3.n()).done;) {
        _ret = _loop();
        if (_ret === 0) continue;
        if (_ret === 1) break;
      }
    } catch (err) {
      _iterator3.e(err);
    } finally {
      _iterator3.f();
    }
    return out.concat(types);
  }
  function renderScanStats(text) {
    var box = $('#scan-stats');
    if (!box) return;
    box.innerHTML = '';
    var _iterator4 = _createForOfIteratorHelper(scanStats(text)),
      _step4;
    try {
      for (_iterator4.s(); !(_step4 = _iterator4.n()).done;) {
        var _step4$value = _slicedToArray(_step4.value, 4),
          k = _step4$value[0],
          v = _step4$value[1],
          unit = _step4$value[2],
          hot = _step4$value[3];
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
      _iterator4.e(err);
    } finally {
      _iterator4.f();
    }
  }
  on('#scan-open', 'click', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee25() {
    var _t12;
    return _regenerator().w(function (_context25) {
      while (1) switch (_context25.p = _context25.n) {
        case 0:
          if (scanReport) {
            _context25.n = 1;
            break;
          }
          return _context25.a(2, log('还没有报告，先扫一次', 'l-err'));
        case 1:
          _context25.p = 1;
          _context25.n = 2;
          return api('/api/reveal', {
            path: scanReport
          });
        case 2:
          setState('已打开', 'ok');
          _context25.n = 4;
          break;
        case 3:
          _context25.p = 3;
          _t12 = _context25.v;
          log('打不开：' + _t12.message, 'l-err');
        case 4:
          return _context25.a(2);
      }
    }, _callee25, null, [[1, 3]]);
  })));
  on('#scan-copy', 'click', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee26() {
    var t, _t13;
    return _regenerator().w(function (_context26) {
      while (1) switch (_context26.p = _context26.n) {
        case 0:
          t = $('#scan-text');
          if (t) {
            _context26.n = 1;
            break;
          }
          return _context26.a(2);
        case 1:
          _context26.p = 1;
          _context26.n = 2;
          return navigator.clipboard.writeText(t.textContent);
        case 2:
          setState('已复制', 'ok');
          _context26.n = 4;
          break;
        case 3:
          _context26.p = 3;
          _t13 = _context26.v;
          log('浏览器不让复制，手动选一下吧', 'l-err');
        case 4:
          return _context26.a(2);
      }
    }, _callee26, null, [[1, 3]]);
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
  function invalidate() {
    clearTimeout(previewTimer);
    if (rnGo) rnGo.disabled = true;
    previewTimer = setTimeout(refreshPreview, 260);
  }
  function refreshPreview() {
    return _refreshPreview.apply(this, arguments);
  }
  function _refreshPreview() {
    _refreshPreview = _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee104() {
      var body, j, _t48;
      return _regenerator().w(function (_context105) {
        while (1) switch (_context105.p = _context105.n) {
          case 0:
            body = rnBody();
            if (!(!body.folder && !body.paths.length)) {
              _context105.n = 1;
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
            return _context105.a(2);
          case 1:
            if (!(byList() && cellConflict())) {
              _context105.n = 2;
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
            return _context105.a(2);
          case 2:
            if (!(byList() && !body.names.trim())) {
              _context105.n = 3;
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
            return _context105.a(2);
          case 3:
            _context105.p = 3;
            _context105.n = 4;
            return api(byList() ? '/api/rename/bylist' : '/api/rename/preview', body);
          case 4:
            j = _context105.v;
            rnTarget = byList() ? '' : body.folder || '';
            rnNote = j.note || '';
            renderPreview(j);
            _context105.n = 6;
            break;
          case 5:
            _context105.p = 5;
            _t48 = _context105.v;
            rnRows = [];
            if (rnList) rnList.innerHTML = '';
            if (rnWarn) {
              rnWarn.textContent = /不在了/.test(_t48.message) ? '这几项已经不在了（可能刚改完名或被移走），重新拖一次就行' : _t48.message;
              rnWarn.style.color = 'var(--danger)';
            }
            if (rnGo) rnGo.disabled = true;
          case 6:
            return _context105.a(2);
        }
      }, _callee104, null, [[3, 5]]);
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
    // 双击这条名字：整名全选（蓝底），直接打字就覆盖
    inp.addEventListener('dblclick', function () {
      inp.focus();
      inp.select();
    });
    // Tab / ↓ 跳下一条并全选，↑ 跳上一条并全选；纯键盘连着改
    function moveNeighbor(dir) {
      var lis = Array.from(rnList ? rnList.querySelectorAll('li[data-i]') : []);
      var cur = lis.indexOf(li);
      var n = cur + dir;
      while (n >= 0 && n < lis.length && lis[n].classList.contains('off')) n += dir;
      if (n < 0 || n >= lis.length) {
        inp.blur();
        return;
      }
      var t = lis[n].querySelector('.newname');
      if (t) {
        t.focus();
        t.select();
      }
    }
    inp.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') {
        inp.blur();
        e.preventDefault();
      } else if (e.key === 'Tab' || e.key === 'ArrowDown') {
        e.preventDefault();
        moveNeighbor(1);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        moveNeighbor(-1);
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
  on(rnGo, 'click', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee28() {
    var picked, items;
    return _regenerator().w(function (_context28) {
      while (1) switch (_context28.n) {
        case 0:
          picked = rnRows.filter(function (r) {
            return r.checked && (r.edit || '').trim() && r.edit !== r.old;
          });
          if (picked.length) {
            _context28.n = 1;
            break;
          }
          return _context28.a(2, log('勾选的行里没有改过的名字', 'l-err'));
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
          _context28.n = 2;
          return run('改名', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee27() {
            var j;
            return _regenerator().w(function (_context27) {
              while (1) switch (_context27.n) {
                case 0:
                  _context27.n = 1;
                  return api('/api/rename/apply', {
                    items: items
                  });
                case 1:
                  j = _context27.v;
                  // 文件已经换名字了，清单也得换成新路径，否则下一轮预览会问"这些文件还在不在"
                  if (j.paths && j.paths.length && rnFiles && rnFiles.value.trim()) {
                    rnFiles.value = j.paths.join('\n');
                    rnManual = j.paths.slice();
                    if (rnSort) rnSort.value = 'manual';
                  }
                  _context27.n = 2;
                  return refreshPreview();
                case 2:
                  return _context27.a(2, j.log);
              }
            }, _callee27);
          })), {
            toast: true
          });
        case 2:
          return _context28.a(2);
      }
    }, _callee28);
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
    _readCells = _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee105() {
      var my, file, from, to, cnt, j, _t49;
      return _regenerator().w(function (_context106) {
        while (1) switch (_context106.p = _context106.n) {
          case 0:
            my = ++cellSeq;
            file = rnXls && rnXls.value.trim() || '';
            syncModeUi();
            if (file) {
              _context106.n = 1;
              break;
            }
            rnListNames = [];
            paintNames();
            invalidate();
            return _context106.a(2);
          case 1:
            from = $('#rn-cell-from') && $('#rn-cell-from').value.trim() || '';
            to = $('#rn-cell-to') && $('#rn-cell-to').value.trim() || '';
            cnt = $('#rn-names-count');
            if (!cellConflict()) {
              _context106.n = 2;
              break;
            }
            rnListNames = [];
            paintNames();
            if (cnt) cnt.textContent = '两格不在同一列';
            invalidate();
            return _context106.a(2);
          case 2:
            _context106.p = 2;
            _context106.n = 3;
            return api('/api/xls/cells', {
              file: file,
              from: from,
              to: to
            });
          case 3:
            j = _context106.v;
            if (!(my !== cellSeq)) {
              _context106.n = 4;
              break;
            }
            return _context106.a(2);
          case 4:
            // 已经有更新的一次在读，这次的结果作废
            rnListNames = j.names || [];
            paintNames(j);
            if (rnListNames.length) {
              _context106.n = 5;
              break;
            }
            return _context106.a(2);
          case 5:
            invalidate();
            _context106.n = 8;
            break;
          case 6:
            _context106.p = 6;
            _t49 = _context106.v;
            if (!(my !== cellSeq)) {
              _context106.n = 7;
              break;
            }
            return _context106.a(2);
          case 7:
            rnListNames = [];
            paintNames();
            if (cnt) cnt.textContent = _t49.message;
            invalidate();
          case 8:
            return _context106.a(2);
        }
      }, _callee105, null, [[2, 6]]);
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
      hint.textContent = '先填个名字';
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
  on('[data-run="manifest"]', 'click', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee30() {
    var p;
    return _regenerator().w(function (_context30) {
      while (1) switch (_context30.n) {
        case 0:
          p = $('#scan-path') && $('#scan-path').value.trim() || '';
          if (p) {
            _context30.n = 1;
            break;
          }
          return _context30.a(2, log('先选一个文件夹', 'l-err'));
        case 1:
          _context30.n = 2;
          return run('导出清单', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee29() {
            var j;
            return _regenerator().w(function (_context29) {
              while (1) switch (_context29.n) {
                case 0:
                  _context29.n = 1;
                  return api('/api/manifest', {
                    path: p,
                    hash: false
                  });
                case 1:
                  j = _context29.v;
                  return _context29.a(2, j.log);
              }
            }, _callee29);
          })));
        case 2:
          return _context30.a(2);
      }
    }, _callee30);
  })));
  on('[data-run="mkdir"]', 'click', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee32() {
    var parent, base, count, o, names;
    return _regenerator().w(function (_context32) {
      while (1) switch (_context32.n) {
        case 0:
          parent = $('#mk-parent') && $('#mk-parent').value.trim() || '';
          base = $('#mk-name') && $('#mk-name').value.trim() || '';
          count = Math.max(1, Math.min(999, Number($('#mk-num') && $('#mk-num').value || 1)));
          if (parent) {
            _context32.n = 1;
            break;
          }
          return _context32.a(2, log('先选个上级文件夹', 'l-err'));
        case 1:
          if (base) {
            _context32.n = 2;
            break;
          }
          return _context32.a(2, log('先填文件夹名', 'l-err'));
        case 2:
          o = mkOpts();
          names = buildSeries(base, count, o.style, o.digits, mkTpl()).join('\n');
          _context32.n = 3;
          return run('建文件夹', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee31() {
            return _regenerator().w(function (_context31) {
              while (1) switch (_context31.n) {
                case 0:
                  _context31.n = 1;
                  return api('/api/mkdirs', {
                    parent: parent,
                    names: names
                  });
                case 1:
                  return _context31.a(2, _context31.v.log);
              }
            }, _callee31);
          })), {
            toast: true
          });
        case 3:
          return _context32.a(2);
      }
    }, _callee32);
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
    _loadXlsNames = _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee106(file) {
      var j, _t50;
      return _regenerator().w(function (_context107) {
        while (1) switch (_context107.p = _context107.n) {
          case 0:
            if (file) {
              _context107.n = 1;
              break;
            }
            return _context107.a(2);
          case 1:
            _context107.p = 1;
            _context107.n = 2;
            return api('/api/xls/names', {
              file: file
            });
          case 2:
            j = _context107.v;
            mkNames2 = j.names || [];
            if (mkNames2.length) {
              _context107.n = 3;
              break;
            }
            log('这个表格第一列是空的', 'l-err');
            return _context107.a(2);
          case 3:
            renderMkList();
            log("\u4ECE\u8868\u683C\u8BFB\u5230 ".concat(mkNames2.length, " \u4E2A\u540D\u5B57\uFF1A").concat(mkNames2.slice(0, 3).join('、')).concat(mkNames2.length > 3 ? ' …' : ''));
            _context107.n = 5;
            break;
          case 4:
            _context107.p = 4;
            _t50 = _context107.v;
            log('表格读不了：' + _t50.message, 'l-err');
          case 5:
            return _context107.a(2);
        }
      }, _callee106, null, [[1, 4]]);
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
  on('#mk-go-list', 'click', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee34() {
    var parent, names;
    return _regenerator().w(function (_context34) {
      while (1) switch (_context34.n) {
        case 0:
          parent = $('#mk-parent') && $('#mk-parent').value.trim() || '';
          if (parent) {
            _context34.n = 1;
            break;
          }
          return _context34.a(2, log('先选个上级文件夹', 'l-err'));
        case 1:
          if (mkNames2.length) {
            _context34.n = 2;
            break;
          }
          return _context34.a(2);
        case 2:
          names = mkNames2.join('\n');
          _context34.n = 3;
          return run('建文件夹', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee33() {
            return _regenerator().w(function (_context33) {
              while (1) switch (_context33.n) {
                case 0:
                  _context33.n = 1;
                  return api('/api/mkdirs', {
                    parent: parent,
                    names: names
                  });
                case 1:
                  return _context33.a(2, _context33.v.log);
              }
            }, _callee33);
          })), {
            toast: true
          });
        case 3:
          return _context34.a(2);
      }
    }, _callee34);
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
    _extractNow = _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee108(paths, out, keep) {
      return _regenerator().w(function (_context109) {
        while (1) switch (_context109.n) {
          case 0:
            _context109.n = 1;
            return run('解压', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee107() {
              var pw, i, j, ans;
              return _regenerator().w(function (_context108) {
                while (1) switch (_context108.n) {
                  case 0:
                    pw = '';
                    i = 0;
                  case 1:
                    if (!(i < 4)) {
                      _context108.n = 7;
                      break;
                    }
                    _context108.n = 2;
                    return api('/api/extract', {
                      paths: paths,
                      out: out,
                      password: pw,
                      keep: !!keep
                    });
                  case 2:
                    j = _context108.v;
                    if (j.need_password) {
                      _context108.n = 3;
                      break;
                    }
                    return _context108.a(2, j.log);
                  case 3:
                    _context108.n = 4;
                    return askExtractPw(j);
                  case 4:
                    ans = _context108.v;
                    if (!(ans === null)) {
                      _context108.n = 5;
                      break;
                    }
                    return _context108.a(2, '已经取消，压缩包没动');
                  case 5:
                    pw = ans;
                  case 6:
                    i++;
                    _context108.n = 1;
                    break;
                  case 7:
                    return _context108.a(2, '密码试了四次都不行');
                }
              }, _callee107);
            })));
          case 1:
            return _context109.a(2);
        }
      }, _callee108);
    }));
    return _extractNow.apply(this, arguments);
  }
  /* 拖进来就解，不先问一句：解到包旁边，原包不动，有密码才弹密码框 */
  on('[data-run="extract"]', 'click', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee36() {
    var raw, paths, out, keep;
    return _regenerator().w(function (_context36) {
      while (1) switch (_context36.n) {
        case 0:
          raw = $('#uz-paths') && $('#uz-paths').value.trim() || '';
          if (raw) {
            _context36.n = 1;
            break;
          }
          return _context36.a(2, log('先选压缩包', 'l-err'));
        case 1:
          paths = raw.split('\n').map(function (s) {
            return s.trim();
          }).filter(Boolean);
          out = null; // 一律解到包旁边，不让人先挑位置
          keep = !!($('#uz-keep') && $('#uz-keep').checked);
          _context36.n = 2;
          return run('解压', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee35() {
            var pw, i, j, ans;
            return _regenerator().w(function (_context35) {
              while (1) switch (_context35.n) {
                case 0:
                  pw = '';
                  i = 0;
                case 1:
                  if (!(i < 4)) {
                    _context35.n = 7;
                    break;
                  }
                  _context35.n = 2;
                  return api('/api/extract', {
                    paths: paths,
                    out: out,
                    password: pw,
                    keep: keep
                  });
                case 2:
                  j = _context35.v;
                  if (j.need_password) {
                    _context35.n = 3;
                    break;
                  }
                  return _context35.a(2, j.log);
                case 3:
                  _context35.n = 4;
                  return askExtractPw(j);
                case 4:
                  ans = _context35.v;
                  if (!(ans === null)) {
                    _context35.n = 5;
                    break;
                  }
                  return _context35.a(2, '已经取消，压缩包没动');
                case 5:
                  pw = ans;
                case 6:
                  i++;
                  _context35.n = 1;
                  break;
                case 7:
                  return _context35.a(2, '密码试了四次都不对，先停下');
              }
            }, _callee35);
          })));
        case 2:
          return _context36.a(2);
      }
    }, _callee36);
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
  on('[data-run="vault"]', 'click', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee38() {
    var raw, pw, paths;
    return _regenerator().w(function (_context38) {
      while (1) switch (_context38.n) {
        case 0:
          raw = vPaths && vPaths.value.trim() || '';
          if (raw) {
            _context38.n = 1;
            break;
          }
          return _context38.a(2, log('先选要锁的东西', 'l-err'));
        case 1:
          pw = $('#v-pw') && $('#v-pw').value || '';
          if (!(pw.length < 4)) {
            _context38.n = 2;
            break;
          }
          return _context38.a(2, log('密码至少 4 位', 'l-err'));
        case 2:
          paths = raw.split('\n').map(function (s) {
            return s.trim();
          }).filter(Boolean);
          _context38.n = 3;
          return run('加密', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee37() {
            var j, box, code;
            return _regenerator().w(function (_context37) {
              while (1) switch (_context37.n) {
                case 0:
                  _context37.n = 1;
                  return api('/api/vault', {
                    paths: paths,
                    password: pw,
                    // 柜子放哪不在这页问：不传就放到源文件旁边、同名 .fvault
                    wipe: !!($('#v-wipe') && $('#v-wipe').checked)
                  });
                case 1:
                  j = _context37.v;
                  box = $('#v-rec'), code = $('#v-rec-code');
                  if (j.recovery && box && code) {
                    code.textContent = j.recovery;
                    box.hidden = false;
                  }
                  return _context37.a(2, j.log);
              }
            }, _callee37);
          })));
        case 3:
          return _context38.a(2);
      }
    }, _callee38);
  })));
  on('[data-run="vaultopen"]', 'click', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee41() {
    var box, _typed0, rec, out, typed, typedRec;
    return _regenerator().w(function (_context41) {
      while (1) switch (_context41.n) {
        case 0:
          box = $('#vo-box') && $('#vo-box').value.trim() || '';
          _typed0 = $('#vo-pw') && $('#vo-pw').value || ''; // 先落一行，证明点击真的进来了。点完没这行说明按钮被挡住或没绑上
          log("\u70B9\u4E86\u300C\u89E3\u9501\u89E3\u51FA\u300D\uFF1A\u67DC\u5B50=".concat(box ? box.split(/[\\/]/).pop() : '(空)', "\uFF0C") + "\u5BC6\u7801=".concat(_typed0 ? '已填' : '空'), 'l-dim');
          if (box) {
            _context41.n = 1;
            break;
          }
          return _context41.a(2, log('先选柜子文件', 'l-err'));
        case 1:
          rec = $('#vo-rec') && $('#vo-rec').value.trim() || '';
          out = ST.out || null; // 解到哪跟设置走，没设就放到柜子旁边
          typed = $('#vo-pw') && $('#vo-pw').value || ''; // 用了恢复码，或者已经在框里填了密码：直接开
          if (!(rec || typed)) {
            _context41.n = 3;
            break;
          }
          typedRec = looksRecoveryCode(typed) ? typed : '';
          _context41.n = 2;
          return run('解锁', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee39() {
            return _regenerator().w(function (_context39) {
              while (1) switch (_context39.n) {
                case 0:
                  _context39.n = 1;
                  return api('/api/vault/open', {
                    container: box,
                    password: typedRec ? '' : typed,
                    recovery: rec || typedRec,
                    out: out
                  });
                case 1:
                  return _context39.a(2, _context39.v.log);
              }
            }, _callee39);
          })));
        case 2:
          return _context41.a(2);
        case 3:
          _context41.n = 4;
          return run('解锁', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee40() {
            var name, wrong, i, pw, j, _t14;
            return _regenerator().w(function (_context40) {
              while (1) switch (_context40.p = _context40.n) {
                case 0:
                  name = box.split(/[\\/]/).pop();
                  wrong = false;
                  i = 0;
                case 1:
                  if (!(i < 3)) {
                    _context40.n = 9;
                    break;
                  }
                  _context40.n = 2;
                  return askPassword([name], wrong, '输入柜子密码', {
                    noEmpty: true
                  });
                case 2:
                  pw = _context40.v;
                  if (!(pw === null)) {
                    _context40.n = 3;
                    break;
                  }
                  return _context40.a(2, '已经取消，柜子没动');
                case 3:
                  if (pw) {
                    _context40.n = 4;
                    break;
                  }
                  return _context40.a(2, '柜子必须有密码才能开');
                case 4:
                  _context40.p = 4;
                  _context40.n = 5;
                  return api('/api/vault/open', {
                    container: box,
                    password: pw,
                    out: out
                  });
                case 5:
                  j = _context40.v;
                  return _context40.a(2, j.log);
                case 6:
                  _context40.p = 6;
                  _t14 = _context40.v;
                  if (!/密码|口令|password|校验|MAC/i.test(_t14.message || '')) {
                    _context40.n = 7;
                    break;
                  }
                  wrong = true;
                  return _context40.a(3, 8);
                case 7:
                  throw _t14;
                case 8:
                  i++;
                  _context40.n = 1;
                  break;
                case 9:
                  return _context40.a(2, '密码试了三次都不对');
              }
            }, _callee40, null, [[4, 6]]);
          })));
        case 4:
          return _context41.a(2);
      }
    }, _callee41);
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
  on('#oc-add', 'click', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee42() {
    var r;
    return _regenerator().w(function (_context42) {
      while (1) switch (_context42.n) {
        case 0:
          _context42.n = 1;
          return dirPick({
            mode: 'files',
            ext: '.jpg,.jpeg,.png,.bmp,.tif,.tiff,.webp,.gif,.pdf'
          });
        case 1:
          r = _context42.v;
          ocAdd(r && r.paths);
        case 2:
          return _context42.a(2);
      }
    }, _callee42);
  })));
  on('#oc-adddir', 'click', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee43() {
    var r;
    return _regenerator().w(function (_context43) {
      while (1) switch (_context43.n) {
        case 0:
          _context43.n = 1;
          return dirPick({
            mode: 'folder'
          });
        case 1:
          r = _context43.v;
          ocAdd(r && r.paths);
        case 2:
          return _context43.a(2);
      }
    }, _callee43);
  })));
  on('#oc-clear', 'click', function () {
    ocPaths = [];
    ocPaint();
  });
  on('#oc-copy', 'click', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee44() {
    var ta, _t15;
    return _regenerator().w(function (_context44) {
      while (1) switch (_context44.p = _context44.n) {
        case 0:
          ta = $('#oc-result');
          if (!(!ta || !ta.value.trim())) {
            _context44.n = 1;
            break;
          }
          return _context44.a(2, log('还没有文字可复制', 'l-err'));
        case 1:
          _context44.p = 1;
          _context44.n = 2;
          return navigator.clipboard.writeText(ta.value);
        case 2:
          log('已经复制到剪贴板', 'l-ok');
          _context44.n = 4;
          break;
        case 3:
          _context44.p = 3;
          _t15 = _context44.v;
          ta.select();
          log('浏览器不让直接写剪贴板，已经全选，按 Ctrl+C 就行', 'l-err');
        case 4:
          return _context44.a(2);
      }
    }, _callee44, null, [[1, 3]]);
  })));
  // 选"表格"才说表格那套话，选文字时别拿表格的规则来烦人
  on('#oc-mode', 'change', function () {
    var tip = $('#oc-mode-tip');
    if (!tip) return;
    var isTable = ($('#oc-mode') || {}).value === 'table';
    tip.hidden = !isTable;
  });
  on('[data-run="ocr"]', 'click', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee46() {
    var save, mode, card, ta;
    return _regenerator().w(function (_context46) {
      while (1) switch (_context46.n) {
        case 0:
          if (ocPaths.length) {
            _context46.n = 1;
            break;
          }
          return _context46.a(2, log('先把要识别的图片加进来', 'l-err'));
        case 1:
          // 存哪儿统一跟「设置 → 导出文件夹」走，页面上不再单独摆一个框
          save = ST.out || '';
          mode = $('#oc-mode') && $('#oc-mode').value || 'text';
          card = $('#oc-result-card');
          ta = $('#oc-result');
          _context46.n = 2;
          return run('识别', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee45() {
            var j;
            return _regenerator().w(function (_context45) {
              while (1) switch (_context45.n) {
                case 0:
                  _context45.n = 1;
                  return api('/api/ocr', {
                    paths: ocPaths,
                    save: save,
                    mode: mode
                  });
                case 1:
                  j = _context45.v;
                  if (!(mode === 'table')) {
                    _context45.n = 2;
                    break;
                  }
                  // 出表格时结果是 xlsx，页面上没东西可贴，只把话说清楚
                  if (ta) ta.value = '';
                  if (card) card.hidden = true;
                  if (j.saved) log("\u8868\u683C\u5B58\u5230 ".concat(j.saved), 'l-ok');
                  return _context45.a(2, j.log);
                case 2:
                  if (ta) ta.value = j.text || '';
                  if (card) card.hidden = !(j.text || '').trim();
                  if ((j.text || '').trim()) {
                    _context45.n = 3;
                    break;
                  }
                  return _context45.a(2, '没认出文字（图太糊或者不是文字图？）');
                case 3:
                  return _context45.a(2, j.log);
              }
            }, _callee45);
          })), {
            silent: true
          });
        case 2:
          return _context46.a(2);
      }
    }, _callee46);
  })));
  /* ---------- 图片分组（整页图按表头切组） ---------- */
  var igPaths = [];
  var igLast = null;
  var igKey = ''; // 这一轮分组结果的凭据，改名时后端靠它对上号
  var toastTid = 0;
  var toastPath = '';
  var toastFile = '';
  // 这一轮里已经替用户打开过的目录：同目录再出结果就别摆「打开文件夹」了，点一次够
  var revealedDirs = new Set();
  var dirOf = function dirOf(p) {
    return String(p || '').replace(/[\\/][^\\/]*$/, '');
  };
  // 产物就在桌面上时也不用开「资源管理器定位到桌面」——用户抬头就能看见
  var onDesktop = function onDesktop(d) {
    return /(^|[\\/])(Desktop|桌面)$/i.test(String(d || ''));
  };
  // 顶部抽屉式轻提示：冒一下就收回，不挡操作、不用点确认。
  // opt.open 给了路径，这条就变成可点开的"去目录看看"。
  function toast(text, opt) {
    var el = $('#toast');
    if (!el) return;
    // 左边有菜单栏，整屏居中会偏左。按工作区（main.stage）中线摆，看着才是正的
    var stage = document.querySelector('main.stage');
    if (stage) {
      var r = stage.getBoundingClientRect();
      el.style.left = Math.round(r.left + r.width / 2) + 'px';
    }
    toastPath = opt && opt.open || '';
    toastFile = opt && opt.file || '';
    // 抽屉只放一句话。清单、长解释一律砍短 —— 明细都在下面的运行记录里
    var txt = String(trText(text) || '').trim();
    if (txt.length > 40) txt = txt.slice(0, 40).replace(/[，、；：,;:\s]+$/, '') + '…';
    var t = el.querySelector('.t-txt');
    if (t) t.textContent = txt;else el.textContent = txt;
    // 有产物就把入口放抽屉右边：单份产物给「打开文件」，多份给「打开文件夹」。
    // 两个都给会把抽屉挤长，按这次到底产出了什么挑一个。
    var fbtn = $('#toast-file');
    if (fbtn) fbtn.hidden = !toastFile;
    var btn = $('#toast-open');
    if (btn) {
      var d = dirOf(toastPath);
      btn.hidden = !toastPath || !!toastFile || revealedDirs.has(d) || onDesktop(d);
    }
    el.hidden = false;
    el.classList.remove('show');
    void el.offsetWidth; // 让收回的动画先归位，再滑出来
    el.classList.add('show');
    clearTimeout(toastTid);
    // 成功通知留 3.8 秒：第一次用的人要看清、还得来得及点右边那个按钮
    toastTid = setTimeout(function () {
      el.classList.remove('show');
      setTimeout(function () {
        el.hidden = true;
      }, 320);
    }, 3800);
  }
  on('#toast-file', 'click', /*#__PURE__*/function () {
    var _ref55 = _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee47(ev) {
      var p, _t16;
      return _regenerator().w(function (_context47) {
        while (1) switch (_context47.p = _context47.n) {
          case 0:
            ev.stopPropagation();
            if (toastFile) {
              _context47.n = 1;
              break;
            }
            return _context47.a(2);
          case 1:
            p = toastFile;
            _context47.p = 2;
            _context47.n = 3;
            return api('/api/open', {
              path: p
            });
          case 3:
            _context47.n = 5;
            break;
          case 4:
            _context47.p = 4;
            _t16 = _context47.v;
            log('打不开：' + _t16.message, 'l-err');
          case 5:
            return _context47.a(2);
        }
      }, _callee47, null, [[2, 4]]);
    }));
    return function (_x13) {
      return _ref55.apply(this, arguments);
    };
  }());
  on('#toast-open', 'click', /*#__PURE__*/function () {
    var _ref56 = _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee48(ev) {
      var p, _t17;
      return _regenerator().w(function (_context48) {
        while (1) switch (_context48.p = _context48.n) {
          case 0:
            ev.stopPropagation();
            if (toastPath) {
              _context48.n = 1;
              break;
            }
            return _context48.a(2);
          case 1:
            p = toastPath;
            revealedDirs.add(dirOf(p)); // 点过就算打开了这个位置，同目录别再催第二次
            _context48.p = 2;
            _context48.n = 3;
            return api('/api/reveal', {
              path: p
            });
          case 3:
            _context48.n = 5;
            break;
          case 4:
            _context48.p = 4;
            _t17 = _context48.v;
            log('打不开：' + _t17.message, 'l-err');
          case 5:
            return _context48.a(2);
        }
      }, _callee48, null, [[2, 4]]);
    }));
    return function (_x14) {
      return _ref56.apply(this, arguments);
    };
  }());
  var igNamed = {}; // 组号 → 已填的名字，重绘不丢
  var igDone = {}; // 组号 → 已改过名，框变灰
  function igPaint() {
    var ul = $('#ig-list');
    if (!ul) return;
    ul.innerHTML = '';
    var boxed = igBoxPaths(); // 手打、粘贴的也进来，跟计数保持一致
    boxed.forEach(function (p, i) {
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
        igSetPaths(igBoxPaths().filter(function (_, j) {
          return j !== i;
        }));
      });
      li.appendChild(nm);
      li.appendChild(x);
      ul.appendChild(li);
    });
    // 计数跟着地址框走：手打的路径也算进来，不然框里有东西却写「已加 0 项」
    var c = $('#ig-count');
    if (c) c.textContent = String(boxed.length);
    ul.hidden = !boxed.length; // 没东西时不占地方，省得跟地址框重复
  }
  on('#ig-paths', 'input', function () {
    igPaint();
  });
  // 地址框是唯一的真源头：手填、按钮选、拖进来，最后都落到这个框里
  function igBoxPaths() {
    var b = $('#ig-paths');
    return b ? (b.value || '').split('\n').map(function (x) {
      return x.trim();
    }).filter(Boolean) : igPaths.slice();
  }
  function igSetPaths(list) {
    var box = $('#ig-paths');
    if (box) box.value = list.join('\n');
    igPaths = list.slice();
    igPaint();
  }
  function igAdd(list) {
    var cur = igBoxPaths();
    (list || []).forEach(function (p) {
      if (p && cur.indexOf(p) < 0) cur.push(p);
    });
    igSetPaths(cur);
  }
  function igShow(j) {
    igLast = j;
    var ul = $('#ig-result');
    if (ul) {
      ul.innerHTML = '';
      (j.groups || []).forEach(function (g) {
        var li = document.createElement('li');
        li.style.cssText = 'display:flex;align-items:center;gap:10px';
        var nm = document.createElement('span');
        nm.className = 'ol-name';
        nm.textContent = "\u7B2C ".concat(g.no, " \u7EC4 \xB7 ").concat(g.start_name, " \u2192 ").concat(g.end_name, " \xB7 ").concat(g.count, " \u5F20");
        li.appendChild(nm);
        // 每组右边一个名字框：填上按回车，这一组当场就改名
        var inp = document.createElement('input');
        inp.type = 'text';
        inp.className = 'ol-rename';
        inp.dataset.no = String(g.no);
        inp.placeholder = '这组叫什么名，回车就改';
        inp.title = '填名字后按回车 = 只改这一组；Tab 或 ↓ 跳下一组；全填完点「分组改名」一次改';
        inp.style.cssText = 'margin-left:auto;width:230px;padding:6px 10px;border:1px solid #d7dbe0;' + 'border-radius:8px;font-size:13px;background:#fff';
        if (j.can_rename === false) {
          inp.disabled = true;
          inp.placeholder = '有 PDF 的页，改名用不上';
          inp.style.background = '#f2f4f6';
          inp.style.color = '#8a9199';
        } else if (igDone[g.no]) {
          inp.value = g.start_name.replace(/\.[^.]+$/, '');
          inp.disabled = true;
          inp.style.background = '#f2f4f6';
          inp.style.color = '#8a9199';
        } else {
          inp.value = igNamed[g.no] || '';
        }
        li.appendChild(inp);
        ul.appendChild(li);
      });
    }
    var sum = $('#ig-sum');
    if (sum) sum.textContent = "".concat(j.total, " \u5F20 \u2192 ").concat(j.groups ? j.groups.length : 0, " \u7EC4");
    var card = $('#ig-result-card');
    if (card) card.hidden = !(j.groups && j.groups.length);
    var rb = $('#ig-rename');
    if (rb) {
      rb.disabled = !(j.groups && j.groups.length) || j.can_rename === false;
      rb.title = j.can_rename === false ? '这批里有 PDF 的页，PDF 改不了名' : '';
    }
    // 提示就摆在结果上面，别让人去翻下面那行运行记录
    var wb = $('#ig-warns');
    if (wb) {
      var ws = (j.warns || []).filter(Boolean);
      wb.textContent = ws.join('　');
      wb.hidden = !ws.length;
    }
    (j.warns || []).forEach(function (w) {
      return log(w, 'l-err');
    });
  }
  function igBody(extra) {
    // save 不传：默认不出清单文件，结果就在页面上
    return Object.assign({
      paths: igBoxPaths(),
      key: igKey
    }, extra || {});
  }
  on('#ig-add', 'click', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee49() {
    var r;
    return _regenerator().w(function (_context49) {
      while (1) switch (_context49.n) {
        case 0:
          _context49.n = 1;
          return dirPick({
            mode: 'files',
            ext: '.jpg,.jpeg,.png,.bmp,.tif,.tiff,.webp,.gif,.heic,.heif,.ico,.tga,.dds,.ppm,.pgm,.pcx,.pdf'
          });
        case 1:
          r = _context49.v;
          igAdd(r && r.paths);
        case 2:
          return _context49.a(2);
      }
    }, _callee49);
  })));
  on('#ig-adddir', 'click', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee50() {
    var r;
    return _regenerator().w(function (_context50) {
      while (1) switch (_context50.n) {
        case 0:
          _context50.n = 1;
          return dirPick({
            mode: 'folder'
          });
        case 1:
          r = _context50.v;
          igAdd(r && r.paths);
        case 2:
          return _context50.a(2);
      }
    }, _callee50);
  })));
  on('#ig-clear', 'click', function () {
    igPaths = [];
    igLast = null;
    igKey = '';
    igNamed = {};
    igDone = {};
    var box = $('#ig-paths');
    if (box) box.value = '';
    igPaint();
    var card = $('#ig-result-card');
    if (card) card.hidden = true;
    var rb = $('#ig-rename');
    if (rb) rb.disabled = true;
  });
  on('[data-run="imggroup"]', 'click', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee52() {
    return _regenerator().w(function (_context52) {
      while (1) switch (_context52.n) {
        case 0:
          igPaths = igBoxPaths();
          if (igPaths.length) {
            _context52.n = 1;
            break;
          }
          return _context52.a(2, log('先把整页图片或文件夹加进来', 'l-err'));
        case 1:
          // 每跑一轮给个新凭据：后面对名的就是这一轮的组
          igKey = 'k' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
          igNamed = {};
          igDone = {};
          _context52.n = 2;
          return run('分组', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee51() {
            var j;
            return _regenerator().w(function (_context51) {
              while (1) switch (_context51.n) {
                case 0:
                  _context51.n = 1;
                  return api('/api/imggroup', igBody());
                case 1:
                  j = _context51.v;
                  igShow(j);
                  toast('分组完成：' + j.groups.length + ' 组（' + j.total + ' 张）');
                  return _context51.a(2, j.log);
              }
            }, _callee51);
          })), {
            silent: true
          });
        case 2:
          return _context52.a(2);
      }
    }, _callee52);
  })));

  // 真的去改名；names 形如 {1:'合同', 3:'发票'}
  function igDoRename(_x15) {
    return _igDoRename.apply(this, arguments);
  }
  function _igDoRename() {
    _igDoRename = _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee110(names) {
      return _regenerator().w(function (_context111) {
        while (1) switch (_context111.n) {
          case 0:
            if (igKey) {
              _context111.n = 1;
              break;
            }
            return _context111.a(2, log('先点「开始分组」', 'l-err'));
          case 1:
            _context111.n = 2;
            return run('改名', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee109() {
              var j;
              return _regenerator().w(function (_context110) {
                while (1) switch (_context110.n) {
                  case 0:
                    _context110.n = 1;
                    return api('/api/imggroup', {
                      key: igKey,
                      rename: true,
                      names: names
                    });
                  case 1:
                    j = _context110.v;
                    Object.keys(names).forEach(function (k) {
                      igDone[k] = true;
                      igNamed[k] = names[k];
                    });
                    igShow(j);
                    toast('改名完成：' + j.renamed + ' 张' + (j.bad ? '（' + j.bad + ' 张没改成）' : ''));
                    return _context110.a(2, j.log);
                }
              }, _callee109);
            })), {
              silent: true
            });
          case 2:
            return _context111.a(2);
        }
      }, _callee110);
    }));
    return _igDoRename.apply(this, arguments);
  } // 单组：回车就改这一组
  function igRenameOne(no, el) {
    var v = (el.value || '').trim();
    if (!v) return log('这个框还没填名字', 'l-err');
    igDoRename(_defineProperty({}, no, v));
  }
  // Tab / ↓ 下一行，↑ 上一行，进去就全选，省一次 Ctrl+A
  function igJump(el, step) {
    var all = _toConsumableArray(document.querySelectorAll('#ig-result input.ol-rename')).filter(function (x) {
      return !x.disabled;
    });
    var t = all[all.indexOf(el) + step];
    if (t) {
      t.focus();
      t.select();
    }
  }
  on('#ig-result', 'keydown', function (e) {
    var el = e.target;
    if (!el || !el.classList || !el.classList.contains('ol-rename')) return;
    if (e.key === 'Enter') {
      e.preventDefault();
      igRenameOne(+el.dataset.no, el);
    } else if (e.key === 'Tab' || e.key === 'ArrowDown') {
      e.preventDefault();
      igJump(el, 1);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      igJump(el, -1);
    }
  });
  on('#ig-rename', 'click', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee53() {
    var names, n;
    return _regenerator().w(function (_context53) {
      while (1) switch (_context53.n) {
        case 0:
          if (igLast) {
            _context53.n = 1;
            break;
          }
          return _context53.a(2);
        case 1:
          names = {};
          document.querySelectorAll('#ig-result input.ol-rename').forEach(function (x) {
            var v = (x.value || '').trim();
            if (v && !x.disabled) names[x.dataset.no] = v;
          });
          n = Object.keys(names).length;
          if (n) {
            _context53.n = 2;
            break;
          }
          return _context53.a(2, log('先在每组后面填上名字', 'l-err'));
        case 2:
          _context53.n = 3;
          return igDoRename(names);
        case 3:
          return _context53.a(2);
      }
    }, _callee53);
  })));

  // 这页顶上写清"现在用的是哪家的识别"，出问题先看这行
  function ocEngine() {
    return _ocEngine.apply(this, arguments);
  }
  function _ocEngine() {
    _ocEngine = _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee111() {
      var el, j, o, runBtn, _t51;
      return _regenerator().w(function (_context112) {
        while (1) switch (_context112.p = _context112.n) {
          case 0:
            el = $('#oc-engine');
            if (el) {
              _context112.n = 1;
              break;
            }
            return _context112.a(2);
          case 1:
            _context112.p = 1;
            _context112.n = 2;
            return api('/api/caps');
          case 2:
            j = _context112.v;
            o = j && j.ocr || {};
            runBtn = document.querySelector('[data-run="ocr"]');
            if (o.supported) {
              _context112.n = 3;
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
            return _context112.a(2);
          case 3:
            el.textContent = trText('这台机器用的是') + ' ' + o.name + (o.note ? ' · ' + trText(o.note) : '');
            el.hidden = false;
            if (runBtn) {
              runBtn.disabled = false;
              runBtn.title = '';
            }
            _context112.n = 5;
            break;
          case 4:
            _context112.p = 4;
            _t51 = _context112.v;
            el.hidden = true;
          case 5:
            return _context112.a(2);
        }
      }, _callee111, null, [[1, 4]]);
    }));
    return _ocEngine.apply(this, arguments);
  }
  setTimeout(ocEngine, 500);

  /* ---------- 拆分 ---------- */

  on('[data-run="split"]', 'click', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee55() {
    var f, one, mode, pages, every, out;
    return _regenerator().w(function (_context55) {
      while (1) switch (_context55.n) {
        case 0:
          f = $('#sp-file') && $('#sp-file').value.trim() || '';
          if (f) {
            _context55.n = 1;
            break;
          }
          return _context55.a(2, log('先选一个 PDF', 'l-err'));
        case 1:
          one = f.split('\n')[0].trim();
          mode = ($('#sp-mode') || {}).value || 'auto';
          pages = $('#sp-pages') && $('#sp-pages').value.trim() || '';
          every = parseInt($('#sp-every') && $('#sp-every').value || '1', 10) || 1; // 拆到哪儿不在这页问了，跟「设置 → 导出文件夹」走；没设就放原文件旁边
          out = ST.out || '';
          _context55.n = 2;
          return run('拆分', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee54() {
            var pw, i, j, ans;
            return _regenerator().w(function (_context54) {
              while (1) switch (_context54.n) {
                case 0:
                  pw = '';
                  i = 0;
                case 1:
                  if (!(i < 3)) {
                    _context54.n = 8;
                    break;
                  }
                  _context54.n = 2;
                  return api('/api/pdfsplit', {
                    file: one,
                    mode: mode,
                    pages: pages,
                    every: every,
                    out: out,
                    password: pw
                  });
                case 2:
                  j = _context54.v;
                  if (j.need_password) {
                    _context54.n = 3;
                    break;
                  }
                  return _context54.a(2, j.log);
                case 3:
                  _context54.n = 4;
                  return askExtractPw(j);
                case 4:
                  ans = _context54.v;
                  if (!(ans === null)) {
                    _context54.n = 5;
                    break;
                  }
                  return _context54.a(2, '已经取消，PDF 没动');
                case 5:
                  if (!(ans === '')) {
                    _context54.n = 6;
                    break;
                  }
                  return _context54.a(2, '这个 PDF 不给密码拆不开');
                case 6:
                  pw = ans;
                case 7:
                  i++;
                  _context54.n = 1;
                  break;
                case 8:
                  return _context54.a(2, '密码试了三次都不对，先停下');
              }
            }, _callee54);
          })));
        case 2:
          return _context55.a(2);
      }
    }, _callee55);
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
  on('[data-run="wordsplit"]', 'click', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee57() {
    var all, mode, pages, marker, out, one;
    return _regenerator().w(function (_context57) {
      while (1) switch (_context57.n) {
        case 0:
          all = (($('#ws-file') || {}).value || '').trim().split('\n').map(function (x) {
            return x.trim();
          }).filter(Boolean);
          if (all.length) {
            _context57.n = 1;
            break;
          }
          return _context57.a(2, log('先选一个 Word 文档', 'l-err'));
        case 1:
          mode = ($('#ws-mode') || {}).value || 'auto';
          pages = (($('#ws-pages') || {}).value || '').trim();
          marker = (($('#ws-marker') || {}).value || '').trim();
          if (!(mode === 'marker' && !marker)) {
            _context57.n = 2;
            break;
          }
          return _context57.a(2, log('按标记拆要填那行字，比如 拆分', 'l-err'));
        case 2:
          out = ST.out || ''; // 拆到哪跟设置走，没设就放原文件旁边
          one = all.length === 1;
          _context57.n = 3;
          return run('拆分 Word', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee56() {
            var logs, _iterator5, _step5, f, dir, stem, tag, j, _t18, _t19;
            return _regenerator().w(function (_context56) {
              while (1) switch (_context56.p = _context56.n) {
                case 0:
                  logs = [];
                  _iterator5 = _createForOfIteratorHelper(all);
                  _context56.p = 1;
                  _iterator5.s();
                case 2:
                  if ((_step5 = _iterator5.n()).done) {
                    _context56.n = 7;
                    break;
                  }
                  f = _step5.value;
                  // 多份一起拆时各自建一个子文件夹。不然两份都叫「xxx_01.docx」时，
                  // 后拆的会把先拆的顶掉，看着就像「两份只拆出三份」。
                  dir = out;
                  if (dir && !one) {
                    stem = (f.split(/[\\/]/).pop() || 'split').replace(/\.docx$/i, '');
                    dir = dir.replace(/[\\/]+$/, '') + '/' + stem + '_拆分';
                  }
                  tag = all.length > 1 ? '【' + f.split(/[\\/]/).pop() + '】\n' : '';
                  _context56.p = 3;
                  _context56.n = 4;
                  return api('/api/wordsplit', {
                    file: f,
                    mode: mode,
                    pages: pages,
                    marker: marker,
                    out: dir
                  });
                case 4:
                  j = _context56.v;
                  logs.push(tag + j.log);
                  _context56.n = 6;
                  break;
                case 5:
                  _context56.p = 5;
                  _t18 = _context56.v;
                  // 一份失败不该把后面几份一起带停：记下原因，接着拆下一个
                  logs.push(tag + '[错误] 这一份没拆成：' + (_t18.message || _t18));
                case 6:
                  _context56.n = 2;
                  break;
                case 7:
                  _context56.n = 9;
                  break;
                case 8:
                  _context56.p = 8;
                  _t19 = _context56.v;
                  _iterator5.e(_t19);
                case 9:
                  _context56.p = 9;
                  _iterator5.f();
                  return _context56.f(9);
                case 10:
                  return _context56.a(2, logs.join('\n'));
              }
            }, _callee56, null, [[3, 5], [1, 8, 9, 10]]);
          })));
        case 3:
          return _context57.a(2);
      }
    }, _callee57);
  })));
  on('[data-run="xlssplit"]', 'click', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee59() {
    var f, mode, colVal, every, header, out;
    return _regenerator().w(function (_context59) {
      while (1) switch (_context59.n) {
        case 0:
          f = (($('#xs-file') || {}).value || '').trim().split('\n')[0].trim();
          if (f) {
            _context59.n = 1;
            break;
          }
          return _context59.a(2, log('先选一个 Excel 文件', 'l-err'));
        case 1:
          mode = ($('#xs-mode') || {}).value || 'col';
          colVal = (($('#xs-col') || {}).value || 'A').trim() || 'A';
          every = parseInt(($('#xs-every') || {}).value || '50', 10) || 50;
          header = parseInt(($('#xs-header') || {}).value || '1', 10);
          out = ST.out || '';
          _context59.n = 2;
          return run('拆分表格', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee58() {
            var j;
            return _regenerator().w(function (_context58) {
              while (1) switch (_context58.n) {
                case 0:
                  _context58.n = 1;
                  return api('/api/xlssplit', {
                    file: f,
                    mode: mode,
                    col: colVal,
                    every: every,
                    header: header,
                    out: out
                  });
                case 1:
                  j = _context58.v;
                  return _context58.a(2, j.log);
              }
            }, _callee58);
          })));
        case 2:
          return _context59.a(2);
      }
    }, _callee59);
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
  on('#tp-add', 'click', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee60() {
    var j, _t20;
    return _regenerator().w(function (_context60) {
      while (1) switch (_context60.p = _context60.n) {
        case 0:
          _context60.p = 0;
          _context60.n = 1;
          return dirPick({
            mode: 'files',
            ext: OFFICE_EXT
          });
        case 1:
          j = _context60.v;
          (j.paths || []).forEach(function (p) {
            if (!tpPaths.includes(p)) tpPaths.push(p);
          });
          renderTp();
          _context60.n = 3;
          break;
        case 2:
          _context60.p = 2;
          _t20 = _context60.v;
          log(_t20.message, 'l-err');
        case 3:
          return _context60.a(2);
      }
    }, _callee60, null, [[0, 2]]);
  })));
  on('#tp-clear', 'click', function () {
    tpPaths.length = 0;
    renderTp();
  });
  on('[data-run="topdf"]', 'click', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee62() {
    return _regenerator().w(function (_context62) {
      while (1) switch (_context62.n) {
        case 0:
          if (tpPaths.length) {
            _context62.n = 1;
            break;
          }
          return _context62.a(2, log('先把要转的文件加进来', 'l-err'));
        case 1:
          _context62.n = 2;
          return run('转 PDF', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee61() {
            return _regenerator().w(function (_context61) {
              while (1) switch (_context61.n) {
                case 0:
                  _context61.n = 1;
                  return api('/api/topdf', {
                    paths: tpPaths
                  });
                case 1:
                  return _context61.a(2, _context61.v.log);
              }
            }, _callee61);
          })));
        case 2:
          return _context62.a(2);
      }
    }, _callee62);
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
      el.textContent = trText('源文件填 Word 就填进 Excel，填 Excel 就填进 Word 表格——方向看文件本身，不用选。');
    } else if (flRev()) {
      el.textContent = '方向：Excel → Word 表格（源文件是 Excel，拿着它的数据去填 Word 里的表）。';
    } else {
      el.textContent = '方向：Word → Excel（源文件是 Word，把它的表格内容填进 Excel 模板）。';
    }
  }
  on('[data-run="fill"]', 'click', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee64() {
    var f;
    return _regenerator().w(function (_context64) {
      while (1) switch (_context64.n) {
        case 0:
          f = $('#fl-file') && $('#fl-file').value.trim() || '';
          if (f) {
            _context64.n = 1;
            break;
          }
          return _context64.a(2, log('先选源文件', 'l-err'));
        case 1:
          _context64.n = 2;
          return run('表格互填', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee63() {
            return _regenerator().w(function (_context63) {
              while (1) switch (_context63.n) {
                case 0:
                  _context63.n = 1;
                  return api('/api/fill', {
                    file: f.split('\n')[0].trim(),
                    into: $('#fl-into') && $('#fl-into').value.trim() || '',
                    map: $('#fl-map') && $('#fl-map').value.trim() || '',
                    // 输出位置不在这页问：不传 out，后端按老规则放源文件旁边
                    x2w: flRev()
                  });
                case 1:
                  return _context63.a(2, _context63.v.log);
              }
            }, _callee63);
          })));
        case 2:
          return _context64.a(2);
      }
    }, _callee64);
  })));
  on('[data-run="backfill"]', 'click', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee66() {
    var f;
    return _regenerator().w(function (_context66) {
      while (1) switch (_context66.n) {
        case 0:
          f = $('#bf-file') && $('#bf-file').value.trim() || '';
          if (f) {
            _context66.n = 1;
            break;
          }
          return _context66.a(2, log('先选要回填的文档', 'l-err'));
        case 1:
          _context66.n = 2;
          return run('表格回填', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee65() {
            return _regenerator().w(function (_context65) {
              while (1) switch (_context65.n) {
                case 0:
                  _context65.n = 1;
                  return api('/api/backfill', {
                    file: f.split('\n')[0].trim()
                    // 同上，输出位置跟设置/原规则走
                  });
                case 1:
                  return _context65.a(2, _context65.v.log);
              }
            }, _callee65);
          })));
        case 2:
          return _context66.a(2);
      }
    }, _callee66);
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
      var _d2 = document.createElement('div');
      _d2.className = 'cmp-empty';
      _d2.textContent = '模板里还没读到表头行';
      cmpExcel.appendChild(_d2);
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
    _cmpLoad = _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee112() {
      var f, into, rev, lb, j, t, lt, rt, manual, _t52;
      return _regenerator().w(function (_context113) {
        while (1) switch (_context113.p = _context113.n) {
          case 0:
            if (cmpBox) {
              _context113.n = 1;
              break;
            }
            return _context113.a(2);
          case 1:
            f = $('#fl-file') && $('#fl-file').value.trim().split('\n')[0].trim() || '';
            into = $('#fl-into') && $('#fl-into').value.trim() || '';
            rev = flRev();
            cmpRev = rev;
            lb = $('#fl-into-label');
            if (lb) lb.textContent = rev ? '对照用的 Word（选了才能预览列名）' : '填进哪个 Excel 模板';
            if (!(!f || !into)) {
              _context113.n = 2;
              break;
            }
            cmpBox.hidden = true;
            return _context113.a(2);
          case 2:
            _context113.p = 2;
            _context113.n = 3;
            return api('/api/fill/cols', rev ? {
              file: into,
              into: f
            } : {
              file: f,
              into: into
            });
          case 3:
            j = _context113.v;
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
            _context113.n = 5;
            break;
          case 4:
            _context113.p = 4;
            _t52 = _context113.v;
            cmpBox.hidden = true;
          case 5:
            return _context113.a(2);
        }
      }, _callee112, null, [[2, 4]]);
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
  on('#fl-cmp-copy', 'click', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee67() {
    var text, t, _t21;
    return _regenerator().w(function (_context67) {
      while (1) switch (_context67.p = _context67.n) {
        case 0:
          text = cmpMapText();
          if (text) {
            _context67.n = 1;
            break;
          }
          return _context67.a(2);
        case 1:
          _context67.p = 1;
          _context67.n = 2;
          return navigator.clipboard.writeText(text);
        case 2:
          log("\u5BF9\u5E94\u5173\u7CFB\u5DF2\u590D\u5236\uFF1A".concat(text), 'l-ok');
          if (cmpCopy) {
            cmpCopy.textContent = '已复制';
            setTimeout(function () {
              cmpCopy.textContent = '复制对应关系';
            }, 1500);
          }
          _context67.n = 4;
          break;
        case 3:
          _context67.p = 3;
          _t21 = _context67.v;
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
          return _context67.a(2);
      }
    }, _callee67, null, [[1, 3]]);
  })));

  /* ---------- 文本编码 ---------- */

  var txPaths = [];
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
    _txProbe = _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee113() {
      var todo, j, _t53;
      return _regenerator().w(function (_context114) {
        while (1) switch (_context114.p = _context114.n) {
          case 0:
            todo = txPaths.filter(function (p) {
              return !txInfo.has(p);
            });
            if (todo.length) {
              _context114.n = 1;
              break;
            }
            renderTx();
            return _context114.a(2);
          case 1:
            todo.forEach(function (p) {
              return txInfo.set(p, {
                pending: true
              });
            });
            renderTx();
            _context114.p = 2;
            _context114.n = 3;
            return api('/api/enc/detect', {
              paths: todo
            });
          case 3:
            j = _context114.v;
            (j.files || []).forEach(function (f) {
              return txInfo.set(f.path, f);
            });
            _context114.n = 5;
            break;
          case 4:
            _context114.p = 4;
            _t53 = _context114.v;
            todo.forEach(function (p) {
              return txInfo.delete(p);
            });
            log('看不清编码：' + _t53.message, 'l-err');
          case 5:
            renderTx();
          case 6:
            return _context114.a(2);
        }
      }, _callee113, null, [[2, 4]]);
    }));
    return _txProbe.apply(this, arguments);
  }
  on('#tx-add', 'click', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee68() {
    var j, _t22;
    return _regenerator().w(function (_context68) {
      while (1) switch (_context68.p = _context68.n) {
        case 0:
          _context68.p = 0;
          _context68.n = 1;
          return dirPick({
            mode: 'files',
            ext: 'txt,csv,tsv,log,md,json,xml,yml,yaml,ini,conf,srt,ass,vtt,html,sql'
          });
        case 1:
          j = _context68.v;
          (j.paths || []).forEach(function (p) {
            if (!txPaths.includes(p)) txPaths.push(p);
          });
          _context68.n = 2;
          return txProbe();
        case 2:
          _context68.n = 4;
          break;
        case 3:
          _context68.p = 3;
          _t22 = _context68.v;
          log(_t22.message, 'l-err');
        case 4:
          return _context68.a(2);
      }
    }, _callee68, null, [[0, 3]]);
  })));
  on('#tx-clear', 'click', function () {
    txPaths.length = 0;
    txInfo.clear();
    renderTx();
  });

  // 编码在拖进来的时候就报了（txProbe），这个按钮只干一件事：按选定的编码写回文件
  on('[data-run="text"]', 'click', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee70() {
    return _regenerator().w(function (_context70) {
      while (1) switch (_context70.n) {
        case 0:
          if (txPaths.length) {
            _context70.n = 1;
            break;
          }
          return _context70.a(2, log('先把文本文件加进来', 'l-err'));
        case 1:
          _context70.n = 2;
          return run('写回文件', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee69() {
            return _regenerator().w(function (_context69) {
              while (1) switch (_context69.n) {
                case 0:
                  _context69.n = 1;
                  return api('/api/enc', {
                    paths: txPaths,
                    convert: true,
                    to: 'auto',
                    // 转成什么由程序判断，不问用户
                    newline: 'keep' // 原来 CRLF 的还 CRLF，不擅自改
                  });
                case 1:
                  return _context69.a(2, _context69.v.log);
              }
            }, _callee69);
          })));
        case 2:
          txInfo.clear(); // 写回后编码变了，重新报一遍
          txProbe();
        case 3:
          return _context70.a(2);
      }
    }, _callee70);
  })));

  /* ---------- 打包 ---------- */

  on('[data-run="zipmake"]', 'click', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee72() {
    var raw, paths, pw, on, fmt;
    return _regenerator().w(function (_context72) {
      while (1) switch (_context72.n) {
        case 0:
          raw = $('#zip-paths') && $('#zip-paths').value.trim() || '';
          if (raw) {
            _context72.n = 1;
            break;
          }
          return _context72.a(2, log('先选要打包的东西', 'l-err'));
        case 1:
          paths = raw.split('\n').map(function (s) {
            return s.trim();
          }).filter(Boolean);
          pw = $('#zip-pw') && $('#zip-pw').value || '';
          on = $('#zip-fmt .seg-btn.is-on');
          fmt = on && on.dataset.fmt || 'zip';
          _context72.n = 2;
          return run('打包', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee71() {
            var j, zp;
            return _regenerator().w(function (_context71) {
              while (1) switch (_context71.n) {
                case 0:
                  _context71.n = 1;
                  return api('/api/zipmake', {
                    paths: paths,
                    password: pw,
                    fmt: fmt
                  });
                case 1:
                  j = _context71.v;
                  // 打包成功后立即抹掉密码，不在输入框里留着；失败则保留以便改了重试
                  zp = $('#zip-pw');
                  if (zp) zp.value = '';
                  return _context71.a(2, j.log);
              }
            }, _callee71);
          })));
        case 2:
          return _context72.a(2);
      }
    }, _callee72);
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
    btn.addEventListener('click', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee74() {
      var what, label, out, text, box, pre, hold;
      return _regenerator().w(function (_context74) {
        while (1) switch (_context74.n) {
          case 0:
            what = btn.dataset.sys;
            label = btn.textContent.trim(); // 自检结果页面上本来就有，不再弹窗
            _context74.n = 1;
            return run(label, /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee73() {
              return _regenerator().w(function (_context73) {
                while (1) switch (_context73.n) {
                  case 0:
                    _context73.n = 1;
                    return api('/api/sysinfo', {
                      what: what,
                      path: $('#sy-path') && $('#sy-path').value.trim() || ''
                    });
                  case 1:
                    return _context73.a(2, _context73.v.log);
                }
              }, _callee73);
            })), {
              silent: true
            });
          case 1:
            out = _context74.v;
            if (out) {
              _context74.n = 2;
              break;
            }
            return _context74.a(2);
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
            return _context74.a(2);
        }
      }, _callee74);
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
    _pollConsole = _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee114() {
      var j, _t54;
      return _regenerator().w(function (_context115) {
        while (1) switch (_context115.p = _context115.n) {
          case 0:
            _context115.p = 0;
            _context115.n = 1;
            return api('/api/console/poll', {
              since: conSeq
            });
          case 1:
            j = _context115.v;
            if (j.text) {
              conSeq = j.seq;
              conAppend(j.text);
            } else if (j.seq > conSeq) conSeq = j.seq;
            setConState(!!j.running);
            _context115.n = 3;
            break;
          case 2:
            _context115.p = 2;
            _t54 = _context115.v;
          case 3:
            return _context115.a(2);
        }
      }, _callee114, null, [[0, 2]]);
    }));
    return _pollConsole.apply(this, arguments);
  }
  setInterval(pollConsole, 600);
  pollConsole();
  on('#con-cmd', 'keydown', /*#__PURE__*/function () {
    var _ref83 = _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee75(e) {
      var v, _t23;
      return _regenerator().w(function (_context75) {
        while (1) switch (_context75.p = _context75.n) {
          case 0:
            if (!(e.key !== 'Enter')) {
              _context75.n = 1;
              break;
            }
            return _context75.a(2);
          case 1:
            v = e.target.value.trim();
            if (v) {
              _context75.n = 2;
              break;
            }
            return _context75.a(2);
          case 2:
            e.target.value = '';
            _context75.p = 3;
            _context75.n = 4;
            return api('/api/console/run', {
              cmd: v
            });
          case 4:
            _context75.n = 6;
            break;
          case 5:
            _context75.p = 5;
            _t23 = _context75.v;
            log(_t23.message, 'l-err');
          case 6:
            return _context75.a(2);
        }
      }, _callee75, null, [[3, 5]]);
    }));
    return function (_x16) {
      return _ref83.apply(this, arguments);
    };
  }());
  on('#con-clear', 'click', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee76() {
    var box, _t24;
    return _regenerator().w(function (_context76) {
      while (1) switch (_context76.p = _context76.n) {
        case 0:
          _context76.p = 0;
          _context76.n = 1;
          return api('/api/console/clear', {});
        case 1:
          box = $('#con-out');
          if (box) box.innerHTML = '';
          conSeq = 0;
          _context76.n = 3;
          break;
        case 2:
          _context76.p = 2;
          _t24 = _context76.v;
          log(_t24.message, 'l-err');
        case 3:
          return _context76.a(2);
      }
    }, _callee76, null, [[0, 2]]);
  })));
  on('#con-help', 'click', function () {
    conAppend('\n常用：\n' + '  scan "E:\\备份"                     看这个文件夹被什么占着\n' + '  imgconv "D:\\照片" --to png         整夹转格式\n' + '  word merge --kind pdf --files a.pdf b.pdf\n' + '  vault new 柜子.fvault "D:\\资料" --password 你的密码\n' + '  mkdir seq --parent "D:\\项目" --count 12\n' + '  doctor                              在本机把所有功能真跑一遍\n');
  });

  /* ---------- 拖到 exe 图标上进来的东西 ---------- */
  // 窗口里拖放拿不到磁盘路径（浏览器的规矩），但拖到图标上可以——
  // 启动器把路径写进 drop.txt，这里取回来，按当前页就位。

  var dropSeq = 0;
  var dropBaseline = false; // 页面重载后先对齐后端已有序号，不重放历史拖入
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
  var DOC_RE = new RegExp('\\.(' + [DOC_EXT, SHEET_EXT, PPT_EXT, 'pdf'].join(',').replace(/,/g, '|') + ')$', 'i');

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
    doc: OFFICE_EXT.split(',').concat(['pdf']),
    // 纯文本走「文本编码」，塞进合并页它也吃不下去
    text: ['txt', 'md', 'log', 'ini', 'json', 'xml', 'yml', 'yaml', 'html', 'htm', 'srt', 'ass', 'tsv'],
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
  function openVaultFlow(_x17) {
    return _openVaultFlow.apply(this, arguments);
  }
  function _openVaultFlow() {
    _openVaultFlow = _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee115(box) {
      var name, wrong, i, pw, rec, j, _t55;
      return _regenerator().w(function (_context116) {
        while (1) switch (_context116.p = _context116.n) {
          case 0:
            if (!document.querySelector('.ask-mask')) {
              _context116.n = 1;
              break;
            }
            return _context116.a(2, '');
          case 1:
            name = box.split(/[\\/]/).pop();
            wrong = false;
            i = 0;
          case 2:
            if (!(i < 3)) {
              _context116.n = 10;
              break;
            }
            _context116.n = 3;
            return askPassword([name], wrong, '输入柜子密码', {
              noEmpty: true
            });
          case 3:
            pw = _context116.v;
            if (!(pw === null)) {
              _context116.n = 4;
              break;
            }
            return _context116.a(2, '已经取消，柜子没动');
          case 4:
            if (pw) {
              _context116.n = 5;
              break;
            }
            log('柜子必须有密码才能开', 'l-err');
            return _context116.a(2, '');
          case 5:
            _context116.p = 5;
            rec = looksRecoveryCode(pw) ? pw : null;
            _context116.n = 6;
            return api('/api/vault/open', {
              container: box,
              password: rec ? '' : pw,
              recovery: rec
            });
          case 6:
            j = _context116.v;
            return _context116.a(2, j.log);
          case 7:
            _context116.p = 7;
            _t55 = _context116.v;
            if (!/密码|口令|password|校验|MAC/i.test(_t55.message || '')) {
              _context116.n = 8;
              break;
            }
            wrong = true;
            return _context116.a(3, 9);
          case 8:
            throw _t55;
          case 9:
            i++;
            _context116.n = 2;
            break;
          case 10:
            return _context116.a(2, '密码试了三次都不对');
        }
      }, _callee115, null, [[5, 7]]);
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
    // 这一页现在是个统一入口：图片、PDF、Word、表格、PPT、文本、音视频都收下，
    // 具体能转成什么由下面的 anyTargets 现算，别在门口就把文档挡回去
    convert: {
      re: /\.(jpe?g|png|bmp|gif|tiff?|webp|heic|avif|pdf|docx?|xlsx?|xlsm|pptx?|txt|md|log|mp3|wav|flac|ogg|oga|aiff?|aifc|au|w64|caf|voc|m4a|aac|wma|opus|mp4|mkv|mov|avi|wmv|flv|webm|m4v|ts|rmvb)$/i,
      name: '能转的文件'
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
    // 图片分组 / 装订检测：文件夹原样收下，后端自己会展开
    if (page === 'imggroup' || page === 'bind') {
      var box = page === 'imggroup' ? $('#ig-paths') : $('#bind-paths');
      var list = entries.map(function (e) {
        return e.path;
      }).filter(Boolean);
      if (box) {
        var had = (box.value || '').split('\n').map(function (x) {
          return x.trim();
        }).filter(Boolean);
        list.forEach(function (p) {
          if (had.indexOf(p) < 0) had.push(p);
        });
        box.value = had.join('\n');
        box.dispatchEvent(new Event('input', {
          bubbles: true
        }));
      }
      if (page === 'imggroup') igAdd(list);
      return;
    }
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
      var _box = paths.find(function (p) {
        return /\.fvault$/i.test(p);
      });
      if (_box) {
        if ($('#vo-box')) $('#vo-box').value = _box;
        $$('.seg-btn').forEach(function (b) {
          return b.classList.toggle('is-on', b.dataset.vtab === 'open');
        });
        if ($('#v-lock')) $('#v-lock').hidden = true;
        if ($('#v-open')) $('#v-open').hidden = false;
        // 拖柜子进来就是要开它，别让用户再点一次按钮；
        // 走 run() 才有人负责结果：成功弹「取出到哪」，失败弹「为什么没打开」
        setTimeout(function () {
          if (typeof openVaultFlow === 'function') run('解锁', function () {
            return openVaultFlow(_box);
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
        var _ub = $('[data-atab="unzip"]');
        if (_ub) _ub.click();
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
      // 音乐 / 视频、图片、纯文本、文档都在这一页。
      // 停在「统一转换」时就老老实实收在这一格，不再自作主张换标签
      // （以前拖文档进来被切到音视频那一格，看着就像没拖进去）。
      var kindsAll = paths.map(function (p) {
        return kindOf(p);
      });
      var isAV = kindsAll.every(function (k) {
        return k === 'aud' || k === 'vid';
      });
      var putAny = function putAny(list) {
        var added = 0;
        list.forEach(function (p) {
          if (!anyPaths.includes(p)) {
            anyPaths.push(p);
            added++;
          }
        });
        renderAny();
        return added;
      };
      if (g_ctab === 'any') {
        var can = [],
          cant = [];
        paths.forEach(function (p) {
          (anyKindOf(p) ? can : cant).push(p);
        });
        var added = putAny(can);
        if (added) log("\u52A0\u8FDB\u6765 ".concat(added, " \u4E2A\uFF0C\u4E0B\u9762\u6311\u8981\u8F6C\u6210\u7684\u683C\u5F0F"), 'l-ok');
        if (cant.length) {
          var _nm = cant.slice(0, 3).map(function (p) {
            return p.split(/[\\/]/).pop();
          }).join('、');
          log("".concat(_nm).concat(cant.length > 3 ? ' 等' : '', "\u7EDF\u4E00\u8F6C\u6362\u8FD9\u8FB9\u5904\u7406\u4E0D\u4E86\uFF08\u6362\u683C\u5F0F\u7684\u97F3\u4E50\u3001\u89C6\u9891\u53BB\u300C\u97F3\u4E50 / \u89C6\u9891\u300D\u90A3\u683C\uFF1B\u538B\u7F29\u5305\u53BB\u89E3\u538B\uFF09\uFF0C\u6CA1\u653E\u8FDB\u6765"), 'l-err');
        }
      } else if (kindsAll.every(function (k) {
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
      } else if (isAV) {
        g_ctab = 'audio';
        switchSub('#p-convert', 'audio', 'cv-audio');
        paths.forEach(function (p) {
          if (!cvPaths.includes(p)) cvPaths.push(p);
        });
        renderCv();
      } else {
        // 文档类：直接进统一转换，顺手把这一格切过来
        g_ctab = 'any';
        switchSub('#p-convert', 'any', 'cv-any');
        var _can = paths.filter(function (p) {
          return anyKindOf(p);
        });
        var _added = putAny(_can);
        var _cant = paths.filter(function (p) {
          return !anyKindOf(p);
        });
        if (_added) log("\u52A0\u8FDB\u6765 ".concat(_added, " \u4E2A \u2192 \u300C\u7EDF\u4E00\u8F6C\u6362\u300D\uFF0C\u4E0B\u9762\u6311\u8981\u8F6C\u6210\u7684\u683C\u5F0F"), 'l-ok');
        if (_cant.length) log("\u6709 ".concat(_cant.length, " \u4E2A\u8BA4\u4E0D\u51FA\u80FD\u8F6C\u6210\u4EC0\u4E48\uFF0C\u6CA1\u653E\u8FDB\u6765"), 'l-err');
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
      if (a && !a.value.trim() && _files[0]) {
        a.value = _files[0];
        a.dispatchEvent(new Event('input', {
          bubbles: true
        }));
      }
      if (b && !b.value.trim()) {
        var used = a ? a.value.trim() : '';
        var _rest = _files.filter(function (q) {
          return q !== used;
        });
        if (_rest[0]) {
          b.value = _rest[0];
          b.dispatchEvent(new Event('input', {
            bubbles: true
          }));
        }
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
        var _t25 = $('[data-stab="excel"]');
        if (_t25) _t25.click();
        log('拖进来 1 个 Excel，切到「Excel」页', 'l-ok');
      } else if ($('#sp-file')) {
        $('#sp-file').value = one;
        var _t26 = $('[data-stab="pdf"]');
        if (_t26) _t26.click();
      }
    } else if (page === 'fill') {
      // 回填子页：一次只进一个文档
      var bfBox = $('#s-backfill');
      if (bfBox && bfBox.classList.contains('is-on')) {
        var bf = $('#bf-file');
        if (bf) {
          bf.value = paths[0];
          bf.dispatchEvent(new Event('input', {
            bubbles: true
          }));
        }
        if (paths.length > 1) log('回填一次只处理一个文档，其余未放入', 'l-err');
        return;
      }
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
    } else if (page === 'delete') {
      // 文档进下块（一次一个）；文件夹和其它文件进右上角中转站，确认后进回收站
      var _DOC_RE = /\.(docx|xlsx|xls|csv)$/i;
      var _dirs = (entries || []).filter(function (e) {
        return e.isdir;
      }).map(function (e) {
        return e.path;
      });
      var _docs = paths.filter(function (p) {
        return _DOC_RE.test(p);
      });
      var _others = paths.filter(function (p) {
        return !_DOC_RE.test(p);
      });
      var _at = dropPoint(item);
      var toDoc = null;
      if (_at) {
        var docCard = $('#dl-file') ? $('#dl-file').closest('.card') : null;
        if (docCard && inBox(docCard, _at, 12)) toDoc = true;
      }
      if (toDoc === null) {
        toDoc = _docs.length > 0 && _dirs.length === 0 && _others.length === 0;
      }
      if (toDoc) {
        var _one = _docs[0] || paths[0];
        if ($('#dl-file')) {
          $('#dl-file').value = _one;
          $('#dl-file').dispatchEvent(new Event('change', {
            bubbles: true
          }));
        }
        if (_docs.length > 1) log("\u6587\u6863\u4E00\u6B21\u53EA\u5904\u7406\u4E00\u4E2A\uFF0C\u5DF2\u53D6 ".concat(_one.split(/[\\/]/).pop(), "\uFF0C\u5176\u4F59 ").concat(_docs.length - 1, " \u4E2A\u672A\u653E\u5165"), 'l-err');
      } else {
        [].concat(_toConsumableArray(_dirs), _toConsumableArray(_others)).forEach(function (p) {
          if (!trashBag.some(function (x) {
            return x.path === p;
          })) trashBag.push({
            path: p,
            isdir: _dirs.includes(p)
          });
        });
        refreshTrashPreview();
        log('已放入中转站，确认后再删', 'l-ok');
      }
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

  // 落点在「回收」按钮或抽屉内都算拖向中转站
  function trashTargetHit(pt) {
    return inBox($('#btn-trash'), pt, 10) || inBox($('#drawer-trash'), pt, 4);
  }
  // 拖到中转站区域时，按钮和抽屉一圈发红，提示松手会进中转站
  function markTrash(pt) {
    var on = trashTargetHit(pt);
    var drawer = $('#drawer-trash'),
      btn = $('#btn-trash');
    if (drawer) drawer.classList.toggle('is-drop', on);
    if (btn) btn.classList.toggle('is-drop', on);
  }
  /* 文件一进窗口，回收站图标就红边呼吸，告诉人"这里能拖"，
     不用先点开抽屉才发现能拖。离开窗口或松手就收回。 */
  var dragDepth = 0;
  function dragHasFiles(e) {
    var t = e && e.dataTransfer;
    if (!t || !t.types) return false;
    return Array.prototype.indexOf.call(t.types, 'Files') >= 0;
  }
  function hintTrash(on) {
    var btn = $('#btn-trash');
    if (btn) btn.classList.toggle('is-hint', !!on);
  }
  document.addEventListener('dragenter', function (e) {
    if (!dragHasFiles(e)) return;
    dragDepth++;
    hintTrash(true);
  }, true);
  document.addEventListener('dragover', function (e) {
    if (!dragHasFiles(e)) return;
    hintTrash(true);
  }, true);
  document.addEventListener('dragleave', function (e) {
    if (!dragHasFiles(e)) return;
    dragDepth = Math.max(0, dragDepth - 1);
    if (!dragDepth) hintTrash(false);
  }, true);
  window.addEventListener('drop', function () {
    dragDepth = 0;
    hintTrash(false);
  }, true);
  window.addEventListener('dragend', function () {
    dragDepth = 0;
    hintTrash(false);
  }, true);
  function clearTrashDrop() {
    var drawer = $('#drawer-trash'),
      btn = $('#btn-trash');
    if (drawer) drawer.classList.remove('is-drop');
    if (btn) btn.classList.remove('is-drop');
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
    // 松手在「回收」按钮或抽屉内：全部进中转站，不走页面分流
    var pt0 = dropPoint(item);
    if (pt0 && trashTargetHit(pt0)) {
      entries.forEach(function (e) {
        if (!trashBag.some(function (x) {
          return x.path === e.path;
        })) trashBag.push({
          path: e.path,
          isdir: !!e.isdir
        });
      });
      refreshTrashPreview();
      log('已放入中转站，确认后再删', 'l-ok');
      return;
    }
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
    // 这几页本来就吃文件夹：图片分组、装订检测、扫描、批量改名
    var CUR_OK = ['merge', 'vault', 'unzip', 'rename', 'convert', 'topdf', 'ocr', 'split', 'fill', 'mkdir', 'scan', 'compare', 'delete', 'imggroup', 'bind'];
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
      delete: 'batch',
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
    _pollDrop = _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee116() {
      var j, _t56;
      return _regenerator().w(function (_context117) {
        while (1) switch (_context117.p = _context117.n) {
          case 0:
            _context117.p = 0;
            _context117.n = 1;
            return api('/api/drop/poll');
          case 1:
            j = _context117.v;
            if (dropBaseline) {
              _context117.n = 2;
              break;
            }
            dropSeq = j.seq || 0;
            dropBaseline = true;
            return _context117.a(2);
          case 2:
            (j.items || []).forEach(function (it) {
              if (it.seq > dropSeq) {
                dropSeq = it.seq;
                handleDrop(it);
              }
            });
            _context117.n = 4;
            break;
          case 3:
            _context117.p = 3;
            _t56 = _context117.v;
          case 4:
            return _context117.a(2);
        }
      }, _callee116, null, [[0, 3]]);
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
        } catch (_unused4) {
          return;
        }
      }
      if (!d) return;
      if (d.type === 'ask-quit') {
        showQuit(true);
        return;
      }
      if (d.type === 'drag-enter') {
        showVeil(true);
        return;
      }
      if (d.type === 'drag-over') {
        var pt = dropPoint(d);
        markSheetRow(pt);
        markTrash(pt);
        return;
      }
      if (d.type === 'drag-leave') {
        showVeil(false);
        var b = $('#rn-xls');
        if (b) b.classList.remove('drop-here');
        clearTrashDrop();
        return;
      }
      if (d.type === 'drop' && d.entries && d.entries.length) {
        showVeil(false);
        clearTrashDrop();
        handleDrop(d);
      }
    });
  }

  /* ---------- 关窗口时的确认（只有窗口本体在场才可能触发） ----------
     点右上角的叉不再弹 Windows 那种原生小窗，改成这里这张卡，
     跟工具里其它弹窗一个长相。纯浏览器里没有这一层：浏览器不让拦叉。 */
  var hasHost = !!(window.chrome && window.chrome.webview && typeof window.chrome.webview.postMessage === 'function');
  function showQuit(on) {
    var m = $('#quit-mask');
    if (!m) return;
    m.classList.toggle('is-on', !!on);
    if (on) {
      var b = $('#quit-ok');
      if (b) b.focus();
    }
  }
  function hostSay(cmd) {
    try {
      window.chrome.webview.postMessage(cmd);
    } catch (e) {}
  }
  on('#quit-x', 'click', function () {
    return showQuit(false);
  });
  on('#quit-tray', 'click', function () {
    showQuit(false);
    hostSay('tray');
  });
  // 页面一就绪就把当前设置推给窗口本体，免得改过勾选后重启又用默认
  on('#quit-ok', 'click', function () {
    showQuit(false);
    hostSay('quit');
  });
  if (hasHost) {
    hostSay('ready'); // 告诉窗口本体：页面在了，叉可以交给我
    hostSay(ST.bubble === false ? 'bubble:0' : 'bubble:1');
    // 系统标题条去掉了，拖窗口靠两片空地：
    //   ① 左上角 FileToolbox 那块牌子  ② 右边标题行、回收站和后台按钮上方那条空白
    var noDrag = 'button, a, input, select, textarea, label, .ver-btn, .iconbtn, .pill';
    function asGrip(el, skipClosest) {
      if (!el) return;
      el.style.cursor = 'default';
      el.addEventListener('mousedown', function (e) {
        if (e.button !== 0) return;
        if (e.target && e.target.closest(skipClosest)) return;
        // 别把正文里的选中拖拽、链接拖拽给吃了
        if (window.getSelection && String(window.getSelection())) return;
        e.preventDefault();
        hostSay('drag');
      });
    }
    document.body.classList.add('has-host'); // 顶上那条拖动提示只在窗口本体里露脸
    asGrip($('#grip-bar'), '.no-drag');
    // 绿条右头那三个点
    on('#win-min', 'click', function () {
      return hostSay('tray');
    });
    on('#win-max', 'click', function () {
      return hostSay('max');
    });
    on('#win-close', 'click', function () {
      return showQuit(true);
    });
    asGrip(document.querySelector('.rail .brand'), '.ver-btn');
    asGrip(document.querySelector('.top'), noDrag);
    asGrip(document.querySelector('.rail'), '.nav-item, button, a, input, .ver-btn, .rm-ver');

    // 四边抓取区：按在边上就让系统去缩放（网页铺满了客户区，系统自己收不到）
    document.querySelectorAll('#rz i').forEach(function (el) {
      el.addEventListener('mousedown', function (e) {
        if (e.button !== 0) return;
        var c = el.className.replace('rz-', '');
        e.preventDefault();
        hostSay('rz:' + (c === 't' ? 't' : c === 'b' ? 'b' : c === 'l' ? 'l' : c === 'r' ? 'r' : c === 'tl' ? 'tl' : c === 'tr' ? 'tr' : c === 'bl' ? 'bl' : 'br'));
      });
    });
  }

  /* 底部记录条跟上面的卡片对齐：卡片那边被滚动条挤掉多少，这边就补多少 */
  function dockAlign() {
    var d = $('#dock');
    var sc = $('.scroll');
    if (!d || !sc) return;
    var sb = sc.offsetWidth - sc.clientWidth;
    d.style.marginRight = 30 + (sb > 0 ? sb : 0) + 'px';
  }
  window.addEventListener('resize', dockAlign);
  setTimeout(dockAlign, 600);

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
    openDrawer(false);
    openTrash(false);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      openDrawer(false);
      openTrash(false);
    }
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
    if (!cvPaths.length) return ST.out ? trText('转好的放进') + ' ' + ST.out : trText('转好的放在原文件旁边，不动原文件');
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
    _cvProbe = _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee117() {
      var vids, sig, my, j, _t57;
      return _regenerator().w(function (_context118) {
        while (1) switch (_context118.p = _context118.n) {
          case 0:
            vids = cvPaths.filter(function (p) {
              return VIDEO_RE.test(p);
            });
            sig = vids.join('|');
            if (!(sig === cvSig)) {
              _context118.n = 1;
              break;
            }
            paintCv();
            return _context118.a(2);
          case 1:
            // 只是排序/删除别的东西，不用再问一遍
            cvSig = sig;
            my = ++cvSeq;
            if (vids.length) {
              _context118.n = 2;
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
            return _context118.a(2);
          case 2:
            _context118.p = 2;
            _context118.n = 3;
            return api('/api/vidsize', {
              paths: vids
            });
          case 3:
            j = _context118.v;
            if (!(my !== cvSeq)) {
              _context118.n = 4;
              break;
            }
            return _context118.a(2);
          case 4:
            // 期间又拖了新的，丢掉这次结果
            cvInfo = j || cvInfo;
            _context118.n = 6;
            break;
          case 5:
            _context118.p = 5;
            _t57 = _context118.v;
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
            return _context118.a(2);
        }
      }, _callee117, null, [[2, 5]]);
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
  on('#cv-add', 'click', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee77() {
    var j, _t27;
    return _regenerator().w(function (_context77) {
      while (1) switch (_context77.p = _context77.n) {
        case 0:
          _context77.p = 0;
          _context77.n = 1;
          return dirPick({
            mode: 'files',
            ext: 'flac,wav,mp3,ogg,aiff,aif,mp4,mkv,mov,avi,wmv'
          });
        case 1:
          j = _context77.v;
          (j.paths || []).forEach(function (p) {
            if (!cvPaths.includes(p)) cvPaths.push(p);
          });
          renderCv();
          _context77.n = 3;
          break;
        case 2:
          _context77.p = 2;
          _t27 = _context77.v;
          log(_t27.message, 'l-err');
        case 3:
          return _context77.a(2);
      }
    }, _callee77, null, [[0, 2]]);
  })));
  on('#cv-clear', 'click', function () {
    cvPaths = [];
    renderCv();
  });
  on('#cv-go', 'click', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee78() {
    var to, out, quality, j, rows, bad, total, openAt, _t28;
    return _regenerator().w(function (_context78) {
      while (1) switch (_context78.p = _context78.n) {
        case 0:
          if (cvPaths.length) {
            _context78.n = 1;
            break;
          }
          return _context78.a(2, log('先把歌拖进来，或者点「添加文件」', 'l-err'));
        case 1:
          to = ($('#cv-to') || {}).value || 'mp3';
          out = ST.out || ''; // 放哪儿跟设置走，没设就放原文件旁边
          quality = Number(($('#cv-q') || {}).value || 75);
          btnBusy('#cv-go', true, '正在转…');
          _context78.p = 2;
          _context78.n = 3;
          return api('/api/convert', {
            files: cvPaths,
            to: to,
            out: out,
            quality: quality
          });
        case 3:
          j = _context78.v;
          (j.rows || []).forEach(function (r) {
            var pct = r.old ? Math.round(r.new / r.old * 100) : 0;
            log("\u8F6C\u597D ".concat(r.dst.split(/[\\/]/).pop(), "\u3000").concat(size(r.old), " \u2192 ").concat(size(r.new), "\uFF08").concat(pct, "%\uFF09"), 'l-ok');
          });
          (j.failed || []).forEach(function (f) {
            return log("".concat(f[0], "\uFF1A").concat(f[1]), 'l-err');
          });
          rows = j.rows || [], bad = j.failed || [];
          if (rows.length) {
            log("\u4E00\u5171\u8F6C\u4E86 ".concat(rows.length, " \u4E2A"), 'l-ok');
            // 成功就一句话：转好几个、多大；位置交给抽屉右边那个按钮
            total = rows.reduce(function (a, r) {
              return a + (r.new || 0);
            }, 0);
            openAt = rows[0].dst || ST.out || '';
            toast("\u8F6C\u597D ".concat(rows.length, " \u4E2A\uFF08").concat(size(total), "\uFF09"), openAt ? {
              open: openAt
            } : undefined);
          }
          if (bad.length) {
            finishBox('格式转换 · 有没转成的', "".concat(bad.length, " \u4E2A\u6CA1\u8F6C\u6210"), bad.map(function (f) {
              return "".concat(f[0], "\uFF1A").concat(f[1]);
            }).join('\n'));
          } else if (!rows.length) {
            finishBox('格式转换 没做成', '一个都没转成', '');
          }
          _context78.n = 5;
          break;
        case 4:
          _context78.p = 4;
          _t28 = _context78.v;
          log(_t28.message, 'l-err');
          finishBox('格式转换 没做成', _t28.message, '');
        case 5:
          _context78.p = 5;
          btnBusy('#cv-go', false, '开始转');
          return _context78.f(5);
        case 6:
          return _context78.a(2);
      }
    }, _callee78, null, [[2, 4, 5, 6]]);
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
  _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee79() {
    var j, can, vcan, sel, _t29;
    return _regenerator().w(function (_context79) {
      while (1) switch (_context79.p = _context79.n) {
        case 0:
          _context79.p = 0;
          _context79.n = 1;
          return api('/api/caps');
        case 1:
          j = _context79.v;
          can = j.audio || [];
          vcan = j.video || [];
          sel = $('#cv-to');
          if (sel) {
            _context79.n = 2;
            break;
          }
          return _context79.a(2);
        case 2:
          _toConsumableArray(sel.options).forEach(function (o) {
            // ffmpeg 也能转音频，两边任意一个认这个格式就留着
            if (vcan.indexOf(o.value) < 0 && can.indexOf(o.value) < 0) o.remove();
          });
          cvNote();
          _context79.n = 4;
          break;
        case 3:
          _context79.p = 3;
          _t29 = _context79.v;
        case 4:
          return _context79.a(2);
      }
    }, _callee79, null, [[0, 3]]);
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
    function loadZipCaps(_x18) {
      return _loadZipCaps.apply(this, arguments);
    }
    function _loadZipCaps() {
      _loadZipCaps = _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee81(refresh) {
        var j, pack, lack, say, _t30;
        return _regenerator().w(function (_context81) {
          while (1) switch (_context81.p = _context81.n) {
            case 0:
              _context81.p = 0;
              _context81.n = 1;
              return api('/api/caps', refresh ? {
                refresh: 1
              } : undefined);
            case 1:
              j = _context81.v;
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
              _context81.n = 3;
              break;
            case 2:
              _context81.p = 2;
              _t30 = _context81.v;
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
              return _context81.a(2);
          }
        }, _callee81, null, [[0, 2]]);
      }));
      return _loadZipCaps.apply(this, arguments);
    }
    if (rf) rf.addEventListener('click', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee80() {
      var old;
      return _regenerator().w(function (_context80) {
        while (1) switch (_context80.n) {
          case 0:
            rf.disabled = true;
            old = rf.textContent;
            rf.textContent = '正在检测…';
            _context80.n = 1;
            return loadZipCaps(true);
          case 1:
            rf.disabled = false;
            rf.textContent = old;
          case 2:
            return _context80.a(2);
        }
      }, _callee80);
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
  function openPeek(_x19) {
    return _openPeek.apply(this, arguments);
  }
  function _openPeek() {
    _openPeek = _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee118(f) {
      var nm, pw, listed, i, j, ans, noPreviewNote, m, _t58;
      return _regenerator().w(function (_context119) {
        while (1) switch (_context119.p = _context119.n) {
          case 0:
            if (f) {
              _context119.n = 1;
              break;
            }
            return _context119.a(2);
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
              _context119.n = 13;
              break;
            }
            j = void 0;
            _context119.p = 3;
            _context119.n = 4;
            return api('/api/arclist', {
              path: f,
              password: pw
            });
          case 4:
            j = _context119.v;
            _context119.n = 6;
            break;
          case 5:
            _context119.p = 5;
            _t58 = _context119.v;
            log('列不出来：' + _t58.message + '（那就直接点「开始解压」整包解）', 'l-err');
            return _context119.a(2);
          case 6:
            if (!j.need_password) {
              _context119.n = 9;
              break;
            }
            _context119.n = 7;
            return askExtractPw(j);
          case 7:
            ans = _context119.v;
            if (!(ans === null)) {
              _context119.n = 8;
              break;
            }
            log('已取消，没有预览这个包', 'l-dim');
            return _context119.a(2);
          case 8:
            pw = ans;
            peekPwCache[f] = pw;
            return _context119.a(3, 12);
          case 9:
            if (!(j.preview === false)) {
              _context119.n = 10;
              break;
            }
            // 有压缩软件但列不了目录（如只有 Bandizip 的 bc.exe）：不弹预览窗、不甩红色错误，
            // 直接告诉用户整包解压即可；单文件会在后端自动平铺。
            noPreviewNote = '当前压缩软件不支持勾选预览，直接点「开始解压」即可，单个文件会自动平铺到压缩包旁边';
            log("".concat(nm, "\uFF1A").concat(j.note || noPreviewNote), 'l-dim');
            return _context119.a(2);
          case 10:
            peekItems = j.items || [];
            if (peekItems.length) {
              _context119.n = 11;
              break;
            }
            log("".concat(nm, "\uFF1A\u8FD9\u4E2A\u5305\u662F\u7A7A\u7684"), 'l-err');
            return _context119.a(2);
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
            return _context119.a(3, 13);
          case 12:
            i++;
            _context119.n = 2;
            break;
          case 13:
            if (!listed) log("".concat(nm, "\uFF1A\u5BC6\u7801\u8BD5\u4E86\u56DB\u6B21\u90FD\u4E0D\u5BF9"), 'l-err');
          case 14:
            return _context119.a(2);
        }
      }, _callee118, null, [[3, 5]]);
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
    on('#uz-pop-go', 'click', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee83() {
      var picked, path, flat;
      return _regenerator().w(function (_context83) {
        while (1) switch (_context83.n) {
          case 0:
            picked = _toConsumableArray(peekSel);
            if (picked.length) {
              _context83.n = 1;
              break;
            }
            return _context83.a(2, log('一个都没勾', 'l-err'));
          case 1:
            path = peekPath;
            flat = !!($('#uz-flat') && $('#uz-flat').checked);
            closePeek();
            _context83.n = 2;
            return run('解压', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee82() {
              var pw, i, j, ans;
              return _regenerator().w(function (_context82) {
                while (1) switch (_context82.n) {
                  case 0:
                    // 预览阶段已验证过密码，直接复用，不再重复弹框。
                    pw = peekPwCache[path] || '';
                    i = 0;
                  case 1:
                    if (!(i < 4)) {
                      _context82.n = 7;
                      break;
                    }
                    _context82.n = 2;
                    return api('/api/arcpick', {
                      path: path,
                      items: picked,
                      out: null,
                      flat: flat,
                      password: pw
                    });
                  case 2:
                    j = _context82.v;
                    if (j.need_password) {
                      _context82.n = 3;
                      break;
                    }
                    delete peekPwCache[path]; // 解压成功，密码用完即清
                    return _context82.a(2, j.log);
                  case 3:
                    _context82.n = 4;
                    return askExtractPw(j);
                  case 4:
                    ans = _context82.v;
                    if (!(ans === null)) {
                      _context82.n = 5;
                      break;
                    }
                    return _context82.a(2, '已经取消，压缩包没动');
                  case 5:
                    pw = ans;
                    peekPwCache[path] = pw;
                  case 6:
                    i++;
                    _context82.n = 1;
                    break;
                  case 7:
                    return _context82.a(2, '密码试了四次都不行');
                }
              }, _callee82);
            })));
          case 2:
            return _context83.a(2);
        }
      }, _callee83);
    })));
  }

  /* ---------- 完成弹窗 ---------- */
  on('#done-ok', 'click', closeFinish);
  on('#done-close', 'click', closeFinish);
  on('#done-mask', 'click', function (e) {
    if (e.target && e.target.id === 'done-mask') closeFinish();
  });
  on('#done-open', 'click', /*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee84() {
    var m, _t31;
    return _regenerator().w(function (_context84) {
      while (1) switch (_context84.p = _context84.n) {
        case 0:
          if (donePath) {
            _context84.n = 1;
            break;
          }
          return _context84.a(2);
        case 1:
          _context84.p = 1;
          _context84.n = 2;
          return api('/api/reveal', {
            path: donePath
          });
        case 2:
          closeFinish();
          _context84.n = 4;
          break;
        case 3:
          _context84.p = 3;
          _t31 = _context84.v;
          // 别静默：就地显示原因，不然看起来就是"点了没反应"
          m = $('#done-msg');
          if (m) {
            m.textContent = '打不开：' + _t31.message + '（' + donePath + '）';
            m.style.color = 'var(--danger)';
          }
          log('打不开：' + _t31.message, 'l-err');
        case 4:
          return _context84.a(2);
      }
    }, _callee84, null, [[1, 3]]);
  })));

  /* ---------- 日志坞 / 退出 ---------- */

  // 最近文件夹这块撤了，旧版本存在浏览器里的那份记录顺手清掉，别留个死键
  try {
    localStorage.removeItem('ftb.recentDirs');
  } catch (e) {}
  initDockFold();
  paintAllRanges();

  // 侧栏信息区：磁盘剩余 + 自检快捷入口
  function humanDisk(n) {
    if (!n) return '—';
    var u = ['B', 'KB', 'MB', 'GB', 'TB'];
    var i = 0;
    while (n >= 1024 && i < u.length - 1) {
      n /= 1024;
      i++;
    }
    return "".concat(n.toFixed(i === 0 ? 0 : 1), " ").concat(u[i]);
  }
  function refreshDisk() {
    return _refreshDisk.apply(this, arguments);
  }
  function _refreshDisk() {
    _refreshDisk = _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee119() {
      var el, j, _t59;
      return _regenerator().w(function (_context120) {
        while (1) switch (_context120.p = _context120.n) {
          case 0:
            el = $('#rail-disk');
            if (el) {
              _context120.n = 1;
              break;
            }
            return _context120.a(2);
          case 1:
            _context120.p = 1;
            _context120.n = 2;
            return api('/api/diskfree', {});
          case 2:
            j = _context120.v;
            el.textContent = j.free ? trText('剩余') + ' ' + humanDisk(j.free) : trText('磁盘剩余 —');
            _context120.n = 4;
            break;
          case 3:
            _context120.p = 3;
            _t59 = _context120.v;
            el.textContent = '磁盘剩余 —';
          case 4:
            return _context120.a(2);
        }
      }, _callee119, null, [[1, 3]]);
    }));
    return _refreshDisk.apply(this, arguments);
  }
  refreshDisk();
  function jumpToCard(cardId) {
    go('settings');
    requestAnimationFrame(function () {
      var card = $(cardId);
      if (card) card.scrollIntoView({
        block: 'start',
        behavior: 'smooth'
      });
    });
  }
  var railSc = $('#rail-selfcheck');
  if (railSc) railSc.addEventListener('click', function () {
    return jumpToCard('#card-env');
  });
  var railCl = $('#rail-clean');
  if (railCl) railCl.addEventListener('click', function () {
    return jumpToCard('#card-clean');
  });
  // 最小化留不留桌面气泡：默认留，改了立刻告诉窗口本体
  {
    var cb = $('#st-bubble');
    if (cb) {
      cb.checked = ST.bubble !== false;
      cb.addEventListener('change', function () {
        ST.bubble = !!cb.checked;
        stSave();
        hostSay(ST.bubble ? 'bubble:1' : 'bubble:0');
      });
    }
  }
  // 关窗确认里点「最小化」：先看要不要气泡
  var railQuit = $('#rail-quit');
  if (railQuit) railQuit.addEventListener('click', function () {
    return showQuit(true);
  });
  var railOut = $('#rail-out');
  if (railOut) railOut.addEventListener('click', function () {
    jumpToCard('#card-out');
    var inp = $('#st-out');
    if (inp) setTimeout(function () {
      inp.focus();
      inp.select();
    }, 380);
  });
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
  setInterval(/*#__PURE__*/_asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee85() {
    var _t32;
    return _regenerator().w(function (_context85) {
      while (1) switch (_context85.p = _context85.n) {
        case 0:
          _context85.p = 0;
          _context85.n = 1;
          return api('/api/ping', {});
        case 1:
          beatFailed = 0;
          _context85.n = 3;
          break;
        case 2:
          _context85.p = 2;
          _t32 = _context85.v;
          beatFailed++;
          if (beatFailed === 2) log('和后端的连接断了，关掉窗口重新双击 exe', 'l-err');
        case 3:
          return _context85.a(2);
      }
    }, _callee85, null, [[0, 2]]);
  })), 5000);
  window.addEventListener('pagehide', function () {
    try {
      navigator.sendBeacon("/api/bye?t=".concat(encodeURIComponent(TOKEN)));
    } catch (_unused7) {}
  });

  /* ---------- 起手 ---------- */

  _asyncToGenerator(/*#__PURE__*/_regenerator().m(function _callee86() {
    var info, _t33;
    return _regenerator().w(function (_context86) {
      while (1) switch (_context86.p = _context86.n) {
        case 0:
          if (logEl) logEl.dataset.empty = '1';
          // 整页跳转 / 刷新回来先打个招呼，取消后端可能挂着的待退出定时器
          api('/api/ping').catch(function () {});
          go('batch');
          _context86.p = 1;
          _context86.n = 2;
          return api('/api/info');
        case 2:
          info = _context86.v;
          if ($('#ver')) $('#ver').textContent = "v".concat(info.version);
          setState('就绪', 'ok');
          log(trText('界面就绪') + ' · v' + info.version + ' · Python ' + info.python, 'l-ok');
          log('选文件用「添加文件」按钮。', 'l-dim');
          // 显示环境自检：视口和缩放比，方便判断界面尺寸有没有对
          try {
            log(trText('视口') + ' ' + innerWidth + '×' + innerHeight + ' · ' + trText('缩放比') + ' ' + (devicePixelRatio || 1).toFixed(3) + ' · ' + trText('屏幕') + ' ' + screen.width + '×' + screen.height, 'l-dim');
          } catch (_) {}
          _context86.n = 4;
          break;
        case 3:
          _context86.p = 3;
          _t33 = _context86.v;
          setState('连不上', 'bad');
          log('本地服务没响应：' + _t33.message, 'l-err');
        case 4:
          return _context86.a(2);
      }
    }, _callee86, null, [[1, 3]]);
  }))();
})();
