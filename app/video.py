# -*- coding: utf-8 -*-
"""视频转格式：自带一份精简 ffmpeg，不联网、不装东西。

ffmpeg.exe 就在 app 目录（打包后解压在同一个位置），只留了常用容器和
h264 / aac / vp9 / opus / mp3 这几样，12MB 干完所有活。
"""
from __future__ import annotations

import shutil
import subprocess
import sys
import time
from pathlib import Path

_HERE = Path(__file__).resolve().parent

VIDEO_EXTS = {
    "mp4", "mov", "m4v", "mkv", "webm", "avi", "flv", "wmv", "asf", "mpg",
    "mpeg", "ts", "m2ts", "3gp", "rmvb", "rm", "vob", "ogv", "f4v", "mts",
}
VIDEO_TARGETS = ["mp4", "mkv", "avi", "mov", "flv", "wmv", "ts", "gif"]
TARGETS = VIDEO_TARGETS + ["mp3", "m4a", "flac", "wav", "ogg", "aiff"]


def exe_path():
    """优先用程序自带的那个：Windows 是 app/ffmpeg.exe，
    麒麟/龙芯是 app/ffmpeg（一个 setuid 都没有的小脚本，负责把库指到 fflib）。"""
    names = ("ffmpeg.exe", "ffmpeg") if sys.platform == "win32" else ("ffmpeg", "ffmpeg.exe")
    for r in (_HERE, _HERE.parent):
        for n in names:
            p = r / n
            if p.is_file():
                return p
    w = shutil.which("ffmpeg.exe") or shutil.which("ffmpeg")
    return Path(w) if w else None


def is_video(name) -> bool:
    return Path(str(name)).suffix.lower().lstrip(".") in VIDEO_EXTS


def _run(args, timeout=3600):
    return subprocess.run(args, stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
                          stdin=subprocess.DEVNULL, timeout=timeout,
                          creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0)
                          if sys.platform == "win32" else 0)


_enc = None
_caps = None


def capabilities():
    """能转成什么，问内核自己。免得下拉里摆着点了才报错的格式。"""
    global _caps
    if _caps is not None:
        return _caps
    exe = exe_path()
    if not exe:
        _caps = []
        return _caps
    try:
        out = _run([str(exe), "-hide_banner", "-encoders"]).stdout.decode("utf-8", "ignore")
    except Exception:
        _caps = ["mkv"]
        return _caps
    names = _names(out)
    h264 = bool({"h264_nvenc", "h264_amf", "libx264", "libopenh264", "h264_mf",
                 "h264_qsv"} & names)
    caps = ["mkv"]                                  # 换壳只需要 demux/mux
    if h264:
        caps += ["mp4", "mov", "flv", "ts"]
    if h264 or "mpeg4" in names:
        caps.append("avi")
    if "wmv2" in names:
        caps.append("wmv")
    if "gif" in names:
        caps.append("gif")
    if "libmp3lame" in names:
        caps.append("mp3")
    if "libvorbis" in names or "libopus" in names:
        caps.append("ogg")
    if "aac" in names:
        caps.append("m4a")
    if "flac" in names:
        caps.append("flac")
    caps += ["wav", "aiff"]
    _caps = [x for x in TARGETS if x in caps]
    return _caps


def video_encoder():
    """挑一个能用的 h264 编码器，挑不到就返回 None。"""
    global _enc
    if _enc is not None:
        return _enc or None
    exe = exe_path()
    if not exe:
        _enc = ""
        return None
    try:
        out = _run([str(exe), "-hide_banner", "-encoders"]).stdout.decode("utf-8", "ignore")
    except Exception:
        _enc = ""
        return None
    names = _names(out)
    # libx264 排前面：能按 crf 精确控体积，画质也稳；硬编只在没软编时兜底
    for name in ("libx264", "libopenh264", "h264_nvenc", "h264_amf", "h264_mf",
                 "h264_qsv", "mpeg4"):
        if name in names:
            _enc = name
            return name
    _enc = ""
    return None


def _names(encoders_text):
    """`-encoders` 的每一行是 " V..... 名字  说明"，取第二列。"""
    out = set()
    for line in encoders_text.splitlines():
        parts = line.split()
        if len(parts) >= 2 and len(parts[0]) == 6 and parts[0][0] in "VAS":
            out.add(parts[1])
    return out


