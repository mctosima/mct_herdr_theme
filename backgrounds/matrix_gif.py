"""Render a seamless looping 'matrix rain' GIF for the herdr pane background."""
import random
import sys
from PIL import Image, ImageDraw, ImageFont

OUT = sys.argv[1]
W, H = 800, 512
CELL = 16
COLS, ROWS = W // CELL, H // CELL          # 50 x 32
FRAMES = ROWS                               # one cell per frame -> loops after ROWS frames
MS = 110
BG = (0x11, 0x17, 0x20)
HEAD = (0xd0, 0xff, 0xd8)
GREEN = (0x10, 0xff, 0x60)
TRAIL = 14
GLYPHS = "0123456789ABCDEF<>/\\|=+*:;$#@%&{}[]"

random.seed(7)
font = ImageFont.truetype("/System/Library/Fonts/Menlo.ttc", 14)


def mix(a, b, t):
    return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))


# Each column: 1-2 drops at fixed offsets, speed 1 (all loop after ROWS frames).
columns = []
for c in range(COLS):
    if random.random() < 0.35:
        columns.append([])   # empty column: leave air in the rain
        continue
    drops = [random.randrange(ROWS)]
    if random.random() < 0.4:
        drops.append((drops[0] + ROWS // 2 + random.randrange(-4, 5)) % ROWS)
    columns.append(drops)

# Fixed glyph grid; a few cells flicker per frame (chosen so the loop stays seamless).
grid = [[random.choice(GLYPHS) for _ in range(ROWS)] for _ in range(COLS)]
flicker = {(random.randrange(COLS), random.randrange(ROWS)): random.choice(GLYPHS) for _ in range(120)}

frames = []
for f in range(FRAMES):
    im = Image.new("RGB", (W, H), BG)
    d = ImageDraw.Draw(im)
    for c, drops in enumerate(columns):
        for start in drops:
            head = (start + f) % ROWS
            for k in range(TRAIL):
                r = (head - k) % ROWS
                ch = grid[c][r]
                if (c, r) in flicker and (f // 3) % 2:
                    ch = flicker[(c, r)]
                if k == 0:
                    col = HEAD
                else:
                    col = mix(BG, GREEN, (1 - k / TRAIL) ** 1.6)
                d.text((c * CELL + 2, r * CELL), ch, font=font, fill=col)
    frames.append(im.quantize(colors=32, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE))

frames[0].save(OUT, save_all=True, append_images=frames[1:], duration=MS, loop=0, optimize=True, disposal=1)
print(OUT)
