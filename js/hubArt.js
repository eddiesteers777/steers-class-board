/* ==========================================
   Anchor Board — the Art Studio, opened over the Student hub (Dec 27 2026, QUEUE 412). Eddie: "a painting station looking out to a pretty view where student can draw ... all kinds of different textures, colors, styles".
   The way in is the easel at the west end of the seaside walk (js/townPaint.js) or the front page's Art Studio door (js/hubFront.js). The studio itself is js/artStudio.js, fetched only when somebody opens it.
   Paintings stay on the student's own Chromebook: nothing here calls the server.

   openOver(o) -> { close() }: o { nm, cls (which class and period, so two students with one first name keep their own pictures), calm, onClose() }. close() keeps the picture first. onClose() runs once, however it was closed.
========================================== */
const VIEW = new URL("../art/harbor/paintview.webp?v=1", import.meta.url).href;
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

export function openOver(o) {
    const host = el("div", "hb-art"), wait = el("div"), words = el("p", null, "Setting up your easel\u2026"), back = el("button", null, "Go back"), behind = [...document.body.children].filter((x) => !x.inert && !/^(SCRIPT|STYLE)$/.test(x.tagName) && !x.matches(".hf-pill,.lb-bring")); let art = null, dead = false;
    host.setAttribute("role", "dialog"); host.setAttribute("aria-modal", "true"); host.setAttribute("aria-label", "Art Studio"); words.setAttribute("role", "status"); host.tabIndex = -1; back.type = "button"; back.onclick = () => close();
    host.style.backgroundImage = "linear-gradient(rgba(8,27,69,.35),rgba(8,27,69,.72)),url(" + JSON.stringify(VIEW) + ")"; wait.append(words, back); host.append(wait); behind.forEach((x) => { x.inert = true; }); document.body.append(host); document.body.classList.add("hb-arton"); host.focus({ preventScroll: true });
    const esc = (e) => { if (!art && e.key === "Escape") { e.preventDefault(); e.stopPropagation(); close(); } }; host.addEventListener("keydown", esc);
    function close() { if (dead) return; dead = true; if (art) art.end(); host.remove(); behind.forEach((x) => { x.inert = false; }); document.body.classList.remove("hb-arton"); if (o.onClose) o.onClose(); }
    import("./artStudio.js?v=1").then((m) => { if (dead) return; host.replaceChildren(); art = m.openArt(host, { nm: o.nm || "", cls: o.cls || "", view: VIEW, calm: !!o.calm, close }); }).catch(() => { if (dead) return; words.textContent = "The Art Studio didn't open. Check the wifi and try again."; back.focus(); });
    return { close };
}
