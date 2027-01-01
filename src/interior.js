import * as T from 'three';
import {Builder,CH,DH,SILL,HEAD,PITCH,Pen,rbox,cyl,roundRect} from './core.js';
import {Kit} from './furn.js';
import PLAN from './plan.json';
export {PLAN};
// the villas' guest washrooms are part of the hall on the sheet and carry no lights there
for(const[id,m]of[[0,0],[4,1]]){const r=PLAN.roof.rooms.find(r=>r.id==id);for(const x of[2.45,3.1,3.75])r.lights.push([m?27.52-x:x,15.95,0])}
// as built: the stair stands open to the entrance lobby (site photo), so the two sheet doors and the wall between them go
{const g=PLAN.gnd;g.doors=[];for(const r of g.rooms)for(const l of r.loops)for(const e of l){e.o=e.o.filter(o=>o[0]!='d');const h=Math.abs(e.a[1]-e.b[1])<.01&&Math.abs(e.a[0]-e.b[0])>3;if(h&&Math.abs(e.a[1]-15.31)<.03){const L=Math.abs(e.a[0]-e.b[0]),c=(e.a[0]+e.b[0])/2,d=(L/2)-Math.abs(c-13.76);const q=Math.abs(L-3.882)<.05;e.o.push(['x',0,q?0:L/2-1.941,q?L:L/2+1.941])}}}
const SL={typ:[12,13,22,23],roof:[9,10,14,15,16,25],gnd:[0],top:[]}; // windows that are floor-height sliding doors
export const isSlide=(n,i)=>SL[n].includes(i);
const VT={typ:[11,33,5,51,19,43],roof:[14,31]}; // second bathrooms have upright tile grain
const PRIV=['bed','master','bath','store','maid'];            // these rooms only get a door frame, public rooms a panel up to the ceiling
const SLOTW=.17,SLOTH=.22,HD=n=>n=='gnd'?2.98:HEAD;
const inR=(r,x,z)=>{let c=false;const p=r.loops[0].map(e=>e.a);for(let i=0,j=p.length-1;i<p.length;j=i++)if(p[i][1]>z!=p[j][1]>z&&x<(p[j][0]-p[i][0])*(z-p[i][1])/(p[j][1]-p[i][1])+p[i][0])c=!c;return c};
const elen=e=>Math.hypot(e.b[0]-e.a[0],e.b[1]-e.a[1]);
// edges where the ceiling stops short of the wall and hides a warm LED line
function slots(r){const E=r.loops[0];if(['living','majlis','master','bed','dining'].includes(r.type))return new Set(E.filter(e=>elen(e)>1.2&&e.o.some(o=>o[0]=='w')));
  if(r.type=='lobby')return new Set(E.filter(e=>!e.o.length&&elen(e)>5));
  if(r.type=='bath'){const w=E.find(e=>e.o.some(o=>o[0]=='w'));if(w)return new Set([w]);const c=E.filter(e=>!e.o.length&&elen(e)>1.1).sort((a,b)=>elen(a)-elen(b));return new Set(c.slice(0,1))}return new Set()}
function ceilLoop(E,S){const out=[],W=SLOTW;const nr=e=>{const L=elen(e);return[-(e.b[1]-e.a[1])/L,(e.b[0]-e.a[0])/L]};
  E.forEach((e,i)=>{const p=E[(i+E.length-1)%E.length],A=e.a,n0=nr(p),n1=nr(e),s0=S.has(p),s1=S.has(e);const convex=(p.b[0]-p.a[0])*(e.b[1]-e.a[1])-(p.b[1]-p.a[1])*(e.b[0]-e.a[0])>1e-4;const o=(...n)=>n.reduce((q,v)=>[q[0]+v[0]*W,q[1]+v[1]*W],A);
    if(s0&&s1)out.push(o(n0,n1));else if(s1)convex?out.push(o(n1)):out.push(A,o(n1));else if(s0)convex?out.push(o(n0)):out.push(o(n0),A);else out.push(A)});return out}
