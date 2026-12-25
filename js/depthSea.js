/* ==========================================
   Anchor Board — Depth Finder, the sea: the water, the camera, the submarine and the way down. Dec 22 2026 (Eddie asked
   for the whole screen to be the ocean). One world, true to scale, from the surface to the floor of the Challenger Deep:
   1,200 ft fill a screen, so 5,000 ft is a real fall past more than four screens of sea.

   Two canvases. The lower one is the water: one small WebGL program at reduced size (sky, surface, shafts of light, far
   snow, the headlight's beam, the trench walls, the floor), or a plain 2D painting of the same things where WebGL is
   missing. The upper one is everything with an edge: places, animals, bubbles, snow, the record line, the sub.
   js/depthLife.js draws the animals and places; this file decides where they are, how they move and how much light is on them.

   Made for a weak Chromebook: art is painted once into sprites, the frame loop makes no garbage, standing still runs at
   30 frames a second and a dive at full rate, and quality steps down by itself when frames come late. Nothing runs while
   the tab is hidden. With reduced motion nothing falls or streaks: a dive fades to the new depth.
========================================== */
import { ZONES } from "./depthCore.js?v=3";

export const FLOOR = 35876, SPAN = 1200;   // the bottom, and the feet in one screen height
const TAU = Math.PI * 2, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), ss = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); }, lerp = (a, b, k) => a + (b - a) * k;
/* A steady "random" number for a word or a number, so a whale is on the same side of the path every time. */
const hash = (s) => { let h = 2166136261; s = String(s); for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h ^= h >>> 13; h = Math.imul(h, 1540483477); return ((h ^ (h >>> 15)) >>> 0) / 4294967296; };

/* ---------- the color of the water, by depth. Both painters read this one list. ---------- */
const RAMP = [[0, 58, 190, 200], [110, 26, 164, 198], [330, 12, 127, 182], [660, 8, 97, 158], [1150, 6, 66, 122], [1900, 4, 41, 86], [2600, 3, 27, 62], [3300, 3, 18, 46], [4200, 1, 14, 38], [5600, 4, 10, 37], [7600, 5, 10, 33], [9400, 5, 12, 29], [11200, 9, 15, 27], [13300, 6, 11, 22], [14700, 2, 6, 18], [16300, 7, 7, 15], [17700, 4, 9, 19], [19600, 9, 16, 26], [20600, 3, 11, 24], [24000, 2, 12, 21], [28500, 3, 11, 14], [32500, 6, 9, 11], [34600, 11, 11, 13], [35900, 17, 15, 15]];
const tone = (ft, i) => { let k = 1; while (k < RAMP.length - 1 && ft > RAMP[k][0]) k++; const a = RAMP[k - 1], b = RAMP[k]; return lerp(a[i], b[i], clamp((ft - a[0]) / (b[0] - a[0]), 0, 1)); };
const darkAt = (ft) => ss(560, 3100, ft);
/* What the dark is like, place by place, so every few thousand feet feel like somewhere else. All of it is faint, and most of it is real:
   the bright layer of living light under the last daylight (3,300 to 9,000 ft), then the long snowfall of dead plankton (9,400 to 13,300),
   the clear, empty abyss, the smoke of the vents (16,300), the plain (19,000), and in the trench the dust that hangs over the bottom.
   ft | the water's own shimmer, rgb | glowing plankton, rgb | snow: how much, how big, how fast it sinks | the rock's tint, rgb | how many living sparks */
const PLACE = [[0, 4, 16, 30, 0, 0, 0, 1, 1, 5, 1, 1, 1, 1], [2500, 4, 16, 34, 0, 6, 10, 0.9, 1, 5, 1, 1, 1, 1], [3900, 3, 22, 40, 0, 74, 66, 0.8, 0.9, 4, 1, 1, 1, 1.25], [5600, 6, 16, 42, 4, 60, 90, 0.8, 0.9, 4, 0.92, 0.98, 1.12, 1.1], [7600, 9, 14, 38, 24, 34, 86, 0.9, 1, 6, 0.95, 0.95, 1.12, 1], [9400, 11, 18, 30, 6, 12, 22, 1.5, 1.4, 13, 1, 1, 1.05, 0.7],
    [11200, 18, 24, 31, 0, 0, 0, 2.3, 1.9, 19, 1, 1, 1, 0.4], [13300, 11, 15, 22, 0, 0, 0, 1.5, 1.5, 13, 1, 1, 1, 0.5], [14700, 2, 6, 13, 0, 0, 0, 0.45, 0.8, 2, 1, 0.92, 0.86, 0.9], [16300, 46, 23, 10, 14, 5, 0, 0.9, 1.1, -7, 1.12, 0.88, 0.74, 0.35], [17600, 6, 11, 18, 0, 0, 0, 0.5, 0.8, 2, 1, 1, 1, 0.6], [19500, 12, 17, 22, 0, 0, 0, 1.1, 1.1, 4, 0.98, 1, 1.02, 0.4],
    [21500, 2, 15, 26, 0, 32, 46, 0.6, 0.9, 3, 0.84, 1, 1.16, 0.8], [26500, 3, 16, 18, 0, 46, 34, 0.7, 0.9, 3, 0.80, 1.08, 0.92, 0.6], [30000, 7, 13, 12, 8, 32, 16, 0.9, 1, 4, 0.92, 1.04, 0.78, 0.45], [33200, 20, 16, 9, 0, 0, 0, 1.4, 1, 3, 1.22, 0.98, 0.72, 0.25], [35900, 44, 34, 22, 0, 0, 0, 1.9, 0.9, 2, 1.26, 1.02, 0.76, 0.15]];
const LIP = 19700;   // the abyssal plain breaks off here and the trench begins: the same depth as the zone's name
/* How far the rock reaches in from a side (share of the screen height), at a depth: far = the wall behind, near = the one beside us.
   The edge of a continent on the right (5,600 to 9,800 ft), the ridge with the vents on the left, then both walls of the trench, closing in. */
const ROCK = (dd, far) => `(${far ? "R*.30*smoothstep(5600.,7000.," + dd + ")*(1.-smoothstep(8300.,9800.," + dd + "))+(1.-R)*.27*smoothstep(14300.,15800.," + dd + ")*(1.-smoothstep(16700.,17900.," + dd + "))+" : ""}smoothstep(${LIP - 30}.,${LIP + 60}.,${dd})*(${far ? ".13+.17" : ".045+.135"}*smoothstep(21500.,33000.,${dd})))`;
const HORIZON = 0.115, SUN = 0.34;   // the sea's far edge above the waterline and the sun's place, in screen heights
/* The surface: the same three waves in the water program (wv) and here, so the sub floats on what is painted. */
const wave = (x, t) => 0.0052 * Math.sin(x * 7 + t * 1.1) + 0.0036 * Math.sin(x * 13 - t * 1.6) + 0.0018 * Math.sin(x * 29 + t * 2.4);

/* ---------- how a dive moves: worked out once at the start of each dive into two short tables, how fast and how far ----------
   First the bottom falls out: near half speed inside a third of a second, however long the dive. Then it keeps gaining, like a fall does, and only the
   last second is brakes. So 750 ft is a drop and a catch, and 5,000 ft is a long way down that gets faster and faster. */
const FALL = 2200, GO = new Float64Array(257), HOW = new Float64Array(257);   // FALL: feet a second that count as full speed for streaks, camera and bubbles
const plot = (run) => { const kick = Math.min(0.36, 330 / run), brake = 1 - clamp(1000 / run, 0.26, 0.52); let s = 0; for (let i = 0; i <= 256; i++) { const p = i / 256, v = (0.42 * ss(0, kick, p) + 0.58 * ss(0, brake, p)) * (1 - ss(brake, 1, p)); if (i) s += (v + HOW[i - 1]) / 2; HOW[i] = v; GO[i] = s; } for (let i = 0; i <= 256; i++) { GO[i] /= s; HOW[i] *= 256 / s; } };
const read = (l, p) => { const x = clamp(p, 0, 1) * 256, i = Math.min(255, x | 0); return l[i] + (l[i + 1] - l[i]) * (x - i); };
export const diveMs = (ft) => clamp(1088 + Math.abs(ft) * 0.682, 900, 9000);

/* ---------- the water program ---------- */
const V3 = (r, g, b) => "vec3(" + [r, g, b].map((v) => (v / 255).toFixed(4)).join(",") + ")";
const VERT = "attribute vec2 p;uniform float Top,S,A;varying vec2 u;varying vec3 c;varying float D;void main(){u=vec2((p.x-.5)*A,p.y);D=Top+p.y*S;c=" + V3(...RAMP[0].slice(1)) + ";"
    + RAMP.slice(1).map((r, i) => "c=mix(c," + V3(r[1], r[2], r[3]) + ",clamp((D-" + RAMP[i][0] + ".)/" + (r[0] - RAMP[i][0]) + ".,0.,1.));").join("") + "gl_Position=vec4(p.x*2.-1.,1.-p.y*2.,0.,1.);}";
