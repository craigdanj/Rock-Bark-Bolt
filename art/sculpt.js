// The painted characters: shapes built from distance functions, lit and shaded to look hand painted.
// Used by tools/paint.js. The things themselves are in art/models/. The look was chosen from art/styles/A-painted.jpg.
const {hypot:hyp,abs,min,max,sqrt,sin,cos,floor}=Math,TAU=Math.PI*2,clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t,step=(a,b,v)=>{v=clamp((v-a)/(b-a));return v*v*(3-2*v);};
const hash=(x,y,z)=>{let h=(x*374761393+y*668265263+z*2147483647)|0;h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967296;};
const noise=(x,y,z)=>{const i=floor(x),j=floor(y),k=floor(z);let u=x-i,v=y-j,w=z-k;u=u*u*(3-2*u);v=v*v*(3-2*v);w=w*w*(3-2*w);const q=(a,b,c)=>hash(i+a,j+b,k+c);return mix(mix(mix(q(0,0,0),q(1,0,0),u),mix(q(0,1,0),q(1,1,0),u),v),mix(mix(q(0,0,1),q(1,0,1),u),mix(q(0,1,1),q(1,1,1),u),v),w);};
const fbm=(x,y,z)=>noise(x,y,z)*.55+noise(x*2.1,y*2.1,z*2.1)*.3+noise(x*4.3,y*4.3,z*4.3)*.15;
const P={k:.8,h:1,rough:.03,r:1},ST='painted';
let D=0,M=0;const U=(d,m)=>{if(d<D){D=d;M=m;}},sm=(a,b,k)=>{k*=P.k;const h=max(k-abs(a-b),0)/k;return min(a,b)-h*h*k*.25;};
const sph=(x,y,z,r)=>sqrt(x*x+y*y+z*z)-r,ell=(x,y,z,a,b,c)=>{const k=hyp(x/a,y/b,z/c),q=hyp(x/a/a,y/b/b,z/c/c);return q<1e-6?-min(a,b,c):k*(k-1)/q;},box=(x,y,z,a,b,c,r)=>{r=min(r*P.r,min(a,b,c)*.98);const p=abs(x)-a+r,q=abs(y)-b+r,s=abs(z)-c+r;return hyp(max(p,0),max(q,0),max(s,0))+min(max(p,q,s),0)-r;};
const cap=(x,y,z,a,b,c,d,e,f,r,s=r)=>{const u=d-a,v=e-b,w=f-c,t=clamp(((x-a)*u+(y-b)*v+(z-c)*w)/(u*u+v*v+w*w));return hyp(x-a-u*t,y-b-v*t,z-c-w*t)-mix(r,s,t);};
const rot=(a,x,y)=>[x*cos(a)+y*sin(a),y*cos(a)-x*sin(a)];
const [ROCK,ROCK2,MOSS,EYE,CRYS,BARK,BARK2,LEAF,LEAF2,WHITE,BLACK,RED,PINK,BLUE,CREAM,SCREEN,GLOW,YELLOW,METAL,ORANGE,GROUND,GOLD,CLOTH,IVORY,NAVY,RUNE,AMBER,SLATE,LAVA,MAGIC,PALE,COPPER,GRASS,SNOW,SAND,TEAL,AUT,AUT2,PURP,PINE,SKIN,SKIN2,HIDE,BLOOD,MUD,LOG,LOG2,BONE,OHIDE,OIRON,OFUR,OBONE,ORUST,ARM,GUN,MEND]=[...Array(56).keys()];
const gem=(x,y,z,a,l,r)=>{[x,y]=rot(a,x,y);const q=abs(x)+abs(z);return (max(q/r+max(y,0)/l,q/r-y/(l*.35))-1)*min(r,l)*.55;};
const ROCKS=[...Array(6).keys()].map(q=>[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1],[1,1,1],[-1,1,1],[1,-1,1],[-1,-1,1],[1,1,-1],[-1,1,-1],[1,0,1],[-1,0,1],[0,1,1],[1,1,0],[-1,1,0]].map((v,i)=>{const w=v.map((k,e)=>k+(hash(i,e,q+3)-.5)*.55),l=hyp(...w);return[...w.map(k=>k/l),.86+hash(i,9,q)*.14];}));
// A boulder with cut faces, a spike, and a flat pointed blade.
const rock=(x,y,z,a,b,c,q,m)=>{const R=max(a,b,c),L=hyp(x,y,z);if(D<1e8&&L-R*1.25>D)return;let d=-9;const X=x/a,Y=y/b,Z=z/c;for(const v of ROCKS[q]){const e=X*v[0]+Y*v[1]+Z*v[2]-v[3];if(e>d)d=e;}U(max(d,hyp(X,Y,Z)-1.02)*min(a,b,c)*.9-.012,m);};
const cone=(x,y,z,a,b,c,d,e,f,r,m)=>U(cap(x,y,z,a,b,c,d,e,f,r,.008),m);
const blade=(x,y,z,a,b,c,d,e,f,w,m)=>{const u=d-a,v=e-b,q=f-c,l=u*u+v*v+q*q,t=((x-a)*u+(y-b)*v+(z-c)*q)/l,X=x-a-u*t,Y=y-b-v*t,Z=z-c-q*t,k=t<.18?t/.18*.75+.25:1-(t-.18)/.82,L=sqrt(l);U(max((abs(X)*2.6+abs(Y)*.75+abs(Z)*.75)-w*max(k,0),(t-1)*L,-t*L)*.42,m);};

