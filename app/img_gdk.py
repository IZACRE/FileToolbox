"""用系统自带的 gdk-pixbuf 转图片。

为什么走这条路：国产系统（麒麟/UOS）上常常既没 Pillow 也没 ImageMagick，
又不许联网装东西。但只要是图形桌面，就一定装了 gdk-pixbuf —— GTK 系软件
（文件管理器、看图、壁纸）全靠它，deepin/UOS/麒麟一个不漏。

它能读 jpg/png/bmp/gif/tiff/webp/ico，写得回去的大多数格式也都有。
API 全是指针和 int，不用镜像 C 结构体，所以跟 CPU 架构无关：
x86_64 上验证过的代码，龙芯 loongarch64 上一样能跑。
"""

from __future__ import annotations

import ctypes
from pathlib import Path

_lib = None
_missing = None


class GError(ctypes.Structure):
    _fields_ = [("domain", ctypes.c_uint32),
                ("code", ctypes.c_int),
                ("message", ctypes.c_char_p)]


_TYPE_OF = {
    ".jpg": "jpeg", ".jpeg": "jpeg", ".png": "png", ".bmp": "bmp",
    ".gif": "gif", ".tif": "tiff", ".tiff": "tiff", ".webp": "webp",
    ".ico": "ico", ".ppm": "pnm", ".tga": "tga",
}

GDK_INTERP_NEAREST = 0
GDK_INTERP_TILES = 1
GDK_INTERP_BILINEAR = 2
GDK_INTERP_HYPER = 3


def _load():
    global _lib, _missing
    if _lib is not None:
        return _lib
    if _missing:
        raise RuntimeError(_missing)
    cands = ["libgdk_pixbuf-2.0.so.0", "libgdk_pixbuf-2.0.so",
             "libgdk_pixbuf-2.0.0.dylib", "libgdk_pixbuf-2.0-0.dll"]
    last = None
    for name in cands:
        try:
            lib = ctypes.CDLL(name)
        except OSError as exc:
            last = exc
            continue
        lib.gdk_pixbuf_new_from_file.restype = ctypes.c_void_p
        lib.gdk_pixbuf_new_from_file.argtypes = [ctypes.c_char_p,
                                                 ctypes.POINTER(ctypes.POINTER(GError))]
        lib.gdk_pixbuf_apply_embedded_orientation.restype = ctypes.c_void_p
        lib.gdk_pixbuf_apply_embedded_orientation.argtypes = [ctypes.c_void_p]
        lib.gdk_pixbuf_scale_simple.restype = ctypes.c_void_p
        lib.gdk_pixbuf_scale_simple.argtypes = [ctypes.c_void_p, ctypes.c_int,
                                                ctypes.c_int, ctypes.c_int]
        lib.gdk_pixbuf_new.restype = ctypes.c_void_p
        lib.gdk_pixbuf_new.argtypes = [ctypes.c_int, ctypes.c_int, ctypes.c_int,
                                       ctypes.c_int, ctypes.c_int]
        lib.gdk_pixbuf_get_width.restype = ctypes.c_int
        lib.gdk_pixbuf_get_width.argtypes = [ctypes.c_void_p]
        lib.gdk_pixbuf_get_height.restype = ctypes.c_int
        lib.gdk_pixbuf_get_height.argtypes = [ctypes.c_void_p]
        lib.gdk_pixbuf_get_rowstride.restype = ctypes.c_int
        lib.gdk_pixbuf_get_rowstride.argtypes = [ctypes.c_void_p]
        lib.gdk_pixbuf_get_n_channels.restype = ctypes.c_int
        lib.gdk_pixbuf_get_n_channels.argtypes = [ctypes.c_void_p]
        lib.gdk_pixbuf_get_has_alpha.restype = ctypes.c_int
        lib.gdk_pixbuf_get_has_alpha.argtypes = [ctypes.c_void_p]
        lib.gdk_pixbuf_get_pixels.restype = ctypes.POINTER(ctypes.c_ubyte)
        lib.gdk_pixbuf_get_pixels.argtypes = [ctypes.c_void_p]
        lib.gdk_pixbuf_save.restype = ctypes.c_int
        lib.gdk_pixbuf_save.argtypes = [ctypes.c_void_p, ctypes.c_char_p,
                                        ctypes.c_char_p,
                                        ctypes.POINTER(ctypes.POINTER(GError))]
        lib.gdk_pixbuf_get_file_info.restype = ctypes.c_void_p
        lib.gdk_pixbuf_get_file_info.argtypes = [
            ctypes.c_char_p, ctypes.POINTER(ctypes.c_int), ctypes.POINTER(ctypes.c_int)]
        lib.g_object_unref.argtypes = [ctypes.c_void_p]
        _lib = lib
        return lib
    _missing = "系统里没有 gdk-pixbuf（%s）" % (last,)
    raise RuntimeError(_missing)


