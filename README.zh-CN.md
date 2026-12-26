# FileToolbox v2.3

[English](README.md) · 中文

跨平台文件工具箱 · 制作人 ZACRE · izacre@163.com

单文件、不装东西、全程不联网。Windows 解压就用，Linux 一个 `.run`，麒麟龙芯一个 `.deb`。

## 下载

到 [Releases](../../releases) 页面取对应平台的包。

| 文件 | 平台 | 用法 |
|---|---|---|
| `FileToolbox-win-x64.zip` | Windows 8.1 / 10 / 11 x64 | 解压，双击 `FileToolbox.exe` |
| `FileToolbox-2.3-win7-x64.zip` | Windows 7 SP1 x64 | 解压，双击 `FileToolbox.exe` |
| `FileToolbox-2.3-linux-x86_64.run` | Linux x86_64（glibc 2.17+） | `chmod +x` 后运行 |
| `filetoolbox_2.3_loongarch64.deb` | 麒麟 / LoongArch64 | `sudo dpkg -i filetoolbox_2.3_loongarch64.deb` |

需要的都在这一个包里：Python 运行时、ffmpeg、Pillow、7-Zip、PDF 与 Office 解析库。不用装 Python，也不用另装运行库（Windows 包已带 UCRT，Win7 不需要再补 KB2999226）。

只往自己的用户目录写东西，不往系统里塞任何注册项。删掉文件夹就干净了。

## 能做什么

- **批量改名** —— `{name} {n} {ext} {date} {parent}` 拼规则，先出预览再动手；也能按 Excel 名单改。
- **批量建文件夹** —— 一行一个名字，或从 Excel 一列来，或写 `{1-12}` 这种区间。
- **压缩 / 解压** —— zip 内置；7z 走 7-Zip 或 Bandizip 的 `bz.exe`；rar 只能解，不能打。
- **加密保险柜** —— 文件夹锁成一枚 `.fvault`，AES-256。密码丢了就是丢了，没有后门。
- **文件夹扫描 + CSV 清单** —— 相对路径、大小、时间，可选 SHA-256，用来证明交接前后一字不差。
- **校对 / 对比** —— 一份看错字、序号、空格、单位等；两份看改动。结果在弹窗里逐条改，点完成才出一份带「（已校对）」的副本。支持撤销、恢复、还原；一键重排序号只顺当前看的那张表。
- **装订检测** —— 页间距三档、四向装订、严格 / 宽松两种判法，可导出 Excel。
- **图片分组** —— 按标题、表头、版式三条线索互相印证，把乱序扫描件按组改名；支持文件夹。
- **表格互填 / 回填** —— Word 表与 Excel 之间对拷，合并表头会自己还原。
- **文字识别** —— 用 Windows 10/11 自带组件，不装第三方引擎、不联网、不上传。Linux 和精简版 Windows 上没有这一页。
- **编码修复、PDF 拆分合并、图片转 PDF、音视频转格式** —— 全在本地，走随包带的程序。
- **中英界面** —— 右上角一键切，会记住。

## 版本号只改一处

打开 `filetool.py` 第 61 行附近：

```python
VERSION = "2.3"
```

打包脚本会自动把版本号同步到 exe 文件属性（`2.3.0.0`）、界面左下角、Linux 包名。

## 重新打包

Windows（在 Linux 上交叉编译，外壳是 `.build/host.cpp`）：

```bash
python3 .build/build_gui.py                     # FileToolbox-win-x64.zip
FTB_RUNTIME=$PWD/.build/runtime38 FTB_OUT=FileToolbox-2.3-win7-x64.exe \
  FTB_FOLDER=FileToolbox-2.3-win7-x64 FTB_WIN7=1 \
  python3 .build/build_gui.py                   # Win7 用的 3.8 内核版
```

Linux 单文件包：

```bash
python3 .build/build_linux.py     # FileToolbox-<版本>-linux-x86_64.run
```

龙芯 / 麒麟 deb：

```bash
python3 .build/build_deb.py       # filetoolbox_<版本>_loongarch64.deb
```

打包前会先跑 `.build/make_en.py` 生成英文界面：英文页里只要还留着看得见的中文，构建会直接中止。

## 目录

```
filetool.py        全部后端逻辑（压缩、保险柜、校对、对比、改名、建文件夹…）
app/               网页界面
  index.html       页面结构 + 版本说明
  app.src.js       交互源码（现代写法）
  app.js           同上，编译成 ES5 给旧内核用
  i18n.js          中英词条
  style.css        样式
  server.py        本地服务，只监听 127.0.0.1，接口都要 token
  audio.py         音频转格式
  video.py         视频处理
  en/              英文界面（构建时生成，不进仓库）
pylibs/            便携依赖（pypdf / pypdfium2 / openpyxl / python-docx / lxml / xlrd / pypinyin）
.build/
  host.cpp         Windows 外壳（WebView2 + 自绘关闭弹窗 + 托盘）
  host.rc          exe 图标与版本属性
  build_gui.py     打 Windows 包
  build_linux.py   打 .run
  build_deb.py     打龙芯 deb
  make_en.py       生成英文界面并门禁
```

## 结构说明

Windows 包 = 外壳 + 尾部 payload（tar.gz）。启动时把自己解到 `%LOCALAPPDATA%\FileToolbox\<版本>`，之后复用。

服务只监听 `127.0.0.1`，端口从 8765 起，占不到就递增；访问地址带 token 写进 `url.txt`，前端请求都带 `X-Token`。

拖拽通道：启动器把命令行路径写进 `drop.txt`，服务端每 1.2 秒轮询取走。

## 已知边界

- **rar 只有 WinRAR 能创建**。Bandizip 能解 rar，不能打；7z 走 7-Zip 或 Bandizip 的 `bz.exe`。
- 文字识别用 Windows 10/11 自带组件，Linux 和精简版 Windows 上没有这一页。
- 保险柜密码丢了就真打不开，没有后门。
- 超长路径（超过 260 字符）在 Windows 上会自动加长路径前缀；网络盘（UNC）同样处理，但受对方服务器自身的限制。
