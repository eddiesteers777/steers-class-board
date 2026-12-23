#!/usr/bin/env python3
"""The clouds over the lighthouse: a real layer of cloud made from noise, with sunlight marched through it once here so that a Chromebook never has to.

    python3 tools/coast/clouds.py       (needs numpy, scipy, numba, Pillow)  ->  art/coast/sky.webp

One grey picture, 4096 wide (once round the horizon, the sun in the middle). Top half: how much sunlight a cloud sends to the eye. Bottom half: how solid it is.
Up the picture is up the sky: height 0 (the horizon) to 1 (straight up) = (elevation / 90) ^ 0.6, so most of the detail is low down where people look.
js/coastSky.js colors it. Raise ?v= there after running it."""
import os, sys
import numpy as np
from scipy.spatial import cKDTree
from numba import njit, prange
from PIL import Image

W, H = int(os.environ.get("W", 4096)), int(os.environ.get("H", 768)); M = 128
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, "..", "..", "art", "coast"); EL = 0.20   # the sun, about 11 degrees up


def norm(a): lo, hi = np.percentile(a, 0.5), np.percentile(a, 99.5); return np.clip((a - lo) / (hi - lo), 0, 1).astype(np.float32)
def fog(seed, beta, lo, hi):
    f = np.fft.fftfreq(M) * M; r = np.sqrt(f[:, None, None] ** 2 + f[None, :, None] ** 2 + f[None, None, :] ** 2); r[0, 0, 0] = 1; k = r ** (-beta / 2) * (r >= lo) * np.exp(-(r / hi) ** 2); k[0, 0, 0] = 0
    return norm(np.real(np.fft.ifftn(np.fft.fftn(np.random.default_rng(seed).standard_normal((M, M, M))) * k)))
def puffs(seed, n):
    """Round heads: 1 at the middle of each of n^3 cells, 0 between them."""
    r = np.random.default_rng(seed); g = np.stack(np.meshgrid(*[np.arange(n)] * 3, indexing="ij"), -1).reshape(-1, 3); p = (g + r.random(g.shape)) / n; t = cKDTree(p, boxsize=1.0); q = np.stack(np.meshgrid(*[(np.arange(M) + 0.5) / M] * 3, indexing="ij"), -1).reshape(-1, 3); d, _ = t.query(q, workers=-1); return (1 - np.clip(d.reshape(M, M, M) * n / 1.05, 0, 1)).astype(np.float32)


@njit(fastmath=True, inline="always")
def tri(V, x, y, z):
    n = V.shape[0]; x = (x % 1.0) * n; y = (y % 1.0) * n; z = (z % 1.0) * n; i = int(x); j = int(y); k = int(z); a = x - i; b = y - j; c = z - k; i %= n; j %= n; k %= n; p = (i + 1) % n; q = (j + 1) % n; r = (k + 1) % n
    return ((V[i, j, k] * (1 - a) + V[p, j, k] * a) * (1 - b) + (V[i, q, k] * (1 - a) + V[p, q, k] * a) * b) * (1 - c) + ((V[i, j, r] * (1 - a) + V[p, j, r] * a) * (1 - b) + (V[i, q, r] * (1 - a) + V[p, q, r] * a) * b) * c


BASE, TOP = 1.0, 4.2   # km
@njit(fastmath=True, inline="always")
def dens(B, D, C, x, y, z, fine):
    h = (y - BASE) / (TOP - BASE)
    if h <= 0 or h >= 1: return 0.0
    cov = tri(C, x * 0.0165 + 0.13, 0.37, z * 0.0165 + 0.41); tall = tri(C, x * 0.03 + 0.7, 0.8, z * 0.03 + 0.2); top = 0.16 + 0.84 * tall * min(1.0, cov * 1.5)
    if h > top: return 0.0
    hh = h / top; shape = min(1.0, hh * 7.0) * (1.0 - hh ** 2.2); b = tri(B, x * 0.082, y * 0.125, z * 0.082); d = b * shape - (0.86 - 0.62 * cov)
    if d <= 0: return 0.0
    if fine: e = tri(D, x * 0.42 + 0.3, y * 0.5, z * 0.42) * 0.62 + tri(D, x * 1.15, y * 1.3 + 0.2, z * 1.15) * 0.38; d -= (0.24 * (1.0 - e)) * (1.0 - min(1.0, d * 2.6))
    return max(0.0, d) * 34.0


