#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""构建带界面的单文件版：launcher.exe + 尾部挂 payload.tar.gz。

产物：文件工具箱.exe  —— 双击直接出窗口，没有黑框、不装任何东西。
"""
from __future__ import annotations

import hashlib
import io
import os
import re
import shutil
import subprocess
import sys
import tarfile
import time
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
BUILD = ROOT / ".build"
STAGE = BUILD / "stage_gui"
# 默认打 3.12 内核（Win8.1+）。要打 Win7 用的包，用环境变量换运行时和产物名：
#   FTB_RUNTIME=.build/runtime38 FTB_OUT=FileToolbox-1.3-win7-x64.exe FTB_WIN7=1
RT_DIR = Path(os.environ["FTB_RUNTIME"]) if os.environ.get("FTB_RUNTIME") else BUILD / "runtime"
OUT_EXE = ROOT / (os.environ.get("FTB_OUT") or "FileToolbox.exe")
LAUNCHER_SRC = BUILD / "host.cpp"
WV2 = BUILD / "wv2"
MAGIC = 0x3142544659585A4C            # 必须和 launcher.c 里的 PAYLOAD_MAGIC 对上
NOTE = """文件工具箱 5.0.0
=================

双击 文件工具箱.exe 就会打开界面。第一次启动会把自己解到
%LOCALAPPDATA%\\FileToolbox\\1，之后每次都直接用，不重复解。

界面上能干的：
  窗口是程序自己的窗口，文件可以直接拖进窗口里用
  （拖到 exe 图标上也一样），拖进来会自动跳到该去的那一页。
  批量改名   用 {name} {n} {ext} {date} {parent} 拼规则，改之前先看预览
  批量建文件夹  一行一个，{1-12} 自动展开
  解压       zip / 7z / rar / tar.gz
  加密保险柜  一个文件夹锁成一个 .fvault，密码丢了就真没了

