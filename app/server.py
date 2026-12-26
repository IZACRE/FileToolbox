#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""文件工具箱 · 本地界面服务

只监听 127.0.0.1，端口随机，靠 token 说明"这是本机自己的请求"。
界面在浏览器窗口里跑（Edge --app 模式，看起来就是一个应用）。

为什么这么做而不是写 Win32 窗口：界面用 HTML 写能做好看，改界面不用重编 exe，
而且出问题时浏览器会老老实实报错，不会像原生窗口那样直接白屏。
"""
from __future__ import annotations

import argparse
import contextlib
import io
import json
import os
import secrets
import socket
import sys
import threading
import re
import shutil
import tempfile
import warnings
import time
from urllib.parse import urlparse, parse_qs
import traceback
import webbrowser

from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

# 第三方库的 DeprecationWarning 会被当成“错误信息”收进界面的结果框，
# 用户看不懂也帮不上忙，统一静音；真出错走的是异常，不受影响。
warnings.filterwarnings("ignore")

# 本机回环直连，不让系统代理（加速器 / VPN）把 127.0.0.1 的请求拐走
os.environ.setdefault("NO_PROXY", "127.0.0.1,localhost,::1")
os.environ.setdefault("no_proxy", "127.0.0.1,localhost,::1")
from pathlib import Path

HERE = Path(__file__).resolve().parent     # .../app
ROOT = HERE.parent                          # runtime、pylibs、filetool.py 都在上一层
sys.path.insert(0, str(ROOT))
sys.path.insert(0, str(HERE))

# 可写状态目录：宿主用 --data-dir 传入（绿色包程序目录可能只读）；
# 兜底用程序目录或 FTB_DATA_DIR。drop.txt / lang.txt / url.txt / boot.log 都落这里。
def _data_dir():
    a = sys.argv
    for i, x in enumerate(a):
        if x == "--data-dir" and i + 1 < len(a):
            return Path(a[i + 1])
    if os.environ.get("FTB_DATA_DIR"):
        return Path(os.environ["FTB_DATA_DIR"])
    return ROOT

DATA_DIR = _data_dir()
DATA_DIR.mkdir(parents=True, exist_ok=True)

# 音频转格式的内核（本目录 audio.py + libsndfile 的 dll）
# 注意：必须放在 sys.path 配好之后。原来写在上面的位置，那时候 app 目录
# 还没进搜索路径，import 必然失败，表现就是「音频内核没加载上」。
try:
    import audio as _audio
except Exception:            # 内核不在也不能整个程序打不开
    _audio = None

# 视频转格式的内核（本目录 video.py + 精简 ffmpeg.exe）
try:
    import video as _video
except Exception:
    _video = None

_TOKEN = secrets.token_urlsafe(18)
_LAST_SEEN = 0.0        # 界面最后一次打招呼的时间
_SEEN_ONCE = False      # 见过第一次心跳之后，才启用「人走了就自杀」
_LOCK = threading.Lock()          # 同一时间只跑一个操作，别让两个加密互抢

# 只负责「看一眼」的接口：不写文件、不动状态，只读内存或磁盘。
# 这些不进 _LOCK。原因见 locktest：全局锁把校对一个大文件（3 秒）锁住的
# 时候，心跳 ping 也得排 2.7 秒才回来，界面表现为进度条不动、按钮点不动，
# 心跳连续失败还会误报「和后端的连接断了」。写操作照旧排队。
_READONLY = frozenset({
    "/api/ping", "/api/info", "/api/bye", "/api/sysinfo", "/api/diskfree",
    "/api/places", "/api/caps", "/api/drop/poll",
    "/api/console/poll", "/api/console/clear",
    "/api/clean/preview", "/api/clean/progress",
    "/api/peek", "/api/ls", "/api/manifest", "/api/scan",
    "/api/xls/names", "/api/xls/cells", "/api/fill/cols",
    "/api/seq-plan",
})


# ---------------------------------------------------------------- 复用后端

_EN_PUNCT = str.maketrans({"\uff0c": ", ", "\uff1a": ": ", "\uff1b": "; ",
                          "\uff08": "(", "\uff09": ")", "\u3001": ", ",
                          "\u3002": ". ", "\uff01": "! ", "\uff1f": "? ",
                          "\u300c": '"', "\u300d": '"', "\u300a": '"', "\u300b": '"'})


def _en_punct(s):
    """英文界面下把中文标点换成半角，别让报告里冒出全角括号句号。"""
    if not isinstance(s, str) or not s:
        return s
    return re.sub(r" {2,}", " ", s.translate(_EN_PUNCT))


def _localize_result(result):
    """把返回给界面的 msg / error 这类话翻一下；路径、文件名不动。"""
    if not isinstance(result, dict) or getattr(F, "OUT_LANG", "zh") != "en":
        return result
    out = dict(result)
    lg = out.get("log")
    if isinstance(lg, str) and lg:
        out["log"] = _en_punct("\n".join(F._loc(line) for line in lg.split("\n")))
    for k in ("msg", "error", "message", "note", "title"):
        v = out.get(k)
        if isinstance(v, str) and v:
            out[k] = _en_punct(F._loc(v))
    return out


def _load_backend():
    import filetool
    return filetool


F = _load_backend()


def T(zh: str, en_s: str) -> str:
    """同一句话的中英两版，按后端当前输出语言挑一个。

    以前这几处各自在函数里现造一个局部 T，漏写一个地方就 NameError
    （"完成"那条在没传 out 的路径上就是这么崩的），所以提到模块级统一放这。
    """
    return en_s if getattr(F, "OUT_LANG", "zh") == "en" else zh


# 每个按钮背后到底是哪条命令——后台页要看得见，才好对账
_CLI_ALIAS = {
    "cmd_scan": "scan", "cmd_word": "word", "cmd_xlsx_merge": "xlsx-merge",
    "cmd_pdf_merge": "pdf-merge", "cmd_pdf_split": "pdf-split",
    "cmd_vault": "vault", "cmd_decrypt": "decrypt", "cmd_encrypt": "encrypt",
    "cmd_mkdir": "mkdir", "cmd_rename_seq": "rename seq",
    "cmd_rename_pick": "rename pick", "cmd_rename_undo": "rename undo",
    "cmd_imgconv": "imgconv", "cmd_imgzip": "imgzip", "cmd_ocr": "ocr",
    "cmd_topdf": "topdf", "cmd_fill": "fill", "cmd_doc_lock": "doclock",
    "cmd_doctor": "doctor", "cmd_info": "info", "cmd_sysinfo": "sysinfo",
    "cmd_hide": "hide", "cmd_show": "show", "cmd_lock": "lock",
    "cmd_unlock": "unlock", "cmd_diskspeed": "diskspeed",
}


# 这些参数是敏感信息，后台日志一律打码，不回显原值
_SENSITIVE = {"password", "recovery", "recovery_code_in", "rec", "pwd", "secret"}


def _py_text(fn, kw):
    """把一次界面操作还原成 Python 函数调用原貌，给后台页看。"""
    name = getattr(fn, "__name__", "cmd")
    args = []
    for k, v in kw.items():
        if v is None or v == "":
            continue
        if k in _SENSITIVE:
            args.append(f"{k}='***'")
        elif isinstance(v, bool):
            args.append(f"{k}={v}")
        elif isinstance(v, (list, tuple)):
            args.append(f"{k}=[{', '.join(repr(str(x)) for x in v)}]")
        else:
            args.append(f"{k}={v!r}")
    return f"{name}({', '.join(args)})"


def _cli_text(fn, kw):
    """把一次界面操作翻译成一条等价命令行，给后台页看。"""
    name = _CLI_ALIAS.get(getattr(fn, "__name__", ""), getattr(fn, "__name__", "cmd"))
    parts = [name]
    for k, v in kw.items():
        if v is None or v == "":
            continue
        if isinstance(v, (list, tuple)):
            for x in v:
                parts.append(f'"{x}"')
        elif isinstance(v, bool):
            if v:
                parts.append(f"--{k}")
        elif k in _SENSITIVE:
            parts.append(f"--{k} ***")
        else:
            parts.append(f'"{v}"' if isinstance(v, str) and " " in str(v) else str(v))
    return " ".join(parts)


def call(fn, **kw):
    """跑一个 cmd_* 函数，把它的控制台输出原样收下来当结果。

    这些老函数里到处是 input()，在服务里一调用就会挂住，所以先把 stdin 换成
    空流，让它问不到东西就直接结束 —— 调用方必须把参数备齐。
    """
    _con_write(f"\n[py] {_py_text(fn, kw)}\n")
    _con_write(f"> {_cli_text(fn, kw)}\n")
    buf = io.StringIO()
    old_stdin = sys.stdin
    sys.stdin = io.StringIO("")
    try:
        # stderr 也一起收：底层有些 die() 是往 stderr 打的，
        # 只收 stdout 的话界面日志会一片空白，看不出为什么失败。
        # 第三方库的 DeprecationWarning 也走这里，得挡掉，不然界面全是英文告警。
        with contextlib.redirect_stdout(buf), contextlib.redirect_stderr(buf), \
                warnings.catch_warnings():
            warnings.simplefilter("ignore")
            fn(argparse.Namespace(**kw))
    except SystemExit:
        pass
    except F.NeedPassword:
        raise
    except EOFError:
        buf.write("\n这个操作还需要更多参数，界面里没提供，先在命令行版里做。")
    except Exception as exc:
        tb = traceback.extract_tb(exc.__traceback__)
        loc = ""
        if tb:
            fr = tb[-1]
            loc = f"（{os.path.basename(fr.filename)}:{fr.lineno}）"
        buf.write(f"\n出错：{exc}{loc}")
        traceback.print_exc()
    finally:
        sys.stdin = old_stdin
    text = buf.getvalue()
    _con_write(text if text.endswith("\n") else text + "\n")
    _con_write("__DONE__\n")
    return text


def _clean_log(text: str) -> str:
    """去掉 ANSI 颜色、进度条里的回车覆盖，还有那圈 ==== 框线。"""
    import re as _re
    text = _re.sub(r"\x1b\[[0-9;]*[A-Za-z]", "", text)
    out = []
    for line in text.replace("\r\n", "\n").replace("\r", "\n").split("\n"):
        line = line.rstrip()
        if not line:
            continue
        if _re.fullmatch(r"[=\-_*~# ]{3,}", line.strip()):   # 纯框线，不留
            continue
        out.append(line)
    return "\n".join(out)


# ---------------------------------------------------------------- 各功能

def api_scan(body):
    raw = (body.get("path") or "").strip().strip('"')
    if not raw:
        raise ValueError("还没选文件夹")
    p = Path(raw).expanduser()
    if not p.exists():
        raise ValueError(f"找不到：{p}")
    # out 留空：报告落到被扫描目录旁边的「FileToolbox 报告」里（docx）。
    # no_open：界面自己给「打开文件位置」按钮，别自动弹 Word。
    log = call(F.cmd_scan, path=str(p), out="", max_depth=None,
               no_skip=False, no_open=True)
    log = _clean_log(log)
    m = re.search(r"报告已生成[:：]\s*(.+?)\s*$", log, re.M)
    report = m.group(1).strip() if m else ""
    return {"log": log, "report": report}


def api_manifest(body):
    """导出文件清单 CSV：给交接、核对留个底。"""
    raw = (body.get("path") or "").strip().strip('"')
    if not raw:
        raise ValueError("还没选文件夹")
    p = Path(raw).expanduser()
    if not p.is_dir():
        raise ValueError(f"不是文件夹：{p}")
    log = call(F.cmd_manifest, path=str(p), hash=bool(body.get("hash")),
               out="", no_open=True)
    log = _clean_log(log)
    m = re.search(r"清单已导出[:：]\s*(.+?)\s*$", log, re.M)
    f = m.group(1).strip() if m else ""
    return {"log": log, "file": f, "out": f, "openFile": f}




def api_extract(body):
    """解压。加密包不提前问密码：先照常解，碰到要密码再回去要。

    cmd_decrypt 那边用 no_prompt 拦住交互式询问，改成抛 NeedPassword，
    这里接住转成 {need_password: true}，前端弹一个输入框再发第二次。
    """
    raw = [x for x in (body.get("paths") or []) if str(x).strip()]
    if not raw:
        raise ValueError("还没选压缩包")
    out = (body.get("out") or "").strip() or None
    pw = (body.get("password") or "").strip()
    force = bool(body.get("force"))     # 用户点了「包没密码，直接试」

    kw = dict(paths=raw, out=out, password=pw or None,
              # 默认保留原压缩包：解压这种动作绝不能默认把用户的原件删掉，
              # 只有前端明确传 keep=false（用户取消了那个勾）才删。
              name=None, keep_archive=bool(body.get("keep", True)),
              no_prompt=True, force=force)
    try:
        log = call(F.cmd_decrypt, **kw)
    except F.NeedPassword as exc:
        return {"need_password": True, "names": exc.names,
                "wrong": getattr(exc, "wrong", False),
                "kind": getattr(exc, "kind", "archive"), "log": ""}

    text = _clean_log(log)
    low = text.lower()
    # 给了密码还是打不开，多半是密码不对，让他重输
    if pw and ("密码" in text and ("错" in text or "不对" in text or "失败" in text)
               or "bad password" in low or "wrong password" in low):
        return {"need_password": True, "names": [], "wrong": True, "log": text}
    return {"need_password": False, "log": text}


def api_vault(body):
    raw = [str(x).strip() for x in (body.get("paths") or []) if str(x).strip()]
    if not raw:
        raise ValueError("还没选要锁的东西")
    # 只认真实存在的绝对路径。"True" 这种东西以前混进来过，
    # 结果在程序目录里建了个 True.fvault，还去删一个叫 True 的文件。
    for one in raw:
        q = Path(one).expanduser()
        if not q.is_absolute():
            raise ValueError(f"这不是一个完整路径：{one}（重新选一次）")
        if not q.exists():
            raise ValueError(f"找不到：{one}")
    pw = body.get("password") or ""
    if len(pw) < 4:
        raise ValueError("密码至少 4 位")
    box = (body.get("container") or "").strip()
    if not box:
        first = Path(raw[0]).expanduser()
        stem = first.stem if first.is_file() else first.name
        base = first.parent
        cand = base / f"{stem}.fvault"
        k = 1
        while cand.exists():
            cand = base / f"{stem}{k}.fvault"
            k += 1
        box = str(cand)
    log = call(F.cmd_vault, vault_action="new", container=box, paths=raw,
               password=pw, paths_extra=None)
    rec = ""
    m = re.search(r"\s*RECOVERY\|([A-Z0-9\-]+)", log or "")
    if m:
        rec = m.group(1)
        log = log.replace(m.group(0), "")
    log = _clean_log(log)

    wiped = 0
    if body.get("wipe"):
        import shutil
        for item in raw:
            p = Path(item).expanduser()
            try:
                if p.is_dir():
                    shutil.rmtree(p)
                elif p.is_file():
                    p.unlink()
                else:
                    continue
                wiped += 1
            except OSError as exc:
                log += f"\n原件没删掉：{p}（{exc}）"
    if wiped:
        log += f"\n原件已清理 {wiped} 项，柜子外面不留明文了。"
    return {"log": log, "box": box, "wiped": wiped, "recovery": rec,
            "out": _out_from_log(log, str(box) if box else None)}


def _assert_ok(log):
    """底层 die() 出来的错误只写在日志里，接口却回 ok:true，
    界面就不会标红。这里把明显失败的情况上抛。"""
    t = str(log or "")
    for mark in ("[错误]", "出错：", "找不到保险柜"):
        if mark in t:
            raise ValueError(t.split("[错误]")[-1].strip()[:200] or t[:200])
    return log


def api_open_vault(body):
    box = (body.get("container") or "").strip().strip('"')
    if not box:
        raise ValueError("还没选 .fvault 文件")
    out = (body.get("out") or "").strip() or None
    rec = (body.get("recovery") or "").strip() or None
    log = call(F.cmd_vault, vault_action="get", container=box, paths=[],
               password=body.get("password") or "", out=out, recovery=rec)
    clean = _clean_log(log)
    _assert_ok(clean)
    # 全取出来了，柜子文件就没用了，顺手删掉（只认 .fvault，别误删别的）
    boxed = Path(box).expanduser()
    tail = ""
    # 先确认明文真的落到盘上了，再删柜子。
    # 一个文件都没取出来就删，等于把柜子直接抹了 —— 宁可留着。
    # 现在解锁还原成原名文件夹（鬼刀.fvault → 鬼刀\），里面可能本来就有用户自己的文件，
    # 数目录里的文件数会误判。只数「这次真写出来的那几个」。
    got = 0
    try:
        # 直接按本次解锁记下的明文清单核对：记录目录下写出的文件还在不在。
        # 不能拿「同名文件夹路径」去比对——单文件平铺时记录目录就是柜子父目录，
        # 两者路径不等会被误判成一个文件都没取出，导致柜子不敢删。
        for item in (F._vault_state().get("open_sets") or []):
            d = Path(str(item.get("d") or ""))
            if not str(d):
                continue
            got += sum(1 for r in (item.get("f") or []) if (d / str(r)).is_file())
    except Exception:
        got = 0
    if boxed.suffix.lower() == ".fvault" and boxed.is_file():
        if got == 0:
            tail = "\n柜子没删：这次一个文件都没取出来，留着更稳妥"
        else:
            try:
                boxed.unlink()
                tail = f"\n柜子文件已删掉：{boxed.name}"
            except OSError as exc:
                tail = f"\n柜子文件没删掉（{exc}），你自己删一下"
    return {"log": clean + tail}


def api_vault_list(body):
    box = (body.get("container") or "").strip().strip('"')
    log = call(F.cmd_vault, vault_action="list", container=box, paths=[],
               password=body.get("password") or "", out=None)
    return {"log": _clean_log(log)}












_RANGE = re.compile(r"\{(\d+)\s*-\s*(\d+)\}")


def _expand(name: str, budget: int = 2000) -> list:
    """把 第{1-5}周 展开成 第1周…第5周；{01-05} 自动补零。"""
    m = _RANGE.search(name)
    if not m:
        return [name]
    a, b = int(m.group(1)), int(m.group(2))
    if b < a or b - a > budget:
        return [name]
    w = max(len(m.group(1)), len(m.group(2)))
    out = []
    for i in range(a, b + 1):
        out.extend(_expand(name[:m.start()] + str(i).zfill(w) + name[m.end():],
                           max(0, budget - len(out))))
        if len(out) >= budget:
            break
    return out


def api_mkdirs(body):
    """按清单批量建文件夹。一行一个，反斜杠分级，{1-9} 自动展开成序号。"""
    parent = (body.get("parent") or "").strip().strip('"')
    raw = [x.strip() for x in (body.get("names") or "").splitlines() if x.strip()]
    _con_write(f'\n> mkdir "{parent}"  （{len(raw)} 行清单）\n')
    names = []
    for x in raw:
        names.extend(_expand(x))
    names = names[:500]
    if not parent or not names:
        raise ValueError("要给出位置和名字清单")
    base = Path(parent).expanduser()
    if not base.is_dir():
        raise ValueError(f"不是一个存在的文件夹：{base}")
    made, skipped = [], []
    for n in names:
        target = base / n.replace("\\", "/")
        if target.exists():
            skipped.append(n)
            continue
        try:
            target.mkdir(parents=True)
            made.append(n)
        except OSError as exc:
            skipped.append(f"{n}（{exc}）")
    lines = [f"建好 {len(made)} 个："] + [f"  + {m}" for m in made]
    if skipped:
        lines.append(f"跳过 {len(skipped)} 个：")
        lines += [f"  · {s}" for s in skipped]
    return {"log": "\n".join(lines)}


_PH = re.compile(r"\{(name|n|ext|date|parent)\}")
_IMG = {".jpg", ".jpeg", ".png", ".gif", ".webp", ".bmp", ".ico", ".jfif"}


def _case_fix(name: str, ext: str, case: str) -> str:
    """大小写只动主干，别把 .JPG 这种尾巴也扭一遍。"""
    if case not in ("lower", "upper"):
        return name
    f = str.lower if case == "lower" else str.upper
    if ext and name.lower().endswith(ext.lower()):
        head, tail = name[: len(name) - len(ext)], name[len(name) - len(ext):]
        return f(head) + tail
    return f(name)


def _cn_num(n: int, big: bool = False) -> str:
    """1→一，10→十，21→二十一；big=True 时壹/拾/佰。"""
    D = ("零壹贰叁肆伍陆柒捌玖" if big else "零一二三四五六七八九")
    U = ("", "拾", "佰", "仟") if big else ("", "十", "百", "千")
    if n <= 0:
        return D[0]
    if n < 10:
        return D[n]
    if n < 20:
        return ("壹拾" if big else "十") + (D[n % 10] if n % 10 else "")
    out = ""
    s = str(n)
    for i, ch in enumerate(s):
        d = int(ch)
        if d == 0:
            if out and not out.endswith("零"):
                out += "零"
            continue
        out += D[d] + U[len(s) - 1 - i]
    return out.rstrip("零")


def _render_name(tpl: str, p: Path, idx: int, digits: int, case: str, keep_ext: bool,
                 seq: str = "num") -> str:
    """把 {name} {n} {ext} {date} {parent} 换掉。想不通规则就照着芯片拼。"""
    tpl = (tpl or "").strip() or "{name}"
    stem, ext = p.stem, p.suffix
    try:
        dt = time.strftime("%Y%m%d", time.localtime(p.stat().st_mtime))
    except OSError:
        dt = ""
    seq = (seq or "num").lower()
    n_txt = _cn_num(idx, seq == "cnb") if seq in ("cn", "cnb") else str(idx).zfill(max(1, digits))
    vals = {"name": stem, "n": n_txt, "ext": ext,
            "date": dt, "parent": p.parent.name}
    out = _PH.sub(lambda m: vals[m.group(1)], tpl)
    # 规则里自己写了后缀（旅行_01.jpg）就按他写的来；没写才补原来的
    if "{ext}" not in tpl and keep_ext and not Path(out).suffix:
        out += ext
    return _case_fix(out, ext, case)


def _same(a: Path, b: Path) -> bool:
    """Windows 路径不分大小写，a.JPG→a.jpg 不算撞车。"""
    return os.path.normcase(str(a)) == os.path.normcase(str(b))


def _collect(folder: str, only: str, sort_by: str):
    d = Path(folder).expanduser()
    if not d.is_dir():
        raise ValueError(f"不是一个文件夹：{d}")
    # 文件夹也要列：里面既有文件也有子文件夹，勾了「改文件夹自己的名字」
    # 才只改这几个文件夹本身；不勾就把里面的东西都列出来改。
    files = [p for p in d.iterdir() if p.is_file() or p.is_dir()]
    if only:
        files = [p for p in files if p.is_file() and p.suffix.lower().lstrip(".") == only]
    if sort_by == "size":
        key = lambda p: p.stat().st_size
    elif sort_by == "time":
        key = lambda p: p.stat().st_mtime
    else:
        key = F._nat_key          # 自然序：10 排在 9 后面，第二卷排在第十卷前面
    return d, sorted(files, key=key)


def _rename_plan(body):
    # 前端把每个文件的新名字都定好了（预览里手动改过），照单执行
    items = body.get("items")
    if items:
        plan, base = [], None
        for it in items:
            src = Path(str(it.get("from") or ""))
            to = str(it.get("to") or "").strip()
            if not src.is_file() and not src.is_dir():
                raise ValueError(f"找不到：{src.name}")
            if not to or "/" in to or "\\" in to:
                raise ValueError(f"新名字不合法：{to or '（空）'}")
            base = base or src.parent
            plan.append((src, src.with_name(to)))
        if not plan:
            raise ValueError("没有要改的文件")
        seen = set()
        for _s, t in plan:
            if t.name in seen:
                raise ValueError(f"两个文件要改成同一个名字：{t.name}")
            seen.add(t.name)
        return base, plan

    folder = (body.get("folder") or "").strip().strip('"')
    folders = [str(x).strip().strip('"') for x in (body.get("folders") or []) if str(x).strip()]
    paths = [str(x).strip() for x in (body.get("paths") or []) if str(x).strip()]
    if not folder and not folders and not paths:
        raise ValueError("还没选文件夹")
    tpl = body.get("template") or ""
    start = int(body.get("start") or 1)
    digits = int(body.get("digits") or 2)
    keep_ext = body.get("keep_ext", True)
    case = body.get("case") or ""
    only = (body.get("ext") or "").strip().lstrip(".").lower()
    # 写了就把后缀统一改成它（不是拿来筛文件）
    set_ext = (body.get("set_ext") or "").strip().lstrip(".").lower()
    if paths:
        # 直接拖进来的一堆文件：只改这几个，不全文件夹扫
        files = [q for q in (Path(x) for x in paths) if q.exists()]
        if not files:
            miss = [Path(x).name for x in paths[:3]]
            raise ValueError("这些文件不在了：" + "、".join(miss) + ("…" if len(paths) > 3 else ""))
        d = files[0].parent
        mode = body.get("sort") or "name"
        if mode == "manual":
            pass                       # 界面上拖好的顺序，原样用，不再排
        elif mode == "time":
            files.sort(key=lambda q: q.stat().st_mtime)
        elif mode == "size":
            files.sort(key=lambda q: q.stat().st_size)
        else:
            files.sort(key=F._nat_key)
    elif folders and len(folders) > 1:
        # 一次拖了好几个文件夹：各扫各的，序号接着往下排
        files, d = [], Path(folders[0]).expanduser()
        for fd in folders:
            _sub, fs = _collect(fd, only, body.get("sort") or "name")
            files.extend(fs)
    else:
        d, files = _collect(folders[0] if folders else folder, only, body.get("sort") or "name")
    plan = []
    seq_style = body.get("seq") or "num"
    for i, p in enumerate(files):
        name = _render_name(tpl, p, start + i, digits, case, keep_ext, seq_style)
        if set_ext and not p.is_dir():
            name = Path(name).stem + "." + set_ext
        plan.append((p, p.parent / name))
    return d, plan


def api_rename_bylist(body):
    """按名单改名：名单就是一列名字（一行一个），第 1 行给第 1 个文件。

    只出计划，一个文件都不动。真正改名还走 /api/rename/apply。
    名字不带后缀就沿用原后缀；顺序跟界面上的「排序」走。
    """
    raw = (body.get("names") or "").replace("\r", "")
    names = [x.strip().strip('"') for x in raw.split("\n")]
    names = [x for x in names if x]
    if not names:
        raise ValueError("名单是空的：一行一个名字粘进去")

    folder = (body.get("folder") or "").strip().strip('"')
    folders = [str(x).strip() for x in (body.get("folders") or []) if str(x).strip()]
    paths = [str(x).strip() for x in (body.get("paths") or []) if str(x).strip()]
    only = (body.get("ext") or "").strip().lstrip(".").lower() or None

    if paths:
        files = [q for q in (Path(x) for x in paths) if q.exists()]
        if not files:
            raise ValueError("这些文件不在了")
        d = files[0].parent
        mode = body.get("sort") or "name"
        if mode == "manual":
            pass
        elif mode == "time":
            files.sort(key=lambda q: q.stat().st_mtime)
        elif mode == "size":
            files.sort(key=lambda q: q.stat().st_size)
        else:
            files.sort(key=F._nat_key)
    else:
        root = folders[0] if folders else folder
        if not root:
            raise ValueError("还没选文件夹")
        root_p = Path(root).expanduser()
        if not root_p.is_dir():
            raise ValueError(f"不是文件夹：{root_p}")
        # 只列这一层：拖进来的是「一堆文件夹的母文件夹」，要改的是那些子文件夹，
        # 不是再往里钻到每个子文件夹里的照片
        files = [p for p in root_p.iterdir() if p.is_file() or p.is_dir()]
        if only:
            files = [p for p in files if p.is_file()
                     and p.suffix.lower().lstrip(".") == only]
        d = root_p
        mode = body.get("sort") or "name"
        if mode == "time":
            files.sort(key=lambda q: q.stat().st_mtime)
        elif mode == "size":
            files.sort(key=lambda q: q.stat().st_size)
        else:
            files.sort(key=F._nat_key)
    if not files:
        raise ValueError("这个文件夹里没有文件")

    plan = []
    for f, nm in zip(files, names):
        if f.is_dir():
            dst = f.with_name(nm)          # 文件夹不加后缀，名字里带点也不动它
        else:
            dst = f.with_name(nm if Path(nm).suffix else nm + f.suffix)
        if dst.name != f.name:
            plan.append((f, dst))

    rows = []
    for src, dst in plan:
        try:
            st = src.stat()
            size, mtime = st.st_size, int(st.st_mtime)
        except OSError:
            size, mtime = 0, 0
        rows.append({
            "path": str(src),
            "old": src.name,
            "new": dst.name,
            "conflict": dst.exists() and not _same(dst, src),
            "same": dst.name == src.name,
            "size": size,
            "mtime": mtime,
            "thumb": src.suffix.lower() in _IMG,
        })

    bad = sum(1 for r in rows if r["conflict"])
    note = f"名字 {len(names)} 个 → 这边 {len(files)} 个"
    if len(names) < len(files):
        note += f"；名字不够，最后 {len(files) - len(names)} 个不动"
    elif len(names) > len(files):
        note += f"；多出 {len(names) - len(files)} 个名字用不上"
    if bad:
        note += f"；{bad} 个新名字已经被占了"
    _con_write(f'\n> rename bylist → {d}  （{len(rows)} 个）\n')
    return {"count": len(rows), "rows": rows[:500], "truncated": len(rows) > 500,
            "folder": str(d), "dirs": 1, "note": note, "bad": bool(bad)}


def api_rename_preview(body):
    d, plan = _rename_plan(body)
    _con_write(f'\n> rename preview "{d}"  （预计改 {len(plan)} 个）\n')
    rows = []
    for src, dst in plan:
        try:
            st = src.stat()
            size, mtime = st.st_size, int(st.st_mtime)
        except OSError:
            size, mtime = 0, 0
        rows.append({
            "path": str(src),
            "old": src.name,
            "new": dst.name,
            "conflict": dst.exists() and not _same(dst, src),
            "same": dst.name == src.name,
            "size": size,
            "mtime": mtime,
            "thumb": src.suffix.lower() in _IMG,
        })
    return {"count": len(rows), "rows": rows[:500], "truncated": len(rows) > 500,
            "folder": str(d), "dirs": len({str(r["path"]).rsplit("\\", 1)[0] for r in rows})}


def api_rename_apply(body):
    d, plan = _rename_plan(body)
    _con_write(f'\n> rename apply "{d}"  （{len(plan)} 个）\n')
    bad = [dst.name for src, dst in plan if dst.exists() and not _same(dst, src)]
    if bad:
        raise ValueError("这些新名字已经有文件了，先挪开：" + "、".join(bad[:5]))
    todo = [(s, t) for s, t in plan if str(s) != str(t) or not _same(s, t)]
    # 一步改到位：冲突已经在上面的 bad 检查里拦住了，没必要先改成 __ft_tmp__ 再改第二遍。
    # 两段式在「桌面被重定向 / 目录联接」的机器上偶尔会报"找不到路径"，
    # 还会把文件临时改成一个谁都不认识的名字，中途失败就留在那儿了。
    done, failed = 0, []
    for src, dst in todo:
        try:
            if not src.exists():
                failed.append(f"{src.name}（原文件已经被挪走了）")
                continue
            Path(F._lp(str(src))).rename(F._lp(str(dst)))
            done += 1
        except OSError as exc:
            failed.append(f"{src.name}（{exc}）")
    msg = f"改好 {done} 个"
    if not todo:
        msg = "名字本来就是这样的，没动"
    if failed:
        msg += "\n没改成：" + "、".join(failed)
    # 把改名后的新路径带回去，界面就不用再拿旧路径去问"还在不在"
    return {"log": msg, "paths": [str(dst) for _s, dst in todo if dst.exists()]}


_HEAD_WORDS = {"序号", "编号", "no", "id", "index", "工号", "电话", "手机", "部门",
               "岗位", "单位", "日期", "备注"}
_NAME_WORDS = {"姓名", "名字", "名称", "新名", "新名字", "文件名", "标题",
               "name", "newname", "new_name", "filename", "file_name", "title"}


def _xls_load(body):
    """把表格读成二维表。xlsx 走标准库解 zip，不依赖 openpyxl。"""
    raw = (body.get("file") or "").strip().strip('"')
    if not raw:
        raise ValueError("没给表格")
    f = Path(raw).expanduser()
    if not f.is_file():
        raise ValueError(f"找不到：{Path(raw).name}")
    ext = f.suffix.lower()
    if ext not in (".xlsx", ".xlsm", ".csv", ".txt"):
        raise ValueError("只认 xlsx / csv")
    try:
        table = F.read_table_auto(f, body.get("sheet") or None)
    except Exception as exc:
        raise ValueError(f"表格读不出来：{exc}")
    if not table:
        raise ValueError("表格是空的")
    return f, table


def _xls_head(table):
    """第一行是不是表头：有几列，且至少一列写着序号/姓名这类词。"""
    first = [c.strip() for c in table[0]]
    words = _HEAD_WORDS | _NAME_WORDS
    hits = sum(1 for c in first if c and c.lower() in words)
    return hits > 0 and len([c for c in first if c]) >= 2


def _cell_ref(text):
    """把 A2 / B / D12 拆成 (列序号0起, 行号1起)。拆不了返回 None。"""
    m = re.fullmatch(r"\s*([A-Za-z]{1,3})\s*(\d*)\s*", text or "")
    if not m:
        return None
    col = 0
    for ch in m.group(1).upper():
        col = col * 26 + (ord(ch) - 64)
    row = int(m.group(2)) if m.group(2) else None
    return col - 1, row


def api_xls_cells(body):
    """按单元格范围读名字：从 A2 读到 A40。不填就从头 / 到本列末尾。"""
    f, table = _xls_load(body)
    raw_from = (body.get("from") or "").strip()
    raw_to = (body.get("to") or "").strip()

    start_col, start_row = (0, 1)
    if raw_from:
        ref = _cell_ref(raw_from)
        if not ref:
            raise ValueError(f"「{raw_from}」看不懂，写成 A2 这样")
        start_col, r = ref
        start_row = r or 1

    end_row = None
    if raw_to:
        ref = _cell_ref(raw_to)
        if not ref:
            raise ValueError(f"「{raw_to}」看不懂，写成 A13 这样")
        end_col, r = ref
        end_row = r
        if end_col != start_col:
            raise ValueError(f"开始是 {raw_from.upper() or 'A1'}、结束是 {raw_to.upper()}，"
                             f"两格不在同一列，改成同一列再试")

    data = table[start_row - 1: (end_row if end_row else len(table))]
    names, blanks, where_rows = [], 0, []
    for ri, r in enumerate(data, start=start_row):
        v = r[start_col].strip() if start_col < len(r) else ""
        if v:
            names.append(v)
            where_rows.append(ri)
        else:
            blanks += 1

    letter = chr(65 + start_col) if start_col < 26 else f"第{start_col + 1}列"
    where = f"{letter}{start_row} 到 {letter}{end_row}" if end_row else f"{letter}{start_row} 到本列末尾"
    note = f"{where}：{len(names)} 个名字"
    if blanks:
        note += f"，跳过 {blanks} 个空格"
    if not names:
        raise ValueError(f"{where} 这一段里没有名字")
    return {"names": names[:3000], "count": len(names), "note": note,
            "file": str(f), "col": start_col}


def api_xlsnames(body):
    """读表格某一列的名字。不指定列就取第一列。"""
    f, table = _xls_load(body)
    has_head = _xls_head(table)
    data = table[1:] if has_head else table
    raw_col = body.get("col")
    idx = 0
    if raw_col is not None and str(raw_col).strip() != "":
        try:
            idx = int(raw_col)
        except ValueError:
            raise ValueError("列的编号不对")
    names = []
    for r in data:
        if idx < len(r):
            v = r[idx].strip()
            if v:
                names.append(v)
        if len(names) >= 3000:
            break
    if not names:
        raise ValueError(f"第 {idx + 1} 列是空的")
    return {"names": names, "count": len(names), "file": str(f), "col": idx}


def api_bindexport(body):
    """把界面上这份清单导出成 Excel（序号 / 照片名称 / 结论）。"""
    rows = body.get("rows") or []
    if not isinstance(rows, list) or not rows:
        raise ValueError("这份清单是空的，没得导")
    folder = (body.get("folder") or "").strip()
    import time as _t
    dir_raw = (body.get("outDir") or "").strip()
    base = Path(dir_raw).expanduser() if dir_raw else Path.home()
    try:
        if not base.is_dir():
            base = Path.home()
    except Exception:
        base = Path.home()
    out = str(base / ("装订检测_%s.xlsx" % _t.strftime("%Y%m%d_%H%M%S")))
    path = F.bind_export_xlsx(rows, out, folder=folder)
    return {"ok": True, "path": path}


def api_bindpage(body):
    """装订检测右栏的整页预览：按文件名+页码现场渲染。"""
    raw = (body.get("p") or "").strip()
    if not raw:
        return None
    try:
        n = int(str(body.get("n") or "1"))
    except Exception:
        n = 1
    return F.bind_page_png(raw, n)


def api_thumb(body):
    """预览里的缩略图。只回图片，别的一律 204，前端自己画占位。"""
    raw = (body.get("p") or "").strip()
    if not raw:
        raise ValueError("没给路径")
    f = Path(raw)
    if not f.is_file() or f.suffix.lower() not in _IMG:
        return None
    if f.stat().st_size > 6 * 1024 * 1024:
        return None
    return f


def _pick_folder_native(title: str) -> tuple[str, str]:
    """用 ctypes 直接调系统的 IFileOpenDialog 选文件夹。

    返回 ("ok", 路径) / ("cancel", "") / ("fail", 原因)。
    比"起一个 PowerShell 再现场编译 C#"快一个数量级（毫秒 vs 两三秒），
    而且取消就是取消，不会再多弹一个框。只在 Windows 上可用。
    """
    try:
        import ctypes
        import uuid
    except Exception as exc:
        return ("fail", f"ctypes 不可用：{exc}")

    try:
        ole32 = ctypes.OleDLL("ole32")
        user32 = ctypes.WinDLL("user32", use_last_error=True)
        user32.GetForegroundWindow.restype = ctypes.c_void_p
        ole32.CLSIDFromString.argtypes = [ctypes.c_wchar_p, ctypes.c_void_p]
        ole32.CoCreateInstance.argtypes = [ctypes.c_void_p, ctypes.c_void_p, ctypes.c_ulong,
                                           ctypes.c_void_p, ctypes.c_void_p]
        ole32.CoCreateInstance.restype = ctypes.c_long
        ole32.CoInitializeEx.argtypes = [ctypes.c_void_p, ctypes.c_ulong]
        ole32.CoInitializeEx.restype = ctypes.c_long
        ole32.CoTaskMemFree.argtypes = [ctypes.c_void_p]
    except Exception as exc:
        return ("fail", f"系统组件不可用：{exc}")

    class GUID(ctypes.Structure):
        _fields_ = [("Data1", ctypes.c_ulong), ("Data2", ctypes.c_ushort),
                    ("Data3", ctypes.c_ushort), ("Data4", ctypes.c_ubyte * 8)]

    def guid_of(text: str) -> GUID:
        g = GUID()
        ole32.CLSIDFromString(ctypes.c_wchar_p("{%s}" % uuid.UUID(text)), ctypes.byref(g))
        return g

    clsid = guid_of("DC1C5A9C-E88A-4dde-A5A1-60F82A20AEF7")     # FileOpenDialog
    iid = guid_of("d57c7288-d4ad-4768-be02-9d969532d960")       # IFileOpenDialog

    inited = False
    try:
        hr = ole32.CoInitializeEx(None, 2)                      # STA
        inited = True
        if (hr & 0xFFFFFFFF) == 0x80010106:                     # 线程已经是 MTA
            return ("fail", "线程不是 STA")
        punk = ctypes.c_void_p()
        if ole32.CoCreateInstance(ctypes.byref(clsid), None, 1,   # INPROC_SERVER
                                  ctypes.byref(iid), ctypes.byref(punk)) != 0 or not punk:
            return ("fail", "创建对话框失败")

        vt = ctypes.cast(punk, ctypes.POINTER(ctypes.POINTER(ctypes.c_void_p)))[0]

        def call(index, argtypes, *args):
            proto = ctypes.WINFUNCTYPE(ctypes.c_long, ctypes.c_void_p, *argtypes)
            return proto(vt[index])(punk, *args)

        call(9, [ctypes.c_uint], 0x20 | 0x40 | 0x800)   # 只能选文件夹 / 真实路径 / 必须存在
        call(17, [ctypes.c_wchar_p], title)             # SetTitle
        hr = call(3, [ctypes.c_void_p], user32.GetForegroundWindow())   # Show
        h = hr & 0xFFFFFFFF
        if (h & 0xFFFF) == 0x04C7:                       # 用户点了取消（含几种取消码）
            return ("cancel", "")
        if hr != 0:
            return ("fail", f"Show 失败 0x{h:08X}")

        item = ctypes.c_void_p()
        if call(20, [ctypes.POINTER(ctypes.c_void_p)], ctypes.byref(item)) != 0 or not item:
            return ("cancel", "")
        try:
            svt = ctypes.cast(item, ctypes.POINTER(ctypes.POINTER(ctypes.c_void_p)))[0]
            buf = ctypes.c_void_p()
            proto = ctypes.WINFUNCTYPE(ctypes.c_long, ctypes.c_void_p,
                                       ctypes.c_uint, ctypes.POINTER(ctypes.c_void_p))
            proto(svt[5])(item, 0x80058000, ctypes.byref(buf))   # SIGDN_FILESYSPATH
            path = ctypes.wstring_at(buf.value) if buf and buf.value else ""
            if buf:
                ole32.CoTaskMemFree(buf)
            return ("ok", path) if path else ("fail", "没拿到路径")
        finally:
            rel = ctypes.WINFUNCTYPE(ctypes.c_ulong, ctypes.c_void_p)
            rel_ = ctypes.cast(item, ctypes.POINTER(ctypes.POINTER(ctypes.c_void_p)))[0]
            rel(rel_[2])(item)                                     # Release
    except Exception as exc:
        return ("fail", f"{type(exc).__name__}: {exc}")
    finally:
        if inited:
            try:
                ole32.CoUninitialize()
            except Exception:
                pass


def api_pick(body):
    """调 Windows 自己的选择框。

    两个坑都踩过了，这里一并处理：
    1. 老对话框没有 owner 会跑到 Edge 窗口后面，用户以为没反应 —— 选文件/另存为
       挂一个透明置顶 owner。
    2. 「选择文件夹」走 ctypes 直调 IFileOpenDialog：毫秒级、系统新式界面、
       取消就是取消（以前的 PowerShell 三层兜底会导致"关掉一个又冒一个"）。
    另外整段脚本改成 base64 传参，中文描述和中文路径都不会被命令行编码搞乱。
    """
    kind = body.get("kind") or "folder"
    if os.name != "nt":
        raise ValueError("这里不是 Windows，选不了")

    import base64 as _b64
    import subprocess

    owner = (
        "$o=New-Object System.Windows.Forms.Form;"
        "$o.TopMost=$true;$o.ShowInTaskbar=$false;$o.FormBorderStyle='None';"
        "$o.Size=New-Object System.Drawing.Size(2,2);"
        "$o.StartPosition='CenterScreen';$o.Opacity=0;"
        "[void]$o.Show();"
    )

    if kind == "save":
        body_ps = (owner +
                   "$d=New-Object System.Windows.Forms.SaveFileDialog;"
                   "$d.Title='保存为';"
                   "$d.Filter='保险柜|*.fvault|所有文件|*.*';"
                   "$d.DefaultExt='fvault';"
                   "if($d.ShowDialog($o) -eq 'OK'){[Console]::Out.Write($d.FileName)};"
                   "$o.Close()")
    elif kind == "folder":
        # 先走原生 COM（毫秒级，系统新式对话框）。只有它整条不通时才退回 PowerShell。
        state, val = _pick_folder_native("选择文件夹")
        if state == "ok" and val:
            try:
                sz = Path(val).stat().st_size
            except OSError:
                sz = 0
            return {"paths": [val], "sizes": [sz], "cancel": False}
        if state == "cancel":
            return {"paths": [], "sizes": [], "cancel": True}
        # 到这里说明原生调用真的不通（极少数精简系统），退回 PowerShell，
        # 而且只弹一个框：取消就是取消，不再"关掉一个又冒一个"。
        body_ps = (
            "$p=$null;"
            "try{"
            "  $d2=New-Object System.Windows.Forms.FolderBrowserDialog;"
            "  $d2.Description='选择文件夹';$d2.ShowNewFolderButton=$true;"
            "  if($d2.ShowDialog() -eq 'OK'){$p=$d2.SelectedPath}"
            "}catch{};"
            "if($p){[Console]::Out.Write($p)}")
    else:
        ext = (body.get("ext") or "").strip().lstrip(".")
        flt = "所有文件|*.*"
        if ext:
            pats = ";".join("*." + e.strip().lstrip(".") for e in ext.split(",") if e.strip())
            flt = f"{ext.upper()}|{pats}|所有文件|*.*"
        body_ps = (owner +
                   "$d=New-Object System.Windows.Forms.OpenFileDialog;"
                   "$d.Title='选择文件';"
                   f"$d.Filter='{flt}';"
                   "$d.Multiselect=$true;"
                   "if($d.ShowDialog($o) -eq 'OK'){[Console]::Out.Write(($d.FileNames -join \"`n\"))};"
                   "$o.Close()")

    script = ("$ErrorActionPreference='Stop'\r\n"
              "[Console]::OutputEncoding=[Text.Encoding]::UTF8\r\n"
              "Add-Type -AssemblyName System.Windows.Forms\r\n"
              + body_ps + "\r\n")
    b64 = _b64.b64encode(script.encode("utf-16-le")).decode("ascii")
    try:
        r = subprocess.run(["powershell", "-NoProfile", "-STA", "-NoLogo", "-NonInteractive",
                            "-ExecutionPolicy", "Bypass", "-EncodedCommand", b64],
                           capture_output=True, timeout=600,
                           creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0))
    except Exception as exc:
        raise ValueError(f"选择框没弹出来：{exc}")

    out = (r.stdout or b"").decode("utf-8", "replace").strip()
    err = (r.stderr or b"").decode("utf-8", "replace").strip()
    # 只认真正存在的路径：PowerShell 偶尔往 stdout 漏的 True、类型名之类一律不算
    paths = []
    for x in out.splitlines():
        x = x.strip().strip('"')
        if not x:
            continue
        if kind == "save":
            if "\\" in x or "/" in x:
                paths.append(x)
        elif Path(x).exists():
            paths.append(x)

    if not paths and err:
        first = next((l for l in err.splitlines() if l.strip()), "")
        raise ValueError("选择框没弹出来：" + first[:200])

    sizes = []
    for one in paths:
        try:
            sizes.append(Path(one).stat().st_size)
        except OSError:
            sizes.append(0)
    return {"paths": paths, "sizes": sizes, "cancel": not paths}


# ---------- 拆分 ----------
def api_pdfsplit(body):
    f = (body.get("file") or "").strip()
    if not f or not Path(f).exists():
        raise ValueError("先选一个 PDF")
    pages = (body.get("pages") or "").strip() or None
    every = int(body.get("every") or 0)
    out = (body.get("out") or "").strip() or None
    pw = (body.get("password") or "").strip()

    # 加密的 PDF 不提前问：先探一下，是加密的就回去要密码，前端弹框
    if not pw:
        try:
            from pypdf import PdfReader
            if PdfReader(f).is_encrypted:
                return {"need_password": True, "names": [Path(f).name], "log": "", "out": None}
        except Exception:
            pass       # 探不出来就照常往下试，真打不开再报

    mode = (body.get("mode") or "auto").strip().lower()
    if mode not in ("auto", "bookmark", "heading", "pages"):
        mode = "auto"
    log = _clean_log(call(F.cmd_pdf_split, file=f, pages=pages,
                          every=every or 1, out=out, password=pw or None,
                          mode=mode))
    low = log.lower()
    if pw and ("密码" in log and ("错" in log or "不对" in log or "失败" in log)
               or "wrong password" in low or "incorrect password" in low
               or "encrypted" in low and "密码" not in log):
        return {"need_password": True, "names": [Path(f).name], "wrong": True, "log": log}
    return {"need_password": False, "log": log, "out": _out_from_log(log)}


# ---------- Word 拆分（智能 / 按页 / 按标记） ----------
# 结论行里的产物路径两种写法：老命令是「位置：/x/y」，新命令是「→ /x/y」
_PATH_RE = re.compile(
    r"(?:输出|位置|解到|存到|放进|建好了|已拆成[^→]*?)[：:]?\s*(?:→\s*)?(/[^\s].*?|[A-Za-z]:\\[^\s].*?)\s*$",
    re.M)


def _out_from_log(log, extra=None):
    """后端各命令的结论行里带产物路径（「位置：/x/y」「输出：/x/y」），捞出来给前端做「打开所在位置」。"""
    m = _PATH_RE.search(log or "")
    if m:
        return m.group(1).strip(" （(")
    return extra


def api_wordsplit(body):
    f = (body.get("file") or "").strip()
    if not f or not Path(f).exists():
        raise ValueError("先选一个 Word 文档（.docx）")
    mode = (body.get("mode") or "auto").strip().lower()
    pages = (body.get("pages") or "").strip()
    marker = (body.get("marker") or "").strip()
    out = (body.get("out") or "").strip() or None
    kw = {"file": f, "mode": mode, "out": out, "prefix": None}
    if mode == "pages":
        # 页码留空 = 每页拆一份（最常用的用法，不该拦着让人先想填什么）
        nums = [int(x) for x in re.split(r"[,，、;；\s]+", pages) if x.strip().isdigit()]
        kw["pages_list"] = nums
    elif mode in ("marker", "mark"):
        kw["mode"] = "marker"
        kw["marks_list"] = [x for x in re.split(r"[，、,\n]+", marker) if x.strip()] or ["拆分"]
    try:
        log = _clean_log(call(F.cmd_word_split, **kw))
    except RuntimeError as exc:
        raise ValueError(str(exc))
    return {"log": log, "out": _out_from_log(log)}


# ---------- Excel 拆分（按列值 / 每 N 行 / 每张工作表） ----------
def api_xlssplit(body):
    f = (body.get("file") or "").strip()
    if not f or not Path(f).exists():
        raise ValueError("先选一个 Excel 文件（.xlsx）")
    kw = {
        "file": f,
        "mode": (body.get("mode") or "col").strip().lower(),
        "out": (body.get("out") or "").strip() or None,
        "col": (body.get("col") or "A").strip() or "A",
        "every": int(body.get("every") or 20),
        "header": int(body.get("header") or 1),
        "sheet": (body.get("sheet") or "").strip() or None,
    }
    log = _clean_log(call(F.cmd_xlsx_split, **kw))
    return {"log": log, "out": _out_from_log(log)}


# ---------- 转 PDF ----------
def api_topdf(body):
    paths = [x for x in (body.get("paths") or []) if str(x).strip()]
    if not paths:
        raise ValueError("先把 Word / Excel / PPT 加进来")
    # 一次全给过去：省掉每个文件起一遍解释器的开销，日志也只收一条
    return {"log": _clean_log(call(F.cmd_topdf, dir=paths))}


# ---------- 文本编码 ----------
def api_enc_detect(body):
    """拖进来先把编码说清楚：是啥编码、凭啥这么判、多大、能不能转。"""
    raw = [str(x).strip() for x in (body.get("paths") or []) if str(x).strip()]
    out = []
    for one in raw:
        q = Path(one).expanduser()
        item = {"path": str(q), "name": q.name}
        try:
            if not q.is_file():
                item.update({"ok": False, "error": "不是文件"})
                out.append(item)
                continue
            size = q.stat().st_size
            with q.open("rb") as fh:
                head = fh.read(1 << 20)      # 1 MB 足够判
            enc, why = F.detect_encoding(head)
            if enc.startswith("utf-16") or enc.startswith("utf-32"):
                binary = False          # 这些编码本身自带大量 0x00，不算二进制
            else:
                ctrl = sum(1 for b in head if b < 9 or 13 < b < 32)
                binary = len(head) > 0 and ctrl / len(head) > 0.03
            preview = ""
            try:
                # 用和解码判定同一套逻辑取预览，否则界面会出现
                # "结论说能转、预览却是方块"这种自相矛盾
                _bd = F.best_decode(head)
                _txt = _bd[0] if _bd else head.decode(enc, errors="replace")
                preview = _txt[:70].replace("\r", " ").replace("\n", " ")
            except Exception:
                pass
            # 该不该转、转成什么，由程序判断后直接告诉用户，
            # 不再丢一个编码下拉框让人自己挑
            adv = F.enc_advise(q, enc, why, head) if not binary else {
                "verdict": "binary", "target": "",
                "say": "这不是纯文本（像是程序或压缩数据），改了会坏，先别动它。"}
            suggest = adv.get("target", "")
            if binary:
                preview = ""
            item.update({
                "ok": True, "enc": enc, "why": why, "size": size,
                "binary": binary, "preview": preview.strip(),
                "suggest": suggest, "empty": size == 0,
                "verdict": adv.get("verdict", "fix"),
                "say": adv.get("say", ""),
            })
        except Exception as exc:
            item.update({"ok": False, "error": str(exc)})
        out.append(item)
    return {"files": out}


def api_enc(body):
    paths = [x for x in (body.get("paths") or []) if str(x).strip()]
    if not paths:
        raise ValueError("先把文本文件加进来")
    convert = bool(body.get("convert"))
    to = (body.get("to") or "auto").strip()
    nl = (body.get("newline") or "keep").strip()
    if to != "auto":
        log = call(F.cmd_enc, paths=paths, convert=convert, to=to, newline=nl)
        return {"log": _clean_log(log)}

    # 自动：一个一个看，各自决定转到哪去；已经不用转的就跳过
    chunks: list[str] = []
    done = skipped = failed = 0
    for one in paths:
        q = Path(one).expanduser()
        try:
            head = q.open("rb").read(1 << 20)
        except Exception as exc:
            chunks.append(f"[跳过] {q.name}：读不了（{exc}）")
            failed += 1
            continue
        enc, why = F.detect_encoding(head)
        adv = F.enc_advise(q, enc, why, head)
        if adv.get("verdict") not in ("fix", "rescue") or not adv.get("target"):
            chunks.append(f"[不用动] {q.name}：{adv.get('say', '')}")
            skipped += 1
            continue
        try:
            chunks.append(call(F.cmd_enc, paths=[str(q)], convert=True,
                               to=adv["target"], newline=nl))
            done += 1
        except Exception as exc:
            chunks.append(f"[没转成] {q.name}：{exc}")
            failed += 1
    head_line = f"修好 {done} 个"
    if skipped:
        head_line += f"，{skipped} 个本来就不用转"
    if failed:
        head_line += f"，{failed} 个没做成"
    return {"log": head_line + "\n" + "\n".join(chunks), "auto": True}


def api_compare(body):
    """单文件走校对；两个文件走对比。只出面板数据，不产报告文件。"""
    a = (body.get("a") or body.get("file") or "").strip().strip('"')
    b = (body.get("b") or "").strip().strip('"')
    if not a:
        raise ValueError("先选要处理的文件")
    if not Path(a).exists():
        raise ValueError(f"这个文件找不到：{Path(a).name}")

    # 校对勾选框：body.checks 可为数组，或 {key: true} 的对象；给了就用，没给走全量
    raw_checks = body.get("checks")
    if isinstance(raw_checks, dict):
        checks = [k for k, v in raw_checks.items() if v]
    elif isinstance(raw_checks, list):
        checks = [str(x) for x in raw_checks if str(x).strip()]
    else:
        checks = []
    if not checks:
        checks = list(F._PR_CHECKS)      # 一个都没勾就按全部规则走

    # 只有一个文件 → 校对；给了第二个文件 → 对比
    # 两边都只在内存里算差异、喂给面板，不往人家文件夹里丢报告 docx。
    # 唯一落盘的产物是面板上点「完成」生成的那份（已校对）副本。
    if not b:
        try:
            pv = F.proofread_view(Path(a), set(checks), ext=True)
        except Exception as exc:
            raise ValueError(f"没校对成：{exc}")
        n = len(pv.get("issues") or [])
        log = f" 校对：{Path(a).name}\n"
        log += f" 共 {n} 处需留意" if n else " 未发现明显问题"
        return {"log": log, "report": "", "marked": "", "mark_origin": False,
                "style": "proofread", "fallback": "", "out": "", "preview": pv}

    if not Path(b).exists():
        raise ValueError(f"右边这个文件找不到：{Path(b).name}")
    # 差异只取数不写文件；标注版/清单那些 docx 已按用户要求拿掉
    dv = F.compare_view(Path(a), Path(b))
    if not dv:
        raise ValueError("两边不是同一种文件（或有一份读不了），换同类型的两份再比")
    dv["a_path"] = str(a)
    dv["b_path"] = str(b)
    n = dv.get("total") or 0
    log = f" 正在对比：{Path(a).name}  ⇄  {Path(b).name}\n"
    log += f" 共 {n} 处差异" if n else " 两边一样，没找出差异"
    return {"log": log, "report": "", "marked": "", "style": "panel",
            "fallback": "", "out": "", "openFile": "", "diffview": dv}


def api_delete_preview(body):
    """删除前预览：文件级统计数量/大小；文档级读段落/表格行列结构。"""
    if body.get("file"):
        f = Path(str(body["file"]).strip().strip('"')).expanduser()
        if not f.is_file():
            raise ValueError(f"找不到：{f.name}")
        return {"structure": F._doc_structure(f)}
    files = [str(x).strip().strip('"') for x in (body.get("files") or [])]
    files = [x for x in files if x]
    if not files:
        raise ValueError("先选要删除的文件或文件夹")
    res = F._trash_items([Path(x) for x in files], dry_run=True)
    return {"result": res}


def api_delete(body):
    """执行删除。文件级进回收站；文档级出副本、保留原件。"""
    files = [str(x).strip().strip('"') for x in (body.get("files") or [])]
    files = [x for x in files if x]
    if files:
        res = F._trash_items([Path(x) for x in files], dry_run=False)
        lines = []
        for it in res["items"]:
            if it["ok"]:
                kind = "文件夹" if it["is_dir"] else "文件"
                lines.append(f"{kind}：{it['name']}")
            else:
                lines.append(f"跳过：{it['name']}（{it['msg']}）")
        log = "\n".join(lines) + \
            f"\n完成：删除 {res['deleted']} 项，跳过 {res['skipped']} 项（均可在回收站还原）"
        return {"log": _clean_log(log), "result": res}

    f = (body.get("file") or "").strip().strip('"')
    if not f:
        raise ValueError("先选要处理的文件")
    p = Path(f).expanduser()
    if not p.is_file():
        raise ValueError(f"找不到：{p.name}")
    out = (body.get("out") or "").strip()
    out_p = Path(out) if out else p.with_name(p.stem + "_已删除" + p.suffix)
    target = (body.get("target") or "").strip()
    res = F._delete_doc(p, body.get("axis") or "rows", target, out_p)
    log = f"已生成副本：{res['out']}（原件保留）"
    if res.get("bad"):
        log += f"\n这些序号没识别出来：{', '.join(res['bad'])}"
    if res.get("unmerged"):
        log += f"\n解除了 {res['unmerged']} 处合并单元格"
    if res.get("cleared"):
        log += f"\n清空了 {res['cleared']} 个单元格的内容"
    return {"log": _clean_log(log), "result": res}


def api_clean_preview(body):
    """清理维护预览：列出空文件夹 / 临时残留，不删。"""
    raw = (body.get("path") or "").strip().strip('"')
    if not raw:
        raise ValueError("还没选文件夹")
    p = Path(raw).expanduser()
    if not p.is_dir():
        raise ValueError(f"不是文件夹：{p}")
    what = {w.strip() for w in (body.get("what") or "junk,empty").split(",") if w.strip()}
    include_junk = "junk" in what
    include_empty = "empty" in what
    coll = F._collect_cleanup(p, include_junk, include_empty)
    junk_all = coll["junk_files"]
    empty_all = coll["empty_dirs"]
    # 只回前 3 条示例，总数放 summary，避免一次摊开成百上千/十几万条明细
    junk_files = [{"name": x.name, "path": str(x)} for x in junk_all[:3]]
    empty_dirs = [{"name": (x.name or str(x)), "path": str(x)} for x in empty_all[:3]]
    return {"junk_files": junk_files, "empty_dirs": empty_dirs,
            "summary": {"junk": len(junk_all), "empty": len(empty_all)}}


# 清理跑起来可能很久（十几万项），放后台线程跑，前端靠轮询把
# 「共多少项 / 已清理多少项」实时写进运行记录，不再干等着转圈。
# 注意：不能叫 ok —— 接口返回里的 ok 是"请求成功"的意思，跟清理了几项会打架
_CLEAN_JOB = {"running": False, "stage": "", "total": 0, "done": 0, "name": "",
              "seen": 0, "cleaned": 0, "skip": 0, "log": "", "error": ""}
_CLEAN_LOCK = threading.Lock()


def api_clean_start(body):
    raw = (body.get("path") or "").strip().strip('"')
    if not raw:
        raise ValueError("还没选文件夹")
    p = Path(raw).expanduser()
    if not p.is_dir():
        raise ValueError(f"不是文件夹：{p}")
    what = {w.strip() for w in (body.get("what") or "junk,empty").split(",") if w.strip()}
    include_junk = "junk" in what
    include_empty = "empty" in what

    with _CLEAN_LOCK:
        if _CLEAN_JOB["running"]:
            raise ValueError("上一次清理还没跑完，等它结束再来")
        _CLEAN_JOB.update(running=True, stage="scan", total=0, done=0,
                          name="", seen=0, cleaned=0, skip=0, log="", error="")

    def work() -> None:
        try:
            def scan_prog(seen, _t, nm):
                _CLEAN_JOB.update(seen=seen, name=nm or "")

            items: list = []
            deleted = skipped = 0

            # 第一段：先收残留文件
            coll = F._collect_cleanup(p, include_junk, False, progress=scan_prog)
            junk = list(coll["junk_files"])
            _CLEAN_JOB.update(stage="clean", total=len(junk), done=0, name="")
            if junk:
                r1 = F._trash_items(
                    junk, dry_run=False,
                    progress=lambda d, t, nm: _CLEAN_JOB.update(done=d, total=t, name=nm or ""))
                items += r1["items"]
                deleted += r1["deleted"]
                skipped += r1["skipped"]

            # 第二段：残留清掉之后再判空目录 —— 这样点一次就能收到位，
            # 不用先清残留、再点一次清那些刚变空的文件夹。
            if include_empty:
                _CLEAN_JOB.update(stage="scan", name="", seen=0)
                c2 = F._collect_cleanup(p, False, True, progress=scan_prog)
                empties = list(c2["empty_dirs"])
                _CLEAN_JOB.update(stage="clean",
                                  total=deleted + skipped + len(empties),
                                  done=deleted + skipped, name="")
                if empties:
                    base = deleted + skipped
                    r2 = F._trash_items(
                        empties, dry_run=False,
                        progress=lambda d, t, nm: _CLEAN_JOB.update(
                            done=base + d, total=base + t, name=nm or ""))
                    items += r2["items"]
                    deleted += r2["deleted"]
                    skipped += r2["skipped"]

            lines = []
            for it in items:
                if it["ok"]:
                    kind = "文件夹" if it["is_dir"] else "残留"
                    lines.append(f"{kind}：{it['name']}")
                else:
                    lines.append(f"跳过：{it['name']}（{it['msg']}）")
            log = "\n".join(lines) + \
                f"\n完成：清理 {deleted} 项，跳过 {skipped} 项（均可在回收站还原）"
            _CLEAN_JOB.update(cleaned=deleted, skip=skipped, log=_clean_log(log))
        except Exception as exc:
            _CLEAN_JOB["error"] = str(exc)
        finally:
            _CLEAN_JOB["stage"] = "done"
            _CLEAN_JOB["running"] = False

    threading.Thread(target=work, daemon=True).start()
    return {"ok": True, "started": True}


def api_clean_progress(body):
    out = {k: _CLEAN_JOB[k] for k in
           ("running", "stage", "total", "done", "name", "seen", "cleaned", "skip", "log", "error")}
    out["ok"] = True
    return out


def api_clean(body):
    """执行清理：命中项进回收站，可还原。"""
    raw = (body.get("path") or "").strip().strip('"')
    if not raw:
        raise ValueError("还没选文件夹")
    p = Path(raw).expanduser()
    if not p.is_dir():
        raise ValueError(f"不是文件夹：{p}")
    what = {w.strip() for w in (body.get("what") or "junk,empty").split(",") if w.strip()}
    include_junk = "junk" in what
    include_empty = "empty" in what
    coll = F._collect_cleanup(p, include_junk, include_empty)
    targets = list(coll["junk_files"]) + list(coll["empty_dirs"])
    res = F._trash_items(targets, dry_run=False)
    lines = []
    for it in res["items"]:
        if it["ok"]:
            kind = "文件夹" if it["is_dir"] else "残留"
            lines.append(f"{kind}：{it['name']}")
        else:
            lines.append(f"跳过：{it['name']}（{it['msg']}）")
    log = "\n".join(lines) + \
        f"\n完成：清理 {res['deleted']} 项，跳过 {res['skipped']} 项（均可在回收站还原）"
    return {"log": _clean_log(log), "result": res}


def api_diskfree(body):
    """取所在盘剩余空间，侧栏信息区显示。读不到就给 0，前端降级成 —。"""
    import shutil
    target = Path((body.get("path") or "").strip()).expanduser() if body.get("path") else Path.home()
    if not target.exists():
        target = Path.home()
    try:
        total, _used, free = shutil.disk_usage(str(target))
        return {"free": free, "total": total, "root": str(target)}
    except OSError:
        return {"free": 0, "total": 0, "root": str(target)}


def api_fill(body):
    f = (body.get("file") or "").strip()
    if not f or not Path(f).exists():
        raise ValueError("先选源文件（.docx 或 .xlsx）")
    log = call(F.cmd_fill, file=f,
               into=(body.get("into") or "").strip() or None,
               headers=(body.get("headers") or "").strip() or None,
               map=(body.get("map") or "").strip() or None,
               out=(body.get("out") or "").strip() or None,
               sheet=(body.get("sheet") or "").strip() or None,
               x2w=bool(body.get("x2w")))
    return {"log": _clean_log(log)}


def api_backfill(body):
    f = (body.get("file") or "").strip().strip('"')
    if not f or not Path(f).is_file():
        raise ValueError("先选要处理的文档（.docx / .xlsx）")
    out = (body.get("out") or "").strip()
    fp = Path(f)
    out_p = Path(out) if out else fp.with_name(fp.stem + "_回填.xlsx")
    res = F._backfill_doc(fp, out_p)
    if "tables" in res:
        detail = f"共 {res['tables']} 张表、{res['rows']} 行，已拼成规整二维表"
    else:
        detail = f"解除 {res['unmerged']} 处合并，补齐 {res['filled']} 个格子"
    log = f"已生成副本：{res['out']}（原件保留）\n{detail}"
    return {"log": _clean_log(log), "result": res}


def api_fill_cols(body):
    """给「双排对照」用：把 Word 的字段和 Excel 的表头都摊开来。

    左边 Word 每列：名字、条数、前几条样例；右边 Excel 每列表头：列名（A/B/C）、
    表头文字、已有多少行、前几条样例。两边都点到才知道该怎么对应。
    """
    src = (body.get("file") or "").strip().strip('"')
    into = (body.get("into") or "").strip().strip('"')
    out = {"word": [], "excel": [], "sheet": "", "sheets": []}

    if src:
        q = Path(src).expanduser()
        if not q.exists():
            raise ValueError(f"找不到：{q.name}")
        if q.suffix.lower() == ".docx":
            for c in F._word_columns(q):
                vals = [v for v in c["values"] if v]
                out["word"].append({"name": c["name"], "n": len(vals),
                                    "sample": vals[:3], "tables": c["tables"]})
        else:
            # 源是 xlsx 时按表头取
            out["word"] = []

    if into:
        q = Path(into).expanduser()
        if not q.exists():
            raise ValueError(f"找不到：{q.name}")
        names = F._xlsx_sheet_names(q)
        sheet = (body.get("sheet") or "").strip() or (names[0] if names else "")
        out["sheets"] = names
        if sheet and sheet not in names:
            sheet = names[0] if names else ""
        out["sheet"] = sheet or ""
        if sheet:
            rows, maxr, maxc = F._xlsx_read(q, sheet)
            hrow, hcnt = 1, -1
            for r in range(1, min(len(rows), 15) + 1):
                cnt = sum(1 for v in rows[r - 1] if v)
                if cnt > hcnt:
                    hrow, hcnt = r, cnt
            heads = rows[hrow - 1] if hrow <= len(rows) else []
            body_rows = rows[hrow:]
            for ci, h in enumerate(heads, 1):
                col = F._col_name(ci)
                vals = [(r[ci - 1] if ci - 1 < len(r) else "") for r in body_rows]
                vals = [str(v) for v in vals if str(v).strip()]
                out["excel"].append({"col": col, "name": (h or "").strip(),
                                     "n": len(vals), "sample": vals[:3]})
            out["head_row"] = hrow
    return out




# ---------- 打包压缩 ----------
def _zipmake_count(paths):
    n = 0
    for src in paths:
        if src.is_dir():
            n += sum(1 for q in src.rglob("*") if q.is_file())
        else:
            n += 1
    return n


def api_zipmake(body):
    import zipfile
    paths = [Path(x) for x in (body.get("paths") or []) if str(x).strip()]
    if not paths:
        raise ValueError("先选要打包的东西")
    missing = [str(p) for p in paths if not p.exists()]
    if missing:
        raise ValueError("这些找不到了：" + "、".join(missing[:3]))
    base = paths[0].parent
    fmt = (body.get("fmt") or "zip").strip().lower().lstrip(".") or "zip"
    if fmt not in ("zip", "7z", "rar"):
        raise ValueError("只支持 zip / 7z / rar")
    name = (body.get("out") or "").strip()
    if name:
        out = Path(name)
    else:
        # 默认沿用源名，不再用“打包_时间码”：单个文件用去后缀的文件名，
        # 单个文件夹用文件夹名；多个且在同一目录时用父文件夹名，否则退化为“打包”。
        if len(paths) == 1:
            stem = paths[0].stem if paths[0].is_file() else paths[0].name
        else:
            parents = {p.parent for p in paths}
            stem = (paths[0].parent.name if len(parents) == 1 else "") or "打包"
        out = base / f"{stem}.{fmt}"
    if out.suffix.lower() != "." + fmt:
        out = out.with_suffix("." + fmt)
    if not name:
        # 自动命名时同名加 (1)，绝不覆盖已有压缩包（内置 zip 是 "w" 覆盖写）
        out = F.unique_path(out)
    pw = (body.get("password") or "").strip()

    # 7z / rar 交给本机压缩软件。认不到不要只丢一句报错——rar 尤其常见：
    # 只有 WinRAR 能写 rar，7-Zip/Bandizip 都只能解。这时自动改打 zip，
    # 至少让用户当场拿到一个能用的包，并且明说是换了格式。
    downgraded = ""
    if fmt != "zip":
        have = F.pack_capabilities().get(fmt) or ""
        if not have:
            downgraded = ("rar 格式只有 WinRAR 能写，7-Zip 和 Bandizip 都只能解不能写；"
                          "这台机器上没有 WinRAR，已改打成 zip（zip 什么都能解）。"
                          if fmt == "rar" else
                          "打 7z 需要 7-Zip 或 Bandizip 的命令行工具（bz.exe），"
                          "这台机器上没有，已改打成 zip。")
            print(f" {downgraded}")
            fmt = "zip"
            out = out.with_suffix(".zip")
            if not name:
                out = F.unique_path(out)
        else:
            _con_write(f'\n> {fmt} "{out}"\n')
            out = F.pack_archive(list(paths), out, fmt, pw)
            n = _zipmake_count(paths)
            tail = "（已加密）" if pw else ""
            return {"log": f"[完成] 打好包：{out.name}（{n} 个文件，"
                           f"{F.human_size(out.stat().st_size)}{tail}，用 {have}）",
                    "out": str(out)}

    # 有密码就走自家 AES-256，7-Zip / WinRAR / Bandizip 输密码都能开
    if pw:
        _con_write(f'\n> zip --encrypt "{out}"\n')
        F.zip_encrypt(list(paths), out, pw, compress=True)
        n = _zipmake_count(paths)
        size = out.stat().st_size
        lead = f"{downgraded}\n" if downgraded else ""
        return {"log": f"{lead}[完成] 打好包（AES-256 加密）：{out.name}"
                       f"（{n} 个文件，{F.human_size(size)}）",
                "out": str(out)}

    n = 0
    _con_write(f'\n> zip "{out}"\n')
    with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED, compresslevel=6) as z:
        for src in paths:
            if src.is_dir():
                for sub in src.rglob("*"):
                    if sub.is_file():
                        z.write(sub, sub.relative_to(src.parent).as_posix())
                        n += 1
            else:
                z.write(src, src.name)
                n += 1
    size = out.stat().st_size
    lead = f"{downgraded}\n" if downgraded else ""
    return {"log": f"{lead}[完成] 打好包：{out.name}（{n} 个文件，{F.human_size(size)}）",
            "out": str(out)}


# ---------- 扫描件转文字 ----------
def api_ocr(body):
    paths = [x for x in (body.get("paths") or []) if str(x).strip()]
    if not paths:
        raise ValueError("先把图片加进来")
    save = str(body.get("save") or "").strip()
    # save 是「存到哪个文件夹」。「设置 → 导出文件夹」填了就用它；
    # 文字结果落成 识别结果.txt，表格结果落成 表格.xlsx。
    save_dir = Path(save).expanduser() if save else None
    if save_dir is not None and save_dir.suffix:      # 兼容有人直接给了文件路径
        save_dir = save_dir.parent
    lang = str(body.get("lang") or "").strip() or None
    mode = str(body.get("mode") or "text").strip().lower()

    if mode == "table":
        try:
            n_tab, path, engine, rows, note = F.ocr_table(
                paths, save_to=str(save_dir) if save_dir else None)
        except RuntimeError as exc:
            raise ValueError(str(exc))
        return {"log": f"[完成] {engine}把表格还原出来了：{note}，一共 {rows} 行，"
                       f"存到 {path.name}。行列是照字的实际位置摆的，认错的字也在格子里，"
                       f"打开核对一下。",
                "text": "", "engine": engine, "ok": n_tab, "bad": 0,
                "saved": str(path), "table": True, "out": str(path)}

    try:
        text_file = (save_dir / "识别结果.txt") if save_dir else None
        text, engine, n_ok, n_bad = F.ocr_text(
            paths, lang=lang, save_to=str(text_file) if text_file else None)
    except RuntimeError as exc:
        # 这些是我们自己写的中文原因，别再给用户挂一个 RuntimeError: 前缀
        raise ValueError(str(exc))
    tail = f"（{n_ok} 张"
    if n_bad:
        tail += f"，{n_bad} 张没认出来"
    tail += "）"
    msg = f"[完成] {engine}认出 {len(text.strip().splitlines())} 行文字{tail}"
    if save_dir:
        msg += f"，已存到 {save_dir.name}"
    return {"log": msg, "text": text, "engine": engine, "ok": n_ok, "bad": n_bad,
            "saved": str(text_file) if text_file else "", "out": str(text_file) if text_file else ""}


# 这一轮的分组结果记在内存里：单组回车改名后，下一组还能对上号。
# 不记的话每次改名都要重扫目录，改过的文件名一变，组号就跟第一次对不上了。
_IG_CACHE = {}
_IG_KEYS = []


def api_imggroup(body):
    """图片分组 + 按组改名。

    分组判断全在 F.img_group_scan（只看版式，不认字）。
    改名按用户在每组后面填的名字：一组 4 张填「合同」，就是 合同 / 合同 (1) / 合同 (2) / 合同 (3)。
    """
    with F._tmp_scope() as _mk:
        return _api_imggroup(body, _mk)


def _api_imggroup(body, _mk):
    key = str(body.get("key") or "").strip()
    names = body.get("names") or {}

    # ---------- 改名：用上一轮缓下来的图和分组，别重扫 ----------
    if body.get("rename"):
        ent = _IG_CACHE.get(key) if key else None
        if not ent:
            raise ValueError("这轮分组结果已经过期了（或者中间换过图片）。"
                             "重新点一次「开始分组」，再改名。")
        imgs, res = ent["imgs"], ent["res"]
        alias = ent.get("pdf") or {}
        renamed = bad = 0
        moved: dict = {}
        # src 已经是真实文件（单页 PDF 会映射回它自己的 .pdf），直接改它的名
        for src, dst in F.img_group_plan(imgs, res, names, alias):
            try:
                Path(F._lp(str(src))).rename(F._lp(str(dst)))
                renamed += 1
                moved[str(src)] = dst
            except OSError:
                bad += 1
        for i, p in enumerate(imgs):
            k = str(Path(alias.get(str(p), p)))
            if k in moved:
                imgs[i] = moved[k]
        for g in res["groups"]:                      # 名单跟着刷成新名字
            g["start_name"] = imgs[g["start"]].name
            g["end_name"] = imgs[g["end"]].name
        log = f"[完成] 改名结束：{renamed} 张图片改好了"
        if bad:
            log += f"，{bad} 张没改成（可能正被别的程序占着）"
        return {"log": log, "groups": res["groups"], "mode": res["mode"],
                "total": len(imgs), "renamed": renamed, "bad": bad, "warns": []}

    # ---------- 分组 ----------
    paths = [x for x in (body.get("paths") or []) if str(x).strip()]
    if not paths:
        raise ValueError("先把图片或文件夹加进来")
    save = str(body.get("save") or "").strip()

    imgs = F._pick_files(paths, F._IMG_GROUP_EXT, "图片")
    if not imgs:
        raise ValueError("这些地方没找到图片或 PDF")

    # 单页 PDF 当成一张整页图：渲一张 png 参与比版式，改名仍改 PDF 自己
    pdf_alias = {}      # 临时 png → 原 PDF
    plain, pdfs = [], []
    for p0 in imgs:
        (pdfs if p0.suffix.lower() == ".pdf" else plain).append(p0)
    tmp = None
    if pdfs:
        tmp = _mk("ftb_ig_")
        for pdf in pdfs:
            try:
                png = F.pdf_page_to_png(pdf, tmp)
            except RuntimeError as exc:
                raise ValueError(str(exc))
            pdf_alias[str(png)] = str(pdf)
            plain.append(png)
        imgs = plain
    imgs = sorted(imgs, key=lambda p1: F._nat_key(p1.name))

    try:
        res = F.img_group_scan(imgs)
    except RuntimeError as exc:
        raise ValueError(str(exc))

    # 结果里的名字：PDF 的页说成「xx.pdf 第 3 页」，别露出临时 png 名
    def _nice(pth):
        return Path(pdf_alias.get(str(pth), pth)).name

    for g in res["groups"]:
        g["start_name"] = _nice(imgs[g["start"]])
        g["end_name"] = _nice(imgs[g["end"]])
    if pdf_alias:
        res["warns"].append(
            f"里面有 {len(pdf_alias)} 个单页 PDF，当成整页图一起分组；"
            "改名改的就是 PDF 的文件名。")

    # 清单只在用户明确给了路径时才写；平时不产生任何多余文件
    if save:
        try:
            F.img_group_csv(imgs, res, Path(save))
        except OSError:
            pass

    if key:
        _IG_CACHE[key] = {"imgs": imgs, "res": res, "pdf": pdf_alias}
        _IG_KEYS.append(key)
        while len(_IG_KEYS) > 8:                     # 只留最近 8 轮，别攒内存
            _IG_CACHE.pop(_IG_KEYS.pop(0), None)

    log = f"[完成] 分组结束：一共 {len(res['groups'])} 组（{len(imgs)} 张图片）"
    return {"log": log, "groups": res["groups"], "mode": res["mode"],
            "total": len(imgs), "saved": "", "renamed": 0,
            "bad": 0, "warns": res["warns"],
            "can_rename": True, "pdf_pages": len(pdf_alias)}


# ---------- 本机状况 ----------
def api_sysinfo(body):
    what = (body.get("what") or "info").lower()
    if what == "diskspeed":
        d = (body.get("path") or "").strip() or str(Path.home())
        log = call(F.cmd_diskspeed, path=d)
    elif what == "doctor":
        log = call(F.cmd_doctor)
    elif what == "envcheck":
        log = call(F.cmd_envcheck)
    elif what == "sysinfo":
        log = call(F.cmd_sysinfo)
    else:
        log = call(F.cmd_info)
    return {"log": _clean_log(log)}


_KINDS = {"word": "Word", "xlsx": "Excel", "pdf": "PDF"}


def api_merge(body):
    """把一堆同类型的文件按给定顺序合成一份。

    cmd_word 的 merge 分支本来就支持 --files 直接给顺序，不用走中转站，
    这里只负责把顺序原样递进去。
    """
    kind = (body.get("kind") or "word").lower()
    if kind not in _KINDS:
        raise ValueError("只认 word / xlsx / pdf")
    files = [str(x).strip() for x in (body.get("files") or []) if str(x).strip()]
    if len(files) < 2:
        raise ValueError(f"至少要 2 个{_KINDS[kind]}文件，现在只有 {len(files)} 个")
    missing = [f for f in files if not Path(f).exists()]
    if missing:
        raise ValueError("这些文件找不到了：" + "、".join(Path(m).name for m in missing[:3]))
    out = (body.get("out") or "").strip() or None
    log = call(F.cmd_word, word_action="merge", kind=kind, files=files,
               out=out, order_file=None, dry_run=False)
    log = _clean_log(log)
    if not log.strip():
        log = f"合并完成（{len(files)} 个{_KINDS[kind]}）"
    # 后端日志里那句「输出：…」就是合并结果的真身
    hit = re.search(r"输出[：:]\s*(.+?)\s*$", log, re.M)
    target = hit.group(1).strip() if hit else None
    # 合并只产出一份，用户下一步一定是"打开看一眼"，所以给「打开文件」
    return {"log": log, "out": target, "openFile": target}


def api_ping(_body):
    global _LAST_SEEN, _SEEN_ONCE, _BYE_SEQ
    _LAST_SEEN = time.time()
    _SEEN_ONCE = True
    _BYE_SEQ += 1                       # 页面还活着 / 刚刷新回来，取消待退出
    return {"t": _LAST_SEEN}


_BYE_SEQ = 0            # 每次喊 bye 自增；期间只要收到心跳就作废


def api_bye(_body):
    """窗口关掉时前端会喊一嗓子。
    但 F5 刷新、切语言整页跳转也会触发 pagehide，所以不当场退出：
    等 7 秒（长于 5 秒心跳周期），新页面打过招呼就不退了。"""
    global _BYE_SEQ
    import threading as _th
    _BYE_SEQ += 1
    seq = _BYE_SEQ

    def _die():
        if _BYE_SEQ != seq:
            return                      # 期间有新页面打过招呼，不退了
        try:
            os._exit(0)
        except Exception:
            pass

    _th.Timer(7.0, _die).start()
    return {"bye": True}


def _parent_alive() -> bool:
    """宿主 exe 还在不在。

    Python 是 exe 拉起来的子进程，exe 一关它就该跟着走。
    以这个为准，比「多久没心跳」靠谱得多：窗口最小化、锁屏、切走，
    浏览器都会把网页里的定时器降频甚至暂停，心跳自然就断了，
    但人明明还在 —— 以前就因为这个，晾了两分钟回来点解锁直接 Failed to fetch。
    """
    if os.name != "nt":
        return True
    try:
        import ctypes
        from ctypes import wintypes
        k = ctypes.windll.kernel32
        # 0x1000 = PROCESS_QUERY_LIMITED_INFORMATION
        # 0x00100000 = SYNCHRONIZE —— 少了这个，WaitForSingleObject 必然 WAIT_FAILED，
        # 会被误判成「父进程没了」，启动 5 秒后自己退掉。这是 5.4.x 一直连不上的根因。
        PROCESS_QUERY_LIMITED_INFORMATION = 0x1000
        SYNCHRONIZE = 0x00100000
        WAIT_TIMEOUT = 0x102
        WAIT_FAILED = 0xFFFFFFFF
        k.OpenProcess.restype = wintypes.HANDLE
        k.OpenProcess.argtypes = [wintypes.DWORD, wintypes.BOOL, wintypes.DWORD]
        k.WaitForSingleObject.restype = wintypes.DWORD
        k.WaitForSingleObject.argtypes = [wintypes.HANDLE, wintypes.DWORD]
        k.CloseHandle.argtypes = [wintypes.HANDLE]
        h = k.OpenProcess(PROCESS_QUERY_LIMITED_INFORMATION | SYNCHRONIZE,
                          False, os.getppid())
        if not h:
            return False
        rc = k.WaitForSingleObject(h, 0)
        k.CloseHandle(h)
        if rc == WAIT_FAILED:
            return True             # 查不动就当活着，宁可多活也别误杀
        return rc == WAIT_TIMEOUT   # WAIT_TIMEOUT = 还活着
    except Exception:
        return True


def _idle_guard():
    """兜底清理：exe 已经关了（或者崩了）但 python 还没退，就自己走。

    判据用「宿主进程还在不在」，不用心跳。心跳只用来兜万一拿不到父进程的情况，
    而且给到 30 分钟，最小化一整天都不会被误杀。
    """
    while True:
        time.sleep(5)
        if not _parent_alive():
            os._exit(0)
        if _SEEN_ONCE and time.time() - _LAST_SEEN > 1800:
            os._exit(0)


def api_info(body):
    return {"version": F.VERSION, "python": sys.version.split()[0],
            "platform": os.name, "engine_policy": "本地，不联网"}



# ---------- 后台控制台 ----------
# 界面上的按钮只是「代填参数」，真正干活的一直是 filetool 那套命令。
# 这里把它的 stdout/stderr 原样接出来，前端就相当于内嵌了一个 CMD。
_CON_LOCK = threading.Lock()
_CON_LINES = []          # [(seq, text)]
_CON_SEQ = 0
_CON_RUNNING = False


def _con_write(text):
    global _CON_SEQ
    if not text:
        return
    with _CON_LOCK:
        _CON_SEQ += 1
        _CON_LINES.append((_CON_SEQ, text))
        del _CON_LINES[:-4000]


class _ConSink:
    """把 print 的东西原样丢给界面，不做任何美化。"""
    encoding = "utf-8"

    def write(self, s):
        _con_write(s)
        return len(s) if s else 0

    def flush(self):
        pass

    def isatty(self):
        return False


def _con_split(cmd):
    """按 Windows 的规矩拆命令：认双引号，不认转义。"""
    out, buf, q = [], [], False
    for ch in cmd:
        if ch == '"':
            q = not q
            continue
        if ch in " \t" and not q:
            if buf:
                out.append("".join(buf)); buf = []
            continue
        buf.append(ch)
    if buf:
        out.append("".join(buf))
    return out


def _con_exec(cmd):
    global _CON_RUNNING
    import io
    _CON_RUNNING = True
    _con_write(f"\n> {cmd}\n")
    old_out, old_err, old_in = sys.stdout, sys.stderr, sys.stdin
    sink = _ConSink()
    sys.stdout = sys.stderr = sink
    sys.stdin = io.StringIO("")          # 需要输入的命令直接当空，别把线程挂死
    try:
        argv = _con_split(cmd)
        if argv and argv[0].lower() in ("ft", "filetool", "工具箱"):
            argv = argv[1:]
        if not argv:
            _con_write("敲个命令，比如  scan E:\\备份   或者   help\n")
        else:
            F.main(argv)
    except SystemExit:
        pass
    except F.NeedPassword:
        raise
    except Exception as exc:
        _con_write(f"[错误] {exc}\n")
    finally:
        sys.stdout, sys.stderr, sys.stdin = old_out, old_err, old_in
        _CON_RUNNING = False
        _con_write("__DONE__\n")


def api_console_run(body):
    cmd = (body.get("cmd") or "").strip()
    if not cmd:
        raise ValueError("命令是空的")
    if _CON_RUNNING:
        raise ValueError("上一条还在跑，等它完")
    threading.Thread(target=_con_exec, args=(cmd,), daemon=True).start()
    return {"ok": True, "started": True}


def api_console_poll(body):
    since = int(body.get("since") or 0)
    with _CON_LOCK:
        items = [(s, t) for s, t in _CON_LINES if s > since]
        last = _CON_SEQ
    text = "".join(t for _s, t in items)
    if getattr(F, "OUT_LANG", "zh") == "en":
        text = _en_punct("\n".join(F._loc(line) for line in text.split("\n")))
    return {"seq": last, "text": text, "running": _CON_RUNNING}


def api_console_clear(_body):
    global _CON_SEQ
    with _CON_LOCK:
        _CON_LINES.clear()
        _CON_SEQ = 0
    return {"ok": True}


# ---------- 拖到 exe 图标上的东西 ----------
# 启动器把命令行里那串路径原样写进 drop.txt（和 app 同级）。这里负责读出来、
# 按扩展名认类型，界面在轮询时取走。拖窗口里拿不到路径是浏览器的规矩，拖图标可以。
_ROOT = Path(__file__).resolve().parent.parent
_DROP_FILE = DATA_DIR / "drop.txt"
_DROP_SEQ = 0
_DROP_LAST = None
_DROP_QUEUE = []


def _split_cmdline(text):
    """Windows 命令行里的一串路径 → 列表。认双引号，别的都当分隔符。"""
    out, buf, q = [], [], False
    for ch in text or "":
        if ch == '"':
            q = not q
            continue
        if ch in " \t\r\n" and not q:
            if buf:
                out.append("".join(buf)); buf = []
            continue
        buf.append(ch)
    if buf:
        out.append("".join(buf))
    return [x for x in (s.strip() for s in out) if x]


def _push_drop(raw):
    global _DROP_SEQ
    paths = [x for x in _split_cmdline(raw) if Path(x).exists()]
    if not paths:
        return
    entries = [{"path": x, "isdir": Path(x).is_dir()} for x in paths]
    for e in entries:
        _con_write(f'> 拖入 {e["path"]}' + ("（文件夹）" if e["isdir"] else "") + "\n")
    _DROP_SEQ += 1
    _DROP_QUEUE.append({"seq": _DROP_SEQ, "entries": entries,
                        "paths": paths})
    del _DROP_QUEUE[:-20]


def _drop_init():
    """启动时先看一眼：这次是不是被拖进来的。"""
    global _DROP_LAST
    try:
        st = _DROP_FILE.stat()
    except OSError:
        return
    _DROP_LAST = st.st_mtime
    try:
        _push_drop(_DROP_FILE.read_text("utf-8", "ignore"))
        _DROP_FILE.unlink()          # 放一次就完，别下次开机又重放
    except OSError:
        pass


def _drop_watch():
    """界面已经开着时又拖了一次：文件被重写，mtime 变，就再推一遍。"""
    global _DROP_LAST
    while True:
        time.sleep(1.2)
        try:
            st = _DROP_FILE.stat()
        except OSError:
            continue
        if _DROP_LAST is not None and st.st_mtime == _DROP_LAST:
            continue
        _DROP_LAST = st.st_mtime
        try:
            _push_drop(_DROP_FILE.read_text("utf-8", "ignore"))
            _DROP_FILE.unlink()
        except OSError:
            pass


def api_drop_poll(_body):
    return {"seq": _DROP_SEQ, "items": list(_DROP_QUEUE)}


_IMG_EXT = {".jpg", ".jpeg", ".png", ".bmp", ".gif", ".tif", ".tiff", ".webp"}


def _dir_size(paths):
    total = 0
    for p in paths:
        try:
            total += Path(p).stat().st_size
        except OSError:
            pass
    return total


def _collect_imgs(paths):
    out = []
    for raw in paths:
        p = Path(raw)
        if p.is_dir():
            for f in p.rglob("*"):
                if f.is_file() and f.suffix.lower() in _IMG_EXT:
                    out.append(f)
        elif p.is_file() and p.suffix.lower() in _IMG_EXT:
            out.append(p)
    return out


def api_imgsize(body):
    """进来之前先算清楚：一共多少张、多大。"""
    paths = [str(x).strip() for x in (body.get("paths") or []) if str(x).strip()]
    if not paths:
        return {"count": 0, "bytes": 0}
    imgs = _collect_imgs(paths)
    total = 0
    for f in imgs:
        try:
            total += f.stat().st_size
        except OSError:
            pass
    return {"count": len(imgs), "bytes": total}


def api_img(body):
    """图片批量转格式 / 压缩。Windows 上走系统自带 .NET，不装任何东西。

    每个输入路径单独跑一次：给文件夹就扫里面所有图，给单张就只转那张。
    """
    paths = [str(x).strip() for x in (body.get("paths") or []) if str(x).strip()]
    if not paths:
        raise ValueError("先把图片或整个文件夹加进来")
    to = (body.get("to") or "jpg").lower().lstrip(".")
    side = int(body.get("side") or 0)
    quality = int(body.get("quality") or 88)
    if not 1 <= quality <= 100:
        raise ValueError("质量要在 1 到 100 之间")
    # 内置 Windows GDI+ 只编码 jpg/png/bmp/gif/tif；WEBP/PSD 等必须有 ImageMagick。
    # 前端在没装 IM 时已隐藏这些选项，这里再兜底，避免绕过界面直接调接口得到笼统报错。
    mg_only = {"webp", "psd", "tga", "dds", "ico", "exr", "hdr"}
    has_mg = False
    try:
        has_mg = bool(F.ext_state().get("magick"))
    except Exception:
        has_mg = False
    has_pil = False
    try:
        has_pil = bool(F._has_module("PIL"))
    except Exception:
        has_pil = False
    if to not in ("jpg", "png", "bmp", "gif", "tif") and not (has_pil and to in ("webp", "ico")):
        # 扩展格式（WEBP/PSD…）只有检测到 ImageMagick 才放行，交给 cmd_imgconv 走 IM；
        # 没装时给明确提示，而不是笼统的“只支持 jpg…”。
        if not (has_mg and to in mg_only):
            if to in mg_only:
                raise ValueError(
                    f"这台电脑没装 ImageMagick，不能转 {to.upper()}；"
                    "可改用 JPG / PNG，或在「设置 - 插件」里安装 ImageMagick")
            raise ValueError("只支持转 jpg / png / bmp / gif / tif")

    imgs = _collect_imgs(paths)
    if not imgs:
        raise ValueError("这些地方没找到图片（认 jpg/png/bmp/gif/tif/webp）")
    before = _dir_size(imgs)

    # 设置里指定了导出文件夹就统一往那儿放，没指就还放原图旁边
    want = Path((body.get("out") or "").strip()).expanduser() if (body.get("out") or "").strip() else None
    if want is not None and not want.is_dir():
        try:
            want.mkdir(parents=True, exist_ok=True)
        except OSError:
            want = None

    want_ext = "." + to.lower()
    logs, made, first_base = [], [], None
    for raw in paths:
        p = Path(raw)
        if not p.exists():
            logs.append(f"跳过不存在的路径：{raw}")
            continue
        base = want if want else (p if p.is_dir() else p.parent)
        if first_base is None:
            first_base = base
        # 图现在直接出在原图旁边，产物靠"处理前后多出来的文件"认
        try:
            seen = {str(q) for q in (base.rglob("*") if p.is_dir() else base.iterdir()) if q.is_file()}
        except OSError:
            seen = set()
        try:
            logs.append(_clean_log(call(F.cmd_imgconv, dir=raw, to=to,
                                        side=side, quality=quality,
                                        out=str(want) if want else "")))
        except Exception as exc:
            logs.append(f"[失败] {p.name}：{exc}")
            continue
        try:
            for q in (base.rglob("*") if p.is_dir() else base.iterdir()):
                if q.is_file() and str(q) not in seen and q.suffix.lower() == want_ext:
                    made.append(q)
        except OSError:
            pass

    after = sum(q.stat().st_size for q in made if q.is_file()) if made else None
    log = "\n".join(x for x in logs if x.strip()) or "转换完成"
    where = str(want or first_base or "")
    return {"log": log, "out": where, "outdir": where,
            "before": before, "after": after, "count": len(imgs), "to": to}


ROUTES = {
    "/api/info": api_info,
    "/api/scan": api_scan,
    "/api/manifest": api_manifest,
    "/api/extract": api_extract,
    "/api/vault": api_vault,
    "/api/vault/open": api_open_vault,
    "/api/vault/list": api_vault_list,
    "/api/mkdirs": api_mkdirs,
    "/api/xls/names": api_xlsnames,
    "/api/xls/cells": api_xls_cells,
    "/api/rename/preview": api_rename_preview,
    "/api/rename/bylist": api_rename_bylist,
    "/api/rename/apply": api_rename_apply,
    "/api/fill/cols": api_fill_cols,
    "/api/backfill": api_backfill,
    "/api/enc/detect": api_enc_detect,
    "/api/pick": api_pick,
}

_MIME = {".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8",
         ".js": "application/javascript; charset=utf-8",
         ".svg": "image/svg+xml", ".png": "image/png", ".ico": "image/x-icon"}


class Handler(BaseHTTPRequestHandler):
    server_version = "FileToolbox"

    def log_message(self, *_a):
        pass                              # 别把请求打到控制台

    def _send(self, code, body: bytes, ctype: str, cache: str = "no-store"):
        self.send_response(code)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", cache)
        self.end_headers()
        try:
            self.wfile.write(body)
        except (BrokenPipeError, ConnectionResetError):
            pass

    def do_GET(self):
        path = self.path.split("?")[0]
        parsed = urlparse(self.path)
        path = parsed.path
        q = {k: v[0] for k, v in parse_qs(parsed.query).items()}
        if path in ("/", "/index.html"):
            # 外壳的自绘弹窗（关窗确认、托盘菜单）靠这个文件知道自己该说哪国话
            _l = (self.headers.get("X-Lang") or q.get("lang") or "zh").lower()
            F.OUT_LANG = "en" if _l.startswith("en") else "zh"
            for _d in {DATA_DIR / "lang.txt", Path("lang.txt"), ROOT / "lang.txt"}:
                try:
                    _d.write_text(F.OUT_LANG, encoding="utf-8")
                except OSError:
                    pass

        if path == "/api/bindpage":
            if (self.headers.get("X-Token") or q.get("t")) != _TOKEN:
                self._send(403, b"no", "text/plain")
                return
            try:
                _bp = api_bindpage(q)
            except Exception:
                _bp = None
            if _bp is None:
                self._send(204, b"", "text/plain")
                return
            self._send(200, Path(str(_bp)).read_bytes(), "image/png")
            return
        if path == "/api/thumb":
            _lg = (self.headers.get("X-Lang") or (q.get("lang") or ["zh"])[0]).lower()
            F.OUT_LANG = "en" if str(_lg).startswith("en") else "zh"
            if (self.headers.get("X-Token") or q.get("t")) != _TOKEN:
                self._send(403, b"no", "text/plain")
                return
            try:
                f = api_thumb(q)
            except Exception:
                f = None
            if f is None:
                self._send(204, b"", "text/plain")
                return
            self._send(200, f.read_bytes(),
                       _MIME.get(f.suffix.lower(), "image/jpeg"))
            return
        fn = ROUTES.get(path)
        if fn is not None:
            # GET 也要认语言，否则插件列表这类走 GET 的接口永远回中文
            _lg = (self.headers.get("X-Lang") or q.get("lang") or "zh").lower()
            F.OUT_LANG = "en" if _lg.startswith("en") else "zh"
            if (self.headers.get("X-Token") or q.get("t")) != _TOKEN:
                self._send(403, b'{"error":"token"}', "application/json; charset=utf-8")
                return
            try:
                if path in _READONLY:
                    result = fn(q)
                else:
                    with _LOCK:
                        result = fn(q)
                data = json.dumps({"ok": True, **(result or {})},
                                  ensure_ascii=False).encode("utf-8")
            except Exception as exc:
                data = json.dumps({"ok": False, "error": str(exc)},
                                  ensure_ascii=False).encode("utf-8")
            self._send(200, data, "application/json; charset=utf-8")
            return
        if path == "/":
            path = "/index.html"
        rel = path.lstrip("/")
        lg = str(self.headers.get("X-Lang") or q.get("lang") or "zh").lower()
        if lg.startswith("en") and rel in ("index.html", "app.js", "langbtn.js", "dict.js", "doctr.js"):
            pre = HERE / "en" / rel
            if pre.is_file():
                self._send(200, pre.read_bytes(),
                           _MIME.get(pre.suffix.lower(), "application/octet-stream"))
                return
        target = (HERE / rel).resolve()
        if not str(target).startswith(str(HERE)) or not target.is_file():
            self._send(404, b"not found", "text/plain; charset=utf-8")
            return
        body = target.read_bytes()
        if target.suffix.lower() == ".html":
            # ?v= 一律换成对应文件的 mtime：改完 CSS/JS 不用手动改版本号，也不会吃旧缓存
            try:
                txt = body.decode("utf-8")
                for _f in ("style.css", "app.js", "polyfills.js", "langbtn.js", "icon.png"):
                    _p = HERE / _f
                    if _p.is_file():
                        _v = int(_p.stat().st_mtime)
                        txt = re.sub(r"%s\?v=\d+" % re.escape(_f),
                                     "%s?v=%d" % (_f, _v), txt)
                body = txt.encode("utf-8")
            except Exception:
                pass
        # 静态资源：URL 上带着 ?v=mtime（上一段刚按文件改过时间重写过），
        # 文件一改 URL 就变，所以让它长缓存、关掉重复下载和重验证 ——
        # 关掉再开时 app.js / style.css 直接走内存缓存，不再每次重拉。
        # 页面本身（html）和接口仍旧 no-store，保证改完立刻生效。
        _suf = target.suffix.lower()
        _cache = "no-store"
        if _suf in (".js", ".css", ".png", ".svg", ".ico") and "v=" in (parsed.query or ""):
            _cache = "public, max-age=31536000, immutable"
        self._send(200, body,
                   _MIME.get(_suf, "application/octet-stream"), cache=_cache)

    def do_POST(self):
        path = self.path.split("?")[0]
        fn = ROUTES.get(path)
        if fn is None:
            self._send(404, b'{"error":"no such api"}', "application/json; charset=utf-8")
            return
        _q = parse_qs(urlparse(self.path).query)
        if (self.headers.get("X-Token") or (_q.get("t") or [None])[0]) != _TOKEN:
            self._send(403, b'{"error":"token"}', "application/json; charset=utf-8")
            return
        try:
            length = int(self.headers.get("Content-Length") or 0)
            body = json.loads(self.rfile.read(length) or b"{}")
        except Exception:
            body = {}
        lang = (self.headers.get("X-Lang") or "zh").lower()
        F.OUT_LANG = "en" if lang.startswith("en") else "zh"
        try:
            if path in _READONLY:
                result = fn(body)
            else:
                with _LOCK:
                    result = fn(body)
            result = _localize_result(result)
            payload = {"ok": True, **(result or {})}
        except BaseException as exc:          # SystemExit 也得兜住，否则浏览器那边只看到断连
            import traceback as _tb
            _tb.print_exc()
            # 用户看得懂的就只给原话，别加「ValueError:」这种尾巴；
            # 真出意外的异常才带类型名，方便对着运行记录查
            name = type(exc).__name__
            if isinstance(exc, PermissionError):
                # Errno 13 十次有九次是文件正开在 Word/WPS 里，翻译成人话再给路径
                fp = getattr(exc, "filename", "") or ""
                msg = (F._explain_error(exc) if F.OUT_LANG == "zh" else str(exc))
                if fp:
                    msg += "\n" + ("涉及文件：" if F.OUT_LANG == "zh" else "File: ") + fp
                payload = {"ok": False, "error": F._loc(msg)}
            elif isinstance(exc, (ValueError, FileNotFoundError, RuntimeError,
                                  IsADirectoryError, NotADirectoryError, OSError)):
                payload = {"ok": False, "error": F._loc(str(exc) or "没成功")}
            else:
                payload = {"ok": False, "error": F._loc(f"{name}: {exc}")}
        data = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self._send(200, data, "application/json; charset=utf-8")


def _open_app_window(url: str) -> bool:
    """优先用 Edge 的应用模式开一个没有地址栏的窗口；退一步才用默认浏览器。"""
    import subprocess
    # Linux：Chromium 系都能用 --app 开成独立窗口，看着就是个应用
    if os.name != "nt":
        for name in ("chromium", "chromium-browser", "google-chrome",
                     "google-chrome-stable", "microsoft-edge",
                     "firefox", "firefox-esr"):
            exe = shutil.which(name)
            if not exe:
                continue
            try:
                subprocess.Popen([exe, f"--app={url}", "--window-size=1180,820",
                                  "--no-first-run", "--disable-features=Translate"],
                                 stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
                return True
            except Exception:
                continue
    cands = []
    for env in ("ProgramFiles(x86)", "ProgramFiles", "LOCALAPPDATA"):
        base = os.environ.get(env)
        if not base:
            continue
        cands.append(Path(base) / "Microsoft" / "Edge" / "Application" / "msedge.exe")
    cands.append(Path(os.environ.get("ProgramFiles", "C:\\Program Files"))
                 / "Google" / "Chrome" / "Application" / "chrome.exe")
    for exe in cands:
        if not exe.is_file():
            continue
        try:
            subprocess.Popen([str(exe), f"--app={url}",
                              "--window-size=1180,820", "--no-first-run",
                              "--disable-features=Translate"],
                             creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0))
            return True
        except Exception:
            continue
    try:
        webbrowser.open(url)
        return True
    except Exception:
        return False


def api_quit(_body):
    """界面里点「退出」：先回话，再自己了结。"""
    import threading as _th
    _th.Timer(0.25, lambda: os._exit(0)).start()
    return {"log": "已经关掉了，这个窗口可以关掉。"}



_DUR_RE = re.compile(r"Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)")
_RES_RE = re.compile(r"\b(\d{2,5})x(\d{2,5})\b")


def _vprobe(path):
    """问 ffmpeg 要时长和分辨率。它没有输入输出时的退出码是 1，输出里照样有。"""
    exe = _video.exe_path() if _video else None
    if not exe:
        return None
    try:
        out = _video._run([str(exe), "-hide_banner", "-i", str(path)]).stdout.decode(
            "utf-8", "ignore")
    except Exception:
        return None
    m = _DUR_RE.search(out)
    secs = (int(m.group(1)) * 3600 + int(m.group(2)) * 60 + float(m.group(3))) if m else 0
    r = _RES_RE.search(out)
    w, h = (int(r.group(1)), int(r.group(2))) if r else (0, 0)
    if w and h and w < h:
        w, h = h, w
    return {"seconds": round(secs, 1), "w": w, "h": h}


def api_vidsize(body):
    """转之前先把时长、分辨率、原始大小报给界面，好算「转完大概多大」。"""
    paths = [str(x).strip() for x in (body.get("paths") or []) if str(x).strip()]
    total = 0
    secs = 0.0
    w = h = 0
    n = 0
    for f in paths:
        p = Path(f)
        if not p.is_file() or not (_video and _video.is_video(f)):
            continue
        n += 1
        try:
            total += p.stat().st_size
        except OSError:
            pass
        info = _vprobe(p)
        if info:
            secs += info["seconds"]
            w = max(w, info["w"])
            h = max(h, info["h"])
    return {"count": n, "bytes": total, "seconds": round(secs, 1), "w": w, "h": h}


def api_convert(body):
    """换格式：音频走 libsndfile，视频走自带的精简 ffmpeg，都在本机做。"""
    if _video is not None:
        files0 = [str(x).strip() for x in (body.get("files") or []) if str(x).strip()]
        to0 = (body.get("to") or "mp3").strip().lower().lstrip(".")
        vids = [f for f in files0 if _video.is_video(f)]
        auds = [f for f in files0 if not _video.is_video(f)]
        if vids and to0 in _video.TARGETS:
            out0 = (body.get("out") or "").strip() or None
            q0 = int(body.get("quality") or 75)
            _con_write(f'\n> convert --to {to0}  （视频 {len(vids)} 个）\n')
            rows, failed = _video.convert_many(vids, to0, out0, q0)
            for r in rows:
                _con_write(f'  {Path(r["dst"]).name}  {r["old"]} → {r["new"]} 字节  '
                           f'({r["seconds"]} 秒)\n')
            for name, why in failed:
                _con_write(f'  ! {name}: {why}\n')
            rest = []
            if auds:
                if _audio is not None and to0 in _audio.FORMATS:
                    r2, f2 = _audio.convert_many(auds, to0, out0)
                    rows += r2
                    failed += f2
                else:
                    for a in auds:
                        failed.append((Path(a).name, "音频转不了 " + to0.upper()))
            if not rows and not failed:
                raise ValueError("这些文件都转不了 " + to0.upper())
            return {"rows": rows, "failed": failed}
    if _audio is None:
        raise ValueError("音频内核没加载上，重新解压一次程序")
    files = [str(x).strip() for x in (body.get("files") or []) if str(x).strip()]
    if not files:
        raise ValueError("先选要转的文件")
    to = (body.get("to") or "mp3").strip().lower().lstrip(".")
    out = (body.get("out") or "").strip() or None
    if to not in _audio.FORMATS:
        raise ValueError("只能转成 " + " / ".join(_audio.TARGETS))
    can = _audio.writable_targets()
    if to not in can:
        raise ValueError(f"这台机器的音频内核写不出 {to.upper()}，能写的是 "
                         + " / ".join(x.upper() for x in can))

    _con_write(f'\n> convert --to {to}  （{len(files)} 个文件）\n')
    rows, failed = _audio.convert_many(files, to, out)
    for r in rows:
        _con_write(f'  {Path(r["dst"]).name}  {r["old"]} → {r["new"]} 字节  '
                   f'({r["seconds"]} 秒)\n')
    for name, why in failed:
        _con_write(f'  ! {name}: {why}\n')
    if not rows and not failed:
        raise ValueError("这些都不是音频文件")
    return {"rows": rows, "failed": failed}


def api_bind(body):
    """装订留白检测：图片 / PDF / 整个文件夹，逐页量四周空白够不够装订。"""
    raw = body.get("paths")
    if raw is None:
        raw = body.get("path") or ""
    if isinstance(raw, str):
        paths = [x for x in re.split(r"[\r\n]+", raw) if x.strip()]
    elif isinstance(raw, (list, tuple)):
        paths = [str(x) for x in raw if str(x).strip()]
    else:
        paths = []
    if not paths:
        raise ValueError("先选要检测的文件或文件夹")
    res = F.bind_check(paths,
                       size=(body.get("size") or "medium"),
                       side=(body.get("side") or "left"),
                       custom_mm=body.get("custom_mm") or 0,
                       judge=(body.get("judge") or "strict"),
                       loose_pct=(body.get("loose_pct") if body.get("loose_pct") is not None else 0.5))
    _con_write(f'\n> bind --side {res["side"]}  要求 {res["need_mm"]}mm\n')
    _con_write(f'  {res["judge"] == "strict" and "严格" or "宽松"}标准，'
               f'看了 {res["pages"]} 页，{res["bad"]} 页不够\n')
    return res


ROUTES["/api/bind"] = api_bind
ROUTES["/api/bindexport"] = api_bindexport
ROUTES["/api/quit"] = api_quit
ROUTES["/api/merge"] = api_merge
ROUTES["/api/ping"] = api_ping
ROUTES["/api/bye"] = api_bye
ROUTES["/api/img"] = api_img
ROUTES["/api/imgsize"] = api_imgsize
ROUTES["/api/drop/poll"] = api_drop_poll
ROUTES["/api/console/run"] = api_console_run
ROUTES["/api/console/poll"] = api_console_poll
ROUTES["/api/console/clear"] = api_console_clear
ROUTES["/api/pdfsplit"] = api_pdfsplit
ROUTES["/api/wordsplit"] = api_wordsplit
ROUTES["/api/xlssplit"] = api_xlssplit
ROUTES["/api/topdf"] = api_topdf
ROUTES["/api/enc"] = api_enc
ROUTES["/api/fill"] = api_fill
def api_doc_convert(body):
    files = body.get("files") or []
    if isinstance(files, str):
        files = [files]
    files = [str(x).strip() for x in files if str(x).strip()]
    to = (body.get("to") or "").strip()
    out = (body.get("out") or "").strip()
    if not files:
        raise ValueError("先把文件加进来")
    if not to:
        raise ValueError("没说转成什么")
    log = call(F.cmd_convert, files=files, to=to, out=out,
               dpi=int(body.get("dpi") or 150))
    log = _clean_log(log)
    if "一个都没转成" in log or "出错：" in log:
        err = re.search(r"(?:\[错误\]|出错：)\s*(.+)", log)
        raise ValueError(err.group(1).strip() if err else "转换没成，原因见运行记录")
    return {"log": log}


def api_seq_renumber(body):
    """一键重排序号：把这一份里能认出来的表格序号列，按行序顺成 1、2、3…"""
    f = str(body.get("file") or "").strip().strip('"')
    if not f:
        raise ValueError("先选一份文件")
    src = Path(f)
    if not src.is_file():
        raise ValueError(f"这个文件找不到：{src.name}")
    out = str(body.get("out") or "").strip() or None
    try:
        res = F.seq_renumber_file(src, table=int(body.get("table") or 0),
                                  out=Path(out) if out else None)
    except RuntimeError as exc:
        raise ValueError(str(exc))
    parts = "、".join(f"{d['where']} {d['rows']} 行" for d in res["tables"])
    res["log"] = f"[完成] 序号已顺好：{parts} → {res['out']}"
    return res


def api_seq_plan(body):
    """只算不写：这张表该顺成什么号，界面拿它直接改右栏预览。"""
    f = str(body.get("file") or "").strip().strip('"')
    if not f:
        raise ValueError("先选一份文件")
    src = Path(f)
    if not src.is_file():
        raise ValueError(f"这个文件找不到：{src.name}")
    try:
        return F.seq_plan(src, table=int(body.get("table") or 0))
    except RuntimeError as exc:
        raise ValueError(str(exc))


ROUTES["/api/seq-plan"] = api_seq_plan


ROUTES["/api/compare"] = api_compare
ROUTES["/api/seq-renumber"] = api_seq_renumber
ROUTES["/api/doc-convert"] = api_doc_convert
ROUTES["/api/delete"] = api_delete
ROUTES["/api/delete/preview"] = api_delete_preview
ROUTES["/api/clean"] = api_clean
ROUTES["/api/clean/start"] = api_clean_start
ROUTES["/api/clean/progress"] = api_clean_progress
ROUTES["/api/clean/preview"] = api_clean_preview
ROUTES["/api/diskfree"] = api_diskfree
ROUTES["/api/zipmake"] = api_zipmake
ROUTES["/api/ocr"] = api_ocr
ROUTES["/api/imggroup"] = api_imggroup
ROUTES["/api/sysinfo"] = api_sysinfo
ROUTES["/api/convert"] = api_convert
ROUTES["/api/vidsize"] = api_vidsize


_CAPS_LOCK = threading.Lock()
_CAPS_CACHE = None
CAPS_TTL = 600.0        # 秒；超过就顺带重扫一次，装完插件不用手动点也能更新


def _caps_build(body):
    """真去扫一遍：探测插件、压缩器、OCR 引擎、音视频编码。

    这一趟是要动磁盘、还可能起子进程试 --version 的，实测 300~500ms。
    界面在四个地方各问一次，扫四遍既慢又互相抢线程，所以缓存一份。
    """
    if body.get("refresh"):
        try:
            F.reset_probes()
        except Exception:
            pass
    targets = []
    try:
        targets = _audio.writable_targets() if _audio else []
    except Exception:
        targets = []
    return {
        "audio": targets,
        "audio_read": sorted(_audio.READ_EXTS) if _audio else [],
        "video": (_video.capabilities() if _video else []),
        "zip": True,
        "archiver": (lambda: (lambda a: a[0][0] if a else "")(F.find_archivers()))(),
        "pack": F.pack_capabilities(),
        "plugins": F.scan_plugins(),
        "ocr": F.ocr_engine_state(),
    }


def api_caps(body):
    """告诉界面：这台机器上到底哪些能力真开着。界面据此只摆能用的选项。

    每次启动都是新的进程，缓存本来就是空的 —— 所以「关掉重开」一定会重扫。
    程序开着的时候在外面装了软件，点「重新检测」走 refresh 再扫一遍。
    同一进程里 10 分钟内直接给上次的结果，界面四处调用不会各扫一遍。
    """
    global _CAPS_CACHE
    force = bool(body.get("refresh"))
    if not force and _CAPS_CACHE is not None:
        data, born = _CAPS_CACHE
        if time.time() - born < CAPS_TTL:
            return data
    with _CAPS_LOCK:
        if not force and _CAPS_CACHE is not None:
            data, born = _CAPS_CACHE
            if time.time() - born < CAPS_TTL:
                return data
        data = _caps_build(body)
        _CAPS_CACHE = (data, time.time())
        return data


ROUTES["/api/caps"] = api_caps


def api_arc_list(body):
    """不解压，先看看包里有啥。加密包必须先给对密码才返回列表。"""
    f = (body.get("path") or "").strip()
    if not f:
        raise ValueError("先挑一个压缩包")
    pth = Path(f)
    if not pth.is_file():
        raise ValueError(f"这个包不在了：{f}")
    pw = (body.get("password") or "").strip()
    try:
        info = F.arc_list(pth, pw)
    except F.NeedPassword as exc:
        # 200 + need_password：前端据此弹密码框，密码错时 wrong=True 重弹。
        return {"need_password": True, "names": exc.names,
                "wrong": getattr(exc, "wrong", False),
                "kind": getattr(exc, "kind", "archive"),
                "items": [], "count": 0, "bytes": 0, "trunc": False,
                "encrypted": True}
    except RuntimeError as exc:
        raise ValueError(str(exc))
    items = info.get("items") or []
    total = sum(i.get("size") or 0 for i in items if not i.get("isdir"))
    return {"kind": info.get("kind"), "items": items[:2000],
            "count": len(items), "bytes": total, "trunc": len(items) > 2000,
            "encrypted": bool(info.get("encrypted")),
            "preview": bool(info.get("preview", True)),
            "note": info.get("note") or ""}


def api_arc_pick(body):
    """只解点名的几个，别的留在包里。"""
    f = (body.get("path") or "").strip()
    names = [str(x) for x in (body.get("items") or []) if str(x).strip()]
    if not f or not names:
        raise ValueError("先挑包、再挑要解的文件")
    pth = Path(f)
    if not pth.is_file():
        raise ValueError(f"这个包不在了：{f}")
    out = (body.get("out") or "").strip()
    outdir = Path(out) if out else pth.parent / pth.stem
    pw = (body.get("password") or "").strip()
    force = bool(body.get("force"))
    try:
        n, where = F.arc_extract_pick(
            pth, names, outdir, pw,
            bool(body.get("flat")), not bool(out), force)
    except F.NeedPassword as exc:
        return {"need_password": True, "names": exc.names,
                "wrong": getattr(exc, "wrong", False),
                "kind": getattr(exc, "kind", "archive"), "log": ""}
    except RuntimeError as exc:
        raise ValueError(str(exc))
    shown = where.name if Path(where).is_file() else str(where)
    return {"log": f"解出 {n} 个 → {shown}", "out": str(where)}


def api_pdfmerge(body):
    """几个 PDF 合成一份，顺序按给进来的顺序。"""
    files = [str(x).strip() for x in (body.get("files") or []) if str(x).strip()]
    if len(files) < 2:
        raise ValueError("至少两个 PDF 才能合")
    out = (body.get("out") or "").strip() or None
    log = call(F.cmd_pdf_merge, paths=files, out=out,
               password=(body.get("password") or ""))
    hit = re.search(r"输出[：:]\s*(.+?)\s*$", log, re.M)
    target = hit.group(1).strip() if hit else None
    return {"log": log, "out": target, "openFile": target}


ROUTES["/api/pdfmerge"] = api_pdfmerge

def api_proofread_fix(body):
    """把校对结果里能自动改的落回文件，返回改了哪些、哪些得人工看。"""
    src = (body.get("file") or "").strip()
    out = (body.get("out") or "").strip()
    if not src:
        raise ValueError("没给文件")
    srcp = Path(src)
    if not srcp.is_file():
        raise ValueError(f"找不着这个文件：{src}")
    if not out:
        out = str(srcp.parent / (srcp.stem + T("（已校对）", " (corrected)") + srcp.suffix))
    picks = body.get("picks")
    if isinstance(picks, list):
        picks = [int(x) for x in picks if str(x).strip().isdigit()]
    elif picks in (None, "", "all"):
        picks = None
    total = body.get("total")
    ck = body.get("checks")
    checks = {str(x) for x in ck if str(x).strip()} if isinstance(ck, list) and ck else None
    res = F.proofread_fix(srcp, Path(out), picks, checks=checks,
                          expect_total=int(total) if total not in (None, "") else None,
                          customs=body.get("customs") or None,
                          seq=body.get("seq") or None)
    return {"ok": True, "result": res}


def api_proofread_report(body):
    """按校对清单一键出报告：每条问题 + 现在处理到哪一步 + 改成了什么。

    落一份 docx 放在源文件旁边，不动原件。清单以界面里那份为准，
    所以已改 / 忽略 / 还没处理的都能如实写进去。
    """
    src = (body.get("file") or "").strip()
    rows = body.get("rows") or []
    stats = body.get("stats") or {}
    if not src:
        raise ValueError("没给文件")
    srcp = Path(src)
    if not srcp.is_file():
        raise ValueError(f"找不着这个文件：{src}")
    if not isinstance(rows, list) or not rows:
        raise ValueError("这份校对结果里没有条目，没什么可导的")
    en = getattr(F, "OUT_LANG", "zh") == "en"

    from docx import Document
    from docx.shared import Pt, Cm, RGBColor
    from docx.enum.text import WD_ALIGN_PARAGRAPH
    from docx.oxml.ns import qn

    doc = Document()
    st = doc.styles["Normal"]
    st.font.name = "Microsoft YaHei" if not en else "Calibri"
    st.font.size = Pt(9)
    st.element.rPr.rFonts.set(qn("w:eastAsia"), "微软雅黑" if not en else "Calibri")
    sec = doc.sections[0]
    sec.left_margin = sec.right_margin = Cm(1.8)
    sec.top_margin = sec.bottom_margin = Cm(1.6)

    h = doc.add_paragraph()
    hr = h.add_run(T(f"{srcp.stem} 校对报告", f"Proofreading report — {srcp.stem}"))
    hr.bold = True
    hr.font.size = Pt(16)

    tot = len(rows)
    fixed = int(stats.get("fix") or 0)
    skip = int(stats.get("skip") or 0)
    left = max(0, tot - fixed - skip)
    line = T(f"共 {tot} 条　已改 {fixed} 条　忽略 {skip} 条　还没处理 {left} 条",
             f"{tot} issues · fixed {fixed} · ignored {skip} · open {left}")
    p0 = doc.add_paragraph()
    r0 = p0.add_run(line)
    r0.font.size = Pt(10)
    p1 = doc.add_paragraph()
    r1 = p1.add_run(T("原件没动；报告只记录这份清单的处理情况。",
                      "The original file is untouched; this report only records the review."))
    r1.font.size = Pt(8.5)
    r1.font.color.rgb = RGBColor(0x77, 0x82, 0x8E)

    heads = [T("序号", "#"), T("位置", "Where"), T("类型", "Kind"),
             T("原文", "Original"), T("建议", "Suggestion"),
             T("处理", "Status"), T("改后", "After")]
    tb = doc.add_table(rows=1, cols=len(heads))
    tb.style = "Table Grid"
    hdr = tb.rows[0].cells
    for i, hh in enumerate(heads):
        c = hdr[i].paragraphs[0]
        c.alignment = WD_ALIGN_PARAGRAPH.CENTER
        rr = c.add_run(hh)
        rr.bold = True
        rr.font.size = Pt(9)
    for i, it in enumerate(rows, 1):
        it = it if isinstance(it, dict) else {}
        dec = str(it.get("state") or "")
        word = ({"fix": T("已改", "fixed"), "skip": T("忽略", "ignored")}
                .get(dec, T("待处理", "open")))
        vals = [str(i), str(it.get("pos") or ""), str(it.get("kind") or ""),
                str(it.get("snip") or ""), str(it.get("suggest") or ""), word,
                str(it.get("after") or "")]
        cells = tb.add_row().cells
        for k, v in enumerate(vals):
            cc = cells[k].paragraphs[0]
            if k in (0, 5):
                cc.alignment = WD_ALIGN_PARAGRAPH.CENTER
            rr = cc.add_run(v)
            rr.font.size = Pt(8.5)
            if k == 5:
                rr.bold = dec in ("fix", "skip")
    doc.add_paragraph()
    tail = doc.add_paragraph()
    rt = tail.add_run(T("由 FileToolbox 校对结果导出", "Exported from FileToolbox proofreading"))
    rt.font.size = Pt(8)
    rt.font.color.rgb = RGBColor(0x99, 0xA3, 0xAE)

    # 文件名跟着界面语言走：英文界面下不该冒出中文括号名
    _tail = T("（校对报告）", " (proofreading report)")
    out_p = Path((body.get("out") or "").strip()
                 or str(srcp.parent / (srcp.stem + _tail + ".docx")))
    n = 1
    while out_p.exists():
        out_p = out_p.with_name(f"{srcp.stem}{_tail}({n}).docx")
        n += 1
    doc.save(str(out_p))
    return {"ok": True, "out": str(out_p), "rows": len(rows)}


ROUTES["/api/proofread-fix"] = api_proofread_fix

ROUTES["/api/proofread-report"] = api_proofread_report

ROUTES["/api/arclist"] = api_arc_list
ROUTES["/api/arcpick"] = api_arc_pick


def api_ls(body):
    """列目录，给界面里那个自带的选择器用（文件夹、文件都用它）。

    不调系统对话框：那玩意在这台机器上要走 PowerShell，等两秒，还弹成英文的
    「选择文件」。这里一次 scandir 就能把子目录和文件一起列出来，毫秒级。
    """
    raw = (body.get("path") or "").strip().strip('"')
    want_files = bool(body.get("files"))
    exts = {"." + e.strip().lstrip(".").lower()
            for e in (body.get("ext") or "").split(",") if e.strip()}
    drives = []
    if os.name == "nt":
        for letter in "CDEFGHIJKLMNOPQRSTUVWXYZ":
            root = f"{letter}:\\"
            try:
                if os.path.exists(root):
                    drives.append(root)
            except OSError:
                pass
    else:
        drives = ["/"]

    if not raw or raw in ("计算机", "此电脑", "This PC", "root"):
        return {"path": "", "parent": "", "dirs": [], "files": [], "drives": drives}

    q = Path(raw)
    if not q.is_dir():
        raise ValueError(f"没有这个文件夹：{raw}")
    dirs, files = [], []
    fcount = 0
    try:
        with os.scandir(str(q)) as it:
            for e in it:
                try:
                    isdir = e.is_dir(follow_symlinks=False)
                except OSError:
                    isdir = False
                if isdir:
                    if e.name.startswith("$") or e.name.lower() == "system volume information":
                        continue          # 系统目录，进去了也只有报错
                    dirs.append({"name": e.name, "path": str(q / e.name)})
                    continue
                if not want_files or e.name.startswith("$"):
                    continue
                if exts and os.path.splitext(e.name)[1].lower() not in exts:
                    continue
                fcount += 1
                if len(files) < 600:      # 一个目录几千个文件时只摆前 600，用筛选框缩小
                    try:
                        sz = e.stat().st_size
                    except OSError:
                        sz = 0
                    files.append({"name": e.name, "path": str(q / e.name), "size": sz})
    except PermissionError:
        raise ValueError(f"没有权限进这个文件夹：{raw}")
    except OSError as exc:
        raise ValueError(f"读不了这个文件夹：{exc}")
    if want_files and body.get("recursive"):
        # 选一个文件夹、把里面（含子目录）的同类文件全收进来
        got = []
        try:
            for p2 in q.rglob("*"):
                if len(got) >= 3000:
                    break
                try:
                    if not p2.is_file():
                        continue
                    if exts and p2.suffix.lower() not in exts:
                        continue
                    got.append({"name": p2.name, "path": str(p2),
                                "size": p2.stat().st_size})
                except OSError:
                    continue
        except OSError:
            pass
        files = got
        fcount = len(got)
    dirs.sort(key=lambda d: d["name"].lower())
    files.sort(key=lambda f: f["name"].lower())
    parent = "" if q.parent == q else str(q.parent)
    return {"path": str(q), "parent": parent, "dirs": dirs[:800], "files": files,
            "file_total": fcount, "drives": drives, "more": max(0, len(dirs) - 800)}


ROUTES["/api/ls"] = api_ls


def api_places(body):
    """桌面 / 文档 / 下载的真实位置。OneDrive 接管的机器这几处是重定向的，
    只能读注册表，硬拼 %USERPROFILE%\\Desktop 会指到空的旧目录。"""
    out = []
    if os.name == "nt":
        import winreg
        keys = (("桌面", "Desktop"), ("文档", "Personal"),
                ("下载", "{374DE290-123F-4565-9164-39C4925E467B}"))
        try:
            k = winreg.OpenKey(
                winreg.HKEY_CURRENT_USER,
                r"Software\Microsoft\Windows\CurrentVersion\Explorer\User Shell Folders")
            for name, key in keys:
                try:
                    v, _ = winreg.QueryValueEx(k, key)
                    pth = os.path.expandvars(str(v))
                    if os.path.isdir(pth):
                        out.append({"name": name, "path": pth})
                except OSError:
                    continue
        except OSError:
            out = []
    if not out:
        for name, sub in (("桌面", "Desktop"), ("文档", "Documents"), ("下载", "Downloads")):
            pth = Path.home() / sub
            if pth.is_dir():
                out.append({"name": name, "path": str(pth)})
    return {"places": out}


ROUTES["/api/places"] = api_places




def api_reveal(body):
    """在资源管理器里定位到这个文件（或打开它的文件夹）。"""
    raw = (body.get("path") or "").strip().strip('"')
    if not raw:
        raise ValueError("不知道要打开哪")
    # 兜底：结果文字里路径后面常跟「（N 个覆盖…）」这类说明，前端已剥，这里再剥一次，
    # 免得把中文说明吃进路径导致误判"位置已经不在了"。
    raw = re.split(r"[（(]", raw, 1)[0].strip().strip('"')
    q = Path(raw)
    if not q.exists():
        raise ValueError(f"这个位置已经不在了：{raw}")
    target = q if q.is_dir() else q.parent
    import subprocess
    try:
        if os.name == "nt":
            # explorer 对 /select 的引号极挑：路径带空格（比如「FileToolbox 报告」）
            # 时列表传参会被解析错，结果退回到「文档」目录，看着像没反应。
            # 干脆打开它所在的文件夹，路径整串带引号交给命令行，最稳。
            subprocess.Popen('explorer "{}"'.format(str(target)), close_fds=True)
        else:
            subprocess.Popen(["xdg-open", str(target)],
                             stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    except Exception as exc:
        raise ValueError(f"打不开这个位置：{target}（{exc}）")
    return {"opened": str(target)}


ROUTES["/api/reveal"] = api_reveal


def api_open(body):
    """用系统默认程序打开这个文件。

    和 reveal 分开：reveal 是"在文件夹里看一眼"，这个是"直接把文件打开"。
    只认文件；目录请走 reveal。
    """
    raw = (body.get("path") or "").strip().strip('"')
    if not raw:
        raise ValueError("不知道要打开哪个文件")
    raw = re.split(r"[（(]", raw, 1)[0].strip().strip('"')
    q = Path(raw)
    if not q.exists():
        raise ValueError(f"这个文件已经不在了：{raw}")
    if q.is_dir():
        raise ValueError("这是个文件夹，用「打开文件夹」")
    import subprocess
    import sys as _sys
    try:
        if os.name == "nt":
            os.startfile(str(q))                      # noqa: 只在本机、用户自己点的
        elif _sys.platform == "darwin":
            subprocess.Popen(["open", str(q)],
                             stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        else:
            subprocess.Popen(["xdg-open", str(q)],
                             stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    except Exception as exc:
        raise ValueError(f"打不开这个文件：{q.name}（{exc}）")
    return {"opened": str(q)}


ROUTES["/api/open"] = api_open


_PS_LOCATE = r"""
$ErrorActionPreference = 'Stop'
$dir = Split-Path -Parent $MyInvocation.MyCommand.Path
$path = (Get-Content -LiteralPath (Join-Path $dir 'p.txt') -Raw -Encoding UTF8).Trim()
$text = (Get-Content -LiteralPath (Join-Path $dir 't.txt') -Raw -Encoding UTF8).Trim()
try { $app = [Runtime.InteropServices.Marshal]::GetActiveObject('Word.Application') }
catch { $app = New-Object -ComObject Word.Application }
$app.Visible = $true
$doc = $null
foreach ($d in $app.Documents) { try { if ($d.FullName -ieq $path) { $doc = $d; break } } catch {} }
if ($doc -eq $null) { $doc = $app.Documents.Open($path) }
$rng = $doc.Content
$f = $rng.Find
$f.ClearFormatting()
$f.Text = $text
$f.Forward = $true
$f.Wrap = 0
$ok = $f.Execute()
if ($ok) { $rng.Select() }
$app.Activate()
if ($ok) { Write-Output 'HIT' } else { Write-Output 'MISS' }
"""


def _clip(text: str) -> bool:
    """把这段字放进剪贴板，用户切到文档里 Ctrl+F 直接粘。"""
    try:
        import tkinter
        r = tkinter.Tk()
        r.withdraw()
        r.clipboard_clear()
        r.clipboard_append(text)
        r.update()
        r.destroy()
        return True
    except Exception:
        return False


def _locate_word(path: Path, text: str) -> str:
    """Windows 上用 PowerShell 驱动 Word：打开这份文档、把这段字填进查找、跳到命中处。"""
    import subprocess
    import tempfile
    txt = " ".join((text or "").split())
    if not txt:
        return ""
    txt = txt[:200]                       # Word 的 Find.Text 有长度上限
    with F._tmp_cm("ftloc_") as td:
        d = Path(td)
        (d / "p.txt").write_text(str(path), encoding="utf-8")
        (d / "t.txt").write_text(txt, encoding="utf-8")
        ps = d / "go.ps1"
        ps.write_text(_PS_LOCATE, encoding="utf-8-sig")
        try:
            r = subprocess.run(["powershell", "-NoProfile", "-ExecutionPolicy", "Bypass",
                                "-File", str(ps)],
                               capture_output=True, timeout=30)
            out = (r.stdout or b"").decode("utf-8", "ignore")
            if "HIT" in out:
                return "hit"
            if "MISS" in out:
                return "miss"
        except Exception:
            pass
    return ""




def api_peek(body):
    """只读看一眼：这份文件整篇长什么样（对比面板右侧两栏用它铺原文）。

    给了 text 就顺手把命中那一段 / 那一格标出来，面板滚过去就行。
    """
    raw = (body.get("path") or "").strip().strip('"')
    if not raw:
        raise ValueError("不知道要开哪个文件")
    q = Path(raw).expanduser()
    if not q.is_file():
        raise ValueError(f"这个文件已经不在了：{q.name}")
    try:
        v = F.peek_view(q, str(body.get("text") or ""))
    except Exception as exc:
        raise ValueError(f"看不了这个文件：{q.name}（{exc}）")
    if not v:
        raise ValueError("这种文件暂时不能在面板里预览")
    return v


ROUTES["/api/peek"] = api_peek


def api_locate(body):
    """打开「改后」那份文件，并尽量直接落到这一处。

    Word：调本机 PowerShell 驱动 Word，把这段字填进查找、选中命中处；
    其他类型或驱动不成：打开文件，同时把这段字放进剪贴板，Ctrl+F 粘一下即可。
    """
    raw = (body.get("path") or "").strip().strip('"')
    text = str(body.get("text") or "")
    if not raw:
        raise ValueError("不知道要打开哪个文件")
    q = Path(raw).expanduser()
    if not q.is_file():
        raise ValueError(f"这个文件已经不在了：{q.name}")
    import subprocess
    import sys as _sys
    opened = q
    how = ""
    if os.name == "nt" and q.suffix.lower() in (".docx", ".doc"):
        how = _locate_word(q, text)
    if not how:
        try:
            if os.name == "nt":
                os.startfile(str(q))                      # noqa: 本机、用户自己点的
            elif _sys.platform == "darwin":
                subprocess.Popen(["open", str(q)],
                                 stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            else:
                subprocess.Popen(["xdg-open", str(q)],
                                 stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        except Exception as exc:
            raise ValueError(f"打不开这个文件：{q.name}（{exc}）")
    copied = _clip(" ".join((text or "").split())[:400]) if how != "hit" else False
    return {"opened": str(opened), "how": how or "open", "copied": copied}


ROUTES["/api/locate"] = api_locate


def _pid_alive(pid: int) -> bool:
    """进程还在不在。Windows 上不能用 os.kill（那会真的去杀），改用 OpenProcess。"""
    if pid <= 0:
        return False
    if os.name == "nt":
        try:
            import ctypes
            k = ctypes.windll.kernel32
            h = k.OpenProcess(0x1000, False, int(pid))  # QUERY_LIMITED_INFORMATION
            if not h:
                return False
            code = ctypes.c_ulong(0)
            k.GetExitCodeProcess(h, ctypes.byref(code))
            k.CloseHandle(h)
            return code.value == 259  # STILL_ACTIVE
        except Exception:
            return False
    try:
        os.kill(pid, 0)
        return True
    except Exception:
        return False


def _url_alive(url: str) -> bool:
    """锁里那个地址还真的有服务在听吗。

    打包时如果不小心把 instance.lock 带进了安装包，里面记的是打包机上那个 pid 和地址。
    万一这个 pid 在用户的机器上恰好被别的进程占着，_pid_alive 就会说有实例在跑，
    于是程序不启动服务、直接把界面指到一个根本不存在的地址——用户看到的就是白屏。
    所以拿到旧地址时必须真的连一下，连不上就当没有锁。
    """
    try:
        from urllib.parse import urlparse
        u = urlparse(url)
        host = u.hostname or "127.0.0.1"
        port = u.port or (443 if u.scheme == "https" else 80)
        with socket.create_connection((host, port), timeout=0.6):
            return True
    except Exception:
        return False


def _take_instance() -> str:
    """同一份程序只允许跑一个实例。

    第二次双击时不再另起一个服务、另开一个窗口，而是把已经在跑的那个地址
    交回去，外壳照着打开，用户看到的还是同一个界面。返回空串表示自己是第一个。
    """
    lock = DATA_DIR / "instance.lock"
    try:
        info = json.loads(lock.read_text(encoding="utf-8"))
        pid, url = int(info.get("pid") or 0), (info.get("url") or "").strip()
    except Exception:
        info, pid, url = {}, 0, ""
    if pid and url and _pid_alive(pid) and _url_alive(url):
        return url
    try:
        lock.write_text(json.dumps({"pid": os.getpid(), "url": ""}),
                        encoding="utf-8")
    except Exception:
        pass
    return ""


def _lock_own_url(url: str) -> None:
    """端口定下来后把地址写进锁里，后来者才拿得到。"""
    try:
        DATA_DIR.joinpath("instance.lock").write_text(
            json.dumps({"pid": os.getpid(), "url": url}), encoding="utf-8")
    except Exception:
        pass


def _release_instance() -> None:
    try:
        info = json.loads((DATA_DIR / "instance.lock").read_text(encoding="utf-8"))
        if int(info.get("pid") or 0) == os.getpid():
            (DATA_DIR / "instance.lock").unlink()
    except Exception:
        pass


def main():
    # 上一轮被强杀留下的临时目录先收掉（只动自己前缀、只动已经死掉的进程的）
    try:
        F._sweep_tmp()
    except Exception:
        pass
    prev = _take_instance()
    if prev:
        # 已经有一个在跑：告诉外壳打开它，然后自己安静退场
        print(prev, flush=True)
        try:
            DATA_DIR.joinpath("url.txt").write_text(prev, encoding="utf-8")
        except Exception:
            pass
        return
    import atexit
    atexit.register(_release_instance)
    port = 0
    for cand in range(8765, 8865):
        with socket.socket() as s:
            if s.connect_ex(("127.0.0.1", cand)) != 0:
                port = cand
                break
    if not port:
        port = 8765
    srv = ThreadingHTTPServer(("127.0.0.1", port), Handler)
    threading.Thread(target=_idle_guard, daemon=True).start()

    # 趁界面还在启动浏览器，先把能力清单扫一遍放缓存里。
    # 不预热的话，用户第一次点开设置/图片页要干等 300~500ms。
    def _prewarm():
        try:
            api_caps({})
        except Exception:
            pass
    threading.Thread(target=_prewarm, daemon=True).start()
    _drop_init()
    threading.Thread(target=_drop_watch, daemon=True).start()
    url = f"http://127.0.0.1:{port}/?t={_TOKEN}"
    _lock_own_url(url)
    print(url, flush=True)
    # 宿主窗口读这个文件来知道该打开哪个地址
    try:
        from pathlib import Path as _P
        DATA_DIR.joinpath("url.txt").write_text(url, encoding="utf-8")
    except Exception:
        pass
    # 启动器会把 URL 拿去开窗口；命令行直接跑时自己也开一下
    if "--no-browser" not in sys.argv:
        threading.Timer(0.5, lambda: _open_app_window(url)).start()
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    try:
        main()
    except Exception:
        # 后端是静默拉起的，崩溃时把 traceback 落盘，便于在本机日志里查到原因
        try:
            import traceback as _tb
            from pathlib import Path as _BP
            (DATA_DIR / "boot.log").write_text(
                "后端启动失败：\n" + _tb.format_exc(), encoding="utf-8")
        except Exception:
            pass
        raise