@njit(parallel=True, fastmath=True)
def march(B, D, C, W, H, el):
    L = np.zeros((H, W), np.float32); A = np.zeros((H, W), np.float32); R = 1900.0; sy, sz = np.sin(el), np.cos(el)
    for j in prange(H):
        v = 1 - (j + 0.5) / H; e = v ** (1 / 0.6) * np.pi / 2; dy = np.sin(e); ch = np.cos(e)
        # where the ray meets the layer over a round earth
        s0 = -R * dy + np.sqrt((R * dy) ** 2 + 2 * R * BASE + BASE ** 2); s1 = -R * dy + np.sqrt((R * dy) ** 2 + 2 * R * TOP + TOP ** 2)
        if s0 > 95: continue
        s1 = min(s1, s0 + 34.0); n = int(min(150, 46 + (s1 - s0) * 9)); ds = (s1 - s0) / n
        for i in range(W):
            a = ((i + 0.5) / W - 0.5) * 2 * np.pi; dx = np.sin(a) * ch; dz = np.cos(a) * ch; T = 1.0; lit = 0.0; mu = dy * sy + dz * sz; j0 = ((i * 7919 + j * 104729) % 997) / 997.0
            # light scatters mostly forward: the bright edges near the sun. A second, rounder lobe stands for light that has bounced about inside
            g = 0.72; hg = (1 - g * g) / (1 + g * g - 2 * g * mu) ** 1.5 * 0.25; g = -0.12; hb = (1 - g * g) / (1 + g * g - 2 * g * mu) ** 1.5 * 0.55; ph = 0.42 * min(hg, 3.2) + hb
            for q in range(n):
                s = s0 + ds * (q + j0); x, z = dx * s, dz * s; y = np.sqrt((R + dy * s) ** 2 + (ch * s) ** 2) - R; d = dens(B, D, C, x, y, z, True)
                if d <= 0.0: continue
                od = 0.0; st = 0.05
                for m in range(7): od += dens(B, D, C, x, y + sy * st, z + sz * st, m < 2) * st * 0.62; st *= 1.62
                sun = np.exp(-od) * 0.84 + np.exp(-od * 0.2) * 0.16; pw = 1.0 - np.exp(-d * 0.62); hgt = (y - BASE) / (TOP - BASE); a1 = 1.0 - np.exp(-d * ds * 1.0)
                far = np.exp(-s * 0.012); lit += T * a1 * (sun * ph * (0.35 + 0.65 * pw) * 2.3 + 0.05 + 0.16 * hgt); T *= 1.0 - a1
                if T < 0.01: T = 0.0; break
            al = 1.0 - T; L[j, i] = lit / max(al, 1e-3); A[j, i] = al * np.exp(-max(0.0, s0 - 12.0) * 0.05)
    return L, A


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True); p1, p2, p3 = puffs(3, 5), puffs(4, 10), puffs(5, 20); B = norm(0.5 * p1 + 0.27 * p2 + 0.13 * p3 + 0.32 * fog(6, 3.0, 2, 30)); D = norm(0.5 * puffs(7, 7) + 0.3 * puffs(8, 14) + 0.25 * fog(9, 2.2, 5, 60)); C = fog(int(os.environ.get("SEED", 21)), 3.4, 1, 12)
    print("noise made", flush=True); L, A = march(B, D, C, W, H, EL)
    # high thin streaks above it all, combed by the wind
    v = 1 - (np.arange(H) + 0.5) / H; e = v ** (1 / 0.6) * np.pi / 2; a = ((np.arange(W) + 0.5) / W - 0.5) * 2 * np.pi; s = 8.5 / np.maximum(np.sin(e), 0.06); X = np.cos(e)[:, None] * s[:, None] * np.sin(a)[None]; Z = np.cos(e)[:, None] * s[:, None] * np.cos(a)[None]
    def look(V, x, y, z):
        from scipy.ndimage import map_coordinates; return map_coordinates(V, [(x % 1) * M, np.full_like(x, y * M), (z % 1) * M], order=1, mode="grid-wrap")
    F, F2 = fog(31, 2.3, 2, 60), fog(32, 3.2, 1, 9); r = 0.6; U, V = X * np.cos(r) + Z * np.sin(r), -X * np.sin(r) + Z * np.cos(r); warp = look(F2, U * 0.012, 0.2, V * 0.012); ci = look(F, U * 0.010 + warp * 0.12, 0.5, V * 0.052 + warp * 0.3) * 0.6 + look(F, U * 0.027, 0.1, V * 0.15 + warp * 0.5) * 0.4; cv = look(F2, U * 0.008 + 0.3, 0.7, V * 0.010); ci = np.clip((ci - 0.44) * 2.3, 0, 1) * np.clip((cv - 0.42) * 2.6, 0, 1) * np.clip(np.sin(e) * 5, 0, 1)[:, None] * 0.55
    mu = np.sin(e)[:, None] * np.sin(EL) + np.cos(e)[:, None] * np.cos(a)[None] * np.cos(EL); cl = 0.62 + 0.5 * np.clip(mu, 0, 1) ** 6; aa = A + ci * (1 - A); L = np.where(aa > 1e-3, (L * A + cl * ci * (1 - A)) / np.maximum(aa, 1e-3), 0.6); A = aa
    # soften where nothing is, so the edge of the picture's compression never shows
    from scipy.ndimage import gaussian_filter
    w = gaussian_filter(A, 14, mode=("nearest", "wrap")); lb = gaussian_filter(L * A, 14, mode=("nearest", "wrap")) / np.maximum(w, 1e-3); L = np.where(A < 0.04, lb, L); L = np.clip(L / 1.9, 0, 1) ** 0.5
    print("lit", np.percentile(L, [5, 50, 95, 99.5]), "cover", A.mean(), flush=True)
    Image.fromarray((np.vstack([L, np.clip(A, 0, 1)]) * 255 + 0.5).astype(np.uint8)).save(os.path.join(OUT, "sky.webp"), quality=int(os.environ.get("Q", 62)), method=6); print(os.path.getsize(os.path.join(OUT, "sky.webp")) // 1024, "KB")
