/* ==========================================
   Anchor Board — two sets of shadows in one light (Dec 24 2026, QUEUE 376). Behind the town stands Harbor Park (js/parkMap.js), and the sun is low behind the town: with one
   map of shadows every court would lie in the shade of the lobby or the Wardrobe. So the ground north of parkMap's LINE looks its shadows up in a map of its own, drawn when
   the park is ready (js/park3d.js). Until then it lies in the sun.
     SUNNY2                the same two questions as js/coastLight.js SUNNY (sunAt, skyOn), asked of the map for where the point is
     second(T, M) -> { own, use(set), end() }   the second map's uniforms: put own into the light (Object.assign(A, own)) before any material is made. use(): what bake() drew
========================================== */
import { SUNNY } from "./coastLight.js?v=7";
import { toHall } from "./townMap.js?v=17";
import { SIDE_X, LINE, ARENA, EAST_X } from "./parkMap.js?v=14";
/** How wide the band is where the town's shade goes over into the park's sun. */
const FADE = 190, F = (v) => Number(v).toFixed(2), [HX, HZ] = toHall(0, 0);   // the hall's x is HX - z, its z is x + HZ
const one = (s, k) => s.replace(/\b(sunAt|skyOn)\b/g, "$1" + k), two = one(SUNNY.replace(/precision [^;]*;/, "").replace("uniform vec2 shS;", ""), "2").replace(/\b(shT|shM|shK|aoT|aoM)\b/g, "$12");
export const SUNNY2 = `${one(SUNNY, "1")}${two}
/* 1: the park's ground, 0: the town's. Beside the buildings, out on the beach, one goes over into the other. */
float parkIs(vec3 w){float x=w.z-${F(HZ)};if(x>${F(EAST_X)})return 2.;float z=${F(HX)}-w.x,l=x<${F(-SIDE_X)}?${F(LINE.west)}:${F(LINE.east)};return abs(x)<${F(SIDE_X)}?step(z,${F(LINE.mid)}):clamp(1.-(z-l)*${(1 / FADE).toFixed(5)},0.,1.);}
/* The arena (js/parkMap.js ARENA) stands east of both maps of shadows, on its own island. It is one round building, so its shade is worked out here instead of looked up: does the way to the sun go through a tall round block a little smaller than its walls? */
float arenaSun(vec3 w){vec2 R=vec2(${F(ARENA.rz * 0.95)},${F(ARENA.rx * 0.95)}),p=vec2(w.z-${F(HZ + ARENA.x)},${F(HX - ARENA.z)}-w.x)/R,d=vec2(sunD.z,-sunD.x)/R;float a=dot(d,d),b=dot(p,d),c=dot(p,p)-1.,q=b*b-a*c;if(c<0.||q<=0.||b>=0.)return 1.;float t=(-b-sqrt(q))/a,h=w.y+t*sunD.y,s=min(1.,q/(a*.16));return 1.-s*smoothstep(${F(ARENA.high + 60)},${F(ARENA.high - 30)},h);}
float arenaSky(vec3 w){vec2 R=vec2(${F(ARENA.rz)},${F(ARENA.rx)}),p=vec2(w.z-${F(HZ + ARENA.x)},${F(HX - ARENA.z)}-w.x)/R;return mix(.5,1.,smoothstep(.97,1.2,length(p)));}
float sunAt(vec3 w,vec3 n){float k=parkIs(w);if(k>1.5)return arenaSun(w);if(k>=1.)return sunAt2(w,n);if(k<=0.)return sunAt1(w,n);return mix(sunAt1(w,n),sunAt2(w,n),k);}
float skyOn(vec3 w){float k=parkIs(w);if(k>1.5)return arenaSky(w);if(k<=0.)return skyOn1(w);float b=max(skyOn2(w),.85*smoothstep(-3.,-14.,w.y));return k>=1.?b:mix(skyOn1(w),b,k);}   /* down the beach the map of openness, made for flat ground, would take the slope itself for something overhead: dark patches, seen from the bridge */
`;
export function second(T, M) {
    const none = new M.DepthTexture(1, 1); none.compareFunction = M.LessEqualCompare; none.needsUpdate = true; const white = new T.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); white.needsUpdate = true;
    const own = { shT2: { value: none }, shM2: { value: new T.Matrix4() }, shK2: { value: 0 }, aoT2: { value: white }, aoM2: { value: new T.Matrix4() } };
    return { own, use(q) { own.shT2.value = q.shT; own.shM2.value.copy(q.shM); own.aoT2.value = q.aoT; own.aoM2.value.copy(q.aoM); own.shK2.value = 1; }, end() { none.dispose(); white.dispose(); } };
}
