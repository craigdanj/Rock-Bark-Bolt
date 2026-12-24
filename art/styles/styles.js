// Style samples: node s.js <clay|painted|comic|paper> [scale]
const fs=require('fs'),zlib=require('zlib'),ST=process.argv[2],Q=+(process.argv[3]||1),OW=Math.round(1560*Q),OH=Math.round(700*Q),SS=2,W=OW*SS,H=OH*SS;
const {hypot:hyp,abs,min,max,sqrt,sin,cos,floor}=Math,clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t,step=(a,b,v)=>{v=clamp((v-a)/(b-a));return v*v*(3-2*v);};
const hash=(x,y,z)=>{let h=(x*374761393+y*668265263+z*2147483647)|0;h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967296;};
const noise=(x,y,z)=>{const i=floor(x),j=floor(y),k=floor(z);let u=x-i,v=y-j,w=z-k;u=u*u*(3-2*u);v=v*v*(3-2*v);w=w*w*(3-2*w);const q=(a,b,c)=>hash(i+a,j+b,k+c);return mix(mix(mix(q(0,0,0),q(1,0,0),u),mix(q(0,1,0),q(1,1,0),u),v),mix(mix(q(0,0,1),q(1,0,1),u),mix(q(0,1,1),q(1,1,1),u),v),w);};
const fbm=(x,y,z)=>noise(x,y,z)*.55+noise(x*2.1,y*2.1,z*2.1)*.3+noise(x*4.3,y*4.3,z*4.3)*.15;
const P={clay:{k:1.5,h:1.12,rough:.012,r:1.5},painted:{k:.8,h:1.0,rough:.03,r:1},comic:{k:.7,h:1.2,rough:.014,r:.9},paper:{k:.5,h:1.08,rough:.0,r:.45}}[ST];
let D=0,M=0;const U=(d,m)=>{if(d<D){D=d;M=m;}},sm=(a,b,k)=>{k*=P.k;const h=max(k-abs(a-b),0)/k;return min(a,b)-h*h*k*.25;};
const sph=(x,y,z,r)=>sqrt(x*x+y*y+z*z)-r,ell=(x,y,z,a,b,c)=>{const k=hyp(x/a,y/b,z/c),q=hyp(x/a/a,y/b/b,z/c/c);return q<1e-6?-min(a,b,c):k*(k-1)/q;},box=(x,y,z,a,b,c,r)=>{r=min(r*P.r,min(a,b,c)*.98);const p=abs(x)-a+r,q=abs(y)-b+r,s=abs(z)-c+r;return hyp(max(p,0),max(q,0),max(s,0))+min(max(p,q,s),0)-r;};
const cap=(x,y,z,a,b,c,d,e,f,r,s=r)=>{const u=d-a,v=e-b,w=f-c,t=clamp(((x-a)*u+(y-b)*v+(z-c)*w)/(u*u+v*v+w*w));return hyp(x-a-u*t,y-b-v*t,z-c-w*t)-mix(r,s,t);};
const rot=(a,x,y)=>[x*cos(a)+y*sin(a),y*cos(a)-x*sin(a)];
const [ROCK,ROCK2,MOSS,EYE,CRYS,BARK,BARK2,LEAF,LEAF2,WHITE,BLACK,RED,PINK,BLUE,CREAM,SCREEN,GLOW,YELLOW,METAL,ORANGE,GROUND]=[...Array(21).keys()];
const gem=(x,y,z,a,l,r)=>{[x,y]=rot(a,x,y);const q=abs(x)+abs(z);return (max(q/r+max(y,0)/l,q/r-y/(l*.35))-1)*min(r,l)*.55;};
const chars=[
 (x,y,z)=>{ // golem
  const a=abs(x),h=P.h,n=P.rough?(noise(x*4,y*4,z*4)-.5)*P.rough*2.4:0;let t=sm(ell(x,y-1.22,z,.86,.66,.62),ell(x,y-.78,z-.04,.62,.42,.5),.3);t=sm(t,ell(a-.3,y-1.3,z-.38,.36,.28,.24),.16);U(t+n,ROCK);
  U(box(a-.4,y-.27,z-.02,.26,.28,.28,.13)+n,ROCK2);U(box(a-.43,y-.08,z-.12,.3,.1,.36,.08)+n,ROCK);
  let s=x>0?0:.06;U(ell(a-.92,y-1.62+s,z,.46,.4,.44)+n,ROCK);U(cap(a,y,z,1.02,1.4,.04,1.22,.86,.16,.2,.23)+n,ROCK2);U(box(a-1.27,y-.55,z-.26,.35,.32,.36,.16)+n,ROCK);for(const f of [-.2,0,.2])U(box(a-1.27-f,y-.42,z-.6,.095,.13,.09,.06)+n,ROCK2);
  const yy=(y-1.74)/h,zz=(z-.5)/h,xx=x/h,aa=a/h;U((box(xx,yy,zz,.35,.27,.28,.12))*h+n,ROCK);U(box(xx,yy+.23,zz-.14,.31,.12,.24,.08)*h+n,ROCK2);U(box(xx,yy-.12+(xx>0?xx*.12:0),zz-.26,.36,.07,.1,.05)*h+n,ROCK2);
  U(sph(aa-.15,yy-.005,zz-.27,.085)*h,EYE);U(ell(aa-.15,yy-.06,zz-.28,.1,.06,.09)*h+n*.5,ROCK2);U(ell(xx,yy+.1,zz-.3,.1,.075,.09)*h+n,ROCK);
  U(box(aa-.17,yy+.1-.02,zz-.37,.035,.055,.03,.02)*h,WHITE);
  const m=(fbm(x*7,y*7,z*7)-.5)*.13;U(ell(a-.92,y-1.93+s,z,.38,.13,.36)+m,MOSS);U(ell(xx+.05,yy-.29,zz+.05,.27,.09,.23)*h+m*.8,MOSS);
  U(cap(x,y,z,.02,2.0,.45,.06,2.27,.47,.016),MOSS);for(let i=0;i<5;i++){const t=i*1.2566;U(sph(x-.06-cos(t)*.07,y-2.29,z-.49-sin(t)*.07,.045),PINK);}U(sph(x-.06,y-2.31,z-.49,.04),YELLOW);
  U(gem(x+.42,y-1.72,z+.34,-.35,.62,.19),CRYS);U(gem(x-.36,y-1.7,z+.36,.3,.55,.17),CRYS);U(gem(x-.02,y-1.82,z+.42,0,.72,.18),CRYS);},
 (x,y,z)=>{ // treant
  const a=abs(x),h=P.h,g=P.rough?(noise(x*9,y*1.6,z*9)-.5)*.05*(ST==='clay'?.6:1):0;let t=cap(x,y,z,0,.5,0,0,1.42,0,.5,.44);for(const [u,v] of [[.62,.34],[-.62,.34],[.0,.66],[.5,-.45],[-.5,-.45]])t=sm(t,cap(x,y,z,u*.4,.42,v*.4,u,.06,v,.2,.1),.3);
  t=sm(t,cap(x,y,z,.42,1.18,.05,.95,.98,.18,.13,.1),.12);t=sm(t,cap(x,y,z,.95,.98,.18,1.12,1.5,.3,.1,.075),.05);t=sm(t,cap(x,y,z,-.42,1.12,.05,-.92,.82,.25,.13,.1),.12);t=sm(t,cap(x,y,z,-.92,.82,.25,-1.12,.5,.48,.1,.075),.05);
  for(const [u,v,w] of [[1.0,1.76,.34],[1.16,1.8,.34],[1.33,1.7,.36]])t=min(t,cap(x,y,z,1.12,1.5,.3,u,v,w,.055,.03));for(const [u,v,w] of [[-1.05,.26,.58],[-1.2,.26,.55],[-1.33,.33,.5]])t=min(t,cap(x,y,z,-1.12,.5,.48,u,v,w,.055,.03));U(t+g,BARK);
  U(ell(a-.19*h,y-1.27,z-.42,.155*h,.175*h,.12),WHITE);U(sph(x-.21*h,y-1.25,z-.525,.066*h),BLACK);U(sph(x+.15*h,y-1.25,z-.525,.066*h),BLACK);
  U(cap(x,y,z,.08,1.5,.45,.36,1.56,.4,.045,.035),BARK2);U(cap(x,y,z,-.08,1.46,.45,-.36,1.47,.4,.045,.035),BARK2);U(cap(x,y,z,0,1.12,.44,.03,1.0,.7,.085,.06)+g*.5,BARK2);
  const c=y-.83-x*x*1.1;U(max(ell(x,c,z-.44,.29,.1,.09),0-9),BLACK);U(box(x-.07,c-.055,z-.52,.055,.045,.03,.02),WHITE);U(ell(x,c+.06,z-.49,.13,.04,.05),PINK);
  const l=ST==='paper'?0:(fbm(x*6,y*6,z*6)-.5)*(ST==='clay'?.12:.22);U(min(sph(x,y-2.02,z,.56),sph(x-.5,y-1.82,z+.03,.38),sph(x+.52,y-1.84,z-.0,.4),sph(x-.03,y-1.86,z+.45,.45))+l,LEAF);U(min(sph(x-.22,y-2.32,z-.12,.32),sph(x+.3,y-2.22,z-.18,.3),sph(x-.02,y-1.86,z-.4,.23))+l,LEAF2);U(sph(x+.93,y-.93,z-.22,.15)+l,LEAF2);
  U(sph(x-.42,y-2.1,z-.43,.075),RED);U(sph(x+.28,y-1.98,z-.52,.075),RED);U(sph(x+.62,y-2.05,z-.32,.07),RED);
  U(cap(x,y,z,.47,.62,.25,.62,.7,.36,.05),WHITE);U(max(ell(x-.64,y-.71,z-.38,.17,.13,.17),.69-y),RED);for(const [u,v,w] of [[.66,.83,.42],[.75,.78,.42],[.58,.79,.5]])U(sph(x-u,y-v,z-w,.032),WHITE);},
 (x,y,z)=>{ // robot
  const a=abs(x),h=P.h;U(cap(x-0,y,z,x>0?.25:-.25,.55,0,x>0?.29:-.29,.18,.03,.085),METAL);U(box(a-.3,y-.1,z-.09,.2,.1,.29,.08),BLUE);U(box(a-.3,y-.04,z-.09,.21,.045,.3,.03),BLACK);
  U(box(x,y-.86,z,.47,.36,.36,.15),BLUE);U(box(x,y-.62,z,.485,.05,.375,.04),YELLOW);U(box(x,y-.84,z-.35,.2,.14,.04,.04),CREAM);U(sph(x+.09,y-.88,z-.4,.035),RED);U(sph(x-.09,y-.88,z-.4,.035),YELLOW);U(cap(x,y,z,-.1,.79+.0,.39,.1,.79,.39,.014),BLACK);
  U(cap(x,y,z,0,1.15,0,0,1.35,0,.13),METAL);const [X,Y]=rot(.07,x,y-1.66),xx=X/h,yy=Y/h,zz=z/h,aa=abs(xx);U(box(xx,yy,zz,.56,.39,.4,.16)*h,CREAM);U(box(xx,yy,zz-.38,.46,.29,.05,.12)*h,SCREEN);
  U(cap(aa,yy,zz,.19,-.0+(xx>0?.02:0),.44,.19,xx>0?.13:.09,.44,.062)*h,GLOW);{const c=yy+.17-xx*xx*2.2;U(max(ell(xx,c,zz-.44,.15,.032,.03),aa-.15)*h,GLOW);}
  U(cap(aa,yy,zz,.52,0,0,.63,0,0,.13)*h,YELLOW);U(cap(xx,yy,zz,.2,.36,0,.24,.56,0,.025)*h,METAL);U(cap(xx,yy,zz,.24,.56,0,.36,.66,.02,.025)*h,METAL);U(sph(xx-.38,yy-.69,zz-.02,.075)*h,RED);
  U(sph(a-.56,y-1.0,z,.16),YELLOW);U(cap(x,y,z,.58,1.0,0,.86,.8,.16,.085),METAL);{const r=hyp(x-.92,y-.76),q=max(r-.2,abs(z-.42)-.4);U(q-.02,ORANGE);U(max(abs(r-.2)-.055,abs(z-.82)-.06)-.015,METAL);U(max(r-.15,abs(z-.8)-.045),BLACK);U(max(abs(r-.22)-.02,abs(z-.3)-.04)-.01,YELLOW);}
  U(cap(x,y,z,-.58,1.0,0,-.92,1.12,.12,.085),METAL);U(cap(x,y,z,-.92,1.12,.12,-1.0,1.42,.2,.085),METAL);U(sph(x+1.0,y-1.46,z-.2,.14),BLUE);U(cap(x,y,z,-1.07,1.54,.2,-1.18,1.68,.24,.06),METAL);U(cap(x,y,z,-1.18,1.68,.24,-1.12,1.86,.24,.06,.04),METAL);U(cap(x,y,z,-.95,1.56,.2,-.86,1.7,.24,.06),METAL);U(cap(x,y,z,-.86,1.7,.24,-.93,1.87,.24,.06,.04),METAL);}];
