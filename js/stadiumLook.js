/* ==========================================
   AnchorBoard — regulation stadium surfaces.
   The pitch is lit like a broadcast: muted turf, mowing direction, blade grain,
   worn goalmouths, and a soft sheen. The island lawn stays green, with narrow
   worn strips toward the pier and a slight shade where the bowl meets the grass.
========================================== */

const REG_U = 105 * 60 / 16;
const HALF_L = 8 * REG_U, HALF_W = 5 * REG_U;
const STRIPE = (2 * HALF_L) / 18;
const RUN = 5.5 * 60;
const KEEP_Z = 8 * REG_U - 5 * 60;
const FOOT = HALF_W + RUN + 36;
const VERT = "attribute vec3 color;varying vec3 c,w,n;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;n=mat3(modelMatrix)*normal;c=color;gl_Position=projectionMatrix*viewMatrix*p;}";
const LIGHT = `vec3 g=normalize(n);float sh=1.;if(shK>.5){vec3 q=(shM*vec4(w+g*14.+sunD*6.,1.)).xyz*.5+.5;if(min(min(q.x,q.y),min(1.-q.x,1.-q.y))>=.002&&q.z<=1.)sh=texture(shT,q);}\nfloat nl=max(0.,dot(g,sunD));vec3 up=mix(lowC,skyC,.5);gl_FragColor=done(surf*(sunC*nl*sh+(up+lampsAt(w,g))*skyOn(w)),w);`;
const NOISE = `float hash21(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}\nfloat vnoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float a=hash21(i),b=hash21(i+vec2(1.,0.)),c=hash21(i+vec2(0.,1.)),d=hash21(i+vec2(1.,1.));return mix(mix(a,b,f.x),mix(c,d,f.x),f.y);}\nfloat fbm(vec2 p){return vnoise(p)*0.55+vnoise(p*2.07)*0.28+vnoise(p*4.13)*0.17;}\n`;

function airPrefix(airBits) {
    if (!airBits) return "";
    if (typeof airBits === "string") return airBits;
    if (Array.isArray(airBits)) return airBits.join("");
    return String(airBits.AIR || "") + String(airBits.SUNNY || airBits.SUN || "") + String(airBits.LAMP || "");
}

export function pitchShader(T, A, airBits, night) {
    const floods = night ? `
float lamps=0.,pools=0.;
for(int i=0;i<4;i++){
vec3 d=lampP[i]-w;float r=max(dot(d,d),1.);
lamps+=lampK[i]*(max(0.,d.y)*inversesqrt(r)*0.8+0.2)/(1.+r*0.00016);
vec2 q=p-lampP[i].xz;pools+=exp(-dot(q,q)/16000000.);
}
lamps*=1.5;
float even=clamp(1.70/max(lamps,0.32),0.58,2.40);
surf*=even;
surf*=1.08+0.18*min(pools,1.55);
surf=mix(surf,surf*vec3(0.86,1.12,0.82),0.50);
` : "";
    return new T.ShaderMaterial({
        uniforms: Object.assign({}, A),
        vertexShader: VERT,
        fragmentShader: airPrefix(airBits) + NOISE + `varying vec3 c,w,n;
void main(){
vec2 p=w.xz;
vec3 view=normalize(cameraPosition-w);
float viewH=clamp(view.y,0.,1.);
float graze=pow(1.-viewH,1.55);
float nearBlade=1.-smoothstep(0.22,0.88,viewH);
float axisK=step(0.,-sunD.x);
if(abs(p.y)>${FOOT.toFixed(3)})axisK=1.;
if(abs(p.x)>${FOOT.toFixed(3)})axisK=0.;
float along=mix(p.x,p.y-${KEEP_Z.toFixed(3)},axisK);
float across=mix(p.y,-p.x,axisK);
float sx=(along+${HALF_L.toFixed(3)})/${STRIPE.toFixed(3)};
float wob=(fbm(vec2(along,across)*0.00092)-0.5)*0.055;
float stripe=0.5-0.5*cos((sx+wob-0.5)*3.14159265);
stripe=smoothstep(0.18,0.82,stripe);
vec2 vx=view.xz;float vl=max(length(vx),0.0001);vx/=vl;
vec2 sd=vec2(-vx.y,vx.x);
vec2 fw=fwidth(p);
float pixSide=max(abs(fw.x*sd.x)+abs(fw.y*sd.y),0.45);
float pixView=max(abs(fw.x*vx.x)+abs(fw.y*vx.y),0.45);
float stretch=clamp(pixView/pixSide,1.0,3.2);
vec2 bladeP=vec2(dot(p,sd),dot(p,vx)*stretch);
float bladeF=clamp(0.88/pixSide,0.030,0.13);
float fadeHi=1.-smoothstep(2.8,7.6,pixView);
float blade=fbm(bladeP*bladeF);
float blade2=fbm(vec2(bladeP.x*0.80-bladeP.y*0.60,bladeP.x*0.60+bladeP.y*0.80)*bladeF*1.37+3.7);
float grit=mix(0.5,vnoise(bladeP*bladeF*1.72+8.1),fadeHi);
float tuft=vnoise(vec2(bladeP.x*1.63+bladeP.y*0.47,bladeP.y*1.57-bladeP.x*0.39)*bladeF*1.05+1.8);
float clump=fbm(p*0.0024);
float bladeAmt=mix(0.78,1.0,nearBlade);
float grain=(clump-0.5)*0.16+(blade-0.5)*0.16*bladeAmt+(blade2-0.5)*0.10*bladeAmt+(grit-0.5)*0.07*bladeAmt+(tuft-0.5)*0.07*bladeAmt;
float onPitch=(1.-smoothstep(${(HALF_L - 6).toFixed(3)},${(HALF_L + 22).toFixed(3)},abs(along)))*(1.-smoothstep(${(HALF_W - 6).toFixed(3)},${(HALF_W + 22).toFixed(3)},abs(across)));
float circ=1.-smoothstep(220.,640.,length(vec2(along,across)));
float gx=min(abs(along-${HALF_L.toFixed(3)}),abs(along+${HALF_L.toFixed(3)}));
float six=(1.-smoothstep(70.,390.,gx))*(1.-smoothstep(430.,640.,abs(across)));
float spot=exp(-pow((gx-660.)/170.,2.))*exp(-pow(across/210.,2.));
float mouth=max(six,spot*0.42);
float wearN=0.46+0.54*fbm(vec2(along,across)*0.0064+2.7);
float wear=max(circ*0.78,mouth)*wearN*onPitch;
float touch=1.-onPitch;
vec3 darkG=mix(c,vec3(0.036,0.098,0.040),0.58);
vec3 liteG=mix(c,vec3(0.054,0.132,0.050),0.58);
vec3 runG=mix(c,vec3(0.024,0.074,0.028),0.55);
vec3 dirt=vec3(0.102,0.076,0.038);
vec3 surf=mix(darkG,liteG,stripe);
surf=mix(runG,surf,onPitch);
float luma=dot(surf,vec3(0.30,0.50,0.20));
surf=mix(vec3(luma),surf,0.72);
surf*=0.93+clump*0.05+grain;
surf*=mix(0.93,1.08,stripe);
surf=mix(surf,mix(surf*vec3(0.74,0.68,0.50),dirt,0.48),wear*${night ? "0.62" : "0.74"});
surf*=1.-wear*0.07;
surf*=1.-touch*0.20;
surf+=vec3(0.018,0.024,0.013)*graze*(0.48+0.52*clump)*(0.40+0.60*nearBlade);
${floods}
${LIGHT}
}`,
    });
}