// ---- more shapes ----
// skip: true when something round this point with this radius cannot be the closest thing. sc: work at another size.
const skip=(x,y,z,r)=>hyp(x,y,z)-r>D,fr=(v,n)=>v-n*Math.round(v/n);
const shard=(x,y,z,a,b,c,d,e,f,r,m)=>{let u=d-a,v=e-b,w=f-c;const L=hyp(u,v,w);u/=L;v/=L;w/=L;x-=a;y-=b;z-=c;const t=x*u+y*v+z*w,X=x-u*t,Y=y-v*t,Z=z-w*t,q=t/L,k=q<.12?.6+q*3.3:q<.6?1:(1-q)/.4;const A=abs(u)<.8?[0,w,-v]:[-w,0,u],l=hyp(...A)||1,p=abs((X*A[0]+Y*A[1]+Z*A[2])/l),s=sqrt(max(0,X*X+Y*Y+Z*Z-p*p));U(max(max(p*.87+s*.5,s)-r*max(k,0),t-L,-t)*.72,m);};
const cyl=(x,y,z,r,h,m,r2=r,e=.02)=>U((q=>{const p=hyp(x,z)-mix(r,r2,clamp(y/h)),v=max(-y,y-h);return min(max(p+e,v+e),0)+hyp(max(p+e,0),max(v+e,0))-e;})()*(r===r2?1:.86),m);
const band=(x,y,z,R,w,h,m)=>U(max(abs(hyp(x,z)-R)-w,abs(y)-h)-.012,m),tor=(x,y,z,R,r,m)=>U(hyp(hyp(x,z)-R,y)-r,m);
const ring=(x,z,n,o=0)=>{const a=Math.atan2(z,x)-o,s=TAU/n,k=Math.round(a/s),t=a-k*s,r=hyp(x,z);return[r*cos(t),r*sin(t),((k%n)+n)%n];};
const leaves=(d,x,y,z,m=LEAF,k=1)=>{if(d-.14*k<D)U(d<.5?(d+(fbm(x*7/k,y*7/k,z*7/k)-.5)*.27*k)*.85:d-.15*k,m);};
const wood=(d,x,y,z,m=BARK)=>{if(d-.05<D)U(d<.4?d+(noise(x*10,y*1.8,z*10)-.5)*.075:d-.04,m);};
const moss=(x,y,z,a,b,c)=>{const d=ell(x,y,z,a,b,c);if(d<D+.1)U(d+(d<.4?(fbm(x*7,y*7,z*7)-.5)*.14:-.07),MOSS);};
// A wall of blocks, a hanging flag (faces +z), and an eye pair.
const wall=(x,y,z,a,b,c,m=ROCK)=>{const d=box(x,y,z,a,b,c,.04);if(d<D){const i=floor(y/.3),g=min(abs(fr(y+.15,.3)),abs(fr(x+z+(i&1)*.27,.54)));U(d+max(0,.03-g)*.9,m);}};
const flag=(x,y,z,w,h)=>{U(max(box(x,y+h,z+sin(x*9)*.015,w,h,.02,.01),-(y+h*2-abs(x)*.6)-.0),CLOTH);U(box(x,y,z,w+.06,.035,.05,.02),GOLD);U((abs(x)/.13+abs(y+h*.8)/.17+abs(z)/.06-1)*.05,GOLD);};
let WK=0,AT=0;const MODEL=exports.MODEL={};
eval(['golems','treants','robots','orcs','world','title'].map(f=>require('path').join(__dirname,'models',f+'.js')).filter(p=>require('fs').existsSync(p)).map(p=>require('fs').readFileSync(p,'utf8')).join('\n')); // one scope, so they share helpers
const hex=(s)=>[1,3,5].map(i=>(parseInt(s.slice(i,i+2),16)/255)**2.2),pal='#9a98ae #75718f #78b32e #6ffff0 #2f86ff #a8622f #7a4425 #57a82a #97d63a #fff3d6 #241622 #dc3022 #ff86b4 #2a68d8 #ecd9a8 #1c2a44 #74fff0 #ffbe22 #8f98a8 #f07a1c #000000 #e8a834 #2463f0 #f1ebdc #2b3358 #3fb4ff #ffc23a #6b6470 #ff7a1e #c878ff #cfc4ae #c9713a #6f9a3a #eef4f6 #d8b070 #17d6c0 #e2742a #f4ac3a #a070e8 #3f7d4a #7a8a4a #566338 #765540 #7c261f #55443a #8a5f3c #664630 #dccda4 #64733a #3d3d49 #3a2a25 #c9b488 #9a4a24 #dad6cd #4c4a4d #4dff86'.split(' ').map(hex);
const GLOWS=new Set([EYE,GLOW,RUNE,AMBER,LAVA,MAGIC,MEND]),SHINY=new Set([CRYS,WHITE,RED,GOLD,IVORY,NAVY,METAL,COPPER,YELLOW,PINK,TEAL]);
const norm=(v)=>{const l=hyp(...v)||1;return v.map(k=>k/l);},dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
// A model: f(x, y, z) in its own units, x to its left, y up, z forward (for land and buildings x and z run along the map).
// size: map units per own unit. rad, tall: how far it reaches, in map units. gait 1 walks on two legs, 2 hovers, 0 moves by itself using WK (-1..1) and AT.
// Poses 0 standing, 1 and 2 walking, 3 attacking.
const POSE=[{t:0,l:0,s:0},{t:.2,l:.07,s:1},{t:-.2,l:.07,s:-1},{t:-.62,l:.24,s:.35}];
function posed(u,pose){const g=u.f,p=POSE[pose]||POSE[0],G=u.gait||0,k=(u.size/18),lift=u.lift||0,h=(u.tall/u.size)/2.7;
  if(!G)return(x,y,z)=>{WK=p.s;AT=pose===3?1:0;g(x,y-lift,z,pose);};
  return(x,y,z)=>{WK=p.s;AT=pose===3?1:0;y-=lift*(G===2&&pose===3?.6:1);z-=p.l*(G===2&&pose&&pose<3?2.2:1)*max(0,y-.4*h);const a=p.t*(u.turn||1)*(u.hip?step(u.hip-.16,u.hip,y):step(.6*h,1.35*h,y)),c=cos(a),s=sin(a),X=x*c-z*s,Z=x*s+z*c;x=X;z=Z;
  const H=u.hip||.95*h;if(G===1&&p.s&&y<H){const q=clamp(x/.28,-1,1)*p.s,w=step(H,.15*h,y);z-=q*.3*h*w;if(q>0)y-=q*.1*h*w;}g(x,y,z,pose);};}
