/* ==========================================
   Anchor Board — Tip Tide Arena, the stadium Harbor Hoops is played in (Dec 26 2026).
   A shiny maple court with the anchor at its middle, two decks of stands full of people, a big four-sided screen, LED ribbons, a tunnel, benches, table, racks and two goals. Everything is made here from
   numbers while it loads (js/hoopsArenaShape.js the shapes and their light, js/hoopsArenaArt.js the pictures): no files to download, and no lights or shadows to work out while you play.

   makeArena(T, { ren, level, rest, home, away, calm }) -> { group, update(t, dt, { hype, cam }), screen(fn), ribbon(text, color), net(side, kind), board(side, on), colors({ home, away }), spot(name), walls, probe, mirror, info(), end() }
   level   0 all of it, 1 fewer light beams and no true reflections, 2 half the far crowd, smaller pictures, no beams, and a floor whose shine is only a soft glow.  calm: hardly anything moves.
   plain(k)  while it runs, for a device that turned out slow: 0 as built, 1 no beams and half the floor's shine, 2 none of it.
   mirror  (level 0 only) { draw(scene, cam) }: call it right before you draw the scene, and the floor shows the players too. Skip it and the floor still shines (screens, lamps and ribbon are worked out in its shader).
   When the camera is behind the front wall, whatever stands between it and the court is left out (the shaders' cut), and the goal it looks past goes away, all but the edge of its glass and its ring.
========================================== */
import * as M from "./vendor/three.more.min.js?v=1";
import { COURT as C } from "./hoopsCourt.js?v=2";
import * as G from "./shape3d.js?v=2";
import { sheet } from "./hallKit.js?v=5";
import * as Art from "./hoopsArenaArt.js?v=2";
import * as Sh from "./hoopsArenaShape.js?v=2";
const F = (v) => Number(v).toFixed(4), lin = (h) => G.rgb(h);

/* ---------- the shaders ---------- */
const EYE = `vec3 film(vec3 c){c*=.92;return clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.);}vec3 toEye(vec3 c){return mix(c*12.92,1.055*pow(max(c,vec3(.0031308)),vec3(.41666))-.055,step(.0031308,c));}
uniform float raw;vec4 seen(vec3 c,float a){return vec4(raw>.5?film(c):toEye(film(c)),a);}`;
/** Far things sink into blue haze, the more the higher they are. */
const AIR = `vec4 airOf(vec3 w){float d=distance(w,cameraPosition),k=1.-exp(-d*d/3.4e7);return vec4(mix(vec3(.012,.030,.085),vec3(.018,.045,.12),clamp(w.y/900.,0.,1.)),k*.62);}`;
/** cut: is this place, outside the front wall, between the camera and the court? open: 0 or 1, eased. */
const CUT = `uniform vec4 cutX,cutZ;float cutOne(vec4 c,float a,float me,float y){float d=a*c.x-c.y;return c.w*step(0.,d)*step(d,me*c.x-c.y+30.)*step(d*c.z-6.,y);}float cutAt(vec3 w){return max(cutOne(cutX,w.x,cameraPosition.x,w.y),cutOne(cutZ,w.z,cameraPosition.z,w.y));}
float dots(vec2 p){return fract(52.9829189*fract(dot(floor(p),vec2(.06711056,.00583715))));}`;
const SOLID_V = `attribute vec4 k4;varying vec3 c,w;varying vec2 q;flat varying float f;varying vec4 air;${AIR}void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;c=k4.rgb;f=floor(k4.a*255.+.5);q=uv;air=airOf(w);gl_Position=projectionMatrix*viewMatrix*p;}`;
const SOLID_F = `${EYE}${CUT}uniform sampler2D map;uniform vec3 team[2];uniform float gone,fade;varying vec3 c,w;varying vec2 q;flat varying float f;varying vec4 air;
void main(){float k=dots(gl_FragCoord.xy);if(fade>k)discard;if(gone>.5&&cutAt(w)>k)discard;vec3 o=c*c*4.;
if(f>1.5&&f<2.5){float x=abs(fract(q.x)-.5),e=fwidth(q.x),y=q.y;float s=smoothstep(.46+e,.42-e,x+max(0.,y-.80)*.75);if(y>.52&&s<.5)discard;float in1=smoothstep(.36+e,.31-e,x)*smoothstep(.95,.88,y);o*=mix(.22,1.,s)*(.72+.42*in1)*(1.-.5*smoothstep(.36,.30,y)*smoothstep(.22,.30,y));}
else{o*=texture2D(map,q).rgb;if(f>2.5)o*=team[int(f-2.5)]*.74;}
gl_FragColor=seen(mix(o,air.rgb,air.a*(f>.5&&f<1.5?.55:1.)),1.);}`;

