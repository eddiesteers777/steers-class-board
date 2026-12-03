"""Fake camera video for the auto-capture test: a tilted white page with pencil lines on a dark desk, 1280 x 720, Y4M.
python3 tools/scan/make_page_video.py out.y4m   (Chrome: --use-file-for-fake-video-capture=out.y4m)"""
import sys
W, H, FRAMES = 1280, 720, 10
C = [(470, 70), (850, 95), (830, 660), (440, 640)]   # top-left, top-right, bottom-right, bottom-left

def inside(x, y):
    for i in range(4):
        ax, ay = C[i]; bx, by = C[(i + 1) % 4]
        if (bx - ax) * (y - ay) - (by - ay) * (x - ax) < 0:
            return False
    return True

ys = bytearray(W * H)
for y in range(H):
    for x in range(W):
        v = 35
        if inside(x + .5, y + .5):
            v = 225
            if (y - 120) % 40 < 3 and 560 < x < 760 and y < 590:
                v = 90   # pencil lines
        ys[y * W + x] = v
uv = bytes([128]) * (W * H // 2)
with open(sys.argv[1], "wb") as f:
    f.write(b"YUV4MPEG2 W%d H%d F10:1 Ip A1:1 C420jpeg\n" % (W, H))
    for _ in range(FRAMES):
        f.write(b"FRAME\n"); f.write(ys); f.write(uv)