// The painted look: warm light, cool shade, bright worn edges, brush marks, a cold rim.
// Dirt, scars and rust for the Orcs: blotched hide, scratched iron, cracked bone, matted fur.
const worn=(c,q,m,curv,N)=>{const n=fbm(q[0]*5+3,q[1]*5,q[2]*5),f=noise(q[0]*26,q[1]*26,q[2]*26);let k=[1,1,1];
  if(m===OHIDE){const w=step(.5,.72,n),d=step(.45,.25,n);k=[1+w*.35-d*.35,1+w*.02-d*.3,1-w*.1-d*.12];if(f>.8)k=k.map(v=>v*.74);if(N[1]<-.1)k=k.map((v,i)=>v*[.85,.8,1][i]);}
  if(m===OIRON){const u=step(.54,.66,n);k=[1+u*.9,1+u*.18,1-u*.4];const s=noise(q[0]*5+q[1]*22,q[1]*7-q[0]*18,q[2]*9);if(s>.76)k=k.map(v=>v*1.45);if(f<.16)k=k.map(v=>v*.6);c=c.map((v,i)=>v+max(0,curv)*[.34,.32,.3][i]);}
  if(m===OBONE){const u=step(.42,.7,n);k=[1-u*.22,1-u*.32,1-u*.48];if(noise(q[0]*7,q[1]*20,q[2]*7)<.2)k=k.map(v=>v*.62);}
  if(m===OFUR){const s=noise(q[0]*24,q[1]*5,q[2]*24);k=[.6+s*1.1,.6+s*.95,.6+s*.8];}
  if(m===ARM||m===GUN){ // battle-worn plate: seams, chipped edges, soot running down
    const row=floor(q[1]/.27),g=min(abs(fr(q[1]-.135,.27)),abs(fr(q[0]+row*.17+.07,.38)),abs(fr(q[2]+row*.13+.1,.42))),big=noise(q[0]*3+9,q[1]*3,q[2]*3);if(g<.009&&big>.42)k=k.map(v=>v*.62);
    const soot=step(.5,.75,fbm(q[0]*6,q[1]*2.2,q[2]*6+5));k=k.map((v,i)=>v*(1-soot*[.16,.19,.2][i]));if(curv>.4&&noise(q[0]*11,q[1]*11,q[2]*11)>.72)k=k.map(v=>v*(m===ARM?.55:1.6));}
  return c.map((v,i)=>v*k[i]);};
