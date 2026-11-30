#!/usr/bin/env python3
"""Art for the Mac Classic layout: pixel icons (SVG), desktop patterns (PNG)
and sounds (MP3).

    python3 tools/mac_classic_art.py            # writes into mods/mac-classic/

Icons are drawn on a small pixel canvas and written as SVG rects, so they stay
crisp at any size. Patterns need ImageMagick (`magick`), sounds need FFmpeg.
Every picture here is original; nothing is traced from Apple's artwork.
"""

import os
import subprocess
import sys
import tempfile

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "mods", "mac-classic")
ICONS = os.path.join(ROOT, "icons")
IMG = os.path.join(ROOT, "img")
SOUNDS = os.path.join(ROOT, "sounds")

PAL = {
    "K": "#000000",
    "W": "#ffffff",
    "g": "#eeeeee",
    "G": "#cccccc",
    "H": "#aaaaaa",
    "D": "#888888",
    "d": "#555555",
    "p": "#ccccff",  # folder face
    "q": "#9999ff",  # folder shade
    "Q": "#6666cc",  # folder deep shade
    "R": "#dd0000",
    "r": "#ff6666",
    "Y": "#ffcc00",
    "y": "#ffee88",
    "O": "#ff8800",
    "N": "#22aa22",
    "n": "#88dd88",
    "B": "#0066dd",
    "b": "#88bbff",
    "V": "#9933cc",
    "L": "#33ff66",  # disk light
    "T": "#00aaaa",
}


class Pix:
    def __init__(self, w, h=None):
        self.w, self.h = w, h or w
        self.g = [[None] * self.w for _ in range(self.h)]

    def px(self, x, y, c):
        if 0 <= x < self.w and 0 <= y < self.h:
            self.g[y][x] = c

    def rect(self, x0, y0, x1, y1, c):
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                self.px(x, y, c)

    def box(self, x0, y0, x1, y1, c):
        self.rect(x0, y0, x1, y0, c)
        self.rect(x0, y1, x1, y1, c)
        self.rect(x0, y0, x0, y1, c)
        self.rect(x1, y0, x1, y1, c)

    def rows(self, x0, y0, rows):
        """Paints ASCII rows (palette letters, '.' clear) at x0, y0."""
        for j, row in enumerate(rows):
            for i, ch in enumerate(row):
                if ch != ".":
                    self.px(x0 + i, y0 + j, ch)

    def get(self, x, y):
        return self.g[y][x] if 0 <= x < self.w and 0 <= y < self.h else None

    def scaled(self, k):
        o = Pix(self.w * k, self.h * k)
        for y in range(self.h):
            for x in range(self.w):
                if self.g[y][x]:
                    o.rect(x * k, y * k, x * k + k - 1, y * k + k - 1, self.g[y][x])
        return o

    def svg(self):
        out = [f'<svg xmlns="http://www.w3.org/2000/svg" width="{self.w}" height="{self.h}" viewBox="0 0 {self.w} {self.h}" shape-rendering="crispEdges">']
        for y in range(self.h):
            x = 0
            while x < self.w:
                c = self.g[y][x]
                if not c:
                    x += 1
                    continue
                n = 1
                while x + n < self.w and self.g[y][x + n] == c:
                    n += 1
                fill = PAL.get(c, c)
                out.append(f'<rect x="{x}" y="{y}" width="{n}" height="1" fill="{fill}"/>')
                x += n
        out.append("</svg>")
        return "".join(out)


def darken(p, f=0.55):
    """The selected look: every color darker (Finder's selected icons)."""
    o = Pix(p.w, p.h)
    for y in range(p.h):
        for x in range(p.w):
            c = p.g[y][x]
            if not c:
                continue
            hx = PAL.get(c, c).lstrip("#")
            r, g, b = (int(hx[i : i + 2], 16) for i in (0, 2, 4))
            o.g[y][x] = "#%02x%02x%02x" % (int(r * f), int(g * f), int(b * f))
    return o


def write(name, p):
    with open(os.path.join(ICONS, name + ".svg"), "w") as f:
        f.write(p.svg())


