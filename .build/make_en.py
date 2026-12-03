#!/usr/bin/env python3
"""把界面「翻好」再打包，而不是运行时去贴。

读 app/i18n.js 里的词典（中文 -> English），只替换**看得见的文本**和显示类属性
（placeholder / title / aria-label / alt / label），功能性属性（value / id / name）
一律不碰，避免把模板值和参数改坏。

产出 app/en/index.html 与 app/en/app.js。英文页面里本来就没有中文，运行时不需要
监听 DOM，也就没有"中文闪一下再变英文"的事。

用法：python3 .build/make_en.py
"""
from __future__ import annotations

import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
APP = ROOT / "app"
OUT = APP / "en"

SHOW_ATTRS = ("placeholder", "title", "aria-label", "alt", "label")


def load_dict() -> dict[str, str]:
    s = (APP / "i18n.js").read_text(encoding="utf-8")
    i = s.index("var D = {") + len("var D = ")
    depth = 0
    for j in range(i, len(s)):
        if s[j] == "{":
            depth += 1
        elif s[j] == "}":
            depth -= 1
            if depth == 0:
                break
    return json.loads(s[i:j + 1])


class Tr:
    def __init__(self, d: dict[str, str]) -> None:
        self.d = d
        self.pairs = sorted(d.items(), key=lambda kv: -len(kv[0]))

    def __call__(self, text: str) -> str:
        core = text.strip()
        if core in self.d:
            return text.replace(core, self.d[core])
        # 长句不硬拼：半翻半不翻会变成"英文Mode下"这种四不像，
        # 宁可整句留原文（版本说明、长提示都属于这类）
        if len(core) > 14:
            return text
        for k, v in self.pairs:
            if k in text:
                text = text.replace(k, v)
        return text


def translate_html(html: str, tr: Tr) -> str:
    # 注释和 script/style 里的内容不参与替换
    keep: list[str] = []

    def stash(m: re.Match) -> str:
        keep.append(m.group(0))
        return f"\x00{len(keep) - 1}\x00"

    html = re.sub(r"<!--.*?-->", stash, html, flags=re.S)
    html = re.sub(r"<(script|style)\b.*?</\1>", stash, html, flags=re.S | re.I)

    # 只替换标签之间的文字
    html = re.sub(r">([^<>]+)<", lambda m: ">" + tr(m.group(1)) + "<", html)

    # 显示类属性
    attr_re = re.compile(r'\b(' + "|".join(SHOW_ATTRS) + r')="([^"]*)"')

    def attr(m: re.Match) -> str:
        return f'{m.group(1)}="{tr(m.group(2))}"'

    html = attr_re.sub(attr, html)

    def back(m: re.Match) -> str:
        return keep[int(m.group(1))]

    return re.sub(r"\x00(\d+)\x00", back, html)


def translate_js(js: str, tr: Tr) -> str:
    # 只翻字符串字面量里的中文，不碰标识符
    pat = re.compile(r"""(['"`])((?:(?!\1)[^\\\n]|\\.)*[\u4e00-\u9fa5](?:(?!\1)[^\\\n]|\\.)*)\1""")

    def one(m: re.Match) -> str:
        q, body = m.group(1), m.group(2)
        out = tr(body)
        # 译文里的撇号/引号会把原字符串截断，必须转义（原文已有的转义不重复加）
        guard = "\x00"
        out = out.replace("\\" + q, guard).replace(q, "\\" + q).replace(guard, "\\" + q)
        if q == "`":
            out = out.replace("${", "\\${")
        return q + out + q

    return pat.sub(one, js)


def main() -> None:
    d = load_dict()
    tr = Tr(d)
    OUT.mkdir(exist_ok=True)

    html = (APP / "index.html").read_text(encoding="utf-8")
    html = html.replace('lang="zh-CN"', 'lang="en"').replace('<html lang="zh">', '<html lang="en">')
    html = html.replace("<body>", '<body class="lang-en">', 1)
    # 浏览器取 app.js 时不会带 X-Lang，靠 query 告诉服务端要英文那份
    html = html.replace('src="app.js"', 'src="app.js?lang=en"')
    html = translate_html(html, tr)
    (OUT / "index.html").write_text(html, encoding="utf-8")

    (OUT / "app.js").write_text(translate_js((APP / "app.js").read_text(encoding="utf-8"), tr),
                                encoding="utf-8")

    left = re.findall(r">([^<>]*[\u4e00-\u9fa5][^<>]*)<", html)
    print(f"  英文界面已生成：app/en（词条 {len(d)} 条，可见文本余中文 {len(left)} 处）")
    for x in left[:6]:
        print("    ·", x.strip()[:70])


if __name__ == "__main__":
    main()
