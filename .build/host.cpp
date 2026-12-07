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
#include <stdio.h>
#include <stdarg.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>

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
#include "WebView2.h"

typedef HRESULT (STDAPICALLTYPE *PFN_CREATE_ENV)(
    PCWSTR, PCWSTR, ICoreWebView2EnvironmentOptions *,
    ICoreWebView2CreateCoreWebView2EnvironmentCompletedHandler *);
static PFN_CREATE_ENV g_create_env = nullptr;

static wchar_t g_root[MAX_PATH * 2] = {0};
static bool    g_ui_en = false;   // 界面语言：跟网页那边一致，读 lang.txt

// 拖放进不来的时候，得有个东西能证明是"没到窗口"还是"到了没处理"。
// 每次启动重写，用户把这几行发我就够定位了。
static void diag(const wchar_t *fmt, ...) {
    if (!g_root[0]) return;
    wchar_t path[MAX_PATH * 2];
    _snwprintf_s(path, _countof(path), _TRUNCATE, L"%s\\drag.log", g_root);
    HANDLE f = CreateFileW(path, FILE_APPEND_DATA, FILE_SHARE_READ, NULL,
                           OPEN_ALWAYS, FILE_ATTRIBUTE_NORMAL, NULL);
    if (f == INVALID_HANDLE_VALUE) return;
    wchar_t buf[1024];
    va_list ap;
    va_start(ap, fmt);
    _vsnwprintf_s(buf, _countof(buf), _TRUNCATE, fmt, ap);
    va_end(ap);
    wcscat_s(buf, L"\r\n");
    DWORD w = 0;
    WriteFile(f, buf, (DWORD)(wcslen(buf) * sizeof(wchar_t)), &w, NULL);
    CloseHandle(f);
}

static ICoreWebView2Controller *g_ctrl = nullptr;
static ICoreWebView2 *g_view = nullptr;
static HWND g_hwnd = nullptr;
static const wchar_t *g_url = nullptr;
static double g_dpr = 0.0;         // 网页报上来的真实 devicePixelRatio
static bool g_dpi_aware = false;   // 进程是否真的被系统认成 DPI 感知

static void apply_scale(HWND h);   // 定义在后面，构造函数里要用
static void sync_bounds(HWND h);

// ---------- 启动 LOGO 画面 ----------
// 解压运行时、起本地服务、WebView2 首屏渲染都要等，期间主窗口还是白底。
// 用独立线程先弹一个无边框 LOGO 窗，自己跑消息泵和旋转动画；网页首次导航完成后
// 由 NavDone 通知关闭。任何一步失败都不影响主流程，另有 30 秒超时兜底，避免卡死。
static HANDLE g_splashEvt = NULL;
static HANDLE g_splashThread = NULL;
static volatile LONG g_splashClosed = 0;
static HICON g_splashIcon = NULL;
static int g_splashDpi = 96;

static void close_splash() {
    if (InterlockedExchange(&g_splashClosed, 1) == 0 && g_splashEvt)
        SetEvent(g_splashEvt);
}

// 主窗口只在首帧渲染完成后显示一次，避免“白框 + 小 LOGO”。
static volatile LONG g_main_shown = 0;
static void show_main_window() {
    if (InterlockedExchange(&g_main_shown, 1) != 0) return;
    if (g_hwnd) {
        KillTimer(g_hwnd, 3);   // 12 秒兜底定时器
        KillTimer(g_hwnd, 4);   // 首帧延迟显示定时器
        ShowWindow(g_hwnd, SW_SHOW);
        UpdateWindow(g_hwnd);
        SetFocus(g_hwnd);
    }
    close_splash();
}

