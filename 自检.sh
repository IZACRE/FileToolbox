#!/bin/sh
# 在这台机器上先跑一遍这个，把输出发我，就知道哪里不行。
# 不联网、不装东西、不动系统，只读文件和跑一次转码。
D=$(cd "$(dirname "$0")" && pwd)
echo "==== 环境 ===="
echo "架构      : $(uname -m)"
echo "系统      : $(. /etc/os-release 2>/dev/null; echo "$PRETTY_NAME")"
echo "glibc     : $(ldd --version 2>/dev/null | head -1)"
echo "python    : $(python3 -V 2>&1)"
echo "加载器    : $(ls -1 /lib64/ld*.so* 2>/dev/null | tr '\n' ' ')"
echo
echo "==== 自带音视频内核 ===="
if [ -x "$D/app/ffmpeg" ]; then
  "$D/app/ffmpeg" -hide_banner -version 2>&1 | head -3
else
  echo "缺少 app/ffmpeg"
fi
echo
echo "==== 库能否逐个加载 ===="
if [ "$(uname -m)" != "loongarch64" ]; then
  echo "这台不是龙芯（$(uname -m)），跳过：自带内核只给龙芯用，这里走系统 ffmpeg"
else
python3 - "$D" <<'EOF'
import ctypes, sys, os
root = os.path.join(sys.argv[1], "app", "fflib")
bad = []
for n in sorted(os.listdir(root)):
    if ".so" not in n:
        continue
    try:
        ctypes.CDLL(os.path.join(root, n))
    except OSError as exc:
        bad.append((n, str(exc).splitlines()[0][:70]))
print("共 %d 个库，加载失败 %d 个" % (len([x for x in os.listdir(root) if '.so' in x]), len(bad)))
for n, e in bad[:12]:
    print("  ✗", n, "->", e)
EOF
fi
echo
echo "==== 真转一次（wav → mp3）===="
T=$(mktemp -d)
"$D/app/ffmpeg" -hide_banner -loglevel error -y \
  -f lavfi -i "sine=frequency=440:duration=2" "$T/a.wav" 2>&1 | head -3
"$D/app/ffmpeg" -hide_banner -loglevel error -y -i "$T/a.wav" -c:a libmp3lame "$T/a.mp3" 2>&1 | head -3
if [ -s "$T/a.mp3" ]; then
  echo "转码成功，输出 $(wc -c < "$T/a.mp3") 字节"
else
  echo "转码失败：没有产出文件"
fi
rm -rf "$T"
echo
echo "==== 图片库 ===="
python3 - "$D" <<'EOF'
import sys, os
sys.path.insert(0, os.path.join(sys.argv[1], "app"))
try:
    import img_gdk
    print("gdk-pixbuf:", "可用" if img_gdk.available() else "不可用")
except Exception as exc:
    print("gdk-pixbuf 检测失败:", exc)
EOF
echo "==== 完 ===="
