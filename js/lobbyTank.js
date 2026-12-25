/* ==========================================
   Anchor Board — the fish tank in the main lobby's back wall (Dec 24 2026, QUEUE 385). Eddie: "Make sure the aquarium is detailed and looks realistic." A warm reef you can walk right up
   to: live rock with an arch through it, corals, sponges, sea fans, an anemone, rippled sand, a small old anchor, and ten kinds of real reef fish. The nearer ones come over to whoever
   stands at the glass.
   The reef and its light, and the fish's bodies, are made ahead of time (tools/hub/harbor/lobby/reef.py, fish.py, reef.mjs) and fetched as pictures only once the room is up; until then the
   tank is clear blue water. What moves is moved by the graphics chip. None of it is drawn while you look the other way.
      art/harbor/lobbyreef.png      numbers, not a picture: the shapes, their colors and their light (read by shapes() here, packed by reef.mjs)
      art/harbor/lobbyreefskin.webp what rock, sand, polyps, brain coral, sponge and soft coral are like close up: six gray tiles
      art/harbor/lobbyfish.webp     the fish from the side, one kind under another (KINDS). The big one is Microsoft's "Barramundi Fish" from the Khronos glTF sample models (CC0 1.0)
   makeTank(T, { hatch (js/lobbyShell.js HATCH), calm }) -> { list (meshes to add), load(rest, low) -> did it come, show(yes), level(k), tick(t, P, dt), end() }. P: { x, z }, where the student is.
========================================== */
import * as M from "./vendor/three.more.min.js?v=1";
import { picture } from "./coastLight.js?v=4";
import { onlySeen } from "./onlySeen.js?v=2";
const F = (v) => Number(v).toFixed(3);
/** Each kind, in the picture's order: how high its picture is for its length, how it is made (reef.mjs), and who there is of it: how many, how long, how fast, where (see school()). */
const KINDS = [
    { id: "clown", h: 0.30, n: 3, long: 15, fast: 0.26, by: [-134, 108, 62], wide: 19, tall: 8, home: true }, { id: "bluetang", h: 0.33, n: 4, long: 25, fast: 0.17 }, { id: "yellowtang", h: 0.40, n: 5, long: 23, fast: 0.15 }, { id: "emperor", h: 0.38, n: 1, long: 33, fast: 0.10 }, { id: "idol", h: 0.50, n: 2, long: 25, fast: 0.12 },
    { id: "copperband", h: 0.38, n: 2, long: 22, fast: 0.13 }, { id: "chromis", h: 0.25, n: 18, long: 11, fast: 0.2, school: true, up: 0.66 }, { id: "gramma", h: 0.25, n: 3, long: 11, fast: 0.2, low: true }, { id: "anthias", h: 0.25, n: 12, long: 12.5, fast: 0.23, school: true, up: 0.78 }, { id: "big", h: 0.27, n: 1, long: 58, fast: 0.055, far: true },
];

/** The shapes in the numbers: each { m (points), cols: [whole numbers, one list for each thing told], i (triangles) }. */
export function shapes(px) {
    let at = 0; const byte = () => { const v = px[Math.floor(at / 3) * 4 + (at % 3)]; at++; return v; }, num = (k) => { let v = 0; for (let i = 0; i < k; i++) v += byte() * 256 ** i; return v; }, run = (n, k) => { const o = new Uint32Array(n); for (let b = 0; b < k; b++) for (let i = 0, s = 1 << (8 * b); i < n; i++) o[i] += byte() * s; const top = 2 ** (8 * k) - 1; for (let i = 1; i < n; i++) o[i] = (o[i] + o[i - 1]) & top; return o; };
    return Array.from({ length: num(1) }, () => { const m = num(3), n = num(3) * 3, c = num(1), cols = []; for (let j = 0; j < c; j++) cols.push(run(m, num(1))); return { m, cols, i: run(n, 3) }; });
}