/* The floor. m4: the quarter map (js/hoopsArenaArt.js). What shines in it is found by following the eye's ray up from the floor: into the four-sided screen, the lamps, and the stands with their ribbon. */
const Q = Sh.CUBE, FLOOR_F = `${EYE}uniform sampler2D m4,wood,decal,lamps,pic,twin;uniform vec3 team[2],led;uniform vec2 size;uniform float lvl,hype,has,glowA;uniform mat4 seeT;varying vec3 w;varying vec4 sp;
float bx(vec2 p,vec2 a,vec2 b){vec2 s=step(a,p)*step(p,b);return s.x*s.y;}
vec4 stamp(vec2 p){float s=p.y<0.?-1.:1.;vec4 r=vec4(0.);vec2 u=vec2(0.),k=vec2(0.);
 if(dot(p,p)<11600.){u=vec2(p.x/215.8+.5,p.y/215.8+.5)*.625;k=vec2(.625/215.8);}
 else if(abs(p.y)>${F(C.L + 10)}&&abs(p.x)<430.&&abs(p.x)>50.){vec2 l=vec2(-p.x*s,abs(p.y)-${F(C.L + 54)});float h=l.x<0.?0.:1.;/*seen from the court, out is up*/vec2 c0=vec2(h<.5?.25:.75,.70);float X=h<.5?(l.x+240.):(l.x-240.);u=c0+vec2(X/680.,-l.y/680.)*vec2(1.,1.);if(abs(X)>168.||abs(l.y)>40.)return r;k=vec2(1./680.);}
 else if(abs(p.x)>${F(C.W + 4)}&&abs(p.x)<${F(C.W + 74)}&&abs(p.y)<330.){float e=sign(p.x);vec2 l=vec2(p.y*e,abs(p.x)-${F(C.W + 40)});u=vec2(.5+l.x/690.,.84-l.y/690.);if(abs(l.y)>40.)return r;k=vec2(1./690.);}
 else return r;
 float z=max(length(dFdx(p)),length(dFdy(p)))*k.x*1024.;return textureLod(decal,vec2(u.x,1.-u.y),max(0.,log2(max(z,1e-4))-.6));}
vec3 screenIn(vec3 p,vec3 r){vec3 o=vec3(0.);/* the two sides of the cube the ray could meet */for(int i=0;i<(lvl>1.5?1:2);i++){vec3 a=i==0?p:p.zyx,d=i==0?r:r.zyx;float s=a.z>0.?1.:-1.;if(d.z*s>-.02)continue;float t=(${F((Q.b + Q.t) / 2)}-a.z*s)/(d.z*s);if(t<0.)continue;vec3 h=a+d*t;vec2 u=vec2((i==0?s:-s)*h.x/${F(Q.w * 2)}+.5,(h.y-${F(Q.y0)})/${F(Q.y1 - Q.y0)});vec2 e=smoothstep(vec2(-.07),vec2(.07),u)*smoothstep(vec2(1.07),vec2(.93),u);o+=textureLod(pic,clamp(u,.02,.98),5.6).rgb*e.x*e.y*.9;}
 float s=p.z>0.?1.:-1.;if(lvl<1.5&&r.z*s>.02){float t=(${F(Sh.HZ + 530)}-p.z*s)/(r.z*s);vec3 h=p+r*t;vec2 u=vec2(-s*h.x/360.+.5,(h.y-598.)/196.);vec2 e=smoothstep(vec2(-.12),vec2(.12),u)*smoothstep(vec2(1.12),vec2(.88),u);o+=textureLod(pic,clamp(u,.02,.98),6.2).rgb*e.x*e.y*.9;}return o*o*1.5;}
vec3 standsIn(vec3 p,vec3 r){vec2 a=abs(r.xz)+1e-4,s=sign(r.xz);vec2 t=(vec2(${F(Sh.HX)},${F(Sh.HZ)})-p.xz*s)/a;float n=min(t.x,t.y),m=min((${F(Sh.HX + 560)}-p.x*s.x)/a.x,(${F(Sh.HZ + 560)}-p.z*s.y)/a.y);float y0=n*r.y,y1=m*r.y,b=.012+m*3.5e-5;
 float bl=5.+n*.02;vec3 o=led*.55*smoothstep(-bl,bl,y0-4.)*smoothstep(42.+bl,42.-bl,y0);float br=7.+m*.022;o+=led*1.25*smoothstep(${F(Sh.EDGE.y0)}-br,${F(Sh.EDGE.y0)}+br,y1)*smoothstep(${F(Sh.EDGE.y1)}+br,${F(Sh.EDGE.y1)}-br,y1);
 o+=vec3(.16,.13,.13)*smoothstep(40.,90.,y0)*smoothstep(560.,60.,y1)*.8;o+=vec3(.62,.34,.12)*smoothstep(395.,430.,y1)*smoothstep(540.,505.,y1)*.35;o+=vec3(.022,.034,.075)*smoothstep(560.,640.,y1);return o;}
void main(){vec2 p=w.xz;vec3 v=normalize(cameraPosition-w);vec3 o;float gl,lit;
if(p.y>${F(Sh.HZ - 2)}){float x=abs(p.x);vec2 a=vec2(0.);float zz=(p.y-1410.)/122.,i=floor(zz+.5),d=abs(zz-i);float ins=smoothstep(1330.,1420.,p.y);vec3 g=mix(vec3(.9,1.9,3.8),vec3(3.2,2.,.6),mod(i,2.))*exp(-d*d*26.)*ins*.24*step(-.5,i)*step(i,5.5);
 vec3 al=mix(vec3(.012,.030,.095),vec3(.62,.34,.05),smoothstep(3.,1.5,abs(x-112.)));float ch=abs(fract((p.y+x*.55)/70.)-.5);al=mix(al,vec3(.03,.075,.22),smoothstep(.13,.10,ch)*step(x,100.));vec3 li=vec3(.42,.46,.6)*(.4+.9*smoothstep(1500.,1040.,p.y))+g*2.2+vec3(.5,1.1,2.2)*.10*exp(-(140.-x)*.05)*(1.-ins);
 o=al*li+vec3(.01,.018,.04);vec3 r=reflect(-v,vec3(0.,1.,0.));float fr=.03+.6*pow(1.-max(0.,v.y),4.);o+=g*fr*2.6;gl_FragColor=seen(o,1.);return;}
vec2 uvq=abs(p)/vec2(${F(C.apron.x)},${F(C.apron.z)});vec4 m=texture2D(m4,uvq);vec2 fw=fwidth(p);float z=clamp(max(fw.x,fw.y)*.8,.12,.5);float line=smoothstep(.5-z,.5+z,m.r)*mix(1.,.8,z);
int e=p.y<0.?0:1;vec3 T1=team[e];vec4 t=texture2D(wood,p/vec2(${F(Art.TILE[0])},${F(Art.TILE[1])}));vec3 W=pow(t.rgb,vec3(2.2));float grain=dot(t.rgb,vec3(.333));
vec2 band=vec2(${F(Art.BAND.x)},${F(Art.BAND.z)})-abs(p);float inB=clamp(min(band.x,band.y)/max(fw.x+fw.y,.5)+.5,0.,1.);
vec3 paint=T1*mix(.62,1.,grain*1.25-.25);vec3 al=mix(vec3(.020,.026,.045),W,inB);al=mix(al,vec3(.0075,.026,.125)*(.55+.6*grain),m.a*inB);al=mix(al,paint*.64,m.g*inB);vec4 dc=stamp(p);dc.rgb=pow(dc.rgb,vec3(2.2));al=al*(1.-dc.a)+dc.rgb*(.72+.35*grain);al=mix(al,vec3(.93,.94,.92),line);
lit=m.b*1.518;vec3 L=vec3(1.05,1.,.95)*lit*lit*1.16+vec3(.012,.022,.045)+led*.05*(1.-inB)+led*.035*(1.-smoothstep(0.,260.,min(${F(C.apron.x)}-abs(p.x),${F(C.apron.z)}-abs(p.y))));o=al*L;
/* the shine: every board tips the light its own way a little, so what is mirrored comes out in broken strips */
float nv=max(0.,v.y),fr=mix(.085,.78,pow(1.-nv,3.3));gl=mix(.42,1.,inB);float bd=floor(p.x/3.3684);vec2 j=(fract(sin(vec2(bd,bd+7.)*vec2(12.98,78.2))*43758.5)-.5);vec3 n=normalize(vec3(j.x*.010+(grain-.6)*.004,1.,j.y*.010+sin(p.y*.021+j.x*20.)*.003));vec3 r=reflect(-v,n);r.y=max(r.y,.004);

#ifdef LITE
vec3 R=led*.10+vec3(.05,.055,.07)*smoothstep(.9,.1,nv);o+=R*fr*gl;
#else
if(lvl>2.5){o+=(led*.10+vec3(.05,.055,.07)*smoothstep(.9,.1,nv))*fr*gl;}else{vec3 R=screenIn(w,r)*1.25+standsIn(w,r);float tl=${F(Art.RIG.y)}/r.y;vec2 lp=(p+r.xz*tl)/vec2(${F(Art.RIG.x)},${F(Art.RIG.z)});float la=textureLod(lamps,lp*vec2(.5,-.5)+.5,clamp(tl/800.,1.2,3.2)).r*step(max(abs(lp.x),abs(lp.y)),1.);R+=vec3(1.,.98,.94)*la*la*4.;
o+=R*fr*gl;}
if(has>.5){vec2 s=sp.xy/sp.w*.5+.5;float px=.0016+.010*(1.-nv);vec4 q=texture2D(twin,s+vec2(j.x*.002,0.))*.36+texture2D(twin,s+vec2(j.x*.003,-px))*.28+texture2D(twin,s+vec2(j.y*.003,px))*.2+texture2D(twin,s+vec2(0.,-px*2.4))*.16;o=mix(o,q.rgb/max(q.a,.02)*.9,q.a*clamp(fr*2.1+.10,0.,.62)*gl);}
#endif
o+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.98,78.23)))*43758.5)-.5)*.0025;gl_FragColor=seen(o,1.);}`;
const FLOOR_V = `varying vec3 w;varying vec4 sp;uniform mat4 seeT;void main(){w=(modelMatrix*vec4(position,1.)).xyz;sp=seeT*vec4(w,1.);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`;

