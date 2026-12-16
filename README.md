# FileToolbox

English · [中文](README.zh-CN.md)

A single-file, offline file toolbox for Windows and Linux. No installer, no Python required, no network calls.

Made by **ZACRE** · izacre@163.com

> The interface ships in Chinese and English. Switch with the **EN / 中** button in the top-right corner; the first launch follows your system language and the choice is remembered.

## Download

Grab the build for your system from the [Releases](../../releases) page.

| File | Platform | How to run |
|---|---|---|
| `FileToolbox.exe` | Windows 7 SP1 / 8.1 / 10 / 11 (x64) | Double-click. A window opens, drag files straight into it. |
| `FileToolbox-1.2.5-linux-x86_64.tar.xz` | Linux x86_64 (glibc 2.17+) | Unpack, then run `start.sh`. |
| `filetoolbox_1.2.5_loongarch64.deb` | 麒麟 / LoongArch64 | `sudo dpkg -i filetoolbox_1.2.5_loongarch64.deb` |

Everything needed is inside the file: Python runtime (Windows 3.8 / Linux 3.12), ffmpeg, Pillow, 7-Zip — no installs, no network.

On Windows 7 / 8, the Universal C Runtime (KB2999226) must already be installed — it ships with any machine that has run Windows Update since 2015. Windows 10 / 11 include it.

Nothing is written outside your user profile, and nothing is registered system-wide. Delete the file and every trace is gone.

## What it does

- **Bilingual UI (v1.2.1+)** — the interface speaks English or Chinese, one button in the top right. Reports and generated file names follow the same switch.
- **Batch rename** — rules made of `{name} {n} {ext} {date} {parent}`, with a live preview before anything is touched. Also renames from a name list in Excel.
- **Batch create folders** — one name per line, or from an Excel column, or with `{1-12}` style ranges.
- **Archive / extract** — zip built in; 7z via 7-Zip or Bandizip's `bz.exe`; rar extraction only (creation is WinRAR-only, everywhere).
- **Encrypted vault** — a folder locked into a single `.fvault` with AES-256. Lose the password and it is gone; there is no recovery backdoor.
- **Folder scan + CSV manifest** — relative paths, sizes, timestamps, optional SHA-256, so you can prove a handover is byte-for-byte intact.
- **Document compare** — two Word / Excel / PDF files in, one diff report out. Word reports line numbers, Excel reports `Sheet!Cell`, PDF reports page and line; old value red, new value green.
- **Image to text** — uses the OCR component already present in Windows 10/11. No third-party engine, no download, no upload. Hidden on Linux and on trimmed Windows builds where the component is missing.
- **Text encoding fix** — detects the encoding of dropped files and rewrites them in place.
- **Split / merge PDF, images to PDF, audio and video conversion** — all local, via bundled binaries.
- **Chinese / English interface** — one click to switch, remembered between runs.

## How it is built

The executable is a thin native shell (WebView2 on Windows) with a compressed payload appended to the end of the file. On first launch it unpacks a portable Python runtime plus the web UI into `%LOCALAPPDATA%\FileToolbox\<version>` and reuses it afterwards.

The local server binds only to `127.0.0.1` (port 8765, incrementing if taken). Every request must carry the token from the generated `url.txt`, so other local processes cannot drive it.

```
filetool.py        all backend logic
app/               web UI (html / js / css) + local server
pylibs/            bundled dependencies (pypdf, pypinyin, openpyxl, et_xmlfile)
.build/
  host.cpp         Windows shell: WebView2 host, custom close dialog, tray icon
  host.rc          icon and version resource
  launcher.c       bootstrap: unpack payload, start server, open window
  build_gui.py     builds the Windows exe (cross-compiled with zig)
  build_linux.py   builds the Linux .run
  runtime/         portable Python 3.8 (Windows) / 3.12 (Linux), bundled — no system Python needed
  wv2/             WebView2 headers and import library
```

## Building

The version string lives in exactly one place — `filetool.py`:

```python
VERSION = "1.2"
```

The build scripts read it and write it into the exe's file properties, the UI header and the Linux package name. Do not edit the version anywhere else.

Windows exe (cross-compiled on Linux, requires `zig`):

```bash
cd .build
rm -f host.res
python3 build_gui.py
```

Linux single-file bundle:

```bash
python3 .build/build_linux.py
```

## Limitations worth knowing

- **Creating rar archives is WinRAR-only.** No third-party tool can do it, Bandizip included. File associations have nothing to do with archive capability.
- OCR is a Windows-only page; the engine ships with the OS.
- The vault has no password recovery. That is the point, but it is also the risk.
- Release binaries are not code-signed, so Windows SmartScreen may show a warning on first run.

## License

MIT — see [LICENSE](LICENSE).
