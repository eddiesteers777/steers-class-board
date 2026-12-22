/* The glass on every machine in the Arcade Hall. tv(T, map, lines, bn) -> a material: map is the small picture (its size is read from the picture itself),
   lines how many scan lines, bn the two squash-and-stretch slots shared with the machine (see bouncy() in js/hall3d.js).
   uniforms.k.value is how bright the tube is (0.8 dozing .. 1.12). Two looks at the picture, one sharp and one small and blurred (its own
   smaller copy, which the graphics chip already makes), give the glow. Black stays black: nothing is added to a dark tube but the window. */
const BUMP = "for(int i=0;i<2;i++){vec2 b=q.xz-bn[i].xy;if(dot(b,b)<bn[i].z){q.y*=1.+bn[i].w;q.xz=bn[i].xy+b*(1.-bn[i].w*.6);}}";
export function tv(T, map, lines, bn) {
    map.magFilter = T.LinearFilter;   // the shader keeps the dots square itself, so their edges never crawl
    return new T.ShaderMaterial({ uniforms: { m: { value: map }, n: { value: lines }, k: { value: 1 }, bn: { value: bn || new Float32Array(8) } },
        // v.x: which side the window is on (toward the doors), v.y: how much of it shows: more from the side, and none once you are inside the screen
        vertexShader: `varying vec2 p,v;uniform vec4 bn[2];void main(){p=uv;vec3 q=position;${BUMP}vec4 e=modelViewMatrix*vec4(q,1.);float f=1.-abs(dot(normalize(normalMatrix*normal),normalize(e.xyz)));v=vec2(position.x<0.?-1.:1.,(.7+2.*f*f)*smoothstep(44.,92.,-e.z)*(1.-.6*smoothstep(200.,420.,-e.z)));gl_Position=projectionMatrix*e;}`,
        fragmentShader: `varying vec2 p,v;uniform sampler2D m;uniform float k,n;void main(){
vec2 R=vec2(textureSize(m,0)),q=p*2.-1.;float r=dot(q,q)*.5;q*=1.+.056*r;vec2 u=q*.5+.5;
vec2 a=vec2(R.x/R.y,1.),d=abs(q)*a-a+.16;float b=length(max(d,0.))+min(max(d.x,d.y),0.)-.16,e=1.-smoothstep(-max(fwidth(b),.01),0.,b);
vec2 z=u*R,w=fwidth(z),s=floor(z+.5),h=clamp(w,vec2(.5,.22),vec2(1.));vec3 c=textureGrad(m,(s+clamp((z-s)/h,-.5,.5))/R,dFdx(u)*.7,dFdy(u)*.7).rgb,g=textureLod(m,u,2.8).rgb;g=g*g/(g+.07);
float f=fwidth(u.y*n),y=cos(u.y*n*3.14159265),i=1.-smoothstep(.2,.4,f),j=(1.-i)*(1.-smoothstep(.5,.8,f)),l=i*y*y+j*(.5+.5*y)+(1.-i-j)*.5,D=mix(.58,.3,max(c.r,max(c.g,c.b)));
c*=(1.-D*l)*(1.12+.5*D);c*=1.+.2*(1.-smoothstep(.13,.25,w.x))*cos(6.2831853*(z.x+vec3(0.,.333,.667)));c+=g*.3;c*=(1.-.42*r*r)*e*k;c+=g*(1.-e)*.1*k;
vec2 o=vec2(q.x*v.x,q.y);vec2 t=(o+vec2(.12*o.y-.8+.1*o.y*o.y,.12*o.x-.52))/vec2(.17,.36)*.5+.5,x=fract(t*vec2(2.,3.));x=min(x,1.-x);
float win=t.x>0.&&t.x<1.&&t.y>0.&&t.y<1.?smoothstep(.05,.16,x.x)*smoothstep(.05,.16,x.y)*(.25+.75*t.y):0.;
c+=(vec3(.036,.05,.075)*win+vec3(.007,.01,.016)*smoothstep(-.1,1.5,o.y+o.x*.4))*e*v.y;gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}` });
}
