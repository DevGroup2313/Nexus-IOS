/* NEXUS, the drawings in true 3D: the knot (its logo) and the armillary sphere (its head), drawn live with WebGL.
   The light is the light Phaistos's gold is rendered in (phaistos/gold_render.py): a large soft window at the upper left, a rim light
   at the right, a light from above, a dark floor (the dark in a reflection is what makes gold read as gold), gold's own reflectance
   that pales at a glancing angle, gold seen in gold deepening, and a strip light that passes across it to make it glisten.
   Nothing here runs by itself for long: every scene stops after 30 seconds untouched (12 on a touch screen) and when hidden. */
(function () {
"use strict";
var W = window, D = document;

/* ---------------- the light, the metal, the enamel, the pearl (shared by both drawings) ---------------- */
var LIB = [
"precision highp float;",
"uniform vec4 uArc[8];uniform float uArcS[8];",
"uniform vec2 uRes;uniform float uT,uFoc,uNight,uSweep,uPx,uCon,uLift;uniform vec3 uCP,uCF,uCR,uCU,uKey,uF0,uPale,uEn,uEnHi,uPearl,uGlow,uWave;",
"const vec3 WARM=vec3(1.0,0.96,0.9);",
"float lobe(vec3 R,vec3 d,float w,float s){float a=acos(clamp(dot(R,d),-1.0,1.0))/w;return s*exp(-a*a);}",
/* R: the direction a surface reflects, in the view's axes (x right, y down, z toward her) */
"vec3 env(vec3 R){float sky=(0.3+0.75*clamp(-R.y*0.6+0.45,0.0,1.0))*(1.0-0.24*uCon);",
"  float fl=R.y>0.15?(0.22+0.3*exp(-pow((R.y-0.15)/0.3,2.0)))*(1.0-0.42*uCon):1.0;",
"  float key=lobe(R,uKey,0.62-0.18*uCon,3.6+3.0*uCon),rim=lobe(R,vec3(0.8537,-0.2511,0.4561),0.22-0.05*uCon,2.2+1.3*uCon),top=lobe(R,vec3(0.1009,-0.9583,0.3026),0.3,1.3);",
"  float strip=0.0;if(uSweep>-5.0)strip=5.5*exp(-pow((R.x-uSweep)/0.075,2.0))*clamp(1.0-abs(R.y+0.15)/0.9,0.0,1.0);",
"  float front=lobe(R,vec3(0.0,-0.28,0.96),0.42,1.25)*(1.0-0.35*uCon);",
"  vec3 e=vec3((sky+key+rim+top+strip+front)*fl)*WARM;",
"  return mix(e,e*0.62+uGlow*lobe(R,vec3(-0.86,0.12,0.49),0.55,1.7),uNight);}",
"vec3 toV(vec3 w){return vec3(dot(w,uCR),-dot(w,uCU),-dot(w,uCF));}",
"vec3 gold(vec3 n,vec3 rd,float rough,float ao){vec3 N=toV(n),V=toV(-rd);float nv=clamp(dot(N,V),0.0,1.0);",
"  vec3 R=normalize(mix(toV(reflect(rd,n)),N,rough));vec3 E=env(R);vec3 F=uF0+(uPale-uF0)*pow(1.0-nv,5.0)*0.45;",
"  float lum=clamp((E.r+E.g+E.b)/9.0,0.0,1.0);return E*pow(max(F,vec3(1e-4)),vec3(1.0+0.75*(1.0-lum)))*ao*(0.82+uLift);}",
"vec3 lacq(vec3 n,vec3 rd,vec3 alb,float ao,float gl){vec3 N=toV(n),V=toV(-rd);float nv=clamp(dot(N,V),0.0,1.0);",
"  vec3 E=env(toV(reflect(rd,n)));float dif=clamp(dot(N,uKey),0.0,1.0);float fr=pow(1.0-nv,5.0);",
"  return (alb*(0.30+0.80*dif)+(0.045+0.6*fr)*E*0.35*gl)*ao;}",
"vec3 pearl(vec3 n,vec3 rd,float ao){vec3 N=toV(n),V=toV(-rd);float nv=clamp(dot(N,V),0.0,1.0);",
"  vec3 c=lacq(n,rd,uPearl,ao,1.15);c+=mix(vec3(0.05,0.06,0.13),vec3(0.11,0.07,0.08),0.5+0.5*N.x)*pow(1.0-nv,1.6)*ao;return c;}",
"vec3 fin(vec3 c){vec3 k=max(c-0.78,0.0);c=min(c,vec3(0.78))+k/(1.0+k*1.4);return pow(clamp(c,0.0,1.0),vec3(0.4545));}",
"float hash(vec3 p){p=fract(p*0.3183099+0.1);p*=17.0;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}",
"float vnoise(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.0-2.0*f);",
"  return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),",
"             mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}",
"float smin(float a,float b,float k){float h=clamp(0.5+0.5*(b-a)/k,0.0,1.0);return mix(b,a,h)-k*h*(1.0-h);}",
"float cap(vec3 p,vec3 a,vec3 b,float r){vec3 pa=p-a,ba=b-a;float h=clamp(dot(pa,ba)/dot(ba,ba),0.0,1.0);return length(pa-ba*h)-r;}",
"float ell(vec3 p,vec3 r){float k0=length(p/r),k1=length(p/(r*r));return k0*(k0-1.0)/max(k1,1e-5);}",
/* the knot, in its own units (the draft's 120 by 120 plan): two loops, each the draft's rounded band, woven over and under.
   Her words (3 December 2026): "The logo looks too thin and flat, I want you to make it thicker instead of the flat sharp look." So each band is
   now a full, rounded bar of gold (19.4 wide and 16 deep, its edges rounded to 6.5, where it was a ribbon 16.4 wide and 9 deep with edges of 2.7),
   widened outward on a line 26.5 from its middle so the window for the heart stays as it was; and it rises over the other loop and dips under it
   in one smooth swell (wv), where before it bent at hard creases that showed as dark, flat patches */
"const float KH=10.0,KW=9.7,KT=8.0,KR=6.5,KC=26.5;",
"float seg2(vec2 p,vec2 a,vec2 b){vec2 pa=p-a,ba=b-a;float h=clamp(dot(pa,ba)/dot(ba,ba),0.0,1.0);return length(pa-ba*h);}",
"float box2(vec2 w,vec2 b,float r){vec2 d=abs(w)-b+r;return length(max(d,0.0))+min(max(d.x,d.y),0.0)-r;}",
/* a jeweller's bar with rounded edges, a fine channel cut along its crown; it rises over the other loop and dips under it in turn */
"float wv(float t){t=clamp(t,-1.0,1.0);return t*(1.5-0.5*t*t);}",
"float kBand(vec3 p,float s){vec2 q=s>0.0?p.xy:p.yx;float dc=seg2(q,vec2(0.0,-32.0),vec2(0.0,32.0))-KC;",
"  float zc=-s*KH*wv(p.x/KC)*wv(p.y/KC);vec2 w=vec2(dc,p.z-zc);",
"  float b=box2(w,vec2(KW,KT),KR);float ch=box2(w-vec2(0.0,KT),vec2(1.15,1.35),0.45);",
"  return max(b,-ch)*0.84;}",
/* the heart, its stone in a gold bezel, turns on its own pivot inside the knot (jr: the cosine and sine of its turn against the gold). It sits in
   the window the two loops leave at the middle (its bezel reaches 16.35 from the centre, the loops' inner edges 16.8), so it clears them at every angle.
   hs: the heart's own motion inside the gold, as the heart of Ingenium's seal moves (x: its lift toward her; y: its beat, the size of the stone,
   which swells inside its bezel; z and w: the cosine and sine, negated, of its slow turn in its own plane, against the loops) */
"vec3 hrt(vec3 p,vec2 jr){return vec3(jr.x*p.x-jr.y*p.z,p.y,jr.y*p.x+jr.x*p.z);}",
"vec3 hrt2(vec3 p,vec2 jr,vec4 hs){vec3 q=hrt(p-vec3(0.0,0.0,hs.x),jr);return vec3(hs.z*q.x-hs.w*q.y,hs.w*q.x+hs.z*q.y,q.z);}",
"float knotD(vec3 p,float heart,vec2 jr,vec4 hs,out float id){float d=min(kBand(p,1.0),kBand(p,-1.0));id=6.0;",
"  if(heart>0.5){vec3 q=hrt2(p,jr,hs);float bz=length(vec2(length(q.xy)-14.6,q.z))-1.75;if(bz<d){d=bz;id=6.0;}",
"    float j=ell(q/hs.y,vec3(13.4,13.4,7.0))*hs.y;if(j<d){d=j;id=5.0;}}",
"  return d;}",
/* lapis lazuli: deep ultramarine, clouded, a pale vein now and then, and the gold of pyrite in tiny flecks */
"float fbm(vec3 x){float a=0.0,w=0.5;mat3 m=mat3(0.8,0.6,0.0,-0.6,0.8,0.0,0.0,0.0,1.0)*mat3(1.0,0.0,0.0,0.0,0.8,0.6,0.0,-0.6,0.8);for(int i=0;i<4;i++){a+=w*vnoise(x);x=m*x*2.03+1.7;w*=0.5;}return a;}",
"vec3 lapis(vec3 k,vec3 n,vec3 rd,float ao){float m=fbm(k*0.16);",
"  vec3 alb=mix(uEn,uEnHi,smoothstep(0.32,0.82,m));float vein=smoothstep(0.90,0.99,vnoise(k*vec3(0.5,0.18,0.5)+7.0));",
"  alb=mix(alb,vec3(0.42,0.47,0.62),vein*0.4);vec3 c=lacq(n,rd,alb,ao,1.35);",
"  vec3 kc=k*1.15,ce=floor(kc),fr=fract(kc);vec3 c0=vec3(hash(ce+1.7),hash(ce+3.1),hash(ce+5.3))*0.6+0.2;",
"  float fl=step(0.925,hash(ce))*(1.0-smoothstep(0.09,0.13+0.12*hash(ce+9.0),length(fr-c0)));return mix(c,gold(n,rd,0.25,ao)*1.2,fl*0.9);}",
/* the sapphire at the knot's heart (in the logo and in the sphere alike): its own depth (lit through its middle, deep at its edges), the window's
   reflection crisp on it with a softer sheen round it, and its gold flecks sparkling only when a fleck's facet turns to the light */
"vec3 sapph(vec3 k,vec3 n,vec3 rd,float ao){vec3 N=toV(n),V=toV(-rd);float nv=clamp(dot(N,V),0.0,1.0);",
"  vec3 c=lapis(k,n,rd,ao)*mix(0.5,1.3,pow(nv,1.5));vec3 R=reflect(-V,N);float kd=max(dot(R,uKey),0.0);",
"  c+=(pow(kd,240.0)*2.8+pow(kd,28.0)*0.2)*vec3(1.0,0.97,0.92)*ao;c+=pow(1.0-nv,3.0)*0.18*env(R)*ao;",
"  vec3 kc=k*1.15,ce=floor(kc),fr=fract(kc);vec3 c0=vec3(hash(ce+1.7),hash(ce+3.1),hash(ce+5.3))*0.6+0.2;",
"  float fl=step(0.925,hash(ce))*(1.0-smoothstep(0.05,0.1,length(fr-c0)));",
"  vec3 fn=normalize(N+(vec3(hash(ce+2.3),hash(ce+4.7),hash(ce+6.1))-0.5)*1.2);float g=pow(max(dot(reflect(-V,fn),uKey),0.0),70.0);",
"  return c+fl*g*vec3(1.0,0.9,0.68)*4.5;}",
"vec3 rayD(vec2 uv){return normalize(uCF*uFoc+uCR*uv.x+uCU*uv.y);}",
"float waves(vec2 fc){float a=0.0;",
"  for(int i=0;i<8;i++){float s=uArcS[i];if(s<0.0)continue;vec2 o=uArc[i].xy,dv=uArc[i].zw;float L=length(dv);if(L<2.0)continue;",
"    vec2 v=fc-o;float rr=length(v);float r0=mix(0.2,0.94,s)*L;float ang=acos(clamp(dot(v/max(rr,1e-3),dv/L),-1.0,1.0));",
"    float sp=0.62-0.22*s;float w=(1.1+1.5*s)*uPx;",
"    a=max(a,exp(-pow((rr-r0)/w,2.0))*smoothstep(sp,sp*0.35,ang)*smoothstep(0.0,0.14,s)*(1.0-smoothstep(0.6,1.0,s)));}",
"  return a;}"
].join("\n");

/* ---------------- the logo: the knot alone, or with its lapis heart ---------------- */
var LOGO_FS = LIB + "\n" + [
"uniform mat3 uRot;uniform float uHeart;uniform vec2 uJw;uniform vec4 uHs;",
"float map(vec3 p,out float id){return knotD(p,uHeart,uJw,uHs,id);}",
"float mapd(vec3 p){float i;return map(p,i);}",
"vec3 nrm(vec3 p,float e){const vec2 k=vec2(1.0,-1.0);return normalize(k.xyy*mapd(p+k.xyy*e)+k.yyx*mapd(p+k.yyx*e)+k.yxy*mapd(p+k.yxy*e)+k.xxx*mapd(p+k.xxx*e));}",
"float shadow(vec3 p,vec3 L){float r=1.0,t=1.2;for(int i=0;i<22;i++){float h=mapd(p+L*t);r=min(r,7.0*h/t);t+=clamp(h,0.5,5.0);if(r<0.02||t>70.0)break;}return clamp(r,0.0,1.0);}",
"void main(){vec2 fc=gl_FragCoord.xy;vec2 uv=(fc-0.5*uRes)/uRes.y;vec3 rdW=rayD(uv);",
"  vec3 ro=uCP*uRot,rd=rdW*uRot;float px=1.0/(uRes.y*uFoc);",
"  float b=dot(ro,rd),c=dot(ro,ro)-78.0*78.0,h=b*b-c;vec4 o=vec4(0.0);",
"  if(h>0.0){float sq=sqrt(h),t=max(-b-sq,0.0),t1=-b+sq,best=1e9,tb=-1.0,hit=-1.0;",
"    for(int i=0;i<110;i++){vec3 p=ro+rd*t;float d=mapd(p);float fp=px*t;if(d<0.25*fp){hit=t;break;}float k=d/fp;if(k<best){best=k;tb=t;}t+=d*0.82;if(t>t1)break;}",
"    float cov=hit>0.0?1.0:clamp(1.0-best,0.0,1.0);float tt=hit>0.0?hit:tb;",
"    if(cov>0.0&&tt>0.0){vec3 p=ro+rd*tt;float id;map(p,id);vec3 n=nrm(p,max(0.06,px*tt*0.6));vec3 nW=uRot*n;",
"      float ao=clamp(0.5+0.5*mapd(p+n*2.4)/2.4,0.0,1.0);",
"      vec3 Ls=normalize(vec3(uKey.x*0.7,uKey.y*0.7,uKey.z+0.55));vec3 Lw=uCR*Ls.x-uCU*Ls.y-uCF*Ls.z;float sh=shadow(p+n*0.4,Lw*uRot);ao*=0.66+0.34*sh;",
"      vec3 col=id<5.5?sapph(hrt2(p,uJw,uHs)/uHs.y,nW,rdW,ao):gold(nW,rdW,0.05,ao);",
"      o=vec4(fin(col)*cov,cov);}}",
"  gl_FragColor=o;}"
].join("\n");

/* ---------------- the head: an armillary sphere, the knot at its heart, a jewel for each device on its ecliptic ---------------- */
var ARM_FS = LIB + "\n" + [
"uniform mat3 uRot,uCage,uEcl,uKR;uniform vec2 uKJ;uniform vec4 uKH;uniform float uKZ;uniform float uFl;uniform vec3 uJ[6];uniform float uJR[6],uJS[6],uJH[6],uJL[6];uniform vec3 uFoot;",
"const float RM=1.08,RH=1.10,RC=0.86,KS=0.0074;",
"float band(vec3 q,float R,float w,float t){vec2 d=abs(vec2(length(q.xz)-R,q.y))-vec2(w,t);return min(max(d.x,d.y),0.0)+length(max(d,0.0))-0.006;}",
"float rcyl(vec3 p,float R,float h,float rb){vec2 d=vec2(length(p.xz)-(R-rb),abs(p.y)-(h-rb));return min(max(d.x,d.y),0.0)+length(max(d,0.0))-rb;}",
"float cone(vec3 p,float h,float r1,float r2){vec2 q=vec2(length(p.xz),p.y);vec2 k1=vec2(r2,h),k2=vec2(r2-r1,2.0*h);",
"  vec2 ca=vec2(q.x-min(q.x,(q.y<0.0)?r1:r2),abs(q.y)-h);vec2 cb=q-k1+k2*clamp(dot(k1-q,k2)/dot(k2,k2),0.0,1.0);",
"  float s=(cb.x<0.0&&ca.y<0.0)?-1.0:1.0;return s*sqrt(min(dot(ca,ca),dot(cb,cb)));}",
/* the stand: a turned stem with a knop, flaring into a domed base on a rounded plinth */
"float stand(vec3 p){float d=cap(p,vec3(0.0,-1.13,0.0),vec3(0.0,-1.52,0.0),0.028);",
"  d=smin(d,length(p-vec3(0.0,-1.25,0.0))-0.058,0.03);d=smin(d,ell(p-vec3(0.0,-1.40,0.0),vec3(0.045,0.07,0.045)),0.02);",
"  d=smin(d,cone(p-vec3(0.0,-1.555,0.0),0.045,0.16,0.035),0.03);",
"  d=smin(d,ell(p-vec3(0.0,-1.60,0.0),vec3(0.34,0.065,0.34)),0.02);d=min(d,rcyl(p-vec3(0.0,-1.635,0.0),0.42,0.024,0.014));return d;}",
"float map(vec3 p,out float id,out vec3 ax){float d=1e5;id=0.0;ax=p;float r=length(p);",
"  if(r<0.565){float ks=KS*uKZ;vec3 k=(p*uKR)/ks;float kid;d=knotD(k,1.0,uKJ,uKH,kid)*ks;id=kid;ax=hrt2(k,uKJ,uKH)/uKH.y;}else d=r-0.545;",
"  if(abs(r-RC)<0.17){vec3 q=p*uCage;",
"    float e=band(q,RC,0.030,0.013),c1=band(vec3(q.y,q.x,q.z),RC,0.024,0.011),c2=band(vec3(q.x,q.z,q.y),RC,0.024,0.011);",
"    float m=min(e,min(c1,c2));if(m<d){d=m;id=1.0;}",
"    vec3 qe=p*uEcl;float ec=band(qe,RC,0.056,0.015);if(ec<d){d=ec;id=3.0;ax=qe;}",
"    vec3 en=uEcl[1];float pe=dot(p,en);if(abs(pe)<0.13){for(int i=0;i<6;i++){vec3 q=p-uJ[i];float jd=length(q)-uJR[i];if(jd<d){d=jd;id=10.0+float(i);ax=q;}",
"      float hh=dot(q,en);float co=length(vec2(length(q-en*hh)-uJR[i]*0.97,hh))-0.0115;if(co<d){d=co;id=1.0;}}}else d=min(d,abs(pe)-0.1);",
"  }else d=min(d,abs(r-RC)-0.1);",
"  if(r>0.83&&r<1.25){float mer=band(vec3(p.x,p.z,p.y),RM,0.050,0.019);if(mer<d){d=mer;id=2.0;ax=p;}",
"    float hor=band(p,RH,0.098,0.017);if(hor<d){d=hor;id=4.0;ax=p;}",
"    vec3 pa=uCage[1];float pv=min(cap(p,pa*(RC+0.012),pa*(RM-0.03),0.015),cap(p,-pa*(RC+0.012),-pa*(RM-0.03),0.015));",
"    pv=min(pv,min(length(p-pa*(RM-0.032))-0.032,length(p+pa*(RM-0.032))-0.032));if(pv<d){d=pv;id=1.0;}",
"  }else d=min(d,r<0.83?0.852-r:r-1.21);",
"  if(p.y>1.0){float cr=min(length(p-vec3(0.0,RM+0.07,0.0))-0.042,length(vec2(length(p.xy-vec2(0.0,RM+0.158))-0.052,p.z))-0.013);if(cr<d){d=cr;id=1.0;}}else d=min(d,1.105-p.y);",
"  if(p.y<-1.0){float st=stand(p);if(st<d){d=st;id=7.0;ax=p;}}else d=min(d,p.y+1.12);",
"  return d;}",
"float mapd(vec3 p){float i;vec3 a;return map(p,i,a);}",
"float sshadow(vec3 p,vec3 L){float r=1.0,t=0.012;for(int i=0;i<18;i++){float h=mapd(p+L*t);r=min(r,10.0*h/t);t+=clamp(h,0.016,0.22);if(r<0.02||t>2.0)break;}return clamp(r,0.0,1.0);}",
"float calcAO(vec3 p,vec3 n){float o=0.0,s=1.0;for(int i=0;i<4;i++){float h=0.014+0.042*float(i);o+=(h-mapd(p+n*h))*s;s*=0.6;}return clamp(1.0-2.8*o,0.0,1.0);}",
"vec3 nrm(vec3 p,float e){const vec2 k=vec2(1.0,-1.0);return normalize(k.xyy*mapd(p+k.xyy*e)+k.yyx*mapd(p+k.yyx*e)+k.yxy*mapd(p+k.yxy*e)+k.xxx*mapd(p+k.xxx*e));}",
"float lineD(float a,float n,float R){return abs(fract(a/6.2831853*n+0.5)-0.5)*6.2831853/n*R;}",
"vec3 shade(vec3 p,vec3 n,vec3 rd,float id,vec3 ax,float ao){",
"  if(id>9.5){float idx=id-10.0,sel=0.0,hov=0.0,lt=0.0;for(int i=0;i<6;i++){if(abs(float(i)-idx)<0.5){sel=uJS[i];hov=uJH[i];lt=uJL[i];}}",
"    vec3 pe=mix(pearl(n,rd,ao),lacq(n,rd,vec3(0.62,0.30,0.04),ao,1.3),lt)*(1.0+0.16*hov);if(sel<0.002)return pe;vec3 en=lapis(ax/KS*0.5+idx*17.0,n,rd,ao);return mix(pe,en,sel);}",
"  if(id>6.5){float ry=length(ax.xz);float band_=step(-1.615,ax.y)*(1.0-smoothstep(0.012,0.016,abs(ry-0.255)));",
"    return mix(gold(n,rd,0.05,ao),lacq(n,rd,mix(uEn,uEnHi,0.3),ao,1.4),band_);}",
"  if(id>5.5)return gold(n,rd,0.045,ao);",
"  if(id>4.5)return sapph(ax,n,rd,ao);",
"  if(id>3.5){float ry=length(ax.xz)-RH;float face=step(0.011,abs(ax.y));float a=atan(ax.z,ax.x);",
"    float tk=(1.0-smoothstep(0.004,0.0065,lineD(a,36.0,RH)))*step(abs(ry),0.064);",
"    float en=face*(1.0-smoothstep(0.064,0.07,abs(ry)))*(1.0-tk);",
"    vec3 g=gold(n,rd,0.06,ao);vec3 e=lacq(n,rd,mix(uEn,uEnHi,0.18+0.12*sin(a*3.0+1.0)),ao,1.45);return mix(g,e,en);}",
"  if(id>2.5){float ry=length(ax.xz)-RC;float face=step(0.010,abs(ax.y));float a=atan(ax.z,ax.x);",
"    float tk=(1.0-smoothstep(0.0035,0.006,lineD(a,12.0,RC)))*step(abs(ry),0.04);float fine=(1.0-smoothstep(0.0012,0.0028,lineD(a,72.0,RC)))*step(abs(ry-0.028),0.010);",
"    float en=face*(1.0-smoothstep(0.036,0.042,abs(ry)))*(1.0-tk);",
"    vec3 g=gold(n,rd,0.06,ao);vec3 e=lacq(n,rd,mix(uEn,uEnHi,0.25),ao,1.45);return mix(g,e,en)*(1.0-0.5*fine*face);}",
"  if(id>1.5){float ry=length(ax.xy)-RM;float face=step(0.012,abs(ax.z));float a=atan(ax.y,ax.x);",
"    float t5=(1.0-smoothstep(0.0022,0.0042,lineD(a,72.0,RM)))*step(0.012,ry);float t30=(1.0-smoothstep(0.003,0.0055,lineD(a,12.0,RM)))*step(-0.026,ry);",
"    float ln=1.0-smoothstep(0.0018,0.0034,abs(ry-0.008));float eng=face*max(max(t5,t30)*step(ry,0.044),ln);",
"    return gold(n,rd,0.06,ao)*(1.0-0.62*eng);}",
"  return gold(n,rd,0.05,ao);}",
"void main(){vec2 fc=gl_FragCoord.xy;vec2 uv=(fc-0.5*uRes)/uRes.y;vec3 rdW=rayD(uv);vec3 ro=uCP*uRot,rd=rdW*uRot;float px=1.0/(uRes.y*uFoc);",
"  vec4 bg=vec4(0.0);",
/* the shadow it casts on the desk below, soft, and by night a quiet light behind it */
"  if(rdW.y<0.0){float tp=(uFoot.y-uCP.y)/rdW.y;vec3 P=uCP+rdW*tp;float dd=length(P.xz-uFoot.xz);",
"    float a=(0.30*exp(-dd*dd/0.06)+0.14*exp(-dd*dd/0.5))*mix(1.0,1.5,uNight);bg=vec4(vec3(0.0),min(a,0.6));}",
"  float gl=uNight*0.20*exp(-dot(uv-vec2(0.0,0.05),uv-vec2(0.0,0.05))*7.0);bg.rgb+=uGlow*0.5*gl;bg.a=max(bg.a,gl*0.6);",
"  vec4 o=vec4(0.0);float t=1e9,t1=-1.0;",
"  float b=dot(ro,rd),c=dot(ro,ro)-1.31*1.31,h=b*b-c;if(h>0.0){float sq=sqrt(h);t=max(-b-sq,0.0);t1=-b+sq;}",
"  vec3 rs=ro-vec3(0.0,-1.40,0.0);b=dot(rs,rd);c=dot(rs,rs)-0.51*0.51;h=b*b-c;if(h>0.0){float sq=sqrt(h);t=min(t,max(-b-sq,0.0));t1=max(t1,-b+sq);}",
"  if(t1>t){float best=1e9,tb=-1.0,hit=-1.0;",
"    for(int i=0;i<120;i++){vec3 p=ro+rd*t;float d=mapd(p);float fp=px*t;if(d<0.3*fp){hit=t;break;}float k=d/fp;if(k<best){best=k;tb=t;}t+=d*0.86;if(t>t1)break;}",
"    float cov=hit>0.0?1.0:clamp(1.0-best,0.0,1.0);float tt=hit>0.0?hit:tb;",
"    if(cov>0.0&&tt>0.0){vec3 p=ro+rd*tt;float id;vec3 ax;map(p,id,ax);vec3 n=nrm(p,max(0.0012,px*tt*0.5));vec3 nW=uRot*n;",
"      float ao=calcAO(p,n);vec3 Ls=normalize(vec3(uKey.x*0.8,uKey.y*0.8,uKey.z+0.35));vec3 Lw=uCR*Ls.x-uCU*Ls.y-uCF*Ls.z;",
"      ao*=0.64+0.36*sshadow(p+n*0.003,Lw*uRot);vec3 col=shade(p,nW,rdW,id,ax,ao);col*=1.0-0.16*smoothstep(5.0,6.7,tt);",
"      col+=uFl*0.0;o=vec4(fin(col)*cov,cov);}}",
"  vec4 r=o+bg*(1.0-o.a);",
"  gl_FragColor=r;}"
].join("\n");

/* ---------------- small mathematics ---------------- */
function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
function crs(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
function nrm(a) { var l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
function sc(a, k) { return [a[0] * k, a[1] * k, a[2] * k]; }
function ad(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }
/* 3 by 3, by columns: [c0, c1, c2] (each an axis) */
function mulM(M, v) { return [M[0][0] * v[0] + M[1][0] * v[1] + M[2][0] * v[2], M[0][1] * v[0] + M[1][1] * v[1] + M[2][1] * v[2], M[0][2] * v[0] + M[1][2] * v[1] + M[2][2] * v[2]]; }
function cols(M) { return new Float32Array([M[0][0], M[0][1], M[0][2], M[1][0], M[1][1], M[1][2], M[2][0], M[2][1], M[2][2]]); }
function rotYX(yaw, pitch) { var cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  /* R = RY(yaw) * RX(pitch); its columns are the object's axes seen from the world */
  return [[cy, 0, -sy], [sy * sp, cp, cy * sp], [sy * cp, -sp, cy * cp]]; }
function camera(P, T, foc) { var F = nrm(sub(T, P)), R = nrm(crs(F, [0, 1, 0])), U = crs(R, F); return { P: P, F: F, R: R, U: U, foc: foc }; }
function project(cam, X, w, h) { var v = sub(X, cam.P), z = dot(v, cam.F), sx = dot(v, cam.R) / z * cam.foc, sy = dot(v, cam.U) / z * cam.foc; return { x: w / 2 + sx * h, y: h / 2 - sy * h, z: z, s: cam.foc / z * h }; }
function hexLin(h) { h = h.replace("#", ""); var r = parseInt(h.slice(0, 2), 16) / 255, g = parseInt(h.slice(2, 4), 16) / 255, b = parseInt(h.slice(4, 6), 16) / 255; return [Math.pow(r, 2.2), Math.pow(g, 2.2), Math.pow(b, 2.2)]; }

/* ---------------- WebGL ---------------- */
var VS = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
function makeGL(cv) {
  var gl = null; try { gl = cv.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: "low-power" }); } catch (e) {}
  return gl;
}
function program(gl, fs) {
  function sh(t, s) { var x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; }
  var pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs)); gl.bindAttribLocation(pr, 0, "p"); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
  gl.useProgram(pr); var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  var U = {}; return { pr: pr, u: function (n) { return U[n] !== undefined ? U[n] : (U[n] = gl.getUniformLocation(pr, n)); } };
}