const tone=(q,m,v)=>{const{obj,nor,ao,shadow,SUN,B,RI,UPV}=v;
    const N=nor(...q),base=pal[m],l=max(0,dot(N,SUN)),nv=max(0,dot(N,B)),up=N[1]*.5+.5,s=shadow(q.map((v,i)=>v+N[i]*.025),12),A=ao(q,N),HV=norm(SUN.map((v,i)=>v+B[i])),ft=v.ft<0?clamp(q[1]/1.5):v.ft,br=fbm(q[0]*7,q[1]*7+q[0]*4,q[2]*7),e=.05,glow=GLOWS.has(m);
    const curv=clamp((obj(q[0]-e*UPV[0],q[1]-e*UPV[1],q[2]-e*UPV[2])+obj(q[0]+e*UPV[0],q[1]+e*UPV[1],q[2]+e*UPV[2])+obj(q[0]+e*RI[0],q[1]+e*RI[1],q[2]+e*RI[2])+obj(q[0]-e*RI[0],q[1]-e*RI[1],q[2]-e*RI[2]))/e*.55),lit=step(0,.75,l*s)*1.35,rim=max(0,dot(N,RI)*.8+N[1]*.3);
    let c=base.map((v,i)=>v*(lit*[1.24,1.1,.84][i]+[.4,.37,.6][i]*(.6+up*.6))*mix(.66,1.14,ft)*(.8+br*.42)*mix(.32,1,A)+curv*[.26,.22,.14][i]*(.35+l)+(1-nv)**3*rim*[.2,.3,.5][i]*.5+(SHINY.has(m)?max(0,dot(N,HV))**30*.5*s:0));
    if((m===BARK||m===BARK2||m===LOG||m===LOG2)&&noise(q[0]*16,q[1]*2.5,q[2]*16)<.3)c=c.map(v=>v*.66);if(m===CRYS||m===TEAL||m===YELLOW)c=c.map((v,i)=>v*.7+base[i]*(.5+.8*(1-nv)**2));if(m>=OHIDE)c=worn(c,q,m,curv,N);if(glow)c=base.map(v=>v*(1.25+br*.5));return c;};
