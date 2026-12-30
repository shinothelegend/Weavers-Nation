import { LENS, WATER } from './glass';

export const VERT = `#version 300 es
in vec2 a; out vec2 uv; void main(){ uv=a*.5+.5; gl_Position=vec4(a,0.,1.); }`;

/* The cloth. Every thread is a small lit cylinder; one pattern texel is one crossing of warp and weft. */
export const CLOTH = `#version 300 es
precision highp float; precision highp int;
uniform sampler2D pat, warp;
uniform vec2 res; uniform ivec2 size;
uniform float cell, offX, S, fell, band, N, sx, dir, reed, shed, dpr, rain, clock;
uniform vec4 shuttle;
in vec2 uv; out vec4 o;
float hash(float n){ return fract(sin(n*12.9898)*43758.5453); }
float hash2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
void main(){
  vec2 p=gl_FragCoord.xy;
  float cx=(p.x-offX)/cell; int i=clamp(int(floor(cx)),0,size.x-1); float u=fract(cx)-.5;
  float row=S+(p.y-fell)/cell; int j=int(floor(row)); float v=fract(row)-.5;
  bool woven=row<band*N||(row<(band+1.)*N&&(dir>0.?p.x<sx:p.x>sx));
  vec3 wc=texelFetch(warp,ivec2(i,0),0).rgb;
  vec3 c;
  if(woven){
    int jj=((j%size.y)+size.y)%size.y;
    vec4 t=texelFetch(pat,ivec2(i,jj),0);
    bool floats=t.a>.75;
    bool top=floats?((i*2+j)%5==0):((i+j)%2==0);
    vec3 weft=t.rgb;
    float across=top?u:v, along=top?v:u;
    float round_=1.-pow(abs(across)*2.,2.)*.26;
    float bend=1.-pow(abs(along)*2.,2.)*(floats&&!top?.04:.12);
    c=top?(floats?mix(weft,wc,.22):wc):weft;
    c*=round_*bend*(.97+.06*hash(top?float(i)+7.:float(j)+91.))*(floats?1.06:1.17);
    if(floats&&!top) c+=.07*smoothstep(.34,.0,abs(v-.12));
    c*=1.-.30*exp(-max(0.,fell-p.y)/(9.*dpr))*step(p.y,fell);
  } else {
    float up=((i&1)==0)==(shed>.5)?1.:0.;
    float body=smoothstep(.345,.20,abs(u));
    vec3 deep=mix(vec3(.055,.06,.27),vec3(.09,.098,.42),uv.y);
    vec3 th=wc*(1.-pow(abs(u)*2.2,2.)*.45)*mix(.62,1.,up)*(.95+.08*hash(float(i)));
    c=mix(deep,th,body);
    c*=.86+.14*smoothstep(0.,40.*dpr,p.y-fell);
  }
  /* reed: two lacquered rails with brass dents between them */
  float ry=(p.y-reed)/dpr;
  if(ry>-2.&&ry<50.){
    float dent=step(.72,fract(cx*.5));
    if(ry>7.&&ry<38.) c=mix(c,mix(vec3(.80,.62,.30),vec3(.45,.31,.12),fract(cx*.5)),dent*.75);
    float r1=ry-2.5, r2=ry-43.;
    float a=smoothstep(5.2,4.4,abs(r1)), b=smoothstep(6.2,5.4,abs(r2));
    vec3 rail=vec3(.96,.51,.125);
    c=mix(c,rail*(1.12-.45*pow(abs(r1-1.)/5.,2.))+.35*smoothstep(1.3,.2,abs(r1-2.2)),a);
    c=mix(c,rail*(1.12-.45*pow(abs(r2-1.)/6.,2.))+.35*smoothstep(1.4,.2,abs(r2-2.6)),b);
  }
  c*=1.-.32*smoothstep(-16.,-2.,ry)*step(ry,-2.);
  /* shuttle shadow */
  vec2 q=(p-shuttle.xy-vec2(6.,-10.)*dpr)/shuttle.zw;
  c*=1.-.38*smoothstep(1.25,.2,length(q*vec2(1.,1.5)));
  /* window light from the upper left */
  c*=1.05-.17*length(uv-vec2(.32,.72));
  if(rain>.003){
    c=mix(c,c*vec3(.80,.88,.97),rain*.75);
    for(int k=0;k<3;k++){
      float f=float(k), s=(26.+f*15.)*dpr;
      vec2 r=vec2(p.x+p.y*.10,p.y)/vec2(s,s*9.);
      float col=floor(r.x); r.y+=clock*(2.1+f*.5+hash(col+f*31.));
      float h=hash2(vec2(col,floor(r.y)+f*17.));
      float l=smoothstep(.05,.0,abs(fract(r.x)-.2-.6*h))*smoothstep(.0,.25,fract(r.y))*smoothstep(.42,.3,fract(r.y));
      c+=rain*l*step(.55,h)*vec3(.30,.36,.42);
    }
  }
  o=vec4(c,1.);
}`;

export const GLASS = `#version 300 es
precision highp float; precision highp int;
uniform sampler2D scene; uniform float clock, night; uniform vec4 seasonMix;
in vec2 uv; out vec4 o;
${LENS}
${WATER}
void main(){
  float face,rim; vec2 refl,light;
  vec2 q=glassRay(uv,vec4(0.),0.,face,rim,refl,light);
  vec2 d=(q-uv)*.045;
  vec3 c=vec3(texture(scene,clamp(q+d,0.,1.)).r,texture(scene,q).g,texture(scene,clamp(q-d,0.,1.)).b);
  c=mix(c,texture(scene,refl).rgb,rim);
  /* slot 0 is saffron glass, slot 2 is clear glass; the veil keeps the DOM label readable */
  c=mix(c,vec3(1.,.60,.17),max(face,0.)*.76);
  c=mix(c,mix(vec3(1.),vec3(.07,.075,.25),night),max(-face,0.)*.74);
  c=c*(1.-light.y)+light.x;
  glassShower(uv*glassViewport,c);
  o=vec4(c,1.);
}`;
