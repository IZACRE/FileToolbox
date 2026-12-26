// 文件工具箱 · 启动器
//
// 这个 exe 只有一个任务：把自己尾巴上挂着的运行时解出来，然后拉起界面。
// 界面和后端都在 Python 里，改界面不用重编这个文件。
//
// 刻意不用 Win32 自绘窗口：那样的界面又丑又难改，还容易白屏。这里用 Edge 的
// 应用模式打开本地页面（没有地址栏、没有标签页，看起来就是一个应用）。
//
// 文件布局：  [PE 头 + 本程序] [payload.tar.gz] [uint64 长度] [uint64 标记]

#include <windows.h>
#include <gdiplus.h>
#include <stdio.h>
#include <stdarg.h>
#include <stdlib.h>
#include <string.h>
#include <io.h>
#include <fcntl.h>

// REFIID 是引用，GUID 结构体没有 ==，不能比地址；必须按内容 memcmp
static bool iid_eq(REFIID a, REFIID b) {
    return memcmp(&a, &b, sizeof(IID)) == 0;
}

#define PAYLOAD_MAGIC  0x3142544659585A4CULL   // "LZXYFTB1" 反写，只是个别名而已
#define APP_VER        L"1"
#define TITLE          L"FileToolbox"

static void diag(const wchar_t *fmt, ...);

static void fail(const wchar_t *fmt, ...) {
    wchar_t buf[1024];
    va_list ap;
    va_start(ap, fmt);
    _vsnwprintf_s(buf, _countof(buf), _TRUNCATE, fmt, ap);
    va_end(ap);
    // 先落日志：错误弹窗可能被主窗口挡住，日志里得能查到原因
    diag(L"FAIL: %s", buf);
    MessageBoxW(NULL, buf, TITLE, MB_ICONERROR | MB_OK);
    ExitProcess(1);
}

// 拖到图标上的文件/文件夹：Windows 把路径拼在命令行里给我（BAT 里的 %1 就是它）。
// 这里只做一件事——原样抄下来，解析交给 Python，省得在 C 里跟引号较劲。
static BOOL drop_paths(wchar_t *out, size_t cap) {
    wchar_t *cl = GetCommandLineW();
    if (!cl) return FALSE;
    wchar_t *p = cl;
    if (*p == L'"') { p++; while (*p && *p != L'"') p++; if (*p) p++; }
    else { while (*p && *p != L' ' && *p != L'\t') p++; }
    while (*p == L' ') p++;
    if (!*p) { out[0] = 0; return FALSE; }
    wcsncpy_s(out, cap, p, _TRUNCATE);
    return TRUE;
}

static void write_utf8_file(const wchar_t *path, const wchar_t *text) {
    int n = WideCharToMultiByte(CP_UTF8, 0, text, -1, NULL, 0, NULL, NULL);
    if (n <= 1) return;
    char *buf = (char *)malloc((size_t)n);
    if (!buf) return;
    if (!WideCharToMultiByte(CP_UTF8, 0, text, -1, buf, n, NULL, NULL)) {
        free(buf);
        return;
    }
    HANDLE h = CreateFileW(path, GENERIC_WRITE, 0, NULL, CREATE_ALWAYS,
                           FILE_ATTRIBUTE_NORMAL, NULL);
    if (h != INVALID_HANDLE_VALUE) {
        DWORD w = 0;
        WriteFile(h, buf, (DWORD)strlen(buf), &w, NULL);
        CloseHandle(h);
    }
    free(buf);
}

static BOOL dir_exists(const wchar_t *p) {
    DWORD a = GetFileAttributesW(p);
    return a != INVALID_FILE_ATTRIBUTES && (a & FILE_ATTRIBUTE_DIRECTORY);
}

static BOOL file_exists(const wchar_t *p) {
    DWORD a = GetFileAttributesW(p);
    return a != INVALID_FILE_ATTRIBUTES && !(a & FILE_ATTRIBUTE_DIRECTORY);
}

static void mkdirs(const wchar_t *path) {
    wchar_t tmp[MAX_PATH * 2];
    wcsncpy_s(tmp, _countof(tmp), path, _TRUNCATE);
    for (wchar_t *p = tmp + 3; *p; ++p) {
        if (*p == L'\\') {
            *p = 0;
            CreateDirectoryW(tmp, NULL);
            *p = L'\\';
        }
    }
    CreateDirectoryW(tmp, NULL);
}

// 探一个目录是否真的可写（建目录再落一个临时文件，失败就算不可写）。
static BOOL dir_writable(const wchar_t *dir) {
    if (GetFileAttributesW(dir) == INVALID_FILE_ATTRIBUTES) {
        mkdirs(dir);
        if (GetFileAttributesW(dir) == INVALID_FILE_ATTRIBUTES) return FALSE;
    }
    wchar_t t[MAX_PATH * 2];
    _snwprintf_s(t, _countof(t), _TRUNCATE, L"%s\\.ftb_wtest", dir);
    HANDLE h = CreateFileW(t, GENERIC_WRITE, 0, NULL, CREATE_NEW,
                            FILE_ATTRIBUTE_NORMAL, NULL);
    if (h == INVALID_HANDLE_VALUE) return FALSE;
    CloseHandle(h);
    DeleteFileW(t);
    return TRUE;
}

// 把自身尾部那段 payload 复制成一个临时文件
// 读尾巴上记的 payload 长度——它一变就说明 exe 换了内容，缓存必须重建
static unsigned long long payload_len(const wchar_t *self) {
    HANDLE in = CreateFileW(self, GENERIC_READ, FILE_SHARE_READ, NULL,
                            OPEN_EXISTING, FILE_ATTRIBUTE_NORMAL, NULL);
    if (in == INVALID_HANDLE_VALUE) return 0;
    LARGE_INTEGER size, at;
    unsigned long long tail[2] = {0, 0};
    DWORD got = 0;
    unsigned long long out = 0;
    if (GetFileSizeEx(in, &size) && size.QuadPart >= 32) {
        at.QuadPart = size.QuadPart - 16;
        if (SetFilePointerEx(in, at, NULL, FILE_BEGIN) &&
            ReadFile(in, tail, 16, &got, NULL) && got == 16 && tail[1] == PAYLOAD_MAGIC)
            out = tail[0];
    }
    CloseHandle(in);
    return out;
}

static void rm_tree(const wchar_t *p) {
    wchar_t pat[MAX_PATH * 2];
    _snwprintf_s(pat, _countof(pat), _TRUNCATE, L"%s\\*", p);
    WIN32_FIND_DATAW fd;
    HANDLE h = FindFirstFileW(pat, &fd);
    if (h != INVALID_HANDLE_VALUE) {
        do {
            if (wcscmp(fd.cFileName, L".") == 0 || wcscmp(fd.cFileName, L"..") == 0)
                continue;
            wchar_t sub[MAX_PATH * 2];
            _snwprintf_s(sub, _countof(sub), _TRUNCATE, L"%s\\%s", p, fd.cFileName);
            if (fd.dwFileAttributes & FILE_ATTRIBUTE_DIRECTORY) rm_tree(sub);
            else DeleteFileW(sub);
        } while (FindNextFileW(h, &fd));
        FindClose(h);
    }
    RemoveDirectoryW(p);
}

static BOOL dump_payload(const wchar_t *self, const wchar_t *out) {
    HANDLE in = CreateFileW(self, GENERIC_READ, FILE_SHARE_READ, NULL,
                            OPEN_EXISTING, FILE_ATTRIBUTE_NORMAL, NULL);
    if (in == INVALID_HANDLE_VALUE) return FALSE;

    LARGE_INTEGER size;
    if (!GetFileSizeEx(in, &size) || size.QuadPart < 32) { CloseHandle(in); return FALSE; }

    LARGE_INTEGER at;
    at.QuadPart = size.QuadPart - 16;
    if (!SetFilePointerEx(in, at, NULL, FILE_BEGIN)) { CloseHandle(in); return FALSE; }

    unsigned long long tail[2] = {0, 0};
    DWORD got = 0;
    if (!ReadFile(in, tail, 16, &got, NULL) || got != 16 ||
        tail[1] != PAYLOAD_MAGIC) {
        CloseHandle(in);
        return FALSE;
    }
    unsigned long long len = tail[0];
    if (len == 0 || len > (unsigned long long)size.QuadPart - 16) { CloseHandle(in); return FALSE; }

    at.QuadPart = size.QuadPart - 16 - (LONGLONG)len;
    if (!SetFilePointerEx(in, at, NULL, FILE_BEGIN)) { CloseHandle(in); return FALSE; }

    HANDLE h = CreateFileW(out, GENERIC_WRITE, 0, NULL, CREATE_ALWAYS,
                           FILE_ATTRIBUTE_NORMAL, NULL);
    if (h == INVALID_HANDLE_VALUE) { CloseHandle(in); return FALSE; }

    char buf[65536];
    unsigned long long left = len;
    BOOL ok = TRUE;
    while (left > 0) {
        DWORD want = (DWORD)(left > sizeof(buf) ? sizeof(buf) : left);
        DWORD n = 0;
        if (!ReadFile(in, buf, want, &n, NULL) || n == 0) { ok = FALSE; break; }
        DWORD w = 0;
        if (!WriteFile(h, buf, n, &w, NULL) || w != n) { ok = FALSE; break; }
        left -= n;
    }
    CloseHandle(h);
    CloseHandle(in);
    return ok;
}

// ---------------------------------------------------------------------------
//  自带解包：gzip + tar 全在本进程里做，不调系统 tar.exe
//  Win10 1803 之前、Win8.1、Win7 都没有 tar.exe，靠它解压会直接失败。
// ---------------------------------------------------------------------------
struct WUnpack {
    wchar_t root[MAX_PATH * 2];
    HANDLE h;
    int files;
    int dirs;
    wchar_t failpath[MAX_PATH * 2];
    DWORD failerr;
};

static void u8_to_w(const char *s, wchar_t *w, int cap) {
    if (cap <= 0) return;
    int n = MultiByteToWideChar(CP_UTF8, 0, s, -1, w, cap);
    if (n <= 0) w[0] = 0;
}

// 逐级建目录，顺带把 / 当分隔符
static void make_dirs_w(const wchar_t *path) {
    wchar_t buf[MAX_PATH * 2];
    wcsncpy_s(buf, _countof(buf), path, _TRUNCATE);
    for (wchar_t *p = buf + 3; *p; p++) {
        if (*p == L'\\' || *p == L'/') {
            wchar_t t = *p;
            *p = 0;
            CreateDirectoryW(buf, NULL);
            *p = t;
        }
    }
    CreateDirectoryW(buf, NULL);
}

static int ws_dir(void *ud, const char *name) {
    WUnpack *u = (WUnpack *)ud;
    wchar_t w[MAX_PATH * 2];
    u8_to_w(name, w, _countof(w));
    if (!w[0]) return 0;
    wchar_t full[MAX_PATH * 2];
    _snwprintf_s(full, _countof(full), _TRUNCATE, L"%s\\%s", u->root, w);
    make_dirs_w(full);
    u->dirs++;
    return 0;
}

static int ws_begin(void *ud, const char *name, unsigned long long size) {
    (void)size;
    WUnpack *u = (WUnpack *)ud;
    wchar_t w[MAX_PATH * 2];
    u8_to_w(name, w, _countof(w));
    wchar_t full[MAX_PATH * 2];
    _snwprintf_s(full, _countof(full), _TRUNCATE, L"%s\\%s", u->root, w);
    wchar_t parent[MAX_PATH * 2];
    wcsncpy_s(parent, _countof(parent), full, _TRUNCATE);
    wchar_t *slash = wcsrchr(parent, L'\\');
    if (slash) {
        *slash = 0;
        make_dirs_w(parent);
    }
    u->h = CreateFileW(full, GENERIC_WRITE, 0, NULL, CREATE_ALWAYS,
                       FILE_ATTRIBUTE_NORMAL, NULL);
    if (u->h == INVALID_HANDLE_VALUE) {
        u->h = NULL;
        wcsncpy_s(u->failpath, _countof(u->failpath), full, _TRUNCATE);
        u->failerr = GetLastError();
        return -1;
    }
    u->files++;
    return 0;
}

static int ws_data(void *ud, const void *data, size_t n) {
    WUnpack *u = (WUnpack *)ud;
    const char *p = (const char *)data;
    while (n > 0) {
        DWORD want = (DWORD)(n > (1u << 20) ? (1u << 20) : n);
        DWORD w = 0;
        if (!WriteFile(u->h, p, want, &w, NULL) || w != want) {
            u->failerr = GetLastError();
            return -1;
        }
        p += w;
        n -= w;
    }
    return 0;
}

static int ws_end(void *ud) {
    WUnpack *u = (WUnpack *)ud;
    if (u->h) {
        CloseHandle(u->h);
        u->h = NULL;
    }
    return 0;
}

#include "ftunpack.h"

// 从自己尾部直接解压到 root。成功返回 TRUE
static BOOL unpack_payload(const wchar_t *self, const wchar_t *root,
                           wchar_t *msg, size_t msgcap) {
    HANDLE in = CreateFileW(self, GENERIC_READ, FILE_SHARE_READ, NULL,
                            OPEN_EXISTING, FILE_ATTRIBUTE_NORMAL, NULL);
    if (in == INVALID_HANDLE_VALUE) {
        _snwprintf_s(msg, msgcap, _TRUNCATE, L"打不开自己（错误码 %lu）", GetLastError());
        return FALSE;
    }
    LARGE_INTEGER size, at;
    unsigned long long tail[2] = {0, 0};
    DWORD got = 0;
    if (!GetFileSizeEx(in, &size) || size.QuadPart < 32) {
        CloseHandle(in);
        _snwprintf_s(msg, msgcap, _TRUNCATE, L"文件长度不对");
        return FALSE;
    }
    at.QuadPart = size.QuadPart - 16;
    if (!SetFilePointerEx(in, at, NULL, FILE_BEGIN) ||
        !ReadFile(in, tail, 16, &got, NULL) || got != 16 || tail[1] != PAYLOAD_MAGIC) {
        CloseHandle(in);
        _snwprintf_s(msg, msgcap, _TRUNCATE, L"没有找到内置数据");
        return FALSE;
    }
    unsigned long long len = tail[0];
    if (len == 0 || len > (unsigned long long)size.QuadPart - 16) {
        CloseHandle(in);
        _snwprintf_s(msg, msgcap, _TRUNCATE, L"内置数据长度不对");
        return FALSE;
    }
    at.QuadPart = size.QuadPart - 16 - (LONGLONG)len;
    if (!SetFilePointerEx(in, at, NULL, FILE_BEGIN)) {
        CloseHandle(in);
        _snwprintf_s(msg, msgcap, _TRUNCATE, L"定位内置数据失败");
        return FALSE;
    }
    int fd = _open_osfhandle((intptr_t)in, _O_RDONLY | _O_BINARY);
    if (fd < 0) {
        CloseHandle(in);
        _snwprintf_s(msg, msgcap, _TRUNCATE, L"内部句柄转换失败");
        return FALSE;
    }
    FILE *fp = _fdopen(fd, "rb");
    if (!fp) {
        _close(fd);
        _snwprintf_s(msg, msgcap, _TRUNCATE, L"打开内置数据流失败");
        return FALSE;
    }

    WUnpack u;
    ZeroMemory(&u, sizeof(u));
    wcsncpy_s(u.root, _countof(u.root), root, _TRUNCATE);

    UnpackSink sink;
    sink.ud = &u;
    sink.dir = ws_dir;
    sink.file_begin = ws_begin;
    sink.file_data = ws_data;
    sink.file_end = ws_end;

    char err[256] = {0};
    int rc = ftunpack::gunzip_tar(fp, &sink, err, sizeof(err));
    fclose(fp);

    if (u.h) { CloseHandle(u.h); u.h = NULL; }
    wchar_t werr[256];
    u8_to_w(err, werr, _countof(werr));
    if (rc == 0) return TRUE;
    if (u.failpath[0])
        _snwprintf_s(msg, msgcap, _TRUNCATE, L"写文件失败（错误码 %lu）：%s",
                     u.failerr, u.failpath);
    else
        _snwprintf_s(msg, msgcap, _TRUNCATE, L"解压失败：%s（文件 %d 个）", werr, u.files);
    return FALSE;
}