/* ---------------- the palettes, as the drawings need them (the page gives the same names its own colours) ---------------- */
var PAL = {
  lapis:    { f0: [1.0, 0.78, 0.40], pale: [1.0, 0.86, 0.6], en: "#13277a", enHi: "#2f55c4", pearl: "#f3f1ec", glow: [0.35, 0.5, 1.0], waveD: "#2a4aa3", waveN: "#9fb6ff" },
  sapphire: { f0: [0.90, 0.88, 0.84], pale: [0.98, 0.97, 0.95], en: "#0c2266", enHi: "#2a62d0", pearl: "#f2f3f6", glow: [0.4, 0.55, 1.0], waveD: "#1f4fa0", waveN: "#a8c2ff" },
  amethyst: { f0: [1.0, 0.78, 0.40], pale: [1.0, 0.86, 0.6], en: "#3a1676", enHi: "#7346c8", pearl: "#f4f0f6", glow: [0.6, 0.42, 1.0], waveD: "#6a3fb5", waveN: "#cdb6ff" },
  rose:     { f0: [0.98, 0.62, 0.50], pale: [1.0, 0.84, 0.78], en: "#6e1f3a", enHi: "#b4506e", pearl: "#f8efee", glow: [1.0, 0.5, 0.62], waveD: "#a44a62", waveN: "#ffc0cf" },
  garnet:   { f0: [1.0, 0.78, 0.40], pale: [1.0, 0.86, 0.6], en: "#4e0716", enHi: "#9a1d36", pearl: "#f6f0ea", glow: [1.0, 0.36, 0.4], waveD: "#8f2335", waveN: "#ffb0b8" },
  onyx:     { f0: [0.95, 0.80, 0.55], pale: [1.0, 0.92, 0.78], en: "#0a0a0d", enHi: "#2a2a33", pearl: "#f5f2ea", glow: [1.0, 0.85, 0.55], waveD: "#5a4a2a", waveN: "#f0d9a0" }
};
function setLook(gl, P, pal, night) {
  var L = PAL[pal] || PAL.lapis;
  gl.uniform3fv(P.u("uF0"), L.f0); gl.uniform3fv(P.u("uPale"), L.pale);
  gl.uniform3fv(P.u("uEn"), hexLin(L.en)); gl.uniform3fv(P.u("uEnHi"), hexLin(L.enHi)); gl.uniform3fv(P.u("uPearl"), hexLin(L.pearl));
  gl.uniform3fv(P.u("uGlow"), L.glow); gl.uniform1f(P.u("uNight"), night ? 1 : 0);
  gl.uniform3fv(P.u("uWave"), hexLin(night ? L.waveN : L.waveD).map(function (x) { return Math.pow(x, 0.4545); }));
}
function setCam(gl, P, cam, w, h, ratio) {
  gl.uniform2f(P.u("uRes"), w, h); gl.uniform3fv(P.u("uCP"), cam.P); gl.uniform3fv(P.u("uCF"), cam.F); gl.uniform3fv(P.u("uCR"), cam.R); gl.uniform3fv(P.u("uCU"), cam.U);
  gl.uniform1f(P.u("uFoc"), cam.foc); gl.uniform1f(P.u("uPx"), ratio);
}
function keyLight(px, py) { return nrm([-0.5 + px * 0.55, -0.66 + py * 0.3, 0.56]); }