/* The crowd: a card for each person, turned to the camera. a4: which corner, which body, a chance number of their own, whose color they wear. */
const DRESS = `uniform vec3 team[2],skins[6],hairs[6];uniform float time,hype,calm;
vec3 cloth(vec3 c,float f){return f<.5?c*c:f<1.5?team[0]*.8:f<2.5?team[1]*.8:f<4.5?team[int(f-2.5)]:c*c;}
float sweep(vec2 p){return hype*(1.-calm)*(pow(max(0.,sin(p.x*.0021+p.y*.0013+time*1.7)),12.)+pow(max(0.,sin(p.x*.0017-p.y*.0019-time*1.3)),12.));}`;
const CROWD_V = `attribute vec4 a4,b4,c4;varying vec2 q;varying vec3 s1,s2,s3,L;varying vec4 air;${AIR}${CUT}${DRESS}
void main(){vec3 o=position;float h=a4.z,f=floor(a4.w*255.+.5),cn=floor(a4.x*255.+.5),body=floor(a4.y*255.+.5),live=1.-calm;float x=cn==1.||cn==2.?1.:-1.,y=cn>1.5?1.:0.;
float own=fract(h*7.31),keen=smoothstep(own*.8,own*.8+.25,hype+.05),beat=time*(5.+3.*own)+h*40.;float bob=(abs(sin(beat))*11.*keen*hype+sin(time*.9+h*30.)*.8)*live;float pose=0.;float tick=floor(time*(.7+own*.5)+h*17.);float d1=fract(sin(tick*12.9+h*311.)*4375.);
if(live>.5){if(d1<hype*1.05-own*.3)pose=fract(h*13.7)<.16?3.:2.;else if(d1<.10+hype*1.3)pose=1.;}else if(fract(h*13.7)<.12)pose=3.;
float up=pose>1.5?hype*13.:0.;vec3 to=vec3(cameraPosition.x-o.x,0.,cameraPosition.z-o.z);to=normalize(to);vec3 side=vec3(to.z,0.,-to.x);float mir=fract(h*3.3)<.5?-1.:1.;vec3 w=o+side*(x*${F(Art.CARD[0] / 2)}*(.94+.12*own)+sin(time*1.1+h*50.)*1.5*live*(1.-y*.0)*y)+vec3(0.,4.+bob+up+y*${F(Art.CARD[1])}*(.93+.1*fract(h*5.1)),0.);
q=vec2((body+.5+x*mir*.5*.98)/8.,1.-(pose+1.-y*.99)/4.);s1=cloth(b4.rgb,f);s2=skins[int(b4.a*255.+.5)];s3=hairs[int(c4.a*255.+.5)];L=c4.rgb*c4.rgb*4.;L+=vec3(.5,.62,.9)*sweep(o.xz)*.35;air=airOf(o);
if(cutAt(o+vec3(0.,120.,0.))>.5||distance(cameraPosition,o)<60.+230.*max(cutX.w,cutZ.w))w=vec3(0.,-9e3,0.);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`;
const CROWD_F = `${EYE}uniform sampler2D map;varying vec2 q;varying vec3 s1,s2,s3,L;varying vec4 air;void main(){vec4 m=texture2D(map,q);if(m.a<.45)discard;vec3 k=m.rgb/m.a;k*=k;vec3 o=(s1*k.r+s2*k.g+s3*k.b)*L;gl_FragColor=seen(mix(o,air.rgb,air.a),1.);}`;
/* People in chairs beside the floor: solid, lit by the court in front of them. */
const FOLK_V = `attribute float arm;attribute vec3 color;attribute vec4 b4,c4;varying vec3 s,n,w,l;${DRESS}void main(){l=position;float f=floor(c4.y*255.+.5),h=c4.x,own=fract(h*7.31),keen=smoothstep(own*.8,own*.8+.25,hype)*(1.-calm);vec3 p=position,m=normal;
if(arm!=0.){float a=keen*step(.35,sin(time*(1.+own)+h*40.)+hype)*2.3;if(a>0.){a+=sin(time*9.+h*20.)*.22;vec2 o=vec2(57.,-4.),d=p.yz-o;float c=cos(-a),e=sin(-a);p.yz=o+vec2(c*d.x-e*d.y,e*d.x+c*d.y);m.yz=vec2(c*m.y-e*m.z,e*m.y+c*m.z);}}
float up=step(20.,position.y);p.y+=up*abs(sin(time*(5.+own*2.)+h*30.))*5.*keen*hype;p.x+=(position.y>30.?1.:0.)*sin(time*.8+h*30.)*.7*(1.-calm);p*=.97+.08*own;vec4 q=modelMatrix*instanceMatrix*vec4(p,1.);w=q.xyz;n=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*m);
float left=clamp(1.-dot(color,vec3(1.)),0.,1.);vec3 leg=f==1.||f==2.?team[int(f-.5)]*.8:hairs[int(c4.w*255.+.5)]*.6+.015;s=cloth(b4.rgb,f)*color.r+skins[int(b4.a*255.+.5)]*color.g+hairs[int(c4.z*255.+.5)]*color.b+leg*left;if(color.r>.2&&color.r<.4)s=vec3(.7);gl_Position=projectionMatrix*viewMatrix*q;}`;
const FOLK_F = `${EYE}varying vec3 s,n,w,l;void main(){vec3 g=normalize(n),c=normalize(vec3(-w.x*.8,520.,-w.z*.75));float k=max(0.,dot(g,c))*.62+.08+.16*max(0.,-g.y*.5+.5)*smoothstep(700.,300.,abs(w.x));float rim=pow(1.-abs(dot(g,normalize(cameraPosition-w))),3.);k*=smoothstep(-10.,40.,w.y)*.5+.5;if(l.y>60.&&l.z>2.){float a=length((l.xy-vec2(l.x>0.?2.6:-2.6,69.3))*vec2(1.,.72)),b=length((l.xy-vec2(0.,64.6))*vec2(.55,1.2));k*=1.-.92*(1.-smoothstep(.75,1.15,min(a,b)));}gl_FragColor=seen(s*k*vec3(1.05,1.,.98)+vec3(.10,.20,.42)*rim*.35,1.);}`;