# ---- icons ------------------------------------------------------------------


def sheep16():
    """The layout's mark: a little sheep (a herd, Herdr) in six stripes."""
    p = Pix(16)
    wool = [
        "................",
        "................",
        ".......XX.XX....",
        ".....XXXXXXXXX..",
        "..KK.XXXXXXXXXX.",
        ".KKKKXXXXXXXXXXX",
        "KKWKKXXXXXXXXXXX",
        "KKKKKXXXXXXXXXXX",
        ".KKK.XXXXXXXXXX.",
        "..K..XXXXXXXXXX.",
        "......XXXXXXXX..",
        "......K.K..K.K..",
        "......K.K..K.K..",
        "......K.K..K.K..",
        "................",
        "................",
    ]
    stripe = {2: "N", 3: "N", 4: "Y", 5: "Y", 6: "O", 7: "R", 8: "R", 9: "V", 10: "B"}
    for y, row in enumerate(wool):
        for x, ch in enumerate(row):
            if ch == "X":
                p.px(x, y, stripe[y])
            elif ch != ".":
                p.px(x, y, ch)
    return p


def folder(size, remote=False):
    p = Pix(size)
    if size == 16:
        p.rows(0, 0, [
            "................",
            ".KKKKKK.........",
            "KWWWWWWK........",
            "KWppppppKKKKKKKK",
            "KWWWWWWWWWWWWWWK",
            "KWppppppppppppqK",
            "KWppppppppppppqK",
            "KWppppppppppppqK",
            "KWppppppppppppqK",
            "KWppppppppppppqK",
            "KWppppppppppppqK",
            "KWppppppppppppqK",
            "KqqqqqqqqqqqqqqK",
            "KKKKKKKKKKKKKKKK",
        ])
        if remote:
            p.rows(9, 8, ["KKKKK", "KbBbK", "KBbBK", "KKKKK"])
            p.rows(11, 12, ["K", "K", "K"])
        return p
    # 32
    p.rect(2, 6, 13, 6, "K")
    p.rect(1, 7, 1, 9, "K")
    p.rect(14, 7, 14, 9, "K")
    p.rect(2, 7, 13, 9, "p")
    p.rect(2, 7, 13, 7, "W")
    p.rect(14, 9, 30, 9, "K")
    p.rect(1, 10, 1, 27, "K")
    p.rect(30, 10, 30, 27, "K")
    p.rect(1, 27, 30, 27, "K")
    p.rect(2, 10, 29, 26, "p")
    p.rect(2, 10, 29, 10, "W")
    p.rect(2, 10, 2, 26, "W")
    p.rect(29, 11, 29, 26, "q")
    p.rect(3, 26, 29, 26, "q")
    p.rect(3, 12, 28, 12, "q")  # the front flap's edge
    p.rect(3, 13, 28, 13, "W")
    p.rect(31, 11, 31, 28, "D")  # a soft shadow
    p.rect(2, 28, 31, 28, "D")
    if remote:
        # A network folder: a cable down to a little blue globe.
        p.rows(18, 15, [
            "..KKKKK..",
            ".KbbBbbK.",
            "KbBbBbBbK",
            "KBbBBBbBK",
            "KbBbBbBbK",
            ".KbbBbbK.",
            "..KKKKK..",
        ])
        p.rect(22, 22, 22, 31, "K")
        p.rect(10, 31, 31, 31, "K")
    return p


