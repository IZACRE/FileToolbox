# 龙芯 LoongArch64 自包含 Python 运行时 · 真机验证清单

> 目的：龙芯机器不装 Python 也能跑 FileToolbox。云端是 x86_64，**无法交叉编译也无法运行
> loongarch64 程序**，下面每一步都必须在龙芯真机（或 LoongArch64 模拟器）上执行并记录结果，
> 验证通过前 `build_deb.py` 的 `Depends: python3` 保持不变，不打最终包、不推 Release。

## 0. 先摸清目标机环境（必做）

在龙芯机器上执行，把结果记下来：

```sh
uname -m                 # 应为 loongarch64 / loong64
ldd --version            # 看 glibc 主版本号；方案 A 要求 ≥ 2.36
cat /etc/os-release      # 发行版：Loongnix / 麒麟 / Debian-loong64 / 其他
python3 --version 2>/dev/null || echo "系统无 python3"
```

- glibc < 2.36：方案 A 大概率起不来，直接走方案 B 或 C。
- 系统已经有可用 python3：可先跑现状包验证功能，再决定是否做自包含。

## 1. 方案 A：第三方便携 Python（首选，先验这条）

来源：`bjia56/portable-python`（Apache-2.0，个人第三方维护，需自行评估可信度）。
已核实 release 资产里真实存在 loongarch64 包：

```
headless（无 tkinter，体积小，本工具用浏览器/GTK 窗口，够用）:
https://github.com/bjia56/portable-python/releases/download/cpython-v3.12.13-build.0/python-headless-3.12.13-linux-loongarch64.zip

full（带 tkinter，备用）:
https://github.com/bjia56/portable-python/releases/download/cpython-v3.12.13-build.0/python-full-3.12.13-linux-loongarch64.zip
```

### 1.1 解包到程序目录的 runtime/

以解包到绿色包目录为例（deb 打包时由 `build_deb.py` 放到 `/opt/FileToolbox-<ver>/runtime`）：

```sh
mkdir -p /opt/FileToolbox-test/runtime
cd /opt/FileToolbox-test/runtime
unzip -q python-headless-3.12.13-linux-loongarch64.zip
ls bin/python3.*          # 确认解释器在位
```

### 1.2 逐级验证（每步不过就停下记录报错）

```sh
# ① 解释器能不能起
./bin/python3.12 --version

# ② 标准库是否齐全（我们用到的模块）
./bin/python3.12 - <<'EOF'
import argparse, atexit, base64, contextlib, csv, difflib, hashlib, hmac, io, json
import os, pathlib, re, shutil, struct, subprocess, sys, tempfile, threading, time
import zipfile, zlib, http.server, socket, secrets, urllib.parse, webbrowser, traceback
import xml.etree.ElementTree as ET, ctypes, unicodedata
print("stdlib OK")
EOF

# ③ 纯 Python 第三方库能否导入（pylibs 随包）
./bin/python3.12 - <<'EOF'
import sys, os
sys.path.insert(0, "/opt/FileToolbox-test/pylibs")
for m in ("openpyxl", "xlrd", "pypdf", "et_xmlfile", "typing_extensions"):
    __import__(m); print("OK", m)
EOF

# ④ 跑核心功能：校对 + 对比（用工程里的夹具或随便一份 docx/xlsx/txt）
cd /opt/FileToolbox-test
./runtime/bin/python3.12 -E -s filetool.py proofread <某份.docx或.xlsx或.txt> --out /tmp/校对.docx
./runtime/bin/python3.12 -E -s filetool.py compare <a> <b> --style report
```

### 1.3 通过判据

- ①②③④ 全部成功，无 `ImportError` / `OSError: ... glibc_2.36 not found` / 段错误。
- 记录：Python 版本、glibc 版本、各步输出、机器型号与系统。

### 1.4 风险点

- **glibc 2.36 下限**：老 Loongnix 若 glibc 偏低，解释器加载即失败，报错会带 `version GLIBC_2.36 not found`。
- **第三方可信度**：非官方构建，上线前建议核对 release 的 sha256（release 页资产旁有 `sha256`）。
- **headless 无 tkinter**：本工具不依赖 tkinter；若以后加原生 GUI 弹窗要换 full 版。

## 2. 方案 B：剥离龙芯发行版自带 Python（备选，A 不过再用）

从目标机同架构的发行版包里解出 python3 运行时，收进 `runtime/`：

- Loongnix：龙芯官方 pypi 镜像 `lpypi.loongnix.cn`；系统源里的 `python3` 包。
- Debian 非官方 loong64 端口：`python3` / `python3.13` 包。
- Alpine edge loongarch64：**musl libc，不能和 glibc 龙芯机混用**，只在确认目标机是 musl 环境时用。

思路（以 deb 为例，在 x86 上解包取文件、再拷到龙芯机验）：

```sh
apt download python3 python3.13        # 或对应版本
mkdir -p py3-extract && dpkg-deb -x python3*.deb py3-extract/
# 把 py3-extract/usr/bin/python3.*、lib/python3.*、libpython3.*.so 归置到 runtime/
```

要点：
- glibc/ABI 必须和目标机一致，剥离后在真机上跑 1.2 的逐级验证。
- 发行版 Python 默认带 site-packages，注意别把 x86 的包一起带过去。

## 3. 方案 C：降级依赖系统 Python（兜底现状）

保持现在 `build_deb.py` 的 `Depends: python3 (>=3.8)`，`start.sh` 找不到包内 runtime 时
回退系统 python3。这是兜底，**不满足"没装 Python 也能用"**，仅在 A、B 都跑不通时保留，
并在界面/说明里写明"龙芯环境需系统 Python3"。

## 4. 验证通过后的接入动作（再做，现在不动）

1. 把验证通过的便携 Python 归置到 `.build/debwork/loong_pack/runtime`（gitignore 构建资产，不进源码库）。
2. `build_deb.py` 打包时把 `runtime/` 放进 `/opt/FileToolbox-<ver>/runtime`；`Depends` 去掉 `python3`。
3. `start.sh` 已改为优先 `runtime/bin/python3.*`、缺失回退系统（本轮已改，无 runtime 时不影响现状）。
4. 真机起窗口、跑一遍改名/对比/校对/压缩/保险柜，再打 deb。

## 5. 未决记录

- 待真机确认：方案 A 包在目标 glibc 上能否加载；headless 标准库覆盖是否足够。
- 待确认：龙芯机是否自带 GTK/WebKit2（独立窗口），缺失时浏览器兜底是否可用。
- 云端结论一律不算数，以龙芯真机输出为准。