全程不联网，没有后台进程，关掉窗口就结束。
"""

ZIG = Path.home() / ".local/lib/python3.12/site-packages/ziglang/zig"


def log(msg):
    print(f"  {msg}")

def _py_version():
    """版本号只认 filetool.py 里的 VERSION，别处一律跟着它走。"""
    m = re.search(r'^VERSION\s*=\s*"([0-9.]+)"', (ROOT / "filetool.py").read_text(encoding="utf-8"), re.M)
    if not m:
        raise SystemExit("filetool.py 里找不到 VERSION")
    return m.group(1)


def sync_version():
    """打包前把 host.rc 的 exe 属性版本对齐，省得改了界面忘了改属性。"""
    ver = _py_version()
    parts = [int(x) for x in ver.split(".")]
    while len(parts) < 4:
        parts.append(0)
    quad = ",".join(str(x) for x in parts[:4])
    dot = ".".join(str(x) for x in parts)
    rc = BUILD / "host.rc"
    s = rc.read_text(encoding="utf-8")
    new = re.sub(r"FILEVERSION\s+[0-9, ]+", f"FILEVERSION {quad}", s)
    new = re.sub(r"PRODUCTVERSION\s+[0-9, ]+", f"PRODUCTVERSION {quad}", new)
    new = re.sub(r'"FileVersion",\s*"[0-9.]+"', f'"FileVersion", "{dot}"', new)
    new = re.sub(r'"ProductVersion",\s*"[0-9.]+"', f'"ProductVersion", "{dot}"', new)
    if new != s:
        rc.write_text(new, encoding="utf-8")
        log(f"版本号已写进 exe 属性：{dot}")
    return ver


def find_zig():
    # FTB_ZIG 可指定别的 zig：0.11 及更早的 mingw 走 msvcrt，外壳不再依赖 UCRT，
    # 这样 Win7 不用装 KB2999226 也能双击起来（0.12+ 的 mingw 已改成 UCRT）。
    if os.environ.get("FTB_ZIG"):
        p = Path(os.environ["FTB_ZIG"])
        if p.exists():
            return p
        raise SystemExit(f"FTB_ZIG 指向的 zig 不存在：{p}")
    if ZIG.exists():
        return ZIG
    import shutil as sh
    p = sh.which("zig")
    if p:
        return Path(p)
    raise SystemExit("找不到 zig，没法编 exe")


def make_en():
    """生成 app/en（静态英文页），必须在塞进 payload 之前跑。"""
    import subprocess as sp
    r = sp.run([sys.executable, str(BUILD / "make_en.py")], capture_output=True, text=True)
    if r.returncode != 0:
        raise SystemExit("生成英文界面失败：\n" + (r.stderr or r.stdout))
    print(r.stdout.rstrip())



def transpile_es5(path):
    """把现代 JS 降到 ES5（IE11 目标）。找不到 babel 就原样保留并提示。"""
    import subprocess
    babel = BUILD.parent.parent / ".build-tmp" / "bt2" / "node_modules" / ".bin" / "babel"
    if not Path(path).exists():
        return
    if not Path(babel).exists():
        log(f"  ! 没找到 babel，{Path(path).name} 保持现代写法")
        return
    cfg = BUILD.parent.parent / ".build-tmp" / "bt2" / "babel.config.json"
    subprocess.run([str(babel), str(path), "-o", str(path),
                    "--config-file", str(cfg)], check=True,
                   stdout=subprocess.DEVNULL)
    log(f"  {Path(path).name} 已降到 ES5")

def build_cn_app_js():
    """中文界面脚本从 app.src.js 现生成，别用仓库里那份旧的 —— 改源码忘记同步是常事。"""
    import subprocess
    babel = BUILD.parent.parent / ".build-tmp" / "bt2" / "node_modules" / ".bin" / "babel"
    cfg = BUILD.parent.parent / ".build-tmp" / "bt2" / "babel.config.json"
    src = ROOT / "app" / "app.src.js"
    dst = ROOT / "app" / "app.js"
    if not babel.exists():
        raise SystemExit("缺少 babel，无法生成 ES5 界面脚本")
    subprocess.run([str(babel), str(src), "-o", str(dst), "--config-file", str(cfg)],
                   check=True, stdout=subprocess.DEVNULL)
    log(f"  app.js 由 app.src.js 现生成（{dst.stat().st_size//1024} KB）")


def stage_files():
    """组装运行目录：runtime / pylibs / filetool.py / app/"""
    if STAGE.exists():
        shutil.rmtree(STAGE)
    STAGE.mkdir(parents=True)

    # 运行时：Windows 嵌入版 Python，直接取 .build/runtime（或用 FTB_RUNTIME 指到别的版本）
    rt_src = RT_DIR
    if not (rt_src / "python.exe").exists():
        raise SystemExit(f"缺少 {rt_src}/python.exe（Windows 嵌入运行时）")
    shutil.copytree(rt_src, STAGE / "runtime")
    # Win7 包把 UCRT 一起带上：python38.dll 依赖 api-ms-win-crt-*，Win7 系统盘里没有。
    # 放进 runtime/（和 python.exe 同目录）就是微软说的 app-local 私有部署，
    # 不用装 KB2999226，Win10/11 也不会被这层干扰（同名系统 DLL 优先用本目录的）。
    ucrt_src = BUILD / "cand" / "ucrt"
    if os.environ.get("FTB_WIN7") and ucrt_src.is_dir():
        n = 0
        for d in sorted(ucrt_src.glob("*.dll")):
            shutil.copy2(d, STAGE / "runtime" / d.name)
            n += 1
        if n < 40:
            raise SystemExit(f"UCRT 只找到 {n} 个 DLL，不够，别打残缺包")
        log(f"UCRT 已随包：{n} 个 DLL（Win7 免装 KB2999226）")
    log(f"运行时已解出：{len(list(STAGE.rglob('*')))} 个条目")

    shutil.copy2(ROOT / "filetool.py", STAGE / "filetool.py")

    # 纯 Python 库：表格(openpyxl/et_xmlfile)
    libs0 = STAGE / "pylibs"
    libs0.mkdir(exist_ok=True)
    for name in ("openpyxl", "et_xmlfile"):
        src = ROOT / "pylibs" / name
        if not src.is_dir():
            raise SystemExit(f"缺少 pylibs/{name}")
        shutil.copytree(src, libs0 / name,
                        ignore=shutil.ignore_patterns("__pycache__", "*.pyc"))
    # 自带的解压小工具：7zr 解 7z，UnRAR 解 rar，从此不要求系统装 7-Zip / WinRAR
    tool_src = BUILD / "x86work" / "tools"
    tool_dst = STAGE / "tool"
    tool_dst.mkdir(exist_ok=True)
    for name in ("7zr.exe", "UnRAR.exe"):
        src = tool_src / name
        if not src.is_file():
            raise SystemExit(f"缺少自带解压工具 {src}")
        shutil.copy2(src, tool_dst / name)
    log("自带解压工具：7zr.exe + UnRAR.exe")
    note = NOTE.replace("文件工具箱 5.0.0", f"文件工具箱 {_py_version()}")
    if os.environ.get("FTB_WIN7"):
        note += ("\nWindows 7：这个包从 Win7 SP1 一直用到 Win11，什么都不用装。\n"
                 "  UCRT（通用 C 运行库）已经放进包里了，不用装 KB2999226，\n"
                 "  也不用装任何 Visual C++ 运行库。Win7 只要求 SP1 且是 64 位。\n")
    (STAGE / "使用说明.txt").write_text(note, "utf-8")

    # 界面内核：窗口靠它渲染，启动时从缓存目录加载
    shutil.copy2(WV2 / "WebView2Loader.dll", STAGE / "WebView2Loader.dll")

    app_dst = STAGE / "app"
    app_dst.mkdir()
    # 整个 app 目录搬过去，不再手写文件名清单。
    # 写死清单的教训：新增的 style.flat.css 就被漏了，打出来的包静默少文件。
    _app_src = ROOT / "app"
    for _p in sorted(_app_src.iterdir()):
        _n = _p.name
        if _n in ("instance.lock", "url.txt", "lang.txt", "en", "tool",
                  "ffmpeg", "ffprobe", "fflib", "__pycache__"):
            continue          # 运行时产物与外部引擎单独处理
        if _p.is_file():
            shutil.copy2(_p, app_dst / _n)
    # 英文界面是打包时生成好的静态页，不是运行时翻的
    # 英文页同样是现代写法，打包前降到 ES5，老内核才能跑
    transpile_es5(ROOT / "app" / "en" / "app.js")

    en_src = ROOT / "app" / "en"
    if en_src.is_dir():
        shutil.copytree(en_src, app_dst / "en", dirs_exist_ok=True)

    # 文字识别：Windows 只用系统自带的那一套（Win10/11 的 OCR 组件）。
    # 不随包带第三方引擎：Win7 上没有系统组件，这一项就不提供，界面里写明原因。

    # PDF 引擎：用仓库里锁定的 pypdf（3.17，兼容 Python 3.8），不要用本机装的新版
    src_pdf = ROOT / "pylibs" / "pypdf"
    if not src_pdf.is_dir():
        raise SystemExit("缺少 pylibs/pypdf，PDF 功能会缺引擎")
    libs = STAGE / "pylibs"
    libs.mkdir(exist_ok=True)
    dst = libs / "pypdf"
    if dst.exists():
        shutil.rmtree(dst)
    shutil.copytree(src_pdf, dst,
                    ignore=shutil.ignore_patterns("__pycache__", "*.pyc"))
    te = ROOT / "pylibs" / "typing_extensions.py"      # pypdf 在 3.10 以下要它
    if te.is_file():
        shutil.copy2(te, libs / "typing_extensions.py")
    log(f"PDF 引擎已放入 pylibs/pypdf（{len(list(dst.rglob('*.py')))} 个文件）")

    # 注：外壳(host.exe)由 zig 编译。0.12+ 的 mingw 链 UCRT（api-ms-win-crt-*），
    # 而外壳在解压前就要被系统加载，包里的 DLL 那时还取不到 → Win7 会起不来。
    # 所以打全平台包时用 FTB_ZIG 指到 zig 0.11：它链的是 msvcrt.dll，Win7 自带。
    # 运行时那层的 UCRT 已经在上面随 runtime/ 一起部署了（app-local）。

    # 注：以前这里还塞过 pypinyin（恢复码备份表里有一列拼音），
    # 那一列早去掉了，filetool.py 也不 import 它，删掉省 1MB 和无用告警。

    # 音频内核：libsndfile 1.2，自带 MP3 编码器，2.3MB 顶掉整个 ffmpeg
    sf = BUILD / "libsndfile_x64.dll"
    if not sf.exists():
        raise SystemExit("缺少 libsndfile_x64.dll，音频转格式没法做")
    shutil.copy2(sf, app_dst / "libsndfile_x64.dll")

    # 视频内核：精简 ffmpeg（12MB，只留常用容器 + h264/aac/vp9/opus）
    ff = BUILD / "ffmpeg.exe"
    if not ff.exists():
        raise SystemExit("缺少 ffmpeg.exe，视频转格式没法做")
    shutil.copy2(ff, app_dst / "ffmpeg.exe")
    log("界面文件已放入 app/")

    # 一定要有 python.exe，否则解压完也跑不起来
    py = STAGE / "runtime" / "python.exe"
    if not py.exists():
        raise SystemExit("运行时里没有 runtime/python.exe")
    return py


def make_payload() -> tuple[Path, int]:
    """打成 tar.gz。用 tgz 是因为 Windows 10 1803+ 自带 tar.exe，
    解压这一环连一行 C 代码都不用写。"""
    out = BUILD / "payload.tar.gz"
    if out.exists():
        out.unlink()
    t0 = time.time()
    with tarfile.open(out, "w:gz", compresslevel=6) as tf:
        for p in sorted(STAGE.rglob("*")):
            tf.add(p, arcname=str(p.relative_to(STAGE)).replace("\\", "/"),
                   recursive=False)
    log(f"payload 打好：{out.stat().st_size/1048576:.1f} MB，{time.time()-t0:.1f} 秒")
    return out, out.stat().st_size


def build_launcher() -> Path:
    exe = BUILD / "host.exe"
    res = BUILD / "host.res"
    ico = BUILD / "app.ico"
    rc = BUILD / "host.rc"
    if not res.exists() or (ico.exists() and res.stat().st_mtime < ico.stat().st_mtime) or \
            (rc.exists() and res.stat().st_mtime < rc.stat().st_mtime):
        r = subprocess.run([str(find_zig()), "rc", str(rc), str(res)],
                           capture_output=True, text=True)
        if r.returncode != 0:
            print(r.stdout[-2000:], r.stderr[-2000:])
            raise SystemExit("资源编译失败")
        log("图标资源已编好")
    deps = [LAUNCHER_SRC, res, BUILD / "miniz" / "ftunpack.h"] + list((WV2 / "include").glob("*.h")) + list((BUILD / "miniz").glob("*.[ch]"))
    if exe.exists() and all(exe.stat().st_mtime >= d.stat().st_mtime for d in deps):
        log(f"宿主没改过，直接用现成的（{exe.stat().st_size/1024:.1f} KB）")
        return exe
    mz = BUILD / "miniz"
    cmd = [str(find_zig()), "c++", "-target", "x86_64-windows-gnu", "-Os",
           "-DUNICODE", "-D_UNICODE", "-DMINIZ_NO_STDIO", "-DMINIZ_NO_ARCHIVE_APIS",
           "-Wl,--subsystem,windows",
           "-I", str(WV2 / "include"), "-I", str(mz),
           "-o", str(exe), str(LAUNCHER_SRC),
           str(mz / "miniz.c"), str(mz / "miniz_tinfl.c"), str(mz / "miniz_tdef.c"),
           str(res),
           "-lc++",
           "-lole32", "-loleaut32", "-luuid", "-luser32", "-ladvapi32",
           "-lshell32", "-lshlwapi", "-lgdi32"]
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode != 0:
        print(r.stdout[-2000:], r.stderr[-2000:])
        raise SystemExit("宿主编译失败")
    log(f"宿主编好：{exe.stat().st_size/1024:.1f} KB")
    return exe


def assemble(exe: Path, payload: Path):
    """exe + payload + 8 字节长度 + 8 字节标记"""
    data = bytearray(exe.read_bytes())
    data += payload.read_bytes()
    data += len(payload.read_bytes()).to_bytes(8, "little")
    data += MAGIC.to_bytes(8, "little")
    OUT_EXE.write_bytes(data)
    return len(data)


def verify(path: Path):
    d = path.read_bytes()
    pe = int.from_bytes(d[0x3c:0x40], "little")
    sub = int.from_bytes(d[pe + 0x5c:pe + 0x5e], "little")
    length = int.from_bytes(d[-16:-8], "little")
    magic = int.from_bytes(d[-8:], "little")
    ok_magic = magic == MAGIC
    ok_len = length == len(d) - (len(d) - length) and length < len(d)
    body_end = len(d) - 16 - length
    tail_ok = d[body_end:body_end + 2] == b"\x1f\x8b"      # gzip 头
    print(f"\n  产物      : {path.name}")
    print(f"  大小      : {len(d)/1048576:.1f} MB")
    print(f"  PE 子系统 : {sub}（2 = GUI，双击不弹黑框）")
    print(f"  payload   : {length/1048576:.1f} MB  标记{'对' if ok_magic else '错'}  "
          f"gzip头{'对' if tail_ok else '错'}")
    assert sub == 2 and ok_magic and tail_ok, "产物结构不对"


def main():
    ver = sync_version()
    print(f"构建界面版  v{ver}")
    find_zig()
    make_en()
    build_cn_app_js()
    stage_files()
    payload, size = make_payload()
    exe = build_launcher()
    total = assemble(exe, payload)
    verify(OUT_EXE)
    print(f"  完成：{OUT_EXE}  {total/1048576:.1f} MB")


if __name__ == "__main__":
    main()