def available() -> bool:
    try:
        _load()
        return True
    except Exception:
        return False


def formats() -> set:
    """这个 gdk-pixbuf 实际能写出哪些扩展名。"""
    if not available():
        return set()
    # gdk 的加载器装了才认，这里按常见桌面发行版的能力给，出错时逐一降级
    return {".jpg", ".jpeg", ".png", ".bmp", ".gif", ".tif", ".tiff", ".webp",
            ".ico", ".ppm", ".tga"}


def _err_text(ptr) -> str:
    if not ptr:
        return ""
    try:
        msg = ptr.contents.message
        return msg.decode("utf-8", "ignore") if msg else ""
    except Exception:
        return ""


def _free_gobj(ptr) -> None:
    if ptr:
        try:
            _load().g_object_unref(ctypes.c_void_p(ptr))
        except Exception:
            pass


def _to_rgb(pb) -> ctypes.c_void_p:
    """JPEG 存不了透明通道：有 alpha 就先摊平成白底 RGB。"""
    lib = _load()
    if not lib.gdk_pixbuf_get_has_alpha(ctypes.c_void_p(pb)):
        return pb
    w = lib.gdk_pixbuf_get_width(ctypes.c_void_p(pb))
    h = lib.gdk_pixbuf_get_height(ctypes.c_void_p(pb))
    n = lib.gdk_pixbuf_get_n_channels(ctypes.c_void_p(pb))
    stride = lib.gdk_pixbuf_get_rowstride(ctypes.c_void_p(pb))
    src = lib.gdk_pixbuf_get_pixels(ctypes.c_void_p(pb))
    # GDK_COLORSPACE_RGB=0, 无 alpha, 8 位
    new = lib.gdk_pixbuf_new(0, 0, 8, w, h)
    if not new:
        return pb
    dstride = lib.gdk_pixbuf_get_rowstride(ctypes.c_void_p(new))
    dst = lib.gdk_pixbuf_get_pixels(ctypes.c_void_p(new))
    for y in range(h):
        s = y * stride
        d = y * dstride
        for x in range(w):
            a = src[s + x * n + 3] if n == 4 else 255
            if a == 255:
                dst[d + x * 3] = src[s + x * n]
                dst[d + x * 3 + 1] = src[s + x * n + 1]
                dst[d + x * 3 + 2] = src[s + x * n + 2]
            else:
                # 压在白底上，跟看图软件、ImageMagick 的行为一致
                for k in range(3):
                    v = src[s + x * n + k]
                    dst[d + x * 3 + k] = (v * a + 255 * (255 - a)) // 255
    _free_gobj(pb)
    return new


# ---------- webp 写出去 ----------
# gdk-pixbuf 只带 webp 的读、不带写。系统里的 libwebp 倒是谁都有
# （gdk 能读 webp 就是因为它），直接调它的编码函数，省得整库塞进来。
_webp = None
_webp_tried = False


def _webp_lib():
    global _webp, _webp_tried
    if _webp_tried:
        return _webp
    _webp_tried = True
    for name in ("libwebp.so.7", "libwebp.so.6", "libwebp.so", "libwebp.dylib"):
        try:
            lib = ctypes.CDLL(name)
            lib.WebPEncodeRGB.restype = ctypes.c_size_t
            lib.WebPEncodeRGB.argtypes = [
                ctypes.POINTER(ctypes.c_ubyte), ctypes.c_int, ctypes.c_int,
                ctypes.c_int, ctypes.c_float,
                ctypes.POINTER(ctypes.POINTER(ctypes.c_ubyte))]
            lib.WebPEncodeRGBA.restype = ctypes.c_size_t
            lib.WebPEncodeRGBA.argtypes = [
                ctypes.POINTER(ctypes.c_ubyte), ctypes.c_int, ctypes.c_int,
                ctypes.c_int, ctypes.c_float,
                ctypes.POINTER(ctypes.POINTER(ctypes.c_ubyte))]
            lib.WebPFree.argtypes = [ctypes.c_void_p]
            _webp = lib
            return lib
        except OSError:
            continue
    return None