// One picture: RGBA bytes, w x h, seen the way the game sees the world, with the model's origin at ox, oy. S pixels per map unit.
exports.paint=function(name,dir,pose,S,SS=2){
  const u=MODEL[name],R0=u.rad,T0=u.tall,air=u.air,low=u.low||0,[left,right,upw,dn]=u.wide||[R0+2,R0+(air||u.part?0:T0*.5)+2,R0*.577+T0*.8165+2,R0*.577+2+low*.8165],w=Math.ceil((left+right)*S),h=Math.ceil((upw+dn)*S),W=w*SS,H=h*SS,th=(u.fix?4:dir)/16*TAU-Math.PI/4,sp=u.front||.57735,cp=sqrt(1-sp*sp),B=u.front?[0,sp,cp]:u.fix?[sp,sp,sp]:[sin(th)*cp,sp,cos(th)*cp],F=B.map(v=>-v),RI=u.front?[1,0,0]:u.fix?[.70711,0,-.70711]:norm(cross([0,1,0],B)),UPV=u.front?[0,cp,-sp]:u.fix?[-.40825,.8165,-.40825]:cross(B,RI),TO=u.front?[0,0,1]:u.fix?[.70711,0,.70711]:[sin(th),0,cos(th)];
  const FAR=u.front?6:(R0+T0+low)/u.size*1.3+1,floorY=air||u.part?-1e9:0,SUN=norm([0,1,2].map(i=>RI[i]*-.566+TO[i]*.3+(i===1?.8:0))),ch=posed(u,pose),obj=(x,y,z)=>{D=1e9;ch(x,y,z);return D;},map=(x,y,z)=>min(obj(x,y,z),y-floorY),reach=T0/u.size*1.3+.5;
  const shadow=(p,k)=>{let r=1;for(let t=.05,i=0;i<40&&t<reach;i++){const d=obj(p[0]+SUN[0]*t,p[1]+SUN[1]*t,p[2]+SUN[2]*t);if(d<.003)return 0;r=min(r,k*d/t);t+=clamp(d*.85,.03,.5);}return clamp(r);};
  const nor=(x,y,z,e=.01)=>norm([obj(x+e,y,z)-obj(x-e,y,z),obj(x,y+e,z)-obj(x,y-e,z),obj(x,y,z+e)-obj(x,y,z-e)]),ao=(p,N)=>{let o=0,s=1;for(let i=1;i<=3;i++){const h=.09*i;o+=(h-max(map(p[0]+N[0]*h,p[1]+N[1]*h,p[2]+N[2]*h),0))*s;s*=.7;}return clamp(1-o*2);};
  const col=new Float32Array(W*H*3),al=new Float32Array(W*H),dep=new Float32Array(W*H).fill(99),q0=1/(S*SS*u.size),ox=left/u.size,oy=upw/u.size,BL=8,br0=BL*.75*q0;
  const at=(U0,V)=>[0,1,2].map(i=>RI[i]*U0+UPV[i]*V+B[i]*FAR),shade=new Float32Array((W/2+1|0)*(H/2+1|0)).fill(-1);
  for(let by=0;by<H;by+=BL)for(let bx=0;bx<W;bx+=BL){ // a wide ray first: skips empty blocks and gives the rest a head start
    const c=at((bx+BL/2)*q0-ox,oy-(by+BL/2)*q0);let t0=0,hit=false;for(let i=0;i<90&&t0<FAR*2.2;i++){const d=obj(c[0]+F[0]*t0,c[1]+F[1]*t0,c[2]+F[2]*t0);if(d<br0*1.6){hit=true;break;}t0+=max(d*.66,br0);if(floorY===0&&c[1]+F[1]*t0<-.4)break;}t0=max(0,t0-br0*2);
  for(let py=by;py<by+BL&&py<H;py++)for(let px=bx;px<bx+BL&&px<W;px++){const o=py*W+px,p=at((px+.5)*q0-ox,oy-(py+.5)*q0),tg=air||u.part?1e9:p[1]/B[1];let t=t0,m=-1;
    if(hit)for(let i=0;i<120;i++){const d=obj(p[0]+F[0]*t,p[1]+F[1]*t,p[2]+F[2]*t);if(d<.004){m=M;break;}t+=d*.66;if(t>tg||t>FAR*2.2)break;}
    if(m<0){if(floorY!==0||u.flat)continue;const so=(py>>1)*(W/2+1|0)+(px>>1);let s=shade[so];if(s<0){const q=[p[0]+F[0]*tg,.012,p[2]+F[2]*tg];s=shade[so]=hyp(q[0],q[2])*u.size>R0+T0*.75?0:(1-shadow(q,18))*.4*step(0,.12,min(px,W-px,py,H-py)/W);}al[o]=s;col[o*3]=.006;col[o*3+1]=.003;col[o*3+2]=.012;continue;}
    const c=tone(p.map((v,i)=>v+F[i]*t),m,{obj,nor,ao,shadow,SUN,B,RI,UPV,ft:air||u.part?.8:-1});for(let i=0;i<3;i++)col[o*3+i]=c[i];al[o]=1;dep[o]=t;}}
  const R=max(1,Math.round(SS*.7)),ink=[.03,.012,.03],src=col.slice(),gap=2.5/u.size;for(let y=R;y<H-R;y++)for(let x=R;x<W-R;x++){const o=y*W+x;let e=0;for(const[i,j]of[[R,0],[-R,0],[0,R],[0,-R]]){const q=(y+j)*W+x+i;if(dep[q]<dep[o]-gap)e=max(e,dep[o]>90?1:.8);}if(e)for(let k=0;k<3;k++)col[o*3+k]=mix(src[o*3+k],ink[k],e);if(e===1)al[o]=.9;}
  const out=Buffer.alloc(w*h*4);for(let y=0;y<h;y++)for(let x=0;x<w;x++){let r=[0,0,0],a=0;for(let j=0;j<SS;j++)for(let i=0;i<SS;i++){const o=(y*SS+j)*W+x*SS+i;a+=al[o];for(let k=0;k<3;k++)r[k]+=min(1.3,col[o*3+k])*al[o];}const o=(y*w+x)*4;if(a<.03)continue;for(let k=0;k<3;k++){let v=r[k]/a;v=v*(1+v*.12)/(1+v*.28)*1.08;out[o+k]=clamp(max(0,v)**(1/2.2)*255,0,255);}out[o+3]=clamp(a/SS/SS)*255;}
  return{w,h,ox:left*S,oy:upw*S,data:out};};

