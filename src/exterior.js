import * as T from 'three';
import {Builder,Pen,rbox,cyl,sph,lathe,tube,rng,roundRect,PITCH,SILL,HEAD} from './core.js';
import {leaf,Kit} from './furn.js';
import {PLAN,isSlide,spot} from './interior.js';
import SIGNS from './signs.json';
const W=27.52,D=26.52,Y=l=>l*PITCH,PAR=19.15,TOP=22.7,SOF=3.2,SET=23.27,PRO=23.93;
const arc=(cx,cz,r,a0,a1,n=12)=>[...Array(n+1)].map((_,i)=>{const a=a0+(a1-a0)*i/n;return[cx+Math.cos(a)*r,cz+Math.sin(a)*r]});
const q=Math.PI/2;
const winRect=(w,ax)=>ax=='x'?[w[0],w[2]]:[w[1],w[3]];
// quads running inward from an opening outline: path in (s,y), to3(s,y,depth)
function reveal(b,path,to3,depth,mat){const pos=[],nor=[],uv=[],idx=[];let cx=0,cy=0;for(const p of path){cx+=p[0]/path.length;cy+=p[1]/path.length}
  for(let i=0;i<path.length;i++){const a=path[i],c=path[(i+1)%path.length],l=Math.hypot(c[0]-a[0],c[1]-a[1]);if(l<1e-4)continue;let n=[-(c[1]-a[1])/l,(c[0]-a[0])/l];if((cx-(a[0]+c[0])/2)*n[0]+(cy-(a[1]+c[1])/2)*n[1]<0)n=[-n[0],-n[1]];
    const k=Math.max(1,Math.round(l/.35));for(let j=0;j<k;j++){const A=[a[0]+(c[0]-a[0])*j/k,a[1]+(c[1]-a[1])*j/k],C=[a[0]+(c[0]-a[0])*(j+1)/k,a[1]+(c[1]-a[1])*(j+1)/k],f=pos.length/3;const o=to3(0,0,0),e=to3(n[0],n[1],0);const N=[e[0]-o[0],e[1]-o[1],e[2]-o[2]];
      const P=[to3(...A,0),to3(...C,0),to3(...C,depth),to3(...A,depth)];for(const p of P){pos.push(...p);nor.push(...N)}uv.push(A[0],A[1],C[0],C[1],C[0]+depth,C[1]+depth,A[0]+depth,A[1]+depth);
      const u=[P[1][0]-P[0][0],P[1][1]-P[0][1],P[1][2]-P[0][2]],v=[P[2][0]-P[0][0],P[2][1]-P[0][1],P[2][2]-P[0][2]];const d=(u[1]*v[2]-u[2]*v[1])*N[0]+(u[2]*v[0]-u[0]*v[2])*N[1]+(u[0]*v[1]-u[1]*v[0])*N[2];d>0?idx.push(f,f+1,f+2,f,f+2,f+3):idx.push(f,f+2,f+1,f,f+3,f+2)}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);b.prop(g,mat,new T.Matrix4())}
