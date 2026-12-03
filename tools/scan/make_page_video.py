"""Fake camera video for the auto-capture test: a tilted white page with pencil lines on a dark desk, 1280 x 720, Y4M.
python3 tools/scan/make_page_video.py out.y4m [face]   (Chrome: --use-file-for-fake-video-capture=out.y4m)
With "off": the page runs off the top. With "face": a skin-coloured face beside the page, touching it (Dec 3: the front camera took Eddie's face as the page)."""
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
with open(sys.argv[1], "wb") as f:
    f.write(b"YUV4MPEG2 W%d H%d F10:1 Ip A1:1 C420jpeg\n" % (W, H))
    for _ in range(FRAMES):
        f.write(b"FRAME\n"); f.write(ys); f.write(uv)
