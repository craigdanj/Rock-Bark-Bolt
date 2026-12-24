// The painted characters: shapes built from distance functions, lit and shaded to look hand painted.
// Used by tools/units.js to make the pictures of each unit. The look was chosen from art/styles/A-painted.jpg.
const {hypot:hyp,abs,min,max,sqrt,sin,cos,floor}=Math,TAU=Math.PI*2,clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t,step=(a,b,v)=>{v=clamp((v-a)/(b-a));return v*v*(3-2*v);};
const hash=(x,y,z)=>{let h=(x*374761393+y*668265263+z*2147483647)|0;h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967296;};
const noise=(x,y,z)=>{const i=floor(x),j=floor(y),k=floor(z);let u=x-i,v=y-j,w=z-k;u=u*u*(3-2*u);v=v*v*(3-2*v);w=w*w*(3-2*w);const q=(a,b,c)=>hash(i+a,j+b,k+c);return mix(mix(mix(q(0,0,0),q(1,0,0),u),mix(q(0,1,0),q(1,1,0),u),v),mix(mix(q(0,0,1),q(1,0,1),u),mix(q(0,1,1),q(1,1,1),u),v),w);};
const fbm=(x,y,z)=>noise(x,y,z)*.55+noise(x*2.1,y*2.1,z*2.1)*.3+noise(x*4.3,y*4.3,z*4.3)*.15;
const P={k:.8,h:1,rough:.03,r:1},ST='painted';
let D=0,M=0;const U=(d,m)=>{if(d<D){D=d;M=m;}},sm=(a,b,k)=>{k*=P.k;const h=max(k-abs(a-b),0)/k;return min(a,b)-h*h*k*.25;};
const sph=(x,y,z,r)=>sqrt(x*x+y*y+z*z)-r,ell=(x,y,z,a,b,c)=>{const k=hyp(x/a,y/b,z/c),q=hyp(x/a/a,y/b/b,z/c/c);return q<1e-6?-min(a,b,c):k*(k-1)/q;},box=(x,y,z,a,b,c,r)=>{r=min(r*P.r,min(a,b,c)*.98);const p=abs(x)-a+r,q=abs(y)-b+r,s=abs(z)-c+r;return hyp(max(p,0),max(q,0),max(s,0))+min(max(p,q,s),0)-r;};
const cap=(x,y,z,a,b,c,d,e,f,r,s=r)=>{const u=d-a,v=e-b,w=f-c,t=clamp(((x-a)*u+(y-b)*v+(z-c)*w)/(u*u+v*v+w*w));return hyp(x-a-u*t,y-b-v*t,z-c-w*t)-mix(r,s,t);};
const rot=(a,x,y)=>[x*cos(a)+y*sin(a),y*cos(a)-x*sin(a)];
const [ROCK,ROCK2,MOSS,EYE,CRYS,BARK,BARK2,LEAF,LEAF2,WHITE,BLACK,RED,PINK,BLUE,CREAM,SCREEN,GLOW,YELLOW,METAL,ORANGE,GROUND,GOLD,CLOTH,IVORY,NAVY,RUNE,AMBER]=[...Array(27).keys()];
const gem=(x,y,z,a,l,r)=>{[x,y]=rot(a,x,y);const q=abs(x)+abs(z);return (max(q/r+max(y,0)/l,q/r-y/(l*.35))-1)*min(r,l)*.55;};
const ROCKS=[...Array(6).keys()].map(q=>[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1],[1,1,1],[-1,1,1],[1,-1,1],[-1,-1,1],[1,1,-1],[-1,1,-1],[1,0,1],[-1,0,1],[0,1,1],[1,1,0],[-1,1,0]].map((v,i)=>{const w=v.map((k,e)=>k+(hash(i,e,q+3)-.5)*.55),l=hyp(...w);return[...w.map(k=>k/l),.86+hash(i,9,q)*.14];}));
// A boulder with cut faces, a spike, and a flat pointed blade.
const rock=(x,y,z,a,b,c,q,m)=>{const R=max(a,b,c),L=hyp(x,y,z);if(D<1e8&&L-R*1.25>D)return;let d=-9;const X=x/a,Y=y/b,Z=z/c;for(const v of ROCKS[q]){const e=X*v[0]+Y*v[1]+Z*v[2]-v[3];if(e>d)d=e;}U(max(d,hyp(X,Y,Z)-1.02)*min(a,b,c)*.9-.012,m);};
const cone=(x,y,z,a,b,c,d,e,f,r,m)=>U(cap(x,y,z,a,b,c,d,e,f,r,.008),m);
const blade=(x,y,z,a,b,c,d,e,f,w,m)=>{const u=d-a,v=e-b,q=f-c,l=u*u+v*v+q*q,t=((x-a)*u+(y-b)*v+(z-c)*q)/l,X=x-a-u*t,Y=y-b-v*t,Z=z-c-q*t,k=t<.18?t/.18*.75+.25:1-(t-.18)/.82,L=sqrt(l);U(max((abs(X)*2.6+abs(Y)*.75+abs(Z)*.75)-w*max(k,0),(t-1)*L,-t*L)*.42,m);};
const chars=[
 (x,y,z)=>{ // golem: stacked boulders held together by runes
  const a=abs(x),q=x>0?0:1;rock(x,y-1.42,z+.06,.8,.6,.54,0,ROCK);rock(x,y-.98,z-.06,.52,.36,.42,1,ROCK2);rock(a-.33,y-1.5,z-.36,.36,.3,.24,2,ROCK);rock(x,y-.68,z,.42,.26,.34,3,ROCK2);
  rock(a-.36,y-.52,z-.02,.25,.28,.27,q,ROCK2);rock(a-.42,y-.2,z-.1,.33,.25,.4,q+2,ROCK);
  rock(a-.95,y-1.8,z+.06,.5,.44,.48,q+3,ROCK);cone(a,y,z,.82,2.05,-.1,.92,2.62,-.2,.17,ROCK2);cone(a,y,z,1.12,2.0,-.02,1.42,2.42,-.05,.15,ROCK2);cone(a,y,z,1.3,1.8,.05,1.66,1.98,.08,.12,ROCK2);
  if(x>0){rock(x-1.14,y-1.28,z-.1,.24,.32,.25,1,ROCK2);rock(x-1.2,y-.84,z-.3,.36,.4,.35,2,ROCK);const h=hyp(x-1.2,z-.3);U(max(abs(h-.33)-.045,abs(y-.98)-.075)-.012,GOLD);rock(x-1.2,y-.4,z-.42,.4,.3,.38,4,ROCK);for(const f of[-.26,0,.26])rock(x-1.2-f,y-.32,z-.76,.135,.16,.13,5,ROCK2);}
  else{rock(x+1.16,y-1.36,z-.2,.24,.28,.27,3,ROCK2);rock(x+1.2,y-1.42,z-.62,.35,.36,.36,1,ROCK);const h=hyp(x+1.2,y-1.42);U(max(abs(h-.33)-.045,abs(z-.68)-.075)-.012,GOLD);rock(x+1.18,y-1.52,z-1.0,.38,.38,.3,2,ROCK);for(const f of[-.26,0,.26])rock(x+1.18-f,y-1.66,z-1.24,.135,.15,.14,5,ROCK2);rock(x+.86,y-1.42,z-1.14,.13,.12,.16,4,ROCK2);}
  rock(x,y-1.84,z-.5,.33,.3,.3,4,ROCK);{const[u,v]=rot(.36,a-.17,y-1.95);U(box(u,v,z-.76,.21,.075,.12,.03),ROCK2);}rock(x,y-1.64,z-.62,.31,.17,.23,5,ROCK2);cone(a,y,z,.2,1.68,.8,.25,1.94,.88,.062,WHITE);U(ell(a-.145,y-1.83,z-.8,.085,.05,.07),RUNE);rock(x,y-1.8,z-.82,.075,.09,.06,1,ROCK);
  U(box(x,y-.6,z-.4,max(.1,.23+(y-.6)*.12),.36,.025,.02),CLOTH);U(box(x,y-.27,z-.41,.2,.03,.035,.02),GOLD);U(max(abs(hyp(x/1.18,z-.02)-.41)-.05,abs(y-.9)-.07)-.01,GOLD);rock(x,y-.9,z-.47,.13,.13,.07,3,GOLD);U(sph(x,y-.9,z-.52,.06),RUNE);
  if(D<.03&&(M===ROCK||M===ROCK2)&&z>.2){const rr=hyp(x,y-1.4);if(y>1.12&&a<.4&&(abs(rr-.17)<.021||(a<.02&&y<1.42)||(abs(y-1.4+a*.6)<.02&&a>.17&&a<.36)))M=RUNE;}
  if(D<.03&&M===ROCK&&a>.72&&z>.24&&y>1.62){const u=a-.98,v=y-1.86;if(abs(abs(u)+abs(v)-.14)<.022||(abs(u)<.018&&abs(v)<.24&&abs(v)>.14))M=RUNE;}
  const m=(fbm(x*7,y*7,z*7)-.5)*.16;U(ell(a-.74,y-2.17,z+.14,.3,.09,.3)+m,MOSS);U(ell(x,y-2.12,z-.42,.22,.06,.2)+m*.7,MOSS);},
 (x,y,z)=>{ // treant: an old warrior of the woods
  const a=abs(x),g=(noise(x*10,y*1.8,z*10)-.5)*.075,S=x>0?1:-1;let t=cap(x,y,z,0,.95,-.02,0,1.5,-.05,.36,.5);t=sm(t,ell(a-.55,y-1.68,z+.06,.42,.32,.38),.25);
  t=sm(t,min(cap(x,y,z,S*.3,.95,0,S*.46,.5,.12,.24,.17),cap(x,y,z,S*.46,.5,.12,S*.45,.16,.05,.17,.21)),.14);for(const[u,v]of[[.12,.5],[.45,.6],[.78,.38],[.72,-.2],[.25,-.3]])t=sm(t,cap(a,y,z,.45,.18,.06,u,.04,v,.13,.05),.1);
  if(x>0){t=sm(t,cap(x,y,z,.78,1.66,-.02,1.14,1.14,.12,.21,.16),.14);t=sm(t,cap(x,y,z,1.14,1.14,.12,1.16,.62,.42,.17,.27),.08);for(const[u,v,w]of[[.92,.3,.72],[1.1,.2,.84],[1.3,.22,.8],[1.46,.36,.62]]){t=min(t,cap(x,y,z,1.16+(u-1.18)*.6,.52,.5,u,v+.14,w,.105,.085));t=min(t,cap(x,y,z,u,v+.14,w,u,v-.1,w+.03,.085,.015));}}
  else{t=sm(t,cap(x,y,z,-.78,1.66,-.02,-1.16,1.26,.22,.21,.16),.14);t=sm(t,cap(x,y,z,-1.16,1.26,.22,-1.14,1.74,.56,.17,.25),.08);for(const[u,v,w]of[[-.86,2.06,.8],[-1.06,2.22,.8],[-1.28,2.2,.74],[-1.46,1.94,.66]]){t=min(t,cap(x,y,z,-1.14+(u+1.16)*.6,1.84,.6,u,v,w,.1,.08));t=min(t,cap(x,y,z,u,v,w,u*.98,v+.2,w+.14,.08,.014));}}
  U(t+g,BARK);U(ell(x,y-1.72,z-.42,.31,.38,.27)+g,BARK);for(const e of[1,-1]){U(cap(x,y,z,e*.03,1.78,.71,e*.3,1.94,.6,.075,.06)+g*.6,BARK2);cone(x,y,z,e*.27,1.92,.6,e*.46,2.1,.52,.06,BARK2);}
  U(ell(a-.135,y-1.755,z-.675,.07,.042,.05),AMBER);U(cap(x,y,z,0,1.76,.68,.02,1.56,.86,.055,.085)+g*.5,BARK2);U(ell(x,y-1.5,z-.65,.17,.065,.09),BLACK);for(const u of[-.09,0,.08])U(box(x-u,y-1.535,z-.72,.03,.04,.02,.01),WHITE);
  const l=(fbm(x*7,y*7,z*7)-.5)*.26,f=(noise(x*16,y*2.4,z*16)-.5)*.13;{const w=clamp((1.52-y)/.6);U(ell(x,y-1.2,z-.6,.27*(1-w*.55),.42,.15)*.8+f,LEAF);U(cap(a,y,z,.05,1.5,.74,.3,1.36,.66,.065,.03)+f*.4,LEAF);}
  for(const e of[1,-1]){U(cap(x,y,z,e*.14,2.0,.26,e*.42,2.3,.12,.075,.055),BARK2);U(cap(x,y,z,e*.42,2.3,.12,e*.36,2.62,.1,.055,.02),BARK2);U(cap(x,y,z,e*.42,2.3,.12,e*.7,2.46,.08,.05,.018),BARK2);U(cap(x,y,z,e*.28,2.15,.2,e*.2,2.42,.26,.045,.015),BARK2);}
  U(min(sph(a-.72,y-1.98,z+.14,.31),sph(a-.36,y-2.0,z+.34,.36),sph(x,y-1.96,z+.45,.36),sph(a-.98,y-1.82,z+.08,.22))+l,LEAF);U(min(sph(a-.62,y-2.18,z+.16,.2),sph(a-.96,y-1.98,z+.02,.15),sph(a-.68,y-2.5,z-.08,.1),sph(a-.36,y-2.64,z-.1,.1))+l*.7,LEAF2);
  U(cap(x,y,z,.95,1.86,.28,1.02,1.97,.33,.045),WHITE);U(max(ell(x-1.03,y-1.98,z-.34,.14,.1,.14),1.96-y),RED);for(const[u,v,w]of[[1.0,2.06,.42],[1.12,2.04,.36]])U(sph(x-u,y-v,z-w,.024),WHITE);
  U(max(abs(hyp(x/1.05,z)-.4)-.045,abs(y-.98+x*.12)-.06)-.01,CLOTH);U(box(x-.08,y-.62,z-.42,max(.06,.15+(y-.62)*.08),.32,.025,.02),CLOTH);U(box(x-.08,y-.33,z-.43,.13,.025,.03,.015),GOLD);U(sph(x-.08,y-.98,z-.42,.12),GOLD);U(sph(x-.08,y-.98,z-.51,.055),AMBER);},
 (x,y,z)=>{ // robot, after the Lumen: ivory shells, gold trim, crystals
  const a=abs(x);{const w=.27+(y-1.1)*.36;U(max(box(x,y-1.45,z,min(max(w,.1),.52),.36,.3,.07),a*.5+z*.86-.36)*.8,IVORY);}U(box(x,y-1.42,z+.02,.3,.42,.27,.08),NAVY);
  {const[u,v]=rot(-.5,a-.27,y-1.62);U(box(u,v,z-.28,.23,.1,.07,.03),IVORY);U(box(u,v+.115,z-.29,.23,.018,.06,.01),GOLD);}U(max(abs(a+abs(y-1.42)*.75-.2)-.03,abs(z-.33)-.05)*.7,GOLD);U((a/.17+abs(y-1.42)/.23+abs(z-.32)/.16-1)*.1,CRYS);
  for(let i=0;i<3;i++)U(max(abs(hyp(x,z)-.2+i*.035)-.035,abs(y-1.03+i*.12)-.035)-.008,i%2?NAVY:GOLD);U(ell(x,y-.92,z,.17,.24,.16),NAVY);{const q=a*.9+abs(z);U(max(q/.3-(y-.3)/.5,q/.3+(y-1.0)/.18-1)*.16,IVORY);}blade(x,y,z,0,.62,0,0,.1,0,.21,CRYS);{const[u,v]=rot(.32,a-.32,y-.78);U(box(u,v,z,.045,.3,max(.05,.2+v*.3),.03),IVORY);U(box(u-.05,v,z,.012,.24,.05,.01),GOLD);}
  {const X=a-.86,Y=y-1.8,o=ell(X,Y,z,.5,.4,.46),i=ell(X,Y,z,.44,.34,.4),c=-(Y+.1+X*.28),e=max(o,-i,c);U(e,IVORY);U(max(abs(o)-.035,abs(c)-.045)-.008,GOLD);U(max(abs(o)-.02,abs(z)-.055,c)-.006,GOLD);U(sph(X,Y,z,.25),NAVY);blade(a,y,z,.95,2.12,-.02,1.28,2.72,-.12,.26,IVORY);blade(a,y,z,.72,2.16,-.05,.86,2.6,-.14,.17,GOLD);U((abs(X-.14)/.11+abs(Y-.14)/.15+abs(z-.4)/.12-1)*.07,CRYS);}
  U(cap(x,y,z,0,1.8,0,0,1.95,.05,.12),NAVY);U(max(ell(x,y-2.08,z-.1,.215,.27,.25),1.9-y),IVORY);U(max(ell(x,y-2.05,z-.14,.205,.245,.25),abs(y-2.065-a*.16)-.055,a-.18),BLACK);U(max(ell(x,y-2.05,z-.15,.205,.245,.25),abs(y-2.065-a*.16)-.024,a-.15),RUNE);U(box(a-.17,y-1.98,z-.22,.045,.15,.12,.03),IVORY);U(box(x,y-1.93,z-.33,.055,.1,.04,.02),GOLD);
  {const zz=z+.02,yy=y-2.36;U(max(box(x,yy,zz,.028,.24,.3,.02),yy-.16+zz*.7,-(hyp(yy+.34,zz-.1)-.27)),GOLD);}cone(a,y,z,.2,2.14,.05,.36,2.44,-.16,.05,GOLD);
  if(x>0){U(cap(x,y,z,.92,1.62,.02,1.12,1.26,.12,.095),NAVY);U(sph(x-1.12,y-1.26,z-.12,.13),GOLD);U(cap(x,y,z,1.12,1.22,.16,1.08,.92,.52,.14,.21),IVORY);U(cap(x,y,z,1.09,1.0,.43,1.085,.96,.47,.235),GOLD);U(sph(x-1.07,y-.86,z-.6,.15),NAVY);blade(x,y,z,1.08,.9,.52,.98,.1,1.36,.34,CRYS);}
  else{U(cap(x,y,z,-.92,1.62,.02,-1.2,1.34,.22,.095),NAVY);U(sph(x+1.2,y-1.34,z-.22,.13),GOLD);U(cap(x,y,z,-1.2,1.38,.27,-1.1,1.62,.62,.14,.21),IVORY);U(cap(x,y,z,-1.125,1.56,.53,-1.11,1.6,.58,.235),GOLD);U(sph(x+1.08,y-1.68,z-.7,.15),NAVY);blade(x,y,z,-1.09,1.62,.62,-.72,2.62,1.02,.34,CRYS);}
  blade(x,y,z,.36,2.0,-.42,.62,2.5,-.6,.15,CRYS);blade(x,y,z,-.36,2.0,-.42,-.62,2.5,-.6,.15,CRYS);}];