export const BALC={front:[[9.71,13.66,[.05,.05,.05,.05],'L'],[13.86,17.81,0,'R']],north:[[9.66,13.16,0,'R'],[13.36,16.86,0,'L']]};
export function building(b){ b.room=-1;const glass=[];
  const LV=[1,2,3,4];
  const side=(name)=>{ // returns {a,b,toS,holesRect[],balc[]}
    const on={front:w=>w[3]>26.4,back:w=>w[1]<.1,north:w=>w[2]>27.4,south:w=>w[0]<.1}[name],ax=name=='front'||name=='back'?'x':'z';
    const toS={front:v=>v,back:v=>W-v,north:v=>D-v,south:v=>v}[name];
    const P3={front:(s,y,d)=>[s,y,D-d],back:(s,y,d)=>[W-s,y,d],north:(s,y,d)=>[W-d,y,D-s],south:(s,y,d)=>[d,y,s]}[name];
    const rc=[];for(const n of['typ','roof'])PLAN[n].wins.forEach((w,i)=>{if(!on(w)||isSlide(n,i))return;let[p,r]=winRect(w,ax).map(toS);if(p>r)[p,r]=[r,p];for(const l of n=='typ'?LV:[5])rc.push([p,Y(l)+SILL,r,Y(l)+HEAD])});
    const bal=(BALC[name]||[]).flatMap(([a,c,,sd])=>LV.map(l=>{let p=toS(a),r=toS(c);if(p>r)[p,r]=[r,p];const R=.55,left=(p+r)/2<(name=='front'?13.76:D-13.26);const cc=left?[1,0,0,1]:[0,1,1,0];return{r:[p,Y(l)+.08,r,Y(l)+2.85],R,c:cc,path:roundRect(p,Y(l)+.08,r,Y(l)+2.85,cc.map(v=>v*R),10)}}));
    return{rc,bal,P3,toS}};
  const mkPanel=(name,a,c,parts,s0,s1)=>{const S=side(name);for(const[p0,p1,y0,y1,extra]of parts)b.face(a,c,p0,p1,y0,y1,S.rc,'facade',[...S.bal,...(extra||[])]);for(const r of S.rc)reveal(b,[[r[0],r[1]],[r[2],r[1]],[r[2],r[3]],[r[0],r[3]]],S.P3,.14,'facade');for(const r of S.bal)reveal(b,r.path,S.P3,.2,'taupe');
    // horizontal grooves, broken where balconies open
    const gr=(y,cut)=>{let segs=[[s0,s1]];if(cut)for(const x of S.bal){const u0=x.r[0],u1=x.r[2];segs=segs.flatMap(([p,r])=>u1<p||u0>r?[[p,r]]:[[p,u0],[u1,r]]).filter(z=>z[1]-z[0]>.3)}
      for(const[p,r]of segs){const A=S.P3(p,y,-.003),C=S.P3(r,y,-.003),L=r-p,ry=Math.atan2(-(C[2]-A[2]),C[0]-A[0]);b.prop(rbox(L,.016,.002,.0005,1.2),'groove',new T.Matrix4().makeRotationY(ry).setPosition((A[0]+C[0])/2,y,(A[2]+C[2])/2))}};
    for(const l of LV){gr(Y(l)+.08,1);gr(Y(l)+2.85,1)}gr(Y(5)+.08,name=='front'?0:0);if(name!='front'){gr(Y(5)+2.85);gr(Y(6))}return S};
  // --- outer skin
  const nx0=9.71,nx1=17.81,nb=18.1,rr=.4;const cv=(cx,cy,r,a0,a1)=>arc(cx,cy,r,a0,a1,8);
  mkPanel('front',[0,D],[W,D],[[1,W-1,SOF,PAR,[{r:[nx0,nb,nx1,PAR],R:rr,c:[1,1,0,0]}]]],1,W-1);b.face([0,D],[W,D],13.65,13.87,nb,PAR+.2,[],'facade');
  const stepN=D-SET;const fil=(a,c,s,d)=>b.panel(a,c,[[[s,PAR],[s,PAR+.6],...arc(s-d*.6,PAR+.6,.6,d>0?0:2*q,d>0?-q:3*q,8).slice(1),]],'facade');
  mkPanel('north',[W,D],[W,0],[[1,D-1,SOF,PAR],[stepN,D-1,PAR,TOP]],1,D-1);fil([W,D],[W,0],stepN,1);
  mkPanel('back',[W,0],[0,0],[[1,W,SOF,TOP]],1,W);
  mkPanel('south',[0,0],[0,D],[[0,D-1,SOF,PAR],[0,SET,PAR,TOP]],0,D-1);fil([0,0],[0,D],SET,-1);
  const corner=(pts,top)=>{b.strip(pts,SOF,top,'facade');const o=pts.map(p=>p);for(const l of[1,2,3,4,5,...(top>20?[6]:[])])for(const dy of l==6?[0]:l==5&&top<20?[.08]:[.08,2.85])for(let i=0;i+1<o.length;i++){const a=o[i],c=o[i+1],L=Math.hypot(c[0]-a[0],c[1]-a[1]),ry=Math.atan2(-(c[1]-a[1]),c[0]-a[0]);b.prop(rbox(L+.004,.016,.004,.0005,1),'groove',new T.Matrix4().makeRotationY(ry).setPosition((a[0]+c[0])/2,Y(l)+dy,(a[1]+c[1])/2))}};
  corner(arc(W-1,D-1,1,q,0),PAR);corner(arc(W-1,1,1,0,-q),TOP);corner(arc(1,D-1,1,2*q,q),PAR);
  // soffit
  b.flat([[[0,0],[W-1,0],...arc(W-1,1,1,-q,0,8),...arc(W-1,D-1,1,0,q,8),...arc(1,D-1,1,q,2*q,8)],[[9.71,10.32],[9.71,22.9],[17.81,22.9],[17.81,10.32]]],SOF,false,'soffit');
  // --- terrace (roof plan rooms 8, 25)
  for(const r of PLAN.roof.rooms.filter(r=>r.type=='terrace')){const lp=r.loops[0];b.flat([lp.map(e=>e.a)],Y(5)+.01,true,'terr');
    for(const e of lp){const mx=(e.a[0]+e.b[0])/2,mz=(e.a[1]+e.b[1])/2,hor=Math.abs(e.a[1]-e.b[1])<.05;let h;if(hor&&mz<24.1||!hor&&mz<24&&mx>9&&mx<18.2&&Math.abs(mx-13.76)>.3)h=TOP;else if(Math.abs(mx-13.76)<.3&&!hor)h=PAR+.2;else if(hor&&mz>26&&mx>9.65&&mx<17.85)continue;else h=PAR;
      const ho=e.o.filter(o=>o[0]=='w').map(o=>[o[2],o[3],Y(5),Y(5)+HEAD]);b.strip([e.a,e.b],Y(5),h,'facade',ho);
      for(const o of ho){const L=Math.hypot(e.b[0]-e.a[0],e.b[1]-e.a[1]);reveal(b,[[o[0],o[2]],[o[1],o[2]],[o[1],o[3]],[o[0],o[3]]],(s,y,d)=>{const ux=(e.b[0]-e.a[0])/L,uz=(e.b[1]-e.a[1])/L;return[e.a[0]+ux*s+uz*d,y,e.a[1]+uz*s-ux*d]},.14,'facade')}}}
  for(const m of[0,1]){const X=x=>m?W-x:x;const cap=[[0,SET],[.2,SET],...arc(1,D-1,.8,2*q,q,8),[nx0,D-.2],[nx0,D],...arc(1,D-1,1,q,2*q,8)].map(p=>[X(p[0]),p[1]]);b.flat([cap],PAR,true,'facade');
    const k=m?[[X(nx0),D],[X(nx0),D-.2]]:[[nx0,D-.2],[nx0,D]];b.strip(k.slice().reverse(),nb,PAR,'facade')}
  b.rect(13.65,23.9,13.87,D,PAR+.2,true,'facade');
  for(const[x0,x1]of[[nx0,13.65],[13.87,nx1]]){const p=new Pen(b,(x0+x1)/2,0,D-.1);p.box('bronze',x1-x0,.04,.05,0,nb+1.05,0,.004,.5);p.box('bronze',x1-x0,.05,.05,0,nb-.02,0,.004,.5);glass.push({x:(x0+x1)/2,z:D-.1,ry:0,len:x1-x0-.02,y0:nb,y1:nb+1.06,rail:1})}
  // wall lamps on the setback
  for(const x of[1.0,4.4,8.9])for(const m of[0,1]){const p=new Pen(b,m?W-x:x,Y(5)+1.75,23.27);p.box('black',.15,.15,.05,0,-.075,.025,.006);p.box('wlight',.11,.11,.012,0,-.055,.055,.003)}
  // --- main roof
  const O=[[0,0],[W-1,0],...arc(W-1,1,1,-q,0,8),[W,SET],[18.01,SET],[18.01,PRO],[9.51,PRO],[9.51,SET],[0,SET]];const I=[[.2,.2],[W-1,.2],...arc(W-1,1,.8,-q,0,8),[W-.2,SET-.2],[17.81,SET-.2],[17.81,PRO-.2],[9.71,PRO-.2],[9.71,SET-.2],[.2,SET-.2]];
  b.flat([O,I],TOP,true,'facade');b.strip([...I,I[0]],Y(6),TOP,'facade');const TH=[9.5,9.9,18.02,15.34];b.flat([I,[[TH[0],TH[1]],[TH[2],TH[1]],[TH[2],TH[3]],[TH[0],TH[3]]]],Y(6),true,'roof');
  const so=(x0,z0,x1,z1,y0,y1,holes=[])=>{b.strip([[x0,z1],[x1,z1]],y0,y1,'facade',holes);b.strip([[x1,z1],[x1,z0]],y0,y1,'facade');b.strip([[x1,z0],[x0,z0]],y0,y1,'facade');b.strip([[x0,z0],[x0,z1]],y0,y1,'facade')};
  const ty=Y(7);so(...TH,Y(6),ty,[[13.245-9.5,14.295-9.5,Y(6),Y(6)+3.05]]);
  const tr=(o,r)=>roundRect(TH[0]-o,TH[1]-o,TH[2]+o,TH[3]+o,r,6);const t0=tr(.75,.5),t1=tr(.55,.32);b.flat([t0],ty,false,'facade');b.strip([...t0,t0[0]].reverse(),ty,ty+1.0,'facade');b.flat([t0,t1],ty+1,true,'facade');b.strip([...t1,t1[0]],ty+.12,ty+1,'facade');b.flat([t1],ty+.12,true,'roof');
  const R=rng(5);for(let i=0;i<7;i++)for(const z of[10.3,12.2,13.1,14.9])if(!(i==3&&z>11&&z<14))tank(b,9.9+i*1.28,ty+.12,z);
  for(let i=0;i<14;i++){const x=R()<.5?1.5+R()*7:19+R()*7,z=1.5+R()*20;new Pen(b,x,Y(6),z).put(cyl(.035,.035,.9,8),'steel',0,.45,0).put(cyl(.05,.05,.06,8),'dark',0,.9,0)}
  for(let i=0;i<8;i++)condenser(b,(i<4?2.2+i*1.5:20+(i-4)*1.5),Y(6),1.3,0);
  // --- balconies, levels 1-4
  for(const l of LV)for(const r of PLAN.typ.rooms.filter(r=>r.type=='balcony')){const lp=r.loops[0],nor=r.b[0]>26;b.flat([lp.map(e=>e.a)],Y(l)+.01,true,'terr');b.flat([lp.map(e=>e.a)],Y(l)+2.95,false,'taupe');
    for(const e of lp){const mx=(e.a[0]+e.b[0])/2,mz=(e.a[1]+e.b[1])/2;if(nor?mx>27.35&&Math.abs(e.a[0]-e.b[0])<.05:mz>26.35&&Math.abs(e.a[1]-e.b[1])<.05)continue;const ho=e.o.filter(o=>o[0]=='w').map(o=>[o[2],o[3],Y(l),Y(l)+HEAD]);b.strip([e.a,e.b],Y(l),Y(l)+2.95,'taupe',ho)}
    cube(b,(r.b[0]+r.b[2])/2,Y(l)+2.95,(r.b[1]+r.b[3])/2,0);
    const len=(nor?r.b[3]-r.b[1]:r.b[2]-r.b[0])+.0,p=nor?new Pen(b,W,Y(l),(r.b[1]+r.b[3])/2,q):new Pen(b,(r.b[0]+r.b[2])/2,Y(l),D);
    p.box('taupe',len,.36,.13,0,.0,-.27,.004,.3);const n=Math.round(len/.11);for(let i=1;i<n;i++)p.put(rbox(.016,.66,.016,.0005,.5),'trough',-len/2+len*i/n,.42,-.1);p.box('trough',len,.03,.04,0,.1,-.1,.003,.5);
    // planter: grey metal trough with soil, creeper hanging over the facade
    for(const z of[-.335,-.015])p.box('trough',len,.28,.018,0,.74,z,.003,.35);p.box('trough',len,.02,.32,0,.74,-.175,.002,.35);p.box('soil',len-.01,.02,.3,0,.945,-.175,.001,.16);
    const L=(x,y,z,s,rx)=>p.put(leaf(.095,.105),R()<.35?'leaf':'leaf2',x,y,z,rx??(-.9+R()*.9),R()*6.28,R()*.6-.3,s);
    for(let i=0;i<Math.round(len*19);i++)L(-len/2+.05+R()*(len-.1),.97+R()*R()*.24,-.3+R()*.3,.7+R()*.7);
    for(let i=0;i<Math.round(len*1.7);i++){const x=-len/2+.15+R()*(len-.3),sc=.75+R()*.4;p.put(new T.LatheGeometry([[.004,0],[.006,.02],[.012,.035],[.026,.048],[.043,.053]].map(v=>new T.Vector2(...v)),10),'petal',x,1.06+R()*.13,-.26+R()*.3,(R()-.3)*1.5,R()*6,(R()-.5)*1.2,sc*1.15)}
    const k=3+(R()*5|0);for(let i=0;i<k;i++){const x=-len/2+.25+R()*(len-.5),H=.25+R()*R()*.95,pts=[[x,.97,-.16],[x+.03,1.04,-.04],[x+.05*R(),.96,.05]];for(let j=1;j<=4;j++)pts.push([x+(R()-.5)*.09,.96-H*j/4,.04+R()*.025]);p.put(tube(pts,.004,4,14),'leaf',0,0,0);for(let j=0;j<H*17;j++)L(x+(R()-.5)*.13,.96-H*R(),.05+R()*.04,.5+R()*.6,1.2+R()*.9)}}
  // --- window frames and dark glass seen from outside, one bucket per level so it can be hidden when you are on that level
  const fr=(n,l)=>PLAN[n].wins.forEach((w,i)=>{const hor=w[2]-w[0]>w[3]-w[1],len=hor?w[2]-w[0]:w[3]-w[1],cx=(w[0]+w[2])/2,cz=(w[1]+w[3])/2;let f;if(hor)f=cz<1?'N':'S';else f=cx<1?'W':'E';const sl=isSlide(n,i);const ry={S:0,N:2*q,E:q,W:-q}[f],o=-.04;const p=new Pen(b,cx+(f=='E'?o:f=='W'?-o:0),Y(l),cz+(f=='S'?o:f=='N'?-o:0),ry);const y0=sl?0:SILL,h=HEAD-y0;b.room=2000+l;
    for(const s of[-1,1])p.box('bronze',.05,h,.06,s*(len/2-.025),y0,0,.003,.9);p.box('bronze',len,.05,.06,0,HEAD-.05,0,.003,.9);p.box('bronze',len,.05,.06,0,y0,0,.003,.9);if(len>.8)p.box('bronze',.055,h,.06,0,y0,0,.003,.9);p.put(new T.PlaneGeometry(len,h),'xglass',0,y0+h/2,-.005);if(sl){p.box('taupe',len+.2,.1,.215,0,HEAD,.0475,.001,.3);for(const s of[-1,1])p.box('taupe',.1,HEAD,.215,s*(len/2+.05),0,.0475,.001,.3);p.box('terr',len,.012,.215,0,0,.0475,.001,.3)}b.room=-1});
  for(const l of LV)fr('typ',l);fr('roof',5);
  // security lights under the first groove + AWTAR sign
  for(const x of[3.1,5.3,8.85,18.3,21.65,24]){const p=new Pen(b,x,3.46,D);p.put(cyl(.04,.04,.014,14),'black',0,0,.007,q);p.put(cyl(.011,.011,.2,8),'black',0,.02,.1,q-.25);p.put(cyl(.04,.045,.13,16),'black',0,.0,.21,.5);p.put(cyl(.036,.036,.004,16),'plate',0,-.058,.178,.5)}
  {const p=new Pen(b,W-.1,3.5,D-.28,.35);p.box('black',.86,.24,.05,.2,0,.0,.02,.3);signPart(b,'num',new Pen(b,W-.1+.0,3.58,D-.25,.35),'plate',.95,.004)}return{glass}}
