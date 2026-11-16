"""Generate the hacker pixel sprites (22x22 SVG) for mods/retro-agents/sprites/.

Run: python3 ~/.config/herdr-app/tools/hacker_sprites.py
Blinking parts (eyes, cursor, LEDs) are left as dark pixels here and drawn
as animated overlays by retro-agents/main.js (see GLOWS there).
"""
import math
import os
import random

OUT = os.path.expanduser("~/.config/herdr-app/mods/retro-agents/sprites")
N = 22

PAL = {
    "K": "#05080a", "W": "#dfe8e2", "G": "#39ff6a", "g": "#1f9e45", "h": "#17733a",
    "D": "#5d6b78", "d": "#2a333d", "B": "#020403", "R": "#ff4d5e", "Y": "#f0c05a",
}
SCENES = [  # by sprite index % 2, matching the card moods in main.js
    {"bg": "#0b1510", "dot": "#173524"},
    {"bg": "#0d1420", "dot": "#1c2e44"},
]

SKULL = [
    "......................",
    "......................",
    ".......KKKKKKKK.......",
    ".....KKWWWWWWWWKK.....",
    "....KWWWWWWWWWWWWK....",
    "...KWWWWWWWWWWWWWWK...",
    "...KWWWWWWWWWWWWWWK...",
    "..KWWWWWWWWWWWWWWWWK..",
    "..KWWKKKKWWWWKKKKWWK..",
    "..KWKBBBBKWWKBBBBKWK..",
    "..KWKBBBBKWWKBBBBKWK..",
    "..KWKBBBBKWWKBBBBKWK..",
    "..KWWKKKKWWWWKKKKWWK..",
    "...KWWWWWWKKWWWWWWK...",
    "....KWWWWKBBKWWWWK....",
    ".....KKWWWWWWWWKK.....",
    "......KWKWKWKWKWK.....",
    "......KWWWWWWWWWK.....",
    ".......KWKWKWKWK......",
    "........KKKKKKK.......",
    "......................",
    "......................",
]

HOOD = [
    "......................",
    "........KKKKKK........",
    "......KKddddddKK......",
    ".....KddddddddddK.....",
    "....KddddddddddddK....",
    "....KdddKKKKKKdddK....",
    "...KdddKBBBBBBKdddK...",
    "...KddKBBBBBBBBKddK...",
    "...KddKBBBBBBBBKddK...",
    "...KddKBBBBBBBBKddK...",
    "...KddKBBBBBBBBKddK...",
    "...KdddKBBBBBBKdddK...",
    "..KddddddKKKKddddddK..",
    ".KddddddddddddddddddK.",
    ".KddddddddddddddddddK.",
    ".KddKKKKKKKKKKKKKKddK.",
    ".KddKhGGGGGGGGGGhKddK.",
    ".KddKhGhGGhGGhGGhKddK.",
    ".KddKhGGGGGGGGGGhKddK.",
    ".KKKKKKKKKKKKKKKKKKKK.",
    "..KDDDDDDDDDDDDDDDDK..",
    "......................",
]

TERMINAL = [
    "......................",
    "......................",
    ".KKKKKKKKKKKKKKKKKKKK.",
    ".KDDDDDDDDDDDDDDDDDDK.",
    ".KDBBBBBBBBBBBBBBBBDK.",
    ".KDBgggBggggBgggBBBDK.",
    ".KDBBBBBBBBBBBBBBBBDK.",
    ".KDBggBgggggBggBBBBDK.",
    ".KDBBBBBBBBBBBBBBBBDK.",
    ".KDBGBBBBBBBBBBBBBBDK.",
    ".KDBBGBBBBBBBBBBBBBDK.",
    ".KDBBBGBBBBBBBBBBBBDK.",
    ".KDBBGBBBBBBBBBBBBBDK.",
    ".KDBGBBBBBBBBBBBBBBDK.",
    ".KDBBBBBBBBBBBBBBBBDK.",
    ".KDDDDDDDDDDDDDDDDDDK.",
    ".KKKKKKKKKKKKKKKKKKKK.",
    ".........KDDK.........",
    ".........KDDK.........",
    "......KKKKKKKKKK......",
    "......KDDDDDDDDK......",
    "......................",
]

