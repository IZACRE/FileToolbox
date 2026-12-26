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
import re as _re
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
        # 拼不出干净英文就不拼：半翻半留会变成"Format混了"这种四不像，
        # 宁可整句留原文，由构建门禁把它揪出来再补译文
        out = text
        for k, v in self.pairs:
            if k in out:
                out = out.replace(k, v)
        if re.search(r"[\u4e00-\u9fa5]", out):
            return text
        return out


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
    """只按「整个字符串字面量」查表，绝不做子串替换——子串替换会把长句啃成
    "已Done" 这种半中半英的东西。"""
    raw = json.loads((ROOT / ".build" / "en_tpl.json").read_text(encoding="utf-8"))
    tpl = {}
    for k, v in raw.items():
        kk = k[1:-1] if k.startswith("`") and k.endswith("`") else k
        vv = v[1:-1] if v.startswith("`") and v.endswith("`") else v
        tpl[kk] = vv

    pat = re.compile(r"""(['"`])((?:(?!\1)[^\\\n]|\\.)*[\u4e00-\u9fa5](?:(?!\1)[^\\\n]|\\.)*)\1""")

    def one(m: re.Match) -> str:
        q, body = m.group(1), m.group(2)
        if body in tpl:
            return q + tpl[body] + q
        if "${" in body:
            return m.group(0)
        out = tr(body)
        if re.search(r"[\u4e00-\u9fa5]", out):
            return m.group(0)
        guard = "\x00"
        out = out.replace("\\" + q, guard).replace(q, "\\" + q).replace(guard, "\\" + q)
        return q + out + q

    return pat.sub(one, js)


def translate_doc(seg: str, table: dict) -> tuple[str, int]:
    """把说明正文整段翻成英文：按整句对照，没配英文的原样保留（缺译会报数）。"""
    missing = [0]

    def repl(m):
        raw = m.group(1)
        core = raw.strip()
        if not core or core not in table:
            if core and _re.search(r"[\u4e00-\u9fff]", core):
                missing[0] += 1
            return m.group(0)
        lead = raw[: raw.index(core)]
        tail = raw[raw.index(core) + len(core):]
        return ">" + lead + table[core] + tail + "<"

    seg = _re.sub(r">([^<]+)<", repl, seg)
    return seg, missing[0]


def main() -> None:
    d = load_dict()
    tr = Tr(d)
    OUT.mkdir(exist_ok=True)

    html = (APP / "index.html").read_text(encoding="utf-8")
    html = html.replace('lang="zh-CN"', 'lang="en"').replace('<html lang="zh">', '<html lang="en">')
    # body 上带着 ondragover 之类的属性，按标签整体替换，别指望正好是 <body>
    html = re.sub(r"<body\b([^>]*)>",
                  lambda m: '<body' + m.group(1) + ' class="lang-en">',
                  html, count=1)
    # 浏览器取 app.js 时不会带 X-Lang，靠 query 告诉服务端要英文那份。
    # 地址上原本就带着 ?v=143 这种版本号，得连版本号一起换掉，不然匹配不上
    html = re.sub(r'src="app\.js(\?[^"]*)?"', 'src="app.js?lang=en"', html, count=1)
    # 版本说明整块单独处理：按整句对照表翻成英文，结构不动
    doc_seg = ""
    k = html.find('<div class="doc-body">')
    if k >= 0:
        depth, end = 0, len(html)
        for m in re.finditer(r"<div\b|</div>", html[k:]):
            depth += 1 if m.group(0) == "<div" else -1
            if depth == 0:
                end = k + m.end()
                break
        doc_seg = html[k:end]
        html = html[:k] + "@@DOCBODY@@" + html[end:]

    doc_en = json.loads((ROOT / ".build" / "en_doc.json").read_text(encoding="utf-8"))
    if doc_seg:
        doc_seg, miss = translate_doc(doc_seg, doc_en)
        if miss:
            print(f"    · 说明里有 {miss} 处还没配英文，已保留原文")

    html = translate_html(html, tr)
    # 说明区先留占位符：它的译文归 en_doc.json 管，缺译时保留原文是既定行为，
    # 不能让门禁因为它整页构建失败。写完 html 之前再拼回去。
    doc_placeholder_in_use = "@@DOCBODY@@" in html

    # 翻译读现代写法原文（app.src.js），app.js 是给老内核的降级产物，结构已变，不适合按行翻译
    src_js = APP / "app.src.js"
    if not src_js.exists():
        src_js = APP / "app.js"
    js_en = translate_js(src_js.read_text(encoding="utf-8"), tr)
    js_en = js_en.replace(
        "b.textContent = p.name;",
        "b.textContent = ({'\\u684c\\u9762': 'Desktop', '\\u6587\\u6863': 'Documents', "
        "'\\u4e0b\\u8f7d': 'Downloads'})[p.name] || p.name;")
    (OUT / "app.js").write_text(js_en, encoding="utf-8")

    # 硬门禁：英文页里只要还看得见中文，构建直接失败，逼着补译文
    probe = re.sub(r"<!--.*?-->", "", html, flags=re.S)
    probe = re.sub(r"<script\b[^>]*>.*?</script>", "", probe, flags=re.S)
    probe = re.sub(r"<style\b[^>]*>.*?</style>", "", probe, flags=re.S)
    left = [x.strip() for x in re.findall(r">([^<>]*[\u4e00-\u9fa5][^<>]*)<", probe) if x.strip()]
    js_en = (APP / "en" / "app.js").read_text(encoding="utf-8")
    js_probe = re.sub(r"/\*.*?\*/", "", js_en, flags=re.S)
    js_probe = re.sub(r"(?m)//.*$", "", js_probe)
    # 中文数字表（零壹贰…）是功能数据，不是界面文案，豁免
    DIGITS = set("零壹贰叁肆伍陆柒捌玖拾佰仟一二三四五六七八九十百千万亿两")
    js_left = []
    for body in re.findall(r"""(['"`])((?:(?!\1)[^\\\n]|\\.)*[\u4e00-\u9fa5](?:(?!\1)[^\\\n]|\\.)*)\1""", js_probe):
        t = body[1]
        if set(t) <= DIGITS or "${" in t or "replace(/" in t:
            continue
        js_left.append(t)
    if not left and not js_left:
        # 门禁过了才把词典接到英文页开头：后端回来的整句（运行记录、提示条）要在运行时翻。
        # 词典的键是中文，放前面会被上面的门禁当成"没翻干净"。
        head = ("(function(){var D=" + json.dumps(d, ensure_ascii=False)
                + ";window.FTLang={get:function(){return 'en';},"
                  "T:function(z){return (typeof z==='string'&&D[z])?D[z]:z;}};})();\n")
        (OUT / "app.js").write_text(head + js_en, encoding="utf-8")

    if doc_placeholder_in_use:
        html = html.replace("@@DOCBODY@@", doc_seg)
    (OUT / "index.html").write_text(html, encoding="utf-8")

    if left or js_left:
        print("  !! 英文页仍有中文，构建中止：")
        for x in left[:10]:
            print("     html:", x[:70])
        for x in js_left[:10]:
            print("     js  :", x[:40])
        raise SystemExit(1)
    print(f"  英文界面已生成：app/en（词条 {len(d)} 条，可见文本余中文 {len(left)} 处）")
    for x in left[:6]:
        print("    ·", x.strip()[:70])


if __name__ == "__main__":
    main()