/* ---------------- the rest: nothing moves for long with nobody there ---------------- */
var Still = (function () {
  var touchy = false; try { touchy = matchMedia("(pointer:coarse)").matches; } catch (e) {}
  var REST = touchy ? 12000 : 30000, last = performance.now(), resting = false, subs = [];
  function touched() { last = performance.now(); if (resting) { resting = false; D.documentElement.classList.remove("nx-rest"); subs.forEach(function (f) { try { f(); } catch (e) {} }); } }
  ["pointerdown", "pointermove", "keydown", "wheel", "touchstart", "input", "focusin", "scroll"].forEach(function (k) { W.addEventListener(k, touched, { capture: true, passive: true }); });
  D.addEventListener("visibilitychange", function () { if (D.hidden) rest(); else touched(); });
  function rest() { if (!resting) { resting = true; D.documentElement.classList.add("nx-rest"); } }
  setInterval(function () { if (!resting && performance.now() - last > REST) rest(); }, 1000);
  return { now: function () { return resting || D.hidden; }, wake: function (f) { subs.push(f); }, touched: touched, rest: rest };
})();
/* ---------------- on the screen: nothing is drawn for a drawing that is off the screen or inside a hidden page ---------------- */
var Vis = (function () {
  var seen = new WeakMap(), io = null;
  try { io = new IntersectionObserver(function (es) { es.forEach(function (e) { var r = seen.get(e.target); if (!r) return; r.v = e.isIntersecting; if (r.v) r.f.forEach(function (f) { try { f(); } catch (x) {} }); }); }); } catch (e) { io = null; }
  return {
    watch: function (cv, f) { var r = seen.get(cv); if (!r) { r = { v: true, f: [] }; seen.set(cv, r); if (io) io.observe(cv); } r.f.push(f); },
    on: function (cv) { var r = seen.get(cv); if (r && !r.v) return false; var b = cv.getBoundingClientRect(); return b.width >= 4 && b.height >= 4; }
  };
})();
/* There was a rule here that one scene moved at a time: while a logo turned, the sphere's own turning waited. It was the fault she saw
   (3 December 2026: "the sphere and logos are moving even slower now, there must be in bug in the animation"): a logo that was hidden or scrolled
   away in the middle of its turn never said it had finished, so the sphere waited for good. The rule is gone: the logos and the sphere now move
   together, as Ingenium's seal and its Home do. Each still draws at most 30 times a second, only while it is on the screen, and not at all at rest. */
