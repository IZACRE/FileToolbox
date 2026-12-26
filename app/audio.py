# -*- coding: utf-8 -*-
"""音频转格式：直接调 libsndfile，不要 numpy，也不要 ffmpeg。

libsndfile 1.2 自带 MP3 编码器（LAME），所以 wav / flac / mp3 / ogg / aiff
之间能互相转，一个 2.3MB 的 dll 全包了。

为什么不用 soundfile 那个包：它必须带 numpy（装完 40MB 起步），
我们只用到"读一块、写一块"，ctypes 直接问库要数据就够。
"""
from __future__ import annotations

import ctypes
import os
import re
import shutil
import subprocess
import sys
from pathlib import Path

_HERE = Path(__file__).resolve().parent

# libsndfile 的常量（照抄 sf1.2 的头文件，别改）
SFM_READ = 0x10
SFM_WRITE = 0x20

# 容器 + 子类型。MP3 必须带 MPEG_LAYER_III 子类型，不然库不认。
FORMATS = {
    "wav": 0x010000 | 0x0002,     # WAV + PCM 16
    "flac": 0x170000 | 0x0002,    # FLAC + PCM 16
    "ogg": 0x200000 | 0x0060,     # OGG + Vorbis
    "mp3": 0x230000 | 0x0082,     # MPEG + Layer III
    "aiff": 0x020000 | 0x0002,    # AIFF + PCM 16
    "au": 0x030000 | 0x0002,      # AU + PCM 16
}

READ_EXTS = {"wav", "flac", "mp3", "ogg", "oga", "aiff", "aif", "aifc", "au", "w64", "caf", "voc"}
TARGETS = ["mp3", "flac", "wav", "ogg", "aiff"]


class SF_INFO(ctypes.Structure):
    _fields_ = [
        ("frames", ctypes.c_int64),
        ("samplerate", ctypes.c_int),
        ("channels", ctypes.c_int),
        ("format", ctypes.c_int),
        ("sections", ctypes.c_int),
        ("seekable", ctypes.c_int),
    ]


_lib = None


def dll_path():
    """dll 就在 app 目录，或者上一级（打包后两种布局都认）。"""
    names = ["libsndfile_x64.dll"]
    roots = [_HERE, _HERE.parent]
    for r in roots:
        for n in names:
            p = r / n
            if p.is_file():
                return p
    return None


def lib():
    """懒加载；找不到就抛一句人话。"""
    global _lib
    if _lib is not None:
        return _lib

    if sys.platform == "win32":
        p = dll_path()
        if not p:
            raise RuntimeError("缺少音频内核 libsndfile_x64.dll（重新解压程序就有）")
        d = ctypes.WinDLL(str(p))
    else:
        # 非 Windows 只在开发机上跑测试，允许指定一份新的
        cand = os.environ.get("SNDFILE_DLL") or "libsndfile.so.1"
        d = ctypes.CDLL(cand)

    d.sf_open.argtypes = [ctypes.c_char_p, ctypes.c_int, ctypes.POINTER(SF_INFO)]
    d.sf_open.restype = ctypes.c_void_p
    d.sf_readf_float.argtypes = [ctypes.c_void_p, ctypes.POINTER(ctypes.c_float), ctypes.c_int64]
    d.sf_readf_float.restype = ctypes.c_int64
    d.sf_writef_float.argtypes = [ctypes.c_void_p, ctypes.POINTER(ctypes.c_float), ctypes.c_int64]
    d.sf_writef_float.restype = ctypes.c_int64
    d.sf_close.argtypes = [ctypes.c_void_p]
    d.sf_strerror.argtypes = [ctypes.c_void_p]
    d.sf_strerror.restype = ctypes.c_char_p
    if hasattr(d, "sf_wchar_open"):
        d.sf_wchar_open.argtypes = [ctypes.c_wchar_p, ctypes.c_int, ctypes.POINTER(SF_INFO)]
        d.sf_wchar_open.restype = ctypes.c_void_p

    _lib = d
    return d


def _open(d, path, mode, info):
    """Windows 上走宽字符版本，否则中文路径直接开不了。"""
    if sys.platform == "win32" and hasattr(d, "sf_wchar_open"):
        return d.sf_wchar_open(str(path), mode, ctypes.byref(info))
    return d.sf_open(str(path).encode("utf-8"), mode, ctypes.byref(info))


def _why(d, f):
    msg = d.sf_strerror(f)
    return msg.decode("utf-8", "replace") if msg else "未知原因"


