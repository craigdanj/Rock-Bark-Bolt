// The land: gems, magic springs, and scenery.
// Gems. Poses: 0 to 2 full, half used, nearly gone; 3 to 5 the same with another arrangement.
const gems=(m,m2)=>(x,y,z,p)=>{const q=p>2?9:4,t=p%3,n=[8,5,2][t];for(let i=0;i<6;i++)rock(x-(hash(i,1,q)-.5)*3.3,y-.05,z-(hash(i,2,q)-.5)*1.1,.3+hash(i,3,q)*.24,.2+hash(i,5,q)*.16,.26+hash(i,4,q)*.16,i,i&1?SLATE:ROCK2);
  for(let i=0;i<n;i++){const X=(i-(n-1)/2)*2.9/n+(hash(i,6,q)-.5)*.25,Z=(hash(i,7,q)-.5)*.85,h=(.85+hash(i,8,q)*1.15)*(1-t*.14),a=X+(hash(i,9,q)-.5)*.8+X*.16,b=Z+(hash(i,10,q)-.5)*.6;if(skip(x-(X+a)/2,y-h/2,z-(Z+b)/2,h*.75+.3))continue;shard(x,y,z,X,-.15,Z,a,h,b,.22+hash(i,11,q)*.16,i%4===3?m2:m);}
  for(let i=0;i<6;i++){const X=(hash(i,12,q)-.5)*3.4,Z=(hash(i,13,q)-.5)*1.5;shard(x,y,z,X,-.05,Z,X+.1,.3+hash(i,14,q)*.2,Z+.05,.09,m);}moss(x-1.2,y-.2,z+.3,.4,.1,.24);};
MODEL.ore={size:16,rad:38,tall:34,fix:1,poses:6,f:gems(TEAL,TEAL)};MODEL.gold={size:16,rad:38,tall:34,fix:1,poses:6,f:gems(YELLOW,AMBER)};
MODEL.vent={size:18,rad:38,tall:26,fix:1,poses:2,f:(x,y,z,p)=>{ // a spring of magic; 1: dried up
  const[u,v,k]=ring(x,z,10,.1);const h=.3+hash(k,3,3)*.45;rock(u-1.38,y-h*.3,v,.34,h,.36,k%6,k&1?ROCK:ROCK2);cyl(x,y,z,1.2,.22,SLATE,1.15);const a=Math.atan2(z,x),r=hyp(x,z);if(!p){U(max(r-1.08,abs(y-.26)-.05-.03*sin(r*8-a*2)),MAGIC);if(D<.02&&M===MAGIC&&sin(r*7-a*2)>.75)M=WHITE;U(ell(x,y-.3,z,.24,.3,.24),MAGIC);}else if(D<.02&&M===SLATE&&y>.18&&abs(fr(noise(x*3,1,z*3),.2))<.016)M=BLACK;
  for(const[i,j]of[[.9,-1.2],[-1.35,.6]])shard(x,y,z,i,0,j,i*1.2,.95,j*1.2,.15,p?ROCK2:MAGIC);moss(x+.7,y-.42,z-1.15,.35,.12,.25);shroom(x-1.55,y,z-.45,.3,.22,PURP);}};