const LED_V = `attribute vec2 k2;varying vec2 q;varying float b,on;varying vec3 w;varying vec4 air;${AIR}void main(){w=position;q=uv;b=k2.x;on=k2.y;air=airOf(w);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`;
const LED_F = `${EYE}${CUT}uniform sampler2D map;uniform float time,hype,calm;varying vec2 q;varying float b,on;varying vec3 w;varying vec4 air;void main(){if(cutAt(w)>dots(gl_FragCoord.xy))discard;vec2 u=vec2(q.x+time*.012*on*(1.-calm),q.y);vec3 c=texture2D(map,u).rgb;c*=c;vec2 g=u*vec2(1024.,32.);float e=max(fwidth(g.x),fwidth(g.y));vec2 d=abs(fract(g)-.5);float dt=mix(1.45*smoothstep(.52,.25,length(d)),1.,smoothstep(.25,.6,e));gl_FragColor=seen(mix(c*b*dt*(1.+.35*hype*sin(time*7.)*(1.-calm)),air.rgb,air.a*.4),1.);}`;
const PIC_V = `varying vec2 q;varying vec3 w;void main(){q=uv;w=position;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`;
const PIC_F = `${EYE}${CUT}uniform sampler2D map;varying vec2 q;varying vec3 w;void main(){if(cutAt(w)>dots(gl_FragCoord.xy))discard;vec3 c=texture2D(map,q).rgb;vec2 e=min(q,1.-q);float b=step(.012,min(e.x*1.78,e.y));gl_FragColor=vec4(mix(vec3(.01,.02,.05),c,b),1.);if(raw>.5)gl_FragColor.rgb*=gl_FragColor.rgb;}`;

const GLASS_V = `varying vec2 q;varying vec3 w;void main(){q=position.xy;vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`;
/** The glass: its white lines, a slanting gleam, and the red light round its edge (which glows past it). */
const GLASS_F = `${EYE}uniform float on,fade,time,calm;varying vec2 q;varying vec3 w;float rect(vec2 p,vec2 h){vec2 d=abs(p)-h;return min(max(d.x,d.y),0.)+length(max(d,0.));}
void main(){float s=rect(q-vec2(0.,${F((C.boardLow + C.boardHigh) / 2)}),vec2(${F(C.boardW)},${F((C.boardHigh - C.boardLow) / 2)}));float e=fwidth(q.x)+fwidth(q.y);float ins=smoothstep(e*.5,-e*.5,s);float r=abs(rect(q-vec2(0.,198.),vec2(18.3,13.7)))-1.3,ln=smoothstep(e*.6,-e*.6,r)*.95,ed=smoothstep(-3.4-e*.5,-3.4+e*.5,s)*ins;vec3 v=normalize(cameraPosition-w);float fr=pow(1.-abs(v.z),3.);float gleam=smoothstep(.0,.5,sin((q.x+q.y*1.4)*.045+v.x*2.+1.))*.10;
vec3 c=vec3(.95,.97,1.);float a=max(ln,ed*.92*(1.-on))*ins;vec3 o=mix(vec3(.45,.62,.95)*.7,c*.95,a);a=max(a,(.055+gleam*.7+fr*.3)*ins);float k=on*(calm>.5?1.:.8+.2*sin(time*11.));float hot=max(exp(-abs(s+1.7)*.55),ed)*k,halo=exp(-max(0.,s)*.16)*k*.55;o=mix(o,vec3(2.6,.05,.03),clamp(hot,0.,1.));a=max(a,max(hot,halo*(1.-ins)+halo*.35*ins));if(ins<.01)o=vec3(1.9,.05,.03);
gl_FragColor=seen(o,a*(1.-fade*.8));}`;
/* The net: each cord is a strip that faces you, never thinner than a dot of the screen. since: seconds from when the ball went through; kind: 0 still, 1 through the middle, 2 off the ring, 3 somebody hangs on it. */
const NET_V = `attribute vec4 position4;uniform float since,kind,time,calm,wide;varying float a,y;vec3 cord(float u,float v){float r=mix(15.2,8.4,1.-pow(1.-v,1.7))+1.3*v*v,g=u*6.2832,t=since;vec3 o;float len=29.;if(kind>.5&&t<1.6){float k=exp(-t*3.4);if(kind<1.5){float b=t*7.2;r+=5.6*exp(-pow((v-b)*3.4,2.))*step(t,.32);float w=smoothstep(.10,.24,t)*k;len*=1.+.10*exp(-t*18.)-w*.85*v*max(0.,cos((t-.2)*10.));r+=w*7.*v*sin((t-.12)*13.+v*2.)*.8;g+=w*.35*v*sin(t*15.);}else if(kind<2.5){len*=1.-.12*k*v*sin(t*22.);r+=1.6*k*sin(t*26.+g*2.)*v;}else{len*=1.+.08*k*sin(t*16.);r+=1.2*k*v*sin(t*19.+g);}}
o=vec3(sin(g)*r,-v*len,cos(g)*r);if(kind>.5&&t<2.4){float k=exp(-t*1.9)*v*v;o.x+=k*3.4*sin(t*9.);o.z+=k*(kind>2.5?6.:3.)*sin(t*7.6+1.);}if(calm<.5)o.x+=sin(time*1.3+v*2.)*.25*v;return o;}
void main(){float u=position4.x,v=position4.y;vec3 p=(modelMatrix*vec4(cord(u,v)+vec3(0.,0.,${F(C.rimZ - C.boardZ)}),1.)).xyz,n=(modelMatrix*vec4(cord(u+position4.w*.0119,v+.0714)+vec3(0.,0.,${F(C.rimZ - C.boardZ)}),1.)).xyz;vec3 e=cameraPosition-p;float d=length(e);vec3 s=normalize(cross(n-p,e));float th=max(.52,d*wide);a=.52/th;y=v;p+=s*position4.z*th;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`;
const NET_F = `${EYE}uniform float fade;varying float a,y;void main(){gl_FragColor=seen(vec3(.93,.95,1.)*(.95-.2*y),clamp(a*1.25,0.,1.)*(1.-fade*.75));}`;

