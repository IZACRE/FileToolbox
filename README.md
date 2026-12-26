# FileToolbox

English · [中文](README.zh-CN.md)

A single-file, offline file toolbox for Windows and Linux. No installer, no Python required, no network calls.

Made by **ZACRE** · izacre@163.com

> The interface ships in Chinese and English. Switch with the **EN / 中** button in the top-right corner; the first launch follows your system language and the choice is remembered.

## Download

Grab the build for your system from the [Releases](../../releases) page.

| File | Platform | How to run |
|---|---|---|
| `FileToolbox-win-x64.zip` | Windows 8.1 / 10 / 11 (x64) | Unpack, then double-click `FileToolbox.exe`. |
| `FileToolbox-2.3-win7-x64.zip` | Windows 7 SP1 (x64) | Unpack, then double-click `FileToolbox.exe`. |
| `FileToolbox-2.3-linux-x86_64.run` | Linux x86_64 (glibc 2.17+) | `chmod +x`, then run it. |
| `filetoolbox_2.3_loongarch64.deb` | 麒麟 / LoongArch64 | `sudo dpkg -i filetoolbox_2.3_loongarch64.deb` |

Everything needed is inside the package: Python runtime, ffmpeg, Pillow, 7-Zip, PDF and Office parsing libraries — no installs, no network.

No runtime library to add on Windows: the package carries the UCRT itself, so Windows 7 SP1 needs no KB2999226 either.

Nothing is written outside your user profile, and nothing is registered system-wide. Delete the file and every trace is gone.

## What it does

- **Bilingual UI (v1.2.1+)** — the interface speaks English or Chinese, one button in the top right. Reports and generated file names follow the same switch.
- **Batch rename** — rules made of `{name} {n} {ext} {date} {parent}`, with a live preview before anything is touched. Also renames from a name list in Excel.
- **Batch create folders** — one name per line, or from an Excel column, or with `{1-12}` style ranges.
- **Archive / extract** — zip built in; 7z via 7-Zip or Bandizip's `bz.exe`; rar extraction only (creation is WinRAR-only, everywhere).
- **Encrypted vault** — a folder locked into a single `.fvault` with AES-256. Lose the password and it is gone; there is no recovery backdoor.
- **Folder scan + CSV manifest** — relative paths, sizes, timestamps, optional SHA-256, so you can prove a handover is byte-for-byte intact.
- **Proofread / compare** — one file in and it looks for wrong characters, broken numbering, stray spaces and unit mismatches; two files in and it shows what changed. Results open in a dialog, you fix them one by one, and a copy marked (proofread) is written only when you press Done. Undo, redo and reset included; renumbering only touches the table in view.
- **Binding check** — three gutter sizes, four binding sides, strict or lenient verdicts, optional Excel export.
- **Page grouping** — title, header and layout evidence cross-checked to rename a shuffled scan batch; folders accepted.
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
  build_gui.py     builds the Windows package
  build_linux.py   builds the Linux .run
  build_deb.py     builds the LoongArch64 .deb
  make_en.py       generates the English UI and gates the build
  runtime/         portable Python 3.8 (Windows) / 3.12 (Linux), bundled — no system Python needed
  wv2/             WebView2 headers and import library
```

## Building

The version string lives in exactly one place — `filetool.py`:

```python
VERSION = "2.3"
```

The build scripts read it and write it into the exe's file properties, the UI header and the Linux package name. Do not edit the version anywhere else.

Windows package (cross-compiled on Linux):

```bash
python3 .build/build_gui.py        # FileToolbox-win-x64.zip

FTB_RUNTIME=$PWD/.build/runtime38 FTB_OUT=FileToolbox-2.3-win7-x64.exe \
  FTB_FOLDER=FileToolbox-2.3-win7-x64 FTB_WIN7=1 \
  python3 .build/build_gui.py      # 3.8 core for Windows 7
```

Linux single-file bundle:

```bash
python3 .build/build_linux.py      # FileToolbox-<version>-linux-x86_64.run
```

LoongArch64 / Kylin .deb:

```bash
python3 .build/build_deb.py        # filetoolbox_<version>_loongarch64.deb
```

## Limitations worth knowing

- **Creating rar archives is WinRAR-only.** No third-party tool can do it, Bandizip included. File associations have nothing to do with archive capability.
- OCR is a Windows-only page; the engine ships with the OS.
- The vault has no password recovery. That is the point, but it is also the risk.
- Paths longer than 260 characters are handled with the extended-length prefix on Windows; UNC shares work the same way but remain bound by the server's own limits.
- Release binaries are not code-signed, so Windows SmartScreen may show a warning on first run.

## License

MIT — see [LICENSE](LICENSE).