var motion = function () { var m = D.documentElement.getAttribute("data-motion") || "full"; try { if (matchMedia("(prefers-reduced-motion: reduce)").matches) m = "minimal"; } catch (e) {} return m; };

/* ---------------- sound: a soft tick and a small chime, only after a press ---------------- */
var Snd = (function () { var ac = null, on = true;
  function ctx() { if (!ac) { try { ac = new (W.AudioContext || W.webkitAudioContext)(); } catch (e) { ac = null; } } return ac; }
  function tone(f, dur, g, t0) { var c = ctx(); if (!c || !on) return; var o = c.createOscillator(), a = c.createGain(), t = c.currentTime + (t0 || 0); o.type = "sine"; o.frequency.value = f;
    a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + 0.006); a.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(a); a.connect(c.destination); o.start(t); o.stop(t + dur + 0.02); }
  return { tick: function () { tone(2400, 0.05, 0.025); tone(1200, 0.07, 0.012); }, chime: function () { tone(1318.5, 1.2, 0.03); tone(1975.5, 1.0, 0.018, 0.09); tone(2637, 0.8, 0.01, 0.18); },
    set: function (v) { on = !!v; }, on: function () { return on; } };
})();

/* ---------------- the weight: how the knot turns when it is pressed ----------------
   Her words (3 December 2026): "The twirl of the Nexus logo looks superficial, I want you to change it and have the logo swirl against its other
   spots and the sapphire crystals as well. Right now the logo looks flat and one dimensional when it flips but I want it to look like a real 3D
   weighted object spinning on its own and swaying. I want a real nice and sophisticated looking animation that fits the app's sleek and refined
   elegant look."
   A press sets a lead going round once, quick at first and slowing, as a flick does. The knot follows the lead as a weighted thing does: slow to
   start, then running on a little past the front and coming back to rest. Its speed tips its upright toward her (so its upper edges show as it
   goes round) and its gathering and slowing lean it to one side and then the other; when it stops it sways, less each time, until it is still.
   The sapphire heart turns on its own pivot inside the gold: it lags behind the loops as they set off, runs on past them as they slow, and swings
   back, so the gold and the stone catch the light at different moments. All of it is worked out step by step (240 small steps a second), so a
   second press while it turns adds a second turn without a jolt. She found it slow (3 December 2026), so it is now as brisk as Ingenium's
   flourishes, which take about a second. The numbers were tried in a simulation first (scratch tool sim.js): the turn is all but done in seven
   tenths of a second (352 of its 360 degrees), the heart swings up to about 34 degrees against the gold, the knot tips up to about 10 degrees,
   and after about 1.2 seconds nothing moves by more than a degree. */
