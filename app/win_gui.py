#!/usr/bin/env python3
"""独立窗口：用系统自带的 GTK + WebKit 把界面装进自己的窗口里。

界面还是那套 HTML，只是不再往浏览器里塞，而是一个有标题栏、有任务栏图标的
独立程序窗口 —— 和 Windows 版看起来一样。

系统上这两个组件（python3-gi、gir1.2-webkit2）只要有一个不在，本程序立刻以
非 0 退出，由 start.sh 改用浏览器打开，不会停在“打不开”上。
"""
import os
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)

EXIT_NO_GUI = 3      # 没有图形环境或没有窗口组件
EXIT_NO_SERVER = 4   # 后端没起来


def _bail(code, msg):
    if msg:
        sys.stderr.write(msg + "\n")
    raise SystemExit(code)


def _load_gtk():
    """拿到 Gtk 与 WebKit2；拿不到就退出，交给调用方降级。"""
    try:
        import gi
    except Exception:
        _bail(EXIT_NO_GUI, "没有 python3-gi，改用浏览器打开")
    try:
        gi.require_version("Gtk", "3.0")
    except Exception:
        _bail(EXIT_NO_GUI, "没有 GTK3，改用浏览器打开")
    last = ""
    for ver in ("4.0", "4.1"):
        try:
            gi.require_version("WebKit2", ver)
            from gi.repository import Gtk, WebKit2
            return Gtk, WebKit2
        except Exception as exc:
            last = str(exc)
    _bail(EXIT_NO_GUI, "没有 WebKit2 组件（%s），改用浏览器打开" % last)


def _start_server():
    """后台拉起 server.py，从它的第一行输出里拿到带 token 的地址。"""
    cmd = [sys.executable, "-E", "-s", os.path.join(HERE, "server.py"), "--no-browser"]
    proc = subprocess.Popen(
        cmd, cwd=ROOT, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL,
        text=True, bufsize=1,
    )
    url = ""
    for _ in range(400):
        line = proc.stdout.readline()
        if not line:
            break
        line = line.strip()
        if line.startswith("http://"):
            url = line
            break
    return proc, url


def main():
    if not (os.environ.get("DISPLAY") or os.environ.get("WAYLAND_DISPLAY")):
        _bail(EXIT_NO_GUI, "没有图形环境，改用浏览器打开")

    Gtk, WebKit2 = _load_gtk()

    proc, url = _start_server()
    if not url:
        try:
            proc.kill()
        except Exception:
            pass
        _bail(EXIT_NO_SERVER, "后端没有起来，改用浏览器打开")

    # 任务栏按这个名字找 .desktop 的图标，不设的话会显示成 py 的默认图标
    try:
        from gi.repository import GLib
        GLib.set_prgname("FileToolbox")
        GLib.set_application_name("文件工具箱")
    except Exception:
        pass

    win = Gtk.Window()
    win.set_title("文件工具箱 FileToolbox")
    try:
        win.set_wmclass("FileToolbox", "FileToolbox")
    except Exception:
        pass
    win.set_default_size(1200, 820)
    win.set_position(Gtk.WindowPosition.CENTER)
    icon = os.path.join(HERE, "icon.png")
    if os.path.exists(icon):
        try:
            win.set_icon_from_file(icon)
        except Exception:
            pass

    try:
        view = WebKit2.WebView()
        view.load_uri(url)
        win.add(view)
        win.show_all()
    except Exception as exc:
        try:
            proc.kill()
        except Exception:
            pass
        _bail(EXIT_NO_GUI, "窗口没画出来（%s），改用浏览器打开" % exc)

    def _bye(*_):
        try:
            proc.terminate()
        except Exception:
            pass
        Gtk.main_quit()

    win.connect("destroy", _bye)
    try:
        Gtk.main()
    finally:
        try:
            proc.terminate()
        except Exception:
            pass
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except SystemExit:
        raise
    except Exception as exc:  # 任何意外都让调用方降级，不要卡死
        sys.stderr.write("窗口版异常：%s\n" % exc)
        sys.exit(EXIT_NO_GUI)
