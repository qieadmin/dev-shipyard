#!/usr/bin/env python3
"""Build transparent DevStation brand assets from the official white-background logo.

The source artwork is scripts/brand/devstation-logo-source.png. Cube faces stay
white; the page background, letter counters and circuit-node holes become
transparent, with anti-aliased edges unblended from white so dark surfaces
do not show a halo.
"""

from __future__ import annotations

import base64
from io import BytesIO
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "scripts/brand/devstation-logo-source.png"
PUBLIC = ROOT / "public"

# Isometric cube silhouette, kept inside the outline so outer fringe is matted.
CUBE_POLY = [
    (724, 282),
    (864, 348),
    (864, 528),
    (724, 554),
    (584, 528),
    (584, 348),
]
WORDMARK_CUT_Y = 780
BRAND_BG = (11, 7, 32, 255)


def extract_rgba(src: Image.Image) -> Image.Image:
    rgb = np.array(src.convert("RGB")).astype(np.float32)
    h, w = rgb.shape[:2]
    mn = rgb.min(axis=2)

    cube_img = Image.new("L", (w, h), 0)
    ImageDraw.Draw(cube_img).polygon(CUBE_POLY, fill=255)
    cube_img = cube_img.filter(ImageFilter.MinFilter(7))
    cube_white = (np.array(cube_img) > 127) & (mn >= 228)

    core = np.array(
        Image.fromarray(np.clip(mn, 0, 255).astype(np.uint8)).filter(ImageFilter.MinFilter(5))
    ).astype(np.float32)

    bg = (core >= 248) & (mn >= 248) & ~cube_white
    denom = np.maximum(255.0 - core, 1.0)
    alpha = np.clip((255.0 - mn) / denom, 0.0, 1.0)
    alpha = np.where(mn <= core + 1.5, 1.0, alpha)
    alpha[bg] = 0.0
    alpha[cube_white] = 1.0
    alpha[alpha < 0.04] = 0.0

    out = rgb.copy()
    need = (alpha > 0.02) & (alpha < 0.995) & ~cube_white
    aa = np.maximum(alpha, 1e-3)
    for c in range(3):
        recovered = (rgb[:, :, c] - (1.0 - alpha) * 255.0) / aa
        out[:, :, c] = np.where(need, np.clip(recovered, 0, 255), rgb[:, :, c])
    out[cube_white] = rgb[cube_white]

    return Image.fromarray(
        np.dstack(
            [
                np.clip(out, 0, 255).astype(np.uint8),
                np.clip(alpha * 255.0, 0, 255).astype(np.uint8),
            ]
        ),
        "RGBA",
    )


def crop_content(img: Image.Image, pad: int, y_cut: int | None = None) -> Image.Image:
    arr = np.array(img)
    if y_cut is not None:
        arr[y_cut:, :, 3] = 0
        img = Image.fromarray(arr, "RGBA")
    ys, xs = np.where(arr[:, :, 3] > 10)
    h, w = arr.shape[:2]
    x0, x1 = max(0, int(xs.min()) - pad), min(w - 1, int(xs.max()) + pad)
    y0, y1 = max(0, int(ys.min()) - pad), min(h - 1, int(ys.max()) + pad)
    return img.crop((x0, y0, x1 + 1, y1 + 1))


