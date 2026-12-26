/* ==========================================
   AnchorBoard — regulation stadium surfaces.
   Pitch grain follows the mowing stripes. The island lawn varies in broad
   patches and worn paths. Lighting matches the park pitch shader.
========================================== */

const REG_U = 105 * 60 / 16;
const HALF_L = 8 * REG_U, HALF_W = 5 * REG_U;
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
    return new T.ShaderMaterial({
        uniforms: Object.assign({}, A),
        vertexShader: VERT,
        fragmentShader: airPrefix(airBits) + NOISE + `varying vec3 c,w,n;
void main(){
vec2 p=w.xz;
float grain=fbm(p*0.028)*0.16+hash21(p*0.42)*0.05;
float blade=0.5+0.5*sin(p.y*0.085+sin(p.x*0.016)*2.2);
float blades=mix(0.90,1.10,blade);
float circ=1.-smoothstep(430.,680.,length(p));
float mouth=(1.-smoothstep(0.,420.,min(abs(p.x-${HALF_L.toFixed(3)}),abs(p.x+${HALF_L.toFixed(3)}))))*(1.-smoothstep(240.,640.,abs(p.y)));
float wear=max(circ,mouth);
float touch=smoothstep(${(HALF_W - 180).toFixed(3)},${(HALF_W + 40).toFixed(3)},abs(p.y))*step(abs(p.x),${(HALF_L + 280).toFixed(3)});
vec3 surf=c*(0.94+grain)*blades;
surf*=1.-wear*${night ? "0.08" : "0.12"};
surf=mix(surf,surf*vec3(0.90,0.84,0.68),wear*0.22);
surf*=1.-touch*0.08;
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
float broad=fbm(p*0.00042);
float fine=vnoise(p*0.012)*0.10;
float pathA=exp(-pow((p.y-620.*sin(p.x*0.00055)-180.*sin(p.x*0.0017+0.6))/280.,2.));
float pathB=exp(-pow((p.x+0.22*p.y-4100.*sin(p.y*0.00042+1.1))/320.,2.));
float path=clamp(pathA*0.9+pathB*0.75,0.,1.)*smoothstep(700.,1800.,length(p));
vec3 surf=c*(0.58+0.72*broad+fine);
surf=mix(surf,surf*vec3(1.22,1.02,0.68),path*${night ? "0.36" : "0.55"});
surf=mix(surf,surf*vec3(0.78,0.90,0.64),smoothstep(0.55,0.88,broad)*0.45);
${LIGHT}
}`,
    });
}