export function makeTank(T, { hatch, calm }) {
    const { w, y0, y1, deep, z } = hatch, ends = [], list = [], keep = (x) => { ends.push(() => x.dispose()); return x; }, one = (a) => { const t = keep(new T.DataTexture(new Uint8Array(a), 1, 1)); t.needsUpdate = true; return t; }; let seed = 5, gone = false; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const U = { t: { value: 4 }, me: { value: new T.Vector3(0, 0, 9) }, net: { value: one([60, 60, 60, 255]) }, skin: { value: null }, fish: { value: null }, lvl: { value: 0 } }, mat = (v, f, more) => keep(new T.ShaderMaterial(Object.assign({ vertexShader: v, fragmentShader: f, uniforms: U }, more)));
    /** Light through moving water: the net of bright lines on the sand, made once as a tile that repeats. */
    { const S = 256, d = new Uint8Array(S * S * 4), k = Math.PI * 2 / S; for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { let a = 0, u = x * k, v = y * k; for (let i = 0; i < 4; i++) { const p = u + 0.9 * Math.sin(v * (i + 1) + i * 1.9) + 0.35 * Math.sin(u * 2 - v * 3 + i), q = v + 0.9 * Math.cos(u * (i + 1) + i * 2.3) + 0.35 * Math.cos(v * 2 + u * 3 + i * 1.3); a += 1 / (0.09 + Math.abs(Math.sin(p * 1 + q * (i % 2 ? 2 : -1) + i))); } const c = Math.min(255, Math.max(0, (a / 4 - 1.0) * 62)); d.set([c, c, c, 255], (y * S + x) * 4); } const t = keep(Object.assign(new T.DataTexture(d, S, S), { wrapS: M.RepeatWrapping, wrapT: M.RepeatWrapping, magFilter: T.LinearFilter, minFilter: M.LinearMipmapLinearFilter, generateMipmaps: true })); t.needsUpdate = true; U.net.value = t; }
    const WATER = `uniform float t,lvl;uniform sampler2D net;
vec3 film(vec3 c){c=c*(1.+c*.16)/(1.+c*.62);return mix(c*12.92,1.055*pow(max(c,vec3(.0031308)),vec3(.41666))-.055,step(.0031308,c));}
/** The dancing light on a place that looks up by this much. */
float dance(vec3 p){vec2 q=p.xz*.0135+p.y*vec2(.0026,-.005);return texture2D(net,q+vec2(t*.011,t*.007)).r*texture2D(net,q*1.27+vec2(.37-t*.009,t*.012)).r*3.4;}
/** The open water behind, by how high up you look. */
vec3 deep(float h){return mix(vec3(.003,.032,.085),vec3(.014,.205,.40),smoothstep(-.05,1.1,h));}
/** What is left of a color after so much water: the red goes first, and the blue of the water comes in instead. */
vec3 through(vec3 c,vec3 p){vec3 d=p-cameraPosition;float k=clamp((p.z-${F(z)})/max(.001,d.z),0.,1.),l=length(d)*k;c*=exp(-l*vec3(.0052,.0014,.0009));return mix(deep((p.y-${F(y0)})/${F(y1 - y0)}),c,exp(-l*.0042));}
`;
    /* ---------- the water itself: its back and sides with the light coming down in shafts, and its surface from below ---------- */
    const quads = (l) => { const p = [], n = [], i = []; for (const [a, b, c, d, m] of l) { const k = p.length / 3; p.push(...a, ...b, ...c, ...d); n.push(...m, ...m, ...m, ...m); i.push(k, k + 1, k + 2, k, k + 2, k + 3); } const g = keep(new T.BufferGeometry()); g.setAttribute("position", new T.BufferAttribute(new Float32Array(p), 3)); g.setAttribute("normal", new T.BufferAttribute(new Float32Array(n), 3)); g.setIndex(i); g.computeBoundingSphere(); return g; }, X = w + 9, a0 = y0 - 8, a1 = y1 + 5, z1 = z + deep + 2;
    const sea = new T.Mesh(quads([[[-X, a0, z1], [X, a0, z1], [X, a1, z1], [-X, a1, z1], [0, 0, -1]], [[-X, a0, z], [-X, a0, z1], [-X, a1, z1], [-X, a1, z], [1, 0, 0]], [[X, a0, z1], [X, a0, z], [X, a1, z], [X, a1, z1], [-1, 0, 0]], [[-X, a1, z1], [X, a1, z1], [X, a1, z], [-X, a1, z], [0, -1, 0]], [[-X, a0, z], [X, a0, z], [X, a0, z1], [-X, a0, z1], [0, 1, 0]]]), mat("varying vec3 p,n;void main(){p=position;n=normal;gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);}", WATER + `varying vec3 p,n;void main(){float h=(p.y-${F(y0)})/${F(y1 - y0)};vec3 o;
if(n.y<-.5){vec2 q=p.xz*.016;float a=texture2D(net,q+t*.013).r+texture2D(net,q.yx*1.6-t*.017).r;o=mix(vec3(.05,.34,.55),vec3(1.3,1.75,1.8),clamp(a*a*.7,0.,1.));o=mix(deep(1.),o,exp(-(p.z-${F(z)})*.011));}
else if(n.y>.5)o=vec3(.40,.36,.26)*.5;else{float x=n.z<0.?p.x:p.x+(p.z-${F(z)})*1.4,u=x+(p.y-${F(y1)})*.34,r=texture2D(net,vec2(u*.0052+t*.0035,.31+t*.0021)).r*texture2D(net,vec2(u*.0121-t*.0044,.72-t*.0017)).r*2.6+.35*texture2D(net,vec2(u*.0021-t*.002,.12)).r;o=deep(h);o+=vec3(.05,.20,.27)*r*pow(clamp(h*1.02,0.,1.),1.7);if(n.z>-.5)o*=mix(.72,1.,clamp((p.z-${F(z)})/${F(deep)},0.,1.));}
gl_FragColor=vec4(film(o),1.);}`, { side: T.DoubleSide })); list.push(sea);
    // the glass: a little of the bright room in it, more the flatter you look, and its thick cut edge
    const glass = new T.Mesh(quads([[[w, y0, z - 0.2], [-w, y0, z - 0.2], [-w, y1, z - 0.2], [w, y1, z - 0.2], [0, 0, -1]]]), mat("varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);}", WATER + `varying vec3 p;void main(){vec3 v=normalize(cameraPosition-p),r=vec3(-v.x,-v.y,v.z);float f=.035+.965*pow(1.-abs(v.z),5.),y=p.y+r.y/max(.02,-r.z)*-1.;vec3 q=p+reflect(-v,vec3(0.,0.,-1.))*(700./max(.15,abs(v.z)));float a=smoothstep(230.,310.,q.y)*smoothstep(390.,320.,q.y),b=smoothstep(385.,408.,q.y)*smoothstep(440.,412.,q.y);vec3 o=vec3(.30,.27,.24)*.6+vec3(.30,.34,.44)*a*(.75+.25*sin(q.x*.0785))+vec3(.5,.34,.16)*b;float e=min(min(p.x+${F(w)},${F(w)}-p.x),min(p.y-${F(y0)},${F(y1)}-p.y));o=o*f*1.1+vec3(.05,.20,.24)*smoothstep(3.4,0.,e)*.8;gl_FragColor=vec4(film(o),1.);}`, { transparent: true, depthWrite: false, blending: T.AdditiveBlending })); glass.renderOrder = 8; list.push(glass);

    /* ---------- the reef ---------- */
    const REEF_V = `attribute vec4 l4;attribute vec3 color,k3;uniform float t;varying vec3 p,n,c;varying vec4 l;flat varying float k;void main(){p=position;float s=k3.y;p.x+=s*(1.5*sin(t*.8+p.x*.045+p.y*.03)+.7*sin(t*1.9+p.y*.09+p.z*.2));p.z+=s*(.9*sin(t*.63+p.x*.07)+.5*cos(t*1.5+p.y*.08));n=normal;c=color*color;l=vec4(l4.rgb*l4.rgb*4.,l4.a*l4.a);k=k3.x;gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(p,1.);}`;
    /** How big each surface's tile is, how deep its relief looks, how much light goes through it, how it shines. */
    const HOW = [[46, 0.9, 0, 0.05], [58, 0.5, 0, 0.08], [15, 0.9, 0.12, 0.10], [27, 1.0, 0.08, 0.14], [21, 0.7, 0.06, 0.06], [18, 0.5, 0.35, 0.16]];
    const REEF_F = `precision mediump sampler2DArray;uniform sampler2DArray skin;` + WATER + `varying vec3 p,n,c;varying vec4 l;flat varying float k;const vec4 HOW[6]=vec4[](${HOW.map(([s, r, a, b]) => `vec4(${F(1 / s)},${F(r)},${F(a)},${F(b)})`).join(",")});
void main(){vec3 g=normalize(n),v=normalize(cameraPosition-p);if(!gl_FrontFacing)g=-g;int K=int(k+.5);vec4 H=HOW[K];vec3 a=pow(abs(g),vec3(4.));a/=a.x+a.y+a.z;vec3 q=p*H.x;
vec4 X=texture(skin,vec3(q.zy,k)),Y=texture(skin,vec3(q.xz,k)),Z=texture(skin,vec3(q.xy,k));float h=X.r*a.x+Y.r*a.y+Z.r*a.z;vec3 N=g,tint=vec3(1.);if(K==0){vec3 q2=q*2.9,q3=q*.37;vec4 X2=texture(skin,vec3(q2.zy,0.)),Y2=texture(skin,vec3(q2.xz,0.)),Z2=texture(skin,vec3(q2.xy,0.));X=X*.6+X2*.4;Y=Y*.6+Y2*.4;Z=Z*.6+Z2*.4;h=h*.62+(X2.r*a.x+Y2.r*a.y+Z2.r*a.z)*.55-.085;float m=texture(skin,vec3(q3.zy,0.)).r*a.x+texture(skin,vec3(q3.xz,0.)).r*a.y+texture(skin,vec3(q3.xy,0.)).r*a.z;tint=mix(tint,vec3(1.35,.62,.95),smoothstep(.56,.66,m)*.8);tint=mix(tint,vec3(.62,.80,.36),smoothstep(.44,.34,m)*.75);}
if(lvl<1.5){vec3 b=vec3(0.,X.b-.502,X.g-.502)*a.x+vec3(Y.g-.502,0.,Y.b-.502)*a.y+vec3(Z.g-.502,Z.b-.502,0.)*a.z;N=normalize(g+b*(K==0?5.6:3.2)*H.y);}
vec3 S=vec3(.166,.920,-.368);float up=max(0.,dot(N,S)),was=max(.12,dot(g,S)),dn=dance(p)*(.55+.45*g.y);
vec3 L=l.rgb*(.62+.55*clamp(dot(N,vec3(.05,.75,-.65)),-.4,1.));L+=vec3(1.5,1.75,1.6)*l.a*(up/max(was,.35))*(.32+dn*1.6);float thin=H.z*(.35+.65*max(0.,dot(-v,S)*.5+.5));
float hh=clamp((h-.5)*(K==0?2.6:K==3?2.5:K==1?1.2:1.7)+.5,0.,1.25);vec3 al=c*tint*(.20+1.5*hh);al=mix(al,al*vec3(1.05,.92,.85),smoothstep(.45,.25,h));vec3 o=al*L*(K==1?.78:1.3)+c*thin*(l.rgb+l.a*1.2)*.55;
if(k>1.5)o+=c*c*vec3(.10,.22,.26)*smoothstep(.5,.75,h);   // living coral glows a little under blue light
vec3 hv=normalize(S+v);o+=vec3(.8,1.,1.)*pow(max(0.,dot(N,hv)),24.)*H.w*l.a*(.4+dn)*(.4+h);
gl_FragColor=vec4(film(through(o,p)*1.12),1.);}`;

    /* ---------- the fish: each kind is one draw ---------- */
    const FISH_V = (q) => `attribute vec4 a4,b4;attribute float s;uniform float t;uniform vec3 me;varying vec3 p,n;varying vec2 u;flat varying float f;
void main(){f=s;u=uv;float a=t*a4.y*b4.w+a4.x*6.2832,ph=a4.x*17.;
vec3 o=vec3(${q.home ? `b4.x*.35+${F(q.wide)}*sin(a),0.,${F(q.tall)}*cos(a*1.3+ph)` : `b4.x+a4.w*sin(a)+me.x*me.y*.55,0.,b4.y+b4.z*cos(a*1.+ph*.0)`}),d=vec3(${q.home ? `${F(q.wide)}*cos(a),0.,-1.3*${F(q.tall)}*sin(a*1.3+ph)` : `a4.w*cos(a),0.,-b4.z*sin(a)`});d*=sign(a4.y);
${q.school ? "o.x+=5.*sin(t*.5+ph);" : ""}o.x=clamp(o.x,-${F(w - 20)},${F(w - 20)});${q.home ? `o+=vec3(${q.by[0].toFixed(1)},${q.by[1].toFixed(1)}+a4.z+3.*sin(t*.9+ph),${F(z)}+${q.by[2].toFixed(1)});` : `o.y=a4.z+${q.far ? "5." : "4."}*sin(t*.37+ph)+2.*sin(t*.9+ph*2.);o.z+=${F(z)};`}
vec3 x=normalize(vec3(d.x,cos(t*.37+ph)*${q.far ? "1.5" : "3.5"},d.z)),r=normalize(cross(x,vec3(0.,1.,0.))),y=cross(r,x);vec3 e=position;float L=${F(q.long)}*(.86+.28*fract(a4.x*7.3)),go=6.5+a4.y*b4.w*26.,back=.5-e.x;
if(s>1.5){float side=s<2.5?1.:-1.,hinge=max(0.,back-${F(0.3)});e.z+=side*hinge*(.55*sin(t*go*.55+ph+back*4.));}
float bend=.012+.085*back*back;e.z+=sin(t*go+ph-back*${q.far ? "4.2" : "5.2"})*bend;vec3 m=normal;m.x+=cos(t*go+ph-back*5.2)*bend*5.*sign(normal.z+.0001);
if(s>.5&&s<1.5)e.z+=.012*sin(back*30.-t*9.+ph)*smoothstep(.10,.30,abs(e.y));
p=o+(x*e.x+y*e.y+r*e.z)*L;n=x*m.x+y*m.y+r*m.z;gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(p,1.);}`;
    const FISH_F = (q, k) => `precision mediump sampler2DArray;uniform sampler2DArray fish;` + WATER + `varying vec3 p,n;varying vec2 u;flat varying float f;void main(){vec4 x=texture(fish,vec3(u,${k}.));bool fin=f>.5;if(fin&&(x.a<.42||(f<1.5&&u.x<.175&&u.y>.775)))discard;vec3 g=normalize(n),v=normalize(cameraPosition-p);if(!gl_FrontFacing)g=-g;vec3 c=x.rgb*x.rgb,S=vec3(.166,.920,-.368);float h=clamp((p.y-${F(y0)})/${F(y1 - y0)},0.,1.),dn=dance(p),thin=fin?clamp((.95-x.a)*3.,0.,1.):0.;
vec3 N=g;if(!fin&&lvl<1.5){float a=dot(x.rgb,vec3(.33));N=normalize(g+vec3(dFdx(a),dFdy(a),0.)*-1.2);}
vec3 L=mix(vec3(.13,.24,.30),vec3(.50,.72,.78),g.y*.5+.5)*(.72+.4*h)+vec3(.30,.34,.34)*max(0.,-g.z);L+=vec3(1.5,1.75,1.6)*max(fin?.45:0.,dot(N,S))*(.40+dn*1.5)*(.45+.55*h);vec3 o=c*L;o+=c*thin*vec3(.55,.75,.75)*(.5+.5*h);
if(!fin){float s=pow(max(0.,dot(N,normalize(S+v))),26.),e=pow(1.-max(0.,dot(g,v)),3.);o+=(c*.6+vec3(.25,.33,.36))*s*(.8+dn)+mix(vec3(.10,.30,.40),c,.4)*e*.35*h;o*=.80+.20*smoothstep(-1.,.3,g.y);}
gl_FragColor=vec4(film(through(o,p)*1.15),1.);}`;

    const buf = (g, n, a, k, norm) => g.setAttribute(n, new T.BufferAttribute(a, k, norm)), ball = sea.geometry.boundingSphere, more = [];
    /** Where each fish of a kind swims: [when, how fast (minus: the other way round), how high, how far each way], [middle, how deep in, how far in and out, how quick]. */
    function school(q, g) {
        const A = new Float32Array(q.n * 4), B = new Float32Array(q.n * 4), H = y1 - y0; for (let i = 0; i < q.n; i++) {
            let a, b; if (q.home) { a = [i / q.n + 0.1, (i % 2 ? -1 : 1) * q.fast, (i - 1) * 5, 0]; b = [(i - 1) * 12, 0, 0, 4]; }
            else if (q.school) { const c = i % 6, r = Math.floor(i / 6); a = [-(c * 0.021 + r * 0.012 + rnd() * 0.02), q.id === "anthias" ? -q.fast : q.fast, y0 + H * q.up + 13 * Math.sin(i * 2.4) + 5 * rnd(), w - 66]; b = [0, 46 + 10 * r + 9 * Math.cos(i * 1.7), 15, 1]; }
            else if (q.far) { a = [0.15, q.fast, y0 + 70, w - 74]; b = [0, 50, 24, 1]; } else { a = [(Math.floor(i / 2) + 0.12 * (i % 2)) / q.n + rnd() * 0.05, (Math.floor(i / 2) % 2 ? -1 : 1) * q.fast * (0.9 + 0.2 * rnd()), y0 + (q.low ? 26 + 30 * rnd() : 44 + (H - 84) * rnd()), q.low ? 40 + 30 * rnd() : 70 + rnd() * 70]; b = [(rnd() - 0.5) * (q.low ? 220 : 90), 20 + rnd() * 34, 9 + rnd() * 8, 1]; }
            A.set(a, i * 4); B.set(b, i * 4); } g.setAttribute("a4", new T.InstancedBufferAttribute(A, 4)); g.setAttribute("b4", new T.InstancedBufferAttribute(B, 4));
    }
    const show = (x, ro = 0) => { x.renderOrder = ro; x.visible = shown; more.push(x); sea.parent.add(x); return x; };
    async function load(rest = async () => {}, low = false) {
        const get = (f) => picture("../art/harbor/" + f + "?v=1").catch(() => null), [a, b, c] = await Promise.all([get("lobbyreef.png"), get("lobbyreefskin.webp"), get("lobbyfish.webp")]); if (gone || !a || !b || !c || !sea.parent) return false; await rest();
        const cv = document.createElement("canvas"), read = (im, W, H, ...how) => { cv.width = W; cv.height = H; const g = cv.getContext("2d", { willReadFrequently: true }); g.clearRect(0, 0, W, H); g.drawImage(im, ...(how.length ? how : [0, 0])); return g.getImageData(0, 0, W, H).data; }, [reef, ...fish] = shapes(read(a, a.width, a.height)); await rest(); if (gone) return false;
        {   // the six surfaces: gray, and which way it slopes
            const S = low ? 256 : 512, L = 6, out = new Uint8Array(S * S * 4 * L); for (let l = 0; l < L; l++) { const q = read(b, S, S, 0, l * 512, 512, 512, 0, 0, S, S), o = l * S * S * 4, at = (x, y) => q[(((y + S) % S) * S + ((x + S) % S)) * 4]; for (let y = 0, i = o; y < S; y++) for (let x = 0; x < S; x++, i += 4) { out[i] = q[(y * S + x) * 4]; out[i + 1] = Math.max(0, Math.min(255, 128 + (at(x - 1, y) - at(x + 1, y)) * 1.3)); out[i + 2] = Math.max(0, Math.min(255, 128 + (at(x, y - 1) - at(x, y + 1)) * 1.3)); out[i + 3] = 255; } await rest(); if (gone) return false; }
            const t = keep(Object.assign(new M.DataArrayTexture(out, S, S, L), { format: T.RGBAFormat, type: M.UnsignedByteType, wrapS: M.RepeatWrapping, wrapT: M.RepeatWrapping, magFilter: T.LinearFilter, minFilter: M.LinearMipmapLinearFilter, generateMipmaps: true, anisotropy: low ? 1 : 4 })); t.needsUpdate = true; U.skin.value = t;
        }
        {
            const W = low ? 256 : 512, H = W / 2, n = KINDS.length, d = read(c, W, H * n, 0, 0, c.width, c.height, 0, 0, W, H * n), t = keep(Object.assign(new M.DataArrayTexture(new Uint8Array(d.buffer.slice(0)), W, H, n), { format: T.RGBAFormat, type: M.UnsignedByteType, magFilter: T.LinearFilter, minFilter: M.LinearMipmapLinearFilter, generateMipmaps: true, anisotropy: low ? 1 : 4 })); t.needsUpdate = true; U.fish.value = t; await rest(); if (gone) return false;
        }
        {
            const g = keep(new T.BufferGeometry()), { m, cols: k } = reef, P = new Float32Array(m * 3), N = new Int8Array(m * 4), C = new Uint8Array(m * 4), L = new Uint8Array(m * 4), E = new Float32Array(m * 3); for (let i = 0; i < m; i++) { P[i * 3] = (k[0][i] - 32768) / 64; P[i * 3 + 1] = (k[1][i] - 32768) / 64; P[i * 3 + 2] = (k[2][i] - 32768) / 64 + z; for (let j = 0; j < 3; j++) { N[i * 4 + j] = k[3 + j][i] - 128; C[i * 4 + j] = k[6 + j][i]; L[i * 4 + j] = k[9 + j][i]; } L[i * 4 + 3] = k[12][i]; E[i * 3] = k[13][i]; E[i * 3 + 1] = calm ? 0 : k[14][i] / 100; }
            buf(g, "position", P, 3); buf(g, "normal", N, 4, true); buf(g, "color", C, 4, true); buf(g, "l4", L, 4, true); buf(g, "k3", E, 3); g.setIndex(new T.BufferAttribute(m < 65535 ? new Uint16Array(reef.i) : reef.i, 1)); const x = new T.Mesh(g, mat(REEF_V, REEF_F, { side: T.DoubleSide })), part = onlySeen(T, { line: [1, 0], cells: 24 }); part.add(x); part.on(true); ends.push(() => part.end()); show(x); await rest();   // up close, only the stretch of it in front of you is drawn if (gone) return false;
        }
        fish.forEach((s, j) => { const q = KINDS[j], g = keep(new T.BufferGeometry()), { m, cols: k } = s, P = new Float32Array(m * 3), N = new Int8Array(m * 4), V = new Float32Array(m * 2), E = new Float32Array(m); for (let i = 0; i < m; i++) { for (let e = 0; e < 3; e++) { P[i * 3 + e] = (k[e][i] - 32768) / 1024; N[i * 4 + e] = k[3 + e][i] - 128; } V[i * 2] = k[6][i] / 65535; V[i * 2 + 1] = k[7][i] / 65535; E[i] = k[8][i]; } buf(g, "position", P, 3); buf(g, "normal", N, 4, true); buf(g, "uv", V, 2); buf(g, "s", E, 1); g.setIndex(new T.BufferAttribute(new Uint16Array(s.i), 1)); school(q, g); const x = new T.InstancedMesh(g, mat(FISH_V(q), FISH_F(q, j), { side: T.DoubleSide }), q.n); x.boundingSphere = ball; ends.push(() => x.dispose()); show(x); });
        {   // bubbles from two stones in the sand, and specks adrift
            const n = calm ? 0 : 90, g = keep(new T.BufferGeometry()), e = new Float32Array(n * 4); for (let i = 0; i < n; i++) e.set(i < 56 ? [[-66, 74][i % 2] + (rnd() - 0.5) * 6, rnd(), 30 + rnd() * 8, 0.5 + rnd() * 1.3] : [(rnd() - 0.5) * 2 * (w - 12), rnd(), 8 + rnd() * (deep - 20), -0.35 - rnd() * 0.3], i * 4); buf(g, "position", new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute("a4", new T.InstancedBufferAttribute(e, 4));
            if (n) { const x = new T.InstancedMesh(g, mat(`attribute vec4 a4;uniform float t;varying vec2 q;flat varying float k;void main(){q=position.xy;k=a4.w;vec3 p;float r;if(k>0.){float h=fract(a4.y+t*(.10+.05*fract(a4.y*9.)));p=vec3(a4.x+(1.+h*5.)*sin(t*2.1+a4.y*40.),${F(y0 + 14)}+h*${F(y1 - y0 - 12)},${F(z)}+a4.z+2.*cos(t*1.7+a4.y*30.));r=k*(.6+.6*h);}else{p=vec3(a4.x+9.*sin(t*.11+a4.y*20.),${F(y0 + 12)}+${F(y1 - y0 - 18)}*fract(a4.y-t*.004),${F(z)}+a4.z);r=-k;}vec4 v=viewMatrix*modelMatrix*vec4(p,1.);v.xy+=q*r;gl_Position=projectionMatrix*v;}`, `varying vec2 q;flat varying float k;void main(){float r=length(q);if(r>1.)discard;float a=k>0.?smoothstep(.55,.95,r)*smoothstep(1.,.93,r)*.65+smoothstep(.32,.10,length(q-vec2(-.35,.42)))*.9+.06:(1.-r)*.16;gl_FragColor=vec4(vec3(.75,.95,1.)*a,1.);}`, { transparent: true, depthWrite: false, blending: T.AdditiveBlending }), n); x.boundingSphere = ball; ends.push(() => x.dispose()); show(x, 4); }
        }
        return true;
    }
    let near = 0, shown = true; return {
        list, load, show(on) { if (shown === on) return; shown = on; for (const x of [...list, ...more]) x.visible = on; }, level(k) { U.lvl.value = k; },
        tick(t, P, dt = 0.03) { if (!calm) U.t.value = t; const k = clamp((330 - Math.hypot(P.x * 0.6, P.z - z)) / 150) * (Math.abs(P.x) < w + 40 ? 1 : 0); near += (k - near) * (1 - Math.exp(-dt * 1.2)); U.me.value.x += (Math.max(60 - w, Math.min(w - 60, P.x)) - U.me.value.x) * (1 - Math.exp(-dt * 1.6)); U.me.value.y = near; },
        end() { gone = true; ends.forEach((f) => f()); },
    };
}
const clamp = (v) => Math.min(1, Math.max(0, v));