static BOOL run_and_wait(const wchar_t *cmd) {
    wchar_t buf[4096];
    wcsncpy_s(buf, _countof(buf), cmd, _TRUNCATE);
    STARTUPINFOW si;
    PROCESS_INFORMATION pi;
    ZeroMemory(&si, sizeof(si));
    si.cb = sizeof(si);
    si.dwFlags = STARTF_USESHOWWINDOW;
    si.wShowWindow = SW_HIDE;
    ZeroMemory(&pi, sizeof(pi));
    if (!CreateProcessW(NULL, buf, NULL, NULL, FALSE, CREATE_NO_WINDOW,
                        NULL, NULL, &si, &pi))
        return FALSE;
    WaitForSingleObject(pi.hProcess, INFINITE);
    DWORD code = 0;
    GetExitCodeProcess(pi.hProcess, &code);
    CloseHandle(pi.hProcess);
    CloseHandle(pi.hThread);
    return code == 0;
}


// ============================================================================
//  以下是真正的宿主窗口：窗口是我们自己的，所以拖进来的文件能拿到真实路径。
//  界面还是那套 HTML，装在 WebView2 里（Win11 自带，不用额外装东西）。
// ============================================================================

#include <objbase.h>
#include <shellapi.h>
#include <shlobj.h>
#include "WebView2.h"

typedef HRESULT (STDAPICALLTYPE *PFN_CREATE_ENV)(
    PCWSTR, PCWSTR, ICoreWebView2EnvironmentOptions *,
    ICoreWebView2CreateCoreWebView2EnvironmentCompletedHandler *);
static PFN_CREATE_ENV g_create_env = nullptr;

static wchar_t g_root[MAX_PATH * 2] = {0};
static HANDLE g_py_proc = nullptr;   // 浏览器模式下由投递窗负责收尾
static bool    g_ui_en = false;   // 界面语言：跟网页那边一致，读 lang.txt
static DWORD   g_t0 = 0;          // 进程启动时刻，diag 每行打相对毫秒

// 拖放进不来的时候，得有个东西能证明是"没到窗口"还是"到了没处理"。
// 每次启动重写，用户把这几行发我就够定位了。
static void diag(const wchar_t *fmt, ...) {
    if (!g_root[0]) return;
    wchar_t path[MAX_PATH * 2];
    _snwprintf_s(path, _countof(path), _TRUNCATE, L"%s\\drag.log", g_root);
    HANDLE f = CreateFileW(path, FILE_APPEND_DATA, FILE_SHARE_READ, NULL,
                           OPEN_ALWAYS, FILE_ATTRIBUTE_NORMAL, NULL);
    if (f == INVALID_HANDLE_VALUE) return;
    wchar_t body[900];
    va_list ap;
    va_start(ap, fmt);
    _vsnwprintf_s(body, _countof(body), _TRUNCATE, fmt, ap);
    va_end(ap);
    wchar_t buf[1024];
    DWORD el = g_t0 ? (GetTickCount64() - g_t0) : 0;
    _snwprintf_s(buf, _countof(buf), _TRUNCATE,
                 L"[+%4ums] %s\r\n", (unsigned)el, body);
    DWORD w = 0;
    WriteFile(f, buf, (DWORD)(wcslen(buf) * sizeof(wchar_t)), &w, NULL);
    CloseHandle(f);
}

static ICoreWebView2Controller *g_ctrl = nullptr;
static ICoreWebView2 *g_view = nullptr;
static ICoreWebView2Environment *g_env = nullptr;
static volatile LONG g_env_ready = 0;    // 环境创建完成（可能早于窗口）
static BOOL g_browser_mode = FALSE;      // 没有 WebView2 时退化成系统浏览器打开
static HINSTANCE g_inst_bm = nullptr;    // 浏览器模式下的实例句柄（消息框用）
static volatile LONG g_ctrl_started = 0;  // 控制器只允许创建一次
static HWND g_hwnd = nullptr;
static const wchar_t *g_url = nullptr;
// 浏览器窗口里打开时给地址带个标记，页面顶部会挂一行说明；不带标记就是内嵌窗口。
static const wchar_t *browser_url(void) {
    static wchar_t buf[1200];
    if (!g_url) return L"";
    wcsncpy(buf, g_url, 1100);
    buf[1100] = 0;
    wcscat(buf, L"&w=browser");
    return buf;
}
static void run_drop_window_thread(HINSTANCE inst);
static BOOL open_modern_browser(const wchar_t *url);

// 首次启动在桌面自建快捷方式；已存在就不重建。失败只记日志，不挡主流程。
static void ensure_desktop_shortcut(const wchar_t *exe_path) {
    wchar_t desk[MAX_PATH * 2] = {0};
    if (SHGetFolderPathW(NULL, CSIDL_DESKTOP, NULL, 0, desk) != S_OK) return;
    wchar_t lnk[MAX_PATH * 2];
    _snwprintf_s(lnk, _countof(lnk), _TRUNCATE, L"%s\\文件工具箱.lnk", desk);
    if (GetFileAttributesW(lnk) != INVALID_FILE_ATTRIBUTES) return;

    IShellLinkW *sl = NULL;
    IPersistFile *pf = NULL;
    HRESULT hr = CoCreateInstance(CLSID_ShellLink, NULL, CLSCTX_INPROC_SERVER,
                                  IID_IShellLinkW, (void **)&sl);
    if (FAILED(hr) || !sl) { diag(L"快捷方式: CoCreateInstance 失败 0x%08X", (unsigned)hr); return; }
    sl->SetPath(exe_path);
    sl->SetIconLocation(exe_path, 0);
    sl->SetDescription(L"文件工具箱 FileToolbox");
    hr = sl->QueryInterface(IID_IPersistFile, (void **)&pf);
    if (FAILED(hr) || !pf) { sl->Release(); diag(L"快捷方式: QueryInterface 失败"); return; }
    hr = pf->Save(lnk, TRUE);
    pf->Release();
    sl->Release();
    diag(L"快捷方式已创建: %s (0x%08X)", lnk, (unsigned)hr);
}

// 没 WebView2 或者核心没建起来：静默换浏览器，不留空窗口、不弹提示。
static void fall_back_to_browser(void) {
    g_browser_mode = TRUE;
    if (g_hwnd) ShowWindow(g_hwnd, SW_HIDE);
    if (g_inst_bm) run_drop_window_thread(g_inst_bm);
    open_modern_browser(browser_url());
}

// 问注册表 App Paths：Chrome / Edge 装在用户目录、装在 D 盘，这里都留了记录。
// 只按 "C:\Program Files" 硬找会漏掉一大半机器，漏了就只能退回普通浏览器标签页。
static BOOL exe_from_app_paths(const wchar_t *exe_name, wchar_t *out, DWORD cch) {
    static const HKEY roots[] = {HKEY_CURRENT_USER, HKEY_LOCAL_MACHINE};
    wchar_t key[512];
    _snwprintf_s(key, _countof(key), _TRUNCATE,
                 L"SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\App Paths\\%s", exe_name);
    for (int i = 0; i < 2; i++) {
        HKEY h = NULL;
        if (RegOpenKeyExW(roots[i], key, 0, KEY_READ | KEY_WOW64_64KEY, &h) != ERROR_SUCCESS)
            continue;
        DWORD type = 0, n = cch * sizeof(wchar_t);
        LONG r = RegQueryValueExW(h, NULL, NULL, &type, (LPBYTE)out, &n);
        RegCloseKey(h);
        if (r != ERROR_SUCCESS || type != REG_SZ) continue;
        // 有的机器把引号一起写进去了
        wchar_t *p = out;
        if (*p == L'"') {
            p++;
            size_t L = wcslen(p);
            if (L && p[L - 1] == L'"') p[L - 1] = 0;
            memmove(out, p, (wcslen(p) + 1) * sizeof(wchar_t));
        }
        if (GetFileAttributesW(out) != INVALID_FILE_ATTRIBUTES) return TRUE;
    }
    return FALSE;
}

// 往候选表里塞一条：环境变量先展开，文件不在就算没这条。
static void push_cand(wchar_t *paths, int *n, int cap, const wchar_t *tpl) {
    if (*n >= cap) return;
    wchar_t buf[MAX_PATH * 2];
    if (!ExpandEnvironmentStringsW(tpl, buf, _countof(buf))) return;
    if (GetFileAttributesW(buf) == INVALID_FILE_ATTRIBUTES) return;
    wchar_t *slot = paths + (size_t)(*n) * (MAX_PATH * 2);
    wcscpy_s(slot, MAX_PATH * 2, buf);
    (*n)++;
}

// 用 Edge / Chrome 打开网址。
// 系统默认浏览器可能是 360、搜狗这类旧内核的东西，界面在那边会散架、按钮也点不动，
// 所以先把 Chrome / Edge 的真实位置问出来，用它的 --app 模式开一个无地址栏的窗口。
static BOOL open_modern_browser(const wchar_t *url) {
    static wchar_t paths[8][MAX_PATH * 2];
    int n = 0;
    // ① 注册表最准：用户级安装（%LOCALAPPDATA%）和换盘安装都记在这里
    if (n < 8 && exe_from_app_paths(L"chrome.exe", paths[n], MAX_PATH * 2)) n++;
    if (n < 8 && exe_from_app_paths(L"msedge.exe", paths[n], MAX_PATH * 2)) n++;
    // ② 常见路径兜底，包括用户目录下那份
    push_cand(&paths[0][0], &n, 8, L"%LOCALAPPDATA%\\Google\\Chrome\\Application\\chrome.exe");
    push_cand(&paths[0][0], &n, 8, L"%ProgramFiles%\\Google\\Chrome\\Application\\chrome.exe");
    push_cand(&paths[0][0], &n, 8, L"%ProgramFiles(x86)%\\Google\\Chrome\\Application\\chrome.exe");
    push_cand(&paths[0][0], &n, 8, L"%LOCALAPPDATA%\\Microsoft\\Edge\\Application\\msedge.exe");
    push_cand(&paths[0][0], &n, 8, L"%ProgramFiles(x86)%\\Microsoft\\Edge\\Application\\msedge.exe");
    push_cand(&paths[0][0], &n, 8, L"%ProgramFiles%\\Microsoft\\Edge\\Application\\msedge.exe");

    for (int i = 0; i < n; i++) {
        const wchar_t *kCand = paths[i];
        if (GetFileAttributesW(kCand) == INVALID_FILE_ATTRIBUTES) continue;
        // 命令行要可写，worker 线程里做一份副本
        size_t need = wcslen(kCand) + wcslen(url) * 2 + 128;
        wchar_t *cmd = (wchar_t *)malloc(need * sizeof(wchar_t));
        if (!cmd) continue;
        // --app 去掉地址栏和标签页，看着就是程序自己的窗口；尺寸按工具窗口来
        swprintf(cmd, need, L"\"%s\" --app=\"%s\" --window-size=1200,820 --window-position=120,60",
                 kCand, url);
        STARTUPINFOW si2;
        PROCESS_INFORMATION pi2;
        ZeroMemory(&si2, sizeof(si2));
        si2.cb = sizeof(si2);
        ZeroMemory(&pi2, sizeof(pi2));
        BOOL ok = CreateProcessW(nullptr, cmd, nullptr, nullptr, FALSE, 0, nullptr, nullptr, &si2, &pi2);
        diag(L"CreateProcess(%s) = %d", kCand, (int)ok);
        free(cmd);
        if (ok) {
            CloseHandle(pi2.hThread);
            CloseHandle(pi2.hProcess);
            return TRUE;
        }
    }
    HINSTANCE r = ShellExecuteW(nullptr, L"open", url, nullptr, nullptr, SW_SHOWNORMAL);
    diag(L"ShellExecute(默认浏览器) 返回 %p", (void *)r);
    return (INT_PTR)r > 32;
}
static double g_dpr = 0.0;         // 网页报上来的真实 devicePixelRatio
static LONG g_last_over_x = -1, g_last_over_y = -1;
static DWORD g_last_over_tick = 0;
static bool g_dpi_aware = false;   // 进程是否真的被系统认成 DPI 感知

static void apply_scale(HWND h);   // 定义在后面，构造函数里要用
static void sync_bounds(HWND h);
static void round_window(HWND h);

// ---------- 把拖进来的路径发给网页 ----------
static void js_escape(const wchar_t *in, wchar_t *out, size_t cap) {
    size_t j = 0;
    for (size_t i = 0; in[i] && j + 8 < cap; i++) {
        wchar_t ch = in[i];
        if (ch == L'\\' || ch == L'"') { out[j++] = L'\\'; out[j++] = ch; }
        else if (ch == L'\n') { out[j++] = L'\\'; out[j++] = L'n'; }
        else out[j++] = ch;
    }
    out[j] = 0;
}

static void send_flag(const wchar_t *json) {
    if (g_view) g_view->PostWebMessageAsJson(json);
}

static void send_drop(HDROP drop, POINT pt, BOOL has_pt) {
    if (g_view) send_flag(L"{\"type\":\"drag-leave\"}");
    UINT n = DragQueryFileW(drop, 0xFFFFFFFF, nullptr, 0);
    diag(L"Drop 命中，文件数=%u", (unsigned)n);
    if (n == 0) return;

    const size_t CAP = 65536;
    wchar_t *json = (wchar_t *)malloc(CAP * sizeof(wchar_t));
    wchar_t *cmd  = (wchar_t *)malloc(CAP * sizeof(wchar_t));
    if (!json || !cmd) { free(json); free(cmd); return; }
    size_t used = 0, cused = 0;
    if (has_pt) {
        used += (size_t)swprintf_s(json + used, CAP - used,
                  L"{\"type\":\"drop\",\"px\":%ld,\"py\":%ld,\"dpr\":%.3f,\"entries\":[",
                  (long)pt.x, (long)pt.y, g_dpr > 0.0 ? g_dpr : 1.0);
    } else {
        used += (size_t)swprintf_s(json + used, CAP - used, L"{\"type\":\"drop\",\"entries\":[");
    }

    for (UINT i = 0; i < n && used + 2048 < CAP; i++) {
        wchar_t path[MAX_PATH * 2];
        if (DragQueryFileW(drop, i, path, _countof(path)) == 0) continue;
        wchar_t esc[MAX_PATH * 2];
        js_escape(path, esc, _countof(esc));
        DWORD attr = GetFileAttributesW(path);
        BOOL isdir = (attr != INVALID_FILE_ATTRIBUTES && (attr & FILE_ATTRIBUTE_DIRECTORY));
        used += (size_t)swprintf_s(json + used, CAP - used,
                                   L"%s{\"path\":\"%s\",\"isdir\":%s}",
                                   i ? L"," : L"", esc, isdir ? L"true" : L"false");
        // 同时按命令行格式累积，写进 drop.txt 让后端轮询兜底
        cused += (size_t)swprintf_s(cmd + cused, CAP - cused, L"\"%s\" ", path);
    }
    if (used + 32 < CAP && g_view) {
        used += (size_t)swprintf_s(json + used, CAP - used, L"]}");
        g_view->PostWebMessageAsJson(json);
    }
    // 兜底通道：后端监听 drop.txt 的 mtime，解析后推给前端轮询
    if (cused > 0) {
        wchar_t df[MAX_PATH * 2];
        _snwprintf_s(df, _countof(df), _TRUNCATE, L"%s\\drop.txt", g_root);
        write_utf8_file(df, cmd);
    }
    free(json);
    free(cmd);
}