function tank(b,x,y,z){const p=new Pen(b,x,y,z);p.put(lathe([[0,0],[.5,0],[.56,.06],[.56,.16],[.54,.19],[.57,.23],[.57,.42],[.54,.46],[.57,.5],[.55,.68],[.42,.86],[.2,.95],[.17,1.0],[.17,1.05],[0,1.06]],20),'tank');p.put(cyl(.018,.018,1.1,6),'steel',.45,.55,.45)}
function condenser(b,x,y,z,ry){const p=new Pen(b,x,y,z,ry);p.box('plate',.82,.62,.3,0,.08,0,.02,.3);p.put(new T.TorusGeometry(.23,.012,6,28),'steel',-.1,.39,.155);p.put(cyl(.22,.22,.004,24),'dark',-.1,.39,.151,q);for(const s of[-1,1])p.box('black',.05,.08,.3,s*.3,0,0,.004)}
export const MASS=[[9.4,9.9],[18.12,9.9],[18.12,19.5],[23.9,19.5],[23.9,25.6],...arc(16.52,24.5,1.1,q,2*q,12),[15.42,23.1],[12.1,23.1],...arc(11,24.5,1.1,0,q,12),[9.4,25.6]];
const offs=(P,d)=>P.map((p,i)=>{const n=(a,c)=>{const l=Math.hypot(c[0]-a[0],c[1]-a[1]);return[-(c[1]-a[1])/l,(c[0]-a[0])/l]};const u=i?n(P[i-1],p):null,v=i+1<P.length?n(p,P[i+1]):null;const a=u||v,c=v||u,k=d/(1+a[0]*c[0]+a[1]*c[1]);return[p[0]+(a[0]+c[0])*k,p[1]+(a[1]+c[1])*k]});
// curved haunch under the soffit: dir = way it reaches out from the wall or column face
function haunch(b,x,z,ry,w=.34,r=.86,drop=.16){const A=[];for(let i=0;i<=12;i++){const t=i/12*q;A.push([r-Math.sin(t)*r,SOF-drop-r+Math.cos(t)*r])}const c=Math.cos(ry),n=-Math.sin(ry),at=(s,o)=>[x+c*s-n*o,z+n*s+c*o];const L=[[0,SOF],[0,SOF-drop-r],...A.slice(0,-1).reverse(),[r,SOF]];
  b.panel(at(0,w/2),at(1,w/2),[L],'facade');b.panel(at(1,-w/2),at(0,-w/2),[L.map(p=>[1-p[0],p[1]])],'facade');const pos=[],nor=[],uv=[],idx=[];[...A,].forEach((p,i)=>{const t=i/12*q,N=[-Math.sin(t)*-1,-Math.cos(t)];for(let k=0;k<=3;k++){const e=at(p[0],-w/2+w*k/3);pos.push(e[0],p[1],e[1]);nor.push(Math.sin(t)*c,-Math.cos(t),Math.sin(t)*n);uv.push(k/3*w,i*.1)}});for(let i=0;i<12;i++)for(let k=0;k<3;k++){const f=i*4+k;idx.push(f,f+1,f+4,f+1,f+5,f+4)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);b.prop(g,'facade',new T.Matrix4());b.strip([at(r,w/2),at(r,-w/2)],SOF-drop,SOF,'facade')}