var TAU = Math.PI * 2;
function Weight() {
  var DUR = 1.1, WN = 10, ZN = 0.55, JWN = 13, JZ = 0.42, SWN = 7, SZ = 0.28, NA = 0.15, RA = 0.09, AREF = 131, VREF = 3 * TAU / DUR;
  var K = WN * WN, C = 2 * ZN * WN, KJ = JWN * JWN, CJ = 2 * JZ * JWN, KS = SWN * SWN, CS = 2 * SZ * SWN;
  var M = { pt: 0, th: 0, w: 0, acc: 0, nod: 0, nv: 0, roll: 0, rv: 0, ga: 0, gv: 0, l0: 0, l1: 0, lt: -99, last: -99 };
  function lead(t) { var u = (t - M.lt) / DUR; if (u >= 1) return [M.l1, 0]; if (u <= 0) return [M.l0, 0]; var r = 1 - u; return [M.l0 + (M.l1 - M.l0) * (1 - r * r * r), (M.l1 - M.l0) * 3 * r * r / DUR]; }
  /* still once nothing moves by more than a quarter of a degree, which no eye can follow; it then rests exactly as it began */
  function busy() { return M.pt - M.lt < DUR || Math.abs(M.th - M.l1) > 0.004 || Math.abs(M.w) > 0.02 || Math.abs(M.ga - M.th) > 0.005 || Math.abs(M.gv - M.w) > 0.03 ||
    Math.abs(M.nod) > 0.004 || Math.abs(M.nv) > 0.02 || Math.abs(M.roll) > 0.004 || Math.abs(M.rv) > 0.02; }
  /* a press (a second within a quarter of a second is the same press, as when the knot's own frame passes the press on) */
  function press() { if (M.pt - M.last < 0.25) return false; M.last = M.pt; M.l0 = lead(M.pt)[0]; M.l1 += TAU; M.lt = M.pt; return true; }
  function step(dt) {
    if (!(dt > 0)) return; var n = Math.max(1, Math.ceil(dt * 240)), h = dt / n;
    for (var i = 0; i < n; i++) {
      M.pt += h; var L = lead(M.pt);
      var a = K * (L[0] - M.th) + C * (L[1] - M.w); M.w += a * h; M.th += M.w * h; M.acc += (a - M.acc) * Math.min(1, h * 30);
      var ja = KJ * (M.th - M.ga) + CJ * (M.w - M.gv); M.gv += ja * h; M.ga += M.gv * h;
      var na = KS * (NA * M.w / VREF - M.nod) - CS * M.nv; M.nv += na * h; M.nod += M.nv * h;
      var ra = KS * (RA * M.acc / AREF - M.roll) - CS * M.rv; M.rv += ra * h; M.roll += M.rv * h;
    }
    /* still again: every turn is whole, so it rests exactly as it began */
    if (!busy()) { M.th = M.w = M.acc = M.nod = M.nv = M.roll = M.rv = M.ga = M.gv = M.l0 = M.l1 = 0; }
  }
  return { press: press, step: step, busy: busy, s: M };
}
/* the knot's turn: about its own upright (yaw), then its upright tipped toward her or away (nod) and leaned to a side (roll); by columns */
function turnM(yaw, nod, roll) {
  var cy = Math.cos(yaw), sy = Math.sin(yaw), cn = Math.cos(nod), sn = Math.sin(nod), cr = Math.cos(roll), sr = Math.sin(roll);
  function app(v) { var a = [v[0], cn * v[1] - sn * v[2], sn * v[1] + cn * v[2]]; return [cr * a[0] - sr * a[1], sr * a[0] + cr * a[1], a[2]]; }
  return [app([cy, 0, -sy]), app([0, 1, 0]), app([sy, 0, cy])];
}
/* how much of the turn's lean, sway and swing the Motion choice allows: Full all of it, Calm half, Still none (a press then only glistens) */
function amp() { var m = motion(); return m === "minimal" ? 0 : (m === "calm" ? 0.5 : 1); }

/* ---------------- Ingenium's seal, given to the knot ----------------
   Her words (3 December 2026): "I also want the logo to turn by itself now and then, for example once a minute while I use the app. I want it to
   have the same animations as Ingenium's engine button logo on its header and the sphere 3D header design from the Home page."
   The clocks, curves and numbers below are Ingenium's own (its seal: R104, R175 and the page's own styles; its Home: R261 and R264), carried
   from the seal's flat layers to the knot in 3D. Ingenium's star is the knot's two loops, its ring and its heart are the sapphire:
   - the sway (Ingenium's islSway): the whole knot turns 18 degrees to each side and tips 5 degrees, over 7 seconds, easing in and out; it waits
     while the pointer is near (Ingenium's waits under the pointer), and goes on in Calm;
   - the lift (islLift): the sapphire rises toward her twice in the same 7 seconds;
   - the engine (sealEngine): in the logos, the loops turn in their own plane a quarter at a time, 9 seconds a round, on Ingenium's own curve;
     at the sphere's heart they turn steadily the other way, as the engine at the heart of Ingenium's Home does (oxEngine: 9 seconds a round,
     13 in Calm, the pace Ingenium's Home gives it, used for the logos' Calm too);
   - the counter-turn (sealCounter): the sapphire turns against the loops, once in 6.4 seconds;
   - the beat (sealBeat): the sapphire swells twice in each 3.2 seconds, a heart's two beats (to 1.08 of its size, so that it stays in its bezel);
   - a press plays one of Ingenium's flourishes (R175), never the same twice running: the spin, the pulse, the hop, the wobble, the twirl, the
     beat, and the weighted turn she approved; every seventh press, the grand one (the spin and the hop together); a press while one plays
     queues one more, as Ingenium's does. Each part keeps Ingenium's length, curve and keyframes; what grows in Ingenium (its heart, its ring)
     grows here by a third to a half as much, so that the stone stays in its bezel and the knot in its frame. Only the motion is Ingenium's:
     her words (3 December 2026): "I want the blue circle to be removed from the Nexus logo. The logo of the app is the 3D design only with no
     added circles to make it look like a seal its not needed." So the glow behind Ingenium's seal and the ripple round it are not drawn here;
   - about once a minute of use (not counting rest), a logo turns by itself: the weighted turn, quietly.
   With Motion: Still (or the device's own Reduce motion) nothing moves, and a press only sounds its chime. */
var DEG = Math.PI / 180;
function fr(x) { return x - Math.floor(x); }
function cl(x) { return x < 0 ? 0 : (x > 1 ? 1 : x); }
/* a CSS timing curve, cubic-bezier(x1, y1, x2, y2): for a share of the time, the share of the way */
function bez(x1, y1, x2, y2) {
  var cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx, cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
  function X(t) { return ((ax * t + bx) * t + cx) * t; }
  function Y(t) { return ((ay * t + by) * t + cy) * t; }
  return function (x) {
    if (x <= 0) return 0; if (x >= 1) return 1;
    var t = x, i, v;
    for (i = 0; i < 8; i++) { v = X(t) - x; if (Math.abs(v) < 1e-6) return Y(t); var s = (3 * ax * t + 2 * bx) * t + cx; if (Math.abs(s) < 1e-6) break; t -= v / s; if (t < 0 || t > 1) break; }
    var lo = 0, hi = 1; t = x;
    for (i = 0; i < 30; i++) { v = X(t); if (Math.abs(v - x) < 1e-6) break; if (v < x) lo = t; else hi = t; t = (lo + hi) / 2; }
    return Y(t);
  };
}
/* CSS's ease-in-out and ease-out, and the curves Ingenium's seal and flourishes name */
var EZ = { io: bez(0.42, 0, 0.58, 1), out: bez(0, 0, 0.58, 1), eng: bez(0.45, 0.05, 0.55, 0.95), spring: bez(0.2, 0.8, 0.25, 1), spin: bez(0.25, 0.9, 0.3, 1), ring: bez(0.3, 0.8, 0.3, 1) };
/* keyframes as a browser plays them (F: [[offset, value], ...]): kf runs the curve anew between each two frames, as a CSS animation does;
   kfw runs it once over the whole and goes straight from frame to frame, as a scripted animation does (R175's flourishes are scripted) */
function kf(F, u, ez) {
  if (u <= F[0][0]) return F[0][1];
  for (var i = 1; i < F.length; i++) if (u <= F[i][0]) { var a = F[i - 1], b = F[i], w = (u - a[0]) / ((b[0] - a[0]) || 1); return a[1] + (b[1] - a[1]) * (ez ? ez(w) : w); }
  return F[F.length - 1][1];
}
function kfw(F, u, ez) { return kf(F, ez(cl(u))); }
/* turns, by columns as turnM's: about x (a nod), about y (a turn), about z (in the knot's own plane: counterclockwise as she sees it) */
function rx(a) { var c = Math.cos(a), s = Math.sin(a); return [[1, 0, 0], [0, c, s], [0, -s, c]]; }
function ry(a) { var c = Math.cos(a), s = Math.sin(a); return [[c, 0, -s], [0, 1, 0], [s, 0, c]]; }
function rz(a) { var c = Math.cos(a), s = Math.sin(a); return [[c, s, 0], [-s, c, 0], [0, 0, 1]]; }
function mm(A, B) { return [mulM(A, B[0]), mulM(A, B[1]), mulM(A, B[2])]; }
/* the knot's whole turn, outermost first: its lean (the weighted turn's, and the twirl's), its nod toward her (the weighted turn's), its turn
   about its upright (the sway, the wobble, the weighted turn, the pointer), the sway's tip, and last its loops' turn in their own plane (the
   engine). In CSS's terms: Ingenium's seal sways by rotateY and rotateX, and its star turns inside it by rotate; CSS counts a turn clockwise and
   a tip the other way, so their signs are turned here. */
function orient(o) { return mm(rz(o.lean), mm(rx(o.nodW), mm(ry(o.yaw), mm(rx(o.nodO), rz(o.spin))))); }
/* the heart's motion for the shader (hs): its lift, its size, and its turn against the loops */
function hsOf(o) { var r = o.ht - o.spin; return [o.lift, o.beat, Math.cos(r), -Math.sin(r)]; }
var SWAY = [[0, -1], [0.5, 1], [1, -1]], LIFT = [[0, 0], [0.25, 1], [0.5, 0], [0.75, 1], [1, 0]],
  ENG = [[0, 0], [0.22, 90], [0.44, 180], [0.66, 270], [0.88, 360], [1, 360]], BEAT = [[0, 1], [0.14, 1.18], [0.28, 1.04], [0.42, 1.12], [0.56, 1], [1, 1]];
/* home: the knot at the sphere's heart (it turns steadily, as the engine of Ingenium's Home does, and it never turns by itself: it is always
   turning); otherwise a logo */