def disk(size):
    p = Pix(size)
    if size == 16:
        p.rows(0, 3, [
            "................",
            "KKKKKKKKKKKKKKKK",
            "KWWWWWWWWWWWWWDK",
            "KWGGGGGGGGGGGGDK",
            "KWGGGGGGGGGGGGDK",
            "KWGGGGGGGGGGGGDK",
            "KWLLGGGGGdddddDK",
            "KWGGGGGGGGGGGGDK",
            "KDDDDDDDDDDDDDDK",
            "KKKKKKKKKKKKKKKK",
        ])
        return p
    p.rect(1, 9, 30, 9, "K")
    p.rect(1, 24, 30, 24, "K")
    p.rect(1, 9, 1, 24, "K")
    p.rect(30, 9, 30, 24, "K")
    p.rect(2, 10, 29, 23, "G")
    p.rect(2, 10, 29, 10, "W")
    p.rect(2, 10, 2, 23, "W")
    p.rect(3, 22, 29, 23, "D")
    p.rect(29, 11, 29, 23, "D")
    p.rect(3, 19, 28, 19, "H")  # the front panel
    p.rect(3, 20, 28, 20, "W")
    p.rect(5, 15, 7, 16, "L")
    p.box(4, 14, 8, 17, "d")
    p.px(4, 14, "G"), p.px(8, 14, "G"), p.px(4, 17, "G"), p.px(8, 17, "G")
    for x in range(14, 28, 2):  # a vent grille
        p.rect(x, 13, x, 17, "d")
    p.rect(2, 25, 31, 25, "D")
    p.rect(31, 10, 31, 25, "D")
    p.rect(3, 26, 6, 26, "K")  # feet
    p.rect(25, 26, 28, 26, "K")
    return p


def trash(size, full=False):
    if size == 16:
        p = Pix(16)
        p.rows(0, 0, [
            "......KKKK......",
            "..KKKKK..KKKKK..",
            ".KWWWWWWWWWWWDK.",
            ".KKKKKKKKKKKKKK.",
            "..KWGWGWGWGWDK..",
            "..KWGdGdGdGdDK..",
            "..KWGdGdGdGdDK..",
            "..KWGdGdGdGdDK..",
            "..KWGdGdGdGdDK..",
            "..KWGdGdGdGdDK..",
            "..KWGdGdGdGdDK..",
            "..KWGdGdGdGdDK..",
            "..KWGGGGGGGGDK..",
            "...KKKKKKKKKK...",
        ])
        if full:
            p.rows(3, 0, ["..WWW.....", ".WKWKW.WW.", "WWWKWWWKWW"])
            p.rect(1, 3, 14, 3, "K")
        return p
    p = Pix(32)
    lid_y = 6
    if full:
        # Crumpled paper under a lid that no longer closes.
        p.rows(6, 1, [
            "....WWWW.......WWW...",
            "..WWKWWWW...WWWKWWW..",
            ".WWWWWKWWW.WWKWWWWWW.",
            "WWKWWWWWKWWWWWWWKWWWW",
            "WWWWKWWWWWWKWWWWWWKWW",
        ])
        lid_y = 3
    p.rect(12, lid_y - 2, 19, lid_y - 2, "K")  # handle
    p.rect(11, lid_y - 1, 11, lid_y - 1, "K")
    p.rect(20, lid_y - 1, 20, lid_y - 1, "K")
    p.rect(4, lid_y, 27, lid_y, "K")
    p.rect(3, lid_y + 1, 3, lid_y + 3, "K")
    p.rect(28, lid_y + 1, 28, lid_y + 3, "K")
    p.rect(4, lid_y + 1, 27, lid_y + 3, "G")
    p.rect(4, lid_y + 1, 27, lid_y + 1, "W")
    p.rect(4, lid_y + 3, 27, lid_y + 3, "D")
    p.rect(3, lid_y + 4, 28, lid_y + 4, "K")
    top = 11
    for y in range(top, 30):
        inset = (y - top) // 9
        x0, x1 = 5 + inset, 26 - inset
        p.px(x0, y, "K")
        p.px(x1, y, "K")
        p.rect(x0 + 1, y, x1 - 1, y, "G")
        p.px(x0 + 1, y, "W")
        p.px(x1 - 1, y, "D")
        for rib in (10, 14, 18, 22):
            if x0 + 2 < rib < x1 - 2 and top + 2 < y < 28:
                p.px(rib, y, "d")
                p.px(rib + 1, y, "W")
    p.rect(8, 30, 23, 30, "K")
    p.rect(9, 31, 24, 31, "D")
    return p


