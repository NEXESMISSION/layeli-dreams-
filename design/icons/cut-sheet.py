"""
Découpe une planche d'icônes ChatGPT (fond blanc, grille régulière) en icônes séparées à fond transparent.

    python design/icons/cut-sheet.py

Pour chaque case : le blanc relié au bord devient transparent, ainsi que les petits trous blancs « neutres »
(l'intérieur de l'anse du sac…) ; les blancs crème voulus (pages du livre, blanc de l'œil) restent.
Sortie : public/icons/<nom>.webp, 256 × 256, carré, centré.
"""
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage as nd

HERE = Path(__file__).parent
OUT = HERE.parent.parent / "public" / "icons"
OUT.mkdir(parents=True, exist_ok=True)

SHEETS = {
    "sheet-1.png": {
        "cols": [(33, 302), (347, 626), (666, 908), (969, 1210), (1271, 1505)],
        "rows": [(35, 258), (275, 489), (522, 733), (748, 973)],
        "names": ["cash", "van", "parcel", "pin", "clock",
                  "book", "crayons", "camera", "gift", "wand",
                  "quill", "eye", "kid", "couple", "heart",
                  "shield", "chat", "phone", "success", "bag"],
    },
    "sheet-2.png": {
        "cols": [(55, 482), (522, 1011), (1044, 1508)],
        "rows": [(62, 441), (534, 957)],
        "names": ["boy", "girl", "family", "books", "house", "point"],
    },
    # Lili, la petite lune de la marque (mascotte), en 8 poses → public/lili/
    "lili.png": {
        "cols": [(23, 392), (446, 777), (789, 1150), (1196, 1519)],
        "rows": [(71, 467), (533, 930)],
        "names": ["hello", "read", "camera", "draw", "explain", "gift", "joy", "sleep"],
        "out": "lili",
        "size": 480,
    },
}
SIZE, MARGIN = 256, 0.06

for sheet, g in SHEETS.items():
    a = np.asarray(Image.open(HERE / sheet).convert("RGB")).astype(np.int16)
    names = iter(g["names"])
    out_dir = OUT.parent / g["out"] if "out" in g else OUT
    out_dir.mkdir(parents=True, exist_ok=True)
    size = g.get("size", SIZE)
    for r0, r1 in g["rows"]:
        for c0, c1 in g["cols"]:
            name = next(names)
            cell = a[r0 - 6:r1 + 7, c0 - 6:c1 + 7]
            mn, mx = cell.min(axis=2), cell.max(axis=2)
            white = mn >= 242
            lab, n = nd.label(white)
            edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
            clear = np.isin(lab, list(edge))
            for i in range(1, n + 1):
                if i in edge:
                    continue
                m = lab == i
                px = cell[m]
                if px.min() >= 248 and (px.max(axis=1) - px.min(axis=1)).max() <= 6:
                    clear |= m  # trou blanc neutre = fond
            alpha = np.where(clear, 0.0, 1.0)
            # bord adouci : une bande de 2 px autour du fond, plus c'est clair plus c'est transparent
            band = nd.binary_dilation(clear, iterations=2) & ~clear
            soft = np.clip((250 - mn) / 130.0, 0, 1)
            alpha[band] = np.minimum(alpha[band], soft[band])
            rgba = np.dstack([cell.clip(0, 255).astype(np.uint8), (alpha * 255).astype(np.uint8)])
            img = Image.fromarray(rgba, "RGBA")
            img = img.crop(img.getbbox())
            w, h = img.size
            side = int(max(w, h) * (1 + 2 * MARGIN))
            sq = Image.new("RGBA", (side, side), (0, 0, 0, 0))
            sq.paste(img, ((side - w) // 2, (side - h) // 2))
            sq.resize((size, size), Image.LANCZOS).save(out_dir / f"{name}.webp", "WEBP", quality=90, method=6)
            print(f"{name}: {w}x{h}")