// ---- scenery ----
const prop=(rad,tall,f,size=16)=>({size,rad,tall,fix:1,f});
const treeOf=(m,m2)=>(x,y,z)=>{roots(x,y,z,5,.12,.55,.3,.1);wood(min(cap(x,y,z,0,0,0,.06,1.1,0,.2,.14),cap(x,y,z,.05,.9,0,.45,1.45,.1,.1,.06)),x,y,z);leaves(min(ell(x,y-1.75,z,.72,.62,.72),sph(x-.5,y-1.5,z-.1,.4),sph(x+.42,y-1.45,z-.32,.38)),x,y,z,m);leaves(min(sph(x+.12,y-2.2,z+.1,.34),sph(x-.5,y-1.75,z-.05,.22),sph(x+.4,y-1.72,z-.28,.2)),x,y,z,m2);};
const pineOf=(snow)=>(x,y,z)=>{wood(cap(x,y,z,0,0,0,0,.7,0,.15,.12),x,y,z);const a=Math.atan2(z,x);for(let i=0;i<4;i++){const r=.78-i*.17,b=.42+i*.42,Y=y-b,w=.07*sin(a*7+i*2);const d=max((hyp(x,z)-r*(1-Y/.75)-w*(1-Y/.75))*.72,-Y+.04*cos(a*7+i*2),Y-.75);U(d,PINE);if(snow)U(max((hyp(x,z)-(r*.8)*(1-(Y-.08)/.68)-w)*.72,-Y+.2,Y-.79),SNOW);}};
MODEL.oak=prop(16,46,treeOf(LEAF,LEAF2));MODEL.maple=prop(16,46,treeOf(AUT,AUT2));MODEL.blossom=prop(16,46,treeOf(PURP,PINK));MODEL.pine=prop(16,42,pineOf(0),17);MODEL.pinesnow=prop(16,42,pineOf(1),17);
MODEL.rocks=prop(17,18,(x,y,z)=>{rock(x+.1,y-.32,z+.1,.55,.52,.5,0,ROCK);rock(x-.55,y-.18,z-.2,.34,.3,.32,2,ROCK2);rock(x+.35,y-.12,z-.62,.25,.2,.24,3,ROCK);moss(x+.12,y-.74,z+.1,.32,.09,.28);});
MODEL.rocksand=prop(17,20,(x,y,z)=>{rock(x+.1,y-.4,z+.1,.5,.7,.46,1,COPPER);rock(x-.52,y-.2,z-.2,.36,.32,.34,2,SAND);rock(x+.35,y-.12,z-.62,.25,.2,.24,3,COPPER);});
MODEL.rocksnow=prop(17,18,(x,y,z)=>{rock(x+.1,y-.32,z+.1,.55,.52,.5,0,ROCK);rock(x-.55,y-.18,z-.2,.34,.3,.32,2,ROCK2);U(ell(x+.12,y-.72,z+.1,.42,.14,.38)+(noise(x*5,y*5,z*5)-.5)*.1,SNOW);U(ell(x-.56,y-.42,z-.2,.26,.09,.24),SNOW);});
const tuftG=(m,m2,n)=>(x,y,z)=>{for(let i=0;i<n;i++){const a=hash(i,1,5)*TAU,r=hash(i,2,5)*.2,q=r+.12+hash(i,3,5)*.24,h=.3+hash(i,4,5)*.4;cone(x,y,z,cos(a)*r,0,sin(a)*r,cos(a)*q,h,sin(a)*q,.065,i%3?m:m2);}};
MODEL.grass=prop(9,13,tuftG(LEAF,LEAF2,11));MODEL.grassdry=prop(9,13,tuftG(SAND,AUT2,11));MODEL.grassfrost=prop(9,13,tuftG(SNOW,CREAM,10));MODEL.grassviolet=prop(9,13,tuftG(PURP,TEAL,11));MODEL.grassautumn=prop(9,13,tuftG(AUT,AUT2,11));
MODEL.daisies=prop(12,10,(x,y,z)=>{for(const[i,j,h,m]of[[0,0,.4,WHITE],[.4,.2,.3,YELLOW],[-.35,.25,.34,WHITE],[.1,-.42,.3,PINK],[-.3,-.3,.25,YELLOW]]){U(cap(x,y,z,i,0,j,i,h,j,.03),LEAF);flower(x-i,y-h,z-j,.19,m);}});
MODEL.toadstools=prop(13,16,(x,y,z)=>{shroom(x,y,z,.6,.36,RED);shroom(x-.42,y,z-.28,.36,.24,RED,.6);shroom(x+.4,y,z-.32,.28,.2,CREAM);});
MODEL.glowcaps=prop(18,36,(x,y,z)=>{shroom(x,y,z,1.5,.7,PURP);shroom(x-.65,y,z-.35,.85,.42,PINK,.5);shroom(x+.55,y,z-.55,.55,.3,TEAL);U(sph(x+.1,y-1.1,z-.62,.06),RUNE);});
MODEL.stump=prop(15,14,(x,y,z)=>{roots(x,y,z,5,.25,.75,.28,.12);wood(max(hyp(x,z)-.4,y-.5,-y),x,y,z);U(max(hyp(x,z)-.33,abs(y-.52)-.03),CREAM);if(D<.02&&M===CREAM&&fr(hyp(x,z),.12)>.02)M=BARK2;shroom(x-.42,y-.1,z-.38,.22,.16,RED);});
MODEL.log=prop(20,12,(x,y,z)=>{const[u,v]=rot(.5,x,z);wood(max(hyp(y-.26,v)-.28,abs(u)-.9),x,z,y);U(max(hyp(y-.26,v)-.2,abs(u)-.92),BLACK);moss(u-.1,y-.52,v,.5,.08,.2);shroom(u+.4,y-.45,v,.24,.17,CREAM);});
MODEL.deadtree=prop(16,40,(x,y,z)=>{wood(min(cap(x,y,z,0,0,0,.1,1.3,0,.2,.12),cap(x,y,z,.1,1.2,0,-.35,2.0,.1,.11,.03),cap(x,y,z,.1,1.1,0,.62,1.75,-.1,.1,.03),cap(x,y,z,.05,.7,0,.5,1.0,.35,.08,.025),cap(x,y,z,-.1,1.6,.05,.1,2.2,-.1,.06,.02)),x,y,z);roots(x,y,z,5,.12,.55,.28,.1);});
MODEL.cactus=prop(13,30,(x,y,z)=>{const w=.02*cos(Math.atan2(z,x)*9);U(cap(x,y,z,0,.1,0,0,1.5,0,.24,.21)+w,LEAF);for(const[e,b,t]of[[1,.6,1.2],[-1,.8,1.35]]){U(cap(x,y,z,0,b,0,e*.5,b+.06,-e*.35,.13),LEAF);U(cap(x,y,z,e*.5,b+.06,-e*.35,e*.52,t,-e*.37,.13,.11),LEAF);}flower(x,y-1.74,z,.18,PINK);});
MODEL.ribs=prop(20,18,(x,y,z)=>{U(cap(x,y,z,-1,.08,0,.9,.14,0,.11,.08),CREAM);for(let i=0;i<4;i++){const X=-.7+i*.42,h=.8-abs(i-1.5)*.13,a=abs(z);U(cap(X-x,y,a,0,.12,0,0,h*.8,.42,.07,.06),CREAM);U(cap(X-x,y,a,0,h*.8,.42,-.04,h,.2,.06,.03),CREAM);}});
MODEL.pillar=prop(18,32,(x,y,z)=>{U(box(x,y-.1,z,.42,.12,.42,.04),PALE);cyl(x,y-.2,z,.3,1.0+noise(x*4,1,z*4)*.35,PALE);if(D<.02&&M===PALE&&abs(fr(Math.atan2(z,x),TAU/10))<.05&&y>.25)M=SLATE;U(max(hyp(y-.2,(x-.8)*.6+z*.8)-.24,abs((x-.8)*.8-z*.6)-.36),PALE);moss(x+.05,y-1.36,z,.22,.08,.22);});
MODEL.oldgear=prop(18,22,(x,y,z)=>{const[u,v]=rot(-.7,x,z);{const[p,q]=rot(.35,v,y-.35);gear(u,q,p,.75,.1,COPPER,10);}moss(x-.4,y-.05,z-.4,.4,.14,.3);rock(x+.6,y-.08,z+.1,.22,.16,.2,1,ROCK2);});
MODEL.icespikes=prop(16,30,(x,y,z)=>{for(const[i,j,a,b,h,r]of[[0,0,.1,.05,1.6,.24],[.35,.1,.7,.15,1.05,.18],[-.3,.15,-.6,.3,1.1,.18],[.05,-.35,.1,-.7,.9,.17]])shard(x,y,z,i,-.1,j,a,h,b,r,RUNE);U(ell(x,y,z,.7,.16,.6),SNOW);});
MODEL.violets=prop(16,30,(x,y,z)=>{for(const[i,j,a,b,h,r]of[[0,0,.1,.05,1.5,.24],[.35,.1,.7,.15,1.0,.18],[-.3,.15,-.6,.3,1.05,.18],[.05,-.35,.1,-.7,.8,.17]])shard(x,y,z,i,-.1,j,a,h,b,r,MAGIC);rock(x,y,z,.6,.2,.5,2,SLATE);});
