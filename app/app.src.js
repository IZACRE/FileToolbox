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

  async function api(path, body) {
    const opt = {
      method: body === undefined ? 'GET' : 'POST',
      headers: {
        'X-Token': TOKEN,
        'X-Lang': (document.documentElement.lang || '').toLowerCase().startsWith('en') ? 'en' : 'zh',
      },
    };
    if (body !== undefined) {
      opt.headers['Content-Type'] = 'application/json';
      opt.body = JSON.stringify(withOut(path, body) || {});
    }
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
    const cand = j.out || j.outdir || j.report || j.container || '';
    if (typeof cand === 'string' && cand) lastOut = cand;
    return j;
  }

  const thumbUrl = (p) => `/api/thumb?p=${encodeURIComponent(p)}&t=${encodeURIComponent(TOKEN)}`;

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

  function setState(text, cls) {
    if (pill) {
      pill.textContent = text;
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
      log(`—— ${label} 结束，用了 ${sec} 秒`, 'l-dim');
      if (silent) {
        const one = String(msg || '').split('\n').map(x => x.trim()).filter(Boolean);
        dockSay(one.length ? one[one.length - 1].replace(/^\[(完成|提示|错误)\]\s*/, '') : `${label} 完成`,
                /\[错误\]|出错|失败|测不了/.test(String(msg || '')));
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
        // 有"没转成"的一律先说这个：用户要的是结果，不是过程
        const miss = errLine || lines.find(x => /没转|不在了|失败|没成功|跳过/.test(x));
        let head = miss
          ? '没转成 · ' + miss.replace(/^\s*\[?(没转|跳过|失败)\]?\s*/, '')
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
        const title = errLine ? `${label} 没做成` : (miss ? `${label} · 没转成` : `${label} 完成`);
        dockSay(head, !!errLine || !!miss);
        finishBox(title, head, showDetail ? detail.join('\n') : '');
        if (lastOut && $('#done-open')) $('#done-open').hidden = false;
        if (lastOut) donePath = lastOut;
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
  function paintRange(el) {
    if (!el || el.type !== 'range') return;
    const min = Number(el.min) || 0, max = Number(el.max) || 100;
    const v = Number(el.value);
    const pct = max > min ? Math.max(0, Math.min(1, (v - min) / (max - min))) : 0;
    const w = el.clientWidth || 0;
    if (!w) { el.style.setProperty('--fill', (pct * 100).toFixed(2) + '%'); return; }
    const pos = THUMB_W / 2 + pct * Math.max(0, w - THUMB_W);
    el.style.setProperty('--fill', (pos / w * 100).toFixed(2) + '%');
  }
  function paintAllRanges() {
    document.querySelectorAll('input[type=range]').forEach(paintRange);
  }
  // 任何滑块一动就重画，不靠调用方记得调
  document.addEventListener('input', e => { if (e.target.type === 'range') paintRange(e.target); });
  window.addEventListener('resize', paintAllRanges);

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
    convert:['格式转换', '音乐、视频换格式，文档转 PDF，图片转格式、改尺寸。'],
    mkdir:  ['批量建文件夹', '一行一个，序号可以自动展开。'],
    compare:['文件对比', '两份 Word / Excel / PDF / 文本，差在哪儿，一行一行告诉你。'],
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
  const RECENT_DESC = {
    batch: '合并 / 改名 / 建文件夹', convert: '音视频、文档、图片', arc: 'zip / 7z / rar',
    vault: '锁成一个文件', split: '拆 PDF / Word / Excel',
    fill: 'Word 和 Excel 互填', scan: '看谁占着空间',
    settings: '外观和导出位置',
  };
  const RECENT_KEY = 'ftb.recent';
  let recent = [];
  try {
    recent = (JSON.parse(localStorage.getItem(RECENT_KEY) || '[]') || [])
      .filter(x => typeof x === 'string' && META[x] && NAV_ICON[x]);
  } catch (e) { recent = []; }
  if (!recent.length) recent = ['batch', 'convert', 'arc'];
  // 图片处理、文本编码都并进格式转换了，旧记录里留着也别再显示
  recent = recent.filter(x => x !== 'img' && x !== 'text');

  function paintRecent() {
    const box = $('#nav-recent');
    if (!box) return;
    box.textContent = '';
    recent.slice(0, 3).forEach(p => {
      const title = (META[p] || [p])[0];
      const desc = RECENT_DESC[p] || '';
      const b = document.createElement('button');
      b.className = 'recent-item';
      b.dataset.recent = p;
      const ic = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      const us = document.createElementNS('http://www.w3.org/2000/svg', 'use');
      us.setAttribute('href', '#' + (NAV_ICON[p] || 'i-file'));
      ic.appendChild(us);
      const tx = document.createElement('span');
      tx.className = 'rt';
      const bb = document.createElement('b');
      bb.textContent = title;
      const ii = document.createElement('i');
      ii.textContent = desc || '';
      tx.append(bb, ii);
      b.append(ic, tx);
      b.addEventListener('click', () => { go(p); });
      box.appendChild(b);
    });
  }

  function touchRecent(p) {
    if (!META[p] || !NAV_ICON[p] || p === 'settings') return;
    if (recent[0] === p) return;                 // 已经排第一，别无谓重绘
    recent = [p].concat(recent.filter(x => x !== p)).slice(0, 5);
    try { localStorage.setItem(RECENT_KEY, JSON.stringify(recent)); } catch (e) {}
    paintRecent();
  }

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
    ['#v-pw', '#vo-pw', '#v-paths', '#v-box', '#vo-box', '#vo-rec', '#vo-out'].forEach(sel => {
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

  function go(page) {
    if (page && page !== 'vault') vaultWipe();
    if (page) pwWipe();
    if (page && page !== 'scan') resetScan();   // 去了别的功能，上次的扫描结果就别留着了
    if (page) g_page = page;
    touchRecent(page);
    $$('.nav-item').forEach(a => a.classList.toggle('is-on', a.dataset.page === page));
    $$('.page').forEach(s => s.classList.toggle('is-on', s.id === 'p-' + page));
    const [t] = META[page] || ['', ''];
    if ($('#page-title')) $('#page-title').textContent = t;

    // 进去就用第一格
    if (page === 'batch') { if (!g_sub || ['merge','rename','mkdir'].indexOf(g_sub) < 0) g_sub = 'merge'; switchSub('#p-batch', g_sub, 'p-' + g_sub); }
    if (page === 'arc') { g_sub = 'unzip'; switchSub('#p-arc', 'unzip', 'sp-unzip'); }
    if (page === 'convert') {
      switchSub('#p-convert', g_ctab, 'cv-' + (g_ctab === 'topdf' ? 'pdf' : g_ctab));
      stFillOut();
    }
    if (page === 'split') stFillOut();
    if (page === 'split') { switchSub('#p-split', 'pdf', 's-pdf'); }

    // 走到这页才去问识别引擎在不在，顺带把"为什么没有这一页"说清楚
    if (page === 'ocr' && typeof ocEngine === 'function') setTimeout(ocEngine, 30);

    const sc = $('.scroll');
    if (sc) sc.scrollTop = 0;
    // 刚显示出来的滑块才有真实宽度，翻页后补画一次填充
    requestAnimationFrame(() => {
      document.querySelectorAll('.page.is-on input[type=range]').forEach(paintRange);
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
    switchSub('#p-split', b.dataset.stab, 's-' + b.dataset.stab);
  }));
  let g_ctab = 'audio';      // 格式转换里停在哪一格，切走再回来还在原处
  try {                      // 链接里带了 ?ctab=text 就直接落那一格
    const _c = new URLSearchParams(location.search).get('ctab');
    if (['audio', 'topdf', 'img', 'text'].includes(_c)) g_ctab = _c;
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

  /* 说明里的邮箱：点了就起系统自带的邮件程序，收件人和标题都填好 */
  $$('.doc-help a.mail').forEach(a => a.addEventListener('click', async ev => {
    ev.preventDefault();
    const addr = a.dataset.mail || a.textContent.trim();
    const mask = $('#doc-mask');        // 收起说明，让底下的结果能看见
    if (mask) mask.classList.remove('is-on');
    try {
      await api('/api/mailto', { to: addr });
      dockSay(`已经叫起邮件程序，收件人填好了：${addr}`, false);
    } catch (e) {
      try { await navigator.clipboard.writeText(addr); } catch {}
      dockSay(`这台机器没找到邮件程序，${addr} 已复制，粘到网页邮箱也能发`, true);
    }
  }));

  /* 版本说明一个版本一长串，看着累：超过 3 条就折起来，只留前三条 */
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
      if (lis.length <= 3) return;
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
  });

  /* 全站的框都带一个 ×：有字才冒出来，点一下清空。
     已经手写了 .x-clear 的（填表那两个）跳过，别叠两层。 */
  function xWrapAll() {
    const sel = 'input[type=text], input[type=number], input:not([type]), textarea';
    $$(sel).forEach(inp => {
      if (inp.dataset.xw) return;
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
  const ST = { theme: 'light', accent: '#12a594', dark: '#0e8b7d', out: '' };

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
  // 记住哪些框里的路径是我们自动填进去的：设置改了（包括清空），
  // 只要框里还是我们填的那个值，就跟着改；用户手改过的不动。
  const outPainted = {};
  const OUT_FIELDS = ['#cv-out', '#sp-out', '#ws-out', '#xs-out', '#vo-out'];
  function stFillOut() {
    OUT_FIELDS.forEach(sel => {
      const el = $(sel);
      if (!el) return;
      const cur = el.value.trim();
      const auto = outPainted[sel];
      if (!cur || cur === auto) {
        const next = ST.out || '';
        if (cur === next) return;
        el.value = next;
        outPainted[sel] = next;
        el.dispatchEvent(new Event('input', { bubbles: true }));
      }
    });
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
        v.textContent = it.on ? '已在用' : '没装';
        const tabs = document.createElement('span'); tabs.className = 'tabs';
        tabs.textContent = '用在：' + (it.tabs || '');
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
        ? `认到 ${live.length} 个，已经在下面这些功能里顶上了 —— 不用另外打开它们，也不用在这里点开关。`
        : '一个都没装，内置引擎照样能用；下面几个装了会自动接管对应功能。';
      box.appendChild(sum);
      live.forEach(it => box.appendChild(row(it)));

      if (miss.length) {
        const det = document.createElement('details');
        det.className = 'plug-more';
        const sm = document.createElement('summary');
        sm.textContent = `还差 ${miss.length} 个能力，装了自动生效（点开看能多干什么）`;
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
    stFillOut();     // 这边清空/改了，功能页里预填的旧路径跟着走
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

  /* ---------- 合并文档：放进来自己认格式 ---------- */

  const KIND_BY_EXT = { docx: 'word', doc: 'word', xlsx: 'xlsx', xls: 'xlsx', pdf: 'pdf' };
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
      const j = await dirPick({ mode: 'files', ext: 'docx,doc,xlsx,xls,pdf' });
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
      // 输出框留空：后端默认放到第一个源文件旁边、沿用源名（xxx_合并）。
      // 只有用户显式选/填了路径才传；若填的是文件夹，后端会在里面自动命名。
      const out = ($('#mg-out') && $('#mg-out').value.trim()) || '';
      const j = await api('/api/merge', {
        kind: k,
        files: mfiles.map(f => f.path),
        out: out || null,
      });
      return j.log;
    });
  });

  renderMerge();

  /* ---------- 文件对比 ---------- */

  on('[data-run="compare"]', 'click', async () => {
    const a = ($('#cp-a') && $('#cp-a').value.trim()) || '';
    const b = ($('#cp-b') && $('#cp-b').value.trim()) || '';
    if (!a || !b) return log('左右两个文件都填上才能比', 'l-err');
    const style = ($('#cp-style') && $('#cp-style').value) || 'mark';
    await run('对比', async () => {
      const j = await api('/api/compare', { a, b, style });
      if (j.fallback) return `标注版做不了：${j.fallback}\n已改出差异清单${j.report ? '：' + j.report : ''}`;
      if (j.marked) return `标注版：${j.marked}`;
      return j.report ? `报告已生成：${j.report}` : '对比完成';
    });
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
  function moveRow(from, to) {
    if (from < 0 || from === to || from >= rnRows.length) return;
    const row = rnRows.splice(from, 1)[0];
    rnRows.splice(to > from ? to - 1 : to, 0, row);
    rnManual = rnRows.map(r => r.path);
    if (rnSort) rnSort.value = 'manual';
    const ul = rnList;
    if (ul) {
      const lis = [...ul.querySelectorAll('li')];
      ul.innerHTML = '';
      rnRows.forEach((_, i) => { if (lis[i]) ul.appendChild(lis[i]); });
      [...ul.querySelectorAll('li')].forEach((li, i) => { li.dataset.i = String(i); });
    }
    invalidate();                  // 序号要跟着新顺序重算
  }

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

  function clearDropMarks() {
    if (!rnList) return;
    rnList.querySelectorAll('li').forEach(li => li.classList.remove('drop-before', 'drop-after'));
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
    inp.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { inp.blur(); e.preventDefault(); }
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
    });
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

  const mkNames = $('#mk-names');
  const mkCount = $('#mk-count');

  function countNames() {
    if (!mkNames || !mkCount) return;
    const lines = mkNames.value.split('\n').map(x => x.trim()).filter(Boolean);
    let n = 0, hasRange = false;
    for (const l of lines) {
      const m = l.match(/\{(\d+)\s*-\s*(\d+)\}/);
      if (m) {
        hasRange = true;
        const a = +m[1], b = +m[2];
        n += b >= a ? (b - a + 1) : 1;
      } else n += 1;
    }
    mkCount.textContent = n ? `会建 ${n} 个${hasRange ? '（含展开的序号）' : ''}` : '';
  }
  on(mkNames, 'input', countNames);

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
    if (!base) { hint.textContent = '填个名字，比如「现场照片」'; return; }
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
    await run('建文件夹', async () => (await api('/api/mkdirs', { parent, names })).log);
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
    await run('建文件夹', async () => (await api('/api/mkdirs', { parent, names })).log);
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
  async function quickExtractInDrop(arcs) {
    if ($('#uz-paths')) $('#uz-paths').value = arcs.join('\n');
    // 拖拽即解同样尊重“解完保留压缩包”勾选；默认勾选，原包不动。
    const keep = !!($('#uz-keep') && $('#uz-keep').checked);
    await extractNow(arcs, null, keep);
  }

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
        container: ($('#v-box') && $('#v-box').value.trim()) || '',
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
    const out = ($('#vo-out') && $('#vo-out').value.trim()) || null;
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
    const save = ($('#oc-save') && $('#oc-save').value.trim()) || '';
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
    const out = ($('#sp-out') && $('#sp-out').value.trim()) || '';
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
    const out = (($('#ws-out') || {}).value || '').trim();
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
    const out = (($('#xs-out') || {}).value || '').trim();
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
      const j = await dirPick({ mode: 'files', ext: 'docx,doc,xlsx,xls,pptx,ppt' });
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
      el.textContent = '源文件填 Word 就填进 Excel，填 Excel 就填进 Word 表格——方向看文件本身，不用选。';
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
      out: ($('#fl-out') && $('#fl-out').value.trim()) || '',
      x2w: flRev(),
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

  function cmpColor(pairs, key, val) {
    const p = pairs.find(x => x[key] === val);
    return p ? CMP_COLORS[p.c % CMP_COLORS.length] : '';
  }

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
  const txInfo = new Map();      // 路径 → 探测结果

  const ENC_CN = {
    'utf-8': 'UTF-8', 'utf-8-sig': 'UTF-8 BOM', 'gb18030': 'GBK / GB18030',
    'gbk': 'GBK', 'cp936': 'CP936', 'big5': 'BIG5',
    'utf-16-le': 'UTF-16 LE', 'utf-16-be': 'UTF-16 BE', 'utf-16': 'UTF-16',
    'utf-32-le': 'UTF-32 LE', 'utf-32-be': 'UTF-32 BE',
    'cp1252': 'Win-1252', 'latin-1': 'Latin-1', 'ascii': 'ASCII',
  };
  function encCn(e) { return ENC_CN[e] || String(e || '').toUpperCase(); }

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
  const DOC_RE = /\.(docx?|xlsx?|pdf)$/i;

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
    doc: ['doc', 'docx', 'xls', 'xlsx', 'pdf', 'ppt', 'pptx'],
    // 纯文本走「文本编码」，塞进合并页它也吃不下去
    text: ['txt', 'md', 'log', 'csv', 'ini', 'json', 'xml', 'yml', 'yaml',
           'rtf', 'odt', 'ods', 'et', 'wps', 'html', 'htm', 'srt', 'ass', 'tsv'],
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
    convert: { re: /\.(mp3|wav|flac|ogg|oga|aiff?|aifc|au|w64|caf|voc|m4a|aac|wma|opus|mp4|mkv|mov|avi|wmv|flv|webm|m4v|ts|rmvb)$/i, name: '音频 / 视频' },
    merge:   { re: /\.(docx?|xlsx?|pdf|pptx?)$/i, name: 'Word / Excel / PDF / PPT' },
    text:    null,   // 编码页什么都能看：先探清楚再说什么能不能转
    split:   { re: /\.(pdf|docx?|xlsx?|xlsm)$/i, name: 'PDF / Word / Excel' },
    topdf:   { re: /\.(docx?|xlsx?|pptx?)$/i, name: 'Word / Excel / PPT' },
    fill:    { re: /\.(docx?|xlsx?)$/i, name: 'Word 表格或 Excel' },
    compare: { re: /\.(docx?|xlsx?|xlsm|csv|pdf|txt|md|log|ini)$/i, name: 'Word / Excel / PDF / 文本' },
  };

  function fillDrop(page, entries, item) {
    let paths = entries.map(e => e.path).filter(isRealPath);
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
      // 音乐 / 视频、图片、纯文本现在都在这一页，按拖进来的东西自己挑标签
      const kindsAll = paths.map(p => kindOf(p));
      if (kindsAll.every(k => k === 'img')) {
        g_ctab = 'img';
        switchSub('#p-convert', 'img', 'cv-img');
        paths.forEach(p => { if (!imPaths.includes(p)) imPaths.push(p); });
        renderImg();
      } else if (kindsAll.every(k => k === 'text')) {
        g_ctab = 'text';
        switchSub('#p-convert', 'text', 'cv-text');
        paths.forEach(p => { if (!txPaths.includes(p)) txPaths.push(p); });
        txProbe();
      } else {
        g_ctab = 'audio';
        switchSub('#p-convert', 'audio', 'cv-audio');
        paths.forEach(p => { if (!cvPaths.includes(p)) cvPaths.push(p); });
        renderCv();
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
      if (a && !a.value.trim() && files[0]) a.value = files[0];
      if (b && !b.value.trim()) {
        const used = a ? a.value.trim() : '';
        const rest = files.filter(q => q !== used);
        if (rest[0]) b.value = rest[0];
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
    const CUR_OK = ['merge', 'vault', 'unzip', 'rename', 'convert', 'topdf', 'ocr',
                    'split', 'fill', 'mkdir', 'scan', 'compare'];
    const page = forcedPage(entries) ||
                 (CUR_OK.indexOf(here) >= 0 ? here : pageForDrop(entries));
    if (!page) {
      const bad = entries.slice(0, 3).map(e => e.path.split(/[\\/]/).pop()).join('、');
      log(`这几个类型还没有对应功能：${bad}${entries.length > 3 ? ' …' : ''}`, 'l-err');
      return;
    }
    // 子页不属于独立菜单，不能拿它去 go()，否则整页会切空
    const SUB_OF = { merge: 'batch', rename: 'batch', mkdir: 'batch', unzip: 'arc', topdf: 'convert' };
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
      if (d.type === 'drag-enter') { showVeil(true); return; }
      if (d.type === 'drag-over') { markSheetRow(dropPoint(d)); return; }
      if (d.type === 'drag-leave') {
        showVeil(false);
        const b = $('#rn-xls');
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
  on('#drawer-mask', 'click', () => openDrawer(false));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') openDrawer(false);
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
    if (!cvPaths.length) return '转好的放在原文件旁边，不动原文件';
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
    const out = (($('#cv-out') || {}).value || '').trim();
    const quality = Number((($('#cv-q') || {}).value) || 75);
    btnBusy('#cv-go', true, '正在转…');
    try {
      const j = await api('/api/convert', { files: cvPaths, to, out, quality });
      (j.rows || []).forEach(r => {
        const pct = r.old ? Math.round(r.new / r.old * 100) : 0;
        log(`转好 ${r.dst.split(/[\\/]/).pop()}　${size(r.old)} → ${size(r.new)}（${pct}%）`, 'l-ok');
      });
      (j.failed || []).forEach(f => log(`${f[0]}：${f[1]}`, 'l-err'));
      if ((j.rows || []).length) log(`一共转了 ${j.rows.length} 个`, 'l-ok');
    } catch (e) {
      log(e.message, 'l-err');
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

  initDockFold();
  paintRecent();
  paintAllRanges();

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
      log(`界面就绪，版本 ${info.version}，Python ${info.python}`, 'l-ok');
      log('选文件用「添加文件」按钮。', 'l-dim');
      // 显示环境自检：视口和缩放比，方便判断界面尺寸有没有对
      try {
        log('视口 ' + innerWidth + '×' + innerHeight +
            '，缩放比 ' + (devicePixelRatio || 1).toFixed(3) +
            '，屏幕 ' + screen.width + '×' + screen.height, 'l-dim');
      } catch (_) {}
    } catch (e) {
      setState('连不上', 'bad');
      log('本地服务没响应：' + e.message, 'l-err');
    }
  })();
})();