// ---------- 浏览器模式下的小投递窗 ----------
// 没有 WebView2 时界面在浏览器里，浏览器拿不到拖进来的真路径。
// 这里留一个原生小窗专门接拖放：Explorer 把路径交给它，写进 drop.txt，
// 后台读到后推给浏览器里的页面，效果和在原生窗口里拖一样。
static LRESULT CALLBACK drop_proc(HWND h, UINT m, WPARAM w, LPARAM l) {
    switch (m) {
    case WM_DROPFILES:
        diag(L"投递窗收到拖放");
        send_drop((HDROP)w, POINT{0, 0}, FALSE);
        return 0;
    case WM_PAINT: {
        PAINTSTRUCT ps;
        HDC dc = BeginPaint(h, &ps);
        RECT rc;
        GetClientRect(h, &rc);
        HBRUSH bg = CreateSolidBrush(RGB(246, 247, 249));
        FillRect(dc, &rc, bg);
        DeleteObject(bg);
        SetBkMode(dc, TRANSPARENT);
        SetTextColor(dc, RGB(16, 24, 32));
        HFONT f1 = CreateFontW(-20, 0, 0, 0, FW_SEMIBOLD, 0, 0, 0, DEFAULT_CHARSET,
                               0, 0, CLEARTYPE_QUALITY, 0, L"Microsoft YaHei");
        HFONT f2 = CreateFontW(-13, 0, 0, 0, FW_NORMAL, 0, 0, 0, DEFAULT_CHARSET,
                               0, 0, CLEARTYPE_QUALITY, 0, L"Microsoft YaHei");
        HGDIOBJ old = SelectObject(dc, f1);
        TextOutW(dc, 24, 34, L"把文件拖到这里", 16);
        SelectObject(dc, f2);
        SetTextColor(dc, RGB(110, 122, 134));
        TextOutW(dc, 24, 66, L"拖进来和拖到界面里效果一样", 26);
        TextOutW(dc, 24, 90, L"关掉这个窗口就退出程序", 22);
        SelectObject(dc, old);
        DeleteObject(f1);
        DeleteObject(f2);
        EndPaint(h, &ps);
        return 0;
    }
    case WM_ERASEBKGND:
        return 1;
    case WM_CLOSE:
        if (g_py_proc) { TerminateProcess(g_py_proc, 0); CloseHandle(g_py_proc); g_py_proc = nullptr; }
        DestroyWindow(h);
        ExitProcess(0);   // 小窗关掉就是退出：别把隐藏的主窗和 Python 留在后台
        return 0;
    case WM_DESTROY:
        PostQuitMessage(0);
        return 0;
    }
    return DefWindowProcW(h, m, w, l);
}

static void run_drop_window(HINSTANCE inst);

static DWORD WINAPI drop_window_thread(void *p) {
    CoInitializeEx(nullptr, COINIT_APARTMENTTHREADED);
    run_drop_window((HINSTANCE)p);
    return 0;
}
static void run_drop_window_thread(HINSTANCE inst) {
    CloseHandle(CreateThread(nullptr, 0, drop_window_thread, (void *)inst, 0, nullptr));
}

static void run_drop_window(HINSTANCE inst) {
    WNDCLASSEXW wc = {0};
    wc.cbSize = sizeof(wc);
    wc.lpfnWndProc = drop_proc;
    wc.hInstance = inst;
    wc.hCursor = LoadCursorW(nullptr, IDC_ARROW);
    wc.hbrBackground = nullptr;
    wc.lpszClassName = L"FTDropWin";
    RegisterClassExW(&wc);
    int w = 360, hgt = 170;
    int sw = GetSystemMetrics(SM_CXSCREEN), sh = GetSystemMetrics(SM_CYSCREEN);
    HWND h = CreateWindowExW(WS_EX_TOPMOST | WS_EX_APPWINDOW, L"FTDropWin", L"FileToolbox 投递口",
                             WS_OVERLAPPED | WS_CAPTION | WS_SYSMENU | WS_MINIMIZEBOX,
                             sw - w - 40, sh - hgt - 80, w, hgt, nullptr, nullptr, inst, nullptr);
    if (!h) return;
    DragAcceptFiles(h, TRUE);
    ShowWindow(h, SW_SHOWNOACTIVATE);
    UpdateWindow(h);
    MSG msg;
    while (GetMessageW(&msg, nullptr, 0, 0)) {
        TranslateMessage(&msg);
        DispatchMessageW(&msg);
    }
}

// ---------- 拖放目标：Windows 把真路径交到这里 ----------
class DropTarget : public IDropTarget {
    LONG ref_ = 1;
public:
    HRESULT STDMETHODCALLTYPE QueryInterface(REFIID riid, void **ppv) override {
        if (!ppv) return E_POINTER;
        if (iid_eq(riid, IID_IUnknown) || iid_eq(riid, IID_IDropTarget)) {
            *ppv = static_cast<IDropTarget *>(this);
            AddRef();
            return S_OK;
        }
        *ppv = nullptr;
        return E_NOINTERFACE;
    }
    ULONG STDMETHODCALLTYPE AddRef() override { return (ULONG)InterlockedIncrement(&ref_); }
    ULONG STDMETHODCALLTYPE Release() override {
        LONG c = InterlockedDecrement(&ref_);
        if (c == 0) delete this;
        return (ULONG)c;
    }
    HRESULT STDMETHODCALLTYPE DragEnter(IDataObject *data, DWORD, POINTL, DWORD *effect) override {
        FORMATETC fe = {CF_HDROP, nullptr, DVASPECT_CONTENT, -1, TYMED_HGLOBAL};
        BOOL ok = (data && data->QueryGetData(&fe) == S_OK);
        *effect = ok ? DROPEFFECT_COPY : DROPEFFECT_NONE;
        if (ok) { send_flag(L"{\"type\":\"drag-enter\"}"); diag(L"DragEnter 收到了"); }
        return S_OK;
    }
    HRESULT STDMETHODCALLTYPE DragOver(DWORD, POINTL ptl, DWORD *effect) override {
        if (*effect & DROPEFFECT_COPY) *effect = DROPEFFECT_COPY;
        // 把"当前拖到哪儿了"告诉页面：页面据此把「按表格改名」那一行点亮，
        // 松开时才知道是想要"当名单"还是"当文件改名"。
        POINT pt = { (LONG)ptl.x, (LONG)ptl.y };
        if (g_hwnd) ScreenToClient(g_hwnd, &pt);
        DWORD now = GetTickCount();
        if (now - g_last_over_tick >= 40 && (pt.x != g_last_over_x || pt.y != g_last_over_y)) {
            g_last_over_tick = now; g_last_over_x = pt.x; g_last_over_y = pt.y;
            wchar_t buf[160];
            swprintf_s(buf, L"{\"type\":\"drag-over\",\"px\":%ld,\"py\":%ld,\"dpr\":%.3f}",
                       (long)pt.x, (long)pt.y, g_dpr > 0.0 ? g_dpr : 1.0);
            if (g_view) send_flag(buf);
        }
        return S_OK;
    }
    HRESULT STDMETHODCALLTYPE DragLeave() override {
        send_flag(L"{\"type\":\"drag-leave\"}");
        return S_OK;
    }
    HRESULT STDMETHODCALLTYPE Drop(IDataObject *data, DWORD, POINTL ptl, DWORD *effect) override {
        *effect = DROPEFFECT_NONE;
        if (!data) return S_OK;
        POINT drop_pt = { (LONG)ptl.x, (LONG)ptl.y };
        if (g_hwnd) ScreenToClient(g_hwnd, &drop_pt);
        FORMATETC fe = {CF_HDROP, nullptr, DVASPECT_CONTENT, -1, TYMED_HGLOBAL};
        STGMEDIUM st = {0};
        if (data->GetData(&fe, &st) == S_OK) {
            HDROP drop = (HDROP)GlobalLock(st.hGlobal);
            if (drop) {
                send_drop(drop, drop_pt, TRUE);
                GlobalUnlock(st.hGlobal);
                *effect = DROPEFFECT_COPY;
            }
            ReleaseStgMedium(&st);
        }
        return S_OK;
    }
};

// WebView2 内核窗口铺满客户区，只给主窗口注册时，文件落在内核子窗口上，
// 宿主根本收不到（表现为只有窗口最顶部一条能拖）。递归给每一层子窗口都挂上。
static int g_drop_ticks = 0;
static BOOL CALLBACK register_one_child(HWND c, LPARAM) {
    wchar_t cls[128] = {0};
    GetClassNameW(c, cls, _countof(cls));
    DropTarget *t = new DropTarget();
    HRESULT hr = RegisterDragDrop(c, t);
    if (SUCCEEDED(hr)) {
        diag(L"子窗口 %p [%s] 已挂拖放", (void *)c, cls);
        DragAcceptFiles(c, TRUE);
    } else {
        t->Release();
        // 0x80040101 = DRAGDROP_E_ALREADYREGISTERED，重试时属正常，不刷日志
        if (hr != 0x80040101)
            diag(L"子窗口 %p [%s] 注册拖放失败 0x%08X", (void *)c, cls, (unsigned)hr);
    }
    return TRUE;
}
static void register_drop_children(HWND parent) {
    if (parent) EnumChildWindows(parent, register_one_child, 0);
}

// ---------- WebView2 回调 ----------
class EnvDone : public ICoreWebView2CreateCoreWebView2EnvironmentCompletedHandler {
    LONG ref_ = 1;
public:
    HRESULT STDMETHODCALLTYPE QueryInterface(REFIID, void **ppv) override {
        if (!ppv) return E_POINTER;
        *ppv = static_cast<ICoreWebView2CreateCoreWebView2EnvironmentCompletedHandler *>(this);
        AddRef();
        return S_OK;
    }
    ULONG STDMETHODCALLTYPE AddRef() override { return (ULONG)InterlockedIncrement(&ref_); }
    ULONG STDMETHODCALLTYPE Release() override {
        LONG c = InterlockedDecrement(&ref_);
        if (c == 0) delete this;
        return (ULONG)c;
    }
    HRESULT STDMETHODCALLTYPE Invoke(HRESULT hr, ICoreWebView2Environment *env) override;
};

// 网页推回来的指令：ready / quit / tray
static bool g_page_ready = false;
static bool g_force_close = false;
#define WM_HOST_CMD (WM_APP + 31)

class MsgHandler : public ICoreWebView2WebMessageReceivedEventHandler {
    LONG ref_ = 1;
public:
    HRESULT STDMETHODCALLTYPE QueryInterface(REFIID, void **ppv) override {
        if (!ppv) return E_POINTER;
        *ppv = static_cast<ICoreWebView2WebMessageReceivedEventHandler *>(this);
        AddRef();
        return S_OK;
    }
    ULONG STDMETHODCALLTYPE AddRef() override { return (ULONG)InterlockedIncrement(&ref_); }
    ULONG STDMETHODCALLTYPE Release() override {
        LONG c = InterlockedDecrement(&ref_);
        if (c == 0) delete this;
        return (ULONG)c;
    }
    HRESULT STDMETHODCALLTYPE Invoke(ICoreWebView2 *,
                                     ICoreWebView2WebMessageReceivedEventArgs *args) override {
        if (!args) return S_OK;
        LPWSTR s = nullptr;
        if (FAILED(args->TryGetWebMessageAsString(&s)) || !s) return S_OK;
        if (wcscmp(s, L"ready") == 0) g_page_ready = true;
        else if (wcscmp(s, L"quit") == 0) PostMessageW(g_hwnd, WM_HOST_CMD, 1, 0);
        else if (wcscmp(s, L"tray") == 0) PostMessageW(g_hwnd, WM_HOST_CMD, 2, 0);
        else if (wcscmp(s, L"bubble:1") == 0) PostMessageW(g_hwnd, WM_HOST_CMD, 3, 0);
        else if (wcscmp(s, L"bubble:0") == 0) PostMessageW(g_hwnd, WM_HOST_CMD, 4, 0);
        else if (wcscmp(s, L"drag") == 0) PostMessageW(g_hwnd, WM_HOST_CMD, 5, 0);
        else if (wcscmp(s, L"max") == 0) PostMessageW(g_hwnd, WM_HOST_CMD, 6, 0);
        else if (wcsncmp(s, L"rz:", 3) == 0) {
            // 网页四边留了抓取区，按下就交给系统去缩放（和拖边框一个手感）
            static const wchar_t *K[] = { L"l", L"r", L"t", L"b", L"tl", L"tr", L"bl", L"br" };
            static const UINT H[] = { HTLEFT, HTRIGHT, HTTOP, HTBOTTOM,
                                      HTTOPLEFT, HTTOPRIGHT, HTBOTTOMLEFT, HTBOTTOMRIGHT };
            for (int i = 0; i < 8; i++)
                if (wcscmp(s + 3, K[i]) == 0) { PostMessageW(g_hwnd, WM_HOST_CMD, H[i], 0); break; }
        }
        CoTaskMemFree(s);
        return S_OK;
    }
};

// 网页把 devicePixelRatio 报回来，用它校正边界
class ScriptDone : public ICoreWebView2ExecuteScriptCompletedHandler {
    LONG ref_ = 1;
public:
    HRESULT STDMETHODCALLTYPE QueryInterface(REFIID, void **ppv) override {
        if (!ppv) return E_POINTER;
        *ppv = static_cast<ICoreWebView2ExecuteScriptCompletedHandler *>(this);
        AddRef();
        return S_OK;
    }
    ULONG STDMETHODCALLTYPE AddRef() override { return (ULONG)InterlockedIncrement(&ref_); }
    ULONG STDMETHODCALLTYPE Release() override {
        LONG c = InterlockedDecrement(&ref_);
        if (c == 0) delete this;
        return (ULONG)c;
    }
    HRESULT STDMETHODCALLTYPE Invoke(HRESULT hr, LPCWSTR result) override {
        if (SUCCEEDED(hr) && result) {
            double dpr = _wtof(result);
            if (dpr > 0.4 && dpr < 8.0) {
                g_dpr = dpr;
                sync_bounds(g_hwnd);
            } else {
                diag(L"网页回报的 dpr 不认识：%s", result);
            }
        }
        return S_OK;
    }
};