function SealMotion(home) {
  var wt = Weight(), T = 0, sw = 1.75, eng = 0, ctr = 0, bt = 0, F = null, again = false, count = 0, prev = "", next = 40 + Math.random() * 30;
  /* the sway starts a quarter through, so the knot first faces her as it swings */
  var ORDER = ["spin", "pulse", "hop", "wobble", "twirl", "beat", "turn"].filter(function (n) { return !home || n !== "hop"; });
  /* how long each flourish lasts: its longest part */
  var LONG = { spin: 1.3, pulse: 1.17, hop: 1.0, wobble: 1.25, twirl: 1.1, beat: 1.1, grand: 1.3 };
  function pick() { count++; if (count % 7 === 0) return "grand"; var c = ORDER.filter(function (n) { return n !== prev; }); return c[Math.floor(Math.random() * c.length)]; }
  function start(name, auto) { if (!auto) prev = name; F = { name: name, t0: T, d: Math.random() < 0.5 ? -1 : 1, auto: !!auto }; if (name === "turn") wt.press(); return name; }
  /* a press: the flourish it plays, "again" (one more is queued), or "still" (Motion: Still: nothing moves) */
  function press(noMove) {
    if (noMove) return "still";
    if (F && !F.auto) { again = true; return "again"; }
    next = Math.max(next, T + 55 + Math.random() * 10);
    return start(pick(), false);
  }
  /* o: hover (the sway waits), calm, still (Motion: Still), seen (seconds on the screen). Gives the name of a flourish it began, if any */
  function step(dt, o) {
    if (o.still) { F = null; again = false; if (wt.busy()) wt = Weight(); return ""; }
    T += dt; if (!o.hover) sw += dt; eng += dt / (o.calm ? 13 : 9); ctr += dt / 6.4; bt += dt / 3.2;
    wt.step(dt);
    var began = "";
    if (F && (F.name === "turn" ? !wt.busy() : T - F.t0 >= LONG[F.name])) { F = null; if (again) { again = false; began = start(pick(), false); } }
    if (!home && !F && !wt.busy() && o.seen > 2 && T >= next) { began = start("turn", true); next = T + 55 + Math.random() * 10; }
    return began;
  }
  /* a: how much of the weighted turn's lean and swing Motion allows (Full 1, Calm 0.5) */
  function pose(a, noMove) {
    if (noMove) return { yaw: 0, nodO: 0, nodW: 0, lean: 0, spin: 0, ht: 0, beat: 1, lift: 0, zoom: 1, jw: 0 };
    var M = wt.s, s = kf(SWAY, fr(sw / 7), EZ.io), hb = 0.45 * (kf(BEAT, fr(bt), EZ.io) - 1);
    var o = { yaw: M.th + 18 * DEG * s, nodO: 5 * DEG * s, nodW: M.nod * a, lean: M.roll * a, spin: home ? TAU * fr(eng) : -DEG * kf(ENG, fr(eng), EZ.eng),
      ht: (home ? -1 : 1) * TAU * fr(ctr), beat: 1, lift: 4 * kf(LIFT, fr(sw / 7), EZ.io), zoom: 1, jw: (M.ga - M.th) * a };
    if (F && F.name !== "turn") {
      var t = T - F.t0, d = F.d, n = F.name;
      /* the spin: the loops go round once (1.15 s), the sapphire once the other way (1.3 s), and it swells (0.9 s) */
      if (n === "spin" || n === "grand") { o.spin -= d * TAU * EZ.spin(cl(t / 1.15)); o.ht += d * TAU * EZ.ring(cl(t / 1.3)); hb += 0.35 * (kfw([[0, 1], [0.35, 1.14], [1, 1]], t / 0.9, EZ.io) - 1); }
      /* the pulse: the whole knot swells and settles (0.95 s) */
      if (n === "pulse") o.zoom *= 1 + 0.5 * (kfw([[0, 1], [0.28, 1.13], [0.6, 0.97], [0.8, 1.03], [1, 1]], t / 0.95, EZ.out) - 1);
      /* the wobble: it turns 30 degrees one way, 20 back, 11 and 4, and is still (1.25 s) */
      if (n === "wobble") o.yaw += d * DEG * kfw([[0, 0], [0.2, 30], [0.45, -20], [0.68, 11], [0.86, -4], [1, 0]], t / 1.25, EZ.io);
      /* the twirl: the whole knot goes round in her view, drawing in and out, while its loops go half round against it (1.1 s) */
      if (n === "twirl") { var e = EZ.spring(cl(t / 1.1)); o.lean -= d * DEG * kf([[0, 0], [0.45, 180], [0.8, 360], [1, 360]], e); o.zoom *= kf([[0, 1], [0.45, 0.9], [0.8, 1.04], [1, 1]], e); o.spin += d * Math.PI * e; }
      /* the beat: the sapphire beats twice, strongly, and the knot with it, a little (1.1 s) */
      if (n === "beat") { hb += 0.35 * (kfw([[0, 1], [0.14, 1.3], [0.3, 1.04], [0.46, 1.24], [0.7, 1], [1, 1]], t / 1.1, EZ.io) - 1); o.zoom *= 1 + 0.5 * (kfw([[0, 1], [0.14, 1.04], [0.3, 1], [0.46, 1.03], [1, 1]], t / 1.1, EZ.io) - 1); }
    }
    o.beat = 1 + Math.min(0.12, hb); return o;
  }
  return { press: press, step: step, pose: pose, busy: function () { return !!F || wt.busy(); }, state: function () { return wt.s; },
    playing: function () { return F ? F.name : ""; }, soon: function (s) { next = T + s; } };
}

/* ================= the logo ================= */
/* the box the logo hops in (R175's hop), with nothing else in it: put into the page once */
var fxDone = false;
function fxStyle() {
  if (fxDone) return; fxDone = true;
  var s = D.createElement("style");
  s.textContent = ".nx-fx{position:relative;display:inline-grid;place-items:center;flex:none;vertical-align:middle}";
  (D.head || D.documentElement).appendChild(s);
}
function anim(el, k, o) { try { return el.animate(k, o); } catch (e) { return null; } }
function Logo(cv, opt) {
  opt = opt || {};
  var gl = makeGL(cv), P = null, raf = 0, T0 = performance.now(), yaw = 0, pitch = 0, ty = 0, tp = 0, sweep = -9, sweepT = -1, near = false, reach = false, lastKey = "", last = 0, seen = 0, lastPress = -1e9, sm = SealMotion(false);
  if (!gl) return null;
  try { P = program(gl, LOGO_FS); } catch (e) { W.__nxWhy = String(e).slice(0, 400); return null; }
  /* the camera: as close as a hand holds a jewel (380 of the knot's units away, where it stood at 620), its lens widened so the knot fills the
     frame as before. Up close the near side of the knot is larger than the far side as it turns, as it is for a real thing; from far off it
     turned like a flat card. */
  var DIST = 380, cam = camera([0, 0, DIST], [0, 0, 0], (opt.foc || 3.9) * DIST / 620);
  /* the one part of a flourish not drawn in 3D: the hop moves the whole logo, so it moves the box the logo sits in (as in R175) */
  var fx = null;
  if (cv.parentNode && W.Element && Element.prototype.animate) {
    fxStyle(); var box = D.createElement("span"); box.className = "nx-fx";
    cv.parentNode.insertBefore(box, cv); box.appendChild(cv); fx = { box: box };
  }
  function look() { return (D.documentElement.getAttribute("data-pal") || "lapis") + (D.documentElement.getAttribute("data-mode") === "night" ? "n" : "d") + (D.documentElement.getAttribute("data-logo") || "heart") + (D.documentElement.getAttribute("data-gold") || "deep"); }
  /* her words (3 December 2026): "I want you to also update Nexus' logo's gold colour to match the deeper gold and please update every gold inside
     the app accordingly": the logo is drawn in the sphere's deeper gold (the room of stronger contrast), and in its lighter gold when Gold: Light is chosen */
  function gold(light) { gl.uniform1f(P.u("uCon"), 1); gl.uniform1f(P.u("uLift"), light ? 0.1 : 0); }
  /* hs: the heart's lift, size and turn (hsOf); zoom: the whole knot's size (the camera's lens draws in, so the knot never leaves its bound) */
  function render(cw, ch, ratio, R, jw, hs, zoom, key, sw, t, pal, nt, heart, light) {
    var c = zoom === 1 ? cam : { P: cam.P, F: cam.F, R: cam.R, U: cam.U, foc: cam.foc * zoom };
    gl.viewport(0, 0, cw, ch); gl.useProgram(P.pr); setCam(gl, P, c, cw, ch, ratio); setLook(gl, P, pal, nt);
    gl.uniformMatrix3fv(P.u("uRot"), false, cols(R)); gl.uniform1f(P.u("uHeart"), heart ? 1 : 0); gl.uniform2f(P.u("uJw"), Math.cos(jw), Math.sin(jw)); gl.uniform4fv(P.u("uHs"), hs);
    gl.uniform1f(P.u("uSweep"), sw); gl.uniform3fv(P.u("uKey"), key); gl.uniform1f(P.u("uT"), t); gold(light);
    for (var i = 0; i < 8; i++) gl.uniform1f(P.u("uArcS[" + i + "]"), -1);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  /* the heat: at most 30 drawings a second; nothing at all while it is off the screen, inside a hidden page, or at rest (the knot then stands as it
     was, as Ingenium's seal does at rest); with Motion: Still, one drawing and no more */
  function frame(now) {
    raf = 0;
    if (!Vis.on(cv)) { last = 0; seen = 0; return; }
    var rest = Still.now(), m = motion(), noMove = m === "minimal";
    if (last && now - last < 31 && !rest) { raf = requestAnimationFrame(frame); return; }
    /* the pace is set in seconds, not in drawings: a device that draws fewer pictures a second shows the same motion in fewer steps, never more
       slowly (up to a quarter of a second between two drawings; it was a twentieth, which slowed every motion on a device that drew slowly) */
    var dt = last ? Math.min(0.25, Math.max(0, (now - last) / 1000)) : 1 / 30, t = (now - T0) / 1000; last = now; seen += dt;
    var r = cv.getBoundingClientRect(), dpr = Math.min(1.25, W.devicePixelRatio || 1), cw = Math.max(8, Math.round(r.width * dpr)), ch = Math.max(8, Math.round(r.height * dpr));
    if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; }
    if (noMove) { ty = tp = yaw = pitch = 0; }
    var f = 1 - Math.pow(0.004, dt); yaw += (ty - yaw) * f; pitch += (tp - pitch) * f;
    var began = sm.step(dt, { hover: reach, calm: m === "calm", still: noMove, seen: seen }); if (began) play(began, false);
    if (sweepT >= 0) { var v = (t - sweepT) / 0.95; sweep = -1.25 + 2.5 * v; if (v >= 1) { sweepT = -1; sweep = -9; } }
    var o = sm.pose(amp(), noMove), H = D.documentElement; o.yaw += yaw; o.nodW += pitch;
    render(cw, ch, dpr, orient(o), o.jw, hsOf(o), o.zoom, keyLight(yaw * 0.8, -pitch * 0.8), sweep, t,
      H.getAttribute("data-pal") || "lapis", H.getAttribute("data-mode") === "night", (H.getAttribute("data-logo") || "heart") === "heart", H.getAttribute("data-gold") === "light");
    lastKey = look();
    var moving = !noMove || sm.busy() || sweepT >= 0;
    if (moving && !rest) raf = requestAnimationFrame(frame); else last = 0;
  }
  function kick() { if (!raf) raf = requestAnimationFrame(frame); }
  /* the part of a flourish that is not drawn in 3D, as R175 plays it: the hop */
  function play(name, pressed) {
    if (!fx || !name || (name === "turn" && !pressed)) return;   /* the turn it takes by itself comes quietly */
    if (name === "hop" || name === "grand") anim(fx.box, [{ transform: "translateY(0) scale(1,1)" }, { transform: "translateY(3%) scale(1.06,.92)", offset: 0.12 }, { transform: "translateY(-18%) scale(.97,1.04)", offset: 0.42 },
      { transform: "translateY(0) scale(1.05,.94)", offset: 0.7 }, { transform: "translateY(-3%) scale(1,1)", offset: 0.85 }, { transform: "translateY(0) scale(1,1)" }], { duration: 900, easing: "ease-in-out" });
  }
  /* a press (a second within a quarter of a second is the same press, as when the press on the knot passes on to the name beside it) */
  function press() {
    var now = performance.now(); if (now - lastPress < 250) return ""; lastPress = now;
    var name = sm.press(motion() === "minimal"); play(name, true); kick(); return name;
  }
  /* it turns a little toward the pointer when the pointer is near (and its sway waits meanwhile), and glistens as the pointer comes to it */
  W.addEventListener("pointermove", function (e) { var r = cv.getBoundingClientRect(); if (!r.width) return; var cx = r.left + r.width / 2, cy = r.top + r.height / 2, dx = e.clientX - cx, dy = e.clientY - cy, R = opt.reach || 260;
    var d = Math.hypot(dx, dy), noMove = motion() === "minimal"; reach = d < R;
    if (reach && !noMove) { ty = Math.max(-0.45, Math.min(0.45, dx / R * 0.55)); tp = Math.max(-0.35, Math.min(0.35, dy / R * 0.45)); kick(); } else if (ty || tp) { ty = 0; tp = 0; kick(); }
    var inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom; if (inside && !near && sweepT < 0 && !noMove) { sweepT = (performance.now() - T0) / 1000; kick(); } near = inside; }, { passive: true });
  cv.addEventListener("click", function () { if (press()) Snd.chime(); if (opt.onPress) opt.onPress(); });
  new MutationObserver(function () { if (look() !== lastKey) kick(); }).observe(D.documentElement, { attributes: true, attributeFilter: ["data-pal", "data-mode", "data-logo", "data-gold", "data-motion"] });
  W.addEventListener("resize", kick);
  Still.wake(kick); Vis.watch(cv, kick);
  kick();
  /* one picture of the logo, laid flat and on nothing, for the app icons and the logo's files (tools/logo_art.js): drawn and read in the
     same moment, so the picture is whole. o: px, pal, night, heart (false for the knot alone), sweep (-9: no glisten), gold ("light", or the deeper
     gold); and, to film the turn, yaw, nod, roll and jw (the heart's turn against the gold), in radians */
  function still(o) {
    o = o || {}; var px = o.px || 1024; cv.width = px; cv.height = px;
    render(px, px, 1, turnM(o.yaw || 0, o.nod || o.pitch || 0, o.roll || 0), o.jw || 0, [0, 1, 1, 0], 1, keyLight(0, 0), o.sweep === undefined ? -9 : o.sweep, 0, o.pal || "lapis", !!o.night, o.heart !== false, o.gold === "light");
    return cv.toDataURL("image/png");
  }
  /* the turn worked out in advance, for filming it: n states, dt seconds apart, from a press at the start */
  function film(n, dt) { var w = Weight(), out = []; w.press(); for (var i = 0; i < n; i++) { w.step(dt); var M = w.s; out.push({ yaw: M.th, nod: M.nod, roll: M.roll, jw: M.ga - M.th }); } return out; }
  return { kick: kick, still: still, film: film, glisten: function () { sweepT = (performance.now() - T0) / 1000; kick(); }, flourish: press, state: function () { return sm.state(); }, seal: sm };
}

