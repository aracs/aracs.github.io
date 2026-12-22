"""Generate Yaqeen social sharing (Open Graph) and icon assets from the brand logo.

Requires Pillow and the Google Fonts TTF files (Playfair Display, IBM Plex Mono)
placed in the directory given by --fonts (defaults to ./fonts or system fonts).
"""

from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import argparse
import math

ROOT = Path(__file__).resolve().parent.parent
ASSETS = ROOT / "assets"
LOGO = ASSETS / "yaqeen-logo.png"

GOLD = (201, 168, 76)
GOLD_LIGHT = (225, 195, 112)
BG = (15, 15, 15)
SURFACE = (26, 26, 26)
TEXT = (232, 228, 220)
MUTED = (139, 139, 139)


def load_font(fonts_dir: Path, filename: str, fallback: str, size: int):
    candidate = fonts_dir / filename
    if candidate.exists():
        return ImageFont.truetype(str(candidate), size)
    return ImageFont.truetype(fallback, size)


def centered_text(draw, y, text, font, fill, spacing=0, canvas_width=1200):
    if spacing:
        widths = [draw.textlength(ch, font=font) for ch in text]
        total = sum(widths) + spacing * (len(text) - 1)
        x = (canvas_width - total) / 2
        for ch, w in zip(text, widths):
            draw.text((x, y), ch, font=font, fill=fill)
            x += w + spacing
    else:
        bbox = draw.textbbox((0, 0), text, font=font)
        x = (canvas_width - (bbox[2] - bbox[0])) / 2 - bbox[0]
        draw.text((x, y), text, font=font, fill=fill)


def cropped_logo():
    logo = Image.open(LOGO).convert("RGBA")
    bbox = logo.getbbox()
    return logo.crop(bbox) if bbox else logo


def make_og_image(fonts_dir: Path):
    W, H = 1200, 630
    img = Image.new("RGB", (W, H), BG)

    # Soft gold ambient glow
    glow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    gd.ellipse((W // 2 - 420, -260, W // 2 + 420, 580), fill=(201, 168, 76, 26))
    gd.ellipse((W // 2 - 220, -120, W // 2 + 220, 320), fill=(225, 195, 112, 18))
    glow = glow.filter(ImageFilter.GaussianBlur(90))
    img = Image.alpha_composite(img.convert("RGBA"), glow)

    draw = ImageDraw.Draw(img)

    # Subtle geometric grid lines
    for x in range(60, W, 60):
        draw.line((x, 0, x, H), fill=(201, 168, 76, 8), width=1)
    for y in range(60, H, 60):
        draw.line((0, y, W, y), fill=(201, 168, 76, 8), width=1)

    # Gold frame with corner accents
    draw.rectangle((28, 28, W - 28, H - 28), outline=GOLD, width=2)
    draw.rectangle((38, 38, W - 38, H - 38), outline=(201, 168, 76, 60), width=1)
    for cx, cy, dx, dy in [(28, 28, 1, 1), (W - 28, 28, -1, 1),
                           (28, H - 28, 1, -1), (W - 28, H - 28, -1, -1)]:
        draw.line((cx, cy, cx + dx * 46, cy), fill=GOLD_LIGHT, width=4)
        draw.line((cx, cy, cx, cy + dy * 46), fill=GOLD_LIGHT, width=4)

    # Logo
    logo = cropped_logo()
    logo.thumbnail((150, 150), Image.Resampling.LANCZOS)
    img.alpha_composite(logo, ((W - logo.width) // 2, 72))

    mono_bold = load_font(fonts_dir, "IBMPlexMono-SemiBold.ttf", "C:\\Windows\\Fonts\\consolab.ttf", 76)
    serif = load_font(fonts_dir, "PlayfairDisplay.ttf", "C:\\Windows\\Fonts\\georgiai.ttf", 44)
    mono_small = load_font(fonts_dir, "IBMPlexMono-Regular.ttf", "C:\\Windows\\Fonts\\consola.ttf", 18)

    centered_text(draw, 238, "YAQEEN", mono_bold, GOLD_LIGHT, spacing=14)
    centered_text(draw, 348, "Navigate the Noise.", serif, TEXT)
    draw.line((W // 2 - 130, 430, W // 2 + 130, 430), fill=GOLD, width=2)
    centered_text(draw, 462, "AI-POWERED FACT CHECKING  •  LIVE SOURCE VERIFICATION", mono_small, MUTED)
    centered_text(draw, 530, "aracs.github.io/Yaqeen", mono_small, GOLD)

    img.convert("RGB").save(ASSETS / "og-image.png", "PNG", optimize=True)


def make_icons():
    logo = cropped_logo()

    favicon = logo.copy()
    favicon.thumbnail((64, 64), Image.Resampling.LANCZOS)
    canvas = Image.new("RGBA", (64, 64), (0, 0, 0, 0))
    canvas.alpha_composite(favicon, ((64 - favicon.width) // 2, (64 - favicon.height) // 2))
    canvas.save(ASSETS / "favicon.png", "PNG", optimize=True)

    touch = Image.new("RGBA", (180, 180), BG + (255,))
    td = ImageDraw.Draw(touch)
    td.rectangle((6, 6, 173, 173), outline=GOLD, width=3)
    icon = logo.copy()
    icon.thumbnail((130, 130), Image.Resampling.LANCZOS)
    touch.alpha_composite(icon, ((180 - icon.width) // 2, (180 - icon.height) // 2))
    touch.convert("RGB").save(ASSETS / "apple-touch-icon.png", "PNG", optimize=True)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--fonts", type=Path, default=Path(__file__).resolve().parent / "fonts")
    args = parser.parse_args()
    make_og_image(args.fonts)
    make_icons()
    print("Generated assets/og-image.png, assets/favicon.png, assets/apple-touch-icon.png")


if __name__ == "__main__":
    main()