def probe(path):
    """读一下这个文件是什么货：时长、采样率、声道。"""
    try:
        d = lib()
    except Exception:
        if ffmpeg_ok():
            secs = _ff_seconds(path)
            return {"seconds": secs, "rate": 0, "channels": 0, "frames": 0} if secs else None
        raise
    info = SF_INFO()
    f = _open(d, path, SFM_READ, info)
    if not f:
        return None
    d.sf_close(f)
    return {
        "seconds": round(info.frames / info.samplerate, 2) if info.samplerate else 0,
        "rate": info.samplerate,
        "channels": info.channels,
        "frames": info.frames,
    }


def convert_one(src, dst, fmt, chunk=65536):
    """把一个文件转成 fmt。返回 (帧数, 秒)。"""
    fmt = fmt.lower().lstrip(".")
    if fmt not in FORMATS:
        raise ValueError(f"不支持转成 {fmt}")

    # 这台机器写不写得出来这个格式？写不出来但有 ffmpeg 就交给 ffmpeg。
    if not _lib_can_write(fmt):
        if ffmpeg_ok():
            return _ff_convert(src, dst, fmt)
        raise RuntimeError("这台机器写不出 %s 格式（没有可用的转换内核）" % fmt)

    d = lib()
    info = SF_INFO()
    f = _open(d, src, SFM_READ, info)
    if not f:
        raise RuntimeError(f"打不开 {Path(src).name}：{_why(d, None)}")

    out = SF_INFO()
    out.samplerate = info.samplerate
    out.channels = info.channels
    out.format = FORMATS[fmt]

    g = _open(d, dst, SFM_WRITE, out)
    if not g:
        d.sf_close(f)
        raise RuntimeError(f"建不了 {Path(dst).name}：{_why(d, None)}")

    buf = (ctypes.c_float * (chunk * max(1, info.channels)))()
    total = 0
    try:
        while True:
            n = d.sf_readf_float(f, buf, chunk)
            if n <= 0:
                break
            wrote = d.sf_writef_float(g, buf, n)
            if wrote < n:
                raise RuntimeError("写到一半卡住了（磁盘满了？）")
            total += n
    finally:
        d.sf_close(f)
        d.sf_close(g)

    secs = total / info.samplerate if info.samplerate else 0
    return total, secs


def convert_many(files, to, out_dir=None):
    """批量转。out_dir 为空时放在各自原目录。"""
    to = to.lower().lstrip(".")
    done, failed = [], []
    for src in files:
        p = Path(src)
        if not p.is_file():
            failed.append((p.name, "文件不存在"))
            continue
        if p.suffix.lower().lstrip(".") not in READ_EXTS:
            failed.append((p.name, "不是音频"))
            continue
        base = Path(out_dir) if out_dir else p.parent
        base.mkdir(parents=True, exist_ok=True)
        dst = base / (p.stem + "." + to)
        n = 1
        while dst.exists() and dst.resolve() != p.resolve():
            dst = base / f"{p.stem}_{n}.{to}"
            n += 1
        try:
            frames, secs = convert_one(p, dst, to)
            old = p.stat().st_size
            new = dst.stat().st_size
            done.append({
                "src": str(p), "dst": str(dst),
                "old": old, "new": new,
                "seconds": round(secs, 2),
                "ratio": round(new / old, 3) if old else 0,
            })
        except Exception as e:
            failed.append((p.name, str(e)))
    return done, failed


# ---------------------------------------------------------------------------
# 这台机器上的 libsndfile 到底能写出哪些格式？
# 有的发行版构建没把 LAME / Vorbis 编进去，mp3 能读不能写，
# 点了才报 "Format not recognised." —— 干脆开局探一遍，写不了的不摆出来。
# ---------------------------------------------------------------------------
_WRITABLE = None
_LIB_CAN = {}