const hex=(s)=>[1,3,5].map(i=>(parseInt(s.slice(i,i+2),16)/255)**2.2);
const pal={
 clay:'#a99a8c #8b7c70 #8fae4e #7ff0e4 #63c9d6 #a8693f #8a5130 #7db548 #a5cc5c #fbf4e6 #2b2226 #e2564a #f59db0 #4d8fd6 #f6e7c8 #33404f #8ff5ea #f6c445 #a9adb3 #ef8a3c #f0c9a0',
 painted:'#8c8aa0 #6a6684 #6fa62c #6ffff0 #38c6e8 #9a5a2c #6d3b20 #4f9a26 #8cc832 #fff3d6 #241622 #dc3022 #ff86b4 #2a68d8 #ecd9a8 #1c2a44 #74fff0 #ffbe22 #8f98a8 #f07a1c #7fa040',
 comic:'#b3aebf #8f889f #7ccb3a #4ff7e6 #3fd0f2 #c07a3d #935427 #5fc23c #a4e04a #ffffff #17131c #f23a35 #ff8ebc #2f7df6 #fff0c4 #23304f #62fff0 #ffd02e #b9c0cc #ff8a26 #ffdf5e',
 paper:'#b8aaa6 #998985 #a9c47f #8fe6df #7cc6d8 #c29069 #9f6f50 #8dbf86 #b9d694 #fdf8ee #3a3440 #e4796c #f4b3c0 #6d9fd2 #f7ead2 #46546b #a8f3ea #f3cd74 #bcc3ca #eda06a #dfe8e4'}[ST].split(' ').map(hex);