export function cube(b,x,y,z,I){const p=new Pen(b,x,y,z);p.box('black',.11,.13,.11,0,-.13,0,.004);p.box('spot',.07,.003,.07,0,-.133,0,.0005);if(I)b.light(x,y-.16,z,I,[1,.9,.74])}
const SG={};function signPart(b,key,p,mat,k,d=.022){for(const poly of SIGNS[key]){const s=new T.Shape(poly[0].map(a=>new T.Vector2(a[0]*k,a[1]*k)));for(const h of poly.slice(1))s.holes.push(new T.Path(h.map(a=>new T.Vector2(a[0]*k,a[1]*k))));p.put(new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:false}),mat,0,0,.012)}}
function cabinet(b,x0,x1,z){const w=x1-x0,p=new Pen(b,(x0+x1)/2,0,z);p.box('basalt',w,.12,.62,0,0,0,.004,.4);p.box('cabC',w-.04,1.3,.56,0,.12,0,.01,.4);p.put(rbox(w+.1,.05,.72,.012,.4),'cabC',0,1.47,.02,.1);for(const s of[-1,1]){const c=s*w/4;p.box('dark',.006,1.2,.004,c+w/4-.02,.17,.281,.001);p.box('cabC',w/2-.08,1.18,.012,c,.18,.283,.003,.4);for(let i=0;i<6;i++)p.put(rbox(w/2-.3,.035,.03,.003,.4),'cabC',c,.45+i*.12,.296,.5);p.box('dark',w/2-.3,.7,.002,c,.4,.29,.0005,.4);p.box('black',.03,.11,.02,c+w/4-.11,1.12,.298,.004)}}
function areca(b,x,z,h,R){const p=new Pen(b,x,0,z,R()*6);p.box('basalt',.46,.4,.46,0,.02,0,.006);p.box('oak',.5,.05,.5,0,.42,0,.006);p.box('soil',.42,.01,.42,0,.465,0,.001);for(let i=0;i<13;i++){const a=i*2.4+R()*.5,out=.12+R()*.38,H=h*(.62+R()*.38);const c=new T.CatmullRomCurve3([[0,0,0],[Math.cos(a)*out*.3,H*.55,Math.sin(a)*out*.3],[Math.cos(a)*out*.9,H*.95,Math.sin(a)*out*.9],[Math.cos(a)*out*1.7,H*.86,Math.sin(a)*out*1.7]].map(v=>new T.Vector3(...v)));p.put(new T.TubeGeometry(c,10,.007,5),'leaf2',0,.45,0);for(let k=0;k<15;k++){const t=.38+k/15*.62,v=c.getPoint(t);for(const s of[-1,1])p.put(leaf(.03,.3*(1.15-Math.abs(t-.7)*1.2)),k%3?'leaf2':'leaf',v.x,.45+v.y,v.z,.9,-a+Math.PI/2+s*1.0,0)}}}
export function ground(b){b.room=-1;const M=[...MASS,MASS[0]];// outline runs CCW in (x,z); reversed so faces look outward
  const P=M.slice().reverse();const len=k=>Math.hypot(P[k+1][0]-P[k][0],P[k+1][1]-P[k][1]);for(let i=0;i+1<P.length;){
    let j=i+1;if(len(i)<.25)while(j+1<P.length&&len(j)<.25)j++;const seg=P.slice(i,j+1);const entry=Math.abs(seg[0][1]-23.1)<.01&&Math.abs(seg.at(-1)[1]-23.1)<.01;
    b.strip(seg,0,SOF,'facade',entry?[[0,3.32,0,2.98]]:[]);i=j}
  // basalt base: round the masses, open at the entrance
  {const k=MASS.findIndex(p=>p[0]==15.42),o=[...MASS.slice(k+1),...MASS.slice(0,k+1)].reverse();const f=offs(o,.035);b.strip(f,0,.75,'basalt');b.flat([[...f,...o.slice().reverse()]],.75,true,'basalt')}
  const inM=(x,z)=>{let c=false;for(let i=0,j=MASS.length-1;i<MASS.length;j=i++)if(MASS[i][1]>z!=MASS[j][1]>z&&x<(MASS[j][0]-MASS[i][0])*(z-MASS[i][1])/(MASS[j][1]-MASS[i][1])+MASS[i][0])c=!c;return c};
  const col=[];const cols=[...PLAN.cols,...[.15,4.1,26.95].map(x=>[x,26.0,x+.42,26.42]),[13.55,25.5,13.97,25.95]];
  for(const c of cols){const[x0,z0,x1,z1]=c,cx=(x0+x1)/2,cz=(z0+z1)/2,cen=Math.abs(cx-13.76)<.01&&z0>25;if(!cen&&(inM(cx,cz)||inM(x0-.1,cz)||inM(x1+.1,cz)))continue;const e=.04;b.lbox(x0-e,.7,z0-e,x1+e,SOF,z1+e,'facade',{noTop:1});b.lbox(x0-.075,0,z0-.075,x1+.075,.75,z1+.075,'basalt');col.push([x0-.08,z0-.08,x1+.08,z1+.08])}
  haunch(b,9.58,25.6,-q);haunch(b,17.7,25.6,-q);haunch(b,23.72,25.6,-q);haunch(b,13.76,25.98,-q,.42,.46);haunch(b,4.55,26.2,0,.4,.7);haunch(b,.6,26.2,0,.4,.7);haunch(b,26.9,26.2,2*q,.4,.7);
  // beams of the open parking level
  for(const x of[.36,4.31])b.lbox(x-.18,SOF-.16,.3,x+.18,SOF,26.3,'soffit',{noTop:1,bottom:true});b.lbox(26.98,SOF-.16,.3,27.34,SOF,26.3,'soffit',{noTop:1,bottom:true});
  cabinet(b,.95,3.6,25.9);col.push([.9,25.5,3.7,26.25]);cabinet(b,24.35,26.6,25.9);col.push([24.3,25.5,26.7,26.25]);
  // signs, entrance step and plants
  signPart(b,'ayar',new Pen(b,10.32,1.48,25.6),'sign',.72);{const p=new Pen(b,18.35,.95,25.6);signPart(b,'bars',p,'brass',.85);signPart(b,'awtar',p,'black',.85);signPart(b,'intl',p,'black',.85,.014)}
  new Pen(b,16.05,1.25,25.49,-.42).box('black',.09,.24,.03,0,0,.02,.006).box('screen',.06,.05,.004,0,.16,.036,.001);
  b.rect(12.1,23.0,15.42,25.3,.003,true,'terr');new Pen(b,13.76,0,25.45).box('granite',3.9,.016,.32,0,-.003,0,.002,.3);{const R=rng(3);areca(b,12.52,23.75,1.5,R);areca(b,13.08,23.72,1.35,R);col.push([12.27,23.47,13.33,24])}
  for(const z of[7.6,12.4,17.2,21.6])for(const x of[2.4,6.9,21,25.5])if(!inM(x,z))cube(b,x,SOF,z,9);for(const x of[12.85,14.7])for(const z of[23.7,24.9])cube(b,x,SOF,z,9);for(const x of[6.9,11,16,19.5,22.5])cube(b,x,SOF,26.1,5);
  // site: cream tiles, grey edge, cobbled strip, asphalt
  b.flat([[[-1.5,-1.5],[28.5,-1.5],[28.5,28.25],[-1.5,28.25]]],-.012,true,'ctile');b.flat([[[-34,28.25],[28.25,28.25],[28.25,-4],[28.5,-4],[28.5,28.5],[-34,28.5]]],-.008,true,'basalt');
  const kerb=[[-34,29.9],...arc(25.9,25.9,4,q,0,8),[29.9,-4]];b.flat([[[-34,28.5],[-34,29.9],...kerb.slice(1),[28.5,-4],[28.5,28.5]]],-.011,true,'cobble');
  b.flat([[[-34,29.9],...kerb.slice(1),[62,-4],[62,62],[-34,62]]],-.13,true,'asphalt');b.strip(kerb,-.13,-.01,'concrete');
  for(const[x,z]of[[5.2,27.3],[6.9,27.35],[9.3,27.0],[10.5,26.95],[13.3,27.3],[14.6,27.3],[17.6,27.2],[19.2,27.2],[21.6,27.3],[24.2,27.3],[25.6,27.25]])new Pen(b,x,0,z).box('dark',.47,.004,.47,0,-.0135,0,.0005,1).box('cover',.44,.006,.44,0,-.012,0,.001,1).box('dark',.06,.002,.02,.13,-.0065,0,.0003).box('dark',.06,.002,.02,-.13,-.0065,0,.0003);
  return{col,inM}}