class CtrlDone : public ICoreWebView2CreateCoreWebView2ControllerCompletedHandler {
    LONG ref_ = 1;
public:
    HRESULT STDMETHODCALLTYPE QueryInterface(REFIID, void **ppv) override {
        if (!ppv) return E_POINTER;
        *ppv = static_cast<ICoreWebView2CreateCoreWebView2ControllerCompletedHandler *>(this);
        AddRef();
        return S_OK;
    }
    ULONG STDMETHODCALLTYPE AddRef() override { return (ULONG)InterlockedIncrement(&ref_); }
    ULONG STDMETHODCALLTYPE Release() override {
        LONG c = InterlockedDecrement(&ref_);
        if (c == 0) delete this;
        return (ULONG)c;
    }
    HRESULT STDMETHODCALLTYPE Invoke(HRESULT hr, ICoreWebView2Controller *ctrl) override {
        diag(L"CtrlDone 控制器回调 hr=0x%08X ctrl=%p", (unsigned)hr, (void *)ctrl);
        if (FAILED(hr) || !ctrl) {
            // 环境在、控制器建不出来（老版本 WebView2 / Win7 常见）：安静换成浏览器
            diag(L"控制器创建失败 hr=0x%08X，改用浏览器", (unsigned)hr);
            g_env_ready = 1;
            if (g_url) fall_back_to_browser();
            else fail(L"界面没起来。请把这台机器的截图发我。");
            return S_OK;
        }
        g_ctrl = ctrl;
        g_ctrl->AddRef();
        g_ctrl->get_CoreWebView2(&g_view);
        // 必须先定好缩放模式和光栅化比例，再给边界。
        // 顺序反了的话 WebView2 按「原始像素」理解边界，125% 缩放屏上
        // 整个网页被放大 1.25 倍，右边按钮被裁掉、底部日志推到屏幕外。
        apply_scale(g_hwnd);
        // 不显式置可见，网页里的输入框点了不出光标、键盘打不进去
        g_ctrl->put_IsVisible(TRUE);
        // 底色刷成不透明白：不然滚动条那条轨道是透明的，会透出桌面/宿主，
        // 看着就是右边一条半透明的亮带。
        {
            ICoreWebView2Controller2 *c2 = nullptr;
            if (SUCCEEDED(g_ctrl->QueryInterface(IID_ICoreWebView2Controller2, (void **)&c2)) && c2) {
                COREWEBVIEW2_COLOR bg;
                bg.A = 255; bg.R = 255; bg.G = 255; bg.B = 255;
                c2->put_DefaultBackgroundColor(bg);
                c2->Release();
            }
        }

        // 关键一步：默认 WebView2 自己会吃掉拖放，网页又拿不到路径，
        // 结果就是"拖进去啥也没有"。关掉它，拖放才会落到我们窗口上。
        // 这个 IID 直接从 WebView2.h 里抄下来写死：
        // 头文件里那个 __declspec(selectany) 在 mingw 下不一定真生成符号，
        // QueryInterface 会静默失败，拖放就一直被网页自己吃掉。
        static const IID IID_CTRL4 =
            {0x97d418d5, 0xa426, 0x4e49, {0xa1, 0x51, 0xe1, 0xa1, 0x0f, 0x32, 0x7d, 0x9e}};
        ICoreWebView2Controller4 *c4 = nullptr;
        HRESULT hq = g_ctrl->QueryInterface(IID_CTRL4, (void **)&c4);
        if (SUCCEEDED(hq) && c4) {
            HRESULT hs = c4->put_AllowExternalDrop(FALSE);
            diag(L"allow-external-drop: qi=0x%08X set=0x%08X", (unsigned)hq, (unsigned)hs);
            c4->Release();
        } else {
            diag(L"allow-external-drop: qi=0x%08X 失败，控件不支持，走备用方案", (unsigned)hq);
        }

        if (g_view) g_view->add_WebMessageReceived(new MsgHandler(), nullptr);
        if (g_view && g_url) g_view->Navigate(g_url);
        // 控制器一就绪就先挂一次，不等 1.8 秒定时器
        register_drop_children(g_hwnd);
        SetTimer(g_hwnd, 2, 1600, NULL);   // 等页面出来再问缩放比
        return S_OK;
    }
};

HRESULT STDMETHODCALLTYPE EnvDone::Invoke(HRESULT hr, ICoreWebView2Environment *env) {
    diag(L"EnvDone 环境回调 hr=0x%08X env=%p", (unsigned)hr, (void *)env);
    if (FAILED(hr) || !env) {
        diag(L"环境创建失败 hr=0x%08X，改走浏览器", (unsigned)hr);
        if (g_url) fall_back_to_browser();
        return S_OK;
    }
    g_env = env;
    env->AddRef();
    InterlockedExchange(&g_env_ready, 1);
    // 环境可能在窗口建好之前就回来了（与 Python 启动并行）：
    // 那时只存环境，等 WinMain 建好窗口再建控制器；窗口已在则立即建。
    if (g_hwnd && InterlockedCompareExchange(&g_ctrl_started, 1, 0) == 0) {
        env->CreateCoreWebView2Controller(g_hwnd, new CtrlDone());
    }
    return S_OK;
}


// ---------- DPI ----------
// 不声明 DPI 感知的话，Windows 会把整个窗口当一张位图拉伸，
// 125%、150% 缩放下字全是糊的。先按 per-monitor V2 声明，
// 再告诉 WebView2 按真实的缩放比重新光栅化。
static void enable_dpi(void) {
    HMODULE u32 = GetModuleHandleW(L"user32.dll");
    if (u32) {
        typedef BOOL (WINAPI *PFN_SetCtx)(HANDLE);
        PFN_SetCtx setctx = (PFN_SetCtx)GetProcAddress(u32, "SetProcessDpiAwarenessContext");
        if (setctx && setctx((HANDLE)-4)) { g_dpi_aware = true; return; }  // PER_MONITOR_AWARE_V2
        typedef BOOL (WINAPI *PFN_Aware)(void);
        PFN_Aware aware = (PFN_Aware)GetProcAddress(u32, "SetProcessDPIAware");
        if (aware && aware()) { g_dpi_aware = true; return; }
    }
}

static UINT host_dpi(HWND h) {
    if (h) {
        HMODULE u32 = GetModuleHandleW(L"user32.dll");
        if (u32) {
            typedef UINT (WINAPI *PFN_GetDpi)(HWND);
            PFN_GetDpi gd = (PFN_GetDpi)GetProcAddress(u32, "GetDpiForWindow");
            if (gd) {
                UINT d = gd(h);
                if (d) return d;
            }
        }
    }
    HDC dc = GetDC(NULL);
    UINT d = dc ? (UINT)GetDeviceCaps(dc, LOGPIXELSX) : 96;
    if (dc) ReleaseDC(NULL, dc);
    return d ? d : 96;
}

// 把窗口客户区同步给 WebView2。
// 只用一条语义：put_Bounds 传 CSS 像素（DIP），WebView2 自己按 DPI 光栅。
// 缩放比优先用网页报上来的 devicePixelRatio —— 那是控件真正在用的值，
// 比自己猜 DPI 靠谱，也不会在两个路径之间来回跳。
static void sync_bounds(HWND h) {
    if (!g_ctrl) return;
    RECT rc;
    GetClientRect(h, &rc);
    // 实测结论：这台机器上 WebView2 把 put_Bounds 当物理像素收，
    // 并且它自己知道系统是 125%，会内部换算成 CSS。
    // 所以这里必须原样传客户区物理值，一个除法都不能做 ——
    // 之前每除一次 1.25，界面就缩一圈，右边缘空出一条。
    RECT d = {0, 0, rc.right - rc.left + 1, rc.bottom - rc.top + 1};
    g_ctrl->put_Bounds(d);
    round_window(h);        // 画面子窗刚变过尺寸，圆角得跟着重裁

    // 只报数不给值，用来确认到底是不是 1:1
    static int once = 0;
    if (once < 3) {
        once++;
        diag(L"bounds 物理 %ldx%ld（网页会自己按 dpr 换成 CSS）",
             (long)(d.right - d.left), (long)(d.bottom - d.top));
    }
}

static void apply_scale(HWND h) {
    sync_bounds(h);
}

// ---------- 右下角通知区（托盘）里那个小图标 ----------
// 收起来之后不留任务栏按钮，只在这个图标堆里待着，点一下再回来。
#define TRAY_ID 7
#define WM_TRAY (WM_APP + 21)
#ifndef NIN_SELECT
#define NIN_SELECT (WM_USER + 0)
#endif
#ifndef NIN_KEYSELECT
#define NIN_KEYSELECT (WM_USER + 1)
#endif

static bool g_tray_on = false;
static NOTIFYICONDATAW g_nid;

static void tray_add(HWND h) {
    if (g_tray_on) return;
    ZeroMemory(&g_nid, sizeof(g_nid));
    g_nid.cbSize = sizeof(NOTIFYICONDATAW);
    g_nid.hWnd = h;
    g_nid.uID = TRAY_ID;
    g_nid.uFlags = NIF_ICON | NIF_MESSAGE | NIF_TIP;
    g_nid.uCallbackMessage = WM_TRAY;
    g_nid.hIcon = (HICON)LoadImageW(GetModuleHandleW(NULL), MAKEINTRESOURCEW(1), IMAGE_ICON,
                                    GetSystemMetrics(SM_CXSMICON),
                                    GetSystemMetrics(SM_CYSMICON), LR_DEFAULTCOLOR);
    if (!g_nid.hIcon) g_nid.hIcon = LoadIconW(NULL, IDI_APPLICATION);
    lstrcpyW(g_nid.szTip, L"FileToolbox · 点一下回到界面");
    g_tray_on = Shell_NotifyIconW(NIM_ADD, &g_nid) != FALSE;
}

static void tray_del() {
    if (!g_tray_on) return;
    Shell_NotifyIconW(NIM_DELETE, &g_nid);
    g_tray_on = false;
}

static void bubble_show(bool on);   // 定义在后面

static void tray_back(HWND h) {
    bubble_show(false);             // 窗口回来了，气泡就收起来
    tray_del();
    ShowWindow(h, SW_RESTORE);
    ShowWindow(h, SW_SHOW);
    SetForegroundWindow(h);
    SetFocus(h);
}

static void tray_menu(HWND h) {
    HMENU m = CreatePopupMenu();
    if (!m) return;
    AppendMenuW(m, MF_STRING, 1, g_ui_en ? L"Open FileToolbox" : L"打开 FileToolbox");
    AppendMenuW(m, MF_SEPARATOR, 0, nullptr);
    AppendMenuW(m, MF_STRING, 2, g_ui_en ? L"Quit" : L"退出");
    POINT pt;
    GetCursorPos(&pt);
    // 不先抢前台，点菜单外面它不会消失（老毛病）
    SetForegroundWindow(h);
    int cmd = (int)TrackPopupMenu(m, TPM_RIGHTBUTTON | TPM_RETURNCMD | TPM_NONOTIFY,
                                  pt.x, pt.y, 0, h, nullptr);
    DestroyMenu(m);
    PostMessageW(h, WM_NULL, 0, 0);
    if (cmd == 1) tray_back(h);
    else if (cmd == 2) { tray_del(); DestroyWindow(h); }
}

#ifndef GET_X_LPARAM
#define GET_X_LPARAM(lp) ((int)(short)LOWORD(lp))
#define GET_Y_LPARAM(lp) ((int)(short)HIWORD(lp))
#endif

// ---------- 关窗之前问一句（自绘小窗，跟主界面一个调子） ----------
static void ui_lang_load() {
    if (!g_root[0]) { g_ui_en = false; return; }
    wchar_t f[MAX_PATH * 2];
    _snwprintf_s(f, _countof(f), _TRUNCATE, L"%s\\lang.txt", g_root);
    HANDLE h = CreateFileW(f, GENERIC_READ, FILE_SHARE_READ | FILE_SHARE_WRITE, NULL,
                           OPEN_EXISTING, FILE_ATTRIBUTE_NORMAL, NULL);
    if (h == INVALID_HANDLE_VALUE) { g_ui_en = false; return; }
    char buf[16] = {0};
    DWORD n = 0;
    ReadFile(h, buf, sizeof(buf) - 1, &n, NULL);
    CloseHandle(h);
    g_ui_en = (n >= 2 && (buf[0] == 'e' || buf[0] == 'E'));
}

static HWND  g_q_dlg = nullptr;
static int   g_q_pick = 0;        // 1 退出  2 缩小到托盘
static int   g_q_hover = 0;       // 1 退出  2 缩小  3 右上角的叉
static UINT  g_q_dpi = 96;
static HFONT g_q_f_btn = nullptr;
static HFONT g_q_f_title = nullptr;
static HFONT g_q_f_body = nullptr;
static RECT  g_q_rc_close{}, g_q_rc_quit{}, g_q_rc_min{}, g_q_rc_card{};
static int   g_q_w = 0, g_q_h = 0;

#define Q_COL_TITLE   RGB(0x1B, 0x21, 0x26)
#define Q_COL_BODY    RGB(0x6B, 0x72, 0x80)
#define Q_COL_PRIMARY RGB(0x0E, 0x6E, 0x62)
#define Q_COL_PRI_HOT RGB(0x0B, 0x5B, 0x51)
#define Q_COL_DANGER   RGB(0xD9, 0x45, 0x5F)
#define Q_COL_DANGER_H RGB(0xB6, 0x38, 0x50)
#define Q_COL_LINE    RGB(0xDC, 0xDF, 0xE4)
#define Q_COL_SOFT    RGB(0xF2, 0xF4, 0xF6)
#define Q_COL_TEXT2   RGB(0x37, 0x41, 0x51)

static int qS(int v, UINT dpi) { return MulDiv(v, (int)dpi, 96); }

static void q_fill(HDC dc, const RECT &r, COLORREF c, int rad) {
    HBRUSH br = CreateSolidBrush(c);
    HPEN pen = CreatePen(PS_SOLID, 1, c);
    HGDIOBJ ob = SelectObject(dc, br), op = SelectObject(dc, pen);
    RoundRect(dc, r.left, r.top, r.right, r.bottom, rad, rad);
    SelectObject(dc, ob);
    SelectObject(dc, op);
    DeleteObject(br);
    DeleteObject(pen);
}

static void q_stroke(HDC dc, const RECT &r, COLORREF c, int rad) {
    HPEN pen = CreatePen(PS_SOLID, 1, c);
    HGDIOBJ op = SelectObject(dc, pen);
    HGDIOBJ ob = SelectObject(dc, GetStockObject(NULL_BRUSH));
    RoundRect(dc, r.left, r.top, r.right, r.bottom, rad, rad);
    SelectObject(dc, ob);
    SelectObject(dc, op);
    DeleteObject(pen);
}

static void q_text(HDC dc, const wchar_t *s, RECT r, COLORREF c, HFONT f, UINT flags) {
    HGDIOBJ of = SelectObject(dc, f);
    SetBkMode(dc, TRANSPARENT);
    SetTextColor(dc, c);
    DrawTextW(dc, s, -1, &r, flags);
    SelectObject(dc, of);
}

static int q_hit(int x, int y) {
    POINT pt = {x, y};
    if (PtInRect(&g_q_rc_close, pt)) return 3;
    if (PtInRect(&g_q_rc_quit, pt)) return 1;
    if (PtInRect(&g_q_rc_min, pt)) return 2;
    return 0;
}