const hex=(s)=>[1,3,5].map(i=>(parseInt(s.slice(i,i+2),16)/255)**2.2),pal='#9a98ae #75718f #78b32e #6ffff0 #2f86ff #a8622f #7a4425 #57a82a #97d63a #fff3d6 #241622 #dc3022 #ff86b4 #2a68d8 #ecd9a8 #1c2a44 #74fff0 #ffbe22 #8f98a8 #f07a1c #000000 #e8a834 #2463f0 #f1ebdc #2b3358 #3fb4ff #ffc23a'.split(' ').map(hex);
const norm=(v)=>{const l=hyp(...v)||1;return v.map(k=>k/l);},dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
// size: game units per sculpt unit. cell: width of a picture in game units.
const UNITS={golem:{i:0,k:.64,size:18,cell:56},treant:{i:1,k:.71,size:21,cell:72},robot:{i:2,k:.66,size:17,cell:56,lift:.12,hover:true}};
// Poses 0 standing, 1 and 2 walking, 3 attacking: the body twists and leans, and the legs swing.
const POSE=[{t:0,l:0,s:0},{t:.2,l:.07,s:1},{t:-.2,l:.07,s:-1},{t:-.62,l:.24,s:.35}];
function posed(unit,pose){const u=UNITS[unit],g=chars[u.i],p=POSE[pose],hv=u.hover;return(x,y,z)=>{
  x/=u.k;y=(y-(u.lift||0)*(1+(hv&&pose===3?-.4:0)))/u.k;z/=u.k;z-=p.l*(hv&&pose&&pose<3?2.2:1)*max(0,y-.4);const a=p.t*step(.6,1.35,y),c=cos(a),s=sin(a),X=x*c-z*s,Z=x*s+z*c;x=X;z=Z;
  if(!hv&&p.s&&y<.95){const q=clamp(x/.28,-1,1)*p.s,w=step(.95,.15,y);z-=q*.3*w;if(q>0)y-=q*.1*w;}g(x,y,z);D*=u.k;};}