function car(b,x,z,ry,mat,y=0,s=1){const p=new Pen(b,x,y,z,ry);const sh=new T.Shape();[[-2.2,.3],[-2.28,.62],[-2.15,.86],[-1.55,.95],[.95,.98],[1.95,.84],[2.25,.66],[2.28,.34]].forEach((q,i)=>i?sh.lineTo(...q):sh.moveTo(...q));const body=new T.ExtrudeGeometry(sh,{depth:1.58*s,bevelSize:.07,bevelThickness:.1,bevelSegments:3,steps:3});p.put(body,mat,0,0,-.79*s);
  const c=new T.Shape();[[-1.75,.93],[-1.15,1.4],[.15,1.44],[1.05,.97]].forEach((q,i)=>i?c.lineTo(...q):c.moveTo(...q));p.put(new T.ExtrudeGeometry(c,{depth:1.34*s,bevelSize:.05,bevelThickness:.1,bevelSegments:3}),'screen',0,0,-.67*s);p.box(mat,1.25,.03,1.3*s,-.5,1.455,0,.012,.4);for(const X of[-1.18,-.42,.45])p.box(mat,.06,.5,1.47*s,X,.95,0,.01,.5);
  for(const X of[-1.42,1.42])for(const Z of[-1,1]){p.put(cyl(.33,.33,.22,24),'dark',X,.33,Z*.74*s,q);p.put(cyl(.2,.2,.23,10),'cC',X,.33,Z*.745*s,q)}
  for(const Z of[-1,1]){p.box('plate',.05,.12,.36,2.3,.6,Z*.58*s,.02);p.box('red',.05,.12,.34,-2.32,.66,Z*.6*s,.02);p.box(mat,.16,.1,.14,.72,.95,Z*.95*s,.03)}p.box('dark',.04,.12,.9,2.31,.38,0,.01);p.box('plate',.02,.11,.5,-2.34,.45,0,.003)}