static void q_paint(HWND h) {
    PAINTSTRUCT ps;
    HDC dc0 = BeginPaint(h, &ps);
    HDC dc = CreateCompatibleDC(dc0);
    HBITMAP bmp = CreateCompatibleBitmap(dc0, g_q_w, g_q_h);
    HGDIOBJ obm = SelectObject(dc, bmp);
    UINT dpi = g_q_dpi;
    int wrad = qS(14, dpi);

    // 整窗就是那张卡片：不再套一层灰底再垫一张白卡
    RECT full = {0, 0, g_q_w, g_q_h};
    q_fill(dc, full, RGB(255, 255, 255), wrad);
    RECT edge = {0, 0, g_q_w - 1, g_q_h - 1};
    q_stroke(dc, edge, Q_COL_LINE, wrad);

    // 就一句话
    {
        RECT tr = {qS(44, dpi), qS(30, dpi), g_q_w - qS(44, dpi), qS(30, dpi) + qS(26, dpi)};
        q_text(dc, g_ui_en ? L"Are you sure you want to quit?" : L"确定要退出吗？", tr,
               Q_COL_TITLE, g_q_f_body, DT_CENTER | DT_SINGLELINE | DT_VCENTER);
    }

    // 右上角叉（点了=不做选择）
    if (g_q_hover == 3) q_fill(dc, g_q_rc_close, Q_COL_SOFT, qS(8, dpi));
    {
        int cx = (g_q_rc_close.left + g_q_rc_close.right) / 2;
        int cy = (g_q_rc_close.top + g_q_rc_close.bottom) / 2;
        int d = qS(5, dpi);
        int lw = qS(2, dpi);
        if (lw < 1) lw = 1;
        COLORREF cc = (g_q_hover == 3) ? RGB(0x33, 0x3A, 0x44) : RGB(0x8A, 0x91, 0x9B);
        HPEN pen = CreatePen(PS_SOLID, lw, cc);
        HGDIOBJ op = SelectObject(dc, pen);
        MoveToEx(dc, cx - d, cy - d, NULL);
        LineTo(dc, cx + d + 1, cy + d + 1);
        MoveToEx(dc, cx + d, cy - d, NULL);
        LineTo(dc, cx - d - 1, cy + d + 1);
        SelectObject(dc, op);
        DeleteObject(pen);
    }

    // 左下：缩小到托盘，浅底深字，圆角做满（胶囊）
    q_fill(dc, g_q_rc_min, (g_q_hover == 2) ? RGB(0xE7, 0xEB, 0xF0) : Q_COL_SOFT,
           g_q_rc_min.bottom - g_q_rc_min.top);
    q_text(dc, g_ui_en ? L"Minimise to tray" : L"缩小到托盘", g_q_rc_min,
           Q_COL_TEXT2, g_q_f_btn, DT_CENTER | DT_SINGLELINE | DT_VCENTER);

    // 右下：退出，红底白字，同样胶囊
    q_fill(dc, g_q_rc_quit, (g_q_hover == 1) ? Q_COL_DANGER_H : Q_COL_DANGER,
           g_q_rc_quit.bottom - g_q_rc_quit.top);
    q_text(dc, g_ui_en ? L"Quit" : L"退出", g_q_rc_quit,
           RGB(255, 255, 255), g_q_f_btn, DT_CENTER | DT_SINGLELINE | DT_VCENTER);

    BitBlt(dc0, 0, 0, g_q_w, g_q_h, dc, 0, 0, SRCCOPY);
    SelectObject(dc, obm);
    DeleteObject(bmp);
    DeleteDC(dc);
    EndPaint(h, &ps);
}

static LRESULT CALLBACK quit_proc(HWND h, UINT msg, WPARAM wp, LPARAM lp) {
    switch (msg) {
    case WM_PAINT:
        q_paint(h);
        return 0;
    case WM_MOUSEMOVE: {
        int hv = q_hit(GET_X_LPARAM(lp), GET_Y_LPARAM(lp));
        if (hv != g_q_hover) {
            g_q_hover = hv;
            InvalidateRect(h, NULL, FALSE);
        }
        TRACKMOUSEEVENT tme;
        tme.cbSize = sizeof(tme);
        tme.dwFlags = TME_LEAVE;
        tme.hwndTrack = h;
        tme.dwHoverTime = 0;
        TrackMouseEvent(&tme);
        return 0;
    }
    case WM_MOUSELEAVE:
        if (g_q_hover) {
            g_q_hover = 0;
            InvalidateRect(h, NULL, FALSE);
        }
        return 0;
    case WM_SETCURSOR:
        if (LOWORD(lp) == HTCLIENT) {
            POINT pt;
            GetCursorPos(&pt);
            ScreenToClient(h, &pt);
            SetCursor(LoadCursorW(NULL, q_hit(pt.x, pt.y) ? IDC_HAND : IDC_ARROW));
            return TRUE;
        }
        break;
    case WM_LBUTTONDOWN: {
        int k = q_hit(GET_X_LPARAM(lp), GET_Y_LPARAM(lp));
        if (k == 1) { g_q_pick = 1; DestroyWindow(h); }
        else if (k == 2) { g_q_pick = 2; DestroyWindow(h); }
        else if (k == 3) DestroyWindow(h);        // 叉掉 = 什么都不做
        return 0;
    }
    case WM_KEYDOWN:
        if (wp == VK_RETURN) { g_q_pick = 2; DestroyWindow(h); return 0; }
        if (wp == VK_ESCAPE) { DestroyWindow(h); return 0; }
        return 0;
    case WM_CLOSE:                                // Alt+F4 也当没选
        DestroyWindow(h);
        return 0;
    case WM_DESTROY:
        g_q_dlg = nullptr;
        return 0;
    }
    return DefWindowProcW(h, msg, wp, lp);
}

static int ask_quit(HWND owner) {
    if (g_q_dlg) { SetForegroundWindow(g_q_dlg); return 0; }

    ui_lang_load();
    UINT dpi = owner ? host_dpi(owner) : 96;
    HINSTANCE inst = GetModuleHandleW(NULL);
    g_q_dpi = dpi;

    static bool reg = false;
    if (!reg) {
        WNDCLASSEXW wc = {0};
        wc.cbSize = sizeof(wc);
        wc.style = CS_DROPSHADOW | CS_DBLCLKS;
        wc.lpfnWndProc = quit_proc;
        wc.hInstance = inst;
        wc.hCursor = LoadCursorW(NULL, IDC_ARROW);
        wc.hbrBackground = (HBRUSH)GetStockObject(WHITE_BRUSH);
        wc.lpszClassName = L"FileToolboxQuit";
        wc.hIcon = (HICON)LoadImageW(inst, MAKEINTRESOURCEW(1), IMAGE_ICON, 0, 0, LR_DEFAULTSIZE);
        wc.hIconSm = wc.hIcon;
        RegisterClassExW(&wc);
        reg = true;
    }
    auto makeFont = [&](int px, int weight) -> HFONT {
        LOGFONTW lf = {0};
        lf.lfCharSet = DEFAULT_CHARSET;
        lstrcpyW(lf.lfFaceName, g_ui_en ? L"Segoe UI" : L"Microsoft YaHei UI");
        lf.lfHeight = -qS(px, dpi);
        lf.lfWeight = weight;
        return CreateFontIndirectW(&lf);
    };
    if (!g_q_f_btn) g_q_f_btn = makeFont(13, FW_SEMIBOLD);
    if (!g_q_f_title) g_q_f_title = makeFont(17, FW_BOLD);
    if (!g_q_f_body) g_q_f_body = makeFont(15, FW_NORMAL);

    g_q_w = qS(g_ui_en ? 430 : 368, dpi);
    g_q_h = qS(160, dpi);
    int pad = qS(18, dpi);
    g_q_rc_card = {0, 0, g_q_w, g_q_h};          // 卡片就是整窗，没有内缩

    int bh = qS(36, dpi);
    int by = g_q_h - pad - bh;                   // 两个按钮贴着底边，一左一右
    int bw_min = qS(g_ui_en ? 152 : 112, dpi);
    int bw_quit = qS(g_ui_en ? 84 : 76, dpi);
    g_q_rc_min = {pad, by, pad + bw_min, by + bh};
    g_q_rc_quit = {g_q_w - pad - bw_quit, by, g_q_w - pad, by + bh};
    g_q_rc_close = {g_q_w - qS(14, dpi) - qS(24, dpi), qS(12, dpi),
                    g_q_w - qS(14, dpi), qS(12, dpi) + qS(24, dpi)};

    RECT orc = {0};
    if (owner && !IsIconic(owner)) GetWindowRect(owner, &orc);
    else SystemParametersInfoW(SPI_GETWORKAREA, 0, &orc, 0);
    int x = orc.left + ((orc.right - orc.left) - g_q_w) / 2;
    int y = orc.top + ((orc.bottom - orc.top) - g_q_h) / 2;

    g_q_pick = 0;
    g_q_hover = 0;
    HWND dlg = CreateWindowExW(WS_EX_TOOLWINDOW, L"FileToolboxQuit", L"FileToolbox",
                               WS_POPUP, x, y, g_q_w, g_q_h, owner, NULL, inst, NULL);
    if (!dlg) return 0;
    g_q_dlg = dlg;

    // 窗口自己裁圆角（Win7/10 也生效）；Win11 另外再叠一层系统圆角
    {
        HRGN rgn = CreateRoundRectRgn(0, 0, g_q_w + 1, g_q_h + 1, qS(28, dpi), qS(28, dpi));
        if (rgn) SetWindowRgn(dlg, rgn, TRUE);   // 成功后 rgn 归系统，不要自己删
    }
    HMODULE dwm = LoadLibraryW(L"dwmapi.dll");
    if (dwm) {
        typedef HRESULT(WINAPI * PFN_SET)(HWND, DWORD, LPCVOID, DWORD);
        PFN_SET set = (PFN_SET)GetProcAddress(dwm, "DwmSetWindowAttribute");
        if (set) {
            int pref = 2;                     // DWMWCP_ROUND
            set(dlg, 33, &pref, sizeof(pref));  // DWMWA_WINDOW_CORNER_PREFERENCE
        }
    }

    if (owner) EnableWindow(owner, FALSE);
    ShowWindow(dlg, SW_SHOW);
    UpdateWindow(dlg);
    SetForegroundWindow(dlg);
    SetFocus(dlg);

    MSG m;
    while (g_q_dlg && GetMessageW(&m, NULL, 0, 0)) {
        TranslateMessage(&m);
        DispatchMessageW(&m);
    }
    if (owner) {
        EnableWindow(owner, TRUE);
        SetActiveWindow(owner);
    }
    return g_q_pick;
}

// ---------- 窗口圆角 ----------
// Win11 交给 DWM 圆（还有阴影和动画）；老系统只能自己把窗口裁成圆角。
static bool g_win_sq = false;   // true = DWM 没接，自己在裁

static void dwm_no_glass_frame(HWND h) {
    HMODULE d = LoadLibraryW(L"dwmapi.dll");
    if (!d) return;
    typedef HRESULT(WINAPI * PFN)(HWND, const void *);
    PFN f = (PFN)GetProcAddress(d, "DwmExtendFrameIntoClientArea");
    if (f) {
        struct { int a, b, c, e; } mg = {0, 0, 0, 0};   // MARGINS 全 0 = 不要扩展框
        f(h, &mg);
    }
    FreeLibrary(d);
}

static bool dwm_round_ok(HWND h) {
    HMODULE d = LoadLibraryW(L"dwmapi.dll");
    if (!d) return false;
    bool ok = false;
    typedef HRESULT(WINAPI * PFN)(HWND, DWORD, LPCVOID, DWORD);
    PFN f = (PFN)GetProcAddress(d, "DwmSetWindowAttribute");
    if (f) {
        int pref = 2;                        // DWMWCP_ROUND
        ok = SUCCEEDED(f(h, 33, &pref, sizeof(pref)));  // DWMWA_WINDOW_CORNER_PREFERENCE
    }
    FreeLibrary(d);
    return ok;
}

static BOOL CALLBACK kid_round_cb(HWND c, LPARAM lp) {
    wchar_t cls[80] = {0};
    GetClassNameW(c, cls, 80);
    if (!wcsstr(cls, L"Chrome_WidgetWin")) return TRUE;
    RECT rc;
    GetClientRect(c, &rc);
    if (rc.right <= 0 || rc.bottom <= 0) return TRUE;
    HRGN r = CreateRoundRectRgn(0, 0, rc.right + 1, rc.bottom + 1, (int)lp, (int)lp);
    if (r) SetWindowRgn(c, r, TRUE);
    return TRUE;
}

static void round_window(HWND h) {
    if (!g_win_sq) return;
    RECT rc;
    GetClientRect(h, &rc);
    if (rc.right <= 0 || rc.bottom <= 0) return;
    int r = qS(14, host_dpi(h));
    HRGN rgn = CreateRoundRectRgn(0, 0, rc.right + 1, rc.bottom + 1, r, r);
    if (rgn) SetWindowRgn(h, rgn, TRUE);     // 成功后 rgn 归系统管
    // 网页画面是子窗口，父窗裁了它不会跟着裁，得单独再来一遍
    EnumChildWindows(h, kid_round_cb, (LPARAM)r);
}

// ---------- 桌面气泡 ----------
// 最小化后的落点：桌面上一个小圆气泡，双击它回来，拖它能挪地方。
// 圆边用 GDI+ 画（GDI 的 SetWindowRgn 出来是硬边，缩放到 125% 就是一圈锯齿），
// 整块按 alpha 贴到屏幕上；GDI+ 万一起不来就退回 GDI 硬圆，功能不受影响。
static HWND g_bub = nullptr;
static bool g_use_bubble = true;
static POINT g_bub_pos = {0, 0};
static bool g_bub_pos_set = false;
static int g_bub_sz = 52;
static POINT g_bub_drag_pt = {0, 0};
static POINT g_bub_drag_org = {0, 0};
static bool g_bub_dragging = false;
static POINT g_bub_prev = {0, 0};      // 上一帧鼠标位置，用来算甩出去的速度
static float g_bub_vx = 0, g_bub_vy = 0;
static DWORD g_bub_tick = 0;
#define BUB_TM 7                        // 惯性用的小定时器
static bool g_gdip_ok = false;
static ULONG_PTR g_gdip_tok = 0;
static bool g_bub_hover = false;      // 鼠标压在上面，画亮一点
static bool g_bub_anim = false;       // 松手后还在滑/回弹，这时不许夹位置

static void bubble_render(HWND h);
static void bubble_show(bool on);
static void bubble_clamp(void);
static void bubble_menu(HWND h);
static void bubble_open(bool jump);

// GDI+ 只为了抗锯齿，起不来就算了
static void gdip_try_init(void) {
    if (g_gdip_ok) return;
    Gdiplus::GdiplusStartupInput in;
    if (Gdiplus::GdiplusStartup(&g_gdip_tok, &in, NULL) == Gdiplus::Ok) g_gdip_ok = true;
}

static void bubble_clamp(void) {
    RECT wa = {0};
    SystemParametersInfoW(SPI_GETWORKAREA, 0, &wa, 0);
    if (g_bub_pos.x < wa.left) g_bub_pos.x = wa.left;
    if (g_bub_pos.y < wa.top) g_bub_pos.y = wa.top;
    if (g_bub_pos.x > wa.right - g_bub_sz) g_bub_pos.x = wa.right - g_bub_sz;
    if (g_bub_pos.y > wa.bottom - g_bub_sz) g_bub_pos.y = wa.bottom - g_bub_sz;
}

static void bubble_default_pos(void) {
    RECT wa = {0};
    SystemParametersInfoW(SPI_GETWORKAREA, 0, &wa, 0);
    g_bub_pos.x = wa.right - g_bub_sz - 18;
    g_bub_pos.y = wa.bottom - g_bub_sz - 72;
    g_bub_pos_set = true;
}

