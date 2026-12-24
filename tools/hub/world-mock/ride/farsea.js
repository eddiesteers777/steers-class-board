/* Mock-up only (Dec 24 2026). The sea past the edge of seaWater.js's sheet (it reaches about 9,400 round the eye): a flat ring out to the horizon with the same sky
   mirrored in it and the same haze over it, so a picture from high up shows a horizon, not the sheet's round edge. Never needed at the height a student walks. */
import { AIR } from "/js/coastLight.js?v=2";
export function farSea(T, A, y, base = [0.02, 0.17, 0.24]) {
    const g = new T.BufferGeometry(), R = [8600, 11000, 15000, 22000, 40000, 90000], N = 128, P = [], I = []; R.forEach((r) => { for (let i = 0; i < N; i++) { const a = (i / N) * Math.PI * 2; P.push(Math.cos(a) * r, 0, Math.sin(a) * r); } }); for (let j = 0; j < R.length - 1; j++) for (let i = 0; i < N; i++) { const a = j * N + i, b = j * N + ((i + 1) % N), c = a + N, d = b + N; I.push(a, c, b, b, c, d); } g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setIndex(I);
    const m = new T.ShaderMaterial({ uniforms: Object.assign({ base: { value: new T.Color(...base) } }, A), vertexShader: "varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}",
        side: T.DoubleSide, fragmentShader: AIR + "uniform vec3 base;varying vec3 w;void main(){vec3 d=normalize(w-cameraPosition),r=reflect(d,vec3(0.,1.,0.));float F=.02+.98*pow(1.-max(-d.y,0.),5.);vec3 c=mix(base*(.6+.6*max(sunD.y,0.))*sunC*.35+base*.6,skyAt(r,3.)*.7,F*.8)*dim;gl_FragColor=done(c,w);}" });
    const x = new T.Mesh(g, m); x.position.y = y - 2; x.frustumCulled = false; x.renderOrder = -6; x.onBeforeRender = (r, s, cam) => { x.position.x = cam.position.x; x.position.z = cam.position.z; x.updateMatrixWorld(); };
    return { x, m, end() { g.dispose(); m.dispose(); } };
}