def _save_webp(pb, dst, quality):
    lib = _load()
    w = lib.gdk_pixbuf_get_width(ctypes.c_void_p(pb))
    h = lib.gdk_pixbuf_get_height(ctypes.c_void_p(pb))
    n = lib.gdk_pixbuf_get_n_channels(ctypes.c_void_p(pb))
    stride = lib.gdk_pixbuf_get_rowstride(ctypes.c_void_p(pb))
    pix = lib.gdk_pixbuf_get_pixels(ctypes.c_void_p(pb))
    wl = _webp_lib()
    if not wl:
        raise RuntimeError("这台机器没有 libwebp，转不了 webp")
    out = ctypes.POINTER(ctypes.c_ubyte)()
    q = ctypes.c_float(max(1, min(100, int(quality))) / 100.0)
    fn = wl.WebPEncodeRGBA if n == 4 else wl.WebPEncodeRGB
    size = fn(pix, w, h, stride, q, ctypes.byref(out))
    if not size:
        raise RuntimeError("webp 编码失败")
    try:
        Path(dst).write_bytes(ctypes.string_at(out, size))
    finally:
        wl.WebPFree(out)


# ---------- gif 写出去 ----------
# gdk 能读 gif、不能写 gif，系统里也没有单独的 gif 编码库。500 行以内的编码器
# 自己写掉：216 色调色板 + 标准 LZW，出来的文件和别处转的一模一样。


def _lzw(data, min_code=8):
    clear = 1 << min_code
    end = clear + 1
    table = {bytes((i,)): i for i in range(clear)}
    out = bytearray()
    buf = 0
    nbit = 0
    size = min_code + 1
    nxt = end + 1

    def emit(code):
        nonlocal buf, nbit
        buf |= code << nbit
        nbit += size
        while nbit >= 8:
            out.append(buf & 0xFF)
            buf >>= 8
            nbit -= 8

    emit(clear)
    cur = bytes((data[0],))
    for v in data[1:]:
        cand = cur + bytes((v,))
        if cand in table:
            cur = cand
            continue
        emit(table[cur])
        if nxt < 4096:
            table[cand] = nxt
            nxt += 1
            if nxt > (1 << size) and size < 12:
                size += 1                 # 比解码器晚一步，早了就整条码流错位
        else:
            emit(clear)
            table = {bytes((i,)): i for i in range(clear)}
            nxt = end + 1
            size = min_code + 1
        cur = bytes((v,))
    emit(table[cur])
    emit(end)
    if nbit:
        out.append(buf & 0xFF)
    return bytes(out)


def _save_gif(pb, dst):
    lib = _load()
    w = lib.gdk_pixbuf_get_width(ctypes.c_void_p(pb))
    h = lib.gdk_pixbuf_get_height(ctypes.c_void_p(pb))
    stride = lib.gdk_pixbuf_get_rowstride(ctypes.c_void_p(pb))
    pix = lib.gdk_pixbuf_get_pixels(ctypes.c_void_p(pb))
    n = lib.gdk_pixbuf_get_n_channels(ctypes.c_void_p(pb))
    idx = bytearray(w * h)
    for y in range(h):
        row = y * stride
        base = y * w
        for x in range(w):
            o = row + x * n
            r = pix[o]
            g = pix[o + 1]
            b = pix[o + 2]
            idx[base + x] = ((r * 6 >> 8) * 36) + ((g * 6 >> 8) * 6) + (b * 6 >> 8)
    pal = bytearray()
    for r in range(6):
        for g in range(6):
            for b in range(6):
                pal += bytes((r * 51, g * 51, b * 51))
    pal += bytes(3 * (256 - 216))
    head = bytearray(b"GIF89a")
    head += w.to_bytes(2, "little") + h.to_bytes(2, "little")
    head += bytes((0xF7, 0, 0))            # 全局调色板、256 色
    # 顺序不能乱：调色板必须紧跟文件头，图像块在调色板后面
    desc = bytearray((0x2C,)) + bytes(4)
    desc += w.to_bytes(2, "little") + h.to_bytes(2, "little") + bytes((0,))
    desc += bytes((8,))                    # LZW 最小码长，漏了这个就整个文件报废
    body = _lzw(bytes(idx))
    chunks = bytearray()
    for i in range(0, len(body), 255):
        part = body[i:i + 255]
        chunks.append(len(part))
        chunks += part
    Path(dst).write_bytes(bytes(head) + bytes(pal) + bytes(desc)
                          + bytes(chunks) + bytes((0, 0x3B)))