// One picture: RGBA bytes, n x n, seen the way the game sees the world. S pixels per game unit.
exports.UNITS=UNITS;exports.paint=function(unit,dir,pose,S,SS=2){
  const u=UNITS[unit],n=Math.round(u.cell*S),W=n*SS,th=dir/16*TAU-Math.PI/4,sp=.57735,cp=.8165,B=[sin(th)*cp,sp,cos(th)*cp],F=B.map(v=>-v),RI=norm(cross([0,1,0],B)),UPV=cross(B,RI),TO=[sin(th),0,cos(th)];
  const SUN=norm([0,1,2].map(i=>RI[i]*-.566+TO[i]*.3+(i===1?.8:0))),ch=posed(unit,pose),obj=(x,y,z)=>{D=1e9;ch(x,y,z);return D;},map=(x,y,z)=>min(obj(x,y,z),y);
  const shadow=(p,k)=>{let r=1;for(let t=.05,i=0;i<30&&t<3;i++){const d=obj(p[0]+SUN[0]*t,p[1]+SUN[1]*t,p[2]+SUN[2]*t);if(d<.003)return 0;r=min(r,k*d/t);t+=clamp(d*.85,.03,.3);}return clamp(r);};
  const nor=(x,y,z,e=.01)=>norm([obj(x+e,y,z)-obj(x-e,y,z),obj(x,y+e,z)-obj(x,y-e,z),obj(x,y,z+e)-obj(x,y,z-e)]),ao=(p,N)=>{let o=0,s=1;for(let i=1;i<=3;i++){const h=.09*i;o+=(h-max(map(p[0]+N[0]*h,p[1]+N[1]*h,p[2]+N[2]*h),0))*s;s*=.7;}return clamp(1-o*2);};
  const col=new Float32Array(W*W*3),al=new Float32Array(W*W),dep=new Float32Array(W*W).fill(99),q0=1/(S*SS*u.size),ox=u.cell*.43/u.size,oy=u.cell*.7/u.size;
  for(let py=0;py<W;py++)for(let px=0;px<W;px++){const o=py*W+px,U0=(px+.5)*q0-ox,V=oy-(py+.5)*q0;const p=[0,1,2].map(i=>RI[i]*U0+UPV[i]*V+B[i]*4),tg=p[1]/B[1];let t=1.6,m=-1;
    for(let i=0;i<110;i++){const d=obj(p[0]+F[0]*t,p[1]+F[1]*t,p[2]+F[2]*t);if(d<.004){m=M;break;}t+=d*.66;if(t>tg||t>6.2)break;}
    if(m<0){const q=[p[0]+F[0]*tg,.012,p[2]+F[2]*tg];const s=(1-shadow(q,18))*.4*step(0,.16,min(px,W-px,py,W-py)/W);al[o]=s;col[o*3]=.006;col[o*3+1]=.003;col[o*3+2]=.012;continue;}
    const q=p.map((v,i)=>v+F[i]*t),N=nor(...q),base=pal[m],l=max(0,dot(N,SUN)),nv=max(0,dot(N,B)),up=N[1]*.5+.5,s=shadow(q.map((v,i)=>v+N[i]*.025),12),A=ao(q,N),HV=norm(SUN.map((v,i)=>v+B[i])),ft=clamp(q[1]/1.5),br=fbm(q[0]*7,q[1]*7+q[0]*4,q[2]*7),e=.05;
    const curv=clamp((obj(q[0]-e*UPV[0],q[1]-e*UPV[1],q[2]-e*UPV[2])+obj(q[0]+e*UPV[0],q[1]+e*UPV[1],q[2]+e*UPV[2])+obj(q[0]+e*RI[0],q[1]+e*RI[1],q[2]+e*RI[2])+obj(q[0]-e*RI[0],q[1]-e*RI[1],q[2]-e*RI[2]))/e*.55),lit=step(0,.75,l*s)*1.35,rim=max(0,dot(N,RI)*.8+N[1]*.3),glow=[EYE,GLOW,RUNE,AMBER].includes(m),shiny=[CRYS,WHITE,RED,GOLD,IVORY,NAVY,METAL].includes(m);
    let c=base.map((v,i)=>v*(lit*[1.24,1.1,.84][i]+[.4,.37,.6][i]*(.6+up*.6))*mix(.66,1.14,ft)*(.8+br*.42)*mix(.32,1,A)+curv*[.26,.22,.14][i]*(.35+l)+(1-nv)**3*rim*[.2,.3,.5][i]*.5+(shiny?max(0,dot(N,HV))**30*.5*s:0));
    if([BARK,BARK2].includes(m)&&noise(q[0]*16,q[1]*2.5,q[2]*16)<.3)c=c.map(v=>v*.66);if(m===CRYS)c=c.map((v,i)=>v*.7+base[i]*(.5+.8*(1-nv)**2));if(glow)c=base.map(v=>v*1.5);for(let i=0;i<3;i++)col[o*3+i]=c[i];al[o]=1;dep[o]=t;}
  const R=max(1,Math.round(SS*.7)),ink=[.03,.012,.03],src=col.slice(),sa=al.slice();for(let y=R;y<W-R;y++)for(let x=R;x<W-R;x++){const o=y*W+x;let e=0;for(const[i,j]of[[R,0],[-R,0],[0,R],[0,-R]]){const q=(y+j)*W+x+i;if(dep[q]<dep[o]-.14)e=max(e,dep[o]>90?1:.8);}if(e)for(let k=0;k<3;k++)col[o*3+k]=mix(src[o*3+k],ink[k],e);if(e===1)al[o]=.9;}
  const out=Buffer.alloc(n*n*4);for(let y=0;y<n;y++)for(let x=0;x<n;x++){let r=[0,0,0],a=0;for(let j=0;j<SS;j++)for(let i=0;i<SS;i++){const o=(y*SS+j)*W+x*SS+i;a+=al[o];for(let k=0;k<3;k++)r[k]+=min(1.3,col[o*3+k])*al[o];}const o=(y*n+x)*4;if(a<.03)continue;for(let k=0;k<3;k++){let v=r[k]/a;v=v*(1+v*.12)/(1+v*.28)*1.08;out[o+k]=clamp(max(0,v)**(1/2.2)*255,0,255);}out[o+3]=clamp(a/SS/SS)*255;}
  return{n,data:out};};