/* ================= the armillary sphere ================= */
function Sphere(cv, opt) {
  opt = opt || {};
  var gl = makeGL(cv), P = null;
  if (!gl) return null;
  try { P = program(gl, ARM_FS); } catch (e) { W.__nxWhy = String(e).slice(0, 600); return null; }
  var cam = camera([0, 0.62, 5.6], [0, -0.22, 0], 1.72);
  var S = { yaw: -0.52, pitch: 0, ty: 0, tp: 0, theta: 0, thV: 0, settle: null, hk: false, fl: 0, sweep: -9, sweepT: -1, hi: -1, sel: -1, drag: null, over: false, ptX: 0, ptY: 0, lastIn: 0 };
  var JS = [0, 0, 0, 0, 0, 0], JH = [0, 0, 0, 0, 0, 0], LATE = opt.late || [0, 0, 0, 0, 0, 0], waves = [], raf = 0, T0 = performance.now(), T = 0, last = 0, scale = 1, lastKey = "", sm = SealMotion(true), seenS = 0, lastPress = -1e9;
  S.ti = 0;   /* the sphere's own clock for its slow turning by itself: it waits while the sphere waits, so nothing jumps when it goes on */
  var LAT = 40 * Math.PI / 180, EPS = 23.44 * Math.PI / 180;
  var PA = [Math.cos(LAT), Math.sin(LAT), 0], X0 = [-Math.sin(LAT), Math.cos(LAT), 0], Z0 = [0, 0, 1];
  function cageM(th) { var c = Math.cos(th), s = Math.sin(th), x = ad(sc(X0, c), sc(Z0, s)), z = ad(sc(X0, -s), sc(Z0, c)); return [x, PA, z]; }
  function eclM(C) { var x = C[0], y = ad(sc(C[1], Math.cos(EPS)), sc(C[2], Math.sin(EPS))), z = ad(sc(C[1], -Math.sin(EPS)), sc(C[2], Math.cos(EPS))); return [x, y, z]; }
  function jewels(E) { var out = []; for (var i = 0; i < 6; i++) { var a = i * Math.PI / 3 + 0.35; out.push(sc(ad(sc(E[0], Math.cos(a)), sc(E[2], Math.sin(a))), 0.86)); } return out; }
  var n = opt.devices || 6;
  function geometry() {
    var R = rotYX(S.yaw + S.ty * 0.55, S.pitch + S.tp * 0.16), C = cageM(S.theta), E = eclM(C), J = jewels(E);
    return { R: R, C: C, E: E, J: J };
  }
  function screen(G) {
    var r = cv.getBoundingClientRect(), w = r.width, h = r.height, js = G.J.map(function (j, i) { var p = project(cam, mulM(G.R, j), w, h); p.r = (0.078 + 0.012 * JH[i]) * p.s; return p; });
    return { w: w, h: h, j: js, k: project(cam, [0, 0, 0], w, h), kr: 0.40 * cam.foc / 5.7 * h };
  }
  function pick(e) {
    var r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, G = geometry(), sc_ = screen(G), best = -1, bz = 1e9;
    sc_.j.forEach(function (p, i) { if (i >= n) return; var d = Math.hypot(p.x - x, p.y - y); if (d < p.r + 6 && p.z < bz) { bz = p.z; best = i; } });
    if (best >= 0) return { kind: "jewel", i: best, at: sc_.j[best] };
    if (Math.hypot(sc_.k.x - x, sc_.k.y - y) < sc_.kr) return { kind: "knot", at: sc_.k };
    return null;
  }
  function wave(i, n3) { }   /* her words (3 December 2026): "remove the glittering glow that keeps on rippling throughout the sphere" */
  function kick() { if (!raf) raf = requestAnimationFrame(frame); }
  /* the heat (her words, 3 December 2026: "please make sure that the animations inside of Nexus does not overheat my devices and drain my battery
     slow down my devices"): under the hand the sphere draws at most 30 times a second, and 20 while it only turns by itself; a device that cannot
     keep up is given fewer pixels to draw (down to half), within a second or so, and more again once it keeps up. While it moves it is drawn at
     the screen's own pixels at most (a pixel ratio of 1), and when it comes to a stop, once more at 1.25 for a crisp picture at rest. It draws
     nothing while it is off the screen or in a hidden page, and nothing at all at rest (Still). */
  var seen = [], lastGrow = 0;
  function pace(now, gap, want) {
    if (W.__nxFull) { scale = 1; return; }
    seen.push(gap); if (seen.length < 10) return;
    var avg = seen.reduce(function (a, b) { return a + b; }, 0) / seen.length; seen = [];
    if (avg > want * 1.4 && scale > 0.51) scale = Math.max(0.5, scale * 0.82);
    else if (avg < want * 1.12 && scale < 1 && now - lastGrow > 3000) { scale = Math.min(1, scale * 1.06); lastGrow = now; }
  }
  function frame(now) {
    raf = 0;
    if (!Vis.on(cv)) { last = 0; seenS = 0; return; }
    var m = motion(), noMove = m === "minimal", active = (now - S.lastIn) < 2500 || S.drag || S.settle || sm.busy() || Math.abs(S.thV) > 0.05;
    if (last && now - last < (active ? 31 : 49) && !Still.now()) { raf = requestAnimationFrame(frame); return; }   /* 30 a second under the hand, 20 by itself, whatever the screen */
    if (last && now - last < 250) pace(now, now - last, active ? 1000 / 30 : 1000 / 20);
    /* the pace is set in seconds, not in drawings: a device that draws fewer pictures a second shows the same motion in fewer steps, never more
       slowly (up to a quarter of a second between two drawings; it was about a sixteenth, which slowed the sphere on a device that drew slowly) */
    var dt = last ? Math.min(0.25, Math.max(0.001, (now - last) / 1000)) : 1 / 30, auto = noMove ? 0 : 1; last = now; T = (now - T0) / 1000; seenS += dt; S.ti += dt * auto;
    /* the cage goes round with its jewels as the rooms go round the engine on Ingenium's Home (oxOrbit: once in 74 seconds, 105 in Calm, the
       same way round), and waits while a jewel is pointed at, as Ingenium's rooms do; a hand turns it faster, and it settles with a jewel to the front */
    if (S.drag) { }
    else if (S.settle) { var u = Math.min(1, (T - S.settle.t0) / 0.7), e = 1 - Math.pow(1 - u, 3); S.theta = S.settle.a + (S.settle.b - S.settle.a) * e; if (u >= 1) { S.settle = null; Snd.tick(); } }
    else if (Math.abs(S.thV) > 0.05) { S.theta += S.thV * dt; S.thV *= Math.pow(0.12, dt); if (Math.abs(S.thV) < 0.6) settleNow(); }
    else if (S.hi < 0) S.theta += auto * TAU / (m === "calm" ? 105 : 74) * dt;
    /* every pace here is set in seconds; the sphere sways a little as a whole, and the knot at its heart moves as the engine at the heart of
       Ingenium's Home does (SealMotion): it turns steadily, sways and tips, its sapphire turning against it, rising and beating */
    var k1 = 1 - Math.pow(0.3, dt), k2 = 1 - Math.pow(0.002, dt), k3 = 1 - Math.pow(0.0004, dt), k4 = 1 - Math.pow(0.00001, dt);
    S.yaw += ((-0.52 + 0.1 * Math.sin(S.ti / 4)) - S.yaw) * k1;
    S.ty += ((S.over ? S.ptX : 0) - S.ty) * k2; S.tp += ((S.over ? S.ptY : 0) - S.tp) * k2;
    sm.step(dt, { hover: S.hk || !!S.drag, calm: m === "calm", still: noMove, seen: seenS });
    for (var i = 0; i < 6; i++) { JS[i] += ((i === S.sel ? 1 : 0) - JS[i]) * k3; JH[i] += ((i === S.hi ? 1 : 0) - JH[i]) * k4; }
    waves = waves.filter(function (w) { return T - w.t0 < 1.5; });
    var go = !Still.now() && (auto > 0 || active || waves.length);
    draw(!go);
    if (go) raf = requestAnimationFrame(frame); else last = 0;
  }
  function settleNow() { var step = Math.PI / 3, b = Math.round((S.theta - 0.0) / step) * step; S.thV = 0; S.settle = { a: S.theta, b: b, t0: T }; }
  function draw(crisp) {
    var r = cv.getBoundingClientRect(); if (r.width < 4) return;
    var dpr = Math.min(crisp ? 1.25 : 1, W.devicePixelRatio || 1) * (crisp ? 1 : scale), cw = Math.round(r.width * dpr), ch = Math.round(r.height * dpr);
    if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; }
    var G = geometry(), pal = D.documentElement.getAttribute("data-pal") || "lapis", nt = D.documentElement.getAttribute("data-mode") === "night";
    gl.viewport(0, 0, cw, ch); gl.useProgram(P.pr); setCam(gl, P, cam, cw, ch, dpr); setLook(gl, P, pal, nt);
    gl.uniformMatrix3fv(P.u("uRot"), false, cols(G.R)); gl.uniformMatrix3fv(P.u("uCage"), false, cols(G.C)); gl.uniformMatrix3fv(P.u("uEcl"), false, cols(G.E));
    var o = sm.pose(amp(), motion() === "minimal"); gl.uniformMatrix3fv(P.u("uKR"), false, cols(orient(o))); gl.uniform2f(P.u("uKJ"), Math.cos(o.jw), Math.sin(o.jw)); gl.uniform4fv(P.u("uKH"), hsOf(o)); gl.uniform1f(P.u("uKZ"), o.zoom);
    gl.uniform1f(P.u("uFl"), S.fl); gl.uniform1f(P.u("uSweep"), -9); gl.uniform1f(P.u("uCon"), 1); gl.uniform1f(P.u("uLift"), D.documentElement.getAttribute("data-gold") === "light" ? 0.1 : 0);   /* her words (3 December 2026): "I kind of like the darker gold, you can keep it as the default option and have the lighter one as an option" */ gl.uniform1f(P.u("uT"), T);
    gl.uniform3fv(P.u("uKey"), keyLight(S.ty * 0.9, S.tp * 0.9));
    gl.uniform3fv(P.u("uFoot"), mulM(G.R, [0, -1.66, 0]));
    for (var i = 0; i < 6; i++) { gl.uniform3fv(P.u("uJ[" + i + "]"), G.J[i]); gl.uniform1f(P.u("uJR[" + i + "]"), i < n ? 0.078 + 0.012 * JH[i] : 0.0001); gl.uniform1f(P.u("uJS[" + i + "]"), JS[i]); gl.uniform1f(P.u("uJH[" + i + "]"), JH[i]); gl.uniform1f(P.u("uJL[" + i + "]"), LATE[i] || 0); }
    /* the waves of signal: from the knot toward a jewel, widening as they go (the Cloud room's "waves", her choice) */
    var k = project(cam, [0, 0, 0], cw, ch);
    for (var s = 0; s < 8; s++) {
      var w = waves[s];
      if (!w || T < w.t0) { gl.uniform1f(P.u("uArcS[" + s + "]"), -1); continue; }
      var jp = project(cam, mulM(G.R, G.J[w.i]), cw, ch), u = (T - w.t0) / 1.5;
      gl.uniform4f(P.u("uArc[" + s + "]"), k.x, ch - k.y, jp.x - k.x, (ch - jp.y) - (ch - k.y)); gl.uniform1f(P.u("uArcS[" + s + "]"), u);
    }
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    lastKey = pal + nt;
    if (opt.onDraw) opt.onDraw(screen(G), S);
  }
  /* the hand */
  cv.addEventListener("pointerenter", function () { S.over = true; S.lastIn = performance.now(); kick(); });
  cv.addEventListener("pointerleave", function () { S.over = false; S.hi = -1; S.hk = false; cv.style.cursor = ""; if (opt.onHover) opt.onHover(null); kick(); });
  cv.addEventListener("pointermove", function (e) {
    var r = cv.getBoundingClientRect(); S.ptX = ((e.clientX - r.left) / r.width - 0.5) * 2; S.ptY = ((e.clientY - r.top) / r.height - 0.5) * 2; S.lastIn = performance.now();
    if (S.drag) { var dx = e.clientX - S.drag.x; if (Math.abs(dx) > 4) S.drag.moved = true; if (S.drag.moved) { var nv = S.drag.th + dx * 0.011; S.drag.v = (nv - S.theta) / 0.016; S.theta = nv; } kick(); return; }
    var h = pick(e); S.hi = h && h.kind === "jewel" ? h.i : -1; S.hk = !!(h && h.kind === "knot"); cv.style.cursor = h ? "pointer" : "grab"; if (opt.onHover) opt.onHover(h); kick(); });
  cv.addEventListener("pointerdown", function (e) { S.drag = { x: e.clientX, th: S.theta, moved: false, v: 0 }; S.settle = null; S.thV = 0; try { cv.setPointerCapture(e.pointerId); } catch (x) {} kick(); });
  cv.addEventListener("pointerup", function (e) {
    var d = S.drag; S.drag = null; if (!d) return;
    if (d.moved) { S.thV = Math.max(-9, Math.min(9, d.v)); if (Math.abs(S.thV) < 0.6) settleNow(); kick(); return; }
    var h = pick(e);
    if (h && h.kind === "jewel") { select(h.i, true); }
    else if (h && h.kind === "knot") { flourish(); if (opt.onKnot) opt.onKnot(); }
    else { Snd.tick(); }
    kick(); });
  cv.addEventListener("keydown", function (e) { if (e.key === "ArrowLeft" || e.key === "ArrowRight") { e.preventDefault(); S.theta += (e.key === "ArrowLeft" ? -1 : 1) * Math.PI / 3; settleNow(); kick(); } if (e.key === "Enter" || e.key === " ") { e.preventDefault(); flourish(); } });
  function select(i, fromHead) { S.sel = i; wave(i, 3); Snd.tick(); if (fromHead && opt.onSelect) opt.onSelect(i); kick(); }
  /* the knot's own flourish: one of Ingenium's, as the logo's (a second press within a quarter of a second is the same press) */
  function flourish() { var now = performance.now(); if (now - lastPress < 250) return; lastPress = now; sm.press(motion() === "minimal"); S.thV = 7; Snd.chime(); kick(); }
  Still.wake(kick); Vis.watch(cv, kick);
  new MutationObserver(function () { kick(); }).observe(D.documentElement, { attributes: true, attributeFilter: ["data-pal", "data-mode", "data-motion", "data-gold"] });
  W.addEventListener("resize", kick);
  kick();
  return { select: function (i) { select(i, false); }, flourish: flourish, seal: sm, glisten: function () { kick(); }, wave: function (i) { wave(i, 3); kick(); },
    waveAll: function () { for (var i = 0; i < n; i++) (function (i) { setTimeout(function () { wave(i, 2); kick(); }, i * 260); })(i); }, kick: kick, state: function () { return S; },
    setDevices: function (k) { n = Math.max(1, Math.min(6, k)); kick(); }, setLate: function (a) { LATE = a.slice(); kick(); }, turnTo: function (i) { var step = Math.PI / 3; S.settle = { a: S.theta, b: Math.round(S.theta / step) * step - 0, t0: T }; kick(); } };
}

W.NX3 = { Logo: Logo, Sphere: Sphere, Still: Still, Snd: Snd, PAL: PAL };
})();
