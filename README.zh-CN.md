# FileToolbox v1.2

[English](README.md) · 中文

跨平台文件工具箱 · 制作人 ZACRE · izacre@163.com

单文件、不装东西、全程不联网。Windows 一个 exe，Linux 一个 tar.xz（麒麟龙芯另有一个 deb）。

## 直接拿走的成品

`发布/` 里两个文件：

| 文件 | 平台 | 用法 |
|---|---|---|
| `FileToolbox.exe` | Windows 10/11 | 双击打开窗口，文件直接拖进去 |
| `FileToolbox-1.2.5-linux-x86_64.tar.xz` | Linux x86_64 | 解开后执行 `start.sh` |
| `filetoolbox_1.2.5_loongarch64.deb` | 麒麟 / LoongArch64 | `sudo dpkg -i filetoolbox_1.2.5_loongarch64.deb` |

## 版本号只改一处

打开 `filetool.py` 第 61 行附近：

```python
VERSION = "1.2"
```

打包脚本会自动把版本号同步到：exe 文件属性（`1.2.0.0`）、界面左上角、Linux 包名。

## 重新打包

Windows exe（在 Linux 上交叉编译，需要 zig）：

```bash
cd .build
rm -f host.res
python3 build_gui.py          # 产物 ../FileToolbox.exe
```

Linux 单文件包：

```bash
python3 .build/build_linux.py # 产物 FileToolbox-<版本>-linux-x86_64.run
```

`host.rc` 不用手动改，构建前会按 `filetool.py` 的版本号同步。

## 目录

```
filetool.py        全部后端逻辑（压缩、保险柜、对比、OCR、改名、建文件夹…）
app/               网页界面
  index.html       页面结构 + 版本说明弹窗
  app.js           交互
  style.css        样式
  server.py        本地服务，只监听 127.0.0.1，接口都要 token
  audio.py         音频转格式
  video.py         视频处理
pylibs/            便携依赖（pypdf / pypinyin / openpyxl / et_xmlfile）
.build/
  host.cpp         Windows 外壳（WebView2 + 自绘关闭弹窗 + 托盘）
  host.rc          exe 图标与版本属性
  launcher.c       引导（解 payload → 起服务 → 开窗口）
  build_gui.py     打 exe
  build_linux.py   打 .run
  wv2/             WebView2 头文件与导入库
  runtime/         自带 Python（Windows 3.8 / Linux 3.12），不依赖系统 Python
  py-embed.zip     打进 payload 的 Python 运行时
  ffmpeg.exe       音视频转码
  libsndfile_x64.dll  MP3 编解码
发布/              打好的成品
```

## 结构说明

exe = 外壳 + 尾部 payload（tar.gz）。启动时把自己解到 `%LOCALAPPDATA%\FileToolbox\<版本>`，之后复用。

服务只监听 `127.0.0.1`，端口从 8765 起，占不到就递增；访问地址带 token 写进 `url.txt`，前端请求都带 `X-Token`。

拖拽通道：启动器把命令行路径写进 `drop.txt`，服务端每 1.2 秒轮询取走。

## 已知边界

- **rar 只有 WinRAR 能创建**。Bandizip 能解 rar，不能打；7z 走 7-Zip 或 Bandizip 的 `bz.exe`。
- 文件关联设置和打包能力无关，只用来反查软件装在哪。
- 文字识别用 Windows 10/11 自带组件，Linux 和精简版 Windows 上没有这一页。
- 保险柜密码丢了就真打不开，没有后门。