/* Light you can see: beams from the roof, the lamps' glow, and phones in the crowd. a4: kind (0 beam, 1 glow, 2 phone), corner x and y, a number of its own. */
const GLOW_V = `attribute vec4 a4;attribute vec3 to;uniform float time,hype,calm,beams;varying vec2 q;varying float k,b;${CUT}void main(){vec3 o=position,w;q=a4.yz;k=a4.x;float h=a4.w;
if(k<.5){float s=calm>.5?0.:sin(time*(.25+h*.2)+h*40.)*(.10+.25*hype);vec3 e=to+vec3(s*520.,0.,cos(time*.21+h*9.)*(calm>.5?0.:160.));vec3 d=e-o,v=normalize(cross(d,cameraPosition-o));float y=q.y*.5+.5;w=o+d*y+v*q.x*mix(16.,150.,y);b=beams*(.65+.5*hype);}
else if(k<1.5){vec3 z=cameraPosition-o,x=normalize(cross(vec3(0.,1.,0.),z)),y=normalize(cross(z,x));w=o+(x*q.x+y*q.y)*h*(40.+length(z)*.035);b=.34;}
else{float t=time*.9+h*97.,c=fract(t),r=fract(sin(floor(t)*7.7+h*51.)*917.);b=calm>.5?0.:step(r,.10+.34*hype)*exp(-c*13.)*1.5;vec3 z=cameraPosition-o,x=normalize(cross(vec3(0.,1.,0.),z)),y=normalize(cross(z,x));w=o+(x*q.x+y*q.y)*(17.+length(z)*.012)+normalize(z)*30.;if(b<.02||cutAt(o)>.5)w=vec3(0.,-9e3,0.);}
gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`;
const GLOW_F = `varying vec2 q;varying float k,b;void main(){float a;vec3 c=vec3(.75,.88,1.);if(k<.5){float y=q.y*.5+.5;a=pow(max(0.,1.-q.x*q.x),2.2)*pow(1.-y,1.5)*smoothstep(0.,.03,y)*.27;c=vec3(.55,.75,1.);}else{float r=length(q);if(r>1.)discard;a=k<1.5?pow(1.-r,3.):pow(1.-r,2.5)+max(0.,1.-abs(q.x)*14.)*max(0.,1.-abs(q.y))*.8+max(0.,1.-abs(q.y)*14.)*max(0.,1.-abs(q.x))*.8;}gl_FragColor=vec4(c*a*b,1.);}`;