def alert(kind):
    p = Pix(32)
    if kind == "stop":
        for y in range(2, 30):
            d = max(0, 9 - (y - 2), (y - 2) - 18)
            p.rect(2 + d, y, 29 - d, y, "R")
            p.px(2 + d, y, "K")
            p.px(29 - d, y, "K")
        p.rect(11, 2, 20, 2, "K")
        p.rect(11, 29, 20, 29, "K")
        for y in range(3, 29):  # inner light ring
            d = max(0, 9 - (y - 2), (y - 2) - 18)
            p.px(4 + d, y, "r") if 4 + d < 27 - d else None
        p.rect(8, 14, 23, 17, "W")
        p.box(8, 14, 23, 17, "K")
    elif kind == "caution":
        for y in range(3, 29):
            half = (y - 3) * 13 // 25
            p.rect(15 - half, y, 16 + half, y, "Y")
            p.px(15 - half, y, "K")
            p.px(16 + half, y, "K")
        p.rect(2, 29, 29, 29, "K")
        p.rect(14, 10, 17, 21, "K")
        p.rect(14, 24, 17, 26, "K")
    else:  # note: a speech balloon with an "i"
        p.rect(4, 3, 27, 3, "K")
        p.rect(3, 4, 3, 20, "K")
        p.rect(28, 4, 28, 20, "K")
        p.rect(4, 21, 27, 21, "K")
        p.rect(4, 4, 27, 20, "W")
        p.rows(8, 21, ["KWWK", "KWK.", "KK..", "K..."])
        p.rect(14, 6, 17, 8, "B")
        p.rect(13, 11, 17, 11, "B")
        p.rect(14, 12, 17, 17, "B")
        p.rect(13, 18, 18, 18, "B")
        p.rect(29, 5, 29, 22, "D")
        p.rect(5, 22, 29, 22, "D")
    return p


def terminal16():
    p = Pix(16)
    p.rows(0, 1, [
        "KKKKKKKKKKKKKKKK",
        "KGHGHGHGHGHGHGGK",
        "KKKKKKKKKKKKKKKK",
        "KWWWWWWWWWWWWWWK",
        "KWKWWWWWWWWWWWWK",
        "KWWKWWWWWWWWWWWK",
        "KWWWKWWWWWWWWWWK",
        "KWWKWWWWWWWWWWWK",
        "KWKWWKKKKWWWWWWK",
        "KWWWWWWWWWWWWWWK",
        "KWWWWWWWWWWWWWWK",
        "KKKKKKKKKKKKKKKK",
    ])
    return p


def terminal32():
    return terminal16().scaled(2)


def badge(kind):
    p = Pix(10)
    if kind == "watch":
        p.rows(0, 0, [
            "...KKKK...",
            "..KKKKKK..",
            ".KWWWWWWK.",
            "KWWWKWWWWK",
            "KWWWKWWWWK",
            "KWWWKKKWWK",
            "KWWWWWWWWK",
            ".KWWWWWWK.",
            "..KKKKKK..",
            "...KKKK...",
        ])
    elif kind == "alert":
        p.rows(0, 0, [
            "...KKKK...",
            "..KRRRRK..",
            ".KRRWWRRK.",
            "KRRRWWRRRK",
            "KRRRWWRRRK",
            "KRRRWWRRRK",
            "KRRRRRRRRK",
            ".KRRWWRRK.",
            "..KRRRRK..",
            "...KKKK...",
        ])
    else:  # done
        p.rows(0, 0, [
            "...KKKK...",
            "..KNNNNK..",
            ".KNNNNNWK.",
            "KNNNNNWWNK",
            "KNWNNWWNNK",
            "KNWWWWNNNK",
            "KNNWWNNNNK",
            ".KNNNNNNK.",
            "..KNNNNK..",
            "...KKKK...",
        ])
    return p


def speaker(mute=False):
    p = Pix(16)
    p.rows(0, 3, [
        ".....K..........",
        "....KK..........",
        "KKKKWK..........",
        "KWWWWK..........",
        "KWWWWK..........",
        "KWWWWK..........",
        "KKKKWK..........",
        "....KK..........",
        ".....K..........",
    ])
    if mute:
        p.rows(8, 4, ["K...K", ".K.K.", "..K..", ".K.K.", "K...K"])
    else:
        p.rows(8, 2, ["...K..", "K...K.", ".K..K.", ".K...K", ".K...K", ".K...K", ".K..K.", "K...K.", "...K.."])
    return p


