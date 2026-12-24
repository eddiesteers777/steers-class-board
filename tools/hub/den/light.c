/* The light in the board game room, worked out bounce by bounce (tools/hub/den/light.mjs builds and runs this; plain C, no libraries).
   in:  int tris, points, lights, spp;  tris: 9 floats of corners, 3 of which way out, 3 of color;  lights: 12 floats (kind, a xyz, b xyz, r, color rgb, is it the fire);
        the window wall's x and count, each window's z0 z1 y0 y1;  64 x 32 sky (rgb, across −90..90 degrees from straight out, up −60..65);  points: 6 floats (place, way out), 2 of reach
   out: 4 floats a point: red, green, blue, and the fire by itself */
#include <math.h>
#include <pthread.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
typedef struct { float x, y, z; } V; typedef struct { V a, e1, e2, n, c; } Tri; typedef struct { V lo, hi; int l, n; } Node; typedef struct { float k; V a, b; float r; V c; float fire; } Light; typedef struct { V p, n; float ru, rv; } Pt;
static V add(V a, V b) { return (V){a.x + b.x, a.y + b.y, a.z + b.z}; } static V sub(V a, V b) { return (V){a.x - b.x, a.y - b.y, a.z - b.z}; } static V mul(V a, float k) { return (V){a.x * k, a.y * k, a.z * k}; } static float dot(V a, V b) { return a.x * b.x + a.y * b.y + a.z * b.z; } static V cross(V a, V b) { return (V){a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x}; } static V unit(V a) { return mul(a, 1 / sqrtf(dot(a, a) + 1e-20f)); }
static Tri *T; static int nT, nP, nL, spp, nN = 1, nW; static Node *B; static Light L[96]; static Pt *P; static float *O, W[8][4], WX, sky[32][64][3]; static const V HALL = {.05f, .07f, .16f};
static float ax(V a, int k) { return k == 0 ? a.x : k == 1 ? a.y : a.z; }
static V mid(Tri *t) { return add(t->a, mul(add(t->e1, t->e2), 1 / 3.f)); }
static void build(int me, int l, int n) {
    V lo = {1e9, 1e9, 1e9}, hi = {-1e9, -1e9, -1e9}, cl = lo, ch = hi; for (int i = l; i < l + n; i++) { V v[3] = {T[i].a, add(T[i].a, T[i].e1), add(T[i].a, T[i].e2)}, m = mid(&T[i]); for (int j = 0; j < 3; j++) { lo = (V){fminf(lo.x, v[j].x), fminf(lo.y, v[j].y), fminf(lo.z, v[j].z)}; hi = (V){fmaxf(hi.x, v[j].x), fmaxf(hi.y, v[j].y), fmaxf(hi.z, v[j].z)}; } cl = (V){fminf(cl.x, m.x), fminf(cl.y, m.y), fminf(cl.z, m.z)}; ch = (V){fmaxf(ch.x, m.x), fmaxf(ch.y, m.y), fmaxf(ch.z, m.z)}; }
    B[me].lo = lo; B[me].hi = hi; V d = sub(ch, cl); int k = d.x > d.y && d.x > d.z ? 0 : d.y > d.z ? 1 : 2; if (n <= 4 || ax(d, k) < 1e-4f) { B[me].l = l; B[me].n = n; return; }
    /* cut where the two halves are cheapest to look through, tried at 12 places */
    float best = 1e30f, at = 0; for (int s = 1; s < 12; s++) { float c = ax(cl, k) + ax(d, k) * s / 12; V l0 = {1e9, 1e9, 1e9}, h0 = {-1e9, -1e9, -1e9}, l1 = l0, h1 = h0; int a = 0, b = 0; for (int i = l; i < l + n; i++) { V m = mid(&T[i]); int left = ax(m, k) < c; V v[3] = {T[i].a, add(T[i].a, T[i].e1), add(T[i].a, T[i].e2)}, *q = left ? &l0 : &l1, *r = left ? &h0 : &h1; if (left) a++; else b++; for (int j = 0; j < 3; j++) { *q = (V){fminf(q->x, v[j].x), fminf(q->y, v[j].y), fminf(q->z, v[j].z)}; *r = (V){fmaxf(r->x, v[j].x), fmaxf(r->y, v[j].y), fmaxf(r->z, v[j].z)}; } } if (!a || !b) continue; V p = sub(h0, l0), q = sub(h1, l1); float cost = a * (p.x * p.y + p.y * p.z + p.z * p.x) + b * (q.x * q.y + q.y * q.z + q.z * q.x); if (cost < best) { best = cost; at = c; } }
    int i = l, j = l + n - 1; while (i <= j) { if (ax(mid(&T[i]), k) < at) i++; else { Tri t = T[i]; T[i] = T[j]; T[j--] = t; } } if (i == l || i == l + n) i = l + n / 2; int c = nN; nN += 2; B[me].l = c; B[me].n = 0; build(c, l, i - l); build(c + 1, i, l + n - i);
}
/** The nearest triangle along the look, or −1. any: the first one at all will do. */
static int hit(V o, V d, float far, float *t, int any) {
    V i = {1 / (fabsf(d.x) < 1e-9f ? 1e-9f : d.x), 1 / (fabsf(d.y) < 1e-9f ? 1e-9f : d.y), 1 / (fabsf(d.z) < 1e-9f ? 1e-9f : d.z)}; int st[64], n = 0, best = -1; st[n++] = 0; *t = far;
    while (n) { Node *q = &B[st[--n]]; float a = (q->lo.x - o.x) * i.x, b = (q->hi.x - o.x) * i.x, c = (q->lo.y - o.y) * i.y, e = (q->hi.y - o.y) * i.y, f = (q->lo.z - o.z) * i.z, g = (q->hi.z - o.z) * i.z, lo = fmaxf(fmaxf(fminf(a, b), fminf(c, e)), fminf(f, g)), hi = fminf(fminf(fmaxf(a, b), fmaxf(c, e)), fmaxf(f, g)); if (hi < fmaxf(lo, 0) || lo > *t) continue; if (!q->n) { st[n++] = q->l; st[n++] = q->l + 1; continue; }
        for (int k = q->l; k < q->l + q->n; k++) { Tri *r = &T[k]; V p = cross(d, r->e2); float det = dot(r->e1, p); if (fabsf(det) < 1e-9f) continue; float v = 1 / det; V s = sub(o, r->a); float u = dot(s, p) * v; if (u < 0 || u > 1) continue; V x = cross(s, r->e1); float w = dot(d, x) * v; if (w < 0 || u + w > 1) continue; float h = dot(r->e2, x) * v; if (h > 0.02f && h < *t) { *t = h; best = k; if (any) return k; } } }
    return best;
}
static float rnd(uint64_t *s) { *s ^= *s << 13; *s ^= *s >> 7; *s ^= *s << 17; return (float)((*s >> 24) & 0xffffffff) / 4294967296.f; }
static void frame(V n, V *a, V *b) { *a = unit(fabsf(n.y) < .9f ? cross((V){0, 1, 0}, n) : cross((V){1, 0, 0}, n)); *b = cross(n, *a); }
/** What arrives at p straight from the lamps, the windows and the fire (already over pi). */
static V direct(V p, V n, uint64_t *s, float *fire, int few) {
    /* how much each would give if nothing stood in between; then a few are looked at, the bright ones more often */
    V o = {0, 0, 0}, D[96]; float R[96], g[96], sum = 0; for (int i = 0; i < nL; i++) { Light *l = &L[i]; V q; float side = 1; if (l->k < .5f) { float a = 6.2831853f * rnd(s), r = l->r * sqrtf(rnd(s)); q = add(l->a, (V){r * cosf(a), 0, r * sinf(a)}); } else if (l->k < 1.5f) q = add(l->a, mul(sub(l->b, l->a), rnd(s))); else { float z = 2 * rnd(s) - 1, a = 6.2831853f * rnd(s), r = sqrtf(1 - z * z); q = add(l->a, mul((V){r * cosf(a), z, r * sinf(a)}, l->r)); }
        V d = sub(q, p); float r2 = dot(d, d), r = sqrtf(r2); d = mul(d, 1 / r); float c = fmaxf(0, dot(d, n)); if (l->k < .5f) side = fmaxf(0, d.y); D[i] = d; R[i] = r; g[i] = c * side / (r2 + 30); sum += g[i] * l->c.x; }
    int all = few ? 1 : 4; if (sum > 1e-7f) for (int j = 0; j < all; j++) { float at = rnd(s) * sum; int i = 0; while (i < nL - 1 && (at -= g[i] * L[i].c.x) > 0) i++; float w = g[i] * L[i].c.x; if (w <= 0) continue; float t; if (hit(p, D[i], R[i] - .3f, &t, 1) >= 0) continue; float k = g[i] * sum / w / all; if (L[i].fire > .5f) *fire += k * L[i].c.x; else o = add(o, mul(L[i].c, k)); }
    if (nW) { int i = (int)(rnd(s) * nW) % nW; V q = {WX, W[i][2] + (W[i][3] - W[i][2]) * rnd(s), W[i][0] + (W[i][1] - W[i][0]) * rnd(s)}, d = sub(q, p); float r2 = dot(d, d), r = sqrtf(r2); d = mul(d, 1 / r); float c = dot(d, n), A = (W[i][1] - W[i][0]) * (W[i][3] - W[i][2]) * nW, t; if (c > 0 && d.x > 0 && hit(p, d, r - .3f, &t, 1) < 0) { int u = (int)((atan2f(d.z, d.x) * 57.29578f + 90) / 180 * 64), v = (int)((asinf(d.y) * 57.29578f + 60) / 125 * 32); u = u < 0 ? 0 : u > 63 ? 63 : u; v = v < 0 ? 0 : v > 31 ? 31 : v; float k = c * d.x * A / (r2 + 60) / 3.14159265f; o = add(o, mul((V){sky[v][u][0], sky[v][u][1], sky[v][u][2]}, k)); } }
    return o;
}
static volatile int next = 0;
static void *work(void *x) {
    (void)x; for (;;) { int i0 = __sync_fetch_and_add(&next, 256); if (i0 >= nP) return 0; for (int i = i0; i < i0 + 256 && i < nP; i++) {
        uint64_t s = 88172645463325252ull ^ ((uint64_t)(i + 1) * 0x9E3779B97F4A7C15ull); for (int j = 0; j < 8; j++) rnd(&s); Pt q = P[i]; V n = unit(q.n), a, b, sum = {0, 0, 0}; float fire = 0; frame(n, &a, &b); V ua = fabsf(n.y) > .9f ? (V){1, 0, 0} : fabsf(n.x) > .9f ? (V){0, 0, 1} : (V){1, 0, 0}, va = fabsf(n.y) > .9f ? (V){0, 0, 1} : (V){0, 1, 0};
        for (int k = 0; k < spp; k++) { V p = q.p; if (q.ru > 0) p = add(p, add(mul(ua, (rnd(&s) - .5f) * q.ru), mul(va, (rnd(&s) - .5f) * q.rv))); V m = n, A = {1, 1, 1}, ca = a, cb = b;
            for (int h = 0; h < 5; h++) { float f = 0; V d0 = direct(p, m, &s, &f, h > 0); if (h) { float hi = fmaxf(d0.x, fmaxf(d0.y, d0.z)); if (hi > 1.5f) d0 = mul(d0, 1.5f / hi); if (f > 1.5f) f = 1.5f; } sum = add(sum, (V){d0.x * A.x, d0.y * A.y, d0.z * A.z}); fire += f * (A.x * .6f + A.y * .4f);
                float z = rnd(&s), r = sqrtf(z), th = 6.2831853f * rnd(&s), t; V d = add(add(mul(ca, r * cosf(th)), mul(cb, r * sinf(th))), mul(m, sqrtf(1 - z))); int w = hit(p, d, 1e6f, &t, 0); if (w < 0) { if (d.x < 0) sum = add(sum, (V){HALL.x * A.x, HALL.y * A.y, HALL.z * A.z}); break; }
                if (dot(T[w].n, d) > 0) break; A = (V){A.x * T[w].c.x, A.y * T[w].c.y, A.z * T[w].c.z}; if (h > 1) { float go = fmaxf(A.x, fmaxf(A.y, A.z)); if (rnd(&s) > go) break; A = mul(A, 1 / go); } p = add(add(p, mul(d, t)), mul(T[w].n, .05f)); m = T[w].n; frame(m, &ca, &cb); } }
        O[i * 4] = sum.x / spp; O[i * 4 + 1] = sum.y / spp; O[i * 4 + 2] = sum.z / spp; O[i * 4 + 3] = fire / spp; } }
}
int main(int c, char **v) {
    if (c < 3) return 1; FILE *f = fopen(v[1], "rb"); int h[4]; size_t ok = fread(h, 4, 4, f); nT = h[0]; nP = h[1]; nL = h[2]; spp = h[3]; T = malloc(sizeof(Tri) * nT); B = malloc(sizeof(Node) * nT * 2 + 64); P = malloc(sizeof(Pt) * nP); O = malloc(16 * nP);
    for (int i = 0; i < nT; i++) { float q[15]; ok += fread(q, 4, 15, f); T[i].a = (V){q[0], q[1], q[2]}; T[i].e1 = sub((V){q[3], q[4], q[5]}, T[i].a); T[i].e2 = sub((V){q[6], q[7], q[8]}, T[i].a); V g = unit(cross(T[i].e1, T[i].e2)), n = {q[9], q[10], q[11]}; T[i].n = dot(g, n) < 0 ? mul(g, -1) : g; T[i].c = (V){q[12], q[13], q[14]}; }
    for (int i = 0; i < nL; i++) { float q[12]; ok += fread(q, 4, 12, f); L[i] = (Light){q[0], {q[1], q[2], q[3]}, {q[4], q[5], q[6]}, q[7], {q[8], q[9], q[10]}, q[11]}; } float w[2]; ok += fread(w, 4, 2, f); WX = w[0]; nW = (int)w[1]; ok += fread(W, 16, nW, f); ok += fread(sky, 4, 32 * 64 * 3, f); ok += fread(P, sizeof(Pt), nP, f); fclose(f);
    build(0, 0, nT); int n = c > 3 ? atoi(v[3]) : 4; pthread_t t[64]; for (int i = 0; i < n; i++) pthread_create(&t[i], 0, work, 0); for (int i = 0; i < n; i++) pthread_join(t[i], 0); f = fopen(v[2], "wb"); fwrite(O, 16, nP, f); fclose(f); return ok == 0;
}