const FRAG = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 u;varying vec3 c;varying float D;
uniform float T,Top,S,A,At,V,K,Q,Lamp,Ys,Hz,Flash,Sx,Fd,Wl;uniform vec2 Sub,P,M,Sn,Bu;uniform vec3 Mk,Wx,Rk;
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return n2(p)*.56+n2(p*2.07+7.3)*.28+n2(p*4.3+3.1)*.16;}
/* noise with its slope, for lighting rock and silt */
vec3 nd(vec2 p){vec2 i=floor(p),f=fract(p),w=f*f*(3.-2.*f),dw=6.*f*(1.-f);float a=h1(i),b=h1(i+vec2(1,0)),d=h1(i+vec2(0,1)),e=h1(i+vec2(1,1));float k=a-b-d+e;return vec3(a+(b-a)*w.x+(d-a)*w.y+k*w.x*w.y,dw.x*(b-a+k*w.y),dw.y*(d-a+k*w.x));}
/* the same noise folded into creases, for broken rock */
vec3 rg(vec2 p){vec3 n=nd(vec2(p.x*.82+p.y*.57,p.y*.82-p.x*.57));float k=n.x*2.-1.;return vec3(1.-sqrt(k*k+.012),-2.*clamp(k*4.5,-1.,1.)*vec2(n.y*.82-n.z*.57,n.y*.57+n.z*.82));}
float wv(float x){return .0052*sin(x*7.+T*1.1)+.0036*sin(x*13.-T*1.6)+.0018*sin(x*29.+T*2.4);}
float web(vec2 p){float t=T*.45,k=1.;p=mod(p,6.28318)-250.;vec2 i=p;for(int n=0;n<4;n++){float q=t*(1.-3.5/float(n+1));i=p+vec2(cos(q-i.x)+sin(q+i.y),sin(q-i.y)+cos(q+i.x));k+=1./length(vec2(p.x/(sin(i.x+q)*200.),p.y/(cos(i.y+q)*200.)));}k=1.17-pow(k*.25,1.4);return min(1.2,pow(abs(k),8.));}
float snow(vec2 p,float n,float z,float r,float st){vec2 q=vec2(p.x+sin(T*.13+n)*.02,p.y+z)*n,i=floor(q),f=fract(q);float h=h1(i+n);vec2 o=vec2(h1(i+3.7),h)*.5+.25;return smoothstep(r*Sn.y,0.,length((f-o)*vec2(1.,1./st)))*step(.42,h);}
/* how much of the headlight reaches a point */
float beam(vec2 q,out float gl){float al=dot(q,M),pe=abs(q.x*M.y-q.y*M.x),w=.012+al*.34,e=clamp(1.-pe/max(w,.001),0.,1.);gl=exp(-dot(q,q)*26.);return al>0.?e*e*(3.-2.*e)*exp(-al*2.1)*smoothstep(0.,.03,al):0.;}
void sky(inout vec3 col,float yw){
  float hz=Ys-Hz,e=hz-u.y,sx=Sx;
  if(e>0.){
    vec3 k=mix(vec3(1.,.84,.58),vec3(.60,.84,.93),smoothstep(0.,.20,e));k=mix(k,vec3(.13,.47,.77),smoothstep(.12,.62,e));
    vec2 q=vec2(u.x-sx,e-.17);float r=length(q);
    float cl=fb(vec2(u.x*1.5+T*.010,e*5.5-u.x*.3)),m=smoothstep(.46,.74,cl)*smoothstep(.02,.12,e)*(1.-smoothstep(.45,.85,e)*.5);
    vec3 cc=mix(vec3(1.,.96,.90),vec3(.74,.84,.92),smoothstep(.52,.86,cl));cc=mix(cc,vec3(1.,.87,.64),exp(-r*2.6)*.9);
    k=mix(k,cc,m*.85);
    float glow=.50*exp(-r*9.)+.26*exp(-r*2.7);k=mix(k,vec3(1.,.87,.56),glow*1.15);k=mix(k,vec3(1.,.98,.88),smoothstep(.046,.036,r));k+=vec3(.25,.16,.05)*exp(-max(0.,r-.04)*26.);
    float is=.036*smoothstep(.30,.0,abs(u.x+.52))*(.55+.9*n2(vec2(u.x*16.,2.)))+.021*smoothstep(.16,0.,abs(u.x+.22))*(.4+n2(vec2(u.x*24.,5.)));
    k=mix(k,mix(vec3(.36,.58,.68),k,.25),smoothstep(.0035,-.0025,e-is));
    col=k;
  }else{
    float t=clamp(-e/max(yw-hz,.001),0.,1.),z=1./(t+.09),fine=smoothstep(.02,.30,t);
    vec2 w=vec2((u.x-sx)*z*1.3,z*3.0-T*.15);float n=n2(w*vec2(2.2,3.2)),n3=n2(w*vec2(5.,7.5)+T*.22);
    vec3 k=mix(vec3(.96,.84,.64),vec3(.22,.62,.70),smoothstep(0.,.50,t));k=mix(k,vec3(.05,.45,.57),smoothstep(.30,1.,t));
    k+=(n-.5)*vec3(.16,.24,.24)*fine;
    float lane=exp(-pow((u.x-sx)/(.05+.22*t),2.));
    k+=vec3(1.,.84,.54)*lane*(.24+1.35*fine*smoothstep(.58,.84,n3*.62+n*.38));
    k+=vec3(.75,.85,.82)*smoothstep(.78,.95,n3)*.40*t;
    col=mix(vec3(1.,.90,.70),k,smoothstep(0.,.04,t));
  }
}
void main(){
  vec3 col=c;float gl,yw=Ys+wv(u.x),far=0.;
  vec2 q=u-P;float bm=beam(q,gl);
  if(Ys>-.02&&u.y<yw){sky(col,yw);gl_FragColor=vec4(col,1.);return;}
  if(Top<3300.){
    float y=u.y-yw,sx=Sx;
    col+=vec3(.13,.17,.12)*exp(-D/300.)*exp(-pow((u.x-sx*.8)*1.25,2.));
    if(Top<420.){                                   /* the ceiling: the surface seen from below, running away from us */
      float k=y/.36;
      if(k<1.){float z=1./(1.12-k),w=web(vec2((u.x-sx*.4)*z*6.,z*8.+T*.25))+.5*web(vec2((u.x-sx*.4)*z*2.6+2.,z*3.6-T*.2));float f=(1.-k)*(1.-k)*smoothstep(0.,.03,y);col+=vec3(.52,.56,.44)*w*f*(.75+.5*exp(-pow((u.x-sx)*1.5,2.)));col+=vec3(.10,.15,.12)*f*f;}
      col+=vec3(.40,.42,.38)*exp(-max(y,0.)*110.)*.7;
    }
    float oy=max(Ys-.55,-2.4),a=(u.x-sx*1.15)/(u.y-oy),lf=exp(-D/760.)*smoothstep(0.,130.,D);
    float r1=n2(vec2(a*7.5+T*.05,T*.07)),r2=n2(vec2(a*19.-T*.08,3.+T*.05)),r=smoothstep(.40,.98,r1*.62+r2*.46);
    r*=.75+.5*n2(vec2(a*48.+T*.1,9.));
    col+=vec3(.38,.74,.78)*r*lf*.56*(1.-.45*smoothstep(.2,1.1,abs(u.x-sx)));
  }
  float Zy=At/${SPAN}.,Zf=S/${SPAN}.;vec2 w=vec2(u.x,u.y-Sub.y)*Zf;
  /* slow murk, so black water still has a body */
  vec2 mq=vec2(u.x*1.6+T*.02,w.y*1.5+Zy*.55)+n2(vec2(u.x*2.3-T*.013,w.y*2.+Zy*.55))*.8;float mk=n2(mq)*.62+n2(mq*2.07+7.3)*.38;
  col*=.80+.42*mk;col+=Mk*K*smoothstep(.35,.85,mk);
  /* living light: thin sheets of plankton that brighten as a slow swell goes through them, and once more when the sub arrives (Bu: how far that has run, how strong) */
  float br=0.;
  if(Wx.b+Bu.y>.012){br=(length(u-Sub)-Bu.x)*5.;br=Bu.y*exp(-br*br);float sh=1.-abs(mk-.52)*5.5;if(sh>0.){float sw=.5+.5*sin(u.x*1.9+w.y*1.3+Zy*.8-T*.46);sh*=sh*(.12+1.25*n2(vec2(u.x*31.+mk*9.,w.y*5.+Zy*4.)));col+=(Wx*(.18+.82*sw*sw)*sh+(Wx+vec3(.02,.10,.11))*br*(.25+sh))*K;}}
  float st=1.+abs(V)*5.;
  float sn=snow(w,13.,Zy*.35,.085,st)*.5*Sn.x;if(Q>.5)sn+=snow(w+.37,21.,Zy*.55,.075,st)*.55*Sn.x;
  if(K>.5&&Q>.5){vec2 fq=vec2(w.x+.2,w.y+Zy*.22)*15.,fi=floor(fq),ff=fract(fq)-.5;float fh=h1(fi+4.4);vec2 fo=vec2(h1(fi+9.1),h1(fi+2.7))*.6-.3;float tw=max(0.,sin(T*(.4+fh)+fh*40.));col+=mix(vec3(.25,1.,.86),vec3(.42,.55,1.),step(.86,fh))*smoothstep(.07,0.,length((ff-fo)*vec2(1.,1./st)))*step(.72,fh)*(tw*tw+br*1.6)*(K-.5)*.75;}
  float amb=mix(.26,.055,K);
  col+=vec3(.70,.90,1.)*sn*(1.-.35*min(1.,abs(V)*2.))*(amb+Lamp*(bm*1.5+gl*.35));
  if(Wl>.5){                                       /* rock: a slope, a ridge, the plain and the trench under it */
    float fit=min(1.,A/1.45),e=A*.5-abs(u.x),R=step(0.,u.x),sd=R>.5?17.7:3.1;vec2 L=normalize(P-u+vec2(0.,.0001));
    if(e<.66*fit&&abs(Wl-3.+R)>.5)for(int i=0;i<2;i++){
      float nr=float(i),par=mix(.55,1.,nr),dd=At+w.y*${SPAN}./par,yy=w.y+Zy*par;
      float ins=(i==0?${ROCK("dd",1)}:${ROCK("dd",0)})*fit;
      if(ins<.002||e>ins*2.2+.05)continue;
      vec2 p=vec2(u.x*Zf,yy)+sd+nr*31.;vec3 a=nd(p*vec2(4.,3.));
      /* shelves: the edge steps in and out on the way down. The fine rock is worked out only where there is any. */
      float lq=yy*mix(4.2,3.1,nr)+a.x*.9+sd,li0=floor(lq),lf=fract(lq),shelf=mix(h1(vec2(li0,sd+nr)),h1(vec2(li0+1.,sd+nr)),smoothstep(.62,1.,lf));
      float s=ins*(.30+.95*shelf+.55*n2(vec2(sd+nr*5.,yy*1.3)))+(a.x-.5)*.13*fit-e;if(s<-.04)continue;
      vec3 b=rg(p*vec2(8.,8.5)+vec2(a.x*1.2,5.2+a.x)),d=vec3(.5,0.,0.);if(Q>.5&&i>0)d=rg(p*vec2(21.,25.)+vec2(b.x,1.7));
      s+=(b.x-.5)*.060*fit+(d.x-.5)*.020;
      if(s>0.){
        vec2 g=a.yz*vec2(4.,3.)*.15+b.yz*vec2(8.,8.5)*.070+d.yz*vec2(21.,25.)*.022;vec3 N=normalize(vec3(-g,.70));
        float df=clamp(dot(N,normalize(vec3(L,.36))),0.,1.),up=clamp(-N.y,0.,1.),ds=length(q);
        float str=.70+.42*n2(vec2(p.x*2.,yy*30.+a.x*5.)),cr=smoothstep(.10,.55,b.x*.62+d.x*.38);
        vec3 rock=mix(vec3(.20,.23,.27),vec3(.42,.42,.40),b.x*.5+a.x*.5)*str*(.35+.75*cr);rock=mix(rock,vec3(.56,.55,.50),smoothstep(.30,.85,up)*.6);rock*=Rk;
        float li=Lamp*(bm*mix(1.3,2.3,nr)+exp(-ds*mix(3.0,1.9,nr))*mix(.60,1.55,nr));
        vec3 rc=rock*(vec3(.18,.32,.48)*mix(1.45,.85,nr)*(.40+1.1*up)+vec3(1.,.90,.70)*li*(.10+1.25*df));
        rc+=vec3(.05,.09,.13)*smoothstep(.022,0.,s)*mix(.45,.9,nr);rc/=1.+rc*.45;
        rc=mix(col+vec3(.006,.013,.020),rc,mix(.66,1.,nr));
        col=mix(col*(1.-.35*nr),rc,smoothstep(0.,.005,s));
      }
    }
    /* flat ground, seen from above: the bottom of the ocean, or the plain with the trench cut through it, running away to the horizon */
    float yf=Sub.y+(Fd-At)/S*.42,yn=Sub.y+(Fd-At)/S*1.05+.03,pl0=step(Fd,${LIP}.5);
    if(u.y>yf-.09){float yh=yf-.020*n2(vec2(u.x*3.+4.,1.))-.012*n2(vec2(u.x*9.,3.))-.055*smoothstep(.45,1.,abs(u.x)*2./A);
    float t=(u.y-yh)/max(.02,yn-yf),z=1./(t+.20);vec2 g=vec2(u.x*z*1.9+3.,z*2.3);
    if(u.y>yh&&pl0*max(t-1.02,A*.42*(t+.13)+.02+(n2(g*vec2(1.,4.))-.5)*.16*(t+.1)-abs(u.x))<=0.){   /* pale silt, running back into the dark */
      float near=smoothstep(.02,.45,t);
      vec3 a=nd(g*1.3),b=nd(g*3.7+a.x),d=nd(g*vec2(13.,16.)+b.x*2.);
      vec3 N=normalize(vec3(-(a.yz*.34+b.yz*.20*near+d.yz*.040*near),1.));
      float df=clamp(dot(N,normalize(vec3((P-u)*vec2(1.6,.9),.55))),0.,1.);
      vec2 cq=g*7.,ci=floor(cq),cf=fract(cq)-.5;float ch=h1(ci+8.3);vec2 co=(vec2(h1(ci+1.9),ch)-.5)*.5;float cr=.07+.12*h1(ci+5.5),cd=length((cf-co)*vec2(1.,1.35)),peb=step(.74,ch)*near;   /* stones lying in the silt */
      vec2 pl=(u-vec2(P.x+M.x/max(M.y,.25)*(yf+.05-P.y),yf+.10))*vec2(1.25,3.0);
      float li=Lamp*(bm*2.1+exp(-dot(pl,pl)*2.3)*.55+exp(-length(q)*2.6)*.34);
      vec3 si=mix(vec3(.56,.52,.44),vec3(.80,.75,.64),b.x*.45+a.x*.55)*(.93+.14*d.x*near);
      si*=1.-peb*.55*smoothstep(cr*1.7,cr*.9,length((cf-co-vec2(0.,cr*.5))*vec2(1.,1.35)));si=mix(si,vec3(.30,.31,.32)*(1.2-cd/cr*.6-(cf.y-co.y)*2.2),peb*smoothstep(cr,cr*.82,cd));
      si*=vec3(.050,.066,.085)+vec3(1.,.93,.78)*li*(.14+1.0*df);
      far=smoothstep(0.,.26,t);col=mix(col+vec3(.010,.018,.024)*(1.-far),si,smoothstep(0.,.005,u.y-yh)*(.30+.70*far));
    }}
  }
  /* the beam itself: dust in warm light, cooling with distance */
  float du=.62;if(bm>.004)du+=.55*n2(vec2(dot(q,M)*5.-T*.12,(q.x*M.y-q.y*M.x)*16.+T*.05+Zy*3.));
  float al=max(0.,dot(q,M));vec3 lc=mix(vec3(1.,.90,.68),vec3(.46,.80,.92),smoothstep(0.,.75,al));
  col+=lc*Lamp*(bm*du*.60+gl*.17)+vec3(1.,.86,.55)*Flash*exp(-dot(u-Sub,u-Sub)*7.)*.55;
  col*=1.-(K*.30+.42*smoothstep(.15,.9,abs(V)))*smoothstep(.25,1.2,length(vec2(u.x/A*1.7,u.y-.5)));
  col+=(h1(gl_FragCoord.xy+fract(T)*61.)-.5)*.0075;
  gl_FragColor=vec4(col,1.);
}`;
const UNI = ["T", "Top", "S", "A", "At", "V", "K", "Q", "Lamp", "Ys", "Hz", "Flash", "Sx", "Fd", "Wl", "Sub", "P", "M", "Sn", "Bu", "Mk", "Wx", "Rk"];

/* Everything the painters need to know about this frame, in one object that is reused. y runs down, 0 to 1. */
const newView = () => ({ T: 0, Top: 0, S: SPAN, A: 1.78, At: 0, V: 0, K: 0, Q: 1, Lamp: 0, Ys: 0, Hz: HORIZON, Flash: 0, Sx: SUN, sx: 0, sy: 0.45, px: 0, py: 0.45, mx: 1, my: 0, k: 1, sxp: 0, syp: 0, lx: 0, ly: 0, rot: 0, aim: 0, Fd: FLOOR, Wl: 0, bur: 0, bus: 0, pl: new Float32Array(13) });

function glWater(cv) {
    const gl = cv.getContext("webgl", { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: "low-power", preserveDrawingBuffer: false }); if (!gl) return null;
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; }, vs = sh(gl.VERTEX_SHADER, VERT), fs = sh(gl.FRAGMENT_SHADER, FRAG), pr = gl.createProgram();
    gl.attachShader(pr, vs); gl.attachShader(pr, fs); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { if (!gl.isContextLost()) console.warn("Depth Finder water: " + (gl.getShaderInfoLog(fs) || gl.getShaderInfoLog(vs) || gl.getProgramInfoLog(pr))); return null; }
    const N = 48, pts = new Float32Array((N + 1) * 4), buf = gl.createBuffer(), at = {}; for (let i = 0; i <= N; i++) pts.set([0, i / N, 1, i / N], i * 4);
    gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, pts, gl.STATIC_DRAW); const loc = gl.getAttribLocation(pr, "p"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    UNI.forEach((n) => { at[n] = gl.getUniformLocation(pr, n); });
    return {
        kind: "gl",
        paint(v) {
            gl.viewport(0, 0, cv.width, cv.height); gl.uniform1f(at.T, v.T); gl.uniform1f(at.Top, v.Top); gl.uniform1f(at.S, v.S); gl.uniform1f(at.A, v.A); gl.uniform1f(at.At, v.At); gl.uniform1f(at.V, v.V); gl.uniform1f(at.K, v.K); gl.uniform1f(at.Q, v.Q);
            gl.uniform1f(at.Lamp, v.Lamp); gl.uniform1f(at.Ys, v.Ys); gl.uniform1f(at.Hz, v.Hz); gl.uniform1f(at.Flash, v.Flash); gl.uniform1f(at.Sx, v.Sx); gl.uniform2f(at.Sub, v.sx, v.sy); gl.uniform2f(at.P, v.px, v.py); gl.uniform2f(at.M, v.mx, v.my); const q = v.pl; gl.uniform1f(at.Fd, v.Fd); gl.uniform1f(at.Wl, v.Wl); gl.uniform2f(at.Sn, q[6], q[7]); gl.uniform2f(at.Bu, v.bur, v.bus); gl.uniform3f(at.Mk, q[0] / 255, q[1] / 255, q[2] / 255); gl.uniform3f(at.Wx, q[3] / 255, q[4] / 255, q[5] / 255); gl.uniform3f(at.Rk, q[9], q[10], q[11]);
            gl.drawArrays(gl.TRIANGLE_STRIP, 0, (N + 1) * 2);
        },
        free() { gl.deleteBuffer(buf); gl.deleteProgram(pr); gl.deleteShader(vs); gl.deleteShader(fs); const x = gl.getExtension("WEBGL_lose_context"); if (x) x.loseContext(); }
    };
}
/* ---------- sprites ---------- */
const canvas = (w, h) => { const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
const paint = (w, h, f) => { const c = canvas(w, h); f(c.getContext("2d"), w, h); return c; };
const stops = (gr, l) => { for (let i = 0; i < l.length; i += 2) gr.addColorStop(l[i], l[i + 1]); return gr; };
const rr = (g, x, y, w, h, r) => (g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h));   // an old Chromebook has no roundRect
const orb = (s, l) => paint(s, s, (g) => { g.fillStyle = stops(g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2), l); g.fillRect(0, 0, s, s); });
/* The headlight as a picture for drawing over things: the beam runs right from the middle. pic(lit) -> [r, g, b, a]. */
const beamPic = (n, pic) => paint(n, n, (g) => {
    const im = g.createImageData(n, n), d = im.data; let k = 0;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++, k += 4) { const al = (x - n / 2) / (n / 2) * 2.2, pe = Math.abs(y - n / 2) / (n / 2) * 2.2, w = 0.02 + al * 0.36, e = al > 0 ? clamp(1 - pe / w, 0, 1) : 0, b = e * e * (3 - 2 * e) * Math.exp(-al * 1.25), gl = Math.exp(-(al * al + pe * pe) * 9); const c = pic(Math.min(1, b * 1.35 + gl * 0.8), Math.max(0, al), b * 1.35 + gl * 0.28); d[k] = c[0]; d[k + 1] = c[1]; d[k + 2] = c[2]; d[k + 3] = c[3] * 255; }
    g.putImageData(im, 0, 0);
});
/* The water's color from top to bottom, one pixel for every PER feet. */
const PER = 9, rampStrip = () => paint(1, Math.ceil(FLOOR / PER) + 200, (c, w, h) => { for (let y = 0; y < h; y++) { c.fillStyle = "rgb(" + [1, 2, 3].map((i) => Math.round(tone(y * PER, i))).join(",") + ")"; c.fillRect(0, y, 1, 1); } });
/* The same water without WebGL. Softer and simpler, the same sea. */
function flatWater(cv) {
    const g = cv.getContext("2d"); if (!g) return { kind: "none", paint() {}, free() {} };
    const strip = rampStrip();
    const sky = paint(64, 256, (c, w, h) => { c.fillStyle = stops(c.createLinearGradient(0, 0, 0, h), [0, "#2A8CD2", 0.55, "#7CC9EC", 0.86, "#BFE6F0", 1, "#FFE0A6"]); c.fillRect(0, 0, w, h); }), sun = orb(128, [0, "#FFFBE6", 0.13, "#FFFBE6", 0.16, "rgba(255,220,140,.75)", 0.5, "rgba(255,205,110,.2)", 1, "rgba(255,200,100,0)"]);
    const top = paint(8, 64, (c, w, h) => { c.fillStyle = stops(c.createLinearGradient(0, 0, 0, h), [0, "#F6E2B8", 0.3, "#5DB7C6", 1, "#0E7C98"]); c.fillRect(0, 0, w, h); });
    const rays = paint(256, 256, (c) => { c.filter = "blur(5px)"; for (let i = 0; i < 9; i++) { const x = 40 + i * 24 + hash("ray" + i) * 14, w = 8 + hash("w" + i) * 20; c.fillStyle = stops(c.createLinearGradient(0, 0, 0, 256), [0, "rgba(190,245,245,.0)", 0.12, "rgba(190,245,245,.30)", 1, "rgba(190,245,245,0)"]); c.beginPath(); c.moveTo(150 + (x - 150) * 0.35, 0); c.lineTo(150 + (x - 150) * 0.35 + w * 0.3, 0); c.lineTo(x + w - 20, 256); c.lineTo(x - 40, 256); c.fill(); } });
    const cone = beamPic(192, (_, al, l) => [lerp(255, 130, clamp(al, 0, 1)), lerp(230, 205, clamp(al, 0, 1)), lerp(180, 235, clamp(al, 0, 1)), l * 0.46]), silt = paint(8, 64, (c, w, h) => { c.fillStyle = stops(c.createLinearGradient(0, 0, 0, h), [0, "rgba(120,126,124,.15)", 0.25, "#4B5150", 1, "#83857D"]); c.fillRect(0, 0, w, h); });
    const reach = (dd, far, s) => (far ? (s > 0 ? 0.30 * ss(5600, 7000, dd) * (1 - ss(8300, 9800, dd)) : 0.27 * ss(14300, 15800, dd) * (1 - ss(16700, 17900, dd))) : 0) + ss(LIP - 30, LIP + 60, dd) * (far ? 0.13 + 0.17 * ss(21500, 33000, dd) : 0.045 + 0.135 * ss(21500, 33000, dd));   // ROCK, for this painter
    const wall = (v, W, H, par, far, col) => {
        g.fillStyle = col; const fit = Math.min(1, v.A / 1.45);
        for (let s = -1; s <= 1; s += 2) { g.beginPath(); const x0 = s < 0 ? 0 : W; g.moveTo(x0, 0); for (let i = 0; i <= 30; i++) { const y = i / 30, z = (y - v.sy) + v.At / v.S * par, i0 = Math.floor(z * 14), dep = v.At + (y - v.sy) * v.S / par, w = reach(dep, far, s) * fit * (0.55 + 0.9 * Math.abs(Math.sin(i0 * 12.9 + s * 4 + par * 7))) * H; const yy = ((i0 + 0.5) / 14 - v.At / v.S * par + v.sy) * H; g.lineTo(x0 - s * w, yy); } g.lineTo(x0, H); g.fill(); }
    };
    return {
        kind: "2d",
        paint(v) {
            const W = cv.width, H = cv.height, ys = v.Ys * H; g.globalCompositeOperation = "source-over"; g.globalAlpha = 1;
            g.drawImage(strip, 0, clamp(v.Top / PER, 0, strip.height - v.S / PER - 1), 1, v.S / PER, 0, 0, W, H);
            if (v.Ys > -0.02) { const hz = ys - v.Hz * H; g.drawImage(strip, 0, 0, 1, v.S * (1 - v.Ys) / PER, 0, ys, W, H - ys); if (hz > 0) { g.drawImage(sky, 0, 0, 64, 256, 0, hz - 0.8 * H, W, 0.8 * H); g.drawImage(sun, W / 2 + v.Sx * H - 0.3 * H, hz - 0.45 * H, 0.6 * H, 0.6 * H); } g.drawImage(top, 0, hz, W, v.Hz * H + 1); }
            if (v.Top < 1500) { g.globalCompositeOperation = "lighter"; g.globalAlpha = Math.exp(-Math.max(0, v.Top) / 500); g.drawImage(rays, W / 2 - H * 0.9 + Math.sin(v.T * 0.15) * 0.03 * H, Math.max(0, ys), H * 1.9, H * 0.95); g.globalCompositeOperation = "source-over"; g.globalAlpha = 1; }
            if (v.Wl) {
                wall(v, W, H, 0.55, true, "#07121D"); const yf = (v.sy + (v.Fd - v.At) / v.S * 0.42) * H, yn = (v.sy + (v.Fd - v.At) / v.S * 1.05) * H;
                if (yf < H) { g.globalAlpha = 0.55; if (v.Fd === FLOOR) g.drawImage(silt, 0, yf, W, H - yf + 60); else for (let s = -1; s <= 1; s += 2) { g.save(); g.beginPath(); g.moveTo(W / 2 + s * 0.055 * W, yf); g.lineTo(W / 2 + s * W, yf); g.lineTo(W / 2 + s * W, yn); g.lineTo(W / 2 + s * 0.475 * W, yn); g.clip(); g.drawImage(silt, 0, yf, W, yn - yf + 2); g.restore(); } g.globalAlpha = 1; }
                wall(v, W, H, 1, false, "#03080F");
            }
            if (v.Lamp > 0.01) { const r = 2.2 * H; g.save(); g.globalCompositeOperation = "lighter"; g.globalAlpha = v.Lamp; g.translate(W / 2 + v.px * H, v.py * H); g.rotate(Math.atan2(v.my, v.mx)); g.drawImage(cone, -r, -r, r * 2, r * 2); g.restore(); }
        },
        free() { [strip, sky, sun, top, rays, cone, silt].forEach((c) => { c.width = c.height = 0; }); }
    };
}

/* ---------- the submarine: our own, 200 units long, painted once by day and once by night ---------- */
const BOX = { x: -124, y: -92, w: 248, h: 188 }, DOME = { x: 24, y: -15, r: 47 }, LAMP = { x: 93, y: 31 }, AIM = 0.72;   // AIM: the headlight's angle below the nose
const dot = (g, x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
const domePath = (g) => { const a = Math.asin(25 / DOME.r), hw = DOME.r * Math.cos(a); g.beginPath(); g.arc(DOME.x, DOME.y, DOME.r, Math.PI - a, TAU + a); g.ellipse(DOME.x, DOME.y + 25, hw, 9.5, 0, 0, Math.PI); g.closePath(); return hw; };
const hullPath = (g) => { g.beginPath(); g.moveTo(-88, 17); g.bezierCurveTo(-88, -17, -54, -32, -12, -32); g.bezierCurveTo(44, -32, 77, -12, 77, 18); g.bezierCurveTo(77, 47, 42, 65, -8, 65); g.bezierCurveTo(-54, 65, -88, 49, -88, 17); g.closePath(); };
function subBody(g, night) {
    const lin = (x0, y0, x1, y1, l) => stops(g.createLinearGradient(x0, y0, x1, y1), l), rad = (x, y, r, l) => stops(g.createRadialGradient(x, y, 0, x, y, r), l), poly = (l, c) => { g.beginPath(); g.moveTo(l[0], l[1]); for (let i = 2; i < l.length; i += 6) g.bezierCurveTo(l[i], l[i + 1], l[i + 2], l[i + 3], l[i + 4], l[i + 5]); g.closePath(); g.fillStyle = c; g.fill(); };
    const navy = (y0, y1) => lin(0, y0, 0, y1, [0, "#3A66AE", 0.3, "#1D4587", 1, "#0A2150"]); g.lineCap = g.lineJoin = "round";
    /* tail: cone, fins */
    poly([-62, -8, -76, -34, -92, -45, -103, -44, -101, -30, -96, -10, -80, 6, -74, 6, -66, 2, -62, -8], navy(-46, 6)); poly([-60, 44, -74, 64, -90, 76, -101, 76, -99, 62, -94, 44, -80, 30, -72, 30, -64, 36, -60, 44], navy(28, 80));
    g.strokeStyle = "rgba(190,220,255,.55)"; g.lineWidth = 1.4; g.beginPath(); g.moveTo(-65, -13); g.bezierCurveTo(-77, -34, -92, -43, -102, -43); g.stroke();
    poly([-70, -10, -84, -4, -94, 6, -106, 9, -107, 14, -107, 21, -106, 26, -94, 29, -84, 40, -70, 46], lin(0, -10, 0, 46, [0, "#F7C862", 0.45, "#D9952B", 1, "#7E4A12"])); g.fillStyle = navy(4, 32); g.beginPath(); rr(g, -108, 7, 9, 21, 3); g.fill();
    /* the tank under it */
    [-40, 28].forEach((x) => { g.fillStyle = lin(0, 56, 0, 74, [0, "#0A2150", 1, "#2B5596"]); g.beginPath(); rr(g, x - 5, 54, 10, 20, 2); g.fill(); });
    g.fillStyle = lin(0, 70, 0, 88, [0, "#5F8BD0", 0.22, "#2A5598", 0.65, "#153873", 1, "#081B45"]); g.beginPath(); rr(g, -70, 70, 124, 17, 8.5); g.fill(); g.fillStyle = "#F2B33D"; g.beginPath(); rr(g, -52, 70, 6, 17, 1); rr(g, 30, 70, 6, 17, 1); g.fill(); g.fillStyle = "rgba(5,15,45,.35)"; g.fillRect(-52, 79, 6, 8); g.fillRect(30, 79, 6, 8);
    g.strokeStyle = "rgba(220,238,255,.55)"; g.lineWidth = 1.6; g.beginPath(); g.moveTo(-61, 73.4); g.lineTo(45, 73.4); g.stroke();
    /* hatch and beacon */
    g.fillStyle = "#16386F"; g.beginPath(); rr(g, -78, -37, 5, 20, 2); g.fill(); dot(g, -75.5, -40, 4.6, "#C4492F"); dot(g, -76.8, -41.4, 1.5, "#FFD9C8");
    g.fillStyle = lin(-62, 0, -30, 0, [0, "#3A66AE", 0.35, "#1D4587", 1, "#0A2150"]); g.beginPath(); rr(g, -62, -41, 32, 18, 4); g.fill(); g.fillStyle = lin(0, -50, 0, -38, [0, "#FFE092", 0.5, "#F2B33D", 1, "#B26F1A"]); g.beginPath(); g.moveTo(-65, -39); g.bezierCurveTo(-63, -49, -29, -49, -27, -39); g.closePath(); g.fill();
    g.strokeStyle = "#0E2A5C"; g.lineWidth = 2.2; g.beginPath(); g.moveTo(-46, -46); g.lineTo(-46, -52); g.stroke(); g.strokeStyle = "#E9EEF6"; g.lineWidth = 2; g.beginPath(); g.ellipse(-46, -53, 9, 2.8, 0, 0, TAU); g.stroke();
    /* hull */
    hullPath(g); g.fillStyle = lin(0, -32, 0, 65, [0, "#FFE7A6", 0.14, "#FBCF69", 0.42, "#F2B33D", 0.72, "#DB9226", 1, "#A05E14"]); g.fill(); g.save(); g.clip();
    g.beginPath(); g.moveTo(-95, 34); g.quadraticCurveTo(-6, 58, 85, 31); g.lineTo(85, 75); g.lineTo(-95, 75); g.closePath(); g.fillStyle = lin(0, 36, 0, 66, [0, "#2C5AA4", 0.4, "#173B78", 1, "#071840"]); g.fill();
    g.strokeStyle = "#FFF3D6"; g.lineWidth = 5; g.beginPath(); g.moveTo(-95, 34); g.quadraticCurveTo(-6, 58, 85, 31); g.stroke(); g.strokeStyle = "rgba(90,45,0,.28)"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-95, 30.4); g.quadraticCurveTo(-6, 54.4, 85, 27.4); g.stroke();
    g.strokeStyle = "rgba(122,64,4,.42)"; g.lineWidth = 1.1; g.beginPath(); g.ellipse(-70, 17, 10, 52, 0, -1.6, 1.6); g.stroke(); g.beginPath(); g.ellipse(-30, 17, 8, 56, 0, -1.6, 0.52); g.stroke();
    for (let i = -4; i <= 4; i++) { const a = i * 0.27, x = -70 + 14 * Math.cos(a), y = 17 + 47 * Math.sin(a); if (y < 33) { dot(g, x, y, 1.5, "rgba(120,62,4,.7)"); dot(g, x - 0.4, y - 0.5, 0.8, "rgba(255,240,200,.9)"); } }
    for (let x = -14; x <= 72; x += 10.6) { const y = 42.5 - Math.pow((x + 6) / 85, 2) * 9; dot(g, x, y, 1.4, "rgba(120,62,4,.6)"); dot(g, x - 0.4, y - 0.5, 0.75, "rgba(255,240,200,.85)"); }
    g.fillStyle = rad(-44, -20, 50, [0, "rgba(255,255,255,.62)", 0.35, "rgba(255,250,225,.22)", 1, "rgba(255,250,225,0)"]); g.fillRect(-95, -40, 110, 60); g.fillStyle = lin(-90, 0, -46, 0, [0, "rgba(86,40,0,.42)", 1, "rgba(86,40,0,0)"]); g.fillRect(-95, -40, 60, 110);
    g.fillStyle = rad(DOME.x, DOME.y + 28, 58, [0, "rgba(80,38,0,.55)", 0.62, "rgba(80,38,0,.30)", 1, "rgba(80,38,0,0)"]); g.fillRect(-40, -20, 122, 80);   // the dome's shadow on the hull
    g.restore(); hullPath(g); g.save(); g.clip(); g.lineWidth = 3; g.strokeStyle = lin(0, -32, 0, 66, [0, "rgba(255,255,255,.85)", 0.3, "rgba(255,255,255,0)", 0.75, "rgba(120,220,240,0)", 1, "rgba(120,220,240,.65)"]); g.stroke(); g.restore();
    /* side fin on the belly */
    g.save(); g.shadowColor = "rgba(2,8,28,.55)"; g.shadowBlur = 5 * g.getTransform().a; g.shadowOffsetY = 2.5 * g.getTransform().a; poly([-44, 46, -34, 40, -8, 41, 8, 47, 13, 50, 10, 55, 2, 56, -14, 59, -36, 57, -44, 52], lin(0, 41, 0, 58, [0, "#FFE092", 0.4, "#F2B33D", 1, "#A9651A"])); g.restore();
    /* porthole */
    dot(g, -49, 12, 15, "rgba(80,38,0,.35)"); dot(g, -49, 11, 14, lin(0, -3, 0, 25, [0, "#FFF3D6", 0.4, "#D99A35", 1, "#7E4A12"])); dot(g, -49, 11, 10.4, "#0B2A52"); dot(g, -49, 11, 9.4, rad(-52, 7, 15, [0, "#6FD0E2", 0.5, "#23779B", 1, "#0C3A60"]));
    for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + 0.2; dot(g, -49 + 12.2 * Math.cos(a), 11 + 12.2 * Math.sin(a), 0.95, "rgba(70,34,0,.75)"); }
    /* the headlight */
    g.save(); g.translate(80, 27); g.rotate(0.30); g.fillStyle = lin(0, -12, 0, 13, [0, "#4A78C0", 0.35, "#1D4587", 1, "#081B45"]); g.beginPath(); rr(g, -16, -10, 24, 21, 6); g.fill(); g.fillStyle = lin(0, -13, 0, 14, [0, "#FFE7A6", 0.45, "#F2B33D", 1, "#8F5514"]); g.beginPath(); rr(g, 5, -12.5, 7, 26, 3); g.fill(); g.fillStyle = "#FFF9E2"; g.beginPath(); g.ellipse(12, 0.5, 3.6, 10, 0, 0, TAU); g.fill(); g.restore();
    if (night) {
        g.globalCompositeOperation = "source-atop"; g.fillStyle = lin(108, 44, -112, -4, [0, "rgba(4,12,34,.12)", 0.35, "rgba(4,12,34,.36)", 1, "rgba(3,9,28,.74)"]); g.fillRect(BOX.x, BOX.y, BOX.w, BOX.h); g.fillStyle = lin(0, 20, 0, 90, [0, "rgba(3,9,28,0)", 1, "rgba(3,9,28,.55)"]); g.fillRect(BOX.x, BOX.y, BOX.w, BOX.h);
        g.globalCompositeOperation = "source-over"; hullPath(g); g.save(); g.clip(); g.lineWidth = 3.4; g.strokeStyle = lin(0, -32, 0, 30, [0, "rgba(140,205,255,.85)", 1, "rgba(140,205,255,0)"]); g.stroke(); g.restore();
        g.strokeStyle = "rgba(140,205,255,.5)"; g.lineWidth = 1.4; g.beginPath(); g.moveTo(-65, -13); g.bezierCurveTo(-77, -34, -92, -43, -102, -43); g.stroke();
        dot(g, -49, 11, 9.6, rad(-49, 11, 11, [0, "#FFF6D2", 0.45, "#FFD98A", 1, "#E39A34"])); g.fillStyle = rad(-49, 11, 26, [0, "rgba(255,205,110,.5)", 1, "rgba(255,190,90,0)"]); g.fillRect(-80, -20, 62, 62); g.save(); g.translate(80, 27); g.rotate(0.30); g.fillStyle = "#FFFDF0"; g.beginPath(); g.ellipse(12, 0.5, 4, 10.4, 0, 0, TAU); g.fill(); g.restore();
    }
    /* the cabin behind the student */
    g.save(); domePath(g); g.clip(); g.fillStyle = night ? rad(DOME.x, DOME.y + 8, 56, [0, "#FFE9B4", 0.4, "#E7AC55", 0.8, "#8A5A2C", 1, "#4B3626"]) : rad(DOME.x, DOME.y + 10, 58, [0, "#2D86A6", 0.55, "#4FA9C2", 0.85, "#9ADCE6", 1, "#CFF3F4"]); g.fillRect(-30, -70, 110, 100);
    g.fillStyle = lin(0, -30, 0, 24, night ? [0, "#6C4A2A", 1, "#2E2434"] : [0, "#2A5598", 1, "#0E2A5C"]); g.beginPath(); rr(g, 0, -28, 44, 60, 15); g.fill();   // the seat
    g.fillStyle = night ? "#3A2A33" : "#12336B"; g.beginPath(); g.moveTo(48, 24); g.lineTo(51, 2); g.quadraticCurveTo(62, -3, 74, 0); g.lineTo(74, 24); g.fill(); [["#F2B33D", 55, 6], ["#7FE3D8", 61, 5], ["#FF8A6B", 58, 11]].forEach((c) => dot(g, c[1], c[2], 1.7, c[0])); g.restore();
}
function subGlass(g, night) {
    const lin = (x0, y0, x1, y1, l) => stops(g.createLinearGradient(x0, y0, x1, y1), l); g.lineCap = "round"; const { x, y, r } = DOME; let hw;
    g.save(); hw = domePath(g); g.clip(); g.fillStyle = stops(g.createRadialGradient(x, y, r * 0.62, x, y, r), [0, "rgba(255,255,255,0)", 0.7, night ? "rgba(255,226,170,.10)" : "rgba(214,247,250,.20)", 1, night ? "rgba(170,215,255,.42)" : "rgba(255,255,255,.72)"]); g.fillRect(x - r, y - r, r * 2, r * 2);
    g.fillStyle = lin(x - 30, y - 40, x + 14, y + 20, [0, night ? "rgba(200,228,255,.20)" : "rgba(255,255,255,.38)", 0.5, "rgba(255,255,255,.05)", 0.51, "rgba(255,255,255,0)"]); g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.fillStyle = lin(0, 0, 0, 22, [0, "rgba(4,12,34,0)", 1, "rgba(4,12,34,.42)"]); g.fillRect(x - r, 0, r * 2, 26); g.restore();
    g.strokeStyle = night ? "rgba(214,234,255,.62)" : "rgba(255,255,255,.92)"; g.lineWidth = 5; g.beginPath(); g.arc(x, y, r - 8, 3.62, 4.42); g.stroke(); g.lineWidth = 4.4; g.beginPath(); g.arc(x, y, r - 8, 4.62, 4.68); g.stroke(); g.strokeStyle = night ? "rgba(170,215,255,.30)" : "rgba(255,255,255,.42)"; g.lineWidth = 2.6; g.beginPath(); g.arc(x, y, r - 6, -0.62, 0.10); g.stroke();
    const a = Math.asin(25 / r); g.strokeStyle = night ? "rgba(170,215,255,.75)" : "rgba(255,255,255,.85)"; g.lineWidth = 1.3; g.beginPath(); g.arc(x, y, r, Math.PI - a, TAU + a); g.stroke();
    /* the collar that holds the glass */
    const ring = (dy, lw, c) => { g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); g.ellipse(x, y + 25 + dy, hw + 1.5, 9.5, 0, 0, Math.PI); g.stroke(); }; ring(2.5, 10, "rgba(60,28,0,.35)"); ring(0, 9, lin(0, 6, 0, 26, [0, "#3E6CB6", 0.4, "#1D4587", 1, "#0A2150"])); ring(-3.7, 1.3, "rgba(214,234,255,.75)");
    for (let i = 0; i < 9; i++) { const t = 0.22 + i * (Math.PI - 0.44) / 8, bx = x + (hw + 1.5) * Math.cos(t), by = y + 25 + 9.5 * Math.sin(t); dot(g, bx, by + 0.4, 1.9, "#8F5514"); dot(g, bx, by, 1.6, "#F2B33D"); dot(g, bx - 0.4, by - 0.5, 0.7, "#FFF3D6"); }
    if (night) { g.globalCompositeOperation = "source-atop"; g.fillStyle = "rgba(4,12,34,.34)"; g.fillRect(BOX.x, 8, BOX.w, 60); g.globalCompositeOperation = "source-over"; }
}
const subSprites = (k) => { const one = (f, n) => paint(BOX.w * k, BOX.h * k, (g) => { g.scale(k, k); g.translate(-BOX.x, -BOX.y); f(g, n); }); const s = { k, body: [one(subBody, 0), one(subBody, 1)], glass: [one(subGlass, 0), one(subGlass, 1)] };
    s.wet = one((g) => { g.drawImage(s.body[0], BOX.x, BOX.y, BOX.w, BOX.h); g.drawImage(s.glass[0], BOX.x, BOX.y, BOX.w, BOX.h); g.globalCompositeOperation = "source-in"; g.fillStyle = "rgba(24,150,180,.46)"; g.fillRect(BOX.x, BOX.y, BOX.w, BOX.h); }); return s;   // its shape in water, laid over the part below the waves
};
/* The student's character as a picture, cut to the dome: head and shoulders, whatever part of them the drawing shows. */
const buddyPic = (svg, k) => new Promise((done) => {
    const box = /viewBox="([^"]+)"/.exec(svg || ""), b = box ? box[1].trim().split(/[\s,]+/).map(Number) : null; if (!b || !(b[2] > 0 && b[3] > 0)) { done(null); return; }
    const tall = b[3] / b[2] > 1.15, h = tall ? b[3] * 0.56 : b[3], w = b[2], H = 72, W = H * w / h, big = Math.ceil(H * k / h * b[3]);   // a full figure: only the top part goes in the dome
    const src = svg.replace(/^\s*<svg([^>]*)>/, (_, a) => "<svg" + a.replace(/\s(?:width|height)="[^"]*"/g, "").replace(/\sxmlns="[^"]*"/, "") + ' xmlns="http://www.w3.org/2000/svg" width="' + Math.ceil(big * b[2] / b[3]) + '" height="' + big + '">'), im = new Image();
    im.onerror = () => done(null); im.onload = () => done(paint(BOX.w * k, BOX.h * k, (g) => { g.scale(k, k); g.translate(-BOX.x, -BOX.y); domePath(g); g.clip(); const S = H / h; g.translate(DOME.x, 0); g.scale(-1, 1); g.drawImage(im, -W / 2, DOME.y - 39, W, b[3] * S);   /* turned to look where the sub is going */ }));
    im.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(src);
});

/* ---------- the sea itself ---------- */
/* Quality steps: water pixels, sharpness of the upper canvas, share of the particles, detail in the water program. */
const LEVEL = [{ px: 80000, r: 0.8, n: 0.35, q: 0 }, { px: 120000, r: 1, n: 0.6, q: 0 }, { px: 230000, r: 1.25, n: 1, q: 1 }, { px: 340000, r: 1.5, n: 1, q: 1 }];
const NS = 150, NK = 72, NL = 34, NB = 120, mod = (a, b) => ((a % b) + b) % b;   // snow, sparks, streaks, bubbles
const smooth = (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
/** host: any positioned box. o: { ft, best, reduce, seen: ids already in the student's log, quality: 0-3 to hold it (tests) }. */
export function makeSea(host, { ft = 0, best = 0, reduce = false, seen = [], quality = null } = {}) {
    const el = document.createElement("div"); el.className = "dp-sea"; el.setAttribute("aria-hidden", "true"); el.style.cssText = "position:absolute;inset:0;overflow:hidden;pointer-events:none;background:#081B45";
    const layer = () => { const c = canvas(2, 2); c.style.cssText = "position:absolute;left:0;top:0;width:100%;height:100%;display:block"; return c; };
    let wet = layer(), water = null; const top = layer(), g = top.getContext("2d"); el.append(wet, top); host.append(el);
    const heard = { tick: [], zone: [], meet: [], paint: [] }, tell = (k, v) => { const l = heard[k]; for (let i = 0; i < l.length; i++) { try { l[i](v); } catch (e) { console.error(e); } } };
    const old = new Set(seen), v = newView(), tick = { ft: 0, v: 0 };
    let W = 1, H = 1, vmin = 1, R = 1, ppf = 1, level = quality == null ? 2 : quality, dead = false, raf = 0, last = 0, T = hash("t" + ft) * 40 + 3, hot = 1, fresh = true, sized = false;
    let at = clamp(+ft || 0, 0, FLOOR), rec = +best || 0, vel = 0, V = 0, scr = at * 0.64, zone = -1, moved = false;
    const zoneAt = (f) => { let i = 0; for (let k = 1; k < ZONES.length; k++) if (f >= ZONES[k][1]) i = k; return i; }; zone = zoneAt(at);
    const lk = { x: 0.5, y: 0.45, z: 1, ax: 0.5, ay: 0.45, az: 1, bx: 0.5, by: 0.45, bz: 1, t: 1, ms: 900 }, dv = { on: false, a: 0, b: 0, t: 0, ms: 0, wait: 0, done: null, hms: 0, ha: 0, hv: 0 };
    let lead = 0, leadV = 0, hop = 0, hopV = 0, pitch = 0, pitchV = 0, turn = 1, face = 1, lean = 0, leanV = 0, wob = 0, flash = 0, spin = 0, dim = 0, quiet = 1, recHit = 0, puff = 0, pan = 0, burst = 9, fallen = 0;

    /* ---------- pictures ---------- */
    const strip = rampStrip(), dot1 = orb(32, [0, "rgba(255,255,255,1)", 0.35, "rgba(240,250,255,.75)", 1, "rgba(220,240,255,0)"]), dust = orb(32, [0, "rgba(255,248,226,1)", 0.35, "rgba(255,240,206,.7)", 1, "rgba(255,232,190,0)"]);
    const glows = [["90,255,232", "210,255,250"], ["88,170,255", "214,234,255"], ["176,140,255", "236,226,255"], ["120,255,170", "226,255,236"]].map(([c, w]) => orb(64, [0, "rgba(" + w + ",1)", 0.09, "rgba(" + c + ",.95)", 0.2, "rgba(" + c + ",.36)", 0.45, "rgba(" + c + ",.11)", 1, "rgba(" + c + ",0)"]));
    const warm = orb(128, [0, "rgba(255,240,200,.95)", 0.18, "rgba(255,220,150,.55)", 0.5, "rgba(255,200,110,.16)", 1, "rgba(255,190,90,0)"]), red = orb(48, [0, "rgba(255,214,190,1)", 0.2, "rgba(255,120,84,.8)", 1, "rgba(255,90,60,0)"]);
    const bub = paint(48, 48, (c) => { c.fillStyle = stops(c.createRadialGradient(24, 24, 8, 24, 24, 22), [0, "rgba(200,245,255,.05)", 0.7, "rgba(200,245,255,.20)", 0.92, "rgba(235,252,255,.85)", 1, "rgba(235,252,255,0)"]); c.beginPath(); c.arc(24, 24, 22, 0, TAU); c.fill(); c.strokeStyle = "rgba(255,255,255,.95)"; c.lineWidth = 3; c.lineCap = "round"; c.beginPath(); c.arc(24, 24, 14, 3.5, 4.5); c.stroke(); dot(c, 31, 32, 2, "rgba(255,255,255,.6)"); });
    const streak = paint(8, 128, (c) => { c.fillStyle = stops(c.createLinearGradient(0, 0, 0, 128), [0, "rgba(225,245,255,0)", 0.5, "rgba(235,250,255,1)", 1, "rgba(225,245,255,0)"]); c.beginPath(); c.ellipse(4, 64, 3.4, 64, 0, 0, TAU); c.fill(); });
    /* the dark as a picture, with the beam in it: nothing dark there, a little of the lit water instead */
    const shade = beamPic(256, (l, al) => { const n = 1 - l, b = l * 0.5, a = n + b, k = clamp(al, 0, 1); return [(2 * n + lerp(255, 150, k) * b) / a, (7 * n + lerp(232, 214, k) * b) / a, (20 * n + lerp(184, 235, k) * b) / a, a]; }), cable = paint(1024, 6, (c) => { c.fillStyle = stops(c.createLinearGradient(0, 0, 1024, 0), [0, "rgba(242,179,61,0)", 0.18, "rgba(242,179,61,.9)", 0.86, "rgba(255,206,110,1)", 1, "rgba(242,179,61,.25)"]); for (let x = 0; x < 1024; x += 16) { c.beginPath(); rr(c, x, 1.5, 10, 3, 1.5); c.fill(); } });
    const float = paint(120, 132, (c) => {
        c.scale(2, 2); c.fillStyle = "#16386F"; c.fillRect(28.5, 8, 3, 12); dot(c, 30, 7, 4.4, "#FFE9B4"); const b = c.createLinearGradient(0, 16, 0, 62); stops(b, [0, "#FFE092", 0.4, "#F2B33D", 1, "#A9651A"]); c.fillStyle = b; c.beginPath(); c.arc(30, 38, 20, 0, TAU); c.fill(); c.save(); c.clip(); c.fillStyle = "#FFF6DF"; c.fillRect(8, 33, 44, 10); c.fillStyle = "rgba(100,60,10,.16)"; c.fillRect(8, 39, 44, 4);
        c.fillStyle = stops(c.createRadialGradient(23, 29, 0, 23, 29, 14), [0, "rgba(255,255,255,.85)", 1, "rgba(255,255,255,0)"]); c.fillRect(8, 16, 44, 40); c.restore(); c.strokeStyle = "rgba(255,255,255,.45)"; c.lineWidth = 1; c.beginPath(); c.arc(30, 38, 19.4, 3.6, 5.6); c.stroke();
    });
    let label = null, subs = null, face1 = null, buddySvg = "", buddyN = 0;
    const writeLabel = () => { if (rec > 0) label = paint(420, 100, (c) => { const f = "'Instrument Sans', system-ui, sans-serif"; c.scale(2, 2); c.textAlign = "right"; c.textBaseline = "middle"; c.shadowColor = "rgba(2,10,32,.75)"; c.shadowBlur = 8; c.fillStyle = "#FFD98A"; c.font = "600 15px " + f; c.fillText("Your deepest", 206, 15); c.fillStyle = "#FFFFFF"; c.font = "700 17px " + f; c.fillText(Math.round(rec).toLocaleString("en-US") + " ft", 206, 36); }); };
    writeLabel(); if (rec && document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (!dead) writeLabel(); });

    /* ---------- particles: fixed lists, reused ---------- */
    const rnd = (() => { let s = 7919; return () => (s = (s * 16807) % 2147483647) / 2147483647; })(), list = (n, f) => Float32Array.from({ length: n }, f);
    const sx = list(NS, rnd), sy = list(NS, rnd), sz = list(NS, (_, i) => 0.55 + rnd() * 0.6 + (i > NS * 0.72 ? 0.75 : 0)), sr = list(NS, () => 0.0026 + rnd() * rnd() * 0.0052), sp = list(NS, () => rnd() * TAU);
    const kx = list(NK, rnd), ky = list(NK, rnd), kz = list(NK, () => 0.45 + rnd() * 1.1), kp = list(NK, () => rnd() * TAU), ks = list(NK, () => 0.35 + rnd() * 0.8), kr = list(NK, () => { const q = rnd(); return 0.006 + q * q * q * q * 0.044; });
    const lx = list(NL, rnd), ly = list(NL, rnd), lz = list(NL, () => 1.3 + rnd() * 1.7), la = list(NL, () => 0.2 + rnd() * 0.8);
    const bx = new Float32Array(NB), bf = new Float64Array(NB), br = new Float32Array(NB), bv = new Float32Array(NB), bh = new Float32Array(NB), bp = new Float32Array(NB), bl = new Float32Array(NB); let bn = 0;
    /** One bubble: x and y on the screen (px), size (px), rise (feet a second), sideways push (px a second), life (s). */
    const bubble = (x, y, r, rise, push, life) => { const i = bn; bn = (bn + 1) % NB; bx[i] = x; bf[i] = at + (y - v.sy * H) / ppf; br[i] = r; bv[i] = rise; bh[i] = push; bp[i] = Math.random() * TAU; bl[i] = life; };
    const rings = Array.from({ length: 6 }, () => ({ t: 9, d: 1, x: 0, f: 0, r: 0, a: false, sub: false }));
    const ring = (x, ft, r, d, amber, wait, sub) => { let o = rings[0]; for (const q of rings) if (q.t - q.d > o.t - o.d) o = q; o.t = -wait; o.d = d; o.x = x; o.f = ft; o.r = r; o.a = amber; o.sub = sub; };

    /* ---------- who lives where ---------- */
    let life = null, items = [], drift = [], paints = 0; const byId = new Map(), me = { shown: 0, bad: false, pos: { x: 0, y: 0, top: 0, bot: 0, wide: 0 } }; const opt = { dark: 0, quality: 1 };
    import("./depthLife.js?v=1").then((m) => {
        if (dead || typeof m.draw !== "function") return; life = m; const all = (m.LIFE || []).slice().sort((a, b) => a.ft - b.ft); let ia = 0, ip = 0;
        /* Sides take turns going down, so nothing piles up on one side; how far out comes from the name. Places sit further back and pass more slowly. */
        items = all.map((x) => { const place = x.kind === "place", n = place ? ip++ : ia++; return { id: x.id, ft: +x.ft || 0, w: +x.w || 12, place, top: x.top != null ? x.top / 100 : place ? -0.4 : -0.5, bot: x.bot != null ? x.bot / 100 : place ? 0.4 : 0.5, half: x.half ? x.half / 100 : place ? 0.5 : 0.6, side: (n % 2 ? 1 : -1) * (place ? -1 : 1), off: hash(x.id), par: place ? 0.66 + hash(x.id + "p") * 0.1 : 0.86 + hash(x.id + "p") * 0.26, ph: hash(x.id + "t") * TAU, sp: 0.10 + hash(x.id + "s") * 0.09, isNew: !old.has(x.id), met: false, bad: false, glint: 0, up: 0, low: 0, out: 0, shown: -1, pos: { x: 0, y: 0, top: 0, bot: 0, wide: 0 } }; }); items.forEach((o) => byId.set(o.id, o)); byId.set("sub", me);
        drift = (m.AMBIENT || []).flatMap((a) => Array.from({ length: Math.max(1, Math.min(6, a.n | 0)) }, (_, i) => { const h = (k) => hash(a.id + i + k); return { id: a.id, from: a.from, to: a.to, w: a.w * (0.65 + h("w") * 0.5), x: h("x"), y: h("y"), par: 0.42 + h("p") * 0.4, sp: (h("d") < 0.5 ? -1 : 1) * (0.004 + h("s") * 0.007), ph: h("t") * TAU, bad: false }; }));
    }).catch((e) => console.warn("Depth Finder: no sea life", e));

    /* ---------- size ---------- */
    function size() {
        sized = true; opt.quality = level > 0 ? 1 : 0; W = Math.max(1, el.clientWidth); H = Math.max(1, el.clientHeight); vmin = Math.min(W, H); const q = LEVEL[level]; R = Math.min(window.devicePixelRatio || 1, q.r); if (q.r < 1) R = q.r;
        const w = Math.round(W * R), h = Math.round(H * R); if (top.width !== w || top.height !== h) { top.width = w; top.height = h; }
        const s = Math.min(1, Math.sqrt(q.px / (W * H))), ww = Math.max(2, Math.round(W * s)), wh = Math.max(2, Math.round(H * s)); if (wet.width !== ww || wet.height !== wh) { wet.width = ww; wet.height = wh; }
        const k = Math.max(0.3, Math.round(subW() * 1.2 / 200 * R * 8) / 8); if (!subs || Math.abs(subs.k - k) > 0.13) { if (subs) subs.body.concat(subs.glass, subs.wet).forEach((c) => { c.width = c.height = 0; }); subs = subSprites(k); if (buddySvg) dress(); }
    }
    const subW = () => Math.max(vmin * 0.25, Math.min(136, vmin * 0.36));
    const dress = () => { const n = ++buddyN, k = subs.k; buddyPic(buddySvg, k).then((p) => { if (!dead && n === buddyN) { face1 = p; hot = Math.max(hot, 0.1); } }); };
    const watch = typeof ResizeObserver === "function" ? new ResizeObserver(() => { sized = false; hot = Math.max(hot, 0.2); }) : null; if (watch) watch.observe(el); else window.addEventListener("resize", onSize); function onSize() { sized = false; }
    const flat = () => { const c = layer(); wet.replaceWith(c); wet = c; water = flatWater(c); sized = false; };
    const lost = (e) => { e.preventDefault(); if (!dead) { water = null; flat(); } };
    try { water = glWater(wet); } catch (e) { console.warn("Depth Finder water:", e); } if (water) wet.addEventListener("webglcontextlost", lost); else flat();
    const onShow = () => { last = 0; }; document.addEventListener("visibilitychange", onShow);

    /* ---------- one step of time ---------- */
    const spring = (x, xv, to, k, c, dt) => xv + ((to - x) * k - xv * c) * dt;
    function settle(b) { at = b; vel = 0; dv.on = false; dv.hms = 0; const f = dv.done; dv.done = null; tick.ft = at; tick.v = 0; tell("tick", tick); if (f) f(true); }
    function zoneNow() { const z = zoneAt(at); if (z !== zone) { zone = z; tell("zone", { i: z, name: ZONES[z][0] }); } }
    function passed(was) { if (rec > 0 && (was - rec) * (at - rec) < 0) { recHit = 1; ring(W - Math.max(30, W * 0.05), rec, 0.16 * H, 0.9, true, 0, false); } }
    function step(dt) {
        T += reduce ? dt * 0.5 : dt; hot = Math.max(0, hot - dt);
        if (lk.t < 1) { lk.t = Math.min(1, lk.t + dt * 1000 / Math.max(1, lk.ms)); const e = smooth(lk.t); const was = lk.x; lk.x = lerp(lk.ax, lk.bx, e); const by = (lk.x - was) * W; pan += by; for (let i = 0; i < NB; i++) bx[i] += by * 0.8; lk.y = lerp(lk.ay, lk.by, e); lk.z = lerp(lk.az, lk.bz, e); }
        let nose = 0.035 * Math.sin(T * 0.53), push = 0, up2 = 0;
        if (dv.on) {
            dv.t += dt * 1000; const was = at, up = dv.b < dv.a ? -1 : 1;
            if (dv.hms) {   // in a hurry: one smooth curve from the speed it has now to rest at the same place
                const p = Math.min(1, dv.t / dv.hms), q = dv.hms / 1000, far = dv.b - dv.ha, go = dv.hv * q; at = p < 1 ? dv.ha + far * p * p * (3 - 2 * p) + go * p * (1 - p) * (1 - p) : dv.b; vel = p < 1 ? (far * 6 * p * (1 - p) + go * (1 - p) * (1 - 3 * p)) / q : 0; scr += (at - was) * H / SPAN;
                const s = Math.min(1, Math.abs(vel) / FALL); nose = up * lerp(0.10, up > 0 ? 0.95 : 0.55, ss(0.02, 0.34, s)); push = up * 0.05 * s; passed(was);
            } else if (dv.t < dv.wait) { const p = dv.t / dv.wait; up2 = -0.060 * up * Math.sin(Math.min(1, p * 1.1) * Math.PI); nose = 0.34 * p * up; vel = 0; }   // the breath before it goes: a small lift, the nose already dipping
            else {
                const run = dv.ms - dv.wait, p = (dv.t - dv.wait) / run, far = (dv.b - dv.a) * 1000 / run; at = dv.a + (dv.b - dv.a) * read(GO, p); vel = p < 1 ? far * read(HOW, p) : 0; scr += (at - was) * H / SPAN;
                /* The camera is on a spring behind the sub: as it drops away the sub falls down the picture, and when it brakes the picture catches up and it rises. That is the feeling in the stomach. */
                const s = Math.min(1, Math.abs(vel) / FALL), gain = far * (read(HOW, p + 60 / run) - read(HOW, p - 60 / run)) / 0.12; nose = up * lerp(0.10, up > 0 ? 1.08 : 0.55, ss(0.02, 0.34, s)) * (1 - 0.35 * ss(500, 2600, -gain * up)); push = clamp(gain / 2300, -1, 1.2) * 0.135 + up * 0.03 * s; const gap = Math.abs(at - dv.a) / SPAN * 0.8; if (push * up > gap) push = gap * up;   // never further than it has fallen, or the water would seem to run backward
                passed(was);
            }
            if (dv.hms || dv.t >= dv.wait) {
                tick.ft = at; tick.v = vel; tell("tick", tick); zoneNow(); if (dead) return;
                if (dv.t >= (dv.hms || dv.ms)) { settle(dv.b); zoneNow(); hot = 2.6; burst = 0; flash = Math.max(flash, 0.12); }
            }
        }
        V = clamp(vel / FALL, -1, 1); const sub = Math.min(dt, 0.033), n = Math.ceil(dt / sub - 1e-6);
        for (let i = 0; i < n; i++) { leadV = spring(lead, leadV, push, 42, 5.4, sub); lead += leadV * sub; hopV = spring(hop, hopV, up2, 130, 15, sub); hop += hopV * sub; pitchV = spring(pitch, pitchV, nose, 52, 6.6, sub); pitch += pitchV * sub; leanV = spring(lean, leanV, clamp(-leadV * 26 - pitchV * 1.6, -5, 5), 90, 9, sub); lean += leanV * sub; }
        if (lk.bx > 0.6) face = -1; else if (lk.bx < 0.4) face = 1; turn += (face - turn) * Math.min(1, dt * 5.5);
        wob *= Math.exp(-dt * 2.6); flash *= Math.exp(-dt * 2.2); dim *= Math.exp(-dt * 3.4); recHit *= Math.exp(-dt * 1.4); quiet += ((dv.on ? 0 : 1) - quiet) * Math.min(1, dt * 2.2); burst += dt; fallen += dt * v.pl[8] * (reduce ? 0.4 : 1); spin += dt * (5 + Math.abs(V) * 60 + (dv.on ? 14 : 0));
    }
    function look3(dt) {
        const wz = (1 + (lk.z - 1) * 0.35) * (1 - (reduce ? 0 : 0.21 * ss(0.03, 0.85, Math.abs(V)))), calm = reduce ? 0.35 : 1; ppf = H * wz / SPAN;
        v.T = T; v.A = W / H; v.Sx = Math.min(SUN, v.A * 0.28); v.S = SPAN / wz; v.At = at; v.V = reduce ? 0 : V; v.K = darkAt(at); v.Q = LEVEL[level].q; v.sy = lk.y + lead; v.Top = at - v.sy * v.S; v.Ys = v.sy - at / v.S; v.Hz = HORIZON * (1 - ss(0, 420, at) * 0.96); v.Flash = flash;
        let i = 1; while (i < PLACE.length - 1 && at > PLACE[i][0]) i++; const a0 = PLACE[i - 1], b0 = PLACE[i], m0 = clamp((at - a0[0]) / (b0[0] - a0[0]), 0, 1); for (let j = 0; j < 13; j++) v.pl[j] = a0[j + 1] + (b0[j + 1] - a0[j + 1]) * m0;
        v.Fd = at < LIP ? LIP : FLOOR; v.Wl = at > 17900 ? 1 : at > 13100 ? 2 : at > 4400 && at < 11000 ? 3 : 0;   // rock on both sides, on the left, on the right
        v.bur = burst * 0.62; v.bus = reduce ? 0 : 0.9 * Math.exp(-burst * 1.15) * ss(0, 0.12, burst) * ss(2300, 3600, at) * (1 - 0.55 * ss(9000, 14000, at));
        const afloat = 1 - ss(10, 170, at), wx = (lk.x * W - W / 2) / H, k = subW() * lk.z / 200, sway = (1 - afloat) * calm; v.k = k; v.sxp = lk.x * W + (Math.sin(T * 0.37) * 0.010 + Math.sin(T * 0.23 + 2) * 0.006) * H * sway + Math.sin(T * 27) * wob * 7 + (reduce ? 0 : Math.sin(T * 47) * ss(0.35, 1, Math.abs(V)) * 0.0022 * H);
        v.syp = v.sy * H + (hop + Math.sin(T * 0.86) * 0.0085 * sway + wave(wx, T) * 1.5 * afloat * calm) * H - 6 * k * afloat; v.sx = (v.sxp - W / 2) / H;
        v.rot = pitch + (wave(wx + 0.03, T) - wave(wx - 0.03, T)) * 7 * afloat * calm + Math.sin(T * 0.71 + 1) * 0.022 * sway + Math.sin(T * 21) * wob * 0.13;
        const c = Math.cos(v.rot), s = Math.sin(v.rot), f = turn; v.lx = v.sxp + (LAMP.x * c - LAMP.y * s) * k * f; v.ly = v.syp + (LAMP.x * s + LAMP.y * c) * k; v.px = (v.lx - W / 2) / H; v.py = v.ly / H;
        const a = Math.PI / 2 - f * (Math.PI / 2 - clamp(v.rot + AIM, -0.4, 1.48)); v.aim = a; v.mx = Math.cos(a); v.my = Math.sin(a); v.Lamp = ss(620, 2700, at) * (1 - dim * 0.75 * (0.6 + 0.4 * Math.sin(T * 60))) * (1 + flash * 0.5);
    }
    /* Light from the headlight at a point on the screen, 0 to 1: for snow and bubbles. */
    const litAt = (x, y) => { const dx = (x - v.lx) / H, dy = (y - v.ly) / H, al = dx * v.mx + dy * v.my; let b = Math.exp(-(dx * dx + dy * dy) * 40) * 0.45; if (al > 0) { const e = 1 - Math.abs(dx * v.my - dy * v.mx) / (0.012 + al * 0.34); if (e > 0) b += e * e * (3 - 2 * e) * Math.exp(-al * 1.5); } return b * v.Lamp; };

    /* ---------- painting the upper canvas ---------- */
    /* The parts of the screen painted this frame, as a few boxes that don't overlap, so the light below is laid once and only there. */
    const BX = new Float32Array(64); let bxN = 0;
    function box(a, b, c, d) {
        a = Math.max(0, a); b = Math.max(0, b); c = Math.min(W, c); d = Math.min(H, d); if (c <= a || d <= b) return;
        for (let i = 0; i < bxN; i++) { const k = i * 4; if (a < BX[k + 2] && c > BX[k] && b < BX[k + 3] && d > BX[k + 1]) { a = Math.min(a, BX[k]); b = Math.min(b, BX[k + 1]); c = Math.max(c, BX[k + 2]); d = Math.max(d, BX[k + 3]); bxN--; BX.copyWithin(k, bxN * 4, bxN * 4 + 4); i = -1; } }
        if (bxN < 16) { const k = bxN++ * 4; BX[k] = a; BX[k + 1] = b; BX[k + 2] = c; BX[k + 3] = d; }
    }
    const plain = () => { g.setTransform(R, 0, 0, R, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; };
    function one(o, x, y, px, flip, t) { g.setTransform(R * flip, 0, 0, R, x * R, y * R); g.globalAlpha = hush(x, y); try { life.draw(g, o.id, t, px, opt); } catch (e) { o.bad = true; console.warn("Depth Finder: " + o.id, e); } g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; }
    /* Water between us and what was just painted: its own color over it (mist), then the dark, with the headlight's beam left open in it. */
    function sink(mist, dark) {
        plain(); g.globalCompositeOperation = "source-atop"; const r = 2.2 * H;
        for (let i = 0; i < bxN; i++) {
            const k = i * 4, X = Math.floor(BX[k]), Y = Math.floor(BX[k + 1]), w = Math.ceil(BX[k + 2]) - X, h = Math.ceil(BX[k + 3]) - Y;
            if (mist > 0.03) { const s0 = clamp((v.Top + Y / H * v.S) / PER, 0, strip.height - 2); g.globalAlpha = mist; g.drawImage(strip, 0, s0, 1, Math.max(1, Math.min(strip.height - s0, h / H * v.S / PER)), X, Y, w, h); }
            if (dark > 0.02) { g.save(); g.beginPath(); g.rect(X, Y, w, h); g.clip(); g.globalAlpha = dark; g.translate(v.lx, v.ly); g.rotate(v.aim); g.drawImage(shade, -r, -r, r * 2, r * 2); g.restore(); }
        }
        plain();
    }
    /* Behind the words (left of the sub on a wide screen, under it on a phone) everything steps back a little, until the next dive. */
    const hush = (x, y) => 1 - quiet * (W > H ? ss(0.58, 0.70, lk.x) * (1 - ss(0.30, 0.47, x / W)) * 0.6 : ss(0.14, 0.30, y / H - v.sy) * 0.55);
    /* How tall and wide an animal really is, read once off a small picture of it: a caption has to sit next to the fish, not next to the box it swims in. */
    let ruler = null; const RULE = { dark: 0, quality: 0 };
    function gauge(o) {
        o.up = o.top; o.low = o.bot; o.out = 0.5; if (o.place) return; const n = 128, px = 80; if (!ruler) ruler = canvas(n, n).getContext("2d", { willReadFrequently: true });
        ruler.setTransform(1, 0, 0, 1, 0, 0); ruler.globalAlpha = 1; ruler.globalCompositeOperation = "source-over"; ruler.clearRect(0, 0, n, n); ruler.setTransform(1, 0, 0, 1, n / 2, n / 2);
        try { life.draw(ruler, o.id, o.ph, px, RULE); const d = ruler.getImageData(0, 0, n, n).data; let a = n, b = -1, c = 0; for (let i = 3, k = 0; i < d.length; i += 4, k++) if (d[i] > 90) { const x = Math.abs(k % n - n / 2), y = (k / n) | 0; if (y < a) a = y; if (y > b) b = y; if (x > c) c = x; } if (b > a) { o.up = (a - n / 2) / px; o.low = (b + 1 - n / 2) / px; o.out = Math.min(0.7, c / px); } } catch { /* the box will do */ }
    }
    function creatures(place) {
        const K = v.K, skin = v.Ys * H, aside = W > H ? quiet * ss(0.58, 0.70, lk.x) : 0;   // words on the left: what's on that side comes in closer to the sub
        for (let i = 0; i < items.length; i++) {
            const o = items[i]; if (o.place !== place || o.bad) continue; const px = Math.min(o.w, W < H && !place ? 62 : 200) * vmin / 100 * Math.min(1, 0.35 + 0.65 * lk.z), up = o.top * px, down = o.bot * px; let y = v.sy * H + (o.ft - at) * ppf * o.par; if (o.ft > 0 && o.ft < 1300 && y + up < skin + 8) y = skin + 8 - up;
            if (y + down < 0 || y + up > H) continue; const free = (subW() * lk.z + px) * 0.44; let d = lerp(place ? 0.13 : 0.17, place ? 0.27 : 0.35, o.off) * W, flip = 1; if (!place && d < free) d = free;
            let x = clamp(lk.x * W + o.side * d, px * (place ? 0.12 : 0.30), W - px * (place ? 0.12 : 0.22));
            if (aside > 0.01) { const lo = W * (0.52 + o.off * 0.08) + px * (place ? 0.20 : 0.34); x = Math.max(x, (place ? lo : Math.min(lo, lk.x * W - free)) * aside); }
            if (!place) { const a = o.ph + T * o.sp; x += Math.sin(a) * Math.min(W * 0.05, px * 0.5); y += Math.cos(a * 1.7) * px * 0.07; flip = clamp(Math.cos(a) * 6, -1, 1); if (Math.abs(flip) < 0.14) flip = flip < 0 ? -0.14 : 0.14; }
            opt.dark = darkAt(o.ft); if (o.glint > 0.02) { o.glint -= 0.012; plain(); g.globalAlpha = Math.sin(o.glint * Math.PI) * 0.22; g.drawImage(warm, x - px * 0.85, y - px * 0.6, px * 1.7, px * 1.2); g.globalAlpha = 1; } one(o, x, y, px, flip, T + o.ph); box(x - o.half * px, y + up, x + o.half * px, y + down);
            if (!o.out) gauge(o); o.shown = paints; o.pos.x = x / W; o.pos.y = y / H; o.pos.top = (y + o.up * px) / H; o.pos.bot = (y + o.low * px) / H; o.pos.wide = 2 * o.out * px / W;
            if (moved && !o.met && Math.abs(y - v.sy * H) < H * (dv.on ? 0.25 : 0.36) && y > H * 0.06 && y < H * 0.94 && x > 0 && x < W) { o.met = true; if (o.isNew) o.glint = 1; tell("meet", { id: o.id, x: x / W, y: y / H }); if (dead) return; }
        }
        if (place && K < 0.96) sink(0.30 * (1 - K * 0.4), 0);
    }
    function small() {
        const n = LEVEL[level].n; opt.dark = v.K;
        for (let i = 0; i < drift.length; i++) {
            const o = drift[i]; if (o.bad || (i % 3 === 2 && n < 1)) continue; const px = o.w * vmin / 100, hh = H * 1.5 + px, y = mod(o.y * hh - scr * o.par, hh) - px * 0.5, d = at + (y - v.sy * H) / ppf, edge = Math.max(60, (o.to - o.from) * 0.06), a = ss(o.from - 1, o.from + edge, d) * (1 - ss(o.to - edge, o.to + 1, d)); if (a < 0.03 || y > H + px * 0.5 || y - px * 0.3 < v.Ys * H) continue;
            const x = mod(o.x * (W + px * 2) + T * o.sp * W, W + px * 2) - px; g.globalAlpha = a * (0.8 - 0.28 * v.K + 0.5 * litAt(x, y)) * hush(x, y); g.setTransform(R * (o.sp < 0 ? -1 : 1), 0, 0, R, x * R, y * R); try { life.draw(g, o.id, T + o.ph, px, opt); } catch (e) { o.bad = true; } g.globalAlpha = 1; g.globalCompositeOperation = "source-over";
        }
    }
    function snow(front) {
        const n = Math.round(NS * LEVEL[level].n), hh = H * 1.12, ww = W * 1.06, blur = reduce ? 0 : Math.abs(vel) * ppf / 60, day = 0.30 * (1 - v.K), K = v.K, skin = v.Ys * H, many = v.pl[6], big = v.pl[7] * vmin, seen0 = 0.045 * K * many, lit0 = 1.25 * Math.min(1.4, 0.6 + 0.4 * many);
        for (let i = 0; i < n; i++) {
            const z = sz[i], near = z > 1.25; if (near !== front) continue; const y = mod(sy[i] * hh - scr * z + fallen * z, hh) - H * 0.06, x = mod(sx[i] * ww + pan * z * 0.5 + Math.sin(T * 0.31 + sp[i]) * 9 * z, ww) - W * 0.03; if (y < skin + 4) continue;
            const l = K > 0.05 ? litAt(x, y) : 0, s = Math.max(1.4, sr[i] * big * z), len = s + blur * z * 0.8; let a = (day + seen0 + l * lit0) * (0.75 + 0.25 * Math.sin(T * 1.7 + sp[i] * 3)) / (1 + (len / s - 1) * 0.06); if (a < 0.02) continue; g.globalAlpha = a > 1 ? 1 : a; g.drawImage(l > 0.05 ? dust : dot1, x - s, y - len, s * 2, len * 2);
        }
        if (!front || reduce) { g.globalAlpha = 1; return; }
        const q = ss(0.05, 0.5, Math.abs(V)); if (q > 0.01) { const m = Math.round(NL * LEVEL[level].n), h2 = H * 1.9; for (let i = 0; i < m; i++) { const z = lz[i], y = mod(ly[i] * h2 - scr * z, h2) - H * 0.45, x = lx[i] * W, len = H * (0.012 + 0.15 * V * V) * z * (0.35 + la[i] * 0.65); if (y - len < skin) continue; g.globalAlpha = q * la[i] * (0.44 - 0.16 * K); g.drawImage(streak, x - 0.9 * z, y - len, 1.8 * z, len * 2); } }
        g.globalAlpha = 1;
    }
    /* Living sparks in the dark. They answer the sub: brighter close to it, brighter still when it rushes by. Green and teal under the last daylight, blue and violet further down, green again in the trench. */
    const HUES = [[0, 6000, 0, 3, 0, 1], [6000, 9800, 1, 2, 0, 1], [9800, 19700, 1, 0, 1, 2], [19700, 26500, 0, 1, 0, 1], [26500, 40000, 3, 0, 3, 0]];
    function sparks() {
        const K = ss(2300, 4300, at) * v.pl[12]; if (K < 0.02) return; const n = Math.round(NK * LEVEL[level].n), hh = H * 1.2, ww = W * 1.08, blur = reduce ? 0 : Math.abs(vel) * ppf / 60; g.globalCompositeOperation = "lighter";
        for (let i = 0; i < n; i++) {
            const z = kz[i], y = mod(ky[i] * hh - scr * z + Math.sin(T * 0.21 + kp[i]) * 14, hh) - H * 0.1, x = mod(kx[i] * ww + pan * z * 0.5 + Math.sin(T * 0.17 + kp[i] * 2) * 22, ww) - W * 0.04, dx = (x - v.sxp) / H, dy = (y - v.syp) / H, near = Math.exp(-(dx * dx + dy * dy) * 9); let p = Math.sin(T * ks[i] + kp[i]); p = p > 0 ? p * p : 0; const a = K * Math.min(1, 0.10 + p * 0.8 + near * (0.25 + Math.abs(V) * 0.9)), s = kr[i] * vmin * z * (0.8 + 0.4 * p), len = s + blur * z * 0.7; if (a < 0.02) continue;
            g.globalAlpha = a / (1 + (len / s - 1) * 0.10); let b = 0; while (b < 4 && at + i * 30 >= HUES[b][1]) b++; g.drawImage(glows[HUES[b][2 + (i & 3)]], x - s, y - len, s * 2, len * 2);
        }
        g.globalCompositeOperation = "source-over"; g.globalAlpha = 1;
    }
    function bubbles(dt) {
        const K = v.K, skin = v.Ys * H;
        for (let i = 0; i < NB; i++) {
            if (bl[i] <= 0) continue; bl[i] -= dt; bf[i] -= bv[i] * dt; bx[i] += bh[i] * dt; bh[i] *= Math.exp(-dt * 1.8); const y = v.sy * H + (bf[i] - at) * ppf, x = bx[i] + Math.sin(T * 3 + bp[i]) * br[i] * 0.6; if (y < -30 || y < skin + 2) { bl[i] = 0; continue; } if (y > H + 30) continue;
            const r = br[i], a = Math.min(1, bl[i] * 2.5) * (lerp(0.85, 0.36, K) + (K > 0.05 ? litAt(x, y) : 0) + flash * 0.5); g.globalAlpha = a > 1 ? 1 : a; g.drawImage(bub, x - r, y - r, r * 2, r * 2);
        }
        g.globalAlpha = 1;
    }
    function record() {
        if (!(rec > 0)) return; const y = v.sy * H + (rec - at) * ppf; if (y < -70 || y > H + 70) return; const e = Math.sin(T * 1.1) * 3 * (reduce ? 0.3 : 1), x = W - Math.max(30, W * 0.05), k = clamp(vmin / 768, 0.62, 1.1); g.globalAlpha = Math.min(1, 0.62 + recHit); g.drawImage(cable, 0, y - 3 - recHit * 2, W, 6 + recHit * 4); g.globalAlpha = 1;
        g.globalCompositeOperation = "lighter"; const gl = 46 * k * (1 + recHit), b = 0.35 + 0.35 * Math.sin(T * 2.2) + recHit * 0.4; g.globalAlpha = clamp(b, 0.1, 1); g.drawImage(warm, x - gl, y + e - 31 * k - gl, gl * 2, gl * 2); g.globalCompositeOperation = "source-over"; g.globalAlpha = 1; g.drawImage(float, x - 30 * k, y + e - 38 * k, 60 * k, 66 * k); if (label) g.drawImage(label, x - 36 * k - 210 * k, y - 52 * k, 210 * k, 50 * k);
    }
    function ringsNow(dt) {
        for (let i = 0; i < rings.length; i++) {
            const o = rings[i]; if (o.t >= o.d) continue; o.t += dt; if (o.t <= 0 || o.t >= o.d) continue; const p = o.t / o.d, r = o.r * (0.22 + 0.78 * (1 - Math.pow(1 - p, 3)));
            g.strokeStyle = o.a ? "#FFCF70" : "#CDEFFF"; g.lineWidth = 1 + 2 * (1 - p); g.globalAlpha = (1 - p) * 0.6; g.beginPath(); g.arc(o.sub ? v.sxp : o.x, o.sub ? v.syp : v.sy * H + (o.f - at) * ppf, r, 0, TAU); g.stroke();
        }
        g.globalAlpha = 1;
    }
    function ship() {
        const k = v.k, K = v.K, s = subs, f = Math.abs(turn) < 0.10 ? (turn < 0 ? -0.10 : 0.10) : turn, c = Math.cos(v.rot) * R, n = Math.sin(v.rot) * R, w = BOX.w * k, h = BOX.h * k, x = BOX.x * k, y = BOX.y * k; if (!s) return;
        const lamp = Math.max(K, flash);
        if (lamp > 0.02) { g.globalCompositeOperation = "lighter"; g.globalAlpha = Math.min(1, 0.30 * K + flash * 0.6); const q = 112 * k * (1 + flash * 0.4); g.setTransform(R, 0, 0, R, 0, 0); g.drawImage(warm, v.sxp + DOME.x * k * f - q, v.syp - 14 * k - q, q * 2, q * 2); g.globalCompositeOperation = "source-over"; g.globalAlpha = 1; }
        g.setTransform(c * f, n, -n * f, c, v.sxp * R, v.syp * R);
        /* the propeller: three blades seen from the side, a blur at speed */
        const fast = ss(0.02, 0.25, Math.abs(V)); g.fillStyle = K > 0.5 ? "#7A5222" : "#E3A438"; for (let i = 0; i < 3; i++) { const a = Math.cos(spin + i * TAU / 3), l = 27 * k * a; g.globalAlpha = 1 - 0.55 * fast; g.beginPath(); g.ellipse(-110 * k, 17.5 * k + l * 0.52, 3.6 * k, Math.max(3 * k, Math.abs(l) * 0.56), 0, 0, TAU); g.fill(); }
        if (fast > 0.02) { g.globalAlpha = 0.40 * fast; g.fillStyle = "#FFE9B4"; g.beginPath(); g.ellipse(-110 * k, 17.5 * k, 5.5 * k, 29 * k, 0, 0, TAU); g.fill(); } g.globalAlpha = 1; g.fillStyle = K > 0.5 ? "#2A3E6C" : "#3A66AE"; g.beginPath(); g.ellipse(-111 * k, 17.5 * k, 5 * k, 5.5 * k, 0, 0, TAU); g.fill();
        g.drawImage(s.body[0], x, y, w, h); if (K > 0.01) { g.globalAlpha = K; g.drawImage(s.body[1], x, y, w, h); g.globalAlpha = 1; } if (face1) g.drawImage(face1, x - lean * 0.35 * k, y + (Math.sin(T * 1.9) * 0.5 + Math.abs(lean) * 0.12) * k, w, h);
        if (K < 0.99) { g.globalAlpha = 1 - K; g.drawImage(s.glass[0], x, y, w, h); } if (K > 0.01) { g.globalAlpha = K; g.drawImage(s.glass[1], x, y, w, h); } g.globalAlpha = 1;
        g.globalCompositeOperation = "lighter"; const bk = Math.pow(0.5 + 0.5 * Math.sin(T * 2.4), 6), q = 17 * k; g.globalAlpha = Math.min(1, (0.25 + 0.75 * K) * bk + flash); g.drawImage(red, -75.5 * k - q, -40 * k - q, q * 2, q * 2);
        const lq = 40 * k * (1 + flash * 0.8); g.globalAlpha = Math.min(1, 0.18 + 0.82 * v.Lamp + flash); g.drawImage(warm, 92 * k - lq, 31 * k - lq, lq * 2, lq * 2); plain();
    }
    /* Afloat: the water in front of the hull, a bright line where air meets sea, foam around the sub. */
    function surface() {
        const skin = v.Ys * H; if (skin < -20 || skin > H + 20) return; const st = Math.max(14, W / 56), hull = 124 * v.k, afloat = Math.abs(skin - v.syp) < 90 * v.k;
        if (afloat && subs) { g.save(); g.beginPath(); g.moveTo(v.sxp - hull, v.syp + hull); for (let x = v.sxp - hull; x <= v.sxp + hull; x += 8) g.lineTo(x, skin + wave((x - W / 2) / H, T) * H + 2); g.lineTo(v.sxp + hull, v.syp + hull); g.clip(); const c = Math.cos(v.rot) * R, n = Math.sin(v.rot) * R; g.setTransform(c * turn, n, -n * turn, c, v.sxp * R, v.syp * R); g.drawImage(subs.wet, BOX.x * v.k, BOX.y * v.k, BOX.w * v.k, BOX.h * v.k); g.restore(); }
        g.beginPath(); for (let x = -st; x <= W + st; x += st) { const y = skin + wave((x - W / 2) / H, T) * H; if (x < 0) g.moveTo(x, y); else g.lineTo(x, y); } g.strokeStyle = "#F4FFFE"; g.lineWidth = Math.max(2.2, 1.1 * W / wet.width); g.globalAlpha = 0.7; g.stroke(); g.strokeStyle = "#0B7F9C"; g.lineWidth = 5; g.globalAlpha = 0.10; g.stroke(); g.globalAlpha = 1;
        if (afloat) for (let i = 0; i < 7; i++) { const q = (i - 3) / 3, x = v.sxp + q * 84 * v.k + Math.sin(T * 1.3 + i * 2) * 4, y = skin + wave((x - W / 2) / H, T) * H, a = (26 + 14 * Math.sin(T * 1.1 + i * 1.9)) * v.k; g.globalAlpha = 0.72; g.drawImage(dot1, x - a, y - 4.5 * v.k, a * 2, 9 * v.k); } g.globalAlpha = 1;
    }
    /** The sub's own place, for where("sub"): a tilted hull needs a taller, narrower box. */
    function mine() { const p = me.pos, k = v.k, c = Math.abs(Math.cos(v.rot)), s = Math.abs(Math.sin(v.rot)), h = (72 * c + 108 * s) * k; me.shown = paints; p.x = v.sxp / W; p.y = v.syp / H; p.top = (v.syp - h) / H; p.bot = (v.syp + h) / H; p.wide = (216 * c + 144 * s) * k / W; }
    /* Breath and wake. */
    function breathe(dt) {
        const k = v.k, f = turn, c = Math.cos(v.rot), s = Math.sin(v.rot), tx = v.sxp + (-108 * c - 17 * s) * k * f, ty = v.syp + (-108 * s + 17 * c) * k, sp1 = Math.abs(V);
        if (dv.on && !reduce) { puff += dt * (dv.t < dv.wait ? 60 : 16 + 110 * sp1); while (puff > 1) { puff--; const tail = Math.random() < 0.6, a = Math.random(); bubble((tail ? tx : v.sxp + (a - 0.5) * 150 * k) + (Math.random() - 0.5) * 22 * k, (tail ? ty : v.syp - 24 * k) + (Math.random() - 0.5) * 26 * k, (1.8 + Math.random() * Math.random() * 10) * Math.max(0.62, k), 90 + Math.random() * 190, (Math.random() - 0.5) * 60, 1.4 + Math.random() * 1.3); } return; }
        puff += dt * (at > 40 ? 0.42 : 0); if (puff > 1) { puff = 0; const n = 2 + ((Math.random() * 3) | 0); for (let i = 0; i < n; i++) bubble(v.sxp + (-46 + Math.random() * 8) * k * f, v.syp - (56 + i * 8) * k, (2 + Math.random() * 4) * Math.max(0.7, k), 70 + Math.random() * 40 + i * 12, (Math.random() - 0.5) * 12, 4.5); }
    }
    function draw(dt) {
        paints++; look3(dt); mine(); water.paint(v); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.clearRect(0, 0, top.width, top.height); plain();
        if (life) { bxN = 0; creatures(true); if (dead) return; creatures(false); if (dead) return; if (v.K > 0.05) sink(0, v.K * 0.40); small(); }
        plain(); record(); sparks(); snow(false); bubbles(dt); ringsNow(dt); ship(); surface(); snow(true); breathe(dt); tell("paint", tick);
    }

    /* ---------- the loop, and keeping up ---------- */
    let seenAt = 0, gaps = 0, gapN = 0, cost = 0, fps = 60, skip = 40, slow = 0, same = 0, set = quality != null;
    function meter(now, ms) {
        const d = now - seenAt; seenAt = now; if (d > 0 && d < 250) { gaps += d; gapN++; } if (ms >= 0) cost += (ms - cost) * 0.08; if (skip > 0) { skip--; gaps = gapN = 0; return; }
        if (gapN >= 50) { const avg = gaps / gapN; fps = Math.round(1000 / avg); gaps = gapN = 0; if (set || (avg < 22 && cost < 11)) return;
            /* Late frames: one step down. If two steps bring nothing and the work here is small, the screen itself is slow (a phone saving power): go back up and leave it. */
            same = slow && avg > slow * 0.92 ? same + 1 : 0; slow = avg; if (same > 1 && cost < 7) { level = 2; set = true; } else if (level > 0) level--; else set = same > 1; sized = false; skip = 30; }
    }
    function frame(now) {
        if (dead) return; raf = requestAnimationFrame(frame); const busy = dv.on || hot > 0 || lk.t < 1, gap = now - last;
        if (last && !busy && gap < 30) { meter(now, -1); return; }   // standing still: every other frame is plenty
        const dt = last ? clamp(gap / 1000, 0.001, 0.1) : 0.016; last = now; if (!sized) size(); const t0 = performance.now(); step(dt); if (dead) return; draw(dt); if (dead) return; meter(now, performance.now() - t0);
        if (fresh) { fresh = false; zoneNow(); }
    }
    raf = requestAnimationFrame(frame);
    const wake = (s) => { hot = Math.max(hot, s); };

    const sea = {
        el,
        set(f) { f = clamp(+f || 0, 0, FLOOR); if (dv.on) settle(dv.b); scr += (f - at) * H / SPAN; at = f; vel = V = 0; for (let i = 0; i < NB; i++) bl[i] = 0; zoneNow(); wake(0.3); },
        dive(to, { ms } = {}) {
            to = clamp(+to || 0, 0, FLOOR); if (dv.on) settle(at); moved = true;
            if (reduce) return fade(to, ms || 500);
            return new Promise((done) => { dv.a = at; dv.b = to; dv.t = 0; dv.ms = Math.max(200, ms || diveMs(to - at)); dv.wait = Math.min(330, dv.ms * 0.2); dv.done = done; dv.hms = 0; dv.on = true; plot(dv.ms - dv.wait); wake(1); if (at < 60) splash(); });
        },
        /** A dive that is on goes to its end in about ms from now, with no stop and no jump; its promise resolves as usual. Nothing happens when no dive is on.
            At that speed things can go by between two frames, so "meet" may not come for each one. */
        hurry(ms = 420) { if (!dv.on || dv.hms || (dv.ms - dv.t) <= ms) return; const d = Math.abs(dv.b - at), v0 = Math.abs(vel); dv.ha = at; dv.hv = vel; dv.t = 0; dv.hms = Math.max(60, v0 * ms / 1000 > 2.6 * d ? 2600 * d / v0 : ms); wake(1); },
        look(o = {}, ms = 900) { lk.ax = lk.x; lk.ay = lk.y; lk.az = lk.z; if (o.x != null) lk.bx = clamp(+o.x, 0, 1); if (o.y != null) lk.by = clamp(+o.y, 0, 1); if (o.zoom != null) lk.bz = clamp(+o.zoom, 0.3, 2); if (reduce && !fresh && ms > 0 && Math.abs(lk.bx - lk.x) + Math.abs(lk.by - lk.y) > 0.02) { ghost(350); ms = 0; } lk.ms = ms; lk.t = 0; if (fresh || !(ms > 0)) { lk.t = 1; lk.x = lk.bx; lk.y = lk.by; lk.z = lk.bz; if (fresh) turn = face = lk.bx > 0.6 ? -1 : 1; } wake(0.2); },
        buddy(s) { buddySvg = String(s || ""); if (subs) dress(); },
        best(f) { rec = Math.max(0, +f || 0); label = null; writeLabel(); wake(0.1); },
        miss() { wob = reduce ? 0 : 1; dim = reduce ? 0.5 : 1; wake(1.6); for (let i = 0; i < (reduce ? 5 : 16); i++) bubble(v.sxp + (Math.random() - 0.5) * 130 * v.k, v.syp - (10 + Math.random() * 40) * v.k, (3 + Math.random() * 7) * Math.max(0.65, v.k), 60 + Math.random() * 110, (Math.random() - 0.5) * 110, 1.8 + Math.random()); },
        cheer(tier = 1) {
            const n = clamp(tier | 0, 1, 3), a = reduce ? 0.5 : 1; flash = (0.35 + 0.25 * n) * a; wake(2.4); for (let i = 0; i < n; i++) ring(0, 0, (0.26 + 0.13 * i) * H, 1.1 + 0.2 * i, i % 2 === 0, i * 0.18, true); if (reduce) return; pitchV -= 0.5 * n;
            const m = [10, 22, 40][n - 1]; for (let i = 0; i < m; i++) { const q = i / m * TAU, r = 96 * v.k; bubble(v.sxp + Math.cos(q) * r, v.syp + Math.sin(q) * r * 0.62, (2.4 + (i % 3) * 1.6) * Math.max(0.65, v.k), 40 - Math.sin(q) * 90, Math.cos(q) * (90 + 60 * n), 1.5 + (i % 4) * 0.2); }
        },
        on(name, f) { if (heard[name] && typeof f === "function") heard[name].push(f); return sea; },
        /** Where a creature or place is on the screen in the frame just painted: { x, y } of its middle, its top and bottom edge and its width,
            as shares of the screen; null when its middle is off the screen. One object per id, kept up to date, so read it, don't keep it. "sub" is the submarine. */
        where(id) { const o = byId.get(id); return o && o.shown === paints && !o.bad && o.pos.x >= 0 && o.pos.x <= 1 && o.pos.y >= 0 && o.pos.y <= 1 ? o.pos : null; },
        state: () => ({ ft: at, diving: dv.on, fps, quality: level, cost: Math.round(cost * 100) / 100, water: water ? water.kind : "none" }),
        destroy() {
            if (dead) return; dead = true; cancelAnimationFrame(raf); if (watch) watch.disconnect(); else window.removeEventListener("resize", onSize); document.removeEventListener("visibilitychange", onShow); wet.removeEventListener("webglcontextlost", lost); if (dv.done) { const f = dv.done; dv.done = null; f(false); } if (water) water.free();
            heard.tick = heard.zone = heard.meet = heard.paint = []; [wet, top, ruler && ruler.canvas, strip, shade, dot1, dust, warm, red, bub, streak, cable, float, label, face1, ...glows, ...(subs ? subs.body.concat(subs.glass, subs.wet) : [])].forEach((c) => { if (c) c.width = c.height = 0; }); items = []; byId.clear(); drift = []; life = null; el.remove();
        }
    };
    function splash() { for (let i = 0; i < 26; i++) bubble(v.sxp + (Math.random() - 0.5) * 210 * v.k, v.syp + (14 + Math.random() * 46) * v.k, (2 + Math.random() * 7) * Math.max(0.65, v.k), 20 + Math.random() * 70, (Math.random() - 0.5) * 150, 0.9 + Math.random()); }
    /* Reduced motion: the picture of here fades out over the picture of there. */
    function ghost(ms) {
        if (!sized || fresh) return Promise.resolve(!dead); const c = layer(); c.width = top.width; c.height = top.height; const q = c.getContext("2d"); water.paint(v); q.drawImage(wet, 0, 0, c.width, c.height); q.drawImage(top, 0, 0); el.append(c);
        return new Promise((done) => { const end = () => { c.width = c.height = 0; c.remove(); done(!dead); }, a = c.animate && c.isConnected ? c.animate([{ opacity: 1 }, { opacity: 0 }], { duration: ms, easing: "ease-in-out", fill: "forwards" }) : null; if (a) a.onfinish = a.oncancel = end; else setTimeout(end, ms); });
    }
    function fade(to, ms) { const over = ghost(ms); scr += (to - at) * H / SPAN; at = to; vel = V = 0; wake(1); tick.ft = at; tick.v = 0; tell("tick", tick); zoneNow(); return over; }
    return sea;
}