def monitor16():
    p = Pix(16)
    p.rows(0, 1, [
        "KKKKKKKKKKKKKKKK",
        "KGGGGGGGGGGGGGDK",
        "KGKKKKKKKKKKKGDK",
        "KGKbbbbbbbbbKGDK",
        "KGKbBbbbbbbbKGDK",
        "KGKbbbbbbbbbKGDK",
        "KGKbbbbbbbbbKGDK",
        "KGKKKKKKKKKKKGDK",
        "KGGGGGGGGGGGLGDK",
        "KDDDDDDDDDDDDDDK",
        "KKKKKKKKKKKKKKKK",
        "....KKKKKKKK....",
        "...KGGGGGGGGK...",
        "...KKKKKKKKKK...",
    ])
    return p


def sun_moon(kind):
    p = Pix(16)
    if kind == "paper":
        p.rows(0, 1, [
            "...KKKKKKKKK....",
            "...KWWWWWWWKK...",
            "...KWWWWWWWKWK..",
            "...KWKKKKWWKKKK.",
            "...KWWWWWWWWWWK.",
            "...KWKKKKKKKWWK.",
            "...KWWWWWWWWWWK.",
            "...KWKKKKKKWWWK.",
            "...KWWWWWWWWWWK.",
            "...KWKKKKKKKWWK.",
            "...KWWWWWWWWWWK.",
            "...KWWWWWWWWWWK.",
            "...KKKKKKKKKKKK.",
        ])
    else:
        p.rows(0, 1, [
            "...KKKKKKKKK....",
            "...KKKKKKKKKK...",
            "...KKKKKKKKKWK..",
            "...KKnKKKKKKKKK.",
            "...KKKnKKKKKKKK.",
            "...KKnKKKKKKKKK.",
            "...KKKKKKKKKKKK.",
            "...KKKKKKKKKKKK.",
            "...KKKKKKKKKKKK.",
            "...KKKKKKKKKKKK.",
            "...KKKKKKKKKKKK.",
            "...KKKKKKKKKKKK.",
            "...KKKKKKKKKKKK.",
        ])
    return p


def make_icons():
    os.makedirs(ICONS, exist_ok=True)
    s = sheep16()
    write("logo-sm", s)
    write("logo", s.scaled(2))
    write("logo-lg", s.scaled(4))
    for remote in (False, True):
        n = "netfolder" if remote else "folder"
        for size, suf in ((32, ""), (16, "-sm")):
            f = folder(size, remote)
            write(n + suf, f)
            write(n + "-sel" + suf, darken(f))
    for size, suf in ((32, ""), (16, "-sm")):
        d = disk(size)
        write("disk" + suf, d)
        write("disk-sel" + suf, darken(d))
        for full in (False, True):
            t = trash(size, full)
            n = "trash-full" if full else "trash"
            write(n + suf, t)
            write(n + "-sel" + suf, darken(t))
    for k in ("stop", "caution", "note"):
        write(k, alert(k))
    write("terminal-sm", terminal16())
    write("terminal", terminal32())
    for k in ("watch", "alert", "done"):
        write("badge-" + k, badge(k))
    for name, p in (("speaker", speaker()), ("speaker-mute", speaker(True)), ("monitor", monitor16()), ("paper", sun_moon("paper")), ("night", sun_moon("night"))):
        write(name + "-sm", p)
        write(name, p.scaled(2))


# ---- desktop patterns --------------------------------------------------------