export function shell(b,n,opt={}){ // rooms of one floor
  const F=PLAN[n],info={doors:[],glass:[],rooms:F.rooms};const doorRoom={};
  for(const r of F.rooms){if(['balcony','terrace'].includes(r.type))continue;b.room=r.id;const bath=r.type=='bath',stair=r.type=='stair',hall=r.type=='corridor',lob=r.type=='lobby';
    const wall=bath?(VT[n]?.includes(r.id)?'vtile':'btile'):lob||stair&&n=='gnd'?'panel':'paint',H=stair?PITCH:CH,S=slots(r),priv=PRIV.includes(r.type);
    for(const loop of r.loops)for(const e of loop){const holes=[],L=elen(e),ux=(e.b[0]-e.a[0])/L,uz=(e.b[1]-e.a[1])/L,ry=Math.atan2(-uz,ux),at=(s,o)=>[e.a[0]+ux*s-uz*o,e.a[1]+uz*s+ux*o];
      for(const[k,i,s0,s1]of e.o){if(k=='d'){holes.push([s0,s1,0,priv?DH+.05:CH]);(doorRoom[i]??=[]).push(r.id)}else if(k=='x')holes.push([s0,s1,0,CH]);else holes.push([s0,s1,isSlide(n,i)?0:SILL,HD(n)])}
      const sl=S.has(e);b.strip([e.a,e.b],0,sl?CH+SLOTH:H,wall,holes);
      if(sl){const q=s=>[e.a[0]-uz*SLOTW+ux*s,e.a[1]+ux*SLOTW+uz*s],q2=s=>[e.a[0]-uz*(SLOTW-.004)+ux*s,e.a[1]+ux*(SLOTW-.004)+uz*s];b.flat([[e.a,e.b,q(L),q(0)]],CH+SLOTH,false,'ceil');b.strip([q(L),q(0)],CH,CH+SLOTH,'ceil');b.strip([q2(L-.05),q2(.05)],CH+.1,CH+.135,'lum');b.strip([q(0),e.a],CH,CH+SLOTH,'ceil');b.strip([e.b,q(L)],CH,CH+SLOTH,'ceil');
        const m=[e.a[0]-uz*(SLOTW+.1)+ux*L/2,e.a[1]+ux*(SLOTW+.1)+uz*L/2];if(!bath)new Pen(b,m[0],CH-.003,m[1],ry).put(rbox(L-.02,.004,.007,.0005,.6),'groove')}
      if(!bath&&!stair){let c=0;const cut=holes.filter(h=>h[2]==0).sort((a,b)=>a[0]-b[0]);
        for(const h of[...cut,[L,L]]){const l=h[0]-c;if(l>.03){const m=at(c+l/2,.007);new Pen(b,m[0],0,m[1],ry).put(rbox(l,.11,.014,.001,.3),lob?'bronze':hall?'black':'skirt',0,lob?.02:.055,0).put(rbox(l,.004,.01,.001,.9),n=='roof'?'dark':lob?'bronze':'wh',0,.1125,.001)}c=h[1]}}
      // lit number plate beside each flat door in the lift hall
      if(hall)for(const[k,di,s0,s1]of e.o)if(k=='d'){const ot=F.rooms.find(q=>q!=r&&q.loops.some(l=>l.some(z=>z.o.some(o=>o[0]=='d'&&o[1]==di))));if(!ot||['stair','store','corridor'].includes(ot.type))continue;const ok=s=>s>.19&&s<L-.19&&!e.o.some(o=>s>o[2]-.2&&s<o[3]+.2);const s=[s1+.28,s0-.28].find(ok);if(s==null)continue;const q=at(s,.016);new Pen(b,q[0],1.28,q[1],ry).box('black',.165,.43,.03,0,0,0,.012).box('black',.045,.055,.02,0,.35,.018,.003);const f=at(s,.0325);(info.plq??=[]).push({x:f[0],z:f[1],ry,room:ot.id,hall:r.id})}
      if(lob&&L>.5&&!e.o.length){const m=at(L/2,.001);new Pen(b,m[0],0,m[1],ry).box('bronze',L,.014,.004,0,.44,0,.0005,.3);for(let s=1.2;s<L-.3;s+=1.2){const c=at(s,.0005);new Pen(b,c[0],0,c[1],ry).box('dark',.004,CH,.002,0,0,0,.0003,.5)}}
      // switches beside doors, sockets low on long blank walls
      if(!stair&&!lob&&!bath&&!hall&&r.type!='store'){const P=(s,y,w=.086,m='plate',h=.086)=>{const q=at(s,.005);new Pen(b,q[0],y,q[1],ry).box(m,w,h,.01,0,-h/2,0,.003);return new Pen(b,q[0],y,q[1],ry)};
        for(const[k,i,s0,s1]of e.o)if(k=='d'){const d=F.doors[i],hs=(d.h[0]-e.a[0])*ux+(d.h[1]-e.a[1])*uz,far=Math.abs(hs-s0)<Math.abs(hs-s1);const s=far?s1+.2:s0-.2;if(s>.1&&s<L-.1&&!e.o.some(o=>o[0]!='d'&&s>o[2]-.1&&s<o[3]+.1)&&!e.o.some(o=>o!=e.o.find(q=>q[1]==i&&q[0]=='d')&&s>o[2]-.1&&s<o[3]+.1)){P(s,1.2).box('linen',.03,.05,.004,0,-.025,.006,.001);P(s,1.295)}}
        if(L>2.4&&!e.o.length)for(const s of[.5,L-.5])if(r.type!='kitchen')P(s,.42,.146).box('dark',.03,.004,.002,-.03,-.01,.006,.0005).box('dark',.004,.018,.002,-.03,.01,.006,.0005)}}
    if(stair){ // landing only; flights are added separately
      const z0=13.64;const[x0,,x1,z1]=r.b;b.rect(x0,z0,x1,z1,0,true,'tile');b.rect(x0,z0,x1,z1,PITCH-.2,false,'ceil');b.strip([[x1,z0],[x0,z0]],PITCH-.2,PITCH,'paint');
      for(const x of[x0+.9,x1-.9]){const z=(z0+z1)/2;spot(b,x,PITCH-.2,z,9)}if(n=='gnd')b.rect(x0,r.b[1],x1,z0,0,true,'tile');if(n=='top'){b.rect(x0,r.b[1],x1,z0,PITCH,false,'ceil');spot(b,13.76,PITCH,12,16);new Pen(b,27.52-(STAIR.x0+STAIR.wx1)/2,0,13.66).box('walnut',STAIR.wx1-STAIR.x0,.05,.05,0,1,0,.01,.3).box('black',STAIR.wx1-STAIR.x0,1,.01,0,0,0,.001,.3)}continue}
    b.flat(r.loops.map(l=>l.map(e=>e.a)),0,true,bath?'ftile':hall?'lmarb':'tile',{rot:r.b[2]-r.b[0]<r.b[3]-r.b[1]});
    const cv=r.cove.map(c=>roundRect(c[0],c[1],c[2],c[3],.34));
    b.flat([ceilLoop(r.loops[0],S),...r.loops.slice(1).map(l=>l.map(e=>e.a)),...cv],CH,false,'ceil');
    r.cove.forEach((c,i)=>{const o=.11,out=roundRect(c[0]-o,c[1]-o,c[2]+o,c[3]+o,.45),up=CH+.26;const ring=p=>[...p,p[0]];
      b.strip(ring(cv[i]),CH,CH+.09,'ceil');b.strip(ring(out),CH+.09,up,'ceil');b.strip(ring(roundRect(c[0]-o+.004,c[1]-o+.004,c[2]+o-.004,c[3]+o-.004,.446)),CH+.1,CH+.135,'lum');
      b.flat([out,cv[i]],CH+.09,true,'ceil');b.flat([out],up,false,'ceil');
      for(const[g,w]of lob?[[.2,.009],[.62,.009]]:[[.2,.009]]){const q=new T.Shape(roundRect(c[0]-g,c[1]-g,c[2]+g,c[3]+g,.54,8).map(p=>new T.Vector2(...p)));q.holes.push(new T.Path(roundRect(c[0]-g+w,c[1]-g+w,c[2]+g-w,c[3]+g-w,.54-w,8).map(p=>new T.Vector2(...p))));b.prop(new T.ShapeGeometry(q,1),'groove',new T.Matrix4().makeRotationX(Math.PI/2).setPosition(0,CH-.002,0))}
      const wx=c[2]-c[0],wz=c[3]-c[1];if(n=='roof'&&Math.max(wx,wz)>2.2&&['living','majlis','master'].includes(r.type)){ // black magnetic track beside the recess edge
        const lg=Math.max(wx,wz)*.62,p=wx>wz?new Pen(b,(c[0]+c[2])/2,up,c[1]+.3):new Pen(b,c[0]+.3,up,(c[1]+c[3])/2,Math.PI/2);p.box('black',lg,.028,.034,0,-.026,0,.002,.4);for(let k=0;k<3;k++)p.box('lum',.3,.006,.018,(k-1)*lg*.33,-.031,0,.0005,.4)}});
    for(const l of r.lights)spot(b,l[0],l[2]?CH+.26:CH,l[1],l[2]?4.2:bath?6:r.type=='kitchen'?8:6.5);
  }
  const fireD=i=>doorRoom[i].some(r=>F.rooms.find(q=>q.id==r).type=='stair');
  const rsT=i=>doorRoom[i].some(r=>F.rooms.find(q=>q.id==r).type=='corridor');
  F.doors.forEach((d,i)=>{const[h,u,v]=[d.h,d.u,d.v];b.room=doorRoom[i][0];const W=d.r+.11;
    const ry=Math.atan2(-u[1],u[0]);const cx=h[0]+u[0]*d.r/2+v[0]*(d.o+.1),cz=h[1]+u[1]*d.r/2+v[1]*(d.o+.1);const p=new Pen(b,cx,0,cz,ry),w=W;
    b.flat([d.p],0,true,rsT(i)?'lmarb':'tile');
    const sr2=[-1,1].map(s=>{const q=new T.Vector3(0,0,s*.4).applyAxisAngle(new T.Vector3(0,1,0),ry);return F.rooms.find(r=>inR(r,cx+q.x,cz+q.z))});const pub=sr2.map(r=>!(r&&PRIV.includes(r.type)));
    [-1,1].forEach((s,k)=>{b.room=3000+i;const fire=fireD(i),wd=fire?'fire':'walnut';const H=pub[k]&&!fire?CH-.002:DH+.05;for(const t of[-1,1])p.box(wd,.07,H,.117,t*(w/2-.02),0,s*.0587,.004,.4);p.box(wd,w-.1,.05,.112,0,DH,s*.056,.003);if(pub[k])p.box(fire?'paint':'walnut',fire?w+.02:w-.1,CH-DH-.056,.09,0,DH+.053,s*.047,.002,.4)});
    {const s=new Pen(b,h[0]+u[0]*d.r/2+v[0]*.004,0,h[1]+u[1]*d.r/2+v[1]*.004,ry);for(const t of[-1,1])s.box(fireD(i)?'fire':'walnut',.05,DH,.02,t*(d.r/2+.005),0,0,.002,.5);s.box(fireD(i)?'fire':'walnut',d.r,.05,.02,0,DH-.045,0,.002,.4)}for(const t of[-1,1])p.box('dark',.004,DH,.02,t*(w/2-.057),0,.0,.001,.8);
    // leaf in its own bucket so the app can swing it
    b.room=1000+i;const lx=h[0]+u[0]*d.r/2+v[0]*-.03,lz=h[1]+u[1]*d.r/2+v[1]*-.03,q=new Pen(b,lx,0,lz,ry);
    q.box(fireD(i)?'fire':'walnut',d.r-.012,DH-.012,.044,0,.006,0,.003,.35);if(fireD(i)){for(const s of[-1,1]){q.box('steel',d.r-.2,.05,.03,0,1.0,s*.07,.008,.3);for(const t of[-1,1])q.box('steel',.07,.085,.055,t*(d.r/2-.12),.983,s*.045,.008)}}else for(const s of[-1,1]){q.box('black',.055,.055,.01,d.r/2-.07,1.0,s*.026,.003);q.put(cyl(.009,.009,.04,10),'black',d.r/2-.07,1.027,s*.045,Math.PI/2);q.box('black',.135,.02,.014,d.r/2-.13,1.017,s*.064,.004);q.box('black',.055,.055,.01,d.r/2-.07,.89,s*.026,.003);q.put(cyl(.01,.01,.008,12),'steel',d.r/2-.07,.917,s*.033,Math.PI/2)}
    for(const y of[.2,.9,1.6,2.1])q.box(fireD(i)?'steel':'black',.012,.1,.05,-d.r/2+.003,y,0,.002);
    const rs=doorRoom[i],main=rs.some(r=>['corridor','stair'].includes(F.rooms.find(q=>q.id==r).type));if(main&&!rs.some(r=>F.rooms.find(q=>q.id==r).type=='stair'))for(const s of[-1,1])q.box('black',.07,.28,.024,d.r/2-.07,1.1,s*.034,.01);
    info.doors.push({i,h,u,v,r:d.r,o:d.o,rooms:rs,main});b.room=-1});
  F.wins.forEach((w,i)=>{const hor=w[2]-w[0]>w[3]-w[1],sl=isSlide(n,i);const cx=(w[0]+w[2])/2,cz=(w[1]+w[3])/2,len=hor?w[2]-w[0]:w[3]-w[1];
    const rs=F.rooms.filter(r=>!['balcony','terrace'].includes(r.type)&&r.loops.some(l=>l.some(e=>e.o.some(o=>o[0]=='w'&&o[1]==i))));const r=rs[0];b.room=r.id;
    let nx=0,nz=0;for(const l of r.loops)for(const e of l)if(e.o.some(o=>o[0]=='w'&&o[1]==i)){const L=elen(e);nx=-(e.b[1]-e.a[1])/L;nz=(e.b[0]-e.a[0])/L}
    const ry=Math.atan2(nx,nz),p=new Pen(b,cx,0,cz,ry),y0=sl?0:SILL,h=HD(n)-y0,ent=n=='gnd',fw=.06;
    for(const s of[-1,1])p.box('paint',.012,h,.15,s*(len/2-.004),y0,-.02,.001,.35);p.box('paint',len,.012,.15,0,HD(n)-.01,-.02,.001,.35);p.box(sl?'tile':'paint',len,.012,.2,0,y0-.006,0,.001,.35);
    // dark aluminium frame almost flush with the room wall, as on site
    const fz=.078;for(const s of[-1,1])p.box('bronze',fw,h,.065,s*(len/2-fw/2),y0,fz,.003,.6);p.box('bronze',len,fw,.065,0,HD(n)-fw,fz,.003,.6);p.box('bronze',len,sl||ent?.02:fw,.065,0,y0,fz,.003,.6);
    if(ent){for(const x of[.84])p.box('bronze',.06,h,.065,x,y0,fz,.003,.6);p.box('bronze',len,.06,.065,0,2.45,fz,.003,.6);p.box('bronze',.03,2.42,.05,.06,.02,fz,.003,.6);for(const s of[-1,1])p.put(cyl(.012,.012,1.1,10),'steel',.1,1.25,fz+s*.05)}
    else if(len>.8){p.box('bronze',.06,h,.065,0,y0,fz,.003,.6);const y1=y0+(sl?.03:fw);for(const[x,W,y,H]of[[-len/2+fw+.018,.036,y1,h-fw-(sl?.03:fw)],[-len/4,len/2-fw,y1,.036],[-len/4,len/2-fw,HD(n)-fw-.036,.036]])p.box('bronze',W,H,.045,x,y,fz-.004,.002,.6);p.box('black',.016,.14,.02,-.012,y0+h*.45,fz+.04,.004)}
    info.glass.push({x:cx+nx*fz,z:cz+nz*fz,ry,len:len-.08,y0:y0+.02,y1:HD(n)-.04,slide:sl,i,w,n:[nx,nz],room:r.id,ent,frost:r.type=='bath'});
    if(opt.furn&&!['bath','kitchen','maid'].includes(r.type)){const k=new Kit(b),face=nx>.5?'E':nx<-.5?'W':nz>.5?'S':'N',dw=Math.min(.42,len*.24),px=hor?1:0,pz=hor?0:1,off=.185;for(const s of[-1,1]){const t=s*(len/2+dw/2+.02),X=cx+px*t+nx*off,Z=cz+pz*t+nz*off,q0=px?X:Z,lo=r.b[px?0:1],hi=r.b[px?2:3];if(q0-dw/2<lo-.01||q0+dw/2>hi+.01)continue;k.drape(X,Z,face,dw,.02,CH+.12)}}
  });
  // lift fronts
  if(opt.lifts!==false)for(const[x,rid]of(n=='typ'?[[10.62,2],[16.9,30]]:n=='gnd'?[[10.62,1],[16.9,1]]:[[10.62,1],[16.9,3]])){b.room=rid;lift(b,x,13.66,n=='gnd')}
  b.room=-1;return info}