export function lawnShader(T, A, airBits, night) {
    const hold = night ? `
float lamps=0.;
for(int i=0;i<4;i++){
vec3 d=lampP[i]-w;float r=max(dot(d,d),1.);
lamps+=lampK[i]*(max(0.,d.y)*inversesqrt(r)*0.8+0.2)/(1.+r*0.00016);
}
lamps*=1.5;
float floodHold=smoothstep(0.48,1.45,lamps);
float hot=smoothstep(1.90,2.60,lamps);
float floorK=mix(0.48,0.16,hot);
float openK=2.08;
surf*=mix(openK,floorK,floodHold);
surf=mix(surf,surf*vec3(0.52,1.34,0.48),0.70);
float standEast=smoothstep(3600.,4300.,p.x)*(1.-smoothstep(5600.,6300.,p.x));
surf*=1.+standEast*0.38*(1.-floodHold);
surf=max(surf,vec3(0.030,0.086,0.028));
` : "";
    return new T.ShaderMaterial({
        uniforms: Object.assign({}, A),
        vertexShader: VERT,
        fragmentShader: airPrefix(airBits) + NOISE + `varying vec3 c,w,n;
void main(){
vec2 p=w.xz;
vec3 view=normalize(cameraPosition-w);
float viewH=clamp(view.y,0.,1.);
float near=1.-smoothstep(0.42,0.92,viewH);
float broad=fbm(p*0.00034);
float mid=fbm(p*0.00088+5.1);
float fine=fbm(p*0.0026);
float warp=(fbm(p*0.00030)-0.5)*1.15;
float mow=0.5+0.5*sin(p.x*0.00155+warp);
float mow2=0.5+0.5*sin(p.y*0.00118-warp*0.45);
float pier=3288.75;
float pathA=exp(-pow((p.y-pier-22.*sin(p.x*0.00062))/150.,2.))*smoothstep(3680.,4040.,p.x)*(1.-smoothstep(5980.,6380.,p.x));
float pathB=exp(-pow((p.x-4040.-36.*sin(p.y*0.0007))/128.,2.))*smoothstep(2460.,2680.,p.y)*(1.-smoothstep(3180.,3360.,p.y));
float path=clamp(pathA+pathB*0.82,0.,1.);
float bowl=max(abs(p.x)/3920.,abs(p.y)/2680.);
float ring=smoothstep(1.00,1.07,bowl)*(1.-smoothstep(1.12,1.24,bowl));
float isle=length(p/vec2(6120.,4980.));
float rim=smoothstep(0.88,1.08,isle);
float grain=mix(fine,vnoise(p*0.008),0.16*near);
vec3 deep=c*vec3(0.34,0.54,0.30);
vec3 lush=c*vec3(1.44,1.56,1.12);
vec3 worn=mix(c*vec3(0.98,1.18,0.90),vec3(0.172,0.120,0.052),0.80);
float tone=smoothstep(0.18,0.82,broad);
vec3 surf=mix(deep,lush,tone);
surf=mix(surf,mix(deep,lush,smoothstep(0.22,0.78,mid)),0.38);
surf*=0.88+0.12*fine+0.04*grain;
surf*=mix(0.82,1.18,mow)*mix(0.93,1.07,mow2);
surf=mix(surf,worn,smoothstep(0.10,0.56,path)*${night ? "0.74" : "0.90"});
surf*=1.-ring*0.09;
surf=mix(surf,surf*vec3(0.72,0.84,0.66),rim*${night ? "0.28" : "0.40"});
surf*=1.-rim*${night ? "0.10" : "0.16"};
${hold}
${LIGHT}
}`,
    });
}