def _cmd(exe, src: Path, dst: Path, to: str, quality: int):
    q = max(1, min(100, int(quality or 75)))
    # 质量条 1..100 换成 crf 32..18，越高越清楚
    crf = str(round(32 - (q / 100) * 14))
    enc = video_encoder()
    base = [str(exe), "-hide_banner", "-loglevel", "error", "-nostdin", "-y", "-i", str(src)]
    if to == "mp3":
        return base + ["-vn", "-c:a", "libmp3lame", "-b:a", "192k", str(dst)]
    if to == "m4a":
        return base + ["-vn", "-c:a", "aac", "-b:a", "192k", str(dst)]
    if to in ("flac", "wav", "aiff", "ogg"):
        names = _names(_run([str(exe), "-hide_banner", "-encoders"]).stdout.decode("utf-8", "ignore"))
        ogg = (["-c:a", "libopus", "-b:a", "128k"] if "libopus" in names
               else ["-c:a", "libvorbis", "-q:a", "5"])
        ac = {"flac": ["-c:a", "flac"], "wav": ["-c:a", "pcm_s16le"],
              "aiff": ["-c:a", "pcm_s16be"], "ogg": ogg}[to]
        return base + ["-vn"] + ac + [str(dst)]
    if to == "mkv":
        # 只换壳，不重编码：一秒一个
        return base + ["-c", "copy", str(dst)]
    if to == "gif":
        # 动图：先降到 12 帧、宽度 480，再走调色板，不然一块一部电影那么大
        w = 720 if q >= 85 else 560 if q >= 60 else 420
        vf = (f"fps=12,scale={w}:-2:flags=lanczos,split[s0][s1];"
              f"[s0]palettegen[p];[s1][p]paletteuse")
        return base + ["-vf", vf, "-loop", "0", "-an", str(dst)]
    if to == "avi":
        # AVI 配 mpeg4 + mp3，老播放器、老设备都吃得下
        return base + ["-c:v", "mpeg4", "-q:v", str(max(2, round(10 - q / 12))),
                       "-c:a", "libmp3lame", "-b:a", "192k", str(dst)]
    if to == "wmv":
        return base + ["-c:v", "wmv2", "-b:v", f"{max(1, round(q / 25))}M",
                       "-c:a", "wmav2", "-b:a", "192k", str(dst)]
    if to in ("mov", "ts", "flv", "mp4"):
        if not enc:
            raise RuntimeError("这个内核没有能用的 H.264 编码器")
        if enc in ("h264_nvenc", "h264_amf", "h264_mf", "h264_qsv"):
            v = ["-c:v", enc, "-b:v", f"{max(2, round(q / 12))}M"]
        elif enc == "libx264":
            v = ["-c:v", "libx264", "-crf", crf, "-preset", "veryfast"]
        else:
            v = ["-c:v", enc, "-crf", crf, "-preset", "veryfast"]
        common = v + ["-pix_fmt", "yuv420p"]
        if to == "flv":
            return base + common + ["-c:a", "aac", "-b:a", "128k", "-ar", "44100", str(dst)]
        if to == "ts":
            return base + common + ["-c:a", "aac", "-b:a", "192k", "-f", "mpegts", str(dst)]
        return base + common + ["-c:a", "aac", "-b:a", "192k",
                                "-movflags", "+faststart", str(dst)]
    raise RuntimeError("不支持的格式 " + to.upper())


def convert_one(src, to, outdir=None, quality=75):
    exe = exe_path()
    if not exe:
        raise RuntimeError("缺少视频内核 ffmpeg.exe（重新解压程序就有）")
    src = Path(src)
    if outdir:
        Path(outdir).mkdir(parents=True, exist_ok=True)   # 目标文件夹可能还没建
    dst = Path(outdir) / (src.stem + "." + to) if outdir else src.with_name(src.stem + "." + to)
    if dst.resolve() == src.resolve():
        dst = src.with_name(src.stem + "_转." + to)
    t0 = time.time()
    r = _run(_cmd(exe, src, dst, to, quality))
    if r.returncode != 0 or not dst.exists():
        msg = r.stdout.decode("utf-8", "ignore").strip().splitlines()
        raise RuntimeError(msg[-1] if msg else "转码失败")
    return {"src": str(src), "dst": str(dst), "old": src.stat().st_size,
            "new": dst.stat().st_size, "seconds": round(time.time() - t0, 1)}


def convert_many(files, to, outdir=None, quality=75):
    rows, failed = [], []
    for f in files:
        try:
            rows.append(convert_one(f, to, outdir, quality))
        except Exception as e:
            failed.append((Path(str(f)).name, str(e)))
    return rows, failed