def _lib_can_write(fmt) -> bool:
    """libsndfile 自己能不能写出这个格式（缓存一次）。"""
    if fmt in _LIB_CAN:
        return _LIB_CAN[fmt]
    ok = False
    code = FORMATS.get(fmt)
    try:
        d = lib()
    except Exception:
        _LIB_CAN[fmt] = False
        return False
    if code:
        import tempfile
        info = SF_INFO(0, 44100, 1, code, 0, 0)
        # 探测要真的建个文件：以前在 Temp 根下 mktemp 出 tmpxxxx.mp3，建完再删，
        # 删那一下失败（还被占着）就在 Temp 里永久留一个认不出的 mp3。
        # 改成独占目录 + 名字带 pid，无论成败整个目录一起收，强杀后也能被下次启动扫掉。
        probe_dir = tempfile.mkdtemp(prefix=f"ftprobe_{os.getpid()}_")
        try:
            tmp = str(Path(probe_dir) / ("probe." + fmt))
            h = d.sf_open(tmp.encode("utf-8"), SFM_WRITE, ctypes.byref(info))
            if h:
                ok = True
                d.sf_close(h)
        finally:
            shutil.rmtree(probe_dir, ignore_errors=True)
    _LIB_CAN[fmt] = ok
    return ok


def writable_targets() -> list[str]:
    """这台机器最终能导出哪些格式：内核能写 + ffmpeg 能写的并集。"""
    global _WRITABLE
    if _WRITABLE is not None:
        return _WRITABLE
    got = [f for f in TARGETS if _lib_can_write(f)]
    if ffmpeg_ok():
        got += [f for f in TARGETS if f not in got and f in _FF_ARGS]
    order = {f: i for i, f in enumerate(TARGETS)}
    got.sort(key=lambda x: order.get(x, 99))
    _WRITABLE = got
    return got


# ---------------------------------------------------------------------------
# 兜底：没有 libsndfile（麒麟/统信这类机器很常见）就用程序自带的 ffmpeg 转，
# 效果一样，只是走的是外部进程。音频、视频共用同一份 ffmpeg。
# ---------------------------------------------------------------------------
_FF_ARGS = {
    "wav":  ["-c:a", "pcm_s16le"],
    "flac": ["-c:a", "flac"],
    "mp3":  ["-c:a", "libmp3lame", "-b:a", "192k"],
    "ogg":  ["-c:a", "libvorbis", "-q:a", "5"],
    "aiff": ["-c:a", "pcm_s16be"],
    "au":   ["-c:a", "pcm_s16be"],
}

_FF = None


def ffmpeg_path():
    """app 目录 / 上一级 / 命令行里找 ffmpeg。"""
    global _FF
    if _FF is not None:
        return _FF or None
    names = ("ffmpeg.exe", "ffmpeg") if sys.platform == "win32" else ("ffmpeg", "ffmpeg.exe")
    for r in (_HERE, _HERE.parent):
        for n in names:
            p = r / n
            if p.is_file():
                _FF = p
                return p
    w = shutil.which("ffmpeg") or shutil.which("ffmpeg.exe")
    _FF = Path(w) if w else False
    return _FF or None


def ffmpeg_ok():
    """真跑一次 -version，确认这份 ffmpeg 在这台机器上能执行。"""
    exe = ffmpeg_path()
    if not exe:
        return False
    try:
        r = subprocess.run([str(exe), "-hide_banner", "-version"],
                           stdout=subprocess.PIPE, stderr=subprocess.STDOUT, timeout=20)
        return r.returncode == 0 and b"ffmpeg version" in r.stdout.lower()
    except Exception:
        return False


def _ff_seconds(src):
    """解析 ffmpeg -i 输出里的时长，解析不到就返回 0。"""
    exe = ffmpeg_path()
    if not exe:
        return 0.0
    try:
        r = subprocess.run([str(exe), "-hide_banner", "-i", str(src)],
                           stdout=subprocess.PIPE, stderr=subprocess.STDOUT, timeout=60)
        m = re.search(rb"Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)", r.stdout)
        if not m:
            return 0.0
        h, mi, se = m.groups()
        return round(int(h) * 3600 + int(mi) * 60 + float(se), 2)
    except Exception:
        return 0.0


def _ff_convert(src, dst, fmt):
    exe = ffmpeg_path()
    if not exe:
        raise RuntimeError("这台机器既没有音频内核 libsndfile，也没有 ffmpeg")
    args = [str(exe), "-hide_banner", "-loglevel", "error", "-y",
            "-i", str(src)] + list(_FF_ARGS.get(fmt, [])) + [str(dst)]
    r = subprocess.run(args, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, timeout=3600)
    if r.returncode != 0 or not Path(dst).exists() or Path(dst).stat().st_size == 0:
        tail = r.stdout.decode("utf-8", "replace").strip().splitlines()[-3:]
        raise RuntimeError("转码失败：" + (" / ".join(tail) if tail else "未知原因"))
    return 0, _ff_seconds(src)