LOCK = [
    "......................",
    "......................",
    "........KKKKKK........",
    ".......KDDDDDDK.......",
    "......KDDKKKKDDK......",
    "......KDK....KDK......",
    "......KDK....KDK......",
    "......KDK....KDK......",
    "....KKKKKKKKKKKKKK....",
    "....KGGGGGGGGGGGGK....",
    "....KGggggggggggggK...",
    "....KGggggKKgggggK....",
    "....KGgggKBBKggggK....",
    "....KGggggBBgggggK....",
    "....KGggggBBgggggK....",
    "....KGgggggggggggK....",
    "....KhhhhhhhhhhhhK....",
    "....KKKKKKKKKKKKKK....",
    "......................",
    "......................",
    "......................",
    "......................",
]
LOCK[10] = "....KGgggggggggggK...."


def virus():
    rows = [["." for _ in range(N)] for _ in range(N)]
    c = 11.0
    for y in range(N):
        for x in range(N):
            d = math.hypot(x + 0.5 - c, y + 0.5 - c)
            if d <= 4.4:
                rows[y][x] = "B" if d <= 2.1 else ("G" if (x * 7 + y * 3) % 5 == 0 else "g")
            elif d <= 5.5:
                rows[y][x] = "K"
    for k in range(8):
        a = k * math.pi / 4 + math.pi / 8
        for r in [5.8, 6.4, 7.0, 7.6]:
            x, y = math.floor(c + r * math.cos(a)), math.floor(c + r * math.sin(a))
            if rows[y][x] == ".":
                rows[y][x] = "h"
        kx, ky = round(c + 8.7 * math.cos(a)) - 1, round(c + 8.7 * math.sin(a)) - 1
        for dx in (0, 1):
            for dy in (0, 1):
                if 0 <= kx + dx < N and 0 <= ky + dy < N:
                    rows[ky + dy][kx + dx] = "G"
    return ["".join(r) for r in rows]


def chip():
    rows = [["." for _ in range(N)] for _ in range(N)]
    for y in range(6, 16):
        for x in range(6, 16):
            rows[y][x] = "K" if x in (6, 15) or y in (6, 15) else "d"
    for i in range(7, 15, 2):
        for t in range(3, 6):
            rows[t][i] = rows[N - 1 - t][i] = rows[i][t] = rows[i][N - 1 - t] = "D"
    for y in range(9, 13):
        for x in range(9, 13):
            rows[y][x] = "K" if x in (9, 12) or y in (9, 12) else "B"
    for x in range(7, 9):
        rows[8][x] = "g"
    for x in range(13, 15):
        rows[13][x] = "g"
    rows[8][9] = rows[13][12] = "g"
    rows[7][7] = "Y"  # pin-1 marker
    return ["".join(r) for r in rows]


SPRITES = {"skull": SKULL, "hood": HOOD, "terminal": TERMINAL, "lock": LOCK, "virus": virus(), "chip": chip()}


def svg(art, scene, seed):
    assert len(art) == N and all(len(r) == N for r in art), [len(r) for r in art]
    rnd = random.Random(seed)
    parts = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {N} {N}" width="132" height="132" shape-rendering="crispEdges">',
             f'<rect x="0" y="0" width="{N}" height="{N}" fill="{scene["bg"]}"/>']
    # Faint binary rain in the backdrop: short dotted columns.
    for x in range(0, N, 2):
        if rnd.random() < 0.55:
            y0 = rnd.randrange(N)
            for k in range(rnd.randrange(2, 6)):
                y = (y0 + k * 2) % N
                parts.append(f'<rect x="{x}" y="{y}" width="1" height="1" fill="{scene["dot"]}"/>')
    for y, row in enumerate(art):
        x = 0
        while x < N:
            ch = row[x]
            run = 1
            while x + run < N and row[x + run] == ch:
                run += 1
            if ch != ".":
                parts.append(f'<rect x="{x}" y="{y}" width="{run}" height="1" fill="{PAL[ch]}"/>')
            x += run
    parts.append("</svg>")
    return "".join(parts)


for i, (name, art) in enumerate(SPRITES.items()):
    path = os.path.join(OUT, f"{name}.svg")
    with open(path, "w") as f:
        f.write(svg(art, SCENES[i % 2], i))
    print(path)
    for row in art:
        print("   ", row)
