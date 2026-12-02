/* Dec 2 (audit fix 17): a row of sub-tabs that is wider than the phone gets a soft fade and a round "more" arrow at the
   cut-off edge, and scrolls the current tab into view. On wide screens nothing shows (the row fits). */
const CSS = `
.shw{position:relative;min-width:0}
@media (max-width:640px){.shw>.shr{overflow-x:auto;scrollbar-width:none;-webkit-overflow-scrolling:touch}}
.shw>.shr::-webkit-scrollbar{display:none}
.shw.more-r>.shr{-webkit-mask:linear-gradient(90deg,#000 calc(100% - 56px),transparent);mask:linear-gradient(90deg,#000 calc(100% - 56px),transparent)}
.shw.more-l>.shr{-webkit-mask:linear-gradient(90deg,transparent,#000 40px);mask:linear-gradient(90deg,transparent,#000 40px)}
.shw.more-l.more-r>.shr{-webkit-mask:linear-gradient(90deg,transparent,#000 40px,#000 calc(100% - 56px),transparent);mask:linear-gradient(90deg,transparent,#000 40px,#000 calc(100% - 56px),transparent)}
.shm{position:absolute;right:0;top:50%;transform:translateY(-50%);width:32px;height:32px;border-radius:999px;border:1px solid var(--k-glass-line,#D5DCE9);background:var(--c-surface,#fff);color:var(--s-acc2,#10358A);display:none;place-items:center;padding:0;cursor:pointer;box-shadow:0 2px 8px rgba(8,27,69,.16)}
.shm svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round}
.shw.more-r>.shm{display:grid}
html[data-mode="dark"] .shm{background:#1A2540;color:#fff}`;
let styled = false;

export function scrollHint(row) {
    if (!row || row.parentElement && row.parentElement.classList.contains("shw")) return;
    if (!styled) { styled = true; const s = document.createElement("style"); s.textContent = CSS; document.head.appendChild(s); }
    const w = document.createElement("div"); w.className = "shw"; row.before(w); w.appendChild(row); row.classList.add("shr");
    const b = document.createElement("button"); b.type = "button"; b.className = "shm"; b.tabIndex = -1; b.setAttribute("aria-hidden", "true");
    b.innerHTML = '<svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg>'; w.appendChild(b);
    const upd = () => { w.classList.toggle("more-r", row.scrollLeft + row.clientWidth < row.scrollWidth - 4); w.classList.toggle("more-l", row.scrollLeft > 4); };
    const show = () => { const cur = row.querySelector("[aria-current]"); if (cur && row.scrollWidth > row.clientWidth + 4) { const x = cur.offsetLeft - row.offsetLeft; if (x + cur.offsetWidth > row.scrollLeft + row.clientWidth - 48 || x < row.scrollLeft) row.scrollLeft = Math.max(0, x - 24); } upd(); };
    b.onclick = () => row.scrollBy({ left: Math.round(row.clientWidth * 0.6), behavior: "smooth" });
    row.addEventListener("scroll", upd, { passive: true });
    if (window.ResizeObserver) new ResizeObserver(show).observe(row);
    new MutationObserver(() => requestAnimationFrame(show)).observe(row, { childList: true, subtree: true, attributes: true, attributeFilter: ["aria-current"] });
    requestAnimationFrame(show);
    return w;
}