/* ---------- putting it together ---------- */
const SKINS = ["#F3C9A5", "#E0A77C", "#C68650", "#9A6137", "#6E4226", "#4A2B1B"], HAIR = ["#17110E", "#2B1B12", "#4A2C18", "#7A4A22", "#B98A4A", "#6B6B70"], CLOTHES = ["#F2F4F8", "#DDE3EC", "#1B2540", "#2D5FA8", "#A83A38", "#2E7662", "#C9CFDA", "#4B3A80", "#B8683A", "#3A4356", "#8FB9E6", "#8E4468", "#101521", "#5B6474", "#E9E4D8", "#22304F"];
export async function makeArena(T, { ren, level = 1, rest = async () => {}, home = "#F2B33D", away = "#2F7FD6", calm = false } = {}) {
    const group = new T.Group(), bin = [], keep = (x) => (bin.push(x), x), low = level >= 2, V3 = (a) => new T.Vector3(...a), r = Art.maker(20261), meshes = []; let bytes = 0;
    const U = { time: { value: 0 }, hype: { value: 0 }, calm: { value: calm ? 1 : 0 }, raw: { value: 0 }, team: { value: [V3(lin(home)), V3(lin(away))] }, led: { value: V3([0.2, 0.5, 1]) }, cutX: { value: new M.Vector4(1, C.apron.x, 9, 0) }, cutZ: { value: new M.Vector4(1, C.apron.z, 9, 0) }, skins: { value: SKINS.map((h) => V3(lin(h))) }, hairs: { value: HAIR.map((h) => V3(lin(h))) } };
    const mat = (o, more = {}) => keep(new T.ShaderMaterial(Object.assign({ side: T.DoubleSide }, o, { uniforms: Object.assign({}, U, more) }))), mesh = (g, m, name, p = group) => { const x = new T.Mesh(keep(g), m); x.name = name; x.userData.tris = (g.index ? g.index.count : g.getAttribute("position").count) / 3; x.matrixAutoUpdate = false; p.add(x); meshes.push(x); return x; };
    const wrap = (t, o = {}, mips = true) => { Object.assign(t, { wrapS: M.RepeatWrapping, wrapT: M.RepeatWrapping, minFilter: mips ? M.LinearMipmapLinearFilter : T.LinearFilter, magFilter: T.LinearFilter, generateMipmaps: mips }, o); t.needsUpdate = true; const i = t.image; bytes += i.width * i.height * 4 * (mips ? 4 / 3 : 1); return keep(t); }, most = ren && ren.capabilities ? ren.capabilities.getMaxAnisotropy() : 4;
    const geo = (o, ix) => { const g = new T.BufferGeometry(); for (const [k, [a, n, norm]] of Object.entries(o)) g.setAttribute(k, new T.BufferAttribute(a, n, !!norm)); if (ix) g.setIndex(new T.BufferAttribute(ix, 1)); return g; }, solid = (s) => geo({ position: [s.p, 3], k4: [s.k, 4, true], uv: [s.t, 2] }, s.i);
    const clampS = { wrapS: M.ClampToEdgeWrapping, wrapT: M.ClampToEdgeWrapping };

    /* pictures */
    const cm = await Art.courtMap(low ? 0.8 : 1.6, rest), mapT = wrap(new T.DataTexture(cm.data, cm.w, cm.h, T.RGBAFormat), { ...clampS, anisotropy: Math.min(most, low ? 2 : 8) }); await rest();
    const woodT = wrap(new T.CanvasTexture(Art.planks(low ? 256 : 512)), { anisotropy: Math.min(most, low ? 2 : 8) }); await rest();
    const decalT = wrap(new T.CanvasTexture(Art.decals(low ? 512 : 1024)), { ...clampS, premultiplyAlpha: true, anisotropy: Math.min(most, 4) }); await rest();
    const crowdT = wrap(new T.CanvasTexture(Art.people(low ? 512 : 1024)), { ...clampS, premultiplyAlpha: true }); await rest();
    const sh = sheet(1024), S = Art.signs(sh); while (!sh.work(8)) await rest(); const signT = keep(sh.tex()); signT.anisotropy = Math.min(most, 4); bytes += 1024 * 1024 * 4 * 4 / 3; signT.minFilter = M.LinearMipmapLinearFilter;
    const lampT = wrap(new T.CanvasTexture(Art.lampMap(Sh.LAMPS)), clampS), ribC = document.createElement("canvas"); ribC.width = 2048; ribC.height = 64; const ribT = wrap(new T.CanvasTexture(ribC), { wrapT: M.ClampToEdgeWrapping, anisotropy: Math.min(most, 4) });
    const picC = document.createElement("canvas"); picC.width = 768; picC.height = 432; const picT = wrap(new T.CanvasTexture(picC), { ...clampS, anisotropy: Math.min(most, 4) }); await rest();

    /* the building */
    const SM = mat({ vertexShader: SOLID_V, fragmentShader: SOLID_F }, { map: { value: signT }, gone: { value: 1 }, fade: { value: 0 } }), plain = mat({ vertexShader: SOLID_V, fragmentShader: SOLID_F }, { map: { value: signT }, gone: { value: 0 }, fade: { value: 0 } });
    const st = Sh.stands(S, low); await rest(); st.parts.forEach((g, i) => mesh(solid(g), SM, "stand" + i)); const tn = Sh.tunnel(S); mesh(solid(tn[0]), SM, "tunnel"); mesh(solid(tn[1]), SM, "mouth"); mesh(solid(Sh.overhead(S, low)), plain, "roof"); await rest(); const cs = Sh.courtside(S); mesh(solid(cs.solid), plain, "courtside"); await rest();

    /* the floor */
    const X = Sh.HX + 2, Z = Sh.HZ, W = Sh.TUN.w, FU = { m4: { value: mapT }, wood: { value: woodT }, decal: { value: decalT }, lamps: { value: lampT }, pic: { value: picT }, twin: { value: null }, has: { value: 0 }, lvl: { value: level }, seeT: { value: new T.Matrix4() } };
    const floor = mesh(geo({ position: [new Float32Array([-X, 0, -Z, X, 0, -Z, X, 0, Z, -X, 0, Z, -W, 0, Z, W, 0, Z, W, 0, Sh.TUN.end, -W, 0, Sh.TUN.end]), 3] }, new Uint16Array([0, 2, 1, 0, 3, 2, 4, 6, 5, 4, 7, 6])), mat({ vertexShader: FLOOR_V, fragmentShader: (low ? "#define LITE\n" : "") + FLOOR_F }, FU), "floor");

    /* the crowd: about 85 of 100 seats taken, in clumps, more of the home side's color low down */
    const CM = mat({ vertexShader: CROWD_V, fragmentShader: CROWD_F }, { map: { value: crowdT } }), by = [[], [], [], []], phones = []; let people = 0;
    for (const s of st.seats) { const clump = Math.sin(s.x * 0.013 + s.row) * Math.sin(s.z * 0.011 - s.row * 0.7); if (r() > (low && !s.low ? 0.5 : 0.86) + clump * 0.09) continue; by[s.sec].push(s); people++; if (r() < 0.016) phones.push([s.x, s.y + 74, s.z]); }
    for (let k = 0; k < 4; k++) {
        const l = by[k], n = l.length, p = new Float32Array(n * 12), a = new Uint8Array(n * 16), b = new Uint8Array(n * 16), c = new Uint8Array(n * 16), ix = new Uint16Array(n * 6), byte = (v) => Math.min(255, Math.round(Math.sqrt(Math.max(0, v) / 4) * 255));
        l.forEach((s, i) => {
            const L = Sh.lightAt([s.x, s.y + 60, s.z], G.unit([-s.nx, 0.55, -s.nz])), up = s.low ? 1.55 - s.row * 0.045 : 1.15 - s.row * 0.03, own = 0.8 + r() * 0.4, t = r(), flag = t < (s.low ? 0.26 : 0.17) ? 1 : t < (s.low ? 0.42 : 0.28) ? 2 : 0, col = lin(CLOTHES[Math.floor(r() * CLOTHES.length)]), body = Math.floor(r() * 8), h = Math.floor(r() * 256), sk = Math.floor(r() * 6), hr = Math.floor(r() * 6);
            for (let j = 0; j < 4; j++) { const q = (i * 4 + j) * 4; p.set([s.x, s.y, s.z], (i * 4 + j) * 3); a.set([j, body, h, flag], q); b.set([Math.sqrt(col[0]) * 255, Math.sqrt(col[1]) * 255, Math.sqrt(col[2]) * 255, sk], q); c.set([byte(L[0] * up * own), byte(L[1] * up * own), byte(L[2] * up * own), hr], q); }
            ix.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3], i * 6);
        });
        const m = mesh(geo({ position: [p, 3], a4: [a, 4, true], b4: [b, 4, true], c4: [c, 4, true] }, ix), CM, "crowd" + k); m.geometry.computeBoundingSphere(); m.geometry.boundingSphere.radius += 130; await rest();
    }
    /* people in chairs by the floor */
    { const was = G.detail(low ? 0.6 : 1), sit = Sh.sitter(); G.detail(was); const g = geo({ position: [sit.p, 3], normal: [sit.n, 3], color: [sit.c, 3], arm: [sit.arm, 1] }, new Uint16Array(sit.i)), l = cs.folk.filter((f) => f.bench || r() < 0.93), n = l.length, b = new Uint8Array(n * 4), c = new Uint8Array(n * 4), m = new T.InstancedMesh(keep(g), mat({ vertexShader: FOLK_V, fragmentShader: FOLK_F }), n), x = new T.Matrix4();
        l.forEach((f, i) => { const col = lin(f.team === 5 ? "#C9D2E2" : CLOTHES[Math.floor(r() * CLOTHES.length)]), t = r(); x.makeRotationY(f.yaw); x.setPosition(f.x, f.y, f.z); m.setMatrixAt(i, x); b.set([Math.sqrt(col[0]) * 255, Math.sqrt(col[1]) * 255, Math.sqrt(col[2]) * 255, Math.floor(r() * 6)], i * 4); c.set([r() * 255, f.team === 5 ? 5 : f.team || (t < 0.25 ? 1 : t < 0.4 ? 2 : 0), Math.floor(r() * 6), Math.floor(r() * 4)], i * 4); });
        g.setAttribute("b4", new T.InstancedBufferAttribute(b, 4, true)); g.setAttribute("c4", new T.InstancedBufferAttribute(c, 4, true)); m.frustumCulled = false; m.name = "folk"; m.userData.tris = (sit.i.length / 3) * n; group.add(m); meshes.push(m); bin.push(m); }

    /* the LED boards: the balcony's edge, the front wall, round the big screen, the table */
    { const p = [], t = [], k = [], ix = [], quad = (a, b, c, d, u0, u1, br, on) => { const o = p.length / 3; p.push(...a, ...b, ...c, ...d); t.push(u0, 0, u1, 0, u1, 1, u0, 1); for (let i = 0; i < 4; i++) k.push(br, on); ix.push(o, o + 1, o + 2, o, o + 2, o + 3); };
        const round = (d, y0, y1, br, on, skip) => { const L = []; let s = 0; for (let q = 0; q < 8; q++) { const n = q % 2 ? 6 : q % 4 === 2 ? 6 : 4; for (let i = 0; i < n; i++) { const a = q === 2 ? [0, 0.18, 0.5 - W / (2 * Sh.SX), 0.5 + W / (2 * Sh.SX), 0.82, 0.91, 1] : null, t0 = a ? a[i] : i / n, t1 = a ? a[i + 1] : (i + 1) / n, len = Sh.longOf(q, d) * (t1 - t0); L.push([q, t0, t1, s, s + len, a && i === 2]); s += len; } } const n = Math.max(1, Math.round(s / ((y1 - y0) * 32))), e = n / s; for (const [q, t0, t1, a, b, mouth] of L) { if (skip && mouth) continue; const A = Sh.at(q, t0, d), B = Sh.at(q, t1, d); quad([A[0], y0, A[1]], [B[0], y0, B[1]], [B[0], y1, B[1]], [A[0], y1, A[1]], a * e, b * e, br, on); } };
        round(Sh.EDGE.d - 2, Sh.EDGE.y0, Sh.EDGE.y1, 1.9, 1); round(-1.5, 6, 40, 0.62, -0.8, true);
        const q = Sh.CUBE, box = (rr, kk, y0, y1, br) => { const c = [[kk, rr], [-kk, rr], [-rr, kk], [-rr, -kk], [-kk, -rr], [kk, -rr], [rr, -kk], [rr, kk]], P = c.map((a, i) => Math.hypot(a[0] - c[(i + 1) % 8][0], a[1] - c[(i + 1) % 8][1])), tot = P.reduce((a, b) => a + b, 0), n = Math.max(1, Math.round(tot / ((y1 - y0) * 32))); let s = 0; c.forEach((a, i) => { const b = c[(i + 1) % 8]; quad([a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], (-s * n) / tot, (-(s + P[i]) * n) / tot, br, 1); s += P[i]; }); };
        box(q.b + 4, q.w + 2, q.y0 - 34, q.y0 - 8, 1.8); box(q.t + 6, q.w + 4, q.y1 + 9, q.y1 + 43, 1.8); quad([560, 5, -228], [560, 5, 228], [560, 42, 228], [560, 42, -228], 0, 456 / (37 * 32), 1.1, 0.8);
        mesh(geo({ position: [new Float32Array(p), 3], uv: [new Float32Array(t), 2], k2: [new Float32Array(k), 2] }, new Uint16Array(ix)), mat({ vertexShader: LED_V, fragmentShader: LED_F }, { map: { value: ribT } }), "ribbon"); }
    /* the pictures on the four-sided screen, and one over each end */
    { const q = Sh.CUBE, p = [], t = [], ix = [], face = (a, b, c, d) => { const o = p.length / 3; p.push(...a, ...b, ...c, ...d); t.push(0, 0, 1, 0, 1, 1, 0, 1); ix.push(o, o + 1, o + 2, o, o + 2, o + 3); }, w = q.w;
        for (const s of [1, -1]) { face([-s * w, q.y0, s * q.b], [s * w, q.y0, s * q.b], [s * w, q.y1, s * q.t], [-s * w, q.y1, s * q.t]); face([s * q.b, q.y0, s * w], [s * q.b, q.y0, -s * w], [s * q.t, q.y1, -s * w], [s * q.t, q.y1, s * w]); const z = s * (Sh.HZ + 534); face([s * 178, 598, z], [-s * 178, 598, z], [-s * 178, 796, z], [s * 178, 796, z]); }
        mesh(geo({ position: [new Float32Array(p), 3], uv: [new Float32Array(t), 2] }, new Uint16Array(ix)), mat({ vertexShader: PIC_V, fragmentShader: PIC_F }, { map: { value: picT } }), "screen"); }

    /* the goals */
    const goals = [-1, 1].map((side) => {
        const g = Sh.goal(S, side), top = new T.Group(), hoop = new T.Group(), u = { fade: { value: 0 }, ring: { value: 0 }, on: { value: 0 }, since: { value: 9 }, kind: { value: 0 }, wide: { value: 0.0007 } }; if (side < 0) top.rotation.y = Math.PI; hoop.position.set(0, C.rimY, C.boardZ); top.add(hoop); group.add(top);
        const body = mat({ vertexShader: SOLID_V, fragmentShader: SOLID_F }, { map: { value: signT }, gone: { value: 0 }, fade: u.fade }), parts = [mesh(solid(g.solid), body, "goal" + side, top), mesh(solid(g.ring), mat({ vertexShader: SOLID_V, fragmentShader: SOLID_F }, { map: { value: signT }, gone: { value: 0 }, fade: u.ring }), "ring" + side, hoop)];
        const m = 26, w = C.boardW + m, gl = mesh(geo({ position: [new Float32Array([w, C.boardLow - m, C.boardZ - 0.8, -w, C.boardLow - m, C.boardZ - 0.8, -w, C.boardHigh + m, C.boardZ - 0.8, w, C.boardHigh + m, C.boardZ - 0.8]), 3] }, new Uint16Array([0, 1, 2, 0, 2, 3])), mat({ vertexShader: GLASS_V, fragmentShader: GLASS_F, transparent: true, depthWrite: false }, u), "glass" + side, top);
        const n = Sh.net(), ng = geo({ position: [new Float32Array((n.q.length / 4) * 3), 3], position4: [n.q, 4] }, n.i), nt = mesh(ng, mat({ vertexShader: NET_V, fragmentShader: NET_F, transparent: true, depthWrite: false }, u), "net" + side, hoop); nt.frustumCulled = false; nt.renderOrder = 2; gl.renderOrder = 1; void parts; return { side, top, hoop, u, dip: 0, dv: 0, hold: 0 };
    });

    /* light in the air */
    { const p = [], a = [], to = [], ix = [], quad = (o, k, h, e = [0, 0, 0]) => { const b = p.length / 3; for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { p.push(...o); a.push(k, x, y, h); to.push(...e); } ix.push(b, b + 1, b + 2, b, b + 2, b + 3); };
        if (level < 2) for (let i = 0; i < (level ? 6 : 12); i++) { const s = i % 2 ? 1 : -1, z = -900 + Math.floor(i / 2) * (level ? 900 : 360); quad([s * 520, 1055, z], 0, (i * 0.37) % 1, [s * 60, 120, z * 0.7]); }
        for (const [x, y, z, s] of Sh.LAMPS) quad([x, y - 4, z], 1, s); for (const o of phones) quad(o, 2, r());
        const m = mesh(geo({ position: [new Float32Array(p), 3], a4: [new Float32Array(a), 4], to: [new Float32Array(to), 3] }, new Uint16Array(ix)), mat({ vertexShader: GLOW_V, fragmentShader: GLOW_F, transparent: true, depthWrite: false, blending: T.AdditiveBlending }, { beams: { value: 1 } }), "glow"); m.frustumCulled = false; m.renderOrder = 5; }
    const air = meshes[meshes.length - 1];
    group.traverse((x) => { if (x.isMesh) x.matrixAutoUpdate = false; }); group.updateMatrixWorld(true); await rest();

    /* what the floor mirrors at level 0: the scene without the building, from under the floor */
    let mirror = null, twin = null;
    if (level === 0) {
        const eye = new T.PerspectiveCamera(), hide = meshes.filter((m) => !/^(goal|ring|folk|courtside)/.test(m.name)), size = new M.Vector2(), pv = new T.Matrix4(), flip = new T.Matrix4().makeScale(1, -1, 1); eye.matrixAutoUpdate = false; twin = keep(new M.WebGLRenderTarget(512, 288, { samples: 0 })); FU.twin.value = twin.texture; const clear = new T.Color();
        const under = (fn) => { const was = ren.getRenderTarget(), seen = hide.map((m) => m.visible); hide.forEach((m) => (m.visible = false)); ren.setRenderTarget(twin); try { return fn(); } finally { ren.setRenderTarget(was); hide.forEach((m, i) => (m.visible = seen[i])); } };
        mirror = { ready: (scene, cam) => under(() => ren.compileAsync(scene, cam)), draw(scene, cam) {
            ren.getDrawingBufferSize(size); const w = Math.max(64, Math.round(size.x / 2.5)), h = Math.max(64, Math.round(size.y / 2.5)); if (twin.width !== w || twin.height !== h) twin.setSize(w, h);
            /* the camera turned over in the floor, and its picture turned over with it, so the triangles still face the right way */
            cam.updateMatrixWorld(); eye.matrixWorld.copy(flip).multiply(cam.matrixWorld).multiply(flip); eye.matrixWorldInverse.copy(eye.matrixWorld).invert(); eye.projectionMatrix.copy(cam.projectionMatrix); eye.projectionMatrixInverse.copy(cam.projectionMatrixInverse); eye.matrixWorldAutoUpdate = false; pv.multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse); FU.seeT.value.copy(pv);
            const bg = scene.background, a = ren.getClearAlpha(), was = ren.getRenderTarget(), shadow = ren.shadowMap.autoUpdate, seen = hide.map((m) => m.visible); ren.getClearColor(clear); scene.background = null; hide.forEach((m) => (m.visible = false)); U.raw.value = 1; ren.shadowMap.autoUpdate = false; ren.setRenderTarget(twin); ren.setClearColor(0x000000, 0); ren.clear(); ren.render(scene, eye);
            ren.setRenderTarget(was); ren.setClearColor(clear, a); scene.background = bg; hide.forEach((m, i) => (m.visible = seen[i])); U.raw.value = 0; ren.shadowMap.autoUpdate = shadow; FU.has.value = 1;
        }, off() { FU.has.value = 0; } };
    }

    let open = [0, 0], first = true;
    const me = {
        group, walls: cs.walls, mirror, spot: (n) => (Sh.SPOTS[n] || [0, 0]).slice(), probe: { sky: "#C9DBFF", ground: "#C98F55", key: "#FFF6E6", keyDir: [0.25, 1, 0.3], power: { hemi: 1.5, key: 2.6 } },
        update(t, dt, { hype = 0, cam } = {}) {
            U.time.value = t % 3600; U.hype.value += (hype - U.hype.value) * (first ? 1 : Math.min(1, dt * 5));
            for (const g of goals) { const u = g.u; u.since.value = Math.min(9, u.since.value + dt); if (g.dip || g.dv || g.hold > 0) { g.hold -= dt; const want = g.hold > 0 ? 0.16 : 0; g.dv += ((want - g.dip) * 420 - g.dv * 9) * Math.min(dt, 0.03); g.dip += g.dv * Math.min(dt, 0.03); if (g.hold <= 0 && Math.abs(g.dip) + Math.abs(g.dv) * 0.05 < 2e-4) g.dip = g.dv = 0; g.hoop.rotation.x = -g.dip; g.hoop.updateMatrixWorld(true); } }
            if (cam) {
                const p = cam.position, k = first ? 1 : Math.min(1, dt * 7), inTunnel = p.z > C.apron.z && Math.abs(p.x) < W + 10 && p.y < Sh.TUN.h + 5, doit = (i, v, line, u) => { const s = v < 0 ? -1 : 1, out = Math.abs(v) - line, want = out > 14 && !inTunnel && p.y < 570 ? 1 : 0; open[i] += (want - open[i]) * k; if (want) u.value.set(s, line + 12, (p.y + 8) / Math.max(10, out - 12), open[i]); else u.value.w = open[i] < 0.02 ? 0 : open[i]; }; doit(0, p.x, C.apron.x, U.cutX); doit(1, p.z, C.apron.z, U.cutZ);
                for (const g of goals) { const out = p.z * g.side, want = out > C.rimZ - 60 && Math.abs(p.x) < 520 && p.y > 165 ? 1 : 0, f = g.u.fade; f.value += (want - f.value) * k; if (f.value < 0.01) f.value = 0; g.u.ring.value = f.value * 0.55; g.u.wide.value = (cam.fov ? Math.tan((cam.fov * Math.PI) / 360) : 0.45) / Math.max(200, ren ? ren.domElement.height : 768) * 0.9; }
            } first = false;
        },
        screen(fn) { const g = picC.getContext("2d"); g.save(); fn(g, picC.width, picC.height); g.restore(); picT.needsUpdate = true; },
        ribbon(text, color = "#7FAEDD") { Art.ribbon(ribC, text, color); ribT.needsUpdate = true; const c = lin(color); U.led.value.set(...G.lerp(c, [0.8, 0.9, 1], 0.18)); },
        net(side, kind) { const g = goals[side < 0 ? 0 : 1], u = g.u; u.since.value = 0; u.kind.value = kind === "swish" ? 1 : kind === "hang" ? 3 : 2; if (kind === "hang") g.hold = 0.55; else if (kind === "rim") g.dv += 0.9; },
        plain(k) { FU.lvl.value = k > 1 ? 3 : k ? 2 : level; air.visible = !k; },
        board(side, on) { goals[side < 0 ? 0 : 1].u.on.value = on ? 1 : 0; },
        colors({ home: h, away: a } = {}) { if (h) U.team.value[0].set(...lin(h)); if (a) U.team.value[1].set(...lin(a)); },
        info: () => ({ tris: Math.round(meshes.reduce((s, m) => s + m.userData.tris, 0)), calls: meshes.length, people, mb: +((bytes + (twin ? twin.width * twin.height * 8 : 0)) / 1048576).toFixed(1) }),
        end() { bin.forEach((x) => x.dispose()); if (group.parent) group.parent.remove(group); },
    };
    me.ribbon("HARBOR HOOPS", "#2F86FF"); me.screen((g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, "#10358A"); q.addColorStop(1, "#081B45"); g.fillStyle = q; g.fillRect(0, 0, w, h); Art.anchorMark(g, w / 2 - 110, 30, 220); Art.words(g, "HARBOR HOOPS", w / 2, 330, w * 0.8, 96, "#F6F9FD"); }); return me;
}