const BG={clay:['#f7dcb8','#eab98f'],painted:['#5a7fc0','#e8c98a'],comic:['#38c0e8','#9ce8f4'],paper:['#dfe8e4','#c5d8d8']}[ST].map(hex);
const norm=(v)=>{const l=hyp(...v)||1;return v.map(k=>k/l);},dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const yaw=.42,pitch=.36,B=[sin(yaw)*cos(pitch),sin(pitch),cos(yaw)*cos(pitch)],F=B.map(v=>-v),RI=norm(cross([0,1,0],B)),UPV=cross(B,RI),SUN=norm([-.55,.85,.62]);
{const g=chars[0],k=.76;chars[0]=(x,y,z)=>{g(x/k,y/k,z/k);D*=k;};}
let ch;const map=(x,y,z)=>{D=1e9;M=GROUND;ch(x,y,z);const g=y;if(g<D){D=g;M=GROUND;}return D;},obj=(x,y,z)=>{D=1e9;ch(x,y,z);return D;};
const n=W*H,img=new Float32Array(n*3),ids=new Int16Array(n),dep=new Float32Array(n),nr=new Float32Array(n*3),tw=W/3,sc=2.95/(H*.93);
const shadow=(p,k)=>{let r=1;for(let t=.05,i=0;i<34&&t<4;i++){const d=obj(p[0]+SUN[0]*t,p[1]+SUN[1]*t,p[2]+SUN[2]*t);if(d<.002)return 0;r=min(r,k*d/t);t+=clamp(d*.9,.03,.3);}return clamp(r);},ao=(p,N)=>{let o=0,s=1;for(let i=1;i<=4;i++){const h=.07*i;o+=(h-max(map(p[0]+N[0]*h,p[1]+N[1]*h,p[2]+N[2]*h),0))*s;s*=.75;}return clamp(1-o*2.1);};
const nor=(x,y,z,e=.004)=>norm([map(x+e,y,z)-map(x-e,y,z),map(x,y+e,z)-map(x,y-e,z),map(x,y,z+e)-map(x,y,z-e)]);
for(let py=0;py<H;py++)for(let px=0;px<W;px++){const c=min(2,px/tw|0),o=py*W+px;ch=chars[c];const u=(px-(c+.5)*tw)*sc,v=(H*.5-py)*sc+1.17*cos(pitch)-.05;
 let p=[0,1,2].map(i=>RI[i]*u+UPV[i]*v+B[i]*5),t=0,hit=-1;const tg=p[1]/B[1],y0=py/H;const vo=u*u+(v-1.1)**2;
 if(vo<3.4){t=2.6;for(let i=0;i<90;i++){const d=obj(p[0]+F[0]*t,p[1]+F[1]*t,p[2]+F[2]*t);if(d<.0025){hit=M;break;}t+=d*.82;if(t>7.4||t>tg)break;}}
 let q,N,m;if(hit<0){t=tg;m=GROUND;}else m=hit;q=[0,1,2].map(i=>p[i]+F[i]*t);let col;
 if(m===GROUND){const r=hyp(q[0],q[2]),bgc=[0,1,2].map(i=>mix(BG[0][i],BG[1][i],y0)),disc=1.38+(ST==='painted'||ST==='comic'?(noise(q[0]*3+c*9,1,q[2]*3)-.5)*.22:0);let g=r<disc?pal[GROUND]:bgc,s=r<2.6?1-shadow([q[0],.01,q[2]],ST==='comic'||ST==='paper'?60:7):0;const A=r<1.9?ao([q[0],.0,q[2]],[0,1,0]):1;
  if(ST==='painted'&&r<disc){const f=fbm(q[0]*3,2,q[2]*3);g=g.map((v,i)=>v*(.65+f*.7)*(i===0?1:1));}
  if(ST==='clay'){g=bgc;}
  if(ST==='comic'){col=g.map(v=>v*(s>.5?.62:1));if(r>=disc){const a=Math.atan2(py-H*.55,px-(c+.5)*tw);if(((a/Math.PI*14)%1+1)%1>.5)col=col.map(v=>min(1,v*1.18+.02));}}else{const w=ST==='paper'?.34:.5;col=g.map((v,i)=>v*(1-s*w*[1,.92,.72][i])*mix(.55,1,A));}
  ids[o]=(m+1)*4+c+(ST==='comic'&&r<disc?200:0);dep[o]=t;nr[o*3+1]=1;}
 else{ if(ST==='paper'&&![EYE,GLOW,BLACK,SCREEN].includes(m)){ // flat folds: every spot in a small cell shares one direction
   const s=[ROCK,ROCK2,LEAF,LEAF2,MOSS].includes(m)?3.4:[BARK,BARK2].includes(m)?3.8:5;let best=1e9,bp;const i0=floor(q[0]*s),j0=floor(q[1]*s),k0=floor(q[2]*s);for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)for(let k=-1;k<=1;k++){const a=i0+i,b=j0+j,e=k0+k,w=[(a+hash(a,b,e))/s,(b+hash(a+50,b,e))/s,(e+hash(a,b+50,e))/s],d=(w[0]-q[0])**2+(w[1]-q[1])**2+(w[2]-q[2])**2;if(d<best){best=d;bp=w;}}N=nor(...bp,.06);const N0=nor(...q);if(dot(N,N0)<.25||[BLUE,CREAM,YELLOW,ORANGE,METAL].includes(m))N=N0;}
  else N=nor(...q,ST==='clay'?.008:.005);
  if(ST==='clay'){const f=40,b=(a,e,g)=>noise(a*9,e*9,g*9)*.05+Math.sin((a+e*1.4+noise(a*3,e*3,g*3)*1.2)*f)*.0016;const e=.01,b0=b(...q);N=norm([N[0]-(b(q[0]+e,q[1],q[2])-b0)/e*.35,N[1]-(b(q[0],q[1]+e,q[2])-b0)/e*.35,N[2]-(b(q[0],q[1],q[2]+e)-b0)/e*.35]);}
  const base=pal[m],l=max(0,dot(N,SUN)),off=q.map((v,i)=>v+N[i]*.02),A=ao(q,N),nv=max(0,dot(N,B)),up=N[1]*.5+.5,HV=norm(SUN.map((v,i)=>v+B[i])),glow=m===EYE||m===GLOW,shiny=[BLUE,CREAM,YELLOW,ORANGE,METAL,CRYS,SCREEN,WHITE,BLACK,RED].includes(m);
  if(ST==='clay'){const s=shadow(off,8),w=clamp((dot(N,SUN)+.35)/1.35);col=base.map((v,i)=>v*(w*(.35+.65*s)*[1.25,1.16,1.0][i]+[.36,.36,.42][i]*(.5+up*.6))*mix(.35,1,A)+max(0,dot(N,HV))**18*.07+(1-nv)**3*[.12,.07,.05][i]);if(glow)col=base.map(v=>v*1.1);}
  else if(ST==='painted'){const s=shadow(off,14),ft=clamp(q[1]/2.3),br=fbm(q[0]*5,q[1]*5+q[0]*3,q[2]*5),e=.045,curv=clamp((map(q[0]+N[0]*0-e*UPV[0],q[1]-e*UPV[1],q[2]-e*UPV[2])+map(q[0]+e*UPV[0],q[1]+e*UPV[1],q[2]+e*UPV[2])+map(q[0]+e*RI[0],q[1]+e*RI[1],q[2]+e*RI[2])+map(q[0]-e*RI[0],q[1]-e*RI[1],q[2]-e*RI[2]))/e*.55);const lit=step(.0,.75,l*s)*1.25;
   col=base.map((v,i)=>v*(lit*[1.2,1.05,.78][i]+[.3,.27,.5][i]*(.55+up*.6))*mix(.62,1.12,ft)*(.78+br*.45)*mix(.3,1,A)+curv*[.24,.2,.13][i]*(.35+l)+(1-nv)**3*step(.1,.7,N[0]+.3)*[.25,.4,.7][i]*.6+(shiny?max(0,dot(N,HV))**40*.5*s:0));if([BARK,BARK2].includes(m)){const f=noise(q[0]*16,q[1]*2.5,q[2]*16);if(f<.33)col=col.map(v=>v*.62);}if([ROCK,ROCK2].includes(m)){const f=abs(fbm(q[0]*3,q[1]*3,q[2]*3)-.5);if(f<.018)col=col.map(v=>v*.5);}if(glow)col=base.map(v=>v*1.5);}
  else if(ST==='comic'){const s=shadow(off,40),v=l*(s>.35?1:0)*mix(.7,1,A);let k=v>.62?1:v>.22?.8:.5;col=base.map((c,i)=>c*mix([.62,.55,.95][i],1,k)*mix(.72,1.05,k));if(k<=.5){const r=7*Q*SS/2*1.3,a=(px+py)/r,b=(px-py)/r;if(hyp(a-Math.round(a),b-Math.round(b))<.27)col=col.map(c=>c*.55);}if(shiny&&max(0,dot(N,HV))>.965&&s>.5)col=[1,1,1];if(glow)col=base;}
  else{const s=shadow(off,30);col=base.map((v,i)=>v*(l*(.4+.6*s)*[1.05,1.0,.92][i]*.95+[.34,.38,.44][i]*(.6+up*.5))*mix(.6,1,A)*(.97+hash(px>>1,py>>1,3)*.06));if(glow)col=base;}
  ids[o]=(m+1)*4+c;dep[o]=t;nr[o*3]=N[0];nr[o*3+1]=N[1];nr[o*3+2]=N[2];}
 img[o*3]=col[0];img[o*3+1]=col[1];img[o*3+2]=col[2];}