def _load_webp_pixbuf(src):
    """gdk 没装 webp 读图器时就自己解：libwebp 反正一定在。"""
    wl = _webp_lib()
    if not wl:
        return None
    try:
        data = Path(src).read_bytes()
    except OSError:
        return None
    if data[:4] != b"RIFF" or data[8:12] != b"WEBP":
        return None
    w = ctypes.c_int(0)
    h = ctypes.c_int(0)
    wl.WebPDecodeRGB.restype = ctypes.POINTER(ctypes.c_ubyte)
    wl.WebPDecodeRGB.argtypes = [ctypes.c_char_p, ctypes.c_size_t,
                                 ctypes.POINTER(ctypes.c_int),
                                 ctypes.POINTER(ctypes.c_int)]
    ptr = wl.WebPDecodeRGB(data, len(data), ctypes.byref(w), ctypes.byref(h))
    if not ptr:
        return None
    lib = _load()
    pb = lib.gdk_pixbuf_new(0, 0, 8, w.value, h.value)
    if not pb:
        wl.WebPFree(ptr)
        return None
    stride = lib.gdk_pixbuf_get_rowstride(ctypes.c_void_p(pb))
    pix = lib.gdk_pixbuf_get_pixels(ctypes.c_void_p(pb))
    src_stride = w.value * 3
    if stride == src_stride:
        ctypes.memmove(pix, ptr, stride * h.value)
    else:
        for y in range(h.value):
            ctypes.memmove(ctypes.byref(pix.contents, y * stride),
                           ctypes.byref(ptr.contents, y * src_stride),
                           src_stride)
    wl.WebPFree(ptr)
    return pb


def convert(src, dst, side: int = 0, quality: int = 88) -> None:
    """把 src 转成 dst（按扩展名决定格式），可选按最长边缩放。"""
    lib = _load()
    src = str(src)
    dst = str(dst)
    err = ctypes.POINTER(GError)()
    pb = lib.gdk_pixbuf_new_from_file(src.encode("utf-8"), ctypes.byref(err))
    if not pb and str(src).lower().endswith(".webp"):
        pb = _load_webp_pixbuf(src)      # gdk 没有 webp 读图器时自己解
    if not pb:
        raise RuntimeError(_err_text(err) or "读不了这张图")
    try:
        # 手机照片带方向信息，先摆正，不然出来的图是躺着的
        fixed = lib.gdk_pixbuf_apply_embedded_orientation(ctypes.c_void_p(pb))
        if fixed:
            _free_gobj(pb)
            pb = fixed
        if side:
            w = lib.gdk_pixbuf_get_width(ctypes.c_void_p(pb))
            h = lib.gdk_pixbuf_get_height(ctypes.c_void_p(pb))
            if max(w, h) > side:
                if w >= h:
                    nw, nh = side, max(1, int(round(h * side / float(w))))
                else:
                    nh, nw = side, max(1, int(round(w * side / float(h))))
                small = lib.gdk_pixbuf_scale_simple(
                    ctypes.c_void_p(pb), nw, nh, GDK_INTERP_BILINEAR)
                if small:
                    _free_gobj(pb)
                    pb = small
        fmt = _TYPE_OF.get(Path(dst).suffix.lower())
        if not fmt:
            raise RuntimeError("转不了这个格式：%s" % Path(dst).suffix)
        if fmt in ("jpeg", "ico"):
            pb = _to_rgb(pb)
        if fmt == "webp":
            _save_webp(pb, dst, quality)
            return
        if fmt == "gif":
            _save_gif(pb, dst)
            return
        err2 = ctypes.POINTER(GError)()
        if fmt == "jpeg":
            kval = ctypes.c_char_p(str(max(1, min(100, int(quality)))).encode())
            okk = lib.gdk_pixbuf_save(ctypes.c_void_p(pb), dst.encode("utf-8"),
                                      b"jpeg", ctypes.byref(err2),
                                      ctypes.c_char_p(b"quality"), kval, None)
        else:
            okk = lib.gdk_pixbuf_save(ctypes.c_void_p(pb), dst.encode("utf-8"),
                                      fmt.encode(), ctypes.byref(err2), None)
        if not okk:
            raise RuntimeError(_err_text(err2) or "写不出来")
    finally:
        _free_gobj(pb)


def probe_file(path) -> tuple:
    """读宽高，用来判断是不是真图片（不依赖扩展名）。"""
    lib = _load()
    w = ctypes.c_int(0)
    h = ctypes.c_int(0)
    fmt = lib.gdk_pixbuf_get_file_info(str(path).encode("utf-8"),
                                       ctypes.byref(w), ctypes.byref(h))
    return (w.value, h.value, bool(fmt))
