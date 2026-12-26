/* Anchor Board — small things both ways of drawing Harbor Hoops use (Dec 26 2026): js/hoopsScene.js with the graphics chip, js/hoopsSoft.js without. */
/** From how long each picture took (ms), when to change step. -> 1 or 2 plainer, -1 better, 0 stay. Pure: tools/arena/hoops.test.mjs. A pause or a hidden page isn't a slow picture: call clear(). */
export function makePace() {
    let n = 0, sum = 0, bad = 0, good = 0, rest = 600; const clear = () => { n = sum = 0; };
    return { clear, tick(ms) { if (!(ms > 0) || ms > 8000) return 0; if (rest > 0) { rest -= ms; return 0; } n++; sum += ms; if (sum < 900 || (n < 2 && sum < 2500)) return 0; const a = sum / n; clear();
        if (a > 34) { good = 0; if (++bad < 2 && a < 90) return 0; bad = 0; rest = 500; return a > 120 ? 2 : 1; } bad = 0; if (a > 19) { good = 0; return 0; } if (++good < 5) return 0; good = 0; rest = 500; return -1; } };
}

/** A basketball's skin: pebbled orange, dark seams. */
export function skin(money) {
    const c = document.createElement("canvas"); c.width = 512; c.height = 256; const g = c.getContext("2d"), W = 512, H = 256; g.fillStyle = money ? "#E9B632" : "#D4692B"; g.fillRect(0, 0, W, H); for (let i = 0; i < 5200; i++) { g.fillStyle = i % 2 ? "rgba(70,24,6,.16)" : "rgba(255,196,140,.13)"; g.fillRect((i * 197.3) % W, (i * 89.7) % H, 2, 2); }
    g.strokeStyle = "#1B120E"; g.lineWidth = 6; g.lineCap = "round"; const line = (f) => { g.beginPath(); for (let x = -4; x <= W + 4; x += 4) g.lineTo(x, f(x)); g.stroke(); }; line(() => H / 2); for (const x of [W * 0.25, W * 0.75]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); } for (const s of [1, -1]) line((x) => H / 2 + s * (H * 0.29 + Math.cos((x / W) * Math.PI * 4) * H * 0.13)); return c;
}