// ink lines
if(ST==='comic'||ST==='painted'){const src=img.slice(),R=max(1,Math.round((ST==='comic'?3.4:1.5)*Q)),ink=ST==='comic'?[.006,.004,.01]:[.03,.012,.03];for(let y=R;y<H-R;y++)for(let x=R;x<W-R;x++){const o=y*W+x;let e=0,big=0;for(const [i,j] of [[R,0],[-R,0],[0,R],[0,-R],[R*.7|0,R*.7|0],[-R*.7|0,R*.7|0]]){const q=(y+j)*W+x+i,g=(k)=>ids[k]%200>>2===GROUND+1;if(g(o)!==g(q))big=1;else if(abs(dep[o]-dep[q])>.13&&!g(o))big=1;else if(ST==='comic'&&ids[o]!==ids[q])e=1;}if(big||e)for(let k=0;k<3;k++)img[o*3+k]=ST==='comic'?ink[k]:mix(src[o*3+k],ink[k],.8);}}
const px=new Float32Array(OW*OH*3);for(let y=0;y<OH;y++)for(let x=0;x<OW;x++)for(let e=0;e<3;e++){let v=0;for(let j=0;j<SS;j++)for(let i=0;i<SS;i++)v+=min(1.4,img[((y*SS+j)*W+x*SS+i)*3+e]);px[(y*OW+x)*3+e]=v/SS/SS;}
// the same art at about the size it has in a match, in the lower right corner of each panel
const S=7,iw=OW/3/S|0,ih=OH/S|0,small=new Float32Array(iw*3*ih*3);for(let c=0;c<3;c++)for(let y=0;y<ih;y++)for(let x=0;x<iw;x++)for(let e=0;e<3;e++){let v=0;for(let j=0;j<S;j++)for(let i=0;i<S;i++)v+=px[((y*S+j)*OW+(c*OW/3|0)+x*S+i)*3+e];small[(y*iw*3+c*iw+x)*3+e]=v/S/S;}
for(let c=0;c<3;c++)for(let y=-2;y<ih+2;y++)for(let x=-2;x<iw+2;x++){const X=((c+1)*OW/3|0)-iw-10+x,Y=OH-ih-10+y,inn=x>=0&&y>=0&&x<iw&&y<ih;for(let e=0;e<3;e++)px[(Y*OW+X)*3+e]=inn?small[(y*iw*3+c*iw+x)*3+e]:1;}
const raw=Buffer.alloc((OW*3+1)*OH);for(let y=0;y<OH;y++)for(let x=0;x<OW*3;x++){let v=px[y*OW*3+x];if(ST==='painted'||ST==='clay')v=v*(1+v*.12)/(1+v*.28)*1.08;raw[y*(OW*3+1)+1+x]=clamp(max(0,v)**(1/2.2)*255,0,255);}
const T=Array.from({length:256},(_,i)=>{for(let k=0;k<8;k++)i=i&1?0xedb88320^(i>>>1):i>>>1;return i>>>0;}),crc=(b)=>{let c=~0;for(const v of b)c=T[(c^v)&255]^(c>>>8);return~c>>>0;},chunk=(t,d)=>{const b=Buffer.concat([Buffer.from(t),d]),l=Buffer.alloc(4),c=Buffer.alloc(4);l.writeUInt32BE(d.length);c.writeUInt32BE(crc(b));return Buffer.concat([l,b,c]);},hd=Buffer.alloc(13);hd.writeUInt32BE(OW,0);hd.writeUInt32BE(OH,4);hd[8]=8;hd[9]=2;
fs.writeFileSync(`${ST}.png`,Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',hd),chunk('IDAT',zlib.deflateSync(raw)),chunk('IEND',Buffer.alloc(0))]));