// 气泡右键：打开 / 设置 / 关闭（单击不做任何事，双击才是打开）
// 菜单按菜单字体的实际大小估个宽高，只用来决定往哪边弹、别压住图标
static void menu_size(HWND h, int *mw, int *mh) {
    NONCLIENTMETRICSW ncm;
    memset(&ncm, 0, sizeof(ncm));
    ncm.cbSize = sizeof(ncm);
    SystemParametersInfoW(SPI_GETNONCLIENTMETRICS, sizeof(ncm), &ncm, 0);
    HFONT f = CreateFontIndirectW(&ncm.lfMenuFont);
    HDC dc = GetDC(h);
    HGDIOBJ of = f ? SelectObject(dc, f) : NULL;
    static const wchar_t *items[] = {L"打开", L"设置", L"关闭"};
    int tw = 60, th = 16;
    for (int i = 0; i < 3; i++) {
        SIZE sz = {0, 0};
        if (GetTextExtentPoint32W(dc, items[i], (int)wcslen(items[i]), &sz)) {
            if (sz.cx > tw) tw = sz.cx;
            if (sz.cy > th) th = sz.cy;
        }
    }
    if (of) SelectObject(dc, of);
    ReleaseDC(h, dc);
    if (f) DeleteObject(f);
    *mw = tw + 56;              // 左边那栏勾选位 + 左右留白
    *mh = (th + 10) * 3 + 10;
}

static void bubble_menu(HWND h) {
    HMENU m = CreatePopupMenu();
    if (!m) return;
    AppendMenuW(m, MF_STRING, 1, g_ui_en ? L"Open" : L"打开");
    AppendMenuW(m, MF_STRING, 2, g_ui_en ? L"Settings" : L"设置");
    AppendMenuW(m, MF_STRING, 3, g_ui_en ? L"Close" : L"关闭");

    // 位置：气泡在左半屏就往右弹，在右半屏就往左弹；放不下竖直方向就翻到上边
    int mw = 110, mh = 96;
    menu_size(h, &mw, &mh);
    RECT br;
    GetWindowRect(h, &br);
    HMONITOR mon = MonitorFromWindow(h, MONITOR_DEFAULTTONEAREST);
    MONITORINFO mi;
    memset(&mi, 0, sizeof(mi));
    mi.cbSize = sizeof(mi);
    GetMonitorInfoW(mon, &mi);
    RECT wa = mi.rcWork;

    UINT flags = TPM_RIGHTBUTTON | TPM_RETURNCMD | TPM_NONOTIFY;
    int x, y = br.top;
    if ((br.left + br.right) / 2 >= (wa.left + wa.right) / 2) {   // 在右边 → 往左弹
        flags |= TPM_RIGHTALIGN;
        x = br.left - 8;
        if (x - mw < wa.left) x = wa.left + mw;                   // 左边真放不下就贴屏边
        if (x > wa.right) x = wa.right;
    } else {                                                      // 在左边 → 往右弹
        x = br.right + 8;
        if (x + mw > wa.right) x = wa.right - mw;
        if (x < wa.left) x = wa.left;
    }
    if (y + mh > wa.bottom) {                                     // 底下放不下 → 整个翻到气泡上方
        y = br.top - mh - 8;
        if (y < wa.top) y = wa.top;
    }

    SetForegroundWindow(h);           // 不先抢前台，点菜单外面它不消失
    int cmd = (int)TrackPopupMenu(m, flags, x, y, 0, h, nullptr);
    DestroyMenu(m);
    PostMessageW(h, WM_NULL, 0, 0);
    if (cmd == 1) bubble_open(false);
    else if (cmd == 2) bubble_open(true);
    else if (cmd == 3) { if (g_hwnd) PostMessageW(g_hwnd, WM_HOST_CMD, 1, 0); }
}

// 打开窗口；jump=true 时顺手跳到设置页
static void bubble_open(bool jump) {
    if (g_hwnd) {
        ShowWindow(g_hwnd, SW_SHOW);
        ShowWindow(g_hwnd, SW_RESTORE);
        SetForegroundWindow(g_hwnd);
    }
    bubble_show(false);
    if (jump && g_view)
        g_view->ExecuteScript(
            L"document.querySelector('.nav-item[data-page=\"settings\"]').click()",
            new ScriptDone());
}

// 32 位带 alpha 的位图上画一遍，再整块贴上去
static void bubble_render(HWND h) {
    if (!g_bub_pos_set) bubble_default_pos();
    if (!g_bub_dragging && !g_bub_anim) bubble_clamp();
    int S = g_bub_sz;
    HDC scr = GetDC(NULL);
    if (!scr) return;
    HDC mem = CreateCompatibleDC(scr);
    BITMAPINFO bi;
    memset(&bi, 0, sizeof(bi));
    bi.bmiHeader.biSize = sizeof(BITMAPINFOHEADER);
    bi.bmiHeader.biWidth = S;
    bi.bmiHeader.biHeight = -S;
    bi.bmiHeader.biPlanes = 1;
    bi.bmiHeader.biBitCount = 32;
    bi.bmiHeader.biCompression = BI_RGB;
    void *bits = nullptr;
    HBITMAP bmp = CreateDIBSection(scr, &bi, DIB_RGB_COLORS, &bits, NULL, 0);
    if (!bmp) { DeleteDC(mem); ReleaseDC(NULL, scr); return; }
    HGDIOBJ ob = SelectObject(mem, bmp);
    memset(bits, 0, (size_t)S * S * 4);

    // 气泡就是图标本身：整圆铺满，不再留白边
    int ic = S;
    HICON hico = (HICON)LoadImageW(GetModuleHandleW(NULL), MAKEINTRESOURCEW(1),
                                   IMAGE_ICON, ic, ic, LR_DEFAULTCOLOR);
    if (g_gdip_ok) {
        Gdiplus::Graphics g(mem);
        g.SetSmoothingMode(Gdiplus::SmoothingModeAntiAlias);
        g.SetPixelOffsetMode(Gdiplus::PixelOffsetModeHalf);
        g.SetInterpolationMode(Gdiplus::InterpolationModeHighQualityBicubic);
        // 园就铺满整个窗口，边上留半像素给抗锯齿
        Gdiplus::REAL off = 0.5f;
        Gdiplus::REAL dc = (Gdiplus::REAL)S - 1.0f;
        // 圆就是底色：跟图标同一套对角渐变，看不出还有一层方块
        Gdiplus::LinearGradientBrush lg(Gdiplus::PointF(off, off), Gdiplus::PointF(off + dc, off + dc),
                                        Gdiplus::Color(255, 0x15, 0xAC, 0x9A),
                                        Gdiplus::Color(255, 0x0E, 0x90, 0x81));
        lg.SetWrapMode(Gdiplus::WrapModeTileFlipXY);
        g.FillEllipse(&lg, off, off, dc, dc);
        if (hico) {
            Gdiplus::GraphicsPath clip;
            clip.AddEllipse(off, off, dc, dc);
            g.SetClip(&clip);
            Gdiplus::Bitmap ib(hico);
            // 把图标自带的青底抠成透明，只留那个白色的文件图案
            Gdiplus::ImageAttributes ia;
            ia.SetColorKey(Gdiplus::Color(0, 0x00, 0x6E, 0x64),
                           Gdiplus::Color(0, 0x46, 0xD2, 0xC8));
            // 悬停时图案往里收一圈：边缘露出一道亮环
            Gdiplus::REAL in = g_bub_hover ? dc * 0.045f : 0.0f;
            g.DrawImage(&ib, Gdiplus::RectF(off + in, off + in, dc - in * 2, dc - in * 2),
                        0, 0, (Gdiplus::REAL)ib.GetWidth(), (Gdiplus::REAL)ib.GetHeight(),
                        Gdiplus::UnitPixel, &ia);
            g.ResetClip();
        }
        if (g_bub_hover) {
            // 整圆提亮：青底浅一档
            Gdiplus::SolidBrush lift(Gdiplus::Color(46, 255, 255, 255));
            g.FillEllipse(&lift, off, off, dc, dc);
            Gdiplus::SolidBrush lift2(Gdiplus::Color(30, 255, 255, 255));
            Gdiplus::REAL i2 = dc * 0.045f;
            g.FillEllipse(&lift2, off + i2, off + i2, dc - i2 * 2, dc - i2 * 2);
        } else {
            // 平时一道厚白圈；鼠标一压上去就撤掉
            Gdiplus::REAL bw1 = (Gdiplus::REAL)S * 0.030f;
            if (bw1 < 2.0f) bw1 = 2.0f;
            Gdiplus::Pen p1(Gdiplus::Color(215, 255, 255, 255), bw1);
            p1.SetAlignment(Gdiplus::PenAlignmentInset);
            Gdiplus::REAL o1 = bw1 * 0.5f + 0.4f;
            g.DrawEllipse(&p1, off + o1, off + o1, dc - o1 * 2, dc - o1 * 2);
        }
    } else {
        // 兜底：没有 GDI+ 时用 GDI 画，边上会硬一点，但看得见、点得动
        HBRUSH br = CreateSolidBrush(RGB(0x12, 0xA5, 0x94));
        HPEN pen = CreatePen(PS_SOLID, 1, RGB(0x12, 0xA5, 0x94));
        HGDIOBJ o1 = SelectObject(mem, br), o2 = SelectObject(mem, pen);
        Ellipse(mem, 0, 0, S, S);
        SelectObject(mem, o1); SelectObject(mem, o2);
        DeleteObject(br); DeleteObject(pen);
        if (hico) {
            int ic2 = S * 54 / 100;
            DrawIconEx(mem, (S - ic2) / 2, (S - ic2) / 2, hico, ic2, ic2, 0, NULL, DI_NORMAL);
        }
    }
    if (hico) DestroyIcon(hico);

    POINT dst = {g_bub_pos.x, g_bub_pos.y};
    SIZE sz = {S, S};
    POINT src0 = {0, 0};
    BLENDFUNCTION bf;
    bf.BlendOp = AC_SRC_OVER;
    bf.BlendFlags = 0;
    bf.SourceConstantAlpha = 255;
    bf.AlphaFormat = AC_SRC_ALPHA;
    UpdateLayeredWindow(h, scr, &dst, &sz, mem, &src0, 0, &bf, ULW_ALPHA);

    SelectObject(mem, ob);
    DeleteObject(bmp);
    DeleteDC(mem);
    ReleaseDC(NULL, scr);
}

static LRESULT CALLBACK bubble_proc(HWND h, UINT msg, WPARAM wp, LPARAM lp) {
    switch (msg) {
    case WM_PAINT:                      // 画面全走 UpdateLayeredWindow，这里什么都不画
        return 0;
    case WM_ERASEBKGND:
        return 1;
    case WM_LBUTTONDOWN: {
        g_bub_dragging = true;
        POINT p;
        GetCursorPos(&p);
        g_bub_drag_pt = p;
        g_bub_drag_org = g_bub_pos;
        g_bub_prev = p;
        g_bub_tick = GetTickCount();
        g_bub_vx = g_bub_vy = 0;
        KillTimer(h, BUB_TM);
        SetCapture(h);
        return 0;
    }
    case WM_MOUSEMOVE: {
        if (!g_bub_dragging && !g_bub_hover) {
            g_bub_hover = true;
            TRACKMOUSEEVENT tme = {sizeof(tme), TME_LEAVE, h, 0};
            TrackMouseEvent(&tme);
            bubble_render(h);
        }
        if (g_bub_dragging) {
            POINT p;
            GetCursorPos(&p);
            g_bub_pos.x = g_bub_drag_org.x + (p.x - g_bub_drag_pt.x);
            g_bub_pos.y = g_bub_drag_org.y + (p.y - g_bub_drag_pt.y);
            g_bub_prev = p;             // 记最近一帧，松手时算甩的速度
            g_bub_tick = GetTickCount();
            bubble_render(h);           // 拖着走，跟手
        }
        return 0;
    }
    case WM_MOUSELEAVE:
        if (g_bub_hover) { g_bub_hover = false; bubble_render(h); }
        return 0;
    case WM_LBUTTONUP:
        if (g_bub_dragging) {
            g_bub_dragging = false;
            ReleaseCapture();
            // 甩得多快就滑多快，后面靠 WM_TIMER 一帧帧减速、撞边弹回来
            POINT p;
            GetCursorPos(&p);
            float dx = (float)(p.x - g_bub_prev.x);
            float dy = (float)(p.y - g_bub_prev.y);
            DWORD now = GetTickCount();
            float dt = (float)(now - g_bub_tick);
            if (dt < 8 || dt > 300) dt = 16;
            g_bub_vx = dx * 16.0f / dt;
            g_bub_vy = dy * 16.0f / dt;
            bool slow = (g_bub_vx * g_bub_vx + g_bub_vy * g_bub_vy) <= 1.0f;
            if (slow) {
                // 慢慢放下、又贴着边，就自己靠过去
                RECT wa = {0};
                SystemParametersInfoW(SPI_GETWORKAREA, 0, &wa, 0);
                const int SN = (int)qS(16, host_dpi(NULL));
                int dl = g_bub_pos.x - wa.left;
                int dr = (wa.right - g_bub_sz) - g_bub_pos.x;
                int dt2 = g_bub_pos.y - wa.top;
                int db = (wa.bottom - g_bub_sz) - g_bub_pos.y;
                if (dl >= 0 && dl < SN) g_bub_pos.x = wa.left;
                else if (dr >= 0 && dr < SN) g_bub_pos.x = wa.right - g_bub_sz;
                if (dt2 >= 0 && dt2 < SN) g_bub_pos.y = wa.top;
                else if (db >= 0 && db < SN) g_bub_pos.y = wa.bottom - g_bub_sz;
                bubble_render(h);
            } else {
                g_bub_anim = true;
                SetTimer(h, BUB_TM, 16, NULL);
            }
        }
        return 0;
    case WM_TIMER:
        if (wp == BUB_TM) {
            RECT wa = {0};
            SystemParametersInfoW(SPI_GETWORKAREA, 0, &wa, 0);
            g_bub_pos.x += (LONG)g_bub_vx;
            g_bub_pos.y += (LONG)g_bub_vy;
            // 四边是软的：在界内轻轻弹一下，被甩出窗外就靠拉力自己回来
            const float K = 0.16f;
            bool out = false;
            if (g_bub_pos.x < wa.left) { g_bub_vx += (wa.left - g_bub_pos.x) * K; out = true; }
            if (g_bub_pos.x > wa.right - g_bub_sz) { g_bub_vx += (wa.right - g_bub_sz - g_bub_pos.x) * K; out = true; }
            if (g_bub_pos.y < wa.top) { g_bub_vy += (wa.top - g_bub_pos.y) * K; out = true; }
            if (g_bub_pos.y > wa.bottom - g_bub_sz) { g_bub_vy += (wa.bottom - g_bub_sz - g_bub_pos.y) * K; out = true; }
            if (out) {
                g_bub_vx *= 0.86f;
                g_bub_vy *= 0.86f;
            } else {
                if (g_bub_pos.x <= wa.left + 1 || g_bub_pos.x >= wa.right - g_bub_sz - 1) g_bub_vx = -g_bub_vx * 0.55f;
                if (g_bub_pos.y <= wa.top + 1 || g_bub_pos.y >= wa.bottom - g_bub_sz - 1) g_bub_vy = -g_bub_vy * 0.55f;
                g_bub_vx *= 0.90f;          // 摩擦
                g_bub_vy *= 0.90f;
            }
            bubble_render(h);
            if (!out && g_bub_vx * g_bub_vx + g_bub_vy * g_bub_vy < 0.20f) {
                g_bub_vx = g_bub_vy = 0;
                g_bub_anim = false;
                bubble_clamp();
                bubble_render(h);
                KillTimer(h, BUB_TM);
            }
        }
        return 0;
    case WM_LBUTTONDBLCLK:              // 双击：把窗口叫回来
        g_bub_dragging = false;
        ReleaseCapture();
        if (g_hwnd) {
            ShowWindow(g_hwnd, SW_SHOW);
            ShowWindow(g_hwnd, SW_RESTORE);
            SetForegroundWindow(g_hwnd);
        }
        bubble_show(false);
        return 0;
    case WM_RBUTTONUP:                  // 右键：打开 / 设置 / 关闭
        bubble_menu(h);
        return 0;
    case WM_SETCURSOR:
        if (LOWORD(lp) == HTCLIENT) SetCursor(LoadCursorW(NULL, IDC_HAND));
        return TRUE;
    case WM_DESTROY:
        g_bub = nullptr;
        return 0;
    }
    return DefWindowProcW(h, msg, wp, lp);
}

