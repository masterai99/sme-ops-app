"""產生 App 圖示（01hr 正式版）：墨綠底 + 米白「時鐘 0」與「1」。

    python scripts/make-icons.py

設計稿：assets/logo/01hr_icon.svg（512×512 座標）。這裡用同一組座標在 PIL 重畫，
所以 SVG 與 PNG 一致；改設計時兩邊一起改。

輸出到 assets/images/：icon.png（iOS / 通用，不透明、方形，商店自己切圓角）、
Android 自適應圖示三張（前景、背景、單色）、splash-icon.png、favicon.png。
app.json 不用改檔名（底色 #2F6B52 要與 GREEN 一致）。
"""
import math
from pathlib import Path

from PIL import Image, ImageDraw

OUT = Path(__file__).resolve().parent.parent / 'assets' / 'images'
GREEN = (47, 107, 82)      # #2F6B52 —— 品牌底色
CREAM = (251, 250, 246)    # #FBFAF6 —— 圖形色
SS = 4                     # 超取樣倍數，縮回來邊緣才平滑


def glyph(size: int, k: float, color=CREAM) -> Image.Image:
    """01hr 圖形（透明底）。座標取自 01hr_icon.svg（512 視窗，圖形中心在 256,256）。

    k = 圖形相對 SVG 原尺寸的倍率（1.0 時寬約佔畫布 58%）。
    """
    S = size * SS
    im = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    u = S / 512 * k
    fill = color + (255,)

    def p(x, y):
        return (S / 2 + (x - 256) * u, S / 2 + (y - 256) * u)

    def circle(cx, cy, r, f):
        x, y = p(cx, cy)
        d.ellipse([x - r * u, y - r * u, x + r * u, y + r * u], fill=f)

    # 時鐘 0：圓環（中心線半徑 88、筆畫 28 → 外 102、內 74）
    circle(208, 256, 102, fill)
    circle(208, 256, 74, (0, 0, 0, 0))
    # 指針（寬 18、圓頭）指向 1 點鐘方向 + 中心點
    (x0, y0), (x1, y1) = p(208, 256), p(234, 211)
    ln = math.hypot(x1 - x0, y1 - y0)
    nx, ny = -(y1 - y0) / ln * 9 * u, (x1 - x0) / ln * 9 * u
    d.polygon([(x0 + nx, y0 + ny), (x1 + nx, y1 + ny), (x1 - nx, y1 - ny), (x0 - nx, y0 - ny)], fill=fill)
    circle(234, 211, 9, fill)
    circle(208, 256, 14, fill)
    # 1：直條 + 斜旗
    (rx0, ry0), (rx1, ry1) = p(378, 154), p(406, 358)
    d.rectangle([rx0, ry0, rx1, ry1], fill=fill)
    d.polygon([p(378, 154), p(378, 184), p(342, 206), p(342, 176)], fill=fill)
    return im.resize((size, size), Image.LANCZOS)


def solid(size: int) -> Image.Image:
    return Image.new('RGBA', (size, size), GREEN + (255,))


def on(base: Image.Image, layer: Image.Image) -> Image.Image:
    out = base.copy()
    out.alpha_composite(layer)
    return out


def rounded(im: Image.Image, radius_frac: float = 112 / 512) -> Image.Image:
    S = im.width
    mask = Image.new('L', (S * SS, S * SS), 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, S * SS - 1, S * SS - 1], radius=S * SS * radius_frac, fill=255)
    out = im.copy()
    out.putalpha(mask.resize((S, S), Image.LANCZOS))
    return out


def main() -> None:
    # iOS / 通用：1024 不透明方形（App Store 不收透明圖示，圓角由系統切）
    on(solid(1024), glyph(1024, 1.0)).convert('RGB').save(OUT / 'icon.png')

    # Android 自適應：前景只放安全區（圖形對角線要落在中間 66% 圓內），背景純色，
    # 單色版給主題圖示／通知小圖
    glyph(512, 0.78).save(OUT / 'android-icon-foreground.png')
    solid(512).save(OUT / 'android-icon-background.png')
    glyph(432, 0.78).save(OUT / 'android-icon-monochrome.png')

    # 啟動畫面：米白圖形，底色在 app.json（expo-splash-screen backgroundColor）
    glyph(400, 1.365).save(OUT / 'splash-icon.png')

    # 網頁
    rounded(on(solid(48), glyph(48, 1.1))).save(OUT / 'favicon.png')


if __name__ == '__main__':
    main()
