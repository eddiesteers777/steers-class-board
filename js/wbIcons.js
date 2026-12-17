/* Whiteboard icons: small 24×24 stroke icons (currentColor) for the tool rail.
   Plain strings so any drawing surface (board, Remote, student pad) can use them. */
const P = {
    circle: '<ellipse cx="12" cy="12" rx="9.5" ry="7.5" stroke-dasharray="3.2 2.6"/><path d="M9 12.5l2 2 4-5"/>',
    pen: '<path d="M4 20l4-1 11-11-3-3L5 16z"/><path d="M14 6l3 3"/>',
    hi: '<path d="M9 15l-4 5h6l2-2"/><path d="M9 15l8-11 3 3-8 11z"/>',
    eraser: '<path d="M7 20h12"/><path d="M4 15l9-10 7 7-7 8H9z"/>',
    move: '<path d="M12 3v18M3 12h18"/><path d="M12 3l-3 3M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3"/>',
    math: '<path d="M4 7h7M7.5 3.5v7M14 7h6M4 17l5-5M4 12l5 5M14 15h6M14 19h6"/>',
    undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 010 12h-3"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
    paper: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>',
    eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    eyeOff: '<path d="M3 3l18 18"/><path d="M10.6 5.1A10 10 0 0112 5c6 0 10 7 10 7a17 17 0 01-3.1 3.9M6.6 6.6C3.8 8.4 2 12 2 12s4 7 10 7a9.6 9.6 0 005.4-1.6"/><path d="M9.9 9.9a3 3 0 004.2 4.2"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    grip: '<circle cx="9" cy="6" r="1"/><circle cx="15" cy="6" r="1"/><circle cx="9" cy="12" r="1"/><circle cx="15" cy="12" r="1"/><circle cx="9" cy="18" r="1"/><circle cx="15" cy="18" r="1"/>',
    // Dec 10: put the problem's words on the whiteboard (a line of text with an arrow out of the card)
    lift: '<rect x="3" y="4" width="11" height="13" rx="2"/><path d="M6 9h5M6 12.5h3"/><path d="M13 14h8M18 11l3 3-3 3"/>',
    doc: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6M9 16h3"/>',
    // board marks (Dec 9): the Mark tool, then circle, underline, box and highlight
    mark: '<path d="M9 12.2h6"/><path d="M18.6 7.6C16.4 5 12.4 4.4 8.6 5.6 4.6 6.9 2.8 10 4 13.4c1.3 3.4 5.8 5.2 10.2 4.4 4.4-.8 6.6-3.9 5.6-7.4"/>',
    mkCircle: '<ellipse cx="12" cy="12" rx="9" ry="6.2"/><path d="M9 12h6"/>',
    mkUnder: '<path d="M7 9.5h10"/><path d="M4 16.5c2.6-1 5.4-1.2 8-.7 2.6.5 5.2.5 8-.6"/>',
    mkBox: '<rect x="3.5" y="6.5" width="17" height="11" rx="1.5"/><path d="M8.5 12h7"/>',
    mkHi: '<rect x="3" y="8" width="18" height="8" rx="2.5" fill="currentColor" fill-opacity=".38" stroke="none"/><path d="M7.5 12h9"/>'
};
export function wbIcon(name) { return '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">' + (P[name] || "") + "</svg>"; }
