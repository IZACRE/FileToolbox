// ftunpack.h — 自带的 gzip + tar 解包内核（不依赖系统 tar.exe）
// 只处理 ustar/GNU 常规项：普通文件、目录、GNU 长文件名；其余（链接、pax）跳过。
// 写盘动作通过回调交给调用方：Windows 侧用宽字符 API，Linux 侧用 POSIX。
// 依赖 miniz 的 tinfl（inflate）。
#pragma once
#include <stdint.h>
#include <string.h>
#include <stdlib.h>
#include <stdio.h>
#include "miniz.h"

// 回调：返回 0 成功，非 0 失败（调用方自行记录原因）
struct UnpackSink {
    void *ud;
    int (*dir)(void *ud, const char *name);                       // 建目录
    int (*file_begin)(void *ud, const char *name, uint64_t size); // 开始写文件
    int (*file_data)(void *ud, const void *data, size_t n);       // 写数据
    int (*file_end)(void *ud);                                    // 结束写文件
};

namespace ftunpack {

static const int BLK = 512;
static const size_t DICT = TINFL_LZ_DICT_SIZE;   // 32KB

// ---- 八进制字段 ----
static uint64_t octal(const unsigned char *p, int n) {
    uint64_t v = 0;
    int i = 0;
    while (i < n && (p[i] == ' ')) i++;
    for (; i < n; i++) {
        unsigned char c = p[i];
        if (c < '0' || c > '7') break;
        v = v * 8 + (uint64_t)(c - '0');
    }
    return v;
}

struct Tar {
    UnpackSink *sink;
    unsigned char hdr[BLK];
    int hdr_fill;
    int state;            // 0=收头部 1=收数据 2=收填充
    uint64_t need;        // 还要收多少数据字节
    uint64_t pad;         // 数据后还要跳过多少填充
    char longname[4096];
    int longname_len;
    char pending_name[4096];
    int failed;
    int ended;

    void reset() {
        hdr_fill = 0;
        state = 0;
        need = pad = 0;
        longname_len = 0;
        pending_name[0] = 0;
        failed = 0;
        ended = 0;
        sink = 0;
    }

    void start_header() {
        hdr_fill = 0;
        state = 0;
    }

    // 处理一个 512 头
    void handle_header() {
        if (hdr[0] == 0) {                 // 全零块=归档结束
            ended = 1;
            return;
        }
        char name[4096];
        name[0] = 0;
        const char *hname = (const char *)hdr;
        int nlen = 0;
        while (nlen < 100 && hname[nlen]) nlen++;
        memcpy(name, hname, (size_t)nlen);
        name[nlen] = 0;

        // ustar 前缀（长路径拼接）
        char prefix[156];
        int plen = 0;
        const char *hp = (const char *)hdr + 345;
        if (memcmp((const char *)hdr + 257, "ustar", 5) == 0) {
            while (plen < 155 && hp[plen]) plen++;
            memcpy(prefix, hp, (size_t)plen);
            prefix[plen] = 0;
            if (plen > 0) {
                char joined[4096];
                snprintf(joined, sizeof(joined), "%s/%s", prefix, name);
                strncpy(name, joined, sizeof(name) - 1);
                name[sizeof(name) - 1] = 0;
            }
        }
        uint64_t size = octal(hdr + 124, 12);
        char type = (char)hdr[156];
        pending_name[0] = 0;               // 每项先清标记，避免继承上一条的

        if (type == 'L') {                 // GNU 长文件名：数据就是名字
            longname_len = 0;
            need = size;
            pad = (BLK - (size % BLK)) % BLK;
            state = 1;
            pending_name[0] = 1;           // 标记"这是长名块"
            return;
        }
        if (type == 'x') {                 // pax 扩展头：里面可能带真实路径
            longname_len = 0;
            need = size;
            pad = (BLK - (size % BLK)) % BLK;
            state = 1;
            pending_name[0] = 4;
            return;
        }
        if (type == 'g' || type == 'K' || type == 'X') {
            need = size;
            pad = (BLK - (size % BLK)) % BLK;
            state = 1;
            pending_name[0] = 3;
            return;
        }

        if (longname_len > 0) {            // 用长名替换
            longname[longname_len] = 0;
            strncpy(name, longname, sizeof(name) - 1);
            name[sizeof(name) - 1] = 0;
        }
        longname_len = 0;

        if (type == '5') {
            if (sink->dir && sink->dir(sink->ud, name) != 0) failed = 1;
            return;                        // 目录无数据
        }
        if (type == '0' || type == 0 || type == 7) {
            if (sink->file_begin && sink->file_begin(sink->ud, name, size) != 0) {
                failed = 1;
                need = size;               // 仍然要跳过数据
                pad = (BLK - (size % BLK)) % BLK;
                state = 1;
                pending_name[0] = 3;       // 丢弃
                return;
            }
            need = size;
            pad = (BLK - (size % BLK)) % BLK;
            if (size > 0) {
                state = 1;
            } else {
                if (sink->file_end) sink->file_end(sink->ud);
            }
            return;
        }
        // 其他类型：跳过数据
        need = size;
        pad = (BLK - (size % BLK)) % BLK;
        if (size > 0) { state = 1; pending_name[0] = 3; }
    }

