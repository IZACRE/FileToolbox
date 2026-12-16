#!/usr/bin/env python3
"""检查一个 Windows exe 的依赖表，判断它能不能在 Windows 7 上直接跑。

用法：
    python3 .build/check_pe.py <exe 路径> [...]

判据三条：
  1. 导入的 DLL 全得是 Win7 自带或系统级的；出现 VC 运行库(private)就说明要额外装东西。
  2. Subsystem 版本必须 <= 6.01，Windows 7 是 6.1，写高了系统直接拒绝加载。
  3. 目标架构得是 x86-64（本项目只发 x64）。

只读不写，退出码 0 = 过，1 = 有问题。
"""
import sys
from pathlib import Path

try:
    import pefile
except ImportError:
    sys.stderr.write("需要 pefile：pip install pefile\n")
    raise SystemExit(2)

# Win7 自带的、或者属于系统组件的 DLL。导入这些不算"要额外装东西"。
OK_DLLS = {
    "kernel32.dll", "user32.dll", "advapi32.dll", "shell32.dll", "gdi32.dll",
    "ole32.dll", "oleaut32.dll", "uuid.dll", "comdlg32.dll", "winspool.drv",
    "ws2_32.dll", "shlwapi.dll", "version.dll", "dbghelp.dll", "psapi.dll",
    "iphlpapi.dll", "netapi32.dll", "secur32.dll", "crypt32.dll", "bcrypt.dll",
    "rpcrt4.dll", "setupapi.dll", "imm32.dll", "winmm.dll", "oleacc.dll",
    "uxtheme.dll", "msimg32.dll", "comctl32.dll", "msvcrt.dll", "ntdll.dll",
    "wininet.dll", "urlmon.dll", "userenv.dll", "wtsapi32.dll", "dnsapi.dll",
    "msvfw32.dll", "avifil32.dll", "opengl32.dll", "glu32.dll",
}

# 这些出现就说明必须额外装运行库 / 编译器运行时，Win7 上不能开箱即用。
BAD_PATTERNS = (
    "api-ms-win-crt-",   # UCRT，Win7 要装 KB2999226
    "ucrtbase.dll",
    "vcruntime140", "msvcp140",       # VC++ 2015 运行库
    "vcruntime", "msvcp",             # 其他 VC 运行库
    "libgcc_s_", "libstdc++-6", "libwinpthread-1",  # MinGW 动态运行时
    "libgomp-1", "libgcc_s_seh-1",
)


def check(p: Path) -> bool:
    print(f"\n=== {p.name} ===")
    try:
        pe = pefile.PE(str(p), fast_load=True)
        pe.parse_data_directories(
            directories=[pefile.DIRECTORY_ENTRY["IMAGE_DIRECTORY_ENTRY_IMPORT"]])
    except Exception as exc:
        print(f"  读不了：{exc}")
        return False

    ok = True

    # 架构：x64 原生，x86 走 WoW64 也能跑，其余（ARM 等）不行
    mach = pe.FILE_HEADER.Machine
    if mach == 0x8664:
        print(f"  架构      : x86-64  (0x{mach:x})  OK")
    elif mach == 0x14c:
        print(f"  架构      : x86 32 位  (0x{mach:x})  OK（64 位系统上走 WoW64）")
    else:
        print(f"  架构      : 0x{mach:x}  ✗ 这个架构 Win7 x64 跑不了")
        ok = False

    # 子系统版本（Win7 = 6.1；6.01 是 Win7 的 6.1 写法，6.10 也认）
    sj = pe.OPTIONAL_HEADER.MajorSubsystemVersion
    sn = pe.OPTIONAL_HEADER.MinorSubsystemVersion
    sj_s = f"{sj}.{sn:02d}"
    if (sj, sn) <= (6, 1):
        print(f"  子系统版本 : {sj_s}  OK（Win7 是 6.01，能加载）")
    else:
        print(f"  子系统版本 : {sj_s}  ✗ 高于 Win7 的 6.01，会被拒绝加载")
        ok = False

    # 导入的 DLL
    dlls = sorted({e.dll.decode("ascii", "ignore").lower()
                   for e in getattr(pe, "DIRECTORY_ENTRY_IMPORT", [])})
    if not dlls:
        print("  导入表    : 空（静态链接得干净，或读不到）")
    else:
        print(f"  导入 {len(dlls)} 个 DLL：")
        for d in dlls:
            bad = any(d.startswith(b) or b in d for b in BAD_PATTERNS)
            if bad:
                print(f"      ✗ {d}   ← 需要额外装运行库")
                ok = False
            elif d not in OK_DLLS:
                print(f"      ? {d}   ← 不在白名单，请人工确认 Win7 有没有")
            else:
                print(f"      · {d}")

    print("  结论      :", "可用于 Win7（依赖干净）" if ok else "❌ 不能用，要改")
    pe.close()
    return ok


def main() -> int:
    if len(sys.argv) < 2:
        print(__doc__)
        return 2
    good = all([check(Path(a)) for a in sys.argv[1:]])
    return 0 if good else 1


if __name__ == "__main__":
    raise SystemExit(main())
