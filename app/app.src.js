/* 在浏览器窗口里打开时，顶部挂一行说明；内嵌窗口不显示这行 */
const IN_BROWSER = /(^|[?&])w=browser(&|$)/.test(String(location.search || ""));
(function () {
  var q = String(location.search || "");
  if (!/(^|[?&])w=browser(&|$)/.test(q)) return;
  function show() {
    if (document.getElementById("bn-bar")) return;
    var d = document.createElement("div");
    d.id = "bn-bar";
    d.textContent = "当前在浏览器窗口里运行，功能与内嵌窗口一致；要拖文件，拖到「FileToolbox 投递口」小窗即可。";
    d.style.cssText = "position:fixed;left:0;right:0;top:0;z-index:99999;background:#eef2f7;color:#4b5563;" +
      "box-sizing:border-box;height:26px;line-height:19px;overflow:hidden;" +
      "font:12px/19px 'Microsoft YaHei',system-ui,sans-serif;text-align:center;padding:3px 12px;" +
      "border-bottom:1px solid #dde3ea";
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
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", show);
  else show();
})();

/* 文件工具箱 · 界面逻辑
   规矩：任何一个控件找不到，只跳过它自己，绝不能让整段脚本停掉。
   上一版就是因为一个被删掉的勾选框，让后面所有按钮都没绑上。 */

(() => {
  'use strict';

  const TOKEN = new URLSearchParams(location.search).get('t') || '';
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));

  /* 绑事件，元素不存在就安静跳过 */
  function on(sel, ev, fn) {
    const el = typeof sel === 'string' ? $(sel) : sel;
    if (!el) return null;
    el.addEventListener(ev, fn);
    return el;
  }

  /* 按钮忙起来：防止连点，也给个"在干活"的反馈 */
  function btnBusy(sel, busy, text) {
    const b = typeof sel === 'string' ? $(sel) : sel;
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

  let lastOut = '';
  // 一次操作如果只产出一份、而且用户八成想直接看，后端会给 openFile
  let lastFile = '';

  // 设置里的导出文件夹；ST 在文件偏后才定义，直接从存的设置里取，免得起太早踩到
  function stOut() {
    try {
      const v = (JSON.parse(localStorage.getItem('ftb.settings') || '{}') || {}).out || '';
      return String(v).trim();
    } catch (e) { return ''; }
  }

  // 设置里填了「导出文件夹」：这几个接口没单独特指位置时，默认就往那儿放
  const OUT_APIS = ['/api/convert', '/api/img', '/api/pdfsplit', '/api/wordsplit', '/api/xlssplit'];
  function withOut(path, body) {
    if (!body || typeof body !== 'object') return body;
    if (OUT_APIS.indexOf(path) < 0) return body;
    const cur = typeof body.out === 'string' ? body.out.trim() : '';
    if (cur) return body;
    const o = stOut();
    if (!o) return body;
    return Object.assign({}, body, { out: o });
  }

  let writeInflight = 0;   // 正在飞的写请求数：>0 说明后端在忙，后来的要排队
  async function api(path, body) {
    const isWrite = body !== undefined;
    // 只有「已经有别的写请求在跑」才算真排队；单个慢活（比如校对 3 秒）
    // 自己就是那条任务，不能提示"上一个还没跑完"。
    const queued = isWrite && writeInflight > 0;
    if (isWrite) writeInflight++;
    const opt = {
      method: isWrite ? 'POST' : 'GET',
      headers: {
        'X-Token': TOKEN,
        'X-Lang': (document.documentElement.lang || '').toLowerCase().startsWith('en') ? 'en' : 'zh',
      },
    };
    if (isWrite) {
      opt.headers['Content-Type'] = 'application/json';
      opt.body = JSON.stringify(withOut(path, body) || {});
    }
    // 排队 1.2 秒还没轮到，就在状态栏说一声，免得用户以为点漏了又点一遍。
    let waitTip = 0;
    if (queued) {
      waitTip = setTimeout(() => {
        setState('排队中', 'busy');
        log('上一个任务还没跑完，这条在后面排队…', 'l-dim');
      }, 1200);
    }
    try {
      // 本地服务偶尔会被系统调度卡一下，重试两次再判定"真断了"，
      // 别一次抖动就报 Failed to fetch 把人吓一跳。
      let r;
      for (let attempt = 0; ; attempt++) {
        try {
          r = await fetch(path, opt);
          break;
        } catch (e) {
          if (attempt >= 2) {
            throw new Error('后台没响应了（可能刚重启），把窗口关掉重新双击 exe 就好');
          }
          await new Promise(res => setTimeout(res, 400 * (attempt + 1)));
        }
      }
      let j;
      try { j = await r.json(); } catch {
        throw new Error(`接口 ${path} 没返回正常数据（HTTP ${r.status}）`);
      }
      if (!j.ok) throw new Error(j.error || '没成功，但没给原因');
      // 记下这次产出的位置，完成弹窗里就能直接「打开所在位置」
      // 每次都重算：不给就用空，别让上一次的产物路径串到这一次（会指错地方）
      const cand = j.out || j.outdir || j.report || j.container || '';
      lastOut = typeof cand === 'string' ? cand : '';
      lastFile = typeof j.openFile === 'string' ? j.openFile : '';
      return j;
    } finally {
      clearTimeout(waitTip);
      if (isWrite) writeInflight--;
    }
  }

  const thumbUrl = (p) => `/api/thumb?p=${encodeURIComponent(p)}&t=${encodeURIComponent(TOKEN)}`;
  const bindPageUrl = (p, n) => `/api/bindpage?p=${encodeURIComponent(p)}&n=${encodeURIComponent(n || 1)}&t=${encodeURIComponent(TOKEN)}`;

  /* ---------- 日志 / 状态 ---------- */

  const logEl = $('#log');
  const dock = $('#dock');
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
  const pill = $('#pill');
  const dot = $('.dot');

  function stamp() {
    const d = new Date();
    const p = (n) => String(n).padStart(2, '0');
    return `${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
  }

  // 折叠态那一行只放"结果"，过程类（拖进来 / 开始跑 / 正在读）直接跳过
  const PROC_RE = /^(——|拖进来|拖入|开始|正在|准备|读取|排队|已添加|已选中)/;
  // 后端把「[失败] 找不到 xxx」当普通文本回来，折叠行也得跟着红
  const ERR_RE = /\[失败\]|出错|失败|错误|找不到|打不开|没有权限|密码不对|不支持|无法|拒绝/;

  function syncDockLast() {
    const el = $('#dock-last');
    if (!el || !logEl) return;
    const lines = logEl.querySelectorAll('div');
    const strip = t => t.replace(/^\s*\d{1,2}:\d{2}:\d{2}\s*/, '').trim();
    let pick = '', bad = false, pickIdx = -1, endLine = '', endIdx = -1;
    for (let i = lines.length - 1; i >= 0; i--) {
      const body = strip(lines[i].textContent);
      if (!body) continue;
      if (!pick) { pick = body; bad = isBadLog(lines[i]); pickIdx = i; }   // 兜底：一条结果都没有时才显示最近的过程
      // "—— 测速 结束，用了 4.7 秒" 这种也算结果，别再被当成过程藏掉
      if (endIdx < 0 && /结束，用了/.test(body)) { endLine = body; endIdx = i; }
      if (!PROC_RE.test(body)) { pick = body; bad = isBadLog(lines[i]); pickIdx = i; break; }
    }
    // 谁的时间更靠后就用谁：后面的"结束，用了 N 秒"要盖掉更早那条错误，
    // 反过来，新出现的错误也不能被旧的结果行盖住。
    if (endIdx >= 0 && endIdx > pickIdx) { pick = endLine; bad = false; }
    el.textContent = pick;
    el.classList.toggle('bad', bad);
    el.title = lines.length ? lines[lines.length - 1].textContent : '';
  }

  // 直接定简版条该显示什么：结果是成功就写成功，别让上一条错误一直挂着
  function dockSay(text, bad) {
    const el = $('#dock-last');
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
  function trtpl(tpl, ...vals) {
    let out = tpl;
    try {
      if (window.FTLang && window.FTLang.get && window.FTLang.get() === 'en' && window.FTLang.T) {
        out = window.FTLang.T(tpl);
      }
    } catch (e) {}
    return String(out).replace(/\{(\d+)\}/g, (m, i) => (vals[+i] !== undefined ? vals[+i] : m));
  }

  function log(text, kind = '') {
    if (!logEl) return;
    text = trText(text);
    if (logEl.dataset.empty !== '0') { logEl.textContent = ''; logEl.dataset.empty = '0'; }
    const line = document.createElement('div');
    if (!kind && ERR_RE.test(text)) kind = 'l-err';
    if (kind) line.className = kind;
    line.textContent = `${stamp()}  ${text}`;
    logEl.appendChild(line);
    logEl.scrollTop = logEl.scrollHeight;
    // 出错/提醒这类"当场给你的话"要盖住简版那一行，
    // 否则简版会一直挂着上一次的旧错误，看着像没修。
    if (kind === 'l-err') { dockSay(text, true); return; }
    if (kind === 'l-ok') { dockSay(text, false); return; }
    syncDockLast();          // 收起时，标题旁边就显示这一行
  }

  // 一行一直在变的东西（清理进度这种）：原地刷新，别每 300ms 往记录里塞一条
  let liveEl = null;
  function logLive(text, kind = '') {
    if (!logEl) return;
    text = trText(text);
    if (logEl.dataset.empty !== '0') { logEl.textContent = ''; logEl.dataset.empty = '0'; }
    if (!liveEl || !liveEl.isConnected) {
      liveEl = document.createElement('div');
      liveEl.className = 'l-live' + (kind ? ' ' + kind : '');
      logEl.appendChild(liveEl);
    }
    liveEl.textContent = `${stamp()}  ${text}`;
    logEl.scrollTop = logEl.scrollHeight;
    dockSay(text, false);        // 收起状态那行也跟着动
  }
  // 收尾：把这一行定成普通记录，下一次再起新的实时行
  function logLiveDone(text) {
    if (!liveEl || !liveEl.isConnected) { log(text); return; }
    liveEl.className = '';
    liveEl.textContent = `${stamp()}  ${trText(text)}`;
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
  let progTimer = null;
  let runTick = null;
  function showProg(on) {
    const p = $('#prog');
    if (!p) return;
    clearTimeout(progTimer);
    if (on) progTimer = setTimeout(() => { p.hidden = false; }, 2000);
    else { p.hidden = true; }
  }

  /* 干完活的提示。detail 里出现的绝对路径，能直接打开所在文件夹 */
  let donePath = '';

  /* 从结果文字里认出"到底输到哪了"。
     只认三种：盘符路径、UNC 路径、/ 开头的多段路径；带中文标点的一律不算
     （以前会把日志里 "样式/页眉页脚沿用…" 这种句子错认成路径，点开就报找不到）。 */
  function pickDonePath(detail) {
    const text = String(detail || '');
    const tagged = [];
    text.split('\n').forEach((ln) => {
      const m = ln.match(/(?:输出|保存到|存到|生成到|输出到|位置|目录)[：:]\s*(.+?)\s*$/)
        || ln.match(/[→]\s*(.+?)\s*$/);
      if (m) tagged.push(m[1]);
    });
    const rest = [];
    (text.match(/[A-Za-z]:\\[^\r\n"'<>|*?，。；、()（）]+/g) || []).forEach((x) => rest.push(x));
    (text.match(/\\\\[^\r\n"'<>|*?，。；、()（）]+/g) || []).forEach((x) => rest.push(x));
    (text.match(/\/(?:[^\s"'<>|*?，。；、\\/()（）]+\/)+[^\s"'<>|*?，。；、\\/()（）]+/g) || []).forEach((x) => rest.push(x));
    const clean = (x) => String(x).trim().replace(/[。，；、)）\]]+$/, '');
    const looks = (x) => x && /[\\/]/.test(x) && !/[；，。、]/.test(x);
    const t = tagged.map(clean).filter(looks);
    if (t.length) return t[t.length - 1];
    const r = rest.map(clean).filter(looks);
    return r.length ? r[r.length - 1] : '';
  }

  function finishBox(title, msg, detail) {
    const mask = $('#done-mask');
    if (!mask) return;
    // 中文里「扫描 完成」这种夹空格看着别扭：汉字之间不留缝；英文照旧留着
    if (document.documentElement.lang !== 'en') {
      const _t = (x) => (x || '').replace(/([\u4e00-\u9fa5])\s+(?=[\u4e00-\u9fa5])/g, '$1');
      title = _t(title); msg = _t(msg); detail = detail ? _t(detail) : detail;
    }
    const t = $('#done-title'), m = $('#done-msg'), d = $('#done-detail'), open = $('#done-open');
    if (t) t.textContent = title || '搞定';
    if (m) m.textContent = msg || '';
    if (d) {
      if (detail) { d.textContent = detail; d.hidden = false; } else { d.hidden = true; }
    }
    // 从文字里挑一条真实存在的路径（后端日志都会把输出位置打出来）
    donePath = pickDonePath(detail + '\n' + (msg || ''));   // 路径可能被写进摘要里
    if (open) open.hidden = !donePath;
    mask.classList.add('is-on');
  }
  function closeFinish() {
    const mask = $('#done-mask');
    if (mask) mask.classList.remove('is-on');
    const msg = $('#done-msg');
    if (msg) msg.style.color = '';
    const d = $('#done-detail'), box = $('#done-mask .doc-box');
    if (d) d.classList.remove('raw', 'big');
    if (box) box.classList.remove('is-raw');
  }

  /* 不弹窗的活（测速、自检）也要在收起的记录条上留一句人话 */
  function dockSummary(label, text) {
    const el = $('#dock-last');
    if (!el) return;
    const t = String(text || '');
    const wr = t.match(/顺序写[：:]\s*([\d.]+)\s*MB\/s/);
    const rd = t.match(/顺序读[：:]\s*([\d.]+)\s*MB\/s/);
    let head = '';
    if (wr || rd) {
      head = [wr ? `写 ${wr[1]}` : '', rd ? `读 ${rd[1]}` : ''].filter(Boolean).join(' · ') + ' MB/s';
    } else {
      const good = (t.match(/^\s*[√✓]/gm) || []).length;
      const bad = (t.match(/^\s*[×✗]/gm) || []).length;
      if (good || bad) head = bad ? `${good} 项正常，${bad} 项要留意` : `${good} 项全部正常`;
    }
    if (!head) {
      const first = t.split('\n').map(x => x.trim()).filter(x => x && !/^[-=_]{3,}$/.test(x));
      head = (first[0] || '').slice(0, 70) || '做完了';
    }
    el.textContent = `${String(label).replace(/^开始/, '')} · ${head}`;
    el.classList.toggle('bad', ERR_RE.test(head));
    el.title = t.slice(0, 400);
  }

  async function run(label, fn, opt) {
    const raw = !!(opt && opt.raw);          // 结果本身就是一份报告：全文摊开弹出来
    const silent = !!(opt && opt.silent);    // 结果已经摆在页面上了（搜索），别再弹一遍
    // 不再自动展开：折叠态只更新右侧那一行摘要，用户自己点箭头才展开
    setState('正在跑', 'busy');
    // 一开工就把右下角那行换成本次动作，别让它挂着上一次的结果——
    // 用户瞄一眼会以为"这次压根没跑"，尤其后面还要排队等好几秒的时候。
    dockSay(`${label}中…`, false);
    const t0 = performance.now();
    lastOut = '';
    showProg(true);
    // 秒表：解压大包 / 算大文件时会安静好几分钟，界面一动不动最容易被当成卡死。
    // 每过一秒把已用时间写进状态栏，让人看得见它还在走。
    clearInterval(runTick);
    runTick = setInterval(() => {
      const sec = Math.round((performance.now() - t0) / 1000);
      if (sec >= 1) setState(`正在跑 ${sec}s`, 'busy');
    }, 1000);
    try {
      const msg = await fn();
      const sec = ((performance.now() - t0) / 1000).toFixed(1);
      clearInterval(runTick);
      showProg(false);
      setState('完成', 'ok');
      if (msg && !silent) log(msg);
      log(trtpl('—— {0} 结束，用了 {1} 秒', trText(label), sec), 'l-dim');
      if (silent) {
        const one = String(msg || '').split('\n').map(x => x.trim()).filter(Boolean);
        dockSay(one.length ? one[one.length - 1].replace(/^\[(完成|提示|错误)\]\s*/, '') : trtpl('{0} 完成', trText(label)),
                /\[错误\]|出错|失败|测不了|找不到|不存在|没有权限|跳过\s*[1-9]\d*/.test(String(msg || '')));
        return msg || true;
      }
      if (raw) {
        // 自检 / 读配置这类，结果就是给人看的，别只丢进日志
        const text = String(msg || '');
        const good = (text.match(/^\s*[√✓]/gm) || []).length;
        const bad = (text.match(/^\s*[×✗]/gm) || []).length;
        let head;
        const wr = text.match(/顺序写[：:]\s*([\d.]+)\s*MB\/s/);
        const rd = text.match(/顺序读[：:]\s*([\d.]+)\s*MB\/s/);
        if (wr && rd) {
          head = `顺序写 ${wr[1]} · 顺序读 ${rd[1]} MB/s`;
        } else if (good || bad) {
          head = bad
            ? `${good} 项正常，${bad} 项要留意（下面写清了怎么弄）`
            : `${good} 项全部正常，能直接开用`;
        } else {
          const first = text.split('\n').map(x => x.trim()).filter(x => x && !/^[-=_]{3,}$/.test(x));
          head = first[0] || '结果出来了';
          if (head.length > 60) head = head.slice(0, 60) + '…';
        }
        finishBox(`${label} 结果`, head || '结果出来了', text);
        const d = $('#done-detail');
        const box = $('#done-mask .doc-box');
        if (d) {
          d.classList.add('raw');
          d.classList.toggle('big', text.split('\n').length > 8);
        }
        if (box) box.classList.add('is-raw');     // 报告要宽一点，别把三列挤断行
        const op = $('#done-open');
        if (op) op.hidden = true;                 // 报告没有"输出位置"这回事
      } else {
        const lines = String(msg || '').split('\n').filter(Boolean);
        // 后端把「[错误] 路径不存在」当普通文本回来，这里得认出来，别报「完成」
        const errLine = lines.find(x => /\[错误\]|\[失败\]|路径不存在|找不到|不存在|出错|无法|不支持|没有权限|密码不对|失败/.test(x));
        if (errLine) setState('出错了', 'bad');
        // 有"没转成"的一律先说这个：用户要的是结果，不是过程。
        // 但「跳过 N 个」「没合进来」「没读进来」属于部分完成——产物是有的，
        // 标题不能再说成「没做成」，否则用户会以为整件事白干了。
        const miss = errLine || lines.find(x => /没转|不在了|没成功|没合进来|没读进来/.test(x) || /跳过\s*[1-9]\d*\s*(项|个)/.test(x));
        // 标题已经写了"XX 没做成"，这里别再统一挂"没转成"（解压/加密/拆分都不是转）
        let head = miss
          ? miss.replace(/^\s*\[?(没转成?|跳过|失败|错误)\]?\s*/, '')
          // 后端明确标了 [完成] 的那句才是结论；不然会抓到"已写出：某个文件"这种过程行
          : (lines.find(x => /^\[完成\]/.test(x))
             || lines.find(x => /完成|建好|改好|转好|已|取出|打好/.test(x)) || lines[0] || '已完成');
        head = head.trimStart();
        if (!miss) head = head.replace(/^\[(完成|提示)\]\s*/, '');
        // 第一行只是个文件名（编码检测这类逐文件报告）：把下一行的结论接上
        if (lines.length > 1 && head.length < 40 && !/[：:，。]/.test(head)) {
          head = `${head} · ${lines[1].replace(/^\s+/, '')}`;
        }
        // 首行是个秃标题（"建好 8 个："）就把后面几条名字接上去，别只留一个冒号
        if (/[:：]$/.test(head) && lines.length > 1) {
          const rest = lines.filter(x => x !== head).slice(0, 4)
            .map(x => x.replace(/^\s*[+·•]\s*/, '').trim()).join('、');
          head = head.replace(/[:：]$/, '：') + rest + (lines.length > 5 ? ' …' : '');
        }
        if (head.length > 170) head = head.slice(0, 170) + '…';
        // 明细里去掉 [完成] 这类标签，跟摘要重复的那行也没必要再列一遍
        const detail = lines
          .map(x => x.replace(/^\[(完成|提示|错误|警告)\]\s*/, ''))
          .filter(x => x && x !== head);
        // 成功就只给一句话，别在弹窗里堆补充说明；只有没做成/跳过时才摊开明细。
        // 详细过程一直在下面的运行记录里，想翻随时能翻。
        const showDetail = (!!errLine || !!miss) && detail.length;
        const title = errLine ? trtpl('{0} 没做成', trText(label)) : (miss ? trtpl('{0} · 有一部分没做成', trText(label)) : trtpl('{0} 完成', trText(label)));
        dockSay(head, !!errLine || !!miss);
        // 干得干净利落、一句话能说完的，就用顶部小抽屉报一下，不占满屏逼着点确定；
        // 出错 / 有东西没做成 / 话长得多，还是老老实实弹窗，让人看清要处理什么。
        // 分界线是"这件事要不要把东西摆给用户看"：
        // 顺利做完 → 顶部抽屉闪一下就完（建文件夹、合并、改名都是这一档）；
        // 没做成 / 有东西跳过 / 得看原因和位置 → 老老实实弹窗说清楚。
        // 但凡是生成了东西（清单、文档、CSV、压缩包…）就得弹窗：
        // 那里有「打开所在位置」，是下一步动作的入口，抽屉给不了。
        // 成功就是成功：不管有没有产物，都用顶部抽屉报；产物的话抽屉右边带「打开所在位置」
        const softOk = !errLine && !miss;
        if (softOk) {
          // 抽屉只报结论，一句话说完：清单、逐条明细、路径都别往里塞，
          // 明细在下面的运行记录里，路径有右边那个按钮。
          const mSize = head.match(/[（(]\s*([\d.]+\s*(?:B|KB|MB|GB))\s*[）)]/i);
          let brief = head
            .replace(/\s*·\s*\d+\..*$/, '')          // "· 1. 甲.docx（…）" 这类清单尾巴
            .replace(/[：:]\s*[^：:]*、.*$/, '')        // 冒号后点名的清单
            .replace(/[，,]\s*[^，,]*、.*$/, '')
            .replace(/[：:]\s*$/, '')
            .trim();
          // 括号里那串细节（几个文件、几个内容块…）都砍掉，只留大小
          brief = brief.replace(/[（(]([^）)]*)[）)]/g, (mm, inner) => {
            const sz = inner.match(/[\d.]+\s*(?:B|KB|MB|GB)/i);
            return sz ? `（${sz[0]}）` : '';
          }).trim();
          if (lastOut && /[\\/]/.test(brief)) brief = `${label}完成`;   // 带路径的只说完成了
          if (brief.length > 24) brief = `${label}完成`;                  // 还长就只留结论
          if (mSize && !/[（(]/.test(brief)) brief += `（${mSize[1]}）`;  // 最多补个大小
          toast(brief, (lastFile || lastOut) ? { file: lastFile, open: lastOut } : undefined);
        } else {
          finishBox(title, head, showDetail ? detail.join('\n') : '');
          if (lastOut && $('#done-open')) $('#done-open').hidden = false;
          if (lastOut) donePath = lastOut;
        }
      }
      return true;
    } catch (e) {
      clearInterval(runTick);
      showProg(false);
      setState('出错了', 'bad');
      log(`${label}：${e.message}`, 'l-err');
      dockSay(`${label}：${e.message}`, true);
      finishBox(`${label} 没做成`, e.message || '出错了', '');
      return false;
    }
  }


  /* ---------- 图片处理 ---------- */

  const imPaths = [];
  const imList = $('#im-list');
  const imEmpty = $('#im-empty');

  const IMG_RE = /\.(jpe?g|png|bmp|gif|tiff?|webp)$/i;

  let imBytes = 0;      // 加进来的图片总共多大
  let imCount = 0;

  async function refreshImgSize() {
    const tag = $('#im-size');
    if (!imPaths.length) {
      imBytes = 0; imCount = 0;
      if (tag) tag.hidden = true;
      paintEst();
      return;
    }
    try {
      const j = await api('/api/imgsize', { paths: imPaths });
      imCount = j.count || 0;
      imBytes = j.bytes || 0;
      if (tag) {
        tag.hidden = false;
        tag.textContent = `${imCount} 张 · ${size(imBytes)}`;
        tag.className = 'kindtag ok';
      }
    } catch (_) { /* 算不出来就不显示 */ }
    paintEst();
  }

  /* 滑块填充色跟着圆点走。圆点中心在 thumb 宽度的半个处起步，
     所以直接按百分比算会有半个 thumb 的偏差，这里按实际轨道宽度换算。 */
  const THUMB_W = 17;
  // 只算百分比，不碰 DOM：读宽度和写样式必须分开。
  // 以前是「读一个 clientWidth → 写一个 --fill → 再读下一个」，读和写交替，
  // 每写一次样式就让下一次读宽度作废，浏览器被迫重排几十遍 —— 首屏光这一项
  // 就吃掉 100ms 以上（CPU 采样实测 105ms）。
  function rangeFill(el, w) {
    const min = Number(el.min) || 0, max = Number(el.max) || 100;
    const v = Number(el.value);
    const pct = max > min ? Math.max(0, Math.min(1, (v - min) / (max - min))) : 0;
    if (!w) return (pct * 100).toFixed(2) + '%';
    const pos = THUMB_W / 2 + pct * Math.max(0, w - THUMB_W);
    return (pos / w * 100).toFixed(2) + '%';
  }
  function paintRange(el) {
    if (!el || el.type !== 'range') return;
    const w = el.clientWidth || 0;
    el.style.setProperty('--fill', rangeFill(el, w));
  }
  /* 一批一起画：先把所有宽度读完（一次布局），再统一写样式。
     隐藏着的页不用画，宽度是 0，画了也看不见，还白搭一次布局。 */
  function paintRanges(list) {
    const els = [];
    for (const el of list) if (el && el.type === 'range' && el.offsetParent) els.push(el);
    const ws = els.map(el => el.clientWidth || 0);
    for (let i = 0; i < els.length; i++) els[i].style.setProperty('--fill', rangeFill(els[i], ws[i]));
  }
  function paintAllRanges() { paintRanges(document.querySelectorAll('input[type=range]')); }
  // 任何滑块一动就重画，不靠调用方记得调
  document.addEventListener('input', e => { if (e.target.type === 'range') paintRange(e.target); });
  let rangeFitPending = 0;
  window.addEventListener('resize', () => {          // 拖窗口时别每像素都重算
    if (rangeFitPending) return;
    rangeFitPending = requestAnimationFrame(() => { rangeFitPending = 0; paintAllRanges(); });
  });

  /* 压缩后的体积是估的：拿原体积当底，按格式和质量外推。
     JPEG/WEBP 走「质量越低越瘦」，PNG 无损基本不变但要给个数，
     BMP 不压缩必然变大 —— 每种都得有数字，光说「不起作用」等于没说。 */
  function paintEst() {
    const hint = $('#im-est');
    if (!hint) return;
    const to = (($('#im-to') || {}).value || 'jpg').toLowerCase();
    const q = Number((($('#im-q') || {}).value) || 88);
    const side = parseInt((($('#im-side') || {}).value || '0'), 10) || 0;
    if (!imPaths.length) {
      hint.textContent = '转好的放在原文件夹旁边的「转为…」里，不动原图';
      return;
    }
    if (!imBytes) { hint.textContent = '正在算体积…'; return; }
    const extOf2 = (x) => { const e = (x.split('.').pop() || '').toLowerCase(); return e === 'jpeg' ? 'jpg' : e; };
    const exts = new Set(imPaths.map(extOf2));
    const sameFmt = exts.size === 1 && exts.has(to);       // 放进来就是这格式，又转成它自己
    if (sameFmt && side === 0 && q >= 100) {
      hint.textContent = `${size(imBytes)} → 大小不变 · 已经是 ${to.toUpperCase()}，质量 100 压不动，不会重新编码`;
      return;
    }
    let est, why;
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
      est = imBytes * 0.72 * Math.pow(q / 88, 1.6);   // 88 是默认档，实测多数照片能省三成左右
      why = `质量 ${q}`;
    }
    if (side > 0) { est *= 0.7; why += '，且缩到 ' + side + 'px'; }
    est = Math.max(1024, est);
    if (sameFmt && side === 0 && q >= 92) why += '（接近拉满，省不了多少）';
    const up = est > imBytes * 1.03 ? '↑ 比原图大，' : '';
    hint.textContent = `${size(imBytes)} → 约 ${size(est)} · ${up}${why}`;
  }

  function renderImg() {
    if (imEmpty) imEmpty.hidden = imPaths.length > 0;
    const cnt = $('#im-count');
    if (cnt) cnt.textContent = imPaths.length;
    const tag = $('#im-kind');
    if (tag) {
      const nF = imPaths.filter(p => !IMG_RE.test(p)).length;   // 多半是文件夹
      if (!imPaths.length) { tag.hidden = true; }   // 空的时候下面那框已经说清楚了，别重复
      else if (nF) { tag.textContent = `含 ${nF} 个文件夹`; tag.className = 'kindtag ok'; tag.hidden = false; }
      else { tag.hidden = true; }   // 都是图片时，右边"4 张 · 108 KB"已经说清楚了
    }
    refreshImgSize();
    if (!imList) return;
    imList.innerHTML = '';
    imPaths.forEach((p, i) => {
      const li = document.createElement('li');
      const grip = document.createElement('span');
      grip.className = 'grip';
      grip.textContent = '⋮⋮';
      grip.title = '按住拖，换这一条的先后';
      const idx = document.createElement('span');
      idx.className = 'idx'; idx.textContent = i + 1;
      const img = document.createElement('img');
      img.className = 'th'; img.src = thumbUrl(p); img.alt = '';
      img.onerror = () => { img.style.visibility = 'hidden'; };
      const fn = document.createElement('span');
      fn.className = 'fn';
      fn.textContent = p.split(/[\\/]/).pop();
      fn.title = p;
      const rm = document.createElement('button');
      rm.className = 'rm'; rm.textContent = '×'; rm.title = '拿掉';
      rm.onclick = () => { imPaths.splice(i, 1); renderImg(); };
      li.append(grip, idx, img, fn, rm);
      imList.appendChild(li);
    });
  }

  pointerSort(imList, { handle: '.grip', arr: () => imPaths, after: () => renderImg() });

  const IMG_EXT = 'jpg,jpeg,png,bmp,gif,tif,tiff,webp,heic';
  async function addImgs(kind) {
    let j;
    if (kind === 'folder') {
      const d = await dirPick({ mode: 'folder' });
      const dir = (d.paths || [])[0];
      if (!dir) return false;
      const r = await api('/api/ls', { path: dir, files: 1, ext: IMG_EXT, recursive: 1 });
      j = { paths: (r.files || []).map(f => f.path) };
    } else {
      j = await dirPick({ mode: 'files', ext: IMG_EXT });
    }
    const paths = j.paths || [];
    if (!paths.length) return false;
    paths.forEach(p => { if (!imPaths.includes(p)) imPaths.push(p); });
    renderImg();
  paintRange($('#im-q'));
    log(`加进来 ${paths.length} 项`);
    return true;
  }

  on('#im-add', 'click', async () => {
    try { await addImgs('files'); } catch (e) { log(`添加图片：${e.message}`, 'l-err'); }
  });
  on('#im-dir', 'click', async () => {
    try { await addImgs('folder'); } catch (e) { log(`添加文件夹：${e.message}`, 'l-err'); }
  });
  on('#im-clear', 'click', () => { imPaths.length = 0; renderImg(); });
  // 质量条只对 JPG / TIF 有用；PNG、BMP、GIF 拖它也不变，直接灰掉
  function imQLock() {
    const to = (($('#im-to') || {}).value || 'jpg').toLowerCase();
    const q = $('#im-q');
    const lab = $('#im-qv');
    if (!q) return;
    const mute = to === 'png' || to === 'bmp' || to === 'gif';
    q.disabled = mute;
    if (lab) lab.textContent = mute ? '不适用' : q.value;
    q.style.opacity = mute ? '.45' : '';
  }
  on('#im-to', 'change', () => { imQLock(); paintEst(); });
  imQLock();
  on('#im-side', 'input', () => paintEst());
  on('#im-q', 'input', (e) => {
    const v = $('#im-qv'); if (v) v.textContent = e.target.value;
    paintRange(e.target);
    paintEst();
  });

  async function doImg() {
    if (!imPaths.length) { log('先把图片加进来', 'l-err'); return; }
    const to = ($('#im-to') || {}).value || 'jpg';
    const side = parseInt(($('#im-side') || {}).value || '0', 10) || 0;
    const q = parseInt(($('#im-q') || {}).value || '88', 10) || 88;
    log(`开始处理 ${imPaths.length} 项 → ${to.toUpperCase()}${side ? '，最长边 ' + side : ''}`);
    await run('图片处理', async () => {
      const j = await api('/api/img', { paths: imPaths, to, side, quality: q });
      if (j.log) {
        const lines = j.log.split('\n').map(s => s.trim()).filter(Boolean);
        const bad = lines.filter(s => s.startsWith('[失败]') || s.startsWith('跳过'));
        if (bad.length) bad.slice(0, 3).forEach(s => log(s, 'l-err'));
      }
      let tail = `共 ${j.count} 张 → ${j.to.toUpperCase()}`;
      if (j.before && j.after) {
        const b = j.before, af = j.after;
        const pct = b > 0 ? (100 - af / b * 100) : 0;
        tail += `，${size(b)} → ${size(af)}` + (pct > 0 ? `（小了 ${pct.toFixed(0)}%）` : '');
      }
      if (j.outdir) tail += `\n[输出] ${j.outdir}`;
      else if (j.count) {
        const say = (j.log || '').split('\n').map(x => x.trim()).filter(Boolean).join(' ');
        tail += `\n[说明] ${say || '没有生成新文件，原图保持不动'}`;
      }
      return tail;
    });
  }

  /* ---------- 导航 ---------- */

  const META = {
    batch:  ['批量处理', '合并文档、批量改名、批量建文件夹。'],
    merge:  ['合并文档', ''],      // 容器页里的子页，只用来显示名字，不在导航里
    unzip:  ['解压', ''],
    vault:  ['加密保险柜', '把东西锁成一个文件，输密码或者恢复码都能开。'],
    rename: ['批量改名', '选好规则，改之前先给你看一遍。'],
    arc:    ['压缩解压', '打包和解压，zip / 7z / rar 都行。'],
    ocr:    ['文字识别', '图片和 PDF 都能认成文字，认出来直接改、直接复制。'],
    imggroup: ['图片分组', '整页图片按表头切成一组一组，数出每组几张，能按组改名。'],
    convert:['格式转换', '音乐、视频换格式，文档转 PDF，图片转格式、改尺寸。'],
    mkdir:  ['批量建文件夹', '一行一个，序号可以自动展开。'],
    compare:['文件校对 / 对比', '一份文件查标点、序号、空缺等问题；两份文件比出差异，一行一行告诉你。'],
    bind:   ['装订检测', '看扫描页四周白边够不够装订，逐页告诉你哪一页会切到字。'],
    scan:   ['文件夹扫描', '看清一个文件夹到底被什么占着。'],
    split:  ['拆分', '一个 PDF 拆成多个，按页、按份数都行。'],
    fill:   ['表格互填', 'Word 表格和 Excel 按表头对应互相填。'],
    settings: ['设置', '外观、插件、导出位置，都在这儿。'],
  };

  /* ---------- 首屏三个快捷入口：最近用过的，新的排前面 ---------- */
  const NAV_ICON = {
    batch: 'i-merge', vault: 'i-vault', arc: 'i-unzip', convert: 'i-audio',
    split: 'i-split', fill: 'i-table',
    scan: 'i-scan', settings: 'i-gear',
  };
  let g_page = 'batch';        // 当前停在哪一页
  let g_sub = 'merge';         // 批量处理里停在哪一格

  function switchSub(boxId, tab, onClass) {
    const box = $(boxId);
    if (!box) return;
    box.querySelectorAll('.subpage').forEach(d => {
      d.classList.toggle('is-on', d.id === onClass);
    });
    box.querySelectorAll('.seg-btn:not([data-fmt])').forEach(b => {
      b.classList.toggle('is-on', b.dataset.btab === tab || b.dataset.atab === tab
        || b.dataset.stab === tab || b.dataset.ctab === tab || b.dataset.itab === tab);
    });
  }

  /* 保险柜页不留痕迹：密码、柜子路径、要锁的路径、恢复码，切走就抹掉。
     别人凑过来点两下也看不到你上次锁了什么。 */
  function vaultWipe() {
    ['#v-pw', '#vo-pw', '#v-paths', '#vo-box', '#vo-rec'].forEach(sel => {
      const el = $(sel);
      if (el) el.value = '';
    });
    const rec = $('#v-rec');
    if (rec) rec.hidden = true;
    const code = $('#v-rec-code');
    if (code) code.textContent = '';
    // 运行记录里那条"保险柜建好了：E:\...\xxx.fvault"也别留着给旁人看
    const last = $('#dock-last');
    if (last && /保险柜|柜子|\.fvault/i.test(last.textContent || '')) {
      last.textContent = '保险柜：明细已收起，不留在界面上';
      last.classList.remove('bad');
    }
    const logBox = $('#log');
    if (logBox) {
      [...logBox.children].forEach(li => {
        if (/保险柜|柜子|\.fvault/i.test(li.textContent || '')) li.remove();
      });
    }
    $$('#p-vault .inp-wrap.has-x').forEach(w => w.classList.remove('has-x'));
  }

  /* 打包/解压页的密码框同样用完即清：打包成功后、切走页面时都不留明文。 */
  function pwWipe() {
    ['#zip-pw', '#uz-pw'].forEach(sel => {
      const el = $(sel);
      if (el) el.value = '';
    });
  }

  // 路径框跟着内容长：一句话就一行高（跟按钮齐平），一行一个路径往上加，最多六行再自己滚
  function agPath(el) {
    if (!el || !el.classList || !el.classList.contains('pathbox')) return;
    el.style.height = '';                       // 先交回样式表：一行的时候就按 36 走，跟按钮齐平
    const cs = getComputedStyle(el);
    const lh = parseFloat(cs.lineHeight) || 20;
    const pad = (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0);
    const max = lh * 6 + pad + 2;
    const need = (el.scrollHeight || 0) + 2;    // scrollHeight 不含上下边框
    if (need > 38) {                            // 两行以上才自己长
      el.style.height = Math.min(need, max) + 'px';
      el.style.overflowY = need > max ? 'auto' : 'hidden';
    } else {
      el.style.overflowY = 'hidden';
    }
  }
  function agAll() { document.querySelectorAll('textarea.pathbox').forEach(agPath); }
  document.addEventListener('input', e => agPath(e.target));
  document.addEventListener('focusin', e => agPath(e.target));

  function go(page) {
    if (page && page !== 'vault') vaultWipe();
    if (page) pwWipe();
    if (page && page !== 'scan') resetScan();   // 去了别的功能，上次的扫描结果就别留着了
    if (page) g_page = page;
    $$('.nav-item').forEach(a => a.classList.toggle('is-on', a.dataset.page === page));
    $$('.page').forEach(s => s.classList.toggle('is-on', s.id === 'p-' + page));
    const [t] = META[page] || ['', ''];
    if ($('#page-title')) $('#page-title').textContent = trText(t);

    // 进去就用第一格
    if (page === 'batch') { if (!g_sub || ['merge','rename','mkdir','delete'].indexOf(g_sub) < 0) g_sub = 'merge'; switchSub('#p-batch', g_sub, 'p-' + g_sub); }
    if (page === 'arc') { g_sub = 'unzip'; switchSub('#p-arc', 'unzip', 'sp-unzip'); }
    if (page === 'convert') {
      switchSub('#p-convert', g_ctab, 'cv-' + (g_ctab === 'topdf' ? 'pdf' : g_ctab));
    }
    if (page === 'split') { switchSub('#p-split', 'pdf', 's-pdf'); }

    // 走到这页才去问识别引擎在不在，顺带把"为什么没有这一页"说清楚
    if (page === 'ocr' && typeof ocEngine === 'function') setTimeout(ocEngine, 30);

    const sc = $('.scroll');
    if (sc) sc.scrollTop = 0;
    dockAlign();                              // 这一页有没有滚动条，决定了记录条右边该留多少
    // 刚显示出来的滑块才有真实宽度，翻页后补画一次填充
    requestAnimationFrame(() => {
      paintRanges(document.querySelectorAll('.page.is-on input[type=range]'));
      agAll();                                // 拖进来的路径、上次留下的路径，按内容把框撑到该有的高度
    });
  }

  // 子菜单切换
  $$('[data-vtab]').forEach(b => b.addEventListener('click', () => {
    ['#v-pw', '#vo-pw', '#vo-rec'].forEach(sel => { const el = $(sel); if (el) el.value = ''; });
    const rec = $('#v-rec'); if (rec) rec.hidden = true;
  }));

  // 刚打开界面时先抹一遍：浏览器有时会把上次的表单值恢复出来
  setTimeout(vaultWipe, 0);
  window.addEventListener('pagehide', vaultWipe);
  // 故意不在"切到别的程序"时清：那样你正去复制恢复码，回来密码就没了

  $$('[data-btab]').forEach(b => b.addEventListener('click', () => {
    g_sub = b.dataset.btab;
    switchSub('#p-batch', g_sub, 'p-' + g_sub);
  }));
  $$('[data-stab]').forEach(b => b.addEventListener('click', () => {
    const tab = b.dataset.stab;
    const box = b.closest('.page');
    const boxId = box && box.id === 'p-fill' ? '#p-fill' : '#p-split';
    switchSub(boxId, tab, 's-' + tab);
  }));
  let g_ctab = 'audio';      // 格式转换里停在哪一格，切走再回来还在原处
  try {                      // 链接里带了 ?ctab=text 就直接落那一格
    const _c = new URLSearchParams(location.search).get('ctab');
    if (['any', 'audio', 'topdf', 'img', 'text'].includes(_c)) g_ctab = _c;
  } catch (e) { /* 老浏览器不支持就算 */ }
  $$('[data-ctab]').forEach(b => b.addEventListener('click', () => {
    g_ctab = b.dataset.ctab;
    switchSub('#p-convert', b.dataset.ctab,
              'cv-' + (b.dataset.ctab === 'topdf' ? 'pdf' : b.dataset.ctab));
  }));
  $$('[data-atab]').forEach(b => b.addEventListener('click', () => {
    const t = b.dataset.atab;
    g_sub = t === 'zip' ? 'zip' : 'unzip';
    switchSub('#p-arc', t, t === 'zip' ? 'sp-zip' : 'sp-unzip');
  }));

  $$('.nav-item').forEach(a => a.addEventListener('click', () => go(a.dataset.page)));

  // 地址里带 ?page=split 就直接进那个功能，方便做快捷方式和截图
  try {
    const qp = new URLSearchParams(location.search).get('page');
    if (qp && document.getElementById('p-' + qp)) setTimeout(() => go(qp), 0);
  } catch (e) {}

  /* 说明里的邮箱：点了直接复制到剪贴板（机器上不一定有邮件程序） */
  $$('.doc-help .mail').forEach(el => el.addEventListener('click', async ev => {
    ev.preventDefault();
    const addr = el.dataset.mail || el.textContent.trim();
    let ok = false;
    try { await navigator.clipboard.writeText(addr); ok = true; }
    catch (e) {
      try {
        const ta = document.createElement('textarea');
        ta.value = addr;
        ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select();
        ok = document.execCommand('copy');
        ta.remove();
      } catch (_) {}
    }
    const mask = $('#doc-mask');        // 收起说明，让底下的结果能看见
    if (mask) mask.classList.remove('is-on');
    const prefix = ok ? '邮箱已复制：' : '复制失败，手动抄一下：';
    toast(prefix + addr);
  }));

  /* 版本说明一个版本一长串，看着累：条数很多时才折起来 */
  (function foldChangelog() {
    const body = document.querySelector('#doc-mask .doc-body');
    if (!body) return;
    body.querySelectorAll('h3').forEach(h => {
      // 只管版本号那几段（1.1、1.0…），功能清单不折
      if (!/^\s*\d+(\.\d+)+\s*$/.test(h.textContent || '')) return;
      let ul = h.nextElementSibling;
      while (ul && ul.tagName !== 'UL') ul = ul.nextElementSibling;
      if (!ul) return;
      const lis = [...ul.children].filter(x => x.tagName === 'LI');
      if (lis.length <= 12) return;   // 2.3 起每条只写一行，整段放得下就不再折
      const rest = lis.slice(3);
      rest.forEach(li => li.classList.add('fold-item'));
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'fold-more';
      const setLabel = open => {
        btn.textContent = open ? '收起' : '展开';
        btn.title = open ? '收起来' : `还有 ${rest.length} 条`;
        rest.forEach(li => { li.hidden = !open; });
        btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      };
      setLabel(false);
      btn.addEventListener('click', () => setLabel(btn.getAttribute('aria-expanded') !== 'true'));
      ul.after(btn);
    });
  })();

  /* 版本号点开说明书 */
  (function () {
    const mask = $('#doc-mask');
    if (!mask) return;
    const open = () => mask.classList.add('is-on');
    const shut = () => mask.classList.remove('is-on');
    const v = $('#ver');
    if (v) { v.style.cursor = 'pointer'; v.addEventListener('click', open); }
    const rv = $('#rm-ver');                    // 左下「v2.1 · ZACRE」也走同一套
    if (rv) rv.addEventListener('click', open);
    const c = $('#doc-close');
    if (c) c.addEventListener('click', shut);
    mask.addEventListener('click', e => { if (e.target === mask) shut(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') shut(); });
  })();

  /* ---------- 回车 = 确定 ----------
     ① 打开的模态弹窗里，回车点它的主确定按钮（知道了 / 解出来 / 就选这个）。
     ② 主页面只给密码 / 凭证框开回车：填完密码直接提交对应的加密 / 解锁 / 加密打包。
        其余主页面参数框（路径、序号、模板、页码等）回车不触发，一律点按钮——
        那些是批处理、加解密，填表中途误按回车容易直接跑起来。
     已有自己回车行为的框（目录跳转、筛选、命令、动态密码框），以及勾选/滑块/多行文本/下拉，这里不抢。 */
  const PW_SUBMIT = {
    'v-pw': 'vault',        // 保险柜加密
    'vo-pw': 'vaultopen',   // 解锁密码
    'vo-rec': 'vaultopen',  // 解锁恢复码
    'zip-pw': 'zipmake',    // 加密打包
  };
  document.addEventListener('keydown', e => {
    if (e.key !== 'Enter' || e.repeat) return;
    const t = e.target;
    if (!t || !t.closest) return;
    const tag = t.tagName;
    if (tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (t.closest('.ask-mask')) return;                              // 动态密码框自带回车/取消
    if (t.closest('#dir-path,#dir-find,#uz-q,#con-cmd')) return;     // 专用框自有回车行为
    if (tag === 'INPUT' && /^(checkbox|radio|range|number)$/.test(t.type)) return;
    if (e.defaultPrevented) return;

    // ① 静态弹窗：点弹窗里的主确定按钮
    const mask = document.querySelector('.doc-mask.is-on');
    if (mask) {
      const btn = mask.querySelector('.btn.primary:not([disabled])');
      if (btn) { e.preventDefault(); btn.click(); }
      return;
    }
    // ② 主页面密码 / 凭证框：回车提交对应操作
    if (tag === 'INPUT' && PW_SUBMIT[t.id]) {
      const btn = document.querySelector(`[data-run="${PW_SUBMIT[t.id]}"]`);
      if (btn && !btn.disabled) { e.preventDefault(); btn.click(); }
    }
  });

  /* ---------- 选择框 ---------- */
  // 文件夹和文件都用自带的浏览器：系统对话框在这台机器上要走 PowerShell，
  // 等两秒，还弹成英文的「选择文件」。这里一次 scandir 把子目录和文件一起列出来。
  const dirMask = $('#dir-mask'), dirList = $('#dir-list'), dirPath = $('#dir-path');
  const dirDrives = $('#dir-drives'), dirNote = $('#dir-note'), dirFind = $('#dir-find');
  const dirOkBtn = $('#dir-ok'), dirTitle = $('#dir-title');
  let dirCur = '', dirParent = '', dirTarget = null;
  let dirMode = 'folder', dirExt = '', dirDirs = [], dirFiles = [], dirTotal = 0;
  let dirResolve = null;
  const dirSel = new Set();

  function dirFoot() {
    if (dirMode === 'files') {
      dirOkBtn.textContent = dirSel.size ? `选这 ${dirSel.size} 个` : '选文件';
      dirNote.textContent = `${dirDirs.length} 个文件夹 · ${dirTotal} 个文件`
        + (dirTotal > dirFiles.length ? `（只列了前 ${dirFiles.length} 个，用筛选框缩小）` : '')
        + (dirSel.size ? ` · 已选 ${dirSel.size}` : '');
    } else {
      dirOkBtn.textContent = '就选这个';
      dirNote.textContent = (dirCur ? `当前 ${dirCur} · ` : '') + `${dirDirs.length} 个文件夹`
        + (dirCur ? '' : '（点上面一个盘）');
    }
  }

  function dirPaint() {
    const kw = ((dirFind && dirFind.value) || '').trim().toLowerCase();
    dirList.innerHTML = '';
    const ds = dirDirs.filter(d => !kw || d.name.toLowerCase().includes(kw));
    const fs = dirMode === 'files'
      ? dirFiles.filter(f => !kw || f.name.toLowerCase().includes(kw))
      : [];
    if (!ds.length && !fs.length) {
      const e = document.createElement('div');
      e.className = 'dir-empty';
      e.textContent = dirCur ? (kw ? '没有匹配的' : '这里是空的') : '没有可用的盘';
      dirList.appendChild(e);
      return;
    }
    ds.forEach(it => {
      const row = document.createElement('div');
      row.className = 'dir-row';
      row.innerHTML = '<svg class="se-ico"><use href="#i-folder"/></svg>';
      const nm = document.createElement('span');
      nm.className = 'nm';
      nm.textContent = it.name;
      const go = document.createElement('span');
      go.className = 'go';
      go.textContent = '进入';
      row.append(nm, go);
      row.addEventListener('click', () => dirGo(it.path));
      dirList.appendChild(row);
    });
    fs.forEach(it => {
      const row = document.createElement('div');
      row.className = 'dir-row' + (dirSel.has(it.path) ? ' is-sel' : '');
      row.innerHTML = '<svg class="se-ico"><use href="#i-file"/></svg>';
      const nm = document.createElement('span');
      nm.className = 'nm';
      nm.textContent = it.name;
      nm.title = it.path;
      const sz = document.createElement('span');
      sz.className = 'go';
      sz.textContent = size(it.size);
      row.append(nm, sz);
      row.addEventListener('click', () => {
        if (dirSel.has(it.path)) dirSel.delete(it.path);
        else dirSel.add(it.path);
        row.classList.toggle('is-sel', dirSel.has(it.path));
        dirFoot();
      });
      dirList.appendChild(row);
    });
  }

  async function dirGo(p) {
    try {
      const body = { path: p || '' };
      if (dirMode === 'files') {
        body.files = 1;
        if (dirExt) body.ext = dirExt;
      }
      const j = await api('/api/ls', body);
      dirCur = j.path || '';
      dirParent = j.parent || '';
      dirPath.value = dirCur;
      dirDirs = j.dirs || [];
      dirFiles = j.files || [];
      dirTotal = j.file_total || dirFiles.length;
      if (!dirCur) dirDirs = (j.drives || []).map(d => ({ name: d, path: d }));
      dirDrives.innerHTML = '';
      (j.drives || []).forEach(d => {
        const b = document.createElement('button');
        b.textContent = d;
        b.classList.toggle('is-on', !!dirCur && dirCur.toUpperCase().startsWith(d.toUpperCase()));
        b.addEventListener('click', () => dirGo(d));
        dirDrives.appendChild(b);
      });
      placesPaint('#dir-places', async pth => {
        await dirGo(pth);
        const nm = (PLACES.find(x => x.path === pth) || {}).name || pth;
        dirNote.textContent = dirMode === 'folder'
          ? `已跳到「${nm}」，点右下角就选这个`
          : `已跳到「${nm}」，点文件挑`;
        $('#dir-places').querySelectorAll('button')
          .forEach(x => x.classList.toggle('is-on', x.title === pth));
      });
      dirPaint();
      dirFoot();
    } catch (e) {
      dirNote.textContent = e.message;
      log('浏览目录：' + e.message, 'l-err');
    }
  }

  function dirOpen(btn) {
    dirTarget = btn;
    dirMode = btn.dataset.pick === 'files' ? 'files' : 'folder';
    dirExt = btn.dataset.ext || '';
    dirSel.clear();
    if (dirFind) dirFind.value = '';
    if (dirTitle) dirTitle.textContent = dirMode === 'files' ? '选文件（点一下选中，再点取消）' : '选一个文件夹';
    const t = document.getElementById(btn.dataset.target);
    let start = ((t && t.value) || '').trim().split('\n')[0].trim();
    if (start && !/^[A-Za-z]:|^[\\/]|^\\\\/.test(start)) start = '';
    // 框里存的是上次挑的那个文件，从它所在的文件夹开始找，别再拿文件当目录
    if (start && /\.[a-z0-9]{1,6}$/i.test(start) && !/[/\\]$/.test(start)) {
      start = start.replace(/[/\\][^/\\]*$/, '');
    }
    if (!start) { try { start = localStorage.getItem('ftb.lastDir') || ''; } catch (e) {} }
    dirMask.classList.add('is-on');
    dirGo(start);
  }

  // 代码里要"弹一下让用户挑"也走这里，不再叫系统框
  function dirPick(opts) {
    return new Promise(resolve => {
      dirResolve = resolve;
      dirTarget = null;
      dirMode = (opts && opts.mode) === 'files' ? 'files' : 'folder';
      dirExt = (opts && opts.ext) || '';
      dirSel.clear();
      if (dirFind) dirFind.value = '';
      if (dirTitle) dirTitle.textContent = dirMode === 'files'
        ? '选文件（点一下选中，再点取消）' : '选一个文件夹';
      dirMask.classList.add('is-on');
      dirGo((opts && opts.start) || '');
    });
  }

  function dirClose(result) {
    dirMask.classList.remove('is-on');
    dirCur = ''; dirParent = ''; dirTarget = null;
    dirSel.clear();
    if (dirResolve) {
      const r = dirResolve;
      dirResolve = null;
      r(result || { paths: [] });
    }
  }

  on('#dir-up', 'click', () => dirGo(dirParent || ''));
  on('#dir-cancel', 'click', dirClose);
  on('#dir-x', 'click', dirClose);
  on('#dir-mask', 'click', e => { if (e.target === dirMask) dirClose(); });
  on('#dir-path', 'keydown', e => { if (e.key === 'Enter') dirGo(dirPath.value.trim()); });
  if (dirFind) dirFind.addEventListener('input', () => { dirPaint(); dirFoot(); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && dirMask.classList.contains('is-on')) dirClose();
  });

  on('#dir-ok', 'click', () => {
    if (dirMode === 'files') {
      const picked = [...dirSel];
      if (!picked.length) return log('点文件行选中，再点一次取消', 'l-err');
      const t = dirTarget ? document.getElementById(dirTarget.dataset.target) : null;
      if (t) {
        if (t.tagName === 'INPUT') t.value = picked[0];
        else {
          const has = t.value.trim();
          t.value = has ? has + '\n' + picked.join('\n') : picked.join('\n');
        }
        t.dispatchEvent(new Event('input', { bubbles: true }));
        t.dispatchEvent(new Event('change', { bubbles: true }));
      }
      try { localStorage.setItem('ftb.lastDir', dirCur); } catch (e) {}
      if (!t) log(`已加入 ${picked.length} 个文件`, 'l-ok');
      const sizes = picked.map(p => ((dirFiles.find(f => f.path === p) || {}).size) || 0);
      dirClose({ paths: picked, sizes });
      return;
    }
    const v = dirCur || (dirPath.value || '').trim();
    if (!v) return log('先挑一个文件夹', 'l-err');
    const t = dirTarget ? document.getElementById(dirTarget.dataset.target) : null;
    const selfBox = $('#rn-self');
    if (t && t.id === 'rn-folder' && selfBox && selfBox.checked) {
      const ta = $('#rn-files');
      if (ta) {
        const have = ta.value.split('\n').map(x => x.trim()).filter(Boolean);
        if (!have.includes(v)) have.push(v);
        ta.value = have.join('\n');
        ta.dispatchEvent(new Event('change', { bubbles: true }));
        log(`已加入文件夹：${v.split(/[/\\]/).pop()}`, 'l-ok');
      }
      try { localStorage.setItem('ftb.lastDir', v); } catch (e) {}
      dirClose({ paths: [v] });
      return;
    }
    if (t) {
      t.value = v;
      t.dispatchEvent(new Event('input', { bubbles: true }));
      t.dispatchEvent(new Event('change', { bubbles: true }));
    }
    try { localStorage.setItem('ftb.lastDir', v); } catch (e) {}
    dirClose({ paths: [v] });
  });

  /* 输入框里的 ×：有内容才出现，点一下清空 */
  function xSync(id) {
    const el = document.getElementById(id);
    if (!el) return;
    const btn = document.querySelector(`.x-clear[data-clear="${id}"]`);
    if (btn) btn.hidden = !el.value.trim();
  }
  $$('.x-clear').forEach(b => {
    const el = document.getElementById(b.dataset.clear);
    if (!el) return;
    b.addEventListener('click', () => {
      el.value = '';
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
      xSync(b.dataset.clear);
      el.focus();
    });
    el.addEventListener('input', () => xSync(b.dataset.clear));
    el.addEventListener('change', () => xSync(b.dataset.clear));
    xSync(b.dataset.clear);
  });

  $$('[data-pick]').forEach(btn => {
    btn.addEventListener('click', () => dirOpen(btn));
    // 路径框支持直接粘贴磁盘路径：去引号后回填，触发预览/校验
    const t = document.getElementById(btn.dataset.target);
    if (t && !t.dataset.pasteBound) {
      t.dataset.pasteBound = '1';
      t.addEventListener('paste', e => {
        const txt = (e.clipboardData || window.clipboardData).getData('text');
        if (!txt) return;
        const clean = txt.trim().replace(/^["']+|["']+$/g, '');
        if (/[\\/]|^[A-Za-z]:|\.[A-Za-z0-9]+$/.test(clean)) {
          e.preventDefault();
          t.value = clean;
          t.dispatchEvent(new Event('input', { bubbles: true }));
          t.dispatchEvent(new Event('change', { bubbles: true }));
        }
      });
    }
  });

  /* 全站的框都带一个 ×：有字才冒出来，点一下清空。
     已经手写了 .x-clear 的（填表那两个）跳过，别叠两层。 */
  function xWrapAll() {
    const sel = 'input[type=text], input[type=number], input:not([type]), textarea';
    $$(sel).forEach(inp => {
      if (inp.dataset.xw) return;
      if (inp.id === 'bind-pos') return;      // 只填序号的窄框，别叠个叉
      if (inp.id === 'bind-loosepct') return; // 百分比设置，叉没意义
      if (inp.closest('.inp-wrap')) { inp.dataset.xw = '1'; return; }
      if (inp.disabled || inp.readOnly || inp.hidden) return;   // 藏着的别包，包了会白占一块宽度
      const wrap = document.createElement('span');
      wrap.className = 'inp-wrap' + (inp.tagName === 'TEXTAREA' ? ' is-ta' : '');
      inp.parentNode.insertBefore(wrap, inp);
      wrap.appendChild(inp);
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'x-clear';
      b.textContent = '×';
      b.title = '清空';
      b.hidden = !inp.value;
      b.addEventListener('click', e => {
        e.preventDefault();
        e.stopPropagation();
        inp.value = '';
        inp.dispatchEvent(new Event('input', { bubbles: true }));
        inp.dispatchEvent(new Event('change', { bubbles: true }));
        b.hidden = true;
        inp.focus();
      });
      wrap.appendChild(b);
      inp.dataset.xw = '1';
      inp.addEventListener('input', () => { b.hidden = !inp.value; });
      inp.addEventListener('change', () => { b.hidden = !inp.value; });
    });
  }
  xWrapAll();

  /* 代码里直接赋值不会触发 input，隔一会儿对一遍显隐，几十个节点不心疼 */
  setInterval(() => {
    $$('[data-xw]').forEach(inp => {
      const b = inp.parentNode && inp.parentNode.querySelector('.x-clear');
      if (b) b.hidden = !inp.value || inp.disabled;
    });
  }, 700);

  /* 桌面 / 文档 / 下载：两个地方都用，取一次就够 */
  let PLACES = null;
  async function placesGet() {
    if (PLACES) return PLACES;
    try { PLACES = (await api('/api/places')).places || []; }
    catch (e) { PLACES = []; }
    return PLACES;
  }
  async function placesPaint(box, onPick) {
    const el = typeof box === 'string' ? $(box) : box;
    if (!el) return;
    const list = await placesGet();
    el.innerHTML = '';
    list.forEach(p => {
      const b = document.createElement('button');
      b.textContent = p.name;
      b.title = p.path;
      b.addEventListener('click', () => onPick(p.path));
      el.appendChild(b);
    });
    if (!list.length) el.hidden = true;
  }

  /* ---------- 设置 ---------- */
  const ST_KEY = 'ftb.settings';
  const ST = { theme: 'light', accent: '#12a594', dark: '#0e8b7d', out: '', bubble: true };

  function stLoad() {
    try { Object.assign(ST, JSON.parse(localStorage.getItem(ST_KEY) || '{}')); } catch (e) {}
  }
  function stSave() {
    try { localStorage.setItem(ST_KEY, JSON.stringify(ST)); } catch (e) {}
  }
  function stRgb(h) {
    const t = String(h || '#12a594').replace('#', '');
    return [parseInt(t.slice(0, 2), 16) || 0, parseInt(t.slice(2, 4), 16) || 0,
            parseInt(t.slice(4, 6), 16) || 0];
  }
  function stApply() {
    const dark = ST.theme === 'dark';
    document.body.classList.toggle('dark', dark);
    const root = document.documentElement.style;
    const [r, g, b] = stRgb(ST.accent);
    root.setProperty('--brand', ST.accent);
    root.setProperty('--brand-2', ST.dark || ST.accent);
    root.setProperty('--brand-rgb', `${r},${g},${b}`);
    // 暗色下要一个提亮版，否则在深底上看不清
    const lt = [0, 1, 2].map(i => Math.round([r, g, b][i] * .45 + 255 * .55));
    root.setProperty('--brand-lt', `rgb(${lt[0]},${lt[1]},${lt[2]})`);
    root.setProperty('--brand-bg', `rgba(${r},${g},${b},${dark ? .18 : .10})`);
    root.setProperty('--card', dark ? '#1a2430' : '#ffffff');
  }
  function stSync() {
    $$('#st-theme .seg-btn').forEach(b => b.classList.toggle('is-on', b.dataset.theme === ST.theme));
    $$('#st-accent .sw').forEach(b => b.classList.toggle('is-on', b.dataset.color === ST.accent));
    const out = $('#st-out');
    if (out && !out.value) out.value = ST.out || '';
  }
  let plugOn = {};   // key → 是否已装，图片页的格式选项要按它来放
  async function stPlugins() {
    const box = $('#st-plugins');
    if (!box) return;
    box.textContent = '正在检测…';
    try {
      const j = await api('/api/caps');
      const items = (j.plugins && j.plugins.items) || [];
      box.innerHTML = '';
      plugOn = {};
      items.forEach(it => { plugOn[it.key] = !!it.on; });
      const canMg = !!plugOn.magick;
      const mgGroup = $('#im-to .mg-only');
      if (mgGroup) {
        // 没装 ImageMagick 时整组隐藏（WEBP/PSD 等 Windows 内置 GDI+ 不支持），
        // 不能只灰着让用户选了才报错；若当前选中的正是扩展格式，回退到 JPG。
        mgGroup.disabled = !canMg;
        mgGroup.hidden = !canMg;
        if (!canMg) {
          const imSel = $('#im-to');
          if (imSel && mgGroup.querySelector('option[value="' + imSel.value + '"]')) {
            imSel.value = 'jpg';
          }
        }
      }
      const live = items.filter(i => i.on);
      const miss = items.filter(i => !i.on);
      if (!items.length) { box.textContent = '这台机器没认出能借用的软件，内置的照样能用。'; return; }

      const row = it => {
        const d = document.createElement('div');
        d.className = 'plug' + (it.on ? ' on' : '');
        const dot = document.createElement('span'); dot.className = 'dot';
        const nm = document.createElement('span'); nm.className = 'nm'; nm.textContent = it.name;
        const v = document.createElement('span'); v.className = 'v';
        v.textContent = it.on ? trText('已在用') : trText('没装');
        const tabs = document.createElement('span'); tabs.className = 'tabs';
        tabs.textContent = trText('用在：') + (it.tabs || '');
        const g2 = document.createElement('span'); g2.className = 'gain'; g2.textContent = it.gain || '';
        d.append(dot, nm, v, tabs, g2);
        if (it.on && it.where && /[\\/]/.test(it.where)) {
          const w = document.createElement('span'); w.className = 'path'; w.textContent = it.where;
          d.appendChild(w);
        }
        return d;
      };

      const sum = document.createElement('p'); sum.className = 'plug-sum';
      sum.textContent = live.length
        ? trtpl('认到 {0} 个，已经在下面这些功能里顶上了 —— 不用另外打开它们，也不用在这里点开关。', live.length)
        : trText('一个都没装，内置引擎照样能用；下面几个装了会自动接管对应功能。');
      box.appendChild(sum);
      live.forEach(it => box.appendChild(row(it)));

      if (miss.length) {
        const det = document.createElement('details');
        det.className = 'plug-more';
        const sm = document.createElement('summary');
        sm.textContent = trtpl('还差 {0} 个能力，装了自动生效（点开看能多干什么）', miss.length);
        det.appendChild(sm);
        miss.forEach(it => det.appendChild(row(it)));
        box.appendChild(det);
      }
    } catch (e) {
      box.textContent = '检测不了：' + e.message;
    }
  }



  stLoad(); stApply(); stSync();
  $$('#st-theme .seg-btn').forEach(b => b.addEventListener('click', () => {
    ST.theme = b.dataset.theme; stSave(); stApply(); stSync();
  }));
  $$('#st-accent .sw').forEach(b => b.addEventListener('click', () => {
    ST.accent = b.dataset.color; ST.dark = b.dataset.dark; stSave(); stApply(); stSync();
  }));
  on('#st-out', 'input', () => {
    ST.out = ($('#st-out').value || '').trim();
    stSave();
  });
  // 磁盘速度：只列盘符，点一下就定那块盘
  async function dsDrives() {
    const box = $('#ds-drives');
    if (!box) return;
    let list = [];
    try { list = (await api('/api/ls', { path: '' })).drives || []; } catch (e) {}
    box.innerHTML = '';
    let busy = false;
    list.forEach(d => {
      const b = document.createElement('button');
      b.textContent = d;
      b.className = '';
      // 点一下就是这块盘：不用先选、再点开始
      b.addEventListener('click', () => {
        if (busy) return;
        busy = true;
        box.querySelectorAll('button').forEach(x => x.classList.remove('is-on'));
        b.classList.add('is-on');
        const inp = $('#sy-path');
        if (inp) { inp.value = d; inp.dispatchEvent(new Event('input', { bubbles: true })); }
        const go2 = $('#ds-run');
        if (go2) {
          go2.click();
          setTimeout(() => { busy = false; }, 800);
        } else busy = false;
      });
      box.appendChild(b);
    });
  }
  dsDrives();

  placesPaint('#st-places', pth => {
    const el = $('#st-out');
    if (!el) return;
    el.value = pth;
    el.dispatchEvent(new Event('input', { bubbles: true }));
  });
  on('#st-plug-refresh', 'click', stPlugins);
  stPlugins();

  /* ---------- 体积 ---------- */

  function size(n) {
    if (!n) return '';
    const u = ['B', 'KB', 'MB', 'GB', 'TB'];
    let i = 0, v = n;
    while (v >= 1024 && i < u.length - 1) { v /= 1024; i++; }
    return `${v < 10 && i > 0 ? v.toFixed(1) : Math.round(v)} ${u[i]}`;
  }

  /* 文档类扩展名只写一处：模板、带宏、老二进制、WPS 自家的格式都算 */
  const DOC_EXT = 'doc,docx,docm,dot,dotx,dotm,wps,wpt,rtf,odt';
  const SHEET_EXT = 'xls,xlsx,xlsm,xlt,xltx,xltm,et,ett,ods,csv';
  const PPT_EXT = 'ppt,pptx,pptm,pps,ppsx,dps,dpt';
  const OFFICE_EXT = DOC_EXT + ',' + SHEET_EXT + ',' + PPT_EXT;
  const ttSet = x => x.split(',').map(v => '.' + v);
  const DOC_SET = ttSet(DOC_EXT);
  const SHEET_SET = ttSet(SHEET_EXT);
  const PPT_SET = ttSet(PPT_EXT);

  /* ---------- 合并文档：放进来自己认格式 ---------- */

  const KIND_BY_EXT = {};
  DOC_EXT.split(',').forEach(e => { KIND_BY_EXT[e] = 'word'; });
  SHEET_EXT.split(',').forEach(e => { KIND_BY_EXT[e] = 'xlsx'; });
  KIND_BY_EXT.pdf = 'pdf';
  const KIND_NAME = { word: 'Word', xlsx: 'Excel', pdf: 'PDF' };

  let mfiles = [];
  const mgList = $('#mg-list');
  const mgEmpty = $('#mg-empty');
  const mgCount = $('#mg-count');
  const mgKind = $('#mg-kind');

  const extOf = (p) => (p.split('.').pop() || '').toLowerCase();

  function detectKind() {
    const kinds = new Set(mfiles.map(f => KIND_BY_EXT[extOf(f.path)]).filter(Boolean));
    if (kinds.size === 0) return null;
    if (kinds.size === 1) return [...kinds][0];
    return 'mixed';
  }

  function renderMerge() {
    if (!mgList) return;
    if (mgEmpty) mgEmpty.hidden = mfiles.length > 0;
    if (mgCount) mgCount.textContent = mfiles.length;

    const k = detectKind();
    if (mgKind) {
      if (!mfiles.length) {
        mgKind.hidden = true;                    // 空态下面已有提示，不再重复挂一句
      } else if (k === 'mixed') {
        mgKind.hidden = false;
        const tally = {};
        mfiles.forEach(f => {
          const t = KIND_BY_EXT[extOf(f.path)] || '?';
          tally[t] = (tally[t] || 0) + 1;
        });
        mgKind.textContent = '格式混了：' + Object.entries(tally)
          .map(([t, n]) => `${KIND_NAME[t] || t} ${n}`).join(' / ');
        mgKind.className = 'kindtag bad';
      } else {
        mgKind.hidden = false;
        mgKind.textContent = `${KIND_NAME[k]} × ${mfiles.length}`;
        mgKind.className = 'kindtag ok';
      }
    }

    mgList.innerHTML = '';
    mfiles.forEach((f, i) => {
      const li = document.createElement('li');
      li.dataset.i = i;
      const grip = document.createElement('span');
      grip.className = 'grip';
      grip.textContent = '⋮⋮';
      grip.title = '按住拖，换这一条的先后';

      // 文件多的时候不用拖，直接敲数字挪位置
      const idx = document.createElement('input');
      idx.type = 'number';
      idx.className = 'idx';
      idx.min = 1;
      idx.max = mfiles.length;
      idx.value = i + 1;
      idx.title = '输入数字，直接挪到第几位';
      idx.onclick = (e) => { e.stopPropagation(); idx.select(); };
      idx.onchange = () => {
        if (!idx.isConnected) return;      // 列表已经重画过，这次是余波，不理
        const to = Math.max(1, Math.min(mfiles.length, Number(idx.value) || 1)) - 1;
        if (to === i) { idx.value = i + 1; return; }
        const [moved] = mfiles.splice(i, 1);
        mfiles.splice(to, 0, moved);
        renderMerge();
      };

      const fn = document.createElement('span');
      fn.className = 'fn';
      fn.textContent = f.path.split(/[\\/]/).pop();
      fn.title = f.path;

      const fs = document.createElement('span');
      fs.className = 'fs';
      fs.textContent = size(f.size);

      const rm = document.createElement('button');
      rm.className = 'rm';
      rm.innerHTML = '<svg><use href="#i-x"/></svg>';
      rm.onclick = () => { mfiles.splice(i, 1); renderMerge(); };

      li.append(grip, idx, fn, fs, rm);
      mgList.appendChild(li);
    });
  }

  /* 拖拽调顺序：走指针事件，WebView2 里也稳 */
  pointerSort(mgList, { handle: '.grip', arr: () => mfiles, after: () => renderMerge() });

  on('#mg-add', 'click', async () => {
    try {
      const j = await dirPick({ mode: 'files', ext: DOC_EXT + ',' + SHEET_EXT + ',pdf' });
      const paths = j.paths || [];
      const sizes = j.sizes || [];
      let bad = 0;
      paths.forEach((p, i) => {
        if (!KIND_BY_EXT[extOf(p)]) { bad++; return; }
        if (mfiles.some(f => f.path === p)) return;
        mfiles.push({ path: p, size: sizes[i] || 0 });
      });
      if (bad) log(`跳过 ${bad} 个不是 Word/Excel/PDF 的文件`, 'l-dim');
      renderMerge();
    } catch (e) {
      log('加不进来：' + e.message, 'l-err');
    }
  });

  on('#mg-clear', 'click', () => { mfiles = []; renderMerge(); });

  on('[data-run="merge"]', 'click', async () => {
    const k = detectKind();
    if (mfiles.length < 2) return log('至少要 2 个文件才能合', 'l-err');
    if (k === 'mixed' || !k) return log('现在混着好几种格式，同样格式的放一起才能合', 'l-err');
    await run('合并', async () => {
      // 存哪儿不在这一页问了：跟「设置 → 导出位置」走（没设就放第一个源文件旁边，xxx_合并）
      const j = await api('/api/merge', {
        kind: k,
        files: mfiles.map(f => f.path),
      });
      return j.log;
    });
  });

  renderMerge();

  /* ---------- 全局中转站：文件 / 文件夹进回收站 ---------- */

  let trashBag = [];
  let trashPage = 1;
  const TRASH_PAGE_SIZE = 8;
  const trashList = $('#trash-list'), trashEmpty = $('#trash-empty'), trashCount = $('#trash-count');
  const trashPager = $('#trash-pager'), trashPrev = $('#trash-prev'),
        trashNext = $('#trash-next'), trashPageInfo = $('#trash-page-info');

  function renderTrash() {
    const total = trashBag.length;
    if (trashEmpty) trashEmpty.hidden = total > 0;
    if (trashCount) trashCount.textContent = trtpl('{0} 项', total);
    const badge = $('#btn-trash .trash-badge');
    if (badge) {
      badge.hidden = total === 0;
      badge.textContent = total > 99 ? '99+' : String(total);
    }
    const pages = Math.max(1, Math.ceil(total / TRASH_PAGE_SIZE));
    if (trashPage > pages) trashPage = pages;
    if (trashPage < 1) trashPage = 1;
    if (trashPager) trashPager.hidden = total === 0 || pages <= 1;
    if (trashPageInfo) trashPageInfo.textContent = `${trashPage} / ${pages}`;
    if (trashPrev) trashPrev.disabled = trashPage <= 1;
    if (trashNext) trashNext.disabled = trashPage >= pages;
    if (!trashList) return;
    trashList.innerHTML = '';
    const start = (trashPage - 1) * TRASH_PAGE_SIZE;
    trashBag.slice(start, start + TRASH_PAGE_SIZE).forEach((f, k) => {
      const i = start + k;
      const li = document.createElement('li');
      const idx = document.createElement('span');
      idx.className = 'tr-idx'; idx.textContent = i + 1;
      const fn = document.createElement('span');
      fn.className = 'fn';
      fn.textContent = f.path.split(/[\\/]/).pop();
      fn.title = f.path;
      const fs = document.createElement('span');
      fs.className = 'fs';
      fs.textContent = f.isdir
        ? (f.files != null ? `文件夹 · ${f.files} 项` : '文件夹')
        : (f.size ? size(f.size) : '文件');
      const rm = document.createElement('button');
      rm.className = 'rm';
      rm.innerHTML = '<svg><use href="#i-x"/></svg>';
      rm.onclick = () => { trashBag.splice(i, 1); refreshTrashPreview(); };
      li.append(idx, fn, fs, rm);
      li.tabIndex = 0;
      li.addEventListener('keydown', e => {
        if (e.key === 'Delete' || e.key === 'Backspace') {
          e.preventDefault();
          trashBag.splice(i, 1);
          refreshTrashPreview();
        }
      });
      trashList.appendChild(li);
    });
  }

  on('#trash-prev', 'click', () => { if (trashPage > 1) { trashPage--; renderTrash(); } });
  on('#trash-next', 'click', () => {
    const pages = Math.max(1, Math.ceil(trashBag.length / TRASH_PAGE_SIZE));
    if (trashPage < pages) { trashPage++; renderTrash(); }
  });

  async function refreshTrashPreview() {
    if (!trashBag.length) { renderTrash(); return; }
    try {
      const j = await api('/api/delete/preview', { files: trashBag.map(x => x.path) });
      const by = {};
      (j.result.items || []).forEach(it => { by[it.path] = it; });
      trashBag.forEach(f => {
        const it = by[f.path];
        if (it) { f.isdir = it.is_dir; f.files = it.files; f.bytes = it.bytes; f.msg = it.msg; }
      });
    } catch (e) { /* 预览失败不阻断选择 */ }
    renderTrash();
  }

  const trashDrawer = $('#drawer-trash');
  function openTrash(on) {
    if (!trashDrawer) return;
    trashDrawer.classList.toggle('is-open', on);
    const mask = $('#drawer-mask');
    if (mask) mask.classList.toggle('is-on', on);
    trashDrawer.setAttribute('aria-hidden', on ? 'false' : 'true');
  }
  on('#btn-trash', 'click', () => { refreshTrashPreview(); openTrash(true); });
  on('#trash-close', 'click', () => openTrash(false));

  on('#trash-delete', 'click', async () => {
    if (!trashBag.length) return log('中转站是空的', 'l-err');
    // 不再弹二次确认：中转站本身就是"待删清单"，拖进来是第一次确认，
    // 点这个红按钮是第二次。东西都还在回收站，能还原。
    await run('删除', async () => {
      const j = await api('/api/delete', { files: trashBag.map(x => x.path) });
      return j.log;
    }, { toast: true });
    trashBag = []; renderTrash();
  });

  on('#trash-clear', 'click', () => {
    if (!trashBag.length) return log('中转站是空的', 'l-err');
    // 清列表只是把待删清单倒掉，文件一个都不动，不用再问一遍
    const n = trashBag.length;
    trashBag = []; trashPage = 1; renderTrash();
    log(`中转站列表已清空（${n} 项），文件都还在原处`, 'l-ok');
  });

  // 解析序号/区间清单：1,3,5 或 1-5 或混排
  function dlNums(s) {
    const set = new Set();
    (s || '').split(/[,，;；\s]+/).forEach(seg => {
      if (!seg) return;
      const m = seg.match(/^(\d+)\s*[-~–—]\s*(\d+)$/);
      if (m) { for (let i = +m[1]; i <= +m[2]; i++) set.add(i); }
      else if (/^\d+$/.test(seg)) set.add(+seg);
    });
    return set;
  }

  // 解析点号语法：表号.右部，分号分组；表号省略=1；右部自动判别序号/区域
  function dlParseTarget() {
    const text = ($('#dl-target').value || '').trim();
    const groups = [];
    if (!text) return groups;
    text.split(/[;；]/).forEach(seg => {
      if (!seg.trim()) return;
      let sheets = [1], right = seg;
      if (seg.includes('.')) {
        const parts = seg.split('.', 2);
        const t = dlNums(parts[0]);
        if (t.size) sheets = [...t].sort((a, b) => a - b);
        right = parts[1];
      }
      const isCell = /[A-Za-z]/.test(right);
      sheets.forEach(s => groups.push({ sheet: s, right: right.trim(), isCell }));
    });
    return groups;
  }

  function dlEsc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, c =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  async function dlPreview() {
    const f = ($('#dl-file') && $('#dl-file').value.trim()) || '';
    const box = $('#dl-structure');
    if (!f) { if (box) box.hidden = true; return; }
    try {
      const j = await api('/api/delete/preview', { file: f });
      const st = j.structure;
      const axis = ($('#dl-axis') && $('#dl-axis').value) || 'rows';
      const unit = axis === 'cols' ? '列' : '行';
      const groups = dlParseTarget();
      if (st.kind === 'word') {
        const lines = (st.tables || []).map((t, i) => {
          const tg = groups.find(g => g.sheet === i + 1 && !g.isCell);
          if (!tg) return `表${i + 1}（${t.rows} 行 × ${t.cols} 列）`;
          const idxs = dlNums(tg.right);
          if (axis === 'cols') return `表${i + 1} 删${unit}：序号 ${[...idxs].sort((a, b) => a - b).join(', ')}`;
          const rows = (t.rows_text || []).filter(r => idxs.has(r.no));
          const desc = rows.map(r => `第${r.no}行「${dlEsc(r.text || '（空）')}」`).join('、');
          return `表${i + 1} 删${unit}：${desc || '序号超出范围'}`;
        });
        box.innerHTML = lines.length ? lines.join('<br>') : '这个 Word 里没有表格';
      } else {
        box.innerHTML = (st.sheets || []).map(s => {
          const sample = (s.sample || []).slice(0, 4).map(r => `第${r.no}行「${dlEsc(r.text || '（空）')}」`).join('、');
          return `表「${dlEsc(s.name)}」：${s.rows} 行 × ${s.cols} 列` + (sample ? `；首列：${sample}` : '');
        }).join('<br>');
      }
      box.hidden = false;
    } catch (e) { if (box) box.hidden = true; log(e.message, 'l-err'); }
  }
  on('#dl-file', 'change', dlResetOnFile);
  on('#dl-target', 'input', () => { dlValidate(); dlPreview(); });
  on('#dl-axis', 'change', dlPreview);

  // 换了文件：旧语法不跨类型复用，清空输入框 / 校验条 / 旧预览，再按新类型刷新
  function dlResetOnFile() {
    const target = $('#dl-target');
    const f = ($('#dl-file').value || '').trim();
    const isExcel = /\.(xlsx|xls|csv)$/i.test(f);
    if (target) {
      target.value = '';
      target.classList.remove('bad');
      target.placeholder = isExcel
        ? '1.A1:A2,B3:B5（工作表号.区域；多表 2.A1:B2;3.C1:D4）'
        : '1.1,3,5（表1 的 1/3/5 行或列）；多表 2.3-5;3.1-2';
    }
    const v = $('#dl-validate');
    if (v) { v.hidden = true; v.textContent = ''; v.style.color = ''; }
    const box = $('#dl-structure');
    if (box) box.hidden = true;
    dlPreview();
  }

  // 点号语法即时校验：类型互斥（Word 禁区域）+ 格式合法性
  function dlValidate() {
    const v = $('#dl-validate');
    const target = $('#dl-target');
    const text = (target && target.value || '').trim();
    const f = ($('#dl-file').value || '');
    const isExcel = /\.(xlsx|xls|csv)$/i.test(f);
    let msg = '';
    if (text) {
      for (const g of dlParseTarget()) {
        if (!isExcel && g.isCell) { msg = 'Word 用序号，不支持 A1 单元格区域'; break; }
        if (g.isCell) {
          g.right.split(/[,，]/).forEach(cs => {
            cs = cs.trim();
            if (cs && !/^[A-Za-z]{1,3}\d+\s*[:\-]\s*[A-Za-z]{1,3}\d+$/.test(cs)) msg = '区域格式不对：形如 A1:Z27';
          });
        } else if (/[^0-9,，;；\s\-~–—.]/.test(g.right)) {
          msg = '序号格式不对：用 1.1,3,5；多表 2.3-5;3.1-2';
        }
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

  on('[data-run="delete-doc"]', 'click', async () => {
    const f = ($('#dl-file') && $('#dl-file').value.trim()) || '';
    if (!f) return log('先选要处理的文档', 'l-err');
    const target = ($('#dl-target').value || '').trim();
    if (!target) return log('请填表/行/列/区域', 'l-err');
    const axis = $('#dl-axis').value;
    const isCell = /[A-Za-z]\d/.test(target);
    const what = isCell
      ? '清空区域内容（行列与合并保留）'
      : `按${axis === 'rows' ? '行' : '列'}删除`;
    if (!confirm(`将${what}，生成一份副本（原件保留）。继续？`)) return;
    await run('文档删除', async () => {
      const j = await api('/api/delete', { file: f, axis, target });
      return j.log;
    });
  });

  renderTrash();

  /* ---------- 文件对比 / 校对 ---------- */

  function cpSyncMode() {
    const b = ($('#cp-b') && $('#cp-b').value.trim()) || '';
    const cmp = !!b;
    const btn = $('#cp-btn-text');
    $$('#cp-checks input').forEach(c => { c.disabled = cmp; });
    const cf = $('#cp-checks-field');
    if (cf) cf.style.opacity = cmp ? '.45' : '1';
  }
  ['cp-a', 'cp-b'].forEach(id => {
    const el = $('#' + id);
    if (el) el.addEventListener('input', cpSyncMode);
  });
  cpSyncMode();

  // 大类勾选联动：勾大类=组内全勾；细项半勾时大类显示 indeterminate
  const CP_GROUPS = {
    'cp-g-basic': ['cp-punct', 'cp-seq', 'cp-space', 'cp-blank', 'cp-case', 'cp-neg'],
    'cp-g-consist': ['cp-consist', 'cp-unit', 'cp-pair', 'cp-typo'],
  };
  function cpSyncGroup(gid) {
    const g = $('#' + gid);
    if (!g) return;
    const items = CP_GROUPS[gid].map(id => $('#' + id)).filter(Boolean);
    const on = items.filter(i => i.checked).length;
    g.checked = on === items.length;
    g.indeterminate = on > 0 && on < items.length;
  }
  Object.entries(CP_GROUPS).forEach(([gid, ids]) => {
    const g = $('#' + gid);
    if (!g) return;
    g.addEventListener('change', () => {
      ids.forEach(id => { const el = $('#' + id); if (el) el.checked = g.checked; });
    });
    ids.forEach(id => { const el = $('#' + id); if (el) el.addEventListener('change', () => cpSyncGroup(gid)); });
    cpSyncGroup(gid);
  });

  // 大类折叠：点竖线展开/收起组内小项；收起时只显示大类名称
  $$('.chk-caret').forEach(btn => {
    btn.addEventListener('click', () => {
      const box = document.querySelector(`[data-items="${btn.dataset.fold}"]`);
      if (!box) return;
      const open = box.hidden;
      box.hidden = !open;
      btn.setAttribute('aria-expanded', String(open));
      btn.classList.toggle('is-open', open);
    });
  });

  /* ---------- 对比结果面板：左差异清单，右上下两份原文对照 ---------- */
  let cvState = null;
  let cvCur = -1;

  function cvRow(it, i) {
    const d = document.createElement('div');
    d.className = 'cv-item';
    d.dataset.i = String(i);
    const head = document.createElement('div');
    head.className = 'cv-item-h';
    const pos = document.createElement('i');
    pos.textContent = (it.sheet ? it.sheet + ' · ' : '') + (it.pos || '');
    head.appendChild(pos);
    // 「改了」两个字不写了（绝大多数都是改了，摆在那儿只占地方）；
    // 只有左边 / 右边新加 / 只改格式还得留个记号
    if (it.kind && it.cat && it.cat !== 'chg') {
      const kd = document.createElement('span');
      kd.className = 'cv-kind' + (it.cat === 'left' ? ' is-left'
        : it.cat === 'right' ? ' is-right'
        : it.cat === 'fmt' ? ' is-fmt' : ' is-chg');
      kd.textContent = it.kind;
      head.appendChild(kd);
    }
    // 看完这条就收起来（跟校对面板那个叉一样）
    const x = document.createElement('button');
    x.className = 'cv-mark';
    x.type = 'button';
    x.title = '这条不用细看，收进上方';
    x.setAttribute('aria-label', '收起这条');
    x.innerHTML = '<svg viewBox="0 0 16 16" aria-hidden="true">'
      + '<path d="M4.2 4.2 11.8 11.8M11.8 4.2 4.2 11.8"/></svg>';
    x.addEventListener('click', (e) => {
      e.stopPropagation();
      if (cvSkip.has(i)) cvSkip.delete(i); else cvSkip.add(i);
      cvUpdFold();
    });
    head.appendChild(x);
    d.appendChild(head);
    // 一条下面写「加粗表头：内容」，跟原稿不一样的字画成红色
    const pairs = Array.isArray(it.pairs) ? it.pairs : [];
    if (pairs.length) {
      pairs.forEach(pr => {
        const row = document.createElement('div');
        row.className = 'cv-pair';
        const b = document.createElement('b');
        b.textContent = pr.name || '';
        row.appendChild(b);
        row.appendChild(document.createTextNode('：'));
        // 只写改后的值，用户看不出原来是啥（尤其「内容：9」这种只剩一个字的）
        // 两句都写：原来什么样、改成什么样
        const av = String(pr.a == null ? '' : pr.a).trim();
        const bv = String(pr.b == null ? '' : pr.b).trim();
        const diff = cvNorm(av) !== cvNorm(bv);
        if (av && bv && diff) {
          row.appendChild(document.createTextNode(av + '，改成 '));
          const sp = document.createElement('span');
          sp.innerHTML = pr.html || bv;
          row.appendChild(sp);
        } else if (av && !bv) {
          row.appendChild(document.createTextNode(av));
          const em = document.createElement('span');
          em.className = 'cv-old';
          em.textContent = '（右边没有）';
          row.appendChild(em);
        } else if (!av && bv) {
          const em = document.createElement('span');
          em.className = 'cv-old';
          em.textContent = '（左边没有），右边是 ';
          row.appendChild(em);
          const sp = document.createElement('span');
          sp.innerHTML = pr.html || bv;
          row.appendChild(sp);
        } else {
          const sp = document.createElement('span');
          sp.innerHTML = pr.html || '';
          row.appendChild(sp);
        }
        d.appendChild(row);
      });
    } else {
      if (it.a) {
        const a = document.createElement('div');
        a.className = 'cv-snip is-a';
        a.textContent = it.a;
        d.appendChild(a);
      }
      if (it.b) {
        const b2 = document.createElement('div');
        b2.className = 'cv-snip is-b';
        b2.textContent = it.b;
        d.appendChild(b2);
      }
    }
    d.addEventListener('click', () => cvJump(i));
    return d;
  }

  // ---- 右栏两栏铺整篇原文：跟校对面板同一个做法 ----
  // 面板一打开就把原稿、改后各整篇取回来（只取一次），
  // 之后点哪一条，就在这份整篇上把那一处标黄、滚到眼前，不再重画一篇。
  let cvFull = { a: '', b: '' };
  let cvFullSeq = 0;

  async function cvPrefetch() {
    if (!cvState) return;
    const seq = ++cvFullSeq;
    const one = async (path) => {
      if (!path) return '';
      try {
        const j = await api('/api/peek', { path, text: '' });
        return (j && j.html) || '';
      } catch (err) { return ''; }
    };
    const [ha, hb] = await Promise.all([one(cvState.a_path), one(cvState.b_path)]);
    if (seq !== cvFullSeq || !cvState) return;      // 早就换了一份文件，这批不要了
    cvFull = { a: ha, b: hb };
    if (cvCur >= 0) cvJump(cvCur);                  // 取回来了补画一次
  }

  const cvNorm = (t) => String(t || '').replace(/\s+/g, '');

  function cvFullHtml(side, it) {
    const html = cvFull[side];
    if (!html) {
      return '<p class="cv-para">正在把原文铺上来…</p>';
    }
    const box = document.createElement('div');
    box.innerHTML = html;
    // 这一条在这一侧到底变了哪几处：按「表头：内容」里存的两侧原文去对，
    // 命中哪一块，再拿对面的原文跟它逐字比，把变掉的字单独描出来
    const pairs = (Array.isArray(it.pairs) ? it.pairs : [])
      .map(p => ({
        n: cvNorm(side === 'a' ? p.a : p.b),
        o: side === 'a' ? (p.b || '') : (p.a || '')
      }))
      .filter(p => p.n);
    if (!pairs.length) {
      const mine = side === 'a' ? it.a_full : it.b_full;
      const other = side === 'a' ? it.b_full : it.a_full;
      if (cvNorm(mine)) pairs.push({ n: cvNorm(mine), o: other || '' });
    }
    // 表格里按「格」判，段落按「段」判；只标命中那一块，别整篇发黄
    const mark = (el) => {
      const t = cvNorm(el.textContent);
      if (!t) return;
      // 只认「这一块里有这段字」：反着判（这段字里有这一块）会把 "1" 这种
      // 只有一两个字的格子全标黄
      const hit = pairs.filter(x => x.n.length >= 4 && t.includes(x.n));
      if (!hit.length) return;
      // 一句话可能同时落在好几个格子里（比如整列都写了「并加装…」），
      // 取「跟对面原文差得最少」的那一块，也就是真正被改动的那一格
      const core = t.replace(/^\s+|\s+$/g, '');
      let best = hit[0], bestD = Infinity;
      hit.forEach(x => {
        const { mask, gaps } = cvDiffEx(core, String(x.o || '').replace(/[ \t]+/g, ' ').trim());
        const d = mask.filter(Boolean).length
          + gaps.reduce((s, g) => s + g.text.length, 0);
        if (d < bestD) { bestD = d; best = x; }
      });
      el.classList.add('pk-hit');
      cvPaintWords(el, best.o, side);
    };
    box.querySelectorAll('.pv-td').forEach(mark);
    box.querySelectorAll('p').forEach(el => {
      if (el.closest('.pv-td')) return;   // 格子里的段落不单独标
      mark(el);
    });
    // 表格：整行逐列对上才算这一行，再拿两侧逐列比，只标真不一样的那几格。
    // 短值（「4」「9」「赵六」）靠这条定位，不然按字面包含去捞会把整列都染黄
    if (!box.querySelector('.pk-hit') && it.tbl) {
      const splitVals = (v) => String(v == null ? '' : v).split('|').map(x => cvNorm(x));
      const mine = splitVals(side === 'a' ? it.a_full : it.b_full);
      const other = splitVals(side === 'a' ? it.b_full : it.a_full);
      const trs = Array.prototype.slice.call(box.querySelectorAll('.pv-tr'));
      let tr = null;
      if (mine.filter(Boolean).length) {
        tr = trs.find(t => {
          const tds = Array.prototype.slice.call(t.querySelectorAll('.pv-td'))
            .map(td => cvNorm(td.textContent));
          if (tds.length < mine.length) return false;
          // 每一列都得对上（空值不参与），宁可找不到也不乱标
          return mine.every((v, k) => !v || tds[k] === v);
        }) || null;
      }
      if (tr) {
        const tds = Array.prototype.slice.call(tr.querySelectorAll('.pv-td'));
        let n = 0;
        mine.forEach((v, k) => {
          if (cvNorm(other[k] || '') === v) return;        // 这一列两边一样，不标
          if (tds[k]) {
            tds[k].classList.add('pk-hit');
            cvPaintWords(tds[k], other[k] || '', side);
            n++;
          }
        });
        // 整行这一侧根本没有（新增/删除）或一列都没标上，就整行给个底
        if (!n) {
          tr.classList.add('pk-hit-row');
          tds.forEach(td => td.classList.add('pk-hit'));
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
    const n = a.length, m = b.length;
    if (!n) return { mask: [], gaps: m ? [{ at: 0, text: b }] : [] };
    if (!m) return { mask: new Array(n).fill(true), gaps: [] };
    if (n * m > 400000) return { mask: new Array(n).fill(true), gaps: [] };
    const w = m + 1;
    const dp = new Int16Array((n + 1) * w);
    for (let i = n - 1; i >= 0; i--) {
      for (let j = m - 1; j >= 0; j--) {
        dp[i * w + j] = a[i] === b[j]
          ? dp[(i + 1) * w + j + 1] + 1
          : Math.max(dp[(i + 1) * w + j], dp[i * w + j + 1]);
      }
    }
    const mask = new Array(n).fill(true);
    const gaps = [];
    const addGap = (at, ch) => {
      const last = gaps[gaps.length - 1];
      if (last && last.at === at) last.text += ch;
      else gaps.push({ at, text: ch });
    };
    let i = 0, j = 0;
    while (i < n && j < m) {
      if (a[i] === b[j]) { mask[i] = false; i++; j++; }
      else if (dp[(i + 1) * w + j] >= dp[i * w + j + 1]) i++;
      else { addGap(i, b[j]); j++; }
    }
    while (j < m) { addGap(n, b[j]); j++; }
    return { mask, gaps };
  }

  // 把这一块里的字按「旧绿新红」上色，其余原样黑：
  //   原稿这一侧，被改掉/替换掉的那几个字 — 绿（看得出原来写的是什么）
  //   改后这一侧，新写上去的那几个字 — 红
  //   改后这一侧，原稿里有、这里删掉的字 — 绿字补在原位
  // 其余所有没问题的字保持原来的墨色，不铺底、不加粗
  function cvPaintWords(el, other, side) {
    const t = el.textContent || '';
    if (!t || t.length > 4000) return;
    const isA = side === 'a';
    const o = String(other || '').replace(/[ \t]+/g, ' ').trim();
    // 原文段落常带缩进空白；空白不参与比对，比完原样还回去
    const lead = t.length - t.replace(/^\s+/, '').length;
    const tail = t.length - t.replace(/\s+$/, '').length;
    const core = t.slice(lead, t.length - tail);
    const { mask, gaps } = cvDiffEx(core, o);
    if (!mask.some(Boolean) && !(gaps.length && isA)) return;
    const gapAt = {};
    gaps.forEach(g => { gapAt[g.at] = (gapAt[g.at] || '') + g.text; });
    const frag = document.createDocumentFragment();
    if (lead) frag.appendChild(document.createTextNode(t.slice(0, lead)));
    let buf = '', cur = null;
    const flush = () => {
      if (!buf) return;
      if (cur) {
        const sp = document.createElement('span');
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
    const putGap = (at) => {
      if (!isA || !gapAt[at]) return;
      flush();
      const sp = document.createElement('span');
      sp.className = 'pk-ins';
      sp.title = '原稿这里没有，是改后新加的';
      frag.appendChild(sp);
    };
    for (let k = 0; k <= core.length; k++) {
      putGap(k);
      if (k === core.length) break;
      const cls = mask[k] ? (isA ? 'pk-old' : 'pk-red') : null;
      if (cls !== cur) { flush(); cur = cls; }
      buf += core[k];
    }
    flush();
    if (tail) frag.appendChild(document.createTextNode(t.slice(t.length - tail)));
    el.textContent = '';
    el.appendChild(frag);
  }

  function cvScrollToHit(box, moveX) {
    const hit = box.querySelector('.pk-hit');
    if (!hit) return;
    // 命中的格如果在表格里，先横向把那一列挪进来——两栏一起挪，上下才对得齐
    const tb = moveX ? hit.closest('.pv-tb') : null;
    // 那一列本来就在视野里就别动：一动整张表就歪了，反而看不清是哪一行
    if (tb && hit.classList.contains('pv-td')) {
      const tr = tb.getBoundingClientRect();
      const hr = hit.getBoundingClientRect();
      if (hr.left < tr.left || hr.right > tr.right) {
        const x = Math.max(0, hr.left - tr.left + tb.scrollLeft);
        cvScrollX(x);
      }
    }
    // 竖向用容器自己的偏移，别让 scrollIntoView 把整个面板带着跳
    const bb = box.getBoundingClientRect();
    const hb = hit.getBoundingClientRect();
    const delta = (hb.top - bb.top) - (bb.height / 2 - hb.height / 2);
    box.scrollTop = Math.max(0, box.scrollTop + delta);
  }

  // 上下两栏各滚各的会错行：这里把两栏里「命中那一块」在各自视口里的纵向位置
  // 拉成同一处，一行一行才对得起来（先让下面那栏让步，它滚到边界了再让上面退）
  function cvSyncV() {
    const a = $('#dv-a');
    const b = $('#dv-b');
    if (!a || !b) return;
    const ha = a.querySelector('.pk-hit');
    const hb = b.querySelector('.pk-hit');
    if (!ha || !hb) return;
    const gapY = () => {
      const ra = a.getBoundingClientRect();
      const rb = b.getBoundingClientRect();
      return (ha.getBoundingClientRect().top - ra.top) - (hb.getBoundingClientRect().top - rb.top);
    };
    for (let k = 0; k < 3; k++) {
      const d = gapY();
      if (Math.abs(d) < 1) return;
      const before = b.scrollTop;
      b.scrollTop = Math.max(0, b.scrollTop - d);
      if (Math.abs(b.scrollTop - before) < 0.5) break;    // 滚不动了
    }
    for (let k = 0; k < 3; k++) {
      const d = gapY();
      if (Math.abs(d) < 1) return;
      const before = a.scrollTop;
      a.scrollTop = Math.max(0, a.scrollTop + d);
      if (Math.abs(a.scrollTop - before) < 0.5) return;
    }
  }

  // 收起来的条目：跟校对面板一样，列表顶上一行「已收起 N 条」，点开才铺回来
  let cvSkip = new Set();
  let cvFoldOpen = false;

  function cvUpdFold() {
    const list = $('#dv-list');
    if (!list) return;
    let done = 0;
    $$('#dv-list .cv-item').forEach(el => {
      const on = cvSkip.has(+el.dataset.i);
      el.classList.toggle('is-fold', on);
      if (on) done++;
    });
    let bar = $('#dv-fold');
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
      bar.addEventListener('click', (e) => {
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
    bar.innerHTML = '<span>已收起 ' + done + ' 条</span>'
      + '<em>' + (cvFoldOpen ? '收起 ▴' : '展开 ▾') + '</em>';
  }

  function cvJump(i) {
    if (!cvState) return;
    const it = cvState.issues[i];
    if (!it) return;
    cvCur = i;
    $$('#dv-list .cv-item').forEach(el => {
      el.classList.toggle('is-on', Number(el.dataset.i) === i);
    });
    // 右上下两栏跟校对面板一样：铺的是整篇原文，只把这一处标黄，然后滚过去
    const a = $('#dv-a');
    const b = $('#dv-b');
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
    const wa = $('#dv-a-name');
    const wb = $('#dv-b-name');
    if (wa) wa.textContent = it.a ? (it.sheet ? it.sheet + ' · ' : '') + (it.pos || '') : '这一处左边没有';
    if (wb) wb.textContent = it.b ? (it.sheet ? it.sheet + ' · ' : '') + (it.pos || '') : '这一处右边没有';
    cvSyncCols();
    const ta0 = $('#dv-a .pv-tb');
    if (ta0 && $('#dv-b .pv-tb')) cvScrollX(ta0.scrollLeft);
    cvBindTblScroll();
    if (a) cvScrollToHit(a, true);
    if (b) cvScrollToHit(b, false);
    cvSyncV();
    // 列宽/字体稳定之后高度还会微调一下，隔一帧和稍后再各对齐一次
    requestAnimationFrame(() => cvSyncV());
    setTimeout(() => cvSyncV(), 160);
  }

  // 上下两栏各按自己的内容排表，列宽一定不一样；这里先把宽放开量一遍自然宽，
  // 每列取两边最宽的那个，再把两边都设成同一个宽度，逐列才对得齐
  function cvSyncCols() {
    const A = $$('#dv-a .pv-tb');
    const B = $$('#dv-b .pv-tb');
    const rowsOf = (t) => Array.prototype.slice.call(t.querySelectorAll('.pv-tr'));
    A.forEach((ta, i) => {
      const tb = B[i];
      if (!tb) return;
      const tables = [ta, tb];
      tables.forEach(t => {
        t.querySelectorAll('.pv-td').forEach(c => {
          c.style.width = ''; c.style.minWidth = ''; c.style.maxWidth = '';
        });
      });
      let n = 0;
      tables.forEach(t => rowsOf(t).forEach(r => { n = Math.max(n, r.children.length); }));
      if (!n) return;
      const w = new Array(n).fill(80);
      // 量之前先让浏览器按内容排一次（读布局会强制回流）
      tables.forEach(t => rowsOf(t).forEach(r => {
        Array.prototype.forEach.call(r.children, (c, k) => {
          w[k] = Math.max(w[k], Math.round(c.getBoundingClientRect().width));
        });
      }));
      tables.forEach(t => rowsOf(t).forEach(r => {
        Array.prototype.forEach.call(r.children, (c, k) => {
          c.style.width = w[k] + 'px';
          c.style.minWidth = w[k] + 'px';
          c.style.maxWidth = w[k] + 'px';
        });
      }));
    });
  }

  // 表格行多、列宽：把当前这一行（和真正变了的那格）滚进视野。
  // 列宽由后端按两侧一起定死，所以上下两栏可以滚到同一个位置，列能对齐。
  // 上下两栏横向摆到同一位置（列宽一致，才对得齐）
  function cvScrollX(x) {
    cvLockScroll = true;
    ['#dv-a .pv-tb', '#dv-b .pv-tb'].forEach(sel => {
      const t = $(sel);
      if (t) t.scrollLeft = x;
    });
    requestAnimationFrame(() => { cvLockScroll = false; });
  }

  // 手动拖动其中一侧，另一侧跟着走
  let cvLockScroll = false;
  function cvBindTblScroll() {
    const ta = $('#dv-a .pv-tb');
    const tb = $('#dv-b .pv-tb');
    if (!ta || !tb) return;
    [[ta, tb], [tb, ta]].forEach(([x, y]) => {
      x.addEventListener('scroll', () => {
        if (cvLockScroll) return;
        cvLockScroll = true;
        y.scrollLeft = x.scrollLeft;
        requestAnimationFrame(() => { cvLockScroll = false; });
      });
    });
  }


  function cvOpen(dv) {
    const mask = $('#dv-mask');
    if (!mask || !dv) return;
    cvState = dv;
    cvCur = -1;
    cvSkip = new Set();
    cvFoldOpen = false;
    const c = dv.counts || {};
    const cnt = $('#dv-count');
    if (cnt) {
      cnt.textContent = `共 ${dv.total} 处 · 改了 ${c.chg || 0} · 只有左边 ${c.left || 0}`
        + ` · 只有右边 ${c.right || 0}` + (dv.capped ? '（只列前 1200 处）' : '');
    }
    const st = $('#dv-stat');
    if (st) st.textContent = dv.stats || '';
    const nm = $('#dv-names');
    if (nm) nm.textContent = (dv.a_name || '') + '  ⇄  ' + (dv.b_name || '');
    const an = $('#dv-a-name');
    const bn = $('#dv-b-name');
    if (an) an.textContent = dv.a_name || '';
    if (bn) bn.textContent = dv.b_name || '';
    const list = $('#dv-list');
    if (list) {
      list.innerHTML = '';
      if (!dv.issues || !dv.issues.length) {
        const e = document.createElement('div');
        e.className = 'cv-empty';
        e.textContent = '两边内容完全一致，没有可看的差异。';
        list.appendChild(e);
      } else {
        dv.issues.forEach((it, i) => list.appendChild(cvRow(it, i)));
      }
    }
    const a = $('#dv-a');
    const b = $('#dv-b');
    if (a) a.innerHTML = '';
    if (b) b.innerHTML = '';
    cvFull = { a: '', b: '' };
    mask.classList.add('is-on');
    cvPrefetch();
    if (dv.issues && dv.issues.length) setTimeout(() => cvJump(0), 60);
  }

  function cvHide() {
    const m = $('#dv-mask');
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
    cvHide();                     // 收起，结果留在暂存里，点「查看暂存」能原样展开
  }
  // 收起后再打开：还停在原来那条差异上，不从头来
  function cvResume() {
    const m = $('#dv-mask');
    if (!m || !cvState) return;
    m.classList.add('is-on');
    if (cvCur < 0) cvJump(0);
  }
  on('#dv-min', 'click', cvMin);
  // 点面板外的蒙层 = 收起来，不关：误触一下不该把刚算出来的对比结果弄丢
  const dvMaskEl = $('#dv-mask');
  if (dvMaskEl) {
    dvMaskEl.addEventListener('click', (e) => {
      if (e.target === dvMaskEl && cvState) cvMin();
    });
  }
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    const m = $('#dv-mask');
    if (m && m.classList.contains('is-on')) {
      cvMin();          // 跟「最小化」一个行为：收起来，结果留着
      e.stopPropagation();
    }
  });

  on('[data-run="compare"]', 'click', async () => {
    const a = ($('#cp-a') && $('#cp-a').value.trim()) || '';
    const b = ($('#cp-b') && $('#cp-b').value.trim()) || '';
    if (!a) return log('先选要处理的文件', 'l-err');
    const checks = $$('#cp-checks input[data-c]:checked').map(c => c.value);
    await run(b ? '对比' : '校对', async () => {
      const j = await api('/api/compare', { a, b, checks });
      if (j.style === 'proofread') {
        if (j.preview && j.preview.issues && j.preview.issues.length) pvOpen(j.preview, checks);
        const n = (j.preview && j.preview.issues) ? j.preview.issues.length : 0;
        return n ? trtpl('查出 {0} 处需留意，右边逐条看、逐条改', n) : trText('没查出问题，这份看着挺干净');
      }
      if (j.diffview && j.diffview.total) cvOpen(j.diffview);
      const d = (j.diffview && j.diffview.total) || 0;
      return d ? `共 ${d} 处差异` : '两边一样，没找出差异';
    });
  });

  /* ---------- 装订检测：白边够不够 ---------- */
  // 只看白边：把一页当黑白图，找到有笔画的那块外框，框到纸边的距离就是留白。
  // 上下按纸高比，左右按纸宽比，最后都换成毫米，跟你量的尺子对得上。
  let bindSize = 'small';
  let bindSide = 'left';
  let bindJudge = 'strict';      // strict 严格（默认）/ loose 宽松
  let bindLoosePct = 0.5;        // 宽松时允许线内墨迹占多大比例
  const BIND_MM = { small: 15, medium: 20, large: 25 };

  function bindNeedMm() {
    const el = $('#bind-custom');
    const raw = el ? String(el.value || '').trim() : '';
    const v = parseFloat(raw);
    if (raw && v > 0) return v;
    return BIND_MM[bindSize] || 15;
  }

  $$('#bind-size .seg-btn').forEach(b => b.addEventListener('click', () => {
    bindSize = b.dataset.bsz;
    $$('#bind-size .seg-btn').forEach(o => o.classList.toggle('is-on', o === b));
  }));
  $$('#bind-side .seg-btn').forEach(b => b.addEventListener('click', () => {
    bindSide = b.dataset.bside;
    $$('#bind-side .seg-btn').forEach(o => o.classList.toggle('is-on', o === b));
  }));

  // 严格：线内有一点墨迹就不算过；宽松：线内零星一小块（占比不超这个数）放过
  function bindPaintJudge() {
    // 严格时这一项根本用不上，整个收起来；宽松时才露出来填百分比
    const field = document.querySelector('.bind-loosepct');
    if (field) field.hidden = bindJudge === 'strict';
  }
  $$('#bind-judge .seg-btn').forEach(b => b.addEventListener('click', () => {
    bindJudge = b.dataset.bjudge;
    $$('#bind-judge .seg-btn').forEach(o => o.classList.toggle('is-on', o === b));
    bindPaintJudge();
  }));
  const bindPctEl = $('#bind-loosepct');
  if (bindPctEl) {
    bindPctEl.addEventListener('input', () => {
      const raw = String(bindPctEl.value).replace(/[^0-9.]/g, '');
      if (raw !== bindPctEl.value) bindPctEl.value = raw;
      const v = parseFloat(raw);
      bindLoosePct = isFinite(v) && v >= 0 ? v : 0.5;   // 框里空着就按 0.5 走，但别把字填进去
    });
    bindPctEl.addEventListener('blur', () => {
      if (!String(bindPctEl.value).trim()) bindPctEl.value = '';   // 留空就留空，占位小字还在
    });
  }
  bindPaintJudge();

  // 整份结果留在 bindAll 里（原始顺序）；左边列表按四种看法筛一遍，右边永远显示当前这一张。
  // 图上两条线——虚线是「要求留到的位置」，红线是「实际内容顶到哪」，中间的红块就是被装订吃掉的部分。
  let bindAll = [];
  let bindList = [];
  let bindSort = 'asc';      // asc 正序 / desc 倒序
  let bindFilter = 'bad';    // all 全部 / ok 符合装订 / bad 不符合装订
  let bindIdx = 0;
  let bindNeedVal = 15;
  let bindSideNow = 'left';
  let bindFolder = '';
  const BIND_FILTER_CN = { all: '全部', ok: '符合装订', bad: '不符合装订' };

  function bindItemHtml(r, i) {
    const gap = r.soft
      ? '<span class="bi-gap is-soft">零星 ' + r.got_mm.toFixed(1) + ' mm</span>'
      : (r.ok
        ? '<span class="bi-gap is-ok">够</span>'
        : '<span class="bi-gap">差 <b>' + (bindNeedVal - r.got_mm).toFixed(1) + '</b> mm</span>');
    return '<button class="bind-item' + (r.ok ? ' is-okitem' : '') + '" type="button" data-i="' + i + '">'
      + '<span class="bi-line"><span class="bi-file">' + r.file + '</span>' + gap + '</span>'
      + '<span class="bi-meta">第 ' + r.page + ' 页</span>'
      + '</button>';
  }

  // 排序和筛选是两件事，可以叠着用：不符合装订 + 倒序 也成立
  function bindPick() {
    let arr;
    if (bindFilter === 'ok') arr = bindAll.filter(r => r.ok);
    else if (bindFilter === 'bad') arr = bindAll.filter(r => !r.ok);
    else arr = bindAll.slice();
    if (bindSort === 'desc') arr = arr.slice().reverse();
    return arr;
  }

  function bindSyncViews() {
    $$('#bind-sort .seg-btn').forEach(b => b.classList.toggle('is-on', b.dataset.sort === bindSort));
    $$('#bind-filter .seg-btn').forEach(b => b.classList.toggle('is-on', b.dataset.filter === bindFilter));
  }

  function bindRenderList() {
    const names = $('#bind-names');
    const okN = bindAll.filter(r => r.ok).length;
    const badN = bindAll.length - okN;
    const okEl = $('#bind-okn'), badEl = $('#bind-badn');
    if (okEl) okEl.textContent = okN;
    if (badEl) badEl.textContent = badN;
    // 这一档一条都没有时，右栏还是要留着：空纸 + 那两条参考线，别整块空掉
    {
      const stage = $('#bind-stage');
      if (stage) stage.hidden = false;
      if (!bindList.length) bindShowEmpty();
    }
    if (!names) return;
    if (!bindList.length) {
      names.innerHTML = '<div class="bind-none">这一档里没有</div>';
      return;
    }
    names.innerHTML = bindList.map((r, i) => bindItemHtml(r, i)).join('');
    if (badN === 0 && bindFilter === 'bad') names.innerHTML = '<div class="bind-none">全部够装订</div>';
  }

  // 结果卡顶到视野最上面；只在这几秒的窗口里生效，免得翻页时页面乱跳
  let bindFocusUntil = 0;
  // 布局会随列表和图不断长高，逐帧盯两秒半：卡片没顶到上面就再对一次，比定时器可靠
  function bindFocusWatch() {
    const t0 = Date.now();
    const tick = () => {
      const box = $('#bind-out');
      if (!box || box.hidden) return;
      if (box.getBoundingClientRect().top > 80) bindFocusOut();
      if (Date.now() - t0 < 2500) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
  function bindFocusOut() {
    if (Date.now() > bindFocusUntil) return;
    const box = $('#bind-out');
    if (!box || box.hidden) return;
    try { box.scrollIntoView({ block: 'start' }); } catch (e) {}
  }

  function bindRender(j) {
    const out = $('#bind-out');
    const stage = $('#bind-stage');
    const hold = $('#bind-hold');
    if (!out) return;
    bindNeedVal = j.need_mm;
    bindSideNow = j.side;
    bindFolder = j.folder || '';
    const rows = (j.rows || []).filter(r => !r.err);
    bindAll = rows.map((r, i) => Object.assign({}, r, { seq: i + 1 }));
    const _cnt = {};
    bindAll.forEach(r => { _cnt[r.file] = (_cnt[r.file] || 0) + 1; });
    bindAll.forEach(r => { r.fileCount = _cnt[r.file] || 1; });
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
    const stage = $('#bind-stage');
    if (stage) stage.hidden = false;     // 筛空了也留着：右栏是空纸加参考线
    if (!bindList.length) return;
    let i = 0;
    if (seq) {
      for (let k = 0; k < bindList.length; k++) if (bindList[k].seq === seq) { i = k; break; }
    }
    bindShow(i);
  }

  function bindShow(i) {
    if (!bindList.length) return;
    bindIdx = Math.max(0, Math.min(bindList.length - 1, i));
    const r = bindList[bindIdx];
    const img = $('#bind-img');
    const zone = $('#bind-zone');
    const cut = $('#bind-cut');
    const edge = $('#bind-edge');
    const pos = $('#bind-pos');
    const prev = $('#bind-prev');
    const next = $('#bind-next');
    if (!img || !zone || !cut || !edge) return;
    const frameBox = $('#bind-frame');
    if (frameBox) frameBox.classList.remove('is-empty');
    // 右栏直接取这一页的整图（不靠检测时存的小缩略图）
    if (r.path) {
      img.style.visibility = 'visible';
      img.onload = () => { bindFocusOut(); };     // 图一撑开高度就补一次，防止被拽回顶部
      img.src = bindPageUrl(r.path, r.page);
    } else {
      img.removeAttribute('src');
      img.style.visibility = 'hidden';
    }
    const side = r.side || bindSideNow;
    const horiz = side === 'left' || side === 'right';     // 线是竖的
    const flip = side === 'right' || side === 'bottom';    // 从反方向量
    const p = v => Math.max(0, Math.min(100, flip ? 100 - v : v));
    const A = p(r.need_pct || 0);       // 虚线：要求
    const B = p(r.got_pct || 0);        // 红线：实际
    const lo = Math.min(A, B);
    const hi = Math.max(A, B);
    const place = (el, from, size) => {
      el.style.left = el.style.top = el.style.width = el.style.height = '';
      if (horiz) { el.style.top = '0'; el.style.bottom = '0'; el.style.left = from + '%'; el.style.width = size + '%'; }
      else { el.style.left = '0'; el.style.right = '0'; el.style.top = from + '%'; el.style.height = size + '%'; }
    };
    cut.className = 'bind-cut ' + (horiz ? 'is-v' : 'is-h');
    edge.className = 'bind-edge ' + (horiz ? 'is-v' : 'is-h');
    const t1 = $('#bind-tag1');
    const t2 = $('#bind-tag2');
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
    const namesBox = $('#bind-names');
    document.querySelectorAll('#bind-names .bind-item').forEach((el, i) => {
      el.classList.toggle('is-on', i === bindIdx);
      if (i !== bindIdx || !namesBox) return;
      // 只滚容器，别把整个页面带着跳
      const a = el.getBoundingClientRect(), b = namesBox.getBoundingClientRect();
      if (a.top < b.top) namesBox.scrollTop -= (b.top - a.top) + 6;
      else if (a.bottom > b.bottom) namesBox.scrollTop += (a.bottom - b.bottom) + 6;
    });
    if (prev) prev.disabled = bindIdx <= 0;
    if (next) next.disabled = bindIdx >= bindList.length - 1;
  }

  // 这一档筛空了也要有东西看：一张白纸、要求线、红区，只是没有实际值
  function bindShowEmpty() {
    const img = $('#bind-img'), zone = $('#bind-zone'), cut = $('#bind-cut'), edge = $('#bind-edge');
    const frame = $('#bind-frame'), pos = $('#bind-pos');
    const prev = $('#bind-prev'), next = $('#bind-next');
    if (!img || !zone || !cut || !edge) return;
    img.removeAttribute('src');
    img.style.visibility = 'hidden';
    if (frame) frame.classList.add('is-empty');
    const side = bindSideNow || 'left';
    const horiz = side === 'left' || side === 'right';
    const flip = side === 'right' || side === 'bottom';
    const base = horiz ? 210 : 297;                       // 空态按 A4 估个纸宽/纸高
    const p = v => Math.max(0, Math.min(100, flip ? 100 - v : v));
    const A = p((bindNeedVal / base) * 100);
    const B = p(0);                                       // 实际当 0，红区就铺满到要求线
    const lo = Math.min(A, B), hi = Math.max(A, B);
    const place = (el, from, size) => {
      el.style.left = el.style.top = el.style.width = el.style.height = '';
      if (horiz) { el.style.top = '0'; el.style.bottom = '0'; el.style.left = from + '%'; el.style.width = size + '%'; }
      else { el.style.left = '0'; el.style.right = '0'; el.style.top = from + '%'; el.style.height = size + '%'; }
    };
    cut.className = 'bind-cut ' + (horiz ? 'is-v' : 'is-h');
    edge.className = 'bind-edge ' + (horiz ? 'is-v' : 'is-h');
    place(zone, lo, Math.max(0, hi - lo));
    place(cut, A, 0);
    place(edge, B, 0);
    const t1 = $('#bind-tag1'), t2 = $('#bind-tag2');
    if (t1) t1.textContent = '装订要求 ' + (bindNeedVal % 1 ? bindNeedVal.toFixed(1) : bindNeedVal) + ' mm';
    if (t2) { t2.textContent = '实际距离 —'; t2.classList.remove('is-bad'); t2.classList.add('is-none'); }
    if (pos) pos.value = '';
    if (prev) prev.disabled = true;
    if (next) next.disabled = true;
  }

  // 中间那个数字可以直接改：填第几张，回车就跳过去，左边列表跟着滚到那一条
  function bindJump() {
    const el = $('#bind-pos');
    if (!el || !bindList.length) return;
    const n = parseInt(String(el.value).replace(/[^0-9]/g, ''), 10);
    if (!n) { el.value = bindIdx + 1; return; }
    const i = Math.max(0, Math.min(bindList.length - 1, n - 1));
    bindShow(i);
    el.value = i + 1;
  }
  on('#bind-pos', 'input', (e) => {
    const v = String(e.target.value || '').replace(/[^0-9]/g, '');
    if (v !== e.target.value) e.target.value = v;
  });
  on('#bind-pos', 'keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); bindJump(); e.target.blur(); }
    else if (e.key === 'Escape') { e.target.value = bindIdx + 1; e.target.blur(); }
  });
  on('#bind-pos', 'blur', () => bindJump());

  // 两个开关：左筛选、右排序，各管各的，能叠着用
  on('#bind-sort', 'click', (e) => {
    const b = e.target.closest ? e.target.closest('.seg-btn') : null;
    if (!b || b.dataset.sort === bindSort) return;
    bindSort = b.dataset.sort;
    bindSyncViews();
    bindApply(0);
  });
  on('#bind-filter', 'click', (e) => {
    const b = e.target.closest ? e.target.closest('.seg-btn') : null;
    if (!b || b.dataset.filter === bindFilter) return;
    bindFilter = b.dataset.filter;
    bindSyncViews();
    bindApply(0);
  });

  on('#bind-names', 'click', (e) => {
    const b = e.target.closest ? e.target.closest('.bind-item') : null;
    if (!b) return;
    bindShow(Number(b.dataset.i));
  });
  // 导出当前这一份清单（带着现在的筛选和排序）成 Excel
  on('#bind-export', 'click', async () => {
    if (!bindList.length) return toast('这份清单是空的，没得导', { err: true });
    const rows = bindList.map(r => ({
      name: (r.page > 1 || r.fileCount > 1)
        ? (r.file + ' 第 ' + r.page + ' 页')
        : r.file,
      ok: !!r.ok,
      gap: (bindNeedVal - r.got_mm).toFixed(1),
      soft: !!r.soft,
      softSpan: r.soft ? r.soft_span : 0,
    }));
    const raw = ($('#bind-paths') && $('#bind-paths').value || '').split(/\r?\n/).map(x => x.trim()).filter(Boolean);
    let outDir = '';
    if (raw.length) {
      const first = raw[0];
      const parts = first.split(/[\\/]/);
      outDir = parts.length > 1 ? parts.slice(0, -1).join('/') : '';
      if (!bindFolder) {
        // 单文件：导出到文件所在目录
      } else {
        outDir = first;
      }
    }
    try {
      setState('导出中', 'run');
      const r = await api('/api/bindexport', { rows, folder: bindFolder, outDir });
      setState('已导出', 'ok');
      log('导出好了：' + r.path, 'l-ok');
      toast('已导出：' + r.path, { open: r.path });
    } catch (e) {
      setState('导出没成', 'err');
      log('导出没成：' + e.message, 'l-err');
      toast('导出没成：' + e.message, { err: true });
    }
  });

  on('#bind-prev', 'click', () => bindShow(bindIdx - 1));
  on('#bind-next', 'click', () => bindShow(bindIdx + 1));
  document.addEventListener('keydown', (e) => {
    const stage = $('#bind-stage');
    const page = $('#p-bind');
    if (!stage || stage.hidden || !page || !page.classList.contains('is-on')) return;
    if (e.key === 'ArrowLeft') { bindShow(bindIdx - 1); e.preventDefault(); }
    if (e.key === 'ArrowRight') { bindShow(bindIdx + 1); e.preventDefault(); }
  });

  on('[data-run="bind"]', 'click', async () => {
    const ta = $('#bind-paths');
    const paths = ta ? String(ta.value || '') : '';
    if (!paths.trim()) return log('先选要检测的文件或文件夹', 'l-err');
    await run('装订检测', async () => {
      const j = await api('/api/bind', {
        paths, size: bindSize, side: bindSide, custom_mm: bindNeedMm(),
        judge: bindJudge, loose_pct: bindLoosePct,
      });
      if (j.judge) bindJudge = j.judge;
      if (typeof j.loose_pct === 'number') bindLoosePct = j.loose_pct;
      const pctBox = $('#bind-loosepct');
      if (pctBox && !String(pctBox.value).trim()) pctBox.value = '';
      bindPaintJudge();
      bindRender(j);
      return j.bad
        ? '看了 ' + j.pages + ' 页，' + j.bad + ' 页白边不够 ' + j.need_mm + ' mm'
        : '看了 ' + j.pages + ' 页，白边都够 ' + j.need_mm + ' mm';
    });
  });

  /* ---------- 统一转换：丢什么进来，就列它能转成什么 ---------- */

  const ANY_T = {
    image: ['pdf', 'jpg', 'png', 'bmp', 'tif', 'webp', 'gif'],
    pdf: ['png', 'jpg', 'txt', 'docx', 'xlsx'],
    word: ['pdf', 'txt'],
    excel: ['pdf', 'csv'],
    ppt: ['pdf'],
    text: ['pdf', 'docx'],
  };
  const ANY_KIND = { image: '图片', pdf: 'PDF', word: 'Word', excel: '表格', ppt: 'PPT', text: '文本' };
  const ANY_EXT = 'jpg,jpeg,png,bmp,gif,tif,tiff,webp,pdf,' + OFFICE_EXT + ',txt,md,log';
  let anyPaths = [];

  function anyKindOf(p) {
    const m = String(p || '').match(/\.[a-z0-9]+$/i);
    const e = m ? m[0].toLowerCase() : '';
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
    const seen = [];
    anyPaths.forEach(pp => {
      const k = anyKindOf(pp);
      (ANY_T[k] || []).forEach(t => { if (!seen.includes(t)) seen.push(t); });
    });
    return seen;
  }

  function renderAny() {
    const list = $('#any-list');
    const cnt = $('#any-count');
    const empty = $('#any-empty');
    if (cnt) cnt.textContent = String(anyPaths.length);
    if (empty) empty.hidden = anyPaths.length > 0;
    if (!list) return;
    list.innerHTML = '';
    anyPaths.forEach((path, i) => {
      const li = document.createElement('li');
      li.className = 'order';
      const idx = document.createElement('span');
      idx.className = 'idx'; idx.textContent = i + 1;
      const fn = document.createElement('span');
      fn.className = 'fn'; fn.textContent = path.split(/[\\/]/).pop(); fn.title = path;
      const fmt = document.createElement('span');
      fmt.className = 'fmt';
      const k = anyKindOf(path);
      fmt.textContent = k ? (ANY_KIND[k] || k) : '?';
      const rm = document.createElement('button');
      rm.className = 'rm'; rm.innerHTML = '<svg><use href="#i-x"/></svg>';
      rm.onclick = () => { anyPaths.splice(i, 1); renderAny(); };
      li.append(idx, fn, fmt, rm);
      list.appendChild(li);
    });

    const sel = $('#any-to');
    const note = $('#any-note');
    const targets = anyTargets();
    if (sel) {
      const keep = sel.value;
      sel.innerHTML = '';
      targets.forEach(t => {
        const o = document.createElement('option');
        o.value = t;
        o.textContent = t.toUpperCase();
        sel.appendChild(o);
      });
      if (targets.includes(keep)) sel.value = keep;
      if (!targets.length) {
        const o = document.createElement('option');
        o.value = '';
        o.textContent = anyPaths.length ? '没有共同的目标' : '先加文件';
        sel.appendChild(o);
      }
      sel.disabled = !targets.length;
    }
    if (note) {
      // 空态时下拉框已经写着「先加文件」，旁边再来一句就是同一句话说两遍
      note.style.display = anyPaths.length ? '' : 'none';
      if (!anyPaths.length) note.textContent = '先加文件';
      else if (!targets.length) note.textContent = '这些文件没有共同可转的格式，挑一种类型再来';
      else if (targets.length === 1 && targets[0] === 'pdf'
               && anyPaths.every(p => anyKindOf(p) === 'image')) {
        note.textContent = `这 ${anyPaths.length} 张会合成一个 PDF`;
      } else if (anyPaths.every(p => anyKindOf(p) === 'pdf') && ['docx', 'xlsx'].includes(targets[0])) {
        note.textContent = 'PDF 里没有段落和表格结构，只能把文字搬出来重排，版式不还原';
      } else {
        const cur = sel ? sel.value : '';
        const can = anyPaths.filter(pp => (ANY_T[anyKindOf(pp)] || []).includes(cur)).length;
        const miss = anyPaths.length - can;
        note.textContent = miss > 0
          ? `这些文件能去的都列在这；选 ${cur.toUpperCase()} 时有 ${miss} 个转不了，会跳过并说明`
          : '这些文件都能转成上面选的格式';
      }
    }
  }

  on('#any-add', 'click', async () => {
    try {
      const j = await dirPick({ mode: 'files', ext: ANY_EXT });
      (j.paths || []).forEach(p => { if (!anyPaths.includes(p)) anyPaths.push(p); });
      renderAny();
    } catch (e) { log(e.message, 'l-err'); }
  });
  on('#any-clear', 'click', () => { anyPaths = []; renderAny(); });

  on('#any-go', 'click', async () => {
    if (!anyPaths.length) return log('先把文件加进来', 'l-err');
    const to = (($('#any-to') || {}).value || '').trim();
    if (!to) return log('这些文件没有能转的目标格式', 'l-err');
    const out = ST.out || '';
    btnBusy('#any-go', true, '正在转…');
    try {
      const j = await api('/api/doc-convert', { files: anyPaths, to, out });
      log(j.log || '转换完成', 'l-ok');
      toast(`转好了：${to.toUpperCase()}`, out || anyPaths[0]);
      renderAny();
    } catch (e) {
      log(e.message, 'l-err');
      finishBox('格式转换 没做成', e.message, '');
    } finally {
      btnBusy('#any-go', false, '开始转换');
    }
  });

  renderAny();

  /* ---------- 校对结果分屏：左边问题，右边原文 ---------- */

  let pvDocEl = null;

  /* 片段里【】是问题处，转成红色加粗 */
  function pvSnip(t) {
    return String(t || '').replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/\u3010([^\u3011]*)\u3011/g, '<i>$1</i>');
  }

  // 编辑框只放这一条的字，一句话就别撑成一整片空白：按内容长，最多到视口的 1/3
  function pvBoxFit() {
    const box = $('#pv-editbox');
    if (!box) return;
    box.style.height = 'auto';
    const cap = Math.max(60, Math.min(window.innerHeight * 0.34, 280));
    const h = Math.max(40, Math.min(box.scrollHeight + 2, cap));
    box.style.height = h + 'px';
  }

  function pvEditBar() {
    const bar = $('#pv-editbar');
    const pane = $('#pv-edit');
    const on = !!(pvState && pvCur >= 0);
    if (bar) bar.classList.toggle('is-on', on);
    if (pane) pane.classList.toggle('is-on', on);
    if (!on) return;
    setTimeout(pvBoxFit, 0);
    const it = pvState.issues[pvCur];
    const h = $('#pv-edit-hint');
    if (h) {
      const can = !!(it && (it.fixlabel || it.fix));
      const line = can
        ? '建议修改：' + (it.fixlabel || ((it.text || '') + '，改成 ' + it.fix))
        : '这条没有现成改法，在下面框里自己改';
      h.textContent = line;
      h.title = line;
      h.classList.toggle('is-fix', can);
    }
    const where = $('#pv-edit-where');
    if (where) {
      where.textContent = it
        ? (it.pos || '') + (it.kind ? ' · ' + it.kind : '')
        : '这一条';
    }
    pvPlaceSuggest();
  }

  // 「按建议改」挂在下面那条操作栏里，只有这条有确定改法时才亮
  function pvPlaceSuggest() {
    const btn = $('#pv-sug');
    if (!btn) return;
    const it = (pvState && pvCur >= 0) ? pvState.issues[pvCur] : null;
    const on = !!(it && it.fix && !pvState.dec[pvCur]);
    btn.style.display = on ? '' : 'none';
  }

  // 「按建议改」：把这条的建议直接落到右边那一段上，并算这条改好
  function pvApplySuggest(i) {
    if (!pvState || !pvDocEl) return;
    const it = pvState.issues[i];
    if (!it || !it.fix) return;
    const box = $('#pv-editbox');
    if (!box) return;
    if (pvApplied[i]) return log('这条的建议已经填好了，核对后直接点「修改」', 'l-ok');
    const cur = (box.innerText || '').replace(/\u00a0/g, ' ');
    const at = cur.indexOf(it.text);
    if (at < 0) return log('下面框里找不到这一处，可能已经改过了', 'l-err');
    pvSnap();
    box.textContent = cur.slice(0, at) + it.fix + cur.slice(at + it.text.length);
    box.focus();
    const node = box.firstChild;
    if (node && node.nodeType === 3) {
      const r = document.createRange();
      r.setStart(node, at);
      r.setEnd(node, Math.min(at + it.fix.length, node.nodeValue.length));
      const sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(r);
    }
    pvApplied[i] = 1;
    pvSeen = (box.innerText || '').replace(/\u00a0/g, ' ');
    // 只把建议摆进去，不算改完：得点「修改」或回车，才进折叠栏
    pvPlaceSuggest();
    // 填进去要给个看得见的手感：框闪一下，下一步的「修改」亮一下
    box.classList.add('is-filled');
    setTimeout(() => box.classList.remove('is-filled'), 900);
    const okBtn = $('#pv-edit-ok');
    if (okBtn) {
      okBtn.classList.add('is-pulse');
      setTimeout(() => okBtn.classList.remove('is-pulse'), 1400);
    }
    log('建议已填进下面框，改动处已选中，核对无误点「修改」', 'l-ok');
  }

  let pvPrevEd = null;
  let pvEditEl = null;

  // 表格行按行定锚，真正动手（读写文字）只落在出错的那一格上，
  // 往行容器写 innerText 会把整行每格的结构抹平
  let pvCellIdx = {};      // 问题键 -> 这一格在本行里的第几个：认过一次就一直认它
  function pvTargetEl(anchorEl, item) {
    if (!anchorEl || !anchorEl.classList || !anchorEl.classList.contains('pv-tr')) return anchorEl;
    const want = item && item.text ? String(item.text).trim() : '';
    const kids = Array.prototype.slice.call(anchorEl.children);
    // 这一格只要被认出来过一次，就把位置钉住。
    // 靠"文字反查"是不行的：这格的字一改，原文字就没了，之后撤销、还原
    // 都会以为"这格不在了"而放弃 —— 这就是回退回不到原来那格的原因
    const kk = (item && item.anchor) ? pvKey(item.anchor, item) : '';
    if (kk && pvCellIdx[kk] != null && pvCellIdx[kk] < kids.length) return kids[pvCellIdx[kk]];
    if (want) {
      // 先认一字不差的格；都找不到才退回「包含」。否则序号 2 会撞上日期 20260712
      const exact = kids.find(c => (c.innerText || '').replace(/\u00a0/g, ' ').trim() === want);
      if (exact) { if (kk) pvCellIdx[kk] = kids.indexOf(exact); return exact; }
      const hit = kids.find(c => (c.innerText || '').replace(/\u00a0/g, ' ').includes(want));
      if (hit) { if (kk) pvCellIdx[kk] = kids.indexOf(hit); return hit; }
      // 按列号认一次（合并格、渲染差异时会用到）
      const ci = item && item.loc && typeof item.loc.col === 'number' ? item.loc.col : -1;
      if (ci >= 0 && ci < kids.length) { if (kk) pvCellIdx[kk] = ci; return kids[ci]; }
      // 全对不上就交回 null：调用方不许写。以前这里回 kids[0]，
      // 于是"这一格找不到"就静默改写行首的序号格，越改越乱
      return null;
    }
    return kids[0] || anchorEl;
  }


  // 一条问题在「原文底稿」里的键：行锚点 + 这条自己的位置和原文。
  // 同一行里常常有好几条（空格、标点、日期），只拿行锚点做键会串到上一格去。
  function pvKey(anchorId, it) {
    return anchorId + '|' + (it ? (it.pos || '') : '') + '|' + (it ? (it.text || '') : '');
  }

  // 当前右栏预览落在哪张表上：滚到哪张、或者点了哪条，就认哪张
  let pvTblNow = 0;
  function pvTblFromView() {
    const doc = $('#pv-doc');
    if (!doc) return 0;
    const tbs = Array.prototype.slice.call(doc.querySelectorAll('.pv-tb[data-tbl]'));
    if (!tbs.length) return 0;
    const box = doc.getBoundingClientRect();
    const mid = box.top + Math.min(box.height * 0.45, 260);   // 视口偏上一点，别被底栏带偏
    let best = null, bestD = Infinity;
    tbs.forEach(tb => {
      const r = tb.getBoundingClientRect();
      if (r.bottom < box.top || r.top > box.bottom) return;
      const d = (r.top <= mid && r.bottom >= mid) ? 0 : Math.min(Math.abs(r.top - mid), Math.abs(r.bottom - mid));
      if (d < bestD) { bestD = d; best = tb; }
    });
    return best ? (parseInt(best.dataset.tbl, 10) || 0) : 0;
  }
  let pvTblPinnedAt = 0;       // 刚点过条目：这一小段时间以点击的那条为准，滚动别抢
  function pvTblTip() {
    const btn = $('#pv-seqfix');
    if (!btn) return;
    btn.title = pvTblNow
      ? `只顺当前预览的第 ${pvTblNow} 张表：按行序排成 1、2、3…，只动序号那一列`
      : '点一条表格里的问题，或滚到那张表，再点这里：只顺当前看的那张表';
  }
  function pvTblSync() {
    // 点了条目就按那条的表来；只有用户自己滚到别的表上，才改目标
    if (Date.now() - pvTblPinnedAt < 1200) { pvTblTip(); return; }
    const t = pvTblFromView();
    if (t) pvTblNow = t;
    pvTblTip();
  }

  function pvJump(anchorId, itemEl, idx) {
    if (!pvDocEl || !anchorId) return;
    // 离开上一条时，框里没回车的字先记下来
    {
      const ob = $('#pv-editbox');
      if (ob && pvCur >= 0 && (idx === undefined || idx !== pvCur)) pvDraft[pvCur] = ob.innerText;
    }
    const el = pvDocEl.querySelector('[id="' + anchorId + '"]');
    if (!el) return;
    pvDocEl.querySelectorAll('.pv-hit').forEach(n => n.classList.remove('pv-hit'));
    pvDocEl.querySelectorAll('.pv-hit-row').forEach(n => n.classList.remove('pv-hit-row'));
    pvDocEl.querySelectorAll('.pv-cell').forEach(n => n.classList.remove('pv-cell'));
    // 表格行：整行不铺底，只有真正出错的那一格标黄
    {
      const itS = (pvState && idx !== undefined) ? pvState.issues[idx] : null;
      const tS = pvTargetEl(el, itS);
      if (tS) tS.classList.add('pv-hit'); else el.classList.add('pv-hit-row');
    }
    // 上面只预览，改字在下边那个框里；表格里落到出错的那一格，行容器不动
    const itNow = (pvState && idx !== undefined) ? pvState.issues[idx] : null;
    const edEl = pvTargetEl(el, itNow) || el;
    // 对不上具体某一格时只能给整行：这时候不许落字，免得把整行写成一段
    pvEditEl = (itNow && itNow.loc && itNow.loc.table && edEl === el) ? null : edEl;
    // 表格按行定锚，再把范围收窄到出错的那一格，不然一整行都是黄的看不出哪格
    if (edEl !== el) edEl.classList.add('pv-cell');
    el.scrollIntoView({ block: 'center', behavior: 'smooth' });
    $$('#pv-list .pv-item').forEach(n => n.classList.remove('is-on'));
    if (itemEl) itemEl.classList.add('is-on');
    if (idx !== undefined) {
      pvCur = idx;
      pvCurEl = el;
      const tbOf = (itNow && itNow.loc && itNow.loc.table) || 0;
      if (tbOf) {
        pvTblNow = tbOf;
        pvTblPinnedAt = Date.now();
        pvTblTip();          // 点哪条，按钮上的提示就跟着换成那张表
      }
      // 同一行里可能有好几条问题，锚点（行）一样，落到的格子不一样：
      // 键里必须带上这条自己的位置和原文，不然第二条会沿用上一格的原文
      const k = pvKey(anchorId, itNow);
      if (!(k in pvBaseMap)) pvBaseMap[k] = (edEl.innerText || '').replace(/\u00a0/g, ' ');
      pvBase = pvBaseMap[k];
      // 框里先摆原文：建议要不要用、怎么用，让用户自己按「按建议改」
      const box = $('#pv-editbox');
      if (box) box.textContent = pvBase;
      pvHisReset(pvBase);
      if (idx !== undefined) delete pvApplied[idx];
      pvEditBar();
      pvBoxFit();
      pvPlaceSuggest();
      pvFit();                 // 换条目后按内容重新贴一下高度，别一直占满 86vh
    }
  }

  function pvEditOk() {
    const box = $('#pv-editbox');
    if (!pvState || pvCur < 0 || !box) return;
    {
      // 表格里这一格没在预览里对上（合并格/文字被前面的改动带走）：不许落字，
      // 否则会整行或整格写到别人头上 —— 之前"改完冒出两个日期、还错行"就是这么来的
      const itc = pvState.issues[pvCur];
      if (itc && itc.loc && itc.loc.table && !pvEditEl) {
        return log('这一格在右栏没对上，先在右栏点它、再改；这次没写', 'l-err');
      }
    }
    const clean = t => String(t || '').replace(/\u00a0/g, ' ').replace(/\r/g, '').trim();
    const now = clean(box.innerText);
    const old = clean(pvBase);
    // 序号列只该是 1、2、3 这样的短数字。把日期、长编号填进序号列，
    // 整表就会串成两格日期、后面全错行 —— 这一条必须当场挡住
    {
      const itc0 = pvState.issues[pvCur];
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
    pvCustom[pvCur] = { old, new: now };
    pvState.dec[pvCur] = 'fix';
    delete pvDraft[pvCur];
    pvRerender();
    pvEditBar();
    pvPaintOne(pvCur);
    pvNextTodo(pvCur);
  }

  // 整段都按用户写的来：把这一段全文当成这条的改法，同段其他条一并算已处理
  function pvClose() {
    const m = $('#pv-mask');
    if (m) m.classList.remove('is-on');
    // 只是收起来，当前停在哪条、框里写到一半的字都留着
    {
      const ob = $('#pv-editbox');
      if (ob && pvCur >= 0) pvDraft[pvCur] = ob.innerText;
    }
    pvEditBar();

    if (pvPrevEd) { pvPrevEd.removeAttribute('contenteditable'); pvPrevEd = null; }
    const sg = $('#pv-sug');
    if (sg) sg.style.display = 'none';
    const dd = $('#pv-doc');
    if (dd) { dd.classList.remove('has-sug'); dd.style.removeProperty('--sugw'); }
  }

  // 处理过的（改完 / 忽略）一律收进顶部那条折叠条，不占列表；默认收起，点一下能重看。
  // 列表里只剩还没处理的，所以「自动跳下一条」才有意义。
  let pvFoldOpen = false;
  function pvUpdFold() {
    const list = $('#pv-list');
    if (!list || !pvState) return;
    let done = 0;
    $$('#pv-list .pv-item').forEach(r => {
      const d = !!pvState.dec[+r.dataset.i];
      r.classList.toggle('is-done', d);
      r.classList.toggle('is-fold', d);
      if (d) done++;
    });
    let bar = $('#pv-fold');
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
      const s = document.createElement('span');
      const em = document.createElement('em');
      bar.appendChild(s);
      bar.appendChild(em);
      bar.addEventListener('click', () => {
        pvFoldOpen = !pvFoldOpen;
        pvUpdFold();
      });
      list.insertBefore(bar, list.firstChild);
    }
    bar.querySelector('span').textContent = pvFoldOpen
      ? `已处理 ${done} 条，都摊在这儿`
      : `已收起 ${done} 条（改过 / 忽略的），点开重看`;
    bar.querySelector('em').textContent = pvFoldOpen ? '收起' : '展开';
  }

  // 这条弄完就往下走一条，不用自己再找
  function pvNextTodo(from) {
    if (!pvState) return;
    const n = pvState.issues.length;
    // 只往后走：走到最后一条就停下。绕回第一条会让人以为"跳到第一个了"
    for (let i = from + 1; i < n; i++) {
      if (!pvState.dec[i]) {
        const row = $('#pv-list .pv-item[data-i="' + i + '"]');
        pvFoldOpen = false;              // 顺手把折叠条收回去
        pvUpdFold();
        if (row) pvJump(pvState.issues[i].anchor, row, i);
        return;
      }
    }
    // 没有下一条了：停在这一条，别把高亮和右栏丢掉
    $$('#pv-list .pv-item').forEach(n => n.classList.remove('is-on'));
    const stay = $('#pv-list .pv-item[data-i="' + from + '"]');
    if (stay) stay.classList.add('is-on');
    const left = pvState.issues.filter((_, k) => !pvState.dec[k]).length;
    if (left) {
      log(trtpl('这条是最后一条，前面还有 {0} 条没处理', left), 'l-info');
    } else {
      log('从头到尾都过了一遍，点右上角「完成」写文件', 'l-info');
    }
  }

  // 标题行右边的符号键：键盘打不出来的括号、序号、单位，点一下落到光标处
  const PV_SYMS = [
    ['标点', '，。、；：？！“”‘’（）【】《》〈〉「」『』—…·～'],
    ['不好打的', '｛｝［］〔〕〖〗﹙﹚﹝﹞‰℃°※№§¶†‡'],
    ['序号', '①②③④⑤⑥⑦⑧⑨⑩⑪⑫⑴⑵⑶⑷⒈⒉⒊ⅠⅡⅢⅣⅤ'],
    ['数学与量', '±×÷≠≈≤≥∞√∑∏πµΩ％‰′″½¼¾¹²³'],
    ['箭头与其他', '→←↑↓↔⇒★☆○●△▲□■◇◆©®™√']
  ];
  // 编辑框里的逐步撤销：每动一下先存一份，点「撤销」退一步
  let pvHis = [];        // 逐步撤销：从旧到新的历史文本
  // 撤销按「做过的事」走，不按「现在停在哪条」走：改完自动跳了下一条，
  // 点撤销也照样能退回刚处理的那一条，并滚回它。
  let pvUndoStack = [];  // 每次处理前记一份 {i, dec, custom}
  let pvSeqCovered = {}; // 被整表顺号覆盖掉的序号条目（清单里记已处理，落盘交给补丁）
  let pvSeqPatch = {};   // 一键重排只改预览：{表号: {rows:[{para,row,col,old,new}]}}，点「完成」才落盘
  let pvRedoStack = [];  // 撤销过的，按右箭头顺序拾回来
  let pvSeen = null;     // 上一次看到的文本，用来判「刚才是从什么变成什么」
  function pvSnap() {
    const box = $('#pv-editbox');
    if (!box) return;
    const t = (box.innerText || '').replace(/\u00a0/g, ' ');
    if (pvSeen === null || pvSeen === t) { pvSeen = t; return; }
    if (pvHis[pvHis.length - 1] !== pvSeen) pvHis.push(pvSeen);
    if (pvHis.length > 80) pvHis.shift();
    pvRedoStack = [];                   // 又动手改了：之前撤掉的那条路就作废
    pvSeen = t;
  }
  function pvHisReset(t) { pvHis = []; pvSeen = String(t == null ? '' : t); }   // 恢复栈不在这儿清：跳条目时撤掉的东西还要能拾回来
  function pvCaretEnd(box) {
    box.focus();
    const r = document.createRange();
    r.selectNodeContents(box); r.collapse(false);
    const sel = window.getSelection();
    sel.removeAllRanges(); sel.addRange(r);
  }
  // 一条处理前的样子：撤销就是把「处理状态 + 右栏改后的字」一起退回去
  function pvSnapOf(i) {
    return {
      i,
      dec: (pvState && pvState.dec[i]) || '',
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
    const cp = o => JSON.parse(JSON.stringify(o || {}));
    return {
      all: 1,
      dec: pvState ? pvState.dec.slice() : [],
      custom: cp(pvCustom), applied: cp(pvApplied),
      put: cp(pvPut), draft: cp(pvDraft),
      patch: cp(pvSeqPatch), covered: cp(pvSeqCovered),
      cur: pvCur
    };
  }
  function pvRestoreAll(s) {
    if (!pvState || !s) return;
    pvState.dec = (s.dec || []).slice();
    pvCustom = s.custom || {}; pvApplied = s.applied || {};
    pvPut = s.put || {}; pvDraft = s.draft || {};
    pvSeqPatch = s.patch || {}; pvSeqCovered = s.covered || {};
    // 右栏：先全部按原文铺回，再把"已改"的按改后画上
    pvState.issues.forEach((_, i) => pvPaintBack(i));
    pvState.issues.forEach((it, i) => { if (pvState.dec[i] === 'fix' && pvCustom[i]) pvPaintOne(i); });
    // 一键重排改过的格也要照着补丁再画一遍
    Object.keys(pvSeqPatch).forEach(t => {
      const rows = (pvSeqPatch[t] && pvSeqPatch[t].rows) || [];
      rows.forEach(r => {
        const cell = pvSeqCell(r);
        if (!cell) return;
        cell.textContent = r.new;
        cell.classList.add('pv-changed');
      });
    });
    pvRerender(); pvUpdFold(); pvTally(); pvEditBar();
    const i = (s.cur != null && s.cur >= 0) ? s.cur : -1;
    const row = i >= 0 ? $('#pv-list .pv-item[data-i="' + i + '"]') : null;
    if (row) {
      if (pvState.dec[i]) { pvFoldOpen = true; pvUpdFold(); }
      pvJump(pvState.issues[i].anchor, row, i);
    }
    pvBoxFit();
  }

  function pvSnapApply(s) {
    if (!pvState || !s || !pvState.issues[s.i]) return;
    pvState.dec[s.i] = s.dec;
    if (s.custom) pvCustom[s.i] = s.custom; else delete pvCustom[s.i];
    delete pvApplied[s.i];
    delete pvPut[s.i];       // 自动填过的标记也退掉，撤销后能重新「按建议改」
    delete pvDraft[s.i];     // 草稿不留，回来就是原文
    if (s.dec) pvPaintOne(s.i); else pvPaintBack(s.i);
    pvRerender(); pvUpdFold(); pvTally(); pvEditBar();
    const row = $('#pv-list .pv-item[data-i="' + s.i + '"]');
    if (row && s.dec) {              // 恢复回来的这条是"已处理"，躺在折叠条里，先摊开才看得见
      pvFoldOpen = true;
      pvUpdFold();
    }
    if (row) pvJump(pvState.issues[s.i].anchor, row, s.i);   // 撤到哪条，右栏就滚到哪条
  }
  // 「撤销」：退掉最近处理过的那一条，不看你此刻停在哪一条。
  // 改完会自动跳到下一条，按"当前这条"撤就永远撤不动 —— 这就是之前撤不了的根因。
  // 预览是一行行 div（行 id 就是校对时的行号 wlN），按行号+列号拿那一格
  function pvSeqCell(r) {
    if (!pvDocEl || !r) return null;
    const tr = pvDocEl.querySelector('[id="wl' + r.para + '"]');
    if (!tr) return null;
    const tds = tr.querySelectorAll('.pv-td');
    const ci = typeof r.col === 'number' ? r.col : 0;
    const at = (ci >= 0 && ci < tds.length) ? tds[ci] : null;
    const txt = at ? (at.innerText || '').replace(/\u00a0/g, ' ').trim() : null;
    if (at && (!r.old || txt === String(r.old).trim())) return at;
    // 列号对不上（合并格、空列）：这一行里找文字正好是原来那个号的那一格
    for (let k = 0; k < tds.length; k++) {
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
    const box = $('#pv-editbox');
    const clean = t => String(t == null ? '' : t).replace(/\u00a0/g, ' ');
    if (!pvUndoStack.length) {
      // 一条都还没处理过，但框里被手改过：至少把框退回原文
      if (box && clean(box.innerText) !== clean(pvBase)) {
        box.textContent = pvBase;
        pvSeen = clean(box.innerText);
        pvPlaceSuggest(); pvCaretEnd(box); pvBoxFit();
        return log('撤销：框里回到原文', 'l-ok');
      }
      return log('还没处理过哪一条，没得撤', 'l-err');
    }
    const back = pvUndoStack.pop();
    if (back && back.all) {                // 这一步撤的是「还原」：整份状态搬回去
      pvRedoStack.push(pvStateSnapshot());
      pvRestoreAll(back);
      return log('撤销：回到点「还原」之前，刚改的都还在', 'l-ok');
    }
    pvRedoStack.push(pvSnapOf(back.i));    // 记着处理后的样子，右箭头要拾回来
    pvSnapApply(back);
    const it = pvState.issues[back.i];
    log(trtpl('撤销：{0}这一条退回没处理', (it && it.pos ? it.pos + ' · ' : '')), 'l-ok');
    pvBoxFit();
  }
  // 撤销的反向：「恢复」把刚撤掉的那一条按处理过的样子摆回去
  function pvRedoStep() {
    if (!pvState) return;
    if (!pvRedoStack.length) return log('还没有撤过东西，没得恢复', 'l-err');
    const fwd = pvRedoStack.pop();
    if (fwd && fwd.all) {                  // 拾回来的是「还原」那一步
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
    const before = pvStateSnapshot();      // 先拍一份，误点了还能按「撤销」退回来
    pvState.issues.forEach((_, i) => {
      if (pvCustom[i]) pvPaintBack(i);   // 动过的块按原文铺回去
    });
    // 一键重排改的预览格也要按原来的字铺回去
    Object.keys(pvSeqPatch).forEach(t => {
      const rows = (pvSeqPatch[t] && pvSeqPatch[t].rows) || [];
      rows.forEach(r => {
        const cell = pvSeqCell(r);
        if (!cell) return;
        cell.textContent = r.old;
        cell.classList.remove('pv-changed');
      });
    });
    pvSeqPatch = {}; pvSeqCovered = {};
    pvState.dec = pvState.issues.map(() => '');
    pvCustom = {}; pvApplied = {}; pvDraft = {}; pvPut = {};
    pvHisReset(''); pvUndoStack.push(before); pvRedoStack = [];   // 还原本身也是一步，按「撤销」先退它，再往前退逐条
    pvFoldOpen = false;
    pvRerender();
    pvUpdFold();
    pvTally();
    const first = $('#pv-list .pv-item');
    if (first) first.click();
    log('已还原到最初状态：清单和右栏都回到刚校对完的样子（点错了按「撤销」能退回来）', 'l-info');
  }

  function pvInsertSym(ch) {
    const box = $('#pv-editbox');
    if (!box) return;
    const sel = window.getSelection();
    let done = false;
    if (sel && sel.rangeCount) {
      const r = sel.getRangeAt(0);
      if (box.contains(r.commonAncestorContainer) || r.commonAncestorContainer === box) {
        r.deleteContents();
        const t = document.createTextNode(ch);
        r.insertNode(t);
        r.setStartAfter(t); r.collapse(true);
        sel.removeAllRanges(); sel.addRange(r);
        done = true;
      }
    }
    if (!done) {
      box.appendChild(document.createTextNode(ch));
      const r = document.createRange();
      r.selectNodeContents(box); r.collapse(false);
      sel.removeAllRanges(); sel.addRange(r);
    }
    box.focus();
    box.dispatchEvent(new Event('input', { bubbles: true }));
  }
  function pvSymInit() {
    const pop = $('#pv-sym-pop'), btn = $('#pv-sym');
    if (!pop || !btn || pop.dataset.ready) return;
    pop.dataset.ready = '1';
    const seen = {};
    PV_SYMS.forEach(g => {
      const t = document.createElement('div');
      t.className = 'pv-sym-g';
      t.textContent = g[0];
      pop.appendChild(t);
      const grid = document.createElement('div');
      grid.className = 'pv-sym-grid';
      Array.from(g[1]).forEach(ch => {
        if (seen[ch]) return;
        seen[ch] = 1;
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = ch;
        // 按下就拦住默认行为，编辑框里的光标位置才不会丢
        b.addEventListener('mousedown', e => e.preventDefault());
        b.addEventListener('click', e => { e.stopPropagation(); pvInsertSym(ch); });
        grid.appendChild(b);
      });
      pop.appendChild(grid);
    });
    btn.addEventListener('mousedown', e => e.preventDefault());
    btn.addEventListener('click', e => {
      e.stopPropagation();
      const on = pop.classList.toggle('is-on');
      btn.classList.toggle('is-on', on);
    });
    document.addEventListener('click', e => {
      if (!pop.classList.contains('is-on')) return;
      if (pop.contains(e.target) || btn.contains(e.target)) return;
      pop.classList.remove('is-on');
      btn.classList.remove('is-on');
    });
  }

  const PV_ICO_X = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4.2 4.2l7.6 7.6M11.8 4.2l-7.6 7.6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';
  const PV_ICO_OK = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.6 8.4l3 3 5.8-6.4" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  function pvRow(it, i) {
    const can = !!(it.fix || it.fixlabel);
    const dec = (pvState && pvState.dec[i]) || '';
    const b = document.createElement('div');
    b.className = 'pv-item lv-' + (it.level === 'error' ? 'error' : 'warn')
      + (dec === 'skip' ? ' is-skip' : '') + (dec === 'fix' ? ' is-fix' : '')
      + (pvCustom[i] ? ' is-hand' : '');
    b.dataset.i = String(i);
    const markTitle = dec === 'fix' ? '这条已处理，点一下撤销'
      : dec === 'skip' ? '已标为忽略，点一下恢复'
        : '忽略这条（不用改，只做标记）';
    b.innerHTML = `<button type="button" class="pv-mark${dec === 'fix' ? ' is-fix' : ''}"`
      + ` data-a="${dec === 'skip' ? 'undo' : dec === 'fix' ? 'undo' : 'skip'}" title="${markTitle}">`
      + (dec === 'fix' ? PV_ICO_OK : PV_ICO_X) + `</button>`
      + `<div class="pv-meta">${it.pos} · ${it.kind}</div>`
      + `<div class="pv-snip">${pvSnip(it.snip)}</div>`
      + `<div class="pv-tip">${pvSnip(it.suggest)}</div>`;
    ;
    b.querySelector('.pv-mark').addEventListener('click', e => {
      e.stopPropagation();
      if (!pvState) return;
      const cur = pvState.dec[i];
      pvStepPush(i);                     // 忽略 / 取消忽略都能撤
      let skipped = false;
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
        const row2 = $('#pv-list .pv-item[data-i="' + i + '"]');
        if (row2) pvJump(it.anchor, row2, i);
      }
    });
    b.addEventListener('click', () => pvJump(it.anchor, b, i));
    return b;
  }


  // 面板高度按内容贴合，最多到 88vh：内容少不空一大片，内容多到顶后内部滚动，
  // 底部「还原 / 修改」那一栏始终贴在最下
  function pvFit() {
    const win = $('#pv-win'), doc = $('#pv-doc');
    if (!win || !doc) return;
    // 和 CSS 里 .pv-win 的 74vh / 780px 上限对齐，内容再高也不许把浮窗顶到全屏
    const max = Math.max(420, Math.min(window.innerHeight * 0.74, 780));
    // 改字框已按内容自适高（一句话就一行），这里只要不让面板矮到框和列表贴一起
    const floor = (pvState && pvCur >= 0) ? 460 : 420;
    win.style.height = 'auto';
    doc.classList.add('is-auto');
    const want = Math.ceil(win.getBoundingClientRect().height);
    doc.classList.remove('is-auto');
    win.style.height = Math.max(floor, Math.min(want, max)) + 'px';
  }

  function pvOpen(pv, checks) {
    const mask = $('#pv-mask');
    if (!mask) return;
    pvDocEl = $('#pv-doc');
    const list = $('#pv-list');
    pvFile = (pv && pv.file) || '';
    pvSeqPatch = {};                    // 换了结果，上一份顺号的预览补丁就作废
    pvSeqCovered = {};
    lastPv = pv || lastPv;
    const sub = $('#pv-sub');
    const cnt = $('#pv-count');
    if (sub) {
      const nm = pv.file ? pv.file.split(/[\\/]/).pop() : '';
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
    pvState = { issues: pv.issues, file: pv.file || '',
                checks: Array.isArray(checks) ? checks.slice() : null,
                dec: pv.issues.map(() => '') };
    pvCur = -1; pvCurEl = null; pvBase = ''; pvCustom = {}; pvBaseMap = {}; pvPut = {}; pvCellIdx = {};
    pvApplied = {}; pvDraft = {};
    // 预览此刻还是原始样子：先把每条问题所在格的原文记下来。
    // 不先记的话，一键重排或改过之后再点回这一条，会把改后的字当成"原文"，
    // 后面「撤销 / 还原」就只能回到改后的样子，回不到最初
    if (pvDocEl) {
      pv.issues.forEach(it => {
        if (!it.anchor) return;
        const el = pvDocEl.querySelector('[id="' + it.anchor + '"]');
        if (!el) return;
        const k = pvKey(it.anchor, it);
        if (!(k in pvBaseMap)) {
          const cel = pvTargetEl(el, it) || el;
          pvBaseMap[k] = (cel.innerText || '').replace(/\u00a0/g, ' ');
        }
      });
    }
    pvEditBar();
    pv.issues.forEach((it, i) => list.appendChild(pvRow(it, i)));
    pvFoldOpen = false;
    list.classList.remove('is-open');
    pvUpdFold();
    pvTally();
    mask.classList.add('is-on');
    // 打开就落在第一处，省得自己先点一下
    const first = list.querySelector('.pv-item');
    if (first) setTimeout(() => { first.click(); pvTblSync(); }, 60);
  }

  let pvFile = '';
  let lastPv = null;
  let pvState = null;          // { issues, file, dec: [] }  dec[i] = 'fix' | 'skip' | ''
  let pvCur = -1;              // 当前在右边改的是哪一条
  let pvCurEl = null;          // 那一条对应的预览元素
  let pvBase = '';             // 当前这块的原文（第一次打开它时的样子）
  let pvBaseMap = {};          // 锚点 -> 原文：同一段改了几次，都拿最初那份做底
  let pvPut = {};              // 已经先把自动改法填进预览的条目，别重复填
  let pvCustom = {};           // i -> { old, new }  用户手工改成的样子
  let pvApplied = {};          // i -> 1  建议已经填进编辑框，还没点「修改」
  let pvDraft = {};            // i -> 框里改到一半、还没回车的字；收起再回来接着写

  function pvTally() {
    if (!pvState) return;
    const tot = pvState.issues.length;
    const fix = pvState.dec.filter(d => d === 'fix').length;
    const skip = pvState.dec.filter(d => d === 'skip').length;
    const cnt = $('#pv-count');
    if (cnt) cnt.textContent = trtpl('共 {0} 条 · 已改 {1} · 忽略 {2}', tot, fix, skip);
  }
  // 改完之后右侧要跟着变：把那格/那段的字换成改后的样子，
  // 不然左边写着"已改"、右边还是老文字，看着像没生效
  function pvPaintOne(i) {
    if (!pvState || !pvDocEl) return;
    const it = pvState.issues[i], c = pvCustom[i];
    if (!it || !c) return;
    const el = pvDocEl.querySelector('[id="' + it.anchor + '"]');
    if (!el) return;
    const cell = pvTargetEl(el, it);
    if (!c.whole && !cell) return;   // 这一格在预览里没对上：宁可不画，也不能写到别的格上
    const box = c.whole ? el : cell;
    box.innerText = c.new;
    box.classList.add('pv-changed');
    const ed = $('#pv-editbox');
    if (ed && pvCur === i) ed.textContent = c.new;
  }
  function pvPaintBack(i) {
    if (!pvState || !pvDocEl) return;
    const it = pvState.issues[i];
    if (!it) return;
    const el = pvDocEl.querySelector('[id="' + it.anchor + '"]');
    if (!el) return;
    const cell = pvTargetEl(el, it);
    if (!cell) return;
    cell.classList.remove('pv-changed');
    cell.innerText = pvBaseMap[pvKey(it.anchor, it)] || cell.innerText;
  }
  // 收起再打开：右栏还停在原来那一条，框里没回车的字也还在
  function pvResume() {
    const mask = $('#pv-mask');
    if (!mask || !pvState) return;
    mask.classList.add('is-on');
    const box = $('#pv-editbox');
    if (pvCur >= 0 && pvState.issues[pvCur]) {
      const it = pvState.issues[pvCur];
      pvJump(it.anchor, $('#pv-list .pv-item[data-i="' + pvCur + '"]'), pvCur);
    } else {
      const first = $('#pv-list .pv-item:not(.is-fold)');
      if (first) first.click();
    }
    const b2 = $('#pv-editbox');
    if (b2 && pvCur >= 0) {
      const keep = pvDraft[pvCur] !== undefined ? pvDraft[pvCur]
        : (pvCustom[pvCur] ? pvCustom[pvCur].new : null);
      if (keep !== null) { b2.textContent = keep; }
      pvHisReset(b2.innerText);
    }
    pvEditBar();
    pvBoxFit();
    pvFit();
  }

  function pvRerender() {
    const list = $('#pv-list');
    if (!list || !pvState) return;
    list.innerHTML = '';
    pvState.issues.forEach((it, i) => {
      const row = pvRow(it, i);
      const d = pvState.dec[i];
      if (d) {
        row.classList.toggle('is-fix', d === 'fix');
        row.classList.toggle('is-skip', d === 'skip');
        const btn = row.querySelector(`.pv-act button[data-a="${d}"]`);
        if (btn) btn.classList.add('is-on');
      }
      list.appendChild(row);
    });
    pvUpdFold();
    pvTally();
  }

  // 完成：到这一步才真的写文件
  async function pvDone() {
    if (!pvState) return;
    const picks = [];
    pvState.dec.forEach((d, i) => {
      if (d === 'fix' && !pvSeqCovered[i]) picks.push(i);   // 序号那条交给整表补丁
    });
    // 一键重排只改了预览，这里连同逐条改动一起落盘
    const seq = Object.keys(pvSeqPatch).map(t => ({
      table: +t, rows: (pvSeqPatch[t] && pvSeqPatch[t].rows) || []
    })).filter(x => x.rows.length);
    if (!picks.length && !seq.length) {
      // 一条都没改也照样出副本：点「完成」就是要一份文件，不该被拦下来
      log('这一条都没挑，照样给你出一份「（已校对）」副本，内容和原件一致', 'l-info');
    }
    const src = pvState.file;
    const isDone = /（已校对）/.test(src);
    const suf = '（已校对）';
    const out = isDone ? src : src.replace(/(\.[^.\\/]+)$/, suf + '$1');
    // 用户自己在右边改过的，按他改的落盘
    const customs = {};
    Object.keys(pvCustom).forEach(k => {
      const i = +k;
      if (pvState.dec[i] === 'fix') customs[k] = pvCustom[k];
    });
    try {
      const j = await api('/api/proofread-fix', {
        file: src, out, picks, total: pvState.issues.length, customs, seq,
        checks: pvState.checks || null,
      });
      const r = (j && j.result) || {};
      log(`完成：改了 ${r.done || 0} 条 → ${r.out || out}${r.note ? '（' + r.note + '）' : ''}`, 'l-ok');
      if (r.drift) log('这份文件在扫描后有了变化，已按每条的原文逐条对过，对不上的那几条没动', 'l-warn');
      const covered = Object.keys(pvSeqCovered).length;
      const left = Math.max(0, pvState.issues.length - picks.length - covered);
      if (left > 0) log(`另有 ${left} 条按你的选择没动`, 'l-warn');
      const idle = pvState.issues.filter((_, i) => pvPut[i] && !pvState.dec[i]).length;
      if (idle > 0) log(`有 ${idle} 条右边已经填好、但没按回车确认，这次没写进去`, 'l-warn');
      log('原件没动，只多出一份「（已校对）」副本；没按回车确认的条目这次不写进去', 'l-info');
      pvSeqPatch = {}; pvSeqCovered = {};
      pvClose();
      pvState = null; lastPv = null;
    } catch (err) {
      log('没写成：' + (err && err.message ? err.message : err), 'l-err');
    }
  }

  pvSymInit();
  {
    const ub = $('#pv-undo');
    if (ub) ub.addEventListener('click', pvUndoStep);
    const rb = $('#pv-redo');
    if (rb) rb.addEventListener('click', pvRedoStep);
    const eb = $('#pv-editbox');
    if (eb) {
      eb.addEventListener('input', () => { pvSnap(); pvBoxFit(); });
      eb.addEventListener('paste', () => setTimeout(pvSnap, 0));
    }
  }
  const pvMask = $('#pv-mask');
  if (pvMask) {
    // 点蒙层空白处：跟对比面板一样收起来，不关掉
    pvMask.addEventListener('click', (e) => {
      if (e.target !== pvMask || !pvState) return;
      pvClose();                        // 结果留在暂存里，回来还在
    });
    const done = $('#pv-done');
    if (done) done.addEventListener('click', pvDone);
    const eok = $('#pv-edit-ok');
    if (eok) eok.addEventListener('click', pvEditOk);
    // 「还原」＝整份回到最初：清单、右栏、改过/忽略的记录一并清掉
    const eundo = $('#pv-edit-undo');
    if (eundo) eundo.addEventListener('click', pvResetAll);
    const min = $('#pv-min');
    if (min) min.addEventListener('click', () => {
      pvClose();                        // 收起，不销毁：点「查看暂存」原样回来
    });
    // 右侧那颗「按建议改」跟着内容滚
    document.addEventListener('scroll', e => {
      if (e.target && e.target.id === 'pv-doc') { pvPlaceSuggest(); pvTblSync(); }
    }, true);

    const sug = $('#pv-sug');
    if (sug) sug.addEventListener('click', () => { if (pvCur >= 0) pvApplySuggest(pvCur); });

    // 导出报告：按界面上这份清单出 Word，处理状态、改后文字都在里面
    on('#pv-export', 'click', async () => {
      if (!pvState || !pvState.issues.length) return log('先把校对结果打开，再导出报告', 'l-err');
      const rows = pvState.issues.map((it, i) => {
        const c = pvCustom[i];
        const dec = pvState.dec[i] || '';
        return {
          pos: it.pos || '', kind: it.kind || '', snip: it.snip || '',
          suggest: it.suggest || '', state: dec,
          after: dec === 'fix' ? ((c && c.new) || it.fix || '') : '',
        };
      });
      const stats = {
        fix: pvState.dec.filter(d => d === 'fix').length,
        skip: pvState.dec.filter(d => d === 'skip').length,
      };
      try {
        await run('导出报告', async () => {
          const j = await api('/api/proofread-report', { file: pvState.file, rows, stats });
          toast('报告已导出');
          return `校对报告：${j.out}`;
        });
      } catch (err) {
        log('报告没导出来：' + (err && err.message ? err.message : err), 'l-err');
      }
    });

    // 一键重排序号：只把右栏预览里那张表的序号顺好，不生成文件；
    // 点「完成」时才跟别的改动一起写进「（已校对）」副本
    on('#pv-seqfix', 'click', async () => {
      const src = (pvState && pvState.file) || (lastPv && lastPv.file) || '';
      if (!src) return log('先点「开始校对/对比」校对一份文件', 'l-err');
      // 目标表：刚点过哪条就是哪条所在的表；没点过就看右栏当前滚到哪张
      const cur = (pvState && pvCur >= 0) ? (pvState.issues[pvCur] || null) : null;
      let tb = 0;
      if (Date.now() - pvTblPinnedAt < 1200 && pvTblNow) tb = pvTblNow;
      else tb = pvTblFromView() || pvTblNow || ((cur && cur.loc && cur.loc.table) || 0);
      if (!tb) {
        return log('先点左边一条表格里的问题（右栏跳到那张表），再点「一键重排序号」', 'l-err');
      }
      await run('排序号', async () => {
        const j = await api('/api/seq-plan', { file: src, table: tb });
        const rows = (j.tables && j.tables[0] && j.tables[0].rows) || [];
        if (!rows.length) return log(trtpl('第 {0} 张表的序号本来就顺，没有要改的', tb), 'l-info');
        // 直接在预览里改那一格，文件一个字都不动
        let painted = 0;
        rows.forEach(r => {
          const cell = pvSeqCell(r);
          if (!cell) return;
          cell.textContent = r.new;
          cell.classList.add('pv-changed');
          painted++;
        });
        const prev = pvSeqPatch[tb] || { rows: [] };
        // 同一行重排两次就覆盖，别在补丁里堆两份
        const keep = prev.rows.filter(x => !rows.some(r => r.para === x.para));
        pvSeqPatch[tb] = { rows: keep.concat(rows) };
        // 这张表里的序号问题已经被整表顺号管了：清单里也记成处理过，
        // 免得左边还挂着几条"没改"。落盘只走 seq 补丁，不重复写。
        pvState.issues.forEach((it, i) => {
          const l2 = it.loc || {};
          if (+l2.table !== +tb) return;
          if (!/序号|Numbering/i.test(it.kind || '')) return;
          pvState.dec[i] = 'fix';
          pvSeqCovered[i] = true;
        });
        pvRerender(); pvUpdFold(); pvTally();
        // 顺号之后，之前那些条目的撤销顺序接不上了：清掉，免得撤到别的条目上
        pvUndoStack = []; pvRedoStack = [];
        log(painted < rows.length
          ? trtpl('已在右栏把第 {0} 张表的 {1} 行序号顺好（另有 {2} 行没在预览里对上）；点「完成」才写进文件',
                  tb, painted, rows.length - painted)
          : trtpl('已在右栏把第 {0} 张表的 {1} 行序号顺好；点「完成」才写进文件', tb, painted), 'l-ok');
        return j.log;
      });
    });

    const pvDoc = $('#pv-editbox');
    if (pvDoc) pvDoc.addEventListener('keydown', e => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        pvEditOk();
      }
    });
    // 换了文件，上一份的结果就作废：面板收掉，小条也收起
    document.addEventListener('input', e => {
      if (!e.target || e.target.id !== 'cp-a') return;
      // 选择栏空了，对比结果就没有对象了：面板和右下角气泡一并收掉
      if (!String(e.target.value || '').trim() && cvState) cvClose();
      pvClose();
      pvState = null; lastPv = null;
    });
    const reopen = $('#cp-reopen');
    if (reopen) reopen.addEventListener('click', () => {
      // 暂存还在就原样展开，重建一遍会把改到一半的条目全清掉
      if (pvState) {
        pvResume();
        return;
      }
      if (cvState) {
        cvResume();
        return;
      }
      if (lastPv && lastPv.issues && lastPv.issues.length) pvOpen(lastPv, lastPv.checks);
      else log('还没有暂存的东西：先点「开始校对/对比」跑一遍，改到一半收起也不会丢', 'l-err');
    });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && pvMask.classList.contains('is-on')) pvClose();
    });
  }

  /* ---------- 帮助面板 ---------- */
  const HELP_DATA = [
    [
      "先看这儿",
      [
        [
          "这个工具能干什么",
          "把零散的办公杂活收在一个窗口里：校对错别字和标点、比两个文件的差异、给扫描件量装订留白、把整页图片按版式分组、批量改名和建文件夹、删文件和表格行列、合并文档、表格互填与回填、格式转换与转 PDF、压缩解压、加密保险柜、文件夹扫描、清理维护。用完直接关，不装服务，不注册。"
        ],
        [
          "装在什么系统上能用",
          "Windows 7 SP1 及以上都能用：Win7 和 Server 2008 R2 请用文件名里带 win7 的包，其余 Windows 版本用普通包。Linux x86_64 用 .run 安装包，龙芯 LoongArch64 用 .deb 安装包。绿色包解开就能用，配置和日志都写在程序自己的目录里，换电脑拷走整个文件夹即可。"
        ],
        [
          "文件会不会传到网上",
          "不会。校对、对比、装订检测、格式转换、压缩解压全在这台电脑上算，断网也一样用。程序不会主动连接互联网，也不做联网的更新检查，文件不出这台电脑。"
        ],
        [
          "生成的东西存在哪",
          "统一放在「设置 → 输出位置」那个文件夹，各页面不再单独问存到哪。产物都是新的一份，名字带「（已校对）」「（已排序号）」「（合并）」这类后缀，原文件一个字都不动。"
        ],
        [
          "怎么知道它正在干什么",
          "窗口底部那行「运行记录」是实时进度和结果。点右上角「后台」能看到更细的过程，包括每一步调了什么，Esc 关掉。跑到一半想停，按弹窗里的取消即可，已经写完的文件不会回滚。"
        ],
        [
          "快捷键",
          "Esc 关掉当前弹窗，F1 打开这个帮助。校对面板里：回车＝提交修改，Shift+回车＝在框里换行，Ctrl+Z 撤销，Ctrl+Shift+Z 恢复。列表、搜索框、改名预览里按 ↑↓ 可以在条目之间连着走，改名预览里双击可全选一条。"
        ],
        [
          "文件怎么放进去",
          "三种都行：直接把文件或文件夹拖进窗口；点旁边的「选择文件」「选文件夹」；或者把路径粘进地址框（多个路径用换行分开）。拖文件夹时，功能支持文件夹就直接接，不支持会提示你先选里面的文件。"
        ],
        [
          "弄坏了怎么恢复",
          "原文件全程只读，改出来的都是副本，所以最坏情况是删掉产物重跑一遍。删错的东西先在中转站里，确认前都能拿回来；确认删除时进系统回收站，还能再还原。设置里还有「清理维护」，只清本程序自己的临时残留和空文件夹。"
        ]
      ]
    ],
    [
      "批量处理",
      [
        [
          "几份文档怎么合成一份",
          "「批量处理 → 合并文档」，把要合的文件一起拖进来（同类型最好），按住左边的 ⋮⋮ 拖动排顺序，选合并后的格式（Word / Excel / PPT / PDF / 文本），点「合并」。生成的是一份新文件，原来的几份都不动。"
        ],
        [
          "合并的顺序按什么算",
          "默认按你放进列表的先后，拖 ⋮⋮ 可以改；也可以点列表上方按文件名排序。合并按从上到下的顺序拼接，第一份的页面设置（纸张、页边距）通常决定整份的样子。"
        ],
        [
          "不同格式能不能混着合",
          "能，但只能搬得动的内容：文字、表格这些会按顺序拼进去，图片和复杂版式以第一份为准。要版式整齐，建议先转成同一种格式再合。"
        ],
        [
          "改名模板怎么写",
          "「批量处理 → 批量改名」，把文件加进来，在模板框里写新名字，用占位符自动编号：原名、序号、日期、扩展名都能插进去。右边会一行行预览改完的样子，不满意就改模板，预览跟着变。"
        ],
        [
          "顺序怎么调、单条怎么改",
          "按住条目左边的 ⋮⋮ 可以拖动换位置，序号会跟着重排。想单独改某一条，双击它的名字直接编辑，回车确认；按 Tab 或 ↓ 可以连着改下一条。末尾的 × 是把这条从列表里剔掉，不动文件。"
        ],
        [
          "改完能撤回吗",
          "能。执行完在结果里点「撤销改名」，最近一次改名会按记录倒回去，包括编号顺序。改过很多轮以后只能回退最后一轮，重要文件建议先试跑一小批。"
        ],
        [
          "拿一张表当名单改名",
          "在改名页选「按名单改名」，把 Excel 或文本名单放进去，选哪一列是新名字，预览确认后执行。名单行数和文件数不一样会提示，不会自己猜着配。"
        ],
        [
          "一次建一批文件夹",
          "「批量处理 → 批量建文件夹」，选父目录，一行写一个名字，或者写一个模板加数量（序号可放开头、中间、末尾）。先看预览，重名的会标出来并被跳过，确认后创建。"
        ],
        [
          "文件、文件夹怎么删",
          "把要删的拖到右上角「中转站」或直接拖进窗口，列表里核对一遍，点确认才真删。删除先进系统回收站，误删可以还原；中转站里点「清除列表」只是清空待删清单，不代表已删。"
        ],
        [
          "文档里的表格行、列怎么删",
          "在「批量删除」里选文档类型，写清楚删哪里：例如「表2.序号3」删第 2 张表序号为 3 的那一行，或者用区域写法删一段。可以先预览命中的行，确认后生成一份副本，原件不动。Word 表格有合并单元格时，按合并后的实际行算。"
        ]
      ]
    ],
    [
      "加密保险柜",
      [
        [
          "文件怎么锁进去",
          "「加密保险柜」里把文件加进来，设一个密码（建议再记下恢复码），点锁定，生成一个加密柜文件。柜子可以随便拷走，只有密码或恢复码能打开。"
        ],
        [
          "怎么拿出来、密码忘了怎么办",
          "选中柜子输入密码解锁，文件会按原来的名字解出来。密码和恢复码都丢了就打不开，没有后门，也没有客服能帮你要回来——设密码时务必把恢复码抄在别处。"
        ]
      ]
    ],
    [
      "压缩解压",
      [
        [
          "怎么压缩",
          "把文件或文件夹拖进「压缩解压」，选 zip 或 7z，需要的话设密码、分卷大小，点开始。产物默认沿用第一个文件的名字。"
        ],
        [
          "怎么解压",
          "把压缩包丢进去，先看包里的清单，可以只勾其中几个再解。加密包会先问密码，密码不对不会解开半个文件。解压默认放到压缩包旁边新建的文件夹里。"
        ],
        [
          "rar 为什么只能解不能压",
          "rar 的压缩算法不开放，程序里带的是解压库，所以能解 rar 但不能生成 rar。要打 rar 请装 WinRAR；打 zip 和 7z 不需要装任何东西。"
        ]
      ]
    ],
    [
      "格式转换",
      [
        [
          "什么能转成什么",
          "把文件丢进「格式转换」，右边会按它实际是什么类型列出可选项：PDF 转图片 / 纯文本 / Word / 表格，图片转图片（含 iPhone 的 HEIC），图片合成 PDF，Word、表格、PPT 转 PDF，表格转 CSV，文本转 Word，音乐换格式。列出来的就是能做的，没列的不硬做。"
        ],
        [
          "PDF 转 Word 为什么版式会变",
          "PDF 本身没有段落和表格结构，只有一行行摆好位置的文字。转出来的 Word 是把文字重新排进段落，字体、行距、分栏都可能变；扫描件要先做文字识别才有文字。要求版式一模一样时，别用转 Word，直接用 PDF。"
        ],
        [
          "老格式和 WPS 格式怎么办",
          ".doc、.wps、.wpt、.et、.ett、.dps 这些可以直接拖进来。Windows 上会先借用本机的 WPS 或 Office 转一份临时文件再处理，没有就退到 LibreOffice；临时文件用完即删，原文件不动。"
        ]
      ]
    ],
    [
      "文字识别",
      [
        [
          "图片里的字怎么取出来",
          "「文字识别」里加图片或 PDF（可以多张），选识别语言（中文、英文、中英混排），点开始。结果按页给出，可以复制，也可以存成 txt。"
        ],
        [
          "表格能还原成表格吗",
          "能，识别到表格线时会按行列还原；表格线不清楚、单元格里有换行的，行列可能串，出来以后核对一遍再拿去用。"
        ],
        [
          "识别不准怎么办",
          "清晰、正的扫描件最准；手机斜着拍的、光照不均的、字很小的会差一些。可以先旋转摆正、调高对比度再识别；非常重要的内容建议人工过一遍，别直接当定稿。"
        ]
      ]
    ],
    [
      "图片分组",
      [
        [
          "按什么分组",
          "只看版式，不认字：每组第一页（表头那一页）长得像一个模子，续页是另一种样子。程序用表格线位置、顶部标题墨迹、整幅版式轮廓三条线索互相印证，再决定在哪里切组。卷内目录、公文合同、票据证书、连续书页都能分。"
        ],
        [
          "PDF 怎么算",
          "单页 PDF 当成一张整页图参与分组，分组后改名改的是这个 PDF 的文件名；多页 PDF 请先到「拆分文件」拆成一页一份再来。"
        ],
        [
          "分错了怎么改",
          "结果页可以先把分组的边界拖一下，或者把某张图拖到别的组、合并两组。确认之后再改名，改名规则是「组名_页序」，比如 1、1_1、1_2，主名永远排在前面，张数过 9 会补零。"
        ]
      ]
    ],
    [
      "拆分文件",
      [
        [
          "按什么拆",
          "PDF 按页拆；Word 可以按分页符、按标题或按固定段数拆；表格按行数或按某一列的值拆。选好规则先看预览，确认每一份从哪开始到哪结束。"
        ],
        [
          "拆出来怎么命名",
          "默认是「原名_序号」，序号补零保证排序不乱；也可以带上每份的标题。拆出来的文件放在原文件旁边的子文件夹里。"
        ]
      ]
    ],
    [
      "表格互填 / 回填",
      [
        [
          "互填怎么用",
          "选目标表和来源表，程序按表头名字把来源的列填进目标对应的列，表头写法不同（姓名 / 员工姓名）也能对上。先看预览里哪一列对哪一列，没问题再写出新的一份。"
        ],
        [
          "回填怎么用",
          "把 Word 里合并过的表格（一格横跨几行那种）放进来，程序按合并关系还原成规整的 Excel：一行一条记录，合并单元格的值向下填满。多张表可以拼成一张，每张表名前加一列来源。"
        ]
      ]
    ],
    [
      "校对 / 对比",
      [
        [
          "校对怎么做",
          "「校对 / 对比」里把文件放进第一个框，第二个框留空；勾要查的项目（标点、序号、空缺、格式、日期负数、易错词、一致性），点「开始校对/对比」。几秒后弹出面板，左边一条条列问题。"
        ],
        [
          "右边那一块怎么用",
          "点左边任意一条，右边就滚到那一处并标黄，出错的那一格可以直接改字。改完按回车（或点「修改」）这条就算处理了，右栏立刻显示改后的文字。一个字都没动就按回车，按「忽略」记，收进折叠条、接着看下一条；走到最后一条就停住，不会绕回第一条。"
        ],
        [
          "面板上的按钮各管什么",
          "「修改」提交这一条的改动；条目右上角的 × 是「这条不用改」，标成忽略并自动跳到下一条；「撤销」把当前这条退回没处理，「恢复」把刚撤掉的那条拾回来；「还原」是整份回到刚校对完的样子，清单和右栏一起清空；「一键重排序号」按行序把表里的序号顺成连续；「导出报告」按当前清单出一份 docx；「完成」才真正写文件；「收起」把面板关小但状态留着，「查看暂存」能原样回来。"
        ],
        [
          "改完的字什么时候写进文件",
          "点「完成」才写。写的时候生成一份「（已校对）」副本，手改的字按原来那一段的格式写回去，加粗、斜体、字号都跟着，原文件不动。中途收起、最小化、切页面，回来内容都还在。"
        ],
        [
          "这条不想改",
          "点条目右上角的 ×，标成忽略，自动跳到下一条。处理过的条目（改完的和忽略的）都收进列表顶上的折叠条，不再占列表；想重看就点折叠条展开。忽略只影响报告和计数，原文件一个字不动。"
        ],
        [
          "撤销、恢复、还原差在哪",
          "「撤销」针对当前这一条：把它从已处理退回没处理，右栏回到原文，清单也回到待处理，并滚回这一条。「恢复」是撤销的反向，把刚撤掉的那一条连同改后的文字一起拾回来。「还原」是整份重来：所有改过的、忽略的都清掉，清单和右栏回到刚校对完的样子。"
        ],
        [
          "序号那几条在说什么",
          "「缺号」是中间跳过去了；「重号」是两条一个号；「回退到 1」是又从 1 开始。从 1 重新开始时，如果前面正好是新表、新标题或空行，算新的一段，不提示；否则会让你核对是不是漏了。"
        ],
        [
          "一键重排序号会顺哪张表",
          "先点中那条断号的问题，再点面板顶上的「一键重排序号」，只顺它所在的那张表；没点中哪条就是整份文件里的表都顺一遍。只动序号那一列，别的字和格式不碰，结果是新的一份「（已排序号）」。"
        ],
        [
          "导出报告里有什么",
          "七列：序号、位置、类型、原文、建议、处理、改后；页首写明共几条、已改几条、忽略几条。导的是当前这份清单（筛过、排过序的都算），另存成「（校对报告）」，原件不动。"
        ],
        [
          "对比怎么用",
          "第一个框放原稿，第二个框放改后那份，点「开始校对/对比」。左边列差异，右边上下两栏对照原文，点一条两栏一起滚到同一处。对比只读，不生成任何文件，也不改原件；只在这一侧出现的内容，另一栏会写「这一处右侧没有」。"
        ],
        [
          "校对查不出来的东西",
          "它按规则查字面：标点、序号、空格、日期、单位、配对符号、易错词、前后一致性。事实对不对、逻辑通不通、语气合不合适，这些要靠人。专用名词和行业术语如果被误报，可以加进忽略，别硬改。"
        ]
      ]
    ],
    [
      "装订检测",
      [
        [
          "怎么检测",
          "「装订检测」里把扫描件、照片、整份 PDF 或者整个文件夹放进去，选页间距档位和装订方向，点「开始检测」。左边逐页列出不够的，右边看大图。"
        ],
        [
          "量的是什么",
          "从装订那一侧的纸边往里量，到第一处墨迹为止的空白有多少毫米，再和你要的标准比。够了标绿，不够标红并写出差多少；两条线会画在图上，一条是要的标准，一条是实际量到的。"
        ],
        [
          "三档页间距怎么选",
          "小 15 mm、中 20 mm、大 25 mm，也可以自己填。按你实际装订方式选：胶装一般要留得多，骑马钉和活页可以少一些。同一批稿子用同一个标准，结论才好比。"
        ],
        [
          "严格和宽松差在哪",
          "严格：标准范围内只要有一点墨迹就算不够。宽松：该范围内非白像素占比低于你填的百分比（默认 0.5%）就放过，适合带装订孔、扫描噪点、手写划痕的稿子。拿不准时先用严格跑一遍，再看误报。"
        ],
        [
          "为什么一次只看一边",
          "装订只吃一条边。左边装订就只看左边，右边同时有内容也不算不合格；上下装订同理。要两边都保证，就分两次跑。"
        ],
        [
          "结果怎么带走",
          "右边「导出 Excel」导的是正在看的这份清单：筛过、排过序的都算，A 列序号、B 列名称、C 列结论。整个文件夹丢进来时，表头会写上文件夹名。"
        ]
      ]
    ],
    [
      "文件夹扫描",
      [
        [
          "扫描能看出什么",
          "选一个目录，程序列出里面的文件数、占用大小、按类型分布，以及重复文件和空文件夹。适合先看清一个盘或一个项目文件夹到底被什么占着，再决定删什么。"
        ],
        [
          "会不会误删",
          "扫描本身只读，不动任何文件。要删得你自己在中转站里确认；程序也不会去扫系统盘根目录这类位置，避免手滑。"
        ]
      ]
    ],
    [
      "设置与维护",
      [
        [
          "输出位置",
          "所有产物的落点都在「设置 → 输出位置」，点一下能直接跳到那个文件夹。换位置只影响以后生成的，已经生成的不动。"
        ],
        [
          "界面语言",
          "右上角的地球按钮切中文 / English，切完整个界面和生成的文件名都跟着变，不用重启。"
        ],
        [
          "外观",
          "设置里可以跟系统深浅色，也可以手动固定浅色或深色。窗口大小、最近文件夹这些也会记住。"
        ],
        [
          "清理维护",
          "只扫你选的目录，找本程序留下的临时残留和空文件夹，列出来让你确认，确认后进回收站，能还原。不碰系统文件，也不做「一键全盘清理」这种事。"
        ],
        [
          "回收站和中转站",
          "中转站是待删清单：东西拖进去还没删，点确认才删。删除先进系统回收站，误删去系统回收站还原。中转站的「清除列表」只是把清单清空，不删文件。"
        ],
        [
          "环境自检",
          "侧栏的「环境自检」会查运行时、字体、图片引擎、压缩工具、Office/WPS 借用情况这些，哪一项缺了会写清楚，方便判断某个功能为什么用不了。"
        ]
      ]
    ],
    [
      "出问题怎么办",
      [
        [
          "双击没反应、只有白窗口",
          "先看程序目录里的 boot.log，最后几行通常写着卡在哪一步。Win7 和 Server 2008 R2 请确认用的是文件名带 win7 的包，普通包在 Win7 上起不来。仍然打不开时，把 boot.log 最后二十行发我。"
        ],
        [
          "提示读不到磁盘路径",
          "说明现在打开的是浏览器窗口，不是应用窗口。浏览器出于安全拿不到本地路径，拖文件请在应用窗口里拖，或者用「选择文件」按钮。"
        ],
        [
          "一批文件跑到一半失败",
          "看运行记录里第一条红色的。最常见是某个文件正被 Word 或 Excel 打开着，关掉那个文件再跑一次；其次是文件在移动硬盘或网络盘上掉线，拷到本地再试。"
        ],
        [
          "很慢",
          "校对和装订检测都是多线程，几百页一般十几秒。特别慢先看文件是不是在网络盘上、扫描分辨率是不是特别大（600 dpi 的彩扫会比 200 dpi 慢好几倍），必要时先压一下图片再来。"
        ],
        [
          "提示 No module named 'docx'",
          "这是 2.3 之前的包缺了 Word 读写库。换 2.3 及以后的安装包即可，不用装 Python，也不用装 Office。"
        ],
        [
          "界面变成了英文 / 想换回来",
          "右上角地球按钮切换，切完立即生效。切到英文后，生成的文件名也会是英文，方便发给别人。"
        ]
      ]
    ]
  ];

  let helpCat = 0;

  function helpRender() {
    const nav = $('#help-nav'), doc = $('#help-doc');
    if (!nav || !doc) return;
    nav.innerHTML = '';
    HELP_DATA.forEach((g, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = trText(g[0]);
      if (i === helpCat) b.className = 'is-on';
      b.addEventListener('click', () => { helpCat = i; helpRender(); });
      nav.appendChild(b);
    });
    const g = HELP_DATA[helpCat] || HELP_DATA[0];
    const dl = document.createElement('dl');
    let html = '<h4>' + trText(g[0]) + '</h4>';
    // 小标题一行一句，正文单独一段：扫一眼就知道这条讲什么，不用整段读
    g[1].forEach(qa => {
      html += '<h5>' + trText(qa[0]) + '</h5><p>' + trText(qa[1]) + '</p>';
    });
    doc.innerHTML = html;
    doc.scrollTop = 0;
  }

  function helpOpen(on) {
    const m = $('#help-mask');
    if (!m) return;
    if (on) { helpRender(); m.classList.add('is-on'); }
    else m.classList.remove('is-on');
  }

  const helpBtn = $('#btn-help');
  if (helpBtn) helpBtn.addEventListener('click', () => helpOpen(true));
  const helpX = $('#help-x');
  if (helpX) helpX.addEventListener('click', () => helpOpen(false));
  const helpMask = $('#help-mask');
  if (helpMask) helpMask.addEventListener('click', e => { if (e.target === helpMask) helpOpen(false); });
  document.addEventListener('keydown', e => {
    if (e.key === 'F1') { e.preventDefault(); helpOpen(true); }
    else if (e.key === 'Escape' && helpMask && helpMask.classList.contains('is-on')) helpOpen(false);
  });

  /* ---------- 文件夹扫描 ---------- */

  var scanReport = '';      // var：go() 在文件更早的位置也会调到 resetScan()
  var scanBusy = false;
  var scanSrc = '';         // 这份结果是对哪个路径扫出来的

  function resetScan() {
    if (scanBusy) return;   // 正在扫就别清，扫完自己会画上去
    scanReport = '';
    scanSrc = '';
    const out = $('#scan-out');
    if (out) out.hidden = true;
    const hold = $('#scan-hold');
    if (hold) hold.hidden = false;
    const st = $('#scan-stats');
    if (st) st.innerHTML = '';
    const tx = $('#scan-text');
    if (tx) tx.textContent = '';
    const ob = $('#scan-open');
    if (ob) ob.disabled = true;
  }

  /* 路径那一格被叉掉、或者改成了别的路径，上次扫出来的东西就不作数 */
  (function watchScanPath() {
    const el = $('#scan-path');
    if (!el) return;
    const onChange = () => {
      if (scanBusy) return;
      const v = el.value.trim();
      if (!v || (scanSrc && v !== scanSrc)) resetScan();
    };
    el.addEventListener('input', onChange);
    el.addEventListener('change', onChange);
  })();

  on('[data-run="scan"]', 'click', async () => {
    const path = ($('#scan-path') && $('#scan-path').value.trim()) || '';
    if (!path) return log('先选一个文件夹', 'l-err');
    scanBusy = true;
    await run('扫描', async () => {
      const j = await api('/api/scan', { path });
      scanSrc = path;
      if ($('#scan-out')) $('#scan-out').hidden = false;
      if ($('#scan-hold')) $('#scan-hold').hidden = true;
      if ($('#scan-text')) $('#scan-text').textContent = j.log || '（没有输出）';
      renderScanStats(j.log || '');
      scanReport = j.report || '';
      const ob = $('#scan-open');
      if (ob) ob.disabled = !scanReport;
      return j.report ? `报告已生成：${j.report}` : '扫描完成';
    }).finally(() => { scanBusy = false; });
  });

  /* ---------- 清理维护（设置页） ---------- */
  let clPreview = { junk_files: [], empty_dirs: [] };

  function clWhat() {
    const w = [];
    if ($('#cl-what-junk') && $('#cl-what-junk').checked) w.push('junk');
    if ($('#cl-what-empty') && $('#cl-what-empty').checked) w.push('empty');
    return w;
  }

  function clIsRoot(p) {
    return /^[A-Za-z]:[\\/]?$/.test(p) || p === '/' || p === '\\';
  }
  function clGuard() {
    const path = ($('#cl-path') && $('#cl-path').value.trim()) || '';
    if (!path) { log('先选一个文件夹', 'l-err'); return null; }
    if (clIsRoot(path)) { log('不允许扫描整个盘或根目录，请选一个具体的文件夹', 'l-err'); return null; }
    if (!clWhat().length) { log('至少勾选一类要清理', 'l-err'); return null; }
    return path;
  }

  function clRenderPreview(j) {
    const hold = $('#cl-hold'), out = $('#cl-out');
    if (!out) return;
    clPreview = j || { junk_files: [], empty_dirs: [] };
    const junk = clPreview.junk_files || [];
    const empty = clPreview.empty_dirs || [];
    const jsum = (clPreview.summary && clPreview.summary.junk) || junk.length;
    const esum = (clPreview.summary && clPreview.summary.empty) || empty.length;
    if (hold) hold.hidden = !!(jsum || esum);
    out.hidden = !(jsum || esum);
    out.innerHTML = '';
    const group = (title, list, total) => {
      if (!total) return;
      const g = document.createElement('div');
      g.className = 'cl-group';
      const h = document.createElement('div');
      h.className = 'cl-group-head';
      h.textContent = `${title} · ${total}`;
      g.appendChild(h);
      list.slice(0, 3).forEach(x => {
        const row = document.createElement('div');
        row.className = 'cl-row';
        row.textContent = x.name;
        row.title = x.path;
        g.appendChild(row);
      });
      if (total > list.length) {
        const more = document.createElement('div');
        more.className = 'cl-row dim';
        more.textContent = `… 其余 ${total - list.length} 项`;
        g.appendChild(more);
      }
      out.appendChild(g);
    };
    group('临时残留', junk, jsum);
    group('空文件夹', empty, esum);
  }

  on('[data-run="clean-preview"]', 'click', async () => {
    const path = clGuard();
    if (!path) return;
    await run('清理预览', async () => {
      const j = await api('/api/clean/preview', { path, what: clWhat().join(',') });
      clRenderPreview(j);
      const n = (j.summary && (j.summary.junk + j.summary.empty)) || 0;
      return n ? `命中 ${n} 项，确认后才进回收站` : '这个文件夹没有可清理项';
    });
  });

  on('[data-run="clean"]', 'click', async () => {
    const path = clGuard();
    if (!path) return;
    const what = clWhat().join(',');
    try {
      await api('/api/clean/start', { path, what });
    } catch (e) {
      log(String(e.message || e), 'l-err');
      return;
    }
    // 进度直接写在运行记录里：共多少项、已清理多少项，数字一直动
    let p = null;
    for (;;) {
      await new Promise(r => setTimeout(r, 280));
      try { p = await api('/api/clean/progress'); } catch { continue; }
      if (p.error) { logLiveDone(`清理没做成：${p.error}`); return; }
      if (p.stage === 'scan') {
        logLive(`清理维护：正在统计可清理项（已扫 ${p.seen} 个文件夹）`);
      } else {
        const tail = p.name ? ` · 正在处理 ${p.name}` : '';
        logLive(`清理维护：共 ${p.total} 项，已清理 ${p.done} 项${tail}`);
      }
      if (!p.running) break;
    }
    logLiveDone(`清理完成：清走 ${p.cleaned} 项` + (p.skip ? `，跳过 ${p.skip} 项` : '') +
                '（都在回收站，能还原）');
    try {
      const pv = await api('/api/clean/preview', { path, what });
      clRenderPreview(pv);
    } catch {}
    toast(`清理完成：${p.cleaned} 项` + (p.skip ? `（跳过 ${p.skip}）` : ''));
  });

  function scanStats(text) {
    const out = [];
    let m = text.match(/文件\s*(\d+)\s*个[，,]\s*共\s*([\d.]+\s*\w+)/);
    if (m) { out.push(['文件数', m[1], '个']); out.push(['总大小', m[2].replace(/\s+/, ' ')]); }
    if ((m = text.match(/子文件夹\s*(\d+)\s*个/))) out.push(['子文件夹', m[1], '个']);
    if ((m = text.match(/空文件夹\s*(\d+)\s*个/))) out.push(['空文件夹', m[1], '个', m[1] !== '0']);
    // 类型统计只认「（根目录）」下面那几行，子文件夹的分类会重复算进来
    const types = [];
    let inRoot = false;
    for (const line of text.split('\n')) {
      if (/[（(]根目录[)）]/.test(line)) { inRoot = true; continue; }
      if (!inRoot) continue;
      const t = line.match(/^\s{2,}(\S+)\s+(\d+)\s*(张|件|个|份)/);
      if (!t) { if (line.trim() && !/^\s{2,}/.test(line)) inRoot = false; continue; }
      if (/^(文件|子文件夹|空文件夹)$/.test(t[1])) continue;
      if (types.some(x => x[0] === t[1])) continue;
      types.push([t[1], t[2], t[3]]);
      if (types.length >= 4) break;
    }
    return out.concat(types);
  }

  function renderScanStats(text) {
    const box = $('#scan-stats');
    if (!box) return;
    box.innerHTML = '';
    for (const [k, v, unit, hot] of scanStats(text)) {
      const d = document.createElement('div');
      d.className = 'stat' + (hot ? ' hot' : '');
      d.innerHTML = '<div class="k"></div><div class="v"></div>';
      d.children[0].textContent = k;
      d.children[1].textContent = v;
      if (unit) {
        const s = document.createElement('small');
        s.textContent = unit;
        d.children[1].appendChild(s);
      }
      box.appendChild(d);
    }
  }

  on('#scan-open', 'click', async () => {
    if (!scanReport) return log('还没有报告，先扫一次', 'l-err');
    try {
      await api('/api/reveal', { path: scanReport });
      setState('已打开', 'ok');
    } catch (e) {
      log('打不开：' + e.message, 'l-err');
    }
  });

  on('#scan-copy', 'click', async () => {
    const t = $('#scan-text');
    if (!t) return;
    try {
      await navigator.clipboard.writeText(t.textContent);
      setState('已复制', 'ok');
    } catch {
      log('浏览器不让复制，手动选一下吧', 'l-err');
    }
  });

  /* ---------- 批量改名：规则用下拉，不让人手写 ---------- */

  const rnFolder = $('#rn-folder');
  const rnFiles = $('#rn-files');
  const rnPrefix = $('#rn-prefix');
  const rnTpl = $('#rn-tpl');
  const rnStart = $('#rn-start');
  const rnDigits = $('#rn-digits');
  const rnSeq = $('#rn-seq');
  const rnSort = $('#rn-sort');
  const rnList = $('#rn-list');
  const rnEmpty = $('#rn-empty');
  const rnCount = $('#rn-count');
  const rnWarn = $('#rn-warn');
  const rnGo = $('#rn-go');
  const rnAll = $('#rn-all');
  const rnXls = $('#rn-xls');
  let rnListNames = [];       // 表格第一列读进来的名字

  let rnDirs = [];           // 一次拖进来好几个文件夹时，全记在这
  let rnSelfTouched = false; // 用户自己点过「改文件夹名」就不再替他改
  let previewTimer = 0;
  let rnRows = [];          // 每行：{path, old, new, edit, size, thumb, conflict, checked}
  let rnManual = [];        // 拖过顺序：按拖完的先后记住绝对路径
  // 用户点 × 从这批里剔掉的路径。文件夹是整目录扫出来的，光删屏幕上的行
  // 没用，下次重扫又回来，所以得记住"这些不要"，重扫时按它过滤。
  let rnDropped = new Set();   // 预览里点 × 剔掉的条目，执行时不再算进去
  let rnTarget = '';           // 这份预览是按哪个文件夹扫出来的；同一个目标重填一遍不该让剔掉的复活
  let rnNote = '';          // 按名单改时，有多少对上了、多少没对上

  // 三种来路：手写的模板（序号能放到中间，像 第{n}卷）> 名字框 + 序号 > 原名 + 序号
  function currentTemplate() {
    const tpl = (rnTpl && rnTpl.value.trim()) || '';
    if (tpl) return tpl;
    const p = (rnPrefix && rnPrefix.value.trim()) || '';
    // 序号直接接在后面，不垫下划线：要分隔符自己写在名字里（第{n}卷 那种也行）
    return p ? (p + '{n}') : '{name}{n}';
  }

  function byList() {
    return !!(rnXls && rnXls.value.trim());
  }

  function syncModeUi() {
    const list = byList();
    const seqRow = $('#rn-seq-row');
    const cellRow = $('#rn-cell-row');
    if (seqRow) seqRow.hidden = list;      // 按表格改的时候，序号那几项不该还亮着
    const tplRow = $('#rn-tpl-row');
    if (tplRow) tplRow.hidden = list;      // 名字都来自表格了，模板也没用
    if (cellRow) cellRow.hidden = !list;
  }

  function rnDirHint() {
    if (!rnFolder) return;
    const n = rnDirs.length;
    rnFolder.placeholder = n > 1 ? `已选 ${n} 个文件夹（这里显示第一个）` : '要改名的文件夹';
    rnFolder.title = n > 1 ? rnDirs.join('\n') : '';
  }

  function rnPaths() {
    const raw = (rnFiles && rnFiles.value) || '';
    return raw.split('\n').map(x => x.trim()).filter(Boolean);
  }

  function rnBody() {
    const manual = (rnSort && rnSort.value === 'manual' && rnManual.length) ? rnManual.slice() : null;
    return {
      folder: manual ? '' : ((rnFolder && rnFolder.value.trim()) || ''),
      folders: (!manual && rnDirs.length > 1) ? rnDirs : [],
      paths: manual || rnPaths(),
      template: currentTemplate(),
      start: Number(rnStart && rnStart.value) || 1,
      digits: Number(rnDigits && rnDigits.value) || 2,
      seq: (rnSeq && rnSeq.value) || 'num',
      keep_ext: true,
      case: '',
      sort: manual ? 'manual' : ((rnSort && rnSort.value) || 'name'),
      set_ext: '',
      names: rnListNames.join('\n'),
    };
  }

  // 拖动换顺序：立刻在界面上挪，同时把顺序记下来重算序号
  /* 改名预览：按住左边 ⋮⋮ 拖。指针事件实现，宿主抢不了 */
  pointerSort($('#rn-list'), {
    handle: '.grip',
    arr: () => rnRows,
    after: () => {
      rnManual = rnRows.map(r => r.path);
      if (rnSort) rnSort.value = 'manual';
      const ul = $('#rn-list');
      if (ul) [...ul.querySelectorAll('li')].forEach((li, i) => { li.dataset.i = String(i); });
      invalidate();
    },
  });

  /* WebView2 里宿主的文件拖放会抢走 HTML5 的 draggable，draggable="true"
     常常变成摆设（拖了没反应）。所以列表内排序一律自己用鼠标事件算：
     按下 → 移动超过 5 像素才算开拖 → 经过谁就插到谁旁边 → 松手收尾。 */
  function pointerSort(ul, opts) {
    if (!ul || ul.dataset.psort === '1') return;
    ul.dataset.psort = '1';
    const handleSel = opts.handle || '';
    const getArr = opts.arr;
    let from = -1, startY = 0, active = false;

    const pick = (el) => (el && el.closest ? el.closest('li') : null);

    ul.addEventListener('mousedown', (ev) => {
      if (ev.button !== 0) return;
      const li = pick(ev.target);
      if (!li || li.parentElement !== ul) return;
      if (handleSel) {
        if (!ev.target.closest(handleSel)) return;
      } else if (ev.target.closest('input,textarea,select,button,a,.idx,.rm')) {
        return;                      // 输入框、删除键这些别当成拖动
      }
      from = [...ul.children].indexOf(li);
      startY = ev.clientY;
      active = false;
      ev.preventDefault();           // 顺手别把文字选上
    });

    document.addEventListener('mousemove', (ev) => {
      if (from < 0) return;
      const li = ul.children[from];
      if (!li) { from = -1; return; }
      if (!active) {
        if (Math.abs(ev.clientY - startY) < 5) return;
        active = true;
        li.classList.add('dragging');
        ul.classList.add('psorting');
      }
      ev.preventDefault();
      const box = ul.getBoundingClientRect();       // 拖到边缘自动滚，文件多也拖得到头
      if (ev.clientY < box.top + 26) ul.scrollTop -= 14;
      else if (ev.clientY > box.bottom - 26) ul.scrollTop += 14;
      const over = pick(document.elementFromPoint(ev.clientX, ev.clientY));
      if (!over || over === li || over.parentElement !== ul) return;
      const r = over.getBoundingClientRect();
      const before = (ev.clientY - r.top) < r.height / 2;
      ul.insertBefore(li, before ? over : over.nextElementSibling);
      const to = [...ul.children].indexOf(li);
      const arr = getArr();
      const [row] = arr.splice(from, 1);
      arr.splice(to, 0, row);
      from = to;
    });

    document.addEventListener('mouseup', () => {
      if (from < 0) return;
      const li = ul.children[from];
      const moved = active;
      from = -1;
      active = false;
      if (li) li.classList.remove('dragging');
      ul.classList.remove('psorting');
      if (moved && opts.after) opts.after();
    });
  }

  /* 老接口留着：数组跟着换，换完调 after 重画 */
  function sortableList(ul, arr, after) {
    pointerSort(ul, { arr: () => arr, after });
  }

  function invalidate() {
    clearTimeout(previewTimer);
    if (rnGo) rnGo.disabled = true;
    previewTimer = setTimeout(refreshPreview, 260);
  }

  async function refreshPreview() {
    const body = rnBody();
    if (!body.folder && !body.paths.length) {
      rnRows = [];
      rnNote = '';
      paintNote();
      if (rnList) rnList.innerHTML = '';
      if (rnEmpty) rnEmpty.hidden = false;
      if (rnCount) rnCount.textContent = '—';
      if (rnWarn) rnWarn.textContent = '';
      if (rnGo) rnGo.disabled = true;
      return;
    }
    if (byList() && cellConflict()) {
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
      return;
    }
    if (byList() && !body.names.trim()) {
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
      return;
    }
    try {
      const j = await api(byList() ? '/api/rename/bylist' : '/api/rename/preview', body);
      rnTarget = byList() ? '' : (body.folder || '');
      rnNote = j.note || '';
      renderPreview(j);
    } catch (e) {
      rnRows = [];
      if (rnList) rnList.innerHTML = '';
      if (rnWarn) {
        rnWarn.textContent = /不在了/.test(e.message)
          ? '这几项已经不在了（可能刚改完名或被移走），重新拖一次就行'
          : e.message;
        rnWarn.style.color = 'var(--danger)';
      }
      if (rnGo) rnGo.disabled = true;
    }
  }

  function paintNote() {
    const el = $('#rn-note');
    if (!el) return;
    const txt = byList() ? rnNote : '';
    el.hidden = !txt;
    el.textContent = txt;
  }

  function previewStats() {
    const picked = rnRows.filter(r => r.checked);
    const ready = picked.filter(r => (r.edit || '').trim() && r.edit !== r.old);
    const bad = picked.filter(r => r.bad);
    if (rnCount) rnCount.textContent = rnRows.length
      ? `${picked.length}/${rnRows.length}` : '0';
    if (rnWarn) {
      if (bad.length) {
        rnWarn.textContent = `${bad.length} 个新名字撞上了`;
        rnWarn.style.color = 'var(--danger)';
      } else {
        rnWarn.textContent = ready.length ? `要改 ${ready.length} 个` : '';
        rnWarn.style.color = '';
      }
    }
    if (rnGo) rnGo.disabled = ready.length === 0 || bad.length > 0
      || (byList() && cellConflict());
    paintNote();
  }

  function buildRow(r, i) {
    const li = document.createElement('li');
    li.dataset.i = i;

    const grip = document.createElement('span');
    grip.className = 'grip';
    grip.textContent = '⋮⋮';
    grip.title = '按住拖，换这一条的先后（序号会跟着变）';

    const ck = document.createElement('label');
    ck.className = 'ck';
    const box = document.createElement('input');
    box.type = 'checkbox';
    box.checked = r.checked !== false;
    box.onchange = () => {
      r.checked = box.checked;
      li.classList.toggle('off', !box.checked);
      if (rnAll) rnAll.checked = rnRows.every(x => x.checked);
      previewStats();
    };
    ck.appendChild(box);

    const thumb = document.createElement('div');
    thumb.className = 'thumb ph';
    thumb.textContent = (r.old.split('.').pop() || '—').slice(0, 4).toUpperCase();
    if (r.thumb) {
      const img = document.createElement('img');
      img.className = 'thumb';
      img.loading = 'lazy';
      img.src = thumbUrl(r.path);
      img.onerror = () => img.replaceWith(thumb);
      li.appendChild(img);
    } else {
      li.appendChild(thumb);
    }

    const o = document.createElement('div');
    o.className = 'nm old';
    o.textContent = r.old;
    o.title = r.old;

    const a = document.createElement('span');
    a.className = 'arrow';
    a.textContent = '→';

    const inp = document.createElement('input');
    inp.className = 'newname';
    inp.value = r.edit != null ? r.edit : r.new;
    inp.spellcheck = false;
    inp.title = '点这里直接改这一条的名字';
    const check = () => {
      r.edit = inp.value.trim();
      const dup = rnRows.some(x => x !== r && x.checked && (x.edit || '').trim() === r.edit && r.edit);
      r.bad = dup || !r.edit;
      inp.classList.toggle('bad', r.bad);
      previewStats();
    };
    inp.addEventListener('input', check);
    // 双击这条名字：整名全选（蓝底），直接打字就覆盖
    inp.addEventListener('dblclick', () => { inp.focus(); inp.select(); });
    // Tab / ↓ 跳下一条并全选，↑ 跳上一条并全选；纯键盘连着改
    function moveNeighbor(dir) {
      const lis = Array.from(rnList ? rnList.querySelectorAll('li[data-i]') : []);
      const cur = lis.indexOf(li);
      let n = cur + dir;
      while (n >= 0 && n < lis.length && lis[n].classList.contains('off')) n += dir;
      if (n < 0 || n >= lis.length) { inp.blur(); return; }
      const t = lis[n].querySelector('.newname');
      if (t) { t.focus(); t.select(); }
    }
    inp.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { inp.blur(); e.preventDefault(); }
      else if (e.key === 'Tab' || e.key === 'ArrowDown') { e.preventDefault(); moveNeighbor(1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); moveNeighbor(-1); }
    });

    const m = document.createElement('span');
    m.className = 'meta';
    m.textContent = size(r.size);

    const del = document.createElement('button');
    del.type = 'button';
    del.className = 'row-del';
    del.textContent = '×';
    del.title = '把这一条从这批里去掉（不会删磁盘上的文件）';
    del.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      rnDropped.add(r.path);
      // 手动拖进来的文件：清单里那一行也得去掉，不然重新拉一次又冒出来
      const ta = $('#rn-files');
      if (ta && ta.value.trim()) {
        const keep = ta.value.split('\n').map(x => x.trim())
          .filter(x => x && x !== r.path);
        ta.value = keep.join('\n');
        try { ta.dispatchEvent(new Event('change', { bubbles: true })); } catch (err) {}
      }
      const k = rnRows.indexOf(r);
      if (k >= 0) rnRows.splice(k, 1);
      drawRows();
      invalidate();      // 让后端也按新的批次重算一遍名字
    });

    li.append(grip, ck, o, a, inp, m, del);
    li.title = '按住左边的 ⋮⋮ 拖动换顺序；右边的 × 是把这条去掉';
    return li;
  }

  function setEmptyTip(s) {
    const el = $('#rn-empty');
    if (!el) return;
    const p = el.querySelector('p');
    if (p) p.textContent = s;
    else el.textContent = s;
  }

  function renderPreview(j) {
    const rows = (j.rows || []).filter(r => !rnDropped.has(r.path));
    // 同一个文件之前被手改过名字的，重新拉取时沿用改后的，别一把冲回自动生成的。
    // 删掉一行会让后面的序号重排，这时最需要保住这些手改的名字。
    const prev = new Map(rnRows.map(r => [r.path, r]));
    rnRows = rows.map(r => {
      const was = prev.get(r.path);
      return {
        path: r.path, old: r.old, new: r.new,
        edit: was && was.edit ? was.edit : r.new,
        size: r.size, thumb: r.thumb,
        checked: was ? was.checked !== false : true,
        bad: false,
      };
    });
    if (rnEmpty) {
      rnEmpty.hidden = rows.length > 0;
      // 里面真空的时候别只留一句"选个文件夹"，说清楚是目录里没东西
      const tip = rnEmpty.querySelector('.rn-empty-tip') || rnEmpty;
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
    const ul = rnList;
    if (ul) ul.innerHTML = '';      // 没东西也要抹干净，不然上一批的行会留在下面
    if (ul && rnRows.length) {
      const probe = buildRow(rnRows[0], 0);
      ul.appendChild(probe);
      const rowH = probe.offsetHeight || 44;
      const avail = window.innerHeight - ul.getBoundingClientRect().top - 56;
      ul.innerHTML = '';
      ul.classList.remove('open');
      ul.style.maxHeight = '';
      const total = rnRows.length;
      const head = 3;
      if (total <= head + 1) {
        // 就几条，全都摆出来
        rnRows.forEach((r, i) => ul.appendChild(buildRow(r, i)));
      } else {
        rnRows.slice(0, head).forEach((r, i) => ul.appendChild(buildRow(r, i)));
        const fold = document.createElement('li');
        fold.className = 'fold';
        fold.innerHTML = '<span class="tri">▾</span><span>展开</span>';
        fold.addEventListener('click', () => {
          ul.classList.add('open');
          ul.style.maxHeight = Math.max(160, avail) + 'px';
          ul.innerHTML = '';
          rnRows.forEach((r, i) => ul.appendChild(buildRow(r, i)));
        });
        ul.appendChild(fold);
        ul.appendChild(buildRow(rnRows[total - 1], total - 1));
      }
    }
    // 先把冲突算一遍（同名）
    rnRows.forEach((r, i) => {
      const dup = rnRows.some((x, k) => k !== i && x.new === r.new);
      r.bad = dup;
      const li = rnList && rnList.querySelector(`li[data-i="${i}"]`);
      if (li) {
        li.classList.toggle('bad', dup);
        const inp = li.querySelector('.newname');
        if (inp) inp.classList.toggle('bad', dup);
      }
    });
    previewStats();
  }

  function dropManual() {
    if (!rnManual.length) return;
    rnManual = [];
    if (rnSort && rnSort.value === 'manual') rnSort.value = 'name';   // 换了来源，顺序做废
  }
  if (rnFolder) {
    rnFolder.addEventListener('input', () => {
      if (rnDirs.length && rnFolder.value.trim() !== rnDirs[0]) { rnDirs = []; rnDirHint(); }
      // 换了目标，上一批剔掉的名单就不适用了；但同一个文件夹重填一遍不算换
      if (rnFolder.value.trim() !== rnTarget) rnDropped.clear();
      // 换了文件夹，上一次拖进来的文件名单就作废了 —— 不清的话预览还挂着旧文件
      const self = $('#rn-self');
      if (!self || !self.checked) {
        const ta = $('#rn-files');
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
    const cn = rnSeq.value !== 'num';
    rnDigits.disabled = cn;
    rnDigits.parentNode.classList.toggle('off', cn);
    rnDigits.title = cn ? '中文序号不用位数' : '';
  }

  [rnFolder, rnPrefix, rnTpl, rnStart, rnDigits].forEach(el => {
    if (el) el.addEventListener('input', () => { dropManual(); invalidate(); });
  });
  if (rnFiles) rnFiles.addEventListener('change', () => { dropManual(); invalidate(); });
  if (rnSeq) {
    rnSeq.addEventListener('change', () => { rnSeqUi(); invalidate(); });
    rnSeqUi();
  }
  const rnSelfBox = $('#rn-self');
  if (rnSelfBox) {
    rnSelfBox.addEventListener('change', () => {
      rnSelfTouched = true;
      if (rnSelfBox.checked && $('#rn-folder')) {
        // 改文件夹名：上面那个框指着哪，就把它自己加进名单
        const v = $('#rn-folder').value.trim();
        const ta = $('#rn-files');
        if (v && ta) {
          const have = ta.value.split('\n').map(x => x.trim()).filter(Boolean);
          if (!have.includes(v)) have.push(v);
          ta.value = have.join('\n');
          $('#rn-folder').value = '';
          ta.dispatchEvent(new Event('change', { bubbles: true }));
        }
      }
      invalidate();
    });
  }
  // 排序：切回按名字/时间/大小就丢掉手动顺序；留"拖的顺序"则照用
  if (rnSort) {
    rnSort.addEventListener('change', () => {
      if (rnSort.value !== 'manual') rnManual = [];
      invalidate();
    });
  }

  if (rnAll) {
    rnAll.addEventListener('change', () => {
      rnRows.forEach(r => { r.checked = rnAll.checked; });
      if (rnList) {
        rnList.querySelectorAll('li').forEach((li, i) => {
          li.classList.toggle('off', !rnAll.checked);
          const b = li.querySelector('input[type=checkbox]');
          if (b) b.checked = rnAll.checked;
        });
      }
      previewStats();
    });
  }

  on(rnGo, 'click', async () => {
    const picked = rnRows.filter(r => r.checked && (r.edit || '').trim() && r.edit !== r.old);
    if (!picked.length) return log('勾选的行里没有改过的名字', 'l-err');
    // 手写的新名字不带后缀时，后缀照旧（不让人手打扩展名）
    const items = picked.map(r => {
      const ext = (r.old.match(/\.[^.\\/]+$/) || [''])[0];
      let to = String(r.edit).trim();
      if (ext && !/\.[^.\\/]+$/.test(to)) to += ext;
      return { from: r.path, to };
    });
    await run('改名', async () => {
      const j = await api('/api/rename/apply', { items });
      // 文件已经换名字了，清单也得换成新路径，否则下一轮预览会问"这些文件还在不在"
      if (j.paths && j.paths.length && rnFiles && rnFiles.value.trim()) {
        rnFiles.value = j.paths.join('\n');
        rnManual = j.paths.slice();
        if (rnSort) rnSort.value = 'manual';
      }
      await refreshPreview();
      return j.log;
    }, { toast: true });
  });

  /* 名单：拖一个表格进来，指定从哪个单元格读到哪个单元格 */
  function paintNames(j) {
    const cnt = $('#rn-names-count');
    if (!cnt) return;
    cnt.textContent = rnListNames.length
      ? (j && j.note ? j.note : `读到 ${rnListNames.length} 个名字`)
      : '';
  }

  function cellCol(s) {
    const m = /^\s*([A-Za-z]{1,3})\s*\d*\s*$/.exec(s || '');
    return m ? m[1].toUpperCase() : null;
  }

  function cellNum(s) {
    const m = /\d+\s*$/.exec(String(s || '').replace(/[^0-9]/g, ''));
    return m ? m[0] : '';
  }

  // 列已经由「从哪开始」定死了：结束格只填行号，省得两列对不上
  function lockToCell() {
    const from = $('#rn-cell-from');
    const to = $('#rn-cell-to');
    if (!from || !to) return;
    const col = cellCol(from.value);
    if (!col) return;
    const cur = String(to.value || '').trim();
    const num = cellNum(cur);
    const want = col + num;
    if (cur.toUpperCase() !== want) to.value = want;
  }

  // 只有列字母都填了、行号也填了还真的不一样，才当没填对（正常情况锁列后不会出现）
  function cellConflict() {
    return false;
  }

  let cellTimer = 0;
  function readCellsSoon() {
    clearTimeout(cellTimer);
    cellTimer = setTimeout(readCells, 350);
  }

  let cellSeq = 0;      // 连着改两个格子会发两次请求，旧的回来晚了不能盖掉新的

  async function readCells() {
    const my = ++cellSeq;
    const file = (rnXls && rnXls.value.trim()) || '';
    syncModeUi();
    if (!file) {
      rnListNames = [];
      paintNames();
      invalidate();
      return;
    }
    const from = ($('#rn-cell-from') && $('#rn-cell-from').value.trim()) || '';
    const to = ($('#rn-cell-to') && $('#rn-cell-to').value.trim()) || '';
    const cnt = $('#rn-names-count');
    if (cellConflict()) {
      rnListNames = [];
      paintNames();
      if (cnt) cnt.textContent = '两格不在同一列';
      invalidate();
      return;
    }
    try {
      const j = await api('/api/xls/cells', { file, from, to });
      if (my !== cellSeq) return;      // 已经有更新的一次在读，这次的结果作废
      rnListNames = j.names || [];
      paintNames(j);
      if (!rnListNames.length) return;
      invalidate();
    } catch (e) {
      if (my !== cellSeq) return;
      rnListNames = [];
      paintNames();
      if (cnt) cnt.textContent = e.message;
      invalidate();
    }
  }

  if (rnXls) rnXls.addEventListener('change', () => { readCells(); });
  ['#rn-cell-from', '#rn-cell-to'].forEach(sel => {
    const el = $(sel);
    if (el) el.addEventListener('input', () => {
      dropManual();
      lockToCell();
      readCellsSoon();
    });
  });
  // 点标签就把占位符插到光标处，省得记 {n} 这种写法
  document.querySelectorAll('.rn-chips .chip').forEach(c => {
    c.addEventListener('click', () => {
      if (!rnTpl) return;
      const ins = c.getAttribute('data-ins') || '';
      const s = rnTpl.selectionStart ?? rnTpl.value.length;
      const e = rnTpl.selectionEnd ?? s;
      rnTpl.value = rnTpl.value.slice(0, s) + ins + rnTpl.value.slice(e);
      rnTpl.focus();
      rnTpl.selectionStart = rnTpl.selectionEnd = s + ins.length;
      rnTpl.dispatchEvent(new Event('input', { bubbles: true }));
    });
  });

  on('#rn-xls-clear', 'click', () => {
    rnListNames = [];
    rnDropped.clear();
    if (rnXls) rnXls.value = '';
    ['#rn-cell-from', '#rn-cell-to'].forEach(sel => { const el = $(sel); if (el) el.value = ''; });
    ['#rn-cell-from', '#rn-cell-to'].forEach(sel => {
      const el = $(sel); if (el) el.classList.remove('bad');
    });
    syncModeUi();
    paintNames();
    invalidate();
  });
  paintNames();

  syncModeUi();

  /* ---------- 批量建文件夹 ---------- */

  /* ---------- 批量建文件夹：给个名字和数量就行 ---------- */

  let mkNames2 = [];        // 从表格读出来的名单

  function pad(n, width) { return String(n).padStart(width, '0'); }

  /* 中文序号：1→一，10→十，11→十一，21→二十一；大写同理 壹/拾/佰 */
  function cnNum(n, big) {
    const D = big ? ['零','壹','贰','叁','肆','伍','陆','柒','捌','玖'] : ['零','一','二','三','四','五','六','七','八','九'];
    const U = big ? ['','拾','佰','仟'] : ['','十','百','千'];
    if (n <= 0) return D[0];
    if (n < 10) return D[n];
    if (n < 20) return (big ? '壹拾' : '十') + (n % 10 ? D[n % 10] : '');
    const s = String(n);
    let out = '';
    for (let i = 0; i < s.length; i++) {
      const d = +s[i];
      if (!d) { if (out && !/零$/.test(out)) out += '零'; continue; }
      out += D[d] + U[s.length - 1 - i];
    }
    return out.replace(/零$/, '');
  }

  // 模板里的 {name} 换成名字、{n} 换成序号：序号能放中间（第{n}卷_现场照片）
  function fillTpl(tpl, base, seq) {
    let t = String(tpl || '');
    if (!/\{(name|名字|n|序号)\}|\{\}/.test(t)) t += '{n}';
    return t
      .replace(/\{(name|名字)\}/g, base)
      .replace(/\{(n|序号)\}|\{\}/g, seq);
  }

  function mkTpl() {
    const mode = ($('#mk-mode') && $('#mk-mode').value) || '{name}{n}';
    if (mode === '__custom') return (($('#mk-tpl') && $('#mk-tpl').value) || '').trim() || '{name}{n}';
    return mode;
  }

  // 现场照片 + 12 个 → 现场照片01 … 现场照片12（位数自己定；也能排成 一、二 / 壹、贰）
  function buildSeries(base, count, style, digits, tpl) {
    const mode = style || 'num';
    const w = mode === 'num'
      ? Math.max(1, Math.min(6, Number(digits) || 1))
      : 0;
    const shape = tpl || '{name}{n}';
    const out = [];
    for (let i = 1; i <= count; i++) {
      const seq = mode === 'num' ? pad(i, w) : cnNum(i, mode === 'cnb');
      out.push(fillTpl(shape, base, seq));
    }
    return out;
  }

  function mkOpts() {
    const style = ($('#mk-style') && $('#mk-style').value) || 'num';
    const digits = Number(($('#mk-pad') && $('#mk-pad').value) || 1);
    return { style, digits };
  }

  function mkPreview() {
    const base = ($('#mk-name') && $('#mk-name').value.trim()) || '';
    const count = Math.max(1, Math.min(999, Number(($('#mk-num') && $('#mk-num').value) || 1)));
    const hint = $('#mk-count');
    if (!hint) return;
    if (!base) { hint.textContent = '先填个名字'; return; }
    const o = mkOpts();
    const list = buildSeries(base, count, o.style, o.digits, mkTpl());
    hint.textContent = `会建 ${count} 个：${list.slice(0, 3).join('、')}${count > 3 ? ' …… ' + list[list.length - 1] : ''}`;
  }

  function mkPadUi() {
    const padEl = $('#mk-pad');
    if (!padEl) return;
    const cn = ($('#mk-style') && $('#mk-style').value) !== 'num';
    padEl.disabled = cn;
    padEl.title = cn ? '中文序号不用位数' : '';
    padEl.parentNode.classList.toggle('off', cn);
  }

  function mkModeUi() {
    const m = ($('#mk-mode') && $('#mk-mode').value) || '';
    const row = $('#mk-tpl-row');
    if (row) row.hidden = m !== '__custom';
  }
  // 模板里点一下插进去，跟批量改名那边一个用法
  $$('#mk-chips [data-mkins]').forEach(b => b.addEventListener('click', () => {
    const box = $('#mk-tpl');
    if (!box) return;
    if (($('#mk-mode') || {}).value !== '__custom') return;
    const at = box.selectionStart == null ? box.value.length : box.selectionStart;
    box.value = box.value.slice(0, at) + b.dataset.mkins + box.value.slice(at);
    box.focus();
    box.selectionStart = box.selectionEnd = at + b.dataset.mkins.length;
    mkPreview();
  }));
  ['#mk-name', '#mk-num', '#mk-pad', '#mk-style', '#mk-mode', '#mk-tpl'].forEach(sel => {
    const el = $(sel);
    if (!el) return;
    el.addEventListener('input', () => { mkPadUi(); mkModeUi(); mkPreview(); });
    el.addEventListener('change', () => { mkPadUi(); mkModeUi(); mkPreview(); });
  });
  mkPadUi();
  mkModeUi();
  mkPreview();

  on('[data-run="manifest"]', 'click', async () => {
    const p = ($('#scan-path') && $('#scan-path').value.trim()) || '';
    if (!p) return log('先选一个文件夹', 'l-err');
    await run('导出清单', async () => {
      const j = await api('/api/manifest', { path: p, hash: false });
      return j.log;
    });
  });

  on('[data-run="mkdir"]', 'click', async () => {
    const parent = ($('#mk-parent') && $('#mk-parent').value.trim()) || '';
    const base = ($('#mk-name') && $('#mk-name').value.trim()) || '';
    const count = Math.max(1, Math.min(999, Number(($('#mk-num') && $('#mk-num').value) || 1)));
    if (!parent) return log('先选个上级文件夹', 'l-err');
    if (!base) return log('先填文件夹名', 'l-err');
    const o = mkOpts();
    const names = buildSeries(base, count, o.style, o.digits, mkTpl()).join('\n');
    await run('建文件夹', async () => (await api('/api/mkdirs', { parent, names })).log, { toast: true });
  });

  /* 名单模式：拖一个表格进来，按第一列建 */
  function renderMkList() {
    const ul = $('#mk-list'), empty = $('#mk-empty'), cnt = $('#mk-list-count'), go = $('#mk-go-list');
    if (!ul) return;
    if (empty) empty.hidden = mkNames2.length > 0;
    if (cnt) cnt.textContent = mkNames2.length ? `共 ${mkNames2.length} 个` : '';
    if (go) go.disabled = mkNames2.length === 0;
    ul.innerHTML = '';
    ul.classList.remove('open');
    ul.style.maxHeight = '';
    const total = mkNames2.length;
    if (!total) return;

    const makeLi = (n, i) => {
      const li = document.createElement('li');
      const idx = document.createElement('span');
      idx.className = 'idx2';
      idx.textContent = i + 1;
      const fn = document.createElement('span');
      fn.className = 'fn';
      fn.textContent = n;
      li.append(idx, fn);
      return li;
    };
    const drawAll = () => {
      ul.innerHTML = '';
      ul.classList.add('open');
      ul.style.maxHeight = '220px';
      mkNames2.slice(0, 300).forEach((n, i) => ul.appendChild(makeLi(n, i)));
      if (total > 300) {
        const li = document.createElement('li');
        li.className = 'fold';
        li.textContent = `还剩 ${total - 300} 个先不列`;
        ul.appendChild(li);
      }
    };

    const head = 3;
    if (total <= head + 1) {
      mkNames2.forEach((n, i) => ul.appendChild(makeLi(n, i)));
      return;
    }
    // 多了就折起来：前 3 个 + 最后 1 个
    mkNames2.slice(0, head).forEach((n, i) => ul.appendChild(makeLi(n, i)));
    const fold = document.createElement('li');
    fold.className = 'fold';
    fold.innerHTML = '<span class="tri">▾</span><span>展开</span>';
    fold.addEventListener('click', drawAll);
    ul.appendChild(fold);
    ul.appendChild(makeLi(mkNames2[total - 1], total - 1));
  }

  async function loadXlsNames(file) {
    if (!file) return;
    try {
      const j = await api('/api/xls/names', { file });
      mkNames2 = j.names || [];
      if (!mkNames2.length) { log('这个表格第一列是空的', 'l-err'); return; }
      renderMkList();
      log(`从表格读到 ${mkNames2.length} 个名字：${mkNames2.slice(0, 3).join('、')}${mkNames2.length > 3 ? ' …' : ''}`);
    } catch (e) {
      log('表格读不了：' + e.message, 'l-err');
    }
  }

  const mkXls = $('#mk-xls');
  if (mkXls) {
    mkXls.addEventListener('change', () => loadXlsNames(mkXls.value.trim()));
  }
  on('#mk-list-clear', 'click', () => { mkNames2 = []; if (mkXls) mkXls.value = ''; renderMkList(); });
  on('#mk-go-list', 'click', async () => {
    const parent = ($('#mk-parent') && $('#mk-parent').value.trim()) || '';
    if (!parent) return log('先选个上级文件夹', 'l-err');
    if (!mkNames2.length) return;
    const names = mkNames2.join('\n');
    await run('建文件夹', async () => (await api('/api/mkdirs', { parent, names })).log, { toast: true });
  });
  renderMkList();
  mkPreview();

  /* ---------- 解压 ---------- */

  /* 密码框：不提前摆出来。解压碰到加密包，后端回一句「要密码」，
     这里才弹。确定加密的场景只给「填密码 / 取消」，不提供空密码硬试。 */
  function askPassword(names, wrong, title, opts) {
    const noEmpty = !!(opts && opts.noEmpty);
    return new Promise(resolve => {
      const mask = document.createElement('div');
      mask.className = 'ask-mask';
      const box = document.createElement('div');
      box.className = 'ask-box';
      const t = document.createElement('div');
      t.className = 'ask-title';
      t.textContent = title || (wrong ? '密码不对，再试一次' : '这个压缩包有密码');
      const sub = document.createElement('div');
      sub.className = 'ask-sub';
      sub.textContent = (names && names.length) ? names.join('、') : '输入密码后解锁';
      const inp = document.createElement('input');
      // 不用 type=password：浏览器会把密码记下来，下次弹「保存的信息」盖住界面
      inp.type = 'text';
      inp.className = 'ask-input pw';
      inp.placeholder = '输入密码';
      inp.autocomplete = 'off';
      inp.spellcheck = false;
      if (typeof noHist === 'function') noHist(inp);
      const bar = document.createElement('div');
      bar.className = 'ask-btns';
      const mk = (txt, cls, val) => {
        const b = document.createElement('button');
        b.className = 'btn ' + cls;
        b.textContent = txt;
        b.addEventListener('click', () => { done(val === '!in' ? inp.value : val); });
        return b;
      };
      let closed = false;
      const onKey = e => {
        if (closed) return;
        if (e.key === 'Enter') { e.preventDefault(); done(inp.value); }
        else if (e.key === 'Escape') { e.preventDefault(); done(null); }
      };
      const done = v => {
        if (closed) return;
        // 确定需要密码的场景（noEmpty）不允许空提交：空密码点解锁/回车时
        // 留在弹窗里、红框提示，而不是被当成“没密码，硬试一次”。
        if (noEmpty && v === '') {
          inp.style.borderColor = 'var(--danger,#e5484d)';
          try { inp.focus(); } catch (_) {}
          setTimeout(() => { inp.style.borderColor = ''; }, 600);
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
      const grab = () => { try { inp.focus(); } catch (_) {} };
      grab();
      requestAnimationFrame(grab);
      setTimeout(() => { grab(); try { inp.select(); } catch (_) {} }, 60);
      inp.addEventListener('keydown', e => {
        if (e.key === 'Enter') done(inp.value);
        if (e.key === 'Escape') done(null);
      });
      // 焦点万一没落在输入框上（切了窗口、点了别处），回车也得能当确定用
      document.addEventListener('keydown', onKey, true);
      mask.addEventListener('click', e => { if (e.target === mask) done(null); });
    });
  }

  /* 解压/解密密码弹窗：Office 文档与压缩包用不同标题；
     Office 加密是确定的，不提供“没有密码”出口（避免误点）。 */
  function askExtractPw(j) {
    const office = j.kind === 'office';
    const title = j.wrong
      ? (office ? '文档密码不对，再试一次' : '密码不对，再试一次')
      : (office ? '这个 Word/Excel 文档有打开密码' : '这个压缩包有密码');
    // 能走到这里都是已确定加密（标志位/AES/引擎明确报密码错），
    // 不再给“没有密码”出口；没加密的包根本不会弹这个框。
    return askPassword(j.names, !!j.wrong, title, { noEmpty: true });
  }

  /* 确认后真正去解，带密码重试 */
  async function extractNow(paths, out, keep) {
    await run('解压', async () => {
      let pw = '';
      for (let i = 0; i < 4; i++) {
        const j = await api('/api/extract', { paths, out, password: pw, keep: !!keep });
        if (!j.need_password) return j.log;
        const ans = await askExtractPw(j);
        if (ans === null) return '已经取消，压缩包没动';
        pw = ans;
      }
      return '密码试了四次都不行';
    });
  }

  /* 拖进来就解，不先问一句：解到包旁边，原包不动，有密码才弹密码框 */
  on('[data-run="extract"]', 'click', async () => {
    const raw = ($('#uz-paths') && $('#uz-paths').value.trim()) || '';
    if (!raw) return log('先选压缩包', 'l-err');
    const paths = raw.split('\n').map(s => s.trim()).filter(Boolean);
    const out = null;   // 一律解到包旁边，不让人先挑位置
    const keep = !!($('#uz-keep') && $('#uz-keep').checked);
    await run('解压', async () => {
      let pw = '';
      for (let i = 0; i < 4; i++) {
        const j = await api('/api/extract', { paths, out, password: pw, keep });
        if (!j.need_password) return j.log;
        const ans = await askExtractPw(j);
        if (ans === null) return '已经取消，压缩包没动';
        pw = ans;
      }
      return '密码试了四次都不对，先停下';
    });
  });

  /* ---------- 保险柜：进来的是柜子就开，不是就锁 ---------- */

  $$('.seg-btn[data-vtab]').forEach(b => {
    b.addEventListener('click', () => {
      $$('.seg-btn[data-vtab]').forEach(x => x.classList.toggle('is-on', x === b));
      const lock = $('#v-lock');
      const open = $('#v-open');
      if (lock) lock.hidden = b.dataset.vtab !== 'lock';
      if (open) open.hidden = b.dataset.vtab !== 'open';
    });
  });

  const vPaths = $('#v-paths');
  const vHint = $('#v-hint');

  function autoVaultMode() {
    if (!vPaths) return;
    const paths = vPaths.value.split('\n').map(s => s.trim()).filter(Boolean);
    if (!paths.length) return;
    const allBox = paths.every(p => p.toLowerCase().endsWith('.fvault'));
    const btn = $(`.seg-btn[data-vtab="${allBox ? 'open' : 'lock'}"]`);
    if (btn) btn.click();
    if (allBox && $('#vo-box')) {
      $('#vo-box').value = paths[0];
      if (vHint) vHint.textContent = '这是加密过的柜子，输密码就能解出来';
    } else if (vHint) {
      vHint.textContent = `要加密 ${paths.length} 项`;
    }
  }
  on(vPaths, 'change', autoVaultMode);

  on('[data-run="vault"]', 'click', async () => {
    const raw = (vPaths && vPaths.value.trim()) || '';
    if (!raw) return log('先选要锁的东西', 'l-err');
    const pw = ($('#v-pw') && $('#v-pw').value) || '';
    if (pw.length < 4) return log('密码至少 4 位', 'l-err');
    const paths = raw.split('\n').map(s => s.trim()).filter(Boolean);
    await run('加密', async () => {
      const j = await api('/api/vault', {
        paths,
        password: pw,
        // 柜子放哪不在这页问：不传就放到源文件旁边、同名 .fvault
        wipe: !!($('#v-wipe') && $('#v-wipe').checked),
      });
      const box = $('#v-rec'), code = $('#v-rec-code');
      if (j.recovery && box && code) {
        code.textContent = j.recovery;
        box.hidden = false;
      }
      return j.log;
    });
  });

  on('[data-run="vaultopen"]', 'click', async () => {
    const box = ($('#vo-box') && $('#vo-box').value.trim()) || '';
    const _typed0 = ($('#vo-pw') && $('#vo-pw').value) || '';
    // 先落一行，证明点击真的进来了。点完没这行说明按钮被挡住或没绑上
    log(`点了「解锁解出」：柜子=${box ? box.split(/[\\/]/).pop() : '(空)'}，` +
        `密码=${_typed0 ? '已填' : '空'}`, 'l-dim');
    if (!box) return log('先选柜子文件', 'l-err');
    const rec = ($('#vo-rec') && $('#vo-rec').value.trim()) || '';
    const out = ST.out || null;   // 解到哪跟设置走，没设就放到柜子旁边
    const typed = ($('#vo-pw') && $('#vo-pw').value) || '';

    // 用了恢复码，或者已经在框里填了密码：直接开
    if (rec || typed) {
      const typedRec = looksRecoveryCode(typed) ? typed : '';
      await run('解锁', async () => (await api('/api/vault/open', {
        container: box, password: typedRec ? '' : typed, recovery: rec || typedRec, out,
      })).log);
      return;
    }
    // 没填密码：弹框问，一次问完直接开，不用先填再点
    await run('解锁', async () => {
      const name = box.split(/[\\/]/).pop();
      let wrong = false;
      for (let i = 0; i < 3; i++) {
        const pw = await askPassword([name], wrong, '输入柜子密码', { noEmpty: true });
        if (pw === null) return '已经取消，柜子没动';
        if (!pw) return '柜子必须有密码才能开';
        try {
          const j = await api('/api/vault/open', { container: box, password: pw, out });
          return j.log;
        } catch (e) {
          if (/密码|口令|password|校验|MAC/i.test(e.message || '')) { wrong = true; continue; }
          throw e;
        }
      }
      return '密码试了三次都不对';
    });
  });

  on('[data-run="img"]', 'click', doImg);

  /* ---------- 图片转文字（OCR） ---------- */
  let ocPaths = [];
  function ocPaint() {
    const ul = $('#oc-list');
    if (!ul) return;
    ul.innerHTML = '';
    ocPaths.forEach((p, i) => {
      const li = document.createElement('li');
      const nm = document.createElement('span');
      nm.className = 'ol-name';
      nm.textContent = p;
      const x = document.createElement('button');
      x.type = 'button';
      x.className = 'ol-x';
      x.textContent = '×';
      x.title = '移除';
      x.addEventListener('click', () => { ocPaths.splice(i, 1); ocPaint(); });
      li.appendChild(nm);
      li.appendChild(x);
      ul.appendChild(li);
    });
    const c = $('#oc-count'); if (c) c.textContent = String(ocPaths.length);
    const e = $('#oc-empty'); if (e) e.hidden = ocPaths.length > 0;
  }
  function ocAdd(list) {
    (list || []).forEach(p => { if (p && !ocPaths.includes(p)) ocPaths.push(p); });
    ocPaint();
  }
  on('#oc-add', 'click', async () => {
    const r = await dirPick({ mode: 'files', ext: '.jpg,.jpeg,.png,.bmp,.tif,.tiff,.webp,.gif,.pdf' });
    ocAdd(r && r.paths);
  });
  on('#oc-adddir', 'click', async () => {
    const r = await dirPick({ mode: 'folder' });
    ocAdd(r && r.paths);
  });
  on('#oc-clear', 'click', () => { ocPaths = []; ocPaint(); });
  on('#oc-copy', 'click', async () => {
    const ta = $('#oc-result');
    if (!ta || !ta.value.trim()) return log('还没有文字可复制', 'l-err');
    try {
      await navigator.clipboard.writeText(ta.value);
      log('已经复制到剪贴板', 'l-ok');
    } catch (e) {
      ta.select();
      log('浏览器不让直接写剪贴板，已经全选，按 Ctrl+C 就行', 'l-err');
    }
  });
  // 选"表格"才说表格那套话，选文字时别拿表格的规则来烦人
  on('#oc-mode', 'change', () => {
    const tip = $('#oc-mode-tip');
    if (!tip) return;
    const isTable = (($('#oc-mode') || {}).value) === 'table';
    tip.hidden = !isTable;
  });

  on('[data-run="ocr"]', 'click', async () => {
    if (!ocPaths.length) return log('先把要识别的图片加进来', 'l-err');
    // 存哪儿统一跟「设置 → 导出文件夹」走，页面上不再单独摆一个框
    const save = ST.out || '';
    const mode = ($('#oc-mode') && $('#oc-mode').value) || 'text';
    const card = $('#oc-result-card');
    const ta = $('#oc-result');
    await run('识别', async () => {
      const j = await api('/api/ocr', { paths: ocPaths, save, mode });
      if (mode === 'table') {
        // 出表格时结果是 xlsx，页面上没东西可贴，只把话说清楚
        if (ta) ta.value = '';
        if (card) card.hidden = true;
        if (j.saved) log(`表格存到 ${j.saved}`, 'l-ok');
        return j.log;
      }
      if (ta) ta.value = j.text || '';
      if (card) card.hidden = !(j.text || '').trim();
      if (!(j.text || '').trim()) return '没认出文字（图太糊或者不是文字图？）';
      return j.log;
    }, { silent: true });
  });
  /* ---------- 图片分组（整页图按表头切组） ---------- */
  let igPaths = [];
  let igLast = null;
  let igKey = '';        // 这一轮分组结果的凭据，改名时后端靠它对上号
  let toastTid = 0;
  let toastPath = '';
  let toastFile = '';
  // 这一轮里已经替用户打开过的目录：同目录再出结果就别摆「打开文件夹」了，点一次够
  const revealedDirs = new Set();
  const dirOf = (p) => String(p || '').replace(/[\\/][^\\/]*$/, '');
  // 产物就在桌面上时也不用开「资源管理器定位到桌面」——用户抬头就能看见
  const onDesktop = (d) => /(^|[\\/])(Desktop|桌面)$/i.test(String(d || ''));
  // 顶部抽屉式轻提示：冒一下就收回，不挡操作、不用点确认。
  // opt.open 给了路径，这条就变成可点开的"去目录看看"。
  function toast(text, opt) {
    const el = $('#toast');
    if (!el) return;
    // 左边有菜单栏，整屏居中会偏左。按工作区（main.stage）中线摆，看着才是正的
    const stage = document.querySelector('main.stage');
    if (stage) {
      const r = stage.getBoundingClientRect();
      el.style.left = Math.round(r.left + r.width / 2) + 'px';
    }
    toastPath = (opt && opt.open) || '';
    toastFile = (opt && opt.file) || '';
    // 抽屉只放一句话。清单、长解释一律砍短 —— 明细都在下面的运行记录里
    let txt = String(trText(text) || '').trim();
    if (txt.length > 40) txt = txt.slice(0, 40).replace(/[，、；：,;:\s]+$/, '') + '…';
    const t = el.querySelector('.t-txt');
    if (t) t.textContent = txt; else el.textContent = txt;
    // 有产物就把入口放抽屉右边：单份产物给「打开文件」，多份给「打开文件夹」。
    // 两个都给会把抽屉挤长，按这次到底产出了什么挑一个。
    const fbtn = $('#toast-file');
    if (fbtn) fbtn.hidden = !toastFile;
    const btn = $('#toast-open');
    if (btn) {
      const d = dirOf(toastPath);
      btn.hidden = !toastPath || !!toastFile || revealedDirs.has(d) || onDesktop(d);
    }
    el.hidden = false;
    el.classList.remove('show');
    void el.offsetWidth;          // 让收回的动画先归位，再滑出来
    el.classList.add('show');
    clearTimeout(toastTid);
    // 成功通知留 3.8 秒：第一次用的人要看清、还得来得及点右边那个按钮
    toastTid = setTimeout(() => {
      el.classList.remove('show');
      setTimeout(() => { el.hidden = true; }, 320);
    }, 3800);
  }
  on('#toast-file', 'click', async (ev) => {
    ev.stopPropagation();
    if (!toastFile) return;
    const p = toastFile;
    try { await api('/api/open', { path: p }); } catch (e) { log('打不开：' + e.message, 'l-err'); }
  });
  on('#toast-open', 'click', async (ev) => {
    ev.stopPropagation();
    if (!toastPath) return;
    const p = toastPath;
    revealedDirs.add(dirOf(p));      // 点过就算打开了这个位置，同目录别再催第二次
    try { await api('/api/reveal', { path: p }); } catch (e) { log('打不开：' + e.message, 'l-err'); }
  });
  let igNamed = {};      // 组号 → 已填的名字，重绘不丢
  let igDone = {};       // 组号 → 已改过名，框变灰
  function igPaint() {
    const ul = $('#ig-list');
    if (!ul) return;
    ul.innerHTML = '';
    const boxed = igBoxPaths();            // 手打、粘贴的也进来，跟计数保持一致
    boxed.forEach((p, i) => {
      const li = document.createElement('li');
      const nm = document.createElement('span');
      nm.className = 'ol-name';
      nm.textContent = p;
      const x = document.createElement('button');
      x.type = 'button';
      x.className = 'ol-x';
      x.textContent = '×';
      x.title = '移除';
      x.addEventListener('click', () => { igSetPaths(igBoxPaths().filter((_, j) => j !== i)); });
      li.appendChild(nm);
      li.appendChild(x);
      ul.appendChild(li);
    });
    // 计数跟着地址框走：手打的路径也算进来，不然框里有东西却写「已加 0 项」
    const c = $('#ig-count'); if (c) c.textContent = String(boxed.length);
    ul.hidden = !boxed.length;            // 没东西时不占地方，省得跟地址框重复
  }
  on('#ig-paths', 'input', () => { igPaint(); });
  // 地址框是唯一的真源头：手填、按钮选、拖进来，最后都落到这个框里
  function igBoxPaths() {
    const b = $('#ig-paths');
    return b ? (b.value || '').split('\n').map(x => x.trim()).filter(Boolean) : igPaths.slice();
  }
  function igSetPaths(list) {
    const box = $('#ig-paths');
    if (box) box.value = list.join('\n');
    igPaths = list.slice();
    igPaint();
  }
  function igAdd(list) {
    const cur = igBoxPaths();
    (list || []).forEach(p => { if (p && cur.indexOf(p) < 0) cur.push(p); });
    igSetPaths(cur);
  }
  function igShow(j) {
    igLast = j;
    const ul = $('#ig-result');
    if (ul) {
      ul.innerHTML = '';
      (j.groups || []).forEach(g => {
        const li = document.createElement('li');
        li.style.cssText = 'display:flex;align-items:center;gap:10px';
        const nm = document.createElement('span');
        nm.className = 'ol-name';
        nm.textContent = `第 ${g.no} 组 · ${g.start_name} → ${g.end_name} · ${g.count} 张`;
        li.appendChild(nm);
        // 每组右边一个名字框：填上按回车，这一组当场就改名
        const inp = document.createElement('input');
        inp.type = 'text';
        inp.className = 'ol-rename';
        inp.dataset.no = String(g.no);
        inp.placeholder = '这组叫什么名，回车就改';
        inp.title = '填名字后按回车 = 只改这一组；Tab 或 ↓ 跳下一组；全填完点「分组改名」一次改';
        inp.style.cssText = 'margin-left:auto;width:230px;padding:6px 10px;border:1px solid #d7dbe0;'
          + 'border-radius:8px;font-size:13px;background:#fff';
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
    const sum = $('#ig-sum');
    if (sum) sum.textContent = `${j.total} 张 → ${j.groups ? j.groups.length : 0} 组`;
    const card = $('#ig-result-card');
    if (card) card.hidden = !(j.groups && j.groups.length);
    const rb = $('#ig-rename');
    if (rb) {
      rb.disabled = !(j.groups && j.groups.length) || j.can_rename === false;
      rb.title = j.can_rename === false ? '这批里有 PDF 的页，PDF 改不了名' : '';
    }
    // 提示就摆在结果上面，别让人去翻下面那行运行记录
    const wb = $('#ig-warns');
    if (wb) {
      const ws = (j.warns || []).filter(Boolean);
      wb.textContent = ws.join('　');
      wb.hidden = !ws.length;
    }
    (j.warns || []).forEach(w => log(w, 'l-err'));
  }
  function igBody(extra) {
    // save 不传：默认不出清单文件，结果就在页面上
    return Object.assign({ paths: igBoxPaths(), key: igKey }, extra || {});
  }
  on('#ig-add', 'click', async () => {
    const r = await dirPick({ mode: 'files', ext: '.jpg,.jpeg,.png,.bmp,.tif,.tiff,.webp,.gif,.heic,.heif,.ico,.tga,.dds,.ppm,.pgm,.pcx,.pdf' });
    igAdd(r && r.paths);
  });
  on('#ig-adddir', 'click', async () => {
    const r = await dirPick({ mode: 'folder' });
    igAdd(r && r.paths);
  });
  on('#ig-clear', 'click', () => {
    igPaths = [];
    igLast = null;
    igKey = '';
    igNamed = {};
    igDone = {};
    const box = $('#ig-paths');
    if (box) box.value = '';
    igPaint();
    const card = $('#ig-result-card'); if (card) card.hidden = true;
    const rb = $('#ig-rename'); if (rb) rb.disabled = true;
  });
  on('[data-run="imggroup"]', 'click', async () => {
    igPaths = igBoxPaths();
    if (!igPaths.length) return log('先把整页图片或文件夹加进来', 'l-err');
    // 每跑一轮给个新凭据：后面对名的就是这一轮的组
    igKey = 'k' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
    igNamed = {};
    igDone = {};
    await run('分组', async () => {
      const j = await api('/api/imggroup', igBody());
      igShow(j);
      toast('分组完成：' + j.groups.length + ' 组（' + j.total + ' 张）');
      return j.log;
    }, { silent: true });
  });

  // 真的去改名；names 形如 {1:'合同', 3:'发票'}
  async function igDoRename(names) {
    if (!igKey) return log('先点「开始分组」', 'l-err');
    await run('改名', async () => {
      const j = await api('/api/imggroup', { key: igKey, rename: true, names });
      Object.keys(names).forEach(k => { igDone[k] = true; igNamed[k] = names[k]; });
      igShow(j);
      toast('改名完成：' + j.renamed + ' 张' + (j.bad ? '（' + j.bad + ' 张没改成）' : ''));
      return j.log;
    }, { silent: true });
  }
  // 单组：回车就改这一组
  function igRenameOne(no, el) {
    const v = (el.value || '').trim();
    if (!v) return log('这个框还没填名字', 'l-err');
    igDoRename({ [no]: v });
  }
  // Tab / ↓ 下一行，↑ 上一行，进去就全选，省一次 Ctrl+A
  function igJump(el, step) {
    const all = [...document.querySelectorAll('#ig-result input.ol-rename')].filter(x => !x.disabled);
    const t = all[all.indexOf(el) + step];
    if (t) { t.focus(); t.select(); }
  }
  on('#ig-result', 'keydown', (e) => {
    const el = e.target;
    if (!el || !el.classList || !el.classList.contains('ol-rename')) return;
    if (e.key === 'Enter') { e.preventDefault(); igRenameOne(+el.dataset.no, el); }
    else if (e.key === 'Tab' || e.key === 'ArrowDown') { e.preventDefault(); igJump(el, 1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); igJump(el, -1); }
  });
  on('#ig-rename', 'click', async () => {
    if (!igLast) return;
    const names = {};
    document.querySelectorAll('#ig-result input.ol-rename').forEach(x => {
      const v = (x.value || '').trim();
      if (v && !x.disabled) names[x.dataset.no] = v;
    });
    const n = Object.keys(names).length;
    if (!n) return log('先在每组后面填上名字', 'l-err');
    // 红按钮本身就是警示，不再弹一次原生确认框挡路
    await igDoRename(names);
  });

  // 这页顶上写清"现在用的是哪家的识别"，出问题先看这行
  async function ocEngine() {
    const el = $('#oc-engine');
    if (!el) return;
    try {
      const j = await api('/api/caps');
      const o = (j && j.ocr) || {};
      const runBtn = document.querySelector('[data-run="ocr"]');
      if (!o.supported) {
        // 不支持就把原因写在页面上，菜单照留。
        // 以前是把整页藏掉，结果用户以为功能被删了，比不能用还糟。
        el.textContent = trText(o.why || '这台系统不支持文字识别');
        el.hidden = false;
        if (runBtn) { runBtn.disabled = true; runBtn.title = trText('这台系统不支持文字识别'); }
        return;
      }
      el.textContent = trText('这台机器用的是') + ' ' + o.name + (o.note ? ' · ' + trText(o.note) : '');
      el.hidden = false;
      if (runBtn) { runBtn.disabled = false; runBtn.title = ''; }
    } catch (e) {
      el.hidden = true;
    }
  }

  setTimeout(ocEngine, 500);




  /* ---------- 拆分 ---------- */

  on('[data-run="split"]', 'click', async () => {
    const f = ($('#sp-file') && $('#sp-file').value.trim()) || '';
    if (!f) return log('先选一个 PDF', 'l-err');
    const one = f.split('\n')[0].trim();
    const mode = (($('#sp-mode') || {}).value) || 'auto';
    const pages = ($('#sp-pages') && $('#sp-pages').value.trim()) || '';
    const every = parseInt(($('#sp-every') && $('#sp-every').value) || '1', 10) || 1;
    // 拆到哪儿不在这页问了，跟「设置 → 导出文件夹」走；没设就放原文件旁边
    const out = ST.out || '';
    await run('拆分', async () => {
      let pw = '';
      for (let i = 0; i < 3; i++) {
        const j = await api('/api/pdfsplit', { file: one, mode, pages, every, out, password: pw });
        if (!j.need_password) return j.log;
        const ans = await askExtractPw(j);
        if (ans === null) return '已经取消，PDF 没动';
        if (ans === '') return '这个 PDF 不给密码拆不开';
        pw = ans;
      }
      return '密码试了三次都不对，先停下';
    });
  });

  /* Word / Excel 拆分：模式不同，右侧要填的东西跟着换 */
  function splitModeShow() {
    const sm = (($('#sp-mode') || {}).value) || 'auto';
    if ($('#sp-pages-field')) $('#sp-pages-field').hidden = sm !== 'pages';
    if ($('#sp-every-field')) $('#sp-every-field').hidden = sm !== 'pages';
    if ($('#sp-tip')) $('#sp-tip').hidden = sm === 'pages';
    const wm = (($('#ws-mode') || {}).value) || 'auto';
    if ($('#ws-pages-field')) $('#ws-pages-field').hidden = wm !== 'pages';
    if ($('#ws-mark-field')) $('#ws-mark-field').hidden = wm !== 'marker';
    if ($('#ws-tip')) {
      $('#ws-tip').hidden = wm !== 'auto';
    }
    const xm = (($('#xs-mode') || {}).value) || 'col';
    if ($('#xs-col-field')) $('#xs-col-field').hidden = xm !== 'col';
    if ($('#xs-every-field')) $('#xs-every-field').hidden = xm !== 'rows';
    if ($('#xs-header-field')) $('#xs-header-field').hidden = xm === 'sheet';
    if ($('#xs-tip')) $('#xs-tip').hidden = xm === 'col' || xm === 'rows' || xm === 'sheet';
  }
  on('#sp-mode', 'change', splitModeShow);
  on('#ws-mode', 'change', splitModeShow);
  on('#xs-mode', 'change', splitModeShow);
  splitModeShow();

  on('[data-run="wordsplit"]', 'click', async () => {
    const all = (($('#ws-file') || {}).value || '').trim().split('\n')
      .map(x => x.trim()).filter(Boolean);
    if (!all.length) return log('先选一个 Word 文档', 'l-err');
    const mode = (($('#ws-mode') || {}).value) || 'auto';
    const pages = (($('#ws-pages') || {}).value || '').trim();
    const marker = (($('#ws-marker') || {}).value || '').trim();
    if (mode === 'marker' && !marker) return log('按标记拆要填那行字，比如 拆分', 'l-err');
    const out = ST.out || '';   // 拆到哪跟设置走，没设就放原文件旁边
    const one = all.length === 1;
    await run('拆分 Word', async () => {
      const logs = [];
      for (const f of all) {
        // 多份一起拆时各自建一个子文件夹。不然两份都叫「xxx_01.docx」时，
        // 后拆的会把先拆的顶掉，看着就像「两份只拆出三份」。
        let dir = out;
        if (dir && !one) {
          const stem = (f.split(/[\\/]/).pop() || 'split').replace(/\.docx$/i, '');
          dir = dir.replace(/[\\/]+$/, '') + '/' + stem + '_拆分';
        }
        const tag = all.length > 1 ? '【' + f.split(/[\\/]/).pop() + '】\n' : '';
        try {
          const j = await api('/api/wordsplit', { file: f, mode, pages, marker, out: dir });
          logs.push(tag + j.log);
        } catch (e) {
          // 一份失败不该把后面几份一起带停：记下原因，接着拆下一个
          logs.push(tag + '[错误] 这一份没拆成：' + (e.message || e));
        }
      }
      return logs.join('\n');
    });
  });

  on('[data-run="xlssplit"]', 'click', async () => {
    const f = (($('#xs-file') || {}).value || '').trim().split('\n')[0].trim();
    if (!f) return log('先选一个 Excel 文件', 'l-err');
    const mode = (($('#xs-mode') || {}).value) || 'col';
    const colVal = (($('#xs-col') || {}).value || 'A').trim() || 'A';
    const every = parseInt((($('#xs-every') || {}).value || '50'), 10) || 50;
    const header = parseInt((($('#xs-header') || {}).value || '1'), 10);
    const out = ST.out || '';
    await run('拆分表格', async () => {
      const j = await api('/api/xlssplit', { file: f, mode, col: colVal, every, header, out });
      return j.log;
    });
  });

  /* ---------- 转 PDF ---------- */

  const tpPaths = [];

  function renderTp() {
    const ul = $('#tp-list');
    if ($('#tp-empty')) $('#tp-empty').hidden = tpPaths.length > 0;
    if ($('#tp-count')) $('#tp-count').textContent = tpPaths.length;
    if (!ul) return;
    ul.innerHTML = '';
    tpPaths.forEach((p, i) => {
      const li = document.createElement('li');
      const idx = document.createElement('span');
      idx.className = 'idx'; idx.textContent = i + 1;
      const fn = document.createElement('span');
      fn.className = 'fn'; fn.textContent = p.split(/[\\/]/).pop(); fn.title = p;
      const rm = document.createElement('button');
      rm.className = 'rm'; rm.textContent = '×';
      rm.onclick = () => { tpPaths.splice(i, 1); renderTp(); };
      li.append(idx, fn, rm);
      ul.appendChild(li);
    });
  }

  on('#tp-add', 'click', async () => {
    try {
      const j = await dirPick({ mode: 'files', ext: OFFICE_EXT });
      (j.paths || []).forEach(p => { if (!tpPaths.includes(p)) tpPaths.push(p); });
      renderTp();
    } catch (e) { log(e.message, 'l-err'); }
  });
  on('#tp-clear', 'click', () => { tpPaths.length = 0; renderTp(); });

  on('[data-run="topdf"]', 'click', async () => {
    if (!tpPaths.length) return log('先把要转的文件加进来', 'l-err');
    await run('转 PDF', async () => (await api('/api/topdf', { paths: tpPaths })).log);
  });

  /* ---------- 表格互填 ---------- */

  // 方向不让人选：源文件是 Word 就 Word → Excel，是 Excel 就 Excel → Word。
  // 选错方向只会得到一句"格式不对"，不如直接看文件后缀。
  function flRev() {
    const f = ($('#fl-file') && $('#fl-file').value.trim().split('\n')[0].trim()) || '';
    return /\.(xlsx|xlsm)$/i.test(f);
  }
  function flDirHint() {
    const el = $('#fl-dir');
    if (!el) return;
    const f = ($('#fl-file') && $('#fl-file').value.trim().split('\n')[0].trim()) || '';
    if (!f) {
      el.textContent = trText('源文件填 Word 就填进 Excel，填 Excel 就填进 Word 表格——方向看文件本身，不用选。');
    } else if (flRev()) {
      el.textContent = '方向：Excel → Word 表格（源文件是 Excel，拿着它的数据去填 Word 里的表）。';
    } else {
      el.textContent = '方向：Word → Excel（源文件是 Word，把它的表格内容填进 Excel 模板）。';
    }
  }

  on('[data-run="fill"]', 'click', async () => {
    const f = ($('#fl-file') && $('#fl-file').value.trim()) || '';
    if (!f) return log('先选源文件', 'l-err');
    await run('表格互填', async () => (await api('/api/fill', {
      file: f.split('\n')[0].trim(),
      into: ($('#fl-into') && $('#fl-into').value.trim()) || '',
      map: ($('#fl-map') && $('#fl-map').value.trim()) || '',
      // 输出位置不在这页问：不传 out，后端按老规则放源文件旁边
      x2w: flRev(),
    })).log);
  });

  on('[data-run="backfill"]', 'click', async () => {
    const f = ($('#bf-file') && $('#bf-file').value.trim()) || '';
    if (!f) return log('先选要回填的文档', 'l-err');
    await run('表格回填', async () => (await api('/api/backfill', {
      file: f.split('\n')[0].trim(),
      // 同上，输出位置跟设置/原规则走
    })).log);
  });

  /* ---------- 表格互填：双排对照 ----------
     左边 Word 的列、右边 Excel 的表头，各点一下就配成一对。
     配好的同色，对应关系直接填进「表头对应」，也能一键复制。 */

  const CMP_COLORS = ['#12a594', '#e8863c', '#5b8def', '#c2579e',
                      '#8a6bd1', '#2f9e44', '#c9a227', '#e05a5a'];
  let cmpData = { word: [], excel: [] };
  let cmpPairs = [];        // [{ w: '号码', e: '序号', c: 0 }]
  let cmpPick = null;       // 选中的左边列名
  let cmpTimer = 0;
  let cmpRev = false;       // 反向（Excel → Word）时左右两边要换个位置

  const cmpBox = $('#fl-cmp');
  const cmpWord = $('#fl-cmp-word');
  const cmpExcel = $('#fl-cmp-excel');
  const cmpTip = $('#fl-cmp-tip');
  const cmpCopy = $('#fl-cmp-copy');
  const cmpReset = $('#fl-cmp-reset');
  const cmpPairsBox = $('#fl-cmp-pairs');
  const flMap = $('#fl-map');

  function cmpPairOfW(name) { return cmpPairs.find(p => p.w === name); }
  function cmpPairOfE(name) { return cmpPairs.find(p => p.e === name); }

  function cmpRow(label, sub, n, color, link, sel, sample) {
    const li = document.createElement('li');
    if (sel) li.classList.add('sel');
    if (color) li.classList.add('on');
    const dot = document.createElement('span');
    dot.className = 'cmp-dot';
    if (color) dot.style.background = color;
    const nm = document.createElement('span');
    nm.className = 'cmp-name';
    nm.innerHTML = label;
    if (sample && sample.length) {
      const sm = document.createElement('small');
      sm.className = 'cmp-sample';
      sm.textContent = sample.join(' · ');
      nm.appendChild(sm);
    }
    const cnt = document.createElement('span');
    cnt.className = 'cmp-n';
    cnt.textContent = n ? n + (sub || '') : '';
    li.append(dot, nm, cnt);
    if (link) {
      const lk = document.createElement('span');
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
      const d = document.createElement('div');
      d.className = 'cmp-empty';
      d.textContent = '左边这个文件里没读到表格列';
      cmpWord.appendChild(d);
    }
    cmpData.word.forEach(c => {
      const p = cmpPairOfW(c.name);
      const li = cmpRow(
        `<b>${escapeHtml(c.name)}</b>`,
        ' 条', c.n,
        p ? CMP_COLORS[p.c % CMP_COLORS.length] : '',
        p ? '→ ' + p.e : '',
        cmpPick === c.name,
        c.sample);
      li.addEventListener('click', () => cmpClickW(c.name));
      cmpWord.appendChild(li);
    });

    if (!cmpData.excel.length) {
      const d = document.createElement('div');
      d.className = 'cmp-empty';
      d.textContent = '模板里还没读到表头行';
      cmpExcel.appendChild(d);
    }
    cmpData.excel.forEach(c => {
      const p = cmpPairOfE(c.name);
      const label = c.name
        ? `<span class="cmp-n" style="margin-right:6px">${escapeHtml(c.col)}</span><b>${escapeHtml(c.name)}</b>`
        : `<span class="cmp-n" style="margin-right:6px">${escapeHtml(c.col)}</span>（空表头）`;
      const li = cmpRow(label, ' 行', c.n,
        p ? CMP_COLORS[p.c % CMP_COLORS.length] : '',
        p ? '← ' + p.w : '',
        false,
        c.sample);
      li.addEventListener('click', () => cmpClickE(c.name));
      cmpExcel.appendChild(li);
    });

    if (cmpTip) {
      cmpTip.textContent = cmpPairs.length
        ? `已配上 ${cmpPairs.length} 对`
        : (cmpPick ? `已选「${cmpPick}」，点右边一列` : '点左边一列，再点右边一列');
      cmpTip.className = 'kindtag' + (cmpPairs.length ? ' ok' : '');
    }
    cmpRenderPairs();
    const hint = $('#fl-cmp-hint');
    if (hint) hint.textContent = cmpRev
      ? '反向：左边是 Excel 的列，右边是生成 Word 时用的列名；配一对就是改这一列的标题。'
      : '点中的两列同色，配好的逐条列在下面；上面「表头对应」里你手写过的内容不会被覆盖。';
    if (cmpCopy) cmpCopy.disabled = !cmpPairs.length;
    if (cmpReset) cmpReset.disabled = !cmpPairs.length && !cmpPick;
    cmpSyncMap();
  }

  function escapeHtml(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g,
      c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function cmpMapText() {
    // 正向 map 是「Excel 表头=Word 字段」；反向是「Excel 列=Word 列名」，左右正好对调
    return cmpPairs.map(p => cmpRev ? `${p.w}=${p.e}` : `${p.e}=${p.w}`).join(',');
  }

  let cmpAutoMap = '';     // 上一次由程序写进去的内容，用来判断用户有没有手改

  function cmpSyncMap() {
    if (!flMap) return;
    const text = cmpMapText();
    const cur = flMap.value.trim();
    // 用户手写过（和程序上次写的对不上）就不覆盖，配对结果改为列在下面
    if (cur && cur !== cmpAutoMap) return;
    flMap.value = text;
    cmpAutoMap = text;
  }

  function cmpRenderPairs() {
    if (!cmpPairsBox) return;
    cmpPairsBox.innerHTML = '';
    cmpPairsBox.hidden = !cmpPairs.length;
    cmpPairs.forEach(p => {
      const li = document.createElement('li');
      const dot = document.createElement('span');
      dot.className = 'pp-dot';
      dot.style.background = CMP_COLORS[p.c % CMP_COLORS.length];
      const tx = document.createElement('span');
      tx.innerHTML = `<b>${escapeHtml(p.e || '（空表头）')}</b>` +
                     `<span class="pp-from"> ← ${escapeHtml(p.w)}</span>`;
      const x = document.createElement('button');
      x.className = 'pp-x';
      x.title = '拆掉这一对';
      x.textContent = '×';
      x.addEventListener('click', () => {
        cmpPairs = cmpPairs.filter(o => o !== p);
        if (cmpPairs.length === 0 && flMap) { flMap.value = ''; cmpAutoMap = ''; }
        cmpRender();
      });
      li.append(dot, tx, x);
      cmpPairsBox.appendChild(li);
    });
  }

  function cmpFreeColor() {
    const used = new Set(cmpPairs.map(p => p.c % CMP_COLORS.length));
    for (let i = 0; i < CMP_COLORS.length; i++) if (!used.has(i)) return i;
    return cmpPairs.length % CMP_COLORS.length;
  }

  function cmpClickW(name) {
    if (cmpPick === name) { cmpPick = null; cmpRender(); return; }
    // 点已配对的左项 = 想改配，先把旧的那对拆掉
    const old = cmpPairOfW(name);
    if (old) cmpPairs = cmpPairs.filter(p => p !== old);
    cmpPick = name;
    cmpRender();
  }

  function cmpClickE(name) {
    if (!cmpPick) {
      // 没先选左边：如果这列已配对，点它就是拆掉
      const old = cmpPairOfE(name);
      if (old) { cmpPairs = cmpPairs.filter(p => p !== old); cmpRender(); }
      else if (cmpTip) cmpTip.textContent = '先在左边点一列';
      return;
    }
    // 一列 Excel 只能对一列 Word，先清掉旧关系
    cmpPairs = cmpPairs.filter(p => p.e !== name && p.w !== cmpPick);
    cmpPairs.push({ w: cmpPick, e: name, c: cmpFreeColor() });
    cmpPick = null;
    cmpRender();
  }

  async function cmpLoad() {
    if (!cmpBox) return;
    const f = ($('#fl-file') && $('#fl-file').value.trim().split('\n')[0].trim()) || '';
    const into = ($('#fl-into') && $('#fl-into').value.trim()) || '';
    const rev = flRev();
    cmpRev = rev;
    const lb = $('#fl-into-label');
    if (lb) lb.textContent = rev ? '对照用的 Word（选了才能预览列名）' : '填进哪个 Excel 模板';
    if (!f || !into) { cmpBox.hidden = true; return; }
    try {
      // 反向：f 是 Excel、into 是 Word，问列的时候把两边角色倒过来，
      // 再折回来让“左边永远是源、右边永远是目标”
      const j = await api('/api/fill/cols', rev ? { file: into, into: f } : { file: f, into });
      if (rev) { const t = j.word; j.word = j.excel; j.excel = t; }
      cmpData = { word: j.word || [], excel: j.excel || [] };
      const lt = $('#fl-cmp-left-title'), rt = $('#fl-cmp-right-title');
      if (lt) lt.textContent = rev
        ? `Excel 表头 · ${cmpData.word.length} 列`
        : `Word 字段 · ${cmpData.word.length} 列`;
      if (rt) rt.textContent = rev
        ? `Word 列名 · ${cmpData.excel.length} 列`
        : `Excel 表头 · ${cmpData.excel.length} 列${j.sheet ? '（' + j.sheet + '）' : ''}`;
      cmpBox.hidden = !(cmpData.word.length || cmpData.excel.length);
      cmpSig = cmpNowSig();
      // 已经手写过对应关系的，尽量按文字还原成配对
      const manual = (flMap && flMap.value.trim()) || '';
      if (!cmpPairs.length && manual) {
        manual.split(/[,，;；]/).forEach(pair => {
          const bits = pair.split('=');
          if (bits.length < 2) return;
          const left = bits[0].trim(), right = bits[1].trim();
          if (cmpData.word.some(c => c.name === left) && cmpData.excel.some(c => c.name === right)) {
            cmpPairs.push({ w: left, e: right, c: cmpPairs.length });
          }
        });
      }
      cmpRender();
    } catch (e) {
      cmpBox.hidden = true;
    }
  }

  let cmpSig = '';
  function cmpNowSig() {
    const f = ($('#fl-file') && $('#fl-file').value.trim()) || '';
    const into = ($('#fl-into') && $('#fl-into').value.trim()) || '';
    return f + '|' + into + '|' + (flRev() ? '1' : '0');
  }

  function cmpLater() {
    clearTimeout(cmpTimer);
    cmpTimer = setTimeout(() => {
      // 框只是失焦（值没换）就别把已经点好的配对清掉
      if (cmpNowSig() === cmpSig) { cmpLoad(); return; }
      cmpPairs = []; cmpPick = null;
      cmpLoad();
    }, 420);
  }

  ['#fl-file', '#fl-into'].forEach(sel => {
    const el = $(sel);
    if (el) {
      el.addEventListener('input', cmpLater);
      el.addEventListener('change', cmpLater);
    }
  });
  ['#fl-file', '#fl-into'].forEach(sel => {
    const el = $(sel);
    if (el) {
      el.addEventListener('input', flDirHint);
      el.addEventListener('change', flDirHint);
    }
  });
  flDirHint();

  on('#fl-cmp-reset', 'click', () => {
    cmpPairs = [];
    cmpPick = null;
    cmpAutoMap = '';
    if (flMap) flMap.value = '';
    cmpRender();
  });

  on('#fl-cmp-copy', 'click', async () => {
    const text = cmpMapText();
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      log(`对应关系已复制：${text}`, 'l-ok');
      if (cmpCopy) { cmpCopy.textContent = '已复制'; setTimeout(() => { cmpCopy.textContent = '复制对应关系'; }, 1500); }
    } catch (_) {
      // 老内核可能不给剪贴板权限，退一步用临时框选住
      const t = document.createElement('textarea');
      t.value = text;
      document.body.appendChild(t);
      t.select();
      try { document.execCommand('copy'); log(`对应关系已复制：${text}`, 'l-ok'); }
      catch (e) { log('复制没成功，手动选中上面的「表头对应」也行', 'l-err'); }
      document.body.removeChild(t);
    }
  });

  /* ---------- 文本编码 ---------- */

  const txPaths = [];
  function txBadge(p) {
    const b = document.createElement('span');
    const info = txInfo.get(p);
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
    const v = info.verdict || 'fix';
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
    b.title = [info.say, info.why ? '依据：' + info.why : '',
               info.preview ? '例：' + info.preview : ''].filter(Boolean).join('\n');
    return b;
  }

  const txInfo = new Map();      // 路径 → 探测结果

  const ENC_CN = {
    'utf-8': 'UTF-8', 'utf-8-sig': 'UTF-8 BOM', 'gb18030': 'GBK / GB18030',
    'gbk': 'GBK', 'cp936': 'CP936', 'big5': 'BIG5',
    'utf-16-le': 'UTF-16 LE', 'utf-16-be': 'UTF-16 BE', 'utf-16': 'UTF-16',
    'utf-32-le': 'UTF-32 LE', 'utf-32-be': 'UTF-32 BE',
    'cp1252': 'Win-1252', 'latin-1': 'Latin-1', 'ascii': 'ASCII',
  };
  function txSum() {
    const row = $('#tx-sum-row'), el = $('#tx-sum');
    if (!row || !el) return;
    const done = txPaths.map(p => txInfo.get(p)).filter(x => x && !x.pending);
    if (!done.length) { row.hidden = true; return; }
    row.hidden = false;
    const cnt = {}, need = [];
    done.forEach(x => {
      if (!x.ok || x.binary) return;
      cnt[x.enc] = (cnt[x.enc] || 0) + 1;
      if (x.enc !== 'utf-8' && x.enc !== 'utf-8-sig') need.push(x.name);
    });
    const fix = done.filter(x => x.ok && !x.binary && x.verdict === 'fix').length;
    const broken = done.filter(x => x.ok && !x.binary && x.verdict === 'broken').length;
    // 每段都写成独立的完整字面量，英文版才能整句换掉（词典按整个字符串查表）
    const nfix = done.filter(x => x.ok && !x.binary && x.verdict === 'fix').length;
    const nres = done.filter(x => x.ok && !x.binary && x.verdict === 'rescue').length;
    const nbad = done.filter(x => x.ok && !x.binary && x.verdict === 'broken').length;
    const bits = [];
    if (nfix) bits.push(nfix + ' 个是别的编码，转一下就不乱码');
    if (nres) bits.push(nres + ' 个被存成了乱码字，能按行反推修好');
    if (nbad) bits.push(nbad + ' 个当初就把字顶掉了，救不回来');
    el.textContent = bits.length
      ? txPaths.length + ' 个文件里 ' + bits.join('；') + '（原件先备份成 .bak）'
      : txPaths.length + ' 个文件都不用动：它们本来就是好的，'
        + '看着乱是打开它的软件认错了编码';
  }

  function renderTx() {
    const ul = $('#tx-list');
    if ($('#tx-empty')) $('#tx-empty').hidden = txPaths.length > 0;
    if ($('#tx-count')) $('#tx-count').textContent = txPaths.length;
    if (!ul) return;
    ul.innerHTML = '';
    txPaths.forEach((p, i) => {
      const li = document.createElement('li');
      const idx = document.createElement('span');
      idx.className = 'idx'; idx.textContent = i + 1;
      const fn = document.createElement('span');
      fn.className = 'fn'; fn.textContent = p.split(/[\\/]/).pop(); fn.title = p;
      const info = txInfo.get(p);
      const sz = document.createElement('span');
      sz.className = 'tx-size';
      sz.textContent = (info && info.size) ? size(info.size) : '';
      li.append(idx, fn, txBadge(p), sz);
      const rm = document.createElement('button');
      rm.className = 'rm'; rm.textContent = '×';
      rm.onclick = () => { txPaths.splice(i, 1); txInfo.delete(p); renderTx(); };
      li.append(rm);
      ul.appendChild(li);
    });
    txSum();
    if (typeof txBtnWord === 'function') txBtnWord();
  }

  // 拖进来/选完立刻探一遍编码，不等点按钮
  async function txProbe() {
    const todo = txPaths.filter(p => !txInfo.has(p));
    if (!todo.length) { renderTx(); return; }
    todo.forEach(p => txInfo.set(p, { pending: true }));
    renderTx();
    try {
      const j = await api('/api/enc/detect', { paths: todo });
      (j.files || []).forEach(f => txInfo.set(f.path, f));
    } catch (e) {
      todo.forEach(p => txInfo.delete(p));
      log('看不清编码：' + e.message, 'l-err');
    }
    renderTx();
  }

  on('#tx-add', 'click', async () => {
    try {
      const j = await dirPick({ mode: 'files', ext: 'txt,csv,tsv,log,md,json,xml,yml,yaml,ini,conf,srt,ass,vtt,html,sql' });
      (j.paths || []).forEach(p => { if (!txPaths.includes(p)) txPaths.push(p); });
      await txProbe();
    } catch (e) { log(e.message, 'l-err'); }
  });
  on('#tx-clear', 'click', () => { txPaths.length = 0; txInfo.clear(); renderTx(); });

  // 编码在拖进来的时候就报了（txProbe），这个按钮只干一件事：按选定的编码写回文件
  on('[data-run="text"]', 'click', async () => {
    if (!txPaths.length) return log('先把文本文件加进来', 'l-err');
    await run('写回文件', async () => (await api('/api/enc', {
      paths: txPaths,
      convert: true,
      to: 'auto',                       // 转成什么由程序判断，不问用户
      newline: 'keep',                  // 原来 CRLF 的还 CRLF，不擅自改
    })).log);
    txInfo.clear();      // 写回后编码变了，重新报一遍
    txProbe();
  });

  /* ---------- 打包 ---------- */

  on('[data-run="zipmake"]', 'click', async () => {
    const raw = ($('#zip-paths') && $('#zip-paths').value.trim()) || '';
    if (!raw) return log('先选要打包的东西', 'l-err');
    const paths = raw.split('\n').map(s => s.trim()).filter(Boolean);
    const pw = ($('#zip-pw') && $('#zip-pw').value) || '';
    const on = $('#zip-fmt .seg-btn.is-on');
    const fmt = (on && on.dataset.fmt) || 'zip';
    await run('打包', async () => {
      const j = await api('/api/zipmake', { paths, password: pw, fmt });
      // 打包成功后立即抹掉密码，不在输入框里留着；失败则保留以便改了重试
      const zp = $('#zip-pw');
      if (zp) zp.value = '';
      return j.log;
    });
  });

  /* ---------- 本机状况 ---------- */

  // 一整块文字 → 键值列表，省得看一堆等号
  function renderKv(el, text) {
    if (!el) return;
    el.innerHTML = '';
    String(text).split('\n').forEach(ln => {
      const s = ln.trim();
      if (!s) return;
      if (s === '运行环境' || s === '硬件与系统') return;  // 卡片标题已经写了，不重复
      const m = s.match(/^([^：:]{1,16})[：:]\s*(.+)$/);
      const row = document.createElement('div');
      row.className = 'kv-row';
      if (m) {
        const k = document.createElement('span'); k.className = 'kv-k'; k.textContent = m[1].trim();
        const v = document.createElement('span'); v.className = 'kv-v'; v.textContent = m[2].trim();
        row.append(k, v);
      } else {
        row.classList.add('kv-full');
        const v = document.createElement('span'); v.className = 'kv-v'; v.textContent = s;
        row.append(v);
      }
      el.appendChild(row);
    });
  }


  $$('[data-sys]').forEach(btn => {
    btn.addEventListener('click', async () => {
      const what = btn.dataset.sys;
      const label = btn.textContent.trim();
      // 自检结果页面上本来就有，不再弹窗
      const out = await run(label, async () => (await api('/api/sysinfo', {
        what, path: ($('#sy-path') && $('#sy-path').value.trim()) || '',
      })).log, { silent: true });
      if (!out) return;
      const text = typeof out === 'string' ? out : '';
      // 自检 / 配置 / 测速的结果直接铺在页面上，省得去翻日志
      const box = what === 'envcheck' ? $('#check-out')
        : what === 'sysinfo' ? $('#sys-out')
        : what === 'diskspeed' ? $('#ds-out') : null;
      const pre = what === 'envcheck' ? $('#check-text')
        : what === 'sysinfo' ? $('#sys-text')
        : what === 'diskspeed' ? $('#ds-text') : null;
      if (box && pre && text) {
        renderKv(pre, text);
        box.hidden = false;
        const hold = what === 'envcheck' ? $('#check-hold')
          : what === 'sysinfo' ? $('#sys-hold')
          : what === 'diskspeed' ? $('#ds-hold') : null;
        if (hold) hold.hidden = true;
      }
      if (text) dockSummary(label, text);   // 测速/自检这种，摘要比第一行有用
    });
  });

  /* ---------- 后台运行 ---------- */
  let conSeq = 0;

  function setConState(running) {
    const el = $('#con-state');
    if (!el) return;
    // 这行每 600ms 刷一次，交给语言包直接出词，别让翻译层在后面追着改，
    // 否则英文界面会一直"空闲 / Idle"来回闪。
    const t = (s) => (window.FTLang && FTLang.T ? FTLang.T(s) : s);
    el.textContent = running ? t('正在跑') : t('空闲');
    el.className = 'kindtag' + (running ? ' ok' : '');
  }

  function conAppend(text) {
    const box = $('#con-out');
    if (!box || !text) return;
    const lines = text.split('\n');
    lines.forEach((ln, i) => {
      if (ln === '__DONE__') { setConState(false); return; }
      if (!ln) {
        if (i === lines.length - 1) return;
      }
      const d = document.createElement('div');
      let cls = '';
      if (ln.startsWith('> ')) cls = 'cl-cmd';
      else if (/\[错误\]|\[失败\]|出错|不对|没有|找不到/.test(ln)) cls = 'cl-er';
      else if (/\[完成\]|\[OK\]|完成|成功/.test(ln)) cls = 'cl-ok';
      else if (/^\s{2,}|^—/.test(ln)) cls = 'cl-dim';
      if (cls) d.className = cls;
      d.textContent = ln || ' ';
      box.appendChild(d);
    });
    box.scrollTop = box.scrollHeight;
  }

  async function pollConsole() {
    try {
      const j = await api('/api/console/poll', { since: conSeq });
      if (j.text) { conSeq = j.seq; conAppend(j.text); }
      else if (j.seq > conSeq) conSeq = j.seq;
      setConState(!!j.running);
    } catch { /* 服务没起来 */ }
  }
  setInterval(pollConsole, 600);
  pollConsole();

  on('#con-cmd', 'keydown', async (e) => {
    if (e.key !== 'Enter') return;
    const v = e.target.value.trim();
    if (!v) return;
    e.target.value = '';
    try { await api('/api/console/run', { cmd: v }); } catch (err) { log(err.message, 'l-err'); }
  });

  on('#con-clear', 'click', async () => {
    try {
      await api('/api/console/clear', {});
      const box = $('#con-out'); if (box) box.innerHTML = '';
      conSeq = 0;
    } catch (e) { log(e.message, 'l-err'); }
  });

  on('#con-help', 'click', () => {
    conAppend('\n常用：\n'
      + '  scan "E:\\备份"                     看这个文件夹被什么占着\n'
      + '  imgconv "D:\\照片" --to png         整夹转格式\n'
      + '  word merge --kind pdf --files a.pdf b.pdf\n'
      + '  vault new 柜子.fvault "D:\\资料" --password 你的密码\n'
      + '  mkdir seq --parent "D:\\项目" --count 12\n'
      + '  doctor                              在本机把所有功能真跑一遍\n');
  });


  /* ---------- 拖到 exe 图标上进来的东西 ---------- */
  // 窗口里拖放拿不到磁盘路径（浏览器的规矩），但拖到图标上可以——
  // 启动器把路径写进 drop.txt，这里取回来，按当前页就位。

  let dropSeq = 0;
  let dropBaseline = false;   // 页面重载后先对齐后端已有序号，不重放历史拖入
  let acted = false;          // 用户自己点过导航没有
  $$('.nav-item').forEach(a => a.addEventListener('click', () => { acted = true; }));

  const ZIP_RE = /\.(zip|7z|rar|tar|gz|tgz|bz2|xz)$/i;
  // 装了什么压缩软件，就往这里加它能解的格式；后端也会按文件头再认一遍
  const ARC_EXTS = ['zip', 'zipx', '7z', 'rar', 'tar', 'gz', 'tgz', 'bz2', 'tbz',
                    'tbz2', 'xz', 'txz', 'zst', 'lz', 'lzma', 'cab', 'iso', 'arj',
                    'lzh', 'lha', 'alz', '001', 'zpaq', 'wim', 'cpio', 'rpm', 'deb'];
  function isArcPath(p) {
    const m = /\.([A-Za-z0-9]{1,8})$/.exec(p || '');
    return !!m && ARC_EXTS.indexOf(m[1].toLowerCase()) >= 0;
  }
  const PIC_RE = /\.(jpe?g|png|bmp|gif|tiff?|webp)$/i;
  const DOC_RE = new RegExp('\\.(' + [DOC_EXT, SHEET_EXT, PPT_EXT, 'pdf'].join(',').replace(/,/g, '|') + ')$', 'i');

  // 柜子是「成品」，拖它进来只可能是要解开，不管当前停在哪一页
  // 只有两类东西不用管你停在哪：自家的柜子（拖进来就解锁）、压缩包（拖进来就问解不解）
  function forcedPage(entries) {
    if (!entries.length) return '';
    if (entries.every(e => /\.fvault$/i.test(e.path))) return 'vault';
    if (entries.every(e => !e.isdir && isArcPath(e.path))) return 'unzip';
    return '';
  }

  /* 拖进来的东西该去哪，只看扩展名，不看你现在停在哪一页。
     以前这里带着「这页已经操作过就留在本页」的判断，结果拖两个 Excel
     到图片页，就往图片列表里塞 —— 完全跑偏。 */
  const EXT_KIND = {
    // 只有「合并文档」真能吃的那几种
    doc: OFFICE_EXT.split(',').concat(['pdf']),
    // 纯文本走「文本编码」，塞进合并页它也吃不下去
    text: ['txt', 'md', 'log', 'ini', 'json', 'xml', 'yml', 'yaml',
           'html', 'htm', 'srt', 'ass', 'tsv'],
    img: ['jpg', 'jpeg', 'png', 'bmp', 'gif', 'tif', 'tiff', 'webp', 'heic', 'avif'],
    arc: ARC_EXTS,
    aud: ['mp3', 'wav', 'flac', 'ogg', 'oga', 'aiff', 'aif', 'aifc', 'au',
          'w64', 'caf', 'voc', 'm4a', 'aac', 'wma', 'opus'],
    vid: ['mp4', 'mkv', 'mov', 'avi', 'wmv', 'flv', 'webm', 'm4v', 'ts',
          'mpg', 'mpeg', 'rmvb', '3gp'],
    // 自家柜子文件，不写在这里日志会标「(不认识)」，看着像识别失败
    vault: ['fvault'],
  };

  function hasExt(p) {
    return /\.[A-Za-z0-9]{1,8}$/.test(p || '');
  }

  function kindOf(p) {
    const m = /\.([A-Za-z0-9]+)$/.exec(p || '');
    if (!m) return '';          // 没扩展名就是认不出，别默认当文档
    const e = m[1].toLowerCase();
    for (const k in EXT_KIND) if (EXT_KIND[k].indexOf(e) >= 0) return k;
    return '';                  // 有扩展名但不认识
  }

  // 返回页面名；返回空串表示「这东西没有对应功能」，别硬塞进某一页
  function pageForDrop(entries) {
    const list = entries || [];
    const first = list[0] || {};
    const p = first.path || '';
    if (/\.(fvault|toolenc|ftenc)$/i.test(p)) return 'vault';

    // 文件夹（或者路径没有扩展名的）当成要打包的东西
    const files = list.filter(e => !e.isdir && hasExt(e.path));
    const dirs = list.filter(e => e.isdir || !hasExt(e.path));
    if (!files.length && dirs.length) return 'unzip';
    if (!files.length) return '';

    const kinds = files.map(f => kindOf(f.path));

    // 一水儿同一种
    if (kinds.every(k => k === kinds[0])) {
      const k = kinds[0];
      if (k === 'doc') return 'merge';
      if (k === 'text') return 'convert';
      if (k === 'img') return 'convert';
      if (k === 'arc') return 'unzip';
      if (k === 'aud' || k === 'vid') return 'convert';
      return '';
    }
    // 混着来：文档归文档，图片归图片，音视频归格式转换
    if (kinds.every(k => k === 'doc')) return 'merge';
    if (kinds.every(k => k === 'text')) return 'convert';
    if (kinds.every(k => k === 'img')) return 'convert';
    if (kinds.every(k => k === 'doc' || k === 'text')) return 'merge';
    if (kinds.every(k => k === 'img' || k === 'aud' || k === 'vid')) return 'convert';
    if (kinds.every(k => k === 'aud' || k === 'vid')) return 'convert';
    return '';
  }

  /* 只有"完整路径"才算数。以前 PowerShell 吐出来的 True、
     或者别的什么字符串混进来，会被当成文件塞进列表，最后报"找不到 True"。 */
  function isRealPath(p) {
    return typeof p === 'string' && /^[A-Za-z]:[\\/]|^\\\\|^\//.test(p);
  }

  /* 看着像恢复码：24 位 base32（横线空格不计）。贴进密码框也能直接开。 */
  function looksRecoveryCode(s) {
    const n = (s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    return n.length === 24 && /^[A-Z2-7]{24}$/.test(n);
  }

  /* 拖一个 .fvault 进来，或者点「解锁解出」都走这里：
     问密码 → 开柜 → 错了再问。返回给 run() 的文字。 */
  async function openVaultFlow(box) {
    // 同一个柜子被投递两次（拖拽通道偶尔重复）时，别叠出两个密码框
    if (document.querySelector('.ask-mask')) return '';
    const name = box.split(/[\\/]/).pop();
    let wrong = false;
    for (let i = 0; i < 3; i++) {
      const pw = await askPassword([name], wrong, '输入柜子密码', { noEmpty: true });
      if (pw === null) return '已经取消，柜子没动';
      if (!pw) { log('柜子必须有密码才能开', 'l-err'); return ''; }
      try {
        const rec = looksRecoveryCode(pw) ? pw : null;
        const j = await api('/api/vault/open', {
          container: box, password: rec ? '' : pw, recovery: rec,
        });
        return j.log;
      } catch (e) {
        if (/密码|口令|password|校验|MAC/i.test(e.message || '')) { wrong = true; continue; }
        throw e;
      }
    }
    return '密码试了三次都不对';
  }

  /* 每页只吃自己那类东西。拖错了要当场说清楚，
     以前是默默塞进去、列表还是空的，看着就像程序没反应。 */
  const ACCEPT = {
    img:     { re: /\.(jpe?g|png|bmp|gif|tiff?|webp|heic|avif)$/i, name: '图片' },
    ocr:     { re: /\.(jpe?g|png|bmp|gif|tiff?|webp|pdf)$/i, name: '图片 / PDF' },
    // 这一页现在是个统一入口：图片、PDF、Word、表格、PPT、文本、音视频都收下，
    // 具体能转成什么由下面的 anyTargets 现算，别在门口就把文档挡回去
    convert: { re: /\.(jpe?g|png|bmp|gif|tiff?|webp|heic|avif|pdf|docx?|xlsx?|xlsm|pptx?|txt|md|log|mp3|wav|flac|ogg|oga|aiff?|aifc|au|w64|caf|voc|m4a|aac|wma|opus|mp4|mkv|mov|avi|wmv|flv|webm|m4v|ts|rmvb)$/i, name: '能转的文件' },
    merge:   { re: /\.(docx?|xlsx?|pdf|pptx?)$/i, name: 'Word / Excel / PDF / PPT' },
    text:    null,   // 编码页什么都能看：先探清楚再说什么能不能转
    split:   { re: /\.(pdf|docx?|xlsx?|xlsm)$/i, name: 'PDF / Word / Excel' },
    topdf:   { re: /\.(docx?|xlsx?|pptx?)$/i, name: 'Word / Excel / PPT' },
    fill:    { re: /\.(docx?|xlsx?)$/i, name: 'Word 表格或 Excel' },
    compare: { re: /\.(docx?|xlsx?|xlsm|csv|pdf|txt|md|log|ini)$/i, name: 'Word / Excel / PDF / 文本' },
  };

  function fillDrop(page, entries, item) {
    let paths = entries.map(e => e.path).filter(isRealPath);
    // 图片分组 / 装订检测：文件夹原样收下，后端自己会展开
    if (page === 'imggroup' || page === 'bind') {
      const box = page === 'imggroup' ? $('#ig-paths') : $('#bind-paths');
      const list = entries.map(e => e.path).filter(Boolean);
      if (box) {
        const had = (box.value || '').split('\n').map(x => x.trim()).filter(Boolean);
        list.forEach(p => { if (had.indexOf(p) < 0) had.push(p); });
        box.value = had.join('\n');
        box.dispatchEvent(new Event('input', { bubbles: true }));
      }
      if (page === 'imggroup') igAdd(list);
      return;
    }
    if (!paths.length) {
      log('拖进来的不是文件，没认出来（试试从资源管理器里拖文件）', 'l-err');
      return;
    }
    const acc = ACCEPT[page];
    if (acc) {
      const bad = paths.filter(p => !acc.re.test(p));
      if (bad.length) {
        const nm = bad.slice(0, 3).map(p => p.split(/[\\/]/).pop()).join('、');
        log(`${nm}${bad.length > 3 ? ' 等' : ''}不是这一页能处理的（这页只吃${acc.name}），没放进来`, 'l-err');
        paths = paths.filter(p => acc.re.test(p));
        if (!paths.length) return;
      }
    }
    if (page === 'vault') {
      const box = paths.find(p => /\.fvault$/i.test(p));
      if (box) {
        if ($('#vo-box')) $('#vo-box').value = box;
        $$('.seg-btn').forEach(b => b.classList.toggle('is-on', b.dataset.vtab === 'open'));
        if ($('#v-lock')) $('#v-lock').hidden = true;
        if ($('#v-open')) $('#v-open').hidden = false;
        // 拖柜子进来就是要开它，别让用户再点一次按钮；
        // 走 run() 才有人负责结果：成功弹「取出到哪」，失败弹「为什么没打开」
        setTimeout(() => { if (typeof openVaultFlow === 'function') run('解锁', () => openVaultFlow(box)); }, 160);
      } else {
        if ($('#v-paths')) $('#v-paths').value = paths.join('\n');
        if (typeof autoVaultMode === 'function') autoVaultMode();
      }
    } else if (page === 'unzip') {
      // 压缩包进「解压」框，文件夹和普通文件进「打包压缩」框
      const arcs = [], others = [];
      paths.forEach(p => { (isArcPath(p) ? arcs : others).push(p); });
      if (arcs.length && $('#uz-paths')) $('#uz-paths').value = arcs.join('\n');
      if (others.length && $('#zip-paths')) $('#zip-paths').value = others.join('\n');
      if (others.length && !arcs.length) log('已填进「打包压缩」，点开始打包就行', 'l-ok');
      // 只拖了压缩包：先把包里有什么摊开看，别闷头就解
      if (arcs.length && !others.length) {
        const ub = $('[data-atab="unzip"]');
        if (ub) ub.click();
        setTimeout(() => openPeek(arcs[0]), 160);
      } else if (others.length) {
        const zb = $('[data-atab="zip"]');
        if (zb) zb.click();
      }
    } else if (page === 'rename') {
      // 文件夹 → 整目录改；一堆文件 → 只改这几个。先分好，才判断表格是干嘛的。
      const dirs = (entries || []).filter(e => e.isdir).map(e => e.path);
      const files = paths.filter(p => !dirs.includes(p));

      // 上面已经有文件夹了，再拖进来一个表格 → 它只能是名单；
      // 上面空着，拖进来的表格就是普通文件，跟别的文件一起改名。
      const sheet = files.find(q => /\.(xlsx|xls|csv)$/i.test(q));
      const hasFolder = !!($('#rn-folder') && $('#rn-folder').value.trim());
      // 松手的位置决定它是什么：丢在「按表格改名」那一行 = 名单，
      // 丢在别处 = 一个待改名的普通文件。老外壳不给坐标，就按老规矩
      // （上面已经有文件夹时默认当名单）兜底。
      const at = dropPoint(item);
      const onSheetRow = at ? inBox($('#rn-xls'), at, 6) : false;
      if ($('#rn-xls')) $('#rn-xls').classList.remove('drop-here');
      if (at && onSheetRow && !sheet) {
        log('这一行只收表格（.xlsx / .xls / .csv）——其它文件丢到别处才是改名', 'l-err');
        return;
      }
      if (sheet && !dirs.length && (onSheetRow || (at ? false : hasFolder))) {
        if (rnXls) rnXls.value = sheet;
        readCells();
        const rest = files.filter(p => p !== sheet);
        if (rest.length) {
          const ta = $('#rn-files');
          if (ta) {
            const have = ta.value.split('\n').map(x => x.trim()).filter(Boolean);
            rest.forEach(p => { if (!have.includes(p)) have.push(p); });
            ta.value = have.join('\n');
            ta.dispatchEvent(new Event('change', { bubbles: true }));
          }
        }
        log(`表格当名单用了：${sheet.split(/[\\/]/).pop()}`, 'l-ok');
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
      const selfBox = $('#rn-self');
      // 一个文件夹 → 改里面的文件（单个文件夹名你自己手动改更快）
      // 好几个文件夹 → 改这些文件夹自己的名字
      if (selfBox && dirs.length && !files.length && !rnSelfTouched) selfBox.checked = dirs.length > 1;
      if (selfBox && selfBox.checked && dirs.length) {
        const ta = $('#rn-files');
        if (ta) {
          const have = ta.value.split('\n').map(x => x.trim()).filter(Boolean);
          dirs.forEach(p => { if (!have.includes(p)) have.push(p); });
          ta.value = have.join('\n');
          ta.dispatchEvent(new Event('change', { bubbles: true }));
        }
        if (files.length) log(`文件夹 ${dirs.length} 个都加进去了；要改里面的文件，先把「改文件夹名」取消勾选`, 'l-ok');
        else log(`拖进来 ${dirs.length} 个文件夹，改的是文件夹自己的名字`, 'l-ok');
        return;
      }
      if (files.length) {
        const ta = $('#rn-files');
        if (ta) {
          const have = ta.value.split('\n').map(x => x.trim()).filter(Boolean);
          files.forEach(p => { if (!have.includes(p)) have.push(p); });
          ta.value = have.join('\n');
          ta.dispatchEvent(new Event('change', { bubbles: true }));
        }
        if ($('#rn-folder')) $('#rn-folder').value = '';
        log(`拖进来 ${files.length} 个文件，下面逐条改`);
        invalidate();
      } else if (dirs.length) {
        rnDirs = dirs.slice();
        if ($('#rn-folder')) {
          $('#rn-folder').value = dirs[0];
          $('#rn-folder').dispatchEvent(new Event('input', { bubbles: true }));
          $('#rn-folder').dispatchEvent(new Event('change', { bubbles: true }));
        }
        if ($('#rn-files')) $('#rn-files').value = '';
        rnDirHint();
        invalidate();           // 拖进来就立刻扫一遍，别让预览空着等
        if (dirs.length > 1) log(`拖进来 ${dirs.length} 个文件夹，序号从第一个文件夹接着往下排`, 'l-ok');
      }
    } else if (page === 'convert') {
      // 音乐 / 视频、图片、纯文本、文档都在这一页。
      // 停在「统一转换」时就老老实实收在这一格，不再自作主张换标签
      // （以前拖文档进来被切到音视频那一格，看着就像没拖进去）。
      const kindsAll = paths.map(p => kindOf(p));
      const isAV = kindsAll.every(k => k === 'aud' || k === 'vid');
      const putAny = (list) => {
        let added = 0;
        list.forEach(p => { if (!anyPaths.includes(p)) { anyPaths.push(p); added++; } });
        renderAny();
        return added;
      };
      if (g_ctab === 'any') {
        const can = [], cant = [];
        paths.forEach(p => { (anyKindOf(p) ? can : cant).push(p); });
        const added = putAny(can);
        if (added) log(`加进来 ${added} 个，下面挑要转成的格式`, 'l-ok');
        if (cant.length) {
          const nm = cant.slice(0, 3).map(p => p.split(/[\\/]/).pop()).join('、');
          log(`${nm}${cant.length > 3 ? ' 等' : ''}统一转换这边处理不了（换格式的音乐、视频去「音乐 / 视频」那格；压缩包去解压），没放进来`, 'l-err');
        }
      } else if (kindsAll.every(k => k === 'img')) {
        g_ctab = 'img';
        switchSub('#p-convert', 'img', 'cv-img');
        paths.forEach(p => { if (!imPaths.includes(p)) imPaths.push(p); });
        renderImg();
      } else if (kindsAll.every(k => k === 'text')) {
        g_ctab = 'text';
        switchSub('#p-convert', 'text', 'cv-text');
        paths.forEach(p => { if (!txPaths.includes(p)) txPaths.push(p); });
        txProbe();
      } else if (isAV) {
        g_ctab = 'audio';
        switchSub('#p-convert', 'audio', 'cv-audio');
        paths.forEach(p => { if (!cvPaths.includes(p)) cvPaths.push(p); });
        renderCv();
      } else {
        // 文档类：直接进统一转换，顺手把这一格切过来
        g_ctab = 'any';
        switchSub('#p-convert', 'any', 'cv-any');
        const can = paths.filter(p => anyKindOf(p));
        const added = putAny(can);
        const cant = paths.filter(p => !anyKindOf(p));
        if (added) log(`加进来 ${added} 个 → 「统一转换」，下面挑要转成的格式`, 'l-ok');
        if (cant.length) log(`有 ${cant.length} 个认不出能转成什么，没放进来`, 'l-err');
      }
    } else if (page === 'ocr') {
      ocAdd(paths);
      log(`加进来 ${paths.length} 个，点「开始识别」就行`, 'l-ok');
    } else if (page === 'merge') {
      let skipped = 0;
      paths.forEach(p => {
        if (!KIND_BY_EXT[extOf(p)]) { skipped++; return; }
        if (mfiles.some(f => f.path === p)) return;
        mfiles.push({ path: p, size: 0 });
      });
      if (skipped) log(`合并不了 PPT（${skipped} 个没放进来），PPT 用「格式转换 → 文档转 PDF」`, 'l-err');
      renderMerge();
    } else if (page === 'mkdir') {
      // 表格 → 当名单读；文件夹 → 当"建在哪"
      const xls = paths.find(p => /\.(xlsx|xls|csv)$/i.test(p));
      if (xls) {
        if ($('#mk-xls')) $('#mk-xls').value = xls;
        loadXlsNames(xls);
      } else if ($('#mk-parent')) {
        $('#mk-parent').value = entries[0].path;
      }
    } else if (page === 'compare') {
      // 拖进来两个：先来的进左（原稿），后来的进右（改后的）
      const a = $('#cp-a'), b = $('#cp-b');
      const files = paths.slice(0, 2);
      if (a && !a.value.trim() && files[0]) {
        a.value = files[0];
        a.dispatchEvent(new Event('input', { bubbles: true }));
      }
      if (b && !b.value.trim()) {
        const used = a ? a.value.trim() : '';
        const rest = files.filter(q => q !== used);
        if (rest[0]) {
          b.value = rest[0];
          b.dispatchEvent(new Event('input', { bubbles: true }));
        }
      }
    } else if (page === 'scan') {
      resetScan();      // 换了目标文件夹，旧结果别赖着
      if ($('#scan-path')) $('#scan-path').value = entries[0].path;
    } else if (page === 'topdf') {
      paths.forEach(p => { if (!tpPaths.includes(p)) tpPaths.push(p); });
      renderTp();
    } else if (page === 'split') {
      const one = paths[0] || '';
      const low = one.toLowerCase();
      const docs = paths.filter(q => /\.docx$/i.test(q));
      if (docs.length) {
        // 拖进来几个就拆几个，以前只认第一个，第二份等于白拖。
        if ($('#ws-file')) $('#ws-file').value = docs.join('\n');
        const t = $('[data-stab="word"]'); if (t) t.click();
        log(`拖进来 ${docs.length} 个 Word，切到「Word」页`, 'l-ok');
      } else if (/\.xlsx?$|\.xlsm$/.test(low)) {
        if ($('#xs-file')) $('#xs-file').value = one;
        const t = $('[data-stab="excel"]'); if (t) t.click();
        log('拖进来 1 个 Excel，切到「Excel」页', 'l-ok');
      } else if ($('#sp-file')) {
        $('#sp-file').value = one;
        const t = $('[data-stab="pdf"]'); if (t) t.click();
      }
    } else if (page === 'fill') {
      // 回填子页：一次只进一个文档
      const bfBox = $('#s-backfill');
      if (bfBox && bfBox.classList.contains('is-on')) {
        const bf = $('#bf-file');
        if (bf) {
          bf.value = paths[0];
          bf.dispatchEvent(new Event('input', { bubbles: true }));
        }
        if (paths.length > 1) log('回填一次只处理一个文档，其余未放入', 'l-err');
        return;
      }
      // 源文件空着就放源文件，已经有源文件就往模板里放
      const src = $('#fl-file'), tpl = $('#fl-into');
      let full = 0;
      paths.forEach(p => {
        // 哪个空就填哪个：源文件有了就填模板，模板有了就回头填源文件
        if (src && !src.value.trim()) src.value = p;
        else if (tpl && !tpl.value.trim()) tpl.value = p;
        else full++;
      });
      [src, tpl].forEach(el => {
        if (el) { el.dispatchEvent(new Event('input', { bubbles: true })); xSync(el.id); }
      });
      if (full) log('两个框都满了，要换哪个先点它右边的 ×', 'l-err');
      else log('已填入：' + ['源文件', '模板'].filter((_, i) => [src, tpl][i] && [src, tpl][i].value.trim()).join(' + '), 'l-ok');
    } else if (page === 'delete') {
      // 文档进下块（一次一个）；文件夹和其它文件进右上角中转站，确认后进回收站
      const DOC_RE = /\.(docx|xlsx|xls|csv)$/i;
      const dirs = (entries || []).filter(e => e.isdir).map(e => e.path);
      const docs = paths.filter(p => DOC_RE.test(p));
      const others = paths.filter(p => !DOC_RE.test(p));
      const at = dropPoint(item);
      let toDoc = null;
      if (at) {
        const docCard = $('#dl-file') ? $('#dl-file').closest('.card') : null;
        if (docCard && inBox(docCard, at, 12)) toDoc = true;
      }
      if (toDoc === null) {
        toDoc = docs.length > 0 && dirs.length === 0 && others.length === 0;
      }
      if (toDoc) {
        const one = docs[0] || paths[0];
        if ($('#dl-file')) {
          $('#dl-file').value = one;
          $('#dl-file').dispatchEvent(new Event('change', { bubbles: true }));
        }
        if (docs.length > 1) log(`文档一次只处理一个，已取 ${one.split(/[\\/]/).pop()}，其余 ${docs.length - 1} 个未放入`, 'l-err');
      } else {
        [...dirs, ...others].forEach(p => {
          if (!trashBag.some(x => x.path === p)) trashBag.push({ path: p, isdir: dirs.includes(p) });
        });
        refreshTrashPreview();
        log('已放入中转站，确认后再删', 'l-ok');
      }
    } else {
      // 没有再静默吞掉：说清楚这页接不住，别让人以为程序没反应
      log(`「${(META[page] || ['这一页', ''])[0]}」收不了拖进来的文件`, 'l-err');
    }
  }

  let _lastDropSig = '', _lastDropAt = 0;
  // 把外壳报上来的落点换算成页面坐标。外壳给的是客户区物理像素 + 当时的缩放比，
  // 网页这边要的是 CSS 像素，直接除一下就是。
  function dropPoint(item) {
    if (!item || typeof item.px !== 'number' || typeof item.py !== 'number') return null;
    const dpr = item.dpr || window.devicePixelRatio || 1;
    return { x: item.px / dpr, y: item.py / dpr };
  }

  // 点在不在这个控件上（四周放宽几像素，贴着边松手也算）
  function inBox(el, pt, pad) {
    if (!el || !pt) return false;
    const r = el.getBoundingClientRect();
    const m = pad == null ? 6 : pad;
    return pt.x >= r.left - m && pt.x <= r.right + m
        && pt.y >= r.top - m && pt.y <= r.bottom + m;
  }

  // 拖到「按表格改名」那一行上方时点亮它，让人知道松手会发生什么
  function markSheetRow(pt) {
    const box = $('#rn-xls');
    if (!box) return;
    const on = inBox(box, pt, 4);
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
    const on = trashTargetHit(pt);
    const drawer = $('#drawer-trash'), btn = $('#btn-trash');
    if (drawer) drawer.classList.toggle('is-drop', on);
    if (btn) btn.classList.toggle('is-drop', on);
  }
  /* 文件一进窗口，回收站图标就红边呼吸，告诉人"这里能拖"，
     不用先点开抽屉才发现能拖。离开窗口或松手就收回。 */
  let dragDepth = 0;
  function dragHasFiles(e) {
    const t = e && e.dataTransfer;
    if (!t || !t.types) return false;
    return Array.prototype.indexOf.call(t.types, 'Files') >= 0;
  }
  function hintTrash(on) {
    const btn = $('#btn-trash');
    if (btn) btn.classList.toggle('is-hint', !!on);
  }
  document.addEventListener('dragenter', (e) => {
    if (!dragHasFiles(e)) return;
    dragDepth++;
    hintTrash(true);
  }, true);
  document.addEventListener('dragover', (e) => {
    if (!dragHasFiles(e)) return;
    hintTrash(true);
  }, true);
  document.addEventListener('dragleave', (e) => {
    if (!dragHasFiles(e)) return;
    dragDepth = Math.max(0, dragDepth - 1);
    if (!dragDepth) hintTrash(false);
  }, true);
  window.addEventListener('drop', () => { dragDepth = 0; hintTrash(false); }, true);
  window.addEventListener('dragend', () => { dragDepth = 0; hintTrash(false); }, true);

  function clearTrashDrop() {
    const drawer = $('#drawer-trash'), btn = $('#btn-trash');
    if (drawer) drawer.classList.remove('is-drop');
    if (btn) btn.classList.remove('is-drop');
  }

  function handleDrop(item) {
    let entries = item.entries || (item.paths || []).map(p => ({ path: p, isdir: false }));
    entries = entries.filter(e => isRealPath(e.path));
    if (!entries.length) {
      log('拖进来的不是文件，没认出来（试试从资源管理器里拖文件）', 'l-err');
      return;
    }
    // 外壳会同时走 WebMessage 即时推送和 drop.txt 轮询两条通道，
    // 同一批文件可能在几秒内各到一次，这里按路径签名短期去重，避免重复填充。
    const sig = entries.map(e => e.path).sort().join('|');
    const nowMs = Date.now();
    if (sig === _lastDropSig && nowMs - _lastDropAt < 3000) return;
    _lastDropSig = sig;
    _lastDropAt = nowMs;
    // 松手在「回收」按钮或抽屉内：全部进中转站，不走页面分流
    const pt0 = dropPoint(item);
    if (pt0 && trashTargetHit(pt0)) {
      entries.forEach(e => {
        if (!trashBag.some(x => x.path === e.path)) trashBag.push({ path: e.path, isdir: !!e.isdir });
      });
      refreshTrashPreview();
      log('已放入中转站，确认后再删', 'l-ok');
      return;
    }
    // 按菜单栏来：你停在哪一页，拖进去就进哪一页。
    // 只有 .fvault 例外（那是自家柜子，拖进来就是要解密，直接跳到保险柜）。
    // 以前是按扩展名乱跳，拖个 Excel 想压缩却飞去了「合并成一份」。
    // 容器页（批量处理 / 压缩解压）按里面当前选中的那一格来
    let here = g_page;
    if (here === 'batch') here = g_sub || 'merge';
    if (here === 'arc') here = 'unzip';       // 解压页自己会按包/普通文件分流
    // 格式转换页有两个标签：停在「文档转 PDF」就把 Office 文件留给它，
    // 不能按「音频/视频」那套白名单把 docx 当外人挡回去（以前就是这么丢的）
    if (here === 'convert') {
      const onTab = document.querySelector('#p-convert .seg-btn.is-on');
      if (onTab && onTab.dataset.ctab === 'topdf') here = 'topdf';
    }
    // 这几页本来就吃文件夹：图片分组、装订检测、扫描、批量改名
    const CUR_OK = ['merge', 'vault', 'unzip', 'rename', 'convert', 'topdf', 'ocr',
                    'split', 'fill', 'mkdir', 'scan', 'compare', 'delete',
                    'imggroup', 'bind'];
    const page = forcedPage(entries) ||
                 (CUR_OK.indexOf(here) >= 0 ? here : pageForDrop(entries));
    if (!page) {
      const bad = entries.slice(0, 3).map(e => e.path.split(/[\\/]/).pop()).join('、');
      log(`这几个类型还没有对应功能：${bad}${entries.length > 3 ? ' …' : ''}`, 'l-err');
      return;
    }
    // 子页不属于独立菜单，不能拿它去 go()，否则整页会切空
    const SUB_OF = { merge: 'batch', rename: 'batch', mkdir: 'batch', delete: 'batch', unzip: 'arc', topdf: 'convert' };
    if (SUB_OF[page]) {
      if (g_page !== SUB_OF[page]) go(SUB_OF[page]);
      if (SUB_OF[page] === 'batch') { g_sub = page; switchSub('#p-batch', page, 'p-' + page); }
      if (page === 'topdf') {
        const tb = document.querySelector('#p-convert .seg-btn[data-ctab="topdf"]');
        if (tb && !tb.classList.contains('is-on')) tb.click();
      }
    } else if (page !== g_page) {
      go(page);
    }
    fillDrop(page, entries, item);
    const KIND_CN = { doc: '文档', text: '文本', img: '图片', arc: '压缩包', aud: '音乐', vid: '视频', vault: '柜子' };
    const seen = entries.slice(0, 4).map(e => {
      const nm = e.path.split(/[\\/]/).pop();
      const k = (e.isdir || !hasExt(e.path)) ? '文件夹' : (KIND_CN[kindOf(e.path)] || '不认识');
      return `${nm}(${k})`;
    }).join('、');
    log(`拖进来 ${entries.length} 项：${seen}${entries.length > 4 ? ' …' : ''} → 「${(META[page] || ['', ''])[0]}」`, 'l-ok');
  }

  async function pollDrop() {
    try {
      const j = await api('/api/drop/poll');
      // 首帧先把基线对齐到后端当前序号：重载 / 切语言后不把历史拖入再放一遍
      if (!dropBaseline) { dropSeq = j.seq || 0; dropBaseline = true; return; }
      (j.items || []).forEach(it => {
        if (it.seq > dropSeq) { dropSeq = it.seq; handleDrop(it); }
      });
    } catch { /* 服务还没起来，下次再说 */ }
  }
  pollDrop();
  setInterval(pollDrop, 1500);

  /* ---------- 窗口本体推来的文件（真路径） ----------
     拖进窗口时，Windows 把路径交给窗口（C 那层），窗口再推给这里。
     网页自己是拿不到磁盘路径的，这是唯一能拿到真路径的办法。 */
  if (window.chrome && window.chrome.webview
      && typeof window.chrome.webview.addEventListener === 'function') {
    window.chrome.webview.addEventListener('message', (e) => {
      let d = e && e.data;
      if (typeof d === 'string') { try { d = JSON.parse(d); } catch { return; } }
      if (!d) return;
      if (d.type === 'ask-quit') { showQuit(true); return; }
      if (d.type === 'drag-enter') { showVeil(true); return; }
      if (d.type === 'drag-over') { const pt = dropPoint(d); markSheetRow(pt); markTrash(pt); return; }
      if (d.type === 'drag-leave') {
        showVeil(false);
        const b = $('#rn-xls');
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
  const hasHost = !!(window.chrome && window.chrome.webview
    && typeof window.chrome.webview.postMessage === 'function');
  function showQuit(on) {
    const m = $('#quit-mask');
    if (!m) return;
    m.classList.toggle('is-on', !!on);
    if (on) { const b = $('#quit-ok'); if (b) b.focus(); }
  }
  function hostSay(cmd) {
    try { window.chrome.webview.postMessage(cmd); } catch (e) {}
  }
  on('#quit-x', 'click', () => showQuit(false));
  on('#quit-tray', 'click', () => { showQuit(false); hostSay('tray'); });
  // 页面一就绪就把当前设置推给窗口本体，免得改过勾选后重启又用默认
  on('#quit-ok', 'click', () => { showQuit(false); hostSay('quit'); });
  if (hasHost) {
    hostSay('ready');                  // 告诉窗口本体：页面在了，叉可以交给我
    hostSay(ST.bubble === false ? 'bubble:0' : 'bubble:1');
    // 系统标题条去掉了，拖窗口靠两片空地：
    //   ① 左上角 FileToolbox 那块牌子  ② 右边标题行、回收站和后台按钮上方那条空白
    const noDrag = 'button, a, input, select, textarea, label, .ver-btn, .iconbtn, .pill';
    function asGrip(el, skipClosest) {
      if (!el) return;
      el.style.cursor = 'default';
      el.addEventListener('mousedown', (e) => {
        if (e.button !== 0) return;
        if (e.target && e.target.closest(skipClosest)) return;
        // 别把正文里的选中拖拽、链接拖拽给吃了
        if (window.getSelection && String(window.getSelection())) return;
        e.preventDefault();
        hostSay('drag');
      });
    }
    document.body.classList.add('has-host');   // 顶上那条拖动提示只在窗口本体里露脸
    asGrip($('#grip-bar'), '.no-drag');
    // 绿条右头那三个点
    on('#win-min', 'click', () => hostSay('tray'));
    on('#win-max', 'click', () => hostSay('max'));
    on('#win-close', 'click', () => showQuit(true));
    asGrip(document.querySelector('.rail .brand'), '.ver-btn');
    asGrip(document.querySelector('.top'), noDrag);
    asGrip(document.querySelector('.rail'), '.nav-item, button, a, input, .ver-btn, .rm-ver');

    // 四边抓取区：按在边上就让系统去缩放（网页铺满了客户区，系统自己收不到）
    document.querySelectorAll('#rz i').forEach((el) => {
      el.addEventListener('mousedown', (e) => {
        if (e.button !== 0) return;
        const c = el.className.replace('rz-', '');
        e.preventDefault();
        hostSay('rz:' + (c === 't' ? 't' : c === 'b' ? 'b' : c === 'l' ? 'l' : c === 'r' ? 'r'
                     : c === 'tl' ? 'tl' : c === 'tr' ? 'tr' : c === 'bl' ? 'bl' : 'br'));
      });
    });
  }

  /* 底部记录条跟上面的卡片对齐：卡片那边被滚动条挤掉多少，这边就补多少 */
  function dockAlign() {
    const d = $('#dock');
    const sc = $('.scroll');
    if (!d || !sc) return;
    const sb = sc.offsetWidth - sc.clientWidth;
    d.style.marginRight = (30 + (sb > 0 ? sb : 0)) + 'px';
  }
  window.addEventListener('resize', dockAlign);
  setTimeout(dockAlign, 600);

  /* ---------- 右上角：后台抽屉 ---------- */
  const drawer = $('#drawer-console');
  const dmask = $('#drawer-mask');

  function openDrawer(on) {
    if (!drawer) return;
    drawer.classList.toggle('is-open', on);
    if (dmask) dmask.classList.toggle('is-on', on);
    drawer.setAttribute('aria-hidden', on ? 'false' : 'true');
    if (on) {
      if ($('#con-out')) $('#con-out').scrollTop = $('#con-out').scrollHeight;
      // 打开就把光标放进命令框，不用再点一下
      setTimeout(() => { const c = $('#con-cmd'); if (c) c.focus(); }, 90);
    }
  }
  on('#btn-console', 'click', () => openDrawer(true));
  on('#con-close', 'click', () => openDrawer(false));
  on('#drawer-mask', 'click', () => { openDrawer(false); openTrash(false); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { openDrawer(false); openTrash(false); }
  });

  /* ---------- 拖着文件进窗口：整窗亮一下 ---------- */
  const veil = $('#drop-veil');
  let veilTimer = 0;
  function showVeil(on) {
    if (!veil) return;
    clearTimeout(veilTimer);
    if (on) {
      veil.classList.add('is-on');
    } else {
      // 拖到窗口边上会抖动一下，晚一点收，别闪
      veilTimer = setTimeout(() => veil.classList.remove('is-on'), 60);
    }
  }


  /* ---------- 格式转换 ---------- */
  const cvList = $('#cv-list');
  const cvEmpty = $('#cv-empty');
  const cvCount = $('#cv-count');
  const cvKind = $('#cv-kind');
  let cvPaths = [];

  const AUDIO_RE = /\.(flac|wav|mp3|ogg|oga|aiff?|aifc|au|w64|caf|voc)$/i;
  const VIDEO_RE = /\.(mp4|mkv|mov|avi|wmv|flv|webm|m4v|ts|rmvb)$/i;
  const CV_VIDEO_TO = ['mp4', 'mkv', 'avi', 'mov', 'flv', 'wmv', 'ts', 'gif'];
  const CV_NOTE = { mp4: '哪都能播，压得最狠', mkv: '只换壳，原画质不重编码',
                    avi: '老设备、老播放器都认', mov: '苹果和剪辑软件用', flv: '老网站、老播放器',
                    wmv: 'Windows 老播放器', ts: '电视和剪辑中转', gif: '无声动图，发聊天用',
                    m4a: '只留声音，苹果爱用', mp3: '最通用，手机车机都认', flac: '无损，体积大',
                    wav: '不压缩，做后期用', ogg: '小，部分老设备不认', aiff: '苹果那套' };

  let cvInfo = { count: 0, bytes: 0, seconds: 0, w: 0, h: 0 };
  let cvSeq = 0;

  /* 视频的「转完大概多大」：按分辨率给基础码率，质量条再乘系数。
     不重编码的 MKV 直接按原大小报，说了算。 */
  function cvEstimate() {
    const to = (($('#cv-to') || {}).value || 'mp3').toLowerCase();
    const q = Number((($('#cv-q') || {}).value) || 75);
    const nVid = cvPaths.filter(p => VIDEO_RE.test(p)).length;
    if (!cvPaths.length) return ST.out
      ? trText('转好的放进') + ' ' + ST.out
      : trText('转好的放在原文件旁边，不动原文件');
    if (!nVid) return '音频换格式，几乎无损，体积跟原来差不多';
    if (!cvInfo.seconds) return '正在读时长…';
    const secs = cvInfo.seconds;
    const bytes = cvInfo.bytes || 0;
    const h = cvInfo.h || 0;
    const base = h >= 2000 ? 16e6 : h >= 1300 ? 8e6 : h >= 900 ? 4e6 : h >= 600 ? 2.2e6 : 1.2e6;
    const k = Math.pow(q / 75, 1.4);          // 75 是默认档
    let est, why;
    if (to === 'mkv') {
      est = bytes * 1.01;
      why = '只换壳，不重编码，一秒一个';
    } else if (to === 'gif') {
      const perSec = q >= 85 ? 420e3 : q >= 60 ? 250e3 : 150e3;
      est = perSec * secs;
      why = 'GIF 动图 · 12 帧';
    } else if (to === 'wmv') {
      est = (Math.max(2, Math.round(q / 12)) * 1e6 + 192e3) * secs / 8;
      why = `WMV · 质量 ${q}`;
    } else if (to === 'avi') {
      est = (base * 1.15 * k + 192e3) * secs / 8;
      why = `AVI · 质量 ${q}`;
    } else if (to === 'flv') {
      est = (base * 0.9 * k + 128e3) * secs / 8;
      why = `FLV · 质量 ${q}`;
    } else if (to === 'ts') {
      est = (base * k + 192e3) * secs / 8 * 1.05;
      why = `TS · 质量 ${q}`;
    } else if (to === 'mp4' || to === 'mov') {
      est = (base * k + 192e3) * secs / 8;
      why = `H.264 · 质量 ${q}`;
    } else if (to === 'mp3' || to === 'm4a') {
      est = 192e3 * secs / 8;
      why = '只留声音，192 kbps';
    } else {
      return '抽出音轨，只留声音，体积很小';
    }
    est = Math.max(64 * 1024, est);
    const mm = Math.floor(secs / 60), ss = Math.round(secs % 60);
    const dur = mm ? `${mm} 分 ${ss} 秒` : `${ss} 秒`;
    const up = bytes && est > bytes * 1.05 ? '↑ 比原视频大，' : '';
    return `${size(bytes)} → 约 ${size(est)} · ${up}${why} · ${dur}`;
  }

  /* 拖进来的是视频就自动切到 MP4，是音频就别停在视频格式上 */
  function syncCvTarget() {
    const sel = $('#cv-to');
    if (!sel || !cvPaths.length) return;
    const hasVid = cvPaths.some(p => VIDEO_RE.test(p));
    if (hasVid && !CV_VIDEO_TO.includes(sel.value)) sel.value = 'mp4';
    if (!hasVid && CV_VIDEO_TO.includes(sel.value)) {
      const o = [...sel.options].find(x => x.value === 'mp3');
      if (o) sel.value = 'mp3';
    }
  }

  function paintCv() {
    const est = $('#cv-est');
    if (est) est.textContent = cvEstimate();
    const qrow = $('#cv-qrow'), q = $('#cv-q'), qv = $('#cv-qv');
    const to = (($('#cv-to') || {}).value || '').toLowerCase();
    const hasVid = cvPaths.some(p => VIDEO_RE.test(p));
    if (qrow) qrow.hidden = !hasVid || !CV_VIDEO_TO.includes(to);
    if (q && qv) qv.textContent = q.value;
    if (q) {
      const off = to === 'mkv';
      q.disabled = off;
      q.style.opacity = off ? .4 : 1;
    }
  }

  let cvSig = '';
  async function cvProbe() {
    const vids = cvPaths.filter(p => VIDEO_RE.test(p));
    const sig = vids.join('|');
    if (sig === cvSig) { paintCv(); return; }   // 只是排序/删除别的东西，不用再问一遍
    cvSig = sig;
    const my = ++cvSeq;
    if (!vids.length) { cvInfo = { count: 0, bytes: 0, seconds: 0, w: 0, h: 0 }; paintCv(); return; }
    try {
      const j = await api('/api/vidsize', { paths: vids });
      if (my !== cvSeq) return;          // 期间又拖了新的，丢掉这次结果
      cvInfo = j || cvInfo;
    } catch { cvInfo = { count: 0, bytes: 0, seconds: 0, w: 0, h: 0 }; }
    paintCv();
  }

  function renderCv() {
    if (!cvList) return;
    if (cvEmpty) cvEmpty.hidden = cvPaths.length > 0;
    if (cvCount) cvCount.textContent = cvPaths.length;
    if (cvKind) {
      const audio = cvPaths.filter(p => AUDIO_RE.test(p)).length;
      const video = cvPaths.filter(p => VIDEO_RE.test(p)).length;
      if (!cvPaths.length) {
        cvKind.hidden = true;                    // 同上，空态那块已经有说明
      } else if (video && !audio) {
        cvKind.hidden = false;
        cvKind.textContent = `视频 ${video} 个`;
        cvKind.className = 'kindtag ok';
      } else if (video) {
        cvKind.hidden = false;
        cvKind.textContent = `音频 ${audio} · 视频 ${video}`;
        cvKind.className = 'kindtag ok';
      } else {
        cvKind.hidden = false;
        cvKind.textContent = `音频 ${audio} 个`;
        cvKind.className = 'kindtag ok';
      }
    }
    cvList.innerHTML = '';
    cvPaths.forEach((path, i) => {
      const li = document.createElement('li');
      const grip = document.createElement('span');
      grip.className = 'grip';
      grip.textContent = '⋮⋮';
      grip.title = '按住拖，换这一条的先后';
      const idx = document.createElement('span');
      idx.className = 'idx'; idx.textContent = i + 1;
      const fn = document.createElement('span');
      fn.className = 'fn'; fn.textContent = path.split(/[\\/]/).pop(); fn.title = path;
      const fmt = document.createElement('span');
      fmt.className = 'fmt';
      const m = path.match(/\.([a-z0-9]+)$/i);
      fmt.textContent = m ? m[1].toUpperCase() : '?';
      const rm = document.createElement('button');
      rm.className = 'rm'; rm.innerHTML = '<svg><use href="#i-x"/></svg>';
      rm.onclick = () => { cvPaths.splice(i, 1); renderCv(); };
      li.append(grip, idx, fn, fmt, rm);
      cvList.appendChild(li);
    });
    syncCvTarget();
    cvNote();
    paintCv();
    cvProbe();
  }

  sortableList(cvList, cvPaths, () => renderCv());

  on('#cv-add', 'click', async () => {
    try {
      const j = await dirPick({ mode: 'files', ext: 'flac,wav,mp3,ogg,aiff,aif,mp4,mkv,mov,avi,wmv' });
      (j.paths || []).forEach(p => { if (!cvPaths.includes(p)) cvPaths.push(p); });
      renderCv();
    } catch (e) { log(e.message, 'l-err'); }
  });
  on('#cv-clear', 'click', () => { cvPaths = []; renderCv(); });

  on('#cv-go', 'click', async () => {
    if (!cvPaths.length) return log('先把歌拖进来，或者点「添加文件」', 'l-err');
    const to = ($('#cv-to') || {}).value || 'mp3';
    const out = ST.out || '';   // 放哪儿跟设置走，没设就放原文件旁边
    const quality = Number((($('#cv-q') || {}).value) || 75);
    btnBusy('#cv-go', true, '正在转…');
    try {
      const j = await api('/api/convert', { files: cvPaths, to, out, quality });
      (j.rows || []).forEach(r => {
        const pct = r.old ? Math.round(r.new / r.old * 100) : 0;
        log(`转好 ${r.dst.split(/[\\/]/).pop()}　${size(r.old)} → ${size(r.new)}（${pct}%）`, 'l-ok');
      });
      (j.failed || []).forEach(f => log(`${f[0]}：${f[1]}`, 'l-err'));
      const rows = j.rows || [], bad = j.failed || [];
      if (rows.length) {
        log(`一共转了 ${rows.length} 个`, 'l-ok');
        // 成功就一句话：转好几个、多大；位置交给抽屉右边那个按钮
        const total = rows.reduce((a, r) => a + (r.new || 0), 0);
        const openAt = rows[0].dst || ST.out || '';
        toast(`转好 ${rows.length} 个（${size(total)}）`, openAt ? { open: openAt } : undefined);
      }
      if (bad.length) {
        finishBox('格式转换 · 有没转成的', `${bad.length} 个没转成`, bad.map(f => `${f[0]}：${f[1]}`).join('\n'));
      } else if (!rows.length) {
        finishBox('格式转换 没做成', '一个都没转成', '');
      }
    } catch (e) {
      log(e.message, 'l-err');
      finishBox('格式转换 没做成', e.message, '');
    } finally {
      btnBusy('#cv-go', false, '开始转');
    }
  });

  renderCv();

  /* 格式代号在下拉里，长说明挪到旁边小字：框只有"MP3"那么宽，箭头自然贴字 */
  function cvNote() {
    const sel = $('#cv-to'), n = $('#cv-note');
    if (!sel || !n) return;
    n.textContent = CV_NOTE[sel.value] || '';
  }
  cvNote();
  if ($('#cv-to')) $('#cv-to').addEventListener('change', () => { cvNote(); paintCv(); });
  if ($('#cv-q')) $('#cv-q').addEventListener('input', paintCv);

  /* 音频格式按这台机器的内核来摆：写不出来的直接摘掉，免得点了才报错 */
  (async () => {
    try {
      const j = await api('/api/caps');
      const can = (j.audio || []);
      const vcan = (j.video || []);
      const sel = $('#cv-to');
      if (!sel) return;
      [...sel.options].forEach(o => {
        // ffmpeg 也能转音频，两边任意一个认这个格式就留着
        if (vcan.indexOf(o.value) < 0 && can.indexOf(o.value) < 0) o.remove();
      });
      cvNote();
    } catch { /* 老版本服务没有这个接口，就按默认摆 */ }
  })();

  /* 打包格式按这台机器装了什么来摆：没装的直接灰掉，不给点了才报错 */
  (() => {
    const box = $('#zip-fmt'), hint = $('#zip-hint'), rf = $('#zip-refresh');
    if (!box) return;
    const btns = [...box.querySelectorAll('[data-fmt]')];
    btns.forEach(b => b.addEventListener('click', () => {
      if (b.disabled) return;
      btns.forEach(o => o.classList.toggle('is-on', o === b));
    }));
    // 每次进这一页都重新问一遍，别拿开机时的旧结论糊弄人
    async function loadZipCaps(refresh) {
      try {
        const j = await api('/api/caps', refresh ? { refresh: 1 } : undefined);
        const pack = j.pack || { zip: '内置' };
        const lack = [];
        btns.forEach(b => {
          const fmt = b.dataset.fmt;
          const by = pack[fmt] || '';
          b.disabled = !by;
          if (!by) {
            b.title = fmt === '7z'
              ? '没找到 7-Zip 或 Bandizip 的命令行工具'
              : 'rar 只有 WinRAR 能打，Bandizip 只能解不能打';
            lack.push(fmt);
            if (b.classList.contains('is-on')) {
              b.classList.remove('is-on');
              const z = btns.find(o => o.dataset.fmt === 'zip');
              if (z) z.classList.add('is-on');
            }
          } else {
            b.title = fmt === 'zip' ? '内置，不依赖任何软件' : '由 ' + by + ' 打包';
          }
        });
        if (hint) {
          const say = [];
          if (!pack['7z']) say.push('7z 要 7-Zip 或 Bandizip 的命令行工具（bz.exe），本机没找到');
          else say.push('7z 由 ' + pack['7z'] + ' 打');
          if (!pack['rar']) say.push('rar 只有 WinRAR 能打，Bandizip 只能解不能打');
          else say.push('rar 由 ' + pack['rar'] + ' 打');
          hint.textContent = say.join('；') + '。';
        }
      } catch (e) {
        // 探测失败时绝不能把 rar / 7z 全放开：放开了用户一点就是一句报错。
        // 这时只留 zip，它是内置的，不依赖任何外部软件。
        btns.forEach(b => {
          if (b.dataset.fmt === 'zip') return;
          b.disabled = true;
          b.title = '没探测到对应的压缩软件，这次只提供 zip';
          if (b.classList.contains('is-on')) {
            b.classList.remove('is-on');
            const z = btns.find(o => o.dataset.fmt === 'zip');
            if (z) z.classList.add('is-on');
          }
        });
        if (hint) hint.textContent =
          '没探测到这台机器装了什么压缩软件，这次只提供 zip（内置，不依赖任何软件）。';
      }
    }
    if (rf) rf.addEventListener('click', async () => {
      rf.disabled = true;
      const old = rf.textContent;
      rf.textContent = '正在检测…';
      await loadZipCaps(true);
      rf.disabled = false;
      rf.textContent = old;
    });
    document.querySelectorAll('[data-page="arc"]').forEach(b =>
      b.addEventListener('click', () => loadZipCaps(false)));
    loadZipCaps(false);
  })();

  /* ---------- 拦住拖进来的文件 ---------- */
  // 以前要看 dataTransfer.types 里有没有 "Files" 才拦，有些来源那一项是空的，
  // 拦不住，浏览器就直接把这文件当网址打开了（就是"拖进来弹浏览器"）。
  // 现在一律拦死：不让它导航，也不让它弹任何东西。
  // 只拦「从资源管理器拖进来的文件」，列表内部拖动排序（纯文本）要放行，
  // 以前一律 preventDefault，把排序也一起拦死了。
  const killDrag = (e) => {
    const dt = e.dataTransfer;
    const types = dt && dt.types ? Array.from(dt.types) : [];
    if (!types.includes('Files')) return true;   // 内部排序，别管
    e.preventDefault();
    return false;
  };

  ['dragenter', 'dragover', 'dragleave', 'drop'].forEach((ev) => {
    window.addEventListener(ev, killDrag, true);
    document.addEventListener(ev, killDrag, true);
    document.body.addEventListener(ev, killDrag, false);
  });

  window.addEventListener('drop', (e) => {
    // 列表内部排序的落点不做提示
    if (e.target && e.target.closest && e.target.closest('.preview')) return;
    e.preventDefault();
    const n = e.dataTransfer && e.dataTransfer.files ? e.dataTransfer.files.length : 0;
    log(n
      ? (IN_BROWSER
        ? `拖进来 ${n} 个：浏览器读不到磁盘路径。点「添加文件」，或者拖到「FileToolbox 投递口」小窗`
        : `拖进来 ${n} 个：这一层读不到磁盘路径。点「添加文件」，或者把文件拖到桌面上的 exe 图标上`)
      : (IN_BROWSER
        ? '这里不支持把东西拖进来，用按钮选，或者拖到「FileToolbox 投递口」小窗'
        : '这里不支持把东西拖进来，用按钮选，或者拖到 exe 图标上'), 'l-err');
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
    try { el.name = 'nh' + Math.random().toString(36).slice(2, 10); } catch (e) { }
    if (!el.readOnly) {
      el.readOnly = true;
      const unlock = () => {
        el.readOnly = false;
        try { el.name = 'nh' + Math.random().toString(36).slice(2, 10); } catch (e) { }
      };
      el.addEventListener('focus', unlock);
      el.addEventListener('pointerdown', unlock, true);
      el.addEventListener('blur', () => { el.readOnly = true; });
    }
    return el;
  }
  const PW_SEL = '#zip-pw,#v-pw,#vo-pw,#vo-rec,#uz-pw,.pw';
  $$(PW_SEL).forEach(noHist);
  window.__noHist = noHist;

  /* ---------- 解压前先看包里有什么 ---------- */
  let peekPath = '', peekItems = [], peekSel = new Set(), peekOpen = false;
  // 预览时验证通过的密码只留在内存里，按包路径缓存，供紧接着的勾选解压复用；
  // 解压成功立即删除，不落盘、不跨进程。
  const peekPwCache = {};

  function peekRender() {
    const box = $('#uz-pop-list');
    if (!box) return;
    const q = (($('#uz-q') || {}).value || '').trim().toLowerCase();
    const rows = peekItems.filter(it => !q || it.name.toLowerCase().includes(q));
    box.textContent = '';
    const cap = 600;
    rows.slice(0, cap).forEach(it => {
      const d = document.createElement('label');
      d.className = 'peek-row' + (it.isdir ? ' is-dir' : '') + (peekSel.has(it.name) ? ' is-sel' : '');
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = peekSel.has(it.name);
      cb.addEventListener('change', () => {
        if (cb.checked) peekSel.add(it.name); else peekSel.delete(it.name);
        d.classList.toggle('is-sel', cb.checked);
        peekStat();
      });
      const nm = document.createElement('span');
      nm.className = 'pk-name';
      nm.textContent = it.name;
      const sz = document.createElement('span');
      sz.className = 'pk-size';
      sz.textContent = it.isdir ? '' : size(it.size);
      d.append(cb, nm, sz);
      box.appendChild(d);
    });
    if (rows.length > cap) {
      const more = document.createElement('p');
      more.className = 'hint-line';
      more.textContent = `还有 ${rows.length - cap} 项没列出来，用上面的搜索框缩小范围`;
      box.appendChild(more);
    }
    peekStat();
  }

  function peekStat() {
    const el = $('#uz-pop-count');
    if (el) el.textContent = peekSel.size ? `${peekSel.size} / ${peekItems.length}` : String(peekItems.length);
    const go = $('#uz-pop-go');
    if (go) go.textContent = peekSel.size ? `解出这 ${peekSel.size} 个` : '解出来';
  }

  function closePeek() {
    peekOpen = false;
    const m = $('#uz-pop');
    if (m) m.classList.remove('is-on');
  }

  // 拖进来、点「先看看」都走这里：先列清楚，默认全选，一键就能整包解
  async function openPeek(f) {
    if (!f) return;
    const nm = f.split(/[\\/]/).pop();
    peekPath = f;
    peekSel.clear();
    peekItems = [];
    // 加密包：先输对密码才列内容，避免预览半天、解压时才失败并留下空目录。
    let pw = peekPwCache[f] || '';
    let listed = false;
    for (let i = 0; i < 4; i++) {
      let j;
      try {
        j = await api('/api/arclist', { path: f, password: pw });
      } catch (e) {
        log('列不出来：' + e.message + '（那就直接点「开始解压」整包解）', 'l-err');
        return;
      }
      if (j.need_password) {
        const ans = await askExtractPw(j);
        if (ans === null) {
          log('已取消，没有预览这个包', 'l-dim');
          return;
        }
        pw = ans;
        peekPwCache[f] = pw;
        continue;
      }
      if (j.preview === false) {
        // 有压缩软件但列不了目录（如只有 Bandizip 的 bc.exe）：不弹预览窗、不甩红色错误，
        // 直接告诉用户整包解压即可；单文件会在后端自动平铺。
        const noPreviewNote = '当前压缩软件不支持勾选预览，直接点「开始解压」即可，单个文件会自动平铺到压缩包旁边';
        log(`${nm}：${j.note || noPreviewNote}`, 'l-dim');
        return;
      }
      peekItems = j.items || [];
      if (!peekItems.length) {
        log(`${nm}：这个包是空的`, 'l-err');
        return;
      }
      peekItems.forEach(it => { if (!it.isdir) peekSel.add(it.name); });
      if ($('#uz-q')) $('#uz-q').value = '';
      peekRender();
      const m = $('#uz-pop');
      if (m) m.classList.add('is-on');
      peekOpen = true;
      log(`${nm}：${j.count} 项，${size(j.bytes || 0)}，点「解出这 N 个」就开解`);
      if (j.encrypted) log(`${nm}：密码正确，已列出内容`, 'l-ok');
      listed = true;
      break;
    }
    if (!listed) log(`${nm}：密码试了四次都不对`, 'l-err');
  }

  if ($('#uz-peek')) {
    on('#uz-peek', 'click', () => {
      const f = (($('#uz-paths') || {}).value || '').split('\n').map(x => x.trim()).filter(Boolean)[0];
      if (!f) return log('先把压缩包放进上面的框', 'l-err');
      openPeek(f);
    });
    on('#uz-pop-x', 'click', closePeek);
    on('#uz-pop-later', 'click', closePeek);
    on('#uz-pop', 'click', (e) => { if (e.target && e.target.id === 'uz-pop') closePeek(); });
    on('#uz-q', 'input', peekRender);
    on('#uz-pop-all', 'click', () => {
      peekItems.forEach(it => { if (!it.isdir) peekSel.add(it.name); });
      peekRender();
    });
    on('#uz-pop-none', 'click', () => { peekSel.clear(); peekRender(); });
    on('#uz-pop-go', 'click', async () => {
      const picked = [...peekSel];
      if (!picked.length) return log('一个都没勾', 'l-err');
      const path = peekPath;
      const flat = !!($('#uz-flat') && $('#uz-flat').checked);
      closePeek();
      await run('解压', async () => {
        // 预览阶段已验证过密码，直接复用，不再重复弹框。
        let pw = peekPwCache[path] || '';
        for (let i = 0; i < 4; i++) {
          const j = await api('/api/arcpick', {
            path, items: picked, out: null, flat, password: pw,
          });
          if (!j.need_password) {
            delete peekPwCache[path];   // 解压成功，密码用完即清
            return j.log;
          }
          const ans = await askExtractPw(j);
          if (ans === null) return '已经取消，压缩包没动';
          pw = ans;
          peekPwCache[path] = pw;
        }
        return '密码试了四次都不行';
      });
    });
  }

  /* ---------- 完成弹窗 ---------- */
  on('#done-ok', 'click', closeFinish);
  on('#done-close', 'click', closeFinish);
  on('#done-mask', 'click', (e) => { if (e.target && e.target.id === 'done-mask') closeFinish(); });
  on('#done-open', 'click', async () => {
    if (!donePath) return;
    try {
      await api('/api/reveal', { path: donePath });
      closeFinish();
    } catch (e) {
      // 别静默：就地显示原因，不然看起来就是"点了没反应"
      const m = $('#done-msg');
      if (m) {
        m.textContent = '打不开：' + e.message + '（' + donePath + '）';
        m.style.color = 'var(--danger)';
      }
      log('打不开：' + e.message, 'l-err');
    }
  });

  /* ---------- 日志坞 / 退出 ---------- */

  // 最近文件夹这块撤了，旧版本存在浏览器里的那份记录顺手清掉，别留个死键
  try { localStorage.removeItem('ftb.recentDirs'); } catch (e) {}
  initDockFold();
  paintAllRanges();

  // 侧栏信息区：磁盘剩余 + 自检快捷入口
  function humanDisk(n) {
    if (!n) return '—';
    const u = ['B', 'KB', 'MB', 'GB', 'TB'];
    let i = 0;
    while (n >= 1024 && i < u.length - 1) { n /= 1024; i++; }
    return `${n.toFixed(i === 0 ? 0 : 1)} ${u[i]}`;
  }
  async function refreshDisk() {
    const el = $('#rail-disk');
    if (!el) return;
    try {
      const j = await api('/api/diskfree', {});
      el.textContent = j.free ? (trText('剩余') + ' ' + humanDisk(j.free)) : trText('磁盘剩余 —');
    } catch { el.textContent = '磁盘剩余 —'; }
  }
  refreshDisk();

  function jumpToCard(cardId) {
    go('settings');
    requestAnimationFrame(() => {
      const card = $(cardId);
      if (card) card.scrollIntoView({ block: 'start', behavior: 'smooth' });
    });
  }
  const railSc = $('#rail-selfcheck');
  if (railSc) railSc.addEventListener('click', () => jumpToCard('#card-env'));
  const railCl = $('#rail-clean');
  if (railCl) railCl.addEventListener('click', () => jumpToCard('#card-clean'));
  // 最小化留不留桌面气泡：默认留，改了立刻告诉窗口本体
  {
    const cb = $('#st-bubble');
    if (cb) {
      cb.checked = ST.bubble !== false;
      cb.addEventListener('change', () => {
        ST.bubble = !!cb.checked;
        stSave();
        hostSay(ST.bubble ? 'bubble:1' : 'bubble:0');
      });
    }
  }
  // 关窗确认里点「最小化」：先看要不要气泡
  const railQuit = $('#rail-quit');
  if (railQuit) railQuit.addEventListener('click', () => showQuit(true));

  const railOut = $('#rail-out');
  if (railOut) railOut.addEventListener('click', () => {
    jumpToCard('#card-out');
    const inp = $('#st-out');
    if (inp) setTimeout(() => { inp.focus(); inp.select(); }, 380);
  });

  on('#dock-toggle', 'click', () => {
    if (!dock) return;
    setDockFolded(!dock.classList.contains('is-folded'));
  });
  on('#dock-clear', 'click', () => {
    if (!logEl) return;
    logEl.textContent = '';
    logEl.dataset.empty = '1';
    syncDockLast();
  });

  /* ---------- 心跳 ---------- */

  let beatFailed = 0;
  api('/api/ping', {}).catch(() => {});   // 立刻打一次，刷新后才不会被当成窗口关闭
  setInterval(async () => {
    try {
      await api('/api/ping', {});
      beatFailed = 0;
    } catch {
      beatFailed++;
      if (beatFailed === 2) log('和后端的连接断了，关掉窗口重新双击 exe', 'l-err');
    }
  }, 5000);

  window.addEventListener('pagehide', () => {
    try { navigator.sendBeacon(`/api/bye?t=${encodeURIComponent(TOKEN)}`); } catch {}
  });

  /* ---------- 起手 ---------- */

  (async () => {
    if (logEl) logEl.dataset.empty = '1';
    // 整页跳转 / 刷新回来先打个招呼，取消后端可能挂着的待退出定时器
    api('/api/ping').catch(() => {});
    go('batch');
    try {
      const info = await api('/api/info');
      if ($('#ver')) $('#ver').textContent = `v${info.version}`;
      setState('就绪', 'ok');
      log(trText('界面就绪') + ' · v' + info.version + ' · Python ' + info.python, 'l-ok');
      log('选文件用「添加文件」按钮。', 'l-dim');
      // 显示环境自检：视口和缩放比，方便判断界面尺寸有没有对
      try {
        log(trText('视口') + ' ' + innerWidth + '×' + innerHeight +
            ' · ' + trText('缩放比') + ' ' + (devicePixelRatio || 1).toFixed(3) +
            ' · ' + trText('屏幕') + ' ' + screen.width + '×' + screen.height, 'l-dim');
      } catch (_) {}
    } catch (e) {
      setState('连不上', 'bad');
      log('本地服务没响应：' + e.message, 'l-err');
    }
  })();
})();
