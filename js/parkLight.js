/* ==========================================
   Anchor Board — two sets of shadows in one light (Dec 24 2026, QUEUE 376). Behind the town stands Harbor Park (js/parkMap.js), and the sun is low behind the town: with one
   map of shadows every court would lie in the shade of the lobby or the Wardrobe. So the ground north of parkMap's LINE looks its shadows up in a map of its own, drawn when
   the park is ready (js/park3d.js). Until then it lies in the sun.
     SUNNY2                the same two questions as js/coastLight.js SUNNY (sunAt, skyOn), asked of the map for where the point is
     second(T, M) -> { own, use(set), end() }   the second map's uniforms: put own into the light (Object.assign(A, own)) before any material is made. use(): what bake() drew
========================================== */
import { SUNNY } from "./coastLight.js?v=7";
import { toHall } from "./townMap.js?v=15";
import { SIDE_X, LINE } from "./parkMap.js?v=12";
/** How wide the band is where the town's shade goes over into the park's sun. */
const FADE = 190, F = (v) => Number(v).toFixed(2), [HX, HZ] = toHall(0, 0);   // the hall's x is HX - z, its z is x + HZ
const one = (s, k) => s.replace(/\b(sunAt|skyOn)\b/g, "$1" + k), two = one(SUNNY.replace(/precision [^;]*;/, "").replace("uniform vec2 shS;", ""), "2").replace(/\b(shT|shM|shK|aoT|aoM)\b/g, "$12");
export const SUNNY2 = `${one(SUNNY, "1")}${two}
/* 1: the park's ground, 0: the town's. Beside the buildings, out on the beach, one goes over into the other. */
float parkIs(vec3 w){float x=w.z-${F(HZ)},z=${F(HX)}-w.x,l=x<${F(-SIDE_X)}?${F(LINE.west)}:${F(LINE.east)};return abs(x)<${F(SIDE_X)}?step(z,${F(LINE.mid)}):clamp(1.-(z-l)*${(1 / FADE).toFixed(5)},0.,1.);}
float sunAt(vec3 w,vec3 n){float k=parkIs(w);if(k>=1.)return sunAt2(w,n);if(k<=0.)return sunAt1(w,n);return mix(sunAt1(w,n),sunAt2(w,n),k);}
float skyOn(vec3 w){float k=parkIs(w);return k>=1.?skyOn2(w):k<=0.?skyOn1(w):mix(skyOn1(w),skyOn2(w),k);}
`;
export function second(T, M) {
    const none = new M.DepthTexture(1, 1); none.compareFunction = M.LessEqualCompare; none.needsUpdate = true; const white = new T.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); white.needsUpdate = true;
    const own = { shT2: { value: none }, shM2: { value: new T.Matrix4() }, shK2: { value: 0 }, aoT2: { value: white }, aoM2: { value: new T.Matrix4() } };
    return { own, use(q) { own.shT2.value = q.shT; own.shM2.value.copy(q.shM); own.aoT2.value = q.aoT; own.aoM2.value.copy(q.aoM); own.shK2.value = 1; }, end() { none.dispose(); white.dispose(); } };
}