    // 喂入解压后的字节
    void feed(const unsigned char *p, size_t n) {
        while (n > 0 && !failed) {
            if (state == 0) {
                size_t take = (size_t)(BLK - hdr_fill);
                if (take > n) take = n;
                memcpy(hdr + hdr_fill, p, take);
                hdr_fill += (int)take;
                p += take; n -= take;
                if (hdr_fill == BLK) {
                    hdr_fill = 0;
                    handle_header();
                    if (ended) return;
                }
            } else if (state == 1) {
                size_t take = n;
                if ((uint64_t)take > need) take = (size_t)need;
                char marker = pending_name[0];
                if (marker == 1) {         // 长名
                    size_t room = sizeof(longname) - 1 - (size_t)longname_len;
                    if (take > room) take = room;
                    memcpy(longname + longname_len, p, take);
                    longname_len += (int)take;
                } else if (marker == 4) {  // pax 头
                    size_t room = sizeof(longname) - 1 - (size_t)longname_len;
                    if (take > room) take = room;
                    memcpy(longname + longname_len, p, take);
                    longname_len += (int)take;
                } else if (marker == 0) {  // 正常文件
                    if (sink->file_data && sink->file_data(sink->ud, p, take) != 0)
                        failed = 1;
                }
                p += take; n -= take;
                need -= take;
                if (need == 0) {
                    if (marker == 0 && sink->file_end) sink->file_end(sink->ud);
                    if (marker == 4) {
                        longname[longname_len] = 0;
                        // 记录形如 "26 path=xxx\n"，找 "path=" 后到换行
                        char *hit = strstr(longname, "path=");
                        if (hit) {
                            hit += 5;
                            char *nl = strchr(hit, '\n');
                            size_t vlen = nl ? (size_t)(nl - hit) : strlen(hit);
                            if (vlen >= sizeof(longname)) vlen = sizeof(longname) - 1;
                            memmove(longname, hit, vlen);
                            longname[vlen] = 0;
                            longname_len = (int)vlen;
                        } else {
                            longname_len = 0;
                        }
                    }
                    state = 2;
                }
            } else {                       // 跳过填充
                size_t take = n;
                if ((uint64_t)take > pad) take = (size_t)pad;
                p += take; n -= take;
                pad -= take;
                if (pad == 0) start_header();
            }
        }
    }
};

// 解开 gzip（跳过 gzip 头，喂 deflate 给 tinfl），把结果交给 tar
static int gunzip_tar(FILE *fp, UnpackSink *sink, char *err, size_t errlen) {
    unsigned char gz[10];
    if (fread(gz, 1, 10, fp) != 10 || gz[0] != 0x1f || gz[1] != 0x8b || gz[2] != 8) {
        if (err) snprintf(err, errlen, "不是有效的 gzip 数据");
        return -1;
    }
    unsigned char flg = gz[3];
    if (flg & 4) {                     // FEXTRA
        unsigned char x[2];
        if (fread(x, 1, 2, fp) != 2) return -1;
        unsigned int xlen = (unsigned int)(x[0] | (x[1] << 8));
        while (xlen--) fgetc(fp);
    }
    if (flg & 8) { while (fgetc(fp) > 0) {} }    // FNAME
    if (flg & 16) { while (fgetc(fp) > 0) {} }   // FCOMMENT
    if (flg & 2) { fgetc(fp); fgetc(fp); }       // FHCRC

    tinfl_decompressor d;
    tinfl_init(&d);
    unsigned char *dict = (unsigned char *)malloc(DICT);
    unsigned char *inbuf = (unsigned char *)malloc(65536);
    if (!dict || !inbuf) { free(dict); free(inbuf); return -1; }

    Tar tar;
    tar.reset();
    tar.sink = sink;

    size_t dst_ofs = 0;
    size_t src_ofs = 0, src_size = 0;
    int eof = 0;
    int rc = 0;

    for (;;) {
        if (src_ofs >= src_size) {
            src_size = fread(inbuf, 1, 65536, fp);
            src_ofs = 0;
            if (src_size == 0) eof = 1;
        }
        size_t in_bytes = src_size - src_ofs;
        size_t out_bytes = DICT - dst_ofs;
        mz_uint32 flags = eof ? 0 : TINFL_FLAG_HAS_MORE_INPUT;

        tinfl_status st = tinfl_decompress(&d, inbuf + src_ofs, &in_bytes,
                                           dict, dict + dst_ofs, &out_bytes, flags);
        src_ofs += in_bytes;
        dst_ofs += out_bytes;

        if (dst_ofs == DICT) {
            tar.feed(dict, dst_ofs);
            dst_ofs = 0;
            if (tar.failed) { rc = -2; break; }
            if (tar.ended) break;
        }
        if (st == TINFL_STATUS_DONE) {
            if (dst_ofs) tar.feed(dict, dst_ofs);
            break;
        }
        if (st < 0) {
            if (err) snprintf(err, errlen, "解压失败（inflate 状态 %d）", (int)st);
            rc = -3;
            break;
        }
        if (eof && in_bytes == 0 && out_bytes == 0) {
            if (err) snprintf(err, errlen, "数据提前结束");
            rc = -4;
            break;
        }
    }
    free(dict);
    free(inbuf);
    if (rc == 0 && tar.failed) rc = -2;
    if (rc == -2 && err) snprintf(err, errlen, "写文件失败");
    return rc;
}

} // namespace ftunpack
