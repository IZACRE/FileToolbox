#!/usr/bin/env python3
"""FileToolbox 品牌图标生成器（可再生，不改写历史母版前先备份）。

输出：
  .build/icon_master.png  1024 母版
  app/icon.png            前端 128
  .build/app.ico          Windows 多尺寸托盘/窗口图标
"""
from __future__ import annotations

from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
BUILD = ROOT / ".build"
APP = ROOT / "app"

S = 1024
RAD = 220

# 品牌色
C_TOP = (21, 149, 135)
C_BOT = (12, 94, 83)
C_LINE = (15, 114, 102)
C_PRIMARY = (14, 110, 98)
WHITE = (255, 255, 255)


def _rounded(draw: ImageDraw.ImageDraw, box, radius, fill):
    draw.rounded_rectangle(box, radius=radius, fill=fill)


def make_master() -> Image.Image:
    img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)

    # 底：纵向渐变
    grad = Image.new("RGBA", (1, S))
    for y in range(S):
        t = y / (S - 1)
        r = int(C_TOP[0] * (1 - t) + C_BOT[0] * t)
        g = int(C_TOP[1] * (1 - t) + C_BOT[1] * t)
        b = int(C_TOP[2] * (1 - t) + C_BOT[2] * t)
        grad.putpixel((0, y), (r, g, b, 255))
    grad = grad.resize((S, S))

    # 圆角遮罩
    mask = Image.new("L", (S, S), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, S - 1, S - 1), radius=RAD, fill=255)
    img.paste(grad, (0, 0), mask)
    d = ImageDraw.Draw(img)

    # 顶部柔和高光
    hl = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    hd = ImageDraw.Draw(hl)
    hd.rounded_rectangle((70, 60, S - 70, 360), radius=150, fill=(255, 255, 255, 34))
    hl = hl.filter(ImageFilter.GaussianBlur(40))
    img = Image.alpha_composite(img, hl)
    d = ImageDraw.Draw(img)

    # 后层文件（偏移，半透白，只在左上轻微露出）
    _rounded(d, (216, 206, 686, 718), 70, (255, 255, 255, 38))
    # 主文件
    fx0, fy0, fx1, fy1 = 176, 176, 700, 688
    _rounded(d, (fx0, fy0, fx1, fy1), 70, WHITE)

    # 文件横线：三条均匀圆角线（右界避开右下徽章）
    lines = [396, 496, 596]
    lw0, lw1 = 248, 556
    for ly in lines:
        d.rounded_rectangle((lw0, ly - 26, lw1, ly + 26), radius=26, fill=C_LINE)

    # 右下徽章圆：白描边 + 主题色填充 + 白色向下箭头（挂在文件右下角外）
    cx, cy, cr = 706, 700, 138
    d.ellipse((cx - cr, cy - cr, cx + cr, cy + cr), fill=C_PRIMARY, outline=WHITE, width=18)
    # 向下箭头（竖杆 + 三角头）
    aw = 24
    d.rounded_rectangle((cx - aw / 2, cy - 58, cx + aw / 2, cy + 14), radius=aw / 2, fill=WHITE)
    d.polygon(
        [(cx - 54, cy + 4), (cx + 54, cy + 4), (cx, cy + 68)],
        fill=WHITE,
    )

    return img


def main() -> None:
    BUILD.mkdir(exist_ok=True)
    master = make_master()
    master.save(BUILD / "icon_master.png")

    # 前端 128
    front = master.resize((128, 128), Image.LANCZOS)
    front.save(APP / "icon.png")

    # Windows 多尺寸 ico
    ico = master.resize((256, 256), Image.LANCZOS)
    ico.save(
        BUILD / "app.ico",
        sizes=[(16, 16), (24, 24), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)],
    )
    print("图标已生成：master 1024 / app/icon.png 128 / app.ico 多尺寸")


if __name__ == "__main__":
    main()