def square_mark(emblem: Image.Image, pad: int = 12) -> Image.Image:
    side = max(emblem.size) + pad
    canvas = Image.new("RGBA", (side, side), (0, 0, 0, 0))
    canvas.paste(
        emblem,
        ((side - emblem.size[0]) // 2, (side - emblem.size[1]) // 2),
        emblem,
    )
    return canvas


def fit_on_canvas(
    mark: Image.Image,
    size: int,
    fill: float,
    background: tuple[int, int, int, int] | None,
) -> Image.Image:
    canvas = Image.new("RGBA", (size, size), background or (0, 0, 0, 0))
    target = max(1, int(size * fill))
    fitted = mark.copy()
    fitted.thumbnail((target, target), Image.Resampling.LANCZOS)
    canvas.paste(
        fitted,
        ((size - fitted.size[0]) // 2, (size - fitted.size[1]) // 2),
        fitted,
    )
    return canvas


def png_bytes(img: Image.Image) -> bytes:
    buf = BytesIO()
    img.save(buf, format="PNG", optimize=True)
    return buf.getvalue()


def write_svg_icon(path: Path, mark: Image.Image, size: int, background: str | None) -> None:
    icon = fit_on_canvas(mark, size, 0.92 if background is None else 0.78, None)
    if background:
        canvas = Image.new("RGBA", (size, size), background)
        canvas.alpha_composite(icon)
        icon = canvas
    b64 = base64.b64encode(png_bytes(icon)).decode("ascii")
    bg = f'<rect width="{size}" height="{size}" fill="{background}"/>' if background else ""
    path.write_text(
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {size} {size}" width="{size}" height="{size}">'
        f"{bg}<image width=\"{size}\" height=\"{size}\" href=\"data:image/png;base64,{b64}\"/></svg>\n",
        encoding="utf-8",
    )


def write_og(lockup: Image.Image) -> None:
    card = Image.new("RGB", (1200, 630), BRAND_BG[:3])
    overlay = Image.new("RGBA", (1200, 630), (0, 0, 0, 0))
    fitted = lockup.copy()
    fitted.thumbnail((520, 430), Image.Resampling.LANCZOS)
    overlay.paste(fitted, (88, (630 - fitted.size[1]) // 2), fitted)
    card = Image.alpha_composite(card.convert("RGBA"), overlay).convert("RGB")
    draw = ImageDraw.Draw(card)
    title = ImageFont.truetype("/usr/share/fonts/truetype/macos/Inter-SemiBold.ttf", 42)
    body = ImageFont.truetype("/usr/share/fonts/truetype/macos/Inter-Regular.ttf", 26)
    kicker = ImageFont.truetype("/usr/share/fonts/truetype/jetbrains-mono/JetBrainsMono-Medium.ttf", 18)
    text_x = 640
    draw.text((text_x, 214), "Your idea. Your app.", font=title, fill=(245, 242, 255))
    draw.text((text_x, 268), "Any AI.", font=title, fill=(229, 140, 200))
    draw.text(
        (text_x, 340),
        "Build, test and launch on QIE.",
        font=body,
        fill=(207, 199, 230),
    )
    draw.text((text_x, 400), "DEVSTATION.QIE.DIGITAL", font=kicker, fill=(185, 166, 238))
    card.save(PUBLIC / "og-image.png", optimize=True)


def main() -> None:
    src = Image.open(SOURCE)
    rgba = extract_rgba(src)
    lockup = crop_content(rgba, pad=28)
    mark = square_mark(crop_content(rgba, pad=20, y_cut=WORDMARK_CUT_Y))

    mark.save(PUBLIC / "devstation-mark.png", optimize=True)
    lockup.save(PUBLIC / "devstation-logo.png", optimize=True)
    mark.resize((192, 192), Image.Resampling.LANCZOS).save(
        ROOT / "src/assets/logo-mark.png", optimize=True
    )

    fit_on_canvas(mark, 32, 0.94, None).save(PUBLIC / "favicon-32.png", optimize=True)
    fit_on_canvas(mark, 256, 0.94, None).save(
        PUBLIC / "favicon.ico",
        format="ICO",
        sizes=[(16, 16), (32, 32), (48, 48)],
    )

    fit_on_canvas(mark, 180, 0.90, None).save(PUBLIC / "apple-touch-icon.png", optimize=True)
    fit_on_canvas(mark, 192, 0.90, None).save(PUBLIC / "icon-192.png", optimize=True)
    fit_on_canvas(mark, 512, 0.90, None).save(PUBLIC / "icon-512.png", optimize=True)
    fit_on_canvas(mark, 512, 0.62, BRAND_BG).save(PUBLIC / "icon-maskable-512.png", optimize=True)

    write_svg_icon(PUBLIC / "favicon.svg", mark, 64, None)
    write_svg_icon(PUBLIC / "bimi-logo.svg", mark, 512, "#0b0720")
    write_og(lockup)
    print("wrote transparent DevStation brand assets")


if __name__ == "__main__":
    main()
