#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""打 LoongArch64 .deb（麒麟等龙芯机）。

- 程序装到 /opt/FileToolbox-<VER>/，/usr/bin/filetoolbox 按版本号取最新目录。
- 龙芯音视频内核（ffbin/fflib/入口脚本）不随源码进仓库，放在
  .build/debwork/loong_pack（gitignore 的构建资产）。
- 依赖系统 python3>=3.8；纯 Python 库随包。
- 云端是 x86，这里只能做组装与结构校验；龙芯真机能否起窗口要在真机验证。
"""
import os
import re
import shutil
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
BUILD = ROOT / ".build"
APP = ROOT / "app"
PYLIBS = ROOT / "pylibs"
LOONG = BUILD / "debwork" / "loong_pack"
STAGE = BUILD / "debwork" / "stage"

# 不进 deb 的运行期状态文件、以及仓库里那份 x86_64 的 ffmpeg（龙芯内核在 loong_pack 里）
SKIP_NAMES = {"instance.lock", "url.txt", "lang.txt", "drop.txt",
               "boot.log", "ffmpeg", "ffprobe"}


def _py_version():
    m = re.search(r'^VERSION\s*=\s*"([0-9.]+)"',
                  (ROOT / "filetool.py").read_text(encoding="utf-8"), re.M)
    return m.group(1) if m else "0.0"


def _is_cache(p: Path) -> bool:
    return "__pycache__" in p.parts or p.suffix == ".pyc"


def _copy_app(dst: Path):
    dst.mkdir(parents=True, exist_ok=True)
    for p in sorted(APP.rglob("*")):
        if _is_cache(p) or p.name in SKIP_NAMES:
            continue
        rel = p.relative_to(APP)
        if p.is_dir():
            (dst / rel).mkdir(parents=True, exist_ok=True)
            continue
        t = dst / rel
        t.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(p, t)
    # 龙芯内核覆盖：ffbin/fflib + ffmpeg/ffprobe 入口脚本
    if LOONG.is_dir():
        base = LOONG / "app"
        for p in sorted(base.rglob("*")):
            if _is_cache(p):
                continue
            rel = p.relative_to(base)
            if p.is_dir():
                (dst / rel).mkdir(parents=True, exist_ok=True)
                continue
            t = dst / rel
            t.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(p, t)


def main():
    ver = _py_version()
    prog = STAGE / "opt" / f"FileToolbox-{ver}"
    if STAGE.exists():
        shutil.rmtree(STAGE)

    _copy_app(prog / "app")

    # 纯 Python 库
    libs = prog / "pylibs"
    libs.mkdir(parents=True, exist_ok=True)
    for name in ("et_xmlfile", "openpyxl", "docx", "pypdf", "typing_extensions.py"):
        src = PYLIBS / name
        if not src.exists():
            continue
        if src.is_dir():
            shutil.copytree(src, libs / name,
                            ignore=shutil.ignore_patterns("__pycache__", "*.pyc"))
        else:
            shutil.copy2(src, libs / name)

    for name in ("filetool.py", "LICENSE", "README.md", "start.sh", "自检.sh"):
        src = ROOT / name
        if src.is_file():
            shutil.copy2(src, prog / name)

    # ---- DEBIAN 元数据 ----
    deb = STAGE / "DEBIAN"
    deb.mkdir(parents=True)
    installed_kb = sum(f.stat().st_size for f in STAGE.rglob("*") if f.is_file()) // 1024

    control = (
        f"Package: filetoolbox\n"
        f"Version: {ver}\n"
        f"Section: utils\n"
        f"Priority: optional\n"
        f"Architecture: loongarch64\n"
        f"Maintainer: ZACRE <izacre@users.noreply.github.com>\n"
        f"Installed-Size: {installed_kb}\n"
        # 龙芯上没有 lxml 官方轮子，Word 读写（python-docx）要它：
        # 交给系统包 python3-lxml（Loongnix/Debian 系都有），pylibs 里就别再塞 x86_64 的 .so
        f"Depends: python3 (>= 3.8), python3-lxml\n"
        f"Description: FileToolbox 文件工具箱\n"
        f"  批量改名、合并拆分、压缩解压、格式转换、图片处理、加密保险柜。\n"
        f"  自带音视频内核与图片后端，不联网、不装额外组件即可使用。\n"
    )
    (deb / "control").write_text(control, "utf-8")

    postinst = (
        "#!/bin/sh\nset -e\n"
        "# 程序在自身目录放运行标识（单实例锁、地址回传文件），给普通用户写权限。\n"
        "for d in /opt/FileToolbox-*; do\n"
        "  [ -d \"$d\" ] && chmod -R a+rwX \"$d\" 2>/dev/null || true\n"
        "done\n"
        "update-desktop-database /usr/share/applications >/dev/null 2>&1 || true\n"
        "gtk-update-icon-cache -f -t /usr/share/icons/hicolor >/dev/null 2>&1 || true\n"
        "update-icon-caches /usr/share/icons/hicolor >/dev/null 2>&1 || true\n"
        "exit 0\n"
    )
    (deb / "postinst").write_text(postinst, "utf-8")
    (deb / "postinst").chmod(0o755)

    postrm = (
        "#!/bin/sh\nset -e\n"
        "for d in /opt/FileToolbox-*; do\n"
        "  [ -d \"$d\" ] && rm -rf \"$d\" 2>/dev/null || true\n"
        "done\n"
        "update-desktop-database /usr/share/applications >/dev/null 2>&1 || true\n"
        "gtk-update-icon-cache -f -t /usr/share/icons/hicolor >/dev/null 2>&1 || true\n"
        "exit 0\n"
    )
    (deb / "postrm").write_text(postrm, "utf-8")
    (deb / "postrm").chmod(0o755)

    # ---- 启动器：取版本号最高的 /opt/FileToolbox-*，避免写死旧版本目录 ----
    bin_d = STAGE / "usr" / "bin"
    bin_d.mkdir(parents=True, exist_ok=True)
    wrapper = (
        "#!/bin/sh\nset -e\n"
        "D=$(ls -d /opt/FileToolbox-* 2>/dev/null | sort -V | tail -1)\n"
        "[ -n \"$D\" ] || { echo \"未找到 /opt/FileToolbox-* 安装目录\" >&2; exit 1; }\n"
        "exec \"$D/start.sh\" \"$@\"\n"
    )
    (bin_d / "filetoolbox").write_text(wrapper, "utf-8")
    (bin_d / "filetoolbox").chmod(0o755)

    # ---- 图标：菜单/任务栏按 Icon=filetoolbox 找它，缺了就显示成系统默认齿轮 ----
    try:
        import sys as _sys
        _sys.path.insert(0, str(PYLIBS))
        from PIL import Image as _Image
        _im = _Image.open(BUILD / "icon_master.png").convert("RGBA")
        _n = 0
        for _s in (256, 128, 64, 48, 32):
            _d = STAGE / "usr" / "share" / "icons" / "hicolor" / f"{_s}x{_s}" / "apps"
            _d.mkdir(parents=True, exist_ok=True)
            _im.resize((_s, _s), _Image.LANCZOS).save(_d / "filetoolbox.png")
            _n += 1
        print(f"图标已放入 hicolor：{_n} 个尺寸（256/128/64/48/32）")
    except Exception as exc:
        raise SystemExit(f"图标生成失败，先别打包：{exc}")

    # ---- 桌面入口 ----
    app_d = STAGE / "usr" / "share" / "applications"
    app_d.mkdir(parents=True, exist_ok=True)
    desktop = (
        "[Desktop Entry]\n"
        "Type=Application\n"
        "Name=文件工具箱\n"
        "Name[en]=FileToolbox\n"
        "Comment=批量改名、压缩解压、格式转换、图片处理\n"
        "Comment[en]=Rename, archive, convert, image tools\n"
        "Exec=/usr/bin/filetoolbox\n"
        "Icon=filetoolbox\n"
        "StartupWMClass=FileToolbox\n"
        "Terminal=false\n"
        "StartupNotify=true\n"
        "Categories=Utility;FileTools;\n"
        "Keywords=file;rename;convert;archive;\n"
    )
    (app_d / "filetoolbox.desktop").write_text(desktop, "utf-8")

    out = Path(os.environ.get("FTB_DEB_OUT") or ROOT / f"filetoolbox_{ver}_loongarch64.deb")
    subprocess.run(["dpkg-deb", "--build", str(STAGE), str(out)], check=True)
    print(f"完成：{out}  {out.stat().st_size / 1048576:.1f} MB")


if __name__ == "__main__":
    main()