// A whole scene in perspective, for the loading picture. items: {n, p, x, y, z, a, k} with y up and +z towards the camera, 20 map units to 1.
// Gives rows y0 to y1 as linear colours. sky(u, v) is behind it all, floor(x, z) the colour of the ground.
exports.scene=function({W,H,cam,look,fov,items,sky,floor,haze},y0,y1){
  const L=items.map(o=>{const u=MODEL[o.n],s=u.size/20*(o.k||1),a=o.a||0,k=(o.k||1)/20,up=(u.tall-(u.low||0))/2*k;return{s,c:cos(a),d:sin(a),x:o.x,y:o.y||0,z:o.z,f:posed(u,o.p||0),cy:(o.y||0)+up,R:hyp(u.rad,(u.tall+(u.low||0))/2)*k*.92+.12};});
  const near=L.slice(),obj=(x,y,z)=>{D=1e9;for(const o of near){const e=hyp(x-o.x,y-o.cy,z-o.z)-o.R;if(e>D)continue;if(e>.5){D=e;M=-1;continue;}const X=x-o.x,Z=z-o.z;D/=o.s;o.f((X*o.c-Z*o.d)/o.s,(y-o.y)/o.s,(X*o.d+Z*o.c)/o.s);D*=o.s;}return D;},map=(x,y,z)=>min(obj(x,y,z),y);
  const SUN=norm([-.55,.72,.5]),F=norm(look.map((v,i)=>v-cam[i])),RI=norm(cross(F,[0,1,0])),UP=cross(RI,F),q=Math.tan(fov/2)*2/W,all=L;
  const use=(l)=>{near.length=0;near.push(...l);},shadow=(p,k)=>{use(all.filter(o=>{const v=[o.x-p[0],o.cy-p[1],o.z-p[2]],t=max(0,dot(v,SUN));return hyp(v[0]-SUN[0]*t,v[1]-SUN[1]*t,v[2]-SUN[2]*t)<o.R+.5;}));let r=1;if(near.length)for(let t=.04,i=0;i<60&&t<9;i++){const d=obj(p[0]+SUN[0]*t,p[1]+SUN[1]*t,p[2]+SUN[2]*t);if(d<.003){r=0;break;}r=min(r,k*d/t);t+=clamp(d*.85,.03,1.5);}return clamp(r);};
  const around=(p)=>use(all.filter(o=>hyp(p[0]-o.x,p[1]-o.cy,p[2]-o.z)<o.R+.6)),nor=(x,y,z,e=.008)=>norm([obj(x+e,y,z)-obj(x-e,y,z),obj(x,y+e,z)-obj(x,y-e,z),obj(x,y,z+e)-obj(x,y,z-e)]),ao=(p,N)=>{let o=0,s=1;for(let i=1;i<=3;i++){const h=.1*i;o+=(h-max(map(p[0]+N[0]*h,p[1]+N[1]*h,p[2]+N[2]*h),0))*s;s*=.7;}return clamp(1-o*2);};
  const out=new Float32Array(W*(y1-y0)*4);
  for(let y=y0;y<y1;y++)for(let x=0;x<W;x++){const u=(x+.5-W/2)*q,v=(H/2-y-.5)*q,R=norm([0,1,2].map(i=>F[i]+RI[i]*u+UP[i]*v)),tg=R[1]<-1e-4?-cam[1]/R[1]:1e9;let t=0,m=-1,c;
    const l=all.map(o=>{const w=[o.x-cam[0],o.cy-cam[1],o.z-cam[2]],b=dot(w,R),e=dot(w,w)-b*b;return e<o.R*o.R?{o,t:b-sqrt(o.R*o.R-e),e:b+sqrt(o.R*o.R-e)}:null;}).filter(Boolean);
    if(l.length){use(l.map(k=>k.o));t=max(0,min(...l.map(k=>k.t)));const end=min(tg,max(...l.map(k=>k.e)));for(let i=0;i<220&&t<end;i++){const d=obj(cam[0]+R[0]*t,cam[1]+R[1]*t,cam[2]+R[2]*t);if(d<.0012*t*.6+.001){m=M;break;}t+=max(d*.66,.001);}}
    if(m>=0){const p=cam.map((k,i)=>k+R[i]*t),B=R.map(k=>-k),r2=norm(cross([0,1,0],B));around(p);const h={obj:(a,b,e)=>obj(a,b,e),nor:(...k)=>{around(p);return nor(...k);},ao,shadow:(a,k)=>{const s=shadow(a,k);around(p);return s;},SUN,B,RI:r2,UPV:cross(B,r2),ft:clamp(.45+p[1]*.4)};c=tone(p,m,h);}
    else if(tg<1e8&&tg<70){t=tg;const p=[cam[0]+R[0]*t,0,cam[2]+R[2]*t];const s=t<26?shadow([p[0],.02,p[2]],10):1;let o=1;if(t<26){around(p);if(near.length)for(let i=1;i<4;i++)o-=max(0,.12*i-obj(p[0],.12*i,p[2]))*.9;}c=floor(p[0],p[2]).map((k,i)=>k*([1.25,1.12,.86][i]*s*.95+[.3,.3,.52][i])*clamp(o));}
    else{t=99;c=sky(x/W,y/H);}
    if(t<99){const f=1-Math.exp(-max(0,t-9)*.028);c=c.map((k,i)=>mix(k,haze[i],f));}
    const o=((y-y0)*W+x)*4;out[o]=c[0];out[o+1]=c[1];out[o+2]=c[2];out[o+3]=m>=0?t:t>=99?999:t+.0;if(m<0)out[o+3]=-out[o+3];}
  return out;};
exports.kit={noise,fbm,hash,step,mix,clamp,pal,hex};
