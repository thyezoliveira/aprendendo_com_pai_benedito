"""Generate optimized WebP images and copy MP3 SFX into public/assets/ (leaving originals untouched)."""
from __future__ import annotations

import shutil
from pathlib import Path
import numpy as np
from PIL import Image

ROOT = Path("/home/thyez/Documentos/projetos_pessoais/aprendendo_com_pai_benedito")
IMG_DIR = ROOT / "images"
CARDS_SRC = IMG_DIR / "cards"
SFX_SRC = ROOT / "sfx"

OUT_DIR = ROOT / "public" / "assets"
CARDS_OUT = OUT_DIR / "cards"
SFX_OUT = OUT_DIR / "sfx"

CARD_SLUG_MAP = {
    "iansa(oya).jpeg": "iansa_oya.webp",
}

SFX_FILES = [
    "axe_comemoracao.mp3",
    "virar_carta.mp3",
    "erro.mp3",
    "vitoria.mp3",
]


def save_webp(src: Path, dst: Path, size: tuple[int, int] | None = None, quality: int = 84) -> int:
    dst.parent.mkdir(parents=True, exist_ok=True)
    with Image.open(src) as im:
        has_alpha = im.mode in ("RGBA", "LA") or ("transparency" in im.info)
        conv = im.convert("RGBA" if has_alpha else "RGB")
        if size is not None:
            conv = conv.resize(size, Image.Resampling.LANCZOS)
        conv.save(dst, format="WEBP", quality=quality, method=6)
    return dst.stat().st_size


def save_trimmed_title_webp(src: Path, dst: Path, max_width: int = 1400, margin: int = 20, quality: int = 92) -> int:
    dst.parent.mkdir(parents=True, exist_ok=True)
    with Image.open(src) as im:
        rgba = im.convert("RGBA")
        arr = np.asarray(rgba)
        alpha = arr[:, :, 3]
        ys = np.where((alpha > 20).any(axis=1))[0]
        xs = np.where((alpha > 20).any(axis=0))[0]
        if len(xs) and len(ys):
            x0 = max(0, int(xs.min()) - margin)
            y0 = max(0, int(ys.min()) - margin)
            x1 = min(rgba.width, int(xs.max()) + 1 + margin)
            y1 = min(rgba.height, int(ys.max()) + 1 + margin)
            rgba = rgba.crop((x0, y0, x1, y1))
        if rgba.width > max_width:
            new_h = round(rgba.height * (max_width / rgba.width))
            rgba = rgba.resize((max_width, new_h), Image.Resampling.LANCZOS)
        rgba.save(dst, format="WEBP", quality=quality, method=6)
        print(f"Trimmed title saved to {dst.name}: {rgba.size}")
    return dst.stat().st_size


def main() -> None:
    CARDS_OUT.mkdir(parents=True, exist_ok=True)
    SFX_OUT.mkdir(parents=True, exist_ok=True)

    total = 0
    total += save_webp(IMG_DIR / "fundo.jpeg", OUT_DIR / "fundo.webp", (1920, 1080), quality=84)
    total += save_webp(IMG_DIR / "fundo_mobile.jpeg", OUT_DIR / "fundo_mobile.webp", (1080, 1920), quality=84)
    total += save_trimmed_title_webp(IMG_DIR / "titulo_estilizado.png", OUT_DIR / "titulo_estilizado.webp")
    total += save_webp(IMG_DIR / "verso_das_cartas.jpeg", OUT_DIR / "verso_das_cartas.webp", (540, 720), quality=84)
    total += save_webp(IMG_DIR / "marca_dagua_preto.png", OUT_DIR / "marca_dagua_preto.webp", (640, 640), quality=92)
    total += save_webp(IMG_DIR / "logo.jpeg", OUT_DIR / "logo.webp", (256, 256), quality=86)

    card_files = sorted(CARDS_SRC.glob("*.jpeg"))
    assert len(card_files) == 23, f"Expected 23 cards, found {len(card_files)}"
    for src in card_files:
        out_name = CARD_SLUG_MAP.get(src.name, f"{src.stem}.webp")
        total += save_webp(src, CARDS_OUT / out_name, (540, 720), quality=84)

    for sfx_name in SFX_FILES:
        src = SFX_SRC / sfx_name
        if not src.exists():
            raise FileNotFoundError(f"Missing SFX: {src}")
        dst = SFX_OUT / sfx_name
        shutil.copy2(src, dst)
        total += dst.stat().st_size

    print(f"Optimized {len(card_files)} cards + 6 UI images + {len(SFX_FILES)} SFX into {OUT_DIR}")
    print(f"Total public/assets size: {total / (1024 * 1024):.2f} MB")


if __name__ == "__main__":
    main()
