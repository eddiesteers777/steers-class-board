/* ==========================================
   Anchor Board — what the driver of a kart is holding (Dec 26 2026, QUEUE 404): keys, a game controller, or the touch buttons of js/kartPage.js, all turned into one thing js/kartCore.js understands.
     makeKeys(on) -> keys      on: { tap(what) } for "put" (R), "camera" (C), "horn" (H), "map" (M), "photo" (F), "pause" (Esc, P), "go" (Enter), "use" (E), "back" (B held: { down }) }
       keys.read(k, set, dt) -> { steer, gas, brake, drift, help, top }     the same object each time. k: the student's kart; set: the settings (js/kartView.js)
       keys.touch({ steer, gas, brake, drift })    from the buttons on the screen; keys.roll(on): it goes by itself from now on, or stands; keys.let(): everything let go; keys.on(bool): listen or not; keys.end()
   Many Chromebook keyboards can't feel three keys at once (up, left and Space), so with set.auto the kart keeps rolling once it has been told to go: two keys are always enough. Down slows it, then backs it up,
   and after a full stop it waits for Up. An arrow is on or off, so js/kartCore.js eases it into a turned wheel.
========================================== */
const HELD = { ArrowUp: "up", KeyW: "up", ArrowDown: "down", KeyS: "down", ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right", Space: "drift", ShiftLeft: "drift", ShiftRight: "drift", KeyB: "back" };
const TAPS = { KeyR: "put", KeyC: "camera", KeyH: "horn", KeyM: "map", KeyF: "photo", Escape: "pause", KeyP: "pause", Enter: "go", KeyE: "use", KeyX: "use" };
export function makeKeys(on = {}) {
    const down = new Set(), tapped = new Set(), pad = { steer: 0, gas: 0, brake: 0, drift: false }, out = { steer: 0, gas: 0, brake: 0, drift: false, help: 0, top: 1 }; let live = false, rolling = false, was = 0;
    /** Somebody typing in a box, or on a button: Space and Enter are theirs. */
    const busy = (e) => { const t = e.target; return e.ctrlKey || e.metaKey || e.altKey || (t && t.closest && (t.closest("input,select,textarea,[contenteditable]") || ((e.code === "Space" || e.code === "Enter") && t.closest("button,a,[role=button],[role=switch]")))); };
    const press = (e) => { if (!live || busy(e)) return; const h = HELD[e.code]; if (h) { e.preventDefault(); if (!down.has(h)) { down.add(h); tapped.add(h); if (h === "back" && on.tap) on.tap("back", true); } return; } const t = TAPS[e.code]; if (t && !e.repeat) { e.preventDefault(); if (on.tap) on.tap(t); } };
    const lift = (e) => { const h = HELD[e.code]; if (h && down.delete(h) && h === "back" && on.tap) on.tap("back", false); }, all = () => { down.clear(); tapped.clear(); pad.steer = pad.gas = pad.brake = 0; pad.drift = false; if (on.tap) on.tap("back", false); };
    addEventListener("keydown", press); addEventListener("keyup", lift); addEventListener("blur", all);
    /** A controller, if there is one: the left stick or the cross, the triggers, A or a bumper to drift; Start pauses, Y puts back, the left bumper uses an item. */
    function stick() {
        let l; try { l = navigator.getGamepads ? navigator.getGamepads() : []; } catch { return null; } for (const g of l) { if (!g || !g.connected || g.buttons.length < 8) continue; const b = (i) => (g.buttons[i] ? g.buttons[i].value || +g.buttons[i].pressed : 0), x = Math.abs(g.axes[0] || 0) > 0.14 ? g.axes[0] : 0, now = (b(9) > 0.5 ? 1 : 0) | (b(3) > 0.5 ? 2 : 0) | (b(2) > 0.5 ? 4 : 0) | (b(4) > 0.5 ? 8 : 0), fresh = now & ~was; was = now; if (fresh && on.tap) on.tap(fresh & 1 ? "pause" : fresh & 2 ? "put" : fresh & 8 ? "use" : "horn"); STICK.steer = -(Math.sign(x) * Math.abs(x) ** 1.4) + b(14) - b(15); STICK.gas = b(7); STICK.brake = Math.max(b(6), b(1)); STICK.drift = b(0) > 0.5 || b(5) > 0.5; return STICK; } return null;
    }
    const STICK = { steer: 0, gas: 0, brake: 0, drift: false }; let looked = 0, there = false;
    return {
        read(k, set) {
            if (!live) { out.steer = out.gas = out.brake = 0; out.drift = false; return out; } let g = null; if (there || ++looked > 60) { looked = 0; g = stick(); there = !!g; }
            const h = (n) => (down.has(n) || tapped.has(n) ? 1 : 0);   // a tap shorter than a picture still counts once
             let steer = h("left") - h("right") + pad.steer, gas = Math.max(h("up"), pad.gas), brake = Math.max(h("down"), pad.brake), drift = !!h("drift") || pad.drift; tapped.clear(); if (g) { steer += g.steer; gas = Math.max(gas, g.gas); brake = Math.max(brake, g.brake); drift = drift || g.drift; }
            if (gas > 0.1) rolling = true; if (brake > 0.1 && k.v < 60) rolling = false; if (set.auto && rolling && !brake) gas = 1;
            out.steer = steer < -1 ? -1 : steer > 1 ? 1 : steer; out.gas = brake > 0.1 ? 0 : gas; out.brake = brake; out.drift = drift; out.help = set.help ? 0.75 : 0; return out;
        },
        touch(o) { for (const n in o) pad[n] = o[n]; if (o.drift) tapped.add("drift"); }, roll(v) { rolling = !!v; }, let: all, on(v) { live = !!v; if (!v) all(); }, held: (n) => down.has(n), end() { removeEventListener("keydown", press); removeEventListener("keyup", lift); removeEventListener("blur", all); },
    };
}
