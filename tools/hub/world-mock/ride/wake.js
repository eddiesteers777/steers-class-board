/* Mock-up only (Dec 24 2026). The ferry's wake: a strip of water-hugging foam behind it along the way it came (the two arms of a V at about 19 degrees,
   the churned trail from the propeller down the middle, both fading with distance), and a ring of foam where the hull meets the water, brighter at the bow.
   Every corner sits on the sea's own swell (seaWater.js lift), so it rides the waves and never cuts into them. Two draws. */
const VS = "attribute vec2 sl;varying vec2 v;varying vec3 w;void main(){v=sl;vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}";
const NOISE = "float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}float fb(vec2 p){return n(p)*.5+n(p*2.13+3.1)*.3+n(p*4.7+7.7)*.2;}";
const COLOR = "uniform vec3 fc;uniform float k,fade;";
const FS = COLOR + "varying vec2 v;varying vec3 w;" + NOISE + "void main(){float s=v.x,l=abs(v.y),a=46.+.34*s,wd=5.+.028*s,arm=exp(-pow((l-a)/wd,2.))*(1.1*exp(-s/650.)+.04),mid=exp(-pow(l/(24.+.05*s),2.))*(.9*exp(-s/420.)+.55*exp(-s/1900.)),fe=smoothstep(a,a*.4,l)*(.5+.5*sin(s*.11-l*.05))*.22*exp(-s/700.);float b=fb(w.xz*.045),c=fb(w.xz*.11+5.);float m=arm*smoothstep(.36,.8,b*.45+c*.75)*.85+mid*smoothstep(.3,.8,b*.55+c*.65)*(.55+.45*smoothstep(40.,260.,s))+fe*smoothstep(.45,.8,c);m*=smoothstep(0.,26.,s)*k*(1.-smoothstep(fade*.55,fade,length(w-cameraPosition)));float al=clamp(m*1.5,0.,.92);gl_FragColor=vec4(fc*(.88+.12*c),al);\n#include <colorspace_fragment>\n}";
const RS = COLOR + "uniform float bow;varying vec2 v;varying vec3 w;" + NOISE + "void main(){float t=v.x,o=v.y,f=fb(w.xz*.09)*.6+fb(w.xz*.21+2.)*.4,b=mix(.35,1.,smoothstep(.55,1.,t))*bow+.25;float m=exp(-o*o*4.)*smoothstep(.5,.78,f+.15*b)*b*.8;gl_FragColor=vec4(fc*(.9+.1*f),clamp(m,0.,.9));\n#include <colorspace_fragment>\n}";

export function makeWake(T, sea, fer) {
    const mat = (fs) => new T.ShaderMaterial({ uniforms: { fc: { value: new T.Color(0.78, 0.8, 0.8) }, k: { value: 1 }, fade: { value: 9000 }, bow: { value: 1 } }, vertexShader: VS, fragmentShader: fs, transparent: true, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
    const NA = 200, NX = 14, g = new T.BufferGeometry(), pos = new Float32Array((NA + 1) * (NX + 1) * 3), sl = new Float32Array((NA + 1) * (NX + 1) * 2), idx = [];
    for (let i = 0; i < NA; i++) for (let j = 0; j < NX; j++) { const a = i * (NX + 1) + j, b = a + 1, c = a + NX + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
    g.setAttribute("position", new T.BufferAttribute(pos, 3)); g.setAttribute("sl", new T.BufferAttribute(sl, 2)); g.setIndex(idx);
    const strip = new T.Mesh(g, mat(FS)); strip.frustumCulled = false; strip.renderOrder = -4;
    // the ring round the hull, in the ferry's own frame (it is a child of the boat)
    const NR = 96, rg = new T.BufferGeometry(), rp = [], rs = [], ri = [];
    for (let i = 0; i <= NR; i++) { const u = i / NR, side = u < 0.5 ? 1 : -1, t = u < 0.5 ? u * 2 : 2 - u * 2, wl = Math.max(1.5, fer.half(t) * 0.97), z = fer.Z(t), dz = fer.Z(Math.min(1, t + 0.01)) - fer.Z(Math.max(0, t - 0.01)), dx = (fer.half(Math.min(1, t + 0.01)) - fer.half(Math.max(0, t - 0.01))) * 0.97, l = Math.hypot(dx, dz), nx = side * dz / l, nz = -dx / l * 1; for (const o of [0, 1]) { const r = -2 + o * (22 + 16 * Math.pow(t, 3)); rp.push(side * wl + nx * r, 1.4, z + nz * r * (t > 0.95 ? 1 : 1) + (t === 0 ? -r : 0)); rs.push(t, o); } }
    for (let i = 0; i < NR; i++) { const a = i * 2; ri.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    rg.setAttribute("position", new T.Float32BufferAttribute(rp, 3)); rg.setAttribute("sl", new T.Float32BufferAttribute(rs, 2)); rg.setIndex(ri);
    const ring = new T.Mesh(rg, new T.ShaderMaterial({ uniforms: { fc: { value: new T.Color(0.8, 0.82, 0.82) }, k: { value: 1 }, fade: { value: 9000 }, bow: { value: 1 } }, vertexShader: VS, fragmentShader: RS, transparent: true, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 })); ring.frustumCulled = false; ring.renderOrder = -3;
    return {
        strip, ring,
        /** back(s) -> [x, z] on the way behind the stern, s from 0 (the stern) to len. len: how long the wake is. k: how strong (0 tied up, 1 under way). */
        set(back, len, k = 1, bow = 1) {
            strip.material.uniforms.k.value = k; strip.visible = k > 0.01; ring.material.uniforms.bow.value = bow;
            for (let i = 0; i <= NA; i++) { const s = (len * i) / NA, p = back(s), q = back(Math.min(len, s + 4)), r = back(Math.max(0, s - 4)), tx = q[0] - r[0], tz = q[1] - r[1], tl = Math.hypot(tx, tz) || 1, nx = -tz / tl, nz = tx / tl, half = 46 + 0.34 * s + 30 + 0.04 * s;
                for (let j = 0; j <= NX; j++) { const l = (j / NX * 2 - 1) * half, x = p[0] + nx * l, z = p[1] + nz * l, a = (i * (NX + 1) + j); pos[a * 3] = x; pos[a * 3 + 1] = sea.lift(x, z) + 1.2; pos[a * 3 + 2] = z; sl[a * 2] = s; sl[a * 2 + 1] = l; } }
            g.attributes.position.needsUpdate = true; g.attributes.sl.needsUpdate = true;
        },
        fade(f) { strip.material.uniforms.fade.value = f; ring.material.uniforms.fade.value = f; },
        end() { g.dispose(); rg.dispose(); strip.material.dispose(); ring.material.dispose(); },
    };
}