static void bubble_show(bool on) {
    if (!on || !g_use_bubble) {
        if (g_bub) ShowWindow(g_bub, SW_HIDE);
        return;
    }
    g_bub_sz = (int)qS(52, host_dpi(NULL));   // 跟窗口一样按 DPI 放大，别在大屏上缩成一粒
    if (!g_bub) {
        gdip_try_init();
        static bool reg = false;
        HINSTANCE inst = GetModuleHandleW(NULL);
        if (!reg) {
            WNDCLASSEXW wc = {0};
            wc.cbSize = sizeof(wc);
            // 千万别加 CS_DROPSHADOW：分层窗口上它会在圆外面画出一圈方方正正的残影
            wc.style = CS_DBLCLKS;
            wc.lpfnWndProc = bubble_proc;
            wc.hInstance = inst;
            wc.hCursor = LoadCursorW(NULL, IDC_HAND);
            wc.hbrBackground = (HBRUSH)GetStockObject(NULL_BRUSH);
            wc.lpszClassName = L"FileToolboxBubble";
            RegisterClassExW(&wc);
            reg = true;
        }
        g_bub = CreateWindowExW(WS_EX_TOOLWINDOW | WS_EX_TOPMOST | WS_EX_LAYERED,
                                L"FileToolboxBubble", L"FileToolbox",
                                WS_POPUP, 0, 0, g_bub_sz, g_bub_sz,
                                NULL, NULL, inst, NULL);
        if (!g_bub) return;
        if (!g_gdip_ok) SetLayeredWindowAttributes(g_bub, 0, 255, LWA_ALPHA);
        bubble_default_pos();
        bubble_render(g_bub);
    }
    bubble_render(g_bub);
    ShowWindow(g_bub, SW_SHOWNOACTIVATE);
    SetWindowPos(g_bub, HWND_TOPMOST, 0, 0, 0, 0, SWP_NOMOVE | SWP_NOSIZE | SWP_NOACTIVATE);
}

// ---------- 窗口过程 ----------
static LRESULT CALLBACK wnd_proc(HWND h, UINT msg, WPARAM wp, LPARAM lp) {
    switch (msg) {
    case WM_NCCALCSIZE:
        // 标题条整条不要：客户区直接从窗口边缘算起
        if (wp) return 0;
        break;
    case WM_NCHITTEST: {
        // 四周留 6px 给系统拉大小，其余交给网页
        POINT pt = {GET_X_LPARAM(lp), GET_Y_LPARAM(lp)};
        RECT rc;
        GetWindowRect(h, &rc);
        UINT d = host_dpi(h);
        int b = qS(6, d);
        bool L = pt.x >= rc.left && pt.x < rc.left + b;
        bool R = pt.x <= rc.right && pt.x > rc.right - b;
        bool T = pt.y >= rc.top && pt.y < rc.top + b;
        bool B = pt.y <= rc.bottom && pt.y > rc.bottom - b;
        if (T && L) return HTTOPLEFT;
        if (T && R) return HTTOPRIGHT;
        if (B && L) return HTBOTTOMLEFT;
        if (B && R) return HTBOTTOMRIGHT;
        if (L) return HTLEFT;
        if (R) return HTRIGHT;
        if (T) return HTTOP;
        if (B) return HTBOTTOM;
        return HTCLIENT;
    }
    case WM_GETMINMAXINFO: {
        MINMAXINFO *mm = (MINMAXINFO *)lp;
        UINT d = host_dpi(h);
        mm->ptMinTrackSize.x = g_dpi_aware ? MulDiv(880, (int)d, 96) : 880;
        mm->ptMinTrackSize.y = g_dpi_aware ? MulDiv(580, (int)d, 96) : 580;
        // 最大化按工作区算，不然会盖住任务栏、顶边还会被切掉一截
        MONITORINFO mi;
        memset(&mi, 0, sizeof(mi));
        mi.cbSize = sizeof(mi);
        if (GetMonitorInfoW(MonitorFromWindow(h, MONITOR_DEFAULTTONEAREST), &mi)) {
            mm->ptMaxPosition.x = mi.rcWork.left - mi.rcMonitor.left;
            mm->ptMaxPosition.y = mi.rcWork.top - mi.rcMonitor.top;
            mm->ptMaxSize.x = mi.rcWork.right - mi.rcWork.left;
            mm->ptMaxSize.y = mi.rcWork.bottom - mi.rcWork.top;
        }
        return 0;
    }
    case WM_SETFOCUS:
        // 键盘焦点必须转给 WebView2，不然就是「点输入框没反应」
        if (g_ctrl) g_ctrl->MoveFocus(COREWEBVIEW2_MOVE_FOCUS_REASON_PROGRAMMATIC);
        return 0;
    case WM_CREATE:
        dwm_no_glass_frame(h);
        // 一律自己裁，保证 Win7 到 Win11 圆角一个样
        dwm_round_ok(h);               // Win11 顺手把系统圆角也打开
        g_win_sq = true;
        return 0;
    case WM_DPICHANGED: {
        RECT *pr = (RECT *)lp;
        SetWindowPos(h, NULL, pr->left, pr->top,
                     pr->right - pr->left, pr->bottom - pr->top,
                     SWP_NOZORDER | SWP_NOACTIVATE);
        apply_scale(h);
        return 0;
    }
    case WM_SIZE:
        sync_bounds(h);
        round_window(h);
        return 0;
    case WM_HOST_CMD: {
        if (wp == 1) { g_force_close = true; DestroyWindow(h); }
        else if (wp == 2) {
            tray_add(h);
            ShowWindow(h, SW_HIDE);
            bubble_show(g_use_bubble);
        } else if (wp == 3) { g_use_bubble = true; }
        else if (wp == 4) { g_use_bubble = false; bubble_show(false); }
        else if (wp == 5) {                       // 网页按住标题区拖窗口
            ReleaseCapture();
            SendMessageW(h, WM_NCLBUTTONDOWN, HTCAPTION, 0);
        } else if (wp == 6) {                     // 最大化 / 还原
            ShowWindow(h, IsZoomed(h) ? SW_RESTORE : SW_MAXIMIZE);
        } else if (wp >= HTLEFT && wp <= HTBOTTOMRIGHT) {   // 网页点上边缘了，交给系统缩放
            ReleaseCapture();
            SendMessageW(h, WM_NCLBUTTONDOWN, (WPARAM)wp, 0);
        }
        return 0;
    }
    case WM_TRAY: {
        UINT ev = LOWORD(lp);
        if (ev == WM_LBUTTONUP || ev == WM_LBUTTONDBLCLK ||
            ev == NIN_SELECT || ev == NIN_KEYSELECT) {
            tray_back(h);
        } else if (ev == WM_RBUTTONUP || ev == WM_CONTEXTMENU) {
            tray_menu(h);
        }
        return 0;
    }
    case WM_CLOSE: {
        if (g_force_close) { DestroyWindow(h); return 0; }   // 网页里已经点了「退出」
        if (g_q_dlg) { SetForegroundWindow(g_q_dlg); return 0; }
        // 网页在，就把确认交给网页自己去画（跟工具里其它弹窗一个长相）；
        // 网页没起来（纯浏览器 / WebView2 缺失）才退回原生小窗。
        if (g_view && g_page_ready) {
            send_flag(L"{\"type\":\"ask-quit\"}");
            SetForegroundWindow(h);
            return 0;
        }
        int pick = ask_quit(h);
        if (pick == 1) DestroyWindow(h);
        else if (pick == 2) { tray_add(h); ShowWindow(h, SW_HIDE); }
        return 0;
    }
    case WM_DROPFILES: {
        // 跟 OLE 那套并行的老通道。哪个先到用哪个，两个都在就不会漏。
        HDROP drop = (HDROP)wp;
        diag(L"WM_DROPFILES 到了");
        POINT dpt = { 0, 0 };
        BOOL got_pt = DragQueryPoint(drop, &dpt);
        send_drop(drop, dpt, got_pt);
        DragFinish(drop);
        return 0;
    }
    case WM_TIMER:
        if (wp == 2) {
            KillTimer(h, 2);
            // 页面这时候基本渲染完了，问它真实的缩放比
            if (g_view) g_view->ExecuteScript(L"window.devicePixelRatio", new ScriptDone());
            return 0;
        }
        if (wp == 1) {
            // 内核子窗口可能在启动后数秒才建好（杀软扫描、冷启动），
            // 只挂一次会漏。每 1.2 秒补挂，最多 15 次（约 18 秒）。
            register_drop_children(h);
            if (++g_drop_ticks >= 15) KillTimer(h, 1);
        }
        return 0;
    case WM_DESTROY:
        tray_del();
        PostQuitMessage(0);
        return 0;
    }
    return DefWindowProcW(h, msg, wp, lp);
}

// 等 Python 把地址写出来。等待期间顺手泵消息，让并行初始化的
// WebView2 环境回调（EnvDone）能在这时候执行，而不是干等到窗口建好。
static BOOL wait_url(const wchar_t *file, wchar_t *out, size_t cap) {
    for (int i = 0; i < 480; i++) {          // 最多等 24 秒（50ms 一轮）
        MSG m;
        while (PeekMessageW(&m, NULL, 0, 0, PM_REMOVE)) {
            TranslateMessage(&m);
            DispatchMessageW(&m);
        }
        HANDLE f = CreateFileW(file, GENERIC_READ, FILE_SHARE_READ | FILE_SHARE_WRITE,
                               NULL, OPEN_EXISTING, FILE_ATTRIBUTE_NORMAL, NULL);
        if (f != INVALID_HANDLE_VALUE) {
            char buf[512] = {0};
            DWORD got = 0;
            ReadFile(f, buf, sizeof(buf) - 1, &got, NULL);
            CloseHandle(f);
            if (got > 8) {
                int w = MultiByteToWideChar(CP_UTF8, 0, buf, -1, out, (int)cap);
                if (w > 0) return TRUE;
            }
        }
        Sleep(50);
    }
    return FALSE;
}

