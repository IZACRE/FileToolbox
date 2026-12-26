#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""打 Linux 版：一个 .run 文件（外壳 + tar.gz），双击/./ 就能跑。

差别只在启动器：Windows 那边是 Zig 外壳 + WebView2；Linux 这边没有
能保证每台机器都有的 WebView，所以直接找 Chromium 系浏览器用 --app 开窗口，
找不到就用默认浏览器。
"""
import os, tarfile, io, stat
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
APP = ROOT / "app"
def _py_version():
    import re as _re
    m = _re.search(r'^VERSION\s*=\s*"([0-9.]+)"', (ROOT / "filetool.py").read_text(encoding="utf-8"), _re.M)
    return m.group(1) if m else "0.0"


VER = _py_version()

SKIP = {"ffmpeg.exe", "libsndfile_x64.dll", "WebView2Loader.dll",
        "instance.lock", "url.txt", "lang.txt", "drop.txt", "boot.log"}

def _cache(p: Path) -> bool:
    """本地跑出来的字节码缓存，不进发布包。"""
    return "__pycache__" in p.parts or p.suffix == ".pyc"

RUNTIME = ROOT / ".build" / "linux_runtime"      # 自带 Python 3.12（不靠系统的）


def make_payload() -> bytes:
    buf = io.BytesIO()
    with tarfile.open(fileobj=buf, mode="w:gz", compresslevel=9) as tar:
        if RUNTIME.is_dir():
            for p in sorted(RUNTIME.rglob("*")):
                tar.add(p, arcname=str(p.relative_to(RUNTIME)).join(["runtime/", ""]),
                        recursive=False)
        for name in ("filetool.py",):
            tar.add(ROOT / name, arcname=name)
        for p in sorted((ROOT / "pylibs").rglob("*")):
            if p.is_file() and not _cache(p):
                tar.add(p, arcname=str(p.relative_to(ROOT)))
        for p in sorted(APP.rglob("*")):
            if p.is_file() and p.name not in SKIP and not _cache(p):
                tar.add(p, arcname=str(p.relative_to(ROOT)))
    return buf.getvalue()

LAUNCH = r'''#!/bin/sh
# FileToolbox VERSION — Linux 单文件版（作者 ZACRE）
# 用法：chmod +x 本文件，然后 ./ 它；或者在文件管理器里双击。
set -e
ARCH="$(uname -m 2>/dev/null || echo unknown)"
case "$ARCH" in
  x86_64|amd64) : ;;
  *)
    echo "这个包是给 64 位 Intel/AMD 机器（x86_64）用的，当前架构是 $ARCH，跑不了。" >&2
    echo "需要 $ARCH 版本请找作者要。" >&2
    exit 1 ;;
esac
OFF=__OFFSET__
DEST="${XDG_CACHE_HOME:-$HOME/.cache}/FileToolbox/VERSION"
if [ ! -x "$DEST/.ready" ]; then
  mkdir -p "$DEST"
  tail -c +"$OFF" "$0" | tar xz -C "$DEST"
  : > "$DEST/.ready"
  chmod +x "$DEST/.ready" 2>/dev/null || true
fi
# 优先用包内自带解释器（版本号不写死，按 runtime/bin/python3.* 探测）；
# 包内运行时缺失时才退回系统 python3，保证旧环境仍有兜底。
PY=""
for c in "$DEST"/runtime/bin/python3.*; do
  [ -x "$c" ] && PY="$c" && break
done
if [ -z "$PY" ]; then
  PY=python3
  command -v python3 >/dev/null 2>&1 || PY=python
  if ! command -v "$PY" >/dev/null 2>&1; then
    echo "解包里的运行时不见了，系统也没有 python3。" >&2
    exit 1
  fi
fi
cd "$DEST"
exec "$PY" -E -s "$DEST/app/server.py" "$@"
'''

def main():
    payload = make_payload()
    head = LAUNCH.replace("VERSION", VER)
    # 偏移量是按最终头部算的，得先占位再回填，长度必须一样
    pad = "0000000000"
    head = head.replace("__OFFSET__", pad)
    offset = len(head.encode()) + 1        # tail -c +N 的 N 从 1 开始
    head = head.replace(pad, str(offset).rjust(10, "0"))
    assert len(head.encode()) + 1 == offset
    out = ROOT / f"FileToolbox-{VER}-linux-x86_64.run"
    with open(out, "wb") as fh:
        fh.write(head.encode())
        fh.write(payload)
    os.chmod(out, 0o755)
    print(f"payload   : {len(payload)/1048576:.1f} MB")
    print(f"完成：{out}  {out.stat().st_size/1048576:.1f} MB")

if __name__ == "__main__":
    main()
