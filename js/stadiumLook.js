/* ==========================================
   AnchorBoard — regulation stadium surfaces.
   The pitch is lit like a broadcast: muted turf, mowing direction, blade grain,
   worn goalmouths, and a soft sheen. The island lawn keeps broad patches, worn
   paths, and a darker ring where the bowl meets the grass.
========================================== */

const REG_U = 105 * 60 / 16;
const HALF_L = 8 * REG_U, HALF_W = 5 * REG_U;
const STRIPE = (2 * HALF_L) / 18;
const VERT = "attribute vec3 color;varying vec3 c,w,n;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;n=mat3(modelMatrix)*normal;c=color;gl_Position=projectionMatrix*viewMatrix*p;}";
const LIGHT = `vec3 g=normalize(n);float sh=1.;if(shK>.5){vec3 q=(shM*vec4(w+g*14.+sunD*6.,1.)).xyz*.5+.5;if(min(min(q.x,q.y),min(1.-q.x,1.-q.y))>=.002&&q.z<=1.)sh=texture(shT,q);}
float nl=max(0.,dot(g,sunD));vec3 up=mix(lowC,skyC,.5);gl_FragColor=done(surf*(sunC*nl*sh+(up+lampsAt(w,g))*skyOn(w)),w);`;
const NOISE = `float hash21(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vnoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float a=hash21(i),b=hash21(i+vec2(1.,0.)),c=hash21(i+vec2(0.,1.)),d=hash21(i+vec2(1.,1.));return mix(mix(a,b,f.x),mix(c,d,f.x),f.y);}
float fbm(vec2 p){return vnoise(p)*0.55+vnoise(p*2.07)*0.28+vnoise(p*4.13)*0.17;}
`;

function airPrefix(airBits) {
    if (!airBits) return "";
    if (typeof airBits === "string") return airBits;
    if (Array.isArray(airBits)) return airBits.join("");
    return String(airBits.AIR || "") + String(airBits.SUNNY || airBits.SUN || "") + String(airBits.LAMP || "");
}

export function pitchShader(T, A, airBits, night) {
    const floods = night ? `
float flood=0.;
flood+=exp(-dot((p-vec2(-4350.,-3049.))/vec2(2100.,1700.),(p-vec2(-4350.,-3049.))/vec2(2100.,1700.)));
flood+=exp(-dot((p-vec2(4350.,-3049.))/vec2(2100.,1700.),(p-vec2(4350.,-3049.))/vec2(2100.,1700.)));
flood+=exp(-dot((p-vec2(-4350.,2929.))/vec2(2100.,1700.),(p-vec2(-4350.,2929.))/vec2(2100.,1700.)));
flood+=exp(-dot((p-vec2(4350.,2929.))/vec2(2100.,1700.),(p-vec2(4350.,2929.))/vec2(2100.,1700.)));
surf*=1.05+min(flood,1.6)*0.95;
surf+=vec3(0.20,0.22,0.12)*min(flood,1.5);
` : "";
    return new T.ShaderMaterial({
        uniforms: Object.assign({}, A),
        vertexShader: VERT,
        fragmentShader: airPrefix(airBits) + NOISE + `varying vec3 c,w,n;
void main(){
vec2 p=w.xz;
float band=floor((p.x+${HALF_L.toFixed(3)})/${STRIPE.toFixed(3)});
float dir=mod(band,2.)*2.-1.;
float lean=sin(p.y*0.046+dir*p.x*0.004);
float blade=0.5+0.5*sin(p.y*0.19*dir+lean*2.4);
float grain=fbm(vec2(p.x*0.011,p.y*0.034));
float grit=hash21(floor(p*0.55));
float circ=1.-smoothstep(380.,760.,length(p));
float mouth=(1.-smoothstep(0.,520.,min(abs(p.x-${HALF_L.toFixed(3)}),abs(p.x+${HALF_L.toFixed(3)}))))*(1.-smoothstep(180.,720.,abs(p.y)));
float wear=max(circ*0.85,mouth);
float touch=smoothstep(${(HALF_W - 90).toFixed(3)},${(HALF_W + 70).toFixed(3)},abs(p.y))*step(abs(p.x),${(HALF_L + 360).toFixed(3)});
vec3 view=normalize(cameraPosition-w);
float graze=pow(1.-max(0.,view.y),1.6);
vec3 surf=c;
float luma=dot(surf,vec3(0.28,0.52,0.20));
surf=mix(vec3(luma),surf,0.72);
surf*=0.86+grain*0.24+grit*0.04;
surf*=mix(0.88,1.14,blade);
surf*=1.-wear*${night ? "0.10" : "0.16"};
surf=mix(surf,surf*vec3(0.86,0.80,0.62),wear*0.28);
surf*=1.-touch*0.10;
surf+=vec3(0.045,0.055,0.03)*graze*(0.35+0.65*blade);
${floods}
${LIGHT}
}`,
    });
}

export function lawnShader(T, A, airBits, night) {
    return new T.ShaderMaterial({
        uniforms: Object.assign({}, A),
        vertexShader: VERT,
        fragmentShader: airPrefix(airBits) + NOISE + `varying vec3 c,w,n;
void main(){
vec2 p=w.xz;
float broad=fbm(p*0.00038);
float mid=fbm(p*0.0016);
float fine=vnoise(p*0.018)*0.08;
float mow=0.5+0.5*sin(p.x*0.0042+sin(p.y*0.0011)*1.6);
float pathA=exp(-pow((p.y-620.*sin(p.x*0.00055)-180.*sin(p.x*0.0017+0.6))/240.,2.));
float pathB=exp(-pow((p.x+0.22*p.y-4100.*sin(p.y*0.00042+1.1))/280.,2.));
float path=clamp(pathA*0.95+pathB*0.8,0.,1.)*smoothstep(900.,1900.,length(p));
float bowl=1.-smoothstep(3400.,4700.,max(abs(p.x)*0.78,abs(p.y)));
vec3 surf=c*(0.48+0.62*broad+0.22*mid+fine);
surf*=mix(0.90,1.10,mow);
surf=mix(surf,surf*vec3(1.28,1.08,0.72),path*${night ? "0.5" : "0.78"});
surf=mix(surf,surf*vec3(0.72,0.84,0.62),smoothstep(0.58,0.9,broad)*0.5);
surf*=1.-bowl*0.16;
${night ? "surf*=1.55;" : ""}
${LIGHT}
}`,
    });
}
