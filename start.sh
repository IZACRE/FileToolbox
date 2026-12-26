#!/bin/sh
# FileToolbox 启动脚本（龙芯 loongarch64 / ARM / x86 通用）
#
# 优先开独立窗口（系统自带 GTK + WebKit2）；这两个组件不在，就退回浏览器。
# 无论走哪条路，界面和功能都是同一套。
set -e
DEST="$(cd "$(dirname "$0")" && pwd)"
cd "$DEST"

# 优先用包内自带运行时（版本号不写死，按 runtime/bin/python3.* 探测）；
# 包内运行时缺失时才退回系统 python3，保证旧环境仍有兜底。
PY=""
for c in "$DEST"/runtime/bin/python3.*; do
  [ -x "$c" ] && PY="$c" && break
done
if [ -z "$PY" ]; then
  PY=python3
  command -v python3 >/dev/null 2>&1 || PY=python
  if ! command -v "$PY" >/dev/null 2>&1; then
    echo "包内没有自带运行时，系统里也没有 python3。" >&2
    exit 1
  fi
fi

"$PY" - <<'EOF' || exit 1
import sys
if sys.version_info < (3, 8):
    sys.stderr.write("当前 python3 版本是 %d.%d，本程序要 3.8 或更高。\n" % sys.version_info[:2])
    sys.stderr.write("麒麟上可以试试：sudo apt install python3.8\n")
    raise SystemExit(1)
EOF

# 一、先试独立窗口。窗口正常关闭返回 0；起不来返回非 0，往下走浏览器。
if [ -n "$DISPLAY$WAYLAND_DISPLAY" ]; then
  set +e
  "$PY" -E -s "$DEST/app/win_gui.py" "$@"
  WINRC=$?
  set -e
  [ "$WINRC" -eq 0 ] && exit 0
fi

# 二、退回浏览器模式：先报一下这台上能用什么，省得点进去才发现少功能
"$PY" -E -s - "$DEST" <<'EOF'
import sys, os, shutil
root = sys.argv[1]
sys.path.insert(0, os.path.join(root, "pylibs"))
print("python %d.%d.%d" % sys.version_info[:3])
ff = os.path.join(root, "app", "ffmpeg")
print("ffmpeg ：", ("自带（" + ff + "）" if os.access(ff, os.X_OK)
                     else (shutil.which("ffmpeg") or "没有，音视频换格式不可用")))
try:
    import PIL
    print("Pillow ：", PIL.__version__)
except Exception:
    try:
        sys.path.insert(0, os.path.join(root, "app"))
        import img_gdk
        print("图片引擎：", "系统 gdk-pixbuf" if img_gdk.available()
              else "没有（只能 png/bmp）")
    except Exception as exc:
        print("图片引擎：", "检测失败 %s" % exc)
try:
    import ctypes.util as cu
    print("libsndfile：", cu.find_library("sndfile") or "没有，音频改用 ffmpeg")
except Exception:
    print("libsndfile：查不到")
EOF

exec "$PY" -E -s "$DEST/app/server.py" "$@"