class NavDone : public ICoreWebView2NavigationCompletedEventHandler {
    LONG ref_ = 1;
public:
    HRESULT STDMETHODCALLTYPE QueryInterface(REFIID riid, void **ppv) override {
        if (!ppv) return E_POINTER;
        if (riid == IID_IUnknown ||
            riid == IID_ICoreWebView2NavigationCompletedEventHandler) {
            *ppv = static_cast<ICoreWebView2NavigationCompletedEventHandler *>(this);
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
    HRESULT STDMETHODCALLTYPE Invoke(ICoreWebView2 *sender,
                                    ICoreWebView2NavigationCompletedEventArgs *args) override {
        (void)sender;
        (void)args;
        // 首次导航完成后再等 300ms 让 WebView2 合成首帧，然后才弹出主窗口；
        // 期间 LOGO 启动窗继续置顶，用户看不到白框。
        if (g_main_shown) return S_OK;
        if (g_hwnd) SetTimer(g_hwnd, 4, 300, NULL);
        else close_splash();
        return S_OK;
    }
};

static LRESULT CALLBACK splash_wndproc(HWND h, UINT msg, WPARAM wp, LPARAM lp) {
    switch (msg) {
    case WM_CREATE:
        SetWindowLongPtrW(h, GWLP_USERDATA, (LONG_PTR)GetTickCount64());
        SetTimer(h, 1, 30, NULL);
        return 0;
    case WM_TIMER: {
        bool done = false;
        if (g_splashEvt && WaitForSingleObject(g_splashEvt, 0) == WAIT_OBJECT_0)
            done = true;
        LONG_PTR t0 = GetWindowLongPtrW(h, GWLP_USERDATA);
        if (!done && t0 && GetTickCount64() - (ULONG64)t0 > 30000)
            done = true;
        if (done) {
            KillTimer(h, 1);
            DestroyWindow(h);
        } else {
            InvalidateRect(h, NULL, FALSE);
        }
        return 0;
    }
    case WM_ERASEBKGND:
        return 1;
    case WM_PAINT: {
        PAINTSTRUCT ps;
        HDC hdc = BeginPaint(h, &ps);
        RECT rc;
        GetClientRect(h, &rc);
        int W = rc.right, H = rc.bottom;
        HBRUSH bg = CreateSolidBrush(RGB(255, 255, 255));
        FillRect(hdc, &rc, bg);
        DeleteObject(bg);
        SetBkMode(hdc, TRANSPARENT);

        int isz = MulDiv(92, g_splashDpi, 96);
        int ix = (W - isz) / 2;
        int iy = MulDiv(30, g_splashDpi, 96);
        if (g_splashIcon)
            DrawIconEx(hdc, ix, iy, g_splashIcon, isz, isz, 0, NULL, DI_NORMAL);

        HFONT fTitle = CreateFontW(MulDiv(20, g_splashDpi, 96), 0, 0, 0,
            FW_SEMIBOLD, 0, 0, 0, DEFAULT_CHARSET, OUT_DEFAULT_PRECIS,
            CLIP_DEFAULT_PRECIS, CLEARTYPE_QUALITY, DEFAULT_PITCH | FF_SWISS,
            L"Microsoft YaHei UI");
        HFONT oldf = (HFONT)SelectObject(hdc, fTitle);
        SetTextColor(hdc, RGB(31, 41, 55));
        RECT tr = {0, MulDiv(132, g_splashDpi, 96), W, MulDiv(162, g_splashDpi, 96)};
        DrawTextW(hdc, L"FileToolbox", -1, &tr, DT_CENTER | DT_VCENTER | DT_SINGLELINE);
        SelectObject(hdc, oldf);
        DeleteObject(fTitle);

        HFONT fSub = CreateFontW(MulDiv(12, g_splashDpi, 96), 0, 0, 0,
            FW_NORMAL, 0, 0, 0, DEFAULT_CHARSET, OUT_DEFAULT_PRECIS,
            CLIP_DEFAULT_PRECIS, CLEARTYPE_QUALITY, DEFAULT_PITCH | FF_SWISS,
            L"Microsoft YaHei UI");
        oldf = (HFONT)SelectObject(hdc, fSub);
        SetTextColor(hdc, RGB(107, 114, 128));
        RECT sr = {0, MulDiv(164, g_splashDpi, 96), W, MulDiv(186, g_splashDpi, 96)};
        DrawTextW(hdc, L"正在启动，请稍候…", -1, &sr, DT_CENTER | DT_VCENTER | DT_SINGLELINE);
        SelectObject(hdc, oldf);
        DeleteObject(fSub);

        int r = MulDiv(11, g_splashDpi, 96);
        int cx = W / 2, cy = MulDiv(210, g_splashDpi, 96);
        int penW = MulDiv(3, g_splashDpi, 96);
        HPEN pBg = CreatePen(PS_SOLID, penW, RGB(229, 231, 235));
        HPEN pFg = CreatePen(PS_SOLID, penW, RGB(13, 148, 136));
        HGDIOBJ oldpen = SelectObject(hdc, pBg);
        HBRUSH oldbr = (HBRUSH)SelectObject(hdc, GetStockObject(NULL_BRUSH));
        Ellipse(hdc, cx - r, cy - r, cx + r, cy + r);
        SelectObject(hdc, pFg);
        int ang = (int)((GetTickCount() / 12) % 360);
        double a0 = (ang - 90) * 3.14159265358979 / 180.0;
        double a1 = (ang - 90 + 270) * 3.14159265358979 / 180.0;
        int x0 = cx + (int)(r * cos(a0)), y0 = cy + (int)(r * sin(a0));
        int x1 = cx + (int)(r * cos(a1)), y1 = cy + (int)(r * sin(a1));
        Arc(hdc, cx - r, cy - r, cx + r, cy + r, x0, y0, x1, y1);
        SelectObject(hdc, oldpen);
        SelectObject(hdc, oldbr);
        DeleteObject(pBg);
        DeleteObject(pFg);

        EndPaint(h, &ps);
        return 0;
    }
    case WM_DESTROY:
        PostQuitMessage(0);
        return 0;
    }
    return DefWindowProcW(h, msg, wp, lp);
}

static DWORD WINAPI splash_thread(LPVOID param) {
    HINSTANCE inst = (HINSTANCE)param;
    WNDCLASSW wc = {0};
    wc.lpfnWndProc = splash_wndproc;
    wc.hInstance = inst;
    wc.hCursor = LoadCursorW(NULL, IDC_ARROW);
    wc.hbrBackground = (HBRUSH)GetStockObject(WHITE_BRUSH);
    wc.lpszClassName = L"FileToolboxSplash";
    RegisterClassW(&wc);

    int W = MulDiv(340, g_splashDpi, 96);
    int H = MulDiv(250, g_splashDpi, 96);
    int x = CW_USEDEFAULT, y = CW_USEDEFAULT;
    RECT wa;
    if (SystemParametersInfoW(SPI_GETWORKAREA, 0, &wa, 0)) {
        x = wa.left + ((wa.right - wa.left) - W) / 2;
        y = wa.top + ((wa.bottom - wa.top) - H) / 2;
    }
    HWND h = CreateWindowExW(WS_EX_TOPMOST | WS_EX_TOOLWINDOW,
        L"FileToolboxSplash", L"", WS_POPUP | WS_VISIBLE,
        x, y, W, H, NULL, NULL, inst, NULL);
    if (!h) return 0;

    MSG m;
    while (GetMessageW(&m, NULL, 0, 0) > 0) {
        TranslateMessage(&m);
        DispatchMessageW(&m);
    }
    return 0;
}

static void start_splash(HINSTANCE inst) {
    if (g_splashThread) return;
    HDC hdc = GetDC(NULL);
    if (hdc) {
        int d = GetDeviceCaps(hdc, LOGPIXELSX);
        ReleaseDC(NULL, hdc);
        if (d >= 96) g_splashDpi = d;
    }
    g_splashIcon = (HICON)LoadImageW(inst, MAKEINTRESOURCEW(1), IMAGE_ICON,
        MulDiv(92, g_splashDpi, 96), MulDiv(92, g_splashDpi, 96), LR_DEFAULTCOLOR);
    g_splashEvt = CreateEventW(NULL, TRUE, FALSE, NULL);
    g_splashThread = CreateThread(NULL, 0, splash_thread, inst, 0, NULL);
    if (!g_splashThread) {
        if (g_splashEvt) { CloseHandle(g_splashEvt); g_splashEvt = NULL; }
    }
}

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

static void send_drop(HDROP drop) {
    if (g_view) send_flag(L"{\"type\":\"drag-leave\"}");
    UINT n = DragQueryFileW(drop, 0xFFFFFFFF, nullptr, 0);
    diag(L"Drop 命中，文件数=%u", (unsigned)n);
    if (n == 0) return;

    const size_t CAP = 65536;
    wchar_t *json = (wchar_t *)malloc(CAP * sizeof(wchar_t));
    wchar_t *cmd  = (wchar_t *)malloc(CAP * sizeof(wchar_t));
    if (!json || !cmd) { free(json); free(cmd); return; }
    size_t used = 0, cused = 0;
    used += (size_t)swprintf_s(json + used, CAP - used, L"{\"type\":\"drop\",\"entries\":[");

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
    HRESULT STDMETHODCALLTYPE DragOver(DWORD, POINTL, DWORD *effect) override {
        if (*effect & DROPEFFECT_COPY) *effect = DROPEFFECT_COPY;
        return S_OK;
    }
    HRESULT STDMETHODCALLTYPE DragLeave() override {
        send_flag(L"{\"type\":\"drag-leave\"}");
        return S_OK;
    }
    HRESULT STDMETHODCALLTYPE Drop(IDataObject *data, DWORD, POINTL, DWORD *effect) override {
        *effect = DROPEFFECT_NONE;
        if (!data) return S_OK;
        FORMATETC fe = {CF_HDROP, nullptr, DVASPECT_CONTENT, -1, TYMED_HGLOBAL};
        STGMEDIUM st = {0};
        if (data->GetData(&fe, &st) == S_OK) {
            HDROP drop = (HDROP)GlobalLock(st.hGlobal);
            if (drop) {
                send_drop(drop);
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
            fail(L"界面内核没起来（WebView2）。\n\nWin11 自带，按理说不用装；\n"
                 L"实在不行去微软下个「WebView2 Runtime」装一下。");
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

        if (g_view) {
            EventRegistrationToken navTok;
            HRESULT hrNav = g_view->add_NavigationCompleted(new NavDone(), &navTok);
            diag(L"nav-completed add=0x%08X", (unsigned)hrNav);
        }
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
        fail(L"WebView2 环境创建失败。\n\n这台机器可能没装 WebView2 运行时。");
        return S_OK;
    }
    env->CreateCoreWebView2Controller(g_hwnd, new CtrlDone());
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
    RECT d = {0, 0, rc.right - rc.left, rc.bottom - rc.top};
    g_ctrl->put_Bounds(d);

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

static void tray_back(HWND h) {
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
static int   g_q_pick = 0;        // 1 退出  2 缩小到右下角
static int   g_q_hover = 0;       // 1 退出  2 缩小  3 右上角的叉
static UINT  g_q_dpi = 96;
static HFONT g_q_f_title = nullptr, g_q_f_body = nullptr, g_q_f_btn = nullptr;
static RECT  g_q_rc_icon{}, g_q_rc_close{}, g_q_rc_quit{}, g_q_rc_min{};
static int   g_q_w = 0, g_q_h = 0;

#define Q_COL_TITLE   RGB(0x1B, 0x21, 0x26)
#define Q_COL_BODY    RGB(0x6B, 0x72, 0x80)
#define Q_COL_PRIMARY RGB(0x0E, 0x6E, 0x62)
#define Q_COL_PRI_HOT RGB(0x0B, 0x5B, 0x51)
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
    int rad = qS(10, dpi);

    RECT full = {0, 0, g_q_w, g_q_h};
    HBRUSH bg = CreateSolidBrush(RGB(255, 255, 255));
    FillRect(dc, &full, bg);
    DeleteObject(bg);

    // 程序图标
    int iw = g_q_rc_icon.right - g_q_rc_icon.left;
    int ih = g_q_rc_icon.bottom - g_q_rc_icon.top;
    HICON ic = (HICON)LoadImageW(GetModuleHandleW(NULL), MAKEINTRESOURCEW(1), IMAGE_ICON,
                                 iw, ih, LR_DEFAULTCOLOR);
    if (ic) {
        DrawIconEx(dc, g_q_rc_icon.left, g_q_rc_icon.top, ic, iw, ih, 0, NULL, DI_NORMAL);
        DestroyIcon(ic);
    }

    // 标题
    RECT rt = {g_q_rc_icon.right + qS(12, dpi), g_q_rc_icon.top - qS(2, dpi),
               g_q_rc_close.left - qS(8, dpi), g_q_rc_icon.bottom + qS(2, dpi)};
    q_text(dc, g_ui_en ? L"Close FileToolbox?" : L"要关掉 FileToolbox 吗？",
           rt, Q_COL_TITLE, g_q_f_title,
           DT_LEFT | DT_SINGLELINE | DT_VCENTER | DT_END_ELLIPSIS);

    // 一句说明，不啰嗦
    RECT rb = {g_q_rc_icon.left, g_q_rc_icon.bottom + qS(18, dpi),
               g_q_w - qS(26, dpi), g_q_rc_min.top - qS(12, dpi)};
    q_text(dc, g_ui_en
               ? L"Quit closes it completely. To keep it running in the background, "
                 L"minimise it to the tray."
               : L"退出就是整个关掉；想留着用，就收进右下角托盘。",
           rb, Q_COL_BODY, g_q_f_body, DT_LEFT | DT_WORDBREAK);

    // 右上角的叉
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

    // 退出（次要按钮，白底描边）
    q_fill(dc, g_q_rc_quit, (g_q_hover == 1) ? Q_COL_SOFT : RGB(255, 255, 255), rad);
    q_stroke(dc, g_q_rc_quit, (g_q_hover == 1) ? RGB(0xC9, 0xCE, 0xD6) : Q_COL_LINE, rad);
    q_text(dc, g_ui_en ? L"Quit" : L"退出", g_q_rc_quit, Q_COL_TEXT2, g_q_f_btn,
           DT_CENTER | DT_SINGLELINE | DT_VCENTER);

    // 缩小到右下角（主按钮，实心）
    q_fill(dc, g_q_rc_min, (g_q_hover == 2) ? Q_COL_PRI_HOT : Q_COL_PRIMARY, rad);
    q_text(dc, g_ui_en ? L"Minimise to tray" : L"缩小到右下角",
           g_q_rc_min, RGB(255, 255, 255), g_q_f_btn,
           DT_CENTER | DT_SINGLELINE | DT_VCENTER);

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
        wc.style = CS_DROPSHADOW;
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
    if (!g_q_f_title) {
        LOGFONTW lf = {0};
        lf.lfCharSet = DEFAULT_CHARSET;
        lstrcpyW(lf.lfFaceName, g_ui_en ? L"Segoe UI" : L"Microsoft YaHei UI");
        lf.lfHeight = -qS(18, dpi);
        lf.lfWeight = FW_SEMIBOLD;
        g_q_f_title = CreateFontIndirectW(&lf);
        lf.lfHeight = -qS(14, dpi);
        lf.lfWeight = FW_NORMAL;
        g_q_f_body = CreateFontIndirectW(&lf);
        lf.lfHeight = -qS(15, dpi);
        g_q_f_btn = CreateFontIndirectW(&lf);
    }

    g_q_w = qS(g_ui_en ? 486 : 444, dpi);
    g_q_h = qS(206, dpi);
    int pad = qS(28, dpi);
    int ics = qS(40, dpi);
    g_q_rc_icon = {pad, qS(26, dpi), pad + ics, qS(26, dpi) + ics};
    g_q_rc_close = {g_q_w - qS(14, dpi) - qS(30, dpi), qS(12, dpi),
                    g_q_w - qS(14, dpi), qS(12, dpi) + qS(30, dpi)};
    int bh = qS(40, dpi), by = g_q_h - pad - bh;
    int bw_quit = qS(g_ui_en ? 96 : 88, dpi);
    int bw_min = qS(g_ui_en ? 182 : 150, dpi), gap = qS(10, dpi);
    g_q_rc_min = {g_q_w - pad - bw_min, by, g_q_w - pad, by + bh};
    g_q_rc_quit = {g_q_rc_min.left - gap - bw_quit, by, g_q_rc_min.left - gap, by + bh};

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

    // Win11 上给个系统圆角；老系统上没效果，直角也不难看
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

// ---------- 窗口过程 ----------
static LRESULT CALLBACK wnd_proc(HWND h, UINT msg, WPARAM wp, LPARAM lp) {
    switch (msg) {
    case WM_GETMINMAXINFO: {
        MINMAXINFO *mm = (MINMAXINFO *)lp;
        UINT d = host_dpi(h);
        mm->ptMinTrackSize.x = g_dpi_aware ? MulDiv(880, (int)d, 96) : 880;
        mm->ptMinTrackSize.y = g_dpi_aware ? MulDiv(580, (int)d, 96) : 580;
        return 0;
    }
    case WM_SETFOCUS:
        // 键盘焦点必须转给 WebView2，不然就是「点输入框没反应」
        if (g_ctrl) g_ctrl->MoveFocus(COREWEBVIEW2_MOVE_FOCUS_REASON_PROGRAMMATIC);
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
        return 0;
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
        // 点叉不再直接死掉：先问一句，让人选"整个退出"还是"缩到任务栏"
        if (g_q_dlg) { SetForegroundWindow(g_q_dlg); return 0; }
        int pick = ask_quit(h);
        if (pick == 1) DestroyWindow(h);
        else if (pick == 2) { tray_add(h); ShowWindow(h, SW_HIDE); }
        return 0;
    }
    case WM_DROPFILES: {
        // 跟 OLE 那套并行的老通道。哪个先到用哪个，两个都在就不会漏。
        HDROP drop = (HDROP)wp;
        diag(L"WM_DROPFILES 到了");
        send_drop(drop);
        DragFinish(drop);
        return 0;
    }
    case WM_TIMER:
        if (wp == 4) {
            // 首帧合成完毕，弹出主窗口并关掉 LOGO 启动窗
            KillTimer(h, 4);
            show_main_window();
            return 0;
        }
        if (wp == 3) {
            // 兜底：导航回调因极端情况没来，12 秒后也得把窗口显示出来
            KillTimer(h, 3);
            show_main_window();
            return 0;
        }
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

// 等 Python 把地址写出来
static BOOL wait_url(const wchar_t *file, wchar_t *out, size_t cap) {
    for (int i = 0; i < 120; i++) {          // 最多等 24 秒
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
        Sleep(200);
    }
    return FALSE;
}

int WINAPI WinMain(HINSTANCE inst, HINSTANCE prev, LPSTR cmdline, int show) {
    (void)prev; (void)cmdline; (void)show;
    enable_dpi();   // 必须在建任何窗口之前

    wchar_t self[MAX_PATH * 2];
    if (!GetModuleFileNameW(NULL, self, _countof(self)))
        fail(L"拿不到自己的路径。");

    wchar_t base[MAX_PATH * 2];
    DWORD n = GetEnvironmentVariableW(L"LOCALAPPDATA", base, MAX_PATH);
    if (n == 0 || n >= MAX_PATH) {
        n = GetEnvironmentVariableW(L"TEMP", base, MAX_PATH);
        if (n == 0) fail(L"找不到可写的目录。");
    }
    wchar_t root[MAX_PATH * 2];
    _snwprintf_s(root, _countof(root), _TRUNCATE, L"%s\\FileToolbox\\%s", base, APP_VER);
    mkdirs(root);
    wcscpy_s(g_root, _countof(g_root), root);
    {
        wchar_t lp[MAX_PATH * 2];
        _snwprintf_s(lp, _countof(lp), _TRUNCATE, L"%s\\drag.log", root);
        DeleteFileW(lp);
    }
    diag(L"启动 版本 %s", APP_VER);

    // 拖到图标上
    wchar_t dropbuf[8192];
    BOOL has_drop = drop_paths(dropbuf, _countof(dropbuf));
    wchar_t dropfile[MAX_PATH * 2];
    _snwprintf_s(dropfile, _countof(dropfile), _TRUNCATE, L"%s\\drop.txt", root);
    if (has_drop) write_utf8_file(dropfile, dropbuf);

    // 单实例
    HANDLE mtx = CreateMutexW(NULL, FALSE, L"Global\\FileToolboxSingleUI");
    if (mtx && GetLastError() == ERROR_ALREADY_EXISTS) {
        CloseHandle(mtx);
        return 0;
    }

    // 先弹 LOGO 启动画面：解压运行时、起服务、首屏渲染期间都有反馈
    start_splash(inst);

    wchar_t py[MAX_PATH * 2], entry[MAX_PATH * 2];
    _snwprintf_s(py, _countof(py), _TRUNCATE, L"%s\\runtime\\python.exe", root);
    _snwprintf_s(entry, _countof(entry), _TRUNCATE, L"%s\\app\\server.py", root);

    // 缓存指纹
    wchar_t stamp[MAX_PATH * 2];
    _snwprintf_s(stamp, _countof(stamp), _TRUNCATE, L"%s\\.payload", root);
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
        _snwprintf_s(old_app, _countof(old_app), _TRUNCATE, L"%s\\app", root);
        _snwprintf_s(old_rt, _countof(old_rt), _TRUNCATE, L"%s\\runtime", root);
        rm_tree(old_app);
        rm_tree(old_rt);
    }

    if (stale || !file_exists(py) || !file_exists(entry)) {
        wchar_t tmp_tgz[MAX_PATH * 2];
        DWORD t = GetEnvironmentVariableW(L"TEMP", tmp_tgz, MAX_PATH);
        if (t == 0) wcscpy_s(tmp_tgz, _countof(tmp_tgz), root);
        wchar_t tgz[MAX_PATH * 2];
        _snwprintf_s(tgz, _countof(tgz), _TRUNCATE, L"%s\\ftb_%s.tgz", tmp_tgz, APP_VER);
        if (dump_payload(self, tgz)) {
            wchar_t windir[MAX_PATH];
            GetWindowsDirectoryW(windir, MAX_PATH);
            wchar_t cmd[4096];
            _snwprintf_s(cmd, _countof(cmd), _TRUNCATE,
                         L"\"%s\\System32\\tar.exe\" -xzf \"%s\" -C \"%s\"", windir, tgz, root);
            run_and_wait(cmd);
            DeleteFileW(tgz);
            if (!file_exists(py))
                fail(L"内置运行时没解压出来。\n\n可能被杀毒软件拦了。\n目录：%s", root);
            HANDLE hs = CreateFileW(stamp, GENERIC_WRITE, 0, NULL, CREATE_ALWAYS,
                                    FILE_ATTRIBUTE_NORMAL, NULL);
            if (hs != INVALID_HANDLE_VALUE) {
                DWORD w = 0;
                WriteFile(hs, &want, sizeof(want), &w, NULL);
                CloseHandle(hs);
            }
        } else {
            if (!file_exists(py))
                fail(L"这个 exe 里没有内置运行时，旁边也没有 runtime 文件夹。");
        }
    }

    // 清掉上一次的地址文件，免得读到旧的
    wchar_t urlfile[MAX_PATH * 2];
    _snwprintf_s(urlfile, _countof(urlfile), _TRUNCATE, L"%s\\url.txt", root);
    DeleteFileW(urlfile);

    // 拉起 Python 服务
    wchar_t run[4096];
    _snwprintf_s(run, _countof(run), _TRUNCATE, L"\"%s\" \"%s\" --no-browser", py, entry);
    STARTUPINFOW si;
    PROCESS_INFORMATION pi;
    ZeroMemory(&si, sizeof(si));
    si.cb = sizeof(si);
    si.dwFlags = STARTF_USESHOWWINDOW;
    si.wShowWindow = SW_HIDE;
    ZeroMemory(&pi, sizeof(pi));
    if (!CreateProcessW(NULL, run, NULL, NULL, FALSE, CREATE_NO_WINDOW,
                        NULL, root, &si, &pi))
        fail(L"界面服务启动失败。\n\nPython：%s", py);

    wchar_t url[1024];
    if (!wait_url(urlfile, url, _countof(url))) {
        TerminateProcess(pi.hProcess, 1);
        fail(L"界面没起来（服务没有报出地址）。\n\n可能是端口全被占了，或者被杀毒软件拦了。");
    }
    g_url = url;

    CoInitializeEx(nullptr, COINIT_APARTMENTTHREADED);
    OleInitialize(nullptr);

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
    g_hwnd = CreateWindowExW(0, L"FileToolboxHost", TITLE,
                             WS_OVERLAPPEDWINDOW, winx, winy,
                             winw, winh, NULL, NULL, inst, NULL);
    if (!g_hwnd) fail(L"窗口建不起来。");
    // class 图标在部分系统上会被任务栏缓存住，窗口建好后再按两个尺寸各压一次
    SendMessageW(g_hwnd, WM_SETICON, ICON_BIG,
                 (LPARAM)LoadImageW(inst, MAKEINTRESOURCEW(1), IMAGE_ICON, cxl, cyl, LR_DEFAULTCOLOR));
    SendMessageW(g_hwnd, WM_SETICON, ICON_SMALL,
                 (LPARAM)LoadImageW(inst, MAKEINTRESOURCEW(1), IMAGE_ICON, cxs, cys, LR_DEFAULTCOLOR));
    diag(L"系统 DPI=%u, 窗口 %dx%d", sysdpi, winw, winh);

    wchar_t loader[MAX_PATH * 2];
    _snwprintf_s(loader, _countof(loader), _TRUNCATE, L"%s\\WebView2Loader.dll", root);
    HMODULE mod = LoadLibraryW(loader);
    if (!mod) {
        TerminateProcess(pi.hProcess, 1);
        fail(L"缺少界面内核文件 WebView2Loader.dll。\n\n"
             L"它本该解压到：\n%s\n\n重新跑一次这个 exe 试试。", root);
    }
    g_create_env = (PFN_CREATE_ENV)GetProcAddress(mod, "CreateCoreWebView2EnvironmentWithOptions");
    if (!g_create_env) {
        TerminateProcess(pi.hProcess, 1);
        fail(L"WebView2Loader.dll 版本不对。");
    }
    // 第三参必须是 nullptr：曾传自定义 EnvironmentOptions，部分机器上
    // CreateEnvironment 会同步返回 E_INVALIDARG(0x80070057)，回调不触发、窗口全白。
    // 本地回环直连改由后端 NO_PROXY 环境变量保证，不依赖内核启动参数。
    HRESULT he = g_create_env(nullptr, root, nullptr, new EnvDone());
    diag(L"CreateEnvironment 调用返回 0x%08X", (unsigned)he);
    if (FAILED(he)) {
        TerminateProcess(pi.hProcess, 1);
        fail(L"界面内核初始化失败（错误码 0x%08X）。\n\n"
             L"请安装或修复微软 WebView2 Runtime（Win11 一般自带）：\n"
             L"https://developer.microsoft.com/microsoft-edge/webview2/\n\n"
             L"若已安装仍提示失败，请把下面目录里的 drag.log 发给作者：\n%s",
             (unsigned)he, root);
    }

    // 关键：注册拖放，窗口自己接 Windows 给的真路径。
    // 三条通道一起上，因为 WebView2 那层的表现不稳定：
    //   ① OLE 的 RegisterDragDrop ② 老式的 WM_DROPFILES ③ 等控件建好后给子窗口挂
    DragAcceptFiles(g_hwnd, TRUE);
    HRESULT hrDrop = RegisterDragDrop(g_hwnd, new DropTarget());
    diag(L"窗口拖放注册: 0x%08X", (unsigned)hrDrop);
    SetTimer(g_hwnd, 1, 1200, NULL);
    // 导航完成回调若因极端情况不来，12 秒后强制显示，避免只剩启动窗。
    SetTimer(g_hwnd, 3, 12000, NULL);

    // 先不显示主窗口：等 WebView2 首帧渲染完成（NavDone→timer4）再弹出，
    // 避免“白框 + 小 LOGO”。等待期间由独立的 LOGO 启动窗占位。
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
