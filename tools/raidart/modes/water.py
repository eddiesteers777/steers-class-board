"""The water under Island Grab's islands (painted from the distance to shore), and the finished map: water + islands."""
import json, os, numpy as np; from PIL import Image, ImageDraw, ImageFilter; from scipy import ndimage as nd
OUT = os.environ.get("RAID_OUT", "/tmp/raidart"); D = json.load(open(os.path.join(OUT, "isles.json"))); W, H = 2000, 1120
def noise(sx, sy, seed):
    r = np.random.default_rng(seed); g = r.random((int(H / sy) + 3, int(W / sx) + 3)).astype(np.float32); return nd.zoom(g, (H / (g.shape[0] - 1), W / (g.shape[1] - 1)), order=3)[:H, :W]
def fit(a): return np.pad(a, ((0, max(0, H - a.shape[0])), (0, max(0, W - a.shape[1]))), "edge")[:H, :W]
m = Image.new("L", (W, H)); d = ImageDraw.Draw(m)
for l in D["lands"]: d.polygon([(x * 2, y * 2 + 10) for x, y in l["p"]], fill=255); d.line([(x * 2, y * 2 + 10) for x, y in l["p"]], fill=255, width=10)
dist = nd.distance_transform_edt(np.asarray(m) < 128).astype(np.float32)
w = fit(noise(90, 60, 1)) * 26 + fit(noise(34, 20, 2)) * 12; t = np.clip((dist + w - 18) / 230, 0, 1)
stops = [(0, (150, 232, 222)), (.13, (92, 208, 214)), (.34, (40, 156, 200)), (.66, (22, 104, 170)), (1, (14, 70, 136))]
rgb = np.stack([np.interp(t, [s[0] for s in stops], [s[1][c] for s in stops]) for c in range(3)], -1).astype(np.float32)
rip = fit(noise(46, 9, 3)) + .6 * fit(noise(20, 5, 4)); rgb += ((rip > 1.12) * np.clip((rip - 1.12) * 260, 0, 26) * (.35 + .65 * t))[..., None]
fo = dist + fit(noise(26, 16, 5)) * 9; foam = np.exp(-((fo - 13) / 3.0) ** 2) * .85 + np.exp(-((fo - 27) / 2.4) ** 2) * .4; rgb = rgb * (1 - foam[..., None]) + 255 * foam[..., None]
y, x = np.mgrid[0:H, 0:W]; v = np.clip(1.06 - .42 * (((x / W - .5) * 1.25) ** 2 + ((y / H - .5) * 1.2) ** 2), 0, 1.06); rgb = np.clip(rgb * v[..., None], 0, 255)
sea = Image.fromarray(rgb.astype(np.uint8)).convert("RGBA"); a = Image.open(os.path.join(OUT, "isles-land.png")).convert("RGBA").resize((W, H), Image.LANCZOS)
sh = Image.new("RGBA", (W, H), (4, 30, 66, 0)); al = a.getchannel("A").filter(ImageFilter.GaussianBlur(9)).point(lambda q: int(q * .5)); sh.putalpha(al); lay = Image.new("RGBA", (W, H)); lay.paste(sh, (10, 16)); sea = Image.alpha_composite(sea, lay)
Image.alpha_composite(sea, a).convert("RGB").save(os.path.join(OUT, "isles.png"), compress_level=1)