function tree(b,x,z,h,R){const p=new Pen(b,x,0,z,R()*6);p.put(tube([[0,0,0],[.06,h*.2,.05],[-.04,h*.45,0],[.05,h*.7,.06]],.13,8,10),'bark');for(let i=0;i<5;i++){const a=i*1.26+R();p.put(tube([[0,h*.38,0],[Math.cos(a)*.5,h*.55,Math.sin(a)*.5],[Math.cos(a)*1.2,h*.75,Math.sin(a)*1.2]],.05,6,6),'bark')}
  for(let i=0;i<900;i++){const c=i%9,a=c*2.4,cr=c?h*.2:0,cy=h*(.72+.13*Math.sin(c*1.9)),u=R()*6.28,v=Math.acos(2*R()-1),r=h*.2*(.6+.4*Math.cbrt(R()));p.put(leaf(.32,.5),R()<.6?'leaf':'leaf2',Math.cos(a)*cr+Math.sin(v)*Math.cos(u)*r,cy+Math.cos(v)*r*.75,Math.sin(a)*cr+Math.sin(v)*Math.sin(u)*r,R()*3-1.5,R()*6,R()*3,.8+R()*.5)}}
function palm(b,x,z,h,R){const p=new Pen(b,x,0,z,R()*6);p.put(lathe([[.26,0],[.2,.4],[.17,h*.5],[.18,h*.9],[.24,h],[0,h+.1]],12),'bark');for(let i=0;i<26;i++){const a=i*2.4,up=.9-(i/26)*1.5,L=2.3;const m=[];for(let t=0;t<14;t++){const f=t/13,e=up-f*1.5;const r=L*f*Math.cos(up*.6),yy=h+L*(f*Math.sin(up)-f*f*.7);for(const s of[-1,1])p.put(leaf(.07,.55*(1-f*.45)),i%3?'leaf2':'leaf',Math.cos(a)*r,yy,Math.sin(a)*r,1.1,-a+s*.75+(s<0?Math.PI:0),0)}}}
function lamp(b,x,z,ry){const p=new Pen(b,x,0,z,ry);p.put(cyl(.06,.09,7.5,10),'steel',0,3.75,0);p.put(tube([[0,7.4,0],[0,7.9,.3],[0,8,1.2]],.04,8,10),'steel');p.box('cC',.3,.09,.7,0,7.95,1.4,.03)}
export function city(b){const R=rng(77);b.room=-1;const wallM=['nA','nB','nC','nD','nE'];
  const bld=(x0,z0,x1,z1,h,m,det)=>{if(x1>-31&&x0<45&&z1>-4&&z0<45)(b.blds??=[]).push([x0-.15,z0-.15,x1+.15,z1+.15]);const w=x1-x0,d=z1-z0,g=rbox(w,h,d,.001,det?2.4:4.5).clone(),u=g.attributes.uv,P=g.attributes.position,N=g.attributes.normal,of=Math.floor(R()*6)*4;for(let i=0;i<u.count;i++)u.setXY(i,N.getY(i)?0.01:(Math.abs(N.getX(i))>.5?P.getZ(i):P.getX(i))+of,P.getY(i)+h/2);b.prop(g,m,new T.Matrix4().makeTranslation((x0+x1)/2,h/2-.1,(z0+z1)/2));
    const p=new Pen(b,(x0+x1)/2,h-.1,(z0+z1)/2);p.box('concrete',w-.6,.03,d-.6,0,0,0,.001,4);for(const s of[-1,1]){p.box('concrete',w,.9,.25,0,0,s*(d/2-.12),.001,5);p.box('concrete',.25,.9,d,s*(w/2-.12),0,0,.001,5)}
    const sx=(R()-.5)*w*.4,sz=(R()-.5)*d*.4;p.box('sand',4.5,2.7,4,sx,0,sz,.001,2.5);const n=det?6:3;for(let i=0;i<n;i++)p.put(lathe([[0,0],[.6,0],[.62,.5],[.55,.9],[.2,1.15],[0,1.16]],det?16:8),'tank',sx-1.4+i%3*1.4,2.7,sz+(i>2?1:-.6));
    if(det){for(let i=0;i<3;i++)condenserAt(p,(R()-.5)*w*.7,0,(R()-.5)*d*.7);for(let i=0;i<3;i++)p.put(sph(.55,10,6),'cC',(R()-.5)*w*.7,.7,(R()-.5)*d*.7,.6,R()*6,0,1,.25,1)}};
  const condenserAt=(p,x,y,z)=>{p.box('plate',.82,.62,.3,x,y+.05,z,.01,.5)};
  const PX=69,PZ=73;for(let i=-4;i<=4;i++)for(let j=-4;j<=4;j++){const ox=-31+i*PX,oz=-29+j*PZ;for(const a of[0,1])for(const c of[0,1]){const x0=ox+a*30+.9,z0=oz+c*29.5+.6,x1=x0+(a?28.2:28.4),z1=z0+27.6;if(x1>-2.5&&x0<29&&z1>-2&&z0<30&&i==0&&j==0&&a==1&&c==1)continue;const dist=Math.hypot((x0+x1)/2-14,(z0+z1)/2-14);if(dist>300)continue;
    const det=dist<75;const split=R()<.35;const h=()=>[10.6,14.1,14.1,17.6,17.6,21.1][R()*6|0]-(dist<45&&0);const m=()=>wallM[R()*5|0];if(i==1&&j==0&&a==0&&c==1){bld(x0+2,z0+13,x1-6,z1,7.1,'nB',1);bld(x0+1,z0,x1,z0+11.5,17.6,'nG',1);continue}if(i==0&&j==0&&a==0&&c==1){bld(x0,z0,x1,z1,17.6,'nB',1);continue}if(i==0&&j==1&&c==0&&a==1){bld(x0+1,z0+1,x1,z1-4,10.6,'nC',1);continue}
    if(split){bld(x0,z0,x0+13.4,z1,h(),m(),det);bld(x0+15,z0,x1,z1,h(),m(),det)}else bld(x0+R()*1.5,z0+R()*1.5,x1,z1-R()*3,h(),m(),det)}}
  const g=new T.PlaneGeometry(760,760,76,76).rotateX(-q);b.prop(g,'asphalt',new T.Matrix4().makeTranslation(14,-.16,14));
  const far=new T.CylinderGeometry(900,900,1,8);
  const cs=['cA','cB','cC','cA','cD','cC'];let c=0;const K=(x,z,r,y=-.13)=>car(b,x,z,r,cs[c++%6],y);
  K(-8,31.2,0);K(-15,31.2,Math.PI);K(5,42.2,0);K(13,42.3,0);K(24,42.2,Math.PI);K(-20,42.2,0);K(31.3,18,q);K(31.3,10,q);K(31.3,2.5,-q);K(38.5,14,q);K(38.5,22,q);K(38.5,5,-q);K(33.5,-22,q);K(47,31.3,0);
  K(6.6,21,q,0);K(3,12,q,0);K(7.4,12,-q,0);K(21.9,7,q,0);K(24.2,7,-q,0);K(20.4,15,q,0);
  for(const[x,z]of[[-6,29.1],[29.2,-3],[40.5,26]])tree(b,x,z,6,R);for(const[x,z]of[[29.25,12],[40.6,12],[40.6,33],[-14,44.6],[9,44.6]])palm(b,x,z,7.5,R);
  for(const[x,z,r]of[[29.3,21,q],[29.3,-2,q],[-4,29.3,0],[18,44.4,Math.PI],[-22,44.4,Math.PI]])lamp(b,x,z,r)}
