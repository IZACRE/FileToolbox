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

#define PAYLOAD_MAGIC  0x3142544659585A4CULL   // "LZXYFTB1" 反写，只是个别名而已
#define APP_VER        L"1"
#define TITLE          L"文件工具箱"

static void fail(const wchar_t *fmt, ...) {
    wchar_t buf[1024];
    va_list ap;
    va_start(ap, fmt);
    _vsnwprintf_s(buf, _countof(buf), _TRUNCATE, fmt, ap);
    va_end(ap);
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

int WINAPI WinMain(HINSTANCE inst, HINSTANCE prev, LPSTR cmdline, int show) {
    (void)inst; (void)prev; (void)cmdline; (void)show;

    wchar_t self[MAX_PATH * 2];
    if (!GetModuleFileNameW(NULL, self, _countof(self)))
        fail(L"拿不到自己的路径。");

    // 目标目录：%LOCALAPPDATA%\FileToolbox\<版本>
    wchar_t base[MAX_PATH * 2];
    DWORD n = GetEnvironmentVariableW(L"LOCALAPPDATA", base, MAX_PATH);
    if (n == 0 || n >= MAX_PATH) {
        n = GetEnvironmentVariableW(L"TEMP", base, MAX_PATH);
        if (n == 0) fail(L"找不到可写的目录（LOCALAPPDATA 和 TEMP 都没有）。");
    }
    wchar_t root[MAX_PATH * 2];
    _snwprintf_s(root, _countof(root), _TRUNCATE, L"%s\\FileToolbox\\%s", base, APP_VER);
    mkdirs(root);

    // 有人把东西拖到这个 exe 的图标上：路径写进 drop.txt，界面那边读它
    wchar_t dropbuf[8192];
    BOOL has_drop = drop_paths(dropbuf, _countof(dropbuf));
    wchar_t dropfile[MAX_PATH * 2];
    _snwprintf_s(dropfile, _countof(dropfile), _TRUNCATE, L"%s\\drop.txt", root);
    if (has_drop) write_utf8_file(dropfile, dropbuf);

    // 已经开着一个界面了：把东西交给它处理，别再开第二个窗口
    HANDLE mtx = CreateMutexW(NULL, FALSE, L"Global\\FileToolboxSingleUI");
    if (mtx && GetLastError() == ERROR_ALREADY_EXISTS) {
        CloseHandle(mtx);
        return 0;
    }

    wchar_t py[MAX_PATH * 2], entry[MAX_PATH * 2];
    _snwprintf_s(py, _countof(py), _TRUNCATE, L"%s\\runtime\\python.exe", root);
    _snwprintf_s(entry, _countof(entry), _TRUNCATE, L"%s\\app\\server.py", root);

    // 缓存指纹：exe 里的 payload 一换，就把旧缓存整个扔掉重解。
    // 以前这里只看「文件在不在」，导致换了界面还在跑最老那份代码。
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
        _snwprintf_s(tgz, _countof(tgz), _TRUNCATE, L"%s\\ftb_payload_%s.tgz", tmp_tgz, APP_VER);

        if (dump_payload(self, tgz)) {
            wchar_t windir[MAX_PATH];
            GetWindowsDirectoryW(windir, MAX_PATH);
            wchar_t cmd[4096];
            _snwprintf_s(cmd, _countof(cmd), _TRUNCATE,
                         L"\"%s\\System32\\tar.exe\" -xzf \"%s\" -C \"%s\"", windir, tgz, root);
            BOOL ok = run_and_wait(cmd);
            DeleteFileW(tgz);
            if (!ok) { /* tar 失败就走下面的报错，别再瞎试别的 */ }
            if (!file_exists(py))
                fail(L"内置运行时没解压出来。\n\n可能是被杀毒软件拦了，或者临时目录没有写权限。\n"
                     L"目录：%s", root);
            HANDLE hs = CreateFileW(stamp, GENERIC_WRITE, 0, NULL, CREATE_ALWAYS,
                                    FILE_ATTRIBUTE_NORMAL, NULL);
            if (hs != INVALID_HANDLE_VALUE) {
                DWORD w = 0;
                WriteFile(hs, &want, sizeof(want), &w, NULL);
                CloseHandle(hs);
            }
        } else {
            // 没有 payload：说明是同目录的调试版，直接用旁边的东西
            if (!file_exists(py))
                fail(L"这个 exe 里没有内置运行时，旁边也没有 runtime 文件夹。\n\n"
                     L"你可能只拷了 exe，没拷完整包。");
        }
    }

    // 拉起界面服务；它自己会开窗口
    wchar_t run[4096];
    _snwprintf_s(run, _countof(run), _TRUNCATE,
                 L"\"%s\" \"%s\"", py, entry);
    wchar_t work[MAX_PATH * 2];
    wcsncpy_s(work, _countof(work), root, _TRUNCATE);

    STARTUPINFOW si;
    PROCESS_INFORMATION pi;
    ZeroMemory(&si, sizeof(si));
    si.cb = sizeof(si);
    si.dwFlags = STARTF_USESHOWWINDOW;
    si.wShowWindow = SW_HIDE;
    ZeroMemory(&pi, sizeof(pi));

    if (!CreateProcessW(NULL, run, NULL, NULL, FALSE, CREATE_NO_WINDOW,
                        NULL, work, &si, &pi))
        fail(L"界面服务启动失败。\n\nPython：%s", py);

    CloseHandle(pi.hProcess);
    CloseHandle(pi.hThread);
    return 0;
}
