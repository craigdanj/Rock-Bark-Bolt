// The name of the game, in rock, bark and bolts. Letters are strokes, 1 high.
const ABC={R:[[0,0,0,1],[0,1,.42,1],[.42,1,.58,.84],[.58,.84,.58,.66],[.58,.66,.42,.5],[.42,.5,0,.5],[.26,.5,.6,0]],O:[[.16,0,.44,0],[.44,0,.6,.18],[.6,.18,.6,.82],[.6,.82,.44,1],[.44,1,.16,1],[.16,1,0,.82],[0,.82,0,.18],[0,.18,.16,0]],C:[[.6,.2,.44,0],[.44,0,.16,0],[.16,0,0,.18],[0,.18,0,.82],[0,.82,.16,1],[.16,1,.44,1],[.44,1,.6,.8]],K:[[0,0,0,1],[0,.42,.56,1],[.2,.6,.6,0]],B:[[0,0,0,1],[0,1,.4,1],[.4,1,.55,.86],[.55,.86,.55,.66],[.55,.66,.42,.53],[.42,.53,0,.53],[.42,.53,.6,.38],[.6,.38,.6,.16],[.6,.16,.44,0],[.44,0,0,0]],A:[[0,0,.3,1],[.3,1,.6,0],[.13,.34,.47,.34]],L:[[0,1,0,0],[0,0,.52,0]],T:[[.3,0,.3,1],[-.02,1,.62,1]],'&':[[.62,0,.12,.7],[.12,.7,.14,.9],[.14,.9,.3,1],[.3,1,.44,.88],[.44,.88,.4,.68],[.4,.68,.04,.36],[.04,.36,.04,.14],[.04,.14,.2,0],[.2,0,.4,.04],[.4,.04,.62,.4]],',':[[.1,.02,.02,-.2]]};
// [letter, x, y, scale, stuff, tilt]
const TITLE=[];{let x=-4.12;for(const[w,s]of[['ROCK',0],[',',3],[' ',3],['BARK',1]])for(const l of w){if(l===' '){x+=.42;continue;}if(l===','){TITLE.push([l,x-.06,1.62,1.1,0,0]);x+=.3;continue;}TITLE.push([l,x,1.62,1.1,s,(TITLE.length%2-.5)*.09]);x+=.98;}x=-2.62;for(const[l,s,k]of[['&',4,.95],['B',2,1.18],['O',2,1.18],['L',2,1.18],['T',2,1.18]]){TITLE.push([l,x,.12,k,s,(TITLE.length%2-.5)*.07]);x+=l==='&'?1.25:l==='L'?.98:1.06;}}
MODEL.logo={size:100,rad:10,tall:300,front:.16,fix:1,part:1,wide:[470,470,322,50],f:(x,y,z)=>{
  for(const[l,X,Y,k,s,t]of TITLE){if(skip(x-X-.33*k,y-Y-.5*k,z,k*.98))continue;const[u,v]=rot(t,(x-X)/k-.3,(y-Y)/k-.5);const px=u+.3,py=v+.5;let d=9;for(const[a,b,c,e]of ABC[l]){const p=c-a,q=e-b,h=clamp(((px-a)*p+(py-b)*q)/(p*p+q*q)),i=px-a-p*h,j=py-b-q*h;d=min(d,s===1||s===4?hyp(i,j):mix(hyp(i,j),max(abs(i),abs(j)),.6));}
    const ex=(r,z0,hz,e)=>{const p=d-r+e,q=abs(z/k-z0)-hz+e;return(hyp(max(p,0),max(q,0))+min(max(p,q),0)-e)*k;};
    U(ex(.2,-.17,.05,.03),BLACK);
    if(s===0){const n=abs(noise(x*2.3+X,y*2.3,z*2)-.5)*.2+(noise(x*6,y*6,z*6)-.5)*.035;U(ex(.135,0,.15,.05)*.85+n*.6-.03,(noise(x*4,y*4,3)>.56)?ROCK2:ROCK);const h=ex(.11,.0,.12,.05);if(h<.12&&v>.36)moss(px-.28,v-.56-(hash(X*10|0,1,1)*.05),z/k,.26,.06,.17);}
    else if(s===1){wood(ex(.135,0,.15,.1),x,y,z);}
    else if(s===2){U(ex(.125,0,.15,.04),IVORY);U(ex(.17,-.06,.1,.03),GOLD);}
    else U(ex(.12,0,.15,.06),GOLD);
    if(s===2&&l==='O'){D/=k;gear(u,v,z/k-.05,.62,.12,GOLD,10);U(ell(u,v,z/k-.12,.2,.2,.12),CRYS);D*=k;}}
  // on the bark: leaves, a flower and a toadstool; on the bolts: rivets and crystals; on the rock: glowing runes
  for(const[i,j,r]of[[.55,2.82,.2],[.85,2.95,.15],[2.0,2.86,.17],[3.72,2.84,.2],[3.98,2.7,.14]])leaves(sph(x-i,y-j,z-.05,r)*1.0,x*1.6,y*1.6,z*1.6,i>1.5&&i<3?LEAF2:LEAF,.6);flower(x-.7,z-.24,-(y-2.86)*1,.17);if(!skip(x-2.9,y-2.8,z,.4))shroom(x-2.92,y-2.72,z,.2,.15,RED);
  shard(x,y,z,2.42,1.0,0,2.95,1.72,.0,.1,CRYS);shard(x,y,z,2.46,.9,0,3.15,1.3,0,.08,CRYS);
  if(D<.03&&(M===ROCK||M===ROCK2)&&z>.1){for(const X of[-3.8,-1.85]){const u=x-X,v=y-2.16;if(abs(abs(u)+abs(v)-.1)<.016)M=RUNE;}}}};
