"""Fake camera video for the auto-capture test: a tilted white page with pencil lines on a dark desk, 1280 x 720, Y4M.
python3 tools/scan/make_page_video.py out.y4m [face]   (Chrome: --use-file-for-fake-video-capture=out.y4m)
With "off": the page runs off the top. With "side": the page held sideways, top on the left of the screen
(a dark bar along the page's top), each frame with fresh grain and moved a pixel or two, like a hand. With "wide": the same wide shape, but a sheet read as it is held, its lines of writing running across (Dec 3: two worksheets side by side). With "face": a skin-coloured face beside the page, touching it (Dec 3: the front camera took Eddie's face as the page)."""
import sys
W, H, FRAMES = 1280, 720, 10
C = [(470, 70), (850, 95), (830, 660), (440, 640)]   # top-left, top-right, bottom-right, bottom-left

def inside(x, y):
    for i in range(4):
        ax, ay = C[i]; bx, by = C[(i + 1) % 4]
        if (bx - ax) * (y - ay) - (by - ay) * (x - ax) < 0:
            return False
    return True

FACE = len(sys.argv) > 2 and sys.argv[2] == "face"
SIDE = len(sys.argv) > 2 and sys.argv[2] in ("side", "wide")
WIDE = len(sys.argv) > 2 and sys.argv[2] == "wide"
if SIDE:
    C = [(240, 120), (1040, 135), (1030, 680), (230, 660)]   # wider than tall; the page's top is the left edge
if len(sys.argv) > 2 and sys.argv[2] == "off":   # held too close: the page runs off the top of the picture
    C = [(430, -150), (870, -130), (850, 660), (410, 640)]
ys = bytearray(W * H)
us = bytearray([128]) * (W * H // 4); vs = bytearray([128]) * (W * H // 4)
def face(x, y): return FACE and (((x - 300) / 170) ** 2 + ((y - 330) / 230) ** 2 < 1)
for y in range(0, H, 2):          # skin colour (RGB 208,158,128) in the chroma planes
    for x in range(0, W, 2):
        if face(x, y) and not inside(x + .5, y + .5):
            us[(y // 2) * (W // 2) + x // 2] = 104; vs[(y // 2) * (W // 2) + x // 2] = 156
for y in range(H):
    for x in range(W):
        v = 35
        if face(x, y): v = 170
        if inside(x + .5, y + .5):
            v = 225
            if (y - 120) % 40 < 3 and 560 < x < 760 and y < 590:
                v = 90   # pencil lines
        ys[y * W + x] = v
uv = bytes(us) + bytes(vs)
def side_frame(k):
    import random
    rnd = random.Random(k); ox, oy = rnd.choice([-2, -1, 0, 1, 2]), rnd.choice([-2, -1, 0, 1, 2])
    out = bytearray(W * H)
    for y in range(H):
        for x in range(W):
            sx, sy = x - ox, y - oy
            v = 35
            if inside(sx + .5, sy + .5):
                v = 215
                if WIDE:   # a wide sheet read as it is held (two worksheets side by side): lines of writing run across
                    if (sy - 190) % 34 < 12 and 300 < sx < 980 and sy < 640 and (sx + (sy // 34) * 23) % 7 < 3 and (sx + (sy // 34) * 17) % 70 < 58: v = 150
                elif sx < 330 and 250 < sy < 560: v = 60            # the bar along the page's top (screen left)
                elif not WIDE and (sx - 400) % 36 < 3 and 200 < sy < 600 and sx < 960: v = 150   # faint pencil lines, running top to bottom of the screen
            out[y * W + x] = max(0, min(255, int(v + rnd.gauss(0, 14))))
    return out
with open(sys.argv[1], "wb") as f:
    f.write(b"YUV4MPEG2 W%d H%d F10:1 Ip A1:1 C420jpeg\n" % (W, H))
    for k in range(FRAMES):
        f.write(b"FRAME\n"); f.write(side_frame(k) if SIDE else ys); f.write(uv)
