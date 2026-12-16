#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
filetool —— 跨平台（Windows / Linux / macOS）文件工具箱

一个脚本、三个入口（filetool.bat / filetool.sh / python filetool.py），
核心逻辑全部用 Python 标准库实现，装不装第三方库都能跑，装了会自动升级能力。

功能：
  info      环境自检（系统、编码、各功能可用后端）
  scan      目录扫描报告（子文件夹、空文件夹、文件数、类型分布）→ 生成 .xlsx + .md
  mkdir     seq/list  批量新建空文件夹（编号递增 / 按名单 / 多级目录）
  rename    seq    同类名递增批量重命名（输入第一个，自动生成后面的）
            excel  按 Excel/CSV 名单批量改名
            undo   撤销上一次重命名
  encrypt   文件/文件夹密码加密（.toolenc 自带格式 / AES-ZIP / 7z 三种后端自动选择）
  decrypt   解密还原
  word      add/list/move/up/down/remove  合并中转站（排序）
            merge                       合成一个 .docx
  menu      交互式菜单（双击运行时的默认入口）

编码：所有读写自动探测（BOM → UTF-8 → 第三方探测 → GB18030 → cp1252），
      Windows 控制台自动切 UTF-8(65001)，中文路径/文件名全支持。
"""

from __future__ import annotations

import os
import sys

# 便携版把 openpyxl / pypdf 放在同目录的 pylibs 里，这里先接上（源码运行不受影响）
_here = os.path.dirname(os.path.abspath(__file__))
_pylibs = os.path.join(_here, "pylibs")
if os.path.isdir(_pylibs) and _pylibs not in sys.path:
    sys.path.insert(0, _pylibs)

import argparse
import atexit
import base64
import contextlib
import csv
import difflib
import hashlib
import hmac
import io
import json
import os
import re
import shutil
import struct
import subprocess
import sys
import tempfile
import threading
import time
import zipfile
import zlib
from pathlib import Path
from pathlib import PurePosixPath

VERSION = "1.3"
IS_WIN = os.name == "nt"

# =============================================================================
# 0. 控制台 / 通用工具
# =============================================================================


def setup_console() -> None:
    """Windows 控制台切到 UTF-8，避免中文乱码；所有平台统一输出编码。"""
    if IS_WIN:
        try:
            import ctypes

            ctypes.windll.kernel32.SetConsoleOutputCP(65001)
            ctypes.windll.kernel32.SetConsoleCP(65001)
        except Exception:
            pass
    for stream in (sys.stdout, sys.stderr):
        try:
            stream.reconfigure(encoding="utf-8", errors="replace")
        except Exception:
            pass


def _rule(ch: str = "=", width: int = 66) -> None:
    print(ch * width)


def human_size(n: float) -> str:
    for unit in ("B", "KB", "MB", "GB", "TB"):
        if n < 1024 or unit == "TB":
            return f"{n:.0f} {unit}" if unit == "B" else f"{n:.2f} {unit}"
        n /= 1024.0
    return f"{n:.2f} TB"


def _rel_sort_key(rel: str) -> list:
    """按路径逐段自然排序：001 合同 → 002 劳资 → 010 审计，深层跟着父夹走。"""
    if rel in ("", "."):
        return [(0, 0)]          # 根目录永远排第一
    out: list = []
    for seg in rel.split("/"):
        out.extend(natural_key(seg))
        out.append((1, "/"))
    return out


_CN_DIGITS = {"零": 0, "〇": 0, "一": 1, "二": 2, "两": 2, "三": 3, "四": 4,
              "五": 5, "六": 6, "七": 7, "八": 8, "九": 9,
              "壹": 1, "贰": 2, "叁": 3, "肆": 4, "伍": 5, "陆": 6, "柒": 7, "捌": 8, "玖": 9}
_CN_UNITS = {"十": 10, "拾": 10, "百": 100, "佰": 100, "千": 1000, "仟": 1000}
# 后面跟这些字时，"一二三" 才当数字看（第一卷 / 第三册 / 二〇二六年）
_CN_UNIT_AFTER = "卷册章节篇部集期号页码次版批套份组表附年月日"
_CN_RE = re.compile(r"\d+|[零〇一二两三四五六七八九十百千]+")


def _cn_to_int(s: str) -> int | None:
    """十二 → 12，二〇二六 → 2026，一百零五 → 105；解析不了返回 None。"""
    if not s:
        return None
    s = s.replace("〇", "零").replace("两", "二")
    if not any(ch in _CN_UNITS for ch in s):
        try:
            return int("".join(str(_CN_DIGITS[ch]) for ch in s))
        except KeyError:
            return None
    total = 0
    num = 0
    for ch in s:
        if ch in _CN_DIGITS:
            num = _CN_DIGITS[ch]
        elif ch in _CN_UNITS:
            total += (num or 1) * _CN_UNITS[ch]
            num = 0
        else:
            return None
    return total + num


def natural_key(name: str) -> list:
    """自然排序：(第一卷 = 1) < 第二卷 = 2 < 第十卷 = 10；文件2 < 文件10。

    返回 [(0, 数字) / (1, 文本), ...]，两边类型永远可比，不会因 int/str 混排报错。
    """
    out: list = []
    pos = 0
    for m in _CN_RE.finditer(name):
        if m.start() > pos:
            out.append((1, name[pos:m.start()].lower()))
        tok = m.group(0)
        if tok.isdigit():
            out.append((0, int(tok)))
        else:
            before = name[m.start() - 1] if m.start() > 0 else ""
            after = name[m.end()] if m.end() < len(name) else ""
            if before == "第" or after in _CN_UNIT_AFTER:
                v = _cn_to_int(tok)
                out.append((0, v) if v is not None else (1, tok.lower()))
            else:
                out.append((1, tok.lower()))
        pos = m.end()
    if pos < len(name):
        out.append((1, name[pos:].lower()))
    return out


def die(msg: str, code: int = 1) -> "None":
    print(f"[错误] {msg}", file=sys.stderr)
    sys.exit(code)


def ok(msg: str) -> None:
    print(f"[完成] {msg}")


def warn(msg: str) -> None:
    print(f"[提示] {msg}")


def info(msg: str) -> None:
    print(f"      {msg}")


# ---- 外部引擎命令行回显（后台控制台可见；密码/密钥打码）----
_EXT_SECRET_SW = re.compile(r'^(-(?:hp|p|P|K))(:?)(.*)$')


def _ext_cmd_line(argv: list[str]) -> str:
    """把外部命令拼成一行可读命令；密码/密钥开关后的取值一律打码，路径原样保留。"""
    parts: list[str] = []
    secret_next = False
    for a in argv:
        if secret_next:
            parts.append("***")
            secret_next = False
            continue
        m = _EXT_SECRET_SW.match(a)
        if m:
            if m.group(3):
                a = f"{m.group(1)}{m.group(2)}***"
            else:
                secret_next = True      # 开关与值分开传，下一个参数就是密码/密钥
        parts.append(f'"{a}"' if " " in a else a)
    return " ".join(parts)


def _log_ext(argv: list[str]) -> None:
    """外部引擎实际要跑的命令行写进后台控制台（敏感值已打码）。"""
    print(f"[ext] {_ext_cmd_line(argv)}")


def ask_yes(question: str, default: bool = False) -> bool:
    tip = "[Y/n]" if default else "[y/N]"
    try:
        ans = input(f"{question} {tip} ").strip().lower()
    except (EOFError, KeyboardInterrupt):
        return False
    if not ans:
        return default
    return ans[0] == "y"


def unique_path(path: Path) -> Path:
    """目标已存在时自动加 (1)(2)…，不覆盖用户文件。"""
    if not path.exists():
        return path
    stem, suffix = path.stem, path.suffix
    for i in range(1, 10000):
        cand = path.with_name(f"{stem}({i}){suffix}")
        if not cand.exists():
            return cand
    raise RuntimeError(f"无法生成不冲突的文件名: {path}")


# =============================================================================
# 1. 编码自动探测（UTF-8 / GBK / UTF-16 / 其它）
# =============================================================================

_BOM_TABLE = (
    (b"\xef\xbb\xbf", "utf-8-sig"),
    (b"\xff\xfe\x00\x00", "utf-32-le"),
    (b"\x00\x00\xfe\xff", "utf-32-be"),
    (b"\xff\xfe", "utf-16-le"),
    (b"\xfe\xff", "utf-16-be"),
)


def _cjk_ratio(text: str) -> float:
    """中文字符占比，用来校正第三方探测的误判（如 GBK 被认成韩文 cp949）。"""
    if not text:
        return 0.0
    cjk = sum(1 for ch in text if "\u4e00" <= ch <= "\u9fff" or "\u3400" <= ch <= "\u4dbf")
    return cjk / len(text)


# ---------------------------------------------------------------------------
# 按"解出来像不像人话"来选编码
#
# 老办法是让探测器报一个编码然后照它解，可探测器对中文特别容易把 UTF-8 认成
# GBK —— 文件本来一字不差，就是这么一认，屏幕上变成「鍏徃鍚嶇О」，看着像坏了，
# 其实字节一个没丢，换个解法学立刻恢复正常。所以这里不看探测器脸色：
# 把几种解码都试一遍，谁解出来是正常中文就选谁。
# ---------------------------------------------------------------------------
_CN_COMMON_CACHE: set[str] | None = None


def _cn_common() -> set[str]:
    """GB2312 一级字表（3755 个最常用汉字），用来给解码结果打"像不像人话"的分。"""
    global _CN_COMMON_CACHE
    if _CN_COMMON_CACHE is None:
        bag: set[str] = set()
        for hi in range(0xB0, 0xD8):
            for lo in range(0xA1, 0xFF):
                try:
                    bag.add(bytes([hi, lo]).decode("gb2312"))
                except Exception:
                    pass
        _CN_COMMON_CACHE = bag
    return _CN_COMMON_CACHE


def text_score(s: str) -> float:
    """给一段解出来的文本打分：常用汉字最值钱，生僻汉字扣分，替换符重罚。"""
    if not s:
        return 0.0
    common = _cn_common()
    cjk = 0
    com = 0
    asc = 0
    ctrl = 0
    lat = 0
    for ch in s:
        o = ord(ch)
        if 0x4E00 <= o <= 0x9FFF:
            cjk += 1
            if ch in common:
                com += 1
        elif 0x20 <= o <= 0x7E:
            asc += 1
        elif 0x80 <= o <= 0x24F:
            lat += 1          # 西欧扩展字母，见下
        elif o < 32 and ch not in "\r\n\t":
            ctrl += 1
    # 成串的 é ´ Â 这类字，是 GBK 字节被当单字节方案硬解出来的典型长相；
    # 单个（人名里的 é）不算问题，成串才有罪，所以按个数轻扣。
    return com * 2 - (cjk - com) + asc * 0.5 - lat * 0.8 - ctrl * 5 - s.count("\ufffd") * 50


# 严格编码：字节不合规范就解不开，所以它能解开就说明八成是它
_DECODE_STRICT = ("utf-8-sig", "utf-8", "gb18030", "big5")
# 宽松编码：什么字节都能解成"字符"，只有在严格编码全解不开时才轮到它们，
# 否则一份乱码的 GBK 文件会被硬解成 "µ¥Î»Ãû" 这种西欧字符还看着挺像样
_DECODE_LOOSE = ("utf-16", "cp1252", "latin-1")
_DECODE_CANDIDATES = _DECODE_STRICT + _DECODE_LOOSE


def _utf16_plausible(raw: bytes) -> bool:
    """UTF-16 没有 BOM 时，只要字节数是偶数它就能"解成功"，解出来全是鬼画符。
    所以没有 BOM 的 UTF-16 要先看到大量 0 字节（ASCII 区字符的高位）才认。"""
    if raw[:2] in (b"\xff\xfe", b"\xfe\xff"):
        return True
    return len(raw) >= 8 and raw.count(0) / len(raw) > 0.25


def _euro_80(raw: bytes) -> bytes:
    """GBK 里单独一个 0x80 代表欧元符「€」（微软自家扩展），可 Python 的
    gbk / gb18030 全都不认这一个字节，整份文件就因为一个 € 解不开。
    这里把它换成 GB18030 正规写法 A2E3。只动孤立出现的 0x80，
    跟在汉字后面的那半个字节（GBK 低位也可以是 0x80）原样不动。
    先看这文件到底像不像中文：连一对高位字节都没有（西欧文本里的 é 是孤零零
    一个），就不该按中文那套去动它，否则一份 latin-1 文件会被贴上 GBK 的标签。"""
    if b"\x80" not in raw:
        return raw
    if not _GB_PAIR_RE.search(raw):
        return raw
    out = bytearray()
    i = 0
    n = len(raw)
    while i < n:
        b = raw[i]
        if b >= 0x81 and i + 1 < n and 0x40 <= raw[i + 1] <= 0xFE and raw[i + 1] != 0x7F:
            out += raw[i:i + 2]          # 一个完整的双字节汉字，连低位一起吃掉
            i += 2
        elif b == 0x80:
            out += b"\xa2\xe3"           # 孤立 0x80 = €
            i += 1
        else:
            out.append(b)
            i += 1
    return bytes(out)


_VOTE_CHUNK = 4096

# 值不值得按 GBK 去修：至少得有一对"高位字节 + 合法低位字节"，才像中文
_GB_PAIR_RE = re.compile(rb"[\x81-\xfe][\x40-\xfe]")


def _vote_decode(raw: bytes) -> tuple[str, str] | None:
    """整体严格解都失败时（文件里夹了坏字节）用：按块投票选编码。

    一块一块来，每块允许丢字节（错位劈开汉字也只是坏一个字），
    谁能把整份文件的大部分认成正常中文，谁就是对的。
    这样前面几百字节烂掉，不会把后面几万字一起连坐。
    文件很大时只抽头、中、尾几段来投票 —— 够判断是哪一族编码了，
    没必要为了一句话跑完几十 MB。
    """
    votes: dict[str, int] = {}
    n = len(raw)
    if n > 262144:                      # 256 KB 以上，抽四段
        step = n // 4
        pieces = [raw[0:65536], raw[step:step + 65536],
                  raw[step * 2:step * 2 + 65536], raw[max(0, n - 65536):]]
    else:
        size = _VOTE_CHUNK if n <= _VOTE_CHUNK * 8 else max(_VOTE_CHUNK, n // 8)
        pieces = [raw[i:i + size] for i in range(0, n, size)]
    for piece in pieces:
        best = None
        for idx, c in enumerate(_DECODE_STRICT):
            data = _euro_80(piece) if c == "gb18030" else piece
            text = data.decode(c, "replace")
            bad = text.count("\ufffd")
            if bad == len(text):
                continue                    # 整块都是替换符，等于没解开
            key = (text_score(text) - bad * 30, -idx)
            if best is None or key > best[0]:
                best = (key, c)
        if best is not None:
            votes[best[1]] = votes.get(best[1], 0) + len(piece)
    if not votes:
        return None
    pick = max(votes, key=votes.get)
    if pick == "gb18030":
        raw = _euro_80(raw)
    return raw.decode(pick, "replace"), pick


def _enc_name(enc: str, raw: bytes) -> str:
    """没有 BOM 的文件不该叫 UTF-8-SIG —— 那只是个带 BOM 的变体名，
    报给用户只会让人以为文件有问题。"""
    if enc == "utf-8-sig" and not raw.startswith(b"\xef\xbb\xbf"):
        return "utf-8"
    return enc


def _pick_in_group(raw: bytes, group: tuple[str, ...]) -> tuple[float, str, str] | None:
    """在一组候选编码里挑解得最好的那个。返回 (分数, 文本, 编码名)。"""
    best = None
    for i, c in enumerate(group):
        if c == "utf-16" and not _utf16_plausible(raw):
            continue
        data = _euro_80(raw) if (c == "gb18030" and group is _DECODE_STRICT) else raw
        try:
            text = data.decode(c)
        except Exception:
            continue
        key = (text_score(text), -i)   # 分数一样时按候选顺序，utf-8 优先
        if best is None or key > best[0]:
            best = (key, text, c)
    return None if best is None else (best[0][0], best[1], best[2])


def best_decode(raw: bytes) -> tuple[str, str] | None:
    """把字节解出来，选那种"解出来最像正常中文"的编码。返回 (文本, 编码名)。"""
    if not raw:
        return "", "utf-8"
    strict = _pick_in_group(raw, _DECODE_STRICT)
    if strict is not None:
        return strict[1], _enc_name(strict[2], raw)

    # 严格编码一个都解不开 —— 要么文件夹了坏字节，要么它压根不是中文编码
    # （比如欧洲的 latin-1）。两种可能都摆出来，按解出来的样子比一比，
    # 谁的文本更像人话选谁，免得把夹了坏字节的 GBK 文件整份降级成西欧乱码。
    cands = []
    loose = _pick_in_group(raw, _DECODE_LOOSE)
    if loose is not None:
        cands.append(loose)
    if len(raw) >= 256:
        voted = _vote_decode(raw)
        if voted is not None:
            cands.append((text_score(voted[0]) - voted[0].count("\ufffd") * 30,
                          voted[0], voted[1]))
    if not cands:
        return None
    best = max(cands, key=lambda t: t[0])
    return best[1], _enc_name(best[2], raw)


# 乱码文本的典型长相：这些字单看是汉字，正常公文里几乎不会连着出现
_GARBLE_MARKS = ("锟斤拷", "烫烫烫", "屯屯屯", "銆", "锛", "鐨", "涓", "鏄", "浜", "浣",
                 "杩", "鍜", "鍏", "鍚", "缁", "璇", "寰", "濂", "鏈", "瀹", "涓", "璺",
                 "å", "ã", "â€", "Ã", "Â", "Ð", "ð")


def looks_garbled(s: str) -> bool:
    """解出来的东西是不是还是一团乱码。"""
    if not s:
        return False
    if sum(s.count(m) for m in _GARBLE_MARKS) >= 2:
        return True
    if sum(1 for ch in s if "\ue000" <= ch <= "\uf8ff") >= 2:
        return True                    # 私人区字符：正常文档里不会出现
    cjk = sum(1 for ch in s if "\u4e00" <= ch <= "\u9fff")
    if cjk >= 8:
        com = sum(1 for ch in s if ch in _cn_common())
        if com / cjk < 0.45:           # 汉字不少，但大半是生僻字，基本就是乱码
            return True
    return False


_RESCUE_CODECS = ("gb18030", "big5", "cp1252", "latin-1", "cp437", "shift_jis")


def rescue_lines(text: str) -> tuple[str, int, int]:
    """逐行反推：救得回来的行救回来，救不回来的原样留着。

    按行做是因为乱码字节是按字走的，跨行拼接会错位；一行一行来，
    最坏也只是那一行没救成，不会把别的行一起带坏。
    返回 (新文本, 救回的行数, 救不回来的行数)。
    """
    out: list[str] = []
    fixed_n = lost_n = 0
    parts = text.splitlines(True) or [text]
    for line in parts:
        if "\ufffd" in line:                 # 这一行当初就被顶成了方块，字节没了
            out.append(line)
            lost_n += 1
            continue
        fx, hist = rescue_text(line)
        if hist:
            out.append(fx)
            fixed_n += 1
        else:
            out.append(line)
    return "".join(out), fixed_n, lost_n


def rescue_text(s: str, rounds: int = 3) -> tuple[str, list[str]]:
    """文本已经被存成乱码了：把字符按老编码编回字节，再按 UTF-8 重解一次。

    能成功的前提是当初只是"编码认错、字节没被替换"。如果当初程序存的时候已经
    用问号或方块顶掉了字节，那就真回不来，这里会原样返回。
    """
    cur = s
    hist: list[str] = []
    for _ in range(rounds):
        pick = None
        for c in _RESCUE_CODECS:
            try:
                b = cur.encode(c)
            except Exception:
                continue
            try:
                nxt = b.decode("utf-8")
            except Exception:
                continue
            if nxt == cur:
                continue
            gain = text_score(nxt) - text_score(cur)
            if gain > 0 and (pick is None or gain > pick[0]):
                pick = (gain, nxt, c)
        if not pick:
            break
        hist.append(f"按 {pick[2]} 编回字节、再按 UTF-8 解（+{pick[0]:.0f} 分）")
        cur = pick[1]
    return cur, hist


def detect_encoding(raw: bytes) -> tuple[str, str]:
    """
    顺序：BOM → 严格 UTF-8 → 无 BOM 的 UTF-16 特征 → 第三方探测 → 中文先验 → 兜底。
    返回 (编码名, 判定依据)。
    """
    for bom, enc in _BOM_TABLE:
        if raw.startswith(bom):
            return enc, "BOM 头"

    # 1) 无 BOM 的 UTF-16：大量 0x00 字节是最强特征
    #    （必须先于 UTF-8 判断：UTF-16 的字节流里 NUL 在 UTF-8 里是合法字符，
    #     直接试 UTF-8 会"成功"，从而把 UTF-16 误判成 UTF-8）
    if len(raw) >= 4 and raw.count(0) / len(raw) > 0.20:
        for enc in ("utf-16-le", "utf-16-be"):
            try:
                text = raw.decode(enc)
            except UnicodeDecodeError:
                continue
            printable = sum(1 for ch in text if ch.isprintable() or ch in "\r\n\t")
            if text and printable / len(text) > 0.85:
                return enc, "UTF-16（大量 0x00 字节，可打印率正常）"

    # 2) 严格 UTF-8
    try:
        text = raw.decode("utf-8")
        if text.count("\x00") <= len(text) * 0.05:
            return "utf-8", "UTF-8 严格校验通过"
    except UnicodeDecodeError:
        pass

    # 3) 剩下的交给解码打分：几种中文编码各解一遍，谁解出来最像正常中文就是谁。
    #    以前这一步是问第三方探测器，可它对中文爱把 GBK 认成 BIG5、韩文、UTF-16，
    #    一份好好的台账被认错，预览就是一片乱码，还会把结论带歪。
    got = best_decode(raw[:1 << 20])
    if got and not got[1].startswith("utf-16"):
        text, enc = got
        if enc in ("utf-8", "utf-8-sig"):
            return enc, "UTF-8 严格校验通过"
        return enc, enc.upper() + "（按内容判定，不是靠猜探测器）"

    # 4) 兜底
    for cand in ("gb18030", "big5", "cp1252"):
        try:
            raw.decode(cand)
            return cand, f"{cand} 可解码"
        except UnicodeDecodeError:
            continue
    return "latin-1", "无法判定，按 latin-1 保底"


def read_text_auto(path: Path) -> tuple[str, str]:
    raw = path.read_bytes()
    enc, why = detect_encoding(raw)
    try:
        text = raw.decode(enc, errors="replace")
    except Exception:
        enc, text = "latin-1", raw.decode("latin-1", errors="replace")
    return text, enc


def write_text_auto(path: Path, text: str, encoding: str = "auto") -> str:
    """
    encoding='auto'：.csv/.txt 用 utf-8-sig（Excel 双击打开不乱码），其余 utf-8。
    """
    if encoding == "auto":
        encoding = "utf-8-sig" if path.suffix.lower() in (".csv", ".txt") else "utf-8"
    path.write_text(text, encoding=encoding, newline="\n")
    return encoding


# =============================================================================
# 2. 极简 XLSX 读写（标准库实现，保证没装 openpyxl 也能出表）
# =============================================================================

_XLSX_NS = (
    'xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" '
    'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"'
)


def _col_letter(idx: int) -> str:
    """1 → A, 27 → AA"""
    s = ""
    while idx:
        idx, rem = divmod(idx - 1, 26)
        s = chr(65 + rem) + s
    return s


def _xml_escape(text: str) -> str:
    return (
        str(text)
        .replace("&", "&amp;")
        .replace("<", "&lt;")
        .replace(">", "&gt;")
        .replace('"', "&quot;")
        .replace("\r", "")
    )


def _write_xlsx_minimal(path: Path, sheets: list) -> None:
    """sheets: [(sheet_name, rows)]，rows 为二维列表（首行当表头）。"""
    ct_over = []
    wb_sheets = []
    wb_rels = []
    files: dict[str, bytes] = {}

    for i, (name, rows) in enumerate(sheets, start=1):
        safe = re.sub(r"[\[\]:*?/\\]", "_", str(name))[:31] or f"Sheet{i}"
        ct_over.append(
            f'<Override PartName="/xl/worksheets/sheet{i}.xml" '
            'ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'
        )
        wb_sheets.append(f'<sheet name="{_xml_escape(safe)}" sheetId="{i}" r:id="rId{i}"/>')
        wb_rels.append(
            f'<Relationship Id="rId{i}" '
            'Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" '
            f'Target="worksheets/sheet{i}.xml"/>'
        )

        # 列宽按内容长度估算
        widths: dict[int, int] = {}
        for row in rows:
            for ci, cell in enumerate(row, start=1):
                text = "" if cell is None else str(cell)
                w = min(60, max(8, len(text) * 1.8 + 4))
                widths[ci] = max(widths.get(ci, 0), int(w))
        cols_xml = "".join(
            f'<col min="{ci}" max="{ci}" width="{w}" customWidth="1"/>'
            for ci, w in sorted(widths.items())
        )

        row_xml = []
        for ri, row in enumerate(rows, start=1):
            cells = []
            for ci, cell in enumerate(row, start=1):
                ref = f"{_col_letter(ci)}{ri}"
                if cell is None or cell == "":
                    continue
                if isinstance(cell, bool):
                    cells.append(f'<c r="{ref}" t="b"><v>{1 if cell else 0}</v></c>')
                elif isinstance(cell, (int, float)):
                    cells.append(f'<c r="{ref}"><v>{cell}</v></c>')
                else:
                    cells.append(
                        f'<c r="{ref}" t="inlineStr"><is><t xml:space="preserve">'
                        f"{_xml_escape(cell)}</t></is></c>"
                    )
            row_xml.append(f'<row r="{ri}">{"".join(cells)}</row>')

        files[f"xl/worksheets/sheet{i}.xml"] = (
            '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
            f"<worksheet {_XLSX_NS}>"
            f"<sheetViews><sheetView workbookViewId=\"0\">"
            '<pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/>'
            "</sheetView></sheetViews>"
            f"<cols>{cols_xml}</cols>"
            f'<sheetData>{"".join(row_xml)}</sheetData>'
            "</worksheet>"
        ).encode("utf-8")

    files["[Content_Types].xml"] = (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
        '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
        '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
        '<Default Extension="xml" ContentType="application/xml"/>'
        '<Override PartName="/xl/workbook.xml" '
        'ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>'
        f"{''.join(ct_over)}"
        "</Types>"
    ).encode("utf-8")

    files["_rels/.rels"] = (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
        '<Relationship Id="rId1" '
        'Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" '
        'Target="xl/workbook.xml"/>'
        "</Relationships>"
    ).encode("utf-8")

    files["xl/workbook.xml"] = (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
        f"<workbook {_XLSX_NS}><sheets>{''.join(wb_sheets)}</sheets></workbook>"
    ).encode("utf-8")

    files["xl/_rels/workbook.xml.rels"] = (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
        f"{''.join(wb_rels)}"
        "</Relationships>"
    ).encode("utf-8")

    with zipfile.ZipFile(path, "w", zipfile.ZIP_DEFLATED) as z:
        for name, data in files.items():
            z.writestr(name, data)


# ===== 报告输出语言：只翻导出的 xlsx / docx / csv 里的字，文件名与路径一律不动 =====
OUT_LANG = "zh"

_OUT_EN = {
    # 报告骨架
    "目录扫描报告": "Directory scan report", "文件夹清单": "Folder list",
    "文件清点": "File counts", "空文件夹": "Empty folders",
    "读不到的目录": "Unreadable folders", "根目录": "Root",
    "一、文件夹清单": "1. Folder list", "二、文件清点": "2. File counts",
    "三、空文件夹": "3. Empty folders", "四、读不到的目录": "4. Unreadable folders",
    "按类别分行，只写有问题的：缺号、重号、不是从 1 开始。末尾序号看上面的文件夹清单。":
        "One line per type, only problems shown: gaps, duplicates, not starting at 1. "
        "Last number is shown in the folder list above.",
    "这些文件夹（含其子文件夹）里一个文件都没有。":
        "These folders (and everything inside them) hold no files.",
    "可能被占用或没权限，内容没扫到。": "Locked or no permission - contents were not scanned.",
    "扫描时间": "Scanned", "文件": "Files", "子文件夹": "Subfolders",
    "扫描耗时": "Elapsed", "已忽略": "Ignored",
    # 表头
    "位置": "Location", "情形": "Change", "左边（原稿）": "Left (original)",
    "右边（改后）": "Right (updated)", "单元格": "Cell", "在哪张表": "Sheet",
    "序号": "#", "相对路径": "Path", "字节": "Bytes", "大小": "Size",
    "修改时间": "Modified", "文件名": "File name", "原文件名": "Old name",
    "新文件名": "New name", "状态": "Status", "原因": "Reason", "路径": "Path",
    "类型": "Type", "名称": "Name", "内容": "Content", "说明": "Note",
    "结果": "Result", "数量": "Count", "合计": "Total", "页数": "Pages",
    "工作表": "Sheet", "行号": "Row", "页码": "Page", "时间": "Time",
    "来源": "Source", "目标": "Target", "建议": "Suggestion", "备注": "Remark",
    # 状态值
    "改了": "Changed", "只有左边": "Left only", "右边新加": "Right only",
    "成功": "OK", "完成": "Done", "已完成": "Done", "失败": "Failed",
    "跳过": "Skipped", "已跳过": "Skipped", "新增": "Added", "删除": "Removed",
    "修改": "Modified", "一致": "Same", "不一致": "Different",
    "重复": "Duplicate", "正常": "OK", "异常": "Abnormal", "警告": "Warning",
    "错误": "Error", "不支持": "Unsupported", "已加密": "Encrypted",
    "可删除": "Removable", "未变化": "Unchanged", "空文件": "Empty file",
    "已解锁": "Unlocked", "已加密": "Encrypted", "已生成": "Created",
    "提示": "Note", "完成": "Done", "警告": "Warning", "正在扫描": "Scanning",
    "报告已生成": "Report created", "清单已导出": "List exported",
    "已合并": "Merged", "已拆分": "Split", "对比完成": "Comparison done",
    "空文件夹数": "Empty folders",
    # 分类
    "图片": "Images", "文档": "Documents", "表格": "Sheets", "压缩包": "Archives",
    "音视频": "Media", "其他": "Others",
    # 保险柜后台日志
    "柜子头": "Vault header", "凭据校验": "Credential check",
    "落地方式": "Layout", "柜内": "Entries", "已写出": "Written",
    "落地复核通过": "Verification passed", "取出": "Extracted",
    "密码通过": "password OK", "恢复码通过": "recovery code OK",
    "指定目录": "custom folder", "还原成同名文件夹": "restore as same-name folder",
    "单文件平铺到柜子旁边（不套文件夹）": "single file beside the vault (no wrapper folder)",
    "柜子旁同名文件夹": "same-name folder beside the vault",
    "覆盖原有同名文件": "overwrote existing",
    "个条目": "entries", "个文件均已写盘": "files written to disk",
    "合计": "total", "旧版残留的空文件夹": "legacy empty folder",
}

_OUT_RULES = [
    # 保险柜后台日志（带变量整句，先于宽泛规则匹配）
    (r"柜子头：v(.+?)，kdf=(.+?)，(\d+) 个条目，共 (.+)",
     r"Vault header: v\1, kdf=\2, \3 entries, \4 total"),
    (r"凭据校验：密码通过", "Credential check: password OK"),
    (r"凭据校验：恢复码通过", "Credential check: recovery code OK"),
    (r"柜内 (\d+) 个条目，共 (.+?)；落地目录：(.+)",
     r"\1 entries, \2 total; output dir: \3"),
    (r"已写出：(.+)（(.+?)），覆盖原有同名文件", r"Written: \1 (\2), overwrote existing"),
    (r"已写出：(.+)（(.+?)），新增", r"Written: \1 (\2), added"),
    (r"落地复核通过：(\d+) 个文件均已写盘，合计 (.+)",
     r"Verification passed: \1 files written, \2 total"),
    (r"已清理旧版残留的空文件夹：(.+)", r"Removed legacy empty folder: \1"),
    (r"取出 (\d+) 个文件到：(.+)", r"Extracted \1 file(s) to: \2"),
    (r"（(\d+) 个覆盖了原有的同名文件）", r" (\1 overwrote existing)"),
    (r"缺号 ([\d–\-]+)（共缺 (\d+) 个）", r"missing \1 (\2 missing)"),
    (r"重号 ([^；]+)", r"duplicates \1"),
    (re.compile(r"^(图片|文档|表格|PPT|压缩包|音视频|其他)\s+"),
     lambda m: _OUT_EN.get(m.group(1), m.group(1)) + "  "),
    (r"子文件夹共 (\d+) 个：含文件 (\d+) 个，不含文件 (\d+) 个。",
     r"\1 subfolders: \2 with files, \3 without."),
    (r"根目录下没有子文件夹。", "No subfolders in the root."),
    (r"检查通过：序号连续，没有重号，没有空文件夹。",
     "All good: numbering is continuous, no duplicates, no empty folders."),
    (r"^需要处理：", "Needs attention: "),
    (r"缺号 (\d+) 处", r"\1 numbering gap(s)"),
    (r"重号 (\d+) 处", r"\1 duplicate number(s)"),
    (r"空文件夹 (\d+) 个", r"\1 empty folder(s)"),
    (r"（本层无文件，下级共 (\d+) 个）", r"(none here, \1 in subfolders)"),
    (r"（无文件）", "(no files)"), (r"（根目录）", "(root)"),
    (r"（从 (\d+) 开始）", r"(starts at \1)"),
    (r"共缺 (\d+) 个", r"\1 missing"),
    (r"(\d+) 类 · (\d+) 个文件", r"\1 types · \2 files"),
    (r"^第 (\d+) 行$", r"Line \1"), (r"^第 (\d+) 页$", r"Page \1"),
    (r"^第 (\d+) 段$", r"Paragraph \1"), (r"^第 (\d+) 卷$", r"Part \1"),
    (r"^左边 (\d+) 段，右边 (\d+) 段$", r"Left \1 paragraphs, right \2"),
    (r"^左边 (\d+) 个有字的格子，右边 (\d+) 个；(\d+) 张工作表$",
     r"\1 filled cells left, \2 right; \3 sheet(s)"),
    (r"^正在扫描：", "Scanning: "),
    (r"^扫描报告\s+", "Scan report  "),
    (r"^文件\s+(\d+)", r"Files \1"),
    (r"(\d+) 个，共 (.+?) ｜ 子文件夹 (\d+) 个 ｜ 耗时 ([\d.]+) 秒",
     r"\1 files, \2 total | \3 subfolders | \4 s"),
    (r"(\d+) 类 · (\d+) 个文件", r"\1 types · \2 files"),
    (r"^(\S+)\s+(\d+) 张$", r"\1  \2"),
    (r"(\d+) 张；", r"\1; "),
    (r"(\d+) 张", r"\1"),
    (r"(\d+) 个，共 ", r"\1 files, total "),
    (r"(\d+) 个（其中空 (\d+) 个）", r"\1 (\2 empty)"),
    (r"([\d.]+) 秒", r"\1 s"),
    (r"(\d+) 个文件", r"\1 files"),
    (r"^(\S+)\s+(\d+) 张$", r"\1  \2"),
    (r"^(\S+)\s+(\d+) 件$", r"\1  \2"),
]
_OUT_RULES = [(re.compile(p), r) for p, r in _OUT_RULES]
_OUT_LABEL = re.compile(r"^([^\s：:]{2,8})[ \t]*[：:](.*)$", re.S)


def _loc(s):
    """按当前 OUT_LANG 翻一句导出文本；认得就翻，认不得原样返回。"""
    if OUT_LANG == "zh" or not isinstance(s, str) or not s.strip():
        return s
    core = s.strip()
    pad_l, pad_r = s[:len(s) - len(s.lstrip())], s[len(s.rstrip()):]
    v = _OUT_EN.get(core)
    if v is not None:
        return pad_l + v + pad_r
    if core.startswith("[") and "]" in core:
        i = core.index("]")
        return pad_l + "[" + _loc(core[1:i]) + "]" + _loc(core[i + 1:]) + pad_r
    hit = core
    for pat, rep in _OUT_RULES:
        new = pat.sub(rep, hit)
        if new != hit:
            hit = new
    m = _OUT_LABEL.match(hit)
    if m and m.group(1) in _OUT_EN:
        return pad_l + _OUT_EN[m.group(1)] + ": " + _loc(m.group(2).strip()) + pad_r
    return pad_l + hit + pad_r


def _on(zh: str, en: str) -> str:
    """输出文件/文件夹名：英文模式下给英文名。"""
    return en if OUT_LANG == "en" else zh


def _loc_rows(rows):
    return [[_loc(c) if isinstance(c, str) else c for c in r] for r in rows]


def _loc_sheets(sheets):
    return [(_loc(str(n)), _loc_rows(rows)) for n, rows in sheets]


def write_xlsx(path: Path, sheets: list) -> str:
    """优先 openpyxl（带样式），没有就用内置极简写入器。返回所用后端。"""
    path = Path(path)
    sheets = _loc_sheets(sheets)
    try:
        from openpyxl import Workbook  # type: ignore
        from openpyxl.styles import Alignment, Font, PatternFill
        from openpyxl.utils import get_column_letter

        wb = Workbook()
        wb.remove(wb.active)
        head_fill = PatternFill("solid", fgColor="1F4E79")
        for name, rows in sheets:
            ws = wb.create_sheet(title=re.sub(r"[\[\]:*?/\\]", "_", str(name))[:31])
            for row in rows:
                ws.append(["" if c is None else c for c in row])
            if rows:
                for cell in ws[1]:
                    cell.font = Font(bold=True, color="FFFFFF")
                    cell.fill = head_fill
                    cell.alignment = Alignment(vertical="center")
                ws.freeze_panes = "A2"
            for row in ws.iter_rows():
                for cell in row:
                    cell.alignment = Alignment(vertical="top", wrap_text=False)
            for ci, col in enumerate(ws.columns, start=1):
                width = 8
                for cell in list(col)[:200]:
                    if cell.value is not None:
                        width = max(width, min(60, len(str(cell.value)) * 1.8 + 4))
                ws.column_dimensions[get_column_letter(ci)].width = int(width)
        wb.save(path)
        return "openpyxl"
    except Exception:
        _write_xlsx_minimal(path, sheets)
        return "内置写入器"


def _cell_text(v) -> str:
    from datetime import date, datetime


    """单元格转人类看着正常的字符串。

    str(123456.0) 会变成「123456.0」，身份证、编码、金额全被带上 .0；
    大数还会变科学计数法 1.2E+17。这里统一按整数/小数/日期处理。
    """
    if v is None:
        return ""
    if isinstance(v, bool):
        return "是" if v else "否"
    if isinstance(v, int):
        return str(v)
    if isinstance(v, float):
        if v.is_integer():
            return str(int(v))
        return format(v, ".15g")
    if isinstance(v, (datetime, date)):
        if isinstance(v, datetime) and (v.hour or v.minute or v.second):
            return v.strftime("%Y-%m-%d %H:%M")
        return v.strftime("%Y-%m-%d")
    return str(v).strip()


def read_xlsx_rows(path: Path, sheet: str | None = None) -> list[list[str]]:
    """
    读 xlsx 为二维字符串列表。
    优先 openpyxl；没有则用标准库直接解 zip（够用，名单类文件都能读）。
    """
    path = Path(path)
    try:
        from openpyxl import load_workbook  # type: ignore

        wb = load_workbook(path, data_only=True, read_only=True)
        ws = wb[sheet] if sheet and sheet in wb.sheetnames else wb[wb.sheetnames[0]]
        out = []
        for row in ws.iter_rows(values_only=True):
            out.append([_cell_text(v) for v in row])
        return out
    except Exception:
        pass

    import xml.etree.ElementTree as ET

    ns = "{http://schemas.openxmlformats.org/spreadsheetml/2006/main}"
    with zipfile.ZipFile(path) as z:
        names = z.namelist()
        shared: list[str] = []
        if "xl/sharedStrings.xml" in names:
            root = ET.fromstring(z.read("xl/sharedStrings.xml"))
            for si in root.findall(f"{ns}si"):
                shared.append("".join(t.text or "" for t in si.iter(f"{ns}t")))
        sheet_files = sorted(n for n in names if re.match(r"xl/worksheets/sheet\d+\.xml", n))
        if not sheet_files:
            return []
        target = sheet_files[0]
        root = ET.fromstring(z.read(target))
        rows: list[list[str]] = []
        for row in root.iter(f"{ns}row"):
            values: dict[int, str] = {}
            for c in row.findall(f"{ns}c"):
                ref = c.get("r") or ""
                m = re.match(r"([A-Z]+)", ref)
                ci = 0
                for ch in m.group(1) if m else "A":
                    ci = ci * 26 + (ord(ch) - 64)
                t = c.get("t")
                if t == "s":
                    v = c.find(f"{ns}v")
                    idx = int(v.text) if v is not None and v.text else 0
                    val = shared[idx] if idx < len(shared) else ""
                elif t == "inlineStr":
                    is_el = c.find(f"{ns}is")
                    val = "".join(x.text or "" for x in is_el.iter(f"{ns}t")) if is_el is not None else ""
                else:
                    v = c.find(f"{ns}v")
                    val = (v.text or "") if v is not None else ""
                values[ci] = val.strip()
            if values:
                width = max(values)
                rows.append([values.get(i + 1, "") for i in range(width)])
            else:
                rows.append([])
        return rows


def read_table_auto(path: Path, sheet: str | None = None) -> list[list[str]]:
    """xlsx / xls / csv / txt 统一读成二维表。"""
    ext = path.suffix.lower()
    if ext in (".xlsx", ".xlsm"):
        return read_xlsx_rows(path, sheet)
    if ext == ".xls":
        raise ValueError("旧版 .xls 请在 Excel/WPS 里另存为 .xlsx 再用")
    text, enc = read_text_auto(path)
    sep = ","
    first = text.splitlines()[0] if text.splitlines() else ""
    if "\t" in first:
        sep = "\t"
    elif ";" in first and "," not in first:
        sep = ";"
    rows = list(csv.reader(io.StringIO(text), delimiter=sep))
    return [[c.strip() for c in r] for r in rows]


# 被人乱转过一遍之后留下的死字符。看见这些，说明原文已经没了，
# 再怎么转也拼不回来，得如实告诉用户，别让他来回折腾。
_ENC_DEAD = ("锟斤拷", "烫烫烫", "屯屯屯", "Ã¤", "Ã©", "â€", "ï¼", "Â·")


def enc_advise(path: Path, enc: str = "", why: str = "", head: bytes = b"") -> dict:
    """看一个文本文件，替用户拿主意：要不要动、怎么动、为什么。

    判断顺序是"先看解出来的人话像不像，再看里面的字是不是本来就是乱码"：
    编码这词没人愿意学，用户只知道"我打开是乱码"，剩下的都该程序给结论。
    """
    ext = path.suffix.lower()
    excel_friendly = ext in (".csv", ".tsv")     # 这两种多半是要 Excel 双击打开的
    target = "utf-8-sig" if excel_friendly else "utf-8"

    text, real = ("", enc or "")
    if not head and not enc:
        return {"verdict": "ok", "target": "", "say": "空文件，里面没有内容要转。"}
    if head:
        got = best_decode(head)
        if got:
            text, real = got

    # 一、解开是一团乱码：字节当初被存成了乱码字。能反推就反推，反推不了就说实话
    if text and looks_garbled(text):
        fixed, nfix, nlost = rescue_lines(text)
        if nfix and text_score(fixed) > text_score(text) + 8:
            good = fixed.replace("\ufffd", "").strip().replace("\n", " ")[:34]
            if nlost:
                return {"verdict": "rescue", "target": target,
                        "say": f"能救回 {nfix} 行（比如：{good}…），"
                               f"还有 {nlost} 行当初就被顶掉了，只能留着空位手补。"
                               "点「一键修好」处理，原件留 .bak。"}
            return {"verdict": "rescue", "target": target,
                    "say": f"文件里存的是一堆乱码字，能完整反推回原文：{good}…。"
                           "点「一键修好」就还原，原件留 .bak。"}
        return {"verdict": "broken", "target": "",
                "say": "里面已经有字被顶成了方块或问号——存进去那一步原文就没了，"
                       "怎么转都变不回来，只能从原来那台机器或那个系统重新导一份。"}

    # 二、字没坏，只是当初用别的方式存/读
    if text:
        dead = sum(text.count(g) for g in _ENC_DEAD)
        if dead >= 2 or text.count("\ufffd") / max(len(text), 1) > 0.03:
            return {"verdict": "broken", "target": "",
                    "say": "里面已经有字被顶成了方块或问号——存进去那一步原文就没了，"
                           "怎么转都变不回来，只能从原系统重新导一份。"}
        ctrl = sum(1 for ch in text[:4000] if ord(ch) < 9 or 13 < ord(ch) < 32)
        if len(text[:4000]) and ctrl / min(len(text), 4000) > 0.05:
            return {"verdict": "binary", "target": "",
                    "say": "这不像纯文本（里面有大量控制字符），转了会毁掉内容，先别动它。"}

    if real in ("utf-8", "utf-8-sig", "ascii"):
        return {"verdict": "ok", "target": "",
                "say": "本身就是 UTF-8，文件没坏。看着乱是打开它的软件认错编码了，"
                       "换 WPS、记事本或浏览器打开就正常，不用转。"}

    if real.startswith(("utf-16", "utf-32")):
        return {"verdict": "fix", "target": target,
                "say": f"这是 {real.upper()} 存的（老程序常见），转成 UTF-8 后哪都能打开。"}

    nice = {"gbk": "GBK", "gb18030": "GB18030", "gb2312": "GB2312", "cp936": "GBK",
            "big5": "BIG5", "cp1252": "Windows-1252", "latin-1": "Latin-1",
            "iso-8859-1": "Latin-1"}.get(real.lower(), real.upper())
    if excel_friendly:
        say = (f"这是 {nice} 编码，Excel 双击打开会乱码。"
               f"转成「UTF-8 带 BOM」之后双击就正常，中文一个不丢。")
    else:
        say = (f"这是 {nice} 编码，现在很多软件按 UTF-8 读，所以显示乱码。"
               f"转成 UTF-8 就好，中文一个不丢。")
    if real.lower() == "big5":
        say = ("这是 BIG5（港澳台繁体）编码，转成 UTF-8 之后简体系统也能正常显示。"
               "注意：文件里如果本来没有简体字，转完不会变，只是不再乱码。")
    return {"verdict": "fix", "target": target, "say": say}


def cmd_enc(args) -> None:
    """编码检测（可选转成 UTF-8），对应"自动识别 utf8 或其它格式"。"""
    files = [Path(x).expanduser() for x in args.paths]
    missing = [f for f in files if not f.exists()]
    if missing:
        die(f"文件不存在：{missing[0]}")
    for f in files:
        if f.is_dir():
            print(f"[跳过] 这是文件夹：{f.name}")
            continue
        raw = f.read_bytes()
        enc, why = detect_encoding(raw)
        got = best_decode(raw)
        text, real = got if got else (raw.decode(enc, errors="replace"), enc)
        repaired = False
        nfix = nlost = 0
        if looks_garbled(text):
            fixed, nfix, nlost = rescue_lines(text)
            if nfix and text_score(fixed) > text_score(text) + 8:
                text, repaired = fixed, True
        print(f"\n{f.name}")
        if repaired:
            tail = f"；另有 {nlost} 行当初就被顶掉，原样保留" if nlost else ""
            print(f"  原来是一团乱码，已反推回 {nfix} 行原文{tail}（{human_size(len(raw))}）")
        elif real != enc:
            print(f"  判定编码：{real}（探测器先报的是 {enc}，按实际解出来是正常中文改判）")
        else:
            print(f"  判定编码：{real}（{why}；{human_size(len(raw))}）")
        print(f"  内容预览：{text[:60].replace(chr(10), ' ').replace(chr(13), ' ')}")
        if args.convert:
            target = args.to or "utf-8-sig"
            if real == target and not repaired:
                print(f"  已经是 {target}，无需转换")
                continue
            text = text.lstrip("\ufeff")
            # 先试着编一遍：目标编码里没有的字先挑出来，别写到一半炸、也别丢字
            lost = []
            for ch in dict.fromkeys(text):
                try:
                    ch.encode(target)
                except UnicodeEncodeError:
                    lost.append(ch)
            if lost:
                show = "、".join(lost[:6]) + ("…" if len(lost) > 6 else "")
                print(f"  [没转] {target} 里没有这些字：{show}（共 {len(lost)} 个）")
                tip = "GB18030" if target in ("big5", "cp1252", "latin-1") else "GB18030 或 UTF-8"
                print(f"  建议：换成 {tip} 再转一次；这个文件原样没动。")
                continue
            backup = f.with_suffix(f.suffix + ".bak")
            if not backup.exists():
                backup.write_bytes(raw)
            if getattr(args, "newline", "lf") == "keep":
                # 保持原来的换行习惯：本来 CRLF 的还 CRLF，本来 LF 的还 LF
                nl = "\r\n" if raw.count(b"\r\n") * 2 >= max(raw.count(b"\n"), 1) else "\n"
            else:
                nl = "\r\n" if args.newline == "crlf" else "\n"
            tmp = f.with_suffix(f.suffix + ".fttmp")
            tmp.write_text(text, encoding=target, newline=nl)
            tmp.replace(f)                     # 整份写好再换，失败不会留半截
            print(f"  已转为 {target}（原文件备份：{backup.name}）")


# =============================================================================
# 3. 功能一：目录扫描报告
# =============================================================================


def _walk_dirs(root: Path, max_depth: int | None, skip_names: set[str]):
    """返回 (每个目录的统计信息 list, 全局统计 dict)。只用 os.scandir，速度快。"""
    dir_rows = []
    global_files = 0
    global_bytes = 0
    ext_counter: dict[str, int] = {}
    ext_bytes: dict[str, int] = {}
    empty_dirs: list[str] = []
    unreadable: list[str] = []
    type_names: dict[str, str] = {}
    name_map: dict[str, list[str]] = {}
    odd_names: list[tuple[str, str]] = []
    junk = 0
    scanned = 0
    done_dirs = 0

    stack = [(root, 0)]
    while stack:
        cur, depth = stack.pop()
        files_here: list[Path] = []
        subdirs_here: list[Path] = []
        file_bytes = 0
        try:
            with os.scandir(cur) as it:
                for entry in it:
                    try:
                        if entry.is_dir(follow_symlinks=False):
                            if entry.name in skip_names:
                                continue
                            subdirs_here.append(Path(entry.path))
                        elif entry.is_file(follow_symlinks=False):
                            if _is_junk(entry.name):
                                junk += 1
                                continue
                            files_here.append(Path(entry.path))
                    except OSError:
                        continue
        except OSError:
            unreadable.append(str(cur))

        scanned += len(files_here)
        done_dirs += 1
        _prog_text(f"已扫 {done_dirs} 个文件夹、{scanned} 个文件  {cur.name[:16]}")
        for f in files_here:
            try:
                size = f.stat().st_size
            except OSError:
                size = 0
            file_bytes += size
            ext = f.suffix.lower() or "(无扩展名)"
            ext_counter[ext] = ext_counter.get(ext, 0) + 1
            ext_bytes[ext] = ext_bytes.get(ext, 0) + size

        global_files += len(files_here)
        global_bytes += file_bytes

        rel = "." if cur == root else str(cur.relative_to(root))
        if not files_here and not subdirs_here:
            empty_dirs.append(rel)
        ext_detail: dict[str, list] = {}
        names_by_ext: dict[str, list[str]] = {}
        for f in sorted(files_here, key=lambda x: natural_key(x.name)):
            try:
                _sz = f.stat().st_size
            except OSError:
                _sz = -1
            name_map.setdefault(f.name, []).append((rel, _sz))
            if _ODD_RE.search(f.stem):
                odd_names.append((rel, f.name))
            ext = f.suffix.lower() or "(无扩展名)"
            slot = ext_detail.setdefault(ext, [0, "", None])
            slot[0] += 1
            slot[1] = f.name          # 自然排序后最后一个，就是"末号文件"
            names_by_ext.setdefault(ext, []).append(f.name)
        for ext, ns in names_by_ext.items():
            ext_detail[ext][2] = _seq_analysis(ns)
        if files_here:
            exts = sorted(ext_detail)
            type_names[rel] = ", ".join(exts[:6]) + ("…" if len(exts) > 6 else "")

        dir_rows.append(
            {
                "path": rel,
                "depth": depth,
                "subdirs": len(subdirs_here),
                "files": len(files_here),
                "bytes": file_bytes,
                "types": type_names.get(rel, ""),
                "ext_detail": ext_detail,
            }
        )

        if max_depth is None or depth < max_depth:
            for d in subdirs_here:
                stack.append((d, depth + 1))

    # 自底向上累计"含子目录的文件数/大小"
    by_path = {r["path"]: r for r in dir_rows}
    cumulative = {r["path"]: [r["files"], r["bytes"]] for r in dir_rows}
    for r in sorted(dir_rows, key=lambda x: -x["depth"]):
        if r["path"] == ".":
            continue
        parent = str(Path(r["path"]).parent)
        parent = "." if parent in ("", ".") else parent
        if parent in cumulative:
            cumulative[parent][0] += cumulative[r["path"]][0]
            cumulative[parent][1] += cumulative[r["path"]][1]
    dir_rows.sort(key=lambda r: _rel_sort_key(r["path"]))
    for r in dir_rows:
        r["files_total"], r["bytes_total"] = cumulative[r["path"]]

    # 空树 = 本目录及其所有子目录里都没有文件（用户直觉里的"空文件夹"）
    empty_tree = [
        r["path"] for r in dir_rows if r["files_total"] == 0 and r["path"] != "."
    ]
    stats = {
        "root": root,
        "dir_count": max(0, len(dir_rows) - 1),
        "empty_count": len(empty_dirs),
        "empty_dirs": empty_dirs,
        "empty_tree_count": len(empty_tree),
        "empty_tree": empty_tree,
        "file_count": global_files,
        "bytes": global_bytes,
        "ext_counter": ext_counter,
        "ext_bytes": ext_bytes,
        "unreadable": unreadable,
        "dir_rows": dir_rows,
        "name_map": name_map,
        "odd_names": odd_names,
        "junk": junk,
    }
    return stats


DEFAULT_SKIP = {"$RECYCLE.BIN", "System Volume Information", ".git", ".svn", "node_modules", "__pycache__"}

# 系统临时/垃圾文件：统计时不算正式文件，只报一句"已忽略 N 个"
_JUNK_NAMES = {".ds_store", "thumbs.db", "desktop.ini", "ehthumbs.db", ".directory"}
_JUNK_TAILS = (".tmp", ".crdownload", ".part")

# 明显没改过名的痕迹：报告里单独提醒，方便批量改名
_ODD_RE = re.compile(r"(副本|复件|未命名|新建|无标题|复制|\s\(\d+\)$|\s-\s?Copy)")


def _is_junk(name: str) -> bool:
    low = name.lower()
    return (low in _JUNK_NAMES or name.startswith("~$")
            or low.endswith(_JUNK_TAILS))


_SEQ_TAIL = re.compile(r"(\d+)(?!.*\d)")


def _num_ranges(nums: list[int]) -> str:
    """[1,2,3,7,9,10] -> '1–3、7、9–10'。"""
    nums = sorted(set(nums))
    out, i, n = [], 0, len(nums)
    while i < n:
        j = i
        while j + 1 < n and nums[j + 1] == nums[j] + 1:
            j += 1
        out.append(str(nums[i]) if i == j else f"{nums[i]}–{nums[j]}")
        i = j + 1
    return "、".join(out)


def _seq_analysis(names: list[str]) -> dict | None:
    """只对"有序号"的文件做检查：返回 起始/末号/缺号/重号；不是编号命名返回 None。"""
    if len(names) < 2:
        return None
    pairs: list[tuple[int, str]] = []
    for n in names:
        m = _SEQ_TAIL.search(n)
        if m:
            pairs.append((int(m.group(1)), n))
    if len(pairs) < 2 or len(pairs) < len(names) * 0.8:
        return None                      # 大部分名字里没有编号，不当序号文件看
    nums = [v for v, _ in pairs]
    mx, mn = max(nums), min(nums)
    if (mx - mn + 1) > max(4 * len(pairs), 200):
        return None                      # 号段稀疏乱跳（日期/合同号之类），不按序号检查
    seen: dict[int, list[str]] = {}
    for v, n in pairs:
        seen.setdefault(v, []).append(n)
    dups = {v: ns for v, ns in seen.items() if len(ns) > 1}
    gaps = [i for i in range(mn, mx + 1) if i not in seen]
    return {"start": mn, "end": mx, "dups": dups, "gaps": gaps}


def _ext_line(ext: str, cnt: int, last: str, info: dict | None, pad: str) -> str:
    """一行汇总：编号类才报末号，不是编号的只报数量。"""
    if not info:
        return f"{pad}{ext:<10} {cnt:>4} 个"
    return f"{pad}{ext:<10} {cnt:>4} 个    最后一个：{last}{_seq_hint(cnt, last, info)}"


def _seq_hint(count: int, last: str, info: dict | None) -> str:
    """连续就一句话带过；有问题只给问题（缺号/重号另起行）。"""
    if not info:
        return ""
    if not info["gaps"] and not info["dups"]:
        return f"（序号 {info['start']}–{info['end']} 连续）"
    if info["start"] != 1:
        return f"（起始号 {info['start']}）"
    return ""


def _seq_lines(info: dict | None, limit: int = 6) -> list[str]:
    """缺号 / 重号明细，正常就返回空列表（正常不展示）。"""
    if not info:
        return []
    out: list[str] = []
    if info["gaps"]:
        head = f"缺号：{_num_ranges(info['gaps'][:40])}"
        if len(info["gaps"]) > 40:
            head += " ……"
        out.append(f"{head}（共缺 {len(info['gaps'])} 个）")
    if info["dups"]:
        keys = sorted(info["dups"])
        for v in keys[:limit]:
            out.append(f"重号：{v} → " + " / ".join(info["dups"][v][:4]))
        if len(keys) > limit:
            out.append(f"重号：还有 {len(keys) - limit} 组重复")
    return out


def _ext_rows(row: dict) -> list[tuple[str, list]]:
    """一个文件夹里的类型明细，数量多的排前面。"""
    detail = row.get("ext_detail") or {}
    return sorted(((ext, v) for ext, v in detail.items()), key=lambda kv: (-kv[1][0], kv[0]))


_CAT_ORDER = ["图片", "文档", "表格", "PPT", "压缩包", "音视频", "其他"]
_CAT_MAP = {
    "图片": {".jpg", ".jpeg", ".png", ".gif", ".bmp", ".tif", ".tiff", ".webp", ".heic", ".jfif"},
    "文档": {".doc", ".docx", ".wps", ".pdf", ".txt", ".rtf", ".odt", ".md"},
    "表格": {".xls", ".xlsx", ".et", ".csv", ".xlsm"},
    "PPT": {".ppt", ".pptx", ".dps", ".pps", ".ppsx"},
    "压缩包": {".zip", ".rar", ".7z", ".tar", ".gz"},
    "音视频": {".mp4", ".avi", ".mov", ".wmv", ".mkv", ".flv", ".mp3", ".wav", ".m4a"},
}
_CAT_OF = {ext: cat for cat, exts in _CAT_MAP.items() for ext in exts}


def _cat_of(ext: str) -> str:
    return _CAT_OF.get(ext.lower(), "其他")


def _unit(cat: str) -> str:
    return "张" if cat == "图片" else "件"


def _tail_hint(detail: list[tuple[str, list]]) -> str:
    """文件夹清单那一行末尾跟的东西：这类文件夹最后一个文件叫什么。

    只认得出编号的类型才给（图片 001.jpg、第12章 18.jpg 这种），
    认不出编号的一律不写，免得写个莫名其妙的文件名上去。
    """
    cand = [(ext, cnt, last, info) for ext, (cnt, last, info) in detail if info]
    if not cand:
        return ""
    cand.sort(key=lambda x: -x[1])
    _ext, _cnt, last, _info = cand[0]
    return last or ""


def _scan_sections(stats) -> list[tuple[str, str, list[str]]]:
    """报告骨架：一、文件夹清单；二、文件清点（按类别分行）；三、空文件夹。"""
    dir_rows = stats["dir_rows"]
    subs = [r for r in dir_rows if r["path"] != "."]
    subs.sort(key=lambda r: _rel_sort_key(r["path"]))
    with_files = [r for r in subs if r["files"] > 0]

    # ---- 一、文件夹清单：全部子文件夹按名称顺序，标出有没有文件 ----
    folders: list[str] = []
    for i, r in enumerate(subs, start=1):
        if r["files"] > 0:
            detail = _ext_rows(r)
            tag = f"{len(detail)} 类 · {r['files']} 个文件"
            hint = _tail_hint(detail)
            if hint:
                tag += f"，末尾 {hint}"     # 这一章到几号结束，看这一行就够
            folders.append(f"{i:>3}. {r['path']}   （{tag}）")
        elif r["files_total"] > 0:
            folders.append(f"{i:>3}. {r['path']}   （本层无文件，下级共 {r['files_total']} 个）")
        else:
            folders.append(f"{i:>3}. {r['path']}   （无文件）")
    head1 = (f"子文件夹共 {len(subs)} 个：含文件 {len(with_files)} 个，"
             f"不含文件 {len(subs) - len(with_files)} 个。")
    if not subs:
        head1, folders = "根目录下没有子文件夹。", []

    # ---- 二、文件清点：一个文件夹一段，图片/文档/表格/PPT 各一行 ----
    body: list[str] = []
    gap_cnt = dup_cnt = 0
    for r in [x for x in dir_rows if x["files"] > 0]:
        body.append("（根目录）" if r["path"] == "." else f"{r['path']}")
        buckets: dict[str, list] = {}
        for ext, (cnt, last, info) in _ext_rows(r):
            buckets.setdefault(_cat_of(ext), []).append((ext, cnt, last, info))
        for cat in _CAT_ORDER:
            items = buckets.get(cat)
            if not items:
                continue
            total = sum(c for _, c, _, _ in items)
            line = f"    {cat}  {total} {_unit(cat)}"
            # 带序号的类型才报末尾序号（同类别只报一个末号，取数量最多的那种）
            numbered = [it for it in items if it[3]]
            if numbered:
                numbered.sort(key=lambda x: -x[1])
                ext, cnt, last, info = numbered[0]
                if info["start"] != 1:
                    line += f"（从 {info['start']} 开始）"
                if info["gaps"]:
                    gap_cnt += 1
                    line += f"；缺号 {_num_ranges(info['gaps'])}（共缺 {len(info['gaps'])} 个）"
                if info["dups"]:
                    dup_cnt += 1
                    ks = sorted(info["dups"])
                    txt = "；".join(f"{v} → " + " / ".join(info["dups"][v][:3]) for v in ks[:3])
                    if len(ks) > 3:
                        txt += f"；还有 {len(ks) - 3} 组"
                    line += f"；重号 {txt}"
            body.append(line)
        body.append("")
    head2 = "按类别分行，只写有问题的：缺号、重号、不是从 1 开始。末尾序号看上面的文件夹清单。"
    stats["gap_count"] = gap_cnt
    stats["dup_count"] = dup_cnt

    # ---- 三、空文件夹 ----
    empty = list(stats["empty_tree"])
    head3 = "这些文件夹（含其子文件夹）里一个文件都没有。"
    bad = list(stats["unreadable"])

    out = [("一、文件夹清单", head1, folders),
           ("二、文件清点", head2, body),
           ("三、空文件夹", head3, empty)]
    if bad:
        out.append(("四、读不到的目录", "可能被占用或没权限，内容没扫到。", bad))
    return out


def _headline(stats, secs) -> str:
    gaps = stats.get("gap_count", 0)
    dups = stats.get("dup_count", 0)
    empty = len(secs[2][2])
    parts = []
    if gaps:
        parts.append(f"缺号 {gaps} 处")
    if dups:
        parts.append(f"重号 {dups} 处")
    if empty:
        parts.append(f"空文件夹 {empty} 个")
    if not parts:
        return "检查通过：序号连续，没有重号，没有空文件夹。"
    return "需要处理：" + "、".join(parts)


def _xml_esc(t: str) -> str:
    return (t.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
             .replace('"', "&quot;"))


def write_scan_docx(path: Path, lines: list[str]) -> None:
    """把扫描报告写成 docx。不依赖 python-docx，手拼 OOXML。

    层级很简单：第一行当大标题，`[一、xxx]` 这种当小标题，其余当正文；
    正文用等宽感更强的宋体 10.5 磅，缩进两格的行保留缩进。
    """
    def para(text: str, size: int = 21, bold: bool = False, indent: int = 0) -> str:
        rpr = (f'<w:rPr><w:rFonts w:ascii="Microsoft YaHei" w:eastAsia="Microsoft YaHei"/>'
               + ('<w:b/>' if bold else '')
               + f'<w:sz w:val="{size}"/><w:szCs w:val="{size}"/></w:rPr>')
        ppr = f'<w:pPr><w:ind w:left="{indent * 240}"/></w:pPr>' if indent else ""
        return f"<w:p>{ppr}<w:r>{rpr}<w:t xml:space=\"preserve\">{_xml_esc(text)}</w:t></w:r></w:p>"

    body: list[str] = []
    lines = [_loc(x) for x in lines]
    for i, raw in enumerate(lines):
        line = raw.rstrip()
        if not line.strip():
            body.append("<w:p/>")
            continue
        if re.fullmatch(r"[=\-_*~#\s]{3,}", line):
            continue          # 分隔线在 docx 里没意义
        if i == 0:
            body.append(para(line, size=32, bold=True))
            continue
        if line.strip().startswith("[") and "]" in line:
            body.append(para(line.strip(), size=24, bold=True))
            continue
        strip_n = len(line) - len(line.lstrip(" "))
        body.append(para(line.strip(), size=21, indent=1 if strip_n >= 2 else 0))

    ct = ('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
          '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
          '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
          '<Default Extension="xml" ContentType="application/xml"/>'
          '<Override PartName="/word/document.xml" '
          'ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>'
          "</Types>")
    rels = ('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
            '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
            '<Relationship Id="rId1" '
            'Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" '
            'Target="word/document.xml"/></Relationships>')
    doc = ('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
           f'<w:document xmlns:w="{W_NS}"><w:body>'
           + "".join(body)
           + '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/>'
             '<w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134"/></w:sectPr>'
           "</w:body></w:document>")
    with zipfile.ZipFile(path, "w", zipfile.ZIP_DEFLATED) as z:
        z.writestr("[Content_Types].xml", ct)
        z.writestr("_rels/.rels", rels)
        z.writestr("word/document.xml", doc)


def _clean_old_reports(out_dir: Path, root_name: str, keep: int = 3) -> None:
    """同一个目录反复扫，报告会越堆越多，只留最近几份。"""
    try:
        old = sorted([*out_dir.glob(f"{_on('扫描报告', 'Scan report')}_{root_name}_*.docx"),
                      *out_dir.glob(f"{_on('扫描报告', 'Scan report')}_{root_name}_*.txt")],
                     key=lambda p: p.stat().st_mtime)
    except OSError:
        return
    for f in old[:-keep]:
        try:
            f.unlink()
        except OSError:
            pass


def cmd_manifest(args) -> None:
    """给一个文件夹，导出 CSV 清单：路径、大小、时间、（可选）SHA-256。

    用途是"交接时留个底"：清单连同文件一起给对方，对方算一遍校验值，
    全对上就说明一个字节都没被换过。
    """
    import csv
    import hashlib

    root = Path(getattr(args, "path", "") or ".").expanduser()
    if not root.is_dir():
        die(f"不是文件夹：{root}")
    do_hash = bool(getattr(args, "hash", False))
    cap = 50 * 1024 * 1024        # 再大就不算了，哈希整盘视频会等到天荒地老
    name = f"文件清单_{time.strftime('%Y%m%d_%H%M%S')}.csv"
    raw_out = (getattr(args, "out", "") or "").strip()
    if raw_out:
        out = Path(raw_out).expanduser()
        if out.is_dir() or not out.suffix:
            out = out / name
    else:
        out = root / name          # 默认落在被扫描的那个文件夹里
    out.parent.mkdir(parents=True, exist_ok=True)

    files = [q for q in root.rglob("*") if q.is_file()]
    files.sort(key=lambda q: _nat_key(q))
    n_hash = n_skip = 0
    rows = []
    t0 = time.time()
    for i, f in enumerate(files, start=1):
        _prog_count(i, len(files), note=f.name[:24])
        try:
            st = f.stat()
        except OSError:
            continue
        digest = ""
        if do_hash:
            if st.st_size <= cap:
                h = hashlib.sha256()
                try:
                    with open(f, "rb") as fh:
                        for chunk in iter(lambda: fh.read(1 << 20), b""):
                            h.update(chunk)
                    digest = h.hexdigest()
                    n_hash += 1
                except OSError:
                    digest = "读不了"
            else:
                digest = "文件过大未计算"
                n_skip += 1
        row = [
            i,
            str(f.relative_to(root)),
            st.st_size,
            human_size(st.st_size),
            time.strftime("%Y-%m-%d %H:%M:%S", time.localtime(st.st_mtime)),
        ]
        if do_hash:
            row.append(digest)
        rows.append(row)

    with open(out, "w", encoding="utf-8-sig", newline="") as fh:
        w = csv.writer(fh)
        head = [_loc(x) for x in ["序号", "相对路径", "字节", "大小", "修改时间"]]
        if do_hash:
            head.append("SHA-256")
        w.writerow(head)
        w.writerows(rows)

    total = sum(r[2] for r in rows)
    ok(f"清单已导出：{out.name}")
    print(f"   文件 {len(rows)} 个，共 {human_size(total)}，用时 {time.time()-t0:.1f} 秒")
    if do_hash:
        note = f"算了 {n_hash} 个文件的校验值"
        if n_skip:
            note += f"，{n_skip} 个超过 50MB 没算"
        print(f"   {note}")
    print(f"   位置：{out}")
    if not getattr(args, "no_open", False):
        open_out(out)


def cmd_scan(args) -> None:
    root = Path(args.path).expanduser().resolve()
    if not root.exists():
        die(f"目录不存在：{root}")
    if not root.is_dir():
        die(f"不是文件夹：{root}")

    skip = set() if args.no_skip else set(DEFAULT_SKIP)
    t0 = time.time()
    print(f"正在扫描：{root}")
    stats = _walk_dirs(root, args.max_depth, skip)
    cost = time.time() - t0

    secs = _scan_sections(stats)
    headline = _headline(stats, secs)
    big = stats["bytes"]

    # ---------------- 控制台 ----------------
    print()
    _rule()
    print(f" 扫描报告  {root.name}")
    _rule()
    print(f" 文件 {stats['file_count']} 个，共 {human_size(big)} ｜ "
          f"子文件夹 {stats['dir_count']} 个 ｜ 耗时 {cost:.2f} 秒")
    if stats.get("junk"):
        print(f" 已忽略 {stats['junk']} 个临时文件（~$、Thumbs.db、.tmp 之类）")
    print(f" {headline}")
    _rule("-")
    for title, head, rows in secs:
        if not rows:
            continue
        print(f" [{title}] {head}")
        # 文件夹清单要一眼看完（第 12 章在第 30 章后面也得能看见），别截到 10 行就完事
        keep = 200 if title.startswith("一、") else 10
        for line in rows[:keep]:
            print("  " + line if line.strip() else "")
        if len(rows) > keep:
            print(f"  …… 其余 {len(rows) - keep} 行在报告里")
        print()

    # ---------------- 报告 ----------------
    if args.out:
        out_dir = Path(args.out).expanduser().resolve()
        out_dir.mkdir(parents=True, exist_ok=True)
    else:
        # 默认放在被扫描文件夹的旁边，别把报告丢进人家自己的目录里
        out_dir = root.parent if root.parent != root else Path.home() / "Documents"
        out_dir = out_dir / _on("FileToolbox 报告", "FileToolbox reports")
        try:
            out_dir.mkdir(parents=True, exist_ok=True)
        except OSError:
            out_dir = Path.home() / "Documents"
            out_dir.mkdir(parents=True, exist_ok=True)
    try:
        probe = out_dir / f".__probe_{os.getpid()}"
        probe.write_bytes(b"x")
        probe.unlink()
    except OSError:
        out_dir = Path.cwd()
        warn(f"扫描目录写不进去，报告改放到：{out_dir}")

    stamp = time.strftime("%Y%m%d_%H%M%S")
    docx_path = out_dir / f"{_on('扫描报告', 'Scan report')}_{root.name}_{stamp}.docx"

    L: list[str] = []
    add = L.append
    add("目录扫描报告")
    add("=" * 64)
    add(f"根目录   ：{root}")
    add(f"扫描时间 ：{time.strftime('%Y-%m-%d %H:%M:%S')}")
    add(f"文件     ：{stats['file_count']} 个，共 {human_size(big)}")
    add(f"子文件夹 ：{stats['dir_count']} 个（其中空 {stats['empty_tree_count']} 个）")
    add(f"扫描耗时 ：{cost:.2f} 秒")
    if stats.get("junk"):
        add(f"已忽略   ：{stats['junk']} 个临时文件（~$ Word 锁文件、Thumbs.db、.tmp 等）")
    add("=" * 64)
    add("")
    add(headline)
    add("")

    for title, head, rows in secs:
        if not rows:
            continue
        add(f"[{_loc(title)}] {_loc(head)}")
        for line in rows:
            add("  " + line if line.strip() else "")
        add("")

    write_scan_docx(docx_path, L)
    _clean_old_reports(out_dir, root.name)
    _rule("-")
    ok(f"报告已生成：{docx_path}")
    # 界面上有「打开文件位置」按钮，别自作主张弹 Word 出来
    if not getattr(args, "no_open", False):
        open_out(docx_path, open_file=True)


# =============================================================================
# 4. 功能二：批量重命名
# =============================================================================

_TAIL_NUM = re.compile(r"^(?P<prefix>.*?)(?P<num>\d+)(?P<suffix>[^\d]*)$")


def _collect_files(folder: Path, ext_filter: str | None, recursive: bool,
                   target: str = "files") -> list[Path]:
    """收集待改名对象。target: files=只文件 / dirs=只文件夹 / both=都改。

    文件夹只在「当前这一层」处理：递归去改父目录会让还没处理的子路径失效。
    两者都改时，文件夹排在文件前面，顺序可预期。
    """
    dirs_part: list[Path] = []
    files_part: list[Path] = []
    if target in ("dirs", "both"):
        dirs_part = [p for p in folder.iterdir()
                     if p.is_dir() and not p.name.startswith(".filetool")]
    if target in ("files", "both"):
        pool = folder.rglob("*") if recursive else folder.iterdir()
        files_part = [p for p in pool if p.is_file() and not p.name.startswith(".filetool_tmp")]
        if ext_filter:
            wanted = {e.strip().lower().lstrip(".") for e in ext_filter.split(",") if e.strip()}
            files_part = [p for p in files_part if p.suffix.lower().lstrip(".") in wanted]
    dirs_part.sort(key=lambda p: natural_key(p.name))
    files_part.sort(key=lambda p: natural_key(p.name))
    return dirs_part + files_part


def _col_index(ref: str) -> int:
    """'A' / 'a' / '1' → 1-based 列号"""
    ref = str(ref).strip()
    if ref.isdigit():
        return max(1, int(ref))
    n = 0
    for ch in ref.upper():
        if "A" <= ch <= "Z":
            n = n * 26 + (ord(ch) - 64)
    return max(1, n)


def _cell(row: list, idx: int) -> str:
    return row[idx - 1].strip() if 0 <= idx - 1 < len(row) else ""


def _preview_pairs(pairs: list, limit: int = 30) -> None:
    for i, (src, dst) in enumerate(pairs[:limit], start=1):
        tag = "[夹]" if src.is_dir() else "[件]"
        print(f"  {i:>3}. {tag} {src.name}  ->  {dst.name}")
    if len(pairs) > limit:
        print(f"  …… 另有 {len(pairs) - limit} 条未显示")


_LAST_UNDO: Path | None = None


def _apply_rename(folder: Path, pairs: list, dry_run: bool) -> Path | None:
    """
    两阶段改名，避免 077→078 时撞到还没改的 078。
    返回撤销日志路径（dry_run 时返回 None）。
    """
    if not pairs:
        warn("没有需要改名的文件")
        return None

    existing = {p.name for p in folder.iterdir()} - {src.name for src, _ in pairs}
    problems = []
    seen: dict[str, str] = {}
    for src, dst in pairs:
        if not src.exists():
            problems.append(f"源文件不存在：{src.name}")
        if dst.name in existing:
            problems.append(f"目标名已被其它文件占用：{dst.name}")
        if dst.name in seen:
            problems.append(f"目标名重复：{dst.name}")
        seen[dst.name] = src.name
    if problems:
        for p in problems[:20]:
            print(f"  [冲突] {p}")
        die("存在冲突，已全部取消（没有改动任何文件）")

    if dry_run:
        if not _PLAIN_PREVIEW:
            print()
            warn("当前是预览模式（未做任何改动）。确认无误后加 --apply 执行。")
        return None

    tmp_tag = f".filetool_tmp_{os.getpid()}_{int(time.time())}"
    staged: list[tuple[Path, Path, Path]] = []
    try:
        for i, (src, dst) in enumerate(pairs):
            tmp = folder / f"{tmp_tag}_{i}"
            src.rename(tmp)
            staged.append((src, dst, tmp))
    except Exception as exc:
        for src, _dst, tmp in staged:
            try:
                tmp.rename(src)
            except Exception:
                pass
        die(f"改名中途失败，已尽量回滚。原因：{_explain_error(exc)}（{exc}）")

    record = []
    for src, dst, tmp in staged:
        tmp.rename(dst)
        record.append([str(src.name), str(dst.name)])

    log_path = folder / ".filetool_undo.json"
    global _LAST_UNDO
    _LAST_UNDO = log_path
    log_path.write_text(
        json.dumps({"dir": str(folder), "time": time.strftime("%Y-%m-%d %H:%M:%S"), "pairs": record},
                   ensure_ascii=False, indent=2),
        encoding="utf-8",
    )
    return log_path


def ask_undo() -> bool:
    """改名收尾：输 undo 即撤销；不还原就把撤销记录删掉，文件夹里不留东西。"""
    global _LAST_UNDO
    try:
        ans = input(" 输 undo 就还原（回车=不用了，撤销记录会删掉；输 k=留记录）：").strip().lower()
    except (EOFError, KeyboardInterrupt):
        ans = ""
    if ans in ("undo", "u", "还原"):
        return True
    if ans in ("k", "keep", "留"):
        print(" 撤销记录留着，下次还能倒回来")
        return False
    if _LAST_UNDO is not None:
        try:
            if _LAST_UNDO.exists():
                _LAST_UNDO.unlink()
                print(" 撤销记录已删掉")
        except OSError:
            pass
    return False


def cmd_rename_seq(args) -> None:
    folder = Path(args.dir).expanduser().resolve()
    if not folder.is_dir():
        die(f"文件夹不存在：{folder}")

    first = args.first.strip()
    if not first:
        die("请提供第一个名字，例如 --first 077 或 --first 文件2")

    p = Path(first)
    ext_in_first = p.suffix if p.suffix and len(p.suffix) <= 10 else ""
    stem = p.stem if ext_in_first else p.name
    m = _TAIL_NUM.match(stem)
    if not m:
        die(f"名字里找不到数字，无法递增：{first}\n例如：077 / 文件2 / IMG_001")

    prefix = m.group("prefix")
    num_text = m.group("num")
    suffix = m.group("suffix")
    start = int(num_text)
    step = args.step
    # 有前导零就按原宽度补零；否则用自然数字
    pad = len(num_text) if num_text.startswith("0") else (args.pad or 0)
    if args.pad:
        pad = args.pad

    target = getattr(args, "target", "files")
    if target == "dirs" and args.recursive:
        warn("文件夹改名只处理当前这一层（递归改父目录会让子路径失效，已忽略 --recursive）")

    files = _collect_files(folder, args.ext, args.recursive, target)
    if not files:
        kind = {"files": "文件", "dirs": "文件夹", "both": "文件或文件夹"}[target]
        die(f"该文件夹里没有符合条件的{kind}")

    keep_ext = ext_in_first if ext_in_first else None
    pairs = []
    for i, f in enumerate(files):
        value = start + i * step
        num_str = str(value).zfill(pad) if pad else str(value)
        if f.is_dir():
            # 文件夹不拼扩展名
            dst = f.with_name(f"{prefix}{num_str}{suffix}")
        else:
            new_ext = keep_ext if keep_ext else f.suffix
            dst = f.with_name(f"{prefix}{num_str}{suffix}{new_ext}")
        if dst.name == f.name:
            continue
        pairs.append((f, dst))

    n_dir = sum(1 for p in files if p.is_dir())
    if not _QUIET_RENAME:
        print(f"待改名 {len(pairs)} / 共 {len(files)} 个对象"
              f"（文件夹 {n_dir} 个、文件 {len(files) - n_dir} 个，顺序=自然排序）")
        print(f"规则：前缀「{prefix}」+ 数字(起始 {start}，步长 {step}"
              + (f"，补零 {pad} 位" if pad else "") + f") + 后缀「{suffix}」"
              + (f" + 扩展名 {keep_ext}" if keep_ext else " + 保留原扩展名"))
        print()
        _preview_pairs(pairs)
    log = _apply_rename(folder, pairs, dry_run=not args.apply)
    if log:
        ok(f"已改名 {len(pairs)} 个文件")
        info(f"撤销记录：{log.name}")
        open_out(folder)


_PATH_SPLIT = re.compile(r'(\.(?:docx|doc|xlsx|xls|csv|txt|pdf|pptx|ppt|zip|7z|rar|toolenc|lock'
                         r'|jpg|jpeg|png|gif|bmp))(?=\s*(?:[A-Za-z]:[\\/]|~?/))', re.I)


_DRIVE_START = re.compile(r"(?<![\s/\\])([A-Za-z]:[/\\])")


def _split_paths(raw: str) -> list[str]:
    r"""把拖进来的多个路径切开。

    规则（优先级从高到低）：
      1. 引号包起来的就是一个完整路径（文件名里有空格也不会切坏）
      2. 出现新的盘符（C:\ D:/ …）就是新路径起点，段落内部即使有空格也整段保留
      3. 其余（Linux 路径、相对名）才按空格切
    """
    raw = (raw or "").replace("\t", " ").strip()
    parts: list[str] = []
    ext_end = re.compile(r"\.(?:docx|doc|xlsx|xls|csv|txt|pdf|pptx|ppt|zip|7z|rar|toolenc|lock"
                         r"|jpg|jpeg|png|gif|bmp)$", re.I)
    for m in re.finditer(r'["“]([^"“”]+)["”]', raw):
        val = m.group(1).strip()
        if val:
            parts.append(val)
    rest = re.sub(r'["“][^"“”]*["”]', " ", raw)
    rest = _PATH_SPLIT.sub(r"\1|", rest, count=0)          # 扩展名后面紧跟新盘符/根路径
    chunks = _DRIVE_START.sub(r"|\1", rest).split("|")
    for ch in chunks:
        ch = ch.strip()
        if not ch:
            continue
        if re.match(r"^[A-Za-z]:", ch):
            parts.append(ch)          # 盘符路径整段保留（即使中间有空格）
        else:
            toks = ch.split()
            if len(toks) == 1:
                parts.append(ch)
            elif all(ext_end.search(t) for t in toks):
                parts.extend(toks)          # 空格分开的一串文件名，每个都带扩展名
            else:
                parts.append(ch)            # 整段当一条路径（文件名里本身有空格）
    return [x for x in parts if x]


def _gather_docx(tokens: list[str], quiet: bool = False) -> tuple[list[str], list[str]]:
    """把拖进来的路径/文件夹展开成 .docx 列表（文件夹按名称自然排序）。"""
    picked: list[str] = []
    old_doc: list[str] = []
    for tok in tokens:
        q = Path(_clean_path(tok))
        if q.is_dir():
            found = sorted([x for x in q.iterdir()
                            if x.suffix.lower() == ".docx"
                            and not x.name.startswith("合并结果_")
                            and not x.name.startswith(".filetool")],
                           key=lambda x: natural_key(x.name))
            if found and not quiet:
                print(f"  [文件夹] {q.name} → 取到 {len(found)} 个 .docx")
            picked.extend(str(x) for x in found)
        elif q.suffix.lower() == ".docx":
            picked.append(str(q))
        elif q.suffix.lower() == ".doc":
            old_doc.append(str(q))
    uniq = []
    for f in picked:
        if f not in uniq:
            uniq.append(f)
    return uniq, old_doc


def _confirm_file_order(picked: list[Path], exts: tuple, label: str,
                        min_count: int = 2, stage_kind: str | None = None):
    """合并前的排序台（就是中转站）：拖进来的自动进站，回车=按当前顺序合并。"""
    op = _order_file(None)
    if stage_kind:
        staged = _stage_load(stage_kind, op)
        # 拖进来的这一批先按文件名里的数字排好（文件3、文件5、文件7、文件11）
        incoming = sorted([p for p in picked if not any(_same_path(p, x) for x in staged)],
                          key=_nat_key)
        if not staged:
            picked = incoming
        else:
            staged.extend(incoming)
            picked = [p for p in staged if p.exists() or p in incoming]
        _stage_save(stage_kind, op, picked)
        if incoming:
            names = "、".join(x.stem for x in picked[:6])
            more = "…" if len(picked) > 6 else ""
            print(f" 已按文件名排好序：{names}{more}")

    def _sync() -> None:
        if stage_kind:
            _stage_save(stage_kind, op, picked)

    while True:
        print(f" {_KIND_NAME.get(stage_kind or '', '')} 排序台（{len(picked)} 个，回车=按这个顺序合并）："
              if stage_kind else f" 合并顺序（{len(picked)} 个，回车=按这个顺序合并）：")
        for i, f in enumerate(picked, start=1):
            flag = "" if f.exists() else "  [文件已不在]"
            print(f"   {i:>2}. {Path(f).name}{flag}")
        print(" 序号=调顺序（例 2 1 3）　s=按文件名重排　u 2=上移　d 2=下移　r 3=移除　再拖=追加　b=取消")
        try:
            ans = input(" 回车=合并：").strip()
        except (EOFError, KeyboardInterrupt):
            print()
            return "cancel"
        low = ans.lower()
        if not ans:
            if len(picked) < min_count:
                print(f" 至少 {min_count} 个 {label} 才能合并")
                continue
            _sync()
            return picked
        if low in ("s", "sort", "重排"):
            picked = sorted(picked, key=_nat_key)
            _sync()
            print(" 已按文件名重排")
            continue
        if low in ("b", "back", "q", "n", "no", "取消"):
            _sync()
            return "cancel"

        parts = ans.split()
        head = parts[0].lower()
        nums = parts[1:] if head in ("m", "move", "u", "up", "d", "down",
                                     "r", "rm", "remove") else parts
        if nums and all(x.isdigit() for x in nums):
            idxs = [int(x) for x in nums]
            if head in ("u", "up", "d", "down"):
                i = idxs[0] - 1
                if not (0 <= i < len(picked)):
                    print(f" 序号超出范围（1~{len(picked)}）")
                    continue
                j = i - 1 if head in ("u", "up") else i + 1
                if not (0 <= j < len(picked)):
                    print(" 已经在头/尾了")
                    continue
                picked[i], picked[j] = picked[j], picked[i]
                _sync()
                continue
            if head in ("r", "rm", "remove"):
                bad = [i for i in idxs if not (1 <= i <= len(picked))]
                if bad:
                    print(f" 序号超出范围（1~{len(picked)}）")
                    continue
                for i in sorted(set(idxs), reverse=True):
                    picked.pop(i - 1)
                _sync()
                print(f" 已移除 {len(set(idxs))} 个")
                continue
            if sorted(idxs) == list(range(1, len(picked) + 1)):
                picked = [picked[i - 1] for i in idxs]
                _sync()
                print(" 顺序已调整")
                continue
            print(f" 序号要是 1 到 {len(picked)} 各一次，比如 2 1 3")
            continue

        extra = _pick_files(_split_paths(ans), exts, label, soft=True)
        if not extra:
            print(f" 没认出新的 {label}，再试一次（或直接回车合并）")
            continue
        for e in extra:
            if not any(_same_path(e, x) for x in picked):
                picked.append(e)
        _sync()


def _confirm_docx_merge(picked: list[str]) -> list[str] | str:
    """Word 合并用：转成通用确认（多一个"旧版 .doc 跳过"的提示）。"""
    got = _confirm_file_order([Path(p) for p in picked], (".docx",), "Word 文档",
                              stage_kind="word")
    if got == "cancel":
        return "cancel"
    return [str(p) for p in got]


def cmd_rename_excel(args) -> None:
    folder = Path(args.dir).expanduser().resolve()
    mapfile = Path(args.map).expanduser().resolve()
    if not folder.is_dir():
        die(f"文件夹不存在：{folder}")
    if not mapfile.exists():
        die(f"名单文件不存在：{mapfile}")

    try:
        table = read_table_auto(mapfile, args.sheet)
    except Exception as exc:
        die(f"读取名单失败：{exc}")
    if not table:
        die("名单是空的")

    old_i = _col_index(args.old_col)
    new_i = _col_index(args.new_col)

    # 自动跳过表头
    header_tokens = {"原文件名", "原名", "旧名", "旧文件名", "old", "oldname", "old_name",
                     "文件名", "filename", "新文件名", "新名", "newname", "name"}
    rows = table[1:] if _cell(table[0], old_i).lower() in header_tokens else table

    mapping: dict[str, str] = {}
    for row in rows:
        old = _cell(row, old_i)
        new = _cell(row, new_i)
        if not old or not new:
            continue
        mapping[old.lower()] = new
        mapping[Path(old).stem.lower()] = new

    target = getattr(args, "target", "files")
    files = _collect_files(folder, args.ext, args.recursive, target)

    # 名单只有一列新名字时：按顺序替换（不要求旧名对得上）
    if getattr(args, "order", False):
        names = _names_from_table(table)
        if not names:
            die("名单里没有名字")
        pairs, ptr = [], 0
        print(f" 名单 {len(names)} 个名字 → 对象 {len(files)} 个（按顺序替换）")
        for f in files:
            if ptr >= len(names):
                print(f"  [跳过] 名字不够用：{f.name}")
                continue
            new = names[ptr].strip()
            ptr += 1
            if not new:
                continue
            dst = f.with_name(new) if f.is_dir() or Path(new).suffix else f.with_name(new + f.suffix)
            print(f"  {f.name}  →  {dst.name}   （名单第 {ptr} 个）")
            if dst.name != f.name:
                pairs.append((f, dst))
        print()
        log = _apply_rename(folder, pairs, dry_run=not args.apply)
        if log:
            ok(f"已按名单顺序改名 {len(pairs)} 个")
            info(f"撤销记录：{log.name}")
        return

    pairs, matched, skipped = [], set(), []
    for f in files:
        key_full = f.name.lower()
        key_stem = f.stem.lower()
        new = mapping.get(key_full) or mapping.get(key_stem)
        if not new:
            continue
        matched.add(key_full)
        matched.add(key_stem)
        new_path = Path(new)
        # 文件夹直接用品名，不拼扩展名（目录名里的点不是扩展名）
        new_name = new if (f.is_dir() or new_path.suffix) else f"{new}{f.suffix}"
        dst = f.with_name(new_name)
        if dst.name != f.name:
            pairs.append((f, dst))

    unmatched = [k for k in mapping if k not in matched and not any(
        k == m for m in matched)]
    print(f"名单 {len(rows)} 行 → 命中 {len(pairs)} 个文件，未命中文件名 {len(set(unmatched))} 个")
    if unmatched:
        print("  名单中未找到对应文件（前 10）：" + "、".join(sorted(set(unmatched))[:10]))
    if not pairs:
        warn("没有可改名的文件（检查名单里的名字是否与文件名一致）")
        return

    print()
    _preview_pairs(pairs)
    log = _apply_rename(folder, pairs, dry_run=not args.apply)
    if log:
        ok(f"已按名单改名 {len(pairs)} 个文件")
        info(f"撤销记录：{log.name}")
        open_out(folder)


def _print_numbered(objs: list, limit: int = 40, width: int = 3) -> None:
    for i, o in enumerate(objs[:limit], start=1):
        tag = "[夹]" if o.is_dir() else "[件]"
        print(f"  {str(i).rjust(width)}. {tag} {o.name}")
    if len(objs) > limit:
        print(f"  … 共 {len(objs)} 个")


def _sel_indices(text: str, n: int) -> list[int]:
    """解析 1 / 1-9 / 1,5 / 1 3 5，返回 0-based 下标；空=全部。"""
    text = (text or "").strip()
    if not text:
        return list(range(n))
    idx: list[int] = []
    for part in re.split(r"[,，、;；\s]+", text):
        if not part:
            continue
        m = re.fullmatch(r"(\d+)\s*[-~—]\s*(\d+)", part)
        if m:
            a, b = int(m.group(1)), int(m.group(2))
            if a > b:
                a, b = b, a
            idx.extend(range(a, b + 1))
        elif part.isdigit():
            idx.append(int(part))
    out = sorted({i - 1 for i in idx if 1 <= i <= n})
    return out


def _names_from_table(table: list[list[str]]) -> list[str]:
    """从名单里取「新名字」：两列时取第二列(B)，一列时取第一列(A)。"""
    rows = list(table)
    if rows and _looks_like_header(rows[0]):
        rows = rows[1:]
    names: list[str] = []
    for r in rows:
        v = (_cell(r, 2) or _cell(r, 1)).strip()
        if v:
            names.append(v)
    return names


def cmd_rename_pick(args) -> None:
    """按 Excel 名单给「选中的对象」改名：默认顺序替换，也可指定用第几行。"""
    folder = Path(args.dir).expanduser().resolve()
    names_file = Path(args.names_file).expanduser().resolve()
    chosen = [Path(x) for x in args.chosen]
    if not chosen:
        die("没有选中任何对象")
    if not names_file.exists():
        die(f"名单文件不存在：{names_file}")
    try:
        names = _names_from_table(read_table_auto(names_file, getattr(args, "sheet", None)))
    except Exception as exc:
        die(f"读取名单失败：{exc}")
    if not names:
        die("名单里没有名字")

    custom = getattr(args, "custom", None) or {}
    pairs, ptr = [], 0
    _say = (lambda *a, **k: None) if _QUIET_RENAME else print
    _say(f" 名单可用名字 {len(names)} 个；选中对象 {len(chosen)} 个")
    for k, obj in enumerate(chosen, start=1):
        row_no = custom.get(k)
        if row_no is not None:
            if not (1 <= row_no <= len(names)):
                _say(f"  [跳过] 名单只有 {len(names)} 行，没有第 {row_no} 行：{obj.name}")
                continue
            new = names[row_no - 1]
            from_row = row_no
        else:
            if ptr >= len(names):
                _say(f"  [跳过] 名单名字不够用：{obj.name}")
                continue
            new = names[ptr]
            from_row = ptr + 1
            ptr += 1
        new = new.strip()
        if not new:
            _say(f"  [跳过] 名单第 {from_row} 行是空的：{obj.name}")
            continue
        dst = obj.with_name(new) if obj.is_dir() or Path(new).suffix else obj.with_name(new + obj.suffix)
        if dst.name == obj.name:
            _say(f"  {k}. {obj.name} —— 名字没变，跳过")
            continue
        pairs.append((obj, dst))
        _say(f"  {k}. {obj.name}  →  {dst.name}   （用名单第 {from_row} 行）")

    print()
    log = _apply_rename(folder, pairs, dry_run=not args.apply)
    if log and args.apply:
        ok(f"已按名单改名 {len(pairs)} 个")
        info(f"撤销记录：{log.name}")
        open_out(folder)


def cmd_rename_undo(args) -> None:
    folder = Path(args.dir).expanduser().resolve() if args.dir else None
    if args.file:
        log_path = Path(args.file).expanduser().resolve()
    else:
        if folder is None:
            die("请用 --dir 指定文件夹，或用 --file 指定撤销记录")
        fixed = folder / ".filetool_undo.json"
        logs = sorted(folder.glob(".filetool_undo_*.json"))
        if fixed.exists():
            log_path = fixed
        elif logs:
            log_path = logs[-1]
        else:
            die("该文件夹没有撤销记录")
    if not log_path.exists():
        die(f"撤销记录不存在：{log_path}")

    data = json.loads(log_path.read_text(encoding="utf-8"))
    target_dir = Path(data["dir"])
    pairs = []
    for old, new in data["pairs"]:
        cur = target_dir / new
        dst = target_dir / old
        if cur.exists():
            pairs.append((cur, dst))
    if not pairs:
        die("撤销记录里的文件都不在了（可能已被手动改动）")

    print(f"将回滚 {len(pairs)} 个文件（{data['time']} 的记录）")
    _preview_pairs(pairs, 20)
    if not args.apply:
        warn("预览模式，加 --apply 执行回滚")
        return

    tmp_tag = f".filetool_tmp_{os.getpid()}"
    staged = []
    for i, (src, dst) in enumerate(pairs):
        tmp = target_dir / f"{tmp_tag}_{i}"
        src.rename(tmp)
        staged.append((dst, tmp))
    done = 0
    for dst, tmp in staged:
        if dst.exists():
            print(f"  [跳过] 原文件名已被占用：{dst.name}")
            tmp.rename(unique_path(dst))
            continue
        tmp.rename(dst)
        done += 1
    ok(f"已回滚 {done} 个文件")
    try:
        log_path.unlink()
        info("撤销记录已清掉，文件夹里不留垃圾文件")
    except OSError:
        pass


# =============================================================================
# 4.5 功能：批量新建文件夹（编号递增 / 按名单 / 多级目录）
# =============================================================================

_WIN_ILLEGAL = re.compile(r'[<>:"|?*\x00-\x1f]')
_WIN_RESERVED = {"con", "prn", "aux", "nul"} | {f"com{i}" for i in range(1, 10)} | {f"lpt{i}" for i in range(1, 10)}


def _safe_dir_path(raw: str) -> tuple[str, list[str]]:
    """
    把用户输入变成安全的相对目录路径：
      - 支持 A/B/C 与 A\\B\\C 两种分隔（Windows 用户习惯反斜杠）
      - 清理 Windows 非法字符、结尾的点和空格、CON/NUL 等保留名
    返回 (规范化路径, 改动说明列表)
    """
    notes: list[str] = []
    text = str(raw).strip().strip("/\\")
    if not text:
        return "", ["名字为空"]
    parts = [x for x in re.split(r"[\\/]+", text)]
    out: list[str] = []
    for part in parts:
        part = part.strip()
        if part in ("", ".", ".."):
            notes.append("已跳过非法层级（. 或 ..）")
            continue
        cleaned = _WIN_ILLEGAL.sub("_", part).rstrip(" .")
        if cleaned != part:
            notes.append(f"「{part}」含 Windows 非法字符或结尾空格，已改为「{cleaned}」")
        if not cleaned:
            notes.append(f"「{part}」清理后为空，已跳过")
            continue
        if cleaned.split(".")[0].lower() in _WIN_RESERVED:
            cleaned = cleaned + "_"
            notes.append(f"「{part}」是 Windows 保留名，已加下划线")
        out.append(cleaned)
    return "/".join(out), notes


def _preview_names(names: list[str], limit: int = 12) -> None:
    for i, n in enumerate(names[:limit], start=1):
        print(f"  {i:>3}. {n}")
    if len(names) > limit:
        print(f"  …… 另有 {len(names) - limit} 个未显示，最后一个：{names[-1]}")


_PLAIN_PREVIEW = False
_QUIET_RENAME = False


def _create_dirs(base: Path, names: list[str], apply: bool, log: bool, quiet: bool = False) -> None:
    if not apply:
        if not _PLAIN_PREVIEW:
            print()
            warn("当前是预览模式（未创建任何文件夹）。确认无误后加 --apply 执行。")
        return

    created, existed, failed = 0, 0, 0
    made: list[str] = []
    for name in names:
        target = base.joinpath(*name.split("/"))
        try:
            if target.exists():
                existed += 1
                continue
            target.mkdir(parents=True, exist_ok=False)
            created += 1
            made.append(name)
        except FileExistsError:
            existed += 1
        except Exception as exc:
            failed += 1
            print(f"  [失败] {name}：{_explain_error(exc)}")
            print(f"          （技术信息：{type(exc).__name__}: {exc}）")
    if not quiet:
        print()
        ok(f"新建 {created} 个文件夹" + (f"，已存在跳过 {existed} 个" if existed else "")
           + (f"，失败 {failed} 个" if failed else ""))
        info(f"位置：{base}")

    if log and made:
        log_path = base / f"新建文件夹清单_{time.strftime('%Y%m%d_%H%M%S')}.txt"
        log_path.write_text(
            "\n".join(made) + "\n", encoding="utf-8-sig"
        )
        info(f"清单已留档：{log_path.name}")


def cmd_mkdir(args) -> None:
    base = Path(args.dir).expanduser().resolve()
    if base.exists() and not base.is_dir():
        die(f"目标位置是文件，不是文件夹：{base}")

    action = args.mkdir_action
    if action is None:
        print("用法：filetool mkdir {seq|list} <目录> …")
        print("  seq   编号/名字递增：--first 001 --count 12")
        print("  list  按名单（xlsx/csv/txt）批量建，支持 一级/二级 多级目录")
        return

    if action == "seq":
        first = (args.first or "").strip()
        if not first:
            die("请给出第一个文件夹名，例：--first 001 或 --first 第1组")
        m = _TAIL_NUM.match(Path(first).name)
        if m:
            prefix, num_text, suffix = m.group("prefix"), m.group("num"), m.group("suffix")
            start = int(num_text)
        else:
            # 名字里没有数字：自动在后面接 1、2、3……
            prefix, num_text, suffix = Path(first).name, "1", ""
            start = 1
        pad = len(num_text) if num_text.startswith("0") else (args.pad or 0)
        if args.pad:
            pad = args.pad

        count = args.count
        if args.last:
            m_last = _TAIL_NUM.match(Path(args.last).name)
            if not m_last:
                die(f"--last 里找不到数字：{args.last}")
            last = int(m_last.group("num"))
            if m_last.group("prefix") and m_last.group("prefix") != prefix:
                warn(f"--last 的前缀「{m_last.group('prefix')}」与 --first 的「{prefix}」不一致，按 --first 的前缀生成")
            if last < start:
                die("--last 的数字必须大于 --first")
            count = (last - start) // args.step + 1
        if not count or count < 1:
            die("请用 --count 指定个数，或用 --last 指定最后一个（例：--first 001 --last 050）")
        if count > 10000:
            die("一次最多建 10000 个，请分批")

        names = [f"{prefix}{str(start + i * args.step).zfill(pad)}{suffix}" for i in range(count)]
        if not args.apply:
            print(f"将在以下位置新建 {count} 个文件夹：")
            info(str(base))
            print()
            _preview_names(names)
        _create_dirs(base, names, args.apply, args.log)
        if args.apply:
            open_out(base)

    elif action == "list":
        mapfile = Path(args.map).expanduser().resolve()
        if not mapfile.exists():
            die(f"名单文件不存在：{mapfile}")
        try:
            table = read_table_auto(mapfile, args.sheet)
        except Exception as exc:
            die(f"读取名单失败：{exc}")
        if not table:
            die("名单是空的")

        col = _col_index(args.col)
        header_tokens = {"名称", "文件夹名", "文件夹名称", "目录名", "目录名称",
                         "序号", "编号", "name", "folder", "dirname"}
        rows = table[1:] if _cell(table[0], col).lower() in header_tokens else table

        names, notes_all = [], []
        for row in rows:
            raw = _cell(row, col)
            if not raw:
                continue
            safe, notes = _safe_dir_path(raw)
            if not safe:
                continue
            names.append(safe)
            if notes:
                notes_all.append((raw, notes))

        # 去重（保留首次出现）
        seen, dedup = set(), []
        for n in names:
            if n.lower() not in seen:
                seen.add(n.lower())
                dedup.append(n)
        dup = len(names) - len(dedup)

        if not args.apply:
            print(f"名单 {len(rows)} 行 → 待建 {len(dedup)} 个文件夹"
                  + (f"（重复 {dup} 个已合并）" if dup else ""))
            print(f"位置：{base}")
            print()
            _preview_names(dedup)
        if notes_all:
            print()
            for raw, notes in notes_all[:5]:
                print(f"  [已修正] {raw} → " + "；".join(notes))
        if any("/" in n for n in dedup):
            nested = sum(1 for n in dedup if "/" in n)
            info(f"其中 {nested} 个是多级目录，会自动创建上级")

        _create_dirs(base, dedup, args.apply, args.log)
        if args.apply:
            open_out(base)
    else:
        die(f"未知操作：{action}")


# =============================================================================
# 5. 功能三：密码加密 / 解密
#    三种后端：
#      toolenc  纯 Python 自带格式（AES-256-CTR + HMAC-SHA256 + PBKDF2），零依赖，
#               任何装了本工具的机器都能解，不依赖 7-Zip / WinRAR。
#      zip      AES-256 加密 ZIP（内置实现，零依赖），7-Zip / WinRAR / Bandizip 可直接输入密码打开。
#      7z       调用本机 7-Zip（AES-256 + 加密文件名，连文件名都看不到）。
# =============================================================================

ENC_MAGIC = b"FTENC1\x00"
# 迭代次数：OWASP 2023 对 PBKDF2-SHA256 的建议是 60 万次。
# 文件头里记了加密时用的次数（见 pack("<BI", flags, ENC_ITER)），解密读的是头里的值，
# 所以调高只影响新文件，旧加密包照样能开。
ENC_ITER = 600_000
ENC_CHUNK = 256 * 1024
FLAG_ZIP_BUNDLE = 0x01


def _gmul(a: int, b: int) -> int:
    p = 0
    for _ in range(8):
        if b & 1:
            p ^= a
        hi = a & 0x80
        a = (a << 1) & 0xFF
        if hi:
            a ^= 0x1B
        b >>= 1
    return p


def _build_tables():
    inv = [0] * 256
    for i in range(1, 256):
        for j in range(1, 256):
            if _gmul(i, j) == 1:
                inv[i] = j
                break

    def rotl8(x: int, n: int) -> int:
        return ((x << n) | (x >> (8 - n))) & 0xFF

    sbox = [0] * 256
    for i in range(256):
        x = inv[i]
        sbox[i] = (x ^ rotl8(x, 1) ^ rotl8(x, 2) ^ rotl8(x, 3) ^ rotl8(x, 4) ^ 0x63) & 0xFF
    inv_sbox = [0] * 256
    for i, v in enumerate(sbox):
        inv_sbox[v] = i
    return sbox, inv_sbox


SBOX, INV_SBOX = _build_tables()
MUL2 = [_gmul(i, 2) for i in range(256)]
MUL3 = [_gmul(i, 3) for i in range(256)]


def _ark(s: list, w: list, rnd: int) -> list:
    base = rnd * 4
    return [s[i] ^ w[base + i // 4][i % 4] for i in range(16)]


def _shift_rows(s: list) -> list:
    out = [0] * 16
    for row in range(4):
        for col in range(4):
            out[col * 4 + row] = s[((col + row) % 4) * 4 + row]
    return out


def _mix_columns(s: list) -> list:
    out = [0] * 16
    for c in range(4):
        a0, a1, a2, a3 = s[c * 4], s[c * 4 + 1], s[c * 4 + 2], s[c * 4 + 3]
        out[c * 4] = MUL2[a0] ^ MUL3[a1] ^ a2 ^ a3
        out[c * 4 + 1] = a0 ^ MUL2[a1] ^ MUL3[a2] ^ a3
        out[c * 4 + 2] = a0 ^ a1 ^ MUL2[a2] ^ MUL3[a3]
        out[c * 4 + 3] = MUL3[a0] ^ a1 ^ a2 ^ MUL2[a3]
    return out


class AES:
    """纯 Python AES-128/192/256（只做加密方向，CTR 模式够用）。"""

    __slots__ = ("Nr", "w")

    def __init__(self, key: bytes):
        if len(key) not in (16, 24, 32):
            raise ValueError("AES 密钥长度必须是 16/24/32 字节")
        self.Nr = len(key) // 4 + 6
        self.w = self._expand(key)

    def _expand(self, key: bytes) -> list:
        nk = len(key) // 4
        w = [list(key[4 * i:4 * i + 4]) for i in range(nk)]
        rcon = 1
        for i in range(nk, 4 * (self.Nr + 1)):
            temp = list(w[i - 1])
            if i % nk == 0:
                temp = [SBOX[b] for b in temp[1:] + temp[:1]]
                temp[0] ^= rcon
                rcon = _gmul(rcon, 2)
                if rcon == 0:
                    rcon = 1
            elif nk > 6 and i % nk == 4:
                temp = [SBOX[b] for b in temp]
            w.append([w[i - nk][j] ^ temp[j] for j in range(4)])
        return w

    def encrypt_block(self, block: bytes) -> bytes:
        s = _ark(list(block), self.w, 0)
        for rnd in range(1, self.Nr):
            s = [SBOX[b] for b in s]
            s = _shift_rows(s)
            s = _mix_columns(s)
            s = _ark(s, self.w, rnd)
        s = [SBOX[b] for b in s]
        s = _shift_rows(s)
        s = _ark(s, self.w, self.Nr)
        return bytes(s)


def _xor_bytes(a: bytes, b: bytes) -> bytes:
    """两段等长数据的异或。用大整数在 C 层算，比逐字节循环快一个数量级。"""
    n = len(a)
    if n == 0:
        return b""
    return (int.from_bytes(a, "big") ^ int.from_bytes(b, "big")).to_bytes(n, "big")


_EVP = None
_EVP_TRIED = False


def _find_libcrypto():
    """找 libcrypto 动态库：便携 Python 自带那份优先，其次系统目录。
    找到就不用再起 openssl 进程，也不用指望 Windows 的 BCrypt 能开起来。"""
    import glob as _glob
    cands = []
    if IS_WIN:
        base = os.path.dirname(sys.executable)
        for d in (base, os.path.join(base, "DLLs"), os.path.join(base, "Library", "bin")):
            cands += _glob.glob(os.path.join(d, "libcrypto*.dll"))
        cands += ["libcrypto-3-x64.dll", "libcrypto-3.dll", "libcrypto-1_1-x64.dll"]
    else:
        # 系统自带的优先：新版 libcrypto 快一倍（实测 159 vs 82 MB/s）。
        # 系统没有才用包里自带那份——保证没有 openssl 的机器也能跑原生 AES。
        cands += _glob.glob("/usr/lib/*/libcrypto.so.3")
        cands += ["libcrypto.so.3"]
        cands += _glob.glob("/usr/lib/*/libcrypto.so.1.1")
        cands += ["libcrypto.so.1.1", "libcrypto.so"]
        _here = _prog_dir()
        for _d in (_here / "app" / "fflib", _here / "fflib", _here / "app"):
            cands += _glob.glob(str(_d / "libcrypto.so*"))
    import ctypes
    for c in cands:
        try:
            return ctypes.CDLL(c)
        except OSError:
            continue
    return None


class _EvpCrypto:
    """直接调 libcrypto 的 EVP 接口做 AES，进程内批量，不需要外部程序。"""

    def __init__(self):
        import ctypes
        lib = _find_libcrypto()
        if lib is None:
            raise RuntimeError("找不到 libcrypto")
        self.lib = lib
        self.c = ctypes
        lib.EVP_CIPHER_CTX_new.restype = ctypes.c_void_p
        lib.EVP_aes_256_cbc.restype = ctypes.c_void_p
        lib.EVP_aes_256_ecb.restype = ctypes.c_void_p
        lib.EVP_CIPHER_CTX_free.argtypes = [ctypes.c_void_p]
        for fn in ("EVP_EncryptInit_ex", "EVP_DecryptInit_ex"):
            f = getattr(lib, fn)
            f.argtypes = [ctypes.c_void_p, ctypes.c_void_p, ctypes.c_void_p,
                          ctypes.c_char_p, ctypes.c_char_p]
            f.restype = ctypes.c_int
        for fn in ("EVP_EncryptUpdate", "EVP_DecryptUpdate"):
            f = getattr(lib, fn)
            f.argtypes = [ctypes.c_void_p, ctypes.c_void_p,
                          ctypes.POINTER(ctypes.c_int), ctypes.c_char_p, ctypes.c_int]
            f.restype = ctypes.c_int
        for fn in ("EVP_EncryptFinal_ex", "EVP_DecryptFinal_ex"):
            f = getattr(lib, fn)
            f.argtypes = [ctypes.c_void_p, ctypes.c_void_p, ctypes.POINTER(ctypes.c_int)]
            f.restype = ctypes.c_int
        lib.EVP_CIPHER_CTX_set_padding.argtypes = [ctypes.c_void_p, ctypes.c_int]
        lib.EVP_CIPHER_CTX_set_padding.restype = ctypes.c_int

    def _run(self, cipher_fn, key, iv, data, decrypt):
        c = self.c
        if not data:
            return b""
        if len(data) % 16:
            raise ValueError("数据长度必须是 16 的倍数")
        lib = self.lib
        ctx = lib.EVP_CIPHER_CTX_new()
        if not ctx:
            raise RuntimeError("EVP 上下文创建失败")
        try:
            cipher = cipher_fn()
            init = lib.EVP_DecryptInit_ex if decrypt else lib.EVP_EncryptInit_ex
            if init(ctx, cipher, None, bytes(key), bytes(iv) if iv else None) != 1:
                raise RuntimeError("EVP 初始化失败")
            lib.EVP_CIPHER_CTX_set_padding(ctx, 0)          # 自己做填充，和 openssl -nopad 一致
            out = c.create_string_buffer(len(data) + 32)
            n1 = c.c_int(0)
            upd = lib.EVP_DecryptUpdate if decrypt else lib.EVP_EncryptUpdate
            if upd(ctx, out, c.byref(n1), bytes(data), len(data)) != 1:
                raise RuntimeError("EVP 运算失败")
            n2 = c.c_int(0)
            fin = lib.EVP_DecryptFinal_ex if decrypt else lib.EVP_EncryptFinal_ex
            if fin(ctx, c.byref(out, n1.value), c.byref(n2)) != 1:
                raise RuntimeError("EVP 收尾失败")
            return out.raw[:n1.value + n2.value]
        finally:
            lib.EVP_CIPHER_CTX_free(ctx)

    def cbc(self, key, iv, data, decrypt=False):
        return self._run(self.lib.EVP_aes_256_cbc, key, iv, data, decrypt)

    def ecb(self, key, data):
        return self._run(self.lib.EVP_aes_256_ecb, key, None, data, False)


def _evp():
    global _EVP, _EVP_TRIED
    if not _EVP_TRIED:
        _EVP_TRIED = True
        try:
            _EVP = _EvpCrypto()
        except Exception:
            _EVP = None
    return _EVP


_BCRYPT_DLL = None


def _bcrypt_dll():
    """统一绑定 bcrypt.dll 并显式声明参数/返回类型。
    不声明时，64 位 Python 下指针可能被当 32 位整数截断，
    表现就是"打开算法失败"，硬件加速静默失效。"""
    global _BCRYPT_DLL
    if _BCRYPT_DLL is not None:
        return _BCRYPT_DLL
    import ctypes
    from ctypes import wintypes

    H = ctypes.c_void_p
    U = wintypes.ULONG
    bc = ctypes.WinDLL("bcrypt.dll")
    bc.BCryptOpenAlgorithmProvider.argtypes = [ctypes.POINTER(H), wintypes.LPCWSTR,
                                               wintypes.LPCWSTR, U]
    bc.BCryptOpenAlgorithmProvider.restype = ctypes.c_long
    bc.BCryptSetProperty.argtypes = [H, wintypes.LPCWSTR, ctypes.c_void_p, U, U]
    bc.BCryptSetProperty.restype = ctypes.c_long
    bc.BCryptGenerateSymmetricKey.argtypes = [H, ctypes.POINTER(H), ctypes.c_void_p,
                                              U, ctypes.c_void_p, U, U]
    bc.BCryptGenerateSymmetricKey.restype = ctypes.c_long
    for fn in ("BCryptEncrypt", "BCryptDecrypt"):
        f = getattr(bc, fn)
        f.argtypes = [H, ctypes.c_void_p, U, ctypes.c_void_p, ctypes.c_void_p, U,
                      ctypes.c_void_p, U, ctypes.POINTER(U), U]
        f.restype = ctypes.c_long
    bc.BCryptDestroyKey.argtypes = [H]
    bc.BCryptDestroyKey.restype = ctypes.c_long
    bc.BCryptCloseAlgorithmProvider.argtypes = [H, U]
    bc.BCryptCloseAlgorithmProvider.restype = ctypes.c_long
    _BCRYPT_DLL = bc
    return bc


_LAST_CBC_ENGINE = ""


_OPENSSL_PATH = None
_OPENSSL_PROBED = False


def find_openssl():
    """找 openssl：先 PATH，Windows 上再去 Git / OpenSSL / WPS 的常见目录里翻。"""
    global _OPENSSL_PATH, _OPENSSL_PROBED
    if _OPENSSL_PROBED:
        return _OPENSSL_PATH
    _OPENSSL_PROBED = True
    found = shutil.which("openssl")
    if not found and IS_WIN:
        import glob as _glob
        cands = [
            r"C:\Program Files\Git\usr\bin\openssl.exe",
            r"C:\Program Files\Git\mingw64\bin\openssl.exe",
            r"C:\Program Files (x86)\Git\usr\bin\openssl.exe",
            r"C:\Program Files\OpenSSL-Win64\bin\openssl.exe",
            r"C:\Program Files (x86)\OpenSSL-Win32\bin\openssl.exe",
            r"C:\Windows\System32\openssl.exe",
        ]
        # 顺手扫一下 WPS / 其他软件自带的 openssl
        for pat in (r"C:\Program Files*\**\openssl.exe",):
            try:
                cands += _glob.glob(pat, recursive=True)[:5]
            except Exception:
                pass
        for c in cands:
            if os.path.isfile(c):
                found = c
                break
    _OPENSSL_PATH = found
    return found


def _aes_cbc_bulk(key: bytes, data: bytes, iv: bytes, decrypt: bool = False) -> bytes:
    """一次性 AES-256-CBC 加/解密整个缓冲区（不填充）。拿不到原生引擎就抛异常。"""
    if not data or len(data) % 16:
        raise ValueError("CBC 需要 16 字节对齐")
    eng = _evp()
    if eng is not None:
        try:
            out = eng.cbc(key, iv, data, decrypt)
            if len(out) == len(data):
                globals()["_LAST_CBC_ENGINE"] = "内置 libcrypto"
                return out
        except Exception:
            pass
    if IS_WIN:
        try:
            import ctypes
            bc = _bcrypt_dll()
            alg = ctypes.c_void_p()
            if bc.BCryptOpenAlgorithmProvider(ctypes.byref(alg), ctypes.c_wchar_p("AES"), None, 0) != 0:
                raise RuntimeError("open alg")
            try:
                mode = "ChainingModeCBC"
                mbuf = ctypes.create_unicode_buffer(mode)
                if bc.BCryptSetProperty(alg, ctypes.c_wchar_p("ChainingMode"),
                                        ctypes.cast(mbuf, ctypes.c_void_p),
                                        ctypes.c_ulong((len(mode) + 1) * 2), 0) != 0:
                    raise RuntimeError("set cbc")
                keyobj = ctypes.c_void_p()
                secret = (ctypes.c_ubyte * len(key))(*key)
                if bc.BCryptGenerateSymmetricKey(ctypes.byref(keyobj), alg, None, 0,
                                                 secret, len(key), 0) != 0:
                    raise RuntimeError("import key")
                try:
                    n = len(data)
                    src = (ctypes.c_char * n).from_buffer_copy(data)
                    dst = (ctypes.c_char * n)()
                    ivb = (ctypes.c_ubyte * 16)(*iv)
                    outlen = ctypes.c_ulong(0)
                    if decrypt:
                        st = bc.BCryptDecrypt(keyobj, src, n, None, ivb, 16, dst, n,
                                              ctypes.byref(outlen), 0)
                    else:
                        st = bc.BCryptEncrypt(keyobj, src, n, None, ivb, 16, dst, n,
                                              ctypes.byref(outlen), 0)
                    if st != 0:
                        raise RuntimeError(f"bcrypt {st:#x}")
                    globals()["_LAST_CBC_ENGINE"] = "BCrypt 硬件加速"
                    return dst.raw[:outlen.value]
                finally:
                    bc.BCryptDestroyKey(keyobj)
            finally:
                bc.BCryptCloseAlgorithmProvider(alg, 0)
        except Exception:
            pass
    with tempfile.TemporaryDirectory() as td:
        src = Path(td) / "in.bin"
        dst = Path(td) / "out.bin"
        src.write_bytes(data)
        cmd = [find_openssl() or "openssl", "enc"]
        if decrypt:
            cmd.append("-d")
        cmd += ["-aes-256-cbc", "-nopad", "-K", key.hex(), "-iv", iv.hex(),
                "-in", str(src), "-out", str(dst)]
        good, _msg = _run_tool(cmd, timeout=1800)
        if not good or not dst.exists():
            raise RuntimeError("没有可用的 AES-CBC 引擎")
        globals()["_LAST_CBC_ENGINE"] = "openssl 命令行"
        return dst.read_bytes()


class _BCryptECB:
    """调 Windows 自带的 BCrypt（AES-NI 硬件加速）做 AES-ECB 批量块运算。
    纯 ctypes，不依赖任何第三方库，也不需要安装任何压缩软件。"""

    def __init__(self, key: bytes):
        import ctypes

        self._c = ctypes
        self.bc = _bcrypt_dll()
        self.alg = ctypes.c_void_p()
        self.keyobj = ctypes.c_void_p()
        if self.bc.BCryptOpenAlgorithmProvider(ctypes.byref(self.alg),
                                              ctypes.c_wchar_p("AES"), None, 0) != 0:
            raise RuntimeError("打开 AES 算法失败")
        mode = "ChainingModeECB"
        buf = ctypes.create_unicode_buffer(mode)
        # 注意：cbInput 必须包含结尾的 NUL，即 (len+1)*2 字节。
        # 少算 2 字节时 Windows 会返回参数无效，整条硬件加速通道就静默失效了（184MB 从 1 秒变 11 分钟）。
        if self.bc.BCryptSetProperty(self.alg, ctypes.c_wchar_p("ChainingMode"),
                                     ctypes.cast(buf, ctypes.c_void_p),
                                     ctypes.c_ulong((len(mode) + 1) * 2), 0) != 0:
            raise RuntimeError("设置 ECB 模式失败")
        secret = (ctypes.c_ubyte * len(key))(*key)
        if self.bc.BCryptGenerateSymmetricKey(ctypes.byref(self.keyobj), self.alg,
                                              None, 0, secret, len(key), 0) != 0:
            raise RuntimeError("导入密钥失败")

    def encrypt_blocks(self, data: bytes) -> bytes:
        c = self._c
        n = len(data)
        if n == 0:
            return b""
        if n % 16:
            raise ValueError("AES 块长度必须是 16 的倍数")
        src = (c.c_char * n).from_buffer_copy(data)
        dst = (c.c_char * n)()
        outlen = c.c_ulong(0)
        st = self.bc.BCryptEncrypt(self.keyobj, src, n, None, None, 0,
                                   dst, n, c.byref(outlen), 0)
        if st != 0:
            raise RuntimeError(f"BCrypt 加密失败（状态 0x{st:08x}）")
        return dst.raw[:outlen.value]

    def close(self) -> None:
        try:
            if self.keyobj:
                self.bc.BCryptDestroyKey(self.keyobj)
        except Exception:
            pass
        try:
            if self.alg:
                self.bc.BCryptCloseAlgorithmProvider(self.alg, 0)
        except Exception:
            pass

    def __del__(self):
        self.close()


_FAST_ECB_CACHE: dict = {}


def _bcrypt_probe(key: bytes) -> tuple:
    """跑一遍 BCrypt，返回 (是否可用, 说明)。说明里带真实原因，不再静默失败。"""
    pt = bytes.fromhex("00112233445566778899aabbccddeeff")
    want = bytes.fromhex("8ea2b7ca516745bfeafc49904b496089")
    try:
        b = _BCryptECB(key)
    except Exception as exc:
        return False, f"初始化失败：{str(exc)[:80]}"
    try:
        got = b.encrypt_blocks(pt)
    except Exception as exc:
        return False, f"加密失败：{str(exc)[:80]}"
    finally:
        b.close()
    if got != want:
        return False, "结果与标准向量不符"
    return True, "可用"


def _bcrypt_selftest(key: bytes) -> bool:
    return _bcrypt_probe(key)[0]


class _OpenSSLEcb:
    """用 openssl 命令行做 AES-ECB 批量加密（Linux / 麒麟的加速通道）。"""

    __slots__ = ("key", "exe", "algo")

    def __init__(self, key: bytes):
        self.key = key
        self.exe = find_openssl()
        if not self.exe:
            raise RuntimeError("没有 openssl")
        self.algo = {16: "aes-128-ecb", 24: "aes-192-ecb", 32: "aes-256-ecb"}[len(key)]
        # 自检：同一块两次结果必须一致、长度对、且不等于明文（AES 绝不会是恒等变换）
        blk = bytes(16)
        a, b = self._raw(blk), self._raw(blk)
        if len(a) != 16 or a != b or a == blk:
            raise RuntimeError("openssl 自检失败")

    def _raw(self, data: bytes) -> bytes:
        argv = [self.exe, "enc", "-" + self.algo, "-nopad", "-K", self.key.hex()]
        _log_ext(argv)
        p = subprocess.run(argv,
                           input=data, capture_output=True)
        if p.returncode != 0:
            raise RuntimeError(p.stderr.decode("utf-8", "ignore")[:120])
        return p.stdout

    def encrypt_blocks(self, data: bytes) -> bytes:
        if not data or len(data) % 16:
            raise ValueError("需要 16 字节对齐")
        return self._raw(data)

    def close(self) -> None:
        return None


def _fast_ecb(key: bytes):
    """有可用的系统加速引擎就返回它，否则 None（自动退回纯 Python，绝不影响正确性）。"""
    if key in _FAST_ECB_CACHE:
        return _FAST_ECB_CACHE[key]
    backend = None
    if IS_WIN:
        probe_key = bytes(range(32))
        if _bcrypt_selftest(probe_key):
            try:
                backend = _BCryptECB(key)
            except Exception:
                backend = None
    else:
        try:
            backend = _OpenSSLEcb(key)          # Linux / 麒麟：openssl 批量加速
        except Exception:
            backend = None
    _FAST_ECB_CACHE[key] = backend
    return backend


def fast_engine_label() -> str:
    """实测 2MB 的 CBC 加密，报出真实引擎和真实速度——不猜。"""
    key = bytes(range(32))
    iv = bytes(16)
    data = bytes(1 << 20) * 2
    globals()["_LAST_CBC_ENGINE"] = ""
    t0 = time.time()
    try:
        _aes_cbc_bulk(key, data, iv)
    except Exception:
        return "纯 Python，约 0.3 MB/s"
    dt = max(time.time() - t0, 1e-6)
    speed = len(data) / dt / (1 << 20)
    engine = globals().get("_LAST_CBC_ENGINE") or "系统加速"
    return f"{engine}，约 {speed:.0f} MB/s"



class CTR:
    """AES-CTR 流式异或。有系统加速引擎时按 64KB 批量算 keystream，格式与旧文件完全兼容。"""

    __slots__ = ("fast", "aes", "counter", "_ks")

    def __init__(self, key: bytes, iv: bytes):
        self.fast = _fast_ecb(key)
        self.aes = None if self.fast else AES(key)
        self.counter = int.from_bytes(iv[:16], "big")
        self._ks = b""

    def xor(self, data: bytes) -> bytes:
        n = len(data)
        if n == 0:
            return b""
        out = bytearray(n)
        pos = 0
        if self._ks:  # 先用上一块没用完的 keystream
            take = min(len(self._ks), n)
            out[:take] = _xor_bytes(data[:take], self._ks[:take])
            self._ks = self._ks[take:]
            pos = take
        if self.fast:
            while pos < n:
                blocks = min(65536, -(-(n - pos) // 16))
                ctrs = bytearray(blocks * 16)
                c = self.counter
                for i in range(blocks):
                    ctrs[i * 16:(i + 1) * 16] = c.to_bytes(16, "big")
                    c = (c + 1) % (1 << 128)
                self.counter = c
                ks = self.fast.encrypt_blocks(bytes(ctrs))
                take = min(len(ks), n - pos)
                out[pos:pos + take] = _xor_bytes(data[pos:pos + take], ks[:take])
                if take < len(ks):
                    self._ks = ks[take:]
                pos += take
        else:
            while pos < n:
                ks = self.aes.encrypt_block(self.counter.to_bytes(16, "big"))
                self.counter = (self.counter + 1) % (1 << 128)
                take = min(16, n - pos)
                out[pos:pos + take] = _xor_bytes(data[pos:pos + take], ks[:take])
                if take < 16:
                    self._ks = ks[take:]
                pos += take
        return bytes(out)


def toolenc_verify(src: Path, password: str) -> None:
    """只校验完整性（HMAC），不解密、不落盘。用来确认密文真能还原，再决定删不删原文件。"""
    size_total = src.stat().st_size
    with open(src, "rb") as fin:
        if fin.read(len(ENC_MAGIC)) != ENC_MAGIC:
            raise ValueError("不是本工具的加密文件")
        _flags, iterations = struct.unpack("<BI", fin.read(5))
        salt = fin.read(16)
        _iv = fin.read(16)
        name_len = struct.unpack("<H", fin.read(2))[0]
        fin.read(name_len)
    _enc_key, mac_key = _derive_key(password, salt, iterations)
    with open(src, "rb") as fin:
        h = hmac.new(mac_key, digestmod=hashlib.sha256)
        remaining = size_total - 32
        read = 0
        _progress_start("校验密文", src.name, remaining)
        while read < remaining:
            n = min(ENC_CHUNK, remaining - read)
            buf = fin.read(n)
            if not buf:
                break
            h.update(buf)
            read += len(buf)
            _progress_step(read, remaining)
        tag = fin.read(32)
    _progress_end()
    if not hmac.compare_digest(h.digest(), tag):
        raise ValueError("密码错误，或文件已损坏")


def _verify_encrypted(path: Path, password: str, backend: str) -> None:
    """确认刚生成的加密包能正常解开（值不值得删原文件就靠这一步）。"""
    if backend == "toolenc":
        toolenc_verify(path, password)
        return
    if backend == "zip" and not password:
        with zipfile.ZipFile(path) as zf:
            bad = zf.testzip()
            if bad:
                raise RuntimeError(f"压缩包自检没通过：{bad}")
        return
    if backend == "zip":
        with tempfile.TemporaryDirectory() as td:
            try:
                zipaes_extract(path, Path(td), password)
            except Exception as exc:
                raise RuntimeError(f"加密包自检没通过：{exc}")
        return
    if not find_archivers():
        return
    with tempfile.TemporaryDirectory() as td:
        try:
            archiver_extract(path, Path(td), password)
        except Exception as exc:
            raise RuntimeError(f"加密包自检没通过：{exc}")


def _derive_key(password: str, salt: bytes, iterations: int) -> tuple[bytes, bytes]:
    dk = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt, iterations, dklen=64)
    return dk[:32], dk[32:]


def _atomic_target(final: Path) -> Path:
    """返回同目录下的临时写入路径，成功后 os.replace 成正式文件。"""
    return final.parent / (final.name + ".part")


def _commit(part: Path, final: Path) -> None:
    os.replace(part, final)


def _abort(part: Path) -> None:
    try:
        if part.exists():
            part.unlink()
    except OSError:
        pass


def toolenc_encrypt(src: Path, dst: Path, password: str, orig_name: str, flags: int = 0) -> None:
    salt = os.urandom(16)
    iv = os.urandom(16)
    enc_key, mac_key = _derive_key(password, salt, ENC_ITER)
    name_bytes = orig_name.encode("utf-8")
    header = ENC_MAGIC + struct.pack("<BI", flags, ENC_ITER) + salt + iv + struct.pack("<H", len(name_bytes)) + name_bytes

    h = hmac.new(mac_key, header, hashlib.sha256)
    ctr = CTR(enc_key, iv)
    size = src.stat().st_size
    part = _atomic_target(dst)
    if getattr(ctr, "fast", None) is None and size >= 30 * 1024 * 1024:
        print(f"  [提示] 这台机器没走硬件加速，纯软件加密大约 0.3 MB/s；"
              f"{human_size(size)} 预计要 {_fmt_eta(size / 0.3 / 1048576)}。")
        print("        这段时间窗口不响应、打字没反应都是正常的，进度条会一直动，别关窗口。")
    _progress_start("加密", src.name, size)
    try:
        with open(src, "rb") as fin, open(part, "wb") as fout:
            fout.write(header)
            done = 0
            while True:
                chunk = fin.read(ENC_CHUNK)
                if not chunk:
                    break
                cipher = ctr.xor(chunk)
                h.update(cipher)
                fout.write(cipher)
                done += len(chunk)
                _progress_step(done, size)
            fout.write(h.digest())
        _commit(part, dst)
    except BaseException:
        _abort(part)
        raise
    _progress_end()


def toolenc_decrypt(src: Path, out_dir: Path, password: str, out_name: str | None = None) -> tuple[Path, int]:
    """返回 (输出文件路径, flags)。密码错误抛 ValueError。"""
    size_total = src.stat().st_size
    with open(src, "rb") as fin:
        head = fin.read(len(ENC_MAGIC))
        if head != ENC_MAGIC:
            raise ValueError("不是本工具的加密文件（.toolenc）")
        rest = fin.read(5)
        flags, iterations = struct.unpack("<BI", rest)
        salt = fin.read(16)
        iv = fin.read(16)
        name_len = struct.unpack("<H", fin.read(2))[0]
        orig_name = fin.read(name_len).decode("utf-8")
        body_start = fin.tell()

    if size_total < body_start + 32:
        raise ValueError("文件已损坏（长度不足）")

    enc_key, mac_key = _derive_key(password, salt, iterations)

    # 第一遍：校验 HMAC（先验后写，绝不把可能的错误内容落到磁盘）
    with open(src, "rb") as fin:
        fin.seek(0)
        h = hmac.new(mac_key, digestmod=hashlib.sha256)
        remaining = size_total - 32
        read = 0
        _progress_start("校验密码与完整性", src.name, remaining)
        while read < remaining:
            n = min(ENC_CHUNK, remaining - read)
            buf = fin.read(n)
            if not buf:
                break
            h.update(buf)
            read += len(buf)
            _progress_step(read, remaining)
        tag = fin.read(32)
    _progress_end()
    if not hmac.compare_digest(h.digest(), tag):
        raise ValueError("密码错误，或文件已损坏")

    out_dir.mkdir(parents=True, exist_ok=True)
    target_name = out_name or orig_name
    out_path = out_dir / target_name
    if out_path.exists():
        out_path = unique_path(out_path)

    ctr = CTR(enc_key, iv)
    part = _atomic_target(out_path)
    _progress_start("解密还原", out_path.name, max(size_total - 32 - body_start, 0))
    try:
        _decrypt_stream(src, body_start, size_total, ctr, part)
        _commit(part, out_path)
    except BaseException:
        _abort(part)
        raise
    _progress_end()
    return out_path, flags


def _decrypt_stream(src: Path, body_start: int, size_total: int, ctr, part: Path) -> None:
    with open(src, "rb") as fin, open(part, "wb") as fout:
        fin.seek(body_start)
        left = size_total - 32 - body_start
        written = 0
        while left > 0:
            n = min(ENC_CHUNK, left)
            buf = fin.read(n)
            if not buf:
                break
            fout.write(ctr.xor(buf))
            left -= len(buf)
            written += len(buf)
            _progress_step(written, size_total - 32 - body_start)


_PROG_ACTIVE = False
_PROG_LASTT = 0.0
_PROG_T0 = 0.0
_PROG_TOTAL = 0


def _fmt_eta(sec: float) -> str:
    sec = int(sec + 0.5)
    if sec < 1:
        return "不到 1 秒"
    if sec < 60:
        return f"{sec} 秒"
    m, s_ = divmod(sec, 60)
    if m < 60:
        return f"{m} 分 {s_:02d} 秒"
    h, m = divmod(m, 60)
    return f"{h} 小时 {m:02d} 分"


PROG_MIN = 512 * 1024          # 超过这个大小才开始显示进度
_PROG_ANIM = True              # 终端能不能原地刷新（管道/重定向时为 False）


def _progress_start(verb: str, name: str, total: int) -> None:
    global _PROG_ACTIVE, _PROG_LASTT, _PROG_T0, _PROG_TOTAL, _PROG_ANIM
    _PROG_ACTIVE = total >= PROG_MIN
    _PROG_T0 = time.time()
    _PROG_LASTT = 0.0
    _PROG_TOTAL = total
    try:
        _PROG_ANIM = bool(sys.stdout.isatty())
    except Exception:
        _PROG_ANIM = False
    if _PROG_ACTIVE:
        if _PROG_ANIM:
            print(f"  {verb} {name}（{human_size(total)}）")
            # 第一帧立刻画出来，别让人干等
            print(f"\r  [{' ' * 12}]   0.0%  0 B/{human_size(total)}  ", end="", flush=True)
        else:
            print(f"  {verb} {name}（{human_size(total)}）…")


def _progress_step(done: int, total: int) -> None:
    global _PROG_LASTT
    if not _PROG_ACTIVE or total <= 0 or not _PROG_ANIM:
        return
    now = time.time()
    if done < total and now - _PROG_LASTT < 0.4:
        return
    _PROG_LASTT = now
    el = now - _PROG_T0
    pct = 100.0 * done / total
    spd = done / el if el > 0.3 else 0.0
    eta = (total - done) / spd if spd > 0 else -1
    filled = min(12, int(pct * 12 // 100))
    bar = "#" * filled + "-" * (12 - filled)
    speed = f"{spd / 1048576:4.2f} MB/s" if spd > 0 else "等待中"
    eta_txt = ("剩 " + _fmt_eta(eta)) if eta >= 0 else "剩 计算中"
    print(f"\r  [{bar}] {pct:5.1f}%  {human_size(done)}/{human_size(total)}  "
          f"{speed}  {eta_txt}      ", end="", flush=True)


def _progress_note(msg: str) -> None:
    """进度行下面插一条提示（会顶掉当前进度行，随后自动重画）。"""
    if _PROG_ACTIVE:
        print(f"\r    {msg}")
        global _PROG_LASTT
        _PROG_LASTT = 0.0


def _progress_end() -> float:
    global _PROG_ACTIVE
    used = time.time() - _PROG_T0 if _PROG_T0 else 0.0
    if _PROG_ACTIVE:
        if _PROG_ANIM:
            bar = "#" * 12
            print(f"\r  [{bar}] 100.0%  {human_size(_PROG_TOTAL)}/{human_size(_PROG_TOTAL)}  "
                  f"完成，用时 {_fmt_eta(used)}" + " " * 8)
        else:
            print(f"  完成，用时 {_fmt_eta(used)}")
    _PROG_ACTIVE = False
    return used


def _drives() -> list[str]:
    """本机可用的固定盘和移动盘根目录（Windows）。

    以前是从 A 到 Z 逐个 os.path.isdir 摸一遍。光驱里没盘、网络映射盘断线时，
    光这一个 isdir 就要等十几秒甚至几十秒，二十几个盘符串起来就是几分钟——
    用户看到的现象是点了「解压」，状态一直「正在跑」，什么反应都没有。
    现在先用 GetDriveTypeW 问系统这个盘是什么类型：只认固定盘(3)和移动盘(2)，
    光驱(5)、网络盘(4)、RAM 盘(6)、未知(0/1) 一律不碰。查类型不读盘，不会卡。
    """
    if os.name != "nt":
        return []
    try:
        import ctypes
        _k32 = ctypes.windll.kernel32
        ok_types = (2, 3)          # DRIVE_REMOVABLE / DRIVE_FIXED
        out: list[str] = []
        for d in "ABCDEFGHIJKLMNOPQRSTUVWXYZ":
            root = d + ":\\"
            try:
                t = _k32.GetDriveTypeW(ctypes.c_wchar_p(root))
            except Exception:
                continue
            if t not in ok_types:
                continue
            try:
                if os.path.isdir(root):
                    out.append(root)
            except OSError:
                continue
        return out
    except Exception:
        pass
    # 拿不到系统接口时退回老办法，但只试常见几个字母，不再从 A 扫到 Z
    out = []
    for d in "CDEFGHIJKLMNOP":
        root = d + ":\\"
        try:
            if os.path.isdir(root):
                out.append(root)
        except OSError:
            continue
    return out


def _installed_dirs(*names: str) -> list[str]:
    """在任意盘的根目录、Program Files、用户目录下找同名文件夹。
    装在 D:\\Bandizip 这种非默认位置也能认出来。"""
    seen, out = set(), []
    roots = _drives() + [
        os.environ.get("ProgramFiles", ""),
        os.environ.get("ProgramFiles(x86)", ""),
        os.environ.get("LOCALAPPDATA", ""),
        os.environ.get("APPDATA", ""),
    ]
    for r in roots:
        if not r:
            continue
        for n in names:
            for cand in (Path(r) / n, Path(r) / "Program Files" / n,
                         Path(r) / "Program Files (x86)" / n):
                key = str(cand).lower()
                if key in seen:
                    continue
                seen.add(key)
                try:
                    if cand.is_dir():
                        out.append(str(cand))
                except OSError:
                    pass
    return out


def _reg_app_paths(*subkeys: str) -> list[str]:
    """从注册表读安装位置（含 32/64 位视图和卸载项里的 DisplayIcon）。"""
    if os.name != "nt":
        return []
    try:
        import winreg
    except Exception:
        return []
    out: list[str] = []
    views = [0]
    for attr in ("KEY_WOW64_64KEY", "KEY_WOW64_32KEY"):
        if hasattr(winreg, attr):
            views.append(getattr(winreg, attr))
    for hive in (winreg.HKEY_LOCAL_MACHINE, winreg.HKEY_CURRENT_USER):
        for sub in subkeys:
            for view in views:
                try:
                    with winreg.OpenKey(hive, sub, 0, winreg.KEY_READ | view) as k:
                        for val in ("InstallPath", "InstallLocation", "Path",
                                    "exe64", "exe32", "ExePath", "DisplayIcon"):
                            try:
                                v, _t = winreg.QueryValueEx(k, val)
                            except OSError:
                                continue
                            if isinstance(v, str) and v.strip():
                                out.append(v.strip().strip('"').split(",0")[0])
                except OSError:
                    continue
    return out


def _exe_from(paths, names: tuple[str, ...]) -> str:
    """给一堆目录 / exe 路径，挑出第一个真实存在的可执行文件。"""
    for p in paths:
        if not p:
            continue
        pp = Path(p)
        try:
            if pp.is_file() and pp.suffix.lower() == ".exe":
                return str(pp)
            if pp.is_dir():
                for n in names:
                    c = pp / n
                    if c.exists():
                        return str(c)
        except OSError:
            continue
    return ""


def _bundled(name: str) -> str | None:
    """程序自带的命令行解压工具（7zr.exe / UnRAR.exe），随包走，不要求系统装东西。"""
    for base in (_prog_dir(), _prog_dir() / "app", _prog_dir() / "1"):
        for sub in ("tool", "tools", ""):
            p = (base / sub / name) if sub else (base / name)
            try:
                if p.is_file():
                    return str(p)
            except Exception:
                pass
    return None


def find_7z() -> str | None:
    # Windows 用内嵌的 7zr.exe；Linux 用内嵌的 7zzs（全静态，能解 7z/rar/zip/xz/tar）
    for _n in ("7zr.exe", "7zzs", "7zz", "7zz.exe"):
        b = _bundled(_n)
        if b:
            # Linux 上从网络拷来的文件常丢可执行位，第一次用就补上，免得报权限错误
            try:
                if os.name != "nt" and not os.access(b, os.X_OK):
                    os.chmod(b, 0o755)
            except Exception:
                pass
            return b
    for name in ("7z", "7za", "7z.exe", "7zr", "7zr.exe"):
        p = shutil.which(name)
        if p:
            return p
    cand = [r"C:\Program Files\7-Zip\7z.exe", r"C:\Program Files (x86)\7-Zip\7z.exe",
            "/usr/bin/7z", "/opt/homebrew/bin/7z"]
    cand += [str(Path(d) / "7z.exe")
             for d in (_installed_dirs("7-Zip") + _reg_app_paths(r"SOFTWARE\7-Zip")) if d]
    for p in cand:
        if p and os.path.exists(p):
            return p
    for e in _assoc_exes():
        n = Path(e).name.lower()
        if n in ("7z.exe", "7zfm.exe"):
            sib = Path(e).parent / "7z.exe"
            if sib.is_file():
                return str(sib)
    return None


# 压缩软件：识别到哪个就用哪个，7-Zip / WinRAR / Bandizip 都算
_ARCH_EXT = {"7z": ".7z", "winrar": ".rar", "bandizip": ".zip", "unrar": ".rar"}
_ARCH_LABEL = {"7z": "7-Zip", "winrar": "WinRAR", "bandizip": "Bandizip", "unrar": "内置 UnRAR"}


_ARCH_CACHE: list[tuple[str, str]] | None = None
_ARCH_SCAN_TS = 0.0
# 探测结果只留这么久。用户在程序外面装了软件、勾了文件关联，
# 最迟两分钟后自己就更新了，不用惦记着去点按钮；急的话点「重新检测」立刻重扫。
PROBE_TTL = 600.0


def _assoc_exes() -> list[str]:
    """顺着「文件关联」把压缩软件的 exe 路径捞出来。

    这是最靠谱的一条路：不管装在 C 盘、D 盘还是便携版，只要双击 .7z
    能打开，注册表里就一定写着它的完整路径。用户刚在 Bandizip 里勾的
    那堆关联，正好把这条路铺好了。
    """
    if os.name != "nt":
        return []
    try:
        import winreg
    except Exception:
        return []
    out: list[str] = []
    keys = [r".zip", r".7z", r".rar", r".alz", r".egg", r".zipx", r".tar", r".gz"]
    hives = [(winreg.HKEY_CLASSES_ROOT, ""), (winreg.HKEY_CURRENT_USER, r"Software\Classes")]
    pat = re.compile(r'\s*(?:"([^"]+\.exe)"|(.+?\.exe))', re.I)
    for hive, prefix in hives:
        for ext in keys:
            sub = (prefix + "\\" + ext) if prefix else ext
            try:
                with winreg.OpenKey(hive, sub) as k:
                    prog, _t = winreg.QueryValueEx(k, "")
            except OSError:
                continue
            if not isinstance(prog, str) or not prog.strip():
                continue
            for tail in (r"\shell\open\command",):
                csub = ((prefix + "\\" + prog.strip() + tail) if prefix
                        else (prog.strip() + tail))
                try:
                    with winreg.OpenKey(hive, csub) as k:
                        cmd, _t = winreg.QueryValueEx(k, "")
                except OSError:
                    continue
                m = pat.match(str(cmd))
                if m:
                    exe = m.group(1) or m.group(2)
                    if exe and exe.lower() not in [x.lower() for x in out]:
                        out.append(exe)
    return out


def _sibling_cmd(exe: str, names: tuple[str, ...]) -> str:
    """给一个图形版 exe，在它同目录里找命令行版；找不到返回空串。"""
    try:
        d = Path(exe).parent
    except Exception:
        return ""
    for n in names:
        c = d / n
        try:
            if c.is_file():
                return str(c)
        except OSError:
            continue
    return ""


def find_archivers(fresh: bool = False) -> list[tuple[str, str]]:
    """返回可用的压缩软件 [(种类, 可执行文件)]，优先级 7-Zip > WinRAR > Bandizip。
    装在非 C 盘、改过目录、走过绿色版，都能靠盘符扫描 + 注册表认出来。
    扫一次要摸遍所有盘符，结果缓存起来，别每次解压都重扫。"""
    global _ARCH_CACHE, _ARCH_SCAN_TS
    if _ARCH_CACHE is not None and not fresh and (time.time() - _ARCH_SCAN_TS) < PROBE_TTL:
        return _ARCH_CACHE
    found: list[tuple[str, str]] = []
    seven = find_7z()
    if seven:
        found.append(("7z", seven))

    rar = _first_exe(("rar", "rar.exe", "WinRAR.exe"),
                     (r"C:\Program Files\WinRAR\Rar.exe",
                      r"C:\Program Files (x86)\WinRAR\Rar.exe",
                      r"C:\Program Files\WinRAR\WinRAR.exe"))
    if not rar:
        dirs = _installed_dirs("WinRAR") + _reg_app_paths(r"SOFTWARE\WinRAR")
        rar = _exe_from(dirs, ("Rar.exe", "WinRAR.exe", "rar.exe"))
    if rar:
        found.append(("winrar", rar))
    else:
        bun = _bundled("UnRAR.exe")
        if bun:
            found.append(("unrar", bun))

    # 只认命令行版 bz.exe / bc.exe：Bandizip.exe 是图形界面，调它只会弹窗。
    # 注意 Bandizip 的名气全在图形界面上，注册表里记的 DisplayIcon 也是 Bandizip.exe，
    # 拿到它别丢，改成同目录下的命令行版 —— 以前就是这里一丢，明明装了也认不到。
    bz = _first_exe(("bc", "bc.exe", "bz", "bz.exe"),
                    (r"C:\Program Files\Bandizip\bz.exe",
                     r"C:\Program Files (x86)\Bandizip\bz.exe",
                     r"C:\Program Files\Bandizip\bc.exe",
                     r"C:\Program Files (x86)\Bandizip\bc.exe"))
    if not bz:
        dirs = (_installed_dirs("Bandizip", "Bandizip 7", "Bandizip7")
                + _reg_app_paths(
                    r"SOFTWARE\Bandizip", r"SOFTWARE\WOW6432Node\Bandizip",
                    r"SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\Bandizip",
                    r"SOFTWARE\WOW6432Node\Microsoft\Windows\CurrentVersion\Uninstall\Bandizip"))
        bz = _exe_from(dirs, ("bz.exe", "bc.exe", "Bandizip.exe"))
    if bz and bz.lower().endswith("bandizip.exe"):
        # 只有界面版的路径，就往它旁边找命令行版
        bz = _sibling_cmd(bz, ("bz.exe", "bc.exe"))
    if not bz:
        for e in _assoc_exes():
            if "bandizip" in Path(e).name.lower():
                bz = _sibling_cmd(e, ("bz.exe", "bc.exe"))
                if bz:
                    break
    if not bz:
        for d in (Path(os.environ.get("LOCALAPPDATA", "")) / "Programs" / "Bandizip",
                  Path(os.environ.get("LOCALAPPDATA", "")) / "Bandizip"):
            bz = _exe_from([str(d)], ("bz.exe", "bc.exe", "Bandizip.exe"))
            if bz and bz.lower().endswith("bandizip.exe"):
                bz = _sibling_cmd(bz, ("bz.exe", "bc.exe"))
            if bz:
                break
    if bz:
        found.append(("bandizip", bz))
    _ARCH_CACHE = found
    _ARCH_SCAN_TS = time.time()
    return found


# ---------------------------------------------------------------- 插件扫描
# 目的只有一个：告诉用户，这台电脑上已经装了什么软件，能拿来给本工具提速或补格式。
# 用不上的（比如全文搜索那类）不往这里放。

def _bz_path() -> str:
    """Bandizip 的命令行版（bz.exe / bc.exe）。界面版 Bandizip.exe 调了只会弹窗。"""
    for k, exe in find_archivers():
        if k == "bandizip":
            return exe
    return ""


def _seven_path() -> str:
    for k, exe in find_archivers():
        if k == "7z":
            return exe
    return ""


def _rar_path() -> str:
    for k, exe in find_archivers():
        if k == "winrar":
            return exe
    return ""


# 只列「本工具真会去调、调了真能让功能变强」的引擎。
# 看得图、听得歌、修图修片的软件一律不列：本工具用不上它们，列出来只是噪声。
_ENGINE_SPECS = [
    {
        "key": "7zip", "name": "7-Zip", "probe": _seven_path,
        "tabs": "压缩解压", "tabs_en": "Archive",
        "gain": "多压出 7z / xz / tar 这些格式（内置只能出 zip），加密时连文件名一起锁；"
                "解压走它自己的多线程引擎，大包比内置快 2–4 倍，也能解开 zip 压不动的坏包。",
        "gain_en": "Packs 7z / xz / tar (the built-in engine only writes zip) and encrypts file names too; "
                   "extraction runs on its own multithreaded engine, 2–4x faster on large archives, "
                   "and it repairs zips the built-in one chokes on.",
    },
    {
        "key": "bandizip", "name": "Bandizip", "probe": _bz_path,
        "tabs": "压缩解压", "tabs_en": "Archive",
        "gain": "解开 rar / alz / egg 这些内置解不了的包；它的解压内核比内置 zip 快，大包明显。",
        "gain_en": "Opens rar / alz / egg that the built-in engine cannot read, with a faster "
                   "extraction core on large archives.",
    },
    {
        "key": "winrar", "name": "WinRAR", "probe": _rar_path,
        "tabs": "压缩解压", "tabs_en": "Archive",
        "gain": "打 rar、解 rar —— 这件事内置完全做不到，装了才有这个能力。",
        "gain_en": "Creates and extracts rar — something the built-in engine cannot do at all.",
    },
    {
        "key": "magick", "name": "ImageMagick", "probe": lambda: ext_state().get("magick", ""),
        "tabs": "图片处理", "tabs_en": "Images",
        "gain": "多认 PSD / TGA / DDS / ICO / EXR / HDR / PPM 这些内置打不开的图，也能转成它们；"
                "批量转图交给它的多线程引擎，几百张比内置快一截，还会按照片方向自动摆正。",
        "gain_en": "Reads and writes PSD / TGA / DDS / ICO / EXR / HDR / PPM the built-in engine cannot open; "
                   "batch conversion runs on its multithreaded engine, much faster over hundreds of images, "
                   "and it auto-rotates by photo orientation.",
    },
]
# 文档转 PDF 不列进来：它不是在"增强"本工具，本工具就是让这台机器上
# 已有的 WPS / Office / LibreOffice 去转，没装哪一个都转不了。这条写在功能页里说清。


_PLUGIN_CACHE: dict | None = None


def _win_app_list() -> list[dict]:
    """一次性把「装了什么」从注册表卸载项里捞出来。比逐个翻盘快得多。"""
    if os.name != "nt":
        return []
    try:
        import winreg
    except Exception:
        return []
    roots = [(winreg.HKEY_LOCAL_MACHINE, r"SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall"),
             (winreg.HKEY_LOCAL_MACHINE, r"SOFTWARE\WOW6432Node\Microsoft\Windows\CurrentVersion\Uninstall"),
             (winreg.HKEY_CURRENT_USER, r"SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall")]
    out: list[dict] = []
    for root, sub in roots:
        try:
            k = winreg.OpenKey(root, sub)
        except OSError:
            continue
        try:
            n = winreg.QueryInfoKey(k)[0]
        except OSError:
            continue
        for i in range(n):
            try:
                sk = winreg.OpenKey(k, winreg.EnumKey(k, i))
            except OSError:
                continue
            d = {}
            for field in ("DisplayName", "InstallLocation", "DisplayIcon"):
                try:
                    d[field] = str(winreg.QueryValueEx(sk, field)[0])
                except OSError:
                    pass
            try:
                sk.Close()
            except Exception:
                pass
            if d.get("DisplayName"):
                out.append(d)
    return out


def _plug_hit(aliases, exes, app_list) -> str:
    """认到了就返回一句「装在哪」，认不到返回空。"""
    for a in aliases:
        w = shutil.which(a)
        if w:
            return "已装"
    for d in app_list:
        nm = (d.get("DisplayName") or "").lower()
        for a in aliases:
            if a and a.lower() in nm:
                loc = d.get("InstallLocation") or ""
                if loc and os.path.isdir(loc):
                    for e in exes:
                        if (Path(loc) / e).exists():
                            return str(Path(loc) / e)
                    return loc
                return d.get("DisplayIcon") or "已安装"
    # 常见安装位置兜底（绿色版、没写注册表的）
    for base in (os.environ.get("ProgramFiles", ""), os.environ.get("ProgramFiles(x86)", ""),
                 os.environ.get("LOCALAPPDATA", "")):
        if not base:
            continue
        for sub in ("7-Zip", "WinRAR", "Bandizip", "ffmpeg", "FFmpeg", "VLC", "IrfanView",
                    "XnView", "XnViewMP", "FastStone Image Viewer", "Honeyview", "ACDSee",
                    "Paint.NET", "ImageMagick-7.1.1-Q16-HDRI", "Audacity", "foobar2000",
                    "GoldWave", "LibreOffice", "LibreOffice\\program", "Adobe"):
            for e in exes:
                try:
                    cand = Path(base) / sub / e
                    if cand.is_file():
                        return str(cand)
                except OSError:
                    pass
    return ""


def scan_plugins(fresh: bool = False) -> dict:
    """插件页要的数据：这台机器上有哪些引擎、本工具会拿它干什么。

    「已装」必须是真能用：探测到的就是后面真要调的那个 exe，
    不是从卸载列表里念个名字。
    """
    global _PLUGIN_CACHE
    if _PLUGIN_CACHE is not None and not fresh:
        return _plug_localize(_PLUGIN_CACHE)
    if fresh:
        find_archivers(fresh=True)
    items = []
    for sp in _ENGINE_SPECS:
        try:
            where = sp["probe"]() or ""
        except Exception:
            where = ""
        items.append({"key": sp["key"], "name": sp["name"], "on": bool(where),
                      "where": where,
                      "tabs_zh": sp["tabs"], "tabs_en": sp.get("tabs_en") or sp["tabs"],
                      "gain_zh": sp["gain"], "gain_en": sp.get("gain_en") or sp["gain"]})
    res = {"items": items, "os": "windows" if os.name == "nt" else "other"}
    _PLUGIN_CACHE = res
    return _plug_localize(res)


def _plug_localize(res: dict) -> dict:
    """缓存里存的是双语原文，这里才按当前语言挑一套——否则先看英文的人会把
    中文界面也带成英文。"""
    en = OUT_LANG == "en"
    return {"items": [{"key": i["key"], "name": i["name"], "on": i["on"], "where": i["where"],
                       "tabs": i["tabs_en"] if en else i["tabs_zh"],
                       "gain": i["gain_en"] if en else i["gain_zh"]} for i in res["items"]],
            "os": res["os"]}


def archiver_label() -> str:
    tools = find_archivers()
    return "、".join(_ARCH_LABEL[k] for k, _e in tools) if tools else "（无）"


def archiver_encrypt(inputs: list, target_dir: Path, base_name: str, password: str) -> Path:
    """用本机任意压缩软件生成带密码的加密包（有 7-Zip 时连文件名一起加密）。"""
    tools = find_archivers()
    if not tools:
        raise RuntimeError("没检测到压缩软件（7-Zip / WinRAR / Bandizip 装一个即可）")
    errs: list[str] = []
    for kind, exe in tools:
        out = unique_path(target_dir / (base_name + _ARCH_EXT[kind]))
        part = _atomic_target(out)
        srcs = [str(p) for p in inputs]
        if kind == "7z":
            cmd = [exe, "a", "-t7z", "-mhe=on", f"-p{password}", "-mx=5", str(part)] + srcs
        elif kind == "winrar":
            cmd = [exe, "a", "-r", "-y", f"-hp{password}", str(part)] + srcs
        else:
            cmd = [exe, "c", f"-p:{password}", "-y", str(part)] + srcs
        done, msg = _run_pack_tool(cmd)
        if done and part.exists() and part.stat().st_size > 0:
            _commit(part, out)
            note = "，文件名也加密" if kind != "bandizip" else ""
            ok(f"已生成 {out.name}（用 {_ARCH_LABEL[kind]} 加密{note}）")
            return out
        _abort(part)
        errs.append(f"{_ARCH_LABEL[kind]}: {(msg or '无输出').splitlines()[-1][:120]}")
    raise RuntimeError("压缩软件都没成功 —— " + " ｜ ".join(errs))


def archiver_extract(src: Path, out_dir: Path, password: str = "") -> str:
    """用任意压缩软件解压，返回实际用的软件名。"""
    tools = find_archivers()
    if not tools:
        raise RuntimeError("没检测到压缩软件（7-Zip / WinRAR / Bandizip 装一个即可）")
    out_dir.mkdir(parents=True, exist_ok=True)
    errs: list[str] = []
    for kind, exe in tools:
        if kind == "7z":
            cmd = [exe, "x"]
            # 空 -p 会被 7-Zip 当成「要密码，请从 stdin 读」，在无控制台环境里就是干等。
            # 只有真有密码时才传。
            if password:
                cmd.append(f"-p{password}")
            cmd += [f"-o{out_dir}", "-y", str(src)]
        elif kind == "unrar":
            cmd = [exe, "x", "-y"]
            if password:
                cmd.append(f"-p{password}")
            cmd += [str(src), str(out_dir) + os.sep]
        elif kind == "winrar":
            cmd = [exe, "x", "-y", f"-p{password}", str(src), str(out_dir) + os.sep]
        else:
            # Bandizip 的开关必须排在包名前面；夹在后面的 -o: 它不认，会卡住
            cmd = [exe, "x", f"-o:{out_dir}", "-y"]
            if password:
                cmd += [f"-p:{password}"]
            cmd.append(str(src))
        done, msg = _run_pack_tool(cmd)
        if done:
            return _ARCH_LABEL[kind]
        low = (msg or "").lower()
        # 引擎报的是密码问题（缺密码 / 密码错 / 加密包），交回前端弹框要密码，
        # 而不是笼统报一句“解压失败”。给过密码还失败就标 wrong，让前端提示重输。
        if any(h in low for h in ("password", "encrypted", "enter password", "密码", "加密")):
            raise NeedPassword([src.name], wrong=bool(password))
        errs.append(f"{_ARCH_LABEL[kind]}: {(msg or '无输出').splitlines()[-1][:120]}")
    raise RuntimeError("解压失败（多半是密码不对）—— " + " ｜ ".join(errs))


# 打包：zip 内置永远能；7z 要 7-Zip 或 Bandizip；rar 只有 WinRAR 能写。
# 认不到对应软件就不提供该格式 —— 界面上直接不给选，而不是点了才报错。
_PACK_LOCK = threading.Lock()


def reset_probes() -> None:
    """把「这台机器上有什么」的探测结果全清掉，下次用的时候重扫一遍。

    用户在程序外面改了东西（装软件、勾文件关联、补语言包），
    不用关掉重开，点一下「重新检测」就走这里。
    """
    global _ARCH_CACHE, _ARCH_SCAN_TS, _PLUGIN_CACHE, _WIN_OCR_OK, _WIN_OCR_DETAIL
    _ARCH_CACHE = None
    _ARCH_SCAN_TS = 0.0
    _PLUGIN_CACHE = None
    _WIN_OCR_OK = None
    _WIN_OCR_DETAIL = ""


def pack_capabilities() -> dict:
    """{'zip': '内置', '7z': '' | '7-Zip' | 'Bandizip', 'rar': '' | 'WinRAR'}"""
    caps = {"zip": "内置", "7z": "", "rar": ""}
    for kind, _exe in find_archivers():
        if kind == "7z":
            caps["7z"] = caps["7z"] or "7-Zip"
        elif kind == "bandizip":
            caps["7z"] = caps["7z"] or "Bandizip"
        elif kind == "winrar":
            caps["rar"] = caps["rar"] or "WinRAR"
        elif kind == "unrar":
            caps["rar"] = caps["rar"] or "内置"
    return caps


def _packer_for(fmt: str) -> tuple[str, str]:
    """挑能写出 fmt 的软件：7z 优先 7-Zip 再 Bandizip，rar 只认 WinRAR。"""
    want = ("7z", "bandizip") if fmt == "7z" else ("winrar",)
    tools = find_archivers()
    for k in want:
        for kind, exe in tools:
            if kind == k:
                return kind, exe
    return "", ""


def _run_pack_tool(argv: list[str], timeout: int = 1800) -> tuple[bool, str]:
    """压缩软件在无控制台环境里会等 stdin 卡住，统一断开；超时就连它一起收掉。"""
    _log_ext(argv)
    kw = {"stdin": subprocess.DEVNULL, "capture_output": True, "timeout": timeout}
    if os.name == "nt":
        kw["creationflags"] = 0x08000000          # CREATE_NO_WINDOW
    try:
        cp = subprocess.run(argv, **kw)
    except subprocess.TimeoutExpired:
        # 内嵌的 7zr.exe 名字不带 "7z.exe"，以前漏了它，超时后进程还赖着不走
        for name in ("bc.exe", "Bandizip.exe", "7z.exe", "7zG.exe", "7zr.exe",
                     "7zz.exe", "7zzs", "Rar.exe", "UnRAR.exe"):
            try:
                subprocess.run(["taskkill", "/F", "/IM", name],
                               capture_output=True, stdin=subprocess.DEVNULL,
                               timeout=10)
            except Exception:
                pass
        return False, f"超过 {timeout} 秒还没结束，已中止（包太大或压缩软件卡住了）"
    except Exception as exc:
        return False, f"{type(exc).__name__}: {exc}"
    raw = (cp.stdout or b"") + (cp.stderr or b"")
    return cp.returncode == 0, raw.decode("utf-8", "replace").strip()


def pack_archive(inputs: list, out: Path, fmt: str = "7z", password: str = "") -> Path:
    """用本机压缩软件打成 7z / rar（zip 不经过这里，走内置实现）。"""
    fmt = (fmt or "").lower().lstrip(".")
    if fmt not in ("7z", "rar"):
        raise ValueError("pack_archive 只负责 7z / rar")
    kind, exe = _packer_for(fmt)
    if not kind:
        need = "7-Zip 或 Bandizip" if fmt == "7z" else "WinRAR"
        raise RuntimeError(f"打 .{fmt} 需要 {need}，这台机器上没找到")
    out = out.with_suffix("." + fmt)
    with _PACK_LOCK:
        part = _atomic_target(out)
        srcs = [str(p) for p in inputs]
        if kind == "7z":
            cmd = [exe, "a", f"-t{fmt}", "-mx=5"]
            if password:
                cmd += [f"-p{password}", "-mhe=on"]
            cmd += [str(part)] + srcs
        elif kind == "winrar":
            cmd = [exe, "a", "-r", "-y"]
            if password:
                cmd += [f"-hp{password}"]
            cmd += [str(part)] + srcs
        else:
            # Bandizip 的格式开关是 -fmt:7z（不是 7-Zip 的 -t7z；-t 在 Bandizip 里是测试完整性）
            cmd = [exe, "c", f"-fmt:{fmt}", "-l:5", "-y"]
            if password:
                cmd += [f"-p:{password}"]
            cmd += [str(part)] + srcs
        done, msg = _run_pack_tool(cmd)
        if not done or not part.exists() or part.stat().st_size == 0:
            _abort(part)
            tail = msg.splitlines()[-1][:160] if msg else "没有任何输出"
            raise RuntimeError(f"{_ARCH_LABEL[kind]} 没能打出 .{fmt}（{tail}）")
        _commit(part, out)
    return out


# ============ 本机装了什么 ============
# 只用来在「设置 → 插件」里显示装没装。
_ANYTXT_CACHE: str | None = None


def find_anytxt(fresh: bool = False) -> str:
    """找 AnyTXT Searcher 的可执行文件（装在哪个盘、哪个目录都认）。"""
    global _ANYTXT_CACHE
    if _ANYTXT_CACHE is not None and not fresh:
        return _ANYTXT_CACHE
    p = _first_exe(("atgui", "atgui.exe"), ())
    if p:
        _ANYTXT_CACHE = p
        return p
    dirs = (_installed_dirs("Anytxt Searcher", "AnyTXT Searcher", "AnytxtSearcher", "Anytxt")
            + _reg_app_paths(r"SOFTWARE\Anytxt", r"SOFTWARE\WOW6432Node\Anytxt",
                             r"SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\Anytxt Searcher",
                             r"SOFTWARE\WOW6432Node\Microsoft\Windows\CurrentVersion\Uninstall\Anytxt Searcher"))
    hit = _exe_from(dirs, ("atgui.exe", "AnyTXT.exe", "Anytxt.exe"))
    if not hit:
        # 名字不固定的绿色版：在找到的目录里翻一遍 exe，认名字带 atgui / anytxt 的
        for d in dirs:
            try:
                for f in sorted(Path(d).glob("*.exe")):
                    low = f.name.lower()
                    if "atgui" in low or "anytxt" in low or "anytxt" in low:
                        hit = str(f)
                        break
            except OSError:
                continue
            if hit:
                break
    _ANYTXT_CACHE = hit
    return _ANYTXT_CACHE


def anytxt_search(q: str, drive: str = "", ext: str = "") -> bool:
    """调 AnyTXT 自己的界面去搜（全格式全文，索引过就是秒出）。"""
    exe = find_anytxt()
    if not exe:
        return False
    argv = [exe, "/s", q]
    if drive:
        argv += ["/d", drive.rstrip("\\/:").rstrip("\\/") + ":"]
    if ext:
        argv += ["/e", ext.lstrip(".")]
    subprocess.Popen(argv, close_fds=True)
    return True


def system_tar() -> str:
    """系统自带的 tar。

    Windows：Win10 1803 以后自带 tar.exe（其实是 bsdtar / libarchive），
    它能读 7z 和一部分 rar，不用装任何东西。
    Linux / macOS：系统一定有 tar。GNU tar 读不了 7z，但 tar.gz / tar.xz / tgz
    这些能直接解——麒麟上拖进来一个 .tar.gz，就不该报「装个压缩软件」。
    """
    if not IS_WIN:
        # 优先进口带 bsdtar（libarchive），它连 7z 都能读
        for name in ("bsdtar", "tar"):
            q = shutil.which(name)
            if q:
                return q
        return ""
    root = os.environ.get("SystemRoot") or r"C:\Windows"
    for p in (os.path.join(root, "System32", "tar.exe"),
              os.path.join(root, "Sysnative", "tar.exe")):
        if os.path.isfile(p):
            return p
    return ""


def tar_extract(src: Path, out_dir: Path) -> bool:
    """用系统自带 tar 试解一次；成功返回 True，失败不抛错，留给上层继续兜底。"""
    tar = system_tar()
    if not tar:
        return False
    try:
        out_dir.mkdir(parents=True, exist_ok=True)
        rc, _out, _err = _run_tool3([tar, "-xf", str(src), "-C", str(out_dir)], timeout=None)
        if rc != 0:
            return False
        # 一个文件都没解出来也算失败，免得多留一个空文件夹骗人
        return any(p.is_file() for p in out_dir.rglob("*"))
    except Exception:
        return False


def _zip_dir_into(zf, folder: Path, arc_prefix: str = "", show_progress: bool = False) -> None:
    items = [p for p in sorted(folder.rglob("*"), key=lambda p: str(p)) if p.is_file()]
    total = 0
    for p in items:
        try:
            total += p.stat().st_size
        except OSError:
            pass
    if show_progress:
        _progress_start("打包", folder.name, total)
    done = 0
    for item in items:
        arc = os.path.join(arc_prefix, str(item.relative_to(folder))).replace("\\", "/")
        try:
            size = item.stat().st_size
        except OSError:
            size = 0
        zf.write(item, arc)
        done += size
        if show_progress:
            _progress_step(done, total)
    if show_progress:
        _progress_end()


def _extract_zip_with_progress(zf, dest: Path) -> None:
    """按成员逐个解包，带进度（大文件夹解包时不会一片死寂）。"""
    members = [m for m in zf.infolist() if not m.is_dir()]
    total = sum(m.file_size for m in members)
    dest.mkdir(parents=True, exist_ok=True)
    _progress_start("解包", dest.name, total)
    done = 0
    for m in members:
        rel = zip_safe_name(m)
        if rel:
            target = dest / rel
            target.parent.mkdir(parents=True, exist_ok=True)
            with zf.open(m) as s, open(target, "wb") as d:
                shutil.copyfileobj(s, d, 1024 * 256)
        done += m.file_size
        _progress_step(done, total)
    _progress_end()


def _zip_all_files(inputs: list) -> list[tuple[Path, str]]:
    """把输入展开成 (源文件, 包内路径) 列表。"""
    rows: list[tuple[Path, str]] = []
    for item in inputs:
        if item.is_dir():
            for p in sorted(item.rglob("*")):
                if p.is_file():
                    rows.append((p, os.path.join(item.name, str(p.relative_to(item))).replace("\\", "/")))
        else:
            rows.append((item, item.name))
    return rows


def _zip_stream(zf, src: Path, arc: str, on_bytes=None) -> None:
    """分块写进压缩包，写完一块就回报字节数（大文件也能看到进度）。"""
    with open(src, "rb") as fin, zf.open(arc, "w", force_zip64=True) as fout:
        while True:
            buf = fin.read(1024 * 1024)
            if not buf:
                break
            fout.write(buf)
            if on_bytes:
                on_bytes(len(buf))


# --------------- 纯 Python AES-256 ZIP（WinZip AE-2 标准） ----------------
# 算法照 7-Zip / WinZip 的做法：PBKDF2-HMAC-SHA1(1000 轮) 派生密钥，AES-256-CTR 加密数据，
# HMAC-SHA1 校验 10 字节。生成的 .zip 用 7-Zip / WinRAR / Bandizip 都能直接输入密码打开。
_ZIPAES_EXTRA = 0x9901
_ZIPAES_SALT = {1: 8, 2: 12, 3: 16}
_ZIPAES_KEYLEN = {1: 16, 2: 24, 3: 32}


def _zipaes_derive(password: str, salt: bytes, strength: int = 3) -> tuple[bytes, bytes, bytes]:
    keylen = _ZIPAES_KEYLEN[strength]
    dk = hashlib.pbkdf2_hmac("sha1", password.encode("utf-8"), salt, 1000, dklen=2 * keylen + 2)
    return dk[:keylen], dk[keylen:2 * keylen], dk[2 * keylen:]


# --- AES 的"快车道"：借系统自带的加密引擎（Linux 的 openssl / Windows 的 .NET）---
# 纯 Python 逐块加密约 0.3 MB/s；换成系统的 AES 之后是几十 MB/s，且什么都 不用装。
# 生成结果会和纯 Python 的首块比对，不一致就自动退回慢速实现 —— 只快，不会算错。
_PS_AES_ECB = """param([string]$KeyHex, [string]$InPath, [string]$OutPath)
$ErrorActionPreference = 'Stop'
$key = New-Object 'byte[]' ($KeyHex.Length / 2)
for ($i = 0; $i -lt $key.Length; $i++) { $key[$i] = [Convert]::ToByte($KeyHex.Substring($i * 2, 2), 16) }
$aes = [System.Security.Cryptography.Aes]::Create()
$aes.Mode = [System.Security.Cryptography.CipherMode]::ECB
$aes.Padding = [System.Security.Cryptography.PaddingMode]::None
$aes.Key = $key
$data = [System.IO.File]::ReadAllBytes($InPath)
$enc = $aes.CreateEncryptor()
$out = $enc.TransformFinalBlock($data, 0, $data.Length)
[System.IO.File]::WriteAllBytes($OutPath, $out)
"""


def _aes_ecb_bulk(key: bytes, data: bytes) -> bytes:
    """一次性把 data（必须是 16 的倍数）按 AES-ECB 无填充加密。拿不到系统引擎就抛异常。"""
    if not data or len(data) % 16:
        raise ValueError("bulk ecb 需要 16 字节对齐的数据")
    eng = _evp()                      # 首选：进程内 libcrypto，几百 MB/s
    if eng is not None:
        try:
            return eng.ecb(key, data)
        except Exception as exc:
            globals()["_LAST_ECB_ERR"] = f"libcrypto：{str(exc)[:70]}"
    if IS_WIN:                        # 其次：进程内 BCrypt（AES-NI 硬件加速）
        try:
            eng = _BCryptECB(key)
            try:
                return eng.encrypt_blocks(data)
            finally:
                eng.close()
        except Exception as exc:
            globals()["_LAST_ECB_ERR"] = f"BCrypt：{str(exc)[:70]}"
    with tempfile.TemporaryDirectory() as td:
        src = Path(td) / "in.bin"
        dst = Path(td) / "out.bin"
        src.write_bytes(data)
        if IS_WIN:
            ps = Path(td) / "aes.ps1"
            ps.write_text(_PS_AES_ECB, encoding="utf-8-sig")
            cmd = ["powershell", "-NoProfile", "-ExecutionPolicy", "Bypass", "-File", str(ps),
                   "-KeyHex", key.hex(), "-InPath", str(src), "-OutPath", str(dst)]
            good, msg = _run_tool(cmd, timeout=1800)
        else:
            openssl = find_openssl()
            if not openssl:
                raise RuntimeError("没有 openssl")
            cmd = [openssl, "enc", "-aes-256-ecb", "-nopad", "-K", key.hex(),
                   "-in", str(src), "-out", str(dst)]
            good, msg = _run_tool(cmd, timeout=1800)
        if not good or not dst.exists() or dst.stat().st_size != len(data):
            reason = (msg or "系统 AES 不可用").splitlines()[-1][:110]
            globals()["_LAST_ECB_ERR"] = f"{'PowerShell' if IS_WIN else 'openssl'}：{reason}"
            raise RuntimeError(reason)
        return dst.read_bytes()


def _xor_chunked(a: bytes, b: bytes) -> bytes:
    """按大整数做 XOR，纯 C 速度（比逐字节循环快两个数量级）。"""
    step = 4 << 20
    out = bytearray()
    for i in range(0, len(a), step):
        x = a[i:i + step]
        y = b[i:i + step]
        out += (int.from_bytes(x, "big") ^ int.from_bytes(y, "big")).to_bytes(len(x), "big")
    return bytes(out)


class _ZipAesCtrFast:
    """和 _ZipAesCtr 完全等价，只是把 AES 块交给系统引擎批量算。"""

    def __init__(self, key: bytes):
        self.key = key
        self.aes = AES(key)

    def xor(self, data: bytes) -> bytes:
        n = len(data)
        if n < 64 * 1024:
            return _ZipAesCtr(self.key).xor(data)          # 小块不值得起进程
        blocks = (n + 15) // 16
        pack = struct.Struct("<QQ")
        counters = pack.pack(1, 0) + b"".join(pack.pack(i, 0) for i in range(2, blocks + 1))
        try:
            ks = _aes_ecb_bulk(self.key, counters)
        except Exception:
            return _ZipAesCtr(self.key).xor(data)
        # 自检：批量结果的第一块必须和单块实现一模一样，否则宁可用慢的
        if ks[:16] != self.aes.encrypt_block(counters[:16]):
            return _ZipAesCtr(self.key).xor(data)
        return _xor_chunked(data, ks[:n])


class _ZipAesCtr:
    """WinZip AES 的 CTR：16 字节计数器、小端、从 1 开始。"""

    __slots__ = ("aes", "n", "_ks")

    def __init__(self, key: bytes):
        self.aes = AES(key)
        self.n = 1
        self._ks = b""

    def xor(self, data: bytes) -> bytes:
        out = bytearray()
        pos = 0
        n = len(data)
        while pos < n:
            if not self._ks:
                self._ks = self.aes.encrypt_block(self.n.to_bytes(16, "little"))
                self.n += 1
            take = min(len(self._ks), n - pos)
            out += _xor_bytes(data[pos:pos + take], self._ks[:take])
            self._ks = self._ks[take:]
            pos += take
        return bytes(out)


def zipaes_write(rows: list, out_zip: Path, password, tick=None, compress: bool = True) -> Path:
    """rows=[(源文件, 压缩包内名字)]。

    password 为空 → 只压缩，不加密（谁都能打开）
    compress=False → 只加密不压缩（打包但不缩小体积，速度快）
    """
    if out_zip.exists():
        out_zip = unique_path(out_zip)
    part = _atomic_target(out_zip)
    if not password:
        # 只要压缩：普通 ZIP，别的电脑解压不需要密码
        with zipfile.ZipFile(part, "w",
                             zipfile.ZIP_DEFLATED if compress else zipfile.ZIP_STORED) as zf:
            for src, arc in rows:
                zf.write(src, arc.replace(os.sep, "/"))
                if tick:
                    with contextlib.suppress(OSError):
                        tick(src.stat().st_size)
        _commit(part, out_zip)
        return out_zip
    body = bytearray()
    central = bytearray()
    for src, arc in rows:
        data = src.read_bytes()
        if compress:
            co = zlib.compressobj(9, zlib.DEFLATED, -15)
            comp = co.compress(data) + co.flush()
            method = 8
            if len(comp) >= len(data):
                method, comp = 0, data
        else:
            method, comp = 0, data
        salt = os.urandom(16)
        enc_key, auth_key, verify = _zipaes_derive(password, salt, 3)
        ct = _ZipAesCtrFast(enc_key).xor(comp)
        mac = hmac.new(auth_key, ct, hashlib.sha1).digest()[:10]
        payload = salt + verify + ct + mac
        name_b = arc.replace(os.sep, "/").encode("utf-8")
        extra = struct.pack("<HHH2sBH", _ZIPAES_EXTRA, 7, 2, b"AE", 3, method)
        flag = 0x0001 | 0x0800
        size = len(payload)
        plain_size = len(data)
        offset = len(body)
        body += struct.pack("<IHHHHHIIIHH", 0x04034B50, 51, flag, 99, 0, 0x21,
                            0, size, plain_size, len(name_b), len(extra))
        body += name_b + extra + payload
        central += struct.pack("<IHHHHHHIIIHHHHHII", 0x02014B50, 51, 51, flag, 99, 0, 0x21,
                               0, size, plain_size, len(name_b), len(extra), 0, 0, 0,
                               0o100644 << 16, offset)
        central += name_b + extra
        if tick:
            tick(len(data))
    cd_off = len(body)
    eocd = struct.pack("<IHHHHIIH", 0x06054B50, 0, 0, len(rows), len(rows),
                       len(central), cd_off, 0)
    part.write_bytes(bytes(body) + bytes(central) + eocd)
    _commit(part, out_zip)
    return out_zip


class _ZipAesStream:
    """可持续的 AES-CTR 流：分块加密时计数器不断，等价于一次性加密整段。"""

    def __init__(self, key: bytes):
        self.key = key
        self.aes = AES(key)
        self.ctr = 1
        self.pack = struct.Struct("<QQ")

    def xor(self, data: bytes) -> bytes:
        n = len(data)
        if not n:
            return b""
        blocks = (n + 15) // 16
        counters = b"".join(self.pack.pack(i, 0) for i in range(self.ctr, self.ctr + blocks))
        try:
            ks = _aes_ecb_bulk(self.key, counters)
            if ks[:16] != self.aes.encrypt_block(counters[:16]):
                raise RuntimeError
        except Exception:
            ks = b"".join(self.aes.encrypt_block(self.pack.pack(i, 0))
                          for i in range(self.ctr, self.ctr + blocks))
        self.ctr += blocks
        return _xor_chunked(data, ks[:n])


def zipaes_write_stream(rows: list, out_zip: Path, password: str,
                        compress: bool = True, tick=None) -> Path:
    """流式 AES-256 ZIP：几 GB 也不吃内存；Bandizip / 7-Zip / WinRAR 输密码就能开。"""
    if out_zip.exists():
        out_zip = unique_path(out_zip)
    part = _atomic_target(out_zip)
    central = bytearray()
    flag = 0x0001 | 0x0800
    with open(part, "wb") as fh:
        for src, arc in rows:
            name_b = str(arc).replace(os.sep, "/").encode("utf-8")
            try:
                raw_size = src.stat().st_size
            except OSError:
                raw_size = 0
            deflate = bool(compress and password and raw_size <= (8 << 20) and raw_size > 4096)
            method = 8 if deflate else 0
            extra = struct.pack("<HHH2sBH", _ZIPAES_EXTRA, 7, 2, b"AE", 3, method)
            offset = fh.tell()
            fh.write(struct.pack("<IHHHHHIIIHH", 0x04034B50, 51, flag, 99, 0, 0x21,
                                 0, 0, raw_size, len(name_b), len(extra)))
            fh.write(name_b)
            fh.write(extra)
            salt = os.urandom(16)
            enc_key, auth_key, verify = _zipaes_derive(password, salt, 3)
            fh.write(salt)
            fh.write(verify)
            csr = _ZipAesStream(enc_key)
            mac = hmac.new(auth_key, digestmod=hashlib.sha1)
            co = zlib.compressobj(6, zlib.DEFLATED, -15) if deflate else None
            total = 0
            packed = 0
            pend = bytearray()

            def _emit(data: bytes, final: bool = False) -> None:
                """CTR 计数按 16 字节走，中间必须先凑满整块再加密。"""
                nonlocal packed
                pend.extend(data)
                if final:
                    n = len(pend)
                else:
                    n = len(pend) // 4096 * 4096
                if n <= 0:
                    return
                ct = csr.xor(bytes(pend[:n]))
                del pend[:n]
                mac.update(ct)
                fh.write(ct)
                packed += len(ct)

            with open(src, "rb") as sf:
                while True:
                    buf = sf.read(1 << 20)
                    if not buf:
                        break
                    total += len(buf)
                    _emit(co.compress(buf) if co is not None else buf)
            if co is not None:
                _emit(co.flush())
            _emit(b"", final=True)
            fh.write(mac.digest()[:10])
            csize = packed + 28
            end = fh.tell()
            fh.seek(offset + 14)
            fh.write(struct.pack("<III", 0, csize, total))
            fh.seek(end)
            central += struct.pack("<IHHHHHHIIIHHHHHII", 0x02014B50, 51, 51, flag, 99, 0, 0x21,
                                   0, csize, total, len(name_b), len(extra),
                                   0, 0, 0, 0o100644 << 16, offset)
            central += name_b + extra
            if tick:
                tick(total)
        cd_off = fh.tell()
        fh.write(central)
        fh.write(struct.pack("<IHHHHIIH", 0x06054B50, 0, 0, len(rows), len(rows),
                             len(central), cd_off, 0))
    _commit(part, out_zip)
    return out_zip


def _zipaes_parse_extra(extra: bytes):
    i = 0
    while i + 4 <= len(extra):
        hid, size = struct.unpack("<HH", extra[i:i + 4])
        data = extra[i + 4:i + 4 + size]
        if hid == _ZIPAES_EXTRA and len(data) >= 7:
            _ver, _vendor, strength, method = struct.unpack("<H2sBH", data[:7])
            return strength, method
        i += 4 + size
    return None


def zipaes_has_aes(src: Path) -> bool:
    try:
        with zipfile.ZipFile(src) as zf:
            return any(i.compress_type == 99 for i in zf.infolist())
    except Exception:
        return False


def zip_safe_name(info: zipfile.ZipInfo) -> str:
    """还原 zip 条目里的真实文件名，并防止解到目录外面去。

    Windows 右键「压缩到 zip」用的是 GBK 文件名，还不设 UTF-8 标记位，
    Python 会一律按 cp437 解，结果中文名全变乱码——国内解压最常见的坑。
    这里把原始字节拿回来，按 GBK → UTF-8 → Big5 的顺序再试一遍。
    """
    name = info.filename
    if not (info.flag_bits & 0x800):          # 没有 UTF-8 标记，说明是本地代码页
        try:
            raw = name.encode("cp437")
        except UnicodeEncodeError:
            raw = b""
        if raw:
            for enc in ("gbk", "utf-8", "big5", "shift_jis"):
                try:
                    fixed = raw.decode(enc)
                    if fixed:
                        name = fixed
                        break
                except UnicodeDecodeError:
                    continue

    # 去掉盘符、开头的斜杠，以及任何 .. 片段，免得被写到目标目录外面
    name = name.replace("\\", "/")
    parts = [p for p in name.split("/") if p not in ("", ".", "..")]
    if len(parts) > 0 and ":" in parts[0]:
        parts = parts[1:]
    return "/".join(parts)


def _zip_read_member(zf: zipfile.ZipFile, src: Path, info: zipfile.ZipInfo,
                     password: str) -> bytes:
    """读取 zip 内单个成员的明文，兼容 AES-256 与传统 ZipCrypto。

    缺密码 / 密码错统一抛 ValueError（保留引擎原始措辞），上层用
    _is_password_error_text 判定后转成 NeedPassword，避免把英文报错直接甩给用户。
    """
    if info.compress_type == 99:
        with open(src, "rb") as fh:
            fh.seek(info.header_offset)
            lh = fh.read(30)
            if len(lh) < 30:
                raise ValueError("压缩包损坏")
            nlen, elen = struct.unpack("<HH", lh[26:30])
            fh.seek(info.header_offset + 30 + nlen + elen)
            payload = fh.read(info.compress_size)
        parsed = _zipaes_parse_extra(info.extra)
        if not parsed:
            raise ValueError("这个加密包不是标准的 AES 格式")
        strength, method = parsed
        slen = _ZIPAES_SALT[strength]
        salt = payload[:slen]
        verify = payload[slen:slen + 2]
        mac = payload[-10:]
        ct = payload[slen + 2:-10]
        enc_key, auth_key, ver = _zipaes_derive(password or "", salt, strength)
        if ver != verify:
            raise ValueError("密码不对")
        if hmac.new(auth_key, ct, hashlib.sha1).digest()[:10] != mac:
            raise ValueError("密码不对，或文件被改过")
        plain = _ZipAesCtrFast(enc_key).xor(ct)
        if method == 8:
            plain = zlib.decompress(plain, -15)
        return plain
    try:
        # 传统 ZipCrypto 或未加密条目交给标准库；密码必须显式传入，
        # 否则加密条目会直接抛 “password required”，哪怕密码是对的。
        return zf.read(info, pwd=password.encode("utf-8") if password else None)
    except RuntimeError as exc:
        # 无密码：password required for extraction；密码错：Bad password
        raise ValueError(str(exc)) from exc


def zipaes_extract(src: Path, out_dir: Path, password: str) -> int:
    """解开 AES ZIP（也顺手支持普通 zip 条目）。返回解出的文件数。

    关键：目录一律在“第一个文件成功读出（密码正确）”之后才创建。
    密码错时 _zip_read_member 先抛异常，输出目录根本不会出现，
    也就不会有“空文件夹闪一下 / 重试生成 (1)”的问题。
    """
    count = 0
    made = False
    empty_dirs: list[Path] = []
    with zipfile.ZipFile(src) as zf:
        for info in zf.infolist():
            rel = zip_safe_name(info)
            if not rel:
                continue
            target = out_dir / rel
            if info.is_dir():
                # 先记着，等所有文件密码都通过后再补建纯空目录。
                empty_dirs.append(target)
                continue
            data = _zip_read_member(zf, src, info, password)
            if not made:
                out_dir.mkdir(parents=True, exist_ok=True)
                made = True
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes(data)
            count += 1
        # 能走到这里说明密码全部正确；补建包里的空文件夹条目。
        if empty_dirs:
            out_dir.mkdir(parents=True, exist_ok=True)
            for d in empty_dirs:
                try:
                    d.mkdir(parents=True, exist_ok=True)
                except OSError:
                    pass
    return count


def _zip_plain_stream(rows: list, out_zip: Path, compress: bool = True, tick=None) -> Path:
    """不设密码的普通 zip（谁都能打开），流式写，几 GB 也不吃内存。"""
    if out_zip.exists():
        out_zip = unique_path(out_zip)
    part = _atomic_target(out_zip)
    mode = zipfile.ZIP_DEFLATED if compress else zipfile.ZIP_STORED
    try:
        with zipfile.ZipFile(part, "w", mode, allowZip64=True) as zf:
            for src, arc in rows:
                zf.write(src, arcname=str(arc).replace(os.sep, "/"))
                if tick:
                    try:
                        tick(src.stat().st_size)
                    except OSError:
                        pass
        _commit(part, out_zip)
    except BaseException:
        _abort(part)
        raise
    return out_zip


def zip_encrypt(inputs: list, out_zip: Path, password, compress: bool = True) -> Path:
    rows = _zip_all_files(inputs)
    total = 0
    for src, _arc in rows:
        try:
            total += src.stat().st_size
        except OSError:
            pass
    label = inputs[0].name if len(inputs) == 1 else f"{len(inputs)} 项"
    if not password:
        _progress_start("压缩", label, total)
        done = 0

        def _tick_plain(n: int) -> None:
            nonlocal done
            done += n
            _progress_step(done, total)

        try:
            out = _zip_plain_stream(rows, out_zip, compress=compress, tick=_tick_plain)
        finally:
            _progress_end()
        return out
    _progress_start("压缩加密", label, total)
    done = 0

    def _tick(n: int) -> None:
        nonlocal done
        done += n
        _progress_step(done, total)

    try:
        out = zipaes_write_stream(rows, out_zip, password, compress=compress, tick=_tick)
    except BaseException:
        _progress_end()
        raise
    _progress_end()
    if not password:
        ok(f"已压缩（没设密码，谁都能打开）：{out.name}")
    elif compress:
        ok(f"已压缩 + 加密（AES-256；Bandizip / 7-Zip / WinRAR 输密码都能打开）：{out.name}")
    else:
        ok(f"已加密（没压缩，体积不变、速度快）：{out.name}")
    return out


def _arc_stem(name: str) -> str:
    """压缩包的"名字"，双后缀要一起去掉。
    t.tar.gz 的 stem 是 t.tar，解出来会得到一个叫 t.tar 的文件夹，
    看着像没解开。这里把 .tar.gz / .tar.xz / .tar.bz2 / .tgz 之类一起剥掉。"""
    low = name.lower()
    for ext in (".tar.gz", ".tar.xz", ".tar.bz2", ".tar.zst", ".tgz", ".tbz2", ".txz"):
        if low.endswith(ext):
            return name[:-len(ext)]
    return Path(name).stem or "解压"


def _extract_dir_for(pkg: Path, target: Path) -> Path:
    """解压落到哪个文件夹。

    规则：包里本来就有一个顶层文件夹，就解到父目录，让那个文件夹自然形成；
    包根目录下直接摊着文件（最常见的「右键压缩」），就单独建一个同名文件夹，
    免得几十个文件哗啦全倒在桌面上。撞名一律换新名字，绝不覆盖别人的文件。
    """
    try:
        with zipfile.ZipFile(pkg) as zf:
            infos = [i for i in zf.infolist() if zip_safe_name(i)]
    except Exception:
        infos = []

    sub = Path(unique_path(target / _arc_stem(pkg.name)))
    if not infos:
        return sub                       # 7z / rar：版面未知，一律单独开文件夹

    # 整包就一个文件：直接放到旁边，不用再套一层同名文件夹
    only = [i for i in infos if not i.is_dir()]
    if len(only) == 1 and not only[0].is_dir():
        rel = zip_safe_name(only[0])
        if rel and "/" not in rel and not (target / rel).exists():
            return target

    tops = {zip_safe_name(i).split("/")[0] for i in infos}
    if any("/" not in zip_safe_name(i) and not i.is_dir() for i in infos):
        return sub                       # 包根目录下直接有文件，别散落
    if any((target / t).exists() for t in tops):
        return sub                       # 顶层文件夹和现有的撞了
    return target


def _settle_single_top(stage: Path, parent: Path) -> Path | None:
    """外部引擎（7z/rar/Bandizip）解到系统 TEMP 后，若根下只有一个条目，
    就把它直接挪到压缩包所在目录 parent，避免“一个文件也套一层同名文件夹”
    以及“包名/包名”双层目录：
      - 唯一散文件：平铺到 parent；
      - 唯一文件夹：保留包内自带的顶层目录名（不再额外套压缩包同名目录）。
    根下有多个条目时返回 None，由调用方把整个 stage 提交为“包同名文件夹”。
    """
    try:
        entries = list(stage.iterdir())
    except OSError:
        return None
    if len(entries) != 1:
        return None
    only = entries[0]
    dst = unique_path(parent / only.name)
    try:
        shutil.move(str(only), str(dst))
    except OSError:
        return None
    # 唯一条目已移走，清掉 TEMP 里的空壳（顺带处理可能的隐藏占位文件）。
    shutil.rmtree(stage, ignore_errors=True)
    return dst


def zip_decrypt(src: Path, out_dir: Path, password: str) -> None:
    members = 0
    try:
        with zipfile.ZipFile(src) as zf:
            members = sum(1 for i in zf.infolist() if not i.is_dir())
    except Exception:
        pass
    _progress_start("解密解压", src.name, 0)
    zipaes_extract(src, out_dir, password)
    _progress_end()
    if not members:
        raise ValueError("压缩包里没有文件")


def seven_encrypt(inputs: list, out_7z: Path, password: str, seven: str) -> Path:
    if out_7z.exists():
        out_7z = unique_path(out_7z)
    part = _atomic_target(out_7z)
    cmd = [seven, "a", "-t7z", "-mhe=on", f"-p{password}", "-mx=5", str(part)] + [str(p) for p in inputs]
    _log_ext(cmd)
    import subprocess

    try:
        proc = subprocess.run(cmd, capture_output=True, text=True)
        if proc.returncode != 0:
            raise RuntimeError(f"7-Zip 失败：{proc.stderr.strip() or proc.stdout.strip()}")
        if not part.exists() or part.stat().st_size == 0:
            raise RuntimeError("7-Zip 没有生成文件")
        _commit(part, out_7z)
    except BaseException:
        _abort(part)
        raise
    ok(f"已生成 7z 加密包（含文件名加密）：{out_7z.name}")
    return out_7z


def seven_decrypt(src: Path, out_dir: Path, password: str, seven: str) -> None:
    import subprocess

    out_dir.mkdir(parents=True, exist_ok=True)
    cmd = [seven, "x", f"-p{password}", f"-o{out_dir}", "-y", str(src)]
    proc = subprocess.run(cmd, capture_output=True, text=True)
    if proc.returncode != 0:
        raise RuntimeError(f"7-Zip 解压失败（多半是密码不对）：{proc.stderr.strip() or proc.stdout.strip()}")


def _read_password(prompt: str) -> str:
    """读密码：Windows 逐字符读并回显 *（getpass 在部分控制台读不到键、也不回显）。"""
    if os.name == "nt":
        try:
            import msvcrt
        except Exception:
            msvcrt = None
        if msvcrt is not None:
            try:
                sys.stdout.write(prompt)
                sys.stdout.flush()
                buf: list[str] = []
                while True:
                    ch = msvcrt.getwch()
                    if ch in ("\r", "\n"):
                        sys.stdout.write("\n")
                        sys.stdout.flush()
                        return "".join(buf)
                    if ch == "\x03":
                        raise KeyboardInterrupt
                    if ch in ("\x08", "\x7f"):
                        if buf:
                            buf.pop()
                            sys.stdout.write("\b \b")
                            sys.stdout.flush()
                        continue
                    if ch in ("\x00", "\xe0"):   # 方向键等功能键，吞掉后续字节
                        msvcrt.getwch()
                        continue
                    buf.append(ch)
                    sys.stdout.write("*")
                    sys.stdout.flush()
            except KeyboardInterrupt:
                raise
            except Exception:
                pass  # 逐字符读取失败，往下走通用方案
    import getpass

    try:
        return getpass.getpass(prompt)
    except Exception:
        return input(prompt)


def _ask_password(args, verb: str = "设置", confirm: bool = True) -> str:
    """加密要输两次（怕打错，密码丢了就解不开）；解密只输一次。

    取密码顺序：--password 参数 → FILETOOL_PASSWORD 环境变量 → 交互输入。
    环境变量这条是给脚本化用的：--password 的明文会留在进程参数里，
    本机随便用 ps / 任务管理器就能看到，也容易进命令行历史。
    """
    if getattr(args, "password", None):
        return args.password
    if os.environ.get("FILETOOL_PASSWORD"):
        return os.environ["FILETOOL_PASSWORD"]

    while True:
        print(" （输入时显示 * 号，看不到原文是正常的；按回车确认）")
        pw = _read_password(f"{verb}密码：")
        if not pw:
            print(" 密码不能为空，请重新输入。")
            continue
        if confirm:
            pw2 = _read_password("再输入一次（确认）：")
            if pw != pw2:
                print(" 两次输入不一致，请重新输入。")
                continue
        return pw


def _pick_backend(requested: str) -> str:
    """auto/ask 只用不依赖外部软件的后端；要用 7-Zip 必须用户自己明确指定。"""
    if requested in ("auto", "ask"):
        return "zip"          # 自带实现，任何机器都能出标准加密 ZIP
    return requested


# ============ Office 文档打开密码（OOXML Agile Encryption） ============
# 给 .docx/.xlsx/.pptx 原地加"打开密码"：文件名字、位置、后缀都不变，
# 双击时 Word/WPS 会自己弹出密码框，输对了正常打开。
# 纯标准库实现，兼容 Microsoft Word 2010+ / WPS。

_DOC_BLK_VI = bytes([0xFE, 0xA7, 0xD2, 0x76, 0x3B, 0x4B, 0x9E, 0x79])
_DOC_BLK_VH = bytes([0xD7, 0xAA, 0x0F, 0x6D, 0x30, 0x61, 0x34, 0x4E])
_DOC_BLK_KV = bytes([0x14, 0x6E, 0x0B, 0xE7, 0xAB, 0xAC, 0xD0, 0xD6])
_DOC_BLK_I1 = bytes([0x5F, 0xB2, 0xAD, 0x01, 0x0C, 0xB9, 0xE1, 0xF6])
_DOC_BLK_I2 = bytes([0xA0, 0x67, 0x7F, 0x02, 0xB2, 0x2C, 0x84, 0x33])
_DOC_SPIN = 100000
_MUL9 = [_gmul(i, 9) for i in range(256)]
_MUL11 = [_gmul(i, 11) for i in range(256)]
_MUL13 = [_gmul(i, 13) for i in range(256)]
_MUL14 = [_gmul(i, 14) for i in range(256)]


def _doc_aes_decrypt_block(aes, block: bytes) -> bytes:
    s = [a ^ b for a, b in zip(block, [x for w in aes.w[-4:] for x in w])]
    for rnd in range(aes.Nr - 1, 0, -1):
        out = [0] * 16
        for row in range(4):
            for col in range(4):
                out[col * 4 + row] = s[((col - row) % 4) * 4 + row]
        s = out
        s = [INV_SBOX[b] for b in s]
        base = rnd * 4
        s = [s[i] ^ aes.w[base + i // 4][i % 4] for i in range(16)]
        out = [0] * 16
        for c in range(4):
            a0, a1, a2, a3 = s[c * 4], s[c * 4 + 1], s[c * 4 + 2], s[c * 4 + 3]
            out[c * 4] = _MUL14[a0] ^ _MUL11[a1] ^ _MUL13[a2] ^ _MUL9[a3]
            out[c * 4 + 1] = _MUL9[a0] ^ _MUL14[a1] ^ _MUL11[a2] ^ _MUL13[a3]
            out[c * 4 + 2] = _MUL13[a0] ^ _MUL9[a1] ^ _MUL14[a2] ^ _MUL11[a3]
            out[c * 4 + 3] = _MUL11[a0] ^ _MUL13[a1] ^ _MUL9[a2] ^ _MUL14[a3]
        s = out
    out = [0] * 16
    for row in range(4):
        for col in range(4):
            out[col * 4 + row] = s[((col - row) % 4) * 4 + row]
    s = out
    s = [INV_SBOX[b] for b in s]
    s = [s[i] ^ aes.w[i // 4][i % 4] for i in range(16)]
    return bytes(s)


def _is_tty() -> bool:
    try:
        return bool(sys.stdout.isatty())
    except Exception:
        return False


def _pct_line(label: str, frac: float, extra: str = "") -> None:
    """一行原地刷新的百分比（不进终端就什么都不打，避免日志被刷屏）。"""
    if not _is_tty():
        return
    pct = max(0.0, min(100.0, frac * 100))
    filled = int(pct * 12 // 100)
    bar = "#" * filled + "-" * (12 - filled)
    tail = ("  " + extra) if extra else ""
    print(f"\r  [{bar}] {pct:5.1f}%  {label}{tail}      ", end="", flush=True)


def _pct_end() -> None:
    if _is_tty():
        print()

_OPEN_SEEN: set[str] = set()


def open_out(target, select_file: bool = True, open_file: bool = False) -> None:
    """干完活把输出所在文件夹弹出来（Windows 顺手选中那个文件）。

    open_file=True 时改成直接用默认程序打开那个文件（扫描报告走这条）。
    只在终端交互时弹：脚本、管道、自检里一律不动；同一目标只弹一次。
    想彻底关掉：设置环境变量 FILETOOL_NO_OPEN=1。
    """
    if os.environ.get("FILETOOL_NO_OPEN"):
        return
    try:
        if not _is_tty():
            return
        p = Path(target)
    except Exception:
        return
    folder = p if p.is_dir() else p.parent
    want_file = open_file and p.is_file()
    treat = p if want_file else folder
    key = str(treat).lower()
    if not treat.exists() or key in _OPEN_SEEN:
        return
    _OPEN_SEEN.add(key)
    try:
        if os.name == "nt":
            if want_file:
                os.startfile(str(p))  # 用记事本/默认程序直接打开
            elif select_file and p.is_file():
                subprocess.Popen(["explorer.exe", "/select,", str(p)])
            else:
                os.startfile(str(folder))
            return
        opener = "open" if sys.platform == "darwin" else "xdg-open"
        subprocess.Popen([opener, str(treat)],
                         stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
                         start_new_session=True)
    except Exception:
        pass


def _doc_cbc_encrypt(aes, iv: bytes, data: bytes) -> bytes:
    if len(data) % 16:                      # SHA1 的 hash 是 20 字节，补到 16 的倍数
        data = data + b"\0" * (16 - len(data) % 16)
    out = bytearray()
    prev = iv
    for i in range(0, len(data), 16):
        blk = bytes(a ^ b for a, b in zip(data[i:i + 16], prev))
        c = aes.encrypt_block(blk)
        out += c
        prev = c
    return bytes(out)


def _doc_cbc_decrypt(aes, iv: bytes, data: bytes) -> bytes:
    if len(data) % 16:
        data = data + b"\0" * (16 - len(data) % 16)
    out = bytearray()
    prev = iv
    for i in range(0, len(data), 16):
        blk = data[i:i + 16]
        out += bytes(a ^ b for a, b in zip(_doc_aes_decrypt_block(aes, blk), prev))
        prev = blk
    return bytes(out)


def _doc_derive_h(password: str, salt: bytes, hash_name: str = "sha512",
                  label: str = "") -> bytes:
    fn = getattr(hashlib, hash_name)
    h = fn(salt + password.encode("utf-16-le"))
    show = bool(label) and _is_tty()
    step = max(1, _DOC_SPIN // 20)
    for i in range(_DOC_SPIN):
        h = fn(_DOC_pack_i(i) + h.digest())
        if show and (i % step == 0 or i == _DOC_SPIN - 1):
            _pct_line(label, (i + 1) / _DOC_SPIN)
    if show:
        _pct_end()
    return h.digest()


_DOC_pack_i = lambda i: struct.pack("<I", i)  # noqa: E731


def _doc_derive_key(h: bytes, block_key: bytes, hash_name: str = "sha512",
                    key_len: int = 32) -> bytes:
    return getattr(hashlib, hash_name)(h + block_key).digest()[:key_len]


_DOC_XML = """<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<encryption xmlns="http://schemas.microsoft.com/office/2006/encryption" xmlns:p="http://schemas.microsoft.com/office/2006/keyEncryptor/password">
  <keyData saltSize="16" blockSize="16" keyBits="@@KBITS@@" hashSize="@@HSIZE@@" cipherAlgorithm="AES" cipherChaining="ChainingModeCBC" hashAlgorithm="@@HALG@@" saltValue="@@KDSALT@@"/>
  <dataIntegrity encryptedHmacKey="@@EHK@@" encryptedHmacValue="@@EHV@@"/>
  <keyEncryptors>
    <keyEncryptor uri="http://schemas.microsoft.com/office/2006/keyEncryptor/password">
      <p:encryptedKey spinCount="@@SPIN@@" saltSize="16" blockSize="16" keyBits="@@KBITS@@" hashSize="@@HSIZE@@" cipherAlgorithm="AES" cipherChaining="ChainingModeCBC" hashAlgorithm="@@HALG@@"
        saltValue="@@SALT@@" encryptedVerifierHashInput="@@VI@@" encryptedVerifierHashValue="@@VH@@" encryptedKeyValue="@@KV@@"/>
    </keyEncryptor>
  </keyEncryptors>
</encryption>"""


def _doc_b64(b: bytes) -> str:
    return base64.b64encode(b).decode("ascii")


def _doc_cfb_build(info: bytes, pkg: bytes) -> bytes:
    SS, MS = 512, 64
    streams = [("EncryptionInfo", info), ("EncryptedPackage", pkg)]
    mini_counts = [0 if len(d) >= 4096 else (len(d) + MS - 1) // MS for _, d in streams]
    norm_secs = [0 if len(d) < 4096 else (len(d) + SS - 1) // SS for _, d in streams]
    mini_total = sum(mini_counts)
    mini_stream_secs = (mini_total * MS + SS - 1) // SS

    base = 1 + (1 if mini_total else 0) + mini_stream_secs + sum(norm_secs)
    fat_n, difat_n = 1, 0
    while True:
        total = base + fat_n + difat_n
        need = (total + 127) // 128
        new_difat = 0 if fat_n <= 109 else (fat_n - 109 + 126) // 127
        if need <= fat_n and new_difat == difat_n:
            break
        fat_n = max(need, fat_n)
        difat_n = 0 if fat_n <= 109 else (fat_n - 109 + 126) // 127
    total = base + fat_n + difat_n

    fat = [0xFFFFFFFF] * total
    for i in range(fat_n):
        fat[i] = 0xFFFFFFFD
    for i in range(fat_n, fat_n + difat_n):
        fat[i] = 0xFFFFFFFC

    pos = fat_n
    dir_sec = pos
    fat[dir_sec] = 0xFFFFFFFE
    pos += 1
    minifat_sec = None
    if mini_total:
        minifat_sec = pos
        fat[minifat_sec] = 0xFFFFFFFE
        pos += 1
    mini_start_sec = pos
    for k in range(mini_stream_secs):
        fat[pos] = pos + 1 if k < mini_stream_secs - 1 else 0xFFFFFFFE
        pos += 1

    big_starts = []
    for idx, (_name, data) in enumerate(streams):
        if norm_secs[idx]:
            s0 = pos
            for k in range(norm_secs[idx]):
                fat[pos] = pos + 1 if k < norm_secs[idx] - 1 else 0xFFFFFFFE
                pos += 1
            big_starts.append(s0)
        else:
            big_starts.append(None)

    difat_secs = []
    if difat_n:
        difat_secs = list(range(pos, pos + difat_n))
        for k, sec in enumerate(difat_secs):
            fat[sec] = difat_secs[k + 1] if k < difat_n - 1 else 0xFFFFFFFE
        pos += difat_n

    fat_bytes = b"".join(struct.pack("<I", v) for v in fat)
    fat_bytes += b"\xff" * (fat_n * SS - len(fat_bytes))

    minifat = b""
    if mini_total:
        entries = []
        base_off = 0
        for c in mini_counts:
            for k in range(c):
                entries.append(base_off + k + 1 if k < c - 1 else 0xFFFFFFFE)
            base_off += c
        entries += [0xFFFFFFFF] * (128 - len(entries))
        minifat = b"".join(struct.pack("<I", v) for v in entries)

    mini_stream = bytearray()
    mini_starts = []
    for idx, (_name, data) in enumerate(streams):
        if mini_counts[idx]:
            mini_starts.append(len(mini_stream) // MS)
            mini_stream += data + b"\0" * ((-len(data)) % MS)
        else:
            mini_starts.append(None)
    mini_stream += b"\0" * ((-len(mini_stream)) % SS)

    root = bytearray(128)
    root[0:20] = "Root Entry".encode("utf-16-le")
    struct.pack_into("<H", root, 64, 22)
    root[66] = 5
    root[67] = 1
    struct.pack_into("<I", root, 68, 0xFFFFFFFF)
    struct.pack_into("<I", root, 72, 0xFFFFFFFF)
    struct.pack_into("<I", root, 76, 1)
    struct.pack_into("<I", root, 116, mini_start_sec if mini_total else 0xFFFFFFFE)
    struct.pack_into("<Q", root, 120, len(mini_stream) if mini_total else 0)
    dir_entries = [bytes(root)]

    for idx, (name, data) in enumerate(streams):
        e = bytearray(128)
        nm = name.encode("utf-16-le")
        e[0:len(nm)] = nm
        struct.pack_into("<H", e, 64, len(nm) + 2)
        e[66] = 2
        e[67] = 1
        struct.pack_into("<I", e, 68, 0xFFFFFFFF)
        struct.pack_into("<I", e, 72, idx + 2 if idx + 1 < len(streams) else 0xFFFFFFFF)
        struct.pack_into("<I", e, 76, 0xFFFFFFFF)
        struct.pack_into("<I", e, 116,
                         mini_starts[idx] if mini_starts[idx] is not None else big_starts[idx])
        struct.pack_into("<Q", e, 120, len(data))
        dir_entries.append(bytes(e))

    dir_sector = b"".join(dir_entries)[:SS]
    dir_sector += b"\0" * (SS - len(dir_sector))

    body = bytearray(dir_sector)
    if minifat_sec is not None:
        body += minifat[:SS]
    body += mini_stream
    for idx, (_name, data) in enumerate(streams):
        if norm_secs[idx]:
            body += data + b"\0" * ((-len(data)) % SS)
    for k, sec in enumerate(difat_secs):
        chunk = fat[k * 127:(k + 1) * 127] if k * 127 < fat_n else []
        entries = list(chunk) + [0xFFFFFFFF] * (127 - len(chunk))
        nxt = difat_secs[k + 1] if k < len(difat_secs) - 1 else 0xFFFFFFFE
        body += b"".join(struct.pack("<I", v) for v in entries) + struct.pack("<I", nxt)

    header = bytearray(SS)
    header[0:8] = bytes.fromhex("D0CF11E0A1B11AE1")
    struct.pack_into("<H", header, 24, 0x003E)
    struct.pack_into("<H", header, 26, 0x0003)
    struct.pack_into("<H", header, 28, 0xFFFE)
    struct.pack_into("<H", header, 30, 9)
    struct.pack_into("<H", header, 32, 6)
    struct.pack_into("<I", header, 44, fat_n)
    struct.pack_into("<I", header, 48, dir_sec)
    struct.pack_into("<I", header, 56, 4096)
    struct.pack_into("<I", header, 60, minifat_sec if minifat_sec is not None else 0xFFFFFFFE)
    struct.pack_into("<I", header, 64, 1 if minifat_sec is not None else 0)
    struct.pack_into("<I", header, 68, difat_secs[0] if difat_secs else 0xFFFFFFFE)
    struct.pack_into("<I", header, 72, len(difat_secs))
    for k in range(109):
        struct.pack_into("<I", header, 76 + 4 * k, k if k < fat_n else 0xFFFFFFFF)

    return bytes(header) + fat_bytes + bytes(body)


def _doc_cfb_read(blob: bytes) -> dict:
    """从 CFB 容器里取出 EncryptionInfo / EncryptedPackage 两个流。"""
    if blob[:8] != bytes.fromhex("D0CF11E0A1B11AE1"):
        raise ValueError("不是 Office 加密文档（容器头不对）")
    ss = 1 << struct.unpack_from("<H", blob, 30)[0]
    minifat_sec = struct.unpack_from("<I", blob, 60)[0]
    n_minifat = struct.unpack_from("<I", blob, 64)[0]
    dir_sec = struct.unpack_from("<I", blob, 48)[0]
    fat_n = struct.unpack_from("<I", blob, 44)[0]

    def sector(n):
        off = ss + n * ss
        return blob[off:off + ss]

    fat_secs = []
    difat_first = struct.unpack_from("<I", blob, 68)[0]
    ndifat = struct.unpack_from("<I", blob, 72)[0]
    for k in range(109):
        v = struct.unpack_from("<I", blob, 76 + 4 * k)[0]
        if v == 0xFFFFFFFF:
            break
        fat_secs.append(v)
    nxt = difat_first
    while ndifat and nxt != 0xFFFFFFFE:
        raw = sector(nxt)
        for k in range(127):
            v = struct.unpack_from("<I", raw, 4 * k)[0]
            if v == 0xFFFFFFFF:
                break
            fat_secs.append(v)
        nxt = struct.unpack_from("<I", raw, 508)[0]

    fat = []
    for s in fat_secs[:fat_n]:
        raw = sector(s)
        fat += [struct.unpack_from("<I", raw, 4 * k)[0] for k in range(ss // 4)]

    def chain(start):
        out, cur, guard = [], start, 0
        while cur != 0xFFFFFFFE and guard < len(fat) + 1:
            out.append(cur)
            cur = fat[cur]
            guard += 1
        return out

    def read_stream(start, size, mini=False):
        if mini:
            root_start = struct.unpack_from("<I", blob, ss + dir_sec * ss + 116)[0]
            root_size = struct.unpack_from("<Q", blob, ss + dir_sec * ss + 120)[0]
            mini_chain = chain(minifat_sec) if n_minifat else []
            mini_fat = []
            for s in mini_chain:
                raw = sector(s)
                mini_fat += [struct.unpack_from("<I", raw, 4 * k)[0] for k in range(ss // 4)]
            # ministream 实际存放在 root 的常规扇区链里
            mini_stream = b"".join(sector(s) for s in chain(root_start))[:root_size]
            out, cur, guard = bytearray(), start, 0
            while cur != 0xFFFFFFFE and guard < len(mini_fat) + 1:
                out += mini_stream[cur * 64:(cur + 1) * 64]
                cur = mini_fat[cur]
                guard += 1
            return bytes(out[:size])
        out = b"".join(sector(s) for s in chain(start))
        return out[:size]

    dir_raw = sector(dir_sec)
    entries = {}
    for i in range(0, ss, 128):
        e = dir_raw[i:i + 128]
        if not e or e[66] == 0:
            continue
        nl = struct.unpack_from("<H", e, 64)[0]
        if nl < 2:
            continue
        name = e[0:nl - 2].decode("utf-16-le", errors="ignore")
        etype = e[66]
        start = struct.unpack_from("<I", e, 116)[0]
        size = struct.unpack_from("<Q", e, 120)[0]
        entries[name] = (etype, start, size)

    out = {}
    for name in ("EncryptionInfo", "EncryptedPackage"):
        if name not in entries:
            raise ValueError("加密文档里缺少 " + name)
        _t, start, size = entries[name]
        out[name] = read_stream(start, size, mini=size < 4096)
    return out


def _doc_xml_get(xml: bytes, attr: str) -> bytes:
    text = xml.decode("utf-8", "ignore")
    m = re.search(attr + r'="([^"]*)"', text)
    if not m:
        raise ValueError("加密信息里缺少 " + attr)
    return base64.b64decode(m.group(1))



def _doc_agile_encrypt(data: bytes, password: str, compat: bool = False,
                       label: str = "") -> bytes:
    """compat=True 用 SHA1 + AES-128（WPS 老版本更认），否则 SHA512 + AES-256。"""
    hash_name = "sha1" if compat else "sha512"
    key_len = 16 if compat else 32
    hsize = getattr(hashlib, hash_name)().digest_size
    halg = hash_name.upper()
    hf = getattr(hashlib, hash_name)

    def dk(h, b):
        return _doc_derive_key(h, b, hash_name, key_len)

    salt = os.urandom(16)
    h = _doc_derive_h(password, salt, hash_name, label=(label + " · 算密钥 " if label else ""))
    key1, key2, key3 = dk(h, _DOC_BLK_VI), dk(h, _DOC_BLK_VH), dk(h, _DOC_BLK_KV)

    verifier = os.urandom(16)
    vi = _doc_cbc_encrypt(AES(key1), salt, verifier)
    vh = _doc_cbc_encrypt(AES(key2), salt, hf(verifier).digest())

    secret = os.urandom(key_len)
    kv = _doc_cbc_encrypt(AES(key3), salt, secret)

    key_salt = os.urandom(16)
    pkg = bytearray(struct.pack("<Q", 0))
    idx = 0
    show = bool(label)
    span = max(1, len(data) // 40)
    for off in range(0, len(data), 4096):
        seg = data[off:off + 4096]
        if len(seg) % 16:
            seg += b"\0" * (16 - len(seg) % 16)
        iv = hf(key_salt + struct.pack("<I", idx)).digest()[:16]
        pkg += _doc_cbc_encrypt(AES(secret), iv, seg)
        idx += 1
        if show and (off % span == 0):
            _pct_line(label + " · 加密正文 ", min(1.0, (off + 4096) / max(1, len(data))))
    if show:
        _pct_end()
    pkg[0:8] = struct.pack("<Q", len(data))
    pkg = bytes(pkg)

    hk = os.urandom(hsize)
    iv1 = hf(key_salt + _DOC_BLK_I1).digest()[:16]
    iv2 = hf(key_salt + _DOC_BLK_I2).digest()[:16]
    ehk = _doc_cbc_encrypt(AES(secret), iv1, hk)
    ehv = _doc_cbc_encrypt(AES(secret), iv2, hmac.new(hk, pkg, hf).digest())

    xml = (_DOC_XML
           .replace("@@KBITS@@", str(key_len * 8))
           .replace("@@HSIZE@@", str(hsize))
           .replace("@@HALG@@", halg)
           .replace("@@KDSALT@@", _doc_b64(key_salt))
           .replace("@@EHK@@", _doc_b64(ehk))
           .replace("@@EHV@@", _doc_b64(ehv))
           .replace("@@SPIN@@", str(_DOC_SPIN))
           .replace("@@SALT@@", _doc_b64(salt))
           .replace("@@VI@@", _doc_b64(vi))
           .replace("@@VH@@", _doc_b64(vh))
           .replace("@@KV@@", _doc_b64(kv)))
    info = struct.pack("<HHI", 4, 4, 0x40) + xml.encode("utf-8")
    return _doc_cfb_build(info, pkg)


def _doc_agile_decrypt(info: bytes, pkg: bytes, password: str, label: str = "") -> bytes:
    xml = info[8:]
    text = xml.decode("utf-8", "ignore")
    spin = int(re.search(r'spinCount="(\d+)"', text).group(1))
    halg = (re.search(r'hashAlgorithm="([^"]+)"', text).group(1) or "SHA512").lower()
    hash_name = "sha1" if halg.startswith("sha1") else "sha512"
    key_len = int(re.search(r'keyBits="(\d+)"', text).group(1)) // 8
    hsize = getattr(hashlib, hash_name)().digest_size
    hf = getattr(hashlib, hash_name)

    kd_salt = base64.b64decode(re.search(r'<keyData[^>]*saltValue="([^"]*)"', text).group(1))
    salt = base64.b64decode(re.search(r'<p:encryptedKey[^>]*saltValue="([^"]*)"', text, re.S).group(1))
    vi = _doc_xml_get(xml, "encryptedVerifierHashInput")
    vh = _doc_xml_get(xml, "encryptedVerifierHashValue")
    kv = _doc_xml_get(xml, "encryptedKeyValue")

    h = _doc_derive_h(password, salt, hash_name, label=(label + " · 算密钥 " if label else ""))
    secret = _doc_cbc_decrypt(AES(_doc_derive_key(h, _DOC_BLK_KV, hash_name, key_len)), salt, kv)
    verifier = _doc_cbc_decrypt(AES(_doc_derive_key(h, _DOC_BLK_VI, hash_name, key_len)), salt, vi)
    vh_stored = _doc_cbc_decrypt(AES(_doc_derive_key(h, _DOC_BLK_VH, hash_name, key_len)), salt, vh)
    if hf(verifier).digest() != vh_stored[:hsize]:
        raise ValueError("密码不对（或文档已损坏）")

    total = struct.unpack_from("<Q", pkg, 0)[0]
    out = bytearray()
    body = pkg[8:]
    seg_len = 4096
    n_seg = (len(body) + seg_len - 1) // seg_len
    show = bool(label)
    span = max(1, n_seg // 40)
    for idx in range(n_seg):
        seg = body[idx * seg_len:(idx + 1) * seg_len]
        iv = hf(kd_salt + struct.pack("<I", idx)).digest()[:16]
        out += _doc_cbc_decrypt(AES(secret), iv, seg)
        if show and (idx % span == 0):
            _pct_line(label + " · 解密正文 ", min(1.0, (idx + 1) / max(1, n_seg)))
        if len(out) >= total:
            break
    if show:
        _pct_end()
    return bytes(out[:total])


_DOC_SUFFIXES = (".docx", ".xlsx", ".pptx", ".docm", ".xlsm", ".pptm")


def _is_ooxml(p: Path) -> bool:
    return p.suffix.lower() in _DOC_SUFFIXES and p.is_file()


def cmd_doc_lock(args) -> None:
    """原地给 Office 文档加打开密码（文件名、位置、后缀都不变）。"""
    targets = [Path(p).expanduser().resolve() for p in args.paths]
    missing = [t for t in targets if not t.exists()]
    if missing:
        die("路径不存在：" + str(missing[0]))
    files = []
    for t in targets:
        if t.is_dir():
            for cand in sorted(t.rglob("*")):
                if cand.is_file() and _is_ooxml(cand):
                    if not cand.name.startswith("~$"):
                        files.append(cand)
        elif _is_ooxml(t):
            files.append(t)
        else:
            print("[跳过] 不是 Word/Excel/PPT 文档：" + t.name, file=sys.stderr)
    if not files:
        die("没有可处理的 Office 文档（支持 docx/xlsx/pptx）")
    password = _ask_password(args)

    ok_n = 0
    total_n = len(files)
    for no, f in enumerate(files, 1):
        part = _atomic_target(f)
        try:
            size = f.stat().st_size
            prefix = f"[{no}/{total_n}] {f.name}" if total_n > 1 else f.name
            print(f"  {prefix}（{human_size(size)}）")
            blob = _doc_agile_encrypt(f.read_bytes(), password,
                                      compat=bool(getattr(args, "compat", False)),
                                      label=prefix)
            # 先自己解一遍，确认密码真的能打开，再替换
            streams = _doc_cfb_read(blob)
            back = _doc_agile_decrypt(streams["EncryptionInfo"], streams["EncryptedPackage"], password,
                                      label=prefix + " · 自检还原 ")
            if back != f.read_bytes():
                raise RuntimeError("自检不通过，放弃写入")
            part.write_bytes(blob)
            _commit(part, f)
            ok(f"已加打开密码（文件不变，双击会弹密码框）→ {f.name}")
            ok_n += 1
        except Exception as exc:
            _abort(part)
            print("[失败] " + f.name + "：" + _explain_error(exc), file=sys.stderr)
    print()
    if ok_n:
        open_out(files[0])
        info("说明：文件还是原来的名字和后缀，双击时 Word/WPS 会提示输入密码；"
             "输对才打开，输错打不开。这是 Office 自己的标准加密，不用装任何软件。")


def cmd_doc_unlock(args) -> None:
    """去掉打开密码（需要知道原密码）。"""
    targets = [Path(p).expanduser().resolve() for p in args.paths]
    password = _ask_password(args, confirm=False)
    ok_n = 0
    for f in targets:
        if f.is_dir():
            files = [c for c in sorted(f.rglob("*")) if c.is_file() and _is_ooxml(c)]
        else:
            files = [f]
        for doc in files:
            part = _atomic_target(doc)
            try:
                streams = _doc_cfb_read(doc.read_bytes())
                plain = _doc_agile_decrypt(streams["EncryptionInfo"], streams["EncryptedPackage"], password,
                                           label=doc.name)
                import zipfile as _zf
                if not _zf.is_zipfile(io.BytesIO(plain)):
                    raise ValueError("解出来的不是有效文档，密码可能不对")
                part.write_bytes(plain)
                _commit(part, doc)
                ok("已去掉密码 → " + doc.name)
                ok_n += 1
            except Exception as exc:
                _abort(part)
                print("[失败] " + doc.name + "：" + _explain_error(exc), file=sys.stderr)
    if not ok_n:
        print("没有处理成功的文件。")
    else:
        open_out(targets[0])


LOCK_SUFFIX = ".lock"
_OBF_SHIFT = 7


def _obf_code(s: str) -> str:
    """口令混淆成 "数字,数字,..."，只是不把口令明文写在文件里（形式锁，不算加密）。"""
    return ",".join(str(ord(ch) + _OBF_SHIFT) for ch in s)


def _read_shell_paths(shell: Path) -> tuple[Path, Path] | None:
    """从壳脚本里读回 原件路径 和 锁文件路径。"""
    try:
        if shell.suffix.lower() == ".vbs":
            txt = shell.read_bytes().decode("utf-16-le", "ignore")
        else:
            txt = shell.read_text(encoding="utf-8", errors="ignore")
    except Exception:
        return None
    m1 = re.search(r'origin\s*=\s*"([^"]*)"', txt)
    m2 = re.search(r'locked\s*=\s*"([^"]*)"', txt)
    if not (m1 and m2):
        return None
    return Path(m1.group(1)), Path(m2.group(1))


def cmd_encrypt(args) -> None:
    inputs = [Path(p).expanduser().resolve() for p in args.paths]
    missing = [p for p in inputs if not p.exists()]
    if missing:
        die(f"路径不存在：{missing[0]}")
    if not inputs:
        die("请至少给一个文件或文件夹")

    backend = _pick_backend(args.backend)
    if backend == "7z" and not find_archivers():
        warn("当前环境没有 7-Zip / WinRAR / Bandizip，改用内置 .toolenc 格式")
        backend = "toolenc"

    big = [p for p in inputs if p.is_file() and p.stat().st_size >= 200 * 1024 * 1024]
    if big:
        warn(f"有 {len(big)} 个大文件（单个 ≥200 MB）。加密过程中原文件和密文会同时存在，"
             "峰值占用约为两倍；加密成功、原文件删掉后空间会回落。")
        warn("如果磁盘不够，先加密一个，确认无误再处理下一个。")

    mode = getattr(args, "mode", None)
    if mode not in ("zip", "both", "enc"):
        mode = None
        if _is_tty():
            print(" 这次要做什么？1=只压缩（不设密码，谁都能打开）"
                  "  2=压缩 + 加密（推荐）  3=只加密不压缩（体积不变，速度快）")
            pick = _in(" 选一个（回车=2）：").strip() or "2"
            mode = {"1": "zip", "2": "both", "3": "enc"}.get(pick, "both")
        else:
            mode = "both"
    compress = mode in ("zip", "both")
    password = "" if mode == "zip" else _ask_password(args)
    if mode == "zip":
        info("只压缩：不设密码，任何电脑解压都不用输密码。")
    elif mode == "enc":
        info("只加密不压缩：适合图片、PDF 这类本来就压不动的文件，速度快、体积不变。")
    out_dir = Path(args.out).expanduser().resolve() if args.out else None
    produced: list[Path] = []
    done: list[tuple[Path, Path]] = []

    for item in inputs:
        target_dir = out_dir if out_dir else item.parent
        target_dir.mkdir(parents=True, exist_ok=True)
        try:
            t_item = time.time()
            if backend == "toolenc":
                if item.is_dir():
                    with tempfile.TemporaryDirectory() as td:
                        tmp_zip = Path(td) / f"{item.name}.zip"
                        with zipfile.ZipFile(tmp_zip, "w", zipfile.ZIP_DEFLATED) as zf:
                            _zip_dir_into(zf, item, show_progress=True)
                        real_out = unique_path(target_dir / f"{item.name}.toolenc")
                        toolenc_encrypt(tmp_zip, real_out, password, f"{item.name}.zip", FLAG_ZIP_BUNDLE)
                        out_path = real_out
                        ok(f"已加密文件夹 → {real_out.name}（{human_size(real_out.stat().st_size)}，"
                           f"用时 {_fmt_eta(time.time() - t_item)}）")
                else:
                    out = target_dir / f"{item.name}.toolenc"
                    real_out = unique_path(out)
                    toolenc_encrypt(item, real_out, password, item.name)
                    out_path = real_out
                    ok(f"已加密 → {real_out.name}（{human_size(real_out.stat().st_size)}，"
                       f"用时 {_fmt_eta(time.time() - t_item)}）")
            elif backend == "zip":
                out_path = zip_encrypt([item], target_dir / f"{item.name}.zip", password,
                                       compress=compress)
            else:
                out_path = archiver_encrypt([item], target_dir, item.name, password)
            # 先确认这份密文真能解开，再允许删原文件
            _verify_encrypted(out_path, password, backend)
            produced.append(out_path)
            done.append((item, out_path))
        except Exception as exc:
            print(f"[失败] {item.name}：{_explain_error(exc)}", file=sys.stderr)
            print(f"        （技术信息：{type(exc).__name__}: {exc}）", file=sys.stderr)
            continue

    keep = getattr(args, "keep", False)
    if keep:
        for item, _out in done:
            info(f"  保留了原文件：{item}")
        if done:
            warn("因为加了 --keep，原文件还在 —— 它是明文，别人能直接打开")
    for item, out_path in done if not keep else []:
        if not item.exists():
            continue
        try:
            if item.is_dir():
                shutil.rmtree(item)
            else:
                item.unlink()
            print(f"  [已删除原文件] {item}")
        except Exception as exc:
            print(f"  [删不掉] {item}：{exc}", file=sys.stderr)
            print(f"           原文件还在，别人仍能直接打开它；请手动删掉（{_explain_error(exc)}）",
                  file=sys.stderr)
    if not done:
        warn("原文件仍保留 —— 没有删掉原文件，别人仍然能直接打开它，等于没加密")
    if produced:
        open_out(produced[0])
    if backend == "7z" and produced:
        info(f"  这个包是用 {archiver_label()} 打的加密包，Windows 自带解压可能打不开，"
             "用任意压缩软件（或本工具菜单 [5]）解。")


# 认包不靠堆后缀白名单：先看文件头，后缀只用来排掉 Office/APK 这类"是 zip 但不是包"的。
# 这样装了 Bandizip 就能解它认识的一切（tar/iso/gz/xz/分卷 001 全在内），不用一个个列。
_NOT_ARCHIVE_EXT = {
    ".docx", ".docm", ".xlsx", ".xlsm", ".pptx", ".pptm", ".odt", ".ods", ".odp",
    ".apk", ".jar", ".epub", ".whl", ".vsix", ".nupkg", ".ipa", ".xpi", ".crx",
    ".pyz", ".egg", ".3mf", ".sb3", ".sketch", ".fig", ".kra", ".ora",
}
_ARCHIVE_EXT = {
    ".zip", ".zipx", ".7z", ".rar", ".tar", ".gz", ".tgz", ".bz2", ".tbz", ".tbz2",
    ".xz", ".txz", ".zst", ".lz", ".lzma", ".cab", ".iso", ".arj", ".lzh", ".lha",
    ".alz", ".001", ".zpaq", ".wim", ".cpio", ".rpm", ".deb",
}
_MAGIC = (
    (b"PK\x03\x04", ".zip"), (b"PK\x05\x06", ".zip"), (b"PK\x07\x08", ".zip"),
    (b"7z\xbc\xaf\x27\x1c", ".7z"),
    (b"Rar!\x1a\x07", ".rar"),
    (b"\x1f\x8b", ".gz"),
    (b"BZh", ".bz2"),
    (b"\xfd7zXZ\x00", ".xz"),
    (b"\x28\xb5\x2f\xfd", ".zst"),
    (b"MSCF", ".cab"),
    (b"!<arch>\n", ".ar"),
)


def looks_like_archive(p: Path) -> bool:
    """像不像压缩包。后缀明显不是的（Word/Excel/APK）直接否，剩下的看文件头。"""
    ext = p.suffix.lower()
    if ext in _NOT_ARCHIVE_EXT:
        return False
    if ext in _ARCHIVE_EXT or re.fullmatch(r"\.\d{3}", ext):
        return True
    try:
        with open(p, "rb") as f:
            head = f.read(512)
            if any(head.startswith(m) for m, _ in _MAGIC):
                return True
            f.seek(257)                       # tar 的标记在 257 偏移
            if f.read(5) == b"ustar":
                return True
            f.seek(32769)                     # iso 的 CD001 在 32769
            if f.read(5) == b"CD001":
                return True
    except OSError:
        return False
    return False


def office_decrypt_to_file(src: Path, out_dir: Path, password: str) -> Path:
    """把带打开密码的 Office 文档（OLE 标准加密）解成无密码副本。

    写到 out_dir、文件名不变，撞名自动换名；绝不覆盖原件。
    密码错误时 _doc_agile_decrypt 抛 ValueError，由调用方转成 NeedPassword。
    """
    streams = _doc_cfb_read(src.read_bytes())
    plain = _doc_agile_decrypt(
        streams["EncryptionInfo"], streams["EncryptedPackage"], password,
        label=src.name)
    if not zipfile.is_zipfile(io.BytesIO(plain)):
        raise ValueError("解密结果不是有效的 Office 文档，密码可能不对")
    out_dir.mkdir(parents=True, exist_ok=True)
    dest = unique_path(out_dir / src.name)
    dest.write_bytes(plain)
    return dest


def cmd_decrypt(args) -> None:
    inputs = [Path(p).expanduser().resolve() for p in args.paths]
    missing = [p for p in inputs if not p.exists()]
    if missing:
        die(f"路径不存在：{missing[0]}")
    locked = [i for i in inputs if _arc_needs_password(i)]
    password = getattr(args, "password", None) or ""
    if locked and not password:
        # 界面来的：先回去要密码；用户明说「没有密码」时（force）就照常试着解
        if getattr(args, "no_prompt", False) and not getattr(args, "force", False):
            first = locked[0]
            kind = "office" if _has_office_encryption(first) else "archive"
            raise NeedPassword([i.name for i in locked], kind=kind)
        if not getattr(args, "force", False):
            password = _ask_password(args, "输入", confirm=False)
    out_dir = Path(args.out).expanduser().resolve() if args.out else None

    for item in inputs:
        target = out_dir if out_dir else item.parent
        suffix = item.suffix.lower()
        extracted = False
        remove_source = True     # 解压成功后是否按“删除原包”处理；Office 去密码保留原件
        safe = None              # 本次解压实际落到的子目录（可能是压缩软件提前建的）
        safe_pre = False         # 该目录在解压前是否已存在（区分用户旧目录，不能删）
        pw_failed = False        # 本次是否因缺密码/密码错而中止（用于清理空壳目录）
        try:
            if suffix == ".toolenc":
                out_path, flags = toolenc_decrypt(item, target, password, args.name)
                print(f"[完成] 还原为：{out_path}")
                if flags & FLAG_ZIP_BUNDLE and not args.keep_archive:
                    folder_name = out_path.name[:-4] if out_path.name.lower().endswith(".zip") else out_path.stem
                    extract_dir = _extract_dir_for(out_path, target / folder_name)
                    if extract_dir == target / folder_name and extract_dir.exists():
                        extract_dir = Path(str(unique_path(extract_dir)))
                    with zipfile.ZipFile(out_path) as zf:
                        _extract_zip_with_progress(zf, extract_dir)
                    out_path.unlink()
                    print(f"[完成] 已解包到文件夹：{extract_dir}")
            elif _has_office_encryption(item):
                # Word/Excel/PPT 打开密码：解成无密码副本，不覆盖、不删除原件
                if not password and getattr(args, "no_prompt", False) and not getattr(args, "force", False):
                    raise NeedPassword([item.name], kind="office")
                dest = office_decrypt_to_file(item, target, password)
                print(f"[完成] 已去除打开密码，生成副本：{dest}")
                print("       原加密文件保留，确认副本能正常打开后可自行删除原件。")
                extracted = True
                remove_source = False
            elif suffix == ".zip" or _zip_encrypted(item) is True:
                # 普通 zip、AES/ZipCrypto 加密 zip，以及改了后缀的加密 zip，都走内置解压
                safe = _extract_dir_for(item, target)
                safe_pre = safe.exists()
                zip_decrypt(item, safe, password)
                target = safe
                extracted = True
                print(f"[完成] 已解压到：{target}")
            elif looks_like_archive(item):
                # 装了哪个压缩软件，就放开它认识的全部格式：tar / iso / gz / 分卷都走这条
                safe = _extract_dir_for(item, target)
                safe_pre = safe.exists()
                # 中间目录必须放在系统临时盘，不能放输出目录（桌面）：
                # Windows 上“.”开头的文件夹并不会自动隐藏，放桌面会在解压时
                # 闪一下临时文件夹；密码错/取消时还会留下空壳。解压全程只写 TEMP，
                # 成功后才一次性搬到目标位置，桌面不会出现“先建后删/改名”的过程。
                stage = Path(tempfile.mkdtemp(prefix="ft_extract_"))
                used = ""
                try:
                    if find_archivers():
                        used = archiver_extract(item, stage, password)
                    elif tar_extract(item, stage):
                        # Win10 1803+ 自带 tar.exe 能读 7z / 部分 rar，不用装任何软件
                        used = "系统自带 tar"
                    else:
                        if IS_WIN:
                            hint = "" if system_tar() else "（系统自带的 tar.exe 也没有，是很老的系统）"
                            die(f"解这种包需要压缩软件：7-Zip / WinRAR / Bandizip 装一个即可{hint}")
                        # Linux 上不存在 WinRAR / Bandizip，照着 Windows 的话去劝人装，
                        # 用户只会一头雾水。这里直接给能照抄的命令。
                        die("这个格式系统自带的东西解不了（.zip 和 .tar.gz 可以）。\n"
                            "   要解 .7z / .rar，在终端装一个就行：\n"
                            "     · 麒麟 / 统信（Debian 系）：sudo apt install p7zip-full\n"
                            "     · 其他发行版：sudo dnf install p7zip  或  sudo yum install p7zip\n"
                            "   装完不用重启，回来再点一次解压。")
                    # 外部引擎无法预知包内结构：根下只有一个散文件就平铺、
                    # 只有一个自带顶层文件夹就直接采用，都不额外套同名目录。
                    settled = _settle_single_top(stage, target)
                    if settled is not None:
                        target = settled
                    else:
                        if safe.exists():
                            # 极小概率撞名（unique 已避让）：换个唯一名字再提交
                            safe = Path(unique_path(safe))
                        # TEMP 与目标可能不在同一盘（如 TEMP 在 C:、桌面在 E:），
                        # 不能用 rename（跨卷会 EXDEV）；move 同盘原子改名、跨盘复制后删源。
                        shutil.move(str(stage), str(safe))
                        target = safe
                except BaseException:
                    shutil.rmtree(stage, ignore_errors=True)
                    raise
                extracted = True
                print(f"[完成] 已解压到：{target}（{used}）")
            elif suffix in (".docx", ".docm", ".xlsx", ".xlsm", ".pptx", ".pptm",
                            ".doc", ".xls", ".ppt", ".odt", ".ods", ".odp"):
                # 未加密的 Office 文档本身就是 zip，但不能当压缩包解出一堆 XML
                warn(f"{item.name} 是 Office 文档、不是压缩包，未解压；它没有打开密码。")
            else:
                warn(f"跳过不认识的文件：{item.name}")
            # 没勾「解完保留压缩包」：解压成功后删掉原包；失败/跳过/Office 去密码不删。
            if extracted and remove_source and not getattr(args, "keep_archive", False):
                try:
                    item.unlink()
                    print(f"[完成] 已删除原压缩包：{item.name}")
                except OSError as exc:
                    warn(f"原压缩包没能自动删掉，请手动删除：{item.name}（{_explain_error(exc)}）")
        except NeedPassword:
            # 密码异常必须冒泡给服务端，由前端弹框；不能被下面的宽 except 吞掉
            pw_failed = True
            raise
        except ValueError as exc:
            # 内置 zip（AES/ZipCrypto）或 Office 解密缺密码/密码错时抛 ValueError，
            # 界面模式下转成 NeedPassword 让前端弹框，而不是直接判失败。
            if (getattr(args, "no_prompt", False)
                    and not getattr(args, "force", False)
                    and _is_password_error_text(str(exc))):
                pw_failed = True
                kind = "office" if _has_office_encryption(item) else "archive"
                raise NeedPassword([item.name], wrong=bool(password), kind=kind)
            die(f"{item.name}：{exc}")
        except Exception as exc:
            detail = _explain_error(exc)
            print(f"[失败] {item.name}：{detail}", file=sys.stderr)
            print(f"        （技术信息：{type(exc).__name__}: {exc}）", file=sys.stderr)
            # 只有明确报“需要密码/密码错”时才弹框；损坏、占用、权限、磁盘等
            # 普通失败直接显示，绝不靠“后缀+非硬错误”去猜密码（那会误弹）。
            # detail 可能被翻译成中文，所以原始异常文本也要一起匹配。
            if (getattr(args, "no_prompt", False)
                    and not getattr(args, "force", False)
                    and (_is_password_error_text(detail)
                         or _is_password_error_text(str(exc)))):
                pw_failed = True
                kind = "office" if _has_office_encryption(item) else "archive"
                raise NeedPassword([item.name], wrong=bool(password), kind=kind)
        finally:
            # 缺密码/密码错时，压缩软件或内置解压可能已经建好空输出目录。
            # 只删“本次新建且仍为空”的目录：用户原有目录（safe_pre）和有内容的
            # 目录绝不动。这样第二次带密码重试时不会因撞名生成 (1) 文件夹。
            if pw_failed and safe is not None and not safe_pre:
                try:
                    if safe.is_dir() and not any(safe.iterdir()):
                        safe.rmdir()
                except OSError:
                    pass
    if inputs:
        open_out(inputs[-1].parent if not out_dir else out_dir)


# =============================================================================
# 6. 功能四/五：Word 合并（中转站排序 + 合成 + VBA 宏）
# =============================================================================

W_NS = "http://schemas.openxmlformats.org/wordprocessingml/2006/main"
R_NS = "http://schemas.openxmlformats.org/officeDocument/2006/relationships"
PKG_REL_NS = "http://schemas.openxmlformats.org/package/2006/relationships"
CT_NS = "http://schemas.openxmlformats.org/package/2006/content-types"

_NS_DECL_RE = re.compile(r'xmlns:([A-Za-z0-9_.\-]+)="([^"]*)"')
_IMAGE_CT = {
    "png": "image/png", "jpg": "image/jpeg", "jpeg": "image/jpeg", "gif": "image/gif",
    "bmp": "image/bmp", "tif": "image/tiff", "tiff": "image/tiff", "emf": "image/x-emf",
    "wmf": "image/x-wmf", "svg": "image/svg+xml", "webp": "image/webp",
}

for _p, _u in (
    ("w", W_NS), ("r", R_NS), ("wp", "http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"),
    ("a", "http://schemas.openxmlformats.org/drawingml/2006/main"),
    ("pic", "http://schemas.openxmlformats.org/drawingml/2006/picture"),
    ("mc", "http://schemas.openxmlformats.org/markup-compatibility/2006"),
    ("w14", "http://schemas.microsoft.com/office/word/2010/wordml"),
    ("w15", "http://schemas.microsoft.com/office/word/2012/wordml"),
    ("w16se", "http://schemas.microsoft.com/office/word/2015/wordml/symex"),
    ("wps", "http://schemas.microsoft.com/office/word/2010/wordprocessingShape"),
    ("wpg", "http://schemas.microsoft.com/office/word/2010/wordprocessingGroup"),
    ("v", "urn:schemas-microsoft-com:vml"), ("o", "urn:schemas-microsoft-com:office:office"),
    ("m", "http://schemas.openxmlformats.org/officeDocument/2006/math"),
    ("w10", "urn:schemas-microsoft-com:office:word"),
    ("wne", "http://schemas.microsoft.com/office/word/2006/wordml"),
):
    try:
        __import__("xml.etree.ElementTree", fromlist=["register_namespace"]).register_namespace(_p, _u)
    except Exception:
        pass


def _inject_ns(xml_text: str, decls: list) -> str:
    """把缺失的 xmlns 声明补到根元素上，防止 mc:Ignorable 里的前缀找不到。"""
    if not decls or not xml_text.startswith("<"):
        return xml_text
    first_end = xml_text.find(">")
    if first_end < 0:
        return xml_text
    head = xml_text[:first_end]
    add = ""
    for prefix, uri in decls:
        if f"xmlns:{prefix}=" not in head:
            add += f' xmlns:{prefix}="{uri}"'
    if not add:
        return xml_text
    if head.endswith("/"):
        return head[:-1] + add + xml_text[first_end - 1:]
    return head + add + xml_text[first_end:]


def _docx_body_and_rels(z: zipfile.ZipFile):
    import xml.etree.ElementTree as ET

    doc_root = ET.fromstring(z.read("word/document.xml"))
    body = doc_root.find(f"{{{W_NS}}}body")
    if body is None:
        raise ValueError("docx 结构异常：找不到 body")
    rels = {}
    rels_name = "word/_rels/document.xml.rels"
    if rels_name in z.namelist():
        rel_root = ET.fromstring(z.read(rels_name))
        for rel in rel_root.findall(f"{{{PKG_REL_NS}}}Relationship"):
            rels[rel.get("Id")] = (rel.get("Type"), rel.get("Target"), rel.get("TargetMode"))
    return body, rels


def _serialize_rels(rels_root) -> bytes:
    """关系部件必须用默认命名空间写（带 ns0: 前缀会被 Word/LibreOffice 拒收）。"""
    parts = ['<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n',
             f'<Relationships xmlns="{PKG_REL_NS}">']
    for rel in rels_root:
        attrs = "".join(
            f' {k}="{_xml_escape(v)}"' for k, v in rel.attrib.items() if not k.startswith("{")
        )
        parts.append(f"<Relationship{attrs}/>")
    parts.append("</Relationships>")
    return "".join(parts).encode("utf-8")


def _used_rel_ids(elements) -> set:
    used = set()
    for el in elements:
        for node in el.iter():
            for key, val in node.attrib.items():
                if key.startswith(f"{{{R_NS}}}") and val:
                    used.add(val)
    return used


def _remap_rel_attr(el, mapping: dict) -> None:
    for node in el.iter():
        for key, val in list(node.attrib.items()):
            if key.startswith(f"{{{R_NS}}}") and val in mapping:
                node.set(key, mapping[val])



def _verify_docx(path: Path) -> None:
    """生成后自检：必须是合法 zip、含主文档、命名空间正常，否则 Word 会报"无法打开"。"""
    try:
        with zipfile.ZipFile(path) as z:
            if z.testzip() is not None:
                raise RuntimeError("压缩结构损坏")
            names = set(z.namelist())
            if "word/document.xml" not in names:
                raise RuntimeError("缺少 word/document.xml")
            if "[Content_Types].xml" not in names:
                raise RuntimeError("缺少 [Content_Types].xml")
            xml = z.read("word/document.xml").decode("utf-8", "ignore")
            rels = z.read("word/_rels/document.xml.rels").decode("utf-8", "ignore") \
                if "word/_rels/document.xml.rels" in names else ""
            if "ns0:" in rels or "ns0:" in xml:
                raise RuntimeError("XML 命名空间异常")
    except Exception as exc:
        raise RuntimeError(f"生成的文档自检没通过：{exc}")


def _merge_docx_files(paths: list, out_path: Path) -> str:
    """对外统一入口：优先 docxcompose（样式最完整），否则用内置合并。"""
    try:
        from docxcompose.composer import Composer  # type: ignore
        from docx import Document  # type: ignore

        master = Document(str(paths[0]))
        composer = Composer(master)
        for p in paths[1:]:
            composer.append(Document(str(p)))
        composer.save(str(out_path))
        return "docxcompose（样式/编号/图片最完整）"
    except ImportError:
        pass
    except Exception as exc:
        warn(f"docxcompose 合并失败（{exc}），改用内置合并引擎")
    return _merge_raw_v2(paths, out_path)


def _merge_raw_v2(paths: list, out_path: Path) -> str:
    """标准库 docx 合并（正文/表格/图片/分页），样式沿用第一份文档。"""
    import posixpath
    import xml.etree.ElementTree as ET

    with zipfile.ZipFile(paths[0]) as z:
        out_parts: dict[str, bytes] = {n: z.read(n) for n in z.namelist()}
        base_raw = out_parts["word/document.xml"].decode("utf-8", "replace")
        base_decls = _NS_DECL_RE.findall(base_raw)
        body, _ = _docx_body_and_rels(z)
        base_children = list(body)

    base_sect = None
    if base_children and base_children[-1].tag == f"{{{W_NS}}}sectPr":
        base_sect = base_children.pop()

    rels_name = "word/_rels/document.xml.rels"
    if rels_name in out_parts:
        rels_root = ET.fromstring(out_parts[rels_name])
    else:
        rels_root = ET.Element(f"{{{PKG_REL_NS}}}Relationships")

    existing_ids = {r.get("Id") for r in rels_root}
    id_num = 1
    for rid in existing_ids:
        m = re.match(r"rId(\d+)$", rid or "")
        if m:
            id_num = max(id_num, int(m.group(1)) + 1)

    def new_rid() -> str:
        nonlocal id_num
        while f"rId{id_num}" in existing_ids:
            id_num += 1
        rid = f"rId{id_num}"
        existing_ids.add(rid)
        id_num += 1
        return rid

    existing_parts = set(out_parts)
    blocks: list[list[str]] = []
    blocks.append([_inject_ns(ET.tostring(el, encoding="unicode"), base_decls) for el in base_children])

    stats = {"images": 0, "links": 0, "skipped": 0}
    for src in paths[1:]:
        try:
            with zipfile.ZipFile(src) as zsrc:
                s_body, s_rels = _docx_body_and_rels(zsrc)
                s_raw = zsrc.read("word/document.xml").decode("utf-8", "replace")
                children = [el for el in list(s_body) if el.tag != f"{{{W_NS}}}sectPr"]
                used = _used_rel_ids(children)
                mapping: dict[str, str] = {}
                for old_id in used:
                    if old_id not in s_rels:
                        continue
                    rtype, target, mode = s_rels[old_id]
                    if mode == "External":
                        rid = new_rid()
                        ET.SubElement(
                            rels_root, f"{{{PKG_REL_NS}}}Relationship",
                            {"Id": rid, "Type": rtype, "Target": target, "TargetMode": "External"},
                        )
                        mapping[old_id] = rid
                        stats["links"] += 1
                        continue
                    part = (
                        target.lstrip("/")
                        if target.startswith("/")
                        else posixpath.normpath(posixpath.join("word", target))
                    )
                    if part not in zsrc.namelist():
                        continue
                    data = zsrc.read(part)
                    ext = part.rsplit(".", 1)[-1].lower() if "." in part else ""
                    new_part = f"word/media/{posixpath.basename(part)}"
                    if new_part in existing_parts:
                        new_part = f"word/media/m{len(existing_parts)}_{posixpath.basename(part)}"
                    out_parts[new_part] = data
                    existing_parts.add(new_part)
                    rid = new_rid()
                    ET.SubElement(
                        rels_root, f"{{{PKG_REL_NS}}}Relationship",
                        {"Id": rid, "Type": rtype,
                         "Target": posixpath.relpath(new_part, "word").replace("\\", "/")},
                    )
                    mapping[old_id] = rid
                    if ext in _IMAGE_CT:
                        stats["images"] += 1
                        ct = out_parts["[Content_Types].xml"].decode("utf-8")
                        if ext and f'Extension="{ext}"' not in ct:
                            ct = ct.replace(
                                "</Types>",
                                f'<Default Extension="{ext}" ContentType="{_IMAGE_CT[ext]}"/></Types>',
                            )
                            out_parts["[Content_Types].xml"] = ct.encode("utf-8")
                decls = _NS_DECL_RE.findall(s_raw)
                blocks.append(
                    [_inject_ns(ET.tostring(el, encoding="unicode"), decls) for el in children]
                )
        except Exception as exc:
            warn(f"跳过无法解析的文件：{src.name}（{exc}）")
            stats["skipped"] += 1

    seq: list[str] = []
    break_xml = f'<w:p xmlns:w="{W_NS}"><w:r><w:br w:type="page"/></w:r></w:p>'
    for i, block in enumerate(blocks):
        if i > 0 and seq:
            seq.append(break_xml)
        seq.extend(block)
    if base_sect is not None:
        seq.append(_inject_ns(ET.tostring(base_sect, encoding="unicode"), base_decls))

    decl_str = "".join(
        f' xmlns:{p}="{u}"' for p, u in base_decls if p not in ("xml", "xmlns")
    )
    doc_xml = (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
        f"<w:document{decl_str}><w:body>{''.join(seq)}</w:body></w:document>"
    )
    out_parts["word/document.xml"] = doc_xml.encode("utf-8")
    out_parts["word/_rels/document.xml.rels"] = _serialize_rels(rels_root)

    if out_path.exists():
        out_path = unique_path(out_path)
    part = _atomic_target(out_path)
    try:
        with zipfile.ZipFile(part, "w", zipfile.ZIP_DEFLATED) as zout:
            for name, data in out_parts.items():
                zout.writestr(name, data)
        _commit(part, out_path)
    except BaseException:
        _abort(part)
        raise

    _verify_docx(out_path)
    note = f"（复制图片 {stats['images']} 张、超链接 {stats['links']} 个"
    if stats["skipped"]:
        note += f"，跳过 {stats['skipped']} 个损坏文件"
    note += "）"
    return "内置合并引擎" + note


# ---------- 中转站（排序） ----------


_KIND_EXT = {"word": (".docx",), "xlsx": (".xlsx", ".xlsm"), "pdf": (".pdf",)}
_KIND_NAME = {"word": "Word", "xlsx": "Excel", "pdf": "PDF"}


_STAGE_SESSION: "Path | None" = None


def _stage_drop(path: Path) -> None:
    """关程序时把本次的排序台清掉：不留、不累积。"""
    try:
        if path.exists():
            path.unlink()
    except OSError:
        pass


def _order_file(arg: str | None) -> Path:
    """排序台（中转站）只活在这一次运行里：窗口一关就没了。
    一个文件里按类型分三区（Word / Excel / PDF），各排各的顺序，互不干扰。"""
    global _STAGE_SESSION
    if arg:
        return Path(arg).expanduser().resolve()
    if _STAGE_SESSION is None:
        _STAGE_SESSION = Path(tempfile.gettempdir()) / f"filetool_stage_{os.getpid()}.json"
        atexit.register(_stage_drop, _STAGE_SESSION)
        # 顺手扫掉以前异常退出留下的残片
        try:
            for old in Path(tempfile.gettempdir()).glob("filetool_stage_*.json"):
                if old != _STAGE_SESSION:
                    try:
                        if time.time() - old.stat().st_mtime > 86400:
                            old.unlink()
                    except OSError:
                        pass
        except Exception:
            pass
    return _STAGE_SESSION


def _stage_all(path: Path) -> dict[str, list[Path]]:
    data: dict[str, list[Path]] = {k: [] for k in _KIND_EXT}
    if path.suffix.lower() == ".json" and path.exists():
        try:
            obj = json.loads(path.read_text(encoding="utf-8"))
        except Exception:
            obj = {}
        if isinstance(obj, dict):
            for k in data:
                v = obj.get(k)
                if isinstance(v, list):
                    data[k] = [Path(str(x)) for x in v]
    if not any(data.values()):          # 兼容老版本留下的 word_order.txt
        old = path.parent / "word_order.txt"
        if old.exists():
            data["word"] = _load_order(old)
    return data


def _stage_load(kind: str, path: Path) -> list[Path]:
    return _stage_all(path).get(kind, [])


def _stage_save(kind: str, path: Path, items: list[Path]) -> None:
    data = _stage_all(path)
    # 顺手把不存在的条目清掉，免得中转站里躺着一堆失效路径
    data[kind] = [p for p in items if p.exists()] if items else []
    if not any(data.values()):
        if path.exists():
            try:
                path.unlink()
            except OSError:
                pass
        return
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps({k: [str(x) for x in v] for k, v in data.items() if v},
                               ensure_ascii=False, indent=1), encoding="utf-8")


def _print_stage_all(path: Path, only: str | None = None) -> None:
    data = _stage_all(path)
    if only:
        keys = [only]
    else:
        keys = [k for k in ("word", "xlsx", "pdf") if data.get(k)]
    if not keys:
        print(" 中转站是空的。")
        return
    for k in keys:
        items = data.get(k) or []
        if not items:
            continue
        print(f" ── {_KIND_NAME[k]}（{len(items)} 个）──")
        for i, p in enumerate(items, start=1):
            mark = "" if p.exists() else "  [文件已不在]"
            print(f"   {i:>2}. {p.name}{mark}")


def _load_order(path: Path) -> list[Path]:
    if not path.exists():
        return []
    text, _ = read_text_auto(path)
    out = []
    for line in text.splitlines():
        line = line.strip()
        if line and not line.startswith("#"):
            out.append(Path(line))
    return out


def _save_order(path: Path, items: list[Path]) -> None:
    if not items:
        # 清空后不留下空文件
        if path.exists():
            try:
                path.unlink()
            except OSError:
                pass
        return
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text("\n".join(str(p) for p in items) + "\n", encoding="utf-8")


def _parse_positions(text: str, total: int) -> list[int]:
    """解析 '2 3 5' / '2,3' / '4-6' / '1 3-5' → 1-based 序号列表（去重、递增）。"""
    text = (text or "").replace("，", " ").replace(",", " ").replace("、", " ").strip()
    if not text:
        return []
    out: set[int] = set()
    for token in text.split():
        if "-" in token[1:]:
            a, _, b = token.partition("-")
            a, b = a.strip(), b.strip()
            if not (a.isdigit() and b.isdigit()):
                raise ValueError(f"看不懂这一段：{token}")
            lo, hi = sorted((int(a), int(b)))
            if lo < 1 or hi > total:
                raise ValueError(f"序号超出范围（1~{total}）：{token}")
            out.update(range(lo, hi + 1))
        else:
            if not token.isdigit():
                raise ValueError(f"看不懂这一段：{token}")
            v = int(token)
            if not (1 <= v <= total):
                raise ValueError(f"序号超出范围（1~{total}）：{token}")
            out.add(v)
    return sorted(out)


def _print_order(items: list[Path]) -> None:
    if not items:
        print("  中转站是空的。")
        return
    for i, p in enumerate(items, start=1):
        flag = "" if p.exists() else "  [文件已不存在]"
        print(f"  {i:>2}. {p.name}{flag}")
        print(f"      {p}")



# =============================================================================
# Word 拆分三种模式
# =============================================================================

_VOLUME_RE = re.compile(r"^第[一二三四五六七八九十百千零〇两0-9]+[卷部篇册]")
# 「北漠篇《水光之断》」「极地篇《天堂之匙》」这种不带序号的篇名。
# 只认整行：1-8 个汉字 + 篇/卷/部/册 + 可选的《书名》/【书名】。
# 故意不收「章」——正文里「本章」「这一章」太多，收了会到处误切。
# 正文里「这一篇说了…」后面还有话，整行匹配不上，也不会被当成标题。
_NAMED_PART_RE = re.compile(
    r"^(?!(?:这|那|每|整|全|任|哪)一?[篇卷部册]$)"
    r"[\u4e00-\u9fa5]{1,8}[篇卷部册]"
    r"(?:\s*[《【\[][^》】\]]{1,40}[》】\]])?$"
)
# 一行里挤了两个以上篇名（排版合并时常见），拿它找边界把这一段劈开
_NAMED_PART_ANY = re.compile(
    r"[\u4e00-\u9fa5]{1,8}[篇卷部册]\s*[《【\[][^》】\]]{1,40}[》】\]]"
)
_ATTACH_RE = re.compile(r"^附件\s*[0-9一二三四五六七八九十百A-Za-z]+")
_PAGE_LINE_RE = re.compile(r"^(?:第\s*\d+\s*页|[-—–\s]*\d+[-—–\s]*|[Pp]age\s*\d+)$")


def _chunk_sizes(chunk: str) -> list[int]:
    return [int(x) for x in re.findall(r'<w:sz\s+w:val="(\d+)"', chunk)]


def _body_font_size(chunks: list[str]) -> int:
    """全文最常用的字号（半磅），用来判断哪些行是"大号标题"。"""
    from collections import Counter
    c = Counter()
    for ch in chunks:
        for m in re.findall(r'<w:sz\s+w:val="(\d+)"', ch):
            c[int(m)] += 1
    return c.most_common(1)[0][0] if c else 0


def _is_big_heading(chunk: str, base_size: int, txt: str) -> bool:
    """是不是一个大号标题行：字号明显大于正文，或用了 Heading/Title 样式。"""
    if not txt or len(txt) > 60:
        return False
    if base_size:
        sizes = _chunk_sizes(chunk)
        if sizes and max(sizes) >= base_size + 6:   # 比正文大 3 磅以上
            return True
    m = re.search(r'<w:pStyle\s+w:val="([^"]+)"', chunk)
    if m:
        v = m.group(1)
        lv = v.lower()
        if "heading" in lv or "title" in lv or "标题" in v:
            return True
    return False


def _page_line_no(txt: str) -> int | None:
    """'第3页' / '-3-' / 'Page 3' / '3' → 3；不像页码的行返回 None。"""
    t = txt.strip()
    if len(t) > 12 or not _PAGE_LINE_RE.match(t):
        return None
    m = re.search(r"(\d+)", t)
    return int(m.group(1)) if m else None


def _scan_top_level(inner: str) -> list[str]:
    """把 body 内部标记按顶层元素切开。按原始字符串切，不重新序列化，
    所以样式、命名空间、图片引用都不会被破坏。"""
    out: list[str] = []
    i, n, start, depth = 0, len(inner), None, 0
    while i < n:
        lt = inner.find("<", i)
        if lt < 0:
            break
        if inner.startswith("<!--", lt):
            e = inner.find("-->", lt)
            i = (e + 3) if e >= 0 else n
            continue
        if inner.startswith("<![CDATA[", lt):
            e = inner.find("]]>", lt)
            i = (e + 3) if e >= 0 else n
            continue
        if inner.startswith("<?", lt):
            e = inner.find("?>", lt)
            i = (e + 2) if e >= 0 else n
            continue
        j = lt + 1
        quote = ""
        while j < n:
            ch = inner[j]
            if quote:
                if ch == quote:
                    quote = ""
            elif ch in "\"'":
                quote = ch
            elif ch == ">":
                break
            j += 1
        tag = inner[lt:j + 1]
        closing = tag.startswith("</")
        self_closing = tag.rstrip().endswith("/>")
        if start is None and not closing:
            start = lt
        if closing:
            depth -= 1
        elif not self_closing:
            depth += 1
        i = j + 1
        if start is not None and depth == 0:
            out.append(inner[start:i])
            start = None
    if start is not None:
        out.append(inner[start:])
    return out


def _docx_pieces(xml: str) -> tuple[str, list[str], str]:
    m = re.search(r"<w:body(\s[^>]*)?>", xml)
    if not m:
        raise RuntimeError("文档结构异常：找不到 <w:body>，可能不是 .docx")
    body_end = xml.rfind("</w:body>")
    if body_end < 0:
        raise RuntimeError("文档结构异常：找不到 </w:body>")
    return xml[:m.end()], _scan_top_level(xml[m.end():body_end]), xml[body_end:]


def _chunk_text(chunk: str) -> str:
    # 注意：必须限定标签名边界，否则 <w:tbl>/<w:tblPr> 也会被误当成 <w:t>
    raw = "".join(re.findall(r"<w:t(?:\s[^>]*)?>(.*?)</w:t>", chunk, re.S))
    raw = (raw.replace("&amp;", "&").replace("&lt;", "<").replace("&gt;", ">")
           .replace("&quot;", '"').replace("&apos;", "'"))
    return raw.strip()


def _chunk_pages(chunk: str) -> int:
    return chunk.count('w:type="page"') + chunk.count("<w:lastRenderedPageBreak")


def _table_header_text(chunk: str) -> str:
    m = re.search(r"<w:tr[\s>].*?</w:tr>", chunk, re.S)
    return _chunk_text(m.group(0)) if m else ""


def _strip_leading_break(chunk: str) -> str:
    """去掉段落开头（第一段文字之前）的分页符：新文档第一页不该先空一页。"""
    br_re = re.compile(r'<w:br\b[^>]*w:type\s*=\s*"page"[^>]*/>')
    m = br_re.search(chunk)
    if not m:
        return chunk
    m_t = re.search(r"<w:t(?:\s[^>]*)?>", chunk)
    if m_t and m.start() < m_t.start():
        return chunk[:m.start()] + chunk[m.end():]
    return chunk


def _strip_trailing_break(chunk: str) -> str:
    """去掉段尾（最后一段文字之后）的分页符，否则每份文件末尾多出一个空白页。"""
    br_re = re.compile(r'<w:br\b[^>]*w:type\s*=\s*"page"[^>]*/>')
    t_re = re.compile(r"<w:t(?:\s[^>]*)?>")
    last_br = None
    for m in br_re.finditer(chunk):
        last_br = m
    if not last_br:
        return chunk
    last_t = None
    for m in t_re.finditer(chunk):
        last_t = m
    if last_t and last_br.start() > last_t.start():
        return chunk[:last_br.start()] + chunk[last_br.end():]
    return chunk


def _is_pagebreak_only(chunk: str) -> bool:
    """只含分页符、没有任何文字的空段落。拆完首尾这种段会凭空多出空白页。"""
    if 'w:type="page"' not in chunk and "<w:lastRenderedPageBreak" not in chunk:
        return False
    return _chunk_text(chunk) == ""


def _safe_name(text: str, fallback: str) -> str:
    t = re.sub(r'[\\/:*?"<>|\r\n\t]', "_", text).strip(" ._")
    return t[:40] if t else fallback


def _csv_ints(v: str) -> list[int]:
    out = []
    for x in re.split(r"[,\s，、;；]+", v.strip()):
        if x.isdigit():
            out.append(int(x))
    return out


def _csv_str(v: str) -> list[str]:
    return [x.strip() for x in re.split(r"[，、,\n]+", v) if x.strip()]


def _dedupe_points(pts: list[tuple[int, str, str]]) -> list[tuple[int, str, str]]:
    """整理切点：相邻的两个切点只留一个，避免拆出只有标题的空文档。
    · 表格紧挨着一个卷号标题 → 表格归到卷号那一份；
    · 标题 + 紧随其后的副标题/表头 → 只切一次，保留更早的那个（标题带头）。
    """
    out: list[tuple[int, str, str]] = []
    kinds: list[str] = []
    for i, name, kind in sorted(pts):
        if i <= 0:
            continue
        if out and i - out[-1][0] <= 1:
            if kinds[-1] == "tbl" and kind == "vol":
                out.pop()
                kinds.pop()
                out.append((i, name, kind))
                kinds.append("vol")
            elif kinds[-1] == "vol" and kind == "vol":
                # 两个篇名接连出现、中间没有正文：各自都算分界，合并会把前一篇整个吞掉
                out.append((i, name, kind))
                kinds.append(kind)
            continue
        out.append((i, name, kind))
        kinds.append(kind)
    return out


def _split_para_text(chunk: str, cuts: list[int]) -> list[str]:
    """按"纯文字偏移"把一个段落劈成几段，各段保留原来的字体字号。
    cuts 里的偏移按 <w:t> 里未反转义的原文来算（标题里不会有 & < > 这种）。"""
    spans = []                       # (起, 止, 该 run 原文, 替换区间起, 替换区间止)
    pos = 0
    for m in re.finditer(r"<w:t(?:\s[^>]*)?>(.*?)</w:t>", chunk, re.S):
        raw = m.group(1)
        spans.append((pos, pos + len(raw), raw, m.start(1), m.end(1)))
        pos += len(raw)
    bounds = [0] + [c for c in cuts] + [pos]
    outs: list[str] = []
    for k in range(len(bounds) - 1):
        s0, s1 = bounds[k], bounds[k + 1]
        new = chunk
        # 从后往前替换，前面那几个 <w:t> 的下标才不会被打乱
        for a, b, raw, ts, te in reversed(spans):
            if b <= s0 or a >= s1:
                rep = ""
            else:
                rep = raw[max(0, s0 - a):min(len(raw), s1 - a)]
            new = new[:ts] + rep + new[te:]
        outs.append(new)
    return outs


def _explode_multi_part(chunks: list[str]) -> list[str]:
    """一行里并排写了两个以上「XX篇《XX》」时，先按篇名边界把这段劈开。
    不劈的话两个标题粘在同一段里，切点只能落在第二篇的开头，
    第一篇的标题就会跟着上一份文档跑掉。"""
    out: list[str] = []
    for ch in chunks:
        if "<w:tbl" in ch[:200]:
            out.append(ch)
            continue
        raw = "".join(re.findall(r"<w:t(?:\s[^>]*)?>(.*?)</w:t>", ch, re.S))
        if raw.count("&") > 0:            # 有转义字符，偏移会错，宁可不劈
            out.append(ch)
            continue
        ms = list(_NAMED_PART_ANY.finditer(raw))
        if len(ms) < 2:
            out.append(ch)
            continue
        out.extend(_split_para_text(ch, [m.start() for m in ms[1:]]))
    return out


def _points_auto(chunks: list[str]) -> list[tuple[int, str, str]]:
    """默认拆分：找出每一份文档的"开头"，返回 (位置, 名称, 类型)。

    认这几种开头：
      · 大号字/Heading 样式的标题行（比正文大的那行，多半是每份的标题）
      · 「第一卷 / 第二章 / 第三部」这类卷号标题
      · 「附件1 / 附件二 / 附件A」这类附件抬头
      · 页码重新从 1 开始（1 → 2 → 3 → 又回到 1，说明换了一份文件）
      · 重复出现的同一个表格表头（台账类，每页一张同结构表）
    """
    pts: list[tuple[int, str, str]] = []
    first_header = None
    base = _body_font_size(chunks)
    seen_page = 0
    for idx, ch in enumerate(chunks):
        if ch.lstrip().startswith("<w:tbl"):
            header = _table_header_text(ch)
            if first_header is None:
                first_header = header
            elif header and header == first_header and idx > 0:
                pts.append((idx, header[:20], "tbl"))
            continue
        txt = _chunk_text(ch)
        if not txt:
            continue
        if _VOLUME_RE.match(txt) and len(txt) <= 60:
            pts.append((idx, txt[:20], "vol"))
            continue
        if _NAMED_PART_RE.match(txt) and len(txt) <= 40:
            pts.append((idx, txt[:20], "vol"))
            continue
        if _ATTACH_RE.match(txt) and len(txt) <= 40:
            pts.append((idx, txt[:20], "att"))
            continue
        pno = _page_line_no(txt)
        if pno is not None:
            if pno == 1 and seen_page >= 1:
                pts.append((idx, f"第1页（重新编号）", "pg"))
            seen_page = max(seen_page, pno)
            continue
        if idx > 0 and _is_big_heading(ch, base, txt):
            pts.append((idx, txt[:20], "h1"))
    return _dedupe_points(pts)


def _page_break_positions(chunk: str) -> list[int]:
    """硬分页符 + Word 存的软分页位置，两种都算。

    很多人以为文档里"没有分页符"就没页，其实 Word 保存时会顺手写一堆
    <w:lastRenderedPageBreak/> 记下上次排版时每页从哪断——那才是最准的分页信息。
    """
    out = [m.start() for m in re.finditer(r'<w:br\b[^>]*w:type\s*=\s*"page"[^>]*/>', chunk)]
    out += [m.start() for m in re.finditer(r'<w:lastRenderedPageBreak\s*/?>', chunk)]
    return sorted(out)


def _page_boundaries(chunks: list[str]) -> list[int]:
    """每个分页符对应一个页边界，返回边界后的 chunk 索引（从该索引起属于新的一页）。"""
    bounds: list[int] = []
    for idx, ch in enumerate(chunks):
        positions = _page_break_positions(ch)
        if not positions:
            continue
        t_first = re.search(r"<w:t(?:\s[^>]*)?>", ch)
        t_last = None
        for m in re.finditer(r"</w:t>", ch):
            t_last = m
        for pos in positions:
            if t_first is None or (t_last is not None and pos > t_last.start()):
                # 分页符在本段最后一个字之后，或本段根本没有文字：从下一块起是新页
                bounds.append(idx + 1)
            elif pos < t_first.start():
                # 分页符在本段文字之前：本段起就是新页
                bounds.append(idx)
            else:
                bounds.append(idx + 1)
    if not bounds:
        raise RuntimeError(
            "这份文档里没有分页信息（既没有分页符，也没有 Word 记录的分页位置），没法按页拆。\n"
            "  办法一：用 Word/WPS 打开后「另存为」一次（会写入分页位置），再来按页拆；\n"
            "  办法二：改用 3 号标记模式——在要断开的地方单独留一行「拆分」，按标记拆。")
    return sorted({b for b in bounds})


def _points_pages(chunks: list[str], pages: list[int]) -> list[tuple[int, str]]:
    """在第 N 页结束处断开（即第 N+1 页的第一个内容块作为新文档开头）。"""
    bounds = _page_boundaries(chunks)
    starts: dict[int, int] = {1: 0}
    for page_no, bi in enumerate(bounds, start=2):
        starts.setdefault(page_no, bi)
    total_pages = 1 + len(bounds)
    pts: list[tuple[int, str]] = []
    for p_no in sorted({x for x in pages if x >= 1}):
        if p_no >= total_pages:
            continue
        bi = starts.get(p_no + 1)
        if bi is not None and 0 < bi < len(chunks):
            pts.append((bi, f"第{p_no}页后", "page"))
    pts = [(a, b) for a, b, _k in _dedupe_points(pts)]
    if not pts:
        raise RuntimeError(
            f"页码超出范围：这份文档大约 {total_pages} 页，你给的是 {pages}。\n"
            "  想整份不拆就直接用目录扫描；想按内容拆就用 1 号或 3 号模式。")
    return pts


def _points_marker(chunks: list[str], marks: list[str]) -> list[tuple[int, str, bool]]:
    pts: list[tuple[int, str, bool]] = []
    for idx, ch in enumerate(chunks):
        txt = _chunk_text(ch)
        low = txt.lower()
        hit = next((m for m in marks if m and m.lower() in low), None)
        if hit:
            # 命名用标记后面那一段的文字（那才是这段内容的标题），标记段本身不进正文
            nxt = _chunk_text(chunks[idx + 1]) if idx + 1 < len(chunks) else ""
            pts.append((idx, (nxt or txt)[:20], True))
    return pts


def _write_body_copy(src: Path, body_xml: bytes, out: Path) -> None:
    part = out.parent / (out.name + ".part")
    try:
        with zipfile.ZipFile(src) as zin, zipfile.ZipFile(part, "w", zipfile.ZIP_DEFLATED) as zout:
            for item in zin.infolist():
                data = zin.read(item.filename)
                if item.filename == "word/document.xml":
                    data = body_xml
                zout.writestr(item, data)
        os.replace(part, out)
    except BaseException:
        try:
            if part.exists():
                part.unlink()
        except OSError:
            pass
        raise


_COM_SPLIT_PS = r"""param([string]$In,[string]$OutDir,[string]$Pages,[string]$Prefix)
# 用 Word / WPS 自己数页、自己定位页首，再按段导出 .docx。
# 为什么非得这么干：.docx 里的"页"是 Word 排版排出来的，文件里常常一个分页符都没有，
# 只看 XML 就会得出"这份文档没有分页信息"——可它在 Word 里明明 6 页。
[Console]::OutputEncoding = [Text.Encoding]::UTF8
$ErrorActionPreference = 'Stop'

function Emit([string]$code, [string]$msg) {
    [Console]::Out.WriteLine('SPLITERR|' + $code + '|' + $msg)
    exit 4
}

$app = $null
foreach ($prog in @('Word.Application', 'KWps.Application', 'Kwps.Application')) {
    try { $app = New-Object -ComObject $prog; break } catch { $app = $null }
}
if (-not $app) { Emit 'NoApp' '这台机器上没装 Word / WPS，按真实分页拆需要它' }

$doc = $null
try {
    try { $app.Visible = $false } catch {}
    try { $app.DisplayAlerts = 0 } catch {}
    $doc = $app.Documents.Open($In, $false, $true)     # ConfirmConversions, ReadOnly
    try { $doc.Repaginate() } catch {}
    $total = [int]$doc.ComputeStatistics(2)            # wdStatisticPages
    if ($total -lt 1) { Emit 'NoPages' '这份文档数不出页数' }

    $starts = New-Object 'System.Collections.Generic.List[int]'
    for ($i = 1; $i -le $total; $i++) {
        $r = $doc.GoTo(1, 1, $i)                       # wdGoToPage, wdGoToAbsolute
        $starts.Add([int]$r.Start)
    }
    $starts[0] = 0

    $cuts = @()
    if ($Pages -and $Pages.Trim().Length -gt 0) {
        $cuts = @($Pages -split '[,，、;；\s]+' | Where-Object { $_ -match '^\d+$' } |
                  ForEach-Object { [int]$_ } | Sort-Object -Unique)
    } else {
        $cuts = @(1..($total - 1))
    }

    $acc = New-Object 'System.Collections.Generic.List[int]'
    $acc.Add(0)
    foreach ($c in $cuts) {
        if ($c -ge 1 -and $c -lt $total) { $acc.Add($starts[$c]) }
    }
    if ($acc.Count -le 1) { Emit 'NoPages' ('给的第几页超出了范围（这份文档共 ' + $total + ' 页）') }

    $idx = 0
    for ($k = 0; $k -lt $acc.Count; $k++) {
        $s = $acc[$k]
        if ($k + 1 -lt $acc.Count) { $e = $acc[$k + 1] } else { $e = [int]$doc.Content.End }
        if ($e -le $s) { continue }
        $idx++
        $src = $doc.Range($s, $e)
        $new = $app.Documents.Add()
        $new.PageSetup.TopMargin = $doc.PageSetup.TopMargin
        $new.PageSetup.BottomMargin = $doc.PageSetup.BottomMargin
        $new.PageSetup.LeftMargin = $doc.PageSetup.LeftMargin
        $new.PageSetup.RightMargin = $doc.PageSetup.RightMargin
        $new.PageSetup.PaperSize = $doc.PageSetup.PaperSize
        $new.Content.FormattedText = $src.FormattedText
        $name = ('{0}_{1:d2}.docx' -f $Prefix, $idx)
        $out = Join-Path $OutDir $name
        try { $new.SaveAs2($out, 12) } catch { $new.SaveAs($out, 12) }   # 12 = wdFormatXMLDocument
        $new.Close(0)
    }
    [Console]::Out.WriteLine('SPLITDONE|' + $idx + '|' + $total)
} catch {
    Emit 'SplitFail' $_.Exception.Message
} finally {
    if ($doc) { try { $doc.Close(0) } catch {} }
    if ($app) { try { $app.Quit() } catch {} }
}
"""


def _split_docx_by_com(src: Path, out_dir: Path, pages: list[int], prefix: str) -> None:
    """让 Word / WPS 自己数页、自己切：XML 里没写分页位置时走这条路。"""
    out_dir.mkdir(parents=True, exist_ok=True)
    good, out = _run_ps(_COM_SPLIT_PS, {
        "In": str(src), "OutDir": str(out_dir),
        "Pages": ",".join(str(p) for p in pages), "Prefix": prefix,
    })
    err = next((ln.strip() for ln in (out or "").splitlines() if ln.strip().startswith("SPLITERR|")), "")
    done = next((ln.strip() for ln in (out or "").splitlines() if ln.strip().startswith("SPLITDONE|")), "")
    if err or not done:
        parts = (err or "SPLITERR|SplitFail|拆分没成功").split("|")
        code = parts[1] if len(parts) > 1 else ""
        why = parts[2] if len(parts) > 2 else ""
        msg = {
            "NoApp": "这台机器上没装 Word / WPS，按真实分页拆需要它",
            "NoPages": "这份文档数不出分页（或者你填的页超范围了）",
        }.get(code, why or "拆分没成功")
        die(msg)
    n = int(done.split("|")[1])
    total = done.split("|")[2] if len(done.split("|")) > 2 else "?"
    ok(f"拆出 {n} 个文档（这份文档共 {total} 页，按 Word 自己的分页切）")
    info(f"位置：{out_dir}")
    open_out(out_dir)


def cmd_word_split(args) -> None:
    src = Path(args.file).expanduser().resolve()
    if not src.exists():
        die(f"文件不存在：{src}")
    if src.suffix.lower() != ".docx":
        die("只支持 .docx（.doc 请先用 Word 另存为 .docx）")
    if src.stat().st_size == 0:
        die(f"{src.name} 是 0 字节的空文件，没法拆（重新复制一份原文件）")
    try:
        with open(src, "rb") as fh:
            head = fh.read(8)
    except OSError as exc:
        die(f"读不了这个文件：{exc}")
    if head[:4] == b"\xd0\xcf\x11\xe0":
        die(f"{src.name} 不是正常 .docx：\n"
            "   · 它是旧版 .doc（或改了扩展名的文件）→ 用 Word 打开后「另存为 .docx」\n"
            "   · 它加过打开密码 → 先用 [8] 点 1 去掉密码，再拆分")
    if head[:2] != b"PK":
        die(f"{src.name} 内容不是 .docx（文件头 {head[:4].hex()}）——多半是扩展名被改过，"
            "或文件没复制完/下载不完整")

    mode = getattr(args, "mode", "auto")
    out_dir = Path(args.out).expanduser().resolve() if args.out else src.parent / f"{src.stem}_拆分"
    prefix = getattr(args, "prefix", None) or src.stem

    xml = None
    try:
        with zipfile.ZipFile(src) as z:
            if "word/document.xml" not in z.namelist():
                die("这不是有效的 .docx（缺少 word/document.xml）")
            xml = z.read("word/document.xml").decode("utf-8", "ignore")
        head, chunks, tail = _docx_pieces(xml)
    except Exception as exc:
        die(f"读取文档失败：{exc}")

    # 末尾的页面设置单独拿出来，每份都带上，避免每段版式跑偏
    sect = ""
    if chunks and chunks[-1].lstrip().startswith("<w:sectPr"):
        sect = chunks.pop()

    if not chunks:
        die("文档是空的，没什么可拆")

    # 一行里并排写了两个篇名的，先劈成两段，后面所有下标才对得上
    chunks = _explode_multi_part(chunks)

    keep_marker = getattr(args, "keep_marker", False)
    drops: dict[int, bool] = {}

    if mode == "auto":
        pts = _points_auto(chunks)
        for i, _n, kind in pts:
            if kind == "pg":
                drops[i] = True      # 页码那一行不留在新文档开头
        if not pts:
            die("没找到可用的拆分点。\n"
                "  自动模式认这几种开头：\n"
                "    · 每份开头的大号字标题行 / 用了「标题1、标题2」样式的行\n"
                "    · 「第一卷 / 第二章 / 第三部」这类卷号，或「北漠篇《水光之断》」这类篇名\n"
                "    · 「附件1 / 附件二」这类附件抬头\n"
                "    · 页码重新从 1 开始编号的地方\n"
                "    · 反复出现的同结构表格表头\n"
                "  都不占的话，用 2 号按页码拆，或在要断开处单独留一行「拆分」用 3 号拆。")
        points = [(i, name) for i, name, _k in pts]
    elif mode == "pages":
        want = list(getattr(args, "pages_list", None) or [])
        try:
            if not want:
                # 没给页码 = 每页拆一份
                bounds = _page_boundaries(chunks)
                if not bounds:
                    raise RuntimeError("这份文档里没有分页符，按页拆只能拆出 1 份（原样一份）。\n"
                                       "   想按内容拆就用「自动」或「按标记」，或者在要断开的地方插一个分页符再来。")
                want = list(range(1, 1 + len(bounds)))
            points = _points_pages(chunks, want)
        except RuntimeError as exc:
            # .docx 里常常根本没写分页位置（WPS 存的多半如此），可它在 Word 里明明是有页的。
            # 这时候别再讲道理了，直接让 Word / WPS 自己数页自己切。
            if IS_WIN:
                if _office_com_state()[0]:
                    print(" 这份文档里没写分页位置，改用 Word / WPS 按真实分页拆…")
                    _split_docx_by_com(src, out_dir, want, prefix)
                    return
                die("这份文档里没写分页位置。\n"
                    "   Word 里的「页」是排版排出来的，文件里可能一个分页符都没有，光看文件看不出来。\n"
                    "   这台机器上又没装 Word / WPS，所以没法按真实页拆：\n"
                    "   · 装了 Word 或 WPS 再点一次就行（会按它数出来的真实页数切）；\n"
                    "   · 或者改用「自动」「按标记」模式拆。")
            die(str(exc))
    else:
        marks = getattr(args, "marks_list", None) or ["拆分"]
        mp = _points_marker(chunks, marks)
        if not mp:
            die(f"没找到标记：{marks}\n"
                "  标记就是你自己在文档里留的那行字，比如「拆分」「*15$」「857/」。")
        points = [(i, n) for i, n, _ in mp]
        for i, _n, drop in mp:
            drops[i] = drop and not keep_marker

    starts = [0] + [i for i, _ in points if 0 < i < len(chunks)]
    # 两个篇名紧挨着（中间一个字都没有）时，前一篇会拆出一个只有标题的空壳文件。
    # 这种碎片没有任何意义，直接把那个拆分点作废，标题跟着并入上一份结尾。
    if len(starts) > 2:
        kept = [starts[0]]
        for st in starts[1:]:
            if st - kept[-1] <= 1:
                continue
            kept.append(st)
        starts = kept
    segs: list[tuple[int, int, str]] = []
    for k, st in enumerate(starts):
        ed = starts[k + 1] if k + 1 < len(starts) else len(chunks)
        label = ""
        for i, name in points:
            if i == st:
                label = name
                break
        segs.append((st, ed, label))

    out_dir.mkdir(parents=True, exist_ok=True)
    print(f"共 {len(chunks)} 个内容块，将拆成 {len(segs)} 个文档：")
    made: list[Path] = []
    for k, (st, ed, label) in enumerate(segs, start=1):
        pieces = [chunks[i] for i in range(st, ed) if not drops.get(i)]
        while pieces and _is_pagebreak_only(pieces[0]):
            pieces.pop(0)
        while pieces and _is_pagebreak_only(pieces[-1]):
            pieces.pop()
        if pieces:
            pieces[0] = _strip_leading_break(pieces[0])
            pieces[-1] = _strip_trailing_break(pieces[-1])
        body = "".join(pieces)
        if not body.strip():
            warn(f"第 {k} 段是空的，跳过")
            continue
        seq = f"{k:02d}"
        name = _safe_name(label, "") if getattr(args, "name_by_mark", False) else ""
        fname = f"{prefix}_{seq}{'_' + name if name else ''}.docx"
        out = out_dir / fname
        if out.exists():
            out = unique_path(out)
        _write_body_copy(src, (head + body + sect + tail).encode("utf-8"), out)
        _verify_docx(out)
        made.append(out)
        print(f"  {k:>2}. {out.name}  （{ed - st} 个内容块，{human_size(out.stat().st_size)}）")

    ok(f"拆出 {len(made)} 个文档")
    info(f"位置：{out_dir}")
    if made:
        open_out(out_dir)
    if len(made) == 1:
        warn("只拆出 1 个文档，说明只找到 1 个拆分点——检查拆分标记/页码是否合适")


def _same_path(a: Path, b: Path) -> bool:
    try:
        return a.resolve() == b.resolve()
    except Exception:
        return str(a) == str(b)


def _merge_output_path(first: Path, out_arg, ext: str) -> Path:
    """合并结果的落盘位置（Word/Excel/PDF 共用）。

    - 没指定输出：放到第一个源文件旁边，文件名沿用第一份（xxx_合并.ext），撞名自动避让；
    - 指定成一个已存在的文件夹：放进该文件夹并使用默认文件名，别把文件夹名当成文件名；
    - 指定成文件路径：原样返回（缺扩展名由各格式调用方补全）。
    """
    default_name = f"{first.stem}_{_on('合并', 'Merged')}{ext}"
    if out_arg:
        out = Path(out_arg).expanduser().resolve()
        if out.is_dir():
            return unique_path(out / default_name)
        return out
    return unique_path(first.parent / default_name)


def cmd_word(args) -> None:
    kind = getattr(args, "kind", None) or "word"
    order_path = _order_file(args.order_file)
    items = _stage_load(kind, order_path)
    action = args.word_action

    if action is None:
        print("用法：filetool word {add|list|move|up|down|remove|merge} …")
        print("  add    把 .docx 加入中转站（可给文件夹）")
        print("  list   查看当前顺序")
        print("  move/up/down/remove  调整顺序")
        print("  merge  按顺序合并成一个 docx")
        return

    if action == "add":
        if not args.files:
            die("请给出要加入中转站的文件或文件夹")
        added = 0
        for raw in args.files:
            p = Path(raw).expanduser().resolve()
            if not p.exists():
                print(f"  [跳过] 不存在：{raw}")
                continue
            if p.is_dir():
                found = sorted([f for f in p.iterdir()
                                if f.suffix.lower() in _KIND_EXT[kind] + ((".doc",) if kind == "word" else ())],
                               key=lambda x: natural_key(x.name))
                for f in found:
                    if f.suffix.lower() == ".doc":
                        print(f"  [跳过] {f.name} 是旧版 .doc，请先另存为 .docx")
                        continue
                    if any(_same_path(f, x) for x in items):
                        print(f"  [已在中转站] {f.name}")
                        continue
                    items.append(f)
                    added += 1
            elif p.suffix.lower() == ".doc":
                print(f"  [跳过] {p.name} 是旧版 .doc，请先另存为 .docx")
            elif p.suffix.lower() in _KIND_EXT[kind]:
                if any(_same_path(p, x) for x in items):
                    print(f"  [已在中转站] {p.name}")
                else:
                    items.append(p)
                    added += 1
            else:
                print(f"  [跳过] 不是 {_KIND_NAME[kind]} 文件：{p.name}")
        _stage_save(kind, order_path, items)
        ok(f"已加入 {added} 个文件，{_KIND_NAME[kind]} 区现有 {len(items)} 个")
        _print_stage_all(order_path, kind)

    elif action == "list":
        print(f"中转站（{order_path}）：")
        _print_stage_all(order_path, None if getattr(args, "all", False) is False else None)

    elif action in ("move", "up", "down", "remove"):
        if not items:
            die("中转站是空的")
        if action == "move":
            if args.pos is None or args.pos2 is None:
                die("用法：word move <原序号> <新序号>")
            src, dst = args.pos, args.pos2
            if not (1 <= src <= len(items) and 1 <= dst <= len(items)):
                die(f"序号超出范围（1~{len(items)}）")
            item = items.pop(src - 1)
            items.insert(dst - 1, item)
            print(f"  已把 {item.name} 移到第 {dst} 位")
        elif action in ("up", "down"):
            if args.pos is None:
                die(f"用法：word {action} <序号>")
            idx = args.pos - 1
            if not (0 <= idx < len(items)):
                die(f"序号超出范围（1~{len(items)}）")
            new_idx = idx - 1 if action == "up" else idx + 1
            if not (0 <= new_idx < len(items)):
                warn("已经在边界，没有移动")
            else:
                items[idx], items[new_idx] = items[new_idx], items[idx]
                print(f"  {items[new_idx].name} 现在位于第 {new_idx + 1} 位")
        else:
            if args.all:
                items = []
                print("  已清空中转站")
            else:
                if args.pos is None and not getattr(args, "pos_raw", None):
                    die("用法：word remove <序号> 或 word remove --all")
                raw = getattr(args, "pos_raw", None)
                if raw is None:
                    p_ = args.pos
                    if isinstance(p_, (list, tuple)):
                        raw = " ".join(str(x) for x in p_) if p_ else None
                    elif p_ is None:
                        raw = None
                    else:
                        raw = str(p_)
                if raw is None:
                    die("用法：word remove <序号> 或 word remove --all")
                try:
                    idxs = _parse_positions(str(raw), len(items))
                except ValueError as exc:
                    die(str(exc))
                if not idxs:
                    die("没有可移除的序号")
                names = [items[i - 1].name for i in idxs]
                for i in sorted(idxs, reverse=True):
                    items.pop(i - 1)
                print(f"  已移除 {len(idxs)} 个：" + "、".join(names))
        _stage_save(kind, order_path, items)
        _print_stage_all(order_path, kind)

    elif action == "merge":
        if args.files:
            chosen = [Path(p).expanduser().resolve() for p in args.files]
        elif args.order_file and Path(args.order_file).expanduser().exists():
            chosen = _stage_load(kind, Path(args.order_file).expanduser().resolve())
        else:
            chosen = items
        if len(chosen) < 2:
            die(f"至少需要 2 个{_KIND_NAME[kind]}。先放进中转站排好序，或用 --files 指定")
        missing = [p for p in chosen if not p.exists()]
        if missing:
            die(f"以下文件不存在：{missing[0]}")
        bad_ext = [p for p in chosen if p.suffix.lower() not in _KIND_EXT[kind]]
        if bad_ext:
            die(f"这个区只收 {_KIND_NAME[kind]}：" + " / ".join(_KIND_EXT[kind])
                + f"，挑错了：{bad_ext[0].name}")
        if kind == "xlsx":
            cmd_xlsx_merge(argparse.Namespace(paths=[str(p) for p in chosen],
                                              out=args.out, no_src=False, mode="append"))
            return
        if kind == "pdf":
            cmd_pdf_merge(argparse.Namespace(paths=[str(p) for p in chosen], out=args.out))
            return

        print("合并顺序：")
        for i, p in enumerate(chosen, start=1):
            size = human_size(p.stat().st_size)
            print(f"  {i:>2}. {p.name}  ({size})")

        if args.dry_run:
            warn("预览模式，未生成文件。去掉 --dry-run 即开始合并")
            return

        # 默认放第一个源文件旁边、沿用源名（xxx_合并.docx）；指定成文件夹时在里面命名。
        out = _merge_output_path(chosen[0], args.out, ".docx")
        # 用户常只写"合并"两字：没有 .docx 后缀 Word 就打不开，这里自动补上
        low = out.suffix.lower()
        if low != ".docx":
            out = out.with_suffix(".docx") if low else out.with_name(out.name + ".docx")
            print(f"  （输出名已自动补成 {out.name}）")
        out.parent.mkdir(parents=True, exist_ok=True)
        print()
        t0 = time.time()
        backend = _merge_docx_files(chosen, out)

        # 自检：重新打开，确认结构和段落数
        try:
            import xml.etree.ElementTree as ET

            with zipfile.ZipFile(out) as z:
                root = ET.fromstring(z.read("word/document.xml"))
                paras = sum(1 for _ in root.iter(f"{{{W_NS}}}p"))
            ok("合并完成")
            info(f"输出：{out}")
            info(f"大小：{human_size(out.stat().st_size)}，段落：{paras} 个，耗时 {time.time() - t0:.2f} 秒")
            open_out(out)
            warn("样式/页眉页脚沿用第一份文档；如需 100% 保留各自样式，执行 pip install docxcompose 后重试")
        except Exception as exc:
            try:
                if out.exists() and out.stat().st_size < 4096:
                    out.unlink()
            except OSError:
                pass
            die(f"生成的文件自检失败：{_explain_error(exc)}（{exc}）\n"
                "  （这份坏文件已删掉，免得后面拿它去拆分又报错。换个输出名或缩短文件名再试）")

    elif action == "split":
        cmd_word_split(args)

    else:
        die(f"未知操作：{action}")


def _minimal_docx(path: Path, text: str) -> None:
    """不依赖 python-docx，手写一份最小可用的 docx，用于自检 Word 合并。"""
    ct = (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
        '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
        '<Default Extension="xml" ContentType="application/xml"/>'
        '<Override PartName="/word/document.xml" '
        'ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>'
        "</Types>"
    )
    rels = (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
        '<Relationship Id="rId1" '
        'Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" '
        'Target="word/document.xml"/></Relationships>'
    )
    doc = (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        f'<w:document xmlns:w="{W_NS}"><w:body>'
        f"<w:p><w:r><w:t>{text}</w:t></w:r></w:p>"
        '<w:sectPr><w:pgSz w:w="12240" w:h="15840"/></w:sectPr>'
        "</w:body></w:document>"
    )
    with zipfile.ZipFile(path, "w", zipfile.ZIP_DEFLATED) as z:
        z.writestr("[Content_Types].xml", ct)
        z.writestr("_rels/.rels", rels)
        z.writestr("word/document.xml", doc)


def _split_fixture(path: Path) -> None:
    """自检用：三张重复表头的表格 + 一个标记行 + 一个分页符，覆盖三种拆分模式。"""
    def para(t: str, pb: bool = False) -> str:
        br = '<w:br w:type="page"/>' if pb else ""
        return f"<w:p><w:r>{br}<w:t>{t}</w:t></w:r></w:p>"

    def table(rows: list[list[str]]) -> str:
        cells = "".join(
            "<w:tr>" + "".join(
                f"<w:tc><w:p><w:r><w:t>{c}</w:t></w:r></w:p></w:tc>" for c in row)
            + "</w:tr>" for row in rows)
        return f"<w:tbl><w:tblPr/>{cells}</w:tbl>"

    head = ["姓名", "岗位", "到岗"]
    body = [para("自检样张"),
            table([head, ["甲", "技术", "1月"], ["乙", "财务", "2月"]]),
            table([head, ["丙", "技术", "3月"], ["丁", "财务", "4月"]]),
            table([head, ["戊", "技术", "5月"], ["己", "财务", "6月"]]),
            para("第二卷 说明", True),
            para("*15$"),
            para("标记后的内容")]

    ct = ('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
          '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
          '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
          '<Default Extension="xml" ContentType="application/xml"/>'
          '<Override PartName="/word/document.xml" '
          'ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>')
    rels = ('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
            '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
            '<Relationship Id="rId1" '
            'Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" '
            'Target="word/document.xml"/></Relationships>')
    doc = ('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
           f'<w:document xmlns:w="{W_NS}"><w:body>' + "".join(body)
           + '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/></w:sectPr></w:body></w:document>')
    with zipfile.ZipFile(path, "w", zipfile.ZIP_DEFLATED) as z:
        z.writestr("[Content_Types].xml", ct)
        z.writestr("_rels/.rels", rels)
        z.writestr("word/document.xml", doc)


def cmd_doctor(args) -> None:
    """把每个功能在临时目录里真跑一遍，跑完清干净；任何一台机器先跑它。"""
    import platform as pf

    results: list[tuple[str, bool, str]] = []

    def check(name: str, fn) -> None:
        keep_stdin = sys.stdin
        sys.stdin = io.StringIO("")      # 自检期间不抢你的键盘，也不许任何功能弹输入
        try:
            buf = io.StringIO()
            with contextlib.redirect_stdout(buf):      # 自检过程静音，通过的不刷屏
                detail = fn()
            results.append((name, True, detail or "正常"))
        except _BackStep:
            results.append((name, False, "_BackStep: 自检里出现了交互式提问（说明这个功能没做到全自动）"))
        except Exception as exc:
            results.append((name, False, f"{type(exc).__name__}: {exc}"))
        finally:
            sys.stdin = keep_stdin

    print("=" * 70)
    print(" filetool 一键体检")
    print("=" * 70)
    print(f" 系统：{pf.platform()}  |  Python {pf.python_version()}  |  {sys.executable}")
    print("-" * 70)

    tmp = Path(tempfile.mkdtemp(prefix="filetool_doctor_"))
    try:
        # 1 版本
        def t_version():
            if sys.version_info < (3, 8):
                raise RuntimeError("需要 Python 3.8 或更高版本")
            return f"Python {pf.python_version()}"

        check("Python 版本 ≥ 3.8", t_version)

        # 2 中文文件名 + 读写权限
        def t_chinese():
            probe = tmp / "中文目录" / "中文文件.txt"
            probe.parent.mkdir(parents=True, exist_ok=True)
            probe.write_text("中文内容测试", encoding="utf-8")
            got = probe.read_text(encoding="utf-8")
            if got != "中文内容测试":
                raise RuntimeError("读写后内容不一致")
            return "中文路径/文件名读写正常"

        check("中文文件名与读写权限", t_chinese)

        # 3 Excel 生成 + 回读
        def t_xlsx():
            f = tmp / "自检.xlsx"
            backend = write_xlsx(f, [("表1", [["项目", "值"], ["文件数", 42]])])
            rows = read_xlsx_rows(f)
            if rows[1][1] != "42":
                raise RuntimeError(f"回读内容不对：{rows[1]}")
            return f"生成与回读正常（后端：{backend}）"

        check("Excel 生成 / 读取", t_xlsx)

        # 4 编码探测
        def t_enc():
            gbk = "姓名,部门\n张三,财务\n".encode("gbk")
            e1, _ = detect_encoding(gbk)
            e2, _ = detect_encoding("中文 UTF-8".encode("utf-8"))
            e3, _ = detect_encoding("UTF16".encode("utf-16-le"))
            if e1 not in ("gb18030", "gbk") or e2 != "utf-8" or "utf-16" not in e3:
                raise RuntimeError(f"识别结果异常：{e1}/{e2}/{e3}")
            return f"GBK→{e1}  UTF-8→{e2}  UTF-16→{e3}"

        check("编码自动识别", t_enc)

        # 5 批量重命名 + 撤销
        def t_rename():
            d = tmp / "改名"
            d.mkdir(exist_ok=True)
            for i in range(1, 4):
                (d / f"旧{i}.txt").write_text(str(i), encoding="utf-8")
            files = sorted(d.glob("*.txt"), key=lambda x: natural_key(x.name))
            pairs = [(f, f.with_name(f"{i:03d}.txt")) for i, f in enumerate(files, start=1)]
            log = _apply_rename(d, pairs, dry_run=False)
            names = sorted(p.name for p in d.glob("*.txt"))
            if names != ["001.txt", "002.txt", "003.txt"]:
                raise RuntimeError(f"改名结果不对：{names}")
            data = json.loads(log.read_text(encoding="utf-8"))
            back = [(d / new, d / old) for old, new in data["pairs"]]
            _apply_rename(d, back, dry_run=False)
            if sorted(p.name for p in d.glob("*.txt")) != ["旧1.txt", "旧2.txt", "旧3.txt"]:
                raise RuntimeError("撤销没还原回去")
            return "改名与撤销都能用"

        check("批量重命名 / 撤销", t_rename)

        # 6 新建文件夹
        def t_mkdir():
            d = tmp / "建夹"
            _create_dirs(d, ["001", "002", "003", "2026年/01月"], apply=True, log=False, quiet=True)
            want = [d / "001", d / "002", d / "003", d / "2026年" / "01月"]
            if not all(x.is_dir() for x in want):
                raise RuntimeError("有目录没建出来")
            return "递增与多级目录都能建"

        check("批量新建文件夹", t_mkdir)

        # 7 加密 + 解密 + 错密码
        def t_crypt():
            src = tmp / "待加密.txt"
            raw = "机密内容" * 200
            src.write_text(raw, encoding="utf-8")
            dst = tmp / "待加密.txt.toolenc"
            toolenc_encrypt(src, dst, "Doctor123", src.name)
            if not dst.exists() or dst.stat().st_size == 0:
                raise RuntimeError("加密产物为空")
            out_path, _flags = toolenc_decrypt(dst, tmp / "解密", "Doctor123")
            if out_path.read_text(encoding="utf-8") != raw:
                raise RuntimeError("解密内容与原文不一致")
            try:
                toolenc_decrypt(dst, tmp / "错密码", "WrongPass")
                raise RuntimeError("错误密码竟然解开了")
            except ValueError:
                pass
            toolenc_verify(dst, "Doctor123")
            try:
                toolenc_verify(dst, "WrongPass")
                raise RuntimeError("错误的密码通过了完整性校验")
            except ValueError:
                pass
            extra = ""
            if IS_WIN:
                ok, why = _bcrypt_probe(bytes(range(32)))
                if ok:
                    extra = "；硬件加速 可用"
                else:
                    note = globals().get("_LAST_ECB_ERR") or why
                    extra = f"；硬件加速 不可用（{note}）"
            return f"加密/解密一致，包完整性校验可用（引擎：{fast_engine_label()}{extra}）"

        check("密码加密 / 解密", t_crypt)

        # 上锁 / 解锁（形式锁）

        # Office 文档打开密码
        def t_docpw():
            d = tmp / "docpw"
            d.mkdir(exist_ok=True)
            f = d / "合同.docx"
            _minimal_docx(f, "合同正文")
            raw = f.read_bytes()
            blob = _doc_agile_encrypt(raw, "Doctor123")
            streams = _doc_cfb_read(blob)
            back = _doc_agile_decrypt(streams["EncryptionInfo"], streams["EncryptedPackage"], "Doctor123")
            if back != raw:
                raise RuntimeError("加密码后解不回来")
            try:
                _doc_agile_decrypt(streams["EncryptionInfo"], streams["EncryptedPackage"], "WrongPass")
                raise RuntimeError("错误密码竟然解开了")
            except ValueError:
                pass
            return "加打开密码 → 正确密码可还原 → 错误密码被拒（Word/WPS 标准格式）"

        check("文档打开密码", t_docpw)

        # 8 Word 合并
        def t_merge():
            d = tmp / "word"
            d.mkdir(exist_ok=True)
            _minimal_docx(d / "a.docx", "第一份")
            _minimal_docx(d / "b.docx", "第二份")
            out = d / "合并.docx"
            backend = _merge_docx_files([d / "a.docx", d / "b.docx"], out)
            with zipfile.ZipFile(out) as z:
                xml = z.read("word/document.xml").decode("utf-8")
                rels = z.read("word/_rels/document.xml.rels").decode("utf-8")
            if "第一份" not in xml or "第二份" not in xml:
                raise RuntimeError("合并后正文缺失")
            if "ns0:" in rels:
                raise RuntimeError("rels 命名空间异常（Word 会打不开）")
            return f"正文/分页/结构正常（{backend}）"

        check("Word 合并", t_merge)


        # 10 Word 拆分（三种模式）
        def t_split():
            import contextlib
            import io

            d = tmp / "拆分"
            d.mkdir(exist_ok=True)
            src = d / "样张.docx"
            _split_fixture(src)

            cases = [
                ("auto", dict(mode="auto", pages_list=None, marks_list=None), 3, "重复表头自动分段"),
                ("pages", dict(mode="pages", pages_list=[1], marks_list=None), 2, "按页码断开"),
                ("marker", dict(mode="marker", pages_list=None, marks_list=["*15$"]), 2, "按标记断开"),
            ]
            got = []
            for name, kw, want, desc in cases:
                outdir = d / name
                ns = argparse.Namespace(file=str(src), out=str(outdir), prefix=name,
                                        keep_marker=False, name_by_mark=False, **kw)
                buf = io.StringIO()
                with contextlib.redirect_stdout(buf):
                    cmd_word_split(ns)
                made = sorted(outdir.glob("*.docx"))
                if len(made) != want:
                    raise RuntimeError(f"{desc}：应该拆出 {want} 份，实际 {len(made)} 份")
                for f in made:
                    with zipfile.ZipFile(f) as z:
                        if z.testzip() is not None:
                            raise RuntimeError(f"拆出的 {f.name} 已损坏")
                        if "word/document.xml" not in z.namelist():
                            raise RuntimeError(f"拆出的 {f.name} 缺正文")
                got.append(f"{desc} {want} 份")
            marker_out = sorted((d / "marker").glob("*.docx"))
            with zipfile.ZipFile(marker_out[0]) as z:
                if "*15$" in z.read("word/document.xml").decode("utf-8"):
                    raise RuntimeError("标记行没有被剔除")
            return "、".join(got) + "；标记行已剔除"


        def t_fill():
            d = tmp / "互填"
            d.mkdir(exist_ok=True)
            src = d / "台账.docx"

            def cell(t):
                return f"<w:tc><w:p><w:r><w:t>{t}</w:t></w:r></w:p></w:tc>"

            def table(rows):
                trs = "".join("<w:tr>" + "".join(cell(c) for c in r) + "</w:tr>" for r in rows)
                return "<w:tbl><w:tblPr/><w:tblGrid/>" + trs + "</w:tbl>"

            _write_docx_with_body(src, table([["序号", "责任人"], ["1", "张伟"], ["2", "李娜"]])
                                  + "<w:p/>" + table([["序 号", "责任人"], ["3", "王强"]]))
            xls = d / "out.xlsx"
            cmd_fill(argparse.Namespace(file=str(src), out=str(xls), headers=None,
                                        map="号码=序号,联系人=责任人", sheet=None, x2w=False))
            rows = read_table_auto(xls)
            if rows[0][:2] != ["号码", "联系人"] or len(rows) != 4:
                raise RuntimeError(f"映射/合并结果不对：{rows[:2]}，共 {len(rows)} 行")
            if [r[1] for r in rows[1:]] != ["张伟", "李娜", "王强"]:
                raise RuntimeError("跨表合并的值不对")
            doc = d / "back.docx"
            cmd_fill(argparse.Namespace(file=str(xls), out=str(doc), headers=None,
                                        map="号码=序号,联系人=责任人", sheet=None, x2w=True))
            tb = _docx_tables(doc)
            if not tb or tb[0][0][:2] != ["序号", "责任人"] or len(tb[0]) != 4:
                raise RuntimeError("Excel → Word 表格结构不对")
            return "Word→Excel 改名映射 + 跨表合并、Excel→Word 回填，双向正常"

        def t_into():
            d = tmp / "填模板"
            d.mkdir(exist_ok=True)
            src = d / "word.docx"

            def cell(t):
                return f"<w:tc><w:p><w:r><w:t>{t}</w:t></w:r></w:p></w:tc>"

            def table(rows):
                trs = "".join("<w:tr>" + "".join(cell(c) for c in r) + "</w:tr>" for r in rows)
                return "<w:tbl><w:tblPr/><w:tblGrid/>" + trs + "</w:tbl>"

            _write_docx_with_body(src, table([["序号", "责任人"], ["1", "张伟"], ["2", "李娜"]]))
            tpl = d / "模板.xlsx"
            write_xlsx(tpl, [("S", [["序号", "姓名", "备注"], ["", "", ""], ["", "", ""]])])
            cmd_fill(argparse.Namespace(file=str(src), out=str(tpl), headers=None,
                                        map="序号=序号,姓名=责任人", sheet=None, x2w=False,
                                        into=None, _noask=True))
            made = d / "模板_已填充.xlsx"
            if not made.exists():
                raise RuntimeError("没生成「模板_已填充.xlsx」")
            mrows, _mr, _mc = _xlsx_read(made)
            if (mrows[0][:2] if mrows else []) != ["序号", "姓名"]:
                raise RuntimeError("表头没按原样保留")
            if mrows[1][0] != "1" or mrows[1][1] != "张伟":
                raise RuntimeError("数据没写进表头下面第一行")
            trows, _r2, _c2 = _xlsx_read(tpl)
            if len(trows) > 1 and trows[1][1] not in ("", None):
                raise RuntimeError("模板原件被改动了")
            return "把 Word 填进已有 Excel 模板：表头保留、数据落到表头下方、原件不动"

        # Excel 合并：两张表列顺序不同也要按表头对齐
        def t_xlsxmerge():
            d = tmp / "合并表"
            d.mkdir()
            write_xlsx(d / "一.xlsx", [("S", [["姓名", "金额"], ["张三", "100"]])])
            write_xlsx(d / "二.xlsx", [("S", [["金额", "姓名"], ["200", "李四"]])])
            out = d / "总表.xlsx"
            cmd_xlsx_merge(argparse.Namespace(paths=[str(d)], out=str(out), no_src=True,
                                              mode="append"))
            rows, _r, _c = _xlsx_read(out)
            if rows[0] != ["姓名", "金额"]:
                raise RuntimeError(f"表头不对：{rows[0]}")
            got = {r[0]: r[1] for r in rows[1:]}
            if got.get("张三") != "100" or got.get("李四") != "200":
                raise RuntimeError(f"列顺序不同时没对齐到正确列：{rows}")
            return "两张表列顺序不同，也能按表头对齐合并"

        # PDF 合并 / 拆分
        def t_pdf():
            try:
                from pypdf import PdfWriter, PdfReader
            except ImportError:
                raise RuntimeError("这台机器没带 pypdf（用 文件工具箱.bat 启动才自带）")
            d = tmp / "pdf"
            d.mkdir()
            for name, n in (("甲", 3), ("乙", 2)):
                w = PdfWriter()
                for _ in range(n):
                    w.add_blank_page(width=200, height=300)
                w.write(str(d / f"{name}.pdf"))
            out = d / "合并.pdf"
            cmd_pdf_merge(argparse.Namespace(paths=[str(d / "甲.pdf"), str(d / "乙.pdf")],
                                             out=str(out)))
            if len(PdfReader(str(out)).pages) != 5:
                raise RuntimeError("合并后页数不是 5")
            sub = d / "拆"
            cmd_pdf_split(argparse.Namespace(file=str(d / "甲.pdf"), out=str(sub),
                                             pages=None, every=1))
            got = sorted(x.name for x in sub.glob("*.pdf"))
            if len(got) != 3:
                raise RuntimeError(f"拆分应出 3 份，实际 {len(got)} 份")
            return "PDF 合并 2 份=5 页；拆分 3 页=3 份"

        check("Excel 合并", t_xlsxmerge)
        check("PDF 合并 / 拆分", t_pdf)
        check("Word 拆分", t_split)
        check("Word ⇄ Excel 互填", t_fill)
        check("填进已有 Excel 模板", t_into)

        # 保险柜：装进去 → 取出来 → 内容一致 → 改动会被发现
        def t_vault():
            box = tmp / "自检柜.fvault"
            _vault_create(box, "SelfTest@2026")
            src_dir = tmp / "柜素材"
            (src_dir / "子目录").mkdir(parents=True, exist_ok=True)
            payload = os.urandom(300000)
            (src_dir / "子目录" / "数据.bin").write_bytes(payload)
            (src_dir / "说明.txt").write_text("保险柜自检", encoding="utf-8")
            _vault_add(box, "SelfTest@2026", [src_dir])
            hdr, master = _vault_load(box, "SelfTest@2026")
            if len(hdr["files"]) != 2:
                raise RuntimeError(f"柜里应有 2 个文件，实际 {len(hdr['files'])}")
            out = tmp / "柜取出"
            _vault_extract(box, master, hdr["files"], out)
            got = (out / "柜素材" / "子目录" / "数据.bin").read_bytes()
            if got != payload:
                raise RuntimeError("取出内容和原文件不一致")
            try:
                _vault_load(box, "错误密码")
            except ValueError:
                pass
            else:
                raise RuntimeError("错误密码居然能打开，加密没生效")
            return f"{len(hdr['files'])} 个文件往返一致，错密码被拒"

        check("保险柜上锁 / 解锁", t_vault)

        # 11 可选能力（只报告，不算失败）
        optim = []
        if _has_module("openpyxl"):
            optim.append("Excel 带样式")
        optim.append("AES-256 ZIP 加密")
        if find_archivers():
            optim.append(archiver_label())
        if _has_module("docxcompose"):
            optim.append("Word 高级合并")

        # 10 联网检查：源码里不应有任何网络模块
        def t_offline():
            src_text = Path(__file__).read_text(encoding="utf-8", errors="ignore")
            bad = [k for k in ("urllib", "socket", "http.client", "requests", "urlopen", "ftplib")
                   if f"import {k}" in src_text or f"from {k}" in src_text]
            if bad:
                raise RuntimeError(f"发现网络模块引用：{bad}")
            return "无任何网络调用（import 层面零联网）"

        check("离线运行", t_offline)

        # 12 OCR：Windows 上真探一次引擎，Linux/macOS 说明不适用
        def t_ocr():
            if not IS_WIN:
                return "非 Windows 系统，此功能不适用（走 Tesseract）"
            good_ocr, detail = _win_ocr_state()
            if not good_ocr:
                raise RuntimeError(detail or "系统自带识别引擎不可用")
            return detail

        check("OCR 识别引擎", t_ocr)

    finally:
        shutil.rmtree(tmp, ignore_errors=True)

    print()
    failed = [x for x in results if not x[1]]
    for name, _good, detail in failed:
        print(f"  [失败] {name}")
        print(f"         {detail}")

    if failed:
        _rule("-")
        print(f" 结果：{len(results) - len(failed)}/{len(results)} 项通过，{len(failed)} 项失败")
        print(" 把上面失败项的原文发我，我按你的环境改。")
    else:
        print(f" 结果：全部 {len(results)} 项通过，一切正常。")
    names = [n for n, _note in _capability_rows()]
    if names:
        print(" 可用能力：" + "、".join(names))
    print(f" 加密引擎：{fast_engine_label()}")
    print()
    if failed:
        sys.exit(1)


def _has_module(name: str) -> bool:
    try:
        __import__(name)
        return True
    except Exception:
        return False


# =============================================================================
# 7. 环境自检 / 交互菜单 / 命令行入口
# =============================================================================


def _aes_selftest() -> tuple[bool, str]:
    """FIPS-197 AES-256 官方测试向量自检，确认纯 Python 加密实现正确。"""
    key = bytes.fromhex("000102030405060708090a0b0c0d0e0f101112131415161718191a1b1c1d1e1f")
    plain = bytes.fromhex("00112233445566778899aabbccddeeff")
    expect = "8ea2b7ca516745bfeafc49904b496089"
    try:
        got = AES(key).encrypt_block(plain).hex()
        return got == expect, got
    except Exception as exc:
        return False, str(exc)


def _capability_rows() -> list[tuple[str, str]]:
    """只收集“确实能用”的能力，装不上的不列。"""
    rows: list[tuple[str, str]] = []
    if _aes_selftest()[0]:
        rows.append(("AES-256 加密", "压缩包、保险柜同一个引擎"))
    for mod, label, note in (
        ("openpyxl", "Excel 高级读写", "带样式、可读大表"),
        ("chardet", "编码探测", "GBK/BIG5 更准"),
        ("docxcompose", "Word 高级合并", "样式/编号/图片最完整"),
    ):
        try:
            __import__(mod)
            rows.append((label, note))
        except Exception:
            pass
    rows.append(("保险柜", "文件/文件夹上锁，开关秒级"))
    rows.append(("压缩 / 解压", "zip 与 AES-256，rar/7z 需压缩软件"))
    rows.append(("图片转格式", "jpg/png/bmp/gif/tif"))
    if find_archivers():
        rows.append((archiver_label(), "解压 rar/7z"))
    return rows

def cmd_info(args) -> None:
    import platform as pf

    _rule()
    print(f" filetool v{VERSION}  环境自检")
    _rule()
    print(f" 操作系统     ：{pf.platform()}  ({pf.machine()})")
    print(f" Python       ：{pf.python_version()}  ({sys.executable})")
    print(f" 控制台编码   ：{getattr(sys.stdout, 'encoding', '?')}")
    print(f" 文件系统编码 ：{sys.getfilesystemencoding()}")
    _rule("-")

    rows = _capability_rows()
    if rows:
        print(" 可用能力：")
        for name, note in rows:
            print(f"   √ {name:<18}{note}")
    else:
        print(" 可用能力：全部内置实现")
    _rule("-")
    print(f" 加密速度引擎 ：{fast_engine_label()}")
    print()


# =============================================================================
# 6.5 支持配置：硬件配置扫描 / 组件检测与下载清单
# =============================================================================

def _run_text(cmd: str, timeout: int = 15) -> str:
    """跑一条命令拿文本输出，失败就返回空串（支持配置里绝不允许抛异常）。"""
    try:
        cp = subprocess.run(cmd, shell=True, capture_output=True, timeout=timeout)
    except Exception:
        return ""
    raw = cp.stdout or b""
    if not raw:
        return ""
    for enc in ("utf-8", "gbk", sys.getfilesystemencoding() or "utf-8"):
        try:
            return raw.decode(enc)
        except Exception:
            continue
    return raw.decode("utf-8", errors="ignore")


def _neat(line: str) -> str:
    """Format-List 输出里冒号前的空格太多，收一收。"""
    line = line.strip().lstrip("\ufeff")
    return re.sub(r"\s{2,}:", " :", line)


def _win_list(cls: str, props: list[str], filt: str = "") -> list[str]:
    ps = f"Get-CimInstance {cls}"
    if filt:
        ps += f" -Filter '{filt}'"
    ps += " | Select-Object " + ",".join(props) + " | Format-List"
    text = _run_text(f'powershell -NoProfile -ExecutionPolicy Bypass -Command "{ps}"')
    return [_neat(x) for x in text.splitlines() if x.strip()]


def _linux_file(path: str) -> str:
    try:
        return Path(path).read_text(encoding="utf-8", errors="ignore").strip()
    except Exception:
        return ""


def collect_hardware() -> list[tuple[str, list[str]]]:
    """返回 [(板块名, 行列表)]，Windows 走 CIM，Linux 走 /proc 与 lspci。"""
    secs: list[tuple[str, list[str]]] = []
    if IS_WIN:
        secs.append(("系统", _win_list("Win32_OperatingSystem",
                                       ["Caption", "Version", "BuildNumber", "OSArchitecture",
                                        "InstallDate", "LastBootUpTime"])))
        secs.append(("电脑 / 主板", _win_list("Win32_ComputerSystem",
                                          ["Manufacturer", "Model", "TotalPhysicalMemory"]) +
                                  _win_list("Win32_BaseBoard", ["Manufacturer", "Product", "Version"])))
        secs.append(("CPU", _win_list("Win32_Processor",
                                      ["Name", "NumberOfCores", "NumberOfLogicalProcessors",
                                       "MaxClockSpeed", "SocketDesignation"])))
        secs.append(("内存条", _win_list("Win32_PhysicalMemory",
                                     ["Manufacturer", "PartNumber", "Capacity", "Speed",
                                      "MemoryType", "DeviceLocator"])))
        secs.append(("硬盘", _win_list("Win32_DiskDrive",
                                     ["Model", "Size", "InterfaceType", "MediaType",
                                      "SerialNumber", "Partitions"])))
        secs.append(("显卡", _win_list("Win32_VideoController",
                                     ["Name", "AdapterRAM", "DriverVersion", "VideoModeDescription"])))
        secs.append(("网卡", _win_list("Win32_NetworkAdapter",
                                     ["Name", "MACAddress", "AdapterType", "Speed"],
                                     filt="PhysicalAdapter=True")))
        secs.append(("BIOS", _win_list("Win32_BIOS",
                                     ["Manufacturer", "SMBIOSBIOSVersion", "ReleaseDate"])))
    else:
        cpu = ""
        cores = logical = 0
        for line in _linux_file("/proc/cpuinfo").splitlines():
            if line.startswith("model name") and not cpu:
                cpu = line.split(":", 1)[1].strip()
            elif line.startswith("cpu cores"):
                cores = int(re.sub(r"\D", "", line) or 0)
            elif line.startswith("processor"):
                logical += 1
        osrel = {}
        for line in _linux_file("/etc/os-release").splitlines():
            if "=" in line:
                k, v = line.split("=", 1)
                osrel[k] = v.strip().strip('"')
        mem_kb = 0
        for line in _linux_file("/proc/meminfo").splitlines():
            if line.startswith("MemTotal"):
                mem_kb = int(re.sub(r"\D", "", line) or 0)
        secs.append(("系统", [f"发行版 : {osrel.get('PRETTY_NAME', '?')}",
                            f"内核   : {_run_text('uname -r').strip() or _linux_file('/proc/version')[:60]}",
                            f"架构   : {_run_text('uname -m').strip()}"]))
        dmi = [
            ("厂商   ", _linux_file("/sys/class/dmi/id/sys_vendor")),
            ("型号   ", _linux_file("/sys/class/dmi/id/product_name")),
            ("主板   ", (_linux_file("/sys/class/dmi/id/board_vendor") + " " +
                       _linux_file("/sys/class/dmi/id/board_name")).strip()),
            ("BIOS   ", _linux_file("/sys/class/dmi/id/bios_version")),
        ]
        secs.append(("电脑 / 主板", [f"{k}: {v or '（读不到，虚拟机常见）'}" for k, v in dmi]))
        secs.append(("CPU", [f"型号   : {cpu or '?'}",
                            f"核心   : {cores or logical} 核 / {logical} 线程"]))
        secs.append(("内存", [f"总量   : {human_size(mem_kb * 1024)}"]))
        disks = _run_text("lsblk -d -o NAME,MODEL,SIZE,ROTA 2>/dev/null").splitlines()
        secs.append(("硬盘", [_neat(x) for x in disks[1:] if x.strip()] or ["（lsblk 不可用）"]))
        gpu = [x for x in _run_text("lspci 2>/dev/null").splitlines()
               if re.search(r"VGA|3D|Display", x, re.I)]
        secs.append(("显卡", [_neat(x) for x in gpu] or ["（lspci 不可用）"]))
        net = []
        for line in _run_text("ip -o link show 2>/dev/null").splitlines():
            m = re.match(r"\d+:\s+(\S+?):.*?state (\S+).*?link/ether (\S+)", line)
            if m:
                net.append(f"{m.group(1):<12}{'已连接' if m.group(2) == 'UP' else '未连接'}"
                           f"    MAC {m.group(3)}")
        secs.append(("网卡", net or ["（ip 命令不可用）"]))

    # 磁盘空间：两种系统都用 shutil 读，统一给"已用/总量"
    space: list[str] = []
    if IS_WIN:
        import string
        roots = [f"{c}:\\" for c in string.ascii_uppercase if os.path.exists(f"{c}:\\")]
    else:
        roots = ["/"]
        for m in ("/home", "/data", "/mnt"):
            if os.path.ismount(m):
                roots.append(m)
    for r in roots:
        try:
            u = shutil.disk_usage(r)
        except OSError:
            continue
        pct = u.used / u.total * 100 if u.total else 0
        space.append(f"{r:<6} 总 {human_size(u.total):>9} ｜ 已用 {human_size(u.used):>9}"
                     f"（{pct:.0f}%）｜ 剩 {human_size(u.free)}")
    if space:
        secs.append(("磁盘空间", space))
    return secs


def _hw_lines() -> tuple[list[str], list[tuple[str, list[str]]]]:
    import platform as pf
    t0 = time.time()
    secs = collect_hardware()
    head = [
        f"主机名 ：{pf.node()}",
        f"系统   ：{pf.system()} {pf.release()}  ({pf.machine()})",
        f"时间   ：{time.strftime('%Y-%m-%d %H:%M:%S')}",
    ]
    return head, secs


def _speed_writable(start: Path) -> Path:
    """在这块盘上找一个真能写文件的位置。盘根写不进去就用用户目录/临时目录。"""
    drive = ""
    if os.name == "nt":
        drive = start.drive or os.environ.get("SystemDrive", "C:")
    cands: list[Path] = [start]
    if os.name == "nt":
        for env in ("LOCALAPPDATA", "TEMP", "TMP"):
            v = os.environ.get(env)
            if v:
                cands.append(Path(v))
                cands.append(Path(v) / "Temp")
        cands += [Path(drive + "\\Temp"), Path(drive + "\\Users\\Public\\Documents"),
                  Path(drive + "\\Users\\Public")]
    else:
        cands += [Path.home(), Path("/tmp"), Path("/var/tmp")]
    seen = set()
    for d in cands:
        try:
            d = d.resolve()
        except Exception:
            continue
        if str(d).lower() in seen:
            continue
        seen.add(str(d).lower())
        # 只认同一块盘上的位置，不然测成了别的盘
        try:
            if drive and str(d).drive.upper() != drive.upper():
                continue
            if not drive and d.anchor != start.anchor:
                continue
        except Exception:
            pass
        try:
            d.mkdir(parents=True, exist_ok=True)
            probe = d / f".ftb_speed_probe_{os.getpid()}"
            probe.write_bytes(b"0" * 4096)
            probe.unlink()
            return d
        except Exception:
            continue
    return start


def cmd_diskspeed(args) -> None:
    """实测这块盘到底多快：顺序写、顺序读、随机读。
    用来判断"加密慢"是盘的问题还是程序的问题。"""
    import random
    target = Path(getattr(args, "path", None) or ".").expanduser()
    if target.is_file():
        target = target.parent
    target = target.resolve()
    if not target.is_dir():
        die(f"这个路径不存在：{target}")
    # 盘根常常不给普通用户写（C:\ 就写不进去），换到这块盘上能写的地方再测，
    # 测的还是同一块盘，只是不往根目录扔垃圾。
    target = _speed_writable(target)
    mb = 256
    chunk = 4 << 20
    tmp = target / f"_测速临时_{os.getpid()}.bin"
    total = mb << 20
    buf = os.urandom(chunk)
    if not (target.stat().st_dev is None):
        pass
    free = shutil.disk_usage(target).free
    if free < total * 2:
        mb = max(32, int(free / (2 << 20)))
        total = mb << 20
        warn(f"这块盘可用空间不多，只测 {mb} MB")
    print(f" 测速位置：{target}")
    print(f" 测试大小：{mb} MB（测完自动删掉临时文件）")
    print("")
    try:
        t0 = time.time()
        with open(tmp, "wb") as fh:
            written = 0
            while written < total:
                fh.write(buf[:min(chunk, total - written)])
                written += chunk
            fh.flush()
            os.fsync(fh.fileno())
        wt = time.time() - t0
        print(f" 顺序写：{total / wt / (1 << 20):6.1f} MB/s")

        t0 = time.time()
        acc = 0
        with open(tmp, "rb") as fh:
            while True:
                b = fh.read(chunk)
                if not b:
                    break
                acc += len(b)
        rt = time.time() - t0
        print(f" 顺序读：{acc / rt / (1 << 20):6.1f} MB/s")

        # 随机读：模拟一堆小文件散在盘上的情况
        n = 200
        offs = [random.randrange(0, max(1, total - 4096)) for _ in range(n)]
        t0 = time.time()
        with open(tmp, "rb") as fh:
            for o in offs:
                fh.seek(o)
                fh.read(4096)
        st = time.time() - t0
        print(f" 随机读：{n / st:6.0f} 次/秒  （每次 4KB，越小说明盘越怕零碎文件）")
    except Exception as exc:
        die(f"测不了：{exc}")
    finally:
        with contextlib.suppress(Exception):
            tmp.unlink()

    print("")
    print(" 怎么看：")
    print("  · 顺序读 150 MB/s 以上 = 盘不慢，加密慢是别的环节")
    print("  · 顺序读 30-60 MB/s   = 机械盘或 USB 2.0，就是这个上限，换热接口才有用")
    print("  · 顺序读 400 MB/s 以上 = SSD，加密再快也不该低于 200 MB/s")


def cmd_sysinfo(args) -> None:
    print()
    _rule()
    print(" 电脑配置扫描")
    _rule()
    sys.stdout.flush()
    t0 = time.time()
    head, secs = _hw_lines()
    for h in head:
        print(" " + h)
    _rule("-")
    for title, lines in secs:
        if not lines:
            continue
        print(f" [{title}]")
        for line in lines:
            print("   " + line)
        print()
    _rule("-")
    print(f" 扫描用时 {time.time() - t0:.1f} 秒")

    save = ""
    if _is_tty():
        save = _in(" 要生成配置清单吗？回车=不用，s=存成 txt：").strip().lower()
    if save == "s":
        out = Path.cwd() / f"电脑配置_{time.strftime('%Y%m%d_%H%M%S')}.txt"
        L = ["电脑配置扫描", "=" * 60] + head + [""]
        for title, lines in secs:
            if not lines:
                continue
            L.append(f"[{title}]")
            L += ["  " + x for x in lines]
            L.append("")
        out.write_text("\n".join(L) + "\n", encoding="utf-8-sig")
        ok(f"已保存：{out}")
        open_out(out, open_file=True)


# ---- 可选软件：装了能加速/扩展，不装也能用 ----
_SOFTWARE = [
    ("ImageMagick", "magick", ["C:\\Program Files\\ImageMagick-7.1.1-Q16-HDRI\\magick.exe"],
     "压缩图片质量更好",
     "https://imagemagick.org/script/download.php"),
    ("Tesseract OCR", "tesseract", ["C:\\Program Files\\Tesseract-OCR\\tesseract.exe"],
     "OCR 识别率更高",
     "https://github.com/UB-Mannheim/tesseract/wiki"),
]


def _soft_installed(exe: str | None, paths: list[str]) -> str:
    if exe:
        for name in (exe, exe + ".exe"):
            p = shutil.which(name)
            if p:
                return p
    for p in paths:
        if os.path.exists(p):
            return p
    return ""


def _win_ocr_state() -> tuple[bool, str]:
    if not IS_WIN:
        return False, ""
    ok = win_ocr_ready()
    return ok, globals().get("_WIN_OCR_DETAIL", "") or "系统自带"


def _office_com_state() -> tuple[bool, str]:
    """本机有没有能被"转 PDF"用上的 WPS / Office 导出接口。"""
    if not IS_WIN:
        return False, ""
    found = []
    try:
        import winreg
        for pid in ("Word.Application", "Excel.Application", "PowerPoint.Application",
                    "KWps.Application", "Ket.Application", "Kwpp.Application"):
            try:
                winreg.CloseKey(winreg.OpenKey(winreg.HKEY_CLASSES_ROOT, pid))
                found.append(pid)
            except OSError:
                pass
    except Exception:
        pass
    return bool(found), " / ".join(found)


def _pad(text: str, width: int) -> str:
    """按显示宽度补空格（中文算 2 格），让检测表对齐。"""
    import unicodedata
    w = sum(2 if unicodedata.east_asian_width(ch) in "WF" else 1 for ch in text)
    return text + " " * max(0, width - w)


def _env_rows() -> list[tuple[str, str, str, str, str, str]]:
    """(名称, 用途, 状态, 官网, 详情, 修法)

    只看“这个工具箱自己能不能跑起来”：哪个内核没加载上、哪个功能没启用。
    不是检查电脑上装了哪些可选软件 —— 那些不装也不影响用，列出来只会吓人。
    """
    rows: list[tuple[str, str, str, str, str, str]] = []

    def add(name, use, state, where, hint="", url=""):
        rows.append((name, use, state, url, where, hint))

    # 1 程序目录可写（缓存、临时文件都落这）
    base = Path(sys.executable).parent if getattr(sys, "frozen", False) else Path(__file__).parent
    try:
        t = base / f".wchk_{os.getpid()}"
        t.write_bytes(b"1")
        t.unlink()
        add("程序目录", "缓存和临时文件", "正常", str(base))
    except Exception as exc:
        add("程序目录", "缓存和临时文件", "受限", f"{base}（{type(exc).__name__}）",
            "换个不放 C 盘的目录再解压一次")

    # 2 界面内核
    if IS_WIN:
        try:
            import winreg
            ver = ""
            for hk, path in (
                (winreg.HKEY_LOCAL_MACHINE,
                 r"SOFTWARE\\WOW6432Node\\Microsoft\\EdgeUpdate\\Clients\\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}"),
                (winreg.HKEY_CURRENT_USER,
                 r"SOFTWARE\\Microsoft\\EdgeUpdate\\Clients\\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}"),
            ):
                try:
                    k = winreg.OpenKey(hk, path)
                    v, _ = winreg.QueryValueEx(k, "pv")
                    if v and v != "0.0.0.0":
                        ver = v
                        break
                except OSError:
                    pass
            if ver:
                add("界面内核", "窗口显示", "正常", f"WebView2 {ver}")
            else:
                add("界面内核", "窗口显示", "缺失", "没找到 WebView2 运行时",
                    "装一次 WebView2 运行时；Win10/11 一般自带")
        except Exception as exc:
            add("界面内核", "窗口显示", "未知", f"{type(exc).__name__}", "")
    else:
        add("界面内核", "窗口显示", "正常", "开发机上走系统浏览器")

    # 3 音频内核（libsndfile）+ 实际能写哪些格式
    try:
        sys.path.insert(0, str(base / "app"))
        import audio as _a
        import ctypes as _ct
        d = _a.lib()
        writable = []
        for fmt, code in _a.FORMATS.items():
            info = _a.SF_INFO(0, 44100, 1, 0, 0, 0)
            info.format = code
            tmp = tempfile.mktemp(suffix="." + fmt)
            h = d.sf_open(tmp.encode(), 0x20, _ct.byref(info))
            if h:
                d.sf_close(h)
                writable.append(fmt)
                try:
                    os.unlink(tmp)
                except OSError:
                    pass
        if writable:
            add("音频内核", "音乐换格式", "正常",
                "可写 " + " / ".join(f.upper() for x in writable for f in [x]))
        else:
            add("音频内核", "音乐换格式", "受限", "内核在，但写不出任何格式",
                "重新解压一次程序")
    except Exception as exc:
        add("音频内核", "音乐换格式", "缺失", f"{type(exc).__name__}: {exc}",
            "缺 libsndfile 的动态库，重新解压程序")

    # 4 压缩内核
    arcs = find_archivers()
    if arcs:
        add("压缩内核", "解压 zip / 7z / rar", "正常",
            f"内置 zip + {archiver_label()}")
    else:
        add("压缩内核", "解压 zip / 7z / rar", "受限",
            "只认 zip 和自家加密包",
            "要解 rar / 7z 就装 7-Zip / WinRAR / Bandizip，装在 D 盘也认得出来（装完重开一次程序）")

    # 5 图片内核
    if IS_WIN:
        add("图片内核", "转格式 / 压体积", "正常", "系统自带 .NET 解码")
    elif _has_module("PIL"):
        add("图片内核", "转格式 / 压体积", "正常", "内置 Pillow")
    else:
        add("图片内核", "转格式 / 压体积", "缺失", "没有可用的解码后端", "")

    # 6 Word / Excel / PDF
    #  Word 不靠第三方：docx 合并走内置引擎（解 zip + 拼 document.xml），
    #  有 python-docx 时才会用它。所以没装 python-docx 不代表功能缺失。
    w_lib = _has_module("docx")
    add("Word 内核", "合并 / 读表格", "正常",
        "python-docx（样式最完整）" if w_lib else "内置引擎 · 不依赖第三方")
    x_ok = _has_module("openpyxl")
    add("Excel 内核", "读写 xlsx", "正常" if x_ok else "缺失",
        "openpyxl" if x_ok else "没加载上", "" if x_ok else "重新解压程序")
    pdf_ok = _has_module("pypdf") or _has_module("PyPDF2")
    add("PDF 内核", "拆分 / 合并 PDF", "正常" if pdf_ok else "缺失",
        "pypdf" if pdf_ok else "没加载上", "" if pdf_ok else "重新解压程序")

    # 编码探测：说清楚是靠哪几层判断的（内置规则永远在）
    layers = []
    for mod, label in (("chardet", "chardet"), ("charset_normalizer", "charset_normalizer")):
        if _has_module(mod):
            layers.append(label)
    add("编码探测", "文本转码", "正常",
        "内置规则（BOM / UTF-8 校验 / 中文先验）" + ("＋" + " / ".join(layers) if layers else ""))

    # 7 加密引擎
    aes_ok, aes_where = _aes_selftest()
    add("加密引擎", "保险柜 / 加密包", "正常" if aes_ok else "缺失",
        f"AES-256 自检{'通过' if aes_ok else '失败'}", "" if aes_ok else "重新解压程序")

    # 8 Windows 专属：系统 OCR、Office 导出
    if IS_WIN:
        ocr_ok, ocr_where = _win_ocr_state()
        add("系统识别", "扫描件转文字", "正常" if ocr_ok else "受限",
            ocr_where or "中文识别包没装",
            "设置 → 时间和语言 → 语言 → 中文 → 语言选项 → 添加光学字符识别")
        com_ok, com_where = _office_com_state()
        add("Office 导出", "转 PDF", "正常" if com_ok else "受限",
            com_where or "没找到 WPS / Office",
            "装了 WPS 或 Office 任一个就能用；不装也能转，走内置排版")

    return rows


def cmd_envcheck(args) -> None:
    rows = _env_rows()
    missing = [r for r in rows if r[2] in ("缺失", "受限", "未知")]
    print()
    _rule()
    print(" 运行环境")
    _rule()
    for name, note, state, url, found, hint in rows:
        flag = "×" if state in ("缺失", "受限", "未知") else "√"
        detail = found or note or ""
        if hint and hint not in detail:
            detail = f"{detail}　→ {hint}" if detail else hint
        print(f" {flag} {_pad(name, 22)}{_pad(state, 10)}{detail}")
    _rule("-")

    print(" 内置能力")
    for label, note in _capability_rows():
        print(f"   √ {_pad(label, 22)}{note}")
    _rule("-")

    need_dl = [r for r in missing if r[3]]
    if not missing:
        ok("各项都正常，功能齐全。")
        return
    if need_dl:
        print(f" 建议补装 {len(need_dl)} 个：")
        for i, (name, note, _st, url, _p, _h) in enumerate(need_dl, start=1):
            print(f"   {i}. {_pad(name, 22)}{url}")
    else:
        print(" 上面标 × 的会影响对应功能，按后面的提示弄一下就好；其余功能照常能用。")

    if not _is_tty():
        return
    if _in(" 要生成下载清单吗？回车=不用，y=生成：").strip().lower() != "y":
        return
    out = Path.cwd() / f"下载清单_{time.strftime('%Y%m%d_%H%M%S')}.txt"
    L = ["文件工具箱 —— 可选软件下载清单", "=" * 56,
         f"生成时间：{time.strftime('%Y-%m-%d %H:%M:%S')}",
         "说明：这些是“可选”软件，装了功能更快更全；不装工具箱照样能跑。", ""]
    for i, (name, note, _st, url, _p, _h) in enumerate(need_dl, start=1):
        L.append(f"{i}. {name}")
        L.append(f"   用途：{note}")
        L.append(f"   官网：{url}")
        L.append("")
    L.append("安装建议：一路“下一步”即可；装完重新开一次工具箱，功能会自动启用。")
    out.write_text("\n".join(L) + "\n", encoding="utf-8-sig")
    ok(f"下载清单已生成：{out}")
    open_out(out, open_file=True)


# -----------------------------------------------------------------------------
# 外部工具：装了就直接被工具箱调用，没装对应功能自动隐藏（不是列出来看看）
# -----------------------------------------------------------------------------

def _first_exe(names: tuple[str, ...], paths: tuple[str, ...] = ()) -> str:
    for n in names:
        p = shutil.which(n)
        if p:
            return p
    for p in paths:
        if os.path.exists(p):
            return p
    return ""


def _tess_exe() -> str:
    """Tesseract 在哪。包内自带的先认（麒麟 x86 包里有），其次系统装的。

    空串 = 这台机器没有。龙芯包不内置，靠用户在系统里装好被这里发现。
    """
    names = ("tesseract.exe", "tesseract") if os.name == "nt" else ("tesseract",)
    cand = [d / n
            for d in (_prog_dir() / "app" / "tool" / "tess" / "bin",
                      _prog_dir() / "tool" / "tess" / "bin",
                      _prog_dir() / "app" / "tools" / "tess" / "bin",
                      _prog_dir() / "tools" / "tess" / "bin")
            for n in names]
    b = _bundled("tesseract")
    for c in ([Path(b)] if b else []) + cand:
        try:
            if c.is_file():
                if os.name != "nt" and not os.access(c, os.X_OK):
                    os.chmod(c, 0o755)  # 从压缩包解出来的常丢可执行位
                return str(c)
        except OSError:
            continue
    # 包内没有就看系统里装没装。上面 docstring 一直写着"其次系统装的"，
    # 但这里原先直接 return ""，等于用户在 apt 里装了 tesseract 也白装。
    w = shutil.which("tesseract")
    if w:
        return w
    return ""


def _tess_data_dir() -> str:
    """包内自带的语言数据目录；空串 = 用 tesseract 自己的默认路径。"""
    for base in (_prog_dir(), _prog_dir() / "app", _prog_dir() / "1"):
        for sub in ("tool/tess", "tools/tess", "tess", "tool", "tools", ""):
            d = (base / sub / "tessdata") if sub else (base / "tessdata")
            try:
                if d.is_dir() and any(d.glob("*.traineddata")):
                    return str(d)
            except OSError:
                continue
    return ""


def _tess_langs(t: str) -> list[str]:
    """包里自带的 Tesseract 能认哪些语言。

    只带了中文数据的时候，--list-langs 会先往 stderr 吐一串 "Error opening eng.traineddata"，
    所以不能按行号取，得把报错行滤掉、只认像语言代码的那些行。
    """
    argv = [t, "--list-langs"]
    d = _tess_data_dir()
    if d:
        argv += ["--tessdata-dir", d]
    _okk, txt = _run_tool(argv, timeout=25)
    out: list[str] = []
    for ln in (txt or "").splitlines():
        ln = ln.strip().rstrip(":")
        if not ln or ln.startswith(("Error", "Please", "Failed", "Tesseract",
                                    "List of", "Warning", "Cannot")):
            continue
        if re.fullmatch(r"[A-Za-z][A-Za-z0-9_+~-]{1,19}", ln):
            out.append(ln)
    return out


def ext_state() -> dict[str, str]:
    """当前机器上能用的外部程序；空串 = 没装。"""
    magick_names = ("magick",) if IS_WIN else ("magick", "convert")
    return {
        "7zip": (find_archivers()[0][1] if find_archivers() else ""),
        "office": _first_exe(("soffice", "libreoffice"),
                             (r"C:\Program Files\LibreOffice\program\soffice.exe",
                              r"C:\Program Files (x86)\LibreOffice\program\soffice.exe")),
        "magick": _first_exe(magick_names,
                             (r"C:\Program Files\ImageMagick-7.1.1-Q16-HDRI\magick.exe",)),
        "tesseract": _tess_exe(),
    }


def _run_tool(argv: list[str], timeout: int | None = None) -> tuple[bool, str]:
    _log_ext(argv)
    try:
        cp = subprocess.run(argv, capture_output=True, timeout=timeout)
    except Exception as exc:
        return False, f"{type(exc).__name__}: {exc}"
    raw = (cp.stdout or b"") + (cp.stderr or b"")
    return cp.returncode == 0, raw.decode("utf-8", errors="replace").strip()


def _run_tool3(argv: list[str], timeout: int | None = None) -> tuple[int, str, str]:
    """和 _run_tool 一样，但把正常输出和报错分开返回。

    必须分开的原因：PowerShell 的报错总是排在正常输出后面，
    混在一起再取最后一行，中文提示就会被英文报错顶掉。
    """
    _log_ext(argv)
    try:
        cp = subprocess.run(argv, capture_output=True, timeout=timeout)
    except subprocess.TimeoutExpired:
        return -9, "", "执行超时，任务太大或卡住了"
    except Exception as exc:
        return -1, "", f"{type(exc).__name__}: {exc}"
    out = (cp.stdout or b"").decode("utf-8", errors="replace").strip()
    err = (cp.stderr or b"").decode("utf-8", errors="replace").strip()
    return cp.returncode, out, err


_IMG_EXT = {".jpg", ".jpeg", ".png", ".bmp", ".tif", ".tiff", ".webp", ".gif"}

# 这些格式内置引擎打不开/存不了，装了 ImageMagick 才吃得下
_IMG_EXTRA_IN = {".psd", ".tga", ".dds", ".ico", ".exr", ".hdr", ".ppm",
                 ".pgm", ".pcx", ".xpm", ".jxl", ".ras"}
# ImageMagick 能多存的格式：值 = 落盘扩展名
_MG_TO = {"webp": ".webp", "avif": ".avif", "psd": ".psd", "tga": ".tga",
          "dds": ".dds", "ico": ".ico", "exr": ".exr", "hdr": ".hdr",
          "ppm": ".ppm", "pdf": ".pdf"}
_VID_EXT = {".mp4", ".mov", ".avi", ".mkv", ".wmv", ".flv", ".m4v", ".ts", ".mpg", ".mpeg"}


def _ask_dir(prompt: str, default_cwd: bool = True) -> str:
    if not _is_tty():
        die("命令行下请带上文件夹路径，例如：filetool.py topdf \"D:\\资料\"")
    raw = _in(prompt)
    if raw.strip().lower() in ("", "b") and default_cwd:
        return str(Path.cwd())
    return _clean_path(raw)



# -----------------------------------------------------------------------------
# 图片格式转换：内置三级后端，任何电脑打开都能用，不用另装软件
#   1) ImageMagick（有就最全）
#   2) Windows 自带 .NET System.Drawing（jpg/png/bmp/gif/tif，无需下载）
#   3) 纯 Python 内置（png ↔ bmp，永远可用）
# -----------------------------------------------------------------------------

_IMG_TO = {
    "jpg": ("Jpeg", "image/jpeg", ".jpg"),
    "jpeg": ("Jpeg", "image/jpeg", ".jpg"),
    "png": ("Png", "image/png", ".png"),
    "bmp": ("Bmp", "image/bmp", ".bmp"),
    "gif": ("Gif", "image/gif", ".gif"),
    "tif": ("Tiff", "image/tiff", ".tif"),
    "tiff": ("Tiff", "image/tiff", ".tif"),
}

_PS_CONV = '\n'.join([
    'param([string]$List, [string]$OutDir, [string]$Fmt, [string]$Mime, [string]$Ext, [int]$MaxSide, [int]$Q)',
    '[Console]::OutputEncoding = [Text.Encoding]::UTF8',
    'Add-Type -AssemblyName System.Drawing',
    '$codec = $null',
    'try { $codec = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq $Mime } } catch {}',
    '$params = New-Object System.Drawing.Imaging.EncoderParameters(1)',
    '$params.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter([System.Drawing.Imaging.Encoder]::Quality, [long]$Q)',
    'foreach ($row in (Get-Content -LiteralPath $List -Encoding UTF8)) {',
    '  if (-not $row) { continue }',
    '  $tab = $row.IndexOf([char]9)',
    '  if ($tab -lt 0) { continue }',
    '  $f = $row.Substring(0, $tab)',
    '  $dst = $row.Substring($tab + 1)',
    '  try {',
    '    $img = [System.Drawing.Image]::FromFile($f)',
    '    if ($MaxSide -gt 0 -and ($img.Width -gt $MaxSide -or $img.Height -gt $MaxSide)) {',
    '      $r = [Math]::Min($MaxSide / $img.Width, $MaxSide / $img.Height)',
    '      $nw = [int]($img.Width * $r); $nh = [int]($img.Height * $r)',
    '      $bmp = New-Object System.Drawing.Bitmap($nw, $nh)',
    '      $g = [System.Drawing.Graphics]::FromImage($bmp)',
    '      $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic',
    '      $g.DrawImage($img, 0, 0, $nw, $nh); $g.Dispose(); $img.Dispose(); $img = $bmp',
    '    }',
    '    $dir = [System.IO.Path]::GetDirectoryName($dst)',
    '    if ($dir -and -not (Test-Path -LiteralPath $dir)) { New-Item -ItemType Directory -Force -Path $dir | Out-Null }',
    '    if ($codec -and ($Fmt -eq \'Jpeg\' -or $Fmt -eq \'Tiff\')) {',
    '      $img.Save($dst, $codec, $params)',
    '    } else {',
    '      $img.Save($dst, [System.Drawing.Imaging.ImageFormat]::$Fmt)',
    '    }',
    '    $img.Dispose()',
    '    Write-Output ("OK|" + $f)',
    '  } catch { Write-Output ("FAIL|" + $f + "|" + $_.Exception.Message) }',
    '}',
    '',
])


def _png_decode(path: Path) -> tuple[int, int, int, bytes]:
    """解 PNG 成 8 位 RGB/RGBA：支持灰度/RGB/调色板/透明，8 位或 16 位。"""
    data = path.read_bytes()
    if data[:8] != b"\x89PNG\r\n\x1a\n":
        raise ValueError("不是 PNG 文件")
    pos, idat = 8, bytearray()
    w = h = bd = ct = 0
    plte = trns = b""
    while pos + 8 <= len(data):
        ln = struct.unpack(">I", data[pos:pos + 4])[0]
        typ = data[pos + 4:pos + 8]
        chunk = data[pos + 8:pos + 8 + ln]
        pos += 12 + ln
        if typ == b"IHDR":
            w, h, bd, ct, _comp, _filt, inter = struct.unpack(">IIBBBBB", chunk)
            if bd not in (8, 16) or inter != 0 or ct not in (0, 2, 3, 6):
                raise ValueError("内置转换只支持非隔行 PNG（灰度/RGB/调色板/透明）")
            if ct == 3 and bd != 8:
                raise ValueError("调色板 PNG 只支持 8 位")
        elif typ == b"PLTE":
            plte = chunk
        elif typ == b"tRNS":
            trns = chunk
        elif typ == b"IDAT":
            idat += chunk
        elif typ == b"IEND":
            break
    raw = zlib.decompress(bytes(idat))
    ch = {0: 1, 2: 3, 3: 1, 6: 4}[ct]
    sb = bd // 8
    src_bpp = ch * sb
    stride = w * src_bpp
    lines: list[bytearray] = []
    prev = bytearray(stride)
    p = 0
    for _y in range(h):
        f = raw[p]
        p += 1
        line = bytearray(raw[p:p + stride])
        p += stride
        if f == 1:
            for i in range(src_bpp, stride):
                line[i] = (line[i] + line[i - src_bpp]) & 255
        elif f == 2:
            for i in range(stride):
                line[i] = (line[i] + prev[i]) & 255
        elif f == 3:
            for i in range(stride):
                a = line[i - src_bpp] if i >= src_bpp else 0
                line[i] = (line[i] + ((a + prev[i]) >> 1)) & 255
        elif f == 4:
            for i in range(stride):
                a = line[i - src_bpp] if i >= src_bpp else 0
                b = prev[i]
                c = prev[i - src_bpp] if i >= src_bpp else 0
                pa, pb, pc = abs(b - c), abs(a - c), abs(a + b - 2 * c)
                pr = a if (pa <= pb and pa <= pc) else (b if pb <= pc else c)
                line[i] = (line[i] + pr) & 255
        lines.append(line)
        prev = line

    alpha_used = ct == 6 or (ct in (0, 3) and len(trns) > 0)
    out_bpp = 4 if alpha_used else 3
    out = bytearray()
    for line in lines:
        if ct == 3:
            for x in range(w):
                idx = line[x]
                r = plte[idx * 3] if idx * 3 + 2 < len(plte) else 0
                g = plte[idx * 3 + 1] if idx * 3 + 2 < len(plte) else 0
                b = plte[idx * 3 + 2] if idx * 3 + 2 < len(plte) else 0
                out += bytes((r, g, b))
                if alpha_used:
                    out.append(trns[idx] if idx < len(trns) else 255)
        elif ct == 0:
            for x in range(w):
                v = line[x * sb]
                out += bytes((v, v, v))
                if alpha_used:
                    out.append(255)
        else:
            for x in range(w):
                base = x * src_bpp
                out += bytes((line[base], line[base + sb], line[base + 2 * sb]))
                if ct == 6:
                    out.append(line[base + 3 * sb])
    return w, h, out_bpp, bytes(out)


def _bmp_write(path: Path, w: int, h: int, bpp: int, pix: bytes) -> None:
    pad = (4 - (w * 3) % 4) % 4
    rows = []
    for y in range(h - 1, -1, -1):
        base = y * w * bpp
        line = bytearray()
        for x in range(w):
            i = base + x * bpp
            line += bytes((pix[i + 2], pix[i + 1], pix[i]))
        line += b"\x00" * pad
        rows.append(bytes(line))
    body = b"".join(rows)
    hdr = (b"BM" + struct.pack("<IHHI", 54 + len(body), 0, 0, 54) +
           struct.pack("<IiiHHIIiiII", 40, w, h, 1, 24, 0, len(body), 2835, 2835, 0, 0))
    path.write_bytes(hdr + body)


def _bmp_decode(path: Path) -> tuple[int, int, int, bytes]:
    d = path.read_bytes()
    if d[:2] != b"BM":
        raise ValueError("不是 BMP 文件")
    off = struct.unpack("<I", d[10:14])[0]
    w, h = struct.unpack("<ii", d[18:26])
    bits = struct.unpack("<H", d[28:30])[0]
    if bits not in (24, 32):
        raise ValueError("内置转换只支持 24/32 位 BMP")
    flip = h > 0
    h = abs(h)
    bpp = bits // 8
    stride = ((w * bpp + 3) // 4) * 4
    out = bytearray()
    for y in range(h):
        sy = (h - 1 - y) if flip else y
        base = off + sy * stride
        for x in range(w):
            i = base + x * bpp
            out += bytes((d[i + 2], d[i + 1], d[i]))
    return w, h, 3, bytes(out)


def _png_write(path: Path, w: int, h: int, bpp: int, pix: bytes) -> None:
    raw = bytearray()
    for y in range(h):
        raw.append(0)
        raw += pix[y * w * bpp:(y + 1) * w * bpp]

    def chunk(t: bytes, data: bytes) -> bytes:
        return struct.pack(">I", len(data)) + t + data + \
            struct.pack(">I", zlib.crc32(t + data) & 0xFFFFFFFF)

    ihdr = struct.pack(">IIBBBBB", w, h, 8, 6 if bpp == 4 else 2, 0, 0, 0)
    path.write_bytes(b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr) +
                     chunk(b"IDAT", zlib.compress(bytes(raw), 6)) + chunk(b"IEND", b""))


_GDK_STATE = None


def _gdk_ok() -> bool:
    """国产系统上的第三条路：系统自带的 gdk-pixbuf。

    GTK 桌面（麒麟/UOS/deepin）必然装着它，能读 jpg/png/gif/tiff/webp，
    也不用往里装任何东西。和 CPU 架构无关，龙芯一样能用。
    """
    global _GDK_STATE
    if _GDK_STATE is None:
        try:
            base = Path(__file__).resolve().parent
            d = base / "app"
            if d.is_dir() and str(d) not in sys.path:
                sys.path.insert(0, str(d))
            import img_gdk  # type: ignore
            _GDK_STATE = bool(img_gdk.available())
        except Exception:
            _GDK_STATE = False
    return _GDK_STATE


def _gdk_convert(src: Path, dst: Path, side: int = 0, quality: int = 88) -> None:
    import img_gdk  # type: ignore
    img_gdk.convert(src, dst, side=side, quality=quality)


def _pure_convert(src: Path, dst: Path) -> None:
    se, de = src.suffix.lower(), dst.suffix.lower()
    if se == ".png" and de == ".bmp":
        w, h, bpp, pix = _png_decode(src)
        _bmp_write(dst, w, h, bpp, pix)
    elif se == ".bmp" and de == ".png":
        w, h, bpp, pix = _bmp_decode(src)
        _png_write(dst, w, h, bpp, pix)
    else:
        raise ValueError("内置纯 Python 只能 png↔bmp；转 jpg 请用 Windows 版或装 ImageMagick")


_PIL_FMT = {".jpg": "JPEG", ".jpeg": "JPEG", ".png": "PNG", ".bmp": "BMP",
            ".gif": "GIF", ".tif": "TIFF", ".tiff": "TIFF", ".webp": "WEBP",
            ".ico": "ICO", ".ppm": "PPM"}


def _pil_convert(src: Path, dst: Path, side: int = 0, quality: int = 88) -> None:
    """Linux/国产系统上没 GDI+、也没 ImageMagick 时，用包里自带的 Pillow 转。

    跟 Windows 那条 .NET 路径做的事一样：摆正方向、按最长边缩、按质量重编码。
    """
    from PIL import Image, ImageOps   # type: ignore

    fmt = _PIL_FMT.get(dst.suffix.lower())
    if not fmt:
        raise ValueError(f"内置 Pillow 转不了 {dst.suffix}")
    with Image.open(src) as im0:
        im = ImageOps.exif_transpose(im0)
        if side and max(im.size) > side:
            im = im.copy()
            im.thumbnail((side, side), Image.LANCZOS)
        else:
            im = im.copy()
        if fmt == "JPEG":
            if im.mode not in ("RGB", "L"):
                bg = Image.new("RGB", im.size, (255, 255, 255))
                rgba = im.convert("RGBA")
                bg.paste(rgba, mask=rgba.split()[-1])
                im = bg
            elif im.mode == "L":
                pass
            im.save(dst, fmt, quality=quality, optimize=True, progressive=True)
        elif fmt == "WEBP":
            im.save(dst, fmt, quality=quality, method=4)
        elif fmt == "ICO":
            im.save(dst, fmt, sizes=[(256, 256), (64, 64), (32, 32), (16, 16)])
        elif fmt == "GIF":
            im.convert("P", palette=Image.ADAPTIVE).save(dst, fmt, optimize=True)
        else:
            im.save(dst, fmt)


def _ps_convert(rows: list, outdir: Path, fmt: str, side: int, quality: int) -> tuple[int, int]:
    """Windows 自带 .NET（System.Drawing），不装任何软件就能 jpg/png/bmp/gif/tif 互转。

    为什么要用 -EncodedCommand 而不是 -File：
      -File 那一套要求脚本落盘、要求路径里没中文没空格、还受执行策略影响，
    这几个条件在用户的机器上一个不满足就整段静默不跑，表现就是"文件夹是空的"。
    改成把脚本 base64 编成 UTF-16 直接塞命令行，参数走环境变量，就没有这些坑了。
    """
    if fmt not in _IMG_TO:
        raise ValueError(f"Windows 内置后端不支持转 {fmt}")
    fmt_name, mime, ext = _IMG_TO[fmt]

    listfile = outdir / "__list.txt"
    listfile.write_text("\n".join(f"{s}\t{d}" for s, d in rows), encoding="utf-8")

    import base64 as _b64
    import os as _os
    script = r"""
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [Text.Encoding]::UTF8
Add-Type -AssemblyName System.Drawing
$lines = [IO.File]::ReadAllLines($env:FT_LIST, [Text.Encoding]::UTF8)
$fmt = $env:FT_FMT
$mime = $env:FT_MIME
$maxSide = [int]$env:FT_MAXSIDE
$q = [long]$env:FT_Q
$codec = $null
try {
  $codec = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() |
           Where-Object { $_.MimeType -eq $mime } | Select-Object -First 1
} catch {}
$eps = New-Object System.Drawing.Imaging.EncoderParameters(1)
$eps.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter(
                 [System.Drawing.Imaging.Encoder]::Quality, $q)
foreach ($row in $lines) {
  if (-not $row) { continue }
  $tab = $row.IndexOf([char]9)
  if ($tab -lt 0) { continue }
  $f = $row.Substring(0, $tab)
  $dst = $row.Substring($tab + 1)
  try {
    $img = [System.Drawing.Image]::FromFile($f)
    if ($maxSide -gt 0 -and ($img.Width -gt $maxSide -or $img.Height -gt $maxSide)) {
      $r = [Math]::Min($maxSide / $img.Width, $maxSide / $img.Height)
      $nw = [int]($img.Width * $r); $nh = [int]($img.Height * $r)
      $bmp = New-Object System.Drawing.Bitmap($nw, $nh)
      $g = [System.Drawing.Graphics]::FromImage($bmp)
      $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
      $g.DrawImage($img, 0, 0, $nw, $nh)
      $g.Dispose(); $img.Dispose(); $img = $bmp
    }
    $dir = [System.IO.Path]::GetDirectoryName($dst)
    if ($dir -and -not (Test-Path -LiteralPath $dir)) {
      [void](New-Item -ItemType Directory -Force -Path $dir)
    }
    switch ($fmt) {
      'Jpeg' { if ($codec) { $img.Save($dst, $codec, $eps) } else { $img.Save($dst, [System.Drawing.Imaging.ImageFormat]::Jpeg) } }
      'Tiff' { if ($codec) { $img.Save($dst, $codec, $eps) } else { $img.Save($dst, [System.Drawing.Imaging.ImageFormat]::Tiff) } }
      'Png'  { $img.Save($dst, [System.Drawing.Imaging.ImageFormat]::Png) }
      'Bmp'  { $img.Save($dst, [System.Drawing.Imaging.ImageFormat]::Bmp) }
      'Gif'  { $img.Save($dst, [System.Drawing.Imaging.ImageFormat]::Gif) }
      default { $img.Save($dst, [System.Drawing.Imaging.ImageFormat]::Png) }
    }
    $img.Dispose()
    [Console]::Out.WriteLine("OK|" + $f)
  } catch {
    [Console]::Out.WriteLine("FAIL|" + $f + "|" + $_.Exception.Message)
  }
}
"""
    b64 = _b64.b64encode(script.encode("utf-16-le")).decode("ascii")
    env = dict(_os.environ)
    env.update({
        "FT_LIST": str(listfile), "FT_FMT": fmt_name, "FT_MIME": mime,
        "FT_MAXSIDE": str(int(side)), "FT_Q": str(int(quality)),
    })
    out = err = ""
    try:
        _log_ext(["powershell", "-NoProfile", "-NonInteractive", "-ExecutionPolicy",
                  "Bypass", "-EncodedCommand", "<内联脚本>"])
        cp = subprocess.run(
            ["powershell", "-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass",
             "-EncodedCommand", b64],
            capture_output=True, timeout=None, env=env,
            creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0))
        out = (cp.stdout or b"").decode("utf-8", "replace")
        err = (cp.stderr or b"").decode("utf-8", "replace")
    except Exception as exc:
        err = f"{type(exc).__name__}: {exc}"
    finally:
        try:
            listfile.unlink()
        except OSError:
            pass

    done = fail = 0
    for line in out.splitlines():
        if line.startswith("OK|"):
            done += 1
        elif line.startswith("FAIL|"):
            fail += 1
            parts = line.split("|")
            warn(f"转换失败：{Path(parts[1]).name if len(parts) > 1 else '?'}"
                 + (f"（{parts[2]}）" if len(parts) > 2 else ""))

    # 一张都没成、也没报失败：说明 PowerShell 那段压根没跑起来，把原因说出来
    if done == 0 and fail == 0:
        why = (err or out or "").strip().splitlines()
        tip = why[0][:200] if why else "没有任何返回"
        warn(f"系统自带的图片引擎没跑起来：{tip}")
        warn("可以先用「添加图片」确认路径没问题；实在不行我换纯 Python 后端")
    return done, fail


_PROG_LAST = 0.0
_PROG_WIDTH = 22


def _bar(frac: float) -> str:
    frac = max(0.0, min(1.0, frac))
    filled = int(_PROG_WIDTH * frac)
    return "#" * filled + "-" * (_PROG_WIDTH - filled)


def _prog_line(text: str) -> None:
    """原地重画一行（不换行），只在真终端里画。"""
    if not _is_tty():
        return
    sys.stdout.write("\r" + text[:116])
    sys.stdout.flush()


def _prog_text(text: str) -> None:
    """总量未知的活计：只报计数。"""
    _prog_line(f"  {text}")


def _prog_count(cur: int, total: int, note: str = "", every: float = 0.12) -> None:
    """按条目数的进度条（加密/转换/改名这类一批 N 个）。"""
    global _PROG_LAST
    if total <= 0 or not _is_tty():
        return
    now = time.time()
    if cur < total and now - _PROG_LAST < every:
        return
    _PROG_LAST = now
    frac = cur / total
    tail = f"  {note}" if note else ""
    _prog_line(f"  [{_bar(frac)}] {int(frac * 100):3d}%  {cur}/{total}{tail}")
    if cur >= total:
        print()


def _input_files(raw: str, exts: set[str]) -> tuple[list[Path], Path]:
    """拖进来的是文件就直接用它，是文件夹就扫里面。返回 (文件列表, 基准目录)。"""
    target = Path(raw).expanduser().resolve()
    if target.is_file():
        return ([target] if target.suffix.lower() in exts else []), target.parent
    if target.is_dir():
        files = sorted([p for p in target.rglob("*")
                        if p.is_file() and p.suffix.lower() in exts],
                       key=lambda p: natural_key(str(p.relative_to(target))))
        return files, target
    die(f"路径不存在：{target}")


def _mirror_target(src: Path, folder: Path, outdir: Path, ext: str) -> Path:
    """输出路径：在 outdir 下照着原目录结构放，别把各子文件夹的东西摊平。

    摊平的后果是「一月/a.jpg」和「二月/a.jpg」都变成 a.png，第二个只能叫 a_1.png，
    看名字根本分不出是谁的。
    """
    try:
        rel = src.relative_to(folder)
    except ValueError:
        rel = Path(src.name)
    return outdir / rel.with_suffix(ext)


def cmd_imgconv(args) -> None:
    """图片格式转换：不装软件也能用（Windows 内置 .NET / 纯 Python）。"""
    mg = ext_state().get("magick", "")
    raw = getattr(args, "dir", None) or _ask_dir(" 图片文件或文件夹（回车=当前目录）：")
    imgs0, folder = _input_files(raw, _IMG_EXT | (_IMG_EXTRA_IN if mg else set()))
    if not imgs0:
        die(f"这里没有可用的图片：{folder}")
    to = (getattr(args, "to", None) or "").strip().lower().lstrip(".")
    if not to:
        to = _in(" 转成什么格式？jpg / png / bmp / gif / tif（回车=jpg）：").strip().lower().lstrip(".") or "jpg"
    if to not in _IMG_TO and not (mg and to in _MG_TO):
        tip = "jpg / png / bmp / gif / tif"
        if mg:
            tip += " / webp / psd / tga / dds / ico / exr / hdr / ppm"
        else:
            tip += "（装了 ImageMagick 还能转 webp / psd / tga / dds / ico / exr / hdr / ppm）"
        die(f"不支持的格式：{to}（可选 {tip}）")
    ext = _IMG_TO[to][2] if to in _IMG_TO else _MG_TO[to]
    side = int(getattr(args, "side", None) or 0)
    quality = int(getattr(args, "quality", None) or 88)
    # 同格式也照样重编码：把 JPG 压小、把大图缩尺寸，目标格式就是 JPG 本身。
    # 只有「格式相同 + 不限尺寸 + 质量 100」才算没活干。
    imgs = [p for p in imgs0
            if p.suffix.lower() != ext or side > 0 or quality < 100]
    if not imgs:
        print(f" 这 {len(imgs0)} 张本来就是这个格式（{to.upper()}）、没限尺寸、质量又是 100。")
        print(" 再压一次只会更大，所以什么都没做 —— 想变小就把质量调到 85 左右，或填个最长边。")
        return
    backend = "ImageMagick" if mg else ("Windows 内置" if IS_WIN else "内置 Python")
    outdir = str(getattr(args, "out", None) or "").strip()
    where_txt = f"统一放到 {outdir}" if outdir else "图直接出在各自旁边（不套文件夹）"
    print(f" 共 {len(imgs)} 张 → {to.upper()}，后端：{backend}，{where_txt}")
    if to in ("png", "bmp", "gif", "psd", "tga", "ppm", "ico", "exr", "hdr"):
        print(f" {to.upper()} 是无损/限色格式，质量 {quality} 对它不起作用，体积不会跟着变")
    else:
        print(f" 质量 {quality}" + (f"，最长边 {side}px" if side else ""))

    def _dst_for(src: Path) -> Path:
        # 指定了导出目录就统一进去；没指定就还放原图旁边
        if outdir:
            Path(outdir).mkdir(parents=True, exist_ok=True)
            d = Path(outdir) / (src.stem + ext)
        else:
            d = src.with_suffix(ext)
        # 同名就加序号，绝不覆盖原文件
        return unique_path(d) if d.exists() else d

    if IS_WIN and not mg:
        rows = [(src, _dst_for(src)) for src in imgs]
        with tempfile.TemporaryDirectory(prefix="ftimg_") as _td:
            done, fail = _ps_convert(rows, Path(_td), to, side, quality)
    else:
        done = fail = 0
        for _i, src in enumerate(imgs, start=1):
            _prog_count(_i - 1, len(imgs), note=src.name[:20])
            dst = _dst_for(src)
            try:
                if mg:
                    cmd = [mg, str(src), "-auto-orient"]
                    if side:
                        cmd += ["-resize", f"{side}x{side}>"]
                    if to in ("jpg", "jpeg", "webp"):
                        cmd += ["-quality", str(quality)]
                    if to in ("jpg", "jpeg"):
                        cmd += ["-background", "white", "-alpha", "remove"]
                    cmd.append(str(dst))
                    good, msg = _run_tool(cmd, timeout=180)
                    if not good or not dst.exists():
                        raise RuntimeError((msg or "没生成文件").splitlines()[-1][:120])
                elif _has_module("PIL"):
                    _pil_convert(src, dst, side, quality)
                elif _gdk_ok():
                    _gdk_convert(src, dst, side, quality)
                else:
                    _pure_convert(src, dst)
                done += 1
            except Exception as exc:
                fail += 1
                warn(f"跳过 {src.name}：{exc}")
    ok(f"转换完成：成功 {done} 张，失败 {fail} 张")
    open_out(folder)


def cmd_imgzip(args) -> None:
    """ImageMagick：图片批量压缩（长边限制 + 质量）。"""
    mg = getattr(args, "magick", None) or ext_state()["magick"]
    if not mg:
        die("没检测到 ImageMagick。装了才能用这个功能：https://imagemagick.org/script/download.php")
    raw = getattr(args, "dir", None) or _ask_dir(" 图片文件或文件夹（回车=当前目录）：")
    imgs, folder = _input_files(raw, _IMG_EXT)
    if not imgs:
        die(f"这里没有图片：{folder}")
    side = int(getattr(args, "side", None) or 1600)
    quality = int(getattr(args, "quality", None) or 82)
    print(f" 共 {len(imgs)} 张，长边压到 {side}px、质量 {quality}，压好的放原图旁边（不套文件夹）")
    done = fail = 0
    before = after = 0
    pil_ok = (not mg) and _has_module("PIL")
    gdk_ok = (not mg) and (not pil_ok) and _gdk_ok()
    for i, src in enumerate(imgs, start=1):
        _d = src.with_suffix(".jpg")
        dst = unique_path(_d) if _d.exists() else _d
        okk, msg = (True, "")
        if pil_ok:
            try:
                _pil_convert(src, dst, side, quality)
            except Exception as exc:
                okk, msg = False, f"{type(exc).__name__}: {exc}"
        elif gdk_ok:
            try:
                _gdk_convert(src, dst, side, quality)
            except Exception as exc:
                okk, msg = False, f"{type(exc).__name__}: {exc}"
        else:
            okk, msg = _run_tool([mg, str(src), "-auto-orient", "-resize", f"{side}x{side}>",
                                  "-quality", str(quality), str(dst)], timeout=120)
        if okk and dst.exists() and dst.stat().st_size > 0:
            done += 1
            before += src.stat().st_size
            after += dst.stat().st_size
        else:
            fail += 1
            warn(f"跳过 {src.name}：{msg.splitlines()[-1] if msg else '处理失败'}")
        _prog_count(i, len(imgs), note=src.name[:20])
    ok(f"压缩完成：成功 {done} 张，失败 {fail} 张")
    if before and after:
        info(f"体积 {human_size(before)} → {human_size(after)}"
             f"（省了 {(1 - after / before) * 100:.0f}%）")
    open_out(folder)


def _tess_lang(t: str) -> str:
    langs = _tess_langs(t)
    if "chi_sim" in langs:
        return "chi_sim+eng" if "eng" in langs else "chi_sim"
    if "eng" in langs:
        return "eng"
    # 一个都没列出来：只要数据文件在，就按中文走，总比报错强
    d = _tess_data_dir()
    if d and (Path(d) / "chi_sim.traineddata").exists():
        return "chi_sim"
    return "eng"


# --- 内置 OCR：调 Windows 自带的文字识别引擎（不下载、不安装）---------------------

_RUN_PS = r"""param([string]$Script,[string]$ArgsJson)
$ErrorActionPreference='Stop'
"""

_WIN_OCR_PS = r"""param([string]$Folder,[string]$Out)
# 这个脚本的一条铁律：任何一步失败都必须自己打印 OCRERR 再退出。
# 之所以不用 trap，是因为 PowerShell 的类型解析错误发生在解析阶段，
# trap 根本抓不到，最后用户只能看到一句英文 TypeNotFound。

[Console]::OutputEncoding = [Text.Encoding]::UTF8
$ErrorActionPreference = 'Continue'
$ProgressPreference = 'SilentlyContinue'

function Emit([string]$code, [string]$msg) {
    [Console]::Out.WriteLine('OCRERR|' + $code + '|' + $msg)
    exit 4
}

# ---------- 第 1 步：系统里到底有没有这套组件 ----------
# 精简版 / LTSC 系统常常把 OCR 整个裁掉，先看文件在不在，别急着加载类型。
if (-not $env:SystemRoot) { Emit 'NoSystemRoot' '取不到 Windows 目录' }
$mdOcr = Join-Path $env:SystemRoot 'System32\WinMetadata\Windows.Media.winmd'
$mdImg = Join-Path $env:SystemRoot 'System32\WinMetadata\Windows.Graphics.winmd'
if (-not (Test-Path -LiteralPath $mdOcr)) {
    Emit 'NoWinMD' ('系统里没有 ' + $mdOcr + '，说明这个系统把 OCR 组件裁掉了')
}
if (-not (Test-Path -LiteralPath $mdImg)) {
    Emit 'NoWinMD' ('系统里没有 ' + $mdImg + '，图像解码组件被裁掉了')
}

# ---------- 第 2 步：.NET 的 WinRT 桥接 ----------
$bridge = $false
try { [void][System.Reflection.Assembly]::LoadWithPartialName('System.Runtime.WindowsRuntime'); $bridge = $true } catch {}
if (-not ('System.WindowsRuntimeSystemExtensions' -as [type])) {
    $cands = @()
    foreach ($fw in @('Framework64', 'Framework')) {
        $cands += (Join-Path $env:SystemRoot ('Microsoft.NET\' + $fw + '\v4.0.30319\System.Runtime.WindowsRuntime.dll'))
    }
    foreach ($c in $cands) {
        if (Test-Path -LiteralPath $c) {
            try { [void][System.Reflection.Assembly]::LoadFrom($c) } catch {}
            if ('System.WindowsRuntimeSystemExtensions' -as [type]) { $bridge = $true; break }
        }
    }
}
if (-not $bridge) {
    Emit 'BridgeMissing' '缺 System.Runtime.WindowsRuntime（.NET 组件不全，可能装过精简版 .NET）'
}

# ---------- 第 3 步：类型能不能解析 ----------
# 这里故意走 Invoke-Expression：类型在前台写成字面量的话，
# 解析失败会直接干掉整个脚本，连上面的中文都印不出来。
function Test-Type([string]$expr) {
    try { Invoke-Expression $expr | Out-Null; return $true } catch { return $false }
}

$gotOcr = $false
foreach ($pkg in @('Windows.Media', 'Windows.Foundation', 'Windows.Storage')) {
    if (Test-Type ('[Windows.Media.Ocr.OcrEngine, ' + $pkg + ', ContentType = WindowsRuntime]')) { $gotOcr = $true; break }
}
if (-not $gotOcr) {
    Emit 'OcrTypeNotFound' 'WinMetadata 在，但 Windows.Media.Ocr.OcrEngine 加载不出来，系统 OCR 组件不完整'
}

$gotStore = $false
foreach ($pkg in @('Windows.Storage', 'Windows.Foundation')) {
    if (Test-Type ('[Windows.Storage.StorageFile, ' + $pkg + ', ContentType = WindowsRuntime]')) { $gotStore = $true; break }
}
if (-not $gotStore) { Emit 'StorageTypeNotFound' '加载不了 StorageFile（读文件用的组件）' }

$gotBmp = $false
foreach ($pkg in @('Windows.Graphics.Imaging', 'Windows.Foundation')) {
    if (Test-Type ('[Windows.Graphics.Imaging.BitmapDecoder, ' + $pkg + ', ContentType = WindowsRuntime]')) { $gotBmp = $true; break }
}
if (-not $gotBmp) { Emit 'BitmapTypeNotFound' '加载不了 BitmapDecoder（解码图片用的组件）' }

# ---------- 第 4 步：正式干活 ----------
# 主体整段放在单引号 here-string 里，交给 Invoke-Expression 执行：
# 这样即使某个类型真出问题，也不会在解析阶段就炸掉整个脚本。
$body = @'
$gen = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {
    $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and
    $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' })[0]
if (-not $gen) {
    [Console]::Out.WriteLine('OCRERR|NoAsTask|找不到 AsTask 异步桥接方法')
    exit 4
}
function Await($op, $t) {
    $m = $gen.MakeGenericMethod($t)
    $task = $m.Invoke($null, @($op))
    $task.Wait(-1) | Out-Null
    $task.Result
}

$langs = @()
try {
    $langs = @([Windows.Media.Ocr.OcrEngine]::AvailableRecognizerLanguages)
} catch {
    [Console]::Out.WriteLine('OCRERR|EngineInit|枚举可用语言失败：' + $_.Exception.Message)
    exit 4
}

$engine = $null
$engineTag = ''
# 先按最想要的中文包精确对，别让 zh-Hant 抢了简体
$pref = @('zh-Hans-CN', 'zh-Hans', 'zh-CN', 'zh-SG', 'zh-Hant-TW', 'zh-Hant', 'zh-HK', 'zh-MO')
foreach ($want in $pref) {
    if ($engine) { break }
    foreach ($l in $langs) {
        if ($l.LanguageTag -ieq $want) {
            try { $engine = [Windows.Media.Ocr.OcrEngine]::TryCreateFromLanguage($l) } catch { $engine = $null }
            if ($engine) { $engineTag = $l.LanguageTag; break }
        }
    }
}
if (-not $engine) {
    foreach ($l in $langs) {
        if ($l.LanguageTag.ToLower().StartsWith('zh')) {
            try { $engine = [Windows.Media.Ocr.OcrEngine]::TryCreateFromLanguage($l) } catch { $engine = $null }
            if ($engine) { $engineTag = $l.LanguageTag; break }
        }
    }
}
if (-not $engine) {
    try { $engine = [Windows.Media.Ocr.OcrEngine]::TryCreateFromUserProfileLanguages() } catch { $engine = $null }
    if ($engine) { $engineTag = 'auto' }
}
if (-not $engine) {
    $tags = ($langs | ForEach-Object { $_.LanguageTag }) -join ','
    [Console]::Out.WriteLine('OCRERR|NoOcrLang|引擎在，但没有中文语言包。已装：' + $tags)
    exit 4
}

# 一句话打分：认出来的中文越多越像真的，其次是成串的英文数字
function OcrScore([string]$t) {
    if (-not $t) { return 0 }
    $c = ([regex]::Matches($t, '[\u4E00-\u9FFF]')).Count
    $w = ([regex]::Matches($t, '[A-Za-z0-9]{2,}')).Count
    return $c * 3 + $w
}

$sb = New-Object System.Text.StringBuilder
$bx = New-Object System.Text.StringBuilder
[void]$sb.AppendLine('OCRINFO|' + $engineTag)
$files = @(Get-ChildItem -LiteralPath $Folder -Recurse -File -ErrorAction SilentlyContinue |
    Where-Object { $_.Extension -match '^\.(jpg|jpeg|png|bmp|tif|tiff)$' } | Sort-Object FullName)

if ($files.Count -eq 0) {
    [Console]::Out.WriteLine('OCRERR|NoImage|这个文件夹里没有可识别的图片')
    exit 4
}

$done = 0
$failed = 0
foreach ($f in $files) {
    $stream = $null
    try {
        $file = Await ([Windows.Storage.StorageFile]::GetFileFromPathAsync($f.FullName)) ([Windows.Storage.StorageFile])
        $stream = Await ($file.OpenAsync([Windows.Storage.FileAccessMode]::Read)) ([Windows.Storage.Streams.IRandomAccessStream])
        $decoder = Await ([Windows.Graphics.Imaging.BitmapDecoder]::CreateAsync($stream)) ([Windows.Graphics.Imaging.BitmapDecoder])

        $ow = [int]$decoder.PixelWidth
        $oh = [int]$decoder.PixelHeight
        # 原样认一次，再放大两倍认一次，谁认出的中文字多就留谁。
        # 截图里的小字直接喂进去最容易被认成形状相近的别的字，放大一圈通常就正了。
        $scales = @(1.0)
        if ($ow -gt 0 -and $oh -gt 0 -and ($ow * 2) -le 6000 -and ($oh * 2) -le 6000 -and $ow -lt 1600) {
            $scales = @(2.0, 1.0)
        } elseif ($ow -ge 1600) {
            $scales = @(1.0, 2.0)
        }
        $best = $null
        $bestScore = -1
        $bestScale = 1.0
        $bestBox = $null
        foreach ($sc in $scales) {
            try {
                if ($sc -eq 1.0) {
                    # 指定 Bgra8 + Straight：截图带透明通道时，预乘会把透明处压成黑块，字就认飞了
                    $bmp = Await ($decoder.GetSoftwareBitmapAsync(
                        [Windows.Graphics.Imaging.BitmapPixelFormat]::Bgra8,
                        [Windows.Graphics.Imaging.BitmapAlphaMode]::Straight)) ([Windows.Graphics.Imaging.SoftwareBitmap])
                } else {
                    $tr = [Windows.Graphics.Imaging.BitmapTransform]::new()
                    $tr.ScaledWidth = [uint32]([int][math]::Round($ow * $sc))
                    $tr.ScaledHeight = [uint32]([int][math]::Round($oh * $sc))
                    $tr.InterpolationMode = [Windows.Graphics.Imaging.BitmapInterpolationMode]::Fant
                    $bmp = Await ($decoder.GetSoftwareBitmapAsync(
                        [Windows.Graphics.Imaging.BitmapPixelFormat]::Bgra8,
                        [Windows.Graphics.Imaging.BitmapAlphaMode]::Straight,
                        $tr,
                        [Windows.Graphics.Imaging.ExifOrientationMode]::RespectExifOrientation,
                        [Windows.Graphics.Imaging.ColorManagementMode]::DoNotColorManage)) ([Windows.Graphics.Imaging.SoftwareBitmap])
                }
                $res = Await ($engine.RecognizeAsync($bmp)) ([Windows.Media.Ocr.OcrResult])
                $txt = [string]$res.Text
                try { $bmp.Dispose() } catch {}
                $s = OcrScore $txt
                if ($s -gt $bestScore) {
                    $bestScore = $s; $best = $txt; $bestScale = $sc
                    # 顺手把每个词的位置抄下来：文件对比要靠它把差异框在原处。
                    # 必须在 $bmp.Dispose() 之前抄，之后对象就可能失效了。
                    $arr = New-Object System.Collections.ArrayList
                    foreach ($ln in $res.Lines) {
                        foreach ($wd in $ln.Words) {
                            $rc = $wd.BoundingRect
                            [void]$arr.Add(('{0:F1}|{1:F1}|{2:F1}|{3:F1}|{4}' -f
                                $rc.X, $rc.Y, $rc.Width, $rc.Height, $wd.Text))
                        }
                    }
                    $bestBox = $arr
                }
            } catch { }
        }
        if ($null -eq $best) { throw (New-Object System.Exception('这张认不出（图片可能损坏或格式特殊）')) }
        [void]$sb.AppendLine('===== ' + $f.Name + ' =====')
        [void]$sb.AppendLine($best)
        [void]$sb.AppendLine('')
        # 坐标写另一份：S|识别时放大倍数|原图宽|原图高，后面每行 x|y|宽|高|字
        [void]$bx.AppendLine('===== ' + $f.Name + ' =====')
        [void]$bx.AppendLine(('S|{0:F2}|{1}|{2}' -f $bestScale, $ow, $oh))
        if ($bestBox) {
            foreach ($bl in $bestBox) { [void]$bx.AppendLine([string]$bl) }
        }
        [void]$bx.AppendLine('')
        $done++
    } catch {
        [void]$sb.AppendLine('===== ' + $f.Name + ' =====')
        [void]$sb.AppendLine('[这张没认出来：' + $_.Exception.Message + ']')
        [void]$sb.AppendLine('')
        $failed++
    } finally {
        if ($stream) { try { $stream.Dispose() } catch {} }
    }
}

[IO.File]::WriteAllText($Out, $sb.ToString(), (New-Object System.Text.UTF8Encoding($false)))
[IO.File]::WriteAllText($Out + '.box', $bx.ToString(), (New-Object System.Text.UTF8Encoding($false)))
[Console]::Out.WriteLine('OCRDONE|' + $done + '|' + $failed)
'@

try { Invoke-Expression $body } catch {
    [Console]::Out.WriteLine('OCRERR|BodyError|' + $_.Exception.Message)
    exit 4
}
"""

# --- 内置转 PDF：直接调本机 WPS / Office 的导出接口（免装 LibreOffice）------------

_COM_PDF_PS = r"""param([string]$In,[string]$Out,[string]$Kind)
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [Text.Encoding]::UTF8
$app = $null
$names = @()
if ($Kind -eq 'word')  { $names = @('Word.Application', 'KWps.Application', 'Kwps.Application') }
elseif ($Kind -eq 'excel') { $names = @('Excel.Application', 'Ket.Application', 'ket.Application') }
else { $names = @('PowerPoint.Application', 'Kwpp.Application', 'kwpp.Application') }
foreach ($n in $names) {
    try { $app = New-Object -ComObject $n; break } catch { $app = $null }
}
if ($app -eq $null) { Write-Error 'NO_OFFICE'; exit 4 }
try {
    if ($Kind -eq 'word') {
        $app.Visible = $false
        $app.DisplayAlerts = 0
        $doc = $app.Documents.Open($In, $false, $true)
        $doc.ExportAsFixedFormat($Out, 17)
        $doc.Close(0)
    } elseif ($Kind -eq 'excel') {
        $app.Visible = $false
        $app.DisplayAlerts = $false
        $wb = $app.Workbooks.Open($In, 0, $true)
        $wb.ExportAsFixedFormat(0, $Out)
        $wb.Close($false)
    } else {
        $pres = $app.Presentations.Open($In, $true, $false, $false)
        $pres.SaveAs($Out, 32)
        $pres.Close()
    }
} finally {
    try { $app.Quit() } catch { }
}
"""


def _run_ps(script: str, params: dict) -> tuple[bool, str]:
    """把一段 PowerShell 写成临时文件再跑（绕开命令行长度和引号地狱）。"""
    with tempfile.TemporaryDirectory() as td:
        f = Path(td) / "task.ps1"
        f.write_text(script, encoding="utf-8-sig")
        cmd = ["powershell", "-NoProfile", "-ExecutionPolicy", "Bypass", "-File", str(f)]
        for k, v in params.items():
            cmd += [f"-{k}", str(v)]
        return _run_tool(cmd, timeout=1800)


def _run_ps3(script: str, params: dict, timeout: int = 1800) -> tuple[int, str, str]:
    """同 _run_ps，但分开返回 (退出码, 正常输出, 报错)。供 OCR 这类需要精确判断的地方用。"""
    with tempfile.TemporaryDirectory() as td:
        f = Path(td) / "task.ps1"
        f.write_text(script, encoding="utf-8-sig")
        cmd = ["powershell", "-NoProfile", "-ExecutionPolicy", "Bypass", "-File", str(f)]
        for k, v in params.items():
            cmd += [f"-{k}", str(v)]
        return _run_tool3(cmd, timeout=timeout)


_WIN_OCR_OK: bool | None = None


_WIN_OCR_DETAIL = ""


def win_ocr_ready() -> bool:
    """Windows 自带识别引擎能不能用（有中文语言包才算能用）。

    注意：探针里绝对不能出现 `[Windows.Media.Ocr.Xxx]` 这种类型字面量。
    类型解析错误发生在 PowerShell 的解析阶段，try/catch 拦不住，
    结果就是整个脚本不执行、stderr 甩一句 TypeNotFound，中文提示全丢。
    所以这里一律用 Invoke-Expression 去试，失败能正常接住。
    """
    global _WIN_OCR_OK, _WIN_OCR_DETAIL
    if _WIN_OCR_OK is not None:
        return _WIN_OCR_OK
    _WIN_OCR_OK = False
    _WIN_OCR_DETAIL = "系统自带，未检测"
    if not IS_WIN:
        return False

    probe = r"""[Console]::OutputEncoding = [Text.Encoding]::UTF8
$ErrorActionPreference = 'Continue'
$ProgressPreference = 'SilentlyContinue'

function Say([string]$s) { [Console]::Out.WriteLine($s) }

# 1) WinMetadata 在不在（精简系统常被裁掉）
$md = Join-Path $env:SystemRoot 'System32\WinMetadata\Windows.Media.winmd'
if (Test-Path -LiteralPath $md) { Say 'WINMD:ok' } else { Say 'WINMD:missing'; exit 2 }

# 2) WinRT 桥接
try { [void][System.Reflection.Assembly]::LoadWithPartialName('System.Runtime.WindowsRuntime') } catch {}
if (-not ('System.WindowsRuntimeSystemExtensions' -as [type])) {
    foreach ($fw in @('Framework64', 'Framework')) {
        $c = Join-Path $env:SystemRoot ('Microsoft.NET\' + $fw + '\v4.0.30319\System.Runtime.WindowsRuntime.dll')
        if (Test-Path -LiteralPath $c) {
            try { [void][System.Reflection.Assembly]::LoadFrom($c) } catch {}
            if ('System.WindowsRuntimeSystemExtensions' -as [type]) { break }
        }
    }
}
if ('System.WindowsRuntimeSystemExtensions' -as [type]) { Say 'BRIDGE:ok' } else { Say 'BRIDGE:missing'; exit 2 }

# 3) 关键类型能不能解析（用 Invoke-Expression，别写成字面量）
function TryType([string]$e) { try { Invoke-Expression $e | Out-Null; return $true } catch { return $false } }

$okOcr = $false
foreach ($pkg in @('Windows.Media', 'Windows.Foundation', 'Windows.Storage')) {
    if (TryType ('[Windows.Media.Ocr.OcrEngine, ' + $pkg + ', ContentType = WindowsRuntime]')) { $okOcr = $true; break }
}
if ($okOcr) { Say 'OCR:ok' } else { Say 'OCR:missing'; exit 2 }

$okStor = $false
foreach ($pkg in @('Windows.Storage', 'Windows.Foundation')) {
    if (TryType ('[Windows.Storage.StorageFile, ' + $pkg + ', ContentType = WindowsRuntime]')) { $okStor = $true; break }
}
if ($okStor) { Say 'STOR:ok' } else { Say 'STOR:missing'; exit 2 }

$okBmp = $false
foreach ($pkg in @('Windows.Graphics.Imaging', 'Windows.Foundation')) {
    if (TryType ('[Windows.Graphics.Imaging.BitmapDecoder, ' + $pkg + ', ContentType = WindowsRuntime]')) { $okBmp = $true; break }
}
if ($okBmp) { Say 'BMP:ok' } else { Say 'BMP:missing'; exit 2 }

# 4) 语言包
$body = @'
try { $langs = @([Windows.Media.Ocr.OcrEngine]::AvailableRecognizerLanguages) }
catch { [Console]::Out.WriteLine('LANGS:error'); exit 3 }
foreach ($l in $langs) { [Console]::Out.WriteLine('LANG:' + $l.LanguageTag) }
if ($langs.Count -eq 0) { [Console]::Out.WriteLine('LANG:__none__') }
'@
Invoke-Expression $body
exit 0
"""
    _rc, out, err = _run_ps3(probe, {}, timeout=120)
    text = (out or "").strip()
    tags = [x.split(":", 1)[1].strip() for x in text.splitlines() if x.startswith("LANG:")]
    tags = [t for t in tags if t and t != "__none__"]

    if "OCR:missing" in text:
        _WIN_OCR_DETAIL = "系统缺 Windows.Media.Ocr（精简版 / LTSC 常见）"
        _WIN_OCR_OK = False
    elif "WINMD:missing" in text:
        _WIN_OCR_DETAIL = "系统没有 WinMetadata，OCR 组件被裁掉了"
        _WIN_OCR_OK = False
    elif "BRIDGE:missing" in text:
        _WIN_OCR_DETAIL = "缺 .NET WinRT 桥接组件"
        _WIN_OCR_OK = False
    elif "STOR:missing" in text or "BMP:missing" in text:
        _WIN_OCR_DETAIL = "缺文件读取 / 图像解码组件"
        _WIN_OCR_OK = False
    elif tags:
        zh = any(t.lower().startswith("zh") for t in tags)
        _WIN_OCR_DETAIL = "系统自带，中文可用" if zh else ("系统自带，只有 " + "/".join(tags[:3]))
        _WIN_OCR_OK = True
    elif "LANGS:error" in text:
        _WIN_OCR_DETAIL = "引擎在，但语言列表取不出来"
        _WIN_OCR_OK = False
    else:
        _WIN_OCR_DETAIL = "系统自带，但一个语言包都没装"
        _WIN_OCR_OK = False
    return _WIN_OCR_OK




def ocr_engine_state() -> dict:
    """这台机器能不能认字、用的是哪个引擎、用不了是为什么。

    顺序：Windows 先用系统自带的 Windows.Media.Ocr（Win7 没有，Win10/11 有）；
    用不上就退回包里带的 Tesseract（Win7、精简版 LTSC、麒麟都走这条）。
    两条都没有才算真不支持——那时这一页也留着，只写原因，不藏。
    """
    out = {"name": "", "ok": False, "supported": False, "note": "",
           "why": "", "howto": "", "url": ""}
    if not IS_WIN:
        # 麒麟 / 统信 / 其他 Linux：只认包里自带的那一份。
        # 不做"探测系统装没装、装了就自动启用"的插件——一台机器一个样，不如说死不支持。
        t = _tess_exe()
        if t:
            langs = _tess_langs(t)
            zh = "chi_sim" in langs
            out.update(name="Tesseract", ok=True, supported=True,
                       note=("中文可用" if zh else
                             "只认英文，装中文语言包后才能认中文"))
            if not zh:
                out["why"] = "缺中文语言包 chi_sim"
                out["howto"] = "sudo apt install tesseract-ocr-chi-sim"
            return out
        # 没装：这一页留着不藏，把原因写清楚，别让人以为功能丢了
        out["note"] = "这台系统不支持文字识别"
        # 别再写死"龙芯"：x86 包缺引擎时也走这条路，写死就等于骗人
        _pkg = "龙芯包" if pf.machine().startswith("loongarch") else "这个包"
        out["why"] = ("文字识别靠 Tesseract，%s里没放，系统里也没找到能用的。"
                      "在系统里装上就能用（%s）。这一页留着，是告诉你原因，不是坏了。"
                      % (_pkg, "sudo apt install tesseract-ocr tesseract-ocr-chi-sim"))
        out["howto"] = ""
        out["url"] = ""
        return out
    if win_ocr_ready():
        lang = globals().get("_WIN_OCR_DETAIL", "") or ""
        note = lang.replace("系统自带，", "").strip()
        if "只有" in note:
            note = note + "，中文会认成错字"
        out.update(name="Windows 自带识别", ok=True, supported=True,
                   note=note or "扫描件、截图都能认")
        return out
    out["note"] = "这台系统的识别组件被精简掉了"
    t = _tess_exe()
    if t:
        langs = _tess_langs(t)
        if not langs:
            # 文件在，但调不起来：Windows 上几乎都是缺「通用 C 运行库」(KB2999226)
            out["why"] = ("包里带的识别引擎起不来，这台 Windows 缺「通用 C 运行库」。\n"
                          "   装一次 Windows 更新里的 KB2999226 就能用，装完重开这个工具。")
            return out
        zh = "chi_sim" in langs
        out.update(name="Tesseract", ok=True, supported=True,
                   note=("中文可用（包里带的，不装系统组件也能认）" if zh else
                         "只认英文，缺中文语言包"))
        return out
    out["why"] = ("这台 Windows 既没有系统识别组件，包里那份也没找到。\n"
                  "   设置 → 时间和语言 → 语言和区域 → 中文(简体) → 语言选项 → 添加「光学字符识别」")
    return out


_CJK = r"\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff"
_CJK_PUNCT = r"\u3001\u3002\uff01-\uff60\u2018\u2019\u201c\u201d\u2026\u2014"


def _tidy_ocr(text: str) -> str:
    """系统识别会给中文每两个词之间塞一个空格，这里把中文里的空格清掉。

    只清"中文之间"和"中文挨着数字"的空格：英文单词之间的空格必须留着，
    不然 Hello World 会粘成 HelloWorld。
    """
    if not text:
        return text
    s = text.replace("\u3000", " ")
    cjk = _CJK + _CJK_PUNCT
    s = re.sub(rf"(?<=[{cjk}])[ \t]+(?=[{cjk}])", "", s)
    s = re.sub(rf"(?<=[{cjk}])[ \t]+(?=[0-9])", "", s)
    s = re.sub(rf"(?<=[0-9])[ \t]+(?=[{cjk}])", "", s)
    s = "\n".join(ln.rstrip() for ln in s.splitlines())
    s = re.sub(r"\n{3,}", "\n\n", s)
    return s.strip() + "\n" if s.strip() else ""


def _ocr_one_pic(text: str, n: int) -> str:
    """只认一张的时候没必要在开头挂文件名，直接给文字。"""
    if n != 1:
        return text
    lines = text.splitlines()
    if lines and lines[0].strip().startswith("=====") and lines[0].strip().endswith("====="):
        lines = lines[1:]
    return "\n".join(lines).strip() + "\n"


def _pdf_chunks(pdf: Path, tmpd: Path, tag: str) -> list[tuple[str, object]]:
    """PDF → [(标题, 文本或待OCR图片路径)]。

    有文字层的页直接抽字（比 OCR 准得多，也不是扫描件）；
    扫描页没有文字层，就把页面里那张大图掏出来交给识别引擎。
    """
    pieces: list[tuple[str, object]] = []
    try:
        from pypdf import PdfReader
    except Exception as exc:
        raise RuntimeError(f"缺 pypdf 组件，读不了 PDF：{exc}")
    reader = PdfReader(str(pdf))
    total = len(reader.pages)
    for i, page in enumerate(reader.pages, start=1):
        title = pdf.name if total == 1 else f"{pdf.name} 第{i}页"
        try:
            txt = (page.extract_text() or "").strip()
        except Exception:
            txt = ""
        plain = re.sub(r"\s+", "", txt)
        if len(plain) >= 2 and re.search(r"[A-Za-z\u4e00-\u9fff]", plain):
            pieces.append((title, txt))
            continue
        got = 0
        try:
            for j, im in enumerate(page.images):
                ext = os.path.splitext(getattr(im, "name", "") or "")[1].lower()
                if ext not in (".png", ".jpg", ".jpeg", ".bmp", ".tif", ".tiff"):
                    ext = ".png"
                raw = tmpd / "ocr" / f"{tag}_{i:03d}_{j}{ext}"
                raw.parent.mkdir(parents=True, exist_ok=True)
                raw.write_bytes(im.data)
                png = raw.with_suffix(".png")
                try:
                    from PIL import Image
                    with Image.open(raw) as _im:
                        (_im if _im.mode in ("RGB", "L") else _im.convert("RGB")).save(png)
                    if png != raw:
                        raw.unlink(missing_ok=True)
                    pieces.append((title, png))
                except Exception:
                    raw.unlink(missing_ok=True)
                    pieces.append((title, ""))
                got += 1
                break          # 一页一张整图就够了，多的碎片只会重复认字
        except Exception:
            got = 0
        if not got:
            pieces.append((title, ""))
    return pieces


def _split_ocr_blocks(text: str) -> dict:
    """把脚本写出来的「===== 文件名 =====」切成一块一块。"""
    out: dict[str, str] = {}
    cur = None
    buf: list[str] = []
    for ln in (text or "").splitlines():
        s = ln.strip()
        if s.startswith("=====") and s.endswith("=====") and len(s) > 10:
            if cur is not None:
                out[cur] = "\n".join(buf).strip()
            cur = s.strip("=").strip()
            buf = []
        else:
            buf.append(ln)
    if cur is not None:
        out[cur] = "\n".join(buf).strip()
    return out


def ocr_text(paths, lang=None, save_to=None):
    """给界面用：把图片、PDF（或者装了它们的文件夹）认成一段文字。

    返回 (text, engine, n_ok, n_bad)。不弹窗、不自动打开文件；save_to 给了就存成 .txt。
    PDF 有文字层就直接抽，扫描页才走识别，所以纯文字的 PDF 不依赖本机有没有 OCR。
    """
    import shutil
    import tempfile

    imgs: list[Path] = []
    pdfs: list[Path] = []
    for one in paths or []:
        p = Path(str(one)).expanduser()
        if p.is_dir():
            for q in sorted(p.rglob("*"), key=lambda z: _nat_key(z)):
                if not q.is_file():
                    continue
                e = q.suffix.lower()
                if e in _IMG_EXT:
                    imgs.append(q)
                elif e == ".pdf":
                    pdfs.append(q)
        elif p.is_file():
            e = p.suffix.lower()
            if e in _IMG_EXT:
                imgs.append(p)
            elif e == ".pdf":
                pdfs.append(p)
    imgs = sorted(imgs, key=lambda q: _nat_key(q))
    pdfs = sorted(pdfs, key=lambda q: _nat_key(q))
    if not imgs and not pdfs:
        raise ValueError("没找到能识别的东西（图片 JPG/PNG/BMP/TIF/WEBP，或者 PDF）")

    tmpd = Path(tempfile.mkdtemp(prefix="ftocr_"))
    try:
        pieces: list[tuple[str, object]] = []
        for k, pdf in enumerate(pdfs, start=1):
            try:
                pieces += _pdf_chunks(pdf, tmpd, f"pdf{k:02d}")
            except Exception as exc:
                raise RuntimeError(f"{pdf.name} 打不开：{exc}")
        for i, src in enumerate(imgs):
            dst = tmpd / "ocr" / f"img{i:04d}_{src.stem}.png"
            dst.parent.mkdir(parents=True, exist_ok=True)
            if src.suffix.lower() in (".jpg", ".jpeg", ".png", ".bmp", ".tif", ".tiff"):
                dst = dst.with_suffix(src.suffix.lower())
                shutil.copy2(src, dst)
            else:
                # webp / gif 这些识别脚本不认，先转成 png
                try:
                    from PIL import Image
                    with Image.open(src) as _im:
                        (_im if _im.mode in ("RGB", "L") else _im.convert("RGB")).save(dst)
                except Exception:
                    continue
            pieces.append((src.name, dst))

        need = [x for x in pieces if isinstance(x[1], Path)]
        n_ok = n_bad = 0
        engine = "PDF 文字层"
        got: dict[str, str] = {}

        if need and not (IS_WIN and win_ocr_ready()):
            # 系统 OCR 用不上就退回包里自带的 Tesseract。两种情况：
            #   不是 Windows（麒麟 x86 / 龙芯），系统里根本没有 Windows.Media.Ocr；
            #   是 Windows 但组件被裁了（Win7、LTSC、精简版），以前这里直接断掉。
            exe = _tess_exe()
            if not exe:
                if IS_WIN:
                    raise RuntimeError(
                        "这台 Windows 的识别组件被精简掉了，包里也没带备用引擎，认不了字。\n"
                        "   设置 → 时间和语言 → 语言和区域 → 中文(简体) → 语言选项 → 添加「光学字符识别」")
                raise RuntimeError("这个系统的包里没带文字识别引擎，认不了字"
                                   "（纯文字 PDF 倒是能抽）")
            lang_s = lang or _tess_lang(exe)
            ddir = _tess_data_dir()
            for _title, obj in pieces:
                if not isinstance(obj, Path):
                    continue
                base = obj.with_suffix("")
                argv = [exe, str(obj), str(base), "-l", lang_s]
                if ddir:
                    argv += ["--tessdata-dir", ddir]
                okk, _m = _run_tool(argv, timeout=300)
                f = base.with_suffix(".txt")
                if okk and f.exists() and f.stat().st_size > 0:
                    got[obj.name] = f.read_text(encoding="utf-8", errors="ignore")
                    n_ok += 1
                else:
                    n_bad += 1
            engine = "包内 Tesseract"
            need = []

        if need:
            if not win_ocr_ready():
                raise RuntimeError(
                    "这台 Windows 的识别组件被精简掉了，认不了字。\n"
                    "   设置 → 时间和语言 → 语言和区域 → 中文(简体) → 语言选项 → 添加「光学字符识别」")
            out = tmpd / "r.txt"
            rc, pout, perr = win_ocr_folder(tmpd / "ocr", out)
            why = next((ln.split("|", 2) for ln in (pout or "").splitlines()
                        if ln.strip().startswith("OCRERR|")), None)
            done = next((ln for ln in (pout or "").splitlines()
                         if ln.strip().startswith("OCRDONE|")), "")
            if why:
                _why = {
                    "NoWinMD": "系统把 OCR 组件裁掉了（精简版 / LTSC 常见）",
                    "BridgeMissing": "系统缺 .NET 的 WinRT 桥接组件",
                    "OcrTypeNotFound": "系统里没有 Windows.Media.Ocr",
                    "NoOcrLang": "识别引擎在，但没装中文识别包",
                    "EngineInit": "识别引擎无法初始化",
                    "NoImage": "没有能识别的图片",
                    "BodyError": "识别脚本本身出错",
                }
                code = why[1] if len(why) > 1 else ""
                extra = why[2] if len(why) > 2 else ""
                raise RuntimeError(_why.get(code, code) + (("：" + extra) if extra else ""))
            if out.exists() and out.stat().st_size > 0:
                raw = out.read_text(encoding="utf-8", errors="ignore")
                m = re.search(r"^OCRINFO\|(.+)$", raw, re.M)
                tag = (m.group(1).strip() if m else "")
                got = _split_ocr_blocks(raw)
            if done:
                parts = done.split("|")
                if len(parts) >= 3:
                    try:
                        n_ok, n_bad = int(parts[1]), int(parts[2])
                    except ValueError:
                        pass
            engine = "Windows 自带识别"
            if tag:
                engine += "（" + _ocr_lang_name(tag) + "）"

        blocks: list[str] = []
        for title, obj in pieces:
            if isinstance(obj, Path):
                # 脚本按文件名打块，key 就是那串序号前缀名
                key = next((k for k in got if obj.name in k), None)
                body = got.get(key, "") if key else ""
                if body.startswith("[这张没认出来"):
                    body = ""
                if not body.strip():
                    continue
                blocks.append((title, body))
            else:
                body = str(obj).strip()
                if body:
                    blocks.append((title, body))

        if not blocks:
            raise RuntimeError("没认出文字（图太糊、不是文字图，或者这份 PDF 里本来就没有字）")
        if len(blocks) == 1:
            text = blocks[0][1]
        else:
            text = "\n".join(f"===== {ti} =====\n{bd}\n" for ti, bd in blocks)
        text = _tidy_ocr(text)
        if save_to:
            _write_ocr_file(Path(str(save_to)).expanduser(), text)
        return text, engine, (n_ok or len(blocks)), n_bad
    finally:
        shutil.rmtree(tmpd, ignore_errors=True)


# ---------- 认字还原表格：照字的位置摆回行列 ----------

def _ocr_words_of(img: Path, tmpd: Path, tag: str = "", psm: int = 4) -> list[tuple]:
    """一张图里每个词的框和字，像素坐标。

    表格要用 psm 4（整页当一列竖排文本读）。默认的 psm 6 会把表格线当成字，
    整页只剩几个乱码——实测过，不是猜的。
    """
    import subprocess
    exe = _tess_exe()
    if not exe:
        return []
    stem = "w_" + (re.sub(r"[^0-9A-Za-z]", "", tag) or "img")
    base = tmpd / stem
    argv = [exe, str(img), str(base), "-l", _tess_lang(exe), "--psm", str(psm), "tsv"]
    d = _tess_data_dir()
    if d:
        argv += ["--tessdata-dir", d]
    try:
        subprocess.run(argv, capture_output=True, timeout=600)
    except (OSError, subprocess.SubprocessError):
        return []
    # 表格要的是"每个词自己的框"，不是"一整行的框"——一行里跨列的几个词
    # 要是被拼成一条，后面就再也分不出它们属于不同列了。
    import csv
    words: list[tuple] = []
    try:
        with open(Path(str(base) + ".tsv"), newline="", encoding="utf-8") as fh:
            for r in csv.DictReader(fh, delimiter="\t"):
                if r.get("level") != "5" or not (r.get("text") or "").strip():
                    continue
                try:
                    lft = int(r["left"])
                    top = int(r["top"])
                    wid = int(r["width"])
                    hei = int(r["height"])
                except (KeyError, TypeError, ValueError):
                    continue
                words.append((lft, top, lft + wid, top + hei, r["text"]))
    except (OSError, ValueError):
        return []
    return words


def _win_words_batch(imgs: list[Path], tmpd: Path) -> dict[str, list[tuple]]:
    """Windows 系统识别一次认一批图，回来给每张图的词级框（像素坐标）。

    一张一张弹 PowerShell 要等一两秒的启动开销，一批只付一次。
    """
    import shutil
    if not imgs:
        return {}
    sub = tmpd / "winbatch"
    sub.mkdir(parents=True, exist_ok=True)
    for f in imgs:
        try:
            shutil.copy2(f, sub / f.name)
        except OSError:
            continue
    out = tmpd / "winbatch_out.txt"
    try:
        win_ocr_folder(sub, out)
    except Exception:
        return {}
    metas = _read_win_box(Path(str(out) + ".box"))
    res: dict[str, list[tuple]] = {}
    for name, meta in metas.items():
        sc = meta.get("scale") or 1.0
        rows: list[tuple] = []
        for w in meta.get("words") or []:
            x = w[0] / sc
            y = w[1] / sc
            rows.append((x, y, x + w[2] / sc, y + w[3] / sc, w[4]))
        if rows:
            res[name] = rows
    return res


def _table_grid(words: list[tuple]) -> list[list[str]]:
    """把"每个词在哪儿"摆成行列。

    三步：竖着挨得上的归一行 → 一行里挨得近的并成一格 → 所有格的左边缘对齐的算一列。
    没有框线也能还原，因为靠的是字的实际位置，不是表格线。
    """
    import statistics
    if not words:
        return []
    hs = [w[3] - w[1] for w in words]
    ws = [max(1, w[2] - w[0]) for w in words]
    mh = statistics.median(hs) or 10.0
    mw = statistics.median(ws) or 10.0

    ordered = sorted(words, key=lambda z: (z[1] + z[3]) / 2)
    lines: list[list[tuple]] = []
    for w in ordered:
        cy = (w[1] + w[3]) / 2
        tol = mh * 0.6
        hit = None
        for ln in lines:
            top = min(x[1] for x in ln)
            bot = max(x[3] for x in ln)
            if top - tol <= cy <= bot + tol:
                hit = ln
                break
        if hit is None:
            lines.append([w])
        else:
            hit.append(w)

    cells_rows: list[list[tuple]] = []
    for ln in lines:
        # 按词框中心点排，不能按左边界。
        # Tesseract 给出的词框会互相压边：原文「部门必须严格执行」里，
        # 「必须」的左边界(118)比「门」(121)还靠左，按左边排就串成
        # 「部必须门严格执行」。中心点(x+右)/2 不受这种压边影响。
        ln.sort(key=lambda z: (z[0] + z[2]) / 2.0)
        cells: list[tuple] = []
        for w in ln:
            if cells and w[0] - cells[-1][2] <= mw * 1.5:
                c = cells[-1]
                cells[-1] = (c[0], min(c[1], w[1]), max(c[2], w[2]), max(c[3], w[3]),
                             c[4] + w[4])
            else:
                cells.append(w)
        cells_rows.append(cells)

    lefts = sorted({round(c[0]) for row in cells_rows for c in row})
    starts: list[int] = []
    for x in lefts:
        if not starts or x - starts[-1] > mw * 1.8:
            starts.append(x)

    def col_of(x: int) -> int:
        best, bd = 0, 1e18
        for i, c in enumerate(starts):
            d = abs(x - c)
            if d < bd:
                bd, best = d, i
        return best

    grid: list[list[str]] = [["" for _ in starts] for _ in cells_rows]
    for r, row in enumerate(cells_rows):
        for c in row:
            k = col_of(c[0])
            grid[r][k] = (grid[r][k] + " " + c[4]).strip() if grid[r][k] else c[4]
    return grid


def _save_table_xlsx(sheets: list[tuple[str, list[list[str]]]], target: Path) -> Path:
    """一个工作簿，每张图一个工作表。"""
    from openpyxl import Workbook
    wb = Workbook()
    wb.remove(wb.active)
    for title, grid in sheets:
        name = re.sub(r"[\\/*?:\[\]]", "_", title)[:28] or "Sheet"
        ws = wb.create_sheet(title=name)
        for row in grid:
            ws.append([c for c in row])
        # 列宽按内容放宽一点，中文按两个字符算
        for ci in range(max((len(r) for r in grid), default=0)):
            wide = 8
            for r in grid:
                if ci < len(r) and r[ci]:
                    n = sum(2 if ord(ch) > 0x2E80 else 1 for ch in str(r[ci]))
                    wide = max(wide, min(48, n + 3))
            ws.column_dimensions[ws.cell(row=1, column=ci + 1).column_letter].width = wide
        ws.freeze_panes = "A2"
    if target.suffix.lower() != ".xlsx" or target.is_dir():
        target = target / f"识别表格_{time.strftime('%Y%m%d_%H%M%S')}.xlsx"
    target.parent.mkdir(parents=True, exist_ok=True)
    wb.save(str(target))
    return target


def ocr_table(paths, save_to=None):
    """给界面用：把图片 / 扫描 PDF 里的表格还原成 Excel。

    返回 (份数, 输出路径, 引擎名, 行数合计, 说明)。靠字的位置摆行列，不靠表格线。
    """
    import shutil
    import tempfile

    items: list[tuple[str, Path]] = []
    tmpd = Path(tempfile.mkdtemp(prefix="fttbl_"))
    engine = "包内 Tesseract"
    try:
        from pypdf import PdfReader
    except Exception:
        PdfReader = None

    try:
        for k, one in enumerate(paths or []):
            p = Path(str(one)).expanduser()
            if p.is_dir():
                for q in sorted(p.rglob("*"), key=lambda z: _nat_key(z)):
                    if q.is_file() and (q.suffix.lower() in _IMG_EXT or q.suffix.lower() == ".pdf"):
                        items.append((q.stem, q))
            elif p.is_file():
                items.append((p.stem, p))
        if not items:
            raise RuntimeError("没有能识别的图片或 PDF")

        if not _tess_exe() and not (IS_WIN and win_ocr_ready()):
            raise RuntimeError("这台机器没有可用的文字识别引擎，还原不了表格")
        if IS_WIN and win_ocr_ready():
            engine = "Windows 自带识别"

        # 先把要认的页都摊平：PDF 拆成页图，图片就是它自己
        jobs: list[tuple[str, Path]] = []
        for i, (title, src) in enumerate(items):
            if src.suffix.lower() == ".pdf":
                if PdfReader is None:
                    continue
                try:
                    got = [(t, o) for t, o in _pdf_chunks(src, tmpd, f"t{i:02d}")
                           if isinstance(o, Path)]
                except Exception:
                    continue
                many = len(got) > 1
                for t, o in got:
                    jobs.append((t if many else title, o))
            else:
                jobs.append((title, src))

        use_win = bool(IS_WIN and win_ocr_ready())
        batch = _win_words_batch([g[1] for g in jobs], tmpd) if use_win else {}

        sheets: list[tuple[str, list[list[str]]]] = []
        total_rows = 0
        for j, (jt, img) in enumerate(jobs):
            words = (batch.get(img.name) or []) if use_win else _ocr_words_of(img, tmpd, tag=f"{j:02d}")
            grid = _table_grid(words)
            if not grid:
                continue
            sheets.append((jt, grid))
            total_rows += len(grid)
        if not sheets:
            raise RuntimeError("没认出表格（图太糊，或者里面本来就不是表格）")
        target = Path(str(save_to)).expanduser() if save_to else Path.cwd()
        out = _save_table_xlsx(sheets, target)
        cols = max(len(g[0]) for _, g in sheets)
        return len(sheets), out, engine, total_rows, f"{len(sheets)} 张表，最多 {cols} 列"
    finally:
        shutil.rmtree(tmpd, ignore_errors=True)


_OCR_LANG_NAMES = {
    "zh-hans-cn": "中文简体", "zh-hans": "中文简体", "zh-cn": "中文简体",
    "zh-sg": "中文简体", "zh-hant-tw": "中文繁体", "zh-hant": "中文繁体",
    "zh-hk": "中文繁体", "zh-mo": "中文繁体",
}


def _ocr_lang_name(tag: str) -> str:
    """把引擎给的语言标签翻成人话，认错字的时候先看它。"""
    s = (tag or "").strip().lower()
    if s in _OCR_LANG_NAMES:
        return _OCR_LANG_NAMES[s]
    if s.startswith("zh"):
        return "中文"
    if s.startswith("en"):
        return "英文（认中文会错字）"
    if s == "auto":
        return "跟随系统语言"
    return s or "未知语言"


def _write_ocr_file(target: Path, text: str) -> None:
    """界面里给的保存位置可能是文件夹，也可能是个 .txt 名字，这两种都得认。"""
    if target.suffix.lower() != ".txt" or target.is_dir():
        target = target / f"识别结果_{time.strftime('%Y%m%d_%H%M%S')}.txt"
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(text, encoding="utf-8-sig")


def win_ocr_folder(folder: Path, out_file: Path) -> tuple[int, str, str]:
    """返回 (退出码, 正常输出, 报错)。正常输出里的 OCRERR| 是脚本自己给出的人话原因。"""
    return _run_ps3(_WIN_OCR_PS, {"Folder": str(folder), "Out": str(out_file)}, timeout=3600)


_COM_KIND = {".doc": "word", ".docx": "word", ".wps": "word",
             ".xls": "excel", ".xlsx": "excel", ".et": "excel",
             ".ppt": "ppt", ".pptx": "ppt", ".dps": "ppt"}


def com_to_pdf(src: Path, out: Path) -> tuple[bool, str]:
    kind = _COM_KIND.get(src.suffix.lower())
    if not kind:
        return False, "不认识的文档类型"
    good, msg = _run_ps(_COM_PDF_PS, {"In": str(src), "Out": str(out), "Kind": kind})
    if good and out.exists() and out.stat().st_size > 0:
        return True, "ok"
    tail = (msg or "").strip().splitlines()[-1] if (msg or "").strip() else "未知原因"
    return False, tail


def cmd_ocr(args) -> None:
    """扫描件图片转文字：优先用 Windows 自带识别（不用装），没有再退回 Tesseract。"""
    raw = getattr(args, "dir", None) or _ask_dir(" 扫描件图片或文件夹（回车=当前目录）：")
    imgs, folder = _input_files(raw, _IMG_EXT)
    if not imgs:
        die(f"这里没有图片：{folder}")

    t = getattr(args, "tesseract", None) or ext_state()["tesseract"]
    if IS_WIN and win_ocr_ready():
        out = folder / f"识别结果_{time.strftime('%Y%m%d_%H%M%S')}.txt"
        scan_dir = folder
        tmpd = None
        if len(imgs) == 1 and Path(raw).expanduser().is_file():
            # 只给了一张图：拷到临时目录里识别，免得把同目录其他图一起扫了
            import shutil
            import tempfile
            tmpd = Path(tempfile.mkdtemp(prefix="ftocr_"))
            shutil.copy2(imgs[0], tmpd / imgs[0].name)
            scan_dir = tmpd
        print(f" 共 {len(imgs)} 张，用系统自带的识别引擎，请稍等…")
        rc, pout, perr = win_ocr_folder(scan_dir, out)
        if tmpd is not None:
            import shutil
            shutil.rmtree(tmpd, ignore_errors=True)

        # 先认脚本自己给出的 OCRERR，其次才算成功；最后才用英文报错兜底
        why_line = ""
        done_line = ""
        for ln in (pout or "").splitlines():
            ln = ln.strip()
            if ln.startswith("OCRERR|"):
                why_line = ln
            elif ln.startswith("OCRDONE|"):
                done_line = ln

        if not why_line and out.exists() and out.stat().st_size > 0:
            try:
                _txt = out.read_text(encoding="utf-8", errors="ignore")
                out.write_text(_tidy_ocr(_txt), encoding="utf-8-sig")
            except Exception:
                pass
            n_ok = n_bad = 0
            if done_line:
                parts = done_line.split("|")
                if len(parts) >= 3:
                    try:
                        n_ok, n_bad = int(parts[1]), int(parts[2])
                    except ValueError:
                        pass
            msg = f"识别完成：{out.name}"
            if n_ok or n_bad:
                msg += f"（成功 {n_ok} 张"
                if n_bad:
                    msg += f"，{n_bad} 张没认出来"
                msg += "）"
            ok(msg)
            open_out(out, open_file=True)
            return

        warn("系统自带识别这次没跑通，改用 Tesseract")
        if why_line:
            _why = {
                "NoWinMD": "系统把 OCR 组件裁掉了（精简版 / LTSC 常见）",
                "BridgeMissing": "系统缺 .NET 的 WinRT 桥接组件，自带的识别引擎调不动",
                "OcrTypeNotFound": "系统里没有 Windows.Media.Ocr（精简版 / LTSC 常见）",
                "NoOcrLang": "识别引擎在，但没有中文语言包",
                "EngineInit": "识别引擎无法初始化",
                "StorageTypeNotFound": "加载不了文件读取组件",
                "BitmapTypeNotFound": "加载不了图像解码组件",
                "NoAsTask": "异步桥接方法缺失",
                "NoImage": "这个文件夹里没有能识别的图片",
                "BodyError": "识别脚本本身出错",
                "NoSystemRoot": "取不到 Windows 目录",
            }
            parts = why_line.split("|", 2)
            code = parts[1] if len(parts) > 1 else ""
            extra = parts[2] if len(parts) > 2 else ""
            print(f"   （原因：{_why.get(code, code)}{('；' + extra) if extra else ''}）")
            _WIN_OCR_OK = False
            globals()["_WIN_OCR_OK"] = False
        else:
            tail = (perr or "").splitlines()[-1].strip() if (perr or "").strip() else "没拿到任何输出"
            print(f"   （原因：{tail}）")
    if not t:
        die("OCR 没成功。Windows 10/11 自带识别一般可用，若提示没有语言包：\n"
            "   · 设置 → 时间和语言 → 语言 → 中文 → 语言选项 → 添加「光学字符识别」\n"
            "   · 或装 Tesseract（免费）：https://github.com/UB-Mannheim/tesseract/wiki")
    lang = getattr(args, "lang", None) or _tess_lang(t)
    print(f" 共 {len(imgs)} 张，识别语言 {lang}，开始 OCR（一张约 1–3 秒）")
    merged: list[str] = []
    for i, src in enumerate(imgs, start=1):
        _prog_count(i - 1, len(imgs), note=src.name[:20])
        base = src.with_suffix("")
        argv = [t, str(src), str(base), "-l", lang]
        _tdd = _tess_data_dir()
        if _tdd:
            argv += ["--tessdata-dir", _tdd]   # 包内自带的语言数据，不碰系统的
        okk, msg = _run_tool(argv, timeout=300)
        txt_file = base.with_suffix(".txt")
        if okk and txt_file.exists() and txt_file.stat().st_size > 0:
            merged.append(f"===== {src.name} =====")
            merged.append(txt_file.read_text(encoding="utf-8", errors="ignore").strip())
            merged.append("")
        else:
            warn(f"识别失败：{src.name}（{msg.splitlines()[-1] if msg else '未知原因'}）")
        if _is_tty() and i % 5 == 0:
            print(f"   …… {i}/{len(imgs)}")
    if not merged:
        die("一张都没识别出来，检查 Tesseract 语言包（中文要 chi_sim）")
    out = folder / f"识别结果_{time.strftime('%Y%m%d_%H%M%S')}.txt"
    out.write_text("\n".join(merged) + "\n", encoding="utf-8-sig")
    ok(f"识别完成，已合并成一个文本：{out.name}")
    open_out(out, open_file=True)


# =============================================================================
# 7. Excel 合并 / PDF 合并与拆分
# =============================================================================

def _is_our_output(p: Path) -> bool:
    """本工具自己生成的合并结果，扫目录时要跳过，不然合着合着把上次的结果也合进去。"""
    return p.name.startswith(("合并PDF_", "合并表格_", "合并结果_"))


def _pick_files(raw_paths: list, exts: tuple, label: str, soft: bool = False) -> list[Path]:
    """输入 = 文件 + 文件夹混着都行；文件夹里按名字自然序取同类文件。"""
    got: list[Path] = []
    for p in raw_paths:
        p = Path(p).expanduser().resolve()
        if p.is_dir():
            # 子文件夹也要收（案卷常常是 第1卷/xxx.pdf 这种结构），按相对路径自然排序
            # 但要把本工具之前生成的结果排除掉，否则反复合并会越滚越大
            found = [q for q in p.rglob("*")
                     if q.is_file() and q.suffix.lower() in exts and not _is_our_output(q)]
            got.extend(sorted(found, key=lambda q: _nat_key(Path(q.relative_to(p)))))
        elif p.is_file():
            if p.suffix.lower() in exts:
                got.append(p)
            else:
                print(f"  [跳过] 不是 {label}：{p.name}"
                      + ("（老的 .xls/.doc 请先另存为 .xlsx/.docx）"
                         if p.suffix.lower() in (".xls", ".doc") else ""))
    if not got and not soft:
        die("没找到可用的 %s（%s）" % (label, " / ".join(exts)))
    return got


_CN_DIGITS = {"零": 0, "〇": 0, "一": 1, "二": 2, "两": 2, "三": 3, "四": 4,
              "五": 5, "六": 6, "七": 7, "八": 8, "九": 9}
_CN_UNITS = {"十": 10, "百": 100, "千": 1000}
_CN_CHARS = "".join(list(_CN_DIGITS) + list(_CN_UNITS))


def _cn_to_int(s: str):
    """把「一 / 十二 / 二十三 / 一百零五」翻成数字；不是纯中文数字就返回 None。"""
    if not s or any(ch not in _CN_CHARS for ch in s):
        return None
    total = cur = 0
    for ch in s:
        if ch in _CN_DIGITS:
            cur = _CN_DIGITS[ch]
        else:                       # 十、百、千
            unit = _CN_UNITS[ch]
            total += (cur or 1) * unit
            cur = 0
    return total + cur


def _nat_key(p):
    """自然排序键：数字按数值比（10 排在 9 后面），中文数字也认（第二卷在第十卷前）。

    返回 (类别, 值) 元组：0=数字 1=中文数字 2=普通文本，类别不同不比大小。
    """
    name = p.name if isinstance(p, Path) else str(p)
    out = []
    for chunk in re.split(r"(\d+)", name):
        if not chunk:
            continue
        if chunk.isdigit():
            out.append((0, int(chunk)))
            continue
        for part in re.split(f"([{_CN_CHARS}]+)", chunk):
            if not part:
                continue
            if all(ch in _CN_CHARS for ch in part):
                v = _cn_to_int(part)
                if v is not None:
                    out.append((1, v))
                    continue
            out.append((2, part.lower()))
    return out


def _sheet_head_and_rows(ws, scan: int = 20):
    """找出真正的表头行（首行常是大标题/空行），返回 (表头列表, 数据迭代器)。
    判据：前 scan 行里非空单元格最多的一行；并列取最靠上的；不足 2 格就退回第一行。"""
    import itertools
    head_rows = []
    it = ws.iter_rows(values_only=True)
    for row in it:
        head_rows.append(row)
        if len(head_rows) >= scan:
            break
    if not head_rows:
        return None, None

    def nz(r):
        return sum(1 for c in r if c is not None and str(c).strip() != "")

    best_i, best_n = 0, -1
    for i, r in enumerate(head_rows):
        n = nz(r)
        if n > best_n:
            best_i, best_n = i, n
    if best_n < 2:
        best_i = 0
    heads = [str(c).strip() if c is not None else "" for c in head_rows[best_i]]
    while heads and heads[-1] == "":          # 去掉尾部空列
        heads.pop()
    if not heads:
        return None, None
    # 补一个占位名给中间的空列，避免列错位
    for k, h in enumerate(heads):
        if h == "":
            heads[k] = f"未命名列{k + 1}"
    data_it = itertools.chain(head_rows[best_i + 1:], it)
    return heads, data_it


def _xlsx_image_rows(src: Path, sheet_name: str) -> list[int]:
    """返回插了图片的那些行（行号从 1 起）。没有图片就返回空，不加载整本工作簿。"""
    try:
        import zipfile
        with zipfile.ZipFile(src) as z:
            if not any(x.startswith("xl/media/") for x in z.namelist()):
                return []
    except Exception:
        return []
    try:
        import openpyxl
        wb = openpyxl.load_workbook(src)
        ws = wb[sheet_name] if sheet_name in wb.sheetnames else wb[wb.sheetnames[0]]
        rows: set[int] = set()
        for im in (getattr(ws, "_images", None) or []):
            fr = getattr(getattr(im, "anchor", None), "_from", None)
            r = getattr(fr, "row", None)
            if r is not None:
                rows.add(int(r) + 1)
        wb.close()
        return sorted(x for x in rows if x > 0)
    except Exception:
        return []


def cmd_xlsx_split(args) -> None:
    """Excel 拆分：按列值 / 每 N 行 / 每张工作表，拆成多个 xlsx。

    做法是「复制整个文件，再删掉不属于这一份的行」——这样样式、列宽、
    合并单元格、条件格式全都不用管，原样留在每一份里。
    """
    src = Path(args.file).expanduser().resolve()
    if not src.exists():
        die(f"文件不存在：{src}")
    if src.suffix.lower() not in (".xlsx", ".xlsm"):
        die("只支持 .xlsx / .xlsm（老 .xls 先用 Excel 另存为 .xlsx）")
    if src.stat().st_size == 0:
        die(f"{src.name} 是 0 字节的空文件")

    try:
        import openpyxl
        from openpyxl.utils import column_index_from_string
    except ImportError:
        die("这台机器没带 Excel 引擎（openpyxl）。\n"
            "   用 文件工具箱.bat 启动就自带，不要用系统 python 直接跑。")

    mode = (getattr(args, "mode", None) or "col").lower()
    out_dir = Path(args.out).expanduser().resolve() if getattr(args, "out", None) \
        else src.parent / f"{src.stem}_拆分"
    out_dir.mkdir(parents=True, exist_ok=True)
    header = max(0, int(getattr(args, "header", 1) or 0))

    try:
        wb0 = openpyxl.load_workbook(src, read_only=True, data_only=True)
    except Exception as exc:
        die(f"打不开这个表格：{exc}")
    sheet_name = (getattr(args, "sheet", None) or "").strip() or wb0.sheetnames[0]
    if sheet_name not in wb0.sheetnames:
        die(f"没有这张工作表：{sheet_name}（有：{'、'.join(wb0.sheetnames)}）")

    made: list[Path] = []

    # ---------- 每张工作表一个文件 ----------
    if mode == "sheet":
        for name in wb0.sheetnames:
            dst = unique_path(out_dir / f"{_safe_name(src.stem, '表')}_{_safe_name(name, 'sheet')}.xlsx")
            shutil.copy2(src, dst)
            wb = openpyxl.load_workbook(dst)
            for other in list(wb.sheetnames):
                if other != name:
                    del wb[other]
            wb.save(dst)
            wb.close()
            made.append(dst)
            ok(f"{name} → {dst.name}")
        wb0.close()
        ok(f"拆成 {len(made)} 份 → {out_dir}")
        info(f"输出：{out_dir}")
        open_out(out_dir)
        return

    ws0 = wb0[sheet_name]
    max_row = ws0.max_row or 0
    if max_row <= header:
        die("这张表只有表头，没有数据行")

    # ---------- 智能：判断"哪里是另一份"，不是找空行 ----------
    # 依据强弱：标题行 → 页眉图片 → 重复表头 → 每段开头同样的文字 → 分组列 → 空行。
    # 空行只在别的证据全都没有时才用：它只是排版习惯，有的表全篇不留空行，
    # 也有的表随手空一行歇口气，拿它当分段证据最容易拆错。
    groups0: list[tuple[str, list[int]]] = []
    if mode == "auto":
        cols_n = min(ws0.max_column or 1, 30)

        def _row_texts(r: int) -> list[str]:
            out = []
            for c in range(1, cols_n + 1):
                try:
                    v = ws0.cell(row=r, column=c).value
                except Exception:
                    v = None
                out.append("" if v is None else str(v).strip())
            return out

        def _row_blank(r: int) -> bool:
            try:
                return all(t == "" for t in _row_texts(r))
            except Exception:
                return False

        def _seg_from_starts(starts: list[int], why: str) -> bool:
            """段起点 → 段。起点少于两个就当没认出来，不硬拆。"""
            starts = sorted({s for s in starts if header + 1 <= s <= max_row})
            if not starts:                 # 一个起点也能切出两段，别急着否掉
                return False
            b = list(starts)
            if b[0] > header + 1:
                b = [header + 1] + b
            b.append(max_row + 1)
            segs = [(b[k], b[k + 1] - 1) for k in range(len(b) - 1)]
            segs = [(a, e) for a, e in segs
                    if e >= a and not all(_row_blank(r) for r in range(a, e + 1))]
            if len(segs) < 2:
                return False
            info(f"按{why}认出 {len(segs)} 段")
            for k, (a, e) in enumerate(segs, 1):
                groups0.append((f"第{k}段({a}-{e}行)", list(range(a, e + 1))))
            return True

        # —— 1. 标题行：一两格有字、字不多，下一行突然变成一张表 ——
        try:
            merged_rows: set[int] = set()
            try:
                for m in ws0.merged_cells.ranges:
                    if (m.max_col - m.min_col + 1) >= max(2, cols_n // 2):
                        merged_rows.update(range(m.min_row, m.max_row + 1))
            except Exception:
                pass
            title_rows: list[int] = []
            for r in range(header + 1, max_row + 1):
                texts = [t for t in _row_texts(r) if t]
                if not (1 <= len(texts) <= 2):
                    continue
                t0 = texts[0]
                if not (2 <= len(t0) <= 40):
                    continue
                nxt = [t for t in _row_texts(r + 1) if t] if r < max_row else []
                if len(nxt) < 3:                      # 下一行不是表头/数据，不算标题
                    continue
                big = bold = False
                try:
                    f = ws0.cell(row=r, column=1).font
                    bold = bool(f and f.bold)
                    big = bool(f and f.sz and float(f.sz) >= 14)
                except Exception:
                    pass
                if bold or big or r in merged_rows:
                    title_rows.append(r)
            if not _seg_from_starts(title_rows, "标题行"):
                groups0.clear()
        except Exception:
            groups0.clear()

        # —— 2. 页眉图片：每份文档第一页放的那个 logo ——
        if not groups0:
            try:
                img_rows = _xlsx_image_rows(src, sheet_name)
                if 2 <= len(img_rows) <= 60:
                    gaps = [b - a for a, b in zip(img_rows, img_rows[1:])]
                    if gaps and min(gaps) >= 2:       # 每行都有图的是图标列，不是分段
                        if not _seg_from_starts(img_rows, "图片位置"):
                            groups0.clear()
            except Exception:
                groups0.clear()

        # —— 3. 重复表头：一张表里叠了好几份，隔一段又出现一次同样的表头 ——
        if not groups0 and header:
            try:
                hdr = [tuple(_row_texts(r)) for r in range(1, header + 1)]
                reps: list[int] = []
                for r in range(header + 1, max_row - header + 2):
                    if [tuple(_row_texts(x)) for x in range(r, r + header)] == hdr:
                        reps.append(r)
                if not _seg_from_starts(reps, "重复出现的表头"):
                    groups0.clear()
            except Exception:
                groups0.clear()

        # —— 4. 每段开头是同样格式的文字，比如都以「合同编号：」起头 ——
        if not groups0:
            try:
                good_rows: list[int] = []
                for c in range(1, cols_n + 1):
                    seen: dict[str, list[int]] = {}
                    for r in range(header + 1, max_row + 1):
                        v = ws0.cell(row=r, column=c).value
                        if v is None:
                            continue
                        t = str(v).strip()
                        m = re.match(r"^([^:：]{2,10})[:：]", t)
                        if m:
                            seen.setdefault(m.group(1), []).append(r)
                    for _k, rows in seen.items():
                        if len(rows) >= 2:
                            good_rows = rows
                            break
                    if good_rows:
                        break
                if not _seg_from_starts(good_rows, "每段开头同样的文字"):
                    groups0.clear()
            except Exception:
                groups0.clear()

        # —— 5. 分组列：部门、类别、月份这类，一种值一份 ——
        if not groups0:
            kw = re.compile(r"(部门|单位|科室|班组|类别|类型|分类|分组|组别|项目|区域|地区|"
                            r"月份|年月|日期|状态|级别|归属|公司|客户|供应商|负责人)")
            best: tuple[float, int, str, dict] | None = None
            for c in range(1, cols_n + 1):
                name = ws0.cell(row=header, column=c).value if header else None
                name = str(name).strip() if name not in (None, "") else f"第{c}列"
                cnt: dict[str, int] = {}
                for r in range(header + 1, max_row + 1):
                    v = ws0.cell(row=r, column=c).value
                    if v is None or str(v).strip() == "":
                        continue
                    k = str(v).strip()
                    cnt[k] = cnt.get(k, 0) + 1
                u = len(cnt)
                if u < 2 or u > 60 or u >= max_row - header:
                    continue
                # 每个值只有一行就等于"每行拆一份"，那不叫按类别分组，别硬拆
                if sum(cnt.values()) / u < 1.3:
                    continue
                score = 0.0
                if kw.search(name):
                    score += 50
                if 3 <= u <= 20:
                    score += 30
                elif u < 3:
                    score += 5
                if sum(cnt.values()) / u >= 2:
                    score += 15
                score -= abs(u - 8) * 0.5
                if best is None or score > best[0]:
                    best = (score, c, name, cnt)
            if best:
                _sc, c, name, cnt = best
                info(f"没有更硬的证据，按「{name}」这一列的值分组，共 {len(cnt)} 组")
                for key in cnt:
                    rows = [r for r in range(header + 1, max_row + 1)
                            if ws0.cell(row=r, column=c).value is not None
                            and str(ws0.cell(row=r, column=c).value).strip() == key]
                    groups0.append((_safe_name(key, "组"), rows))

        # —— 6. 空行：最后才用 ——
        if not groups0:
            blanks = [r for r in range(header + 1, max_row + 1) if _row_blank(r)]
            edge: list[int] = []
            for r in blanks:
                if not edge or r - edge[-1] > 1:
                    edge.append(r)
            if edge:
                segs: list[tuple[int, int]] = []
                st = header + 1
                for r in edge:
                    if r - st >= 1:
                        segs.append((st, r - 1))
                    st = r + 1
                if max_row - st >= 1:
                    segs.append((st, max_row))
                segs = [(a, b) for a, b in segs
                        if not all(_row_blank(r) for r in range(a, b + 1))]
                if len(segs) >= 2:
                    info(f"没有别的线索，只能按空行分段：{len(segs)} 段（空行不一定代表分页，"
                         f"拆完请核对）")
                    for k, (a, b) in enumerate(segs, 1):
                        groups0.append((f"第{k}段({a}-{b}行)", list(range(a, b + 1))))

        if not groups0:
            die("没找到能自动拆分的依据：\n"
                "   · 没有标题行、没有重复表头、也没有一列的值适合分组；\n"
                "   · 改成「按某一列的值」自己指定列，或「按每 N 行」。")
        mode = "_filled"


    # ---------- 分组：拿到 每一组 → 行号列表 ----------
    groups: list[tuple[str, list[int]]] = []
    if mode == "_filled":
        groups = groups0
    elif mode == "rows":
        every = max(1, int(getattr(args, "every", 20) or 20))
        data = list(range(header + 1, max_row + 1))
        for i in range(0, len(data), every):
            part = data[i:i + every]
            groups.append((f"第{part[0]}-{part[-1]}行", part))
    else:
        col_raw = (getattr(args, "col", None) or "A").strip().upper()
        try:
            col_idx = int(col_raw) if col_raw.isdigit() else column_index_from_string(col_raw)
        except Exception:
            die(f"列写得不对：{col_raw}（写 A 或 1 都行）")
        buckets: dict[str, list[int]] = {}
        order: list[str] = []
        for r in range(header + 1, max_row + 1):
            v = ws0.cell(row=r, column=col_idx).value
            key = "" if v is None else str(v).strip()
            if key not in buckets:
                buckets[key] = []
                order.append(key)
            buckets[key].append(r)
        if not order:
            die("这一列下面没有数据")
        width = max(2, len(str(len(order))))
        for i, key in enumerate(order, 1):
            label = key or "空值"
            groups.append((f"{label}", buckets[key]))

    if len(groups) > 500:
        die(f"要拆成 {len(groups)} 份，太多了。换个列，或改成按每 N 行拆。")

    total_rows = max_row
    for label, rows in groups:
        keep = set(rows)
        if header:
            keep |= set(range(1, header + 1))
        # 不保留的连续区间，从后往前删
        dels: list[tuple[int, int]] = []
        run_start = None
        for r in range(1, total_rows + 1):
            if r not in keep:
                if run_start is None:
                    run_start = r
            elif run_start is not None:
                dels.append((run_start, r - 1))
                run_start = None
        if run_start is not None:
            dels.append((run_start, total_rows))

        dst = unique_path(out_dir / f"{_safe_name(src.stem, '表')}_{_safe_name(label, '分组')}.xlsx")
        shutil.copy2(src, dst)
        wb = openpyxl.load_workbook(dst)
        ws = wb[sheet_name] if sheet_name in wb.sheetnames else wb[wb.sheetnames[0]]
        for a, b in reversed(dels):
            ws.delete_rows(a, b - a + 1)
        wb.save(dst)
        wb.close()
        made.append(dst)
        ok(f"{label}：{len(rows)} 行 → {dst.name}")

    wb0.close()
    if not made:
        die("没拆出任何文件")
    ok(f"拆成 {len(made)} 份 → {out_dir}")
    info(f"输出：{out_dir}")
    open_out(out_dir)


def cmd_xlsx_merge(args) -> None:
    """多个 Excel 合成一份：默认纵向追加成一张总表（表头只留一份）。"""
    try:
        import openpyxl
        from openpyxl.styles import Font, Alignment
        from openpyxl.utils import get_column_letter
    except ImportError:
        die("这台机器没带 Excel 引擎（openpyxl）。\n"
            "   用 文件工具箱.bat 启动就自带，不要用系统 python 直接跑。")

    files = _pick_files(args.paths, (".xlsx", ".xlsm"), "Excel 文件")
    mode = getattr(args, "mode", None) or "append"
    add_src = not getattr(args, "no_src", False)
    out = _merge_output_path(files[0], getattr(args, "out", None), ".xlsx")
    files = [f for f in files if f.resolve() != out]      # 别把输出文件自己又读回去

    if mode == "sheets":
        wb_out = openpyxl.Workbook()
        wb_out.remove(wb_out.active)
        used: set[str] = set()
        for i, f in enumerate(files, start=1):
            _prog_count(i - 1, len(files), note=f.name[:24])
            try:
                wb_in = openpyxl.load_workbook(f, data_only=True)
            except Exception as exc:
                warn(f"跳过 {f.name}：{_explain_error(exc)}")
                continue
            for ws_in in wb_in.worksheets:
                base = (f.stem if len(wb_in.worksheets) == 1 else f"{f.stem}_{ws_in.title}")[:31]
                name, n = base, 1
                while name in used:
                    n += 1
                    name = f"{base[:28]}_{n}"
                used.add(name)
                ws_out = wb_out.create_sheet(name)
                for row in ws_in.iter_rows(values_only=True):
                    if any(c is not None and str(c) != "" for c in row):
                        ws_out.append(list(row))
        if not wb_out.worksheets:
            die("一个表都没读进来，检查文件是不是真的 .xlsx")
        wb_out.save(out)
        ok(f"已合并 {len(files)} 个文件 → {out.name}（{len(wb_out.worksheets)} 个工作表）")
        open_out(out)
        return

    # append：自动找表头 → 按列名对齐 → 纵向追加（多工作表一起合）
    only_first = bool(getattr(args, "first_sheet", False))
    header: list[str] = []
    idx_map: list[int] = []
    rows_all: list[list] = []
    skipped: list[str] = []
    used_files: set = set()
    multi_sheet = False

    if not only_first:                        # 先看有没有多工作表的文件，决定要不要加"来源工作表"列
        for f in files:
            try:
                wb0 = openpyxl.load_workbook(f, read_only=True)
            except Exception:
                continue
            try:
                if len(wb0.worksheets) > 1:
                    multi_sheet = True
            finally:
                wb0.close()
            if multi_sheet:
                break

    for i, f in enumerate(files, start=1):
        _prog_count(i - 1, len(files), note=f.name[:24])
        try:
            wb_in = openpyxl.load_workbook(f, data_only=True, read_only=True)
        except Exception as exc:
            skipped.append(f"{f.name}（{_explain_error(exc)}）")
            continue
        sheets = wb_in.worksheets[:1] if only_first else wb_in.worksheets
        for ws_in in sheets:
            try:
                heads, data_it = _sheet_head_and_rows(ws_in)
            except Exception as exc:
                warn(f"跳过 {f.name}/{ws_in.title}：{_explain_error(exc)}")
                continue
            if heads is None:
                continue
            sheet_name = ws_in.title if multi_sheet else ""
            if header:
                if len(heads) < 2:
                    continue                  # 只有一列的说明页 / 标题页，静默跳过
                if not any(h in heads for h in header):
                    where = f"{f.name}/{ws_in.title}" if multi_sheet else f.name
                    warn(f"{where} 的列跟前面的表完全不一样（{'、'.join(heads[:3])}…），已跳过")
                    continue
            if not header:
                header = list(heads)
                idx_map = list(range(len(heads)))
            else:
                idx_map = [heads.index(h) if h in heads else -1 for h in header]
                missing = [h for h, k in zip(header, idx_map) if k < 0]
                if missing and len(heads) > 1:
                    where = f"{f.name}/{ws_in.title}" if multi_sheet else f.name
                    warn(f"{where} 少了这些列，按空值处理：{'、'.join(missing[:5])}"
                         + ("…" if len(missing) > 5 else ""))
            for row in data_it:
                vals = [row[k] if (0 <= k < len(row)) else None for k in idx_map]
                if any(v is not None and str(v) != "" for v in vals):
                    tail = [f.name] if add_src else []
                    if multi_sheet:
                        tail.append(sheet_name)
                    rows_all.append(vals + tail)
                    used_files.add(f.name)
        wb_in.close()
        if i % 20 == 0 and _is_tty():
            print(f"   …… 已读 {i}/{len(files)}")

    if not header:
        die("这些表都是空的，没东西可合并")
    if not rows_all:
        die("这些表都没有可合并的数据行（只有表头或全空）")

    wb_out = openpyxl.Workbook()
    ws = wb_out.active
    ws.title = "总表"
    tail_cols = (["来源文件"] if add_src else []) + (["来源工作表"] if multi_sheet else [])
    head = header + tail_cols
    ws.append(head)
    for c in range(1, len(head) + 1):
        cell = ws.cell(row=1, column=c)
        cell.font = Font(bold=True)
        cell.alignment = Alignment(horizontal="center", vertical="center")
    for row in rows_all:
        ws.append(row)
    ws.freeze_panes = "A2"
    for c, h in enumerate(head, start=1):
        widest = max([len(str(h))] + [len(str(r[c - 1])) for r in rows_all[:200] if r[c - 1] is not None] or [8])
        ws.column_dimensions[get_column_letter(c)].width = min(max(8, widest + 2), 42)
    wb_out.save(out)
    ok(f"已合并 {len(used_files)} 个文件、{len(rows_all)} 行 → {out.name}")
    if skipped:
        warn("这些没读进来：" + "；".join(skipped[:3]))
    open_out(out)


def cmd_pdf_merge(args) -> None:
    """多个 PDF 合成一个，顺序 = 你给的顺序（给文件夹就按文件名里的数字排）。"""
    try:
        from pypdf import PdfWriter, PdfReader
    except ImportError:
        die("这台机器没带 PDF 引擎（pypdf）。用 文件工具箱.bat 启动就自带。")
    files = _pick_files(args.paths, (".pdf",), "PDF 文件")
    out = _merge_output_path(files[0], getattr(args, "out", None), ".pdf")
    files = [f for f in files if f.resolve() != out]

    writer = PdfWriter()
    total_pages = 0
    failed: list[str] = []
    for i, f in enumerate(files, start=1):
        _prog_count(i - 1, len(files), note=f.name[:24])
        try:
            reader = PdfReader(str(f))
            if reader.is_encrypted:
                pw = getattr(args, "password", None) or ""
                if not reader.decrypt(pw):
                    failed.append(f"{f.name}（有打开密码，得先解开才能合）")
                    continue
            for page in reader.pages:
                writer.add_page(page)
            total_pages += len(reader.pages)
        except Exception as exc:
            failed.append(f"{f.name}（{_explain_error(exc)}）")
    if total_pages == 0:
        die("一页都没合并进来，检查文件是不是真的 PDF")
    with open(out, "wb") as fh:
        writer.write(fh)
    ok(f"已合并 {len(files) - len(failed)} 个 PDF、{total_pages} 页 → {out.name}"
       f"（{human_size(out.stat().st_size)}）")
    if failed:
        warn("这些跳过了：" + "；".join(failed[:3]))
    open_out(out)


# PDF 拆分的"智能"两档：先看目录书签（作者标的，最准），没有再看页面开头标题
_PDF_HEAD_PAT = re.compile(
    r"^(?:第\s*[一二三四五六七八九十百零两0-9]+\s*[章节篇部卷条]"
    r"|[一二三四五六七八九十]+\s*[、.．]"
    r"|[0-9]{1,2}\s*[、.．]\s*\S"
    r"|附\s*[件表录]\s*[0-9一二三四五六七八九十]*"
    r"|附录\s*[A-Z0-9一二三四五六七八九十]*"
    r"|(?:Chapter|Part|Section)\s+\d+"
    r"|[\u4e00-\u9fa5]{1,8}[篇卷部册]\s*[《【\[]"
    r")"
)


def _pdf_outline_marks(reader) -> list[tuple[int, str]]:
    """从 PDF 的目录书签里取拆分点：[(页码, 标题)]。书签是作者自己标的，不会错。"""
    try:
        items = reader.outline
    except Exception:
        return []
    marks: list[tuple[int, str]] = []

    def walk(node):
        for it in node:
            if isinstance(it, list):
                walk(it)
                continue
            try:
                pg = reader.get_destination_page_number(it) + 1
            except Exception:
                continue
            if pg <= 0:
                continue
            t = str(getattr(it, "title", "") or "").strip()
            marks.append((pg, t or f"第{pg}页"))

    walk(items)
    seen: set[int] = set()
    out: list[tuple[int, str]] = []
    for pg, t in marks:
        if pg in seen:
            continue
        seen.add(pg)
        out.append((pg, t))
    out.sort(key=lambda x: x[0])
    return out


def _pdf_heading_marks(reader, limit: int = 400) -> list[tuple[int, str]]:
    """没有书签时，只看每页最开头几行里的章节标题，正文里出现的"第X章"不算。"""
    marks: list[tuple[int, str]] = []
    n = len(reader.pages)
    for i in range(min(n, limit)):
        try:
            txt = reader.pages[i].extract_text() or ""
        except Exception:
            continue
        lines = [ln.strip() for ln in txt.splitlines() if ln.strip()][:4]
        for ln in lines:
            if len(ln) > 40:
                break
            if _PDF_HEAD_PAT.match(ln):
                marks.append((i + 1, ln))
                break
    out: list[tuple[int, str]] = []
    for pg, t in marks:
        # 同一页只会有一个标记（上面找到就 break），所以这里只防重复页，
        # 不能按"相差不到 2 页就丢"——那样每页一个章节的文档会被砍掉一半。
        if out and pg <= out[-1][0]:
            continue
        out.append((pg, t))
    return out


def _pdf_spans_from_marks(marks: list[tuple[int, str]], n: int) -> list[tuple[int, int, str]]:
    """把 (页码, 标题) 变成 (起始页, 结束页, 标题)，页号从 1 开始、含端点。"""
    spans: list[tuple[int, int, str]] = []
    for k, (pg, t) in enumerate(marks):
        start = max(1, pg)
        end = marks[k + 1][0] - 1 if k + 1 < len(marks) else n
        if start > end:
            continue
        spans.append((start, end, t))
    if spans and spans[0][0] > 1:            # 第一个书签不在第 1 页，前面那截单独一份
        spans.insert(0, (1, spans[0][0] - 1, "开头"))
    return spans


def cmd_pdf_split(args) -> None:
    """拆 PDF：按页、每 N 页一份、或只抽指定页。"""
    try:
        from pypdf import PdfWriter, PdfReader
    except ImportError:
        die("这台机器没带 PDF 引擎（pypdf）。用 文件工具箱.bat 启动就自带。")
    path = Path(args.file).expanduser().resolve()
    if not path.is_file():
        die(f"找不到这个 PDF：{path}")
    try:
        reader = PdfReader(str(path))
    except Exception as exc:
        die(f"打不开这个 PDF：{_explain_error(exc)}")
    if reader.is_encrypted:
        pw = getattr(args, "password", None)
        if not pw:
            print(" 这个 PDF 有打开密码。")
            pw = _ask_password(argparse.Namespace(password=None), "输入", confirm=False)
        if not reader.decrypt(pw):
            die("这个 PDF 的密码不对，没法拆。")
    n = len(reader.pages)
    if n == 0:
        die("这个 PDF 一页都没有")
    out_dir = Path(args.out).expanduser().resolve() if getattr(args, "out", None) else path.parent
    out_dir.mkdir(parents=True, exist_ok=True)
    stem = path.stem

    def _write(pages: list[int], suffix: str) -> Path:
        w = PdfWriter()
        for i in pages:
            w.add_page(reader.pages[i])
        dest = unique_path(out_dir / f"{stem}_{suffix}.pdf")
        with open(dest, "wb") as fh:
            w.write(fh)
        return dest

    pages_arg = getattr(args, "pages", None)
    if pages_arg:
        want: list[int] = []
        for part in str(pages_arg).replace("，", ",").split(","):
            part = part.strip()
            if not part:
                continue
            if "-" in part:
                a, b = part.split("-", 1)
                a = int(a) if a.strip() else 1
                b = int(b) if b.strip() else n
                want.extend(range(a, b + 1))
            else:
                want.append(int(part))
        want = [p for p in want if 1 <= p <= n]
        if not want:
            die(f"页号超出范围（这份 PDF 共 {n} 页）")
        dest = _write([p - 1 for p in want], "抽页")
        ok(f"已抽出 {len(want)} 页 → {dest.name}")
        open_out(dest)
        return

    # 智能两档：目录书签 → 页面标题。都不沾再退回按页数均分
    mode = (getattr(args, "mode", None) or "auto").lower()
    if mode in ("auto", "bookmark", "heading"):
        marks: list[tuple[int, str]] = []
        where = ""
        if mode in ("auto", "bookmark"):
            marks = _pdf_outline_marks(reader)
            where = "目录书签"
        if not marks and mode in ("auto", "heading"):
            marks = _pdf_heading_marks(reader)
            where = "页面开头标题"
        if not marks:
            if mode == "bookmark":
                die("这个 PDF 没有目录书签。\n"
                    "   · 改成「智能」让它按页面标题猜，或选「每 N 页一份」按页数拆")
            if mode == "heading":
                die("没在页面开头认出章节标题。\n"
                    "   · 可能这份 PDF 是扫描件（图片），文字提取不出来；\n"
                    "   · 改用「按每 N 页一份」按页数拆更稳")
            info("这份 PDF 没有书签，页面开头也没认出标题，改成按每页拆。")
        if marks:
            spans = _pdf_spans_from_marks(marks, n)
            if not spans:
                die("识别到的拆分点都在同一页，没法拆")
            info(f"识别到 {len(marks)} 个拆分点（来自{where}）：")
            for pg, t in marks[:20]:
                print(f"     第 {pg} 页  {t}")
            if len(marks) > 20:
                print(f"     …还有 {len(marks) - 20} 个")
            made: list[Path] = []
            width = max(2, len(str(len(spans))))
            for i, (a, b, t) in enumerate(spans, start=1):
                _prog_count(i - 1, len(spans), note=f"{a}-{b} 页")
                tag = f"{i:0{width}d}_{_safe_name(t, 'part')[:24]}"
                made.append(_write(list(range(a - 1, b)), tag))
            ok(f"按{where}拆成 {len(made)} 份（共 {n} 页）→ {out_dir}")
            open_out(made[0].parent)
            return

    every = getattr(args, "every", None) or 1
    every = max(1, int(every))
    made: list[Path] = []
    groups = [(s, min(s + every - 1, n)) for s in range(1, n + 1, every)]
    for i, (a, b) in enumerate(groups, start=1):
        _prog_count(i - 1, len(groups), note=f"{a}-{b} 页")
        tag = f"{a:03d}" if a == b else f"{a:03d}-{b:03d}"
        made.append(_write(list(range(a - 1, b)), tag))
    ok(f"已拆成 {len(made)} 份（共 {n} 页）→ {out_dir}")
    open_out(made[0].parent)


# ---------------------------------------------------------------- 压缩包看里面
def _seven_out(args: list, password: str = "", timeout: int = 300) -> str:
    """跑一次压缩软件，把它的输出原样拿回来（编码乱就替换，不崩）。"""
    cmd = list(args)
    if password:
        cmd.insert(1, f"-p{password}")
    cmd.insert(1, "-y")
    _log_ext(cmd)
    kw = {"stdout": subprocess.PIPE, "stderr": subprocess.STDOUT,
          "stdin": subprocess.DEVNULL, "timeout": timeout}
    if os.name == "nt":
        kw["creationflags"] = 0x08000000
    p = subprocess.run(cmd, **kw)
    raw = p.stdout or b""
    for enc in ("utf-8", "mbcs" if os.name == "nt" else "utf-8", "gbk"):
        try:
            out = raw.decode(enc)
            break
        except Exception:
            continue
    else:
        out = raw.decode("utf-8", "replace")
    if p.returncode != 0:
        raise RuntimeError((out.strip().splitlines() or ["压缩软件返回错误"])[-1][:160])
    return out


def _bz_list_exe() -> str:
    """列目录要用 bz.exe（l 命令仅 bz.exe 支持）；当前若是 bc.exe，去同目录找 bz.exe。"""
    exe = _bz_path()
    if not exe:
        return ""
    if Path(exe).name.lower() == "bz.exe":
        return exe
    return _sibling_cmd(exe, ("bz.exe",)) or ""


def _parse_bz_names(text: str) -> list[dict]:
    """解析 `bz.exe l -list:s` 的文件名输出。官方未给固定表格样例，按行宽松提取：
    只丢空行、分隔线、表头和统计行；拿不准的行保留，宁可多列也不误删真实文件名。"""
    skip = ("archive:", "path:", "type:", "size:", "compressed:", "original:",
            "files:", "folders:", "total", "method:", "encrypted:",
            "attributes:", "date:", "time:", "name:")
    items: list[dict] = []
    for raw in (text or "").splitlines():
        line = raw.strip()
        if not line or set(line) <= set("-=._ "):
            continue
        low = line.lower()
        if low in ("name", "files", "folders"):
            continue
        if any(low.startswith(p) for p in skip):
            continue
        if ("files" in low or "folders" in low) and any(c.isdigit() for c in low):
            continue
        isdir = line.endswith("/") or line.endswith("\\")
        name = line.rstrip("/\\").strip()
        if name:
            items.append({"name": name, "size": 0, "isdir": isdir})
    return items


def _bandizip_list(path: Path, password: str = "") -> dict | None:
    """没有 7-Zip 时借 Bandizip 的 bz.exe 列目录。

    返回 None：本机没有 Bandizip；返回 preview=False：有 Bandizip 但列不了
    （只有 bc.exe、输出无法解析、文件名加密等），前端据此提示直接整包解压，
    而不是甩一句“得装 7-Zip”。密码问题仍抛 NeedPassword，由前端先弹框。
    """
    exe = _bz_list_exe()
    if not exe:
        return None
    cmd = [exe, "l", "-list:s", "-y"]
    if password:
        cmd.append(f"-p:{password}")
    cmd.append(str(path))
    done, msg = _run_pack_tool(cmd, timeout=180)
    low = (msg or "").lower()
    pw_like = any(h in low for h in ("password", "encrypted", "enter password",
                                     "密码", "加密"))
    if not done:
        if pw_like:
            raise NeedPassword([path.name], wrong=bool(password), kind="archive")
        return {"kind": "bandizip", "items": [], "note": "",
                "encrypted": False, "preview": False}
    items = _parse_bz_names(msg)
    if not items:
        if pw_like and not password:
            raise NeedPassword([path.name], wrong=False, kind="archive")
        return {"kind": "bandizip", "items": [], "note": "",
                "encrypted": bool(password), "preview": False}
    return {"kind": "bandizip", "items": items[:2000], "note": "",
            "encrypted": bool(password), "preview": True}


def arc_list(path: Path, password: str = "") -> dict:
    """看一眼包里有什么，不解开。zip 用内置，7z/rar 借本机的 7-Zip。

    加密包必须先给对密码才返回文件列表：前端在预览前先弹密码框，
    避免“预览了半天、勾选解压才报密码错并留下空文件夹”。
    没给密码 / 密码错统一抛 NeedPassword，由服务端转成前端密码框。
    """
    items: list[dict] = []
    note = ""
    if zipfile.is_zipfile(path):
        with zipfile.ZipFile(path) as z:
            infos = z.infolist()
            for i in infos:
                items.append({"name": i.filename, "size": i.file_size,
                              "isdir": i.is_dir()})
            encrypted = any(i.compress_type == 99 or (i.flag_bits & 0x1)
                            for i in infos)
            if encrypted:
                if not password:
                    raise NeedPassword([path.name], wrong=False, kind="archive")
                # 试读第一个加密文件条目即可验证口令（AES 校验码 / ZipCrypto），
                # 不写盘；密码错在这里抛出，目标目录根本还没创建。
                probe = next((i for i in infos if not i.is_dir() and
                               (i.compress_type == 99 or (i.flag_bits & 0x1))),
                              None)
                if probe is not None:
                    try:
                        _zip_read_member(z, path, probe, password)
                    except ValueError as exc:
                        if _is_password_error_text(str(exc)):
                            raise NeedPassword([path.name], wrong=True,
                                               kind="archive")
                        raise
        return {"kind": "zip", "items": items, "note": note,
                "encrypted": encrypted}
    seven = find_7z()
    if not seven:
        # 没装 7-Zip：Bandizip 的 bz.exe 也能列目录；都不行就友好降级为整包解压。
        bz_info = _bandizip_list(path, password)
        if bz_info is not None:
            return bz_info
        raise RuntimeError("这个包要看内容得有 7-Zip 或 Bandizip 命令行版（bz.exe）；"
                           "当前可以直接点「开始解压」整包解，包里只有一个文件时"
                           "会自动平铺到压缩包旁边，不会多套一层文件夹。")
    try:
        text = _seven_out([seven, "l", "-slt", str(path)], password=password)
    except RuntimeError as exc:
        if _is_password_error_text(str(exc)):
            raise NeedPassword([path.name], wrong=bool(password),
                               kind="archive")
        raise
    cur = None
    for raw in text.splitlines():
        line = raw.rstrip()
        if line.startswith("Path = "):
            if cur:
                items.append(cur)
            cur = {"name": line[7:], "size": 0, "isdir": False}
        elif cur is not None and line.startswith("Size = "):
            try:
                cur["size"] = int(line[7:].strip())
            except ValueError:
                pass
        elif cur is not None and line.startswith("Attributes = "):
            val = line[13:].strip().split()[0] if line[13:].strip() else ""
            if val.startswith("D"):
                cur["isdir"] = True
        elif cur is not None and line.startswith("Folder = "):
            cur["isdir"] = line[9:].strip() in ("+", "1")
    if cur:
        items.append(cur)
    # 第一块是包自己，去掉
    if items and items[0]["name"].lower().endswith(path.name.lower()):
        items = items[1:]
    # 7z -slt 对加密条目输出 “Encrypted = +”；文件名加密时可能一条都列不出。
    encrypted = "Encrypted = +" in text
    if encrypted and not password:
        raise NeedPassword([path.name], wrong=False, kind="archive")
    if not items and _is_password_error_text(text):
        raise NeedPassword([path.name], wrong=bool(password), kind="archive")
    return {"kind": "7z", "items": items, "note": note,
            "encrypted": encrypted}


def arc_extract_pick(path: Path, names: list, out_dir: Path, password: str = "",
                     flat: bool = False, beside_if_one: bool = False,
                     force: bool = False):
    """只把点名的几个挑出来，别的留在包里。

    flat=True 就都放到一层；beside_if_one=True 且只出来一个文件时，
    不套文件夹，直接放到压缩包旁边（返回 (个数, 实际位置)）。

    加密条目缺密码 / 密码错时抛 NeedPassword，由服务端转成前端密码框；
    force=True（用户明确说“没密码，硬试”）时不再弹，按普通失败返回。
    """
    # 不在函数开头建 out_dir：密码错 / 没密码时，最终目录根本不该出现。
    if zipfile.is_zipfile(path):
        n = 0
        with zipfile.ZipFile(path) as z:
            have = set(z.namelist())
            picked = []
            for nm in names:
                if nm in have and not nm.endswith("/"):
                    picked.append(z.getinfo(nm))
            # 没给密码且选中的条目里有加密的：先统一要密码，
            # 避免解到一半才失败、在目标目录留下半截文件。
            if not force and not password:
                locked = [i for i in picked
                          if i.compress_type == 99 or (i.flag_bits & 0x1)]
                if locked:
                    raise NeedPassword([path.name], wrong=False, kind="archive")
            used = set()
            made = False
            for info in picked:
                rel = zip_safe_name(info) or PurePosixPath(info.filename).name
                if flat:
                    base = PurePosixPath(rel).name or "文件"
                    stem, suf = os.path.splitext(base)
                    cand, k = base, 1
                    while cand in used:          # 平铺时要防重名
                        cand = f"{stem}_{k}{suf}"; k += 1
                    used.add(cand)
                    target = out_dir / cand
                else:
                    target = out_dir / rel
                try:
                    data = _zip_read_member(z, path, info, password)
                except ValueError as exc:
                    if not force and _is_password_error_text(str(exc)):
                        raise NeedPassword([path.name], wrong=bool(password),
                                           kind="archive")
                    raise
                # 密码验证通过、真正要写盘时才建目录。
                if not made:
                    out_dir.mkdir(parents=True, exist_ok=True)
                    made = True
                target.parent.mkdir(parents=True, exist_ok=True)
                target.write_bytes(data)
                n += 1
        return _pick_settle(out_dir, n, beside_if_one)
    seven = find_7z()
    if not seven:
        raise RuntimeError("勾选解压需要 7-Zip（Bandizip 暂不支持按文件名挑着解）；"
                           "直接点「开始解压」整包解即可，单个文件会自动平铺到压缩包旁边")
    args = [seven, "e" if flat else "x", f"-o{out_dir}", str(path)]
    args += [str(x) for x in names]
    # 外部内核可能在密码校验前就建好输出目录；记下它原本是否存在，
    # 密码失败时只回收“本次新建且仍为空”的目录，绝不碰用户原有文件夹。
    existed = out_dir.exists()
    try:
        text = _seven_out(args, password=password)
    except RuntimeError as exc:
        if not force and _is_password_error_text(str(exc)):
            _remove_empty_new_dir(out_dir, existed)
            raise NeedPassword([path.name], wrong=bool(password), kind="archive")
        raise
    if "Everything is Ok" not in text and os.name == "nt":
        detail = (text.strip().splitlines() or ["未知原因"])[-1][:120]
        if not force and _is_password_error_text(detail):
            _remove_empty_new_dir(out_dir, existed)
            raise NeedPassword([path.name], wrong=bool(password), kind="archive")
        raise RuntimeError("解压没成功：" + detail)
    return _pick_settle(out_dir, len(names), beside_if_one)


def _remove_empty_new_dir(d: Path, existed: bool) -> None:
    """密码失败后回收“本次新建且仍为空”的输出目录。

    原本就存在、或里面已经有文件的目录一律不删，避免误伤用户数据。
    """
    try:
        if existed or not d.is_dir():
            return
        if any(d.iterdir()):
            return
        d.rmdir()
    except OSError:
        pass


def _pick_settle(out_dir: Path, n: int, beside_if_one: bool):
    """挑出来只有一个文件时，从文件夹里挪到包旁边，别让用户多点一层。"""
    if not beside_if_one:
        return n, out_dir
    if not out_dir.exists():
        # 一个文件都没写出来（例如没勾选条目）时，目录可能根本没建。
        return n, out_dir
    files = [p for p in out_dir.rglob("*") if p.is_file()]
    if len(files) != 1:
        return n, out_dir
    src = files[0]
    dst = unique_path(out_dir.parent / src.name)
    try:
        shutil.move(str(src), str(dst))
    except Exception:
        return n, out_dir
    for d in sorted((p for p in out_dir.rglob("*") if p.is_dir()),
                    key=lambda p: len(p.parts), reverse=True):
        try:
            d.rmdir()
        except OSError:
            pass
    try:
        out_dir.rmdir()
    except OSError:
        pass
    return n, dst


def _parse_page_sel(text: str, total: int) -> list[int]:
    """'1-3,5,8-10' → [1,2,3,5,8,9,10]，超出范围的丢掉。空 = 全部。"""
    t = str(text or "").replace("，", ",").replace("－", "-").replace("–", "-").strip()
    if not t:
        return list(range(1, total + 1))
    want: list[int] = []
    for part in t.split(","):
        part = part.strip()
        if not part:
            continue
        if "-" in part:
            a, b = part.split("-", 1)
            a = int(a) if a.strip() else 1
            b = int(b) if b.strip() else total
            want.extend(range(a, b + 1))
        else:
            want.append(int(part))
    out, seen = [], set()
    for p in want:
        if 1 <= p <= total and p not in seen:
            seen.add(p); out.append(p)
    return out


def _parse_rotate(text: str) -> tuple[int, dict]:
    """'90' 是整份都转；'1:90,3:180' 是挑页转。角度按顺时针算。"""
    t = str(text or "").replace("，", ",").strip()
    if not t:
        return 0, {}
    if ":" not in t:
        try:
            return int(t) % 360, {}
        except ValueError:
            return 0, {}
    per: dict[int, int] = {}
    for part in t.split(","):
        if ":" not in part:
            continue
        a, b = part.split(":", 1)
        try:
            per[int(a)] = int(b) % 360
        except ValueError:
            continue
    return 0, per


def cmd_pdf_pages(args) -> None:
    """挑页 + 旋转，存成新 PDF：不想要的页直接不选，想倒过来的给个角度。"""
    try:
        from pypdf import PdfReader, PdfWriter
    except ImportError:
        die("这台机器没带 PDF 引擎（pypdf）。重新解压一次程序就有。")
    path = Path(args.file).expanduser().resolve()
    if not path.is_file():
        die(f"找不到这个 PDF：{path}")
    try:
        reader = PdfReader(str(path))
        if reader.is_encrypted:
            pw = getattr(args, "password", None) or ""
            if not reader.decrypt(pw):
                die("这个 PDF 有打开密码，先在「解密」里放开再处理。")
        total = len(reader.pages)
    except Exception as exc:
        die(f"打不开这个 PDF：{_explain_error(exc)}")
    if not total:
        die("这个 PDF 一页都没有")
    keep = _parse_page_sel(getattr(args, "keep", "") or "", total)
    if not keep:
        die(f"选的页都不在这份 PDF 里（一共 {total} 页）")
    all_ang, per = _parse_rotate(getattr(args, "rotate", "") or "")

    out = Path(args.out).expanduser().resolve() if getattr(args, "out", None) else \
        unique_path(path.parent / f"{path.stem}_整理.pdf")
    out.parent.mkdir(parents=True, exist_ok=True)
    w = PdfWriter()
    for pno in keep:
        page = reader.pages[pno - 1]
        ang = per.get(pno, all_ang)
        if ang:
            page = page.rotate(ang)
        w.add_page(page)
    with open(out, "wb") as fh:
        w.write(fh)
    ok(f"从 {total} 页里留下 {len(keep)} 页"
       + (f"（转了 {sum(1 for x in keep if per.get(x, all_ang))} 页）" if (all_ang or per) else "")
       + f" → {out.name}（{human_size(out.stat().st_size)}）")
    open_out(out)


def cmd_pdf_images(args) -> None:
    """把 PDF 里嵌的图片抠出来（扫描件拆图、合同里扒印章都用得上）。"""
    try:
        from pypdf import PdfReader
    except ImportError:
        die("这台机器没带 PDF 引擎（pypdf）。重新解压一次程序就有。")
    path = Path(args.file).expanduser().resolve()
    if not path.is_file():
        die(f"找不到这个 PDF：{path}")
    out_raw = getattr(args, "out", None)
    if out_raw:
        outdir = Path(out_raw).expanduser().resolve()
        if outdir.is_file():
            outdir = outdir.parent / (outdir.stem + _on("_图片", "_images"))
        elif outdir.suffix and not outdir.is_dir():
            outdir = outdir.parent / outdir.stem
    else:
        outdir = path.parent / f"{path.stem}_图片"
    try:
        reader = PdfReader(str(path))
        if reader.is_encrypted and not reader.decrypt(getattr(args, "password", "") or ""):
            die("这个 PDF 有打开密码，先解开再抽图。")
    except Exception as exc:
        die(f"打不开这个 PDF：{_explain_error(exc)}")
    pairs: list[tuple[str, bytes]] = []
    empty = 0
    for pno, page in enumerate(reader.pages, start=1):
        try:
            imgs = list(page.images)
        except Exception:
            imgs = []
        if not imgs:
            empty += 1
            continue
        for idx, im in enumerate(imgs, start=1):
            try:
                data = im.data
            except Exception:
                continue
            name = Path(getattr(im, "name", "") or f"img{idx}.png").name
            stem, ext = os.path.splitext(name)
            if not ext:
                ext = ".png"
            pairs.append((f"p{pno:03d}_{idx}{ext}", data))
    if not pairs:
        die("这份 PDF 里没有能直接抠出来的图片（多半是矢量图或整页扫描的压缩流）")
    if len(pairs) == 1 and not out_raw:
        # 只有一张就不套文件夹，直接放 PDF 旁边
        name, data = pairs[0]
        one = unique_path(path.parent / name)
        one.write_bytes(data)
        ok(f"抠出 1 张图 → {one.name}")
        if empty:
            warn(f"{empty} 页里没有独立图片（正文是矢量或整页图，抠不出来）")
        open_out(path.parent)
        return
    outdir.mkdir(parents=True, exist_ok=True)
    for name, data in pairs:
        (outdir / name).write_bytes(data)
    ok(f"抠出 {len(pairs)} 张图 → {outdir}")
    if empty:
        warn(f"{empty} 页里没有独立图片（正文是矢量或整页图，抠不出来）")
    open_out(outdir)


def cmd_topdf(args) -> None:
    """Word/Excel/PPT 转 PDF：优先用本机 WPS/Office 直接导出，没有才用 LibreOffice。"""
    so = getattr(args, "soffice", None) or ext_state()["office"]
    if not IS_WIN and not so:
        die("转 PDF 需要本机已装 WPS / Office / LibreOffice 之一。\n"
            "        Windows 上只要装了 WPS 或 Office 就能直接用，不用另装东西。")
    exts = {".doc", ".docx", ".xls", ".xlsx", ".ppt", ".pptx", ".wps", ".et", ".dps"}
    raw = getattr(args, "dir", None)
    if isinstance(raw, (list, tuple)):
        entries = [str(x) for x in raw if str(x).strip()]
    else:
        entries = [raw] if raw else []
    if not entries:
        entries = [_ask_dir(" 文档或文件夹（回车=当前目录）：")]
    docs: list[Path] = []
    seen: set[str] = set()
    folder: Path | None = None
    for one in entries:
        got, base = _input_files(one, exts)
        if folder is None:
            folder = base
        for d in got:
            if str(d) not in seen:
                seen.add(str(d))
                docs.append(d)
    if not docs:
        die(f"这里没有 Word / Excel / PPT：{folder}")
    print(f" 共 {len(docs)} 个文件，PDF 直接出在各自文档旁边（不再套一层文件夹）")
    done = 0
    skipped: list[str] = []
    first_out: Path | None = None
    for _i, src in enumerate(docs, start=1):
        _prog_count(_i - 1, len(docs), note=src.name[:20])
        # 一个 doc 就出一个同名 pdf，落在它自己旁边：一月/汇总.docx → 一月/汇总.pdf
        target = unique_path(src.with_suffix(".pdf"))
        okk, msg = (False, "本机没有 WPS/Office 的导出接口")
        if IS_WIN:
            okk, msg = com_to_pdf(src, target)
            if not okk and so:
                print("      WPS/Office 没转成，改用 LibreOffice")
        if not okk and so:
            # LibreOffice 只会按原文件名往 --outdir 里吐，先收进临时目录再搬到正确位置
            tmpdir = Path(tempfile.mkdtemp(prefix="ftpdf_"))
            try:
                okk2, msg2 = _run_tool([so, "--headless", "--norestore", "--convert-to", "pdf",
                                        "--outdir", str(tmpdir), str(src)], timeout=600)
                made = tmpdir / (src.stem + ".pdf")
                if okk2 and made.exists():
                    try:
                        shutil.move(str(made), str(target))
                        okk = True
                    except Exception:
                        okk = False
                else:
                    okk = False
                msg = msg2 if not okk else ""
            finally:
                shutil.rmtree(tmpdir, ignore_errors=True)
        if okk and target.exists() and target.stat().st_size > 0:
            done += 1
            if first_out is None:
                first_out = target
        else:
            skipped.append(f"{src.name}（{(msg or '未知原因').splitlines()[-1][:80]}）")
            warn(f"      失败：{(msg or '未知原因').splitlines()[-1]}")
    if done == 0:
        die("一个都没转成。多半是本机既没有 WPS/Office，也没有 LibreOffice ——\n"
            "   · 最省事的办法：在 WPS 里打开，点「输出为 PDF」\n"
            "   · 或装 LibreOffice（免费）：https://zh-cn.libreoffice.org/download/libreoffice/")
    ok(f"转换完成：成功 {done}/{len(docs)} 个，PDF 就在原文件旁边")
    if skipped:
        warn(f" 有 {len(skipped)} 个没转成：")
        for s in skipped[:10]:
            print(f"      · {s}")
        if len(skipped) > 10:
            print(f"      · 还有 {len(skipped) - 10} 个，详情见上面的逐条提示")
    open_out(first_out.parent if first_out else folder)


def cmd_extmenu() -> None:
    """外部工具菜单：没装的直接标出来，点它会告诉你去哪下。"""
    st = ext_state()
    names = {"magick": "ImageMagick", "tesseract": "Tesseract"}
    while True:
        print()
        print("  ── 图片与工具 ──")
        print("""
  [1] 图片转格式 jpg/png/bmp/gif/tif
  [2] 扫描件转文字 OCR
  [3] Word/Excel/PPT 转 PDF
  [b] 回主菜单""")
        try:
            c = input(" 请选择：").strip().lower()
        except (EOFError, KeyboardInterrupt):
            print()
            return
        if c in ("b", "q", ""):
            return
        try:
            if c == "1":
                cmd_imgconv(None)
            elif c == "2":
                cmd_ocr(None)
            elif c == "3":
                cmd_topdf(None)
            else:
                warn("没有这个选项")
        except SystemExit:
            pass


def cmd_sysmenu() -> None:
    """支持配置子菜单。"""
    while True:
        print("""
  ── 支持配置 ──
  [1] 电脑配置
  [2] 组件检测
  [3] 环境自检
  [4] 磁盘测速
  [b] 回主菜单""")
        try:
            c = input(" 请选择：").strip().lower()
        except (EOFError, KeyboardInterrupt):
            print()
            return
        if c in ("b", "q", ""):
            return
        if c == "3":
            try:
                cmd_doctor(argparse.Namespace())
            except SystemExit:
                pass
        elif c == "1":
            cmd_sysinfo(None)
        elif c == "2":
            cmd_envcheck(None)
        elif c == "4":
            raw = input(" 测哪个盘？（直接回车=当前目录，或输入 E:\\ 这样的路径）：").strip()
            try:
                cmd_diskspeed(argparse.Namespace(path=raw or "."))
            except SystemExit:
                pass
        else:
            warn("没有这个选项")


# =============================================================================
# 保险柜：把文件夹装进一个加密文件，离开输密码锁上，回来输密码打开
# 柜子本身永远躺在硬盘上是密文；"上锁/解锁"只是打开或关掉对外的明文窗口，
# 所以 10 GB 的柜子上锁也是一秒，不用重新加密一遍。
# =============================================================================

_VAULT_MAGIC = b"FTVAULT1"
# 块越小，同一文件能被更多线程同时读 —— 小文件（照片、文档）多的时候这个才提得动速
# 1MB 一块：2.8MB 的文件也能切成 3 块并行读，磁盘队列不会只有 1 个请求
_VAULT_CHUNK = 4 << 20       # 4MB：减少分片和线程调度次数；老柜子头里记着自己那块大小
_VAULT_CHUNK_LEGACY = 16 << 20  # 老柜子没记块大小，仍按 16MB 读
_VAULT_ITERS = 600_000       # 和 ENC_ITER 对齐；柜子里记了实际用的次数，老柜子照样能开
_VAULT_SC_N = 1 << 16        # scrypt 内存开销 64 MB，故意让它贵，抗 GPU
_VAULT_SC_R = 8
_VAULT_SC_P = 1
_VAULT_SC_MAXMEM = 256 * 1024 * 1024   # OpenSSL 默认只允许 32MB，得自己放开


_CTR_PACK = struct.Struct("<Q").pack_into


def _ctr_counters(start: int, blocks: int) -> bytes:
    """快速造 CTR 计数器缓冲区：高位 8 字节恒为 0，只写低 8 字节。"""
    buf = bytearray(blocks << 4)
    pk = _CTR_PACK
    for i in range(blocks):
        pk(buf, i << 4, start + i)
    return bytes(buf)


def _vault_iv(fkey: bytes, index: int) -> bytes:
    return hmac.new(fkey, b"iv" + struct.pack("<Q", index), hashlib.sha256).digest()[:16]


def _vault_chunk_crypt(fkey: bytes, data: bytes, index: int) -> bytes:
    """第 index 块（16MB）用独立 IV 做 CBC：块间无依赖，可并行、可单独定位。"""
    if not data:
        return b""
    pad = (-len(data)) % 16
    return _aes_cbc_bulk(fkey, data + b"\0" * pad, _vault_iv(fkey, index))


def _vault_chunk_decrypt(fkey: bytes, data: bytes, index: int) -> bytes:
    if not data:
        return b""
    if len(data) % 16:
        raise RuntimeError("数据块长度不对")
    return _aes_cbc_bulk(fkey, data, _vault_iv(fkey, index), decrypt=True)


def _vault_crypt(key: bytes, data: bytes, start_block: int = 1) -> bytes:
    """AES-256-CTR（16 字节小端计数器），可以从第 N 块接着算，用来分片处理大文件。"""
    if not data:
        return b""
    n = (len(data) + 15) // 16
    try:
        counters = _ctr_counters(start_block, n)
        ks = _aes_ecb_bulk(key, counters)
        if ks[:16] != AES(key).encrypt_block(counters[:16]):
            raise RuntimeError("引擎结果不一致")
    except Exception:
        aes = AES(key)
        ks = b"".join(aes.encrypt_block(struct.pack("<QQ", start_block + i, 0))
                      for i in range(n))
    return _xor_chunked(data, ks[:len(data)])


def _vault_derive(password: str, salt: bytes, iters: int = 0,
                  kdf: str = "pbkdf2", n: int = 0, r: int = 0, p: int = 0) -> bytes:
    """口令 → 32 字节主密钥。

    新柜子用 scrypt（内存硬性，破解时每个候选口令都要吃 64MB 内存，GPU 优势被抹平）；
    老柜子头里记的是 pbkdf2，就照原样派生 —— 旧文件永远能开，这是硬要求。
    """
    pw = password.encode("utf-8")
    if kdf == "scrypt":
        try:
            return hashlib.scrypt(pw, salt=salt, n=n or _VAULT_SC_N,
                                  r=r or _VAULT_SC_R, p=p or _VAULT_SC_P,
                                  dklen=32, maxmem=_VAULT_SC_MAXMEM)
        except (ValueError, AttributeError):
            pass          # 老 OpenSSL 没开放 scrypt，退回 PBKDF2 也得能把柜子打开
    return hashlib.pbkdf2_hmac("sha256", pw, salt, iters or _VAULT_ITERS, 32)


def _vault_h(master: bytes, *parts: bytes) -> bytes:
    h = hmac.new(master, digestmod=hashlib.sha256)
    for part in parts:
        h.update(part)
    return h.digest()


# ---------- 藏 / 还原：只改目录项，不碰数据，同盘毫秒级 ----------
# 为什么单独做：真加密必须把整份数据读一遍再写一遍，2GB 就得等；而"公用电脑
# 上不想让人随手翻"，绝大多数情况只要让人看不见就够了。改名字只是文件系统里
# 一次指针改写，同盘一个字节都不用搬。

def _hide_state_file() -> Path:
    return Path.home() / ".filetool_hidden.json"


def _hide_load() -> list:
    try:
        d = json.loads(_hide_state_file().read_text("utf-8"))
        return list(d.get("items") or [])
    except Exception:
        return []


def _hide_save(items: list) -> None:
    try:
        _hide_state_file().write_text(
            json.dumps({"items": items}, ensure_ascii=False, indent=1), "utf-8")
    except Exception as exc:
        warn(f"清单没存上，以后不好还原：{exc}")


def _hide_mask_name(src: Path) -> str:
    """起个像系统缓存的名字，和原内容毫无关联。"""
    tag = os.urandom(4).hex()
    name = f"SystemCache_{tag}" if src.is_dir() else f"SystemCache_{tag}{src.suffix}"
    return name if IS_WIN else "." + name


def _hide_attr(p: Path, on: bool) -> None:
    if not IS_WIN:
        return                      # Linux/macOS 靠名字前导点就隐藏了
    try:
        subprocess.run(["attrib", "+h +s" if on else "-h -s", str(p)],
                       capture_output=True, timeout=20)
    except Exception:
        pass


def _hide_one(src: Path, to_dir: Path | None = None, name: str | None = None) -> dict:
    src = Path(_clean_path(str(src))).expanduser()
    if not src.exists():
        raise SystemExit(f"找不到：{src}")
    if name and any(c in name for c in '\\/:*?"<>|'):
        raise SystemExit('名字里不能有 \\ / : * ? " < > | 这些字符')
    parent = Path(to_dir) if to_dir else src.parent
    if to_dir:
        parent.mkdir(parents=True, exist_ok=True)
    dname = name or _hide_mask_name(src)
    dst = parent / dname
    k = 1
    while dst.exists():
        k += 1
        suf = src.suffix
        stem = Path(dname).stem if suf else dname
        dst = parent / (f"{stem}_{k}{suf}" if suf else f"{stem}_{k}")
    try:
        same_drive = (os.stat(src.parent).st_dev == os.stat(parent).st_dev)
    except Exception:
        same_drive = src.parent.resolve() == parent.resolve()
    t0 = time.time()
    if same_drive:
        os.rename(src, dst)              # 同盘 = 只改目录项，数据一个字节都不动
    else:
        shutil.move(str(src), str(dst))  # 换盘才真拷，这时慢是盘的上限
    used = round(time.time() - t0, 3)
    _hide_attr(dst, True)
    return {"src": str(src), "dst": str(dst),
            "at": time.strftime("%Y-%m-%d %H:%M"), "moved": not same_drive,
            "secs": used}


def cmd_hide(args) -> None:
    raw = [x for x in (getattr(args, "paths", None) or []) if str(x).strip()]
    if not raw:
        die("要藏什么？把文件或文件夹拖进来，例如：hide D:\\台账")
    to_dir = None
    if getattr(args, "to", None):
        to_dir = Path(_clean_path(args.to)).expanduser()
    items = _hide_load()
    for r in raw:
        try:
            rec = _hide_one(Path(r), to_dir, getattr(args, "name", None))
        except SystemExit as exc:
            warn(str(exc))
            continue
        items.append(rec)
        tail = "，跨盘搬了数据所以慢" if rec["moved"] else "，没搬数据"
        ok(f"已藏：{Path(rec['src']).name} → 现名 {Path(rec['dst']).name}"
           f"（{rec['secs']} 秒{tail}）")
    _hide_save(items)
    info("还原：show 看清单，show 1 还原第 1 项")


def cmd_show(args) -> None:
    items = _hide_load()
    idxs = [x for x in (getattr(args, "idx", None) or []) if str(x).strip()]
    if not idxs:
        if not items:
            info("清单是空的，现在没有藏起来的东西")
            return
        print()
        for i, it in enumerate(items, 1):
            gone = "" if Path(it["dst"]).exists() else "   ← 现名已找不到"
            print(f"  [{i}] {it['src']}")
            print(f"      现名：{it['dst']}{gone}   （{it.get('at', '')}）")
        print()
        info("还原：show 1（多个编号空格隔开）")
        return
    killed = set()
    for s in idxs:
        try:
            k = int(s)
        except ValueError:
            warn(f"编号不对：{s}")
            continue
        if not (1 <= k <= len(items)):
            warn(f"没有第 {k} 项")
            continue
        it = items[k - 1]
        if id(it) in killed:
            continue
        dst, src = Path(it["dst"]), Path(it["src"])
        if not dst.exists():
            warn(f"第 {k} 项的现名找不到：{dst}（被删了或又被改了名），先留在清单里")
            continue
        src.parent.mkdir(parents=True, exist_ok=True)
        target = src
        m = 0
        while target.exists():
            m += 1
            target = src.parent / (f"{src.stem}_还原{m}{src.suffix}" if src.suffix
                                   else f"{src.stem}_还原{m}")
        _hide_attr(dst, False)
        shutil.move(str(dst), str(target))
        killed.add(id(it))
        ok(f"已还原：{target}")
    _hide_save([it for it in items if id(it) not in killed])


def cmd_hidemenu() -> None:
    print("""
 【藏起来 / 还原】
   只改名字加隐藏属性，不碰文件内容，同盘几毫秒完成。
   适合：公用电脑上不想让人随手翻到。这是"看不见"，不是"打不开"。
      [1] 藏起来
      [2] 清单 / 还原
      [0] 回主菜单""")
    while True:
        try:
            c = input(" 请选择：").strip()
        except (EOFError, KeyboardInterrupt):
            print()
            return
        if c in ("", "0", "q", "Q", "b", "B"):
            return
        if c == "1":
            try:
                raw = input(" 拖文件或文件夹进来（多个用空格隔开）：").strip()
            except (EOFError, KeyboardInterrupt):
                print()
                return
            if not raw:
                continue
            paths = _split_paths(raw)
            if not paths:
                warn("没认出路径")
                continue
            items = _hide_load()
            for p in paths:
                try:
                    rec = _hide_one(Path(p))
                except SystemExit as exc:
                    warn(str(exc))
                    continue
                items.append(rec)
                ok(f"已藏：{Path(rec['src']).name} → 现名 {Path(rec['dst']).name}"
                   f"（{rec['secs']} 秒）")
            _hide_save(items)
            print("  （要还原，选 [2]）")
        elif c == "2":
            if not _hide_load():
                info("清单是空的")
                continue
            print()
            for i, it in enumerate(_hide_load(), 1):
                gone = "" if Path(it["dst"]).exists() else "   ← 现名已找不到"
                print(f"  [{i}] {it['src']}")
                print(f"      现名：{it['dst']}{gone}")
            print()
            try:
                pick = input(" 要还原哪几个（编号，空格隔开，回车=不还原）：").strip()
            except (EOFError, KeyboardInterrupt):
                print()
                return
            if pick:
                cmd_show(argparse.Namespace(idx=pick.split()))


# ---------- 文件夹上锁：用 NTFS 权限拒绝，位置和名字一个字都不动 ----------
# 为什么要有这个：真加密会把文件夹变成 .fvault，名字变了、位置变了，等于告诉
# 对方"这里原来有东西"；改名藏起来也一样。这个锁保持原样，别人双击就是
# "你当前无权访问"，在他看来跟系统权限不让你进没有区别。
#
# 天花板要说白（不吹）：
#   · 拦的是"资源管理器里双击/打开"，拦不住会 icacls 的人
#   · 不加密内容，硬盘被拆走挂别的机器、或用 PE 启动，一律无效
#   · 单账户机器上你自己就是所有者，所以自己也解得开 —— 这正是它不会把你锁死的原因

def _lock_state_file() -> Path:
    return Path.home() / ".filetool_locks.json"


def _lock_load() -> list:
    try:
        return list(json.loads(_lock_state_file().read_text("utf-8")).get("items") or [])
    except Exception:
        return []


def _lock_save(items: list) -> None:
    try:
        _lock_state_file().write_text(
            json.dumps({"items": items}, ensure_ascii=False, indent=1), "utf-8")
    except Exception as exc:
        warn(f"清单没存上，解锁时只能靠应急脚本：{exc}")


_LOCK_EVERYONE = "*S-1-1-0"      # 用 SID 不用 "Everyone"，躲开系统语言差异


def _icacls(*args: str) -> tuple[int, str]:
    try:
        r = subprocess.run(["icacls", *args], capture_output=True, timeout=300)
        txt = (r.stdout + r.stderr).decode("mbcs", "replace").strip()
        return r.returncode, txt
    except FileNotFoundError:
        return 127, "这台机器上找不到 icacls"
    except Exception as exc:
        return 1, str(exc)


def _desktop_dir() -> Path:
    up = os.environ.get("USERPROFILE")
    if up:
        d = Path(up) / "Desktop"
        if d.is_dir():
            return d
    return Path.home()


def _lock_make_emergency(path: Path) -> Path:
    """上锁前先落地一个应急双击脚本，放桌面。万一自己解不开就靠它。"""
    tag = time.strftime("%m%d_%H%M")
    bat = _desktop_dir() / f"应急解锁_{path.name}_{tag}.bat"
    body = f"""@echo off
chcp 936 >nul
echo.
echo  应急解锁：{path}
echo  这一步会把该文件夹的权限恢复成继承自上级，之后任何人都能进。
echo.
pause
takeown /f "{path}" /r /d y >nul 2>nul
icacls "{path}" /reset /t /c /q
echo.
echo  已强制解锁。如果上面有报错，右键这个文件「以管理员身份运行」再来一次。
echo.
pause
"""
    try:
        bat.write_bytes(body.replace("\n", "\r\n").encode("gbk", "replace"))
    except Exception as exc:
        warn(f"应急脚本没写到桌面（不影响上锁）：{exc}")
    return bat


def _lock_check(path: Path) -> str:
    low = str(path).lower()
    if "onedrive" in low:
        return "这个路径在 OneDrive 里，上锁会挡住同步，先把文件夹挪出 OneDrive"
    return ""


def cmd_lock(args) -> None:
    if not IS_WIN:
        die("权限锁只用 Windows 的 NTFS 能做，这台机器不是 Windows")
    path = Path(_clean_path(getattr(args, "path", "") or "")).expanduser()
    if not str(path) or not path.exists():
        die("要锁哪个文件夹？把它拖进来，例如：lock D:\\台账")
    if not path.is_dir():
        die("这个只给文件夹用；单个文件请用 [1] 保险柜 或 [6] 加密")
    bad = _lock_check(path)
    if bad:
        die(bad)
    code, out = _icacls(str(path), "/deny", f"{_LOCK_EVERYONE}:(OI)(CI)(F)")
    if code != 0:
        die(f"上锁失败：{out[:400]}")
    bat = _lock_make_emergency(path)
    items = _lock_load()
    items.append({"path": str(path), "at": time.strftime("%Y-%m-%d %H:%M"),
                  "emergency": str(bat)})
    _lock_save(items)
    ok(f"已上锁：{path}")
    info("现在谁双击这个文件夹，看到的都是「你当前无权访问」。")
    info(f"应急解锁脚本已放到桌面：{bat.name}")
    info("要解锁：菜单 [9] → [2]")


def cmd_unlock(args) -> None:
    if not IS_WIN:
        die("权限锁只用 Windows 的 NTFS 能做，这台机器不是 Windows")
    path = Path(_clean_path(getattr(args, "path", "") or "")).expanduser()
    if not str(path):
        die("要解锁哪个文件夹？")
    code, out = _icacls(str(path), "/remove:d", _LOCK_EVERYONE)
    if code != 0:
        warn(f"解锁没成功：{out[:400]}")
        info("双击桌面上那个「应急解锁_*.bat」，或用管理员身份再试")
        return
    keep = [it for it in _lock_load()
            if Path(it.get("path", "")).resolve() != path.resolve()]
    _lock_save(keep)
    ok(f"已解锁：{path}")


def cmd_lockmenu() -> None:
    head = ("位置不变、名字不变，别人双击就是「你当前无权访问」。\n"
            "   这不是加密：挡得住同事，挡不住会命令行的人，硬盘被拆走也无效。\n"
            "   真要防死，用 [1] 保险柜（它会把文件夹变成 .fvault）。")
    if not IS_WIN:
        head = "这台机器不是 Windows，NTFS 权限锁用不了。"
    print(f"""
 【文件夹上锁 / 解锁】
   {head}
      [1] 给文件夹上锁
      [2] 解锁
      [0] 回主菜单""")
    if not IS_WIN:
        return
    while True:
        try:
            c = input(" 请选择：").strip()
        except (EOFError, KeyboardInterrupt):
            print()
            return
        if c in ("", "0", "q", "Q", "b", "B"):
            return
        if c not in ("1", "2"):
            continue
        try:
            raw = input(" 把文件夹拖进来（多个可用空格隔开）：").strip()
        except (EOFError, KeyboardInterrupt):
            print()
            return
        if not raw:
            continue
        got = _split_paths(raw)
        if not got:
            warn("没认出路径")
            continue
        for one in got:
            try:
                if c == "1":
                    cmd_lock(argparse.Namespace(path=one))
                else:
                    cmd_unlock(argparse.Namespace(path=one))
            except SystemExit:
                pass


def _prog_dir() -> Path:
    """程序自己待的那个目录（exe 旁边；Linux 单文件包就取 FileToolbox 这一层）。"""
    if getattr(sys, "frozen", False):
        return Path(sys.executable).resolve().parent
    here = Path(__file__).resolve().parent
    if here.name in ("1", "1.0") and here.parent.name == "FileToolbox":
        return here.parent
    return here


def vault_recovery_note(container, rec: str) -> Path | None:
    """把恢复码按时间抄一份到 程序目录/1/恢复码备份.md。

    密码忘了、恢复码也没抄，柜子就真打不开了。所以建柜时顺手记一行：
    时间 + 名字 + 恢复码 + 柜子在哪。手里有这个文件就还能救。
    """
    rec = (rec or "").strip()
    if not rec:
        return None
    d = _prog_dir() / "1"
    try:
        d.mkdir(parents=True, exist_ok=True)
        f = d / "恢复码备份.md"
        fresh = not f.exists()
        box = Path(container)
        name = box.stem
        when = time.strftime("%Y-%m-%d %H:%M")
        if f.exists():
            try:
                old_text = f.read_text("utf-8")
            except Exception:
                old_text = ""
            if rec in old_text:          # 同一个柜子只记一行，别重复抄
                return f
        out = []
        if fresh:
            out += ["# 恢复码备份", "",
                    "> 建柜时自动记的。密码和恢复码都忘了，翻这里还能救回来。",
                    "> 这份文件等于备用钥匙，别连柜子一起发出去。", "",
                    "| 时间 | 名称 | 恢复码 | 柜子位置 |",
                    "| --- | --- | --- | --- |"]
        out.append(f"| {when} | {name} | {rec} | {box} |")
        with open(f, "a", encoding="utf-8") as fh:
            fh.write("\n".join(out) + "\n")
        return f
    except Exception:
        return None


def _vault_state_file() -> Path:
    return Path.home() / ".filetool_vault.json"


def _vault_state() -> dict:
    try:
        return json.loads(_vault_state_file().read_text("utf-8"))
    except Exception:
        return {}


def _vault_state_set(**kw) -> None:
    st = _vault_state()
    for k, v in kw.items():
        if v is None:
            st.pop(k, None)
        else:
            st[k] = v
    try:
        _vault_state_file().write_text(json.dumps(st, ensure_ascii=False), "utf-8")
    except Exception:
        pass


_VAULT_REC_ITERS = 200_000


def _new_recovery_code() -> str:
    """恢复码：15 字节随机 → 24 个 base32 字符，4 个一组，方便手抄。"""
    import base64
    raw = base64.b32encode(os.urandom(15)).decode().rstrip("=").upper()
    return "-".join(raw[i:i + 4] for i in range(0, len(raw), 4))


_REC_ALPHA = set("ABCDEFGHIJKLMNOPQRSTUVWXYZ234567")


def _looks_recovery_code(s: str) -> bool:
    """贴进密码框的内容看着像恢复码（24 位 base32，横线空格不算）。

    恢复码是 6 组 ×4 位；用户常常懒得切到恢复码框，直接把整串贴进密码框，
    这里认出来就按恢复码走，不用再来回切。
    """
    norm = "".join(ch for ch in str(s).upper() if ch.isalnum())
    return len(norm) == 24 and all(c in _REC_ALPHA for c in norm)


def _vault_rec_key(code: str, salt: bytes, iters: int) -> bytes:
    """恢复码 → 32 字节。去掉横线、全大写，手抄时多打的空格横线都不影响。"""
    norm = "".join(ch for ch in str(code).upper() if ch.isalnum())
    if len(norm) < 16:
        raise ValueError("恢复码长度不对")
    return hashlib.pbkdf2_hmac("sha256", norm.encode(), salt, iters, 32)


def _vault_load(container: Path, password: str,
                recovery: str | None = None) -> tuple[dict, bytes]:
    # 密码框里贴的若是恢复码，自动挪到恢复码通道，别让用户再切一次框
    if password and _looks_recovery_code(password):
        recovery = recovery or password
        password = ""
    with open(container, "rb") as f:
        if f.read(8) != _VAULT_MAGIC:
            raise RuntimeError("这不是保险柜文件（文件头不对）")
        off = struct.unpack("<Q", f.read(8))[0]
        f.seek(off)
        ln = struct.unpack("<Q", f.read(8))[0]
        hdr = json.loads(f.read(ln).decode("utf-8"))
    want = hdr["verifier"]
    master = None
    _files = hdr.get("files", [])
    _total = sum(e.get("s", 0) for e in _files)
    info(f"柜子头：v{hdr.get('v')}，kdf={hdr.get('kdf', 'pbkdf2')}，"
         f"{len(_files)} 个条目，共 {_vault_human(_total)}")

    # ① 先按密码开
    if password:
        try:
            m = _vault_derive(password, bytes.fromhex(hdr["salt"]),
                              int(hdr.get("iters") or 0),
                              kdf=hdr.get("kdf", "pbkdf2"),
                              n=int(hdr.get("n") or 0),
                              r=int(hdr.get("r") or 0),
                              p=int(hdr.get("p") or 0))
            if _vault_h(m, b"verify")[:8].hex() == want:
                master = m
                info("凭据校验：密码通过")
        except Exception:
            master = None

    # ② 密码不行就用恢复码：柜子里存着一份被恢复码「包住」的主密钥，
    #    解包只做异或——主密钥和派生密钥都是均匀随机的，异或后谁也猜不出来。
    if master is None and recovery and hdr.get("rec_sealed"):
        try:
            rkey = _vault_rec_key(recovery, bytes.fromhex(hdr["rec_salt"]),
                                  int(hdr.get("rec_iters") or _VAULT_REC_ITERS))
            cand = bytes(a ^ b for a, b in
                         zip(bytes.fromhex(hdr["rec_sealed"]), rkey))
            if _vault_h(cand, b"verify")[:8].hex() == want:
                master = cand
                info("凭据校验：恢复码通过")
        except Exception:
            master = None

    if master is None:
        raise ValueError("密码不对（用了恢复码的话，恢复码也不对）")
    return hdr, master


def _vault_save(f, hdr: dict, master: bytes) -> None:
    hdr["verifier"] = _vault_h(master, b"verify")[:8].hex()
    raw = json.dumps(hdr, ensure_ascii=False).encode("utf-8")
    f.seek(0, 2)
    off = f.tell()
    f.write(struct.pack("<Q", len(raw)) + raw)
    f.flush()
    f.seek(8)
    f.write(struct.pack("<Q", off))
    f.flush()


def _vault_create(container: Path, password: str,
                  recovery: str | None = None, _want_master: bool = False):
    """建柜子。返回恢复码（调用方负责让用户抄下来）。

    恢复码不再从密码派生——它就是另一把独立的钥匙：柜子头里存一份
    「主密钥 XOR 恢复码派生值」，密码丢了拿恢复码一异或，主密钥就回来了。
    数据格式一个字节都不用动，老柜子照常能开。
    """
    import base64
    salt = os.urandom(16)
    master = _vault_derive(password, salt, kdf="scrypt")
    rec = recovery or _new_recovery_code()
    rsalt = os.urandom(16)
    rkey = _vault_rec_key(rec, rsalt, _VAULT_REC_ITERS)
    sealed = bytes(a ^ b for a, b in zip(master, rkey))
    hdr = {"v": 2, "kdf": "scrypt", "n": _VAULT_SC_N, "r": _VAULT_SC_R,
           "p": _VAULT_SC_P, "salt": salt.hex(), "iters": _VAULT_ITERS,
           "rec_salt": rsalt.hex(), "rec_iters": _VAULT_REC_ITERS,
           "rec_sealed": sealed.hex(),
           "files": [], "chunk": _VAULT_CHUNK}
    container.parent.mkdir(parents=True, exist_ok=True)
    with open(container, "wb") as f:
        f.write(_VAULT_MAGIC + struct.pack("<Q", 16) + b"\0" * 8)
        _vault_save(f, hdr, master)
    if _want_master:
        return rec, master, hdr
    return rec


def _vault_pairs(item: Path) -> list[tuple[Path, str]]:
    item = item.resolve()
    if item.is_dir():
        out = []
        for dirpath, _dn, fns in os.walk(item):
            for fn in fns:
                p = Path(dirpath) / fn
                out.append((p, f"{item.name}/{p.relative_to(item).as_posix()}"))
        return out
    return [(item, item.name)]


def _crypt_write(fh, mac, blob: bytes) -> None:
    """写盘和 HMAC 都在这个单线程里做，顺序天然不会乱。"""
    fh.write(blob)
    mac.update(blob)


def _crypt_big(fkey: bytes, src: Path, fh, mac,
               total: int = 0, base: int = 0, pool=None,
               chunk: int = _VAULT_CHUNK) -> tuple[int, int]:
    """并行 AES-CBC，读 / 算 / 写三段互相重叠。

    老实现是「读满一窗 → 算完 → 串行写 → 再读下一窗」，算的时候盘闲着、写的
    时候 CPU 闲着，每窗换一次挡。现在预读下一窗、写上一窗都甩到后台线程，主线程
    只管切块派给加密线程池；写仍然单线程顺序做，HMAC 的次序不会乱。
    """
    from concurrent.futures import ThreadPoolExecutor, as_completed
    workers = min(8, os.cpu_count() or 1)
    window = max(workers, 1) * chunk
    own_pool = pool is None
    if pool is None and workers > 1:
        pool = ThreadPoolExecutor(max_workers=workers)
    true_size = 0
    written = 0
    idx = 0
    reader = ThreadPoolExecutor(max_workers=1)
    writer = ThreadPoolExecutor(max_workers=1)
    try:
        with open(src, "rb") as sf:
            pending_read = reader.submit(sf.read, window)
            pending_write = None
            while True:
                buf = pending_read.result()
                if not buf:
                    break
                pending_read = reader.submit(sf.read, window)   # 趁现在算，先读下一窗
                parts = [buf[k:k + chunk] for k in range(0, len(buf), chunk)]
                if pool is not None and len(parts) > 1:
                    fmap = {pool.submit(_vault_chunk_crypt, fkey, pt, idx + k): k
                            for k, pt in enumerate(parts)}
                    got = [None] * len(parts)
                    frac = 0
                    for fu in as_completed(fmap):
                        k = fmap[fu]
                        got[k] = fu.result()
                        frac += len(parts[k])
                        if total:
                            _progress_step(min(base + true_size + frac, total), total)
                    cts = got
                else:
                    cts = []
                    for k, pt in enumerate(parts):
                        cts.append(_vault_chunk_crypt(fkey, pt, idx + k))
                        if total:
                            _progress_step(min(base + true_size + sum(map(len, parts[:k + 1])),
                                               total), total)
                if pending_write is not None:
                    pending_write.result()          # 上一窗落盘才交下一窗，保序也限内存
                blob = b"".join(cts)
                pending_write = writer.submit(_crypt_write, fh, mac, blob)
                true_size += sum(len(x) for x in parts)
                written += len(blob)
                idx += len(parts)
            if pending_write is not None:
                pending_write.result()
    finally:
        reader.shutdown()
        writer.shutdown()
        if pool is not None and own_pool:
            pool.shutdown()
    return true_size, written


def _vault_add(container: Path, password: str, items: list[Path],
               master: bytes | None = None, hdr: dict | None = None) -> tuple[int, int]:
    # 调用方已经开过柜就别再派生一次：scrypt 是故意做贵的（64MB / 几十万轮），
    # 一次 1~3 秒，重复跑就是白等。
    if master is None or hdr is None:
        hdr, master = _vault_load(container, password)
    added = 0
    total = 0
    jobs = [(src, arc) for item in items for src, arc in _vault_pairs(item)]
    all_bytes = 0
    for src, _arc in jobs:
        try:
            all_bytes += src.stat().st_size
        except OSError:
            pass
    label = jobs[0][0].name if len(jobs) == 1 else f"{len(jobs)} 个文件"
    if all_bytes >= PROG_MIN:
        info(f"加密引擎：{fast_engine_label()}")
    _progress_start("上锁", label, all_bytes)
    done_bytes = 0
    from concurrent.futures import ThreadPoolExecutor
    _workers = min(6, os.cpu_count() or 1)
    _pool = ThreadPoolExecutor(max_workers=_workers) if _workers > 1 else None
    with open(container, "r+b") as f:
        for item in items:
            for src, arc in _vault_pairs(item):
                nonce = os.urandom(16)
                name_b = arc.encode("utf-8")
                fkey = _vault_h(master, b"key", nonce, name_b)
                f.seek(0, 2)
                off = f.tell()
                h = hmac.new(master, digestmod=hashlib.sha256)
                h.update(b"file")
                h.update(nonce)
                h.update(name_b)
                done = 0
                cm = "cbc"
                _ch = int(hdr.get("chunk", _VAULT_CHUNK_LEGACY))
                try:
                    _vsize = src.stat().st_size
                    true_size, padded = _crypt_big(fkey, src, f, h, all_bytes, done_bytes,
                                                   pool=_pool, chunk=_ch)
                    done_bytes += _vsize
                except Exception:
                    # CBC 引擎不可用（极少数机器）：退回旧的 CTR 分块，保证一定能锁上
                    f.truncate(off)
                    f.seek(0, 2)
                    h = hmac.new(master, digestmod=hashlib.sha256)
                    h.update(b"file")
                    h.update(nonce)
                    h.update(name_b)
                    cm = "ctr"
                    true_size = 0
                    padded = 0
                    with open(src, "rb") as sf2:
                        while True:
                            blob = sf2.read(_ch)
                            if not blob:
                                break
                            ct = _vault_crypt(fkey, blob, 1 + padded // 16)
                            f.write(ct)
                            h.update(ct)
                            padded += len(ct)
                            true_size += len(blob)
                    try:
                        st = src.stat()
                    except OSError:
                        continue
                done = padded
                try:
                    st = src.stat()
                except Exception as exc:
                    f.truncate(off)
                    warn(f"   跳过 {src.name}：{exc}")
                    continue
                hdr["files"].append({"n": arc, "o": off, "s": true_size, "z": padded,
                                     "cm": cm, "ch": _ch,
                                     "t": int(st.st_mtime), "k": nonce.hex(),
                                     "m": h.digest()[:16].hex()})
                added += 1
                total += done
        _vault_save(f, hdr, master)
    if _pool is not None:
        _pool.shutdown()
    _progress_end()
    return added, total


def _vault_pick(hdr: dict, key: str) -> list[dict]:
    files = hdr["files"]
    key = key.strip()
    if key.isdigit():
        i = int(key) - 1
        return [files[i]] if 0 <= i < len(files) else []
    low = key.lower().replace("\\", "/")
    return [e for e in files if low in e["n"].lower()]


def _vault_extract_one(f, master: bytes, e: dict, dest: Path,
                       total: int = 0, base: int = 0) -> None:
    name_b = e["n"].encode("utf-8")
    nonce = bytes.fromhex(e["k"])
    fkey = _vault_h(master, b"key", nonce, name_b)
    h = hmac.new(master, digestmod=hashlib.sha256)
    h.update(b"file")
    h.update(nonce)
    h.update(name_b)
    dest.parent.mkdir(parents=True, exist_ok=True)
    cbc = e.get("cm") == "cbc"
    f.seek(e["o"])
    left = e.get("z", e["s"]) if cbc else e["s"]
    _ch = int(e.get("ch", _VAULT_CHUNK_LEGACY))
    done = 0
    idx = 0
    with open(dest, "wb") as out:
        while left > 0:
            blob = f.read(min(_ch, left))
            if not blob:
                raise RuntimeError(f"{e['n']} 读不全（柜子可能被截断）")
            h.update(blob)
            out.write(_vault_chunk_decrypt(fkey, blob, idx) if cbc
                      else _vault_crypt(fkey, blob, 1 + done // 16))
            done += len(blob)
            idx += 1
            left -= len(blob)
            if total:
                _progress_step(min(base + e["s"] * (1 - left / max(1, e.get("z", e["s"]))), total),
                               total)
    if cbc and done > e["s"]:
        with open(dest, "r+b") as tf:
            tf.truncate(e["s"])
    if h.digest()[:16].hex() != e["m"]:
        raise RuntimeError(f"{e['n']} 校验不通过（内容被改过或损坏）")


def _vault_out_rel(name: str) -> str:
    """柜子里记的是什么名字，解出来就叫什么名字，一个字都不加。

    以前给一级文件夹挂「_已解锁」，柜子叫鬼刀就解出鬼刀_已解锁，
    看着像多出来的垃圾。现在原样还原：柜子旁边就是这个文件夹本身。
    """
    parts = [x for x in str(name).replace("\\", "/").split("/") if x != ""]
    # 老柜子里记的名字可能已经带过后缀，取出来时顺手剥掉
    if parts and parts[0].endswith("_已解锁") and len(parts[0]) > 4:
        parts[0] = parts[0][:-4].rstrip("_") or parts[0]
    return "/".join(parts)


def _vault_vault_top(entries: list[dict]) -> str:
    """柜里的东西如果整体装在同一个文件夹里，返回那个文件夹名，否则空。

    柜子是「鬼刀」这个文件夹建的，里面记的是 鬼刀/xxx。解的时候 out_dir
    已经是 鬼刀 了，再把 鬼刀/ 拼上去就成了「鬼刀 / 鬼刀 / xxx」—— 用户看到的
    「套两层」就是这么来的。
    """
    tops = set()
    for e in entries:
        rel = _vault_out_rel(e.get("n") or "")
        if "/" not in rel:
            return ""
        tops.add(rel.split("/", 1)[0])
        if len(tops) > 1:
            return ""
    return tops.pop() if tops else ""


def _vault_extract(container: Path, master: bytes, entries: list[dict],
                   out_dir: Path, note: dict | None = None,
                   strip_top: str = "") -> tuple[int, int]:
    total = 0
    all_bytes = sum(e["s"] for e in entries)
    label = entries[0]["n"] if len(entries) == 1 else f"{len(entries)} 个文件"
    _progress_start("解锁", label, all_bytes)
    done_base = 0
    rels: list[str] = []
    over = 0
    info(f"柜内 {len(entries)} 个条目，共 {_vault_human(all_bytes)}；落地目录：{out_dir}")
    with open(container, "rb") as f:
        for e in entries:
            rel = _vault_out_rel(e["n"])
            if strip_top and rel.startswith(strip_top + "/"):
                rel = rel[len(strip_top) + 1:]
            dest = out_dir / rel
            existed = False
            try:
                if dest.exists():
                    existed = True
                    over += 1
            except OSError:
                pass
            rels.append(rel)
            try:
                _vault_extract_one(f, master, e, dest, all_bytes, done_base)
            except Exception:
                try:                       # 校验不过就别留半截明文
                    dest.unlink(missing_ok=True)
                except Exception:
                    pass
                raise
            total += e["s"]
            done_base += e["s"]
            info(f"  已写出：{rel}（{_vault_human(e['s'])}）"
                 + ("，覆盖原有同名文件" if existed else "，新增"))
    _progress_end()
    # 落地复核：文件没真正写盘就别报完成。以前出现过「提示取出成功、目录却是空的」，
    # 多半是安全软件拦了写入或目标目录只读；这种情况当场报错，不让用户对着空目录找。
    missing = [r for r in rels
               if not (out_dir / r).is_file() or (out_dir / r).stat().st_size == 0]
    if missing:
        raise RuntimeError(f"有 {len(missing)} 个文件没落盘（目录只读或被安全软件拦截）：{missing[0]}")
    info(f"落地复核通过：{len(entries)} 个文件均已写盘，合计 {_vault_human(total)}")
    # 最后给一句总括：完成弹窗只显示一句，"逐条已写出"容易被当成结果本身，
    # 看着就像"整个柜子只解出一个 dll"。
    ok(f"解锁完成：共 {len(entries)} 个文件（{_vault_human(total)}）→ {out_dir}")
    if note is not None:
        note["rels"] = rels
        note["over"] = over
    return len(entries), total


def _cleanup_empty_legacy_dir(container: Path) -> None:
    """单文件平铺时，清掉旧版本留下的同名空文件夹残留。

    旧逻辑会给单文件也套一层同名文件夹；改成平铺后，旧空壳不会自动消失。
    只删「空」的同名文件夹，里面只要有东西（用户自己的文件或子目录）就保留。
    """
    cand = container.parent / container.stem
    try:
        if not cand.is_dir():
            return
        if not any(cand.iterdir()):
            cand.rmdir()
            info(f"已清理旧版残留的空文件夹：{cand.name}")
        else:
            info(f"旁边有同名文件夹「{cand.name}」，里面有内容，未自动删除")
    except OSError:
        pass


def _vault_open_dir(container: Path) -> Path:
    """默认解到柜子旁边，文件夹就跟柜子同名（鬼刀.fvault → 鬼刀/）。

    以前默认扔进系统临时目录（TEMP/filetool柜/...），用户开完柜子
    在桌面上什么也看不到，以为没解出来 —— 东西其实在 C 盘的 Temp 里。
    现在解到柜子旁边，打开柜子就能看见。
    万一那里写不进去（只读盘、没权限），再退回临时目录。
    """
    cand = container.parent / container.stem
    try:
        cand.mkdir(parents=True, exist_ok=True)
        probe = cand / ".w"
        probe.write_bytes(b"")
        probe.unlink()
        return cand
    except Exception:
        return Path(tempfile.gettempdir()) / "filetool柜" / container.stem


def _vault_note_open(p: Path, files: list[str] | None = None) -> None:
    """记下这次把明文取到了哪、一共哪几个文件，"锁上"时只删这几个。

    记清单而不是记目录，是因为解密现在还原成原名（鬼刀.fvault → 鬼刀/）。
    那个文件夹里可能还放着用户自己的东西，上锁时整目录删掉就闯大祸了。
    """
    st = _vault_state()
    sets = [x for x in (st.get("open_sets") or []) if isinstance(x, dict) and x.get("d")]
    d = str(p)
    files = [str(x).replace("\\", "/") for x in (files or [])]
    sets = [x for x in sets if x.get("d") != d]
    sets.append({"d": d, "f": files})
    _vault_state_set(open_sets=sets[-20:], open_dirs=None)


def _vault_lock(container: Path | None = None) -> int:
    """把取出来的明文全删掉 —— 这才是"上锁"，柜子本身一直是密文。

    只删「这次解锁时真正写出来的那几个文件」，绝不整目录 rmtree：
    解锁还原成原名，那个文件夹里可能还躺着用户自己的东西。
    """
    st = _vault_state()
    removed = 0
    for item in (st.get("open_sets") or []):
        if not isinstance(item, dict):
            continue
        d = Path(str(item.get("d") or ""))
        try:
            if not str(d) or not d.is_dir():
                continue
        except OSError:
            continue
        parents: set[Path] = set()
        for rel in (item.get("f") or []):
            p = d / str(rel)
            try:
                if p.is_file():
                    p.unlink()
                    removed += 1
            except Exception:
                pass
            par = p.parent
            while str(par) != str(d) and str(par).startswith(str(d)):
                parents.add(par)
                par = par.parent
        for par in sorted(parents, key=lambda x: -len(str(x))):
            try:
                par.rmdir()          # 只剩空目录才会成功
            except Exception:
                pass
        try:
            if not any(d.iterdir()):
                d.rmdir()
        except Exception:
            pass
    # 老版本留下的记录：目录名是 _已解锁 / 在系统临时目录里，整删是安全的
    for root in ([Path(tempfile.gettempdir()) / "filetool柜"]
                 + [Path(x) for x in (st.get("open_dirs") or []) if str(x)]):
        try:
            if root.is_dir():
                for p in sorted(root.rglob("*"), key=lambda x: -len(str(x))):
                    if p.is_file():
                        p.unlink()
                        removed += 1
                shutil.rmtree(root, ignore_errors=True)
        except Exception:
            pass
    _vault_state_set(open_sets=[], open_dirs=[])
    return removed


def _vault_compact(container: Path, password: str,
                   master: bytes | None = None, hdr: dict | None = None) -> tuple[int, int]:
    if master is None or hdr is None:
        hdr, master = _vault_load(container, password)
    tmp = container.with_name(container.name + ".compact")
    old_total = container.stat().st_size
    # 整份 header 照抄，只把文件表换成重排后的。
    # 以前这里是手写 {"v":1,"salt","iters","files"}，把 kdf / n / r / p 和
    # rec_salt / rec_sealed 全丢了 —— 于是 scrypt 柜子压缩一次就变成"pbkdf2 柜子"，
    # 密码和恢复码双双失效，数据永久锁死。
    new_hdr = dict(hdr)
    new_hdr["files"] = []
    with open(tmp, "wb") as out:
        out.write(_VAULT_MAGIC + struct.pack("<Q", 16) + b"\0" * 8)
        with open(container, "rb") as src:
            for e in hdr["files"]:
                src.seek(e["o"])
                # 拷的是密文，长度是 e["z"]（补齐后），不是 e["s"]（明文原长）。
                # 按明文长度读会少拷几个字节，压缩完就成了坏柜子——解到这一条校验必挂。
                blob = src.read(e["z"])
                new_e = dict(e)
                new_e["o"] = out.seek(0, 2)
                out.write(blob)
                new_hdr["files"].append(new_e)
        _vault_save(out, new_hdr, master)
    os.replace(tmp, container)
    return len(new_hdr["files"]), old_total - container.stat().st_size


def _vault_human(n: int) -> str:
    for unit in ("B", "KB", "MB", "GB"):
        if n < 1024 or unit == "GB":
            return f"{n:.1f} {unit}" if unit != "B" else f"{n} B"
        n /= 1024.0
    return f"{n:.1f} GB"


def _vault_show(hdr: dict) -> None:
    files = hdr["files"]
    if not files:
        print(" 柜子是空的。")
        return
    total = sum(e["s"] for e in files)
    print(f" 共 {len(files)} 个文件，密文 {_vault_human(total)}：")
    for i, e in enumerate(files, 1):
        when = time.strftime("%Y-%m-%d %H:%M", time.localtime(e["t"]))
        print(f"  {i:>3}. {e['n']}    {_vault_human(e['z'])}    {when}")


def cmd_vault(args) -> None:
    """命令行：vault new/add/list/get/rm/compact/lock"""
    action = getattr(args, "vault_action", "menu")
    if action == "menu":
        cmd_vaultmenu()
        return
    if action == "lock":
        n = _vault_lock()
        ok(f"已锁上，清掉了 {n} 个明文文件。")
        return
    container = Path(_clean_path(getattr(args, "container", "") or "")).expanduser()
    if not container.name:
        die("请先给保险柜文件路径，例如：柜子.fvault")
    if action == "new":
        pw = _ask_password(args, "设置")
        if container.exists():
            die("同名文件已存在，换个名字或先删掉它")
        rec, _vm, _vh = _vault_create(container, pw,
                                      getattr(args, "recovery_code_in", None),
                                      _want_master=True)
        _vault_state_set(vault=str(container))
        items = [Path(_clean_path(x)).expanduser() for x in (args.paths or [])]
        n, size = 0, 0
        if items:
            # 刚派生过密钥，直接复用：再 load 一次等于把 scrypt 白跑一遍
            n, size = _vault_add(container, pw, items, master=_vm, hdr=_vh)
        # 空不空直接写在结论那一行：弹窗只留一句话，说明放下面等于没说
        if n:
            ok(f"保险柜建好了：{container}（顺手放进去 {n} 个文件，{_vault_human(size)}）")
        else:
            ok(f"保险柜建好了（里面还是空的）：{container}")
        print(f"  RECOVERY|{rec}")
        note = vault_recovery_note(container, rec)
        if note:
            info(f"恢复码也抄了一份：{note}")
        return
    if not container.exists():
        die(f"找不到保险柜：{container}")
    rec_in = getattr(args, "recovery", None)
    pw = "" if rec_in else _ask_password(args, "输入")
    try:
        hdr, master = _vault_load(container, pw, recovery=rec_in)
    except ValueError as exc:
        die(str(exc))
    if action == "list":
        _vault_show(hdr)
    elif action == "add":
        items = [Path(_clean_path(x)).expanduser() for x in (args.paths or [])]
        if not items:
            die("要放什么进去？把文件或文件夹路径写上")
        n, size = _vault_add(container, pw, items, master=master, hdr=hdr)
        ok(f"放进去了 {n} 个文件（{_vault_human(size)}），柜子现在共 {len(hdr['files']) + n} 个")
    elif action == "get":
        if not hdr["files"]:
            die("这个柜子是空的，里面没放过文件（建柜子时只收文件，空的文件夹不算）")
        picks = [e for k in (args.paths or []) for e in _vault_pick(hdr, k)] or hdr["files"]
        top = _vault_vault_top(picks)
        if getattr(args, "out", None):
            out_dir = Path(args.out).expanduser()
            info("落地方式：指定目录")
        elif top:
            # 柜子装的是一个文件夹，就直接还原成那个文件夹本身
            out_dir = container.parent / top
            out_dir.mkdir(parents=True, exist_ok=True)
            info("落地方式：还原成同名文件夹")
        elif len(picks) == 1 and "/" not in _vault_out_rel(picks[0]["n"]):
            # 柜子里就一个文件：解回柜子旁边，不要再套一层同名文件夹
            out_dir = container.parent
            info("落地方式：单文件平铺到柜子旁边（不套文件夹）")
        else:
            out_dir = _vault_open_dir(container)
            info("落地方式：柜子旁同名文件夹")
        note: dict = {}
        n, total = _vault_extract(container, master, picks, out_dir, note=note,
                                  strip_top=top)
        if not top and len(picks) == 1 and "/" not in _vault_out_rel(picks[0]["n"]):
            _cleanup_empty_legacy_dir(container)
        extra = f"（{note['over']} 个覆盖了原有的同名文件）" if note.get("over") else ""
        ok(f"取出 {n} 个文件到：{out_dir}{extra}")
        _vault_note_open(out_dir, note.get("rels") or [])
        open_out(out_dir)
    elif action == "rm":
        keys = args.paths or []
        hit = [e for k in keys for e in _vault_pick(hdr, k)]
        if not hit:
            die("没找到要删的文件，先 list 看一下序号")
        hdr["files"] = [e for e in hdr["files"] if e not in hit]
        with open(container, "r+b") as f:
            _vault_save(f, hdr, master)
        ok(f"从柜里删掉 {len(hit)} 个（柜子体积要 compress 一下才会变小）")
    elif action == "compact":
        n, saved = _vault_compact(container, pw, master=master, hdr=hdr)
        ok(f"压缩完成：{n} 个文件，省了 {_vault_human(max(saved, 0))}")
    else:
        die("不认识的操作")


def _vp(prompt: str) -> str | None:
    """保险柜菜单里的输入；b=回上一层。"""
    try:
        raw = input(prompt).strip()
    except (EOFError, KeyboardInterrupt):
        return None
    if raw.lower() in ("b", "back", "返回"):
        return None
    return raw or ""


def _vault_pick_container() -> Path | None:
    st = _vault_state()
    cur = st.get("vault")
    if cur and Path(cur).exists():
        print(f" 当前保险柜：{cur}")
        ans = _vp(" 回车=用它，或直接输入另一个保险柜路径（b=放弃）：")
        if ans is None:
            return None
        if ans:
            _vault_state_set(vault=ans)
            return Path(ans).expanduser()
        return Path(cur)
    ans = _vp(" 保险柜文件路径（例：D:\\我的柜子.fvault，b=回主菜单）：")
    if not ans:
        return None
    _vault_state_set(vault=str(Path(ans).expanduser()))
    return Path(ans).expanduser()


_LOCK_EXT = (".fvault", ".vault")


def _vault_seq_next() -> int:
    """保险柜编号：1、2、3… 自动往上排，用户不用管。"""
    st = _vault_state()
    n = int(st.get("seq", 0)) + 1
    st["seq"] = n
    try:
        _vault_state_file().write_text(json.dumps(st, ensure_ascii=False), "utf-8")
    except OSError:
        pass
    return n


_ASSOC_STATE: dict = {"tried": False, "ok": False, "why": ""}


def _lock_host_cmd() -> str:
    """双击 .fvault 时该用谁去开：优先真正的 文件工具箱.bat。"""
    bat = os.environ.get("FILETOOL_BAT", "").strip('"')
    if bat and Path(bat).exists():
        return f'"{bat}" "%1"'
    return ""


def register_lock_assoc(force: bool = False) -> bool:
    """把 .fvault 关联到文件工具箱，双击直接解锁。Windows 写注册表，Linux 写 desktop。"""
    if _ASSOC_STATE["ok"] and not force:
        return True
    if _ASSOC_STATE["tried"] and not force:
        return _ASSOC_STATE["ok"]
    _ASSOC_STATE["tried"] = True
    cmd = _lock_host_cmd()
    if not cmd:
        _ASSOC_STATE["why"] = "没找到 文件工具箱.bat（用 python 直接跑时无法关联）"
        return False
    try:
        if IS_WIN:
            import winreg
            base = r"Software\Classes"
            ext = winreg.CreateKey(winreg.HKEY_CURRENT_USER, base + r"\.fvault")
            winreg.SetValueEx(ext, "", 0, winreg.REG_SZ, "FTVault.File")
            winreg.CloseKey(ext)
            ext2 = winreg.CreateKey(winreg.HKEY_CURRENT_USER, base + r"\.vault")
            winreg.SetValueEx(ext2, "", 0, winreg.REG_SZ, "FTVault.File")
            winreg.CloseKey(ext2)
            prog = winreg.CreateKey(winreg.HKEY_CURRENT_USER, base + r"\FTVault.File")
            winreg.SetValueEx(prog, "", 0, winreg.REG_SZ, "文件工具箱 加密文件")
            winreg.CloseKey(prog)
            ck = winreg.CreateKey(winreg.HKEY_CURRENT_USER,
                                  base + r"\FTVault.File\shell\open\command")
            winreg.SetValueEx(ck, "", 0, winreg.REG_SZ, cmd)
            winreg.CloseKey(ck)
            # 让资源管理器立刻认新关联，不用重启
            try:
                import ctypes
                ctypes.windll.shell32.SHChangeNotify(0x08000000, 0x0000, None, None)
            except Exception:
                pass
        else:
            apps = Path.home() / ".local/share/applications"
            apps.mkdir(parents=True, exist_ok=True)
            desktop = apps / "filetool-fvault.desktop"
            script = Path(os.environ.get("FILETOOL_SH", ""))
            exec_line = f'"{script}" drop %f' if script.exists() else ""
            if not exec_line:
                raise RuntimeError("没有可用的启动脚本")
            desktop.write_text(
                "[Desktop Entry]\nType=Application\nName=文件工具箱 解锁\n"
                f"Exec={exec_line}\nMimeType=application/x-fvault;\n"
                "NoDisplay=true\nTerminal=true\n", encoding="utf-8")
        _ASSOC_STATE["ok"] = True
        return True
    except Exception as exc:
        _ASSOC_STATE["why"] = str(exc)
        return False


def _assoc_try_quiet() -> None:
    if register_lock_assoc():
        return
    if IS_WIN and _ASSOC_STATE["why"]:
        warn(f"双击解锁没关联上：{_ASSOC_STATE['why']}")


def lock_object(path) -> Path:
    """把一个文件/文件夹就地加密：原件消失，只剩 <名字>.fvault（输密码才能开）。"""
    path = Path(path).expanduser().resolve()
    if not path.exists():
        die(f"路径不存在：{path}")
    if path.suffix.lower() in _LOCK_EXT:
        return unlock_object(path)
    out = path.with_name(f"保险柜{_vault_seq_next()}_{path.name}.fvault")
    if out.exists():
        out = unique_path(out)
    pw = _read_password(" 设置密码：")
    if not pw:
        die("密码不能为空")
    if _read_password(" 再输一次：") != pw:
        die("两次输入不一致，什么都没动")
    t0 = time.time()
    print(f" 正在上锁：{path.name} …")
    _vault_create(out, pw)
    fixed = out
    try:
        n, size = _vault_add(out, pw, [path])
        if n == 0:
            raise RuntimeError("一个文件都没装进去")
        # 自检：用刚设的密码能打开才算成功，打不开绝不删原件
        _vault_load(out, pw)
    except Exception as exc:
        with contextlib.suppress(Exception):
            out.unlink()
        die(f"上锁失败，原件没动：{exc}")
    try:
        if path.is_dir():
            shutil.rmtree(path)
        else:
            path.unlink()
    except Exception as exc:
        warn(f"加密成功，但原件删不掉（{exc}）—— 请手动删掉它，否则还是明文")
    _assoc_try_quiet()
    _cost = max(0.01, time.time() - t0)
    ok(f"已上锁：{fixed.name}（{n} 个文件，{_vault_human(size)}，用时 {_cost:.1f} 秒，"
       f"{size / _cost / 1048576:.1f} MB/s）")
    print(f" 要解开：把 {fixed.name} 拖进来回车，或直接双击它。")
    open_out(fixed)
    return fixed


def unlock_object(path) -> Path:
    """把 .fvault 解开，还原到它旁边（原名字），然后删掉锁文件。"""
    path = Path(path).expanduser().resolve()
    if not path.exists():
        die(f"路径不存在：{path}")
    pw = _read_password(" 密码：")
    try:
        hdr, master = _vault_load(path, pw)
    except ValueError:
        die("密码不对")
    out_dir = path.parent
    clash = [e for e in hdr["files"] if (out_dir / e["n"]).exists()]
    if clash:
        stamp = time.strftime("%Y%m%d_%H%M%S")
        out_dir = out_dir / f"解锁_{stamp}"
        out_dir.mkdir(parents=True, exist_ok=True)
        warn(f"原位已有同名文件，这次解开到：{out_dir.name}")
    t0 = time.time()
    n, total = _vault_extract(path, master, hdr["files"], out_dir)
    with contextlib.suppress(Exception):
        path.unlink()
    ok(f"已解锁：{n} 个文件（{_vault_human(total)}，用时 {time.time() - t0:.1f} 秒）→ {out_dir}")
    open_out(out_dir)
    return out_dir


def cmd_vaultmenu() -> None:
    """保险柜：一个输入框。拖进来回车 = 上锁；拖 .fvault 进来回车 = 解锁。"""
    _assoc_try_quiet()
    print("""
  ── 保险柜 ──
  拖进来回车：文件/文件夹=上锁，xxx.fvault=解锁
  
  """)
    while True:
        raw = _vp(" 路径（b=回主菜单）：")
        if raw is None or raw == "":
            return
        try:
            p = Path(_clean_path(raw)).expanduser()
            if not p.exists():
                warn("这个路径不存在，重新拖一次")
                continue
            if p.suffix.lower() in _LOCK_EXT:
                unlock_object(p)
            else:
                if not ask_yes(f" 把「{p.name}」上锁？原件会变成 .fvault", True):
                    continue
                lock_object(p)
        except SystemExit:
            pass


def _vault_open_quick(path: Path) -> None:
    """双击/拖进来一个 .fvault：问密码，还原到它旁边。"""
    unlock_object(path)


BANNER = f"""
==================================================================
   filetool  v{VERSION}   跨平台文件工具箱        制作人：ZACRE
=================================================================="""


def _clean_path(raw: str) -> str:
    raw = raw.strip()
    if len(raw) >= 2 and raw[0] == raw[-1] and raw[0] in "\"'":
        raw = raw[1:-1]
    return raw.strip()


def _split_multi(raw: str):
    """把"a.docx, b 文件夹；c"这种输入拆成路径列表。"""
    raw = raw.replace("\r", "").replace("\n", ",").replace("；", ",").replace(";", ",")
    return [p for p in (_clean_path(x) for x in raw.split(",")) if p]


# =============================================================================
# Word 表格 ⇄ Excel 表格：按表头映射互填
# =============================================================================

def _docx_tables(path: Path) -> list[list[list[str]]]:
    """把 .docx 里所有表格读成「表 → 行 → 单元格文本」。"""
    with zipfile.ZipFile(path) as z:
        if "word/document.xml" not in z.namelist():
            raise RuntimeError("这不是有效的 .docx（缺 word/document.xml）")
        xml = z.read("word/document.xml").decode("utf-8", "ignore")
    _head, chunks, _tail = _docx_pieces(xml)
    out: list[list[list[str]]] = []
    for ch in chunks:
        if "<w:tbl" not in ch:
            continue
        for tbl in re.findall(r"<w:tbl\b.*?</w:tbl>", ch, re.S):
            rows = []
            for tr in re.findall(r"<w:tr\b.*?</w:tr>", tbl, re.S):
                cells = [_chunk_text(tc) for tc in re.findall(r"<w:tc\b.*?</w:tc>", tr, re.S)]
                if cells:
                    rows.append(cells)
            if rows:
                out.append(rows)
    return out


def _norm_col(name: str) -> str:
    """表头归一：去掉空格、全角括号、标点，用于把「序 号」「序号(必填)」认成同一列。"""
    t = (name or "").strip()
    t = t.replace("　", " ").replace("（", "(").replace("）", ")")
    t = re.sub(r"\s+", "", t)
    t = re.sub(r"[()（）:：、,，.。*／/]", "", t)
    return t.lower()


def _looks_like_header(row: list[str]) -> bool:
    vals = [c for c in row if c]
    if len(vals) < 2:
        return False
    num = sum(1 for c in vals if re.fullmatch(r"[-+]?\d+(\.\d+)?", c))
    return num * 2 < len(vals)


def _word_columns(path: Path) -> list[dict]:
    """把 Word 里所有表格的表头汇总：同名列（忽略空格/括号）合并成一列，值纵向拼起来。"""
    cols: dict[str, dict] = {}
    order: list[str] = []
    for tb in _docx_tables(path):
        hdr = tb[0] if _looks_like_header(tb[0]) else None
        body = tb[1:] if hdr else tb
        ncol = max([len(r) for r in tb] + [len(hdr) if hdr else 0])
        for ci in range(ncol):
            name = hdr[ci] if (hdr and ci < len(hdr)) else ""
            name = (name or "").strip() or f"第{ci + 1}列"
            key = _norm_col(name) or f"col{ci + 1}"
            if key not in cols:
                cols[key] = {"name": name, "values": [], "tables": 0}
                order.append(key)
            cols[key]["tables"] += 1
            for r in body:
                v = (r[ci] if ci < len(r) else "").strip()
                if v:
                    cols[key]["values"].append(v)
    return [cols[k] for k in order]


def _parse_map(raw: str | None) -> dict[str, str]:
    """'号码=序号,联系人=责任人' → {'号码': '序号', ...}"""
    out: dict[str, str] = {}
    for part in re.split(r"[，,;；\n]", raw or ""):
        part = part.strip()
        if not part:
            continue
        if "=" in part:
            a, b = part.split("=", 1)
        elif "←" in part:
            a, b = part.split("←", 1)
        elif "->" in part:
            a, b = part.split("->", 1)
        else:
            continue
        out[a.strip()] = b.strip()
    return out


def _find_col(cols: list[dict], name: str) -> dict | None:
    if not name:
        return None
    key = _norm_col(name)
    for c in cols:
        if _norm_col(c["name"]) == key:
            return c
    for c in cols:                      # 近似匹配：互相包含也算（「序号」↔「序号（必填）」）
        a, b = _norm_col(c["name"]), key
        if a and b and (a in b or b in a):
            return c
    return None


def _write_docx_with_body(path: Path, body: str) -> None:
    ct = (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
        '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
        '<Default Extension="xml" ContentType="application/xml"/>'
        '<Override PartName="/word/document.xml" '
        'ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>'
        "</Types>"
    )
    rels = (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
        '<Relationship Id="rId1" '
        'Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" '
        'Target="word/document.xml"/></Relationships>'
    )
    doc = (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        f'<w:document xmlns:w="{W_NS}"><w:body>{body}'
        '<w:p/><w:sectPr><w:pgSz w:w="16838" w:h="11906" w:orient="landscape"/>'
        '<w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134"/></w:sectPr>'
        "</w:body></w:document>"
    )
    with zipfile.ZipFile(path, "w", zipfile.ZIP_DEFLATED) as z:
        z.writestr("[Content_Types].xml", ct)
        z.writestr("_rels/.rels", rels)
        z.writestr("word/document.xml", doc)


def _write_docx_table(path: Path, headers: list[str], rows: list[list[str]],
                      title: str = "") -> None:
    """生成一个带边框的 Word 表格文档。"""

    def tc(text: str, bold: bool = False) -> str:
        rpr = ('<w:rPr><w:b/><w:sz w:val="21"/><w:szCs w:val="21"/></w:rPr>' if bold
               else '<w:rPr><w:sz w:val="21"/><w:szCs w:val="21"/></w:rPr>')
        return ('<w:tc><w:tcPr><w:tcW w:w="0" w:type="auto"/></w:tcPr>'
                f'<w:p><w:r>{rpr}<w:t xml:space="preserve">{_xml_escape(str(text))}</w:t>'
                "</w:r></w:p></w:tc>")

    headers = [_loc(str(h)) for h in headers]
    rows = _loc_rows(rows)
    title = _loc(title)
    ncol = max(1, len(headers))
    grid = "<w:gridCol/>" * ncol
    trs = ["<w:tr>" + "".join(tc(h, True) for h in headers) + "</w:tr>"]
    for r in rows:
        cells = [(r[i] if i < len(r) else "") for i in range(ncol)]
        trs.append("<w:tr>" + "".join(tc(c) for c in cells) + "</w:tr>")
    bd = "".join(f'<w:{k} w:val="single" w:sz="4" w:space="0" w:color="000000"/>'
                 for k in ("top", "left", "bottom", "right", "insideH", "insideV"))
    tbl = ('<w:tbl><w:tblPr><w:tblW w:w="0" w:type="auto"/>'
           f"<w:tblBorders>{bd}</w:tblBorders></w:tblPr>"
           f"<w:tblGrid>{grid}</w:tblGrid>{''.join(trs)}</w:tbl>")
    para = (f'<w:p><w:r><w:rPr><w:b/><w:sz w:val="28"/></w:rPr>'
            f"<w:t>{_xml_escape(title)}</w:t></w:r></w:p>") if title else ""
    _write_docx_with_body(path, para + tbl)


class _BackStep(Exception):
    """交互里用户输入 b，表示退回上一步。"""



def _xlsx_sheet_parts(path: Path, sheet: str | None = None):
    """返回 (shared_strings, sheet_xml_text, target_name)。零依赖，只解 zip。"""
    with zipfile.ZipFile(path) as z:
        names = z.namelist()
        shared: list[str] = []
        if "xl/sharedStrings.xml" in names:
            import xml.etree.ElementTree as ET
            ns = "{http://schemas.openxmlformats.org/spreadsheetml/2006/main}"
            root = ET.fromstring(z.read("xl/sharedStrings.xml"))
            for si in root.findall(f"{ns}si"):
                shared.append("".join(t.text or "" for t in si.iter(f"{ns}t")))
        target = _xlsx_sheet_target(z, sheet)
        return shared, z.read(target).decode("utf-8"), target


def _xlsx_sheet_target(z, sheet: str | None = None) -> str:
    wb = z.read("xl/workbook.xml").decode("utf-8")
    try:
        rels = z.read("xl/_rels/workbook.xml.rels").decode("utf-8")
    except KeyError:
        rels = ""
    rel_map: dict[str, str] = {}
    for m in re.finditer(r"<Relationship\b([^>]*)/>", rels):
        a = m.group(1)
        rid = re.search(r'Id="([^"]+)"', a)
        tgt = re.search(r'Target="([^"]+)"', a)
        if rid and tgt:
            t = tgt.group(1).lstrip("/")
            rel_map[rid.group(1)] = t if t.startswith("xl/") else "xl/" + t
    sheets = []
    for m in re.finditer(r"<sheet\b[^>]*/?>", wb):
        tag = m.group(0)
        nm = re.search(r'name="([^"]*)"', tag)
        rid = re.search(r'r:id="([^"]*)"', tag) or re.search(r' id="([^"]*)"', tag)
        if nm and rid:
            sheets.append((_xml_unescape(nm.group(1)), rel_map.get(rid.group(1), "")))
    fallback = sorted(n for n in z.namelist() if re.match(r"xl/worksheets/sheet\d+\.xml", n))
    if sheet:
        for nm, tgt in sheets:
            if nm == sheet and tgt:
                return tgt
    for nm, tgt in sheets:
        if tgt:
            return tgt
    return fallback[0] if fallback else "xl/worksheets/sheet1.xml"


def _xlsx_sheet_names(path: Path) -> list[str]:
    with zipfile.ZipFile(path) as z:
        wb = z.read("xl/workbook.xml").decode("utf-8")
    return [_xml_unescape(m.group(1)) for m in re.finditer(r'<sheet\b[^>]*name="([^"]*)"', wb)]


def _xml_unescape(s: str) -> str:
    return (s.replace("&lt;", "<").replace("&gt;", ">").replace("&quot;", '"')
             .replace("&apos;", "'").replace("&amp;", "&"))


def _xml_escape(s: str) -> str:
    return (str(s).replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
            .replace('"', "&quot;"))


def _col_index(ref: str) -> int:
    letters = re.match(r"[A-Z]+", (ref or "").upper())
    if not letters:
        return 0
    n = 0
    for ch in letters.group(0):
        n = n * 26 + (ord(ch) - 64)
    return n


def _col_name(n: int) -> str:
    s = ""
    while n > 0:
        n, r = divmod(n - 1, 26)
        s = chr(65 + r) + s
    return s


def _xlsx_read(path: Path, sheet: str | None = None):
    """零依赖读取：返回 (rows, 总行数, 总列数)。rows[i] 对应第 i+1 行。"""
    import xml.etree.ElementTree as ET

    ns = "{http://schemas.openxmlformats.org/spreadsheetml/2006/main}"
    shared, xml_text, _target = _xlsx_sheet_parts(path, sheet)
    root = ET.fromstring(xml_text)
    data: dict[int, dict[int, str]] = {}
    maxr = maxc = 0
    for row in root.iter(f"{ns}row"):
        r = int(row.get("r") or (len(data) + 1))
        maxr = max(maxr, r)
        vals: dict[int, str] = {}
        for c in row.findall(f"{ns}c"):
            ci = _col_index(c.get("r") or "")
            maxc = max(maxc, ci)
            t = c.get("t")
            if t == "s":
                v = c.find(f"{ns}v")
                idx = int(v.text) if v is not None and v.text else 0
                val = shared[idx] if idx < len(shared) else ""
            elif t == "inlineStr":
                is_el = c.find(f"{ns}is")
                val = "".join(x.text or "" for x in is_el.iter(f"{ns}t")) if is_el is not None else ""
            else:
                v = c.find(f"{ns}v")
                val = (v.text or "") if v is not None else ""
            if val.strip():
                vals[ci] = val.strip()
        data[r] = vals
    # dimension 只是"声称"的范围，很多软件会写成 A1:XFD1048576（16384 列），
    # 照它算列数会直接撑爆内存。只采信"行"，列一律以真实单元格为准。
    dim = root.find(f"{ns}dimension")
    if dim is not None and dim.get("ref"):
        m = re.match(r"[A-Z]+\d+:([A-Z]+)(\d+)", dim.get("ref") or "")
        if m:
            drow = int(m.group(2))
            if 1 <= drow <= 200000:
                maxr = max(maxr, drow)
            if maxc == 0:
                dcol = _col_index(m.group(1))
                if 1 <= dcol <= 200:
                    maxc = dcol
    maxr = max(maxr, 1)
    maxc = max(maxc, 1)
    rows = [[data.get(r, {}).get(c, "") for c in range(1, maxc + 1)] for r in range(1, maxr + 1)]
    return rows, maxr, maxc


def _xlsx_fill_cells(tpl: Path, out: Path, sheet: str, cells: dict[tuple[int, int], str],
                     maxr: int, maxc: int, copy_row_attrs_from: int | None = None) -> None:
    """直接改 xlsx 里的 sheet XML 写入数据：不需要 openpyxl，原有格式/合并/边框一个不动。"""
    with zipfile.ZipFile(tpl) as zin:
        items = [(i, zin.read(i.filename)) for i in zin.infolist()]
        target = _xlsx_sheet_target(zin, sheet)
    blobs = {info.filename: data for info, data in items}
    xml_text = blobs[target].decode("utf-8")

    m = re.search(r"<sheetData\s*/>|<sheetData>(.*?)</sheetData>", xml_text, re.S)
    if not m:
        raise RuntimeError("模板结构异常：找不到 sheetData")
    body = (m.group(1) or "") if not m.group(0).endswith("/>") else ""

    rows_meta: dict[int, tuple[str, str]] = {}
    for rm in re.finditer(r"<row\b([^>]*?)(?:/>|>(.*?)</row>)", body, re.S):
        attrs, inner = rm.group(1), (rm.group(2) or "")
        rn = re.search(r'r="(\d+)"', attrs)
        if rn:
            rows_meta[int(rn.group(1))] = (attrs, inner)

    default_s: dict[int, str] = {}
    for _rn, (a, inner) in rows_meta.items():
        for cm in re.finditer(r"<c\b([^>]*?)(?:/>|>(.*?)</c>)", inner, re.S):
            refc = re.search(r'r="([A-Z]+)\d+"', cm.group(1))
            st = re.search(r's="(\d+)"', cm.group(1))
            if refc and st:
                default_s.setdefault(_col_index(refc.group(1)), st.group(1))

    by_row: dict[int, dict[int, str]] = {}
    for (r, c), v in cells.items():
        by_row.setdefault(r, {})[c] = v

    for rn, colvals in by_row.items():
        attrs, inner = rows_meta.get(rn, ("", ""))
        if rn not in rows_meta and copy_row_attrs_from:
            src_attrs = rows_meta.get(copy_row_attrs_from, ("", ""))[0]
            attrs = re.sub(r'r="\d+"', f'r="{rn}"', src_attrs) if 'r="' in src_attrs else f' r="{rn}"'
            if 'r="' not in attrs:
                attrs = f' r="{rn}"' + attrs
        elif rn not in rows_meta:
            attrs = f' r="{rn}"'
        cellmap: dict[int, str] = {}
        for cm in re.finditer(r"<c\b([^>]*?)(?:/>|>(.*?)</c>)", inner, re.S):
            refc = re.search(r'r="([A-Z]+)\d+"', cm.group(1))
            if refc:
                cellmap[_col_index(refc.group(1))] = cm.group(0)
        for ci, val in colvals.items():
            ref = f"{_col_name(ci)}{rn}"
            st = None
            old = cellmap.get(ci)
            if old:
                mm = re.search(r's="(\d+)"', old)
                st = mm.group(1) if mm else None
            if st is None:
                st = default_s.get(ci)
            s_attr = f' s="{st}"' if st else ""
            txt = str(val)
            if txt.isdigit() and len(txt) <= 15 and str(int(txt)) == txt:
                cellmap[ci] = f'<c r="{ref}"{s_attr}><v>{txt}</v></c>'
            else:
                cellmap[ci] = (f'<c r="{ref}"{s_attr} t="inlineStr"><is>'
                               f'<t xml:space="preserve">{_xml_escape(txt)}</t></is></c>')
        rows_meta[rn] = (attrs, "".join(cellmap[c] for c in sorted(cellmap)))

    parts = []
    for rn in sorted(rows_meta):
        attrs, inner = rows_meta[rn]
        parts.append(f"<row{attrs}>{inner}</row>" if inner else f"<row{attrs}/>")
    new_body = "<sheetData>" + "".join(parts) + "</sheetData>"
    xml_text = xml_text[:m.start()] + new_body + xml_text[m.end():]

    dm = re.search(r'<dimension ref="[^"]*"\s*/>', xml_text)
    if dm:
        xml_text = xml_text[:dm.start()] + f'<dimension ref="A1:{_col_name(maxc)}{maxr}"/>' + xml_text[dm.end():]
    blobs[target] = xml_text.encode("utf-8")

    with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as zout:
        for info, _data in items:
            zout.writestr(info, blobs[info.filename])


def _word_title(path: Path) -> str:
    """取 Word 正文第一个有文字的段落，当作标题用。"""
    try:
        with zipfile.ZipFile(path) as z:
            xml = z.read("word/document.xml").decode("utf-8", "ignore")
    except Exception:
        return ""
    xml = re.sub(r"<w:tbl>.*?</w:tbl>", "", xml, flags=re.S)   # 表格里的文字不算标题
    first = ""
    for pm in re.finditer(r"<w:p\b[^>]*>(.*?)</w:p>", xml, re.S):
        body = pm.group(1)
        txt = "".join(re.findall(r"<w:t[^>]*>([^<]*)</w:t>", body)).strip()
        if not txt:
            continue
        if not first:
            first = _xml_unescape(txt)
        if not first:
            first = _xml_unescape(txt)
        sizes = [int(x) for x in re.findall(r'<w:sz w:val="(\d+)"', body)]
        styled = re.search(r'w:pStyle w:val="[^"]*(?:Heading|itle|标题)', body) is not None
        if styled or (sizes and max(sizes) >= 28):
            return _xml_unescape(txt)     # 大号字/标题样式优先
    return first


def _into_xlsx(src: Path, tpl: Path, cols, args) -> None:
    """把 Word 表格数据填进“已有的 Excel 模板”：直接改 xlsx，不需要任何第三方库。"""
    noask = bool(getattr(args, "_noask", False))   # 自检/脚本调用时不弹交互
    noninter = noask or not sys.stdin.isatty()

    def _ask(prompt: str, default: str = "") -> str:
        if noninter:
            return default
        return input(prompt).strip()

    names = _xlsx_sheet_names(tpl)
    if getattr(args, "sheet", None) and args.sheet in names:
        sheet = args.sheet
    elif len(names) > 1 and not noask:
        print(f" 模板有 {len(names)} 张表：")
        for i, n in enumerate(names, 1):
            print(f"   {i}. {n}")
        a = _ask(" 填哪一张（序号，回车=第 1 张）：")
        if a.lower() == "b":
            raise _BackStep
        sheet = names[int(a) - 1] if a.isdigit() and 1 <= int(a) <= len(names) else names[0]
    else:
        sheet = names[0] if names else None

    rows, maxr, maxc = _xlsx_read(tpl, sheet)
    hrow, hcnt = 1, -1
    for r in range(1, min(len(rows), 15) + 1):
        vals = [x for x in rows[r - 1]]
        cnt = sum(1 for v in vals if v)
        if cnt > hcnt:
            hrow, hcnt = r, cnt
    heads = [x for x in rows[hrow - 1]] if hrow <= len(rows) else [""] * maxc
    tag = "  ".join(f"{_col_name(c)}={v}" for c, v in enumerate(heads, 1) if v)
    print(f" 模板「{sheet}」表头在第 {hrow} 行：{tag}")

    raw_r = ""
    if sys.stdin.isatty() and not noask:
        raw_r = _ask(" 表头行号（回车=就用它，b=上一步）：")
        if raw_r.lower() == "b":
            raise _BackStep
    if raw_r.isdigit():
        hrow = int(raw_r)
        heads = [x for x in rows[hrow - 1]] if hrow <= len(rows) else [""] * maxc

    start = hrow + 1
    while start <= len(rows):
        if all(not (x or "").strip() for x in rows[start - 1]):
            break
        start += 1

    print(" Word 字段：" + "  ".join(f"{i}.{c['name']}({len(c['values'])}条)"
                                   for i, c in enumerate(cols, 1)))

    auto = {}
    for c, h in enumerate(heads, 1):
        if h:
            hit = _find_col(cols, h)
            if hit:
                auto[c] = hit
    mapping = _parse_map(getattr(args, "map", None))
    if not mapping and noask:
        for c, h in enumerate(heads, 1):
            if h and c in auto:
                mapping[h] = auto[c]["name"]
    if not mapping:
        print(" 下面给模板每一列指定 Word 来源（回车=自动匹配；0=这列留空；b=上一步）")
        for c, h in enumerate(heads, 1):
            if not h:
                continue
            tag = (f"自动匹配到 {cols.index(auto[c]) + 1}. {auto[c]['name']}"
                   if c in auto else "无自动匹配")
            while True:
                ans = _ask(f"   {_col_name(c)}列「{h}」←（{tag}；b=上一步）")
                if ans.lower() == "b":
                    raise _BackStep
                if not ans:
                    if c in auto:
                        mapping[h] = auto[c]["name"]
                        break
                    if noninter:
                        # 界面里问不到人：没自动匹配的这列就留空，别在这儿空转
                        mapping[h] = ""
                        break
                    print("   这一列没自动匹配，请输入序号，或 0 跳空")
                    continue
                if ans == "0":
                    mapping[h] = ""
                    break
                if ans.isdigit() and 1 <= int(ans) <= len(cols):
                    mapping[h] = cols[int(ans) - 1]["name"]
                    break
                print("   序号超出范围，重输")

    cells: dict[tuple[int, int], str] = {}
    widths = 0
    for c, h in enumerate(heads, 1):
        want = mapping.get(h, "") if h else ""
        col = _find_col(cols, want) if want else None
        vals = col["values"] if col else []
        widths = max(widths, len(vals))
        for i, v in enumerate(vals):
            if v is not None and str(v) != "":
                cells[(start + i, c)] = str(v)
    if not cells:
        die("映射之后一条数据都没取到，检查列选择是否正确")
    n = widths
    lastr = max(start + n - 1, maxr)

    # 可选：把 Word 的标题搬进模板第 1 行（默认不动模板）
    title = _word_title(src)
    if hrow > 1 and title and not noask:
        cur = rows[0][0] if rows and rows[0] else ""
        ans = _ask(f" Word 标题「{title}」写进第 1 行？(y=覆盖，回车=保持模板原文)：")
        if ans.lower() in ("y", "yes", "是", "好"):
            cells[(1, 1)] = title
            info(f"第 1 行标题换成「{title}」（原「{cur}」）")
    elif hrow > 1 and title and noask and getattr(args, "sync_title", False):
        cells[(1, 1)] = title
        info(f"第 1 行标题换成「{title}」")

    raw = Path(args.out).expanduser() if getattr(args, "out", None) else None
    if raw and raw.exists() and raw.resolve() == tpl.resolve():
        raw = None
    out = unique_path(raw) if raw else unique_path(tpl.with_name(tpl.stem + _on("_已填充", "_filled") + ".xlsx"))
    try:
        _xlsx_fill_cells(tpl, out, sheet, cells, lastr, maxc, copy_row_attrs_from=max(hrow, 1))
    except PermissionError:
        out = unique_path(out)
        _xlsx_fill_cells(tpl, out, sheet, cells, lastr, maxc, copy_row_attrs_from=max(hrow, 1))
        warn(f"目标写不进去（多半正被 Excel/WPS 打开），已改存为：{out.name}")
    pre = []
    for r in range(1, hrow):
        txt = [x for x in (rows[r - 1] if r - 1 < len(rows) else []) if x]
        if txt:
            pre.append(f"行{r}=「{' '.join(txt)}」")
    if pre:
        info("模板原有标题：" + "  ".join(pre))
    ok(f"已填进模板：{out.name}")
    open_out(out)
    info(f"「{sheet}」第 {start} 行起 {n} 行 × {maxc} 列；模板原件未动。")


def cmd_fill(args) -> None:
    """Word ⇄ Excel 按表头映射互填（不是简单复制，是让用户指定列对应关系）。"""
    noninter = bool(getattr(args, "_noask", False)) or not sys.stdin.isatty()

    def _ask(prompt: str, default: str = "") -> str:
        if noninter:
            return default
        return input(prompt).strip()

    src = Path(getattr(args, "file", "")).expanduser().resolve()
    if not src.exists():
        die(f"文件不存在：{src}")
    x2w = bool(getattr(args, "x2w", False))
    out_arg = getattr(args, "out", None)

    if not x2w:
        if src.suffix.lower() != ".docx":
            die("Word → Excel 只支持 .docx（.doc 请先另存为 .docx）")
        cols = _word_columns(src)
        if not cols:
            die("这份 Word 里没找到表格。\n"
                "  只有表格里的内容才能映射到 Excel；段落文字请先做成表格。")
        cand = Path(out_arg).expanduser() if out_arg else None
        tpl = Path(getattr(args, "into", "") or "").expanduser() if getattr(args, "into", None) else None
        if tpl and tpl.exists():
            return _into_xlsx(src, tpl.resolve(), cols, args)
        if cand and cand.exists() and cand.suffix.lower() in (".xlsx", ".xlsm"):
            return _into_xlsx(src, cand.resolve(), cols, args)
        word_names = [c["name"] for c in cols]
        mapping = _parse_map(getattr(args, "map", None))
        heads = (_csv_str(getattr(args, "headers", None) or "")
                 or (list(mapping.keys()) if mapping else word_names))

        if not mapping:
            print(f" Word 里识别到 {len(cols)} 个字段（同名列已自动合并）：")
            for i, c in enumerate(cols, 1):
                print(f"   {i}. {c['name']}   —— {len(c['values'])} 条，来自 {c['tables']} 张表")
            raw_h = _ask(" Excel 表头（逗号分隔；回车=沿用，b=上一步）：")
            if raw_h.lower() == "b":
                raise _BackStep
            if raw_h:
                heads = _csv_str(raw_h)
            print(" 下面给 Excel 每一列指定来源（输入序号；回车=同名；0=这一列留空）")
            for h in heads:
                while True:
                    ans = _ask(f"   Excel「{h}」←（b=上一步）")
                    if ans.lower() == "b":
                        raise _BackStep
                    if not ans:
                        break
                    if ans == "0":
                        mapping[h] = ""
                        break
                    if ans.isdigit() and 1 <= int(ans) <= len(cols):
                        mapping[h] = cols[int(ans) - 1]["name"]
                        break
                    if _find_col(cols, ans):
                        mapping[h] = ans
                        break
                    print("   序号超出范围，或没这个字段，重输（回车跳过）")

        picked: dict[str, list[str]] = {}
        for h in heads:
            want = mapping.get(h, h)
            col = _find_col(cols, want) if want else None
            picked[h] = col["values"] if col else []
        n = max((len(v) for v in picked.values()), default=0)
        if n == 0:
            die("映射之后一条数据都没取到，检查表头选择是否正确")
        rows = [[(picked[h][i] if i < len(picked[h]) else "") for h in heads] for i in range(n)]

        out = (Path(out_arg).expanduser().resolve() if out_arg
               else src.with_name(src.stem + _on("_转Excel", "_to-Excel") + ".xlsx"))
        if out.exists():
            alt = unique_path(out)
            print(f" [提示] 已有同名文件，不覆盖，改存为：{alt.name}")
            out = alt
        try:
            backend = write_xlsx(out, [(src.stem[:31], [heads] + rows)])
        except PermissionError:
            alt = unique_path(out)
            backend = write_xlsx(alt, [(src.stem[:31], [heads] + rows)])
            warn(f"目标文件写不进去（多半是正被 Excel/WPS 打开着），已改存为：{alt.name}")
            out = alt
        ok(f"已生成 Excel：{out.name}（{n} 行 × {len(heads)} 列，后端 {backend}）")
        open_out(out)
        info("同名列已合并，逐行对齐。")
        return

    # Excel → Word
    if src.suffix.lower() not in (".xlsx", ".xlsm", ".csv", ".txt"):
        die("Excel → Word 支持 .xlsx/.xlsm/.csv/.txt（.xls 请先另存为 .xlsx）")
    raw = read_table_auto(src, getattr(args, "sheet", None))
    raw = [r for r in raw if any(x.strip() for x in r)]
    if len(raw) < 2:
        die("Excel 里没有数据（至少要有表头行 + 一行数据）")
    heads = [c.strip() for c in raw[0]]
    while heads and not heads[-1]:
        heads.pop()
    if not heads:
        die("第一行是空表头，无法确定列")
    ncol = len(heads)
    body = [[(r[i].strip() if i < len(r) else "") for i in range(ncol)] for r in raw[1:]]

    mapping = _parse_map(getattr(args, "map", None))
    if not mapping:
        print(f" Excel 表头：{ '、'.join(heads) }")
        print(" 给 Word 表格的列改名（回车=沿用原名，例：号码=序号 只是改标题）")
        for h in heads:
            ans = _ask(f"   Word 列名（原名「{h}」，只写新名字，b=上一步）→ ")
            if ans.lower() == "b":
                raise _BackStep
            if ans:
                if "=" in ans:          # 允许顺手写成「号码=序号」
                    ans = ans.split("=", 1)[1].strip()
                if ans:
                    mapping[h] = ans
    names = [mapping.get(h, h) or h for h in heads]
    out = (Path(out_arg).expanduser().resolve() if out_arg
           else src.with_name(src.stem + _on("_转Word", "_to-Word") + ".docx"))
    if out.exists():
        alt = unique_path(out)
        print(f" [提示] 已有同名文件，不覆盖，改存为：{alt.name}")
        out = alt
    try:
        _write_docx_table(out, names, body, title=src.stem)
    except PermissionError:
        alt = unique_path(out)
        _write_docx_table(alt, names, body, title=src.stem)
        warn(f"目标文件写不进去（多半是正被 Word/WPS 打开着），已改存为：{alt.name}")
        out = alt
    ok(f"已生成 Word：{out.name}（{len(body)} 行 × {len(names)} 列）")
    open_out(out)


def _sub(prompt: str, mapping: dict, default: str) -> str:
    """子菜单选择；输 b 返回主菜单（返回 "__back__"）。"""
    try:
        raw = input(prompt).strip()
    except (EOFError, KeyboardInterrupt):
        return "__back__"
    if raw.lower() in ("b", "back", "返回"):
        return "__back__"
    return mapping.get(raw, default)


def _in(prompt: str, default: str = "") -> str:
    """菜单里的普通输入；输 b 直接回主菜单。"""
    try:
        raw = input(prompt).strip()
    except (EOFError, KeyboardInterrupt):
        raise _BackStep()
    if raw.lower() in ("b", "back", "返回"):
        raise _BackStep()
    return raw or default


def _files_menu_code() -> str:
    """[3] 批量新建 / 批量重命名，返回内部编号。"""
    print("""
  ── 新建 / 重命名 ──
  [1] 批量新建文件夹
  [2] 批量重命名
  [b] 回主菜单""")
    try:
        c = input(" 请选择：").strip().lower()
    except (EOFError, KeyboardInterrupt):
        print()
        return ""
    return {"1": "10", "2": "2"}.get(c, "")


def _office_menu_code() -> str:
    """[4] Word / Excel / PPT，返回内部编号。"""
    print("""
  ── Word / Excel / PPT ──
  [1] 合并 Word
  [2] 拆分 Word
  [3] Word ⇄ Excel 表格互填
  [4] 给文档加打开密码
  [5] 去掉文档打开密码
  [6] 转 PDF
  [7] 合并 Excel
  [8] 合并 PDF
  [9] 拆分 PDF
  [b] 回主菜单""")
    try:
        c = input(" 请选择：").strip().lower()
    except (EOFError, KeyboardInterrupt):
        print()
        return ""
    if c == "6":
        cmd_topdf(None)
        return ""
    return {"1": "7", "2": "11", "3": "17", "4": "14", "5": "15",
            "7": "18", "8": "19", "9": "20"}.get(c, "")


def _zip_menu_code() -> str:
    """[5] 压缩与解压，返回内部编号。"""
    print("""
  ── 压缩与解压 ──
  [1] 压缩文件/文件夹
  [2] 压缩图片
  [3] 解压 / 解密
  [b] 回主菜单""")
    try:
        c = input(" 请选择：").strip().lower()
    except (EOFError, KeyboardInterrupt):
        print()
        return ""
    if c == "2":
        cmd_imgzip(None)
        return ""
    return {"1": "4", "3": "5"}.get(c, "")


def cmd_menu(args) -> None:
    global _PLAIN_PREVIEW, _QUIET_RENAME
    print(BANNER)
    cwd = Path.cwd()
    print(f" 当前目录：{cwd}   |   路径可拖入（带引号也行），b=回上一步；拖文件/文件夹进来=自动认；.fvault=解锁")
    while True:
        try:
            print("""
      [1] 保险柜
      [2] 目录扫描报告
      [3] 新建 / 重命名
      [4] Word / Excel / PPT
      [5] 压缩与解压
      [6] 图片与工具
      [7] 藏起来 / 还原（几毫秒）
      [8] 文件夹上锁（位置名字不变）
      [9] 支持配置""")

            try:
                choice = input(" 请选择：").strip()
            except (EOFError, KeyboardInterrupt):
                print()
                return

            if not choice:
                continue

            # 【智能识别】菜单里直接拖壳/锁文件进来 → 当场解锁，不用再走 [8]→2
            if not choice.isdigit():
                probe = _clean_path(choice)
                if probe.lower().endswith((".fvault", ".vault")):
                    print(" [识别] 这是保险柜文件，输密码取出内容：")
                    try:
                        _vault_open_quick(Path(probe))
                    except SystemExit:
                        pass
                    continue
                if probe.lower().endswith((".toolenc", ".ftenc")):
                    print(" [识别] 这是加密包，开始解密：")
                    try:
                        cmd_decrypt(argparse.Namespace(paths=[probe], out=None, password=None,
                                                       name=None, keep_archive=False))
                    except SystemExit:
                        pass
                    continue

                if probe.lower().endswith((".zip", ".7z", ".rar")):
                    print(" [识别] 这是压缩包，开始解压：")
                    try:
                        cmd_decrypt(argparse.Namespace(paths=[probe], out=None, password=None,
                                                       name=None, keep_archive=False))
                    except SystemExit:
                        pass
                    continue

                # 直接拖 Word 进来：列清单让人确认，确认了才合并
                cands = _split_paths(choice)
                if cands:
                    picked, old_doc = _gather_docx(cands)
                    if old_doc:
                        so = ext_state()["office"]
                        if so:
                            print(f" [自动] 用 LibreOffice 把 {len(old_doc)} 个旧 .doc 转成 .docx …")
                            for pth in old_doc:
                                src = Path(pth)
                                done_ok, _msg = _run_tool(
                                    [so, "--headless", "--norestore", "--convert-to", "docx",
                                     "--outdir", str(src.parent), str(src)], timeout=600)
                                new = src.with_suffix(".docx")
                                if done_ok and new.exists() and new.stat().st_size > 0:
                                    if str(new) not in picked:
                                        picked.append(str(new))
                                    print(f"   已转换：{src.name} → {new.name}")
                                else:
                                    warn(f"   转换失败：{src.name}")
                        else:
                            warn("旧版 .doc 无法合并（装了 LibreOffice 会自动转）："
                                 + "、".join(Path(x).name for x in old_doc))
                    if len(picked) >= 1:
                        print(f" [识别] 拖进来 {len(picked)} 个 Word，先核对顺序：")
                        final = _confirm_docx_merge(picked)
                        if final == "cancel":
                            print(" 已取消，什么都没动。")
                            continue
                        out_default = str(unique_path(Path(final[0]).parent /
                                          f"{_on('合并结果', 'Merged')}_{time.strftime('%Y%m%d_%H%M%S')}.docx"))
                        cmd_word(argparse.Namespace(word_action="merge", order_file=None,
                                                   files=final, pos=None, pos2=None, all=False,
                                                   out=out_default, dry_run=False))
                        continue

            # 新菜单 7 项 → 内部编号
            if choice == "1":
                cmd_vaultmenu()       # 保险柜
                continue
            elif choice == "2":
                choice = "1"          # 目录扫描报告
            elif choice == "3":
                code = _files_menu_code()
                if not code:
                    continue
                choice = code
            elif choice == "4":
                code = _office_menu_code()
                if not code:
                    continue
                choice = code
            elif choice == "5":
                code = _zip_menu_code()
                if not code:
                    continue
                choice = code
            elif choice == "6":
                cmd_extmenu()         # 图片与工具
                continue
            elif choice == "7":
                cmd_hidemenu()        # 藏起来 / 还原
                continue
            elif choice == "8":
                cmd_lockmenu()        # 文件夹上锁
                continue
            elif choice == "9":
                cmd_sysmenu()         # 支持配置
                continue

            if choice in ("0", "q", "Q", "b", "B"):
                print(" 再见。")
                return
            try:
                if choice == "1":
                    path = _clean_path(_in(" 要扫描的文件夹（回车=当前目录，b=回主菜单）：") or str(cwd))
                    cmd_scan(argparse.Namespace(path=path, out=None, max_depth=None, no_skip=False))
                    info("报告就放在这个文件夹里，一个 .txt，双击就能打开。")
                elif choice == "2":
                    folder = _clean_path(_in(" 文件夹（回车=当前目录，b=回主菜单）：") or str(cwd))
                    who = _in(" 改哪些？1=文件  2=文件夹  3=都有（回车=文件）：") or "1"
                    target = {"1": "files", "2": "dirs", "3": "both"}.get(who, "files")
                    raw = _in(" 新名字开头（例：报表1）或把名单表格拖进来：").strip().strip('"')
                    if not raw:
                        print(" 已取消")
                        continue
                    cand = Path(_clean_path(raw))
                    is_sheet = cand.suffix.lower() in (".xlsx", ".xls", ".csv", ".txt") and cand.is_file()
                    if is_sheet:
                        objs = [x for x in _collect_files(Path(folder), None, False, target)
                                if x.resolve() != cand.resolve()]
                        if not objs:
                            warn("这个文件夹里没有可改的对象")
                            continue
                        ns = dict(dir=str(folder), chosen=[str(x) for x in objs],
                                  names_file=str(cand), sheet=None, custom=None)
                        _PLAIN_PREVIEW = True
                        try:
                            cmd_rename_pick(argparse.Namespace(apply=False, **ns))
                        finally:
                            _PLAIN_PREVIEW = False
                        if ask_yes(" 确认执行上面的改名？", False):
                            _QUIET_RENAME = True
                            try:
                                cmd_rename_pick(argparse.Namespace(apply=True, **ns))
                            finally:
                                _QUIET_RENAME = False
                            if ask_undo():
                                cmd_rename_undo(argparse.Namespace(dir=folder, file=None, apply=True))
                    else:
                        ext = _in(" 只改哪种扩展名（回车=全部，例：jpg）：") or None
                        ns = dict(dir=folder, first=raw, ext=ext, recursive=False, step=1, pad=0,
                                  target=target)
                        _PLAIN_PREVIEW = True
                        try:
                            cmd_rename_seq(argparse.Namespace(apply=False, **ns))
                        finally:
                            _PLAIN_PREVIEW = False
                        if ask_yes(" 确认执行上面的改名？", False):
                            _QUIET_RENAME = True
                            try:
                                cmd_rename_seq(argparse.Namespace(apply=True, **ns))
                            finally:
                                _QUIET_RENAME = False
                            if ask_undo():
                                cmd_rename_undo(argparse.Namespace(dir=folder, file=None, apply=True))
                elif choice == "4":
                    paths = [_clean_path(p) for p in _split_paths(
                        _in(" 要压缩的文件/文件夹（拖进来也行，多个空格分隔，b=回主菜单）："))]
                    paths = [p for p in paths if p]
                    if not paths:
                        print(" 已取消")
                        continue
                    ans_enc = input(" 要加密吗？回车=不加密，m=加密：").strip().lower()
                    mode = "both" if ans_enc in ("m", "y", "是", "1") else "zip"
                    keep = False
                    if mode == "both":
                        ans = input(" 加密成功后删除原文件吗？回车=删除，n=保留：").strip().lower()
                        keep = ans == "n"
                        if keep:
                            warn("保留原文件时它仍是明文，别人能直接打开 —— 等于没加密")
                    cmd_encrypt(argparse.Namespace(paths=paths, backend="auto", out=None,
                                                   keep=keep, remove=False, yes=False,
                                                   password=None, mode=mode))
                elif choice == "5":
                    paths = [_clean_path(p) for p in input(
                        " 要解压/解密的文件或文件夹（拖进来也行，多个空格分隔）：").split()]
                    paths = [p for p in paths if p]
                    if not paths:
                        print(" 已取消")
                        continue
                    office_locked = []
                    for p in paths:
                        try:
                            with open(p, "rb") as fh:
                                if fh.read(8) == bytes.fromhex("D0CF11E0A1B11AE1"):
                                    office_locked.append(p)
                        except OSError:
                            pass
                    if office_locked:
                        print(" [识别] 这是带打开密码的 Word/Excel/PPT，输入密码后去掉密码")
                        cmd_doc_unlock(argparse.Namespace(paths=paths, password=None, compat=False))
                    else:
                        cmd_decrypt(argparse.Namespace(paths=paths, out=None, password=None,
                                                       name=None, keep_archive=False))
                elif choice == "6":
                    while True:
                        cmd_word(argparse.Namespace(word_action="list", order_file=None, files=[],
                                                    pos=None, pos2=None, all=False, out=None,
                                                    dry_run=False))
                        sub = input(" 操作：a 添加  m 移动  u 上移  d 下移  r 移除  c 清空（回车=返回）：").strip().lower()
                        if not sub:
                            break
                        if sub == "a":
                            files = [_clean_path(q) for q in
                                     _split_paths(input(" 要加入的文件/文件夹（多个空格分隔）："))]
                            cmd_word(argparse.Namespace(word_action="add", order_file=None,
                                                        files=[f for f in files if f], pos=None,
                                                        pos2=None, all=False, out=None, dry_run=False))
                        elif sub in ("c", "clear", "清空"):
                            if not _stage_load("word", _order_file(None)):
                                print(" 中转站本来就是空的，不用清")
                                continue
                            if ask_yes(" 清空整个中转站（只清清单，不动硬盘上的文件）？", False):
                                cmd_word(argparse.Namespace(word_action="remove", order_file=None,
                                                            files=[], pos=None, pos_raw=None,
                                                            pos2=None, all=True, out=None,
                                                            dry_run=False))
                            else:
                                print(" 已取消")
                        elif sub == "r":
                            raw = input(" 要移除的序号（可多个：2 3 4  或  4-6，回车=取消）：").strip()
                            if not raw:
                                continue
                            cmd_word(argparse.Namespace(word_action="remove", order_file=None, files=[],
                                                        pos=None, pos_raw=raw, pos2=None, all=False,
                                                        out=None, dry_run=False))
                        elif sub in ("m", "u", "d"):
                            action = {"m": "move", "u": "up", "d": "down"}[sub]
                            try:
                                pos = int(input(" 序号：").strip() or 0)
                                pos2 = None
                                if action == "move":
                                    pos2 = int(input(" 移到第几位：").strip() or 0)
                            except ValueError:
                                print(" 序号要输数字")
                                continue
                            cmd_word(argparse.Namespace(word_action=action, order_file=None,
                                                        files=[], pos=pos, pos2=pos2, all=False,
                                                        out=None, dry_run=False))
                        else:
                            print(" 没有这个操作")
                elif choice == "7":
                    raw = _in(" 要合并哪些？拖 .docx 或文件夹进来，多个空格分开（b=回主菜单）：\n  ")
                    files: list[str] = []
                    if raw:
                        files, old_doc = _gather_docx(_split_paths(raw.replace(",", " ")))
                        if old_doc:
                            warn("旧版 .doc 跳过（装了 LibreOffice 才会自动转）："
                                 + "、".join(Path(x).name for x in old_doc))
                        if not files:
                            warn("没认出 .docx，检查一下路径")
                            continue
                        final = _confirm_docx_merge(files)
                        if final == "cancel":
                            print(" 已取消")
                            continue
                        files = final
                        out = _in(" 输出文件名（回车=存在第一个文件旁边，自动命名）：") or None
                        if not out:
                            out = str(Path(files[0]).parent /
                                      f"{_on('合并结果', 'Merged')}_{time.strftime('%Y%m%d_%H%M%S')}.docx")
                        cmd_word(argparse.Namespace(word_action="merge", order_file=None,
                                                   files=files, pos=None, pos2=None, all=False,
                                                   out=out, dry_run=False))
                    else:
                        items_now = _stage_load("word", _order_file(None))
                        if not items_now:
                            print(" 中转站是空的。")
                            print(" 在这一步直接拖 .docx 或文件夹进来就行（可多个），或者用 [5] 中转站先排顺序。")
                            continue
                        cmd_word(argparse.Namespace(word_action="list", order_file=None, files=[],
                                                    pos=None, pos2=None, all=False, out=None,
                                                    dry_run=False))
                        out = _in(" 输出文件名（回车=自动）：") or None
                        cmd_word(argparse.Namespace(word_action="merge", order_file=None, files=[],
                                                    pos=None, pos2=None, all=False,
                                                    out=out, dry_run=False))
                elif choice == "11":
                    f = _clean_path(input(" 要拆的 .docx（可直接拖进来）："))
                    if not f:
                        print(" 已取消")
                        continue
                    m = input(" 模式：1=自动(标题/卷号/附件/页码重编/表头)  2=按页码  3=按标记（回车=1，b=返回）：").strip()
                    if m.lower() == "b":
                        continue
                    mode = {"1": "auto", "2": "pages", "3": "marker"}.get(m, "auto")
                    ns = dict(file=f, mode=mode, out=None, prefix=None,
                              keep_marker=False, name_by_mark=False,
                              pages_list=None, marks_list=None)
                    if mode == "pages":
                        raw = input(' 在哪些页之后断开（如 3,7,34,60）：').strip()
                        ns["pages_list"] = _csv_ints(raw)
                        if not ns["pages_list"]:
                            print(" 页码看不懂，已取消")
                            continue
                    elif mode == "marker":
                        raw = input(" 标记文字（逗号分隔，回车=「拆分」）：").strip()
                        ns["marks_list"] = _csv_str(raw) or ["拆分"]
                        keep = input(" 保留标记那一行吗？y=保留 回车=删掉：").strip().lower()
                        ns["keep_marker"] = keep == "y"
                    cmd_word(argparse.Namespace(word_action="split", order_file=None,
                                                files=[], pos=None, pos2=None, all=False,
                                                dry_run=False, **ns))
                elif choice == "17":
                    way = None
                    f = None
                    step = 1
                    while True:
                        try:
                            if step == 1:
                                a = input(" 1=Word 表格 → Excel   2=Excel → Word 表格（回车=1，b=返回）：").strip().lower()
                                if a == "b":
                                    break
                                way = "2" if a == "2" else "1"
                                step = 2
                                continue
                            if step == 2:
                                a = _clean_path(input(" 源文件（可直接拖进来，b=上一步）："))
                                if a.lower() == "b":
                                    step = 1
                                    continue
                                if not a:
                                    continue
                                f = a
                                step = 3
                                continue
                            a = input(" 目标 Excel（回车=新建一个；把已有 Excel 模板拖进来=直接填进它，b=上一步）：").strip()
                            if a.lower() == "b":
                                step = 2
                                continue
                            cmd_fill(argparse.Namespace(file=f, out=(a or None), headers=None,
                                                        map=None, sheet=None,
                                                        x2w=(way == "2")))
                            break
                        except _BackStep:
                            print(" [返回] 回到上一步：")
                            step = max(1, step - 1)
                            continue
                        except SystemExit:
                            print(" [提示] 这一步没做成，可以重来或按 b 返回：")
                            step = 2
                            continue
                elif choice == "14":
                    raw = input(" 要加打开密码的文档（.docx/.xlsx/.pptx，或整个文件夹；多个用逗号隔开）：").strip()
                    paths = _split_multi(raw)
                    if not paths:
                        print(" 已取消")
                        continue
                    how = input(" 加密方式：1=标准(SHA512+AES256)  2=兼容(WPS 老版本 SHA1+AES128)（回车=1）：").strip()
                    cmd_doc_lock(argparse.Namespace(paths=paths, password=None,
                                                    compat=(how == "2")))
                elif choice == "15":
                    raw = input(" 要去掉打开密码的文档（多个用逗号隔开）：").strip()
                    paths = _split_multi(raw)
                    if not paths:
                        print(" 已取消")
                        continue
                    cmd_doc_unlock(argparse.Namespace(paths=paths, password=None))
                elif choice == "10":
                    folder = _clean_path(_in(" 在哪个文件夹下创建（回车=当前目录，b=回主菜单）：") or str(cwd))
                    mode = _in(" 方式：1=编号递增  2=按名单（回车=1，b=回主菜单）：") or "1"
                    if mode == "1":
                        first = _in(" 第一个文件夹名（例：001 / 第1组 / 2026-01）：")
                        cnt = _in(" 建多少个：")
                        _PLAIN_PREVIEW = True
                        try:
                            cmd_mkdir(argparse.Namespace(mkdir_action="seq", dir=folder, first=first,
                                                         count=int(cnt or 0), last=None, step=1, pad=0,
                                                         apply=False, log=False))
                        finally:
                            _PLAIN_PREVIEW = False
                        pick = _in(" 确认创建？y=创建  l=创建并留一份清单  回车=取消：").lower()
                        if pick in ("y", "l"):
                            cmd_mkdir(argparse.Namespace(mkdir_action="seq", dir=folder, first=first,
                                                         count=int(cnt or 0), last=None, step=1, pad=0,
                                                         apply=True, log=(pick == "l")))
                    else:
                        mapfile = _clean_path(input(" 名单文件（.xlsx/.csv/.txt）："))
                        if not mapfile:
                            print(" 已取消")
                            continue
                        _PLAIN_PREVIEW = True
                        try:
                            cmd_mkdir(argparse.Namespace(mkdir_action="list", dir=folder, map=mapfile,
                                                         col="A", sheet=None, apply=False, log=False))
                        finally:
                            _PLAIN_PREVIEW = False
                        if ask_yes(" 确认创建？", False):
                            cmd_mkdir(argparse.Namespace(mkdir_action="list", dir=folder, map=mapfile,
                                                         col="A", sheet=None, apply=True, log=False))
                elif choice == "18":
                    order_path = _order_file(None)
                    staged = _stage_load("xlsx", order_path)
                    hint = f"（回车=用中转站里排好的 {len(staged)} 个）" if staged else ""
                    raw = _in(f" 要合并哪些 Excel？拖 .xlsx 或文件夹进来，多个空格分开{hint}（b=回主菜单）：\n  ")
                    if raw:
                        paths = [Path(x) for x in _split_paths(raw.replace(",", " "))]
                        got = _pick_files([str(x) for x in paths], (".xlsx", ".xlsm"), "Excel 文件",
                                          soft=True)
                        if not got:
                            warn("没认出 .xlsx，检查一下路径")
                            continue
                        got = _confirm_file_order(got, (".xlsx", ".xlsm"), "Excel 文件",
                                                  stage_kind="xlsx")
                        if got == "cancel":
                            print(" 已取消")
                            continue
                        files = [str(x) for x in got]
                        for f in got:
                            if not any(_same_path(f, x) for x in staged):
                                staged.append(f)
                        _stage_save("xlsx", order_path, staged)
                    elif staged:
                        files = [str(x) for x in staged]
                    else:
                        print(" 中转站里没有 Excel，也没拖文件进来。")
                        continue
                    m = _in(" 怎么合并？回车=纵向汇总成一张总表  s=每个文件一个工作表：").lower()
                    cmd_xlsx_merge(argparse.Namespace(
                        paths=files, out=None, no_src=False,
                        mode="sheets" if m in ("s", "sheet", "分表") else "append"))
                elif choice == "19":
                    order_path = _order_file(None)
                    staged = _stage_load("pdf", order_path)
                    hint = f"（回车=用中转站里排好的 {len(staged)} 个）" if staged else ""
                    raw = _in(f" 要合并哪些 PDF？拖 .pdf 或文件夹进来，多个空格分开{hint}（b=回主菜单）：\n  ")
                    if raw:
                        got = _pick_files(_split_paths(raw.replace(",", " ")), (".pdf",),
                                          "PDF 文件", soft=True)
                        if not got:
                            warn("没认出 .pdf，检查一下路径")
                            continue
                        got = _confirm_file_order(got, (".pdf",), "PDF 文件",
                                                  stage_kind="pdf")
                        if got == "cancel":
                            print(" 已取消")
                            continue
                        files = [str(x) for x in got]
                        for f in got:
                            if not any(_same_path(f, x) for x in staged):
                                staged.append(f)
                        _stage_save("pdf", order_path, staged)
                    elif staged:
                        files = [str(x) for x in staged]
                    else:
                        print(" 中转站里没有 PDF，也没拖文件进来。")
                        continue
                    cmd_pdf_merge(argparse.Namespace(paths=files, out=None))
                elif choice == "20":
                    f = _in(" 要拆的 PDF（可直接拖进来，b=回主菜单）：")
                    if not f:
                        print(" 已取消")
                        continue
                    way = _in(" 怎么拆？回车=每页一份  n=每 N 页一份  p=只抽指定页：").lower()
                    if way in ("n", "every"):
                        every = _in(" 每几页一份？（回车=10）：") or "10"
                        try:
                            every = max(1, int(every))
                        except ValueError:
                            every = 10
                        cmd_pdf_split(argparse.Namespace(file=_clean_path(f), out=None,
                                                         pages=None, every=every))
                    elif way in ("p", "pages"):
                        pg = _in(" 要哪几页？（例：1-3,7,10-12）：")
                        cmd_pdf_split(argparse.Namespace(file=_clean_path(f), out=None,
                                                         pages=pg, every=1))
                    else:
                        cmd_pdf_split(argparse.Namespace(file=_clean_path(f), out=None,
                                                         pages=None, every=1))
                elif choice == "9":
                    try:
                        cmd_doctor(argparse.Namespace())
                    except SystemExit:
                        pass
                else:
                    print(" 没有这个选项")
                    continue
            except _BackStep:
                print(" [返回] 回主菜单")
                continue
            except SystemExit:
                pass
            except PermissionError:
                print(" [出错] 文件被占用了：多半是正被 Excel/WPS 打开着，关掉那个文件再试，或换一个输出名。")
            except Exception as exc:
                print(f" [出错] {exc}")
            print()
            try:
                input(" 按回车继续…")
            except (EOFError, KeyboardInterrupt):
                return


        # ---------------------------------------------------------------------------
        except SystemExit:
            print(" [返回] 这条没做成，已回主菜单，什么都没改。")
            continue
        except Exception as exc:
            print(f" [出错] {exc}")
            print(" [返回] 已回主菜单。")
            continue

# 拖到图标上用：把文件/文件夹直接拖到 文件工具箱.bat 上，按拖进来的东西给选项
# ---------------------------------------------------------------------------
_DROP_IMG = {".jpg", ".jpeg", ".png", ".bmp", ".gif", ".tif", ".tiff", ".webp"}
_DROP_DOC = {".docx", ".xlsx", ".pptx", ".doc", ".xls", ".ppt"}
_DROP_ARC = {".zip", ".toolenc", ".ftenc", ".7z", ".rar"}
_DROP_LOCK = (".lock", ".双击打开.vbs", ".打开.sh")


class NeedPassword(Exception):
    """界面在跑解压时，碰到加密包用它把话传回去，让前端弹输入框。

    命令行版不走这条路（那边直接问），只有服务端会用到。
    wrong=True 表示已经给过密码但没解开，前端应提示“密码不对”而不是首次询问。
    kind="office" 表示 Word/Excel/PPT 的打开密码；其余为压缩包密码。
    """

    def __init__(self, names, wrong=False, kind="archive"):
        self.names = list(names or [])
        self.wrong = bool(wrong)
        self.kind = kind if kind in ("archive", "office") else "archive"
        super().__init__("需要密码：" + "、".join(self.names))


def _is_password_error_text(text: str) -> bool:
    """引擎或内置解压报的错里，明确是密码问题的措辞。

    只认明确字样，不做“解压失败就猜成要密码”——那会把损坏、占用、权限、
    磁盘等普通失败误弹成密码框，逼用户点“没有密码”。
    """
    t = (text or "").lower()
    return any(h in t for h in (
        "密码不对", "密码错误", "密码不正确", "密码错", "需要密码", "输入密码",
        "bad password", "wrong password", "password required", "enter password",
        "encrypted", "is encrypted",
    ))


def _zip_encrypted(p: Path):
    """zip 容器且条目带加密（AES 或传统 ZipCrypto）返回 True；
    是 zip 但未加密返回 False；根本不是 zip 返回 None。

    不看后缀：把加密压缩包改成 .docx 之类，只要文件头是 PK 也能识别。
    """
    try:
        if not zipfile.is_zipfile(p):
            return None
        if zipaes_has_aes(p):
            return True
        with zipfile.ZipFile(p) as zf:
            return any(i.flag_bits & 0x1 for i in zf.infolist())
    except Exception:
        # 中央目录都读不出来：可能损坏，也可能加密到无法枚举，交给后续解压报错
        return None


def _arc_needs_password(p: Path) -> bool:
    """解压前预判是否需要密码。

    7z/rar 头部没有可靠加密标志，这里不猜：先按无密码试解，真加密时由
    压缩软件报错，archiver_extract 再按明确的密码关键字抛 NeedPassword。
    """
    suf = p.suffix.lower()
    if suf in (".toolenc", ".ftenc"):
        return True
    if _has_office_encryption(p):
        return True
    if _zip_encrypted(p) is True:
        return True
    return False


def _drop_paths(raw: list) -> list:
    out = []
    for item in raw:
        txt = str(item).strip().strip('"').strip("'")
        if not txt:
            continue
        p = Path(txt).expanduser()
        if p.exists():
            out.append(p.resolve())
        else:
            print(f"  [跳过] 找不到：{txt}")
    return out


_OLE_MAGIC = bytes.fromhex("D0CF11E0A1B11AE1")
_OLE_ENC_MARKS = tuple(
    name.encode("utf-16-le")
    for name in ("EncryptionInfo", "EncryptedPackage")
)


def _has_office_encryption(p: Path) -> bool:
    """OLE 复合文档且带 Office 加密流（EncryptionInfo/EncryptedPackage）。

    不限制后缀：docx/docm/xlsx/pptx 甚至改了后缀的加密 Office 文档都能识别。
    光看 OLE 头不够——老的 .doc/.xls 本身就是 OLE，必须再看到加密流。
    """
    try:
        with open(p, "rb") as fh:
            if fh.read(8) != _OLE_MAGIC:
                return False
            fh.seek(0)
            head = fh.read(4 << 20)
    except OSError:
        return False
    return any(mark in head for mark in _OLE_ENC_MARKS)


def _is_office_locked(p: Path) -> bool:
    """拖放分类用：只认常见 Office 后缀，避免把别的 OLE 文件误当加密文档。"""
    if p.suffix.lower() not in _DROP_DOC:
        return False
    return _has_office_encryption(p)


def cmd_drop(args) -> None:
    """拖到 bat 图标上之后的入口：认得出是什么，就给对应动作。"""
    paths = _drop_paths(getattr(args, "paths", []) or [])
    if not paths:
        die("没认出可用的路径（拖到图标上时不要把引号删掉）")

    imgs = [p for p in paths if p.is_file() and p.suffix.lower() in _DROP_IMG]
    docx = [p for p in paths if p.is_file() and p.suffix.lower() == ".docx"]
    docs = [p for p in paths if p.is_file() and p.suffix.lower() in _DROP_DOC and not _is_office_locked(p)]
    locked_docs = [p for p in paths if p.is_file() and _is_office_locked(p)]
    arcs = [p for p in paths if p.is_file() and p.suffix.lower() in _DROP_ARC]
    locks = [p for p in paths if p.is_file() and any(str(p).lower().endswith(x) for x in _DROP_LOCK)]
    vaults = [p for p in paths if p.is_file() and p.suffix.lower() in (".fvault", ".vault")]
    dirs = [p for p in paths if p.is_dir()]
    xlsxs = [p for p in paths if p.is_file() and p.suffix.lower() in (".xlsx", ".xlsm")]
    pdfs = [p for p in paths if p.is_file() and p.suffix.lower() == ".pdf"]

    print()
    print("=" * 60)
    print(f" 拖进来 {len(paths)} 项，认出来的：")
    if docx:
        print(f"   Word 文档 {len(docx)} 个")
    if docs and len(docs) != len(docx):
        print(f"   Office 文档 {len(docs)} 个")
    if locked_docs:
        print(f"   带打开密码的文档 {len(locked_docs)} 个")
    if imgs:
        print(f"   图片 {len(imgs)} 张")
    if arcs:
        print(f"   压缩包/加密包 {len(arcs)} 个")
    if locks:
        print(f"   上锁的东西 {len(locks)} 个")
    if vaults:
        print(f"   保险柜 {len(vaults)} 个")
    if xlsxs:
        print(f"   Excel 表格 {len(xlsxs)} 个")
    if pdfs:
        print(f"   PDF {len(pdfs)} 个")
    if dirs:
        print(f"   文件夹 {len(dirs)} 个")
    print("=" * 60)

    acts: list[tuple[str, str, callable]] = []
    if len(docx) >= 2:
        def _merge():
            picked, old = _gather_docx([str(p) for p in docx])
            if old:
                warn("旧版 .doc 跳过：" + "、".join(old))
            got = _confirm_docx_merge(picked)
            if got == "cancel":
                print(" 已取消")
                return
            out = docx[0].parent / f"{_on('合并结果', 'Merged')}_{time.strftime('%Y%m%d_%H%M%S')}.docx"
            backend = _merge_docx_files([Path(x) for x in got], out)
            ok(f"已合并 {len(got)} 个 → {out.name}（{backend}）")
            open_out(out)
        acts.append(("m", f"合并这 {len(docx)} 个 Word 文档（可现场再拖、再确认顺序）", _merge))
    if len(docx) == 1:
        acts.append(("s", "拆分这个 Word 文档", lambda: cmd_word_split(
            argparse.Namespace(file=str(docx[0]), mode="auto", pages_list=None,
                               max_pages=None, marker=None, out=None))))
    if docs:
        acts.append(("l", "给这些文档加打开密码（双击弹密码框）", lambda: cmd_doc_lock(
            argparse.Namespace(paths=[str(p) for p in docs], password=None, compat=False))))
    if locked_docs:
        acts.append(("u", "去掉这些文档的打开密码", lambda: cmd_doc_unlock(
            argparse.Namespace(paths=[str(p) for p in locked_docs], password=None))))

    if vaults and len(vaults) == len(paths):      # 双击/拖的就是柜子本身：直接开柜，不再多问
        _vault_open_quick(vaults[0])
        return
    if arcs and len(arcs) == len(paths) and not vaults:
        # 拖进来的全是压缩包：意图就是解开，直接干，不再摆菜单
        print()
        cmd_decrypt(argparse.Namespace(paths=[str(p) for p in arcs], out=None,
                                       password=None, name=None, keep_archive=False))
        return
    if arcs:
        acts.append(("1", "解压 / 解密这些包", lambda: cmd_decrypt(
            argparse.Namespace(paths=[str(p) for p in arcs], out=None, password=None,
                               name=None, keep_archive=False))))
    rest = [p for p in paths if p not in arcs and p not in vaults]
    if rest:
        def _zip_mode(mode: str, items=None):
            def _go():
                cmd_encrypt(argparse.Namespace(paths=[str(p) for p in (items or paths)],
                                               backend="auto", out=None, keep=False,
                                               remove=False, yes=False,
                                               password=None, mode=mode))
            return _go
        base = 2 if arcs else 1
        acts.append((str(base), "只压缩（不设密码，谁都能打开）", _zip_mode("zip", rest)))
        acts.append((str(base + 1), "压缩 + 加密（推荐）", _zip_mode("both", rest)))
        acts.append((str(base + 2), "只加密不压缩（体积不变，速度快）", _zip_mode("enc", rest)))
    if vaults:
        acts.append(("o", "打开保险柜，取出里面的文件（会问密码）", lambda: _vault_open_quick(vaults[0])))
    dir_has_img = bool(dirs) and any(
        q.is_file() and q.suffix.lower() in _DROP_IMG
        for q in list(dirs[0].glob("*"))[:400])
    if imgs or dir_has_img:
        target_dir = (imgs[0].parent if imgs else dirs[0])
        acts.append(("v", "图片转格式（整个文件夹一起转）", lambda: cmd_imgconv(
            argparse.Namespace(dir=str(target_dir), to=None, side=0, quality=88))))
        acts.append(("z", "图片批量压缩", lambda: cmd_imgzip(
            argparse.Namespace(dir=str(target_dir), side=1600, quality=82))))
    def _merge_stage(kind: str, files: list, label: str, exts: tuple):
        def _go():
            got = _confirm_file_order(list(files), exts, label, stage_kind=kind)
            if got == "cancel":
                print(" 已取消")
                return
            op = _order_file(None)
            staged = _stage_load(kind, op)
            for f in got:
                if not any(_same_path(f, x) for x in staged):
                    staged.append(f)
            _stage_save(kind, op, staged)
            if kind == "xlsx":
                cmd_xlsx_merge(argparse.Namespace(paths=[str(x) for x in got], out=None,
                                                  no_src=False, mode="append"))
            else:
                cmd_pdf_merge(argparse.Namespace(paths=[str(x) for x in got], out=None))
        return _go

    if len(xlsxs) >= 2:
        acts.append(("x", f"合并这 {len(xlsxs)} 个 Excel 成一张总表",
                     _merge_stage("xlsx", xlsxs, "Excel 文件", (".xlsx", ".xlsm"))))
    if len(pdfs) >= 2:
        acts.append(("p", f"合并这 {len(pdfs)} 个 PDF（按你给的顺序）",
                     _merge_stage("pdf", pdfs, "PDF 文件", (".pdf",))))
    if len(pdfs) == 1 and len(paths) == 1:
        acts.append(("t", "拆分这个 PDF（每页一份 / 每 N 页 / 只抽指定页）",
                     lambda: cmd_pdf_split(argparse.Namespace(
                         file=str(pdfs[0]), out=None, pages=None, every=1))))
    if dirs:
        acts.append(("f", "扫描文件夹出报告（缺号/重号/空夹）", lambda: cmd_scan(
            argparse.Namespace(path=str(dirs[0]), out=None, max_depth=None, no_skip=False))))

    print(" 这个拖法可以做什么：")
    for key, label, _fn in acts:
        print(f"   [{key}] {label}")
    print("   [b] 不用了，直接退出")
    try:
        choice = _in(" 选一个：").strip().lower()
    except _BackStep:
        print(" 已退出")
        return
    if choice in ("b", "", "q"):
        print(" 已退出")
        return
    for key, label, fn in acts:
        if choice == key:
            fn()
            return
    warn("没有这个选项")


def build_parser() -> argparse.ArgumentParser:
    p = argparse.ArgumentParser(
        prog="filetool",
        description="跨平台文件工具箱：目录扫描 / 批量重命名 / 密码加密 / Word 合并",
        epilog="不带参数运行会进入交互菜单。示例：\n"
               "  filetool scan D:\\资料\n"
               "  filetool rename seq D:\\照片 --first 077 --ext jpg --apply\n"
               "  filetool mkdir seq D:\\案卷 --first 001 --count 50 --apply\n"
               "  filetool encrypt D:\\合同.docx --backend toolenc\n"
               "  filetool word add a.docx b.docx c.docx\n"
               "  filetool word merge -o 合并.docx",
        formatter_class=argparse.RawDescriptionHelpFormatter,
    )
    p.add_argument("-v", "--version", action="version", version=f"filetool {VERSION}")
    sub = p.add_subparsers(dest="cmd")

    p_info = sub.add_parser("info", help="环境自检（系统/编码/各功能后端）")
    p_info.set_defaults(func=cmd_info)

    p_doc = sub.add_parser("doctor", help="一键体检：在本机真跑一遍全部功能，跑完自动清理")
    p_doc.set_defaults(func=cmd_doctor)

    p_xm = sub.add_parser("xlsx-merge", help="多个 Excel 合成一份（纵向汇总 / 每文件一个工作表）")
    p_xm.add_argument("paths", nargs="+", help="文件或文件夹")
    p_xm.add_argument("-o", "--out", help="输出文件，默认放在第一个文件旁边")
    p_xm.add_argument("--mode", choices=["append", "sheets"], default="append",
                      help="append=纵向汇总成一张总表（默认）；sheets=每个文件一个工作表")
    p_xm.add_argument("--no-src", action="store_true", help="不要「来源文件」这一列")
    p_xm.add_argument("--first-sheet", action="store_true",
                      help="只读每个文件的第一个工作表（默认把所有工作表都合进来）")
    p_xm.set_defaults(func=cmd_xlsx_merge)

    p_pm = sub.add_parser("pdf-merge", help="多个 PDF 合成一个（按给的顺序）")
    p_pm.add_argument("paths", nargs="+", help="文件或文件夹")
    p_pm.add_argument("-o", "--out")
    p_pm.add_argument("--password", help="有密码的 PDF 统一用这个密码（不给就跳过）")
    p_pm.set_defaults(func=cmd_pdf_merge)

    p_ps = sub.add_parser("pdf-split", help="拆 PDF：智能（书签/标题）/ 每 N 页 / 抽指定页")
    p_ps.add_argument("file", help="要拆的 PDF")
    p_ps.add_argument("--pages", help="只抽这些页，例：1-3,7,10-12")
    p_ps.add_argument("--every", type=int, default=1, help="每 N 页一份（默认 1=每页一份）")
    p_ps.add_argument("-o", "--out", help="输出文件夹")
    p_ps.add_argument("--password", help="PDF 有打开密码时用这个")
    p_ps.add_argument("--mode", default="auto",
                      choices=["auto", "bookmark", "heading", "pages"],
                      help="auto=智能（有书签按书签，没有按标题）；bookmark=只按目录书签；"
                           "heading=只按页面标题；pages=按页数（--every）")
    p_ps.set_defaults(func=cmd_pdf_split)

    p_enc = sub.add_parser("enc", help="检测文件编码（UTF-8/GBK/UTF-16…），可转 UTF-8")
    p_drop = sub.add_parser("drop", help="把文件/文件夹拖到 bat 图标上时走这里（自动认类型）")
    p_drop.add_argument("paths", nargs="*")
    p_drop.set_defaults(func=cmd_drop)

    p_enc.add_argument("paths", nargs="+", help="一个或多个文本文件")
    p_enc.add_argument("--convert", action="store_true", help="转成 UTF-8（原文件留 .bak 备份）")
    p_enc.add_argument("--to", default="utf-8-sig",
                       help="目标编码，默认 utf-8-sig（Excel 双击不乱码）")
    p_enc.add_argument("--newline", default="keep", choices=["lf", "crlf", "keep"],
                       help="换行符：lf(默认) 或 crlf（Windows 记事本更友好）")
    p_enc.set_defaults(func=cmd_enc)

    vp = sub.add_parser("vault", help="保险柜：加密柜（离开锁上/回来打开，柜子始终是密文）")
    vp.add_argument("--recovery", help="用恢复码开柜子（密码忘了时）")
    vp.add_argument("--recovery-code-in", dest="recovery_code_in",
                    help="自定恢复码（默认自动生成）")
    vp.add_argument("vault_action", nargs="?", default="menu",
                    choices=["menu", "new", "add", "list", "get", "rm", "compact", "lock"])
    vp.add_argument("container", nargs="?", default="")
    vp.add_argument("paths", nargs="*")
    vp.add_argument("--password", default=None)
    vp.add_argument("--out", default=None)
    vp.set_defaults(func=cmd_vault)

    p_hide = sub.add_parser("hide", help="藏起来：只改名字加隐藏，几毫秒，不加密、不搬数据")
    p_hide.add_argument("paths", nargs="*")
    p_hide.add_argument("--name", default=None, help="自己指定藏起来之后的名字")
    p_hide.add_argument("--to", default=None, help="藏到另一个目录（跨盘会真搬数据，就慢了）")
    p_hide.set_defaults(func=cmd_hide)

    p_show = sub.add_parser("show", help="看藏起来的清单 / 按编号还原")
    p_show.add_argument("idx", nargs="*")
    p_show.set_defaults(func=cmd_show)

    p_lock = sub.add_parser("lock", help="文件夹上锁：NTFS 权限拒绝，名字位置都不变")
    p_lock.add_argument("path", nargs="?", default="")
    p_lock.set_defaults(func=cmd_lock)

    p_unlock = sub.add_parser("unlock", help="解除文件夹权限锁")
    p_unlock.add_argument("path", nargs="?", default="")
    p_unlock.set_defaults(func=cmd_unlock)

    p_conv = sub.add_parser("imgconv", help="图片转格式")
    p_conv.add_argument("dir", nargs="?")
    p_conv.add_argument("--to", default=None, help="jpg/png/bmp/gif/tif")
    p_conv.add_argument("--side", type=int, default=0, help="长边像素，0=不缩放")
    p_conv.add_argument("--quality", type=int, default=88)
    p_conv.add_argument("--out", default="", help="导出到这个文件夹；空=放原图旁边")
    p_conv.set_defaults(func=cmd_imgconv)

    p_img = sub.add_parser("imgzip", help="图片批量压缩（需要 ImageMagick）")
    p_img.add_argument("dir", nargs="?")
    p_img.add_argument("--side", type=int, default=1600)
    p_img.add_argument("--quality", type=int, default=82)
    p_img.set_defaults(func=cmd_imgzip)

    p_ocr = sub.add_parser("ocr", help="扫描件转文字（需要 Tesseract）")
    p_ocr.add_argument("dir", nargs="?")
    p_ocr.add_argument("--lang", default=None)
    p_ocr.set_defaults(func=cmd_ocr)

    p_pdf = sub.add_parser("topdf", help="Word/Excel/PPT 转 PDF（需要 LibreOffice）")
    p_pdf.add_argument("dir", nargs="*")
    p_pdf.set_defaults(func=cmd_topdf)


    p_ds = sub.add_parser("diskspeed", help="测这块盘的真实速度（顺序写 / 顺序读 / 随机读）")
    p_ds.add_argument("path", nargs="?", help="测哪个目录所在的盘，默认当前目录")
    p_ds.set_defaults(func=cmd_diskspeed)

    p_sys = sub.add_parser("sysinfo", help="支持配置：扫描本机硬件配置")
    p_sys.set_defaults(func=cmd_sysinfo)

    p_env = sub.add_parser("envcheck", help="支持配置：组件检测 + 生成下载清单")
    p_env.set_defaults(func=cmd_envcheck)

    p_scan = sub.add_parser("scan", help="目录扫描报告：子文件夹/空文件夹/文件数/类型分布")
    p_scan.add_argument("path", help="要扫描的文件夹")
    p_scan.add_argument("--out", help="报告输出目录（默认放在被扫描文件夹的上一级）")
    p_scan.add_argument("--max-depth", type=int, default=None, help="最大扫描深度")
    p_scan.add_argument("--no-skip", action="store_true",
                        help="不跳过 .git / node_modules / $RECYCLE.BIN 等")
    p_scan.add_argument("--detail", action="store_true",
                        help="报告末尾附全量明细（每个文件夹每类几个），默认不写")
    p_scan.set_defaults(func=cmd_scan)

    p_mf = sub.add_parser("manifest", help="导出文件清单 CSV：路径/大小/时间/校验值")
    p_mf.add_argument("path", help="要导出清单的文件夹")
    p_mf.add_argument("--out", help="CSV 放哪（默认落在被扫文件夹里）")
    p_mf.add_argument("--hash", action="store_true",
                      help="顺带算 SHA-256（超过 50MB 的文件跳过）")
    p_mf.set_defaults(func=cmd_manifest)


    p_rn = sub.add_parser("rename", help="批量重命名")
    rsub = p_rn.add_subparsers(dest="rename_action")

    p_seq = rsub.add_parser("seq", help="同类名递增（只输入第一个）")
    p_seq.add_argument("dir", help="目标文件夹")
    p_seq.add_argument("--first", required=True, help="第一个新名字，例：077 / 文件2 / IMG_001")
    p_seq.add_argument("--ext", help="只处理这些扩展名（逗号分隔，例：jpg,mp4）")
    p_seq.add_argument("--step", type=int, default=1, help="步长（默认 1）")
    p_seq.add_argument("--pad", type=int, default=0, help="数字补零位数（默认按第一个名字推断）")
    p_seq.add_argument("--target", choices=["files", "dirs", "both"], default="files",
                       help="改什么：files=只文件（默认）/ dirs=只文件夹 / both=都改")
    p_seq.add_argument("--recursive", action="store_true", help="包含子文件夹里的文件")
    p_seq.add_argument("--apply", action="store_true", help="真正执行（默认只预览）")
    p_seq.set_defaults(func=cmd_rename_seq)

    p_ex = rsub.add_parser("excel", help="按 Excel/CSV 名单改名")
    p_ex.add_argument("dir", help="目标文件夹")
    p_ex.add_argument("--map", required=True, help="名单文件（.xlsx/.csv/.txt）")
    p_ex.add_argument("--sheet", help="工作表名（默认第一个）")
    p_ex.add_argument("--old-col", default="A", help="原文件名所在列（默认 A）")
    p_ex.add_argument("--new-col", default="B", help="新文件名所在列（默认 B）")
    p_ex.add_argument("--target", choices=["files", "dirs", "both"], default="files",
                      help="改什么：files=只文件（默认）/ dirs=只文件夹 / both=都改")
    p_ex.add_argument("--ext", help="只处理这些扩展名")
    p_ex.add_argument("--recursive", action="store_true")
    p_ex.add_argument("--order", action="store_true",
                      help="名单只放新名字：按顺序逐个替换（不要求旧名对得上）")
    p_ex.add_argument("--apply", action="store_true", help="真正执行（默认只预览）")
    p_ex.set_defaults(func=cmd_rename_excel)

    p_undo = rsub.add_parser("undo", help="撤销上一次重命名")
    p_undo.add_argument("--dir", help="文件夹（默认取最近一次撤销记录）")
    p_undo.add_argument("--file", help="指定 .filetool_undo_*.json")
    p_undo.add_argument("--apply", action="store_true", help="真正执行（默认只预览）")
    p_undo.set_defaults(func=cmd_rename_undo)

    p_mk = sub.add_parser("mkdir", help="批量新建空文件夹（编号递增 / 按名单）")
    msub = p_mk.add_subparsers(dest="mkdir_action")

    p_mseq = msub.add_parser("seq", help="编号或名字递增，一键生成一批")
    p_mseq.add_argument("dir", help="在哪个文件夹下新建（不存在会自动创建）")
    p_mseq.add_argument("--first", required=True, help="第一个文件夹名，例：001 / 第1组 / 2026-01")
    p_mseq.add_argument("--count", type=int, help="新建个数")
    p_mseq.add_argument("--last", help="最后一个的名字（与 --count 二选一），例：050")
    p_mseq.add_argument("--step", type=int, default=1, help="步长（默认 1）")
    p_mseq.add_argument("--pad", type=int, default=0, help="数字补零位数（默认按第一个名字推断）")
    p_mseq.add_argument("--apply", action="store_true", help="真正创建（默认只预览）")
    p_mseq.add_argument("--log", action="store_true", help="把建好的清单另存为 txt 留档")
    p_mseq.set_defaults(func=cmd_mkdir)

    p_mlist = msub.add_parser("list", help="按 Excel/CSV/TXT 名单批量建")
    p_mlist.add_argument("dir", help="在哪个文件夹下新建")
    p_mlist.add_argument("--map", required=True, help="名单文件（.xlsx/.csv/.txt）")
    p_mlist.add_argument("--col", default="A", help="名称所在列（默认 A）")
    p_mlist.add_argument("--sheet", help="工作表名（默认第一个）")
    p_mlist.add_argument("--apply", action="store_true", help="真正创建（默认只预览）")
    p_mlist.add_argument("--log", action="store_true", help="把建好的清单另存为 txt 留档")
    p_mlist.set_defaults(func=cmd_mkdir)

    p_en = sub.add_parser("encrypt", help="密码加密文件/文件夹")
    p_en.add_argument("paths", nargs="+", help="一个或多个文件/文件夹")
    p_en.add_argument("--backend", default="auto", choices=["auto", "toolenc", "zip", "7z"],
                      help="auto=不依赖外部软件、自动选最稳的（默认）；toolenc=内置引擎；"
                           "zip=标准 AES-256；7z=需装 7-Zip/WinRAR/Bandizip")
    p_en.add_argument("--out", help="输出目录")
    p_en.add_argument("--password", help="密码（不填则交互输入，更安全）")
    p_en.add_argument("--mode", default=None, choices=["zip", "both", "enc"],
                      help="zip=只压缩不加密；both=压缩+加密（默认）；enc=只加密不压缩")
    p_en.add_argument("--keep", action="store_true",
                      help="保留原文件（不推荐：原文件是明文，别人仍能打开；默认加密成功后会删掉）")
    p_en.add_argument("--remove", action="store_true", help="（已废止，默认就会删除；保留此参数只为兼容旧命令）")
    p_en.add_argument("--yes", action="store_true", help="删除原文件时不再确认")
    p_en.set_defaults(func=cmd_encrypt)

    p_de = sub.add_parser("decrypt", help="解密还原")
    p_dl = sub.add_parser("doclock", help="给 Word/Excel/PPT 加打开密码（文件原样，双击弹密码框）")
    p_dl.add_argument("paths", nargs="+", help=".docx/.xlsx/.pptx 或包含它们的文件夹")
    p_dl.add_argument("--password", help="密码（不给会交互输入）")
    p_dl.add_argument("--compat", action="store_true",
                      help="兼容模式：SHA1 + AES-128（WPS 老版本更认；默认 SHA512 + AES-256）")
    p_dl.set_defaults(func=cmd_doc_lock)

    p_du = sub.add_parser("docunlock", help="去掉 Word/Excel/PPT 的打开密码（需要原密码）")
    p_du.add_argument("paths", nargs="+")
    p_du.add_argument("--password")
    p_du.set_defaults(func=cmd_doc_unlock)



    p_de.add_argument("paths", nargs="+", help=".toolenc / .zip / .7z 文件")
    p_de.add_argument("--out", help="输出目录")
    p_de.add_argument("--password", help="密码（不填则交互输入）")
    p_de.add_argument("--name", help="还原成指定文件名")
    p_de.add_argument("--keep-archive", action="store_true",
                      help="文件夹加密包解密后保留中间 .zip")
    p_de.set_defaults(func=cmd_decrypt)

    p_wd = sub.add_parser("word", help="合并中转站：Word / Excel / PDF 各一区，排序 + 合成")
    wsub = p_wd.add_subparsers(dest="word_action")
    common = argparse.ArgumentParser(add_help=False)
    common.add_argument("--order-file", help="中转站文件（默认=当前目录的 中转站.json）")
    common.add_argument("--kind", choices=["word", "xlsx", "pdf"], default="word",
                        help="操作哪个分区：word（默认）/ xlsx / pdf")

    w_add = wsub.add_parser("add", parents=[common], help="把文件/文件夹加入中转站")
    w_add.add_argument("files", nargs="+")
    w_add.set_defaults(func=cmd_word, pos=None, pos2=None, all=False, out=None, dry_run=False)

    w_list = wsub.add_parser("list", parents=[common], help="查看中转站顺序")
    w_list.set_defaults(func=cmd_word, files=[], pos=None, pos2=None, all=False, out=None, dry_run=False)

    w_move = wsub.add_parser("move", parents=[common], help="把某个文件移到指定位置")
    w_move.add_argument("pos", type=int)
    w_move.add_argument("pos2", type=int)
    w_move.set_defaults(func=cmd_word, files=[], all=False, out=None, dry_run=False)

    for name, text in (("up", "上移一位"), ("down", "下移一位")):
        wu = wsub.add_parser(name, parents=[common], help=text)
        wu.add_argument("pos", type=int)
        wu.set_defaults(func=cmd_word, files=[], pos2=None, all=False, out=None, dry_run=False)

    w_rm = wsub.add_parser("remove", parents=[common], help="从中转站移除（可一次多个/区间）")
    w_rm.add_argument("pos", nargs="*", default=None, help="序号，可多个：2 3 4 或 4-6")
    w_rm.add_argument("--all", action="store_true")
    w_rm.set_defaults(func=cmd_word, files=[], pos2=None, out=None, dry_run=False)

    w_sp = wsub.add_parser("split", parents=[common], help="拆分 Word（标题/卷号/附件/页码重编、页码、标记）")
    w_sp.add_argument("file", help="要拆的 .docx")
    w_sp.add_argument("--mode", choices=["auto", "pages", "marker"], default="auto",
                      help="auto=按重复表头/卷号；pages=按页码；marker=按文中标记")
    w_sp.add_argument("--pages", dest="pages_list", type=_csv_ints,
                      help='在这些页之后断开，如 "3,7,34,60"')
    w_sp.add_argument("--marks", dest="marks_list", type=_csv_str,
                      help='标记文字，逗号分隔，如 "拆分,*15$,857/"')
    w_sp.add_argument("--out", help="输出文件夹（默认 原名_拆分）")
    w_sp.add_argument("--prefix", help="输出文件名前缀（默认用原文件名）")
    w_sp.add_argument("--keep-marker", action="store_true", help="保留标记那一行")
    w_sp.add_argument("--name-by-mark", action="store_true", help="用标记文字作为文件名")
    w_sp.set_defaults(func=cmd_word, order_file=None, files=[], pos=None, pos2=None,
                      all=False, dry_run=False)

    w_mg = wsub.add_parser("merge", parents=[common], help="合并为一个 docx")
    w_mg.add_argument("-o", "--out", help="输出文件名")
    w_mg.add_argument("--files", nargs="+", help="直接指定文件（按给出顺序），不用中转站")
    w_mg.add_argument("--dry-run", action="store_true", help="只预览顺序")
    w_mg.set_defaults(func=cmd_word, pos=None, pos2=None, all=False)

    p_fill = sub.add_parser("fill", help="Word 表格 ⇄ Excel 按表头映射互填")
    p_fill.add_argument("file", help="源文件（.docx 或 .xlsx/.csv）")
    p_fill.add_argument("--into", default=None, help="已有的 Excel 模板，把 Word 填进它")
    p_fill.add_argument("--headers", help="目标表头，逗号分隔（默认沿用 Word 列名）")
    p_fill.add_argument("--map", help='列对应关系，如 "号码=序号,联系人=责任人"')
    p_fill.add_argument("--out", help="输出路径")
    p_fill.add_argument("--sheet", help="工作表名（Excel 转 Word 时用）")
    p_fill.add_argument("--x2w", action="store_true", help="反向：Excel → Word 表格")
    p_fill.set_defaults(func=cmd_fill)

    p_cmp = sub.add_parser("compare", help="对比两个文件，把差异直接涂在原稿上")
    p_cmp.add_argument("a", help="左边的文件（原稿）")
    p_cmp.add_argument("b", help="右边的文件（改后的）")
    p_cmp.add_argument("--out", help="输出放哪（默认跟文件放一起）")
    p_cmp.add_argument("--style", choices=["mark", "report", "both"], default="mark",
                       help="mark=同类型标注文件（默认）；report=差异清单；both=两份都出")
    p_cmp.set_defaults(func=cmd_compare)

    p_menu = sub.add_parser("menu", help="交互式菜单")
    p_menu.set_defaults(func=cmd_menu)
    return p


def _explain_error(exc: BaseException) -> str:
    """把常见系统级报错翻译成一句能照做的中文。"""
    if isinstance(exc, PermissionError):
        return ("文件被占用或没有权限。Windows 上最常见的原因是文件正被 "
                "Word / WPS / Excel / 看图软件 打开——请先关掉它再试。")
    if isinstance(exc, FileNotFoundError):
        return "路径不存在或已被移动，请检查路径是否写错（Windows 路径里的反斜杠可以直接用）。"
    name = type(exc).__name__
    if "NotDecrypted" in name:
        return ("这个 PDF 有打开密码，先输对密码才能处理。"
                "（拖进来时会自动问你要密码）")
    if name in ("PdfReadError", "PdfStreamError", "EmptyFileError"):
        return "这个 PDF 文件损坏了，或者根本不是 PDF（常见于下载没下完、网盘预览另存的文件）。"
    if "password" in str(exc).lower() and "pdf" in name.lower():
        return "这个 PDF 的密码不对。"
    if isinstance(exc, ValueError):
        return str(exc)
    if isinstance(exc, IsADirectoryError):
        return "这里需要填文件，但你给的是文件夹。"
    if isinstance(exc, NotADirectoryError):
        return "路径中有一段不是文件夹，请检查拼写。"
    errno_ = getattr(exc, "errno", None)
    winerr = getattr(exc, "winerror", None)
    if errno_ == 36 or errno_ == 206 or winerr == 206:
        return ("路径太长。Windows 默认只支持 260 个字符：把文件夹往上层目录挪一挪，"
                "或者把中间几层目录改短一点。")
    if winerr == 112 or errno_ == 28:
        return "磁盘空间不足，请先清理目标磁盘。"
    if isinstance(exc, EOFError):
        return ("没有读到输入（当前环境无法交互输入密码）。请在命令行窗口里运行，"
                "或直接用 --password 参数把密码写在命令里。")
    if isinstance(exc, UnicodeError):
        return "文件里出现了无法识别的中文/特殊字符，请先用「编码」功能按 GBK 或 UTF-16 试一次。"
    if isinstance(exc, MemoryError):
        return "内存不够。请分批处理（一次少选几个文件，或者先在子文件夹里分开处理）。"
    return "操作没有完成。"


# ============================================================
# 文件对比：Word 按行、Excel 按单元格、PDF 按页 + 行
# 只出报告，不做预览：给人看的是「哪一行/哪个格子，原来什么，现在什么」
# ============================================================

_CMP_KIND = {
    ".docx": "word", ".doc": "word", ".wps": "word",
    ".xlsx": "excel", ".xlsm": "excel", ".xls": "excel", ".csv": "excel", ".et": "excel",
    ".pdf": "pdf",
    ".txt": "text", ".md": "text", ".log": "text", ".text": "text", ".ini": "text",
}
_CMP_LABEL = {"word": "Word", "excel": "Excel", "pdf": "PDF", "text": "文本"}


def _cmp_kind(path: Path) -> str:
    return _CMP_KIND.get(path.suffix.lower(), "")


def _cmp_prepare(path: Path, want: str, tmpd: Path) -> Path:
    """旧格式（.doc / .xls / .wps）先让 LibreOffice 转一份到临时目录，原文件不动。"""
    ext = path.suffix.lower()
    if ext in (".docx", ".xlsx", ".xlsm", ".csv", ".pdf"):
        return path
    so = ext_state()["office"]
    if not so:
        raise RuntimeError(f"{ext} 是老格式，得先另存成 {'.docx' if want == 'word' else '.xlsx'} 才能比"
                           "（装了 LibreOffice / WPS 的话会自动转）")
    target = "docx" if want == "word" else "xlsx"
    ok, msg = _run_tool([so, "--headless", "--norestore", "--convert-to", target,
                         "--outdir", str(tmpd), str(path)], timeout=900)
    cand = tmpd / (path.stem + "." + target)
    if not (ok and cand.exists()):
        raise RuntimeError(f"{path.name} 转不过来，先手动另存成 .{target} 再试（{msg.strip()[:80]}）")
    return cand


def _cmp_word_lines(path: Path, tmpd: Path) -> list[str]:
    """Word → 一行一个自然段；表格的每个单元格行也算一行（用 | 隔开各格）。"""
    src = _cmp_prepare(path, "word", tmpd)
    with zipfile.ZipFile(src) as z:
        if "word/document.xml" not in z.namelist():
            raise RuntimeError(f"{path.name} 不是有效的 .docx")
        xml = z.read("word/document.xml").decode("utf-8", "ignore")
    _head, chunks, _tail = _docx_pieces(xml)
    lines: list[str] = []
    for ch in chunks:
        if "<w:tbl" in ch:
            for tbl in re.findall(r"<w:tbl\b.*?</w:tbl>", ch, re.S):
                for tr in re.findall(r"<w:tr\b.*?</w:tr>", tbl, re.S):
                    cells = [_chunk_text(tc) for tc in
                             re.findall(r"<w:tc\b.*?</w:tc>", tr, re.S)]
                    if any(cells):
                        lines.append(" | ".join(cells))
            continue
        txt = _chunk_text(ch)
        if txt:
            lines.append(" ".join(txt.split()))
    return lines


def _col_index(letters: str) -> int:
    """列字母转 1-based 列号。

    只吃字母，碰到数字/符号就停。入参有两种：纯字母（'A'、'AB'），
    也有整格坐标（'A1'、'B2'）。以前没做这个过滤，'A1' 里的 '1'
    被算成 ord('1')-64 = -15，于是 A1 变成 1*26-15 = 11、B1 变成 37，
    读出来的列全部错位。
    """
    n = 0
    for ch in letters.upper():
        if "A" <= ch <= "Z":
            n = n * 26 + (ord(ch) - 64)
        else:
            break
    return n


def _cmp_cell_key(item) -> tuple:
    sheet, coord = item
    m = re.fullmatch(r"([A-Za-z]+)(\d+)", coord or "")
    if not m:
        return (sheet, 0, 0, coord)
    return (sheet, int(m.group(2)), _col_index(m.group(1)), coord)


def _cmp_excel_cells(path: Path, tmpd: Path) -> dict:
    """Excel → {(工作表, 单元格): 文本}，空的格子不算。"""
    src = _cmp_prepare(path, "excel", tmpd)
    cells: dict = {}
    if src.suffix.lower() == ".csv":
        rows = read_table_auto(src)
        for ri, row in enumerate(rows, start=1):
            for ci, val in enumerate(row):
                txt = str(val).strip()
                if txt:
                    cells[("CSV", f"{_col_letters(ci + 1)}{ri}")] = txt
        return cells
    import openpyxl
    wb = openpyxl.load_workbook(str(src), data_only=True)
    for ws in wb.worksheets:
        for row in ws.iter_rows():
            for c in row:
                v = c.value
                if v is None:
                    continue
                txt = str(v).strip()
                if txt and txt.lower() != "none":
                    cells[(ws.title, c.coordinate)] = txt
    try:
        wb.close()
    except Exception:
        pass
    return cells


def _col_letters(n: int) -> str:
    s = ""
    while n > 0:
        n, r = divmod(n - 1, 26)
        s = chr(65 + r) + s
    return s or "A"


# ---------------------------------------------------------------------------
# 标注版结果文件：不是"列一张差异清单"，而是把差异直接画回原表/原文档里
# 红＝改后缺了（原稿有），绿＝改后多了，蓝＝整处不同（显示原稿那个值）
# ---------------------------------------------------------------------------
_MK_RED, _MK_GREEN, _MK_BLUE, _MK_GREY = "C0392B", "1E7B34", "1F5FAF", "808080"
_MK_BG = {"missing": "FDE8E6", "extra": "E8F5EA", "diff": "E8F0FE",
          "char": "FFF9E6", "space": "F2F2F2"}
_MK_SPACE = "空格"


def _mk_has_rich() -> bool:
    try:
        from openpyxl.cell.rich_text import CellRichText  # noqa: F401
        return True
    except Exception:
        return False


def _mk_blocks(left: str, right: str) -> list[tuple[str, str]]:
    """按字符比，产出 [(种类, 文本)]。

    种类：keep 相同 / missing 原稿有改后没有（红）/ extra 改后有原稿没有（绿）
    空格单独拎出来，因为肉眼看不见，要写成"空格"两个字。
    """
    sm = difflib.SequenceMatcher(None, left, right, autojunk=False)
    out: list[tuple[str, str]] = []
    for tag, i1, i2, j1, j2 in sm.get_opcodes():
        if tag == "equal":
            out.append(("keep", right[j1:j2]))
        elif tag == "insert":
            out.append(("extra", right[j1:j2]))
        elif tag == "delete":
            out.append(("missing", left[i1:i2]))
        else:
            out.append(("missing", left[i1:i2]))
            out.append(("extra", right[j1:j2]))
    # 合并相邻同类，少几段富文本
    merged: list[tuple[str, str]] = []
    for kind, text in out:
        if not text:
            continue
        if merged and merged[-1][0] == kind:
            merged[-1] = (kind, merged[-1][1] + text)
        else:
            merged.append((kind, text))
    return merged


def _mk_runs(left: str, right: str) -> tuple[list[tuple[str, str]], bool]:
    """把 blocks 再拆一遍空格，空格变成"空格"字样。返回 (runs, 是否真不同)。"""
    runs: list[tuple[str, str]] = []
    changed = False
    for kind, text in _mk_blocks(left, right):
        if kind == "keep":
            runs.append(("keep", text))      # 相同的空格照原样，别全换成"空格"两个字
            continue
        changed = True
        buf = ""
        for ch in text:
            if ch in (" ", "\u3000", "\t"):
                if buf:
                    runs.append((kind, buf))
                    buf = ""
                runs.append((kind + "_space", _MK_SPACE if ch != "\t" else "制表符"))
            else:
                buf += ch
        if buf:
            runs.append((kind, buf))
    return runs, changed


def _mk_rich(runs: list[tuple[str, str]]):
    """runs → CellRichText（openpyxl 太老就退回纯文本，颜色靠底色兜住）。"""
    if not _mk_has_rich():
        return "".join(t for k, t in runs if k in ("keep", "extra", "missing"))
    from openpyxl.cell.rich_text import CellRichText, TextBlock
    from openpyxl.cell.text import InlineFont
    color = {"missing": _MK_RED, "extra": _MK_GREEN, "diff": _MK_BLUE,
             "missing_space": _MK_GREY, "extra_space": _MK_GREY, "keep": None}
    parts = []
    for kind, text in runs:
        c = color.get(kind)
        font = InlineFont(color="FF" + c) if c else InlineFont()
        parts.append(TextBlock(font, text))
    return CellRichText(parts)


def _mk_cell(left, right) -> tuple[object, str]:
    """一个格子的标注结果：(写进格子的东西, 种类)。种类为空表示一样。"""
    ls = "" if left is None else str(left)
    rs = "" if right is None else str(right)
    if ls == rs:
        return rs, ""
    if not ls:
        return _mk_rich([("extra", rs)]), "extra"
    if not rs:
        return _mk_rich([("missing", ls)]), "missing"
    runs, _ch = _mk_runs(ls, rs)
    # 两段文字差得太多：不是"改了几个字"，是整处换了，直接把原稿那个值亮出来
    try:
        ratio = difflib.SequenceMatcher(None, ls, rs, autojunk=False).ratio()
    except Exception:
        ratio = 0.0
    if ratio < 0.45:
        return _mk_rich([("diff", ls)]), "diff"
    # 以改后的文本为底，缺的补红、多的标绿
    return _mk_rich(runs), "x"


# ------------------------- Word 标注：写成 Word 自己的"修订" -------------------------
_MK_AUTHOR = "ZACRE"


# Word 标注直接改 document.xml，不依赖 python-docx / lxml。
# 以前这里用 python-docx，而 exe 的 pylibs 里根本没带它（也没带它依赖的 lxml），
# 结果 Windows 上 import 就失败，标注版静默降级成差异清单。
# docx 本身就是个 zip + XML，用标准库读写就够，还省得三个平台各带一份 C 扩展。
def _wqn(tag: str) -> str:
    """'w:p' / 'w:r' -> '{命名空间}p'"""
    return "{%s}%s" % (W_NS, tag.split(":", 1)[1])


def _et(qn: str):
    import xml.etree.ElementTree as ET
    return ET.Element(_wqn(qn))


def _et_addprev(parent, anchor, new) -> None:
    """相当于 lxml 的 addprevious：插到 anchor 前面。"""
    if parent is None or anchor is None:
        return
    kids = list(parent)
    try:
        idx = kids.index(anchor)
    except ValueError:
        parent.append(new)
        return
    parent.insert(idx, new)


def _docx_load(path: Path):
    """读 docx：返回 (各部件字节, document.xml 的根元素, 原始 XML 文本)。"""
    import xml.etree.ElementTree as ET
    with zipfile.ZipFile(path) as z:
        parts = {i.filename: z.read(i.filename) for i in z.infolist()}
    if "word/document.xml" not in parts:
        raise RuntimeError(f"{path.name} 里没有 word/document.xml，不是正常的 docx")
    raw = parts["word/document.xml"].decode("utf-8", "replace")
    for prefix, uri in _NS_DECL_RE.findall(raw):
        if prefix == "xml":
            continue
        try:
            ET.register_namespace(prefix, uri)
        except Exception:
            pass
    return parts, ET.fromstring(raw), raw


def _docx_save(out: Path, parts: dict, root, raw_orig: str) -> None:
    """把改过的 document.xml 写回 zip，其余部件原样保留。"""
    import xml.etree.ElementTree as ET
    body = ET.tostring(root, encoding="unicode")
    # ET 只会输出"元素真正用到"的命名空间声明。原文档头上声明的 mc / w14 / wp14
    # 这些通常只出现在 mc:Ignorable 里，不补回去 Word 会认为文档损坏打不开。
    m = re.match(r"<([A-Za-z0-9_:.\-]+)([^>]*)>", body)
    if m:
        head, attrs = m.group(0), m.group(2)
        have = {p for p, _u in _NS_DECL_RE.findall(attrs)}
        add = ""
        for prefix, uri in _NS_DECL_RE.findall(raw_orig):
            if prefix != "xml" and prefix not in have:
                add += f' xmlns:{prefix}="{uri}"'
        if add:
            tag = m.group(1)
            body = body.replace(head, f"<{tag}{attrs}{add}>", 1)
    parts["word/document.xml"] = (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\r\n' + body
    ).encode("utf-8")
    out.parent.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as z:
        for name, data in parts.items():
            z.writestr(name, data)


def _w_rpr(p_el):
    """拿段落第一个 run 的字符格式，新写的 run 照着抄，别把字体字号丢掉。"""
    import copy
    r = p_el.find(_wqn("w:r"))
    if r is not None:
        rpr = r.find(_wqn("w:rPr"))
        if rpr is not None:
            return copy.deepcopy(rpr)
    return None


def _w_run(text: str, rpr=None, color: str | None = None,
           strike: bool = False, deleted: bool = False, underline: bool = False):
    import copy
    r = _et("w:r")
    rp = copy.deepcopy(rpr) if rpr is not None else _et("w:rPr")
    if color:
        for old in rp.findall(_wqn("w:color")):
            rp.remove(old)
        c = _et("w:color")
        c.set(_wqn("w:val"), color)
        rp.append(c)
        # Word 的「修订按作者着色」会盖掉 run 自己的字色，光设颜色可能看不见。
        # 加一层淡底纹：不管查看器怎么配修订色，绿底=改后有、红底=原稿有。
        for old in rp.findall(_wqn("w:shd")):
            rp.remove(old)
        shd = _et("w:shd")
        shd.set(_wqn("w:val"), "clear")
        shd.set(_wqn("w:color"), "auto")
        # 底色要够重：淡淡一层在 Word 的红色删除线下面根本看不出来
        shd.set(_wqn("w:fill"), "C8E6C9" if color == _MK_GREEN else
                ("FFCDD2" if color == _MK_RED else "FFFFFF"))
        rp.append(shd)
    if strike and rp.find(_wqn("w:strike")) is None:
        rp.append(_et("w:strike"))
    if underline and rp.find(_wqn("w:u")) is None:
        _u = _et("w:u")
        _u.set(_wqn("w:val"), "single")
        rp.append(_u)
    if len(rp):
        r.append(rp)
    t = _et("w:delText" if deleted else "w:t")
    t.set("{http://www.w3.org/XML/1998/namespace}space", "preserve")
    t.text = text
    r.append(t)
    return r


class _RevId:
    def __init__(self):
        self.n = 1000

    def next(self) -> str:
        self.n += 1
        return str(self.n)


# Word 的修订标记在「显示标记」下会被它自己的修订配色（通常按作者=红）盖掉，
# 红绿区分根本看不出来，还多出一堆「XX 删除:」的批注框。既然要的是"一眼看出
# 哪多哪少"，就不用修订，直接把字染成红/绿——颜色写进 run，任何查看器都认。
_MK_REVISION = False


def _w_rev(tag: str, child, rid: str, date: str):
    if not _MK_REVISION:
        # delText 只有在 w:del 里才显示，脱掉修订就得换回普通文本节点
        for _dt in list(child.iter(_wqn("w:delText"))):
            _dt.tag = _wqn("w:t")
        return child
    el = _et(tag)
    el.set(_wqn("w:id"), rid)
    el.set(_wqn("w:author"), _MK_AUTHOR)
    el.set(_wqn("w:date"), date)
    el.append(child)
    return el


def _w_clear(p_el) -> None:
    for tag in ("w:r", "w:ins", "w:del", "w:hyperlink"):
        for e in list(p_el.findall(_wqn(tag))):
            p_el.remove(e)


def _w_para_mark(p_el, kind: str, rid: str, date: str) -> None:
    """段落标记本身也标修订，不然"整段删/增"在 Word 里显示不全。"""
    if not _MK_REVISION:
        return
    ppr = p_el.find(_wqn("w:pPr"))
    if ppr is None:
        ppr = _et("w:pPr")
        p_el.insert(0, ppr)
    rpr = ppr.find(_wqn("w:rPr"))
    if rpr is None:
        rpr = _et("w:rPr")
        ppr.append(rpr)
    if rpr.find(_wqn("w:" + kind)) is not None:
        return
    el = _et("w:" + kind)
    el.set(_wqn("w:id"), rid)
    el.set(_wqn("w:author"), _MK_AUTHOR)
    el.set(_wqn("w:date"), date)
    rpr.insert(0, el)


def _w_mark_para(p_el, left: str, right: str, ids: _RevId, date: str) -> None:
    """一个段落：相同的留着，原稿有改后没有的标删除，改后新增的标插入。"""
    base = _w_rpr(p_el)
    _w_clear(p_el)
    sm = difflib.SequenceMatcher(None, left, right, autojunk=False)
    # 两段话基本没共同处：说明是整段换掉了，逐字标反而看不清
    if left and right and sm.ratio() < 0.5:
        p_el.append(_w_rev("w:del",
                           _w_run(left, base, color=_MK_RED, strike=True, deleted=True),
                           ids.next(), date))
        p_el.append(_w_rev("w:ins", _w_run(right, base, color=_MK_GREEN, underline=True), ids.next(), date))
        return
    for tag, i1, i2, j1, j2 in sm.get_opcodes():
        if tag == "equal":
            seg = right[j1:j2]
            if seg:
                p_el.append(_w_run(seg, base))
        elif tag == "insert":
            seg = right[j1:j2]
            if seg:
                p_el.append(_w_rev("w:ins",
                                   _w_run(seg, base, color=_MK_GREEN, underline=True), ids.next(), date))
        elif tag == "delete":
            seg = left[i1:i2]
            if seg:
                p_el.append(_w_rev("w:del",
                                   _w_run(seg, base, color=_MK_RED, strike=True, deleted=True),
                                   ids.next(), date))
        else:
            seg_l, seg_r = left[i1:i2], right[j1:j2]
            if seg_l:
                p_el.append(_w_rev("w:del",
                                   _w_run(seg_l, base, color=_MK_RED, strike=True, deleted=True),
                                   ids.next(), date))
            if seg_r:
                p_el.append(_w_rev("w:ins",
                                   _w_run(seg_r, base, color=_MK_GREEN), ids.next(), date))


def _w_all_paras(body) -> list:
    """正文段落 + 表格里的段落，按文档顺序。"""
    return list(body.iter(_wqn("w:p")))


def _w_para_text(p_el) -> str:
    return "".join(t.text or "" for t in p_el.iter(_wqn("w:t")))


def _mark_word(a: Path, b: Path, out: Path, tmpd: Path) -> dict:
    """Word 标注版：以改后那份为底，用 Word 自己的修订标记写差异。

    修订的好处是审阅者能在 Word 里直接"接受/拒绝"，比一张图或一堆红字更正规。
    全程标准库：docx 就是 zip + document.xml，不用 python-docx。
    """
    from datetime import datetime, timezone
    date = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    ids = _RevId()

    src_b = _cmp_prepare(b, "word", tmpd)
    parts, root, raw = _docx_load(src_b)
    body = root.find(_wqn("w:body"))
    if body is None:
        raise RuntimeError(f"{src_b.name} 结构异常：找不到 w:body")

    # 左边按同一把尺子抽（老 .doc 先转），不然表格段落数和右边对不上
    _pa, root_a, _raw_a = _docx_load(_cmp_prepare(a, "word", tmpd))
    body_a = root_a.find(_wqn("w:body"))
    la = [_w_para_text(x) for x in _w_all_paras(body_a if body_a is not None else root_a)]
    rp = _w_all_paras(body)
    lb = [_w_para_text(p) for p in rp]

    sm = difflib.SequenceMatcher(None, la, lb, autojunk=False)
    stat = {"chg": 0, "add": 0, "del": 0, "moved": 0, "cells": 0, "sheets": 1}

    # 同一段文字两边都有、只是排到了别的位置，不该算"删掉+新增"。
    # 按"每种文本左右各出现几次"发配额，删除和插入各抵一次；
    # 只有多出来的那几份才真的标红/标绿。
    def _nz(t: str) -> str:
        return "".join(t.split())

    def _is_moved(t: str, side: str = "both") -> bool:
        """这段文字在对面也有、只是位置不同 → 不算增删。

        删除侧和插入侧各用一份配额：两边都要能各自抵掉一次，
        共用一个计数会被先跑到的一侧吃光，另一侧就抵不上了。
        """
        k = _nz(t)
        if not k:
            return False
        hit = False
        if side in ("both", "del") and quota_del.get(k, 0) > 0:
            quota_del[k] -= 1
            hit = True
        if side in ("both", "ins") and quota_ins.get(k, 0) > 0:
            quota_ins[k] -= 1
            hit = True
        if hit:
            stat["moved"] += 1
        return hit

    _ca: dict = {}
    _cb: dict = {}
    for _x in la:
        _k = _nz(_x)
        if _k:
            _ca[_k] = _ca.get(_k, 0) + 1
    for _x in lb:
        _k = _nz(_x)
        if _k:
            _cb[_k] = _cb.get(_k, 0) + 1
    quota = {k: min(_ca[k], _cb[k]) for k in _ca if k in _cb}
    quota_del = dict(quota)
    quota_ins = dict(quota)

    # 从后往前改，插入段落不影响前面
    for tag, i1, i2, j1, j2 in reversed(sm.get_opcodes()):
        if tag == "equal":
            continue
        if tag == "insert":                 # 改后新加的段落
            for k in range(j1, j2):
                if _is_moved(lb[k], "ins"):  # 只是挪了位置，不算新增
                    continue
                p_el = rp[k]
                rpr = _w_rpr(p_el)
                for r in list(p_el.findall(_wqn("w:r"))):
                    p_el.remove(r)
                text = lb[k]
                if text:
                    p_el.append(_w_rev("w:ins", _w_run(text, rpr, color=_MK_GREEN, underline=True),
                                       ids.next(), date))
                _w_para_mark(p_el, "ins", ids.next(), date)
                stat["add"] += 1
            continue
        if tag == "delete":                 # 原稿有、改后删掉的段落：补回来并标删除
            anchor = rp[j1] if j1 < len(rp) else None
            for k in range(i1, i2):
                text = la[k]
                if _is_moved(text, "del"):   # 只是挪了位置，不算删除
                    continue
                newp = _et("w:p")
                if text:
                    newp.append(_w_rev("w:del",
                                       _w_run(text, None, color=_MK_RED, strike=True,
                                              deleted=True), ids.next(), date))
                _w_para_mark(newp, "del", ids.next(), date)
                if anchor is not None:
                    _et_addprev(body, anchor, newp)
                else:
                    body.append(newp)
                stat["del"] += 1
            continue
        # replace：成对段落逐字标
        rp_j = list(range(j1, j2))
        la_i = list(range(i1, i2))
        # 先把"只是挪了地方"的段挑出来（走全局配额，和 insert/delete 共用），
        # 剩下来的才按位置配对逐字标——不然左第 3 段会硬配右第 3 段，
        # 两边一换位就整段刷红。
        la_i = [ii for ii in la_i if not _is_moved(la[ii], "del")]
        rp_j = [jj for jj in rp_j if not _is_moved(lb[jj], "ins")]
        if not rp_j and not la_i:
            continue
        pair = min(len(rp_j), len(la_i))
        for k in range(pair):
            _w_mark_para(rp[rp_j[k]], la[la_i[k]], lb[rp_j[k]], ids, date)
            stat["chg"] += 1
        for k in range(pair, len(la_i)):     # 原稿多出来的段落
            anchor = rp[j1] if j1 < len(rp) else None
            text = la[la_i[k]]
            newp = _et("w:p")
            if text:
                newp.append(_w_rev("w:del",
                                   _w_run(text, None, color=_MK_RED, strike=True,
                                          deleted=True), ids.next(), date))
            _w_para_mark(newp, "del", ids.next(), date)
            if anchor is not None:
                _et_addprev(body, anchor, newp)
            else:
                body.append(newp)
            stat["del"] += 1
        for k in range(pair, len(rp_j)):     # 改后多出来的段落
            p_el = rp[rp_j[k]]
            rpr = _w_rpr(p_el)
            for r in list(p_el.findall(_wqn("w:r"))):
                p_el.remove(r)
            text = lb[rp_j[k]]
            if text:
                p_el.append(_w_rev("w:ins", _w_run(text, rpr, color=_MK_GREEN, underline=True),
                                   ids.next(), date))
            _w_para_mark(p_el, "ins", ids.next(), date)
            stat["add"] += 1

    _docx_save(out, parts, root, raw)
    return stat


# ---------------------- PDF 标注：在原页面上画彩色框 ----------------------
def _pdf_spans(path: Path) -> list[tuple[int, float, float, float, float, str]]:
    """每一小段文字连它落在页面上的位置一起取出来：(页, x, y, 宽, 高, 文字)。

    PDF 的坐标原点在左下，单位是点（1/72 英寸）。屏幕上想框住"那一行"，
    就得靠这个位置信息，光有文字是不够的。
    """
    from pypdf import PdfReader
    reader = PdfReader(str(path))
    out: list[tuple[int, float, float, float, float, str]] = []
    for pi, page in enumerate(reader.pages):
        found: list[tuple[float, float, float, float, str]] = []

        def visit(text, cm, tm, _fd, fs):
            if not text or not text.strip():
                return
            try:
                x = float(cm[0]) * float(tm[4]) + float(cm[2]) * float(tm[5]) + float(cm[4])
                y = float(cm[1]) * float(tm[4]) + float(cm[3]) * float(tm[5]) + float(cm[5])
            except Exception:
                x, y = float(tm[4]), float(tm[5])
            size = float(fs or 10) or 10.0
            # 中文一个字差不多一个字号宽，英文数字只有一半，混着算才不会框短
            wide = sum(size if ord(c) > 0x2E80 else size * 0.52 for c in text)
            wide = max(size * 0.5, wide)
            found.append((x, y, wide, size * 1.35, text))

        try:
            page.extract_text(visitor_text=visit)
        except Exception:
            pass
        for f in found:
            out.append((pi, *f))
    return out


def _pdf_lines_with_boxes(path: Path):
    """把碎文字按"同一水平线"聚成行，并算出这一行的外框。"""
    spans = _pdf_spans(path)
    rows: dict[tuple[int, int], list] = {}
    for pi, x, y, w, h, t in spans:
        key = (pi, round(y / 3.0))
        rows.setdefault(key, []).append((x, y, w, h, t))
    lines = []
    for (pi, _k), items in rows.items():
        items.sort(key=lambda z: z[0])
        text = "".join(z[4] for z in items)
        if not text.strip():
            continue
        x0 = min(z[0] for z in items)
        y0 = min(z[1] for z in items)
        x1 = max(z[0] + z[2] for z in items)
        y1 = max(z[1] + z[3] for z in items)
        lines.append({"page": pi, "x0": x0, "y0": y0, "x1": x1, "y1": y1, "text": text})
    lines.sort(key=lambda z: (z["page"], -z["y1"], z["x0"]))
    return lines


def _pdf_drop_furniture(lines: list[dict]) -> list[dict]:
    """去掉页眉页脚和页码。

    它们每页都出现，两份文件之间往往只差个页码或"修订版"几个字，
    留着的话 10 页文档能报出 10 条假差异，把真改动埋掉。
    """
    from collections import Counter
    bypage: dict[int, list[dict]] = {}
    for z in lines:
        bypage.setdefault(z["page"], []).append(z)
    for lst in bypage.values():
        lst.sort(key=lambda z: -z["y1"])          # 从上往下
    n = len(bypage)
    if n < 3:
        return lines

    def norm(t: str) -> str:
        return re.sub(r"\d+", "#", t.strip())

    head, tail = Counter(), Counter()
    for lst in bypage.values():
        if lst:
            head[norm(lst[0]["text"])] += 1
            tail[norm(lst[-1]["text"])] += 1
    drop: set[int] = set()
    th = max(2, int(n * 0.6))
    for lst in bypage.values():
        if len(lst) < 3:
            continue
        if head[norm(lst[0]["text"])] >= th:
            drop.add(id(lst[0]))
        if tail[norm(lst[-1]["text"])] >= th:
            drop.add(id(lst[-1]))
    return [z for z in lines if id(z) not in drop]


def _img_hw(data: bytes) -> tuple[int, int]:
    """图片宽高，只读文件头，不把整张图解出来。

    包里没装图像库，也不能假设用户机器上有，所以 PNG/JPEG 自己解析。
    认不出来的（TIFF 之类）返回 0，交给 Tesseract 报尺寸。
    """
    if data[:8] == b"\x89PNG\r\n\x1a\n" and len(data) > 24:
        return int.from_bytes(data[16:20], "big"), int.from_bytes(data[20:24], "big")
    if data[:2] == b"\xff\xd8":                      # JPEG：一路跳过段，找 SOFn
        i, n = 2, len(data)
        while i < n - 9:
            if data[i] != 0xFF:
                i += 1
                continue
            m = data[i + 1]
            if m in (0xC0, 0xC1, 0xC2, 0xC3, 0xC5, 0xC6, 0xC7,
                     0xC9, 0xCA, 0xCB, 0xCD, 0xCE, 0xCF):
                return (int.from_bytes(data[i + 7:i + 9], "big"),
                        int.from_bytes(data[i + 5:i + 7], "big"))
            if m in (0xD8, 0xD9) or 0xD0 <= m <= 0xD7:
                i += 2
                continue
            seg = int.from_bytes(data[i + 2:i + 4], "big")
            if seg <= 0:
                break
            i += 2 + seg
    return 0, 0


def _tsv_lines(tsv: Path) -> tuple[int, int, list[tuple[int, int, int, int, str]]]:
    """把 Tesseract 的 tsv 收成"一行一条"：(左, 上, 右, 下, 文字)，单位是图片像素。

    它自己已经把词分好行（block/par/line 三级编号），不用我再按 y 坐标猜，
    猜的时候粘连的两行会被合成一行。
    """
    import csv
    iw = ih = 0
    byline: dict[tuple[str, str, str], list] = {}
    try:
        with open(tsv, newline="", encoding="utf-8") as fh:
            for r in csv.DictReader(fh, delimiter="\t"):
                lv = r.get("level")
                if lv == "1":
                    iw = int(r.get("width") or 0)
                    ih = int(r.get("height") or 0)
                elif lv == "5" and (r.get("text") or "").strip():
                    byline.setdefault((r["block_num"], r["par_num"], r["line_num"]),
                                      []).append(r)
    except (OSError, ValueError):
        return 0, 0, []
    out: list[tuple[int, int, int, int, str]] = []
    for ws in byline.values():
        try:
            top = min(int(w["top"]) for w in ws)
            bot = max(int(w["top"]) + int(w["height"]) for w in ws)
            lft = min(int(w["left"]) for w in ws)
            rgt = max(int(w["left"]) + int(w["width"]) for w in ws)
        except (TypeError, ValueError):
            continue
        # 中文之间不能有空格，英文单词之间必须有：只有两侧都是洋文才补空格
        txt = ""
        for w in ws:
            s = w.get("text") or ""
            if (txt and txt[-1].isascii() and txt[-1].isalnum()
                    and s[:1].isascii() and s[:1].isalnum()):
                txt += " "
            txt += s
        if txt.strip():
            out.append((lft, top, rgt, bot, txt))
    out.sort(key=lambda z: (z[1], z[0]))
    return iw, ih, out


def _pdf_page_images(path: Path, sub: Path, tag: str) -> list[dict]:
    """把每页最大的那张内嵌图导出成文件。

    扫描件就是一页一张整页图，页面上另贴的图标不是正文，认它只会多出几行假字。
    """
    from pypdf import PdfReader
    reader = PdfReader(str(path))
    out: list[dict] = []
    for pi, page in enumerate(reader.pages):
        try:
            pw = float(page.mediabox.width)
            ph = float(page.mediabox.height)
        except Exception:
            continue
        try:
            imgs = list(page.images)
        except Exception:
            imgs = []
        if not imgs:
            continue
        best = max(imgs, key=lambda im: len(getattr(im, "data", b"") or b""))
        blob = getattr(best, "data", b"") or b""
        if not blob:
            continue
        ext = os.path.splitext(getattr(best, "name", "") or "")[1].lower()
        if ext not in (".jpg", ".jpeg", ".png", ".bmp", ".tif", ".tiff"):
            ext = ".png"
        stem = f"ocr_{re.sub(r'[^0-9A-Za-z]', '', tag) or 'pdf'}_{pi + 1:03d}"
        f = sub / (stem + ext)
        try:
            f.write_bytes(blob)
        except OSError:
            continue
        out.append({"page": pi, "file": f, "pw": pw, "ph": ph})
    return out


def _read_win_box(boxf: Path) -> dict:
    """读 Windows 那边另存的坐标文件：文件名 -> {scale, w, h, words}。"""
    res: dict = {}
    cur = None
    name = None
    try:
        txt = boxf.read_text(encoding="utf-8", errors="replace")
    except OSError:
        return {}
    for ln in txt.splitlines():
        if ln.startswith("=====") and ln.rstrip().endswith("====="):
            name = ln.strip("= ").strip()
            cur = None
            continue
        if not ln.strip():
            continue
        if ln.startswith("S|"):
            f = ln.split("|")
            try:
                res[name] = {"scale": float(f[1]) or 1.0, "w": int(f[2]), "h": int(f[3]),
                             "words": []}
                cur = res[name]
            except (IndexError, ValueError):
                cur = None
            continue
        if cur is None:
            continue
        p = ln.split("|")
        if len(p) < 5:
            continue
        try:
            cur["words"].append((float(p[0]), float(p[1]), float(p[2]), float(p[3]),
                                 "|".join(p[4:])))
        except ValueError:
            continue
    return res


def _cluster_words(words: list) -> list[list]:
    """系统识别只给每个词的位置，没分好行，这里按"竖直方向挨得上"归行。"""
    ws = sorted(words, key=lambda z: z[1] + z[3] / 2)
    lines: list[list] = []
    for w in ws:
        cy = w[1] + w[3] / 2
        tol = max(2.0, w[3] * 0.45)
        hit = None
        for ln in lines:
            top = min(x[1] for x in ln)
            bot = max(x[1] + x[3] for x in ln)
            if top - tol <= cy <= bot + tol:
                hit = ln
                break
        if hit is None:
            lines.append([w])
        else:
            hit.append(w)
    return lines


def _join_words(items: list) -> str:
    """中文之间不留空格，洋文单词之间留——两边都是洋文才补。"""
    txt = ""
    for it in items:
        s = it[4]
        if (txt and txt[-1].isascii() and txt[-1].isalnum()
                and s[:1].isascii() and s[:1].isalnum()):
            txt += " "
        txt += s
    return txt


def _pdf_ocr_lines(path: Path, tmpd: Path, tag: str = "") -> list[dict]:
    """扫描件 PDF：认字认出行和框，回填成和文字层一样的结构。

    能用的引擎两种：Windows 自带的（Win10/11 都有，不用装）、包内自带的 Tesseract。
    """
    sub = tmpd / (f"pages_{re.sub(r'[^0-9A-Za-z]', '', tag) or 'pdf'}")
    try:
        sub.mkdir(parents=True, exist_ok=True)
    except OSError:
        pass
    pages = _pdf_page_images(path, sub, tag)
    if not pages:
        return []
    total = len(pages)

    # ---- 一路：Windows 自带的识别 ----
    if IS_WIN and win_ocr_ready():
        print(f"   {tag or 'PDF'}：{total} 页，用系统自带识别认字…")
        outfile = sub / "_ocr.txt"
        try:
            win_ocr_folder(sub, outfile)
        except Exception:
            return []
        boxes = _read_win_box(Path(str(outfile) + ".box"))
        res: list[dict] = []
        for ent in pages:
            meta = boxes.get(ent["file"].name)
            if not meta or not meta["words"]:
                continue
            ow = meta["w"] or 0
            oh = meta["h"] or 0
            if ow <= 0 or oh <= 0:
                continue
            sc = meta["scale"] or 1.0
            sx = ent["pw"] / ow
            sy = ent["ph"] / oh
            for ln in _cluster_words(meta["words"]):
                ln.sort(key=lambda z: z[0])
                x0 = min(w[0] for w in ln) / sc * sx
                x1 = max(w[0] + w[2] for w in ln) / sc * sx
                y0 = min(w[1] for w in ln) / sc * sy
                y1 = max(w[1] + w[3] for w in ln) / sc * sy
                txt = _join_words(ln)
                if txt.strip():
                    # 系统给的是"从上往下"的坐标，PDF 是"从下往上"，翻一下
                    res.append({"page": ent["page"], "x0": x0, "x1": x1,
                                "y0": ent["ph"] - y1, "y1": ent["ph"] - y0,
                                "text": txt})
        return res

    # ---- 另一路：包里的 Tesseract ----
    import subprocess
    exe = _tess_exe()
    if not exe:
        raise RuntimeError(
            "这份 PDF 是扫描件，里面没有文字层（或者字体没嵌进去）。"
            "要定位差异得先认字，而这台机器上没有可用的文字识别引擎。"
            + ("Windows 10/11 自带的识别组件好像被精简掉了。"
               if IS_WIN else "这个系统的包里没带识别引擎。"))
    lang = _tess_lang(exe)
    ddir = _tess_data_dir()
    out: list[dict] = []
    for ent in pages:
        base = ent["file"].with_suffix("")
        iw, ih = _img_hw(ent["file"].read_bytes())
        if total > 1:
            print(f"   {tag or 'PDF'}：第 {ent['page'] + 1}/{total} 页认字中…")
        argv = [exe, str(ent["file"]), str(base), "-l", lang, "--psm", "6", "tsv"]
        if ddir:
            argv += ["--tessdata-dir", ddir]
        try:
            subprocess.run(argv, capture_output=True, timeout=600)
        except (OSError, subprocess.SubprocessError):
            continue
        tw, th, rows = _tsv_lines(Path(str(base) + ".tsv"))
        iw = iw or tw
        ih = ih or th
        if not rows or iw <= 0 or ih <= 0:
            continue
        sx, sy = ent["pw"] / iw, ent["ph"] / ih
        for lft, top, rgt, bot, txt in rows:
            out.append({"page": ent["page"],
                        "x0": lft * sx, "x1": rgt * sx,
                        "y0": ent["ph"] - bot * sy, "y1": ent["ph"] - top * sy,
                        "text": txt})
    return out


def _mark_text(a: Path, b: Path, out: Path) -> dict:
    """文本标注版：以改后那份为底，缺的字用〔-…-〕括起来，多的用〔+…+〕。

    纯文本没有颜色，只能用符号。汉字里这两种括号不常见，不会和正文撞。
    """
    la, _ea = _cmp_text_lines(a)
    lb, _eb = _cmp_text_lines(b)
    sm = difflib.SequenceMatcher(None, [t for _, t in la], [t for _, t in lb], autojunk=False)
    stat = {"chg": 0, "add": 0, "del": 0, "cells": 0, "sheets": 1}
    lines: list[str] = []

    def _inline(left: str, right: str) -> str:
        parts = []
        for kind, text in _mk_blocks(left, right):
            if not text:
                continue
            if kind == "missing":
                parts.append("〔-" + text + "-〕")
            elif kind == "extra":
                parts.append("〔+" + text + "+〕")
            else:
                parts.append(text)
        return "".join(parts)

    for tag, i1, i2, j1, j2 in sm.get_opcodes():
        if tag == "equal":
            for j in range(j1, j2):
                lines.append(lb[j][1])
        elif tag == "insert":
            for j in range(j1, j2):
                lines.append("〔+新增+〕" + lb[j][1])
                stat["add"] += 1
        elif tag == "delete":
            for i in range(i1, i2):
                lines.append("〔-原稿有，改后删了-〕" + la[i][1])
                stat["del"] += 1
        else:
            pair = min(i2 - i1, j2 - j1)
            for k in range(pair):
                lines.append(_inline(la[i1 + k][1], lb[j1 + k][1]))
                stat["chg"] += 1
            for i in range(i1 + pair, i2):
                lines.append("〔-原稿有，改后删了-〕" + la[i][1])
                stat["del"] += 1
            for j in range(j1 + pair, j2):
                lines.append("〔+新增+〕" + lb[j][1])
                stat["add"] += 1

    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text("\n".join(lines) + "\n", encoding="utf-8-sig")
    return stat


def _mark_pdf(a: Path, b: Path, out: Path, tmpd: Path) -> dict:
    """PDF 标注版：以改后那份为底，在原页面上把差异行框出来。

    有文字层的 PDF 能直接框（位置从文字矩阵算出来）；扫描件没有文字，框不了，
    这一点会在结果里说清楚，不假装标出来了。
    """
    from pypdf import PdfWriter
    from pypdf.annotations import Rectangle, FreeText
    from pypdf.generic import (ArrayObject, DictionaryObject, FloatObject,
                              NameObject, NumberObject, RectangleObject,
                              TextStringObject)

    raw_a = _pdf_lines_with_boxes(a)
    raw_b = _pdf_lines_with_boxes(b)

    def _no_text(lines) -> bool:
        return (not lines) or _cmp_pdf_garbled([(z["page"], 0, z["text"]) for z in lines])

    # 扫描件没有文字层，就得先认字。认出来的行带着"这一行在页面哪儿"，
    # 后面画框那段完全不用改——它只认坐标，不关心坐标是从文字矩阵算的还是认字来的。
    used_ocr = False
    if _no_text(raw_a):
        la = _pdf_ocr_lines(a, tmpd, "原稿")
        used_ocr = True
    else:
        la = raw_a
    if _no_text(raw_b):
        lb = _pdf_ocr_lines(b, tmpd, "改后")
        used_ocr = True
    else:
        lb = raw_b
    la = _pdf_drop_furniture(la)
    lb = _pdf_drop_furniture(lb)

    stat = {"chg": 0, "add": 0, "del": 0, "cells": 0, "sheets": 1,
            "ocr": 1 if used_ocr else 0, "near": 0}
    if not lb:
        if used_ocr:
            raise RuntimeError("两份都是扫描件，但这台机器认不出里面的字，"
                               "没法知道改动落在哪一行。")
        raise RuntimeError("这份 PDF 抽不出文字（扫描件或字体没嵌入），没法定位差异。"
                           "先做 OCR 加一层文字再来比。")

    sm = difflib.SequenceMatcher(None, [z["text"] for z in la],
                                 [z["text"] for z in lb], autojunk=False)
    marks: list[tuple[int, float, float, float, float, str, str]] = []
    # 同一行文字两边都有、只是挪了位置：不算增删。跟 Word 标注一个道理——
    # 只按顺序配对的话，一段换位就会让整篇都判成"不同"，满页蓝框谁也看不懂。
    def _nz(t) -> str:
        return "".join(str(t).split())

    _ca: dict = {}
    _cb: dict = {}
    for z in la:
        k = _nz(z["text"])
        if k:
            _ca[k] = _ca.get(k, 0) + 1
    for z in lb:
        k = _nz(z["text"])
        if k:
            _cb[k] = _cb.get(k, 0) + 1
    quota_del = {k: min(_ca[k], _cb[k]) for k in _ca if k in _cb}
    quota_ins = dict(quota_del)

    def _moved(t, side: str) -> bool:
        k = _nz(t)
        if not k:
            return False
        q = quota_del if side == "del" else quota_ins
        if q.get(k, 0) > 0:
            q[k] -= 1
            return True
        return False

    for tag, i1, i2, j1, j2 in sm.get_opcodes():
        if tag == "equal":
            continue
        if tag == "insert":
            for j in range(j1, j2):
                z = lb[j]
                if _moved(z["text"], "ins"):
                    continue
                marks.append((z["page"], z["x0"], z["y0"], z["x1"], z["y1"], "extra", z["text"]))
                stat["add"] += 1
            continue
        if tag == "delete":
            # 改后没有这一行：框在它应该在的位置（上一行下方），红框，写明原文
            anchor = lb[j1 - 1] if j1 > 0 else (lb[0] if lb else None)
            for i in range(i1, i2):
                z = la[i]
                if _moved(z["text"], "del"):
                    continue
                page = anchor["page"] if anchor else z["page"]
                y = (anchor["y0"] - 18) if anchor else z["y0"]
                marks.append((page, z["x0"], y, z["x1"], y + 14, "missing", z["text"]))
                stat["del"] += 1
            continue
        il = [i for i in range(i1, i2) if not _moved(la[i]["text"], "del")]
        jl = [j for j in range(j1, j2) if not _moved(lb[j]["text"], "ins")]
        pair = min(len(il), len(jl))
        for k in range(pair):
            z = lb[jl[k]]
            old = la[il[k]]["text"]
            if used_ocr:
                # 认字会把"鑫"认成"奔"、"门"认成"让"。这种一字之差的照样用蓝框框住——
                # 真改动也常常只差一个字，没法在图上分，分着标就等于把真改动标弱了。
                near = difflib.SequenceMatcher(None, old, z["text"]).ratio() >= 0.75
                if near and abs(len(old) - len(z["text"])) <= 3:
                    stat["near"] += 1
            marks.append((z["page"], z["x0"], z["y0"], z["x1"], z["y1"], "diff",
                          z["text"] + "\n原稿：" + old))
            stat["chg"] += 1
        for j in jl[pair:]:
            z = lb[j]
            marks.append((z["page"], z["x0"], z["y0"], z["x1"], z["y1"], "extra", z["text"]))
            stat["add"] += 1
        for i in il[pair:]:
            z = la[i]
            anchor = lb[j1] if j1 < len(lb) else None
            page = anchor["page"] if anchor else z["page"]
            y = (anchor["y0"] - 18) if anchor else z["y0"]
            marks.append((page, z["x0"], y, z["x1"], y + 14, "missing", z["text"]))
            stat["del"] += 1

    color = {"missing": "C0392B", "extra": "1E7B34", "diff": "1F5FAF"}
    writer = PdfWriter(clone_from=str(b))
    made = 0
    for page_no, x0, y0, x1, y1, kind, _note in marks:
        if page_no >= len(writer.pages):
            continue
        try:
            _mb = writer.pages[page_no].mediabox
            _pw, _ph = float(_mb.width), float(_mb.height)
        except Exception:
            _pw, _ph = 4000.0, 4000.0
        _x0 = max(1.0, min(x0 - 2, _pw - 2))
        _x1 = max(_x0 + 1.0, min(x1 + 2, _pw - 2))
        _y0 = max(1.0, min(y0 - 2, _ph - 2))
        _y1 = max(_y0 + 1.0, min(y1 + 2, _ph - 2))
        rect = (_x0, _y0, _x1, _y1)
        try:
            # 不同 pypdf 版本对颜色的参数名五花八门，干脆只传坐标，其余自己写进字典
            ann = Rectangle(rect=rect)
        except Exception:
            ann = DictionaryObject()
            ann[NameObject("/Type")] = NameObject("/Annot")
            ann[NameObject("/Subtype")] = NameObject("/Square")
            ann[NameObject("/Rect")] = RectangleObject(rect)

        def _rgb(hexs: str):
            return ArrayObject([FloatObject(int(hexs[k:k + 2], 16) / 255.0)
                                for k in (0, 2, 4)])

        # 只描边不填色：填了会把正文盖住，等于把要看的字糊掉了
        ann[NameObject("/C")] = _rgb(color[kind])
        bs = DictionaryObject()
        bs[NameObject("/W")] = NumberObject(2)
        bs[NameObject("/S")] = NameObject("/S")
        ann[NameObject("/BS")] = bs
        ann[NameObject("/F")] = NumberObject(4)         # 打印时也显示
        # 点开框能看到这一处到底是"原稿哪句话"——光一个框，谁都对不上原文
        if _note:
            _nm = {"/Text": "原文/改动", "/Subj": "缺（原稿有）" if kind == "missing"
                   else ("多（改后新增）" if kind == "extra" else "整处不同")}
            ann[NameObject("/Contents")] = TextStringObject(str(_note)[:800])
            ann[NameObject("/T")] = TextStringObject("FileToolbox")
        try:
            writer.add_annotation(page_number=page_no, annotation=ann)
            made += 1
        except Exception:
            continue
    stat["boxes"] = made
    out.parent.mkdir(parents=True, exist_ok=True)
    with open(out, "wb") as fh:
        writer.write(fh)
    return stat


def _mark_excel(a: Path, b: Path, out: Path, tmpd: Path) -> dict:
    """Excel 标注版：以改后那份为底，把和原稿的差异直接涂回表里。

    红＝改后缺了（原稿有），绿＝改后多了，蓝＝整处不同（亮出原稿的值），
    空格写成"空格"两个字（灰），不然肉眼根本看不出。
    """
    import openpyxl
    from openpyxl.comments import Comment
    from openpyxl.styles import Font, PatternFill

    ra = _cmp_excel_rows(a, tmpd)
    rb = _cmp_excel_rows(b, tmpd)
    wb = openpyxl.load_workbook(str(b))
    stat = {"chg": 0, "add": 0, "del": 0, "cells": 0, "sheets": 0}

    def _paint(cell, kind: str, note: str = "") -> None:
        cell.fill = PatternFill("solid", fgColor=_MK_BG.get(kind, _MK_BG["diff"]))
        if note:
            try:
                cell.comment = Comment(note[:900], "FileToolbox")
            except Exception:
                pass

    for sheet, lb in rb.items():
        ws = wb[sheet]
        la = ra.get(sheet, [])
        stat["sheets"] += 1
        if not la:
            for rn, _sig, _vals in lb:
                for c in range(1, ws.max_column + 1):
                    _paint(ws.cell(rn, c), "extra")
            stat["add"] += len(lb)
            continue
        sm = difflib.SequenceMatcher(None, [x[1] for x in la], [x[1] for x in lb],
                                     autojunk=False)
        # 从后往前改，插行才不会把还没处理的行号挤乱
        for tag, i1, i2, j1, j2 in reversed(sm.get_opcodes()):
            if tag == "equal":
                continue
            if tag == "insert":          # 改后多出来的行
                for j in range(j1, j2)[::-1]:
                    rn = lb[j][0]
                    for c in range(1, ws.max_column + 1):
                        _paint(ws.cell(rn, c), "extra")
                    stat["add"] += 1
                continue
            if tag == "delete":          # 原稿有、改后删掉的行：补回去，涂红
                at = lb[j1][0] if j1 < len(lb) else ws.max_row + 1
                for i in range(i1, i2)[::-1]:
                    _rn, _sig, vals = la[i]
                    ws.insert_rows(at)
                    for col, text in vals.items():
                        cell = ws[f"{col}{at}"]
                        cell.value = _mk_rich([("missing", text)])
                        _paint(cell, "missing", f"原稿第 {_rn} 行有这一格：{text}")
                    for c in range(1, ws.max_column + 1):
                        _paint(ws.cell(at, c), "missing")
                    stat["del"] += 1
                continue
            # replace：成对的行逐格比
            pair = min(i2 - i1, j2 - j1)
            for k in range(pair):
                _rna, _sa, va = la[i1 + k]
                rnb = lb[j1 + k][0]
                vb = lb[j1 + k][2]
                for col in sorted(set(va) | set(vb)):
                    cell = ws[f"{col}{rnb}"]
                    left = va.get(col, "")
                    right = vb.get(col, "")
                    val, kind = _mk_cell(left or None, right or None)
                    if not kind:
                        continue
                    cell.value = val
                    kk = "char" if kind == "x" else kind
                    cell.fill = PatternFill("solid", fgColor=_MK_BG.get(kk, _MK_BG["diff"]))
                    if kk != "char":
                        cell.font = Font(color={"missing": _MK_RED, "extra": _MK_GREEN,
                                                "diff": _MK_BLUE}.get(kk, "000000"))
                    if left != right:
                        cell.comment = Comment(
                            f"原稿：{left or '（空）'}\n改后：{right or '（空）'}", "FileToolbox")
                    stat["chg"] += 1
                    stat["cells"] += 1
            for i in range(i1 + pair, i2):          # 原稿多出来的行
                at = lb[j1 + pair][0] if j1 + pair < len(lb) else ws.max_row + 1
                _rn, _sig, vals = la[i]
                ws.insert_rows(at)
                for col, text in vals.items():
                    cell = ws[f"{col}{at}"]
                    cell.value = _mk_rich([("missing", text)])
                    _paint(cell, "missing", f"原稿第 {_rn} 行有这一格：{text}")
                for c in range(1, ws.max_column + 1):
                    _paint(ws.cell(at, c), "missing")
                stat["del"] += 1
            for j in range(j1 + pair, j2):          # 改后多出来的行
                rn = lb[j][0]
                for c in range(1, ws.max_column + 1):
                    _paint(ws.cell(rn, c), "extra")
                stat["add"] += 1

    # 原稿有、改后整张表都没了
    for sheet, la in ra.items():
        if sheet in rb:
            continue
        ws = wb.create_sheet(f"{sheet}（原稿有）")
        for rn, _sig, vals in la:
            for col, text in vals.items():
                cell = ws[f"{col}{rn}"]
                cell.value = _mk_rich([("missing", text)])
                _paint(cell, "missing", f"原稿「{sheet}」第 {rn} 行")
        stat["del"] += len(la)
        stat["sheets"] += 1

    out.parent.mkdir(parents=True, exist_ok=True)
    wb.save(str(out))
    try:
        wb.close()
    except Exception:
        pass
    return stat


def _cmp_excel_rows(path: Path, tmpd: Path) -> dict[str, list[tuple[int, tuple, dict]]]:
    """Excel → {工作表: [(行号, 行内容签名, {列: 值})]}，空行不收。

    按行做序列比对才能认出"中间插了一行"：照单元格坐标硬比的话，
    插一行会让后面每一格都对不上，全报成"改了"。
    """
    src = _cmp_prepare(path, "excel", tmpd)
    out: dict[str, list[tuple[int, tuple, dict]]] = {}
    if src.suffix.lower() == ".csv":
        rows = read_table_auto(src)
        lst: list[tuple[int, tuple, dict]] = []
        for ri, row in enumerate(rows, start=1):
            vals: dict[str, str] = {}
            for ci, v in enumerate(row):
                t = "" if v is None else str(v).strip()
                if t:
                    vals[_col_letters(ci + 1)] = t
            if vals:
                lst.append((ri, tuple(sorted(vals.items())), vals))
        out["CSV"] = lst
        return out
    import openpyxl
    wb = openpyxl.load_workbook(str(src), data_only=True)
    for ws in wb.worksheets:
        lst = []
        for row in ws.iter_rows():
            vals: dict[str, str] = {}
            for c in row:
                v = c.value
                if v is None:
                    continue
                t = str(v).strip()
                if t and t.lower() != "none":
                    vals[c.column_letter] = t
            if vals:
                lst.append((row[0].row, tuple(sorted(vals.items())), vals))
        out[ws.title] = lst
    try:
        wb.close()
    except Exception:
        pass
    return out


def _cmp_pdf_lines(path: Path) -> list[tuple[int, int, str]]:
    """PDF → [(页码, 页内第几行, 文字)]；行内多余空白压成一个空格。"""
    from pypdf import PdfReader
    reader = PdfReader(str(path))
    out: list[tuple[int, int, str]] = []
    for pi, page in enumerate(reader.pages, start=1):
        try:
            txt = page.extract_text() or ""
        except Exception:
            txt = ""
        n = 0
        for raw in txt.splitlines():
            s = " ".join(raw.split())
            if not s:
                continue
            n += 1
            out.append((pi, n, s))
    return out


def _cmp_pdf_garbled(lines: list[tuple[int, int, str]]) -> bool:
    """抽出来的全是方块/替换符，说明是扫描件或字体没嵌入，比文字没意义。"""
    body = "".join(t for _, _, t in lines)
    if not body:
        return True
    bad = sum(1 for ch in body if ch in "\ufffd\u25a0\u25a1\u25a2")
    return bad / max(1, len(body)) > 0.3


_CMP_PAGENUM = re.compile(
    r"^(?:第\s*\d+\s*页(?:\s*[/／]?\s*共\s*\d+\s*页)?"
    r"|共\s*\d+\s*页"
    r"|[-—–\s]*\d+[-—–\s]*"
    r"|\d+\s*[/／]\s*\d+"
    r"|Page\s+\d+(?:\s*(?:of|/)\s*\d+)?)$", re.I)


def _cmp_pdf_lines_clean(path: Path) -> tuple[list[tuple[int, int, str]], list[str]]:
    """抽 PDF 文字，顺手把页眉页脚剔掉。

    页眉页脚是"每页开头/结尾都会出现、只有编号或版本不同"的那类行。留着比，
    10 页的文档能报出 10 条假差异，把真改动埋掉。判定用两把尺子：
    纯页码（第 3 页 / 3/10 / Page 3 of 10），或者去掉数字以后多页都一样的首尾行。
    """
    raw = _cmp_pdf_lines(path)
    bypage: dict[int, list[tuple[int, str]]] = {}
    for pi, li, txt in raw:
        bypage.setdefault(pi, []).append((li, txt))
    n = len(bypage)
    drop: set[tuple[int, int]] = set()
    samples: list[str] = []

    def _norm(t: str) -> str:
        return re.sub(r"\d+", "#", t)

    if n >= 2:
        for pos in (0, -1):
            cnt: dict[str, int] = {}
            for lst in bypage.values():
                if lst:
                    cnt[_norm(lst[pos][1])] = cnt.get(_norm(lst[pos][1]), 0) + 1
            for pi, lst in bypage.items():
                if len(lst) < 3:            # 整页就一两行的是正文，别动
                    continue
                t = lst[pos][1]
                if _CMP_PAGENUM.match(t) or cnt[_norm(t)] >= max(2, int(n * 0.6)):
                    drop.add((pi, lst[pos][0]))
                    if t not in samples:
                        samples.append(t)
    out = [x for x in raw if (x[0], x[1]) not in drop]
    return out, samples


def _cmp_ops(a: list, b: list) -> list[tuple[str, int, int]]:
    """两边逐条对齐，返回 [(改/删/增, a下标, b下标)]，下标 -1 表示这一侧没有。"""
    sm = difflib.SequenceMatcher(None, a, b, autojunk=False)
    out: list[tuple[str, int, int]] = []
    for tag, i1, i2, j1, j2 in sm.get_opcodes():
        if tag == "equal":
            continue
        if tag == "replace":
            n = min(i2 - i1, j2 - j1)
            for k in range(n):
                out.append(("改", i1 + k, j1 + k))
            for k in range(i1 + n, i2):
                out.append(("删", k, -1))
            for k in range(j1 + n, j2):
                out.append(("增", -1, k))
        elif tag == "delete":
            for k in range(i1, i2):
                out.append(("删", k, -1))
        else:
            for k in range(j1, j2):
                out.append(("增", -1, k))
    return out


def _cmp_clip(a: str, b: str, limit: int = 40, pad: int = 12) -> tuple[str, str]:
    """短句整句给出来；长句只留差异前后一小段，两头省略号。"""
    a = a or ""
    b = b or ""
    if len(a) <= limit and len(b) <= limit:
        return a, b
    sm = difflib.SequenceMatcher(None, a, b, autojunk=False)
    ops = [o for o in sm.get_opcodes() if o[0] != "equal"]
    if not ops:
        return a[:limit] + "…", b[:limit] + "…"
    a1 = max(0, min(o[1] for o in ops) - pad)
    a2 = min(len(a), max(o[2] for o in ops) + pad)
    b1 = max(0, min(o[3] for o in ops) - pad)
    b2 = min(len(b), max(o[4] for o in ops) + pad)
    left = ("…" if a1 > 0 else "") + a[a1:a2] + ("…" if a2 < len(a) else "")
    right = ("…" if b1 > 0 else "") + b[b1:b2] + ("…" if b2 < len(b) else "")
    return left, right


def _cmp_para(text: str, bold: bool = False, size: int = 21,
              color: str | None = None, space_after: int = 60) -> str:
    rpr = "<w:rPr>" + ("<w:b/>" if bold else "")
    rpr += f'<w:sz w:val="{size}"/><w:szCs w:val="{size}"/>'
    if color:
        rpr += f'<w:color w:val="{color}"/>'
    rpr += "</w:rPr>"
    return ('<w:p><w:pPr>'
            f'<w:spacing w:after="{space_after}"/></w:pPr>'
            f'<w:r>{rpr}<w:t xml:space="preserve">{_xml_escape(text)}</w:t></w:r></w:p>')


def _cmp_cell(text: str, bold: bool = False, color: str | None = None,
              width: int | None = None) -> str:
    rpr = "<w:rPr>" + ("<w:b/>" if bold else "")
    rpr += '<w:sz w:val="20"/><w:szCs w:val="20"/>'
    if color:
        rpr += f'<w:color w:val="{color}"/>'
    rpr += "</w:rPr>"
    tcw = f'<w:tcW w:w="{width}" w:type="pct"/>' if width else '<w:tcW w:w="0" w:type="auto"/>'
    return (f'<w:tc><w:tcPr>{tcw}</w:tcPr>'
            f'<w:p><w:r>{rpr}<w:t xml:space="preserve">{_xml_escape(text)}</w:t></w:r></w:p></w:tc>')


def _cmp_write_report(out: Path, title: str, info: list[str],
                      heads: list[str], rows: list[list[str]],
                      colors: list[list[str | None]] | None = None,
                      widths: list[int] | None = None) -> None:
    """出报告：标题 + 几行说明 + 一张表。左红右绿，一眼看出哪边是原来的。"""
    body = [_cmp_para(title, bold=True, size=30, space_after=120)]
    for line in info:
        body.append(_cmp_para(line, size=20, color="595959", space_after=40))
    if not rows:
        body.append(_cmp_para("两份文件一模一样，没有差异。", bold=True, size=22,
                              color="2E7D32"))
        _write_docx_with_body(out, "".join(body))
        return
    ncol = len(heads)
    if not widths or len(widths) != ncol:
        widths = [16, 13, 35, 36][:ncol] + [30] * max(0, ncol - 4)
    grid = "".join(f'<w:gridCol w:w="{w * 96}"/>' for w in widths)
    bd = "".join(f'<w:{k} w:val="single" w:sz="4" w:space="0" w:color="BFBFBF"/>'
                 for k in ("top", "left", "bottom", "right", "insideH", "insideV"))
    trs = ["<w:tr>" + "".join(_cmp_cell(h, True, None, widths[i])
                              for i, h in enumerate(heads)) + "</w:tr>"]
    for ri, row in enumerate(rows):
        cells = [(row[i] if i < len(row) else "") for i in range(ncol)]
        cs = colors[ri] if colors and ri < len(colors) else [None] * ncol
        trs.append("<w:tr>" + "".join(
            _cmp_cell(cells[i], False, cs[i] if i < len(cs) else None, widths[i])
            for i in range(ncol)) + "</w:tr>")
    # fixed：列宽说了算，长内容在格子里换行，别把表撑到纸外面去
    tbl = ('<w:tbl><w:tblPr><w:tblW w:w="5000" w:type="pct"/>'
           '<w:tblLayout w:type="fixed"/>'
           f"<w:tblBorders>{bd}</w:tblBorders></w:tblPr>"
           f"<w:tblGrid>{grid}</w:tblGrid>{''.join(trs)}</w:tbl>")
    body.append(tbl)
    _write_docx_with_body(out, "".join(body))


def _cmp_trim(s: str, n: int = 120) -> str:
    s = s or ""
    return s if len(s) <= n else s[:n] + "…"


def _cmp_text_lines(path: Path) -> tuple[list[tuple[int, str]], str]:
    """纯文本按行读，编码自动认（GBK 的老 txt 也不会乱码）。"""
    text, enc = read_text_auto(path)
    lines = text.replace("\r\n", "\n").replace("\r", "\n").split("\n")
    out = [(i + 1, t.rstrip()) for i, t in enumerate(lines)]
    while out and not out[-1][1]:
        out.pop()                     # 末尾空行不算差异
    return out, enc


_MARK_EXT = {"excel": ".xlsx", "word": ".docx", "pdf": ".pdf", "text": ".txt"}
_MARK_READY = {"excel", "word", "pdf", "text"}      # 已经能出标注版的类型，做一种加一种


def _mark_supported(kind: str) -> bool:
    return kind in getattr(sys.modules[__name__], "_MARK_READY", set())


def _mark_prepare_out(out_arg, a: Path, b: Path, kind: str) -> Path:
    ext = _MARK_EXT.get(kind, a.suffix)
    name = f"{_on('标注', 'Marked')}_{a.stem}_对比_{b.stem}{ext}"
    if not out_arg:
        return unique_path(a.parent / name)
    out = Path(str(out_arg).strip().strip('"')).expanduser()
    if out.is_dir():
        return out / name
    if out.suffix.lower() != ext:
        out = out.with_suffix(ext)
    return out


def _mark_run(kind: str, a: Path, b: Path, out: Path) -> None:
    t0 = time.time()
    with tempfile.TemporaryDirectory(prefix="ftmark_") as td:
        tmpd = Path(td)
        if kind == "excel":
            st = _mark_excel(a, b, out, tmpd)
        elif kind == "word":
            st = _mark_word(a, b, out, tmpd)
        elif kind == "text":
            st = _mark_text(a, b, out)
        else:
            st = _mark_pdf(a, b, out, tmpd)
    cost = time.time() - t0
    print(f" 标注版：{out.name}")
    print(f" 改了 {st['chg']} 处，补回原稿有而改后没的 {st['del']} 行/处，"
          f"标出改后新增的 {st['add']} 行/处；颜色：红=缺、绿=多、蓝=整处不同、灰=空格")
    if st.get("ocr"):
        print(" 这份是扫描件：框是先认字、再按认出来的位置画的，准到行，不保证准到字。")
        if st.get("near"):
            print(f" 其中 {st['near']} 处两边只差一两个字——可能真改了一个字，也可能是认错了，"
                  f"这几处请自己核一眼。")
    print(f" 用时 {cost:.1f} 秒")


def cmd_compare(args) -> None:
    a = Path(str(args.a).strip().strip('"')).expanduser()
    b = Path(str(args.b).strip().strip('"')).expanduser()
    for pth in (a, b):
        if not pth.is_file():
            die(f"找不着这个文件：{pth}")
    a, b = a.resolve(), b.resolve()
    ka, kb = _cmp_kind(a), _cmp_kind(b)
    if not ka or not kb:
        die("只能比 Word（.docx/.doc）、Excel（.xlsx/.xls/.csv）、PDF 和纯文本（.txt/.md/.log）")
    if ka != kb:
        die(f"两边不是同一种文件：左边是 {_CMP_LABEL[ka]}，右边是 {_CMP_LABEL[kb]}")
    label = _CMP_LABEL[ka]
    style = getattr(args, "style", "mark") or "mark"

    # 标注版：把差异画回原文件里，出来的是一份同类型的文件，不是清单
    if style in ("mark", "both"):
        if _mark_supported(ka):
            try:
                _mark_run(ka, a, b, _mark_prepare_out(getattr(args, "out", None), a, b, ka))
                if style == "mark":
                    return
            except Exception as e:                  # 做不成标注也别让整件事断掉
                # 这一行开头带 [降级]，接口靠它把原因原样告诉用户，
                # 不能只在后台打一行日志就当标注版做成了。
                print(f" [降级] 标注版没做成：{e}")
                print(" 改出差异清单。")
                style = "report"
        else:
            print(f" [降级] {_CMP_LABEL[ka]} 暂时只出差异清单（标注版还在做）")
            style = "report"

    T_CHG, T_LEFT, T_RIGHT = "改了", "只有左边", "右边新加"
    RED, GREEN, GREY = "C0392B", "1E7B34", "7F7F7F"

    if style == "mark":
        return

    t0 = time.time()
    print(f"正在对比：{a.name}  ⇄  {b.name}")
    rows: list[list[str]] = []
    colors: list[list[str | None]] = []
    heads = ["位置", "情形", "左边（原稿）", "右边（改后）"]
    widths = [14, 12, 37, 37]
    tally = {T_CHG: 0, T_LEFT: 0, T_RIGHT: 0}

    def add(cells: list[str], cs: list, kind: str) -> None:
        rows.append(cells)
        colors.append(cs)
        tally[kind] += 1

    with tempfile.TemporaryDirectory(prefix="ftcmp_") as td:
        tmpd = Path(td)
        if ka == "word":
            la = _cmp_word_lines(a, tmpd)
            lb = _cmp_word_lines(b, tmpd)
            for tag, i, j in _cmp_ops(la, lb):
                if tag == "改":
                    L, R = _cmp_clip(la[i], lb[j])
                    add([f"第 {i + 1} 行", T_CHG, L, R], [GREY, GREY, RED, GREEN], T_CHG)
                elif tag == "删":
                    L = la[i] if len(la[i]) <= 60 else la[i][:60] + "…"
                    add([f"第 {i + 1} 行", T_LEFT, L, ""], [GREY, GREY, RED, None], T_LEFT)
                else:
                    R = lb[j] if len(lb[j]) <= 60 else lb[j][:60] + "…"
                    add([f"第 {j + 1} 行", T_RIGHT, "", R], [GREY, GREY, None, GREEN], T_RIGHT)
            stats = f"左边 {len(la)} 段，右边 {len(lb)} 段"
        elif ka == "excel":
            ra = _cmp_excel_rows(a, tmpd)
            rb = _cmp_excel_rows(b, tmpd)
            sheets = list(ra.keys()) + [x for x in rb.keys() if x not in ra]
            multi = len(sheets) > 1
            if multi:
                heads = ["位置", "在哪张表", "情形", "左边（原稿）", "右边（改后）"]
                widths = [11, 14, 9, 33, 33]
            else:
                heads = ["位置", "情形", "左边（原稿）", "右边（改后）"]
                widths = [11, 10, 39, 40]
            na = sum(len(v) for v in ra.values())
            nb = sum(len(v) for v in rb.values())

            def _line(vals: dict) -> str:
                """一行按 列=值 拼出来，看报告时不用回原表找。"""
                return "  ".join(f"{k}={v}" for k, v in sorted(vals.items()))

            for sheet in sheets:
                la = ra.get(sheet, [])
                lb = rb.get(sheet, [])
                if not la:
                    for rn, _sig, vals in lb:
                        lead = [f"第 {rn} 行"] + ([sheet] if multi else [])
                        add(lead + [T_RIGHT, "", _cmp_trim(_line(vals))],
                            [GREY] * len(lead) + [None, GREEN], T_RIGHT)
                    continue
                if not lb:
                    for rn, _sig, vals in la:
                        lead = [f"第 {rn} 行"] + ([sheet] if multi else [])
                        add(lead + [T_LEFT, _cmp_trim(_line(vals)), ""],
                            [GREY] * len(lead) + [RED, None], T_LEFT)
                    continue
                sm = difflib.SequenceMatcher(None, [x[1] for x in la],
                                             [x[1] for x in lb], autojunk=False)
                for tag, i1, i2, j1, j2 in sm.get_opcodes():
                    if tag == "equal":
                        continue
                    if tag == "insert":
                        for j in range(j1, j2):
                            rn, _sig, vals = lb[j]
                            lead = [f"第 {rn} 行"] + ([sheet] if multi else [])
                            add(lead + [T_RIGHT, "", _cmp_trim(_line(vals))],
                                [GREY] * len(lead) + [None, GREEN], T_RIGHT)
                        continue
                    if tag == "delete":
                        for i in range(i1, i2):
                            rn, _sig, vals = la[i]
                            lead = [f"第 {rn} 行"] + ([sheet] if multi else [])
                            add(lead + [T_LEFT, _cmp_trim(_line(vals)), ""],
                                [GREY] * len(lead) + [RED, None], T_LEFT)
                        continue
                    # replace：成对的行逐格比，多出来的按整行算
                    pair = min(i2 - i1, j2 - j1)
                    for k in range(pair):
                        _rn_a, _sa, va = la[i1 + k]
                        rn_b, _sb, vb = lb[j1 + k]
                        shared = set(va) & set(vb)
                        diff_cols = [c for c in sorted(shared) if va[c] != vb[c]]
                        only_a = sorted(set(va) - set(vb))
                        only_b = sorted(set(vb) - set(va))
                        if not diff_cols and not only_a and not only_b:
                            continue
                        # 两边几乎没共同列，说明是整行换掉而不是改了几格
                        if shared and len(shared) / max(len(va), len(vb)) >= 0.5:
                            for c in diff_cols:
                                lead = [f"{c}{rn_b}"] + ([sheet] if multi else [])
                                L, R = _cmp_clip(va[c], vb[c])
                                add(lead + [T_CHG, _cmp_trim(L), _cmp_trim(R)],
                                    [GREY] * len(lead) + [RED, GREEN], T_CHG)
                            for c in only_a:
                                lead = [f"{c}{_rn_a}"] + ([sheet] if multi else [])
                                add(lead + [T_LEFT, _cmp_trim(va[c]), ""],
                                    [GREY] * len(lead) + [RED, None], T_LEFT)
                            for c in only_b:
                                lead = [f"{c}{rn_b}"] + ([sheet] if multi else [])
                                add(lead + [T_RIGHT, "", _cmp_trim(vb[c])],
                                    [GREY] * len(lead) + [None, GREEN], T_RIGHT)
                        else:
                            lead = [f"第 {rn_b} 行"] + ([sheet] if multi else [])
                            L, R = _cmp_clip(_line(va), _line(vb))
                            add(lead + [T_CHG, _cmp_trim(L), _cmp_trim(R)],
                                [GREY] * len(lead) + [RED, GREEN], T_CHG)
                    for i in range(i1 + pair, i2):
                        rn, _sig, vals = la[i]
                        lead = [f"第 {rn} 行"] + ([sheet] if multi else [])
                        add(lead + [T_LEFT, _cmp_trim(_line(vals)), ""],
                            [GREY] * len(lead) + [RED, None], T_LEFT)
                    for j in range(j1 + pair, j2):
                        rn, _sig, vals = lb[j]
                        lead = [f"第 {rn} 行"] + ([sheet] if multi else [])
                        add(lead + [T_RIGHT, "", _cmp_trim(_line(vals))],
                            [GREY] * len(lead) + [None, GREEN], T_RIGHT)
            stats = f"左边 {na} 个有字的行，右边 {nb} 行；{len(sheets)} 张工作表"
        elif ka == "pdf":
            pa, furn_a = _cmp_pdf_lines_clean(a)
            pb, furn_b = _cmp_pdf_lines_clean(b)
            furn = list(dict.fromkeys(furn_a + furn_b))
            la = [x[2] for x in pa]
            lb = [x[2] for x in pb]
            for tag, i, j in _cmp_ops(la, lb):
                if tag == "改":
                    L, R = _cmp_clip(la[i], lb[j])
                    pos = f"第 {pa[i][0]} 页 第 {pa[i][1]} 行"
                    add([pos, T_CHG, L, R], [GREY, GREY, RED, GREEN], T_CHG)
                elif tag == "删":
                    pos = f"第 {pa[i][0]} 页 第 {pa[i][1]} 行"
                    L = la[i] if len(la[i]) <= 60 else la[i][:60] + "…"
                    add([pos, T_LEFT, L, ""], [GREY, GREY, RED, None], T_LEFT)
                else:
                    pos = f"第 {pb[j][0]} 页 第 {pb[j][1]} 行"
                    R = lb[j] if len(lb[j]) <= 60 else lb[j][:60] + "…"
                    add([pos, T_RIGHT, "", R], [GREY, GREY, None, GREEN], T_RIGHT)
            stats = f"左边 {len(pa)} 行，右边 {len(pb)} 行"
            if furn:
                _f = "、".join(f"「{x[:18]}」" for x in furn[:3])
                stats += f"；已跳过页眉页脚 {len(furn)} 种（{_f}）"
            if _cmp_pdf_garbled(pa) or _cmp_pdf_garbled(pb):
                stats += "；⚠ 文字抽不出来（多半是扫描件或字体没嵌入），这里只比出了页数和版面，文字差异得先做 OCR"
        elif ka == "text":
            la, enca = _cmp_text_lines(a)
            lb, encb = _cmp_text_lines(b)
            sm = difflib.SequenceMatcher(None, [x[1] for x in la],
                                         [x[1] for x in lb], autojunk=False)
            for tag, i1, i2, j1, j2 in sm.get_opcodes():
                if tag == "equal":
                    continue
                if tag == "insert":
                    for j in range(j1, j2):
                        add([f"第 {lb[j][0]} 行", T_RIGHT, "", _cmp_trim(lb[j][1])],
                            [GREY, None, GREEN], T_RIGHT)
                    continue
                if tag == "delete":
                    for i in range(i1, i2):
                        add([f"第 {la[i][0]} 行", T_LEFT, _cmp_trim(la[i][1]), ""],
                            [GREY, RED, None], T_LEFT)
                    continue
                pair = min(i2 - i1, j2 - j1)
                for k in range(pair):
                    L, R = _cmp_clip(la[i1 + k][1], lb[j1 + k][1])
                    add([f"第 {lb[j1 + k][0]} 行", T_CHG,
                         _cmp_trim(L), _cmp_trim(R)], [GREY, RED, GREEN], T_CHG)
                for i in range(i1 + pair, i2):
                    add([f"第 {la[i][0]} 行", T_LEFT, _cmp_trim(la[i][1]), ""],
                        [GREY, RED, None], T_LEFT)
                for j in range(j1 + pair, j2):
                    add([f"第 {lb[j][0]} 行", T_RIGHT, "", _cmp_trim(lb[j][1])],
                        [GREY, None, GREEN], T_RIGHT)
            stats = f"左边 {len(la)} 行（{enca}），右边 {len(lb)} 行（{encb}）"

    cost = time.time() - t0
    n_chg, n_left, n_right = tally[T_CHG], tally[T_LEFT], tally[T_RIGHT]

    if not args.out:
        out = unique_path(a.parent / f"{_on('对比', 'Diff')}_{a.stem}_vs_{b.stem}_{label}.docx")
    else:
        out = Path(str(args.out).strip().strip('"')).expanduser()
        if out.is_dir():
            out = out / f"{_on('对比', 'Diff')}_{a.stem}_vs_{b.stem}_{label}.docx"
        out.parent.mkdir(parents=True, exist_ok=True)

    info = [f"左边：{a.name}", f"右边：{b.name}",
            f"共 {len(rows)} 处不同（改了 {n_chg} 处，只有左边 {n_left} 处，"
            f"只有右边 {n_right} 处）" if rows else "两边内容完全一致",
            stats, f"用时 {cost:.1f} 秒"]
    if len(rows) > 2000:
        info.append("差异超过 2000 处，报告只列前 2000 条。")
        rows, colors = rows[:2000], colors[:2000]
    _cmp_write_report(out, f"{label} 对比报告", info, heads, rows, colors, widths)

    _rule("-")
    print(f" {label} 对比：左边 {a.name} ⇄ 右边 {b.name}")
    print(f" {info[2]}")
    if stats:
        print(f" {stats}")
    if rows:
        for r in rows[:12]:
            left = r[-2] or "—"
            right = r[-1] or "—"
            print(f"  {' · '.join(r[:-2]):<22} {left[:40]}  →  {right[:40]}")
        if len(rows) > 12:
            print(f"  …… 其余 {len(rows) - 12} 条在报告里")
    print(f"[完成] 报告已生成：{out}")


def main(argv=None) -> None:
    setup_console()
    try:
        register_lock_assoc()          # 让 .fvault 能双击直开（失败就静默，不影响使用）
    except Exception:
        pass
    if argv is None:
        argv = sys.argv[1:]
    # --debug 允许写在命令任意位置（argparse 子命令会把它当非法参数，这里直接摘掉）
    debug = "--debug" in argv
    argv = [a for a in argv if a != "--debug"]
    parser = build_parser()
    known = set(parser._subparsers._group_actions[0].choices)  # noqa: SLF001
    if argv and not argv[0].startswith("-") and argv[0] not in known:
        argv = ["drop"] + argv          # 拖到图标上：文件路径直接进来
    args = parser.parse_args(argv)
    args.debug = debug
    if args.cmd is None:
        cmd_menu(args)
        return
    func = getattr(args, "func", None)
    if func is None:
        parser.print_help()
        return
    try:
        func(args)
    except _BackStep:
        print(" 已取消。")
        sys.exit(0)
    except KeyboardInterrupt:
        print("\n已中断。")
        sys.exit(130)
    except BrokenPipeError:
        # 输出被 head / more 等截断时静默退出，不打印难看的堆栈
        try:
            sys.stdout.close()
        except Exception:
            pass
        sys.exit(0)
    except (OSError, UnicodeError, MemoryError) as exc:
        print()
        print("出错了：" + _explain_error(exc))
        if getattr(args, "debug", False):
            import traceback

            traceback.print_exc()
        else:
            print(f"（技术信息：{type(exc).__name__}: {exc}）")
            print("如果照上面做完还不行，在命令后面加 --debug 再跑一次，把输出发我。")
        sys.exit(1)
    except Exception as exc:
        print()
        print("出错了：这个操作没做完，你的原文件没有被改动。")
        if getattr(args, "debug", False):
            import traceback

            traceback.print_exc()
        else:
            print(f"（技术信息：{type(exc).__name__}: {exc}）")
            print("在命令后面加 --debug 再跑一次，把输出发我，我按你的情况改。")
        sys.exit(1)


if __name__ == "__main__":
    main()