export function lobbyDecor(b){const k=new Kit(b);b.room=1;
  // smoked mirror along the north wall
  {const z0=16.3,z1=22.5,p=new Pen(b,17.79,0,(z0+z1)/2,-q);p.put(new T.PlaneGeometry(z1-z0,2.97),'smir',0,1.555,0);p.box('bronze',z1-z0,.05,.02,0,.02,.0,.002,.4);for(let i=0;i<=5;i++)p.box('black',.006,2.97,.006,-(z1-z0)/2+i*(z1-z0)/5,.07,.001,.0005,.5)}
  // two magnetic tracks with light bars and small spot heads
  for(const x of[12.75,14.75]){const p=new Pen(b,x,3.05+.26,19.05,q);p.box('black',3.7,.026,.04,0,-.026,0,.002,.4);for(const t of[-1.15,-.35,.45,1.25]){p.box('lum',.42,.006,.022,t,-.031,0,.0005,.3);p.put(cyl(.012,.012,.05,8),'black',t+.36,-.05,0);p.put(cyl(.032,.032,.13,16),'black',t+.36,-.1,.0,1.1,0,.4)}}
  for(const x of[11.72,15.8])new Pen(b,x,0,15.33).box('black',.09,.3,.014,0,1.05,.0,.004).box('lum',.02,.02,.004,0,1.2,.008,.001);return k}