export function spot(b,x,y,z,I){const p=new Pen(b,x,y,z);p.put(cyl(.047,.047,.008,20),'plate',0,-.003,0);p.put(new T.CircleGeometry(.033,16),'spot',0,-.0085,0,Math.PI/2);b.light(x,y-.03,z,I,[1,.95,.875])}
export function lift(b,x,z,g){const J=g?'bronze':'lmarb',D=g?'liftb':'steel';const p=new Pen(b,x,0,z);for(const s of[-1,1]){p.box(J,g?.05:.16,2.36,.035,s*.62,0,.018,.003,.4);p.box(D,.535,2.2,.018,s*.27,.004,.012,.002,.4)}p.box(J,1.4,.16,.035,0,2.204,.018,.003,.4);p.box('bronze',1.1,.012,.04,0,2.2,.02,.002);p.box('black',.09,.22,.012,.86,1.02,.008,.004);p.put(cyl(.016,.016,.006,16),'lum',.86,1.16,.016,Math.PI/2);p.box('screen',.24,.09,.012,0,2.4,.01,.003)}
// one storey of the U-stair: starts at left (x~12.4) rises to the back, returns on the right
export const STAIR={x0:11.83,x1:15.69,z0:10.33,z1:13.64,wx0:13.03,wx1:14.47,wz0:11.53};
const MX=27.52;
export function stairs(b,y0,glass){const S=STAIR,R=21,rise=PITCH/R;b.room=-1;let k=0;const step=(x0,z0,x1,z1)=>{k++;const y=y0+k*rise;new Pen(b,MX-(x0+x1)/2,y,(z0+z1)/2).put(rbox(x1-x0,.03,z1-z0+.0,.004,.3),'tile',0,-.015,0).put(rbox(x1-x0-.01,rise+.01,z1-z0-.01,.002,.4),'paint',0,-.03-(rise+.01)/2,0)};
  const fl=8,t=(S.z1-S.wz0)/fl;for(let i=0;i<fl;i++)step(S.x0,S.z1-(i+1)*t,S.wx0,S.z1-i*t);      // 8 up
  const m=5,w=(S.wx1-S.wx0)/(m-2);step(S.x0,S.z0,S.wx0,S.wz0);for(let i=0;i<m-2;i++)step(S.wx0+i*w,S.z0,S.wx0+(i+1)*w,S.wz0);step(S.wx1,S.z0,S.x1,S.wz0); // 5 across the back
  for(let i=0;i<fl;i++)step(S.wx1,S.wz0+i*t,S.x1,S.wz0+(i+1)*t-.004);
  const sof=(x0,x1,ya,za,yb,zb)=>{const d=new T.Vector3(0,yb-ya,zb-za),L=d.length(),m=new T.Vector3(MX-(x0+x1)/2,y0+(ya+yb)/2,(za+zb)/2);b.prop(rbox(x1-x0,.02,L+.06,.002,.3),'paint',new T.Matrix4().compose(m,new T.Quaternion().setFromUnitVectors(new T.Vector3(0,0,1),d.normalize()),new T.Vector3(1,1,1)))};
  sof(S.x0,S.wx0,-.41+rise,S.z1,rise*9-.41,S.wz0);sof(S.wx1,S.x1,rise*14-.41,S.wz0,PITCH+rise-.41,S.z1);sof(S.x0,S.wx0,rise*9-.41,S.wz0,rise*9-.41,S.z0);sof(S.wx1,S.x1,rise*14-.41,S.wz0,rise*14-.41,S.z0);
  if(glass){const z=11.8,h=rise*14-.42+(z-S.wz0)/(S.z1-S.wz0)*rise*8;b.strip([[MX-S.x1,z],[MX-S.wx1,z]].reverse(),0,h,'panel')}
  const rail=(a,c)=>{const d=new T.Vector3().subVectors(c,a),L=d.length(),mid=a.clone().add(c).multiplyScalar(.5),q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,0,1),d.clone().normalize());b.prop(rbox(.05,.05,L,.012,.3),'walnut',new T.Matrix4().compose(mid,q,new T.Vector3(1,1,1)));if(glass){const h=.92,P=[a,c,c,a].map((q,i)=>[q.x,q.y-(i<2?h:.03),q.z]),g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P.flat(),3));const N=new T.Vector3(d.z,0,-d.x).normalize();g.setAttribute('normal',new T.Float32BufferAttribute([0,1,2,3].flatMap(()=>[N.x,0,N.z]),3));g.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,1,1,0,1],2));g.setIndex([0,1,2,0,2,3]);b.prop(g,'smoke',new T.Matrix4());return}const n=Math.round(Math.hypot(d.x,d.z)/.13);for(let i=0;i<=n;i++){const u=a.clone().lerp(c,i/n);b.prop(rbox(.014,.98,.014,.001,.5),'black',new T.Matrix4().makeTranslation(u.x,u.y-.5,u.z))}};
  const V=(x,y,z)=>new T.Vector3(MX-x,y0+y+1,z),xl=S.wx0+.04,xr=S.wx1-.04,zb=S.wz0+.04;rail(V(xl,rise,S.z1),V(xl,rise*8.6,zb));rail(V(xl,rise*9,zb),V(xr,rise*12.4,zb));rail(V(xr,rise*13,zb),V(xr,rise*21,S.z1))}
// floor height on the stair at (x,z) as fraction of a storey, or null
export function stairT(x,z){const S=STAIR;x=MX-x;if(x<S.x0-.1||x>S.x1+.1||z>S.z1||z<S.z0-.2)return null;const fl=8/21;if(z>S.wz0){if(x<13.75)return fl*(S.z1-z)/(S.z1-S.wz0);return 13/21+fl*(z-S.wz0)/(S.z1-S.wz0)}return Math.min(13/21,Math.max(8/21,8/21+5/21*(x-S.x0-.4)/(S.x1-S.x0-.8)))}