# name: (8x8 rows of "a"/"b"/"c", colors)
PATTERNS = {
    # A soft violet weave, the Mac OS 8 mood.
    "violet": (["aaab aaab", "abaa abaa", "aaab aaab", "baaa baaa", "aaab aaab", "abaa abaa", "aaab aaab", "baaa baaa"], {"a": "#6b6bc6", "b": "#5a5ab0"}),
    # The System 7 50 % gray, softened.
    "classic": (["ab" * 4, "ba" * 4] * 4, {"a": "#a8a8a8", "b": "#8c8c8c"}),
    # Teal with a diagonal thread.
    "teal": (["baaaaaaa", "abaaaaaa", "aabaaaaa", "aaabaaaa", "aaaabaaa", "aaaaabaa", "aaaaaaba", "aaaaaaab"], {"a": "#2f8f8f", "b": "#287a7a"}),
    # Platinum: light gray bricks.
    "platinum": (["bbbbbbbb", "aaabaaaa", "aaabaaaa", "aaabaaaa", "bbbbbbbb", "aaaaaaab", "aaaaaaab", "aaaaaaab"], {"a": "#c9c9c9", "b": "#b7b7b7"}),
    # Dusk: deep blue with scattered stars.
    "dusk": (["aaaaaaaa", "aaaaaaaa", "aaabaaaa", "aaaaaaaa", "aaaaaaaa", "aaaaaaaa", "aaaaaaac", "aaaaaaaa"], {"a": "#2a2a5c", "b": "#5a5aa0", "c": "#44447c"}),
}


def make_patterns(width=3024, height=1964, cell=2):
    """Each pattern as a big PNG (the layout fits it to the window) and a swatch."""
    os.makedirs(IMG, exist_ok=True)
    with tempfile.TemporaryDirectory() as tmp:
        for name, (rows, cols) in PATTERNS.items():
            rows = [r.replace(" ", "") for r in rows]
            ppm = os.path.join(tmp, name + ".ppm")
            with open(ppm, "w") as f:
                f.write(f"P3\n8 8\n255\n")
                for r in rows:
                    for ch in r:
                        hx = cols[ch].lstrip("#")
                        f.write(" ".join(str(int(hx[i : i + 2], 16)) for i in (0, 2, 4)) + "\n")
            tile = os.path.join(tmp, name + ".png")
            subprocess.run(["magick", ppm, "-filter", "point", "-resize", f"{100 * cell}%", tile], check=True)
            subprocess.run(["magick", "-size", f"{width}x{height}", f"tile:{tile}", "-strip", "-define", "png:compression-level=9", os.path.join(IMG, f"desktop-{name}.png")], check=True)
            subprocess.run(["magick", "-size", "48x32", f"tile:{tile}", "-strip", os.path.join(IMG, f"swatch-{name}.png")], check=True)


# ---- sounds ---------------------------------------------------------------------


def make_sounds():
    os.makedirs(SOUNDS, exist_ok=True)
    ff = ["ffmpeg", "-loglevel", "error", "-y"]
    # Startup: a warm, slowly fading major chord (G, D, G, B, D).
    notes = [98.0, 146.83, 196.0, 246.94, 293.66]
    expr = "+".join(f"{0.9 / (i + 1.4):.3f}*sin(2*PI*{f}*t)" for i, f in enumerate(notes))
    subprocess.run(ff + ["-f", "lavfi", "-i", f"aevalsrc='({expr})*exp(-1.6*t)*min(1,t*40)*0.55':s=44100:d=2.6", "-b:a", "96k", os.path.join(SOUNDS, "startup.mp3")], check=True)
    # Beep: a short two-tone blip.
    subprocess.run(ff + ["-f", "lavfi", "-i", "aevalsrc='(0.5*sin(2*PI*880*t)+0.3*sin(2*PI*1320*t))*exp(-18*t)*min(1,t*200)':s=44100:d=0.25", "-b:a", "96k", os.path.join(SOUNDS, "beep.mp3")], check=True)
    # Trash: a short papery rustle.
    subprocess.run(ff + ["-f", "lavfi", "-i", "anoisesrc=d=0.35:c=pink:a=0.5", "-af", "highpass=f=900,afade=t=out:st=0.05:d=0.3", "-b:a", "96k", os.path.join(SOUNDS, "trash.mp3")], check=True)


if __name__ == "__main__":
    what = sys.argv[1:] or ["icons", "patterns", "sounds"]
    if "icons" in what:
        make_icons()
    if "patterns" in what:
        make_patterns()
    if "sounds" in what:
        make_sounds()
    print("ok:", ", ".join(what))