int WINAPI WinMain(HINSTANCE inst, HINSTANCE prev, LPSTR cmdline, int show) {
    (void)prev; (void)cmdline; (void)show;
    g_t0 = GetTickCount64();
    enable_dpi();   // 必须在建任何窗口之前

    wchar_t self[MAX_PATH * 2];
    if (!GetModuleFileNameW(NULL, self, _countof(self)))
        fail(L"拿不到自己的路径。");

    // 程序所在目录（绿色包：exe、runtime、app、内核并排放在主文件夹里）
    wchar_t exe_dir[MAX_PATH * 2];
    wcsncpy_s(exe_dir, _countof(exe_dir), self, _TRUNCATE);
    wchar_t *slash = wcsrchr(exe_dir, L'\\');
    if (slash) *slash = 0; else wcscpy_s(exe_dir, _countof(exe_dir), L".");

    // 绿色松散包判定：exe 同级就带了 runtime\python.exe，直接用同级目录，不再自解压。
    wchar_t loose_py[MAX_PATH * 2];
    _snwprintf_s(loose_py, _countof(loose_py), _TRUNCATE, L"%s\\runtime\\python.exe", exe_dir);
    BOOL loose = file_exists(loose_py);

    // 状态/日志目录优先级：环境变量 FTB_DATA_DIR → exe 同级 .ftb_data → APPDATA 兜底
    wchar_t base[MAX_PATH * 2] = {0};
    wchar_t env[MAX_PATH * 2];
    DWORD en = GetEnvironmentVariableW(L"FTB_DATA_DIR", env, _countof(env));
    if (en > 0 && en < _countof(env)) {
        wcscpy_s(base, _countof(base), env);
    } else {
        wchar_t port[MAX_PATH * 2];
        _snwprintf_s(port, _countof(port), _TRUNCATE, L"%s\\.ftb_data", exe_dir);
        if (dir_writable(port)) {
            wcscpy_s(base, _countof(base), port);
        } else {
            DWORD n = GetEnvironmentVariableW(L"LOCALAPPDATA", base, MAX_PATH);
            if (n == 0 || n >= MAX_PATH) {
                n = GetEnvironmentVariableW(L"TEMP", base, MAX_PATH);
                if (n == 0) fail(L"找不到可写的目录。");
            }
        }
    }

    // prog = 程序文件所在；state = 可写状态/日志所在。
    // 松散包：程序在 exe 同级，状态放 .ftb_data；自解压兜底：程序和状态都在数据目录。
    wchar_t prog[MAX_PATH * 2], state[MAX_PATH * 2];
    if (loose) {
        wcscpy_s(prog, _countof(prog), exe_dir);
        _snwprintf_s(state, _countof(state), _TRUNCATE, L"%s\\FileToolbox\\%s", base, APP_VER);
    } else {
        _snwprintf_s(prog, _countof(prog), _TRUNCATE, L"%s\\FileToolbox\\%s", base, APP_VER);
        wcscpy_s(state, _countof(state), prog);
    }
    mkdirs(state);
    wcscpy_s(g_root, _countof(g_root), state);
    {
        wchar_t lp[MAX_PATH * 2];
        _snwprintf_s(lp, _countof(lp), _TRUNCATE, L"%s\\drag.log", state);
        DeleteFileW(lp);
    }
    diag(L"启动 版本 %s（%s）", APP_VER, loose ? L"松散绿色包" : L"自解压");

    // 拖到图标上
    wchar_t dropbuf[8192];
    BOOL has_drop = drop_paths(dropbuf, _countof(dropbuf));
    wchar_t dropfile[MAX_PATH * 2];
    _snwprintf_s(dropfile, _countof(dropfile), _TRUNCATE, L"%s\\drop.txt", state);
    if (has_drop) write_utf8_file(dropfile, dropbuf);

    // 单实例
    HANDLE mtx = CreateMutexW(NULL, FALSE, L"Global\\FileToolboxSingleUI");
    if (mtx && GetLastError() == ERROR_ALREADY_EXISTS) {
        CloseHandle(mtx);
        return 0;
    }

    wchar_t py[MAX_PATH * 2], entry[MAX_PATH * 2];
    _snwprintf_s(py, _countof(py), _TRUNCATE, L"%s\\runtime\\python.exe", prog);
    _snwprintf_s(entry, _countof(entry), _TRUNCATE, L"%s\\app\\server.py", prog);

    // 仅自解压兜底才做指纹校验与解压；松散绿色包直接用 exe 同级程序文件。
    if (!loose) {
        wchar_t stamp[MAX_PATH * 2];
        _snwprintf_s(stamp, _countof(stamp), _TRUNCATE, L"%s\\.payload", state);
        unsigned long long want = payload_len(self);
        unsigned long long have = 0;
        HANDLE hf = CreateFileW(stamp, GENERIC_READ, FILE_SHARE_READ, NULL,
                                OPEN_EXISTING, FILE_ATTRIBUTE_NORMAL, NULL);
        if (hf != INVALID_HANDLE_VALUE) {
            DWORD g = 0;
            ReadFile(hf, &have, sizeof(have), &g, NULL);
            CloseHandle(hf);
        }
        BOOL stale = (want != 0 && have != want);
        if (stale) {
            wchar_t old_app[MAX_PATH * 2], old_rt[MAX_PATH * 2];
            _snwprintf_s(old_app, _countof(old_app), _TRUNCATE, L"%s\\app", prog);
            _snwprintf_s(old_rt, _countof(old_rt), _TRUNCATE, L"%s\\runtime", prog);
            rm_tree(old_app);
            rm_tree(old_rt);
        }

        if (stale || !file_exists(py) || !file_exists(entry)) {
            if (payload_len(self) == 0)
                fail(L"这个程序没有内置运行时。\n\n请重新下载完整的 FileToolbox。");
            // 解压要落运行时 + 界面内核；磁盘满了会在中途失败，报错还看不懂，先看一眼
            {
                ULARGE_INTEGER avail = {0}, total = {0}, freeTotal = {0};
                if (GetDiskFreeSpaceExW(prog, &avail, &total, &freeTotal) &&
                    avail.QuadPart < 500ull * 1024 * 1024)
                    fail(L"这台机器的可用空间只剩 %llu MB，装不下内置运行时（需要约 500MB）。\n\n"
                         L"清理一下 %s 所在的磁盘再打开本程序。",
                         (unsigned long long)(avail.QuadPart / (1024 * 1024)), prog);
            }
            diag(L"开始解压内置运行时（更新后首次启动较慢属正常）");
            wchar_t emsg[512] = {0};
            BOOL unpacked = unpack_payload(self, prog, emsg, _countof(emsg));
            diag(unpacked ? L"内置运行时解压完成" : L"内置运行时解压失败");
            if (!file_exists(py))
                fail(L"内置运行时没解压出来。\n\n%s\n目录：%s", emsg, prog);
            if (!file_exists(entry))
                fail(L"程序文件没解压完整（缺 app\\server.py）。\n\n"
                     L"多半是杀毒软件把解压出来的文件删了。把下面这个目录加进杀软信任后重新打开：\n%s",
                     prog);
            HANDLE hs = CreateFileW(stamp, GENERIC_WRITE, 0, NULL, CREATE_ALWAYS,
                                    FILE_ATTRIBUTE_NORMAL, NULL);
            if (hs != INVALID_HANDLE_VALUE) {
                DWORD w = 0;
                WriteFile(hs, &want, sizeof(want), &w, NULL);
                CloseHandle(hs);
            }
        }
    }

    if (!file_exists(py) || !file_exists(entry))
        fail(L"程序文件不完整（缺 runtime\\python.exe 或 app\\server.py）。\n\n目录：%s", prog);

    // 清掉上一次的地址文件，免得读到旧的
    wchar_t urlfile[MAX_PATH * 2];
    _snwprintf_s(urlfile, _countof(urlfile), _TRUNCATE, L"%s\\url.txt", state);
    DeleteFileW(urlfile);

    // 拉起 Python 服务
    wchar_t run[4096];
    _snwprintf_s(run, _countof(run), _TRUNCATE,
                 L"\"%s\" -E -s \"%s\" --no-browser --data-dir \"%s\"", py, entry, state);
    STARTUPINFOW si;
    PROCESS_INFORMATION pi;
    ZeroMemory(&si, sizeof(si));
    si.cb = sizeof(si);
    si.dwFlags = STARTF_USESHOWWINDOW;
    si.wShowWindow = SW_HIDE;
    ZeroMemory(&pi, sizeof(pi));
    // Win7 裸机没有通用 C 运行库(UCRT)，python38.dll 会因为找不到
    // api-ms-win-crt-*.dll 直接加载失败。先探一下，给出说得清的提示。
    {
        wchar_t sysdir[MAX_PATH] = {0};
        GetSystemDirectoryW(sysdir, MAX_PATH);
        wchar_t ucrt[MAX_PATH * 2];
        _snwprintf_s(ucrt, _countof(ucrt), _TRUNCATE, L"%s\\ucrtbase.dll", sysdir);
        if (GetFileAttributesW(ucrt) == INVALID_FILE_ATTRIBUTES) {
            wchar_t appucrt[MAX_PATH * 2];
            _snwprintf_s(appucrt, _countof(appucrt), _TRUNCATE, L"%s\\ucrtbase.dll", prog);
            wchar_t appucrt2[MAX_PATH * 2];
            _snwprintf_s(appucrt2, _countof(appucrt2), _TRUNCATE, L"%s\\runtime\\ucrtbase.dll", prog);
            if (GetFileAttributesW(appucrt) == INVALID_FILE_ATTRIBUTES &&
                GetFileAttributesW(appucrt2) == INVALID_FILE_ATTRIBUTES) {
                MessageBoxW(nullptr,
                    L"这台系统缺少「通用 C 运行库（UCRT）」，界面引擎跑不起来。\n\n"
                    L"Windows 7 很常见，装一次就好（只需装一次）：\n"
                    L"  补丁号 KB2999226，或任何一个「Microsoft Visual C++ 2015-2022 运行库」\n\n"
                    L"装完再打开本程序即可。",
                    L"FileToolbox", MB_ICONWARNING);
            }
        }
    }

    if (!CreateProcessW(NULL, run, NULL, NULL, FALSE, CREATE_NO_WINDOW,
                        NULL, prog, &si, &pi))
        fail(L"界面服务启动失败。\n\nPython：%s", py);
    g_py_proc = pi.hProcess;
    diag(L"Python 进程已拉起，等待地址（同时初始化 WebView2）");

    // 与 Python 冷启动并行：先把 WebView2 环境拉起来（异步，回调在 wait_url
    // 的消息泵里派发）。此时还没有窗口，EnvDone 只缓存环境，等窗口建好再建控制器。
    CoInitializeEx(nullptr, COINIT_APARTMENTTHREADED);
    OleInitialize(nullptr);

    wchar_t loader[MAX_PATH * 2];
    _snwprintf_s(loader, _countof(loader), _TRUNCATE, L"%s\\WebView2Loader.dll", prog);
    g_inst_bm = inst;
    HMODULE mod = LoadLibraryW(loader);
    if (!mod) {
        diag(L"WebView2Loader.dll 加载失败，退化为系统浏览器");
        g_browser_mode = TRUE;
    }
    if (!g_browser_mode) {
        g_create_env = (PFN_CREATE_ENV)GetProcAddress(mod, "CreateCoreWebView2EnvironmentWithOptions");
        if (!g_create_env) {
            diag(L"WebView2Loader.dll 无导出，退化为系统浏览器");
            g_browser_mode = TRUE;
        }
    }
    // 随包固定版内核：prog\WebView2Runtime\msedgewebview2.exe 存在就用它，
    // 否则回退到机器上已装的 Evergreen 运行库（第一参 nullptr）。
    wchar_t wv2rt[MAX_PATH * 2] = {0};
    BOOL has_wv2rt = FALSE;
    _snwprintf_s(wv2rt, _countof(wv2rt), _TRUNCATE, L"%s\\WebView2Runtime", prog);
    wchar_t rt_exe[MAX_PATH * 2];
    _snwprintf_s(rt_exe, _countof(rt_exe), _TRUNCATE, L"%s\\msedgewebview2.exe", wv2rt);
    if (file_exists(rt_exe)) has_wv2rt = TRUE;
    diag(L"WebView2 内核目录: %s", has_wv2rt ? wv2rt : L"(系统 Evergreen)");

    // 第三参必须是 nullptr：曾传自定义 EnvironmentOptions，部分机器上
    // CreateEnvironment 会同步返回 E_INVALIDARG(0x80070057)，回调不触发、窗口全白。
    HRESULT he = g_create_env
        ? g_create_env(has_wv2rt ? wv2rt : nullptr, state, nullptr, new EnvDone())
        : E_FAIL;
    diag(L"CreateEnvironment 调用返回 0x%08X", (unsigned)he);
    if (!g_browser_mode && FAILED(he)) {
        diag(L"WebView2 环境创建失败，退化为系统浏览器");
        g_browser_mode = TRUE;
    }

    wchar_t url[1024];
    if (!wait_url(urlfile, url, _countof(url))) {
        DWORD code = 0;
        GetExitCodeProcess(pi.hProcess, &code);
        TerminateProcess(pi.hProcess, 1);
        if (code == 0xC0000135u)
            fail(L"界面引擎加载失败：系统缺少运行库（错误码 0xC0000135）。\n\n"
                 L"Windows 7 请装一次补丁 KB2999226，或 Microsoft Visual C++ 2015-2022 运行库，"
                 L"装完再打开本程序。");
        fail(L"界面没起来（服务没有报出地址）。\n\n"
             L"可能是端口全被占了，或者被杀毒软件拦了。\n"
             L"进程退出码：0x%08X", (unsigned)code);
    }
    g_url = url;
    diag(L"Python 地址就绪：%s", url);
    ensure_desktop_shortcut(self);

    if (g_browser_mode) {
        // 这台机器没有可用的 WebView2（Win7 很常见）：用系统默认浏览器打开界面，
        // 界面和服务都在本地跑，功能一个不少，只是没有原生窗口和拖拽。
        // 先立起投递小窗，再开浏览器：拖文件到小窗等于拖进界面
        run_drop_window_thread(inst);
        if (!open_modern_browser(browser_url())) {
            MessageBoxW(nullptr, L"没有可用的界面内核，也没能打开默认浏览器。\n\n"
                                 L"请手动在浏览器里打开下面的地址：\n"
                                 L"(地址在本程序同目录的 url.txt 里)",
                        L"FileToolbox", MB_ICONWARNING);
        }
        WaitForSingleObject(pi.hProcess, INFINITE);
        return 0;
    }

    WNDCLASSEXW wc = {0};
    wc.cbSize = sizeof(wc);
    wc.lpfnWndProc = wnd_proc;
    wc.hInstance = inst;
    wc.hCursor = LoadCursorW(NULL, IDC_ARROW);
    // 大图标给标题栏/Alt+Tab，小图标给任务栏和窗口左上角：
    // 两个都按系统实际尺寸单独取，任务栏才不会显示成一个跟桌面不一样的模糊图标。
    int cxl = GetSystemMetrics(SM_CXICON), cyl = GetSystemMetrics(SM_CYICON);
    int cxs = GetSystemMetrics(SM_CXSMICON), cys = GetSystemMetrics(SM_CYSMICON);
    wc.hIcon = (HICON)LoadImageW(inst, MAKEINTRESOURCEW(1), IMAGE_ICON, cxl, cyl, LR_DEFAULTCOLOR);
    wc.hIconSm = (HICON)LoadImageW(inst, MAKEINTRESOURCEW(1), IMAGE_ICON, cxs, cys, LR_DEFAULTCOLOR);
    if (!wc.hIcon) wc.hIcon = (HICON)LoadImageW(inst, MAKEINTRESOURCEW(1), IMAGE_ICON, 0, 0, LR_DEFAULTSIZE);
    wc.hbrBackground = (HBRUSH)GetStockObject(WHITE_BRUSH);
    wc.lpszClassName = L"FileToolboxHost";
    RegisterClassExW(&wc);

    // 一打开就把内容铺开：占工作区九成，屏幕小就跟着缩，居中。
    UINT sysdpi = host_dpi(NULL);
    // 感知态下窗口尺寸是物理像素，要按 DPI 放大；
    // 非感知态下系统会自己虚拟化，直接给逻辑尺寸，再乘就大得离谱。
    int winw = g_dpi_aware ? MulDiv(1080, (int)sysdpi, 96) : 1080;
    int winh = g_dpi_aware ? MulDiv(760, (int)sysdpi, 96) : 760;
    int winx = CW_USEDEFAULT, winy = CW_USEDEFAULT;
    RECT wa;
    if (SystemParametersInfoW(SPI_GETWORKAREA, 0, &wa, 0)) {
        int aw = wa.right - wa.left, ah = wa.bottom - wa.top;
        if (winw > aw * 92 / 100) winw = aw * 92 / 100;
        if (winh > ah * 92 / 100) winh = ah * 92 / 100;
        winx = wa.left + (aw - winw) / 2;
        winy = wa.top + (ah - winh) / 2;
    }
    // 不要系统的白标题条：整个窗口就是工具自己的界面。
    // 保留 THICKFRAME 是为了边缘还能拉大小、Aero 还肯给阴影。
    g_hwnd = CreateWindowExW(WS_EX_APPWINDOW, L"FileToolboxHost", TITLE,
                             WS_POPUP | WS_THICKFRAME | WS_MINIMIZEBOX | WS_MAXIMIZEBOX |
                             WS_SYSMENU | WS_CLIPCHILDREN, winx, winy,
                             winw, winh, NULL, NULL, inst, NULL);
    if (!g_hwnd) fail(L"窗口建不起来。");
    // class 图标在部分系统上会被任务栏缓存住，窗口建好后再按两个尺寸各压一次
    SendMessageW(g_hwnd, WM_SETICON, ICON_BIG,
                 (LPARAM)LoadImageW(inst, MAKEINTRESOURCEW(1), IMAGE_ICON, cxl, cyl, LR_DEFAULTCOLOR));
    SendMessageW(g_hwnd, WM_SETICON, ICON_SMALL,
                 (LPARAM)LoadImageW(inst, MAKEINTRESOURCEW(1), IMAGE_ICON, cxs, cys, LR_DEFAULTCOLOR));
    diag(L"系统 DPI=%u, 窗口 %dx%d", sysdpi, winw, winh);

    // 环境在等 Python 地址期间已并行初始化。窗口建好后若环境就绪，立刻建控制器；
    // 若环境还没回来，EnvDone 会在消息循环里建（g_ctrl_started 保证只建一次）。
    if (g_env_ready && g_env &&
        InterlockedCompareExchange(&g_ctrl_started, 1, 0) == 0) {
        g_env->CreateCoreWebView2Controller(g_hwnd, new CtrlDone());
    }

    // 关键：注册拖放，窗口自己接 Windows 给的真路径。
    // 三条通道一起上，因为 WebView2 那层的表现不稳定：
    //   ① OLE 的 RegisterDragDrop ② 老式的 WM_DROPFILES ③ 等控件建好后给子窗口挂
    DragAcceptFiles(g_hwnd, TRUE);
    HRESULT hrDrop = RegisterDragDrop(g_hwnd, new DropTarget());
    diag(L"窗口拖放注册: 0x%08X", (unsigned)hrDrop);
    SetTimer(g_hwnd, 1, 1200, NULL);

    ShowWindow(g_hwnd, SW_SHOW);
    UpdateWindow(g_hwnd);
    SetFocus(g_hwnd);
    diag(L"主窗口已显示，等待 WebView2 首帧");

    MSG msg;
    while (GetMessageW(&msg, NULL, 0, 0)) {
        TranslateMessage(&msg);
        DispatchMessageW(&msg);
    }

    if (g_ctrl) {
        g_ctrl->Close();
        g_ctrl->Release();
    }
    if (g_view) g_view->Release();
    TerminateProcess(pi.hProcess, 0);
    return 0;
}
