// Geometry builder shared by the light baker and the live app: both must produce identical vertex order and lightmap layout.
import * as T from 'three';
export const PITCH=3.6, CH=3.05, DH=2.3, SILL=.45, HEAD=2.4;
export const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const _v=new T.Vector3(),_n=new T.Vector3(),_m3=new T.Matrix3();
export class Builder{
  constructor(name,lmSize,texel){this.name=name;this.S=lmSize;this.tx=texel;this.surfs=[];this.B=new Map();this.P=new Map();this.room=-1;this.lights=[];this.roomLights={}}
  _b(map,mat){const k=mat+'|'+this.room;let b=map.get(k);if(!b){b={mat,room:this.room,pos:[],nor:[],uv:[],lm:[],idx:[],n:0};map.set(k,b)}return b}
  // ---- lightmapped surfaces -------------------------------------------------
  _surf(w,h,ev){const s={w,h,ev,room:this.room};this.surfs.push(s);return this.surfs.length-1}
  // vertical ribbon along pts [[x,z]..]; n = left of travel (-uz,ux). holes: [s0,s1,y0,y1]
  strip(pts,y0,y1,mat,holes=[],o={}){
    const S=[0];for(let i=1;i<pts.length;i++)S.push(S[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));
    const L=S.at(-1);if(L<.004||y1-y0<.004)return;
    const at=s=>{let i=1;while(i<S.length-1&&s>S[i])i++;const t=(s-S[i-1])/(S[i]-S[i-1]||1);const a=pts[i-1],b=pts[i];return[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,i]};
    const N=i=>{const a=pts[i-1],b=pts[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]);return[-(b[1]-a[1])/l,(b[0]-a[0])/l]};
    const id=this._surf(L,y1-y0,(u,v,p,n)=>{const q=at(Math.min(L,Math.max(0,u)));const m=N(q[2]);p.set(q[0],y0+Math.min(y1-y0,Math.max(0,v)),q[1]);n.set(m[0],0,m[1])});
    const cs=[...new Set([...S,...holes.flatMap(h=>[h[0],h[1]])].map(v=>+Math.min(L,Math.max(0,v)).toFixed(4)))].sort((a,b)=>a-b);
    const cy=[...new Set([y0,y1,...holes.flatMap(h=>[h[2],h[3]])].map(v=>Math.min(y1,Math.max(y0,v))))].sort((a,b)=>a-b);
    const b=this._b(this.B,mat),us=o.u0||0;
    for(let i=0;i+1<cs.length;i++){if(cs[i+1]-cs[i]<.002)continue;const mid=(cs[i]+cs[i+1])/2;
      const seg=at(mid)[2],nm=N(seg);const A=at(cs[i]+1e-5),C=at(cs[i+1]-1e-5);
      const smooth=(q,k)=>{if(pts.length<4)return nm;const a=N(Math.max(1,k-1<1?1:k)),c=N(Math.min(S.length-1,k+1));const d=a[0]*c[0]+a[1]*c[1];if(d<.8)return nm;const x=a[0]+c[0],z=a[1]+c[1],l=Math.hypot(x,z);return[x/l,z/l]};
      const na=smooth(A,seg-1),nc=smooth(C,seg);
      for(let j=0;j+1<cy.length;j++){const my=(cy[j]+cy[j+1])/2;if(holes.some(h=>mid>h[0]&&mid<h[1]&&my>h[2]&&my<h[3]))continue;
        const f=b.n;for(const[s,q,nn]of[[cs[i],A,na],[cs[i+1],C,nc]])for(const y of[cy[j],cy[j+1]]){b.pos.push(q[0],y,q[1]);b.nor.push(nn[0],0,nn[1]);b.uv.push(s+us,y);b.lm.push(id,s,y-y0);b.n++}
        b.idx.push(f,f+2,f+1,f+1,f+2,f+3)}}
  }
  // horizontal polygon. loops [[x,z]..] first outer then holes; up=true faces +y
  flat(loops,y,up,mat,o={}){
    const V=loops.map(l=>l.map(p=>new T.Vector2(p[0],p[1])));
    if(T.ShapeUtils.isClockWise(V[0]))V[0].reverse();for(let i=1;i<V.length;i++)if(!T.ShapeUtils.isClockWise(V[i]))V[i].reverse();
    const tri=T.ShapeUtils.triangulateShape(V[0],V.slice(1)),all=V.flat();
    let x0=1e9,z0=1e9,x1=-1e9,z1=-1e9;for(const p of V[0]){x0=Math.min(x0,p.x);z0=Math.min(z0,p.y);x1=Math.max(x1,p.x);z1=Math.max(z1,p.y)}
    const id=this._surf(x1-x0,z1-z0,(u,v,p,n)=>{p.set(x0+Math.min(x1-x0,Math.max(0,u)),y,z0+Math.min(z1-z0,Math.max(0,v)));n.set(0,up?1:-1,0)});
    const b=this._b(this.B,mat),f=b.n;
    for(const p of all){b.pos.push(p.x,y,p.y);b.nor.push(0,up?1:-1,0);b.uv.push(o.rot?p.y:p.x,o.rot?p.x:p.y);b.lm.push(id,p.x-x0,p.y-z0);b.n++}
    for(const t of tri)up?b.idx.push(f+t[0],f+t[2],f+t[1]):b.idx.push(f+t[0],f+t[1],f+t[2]);
  }
  rect(x0,z0,x1,z1,y,up,mat,o){this.flat([[[x0,z0],[x1,z0],[x1,z1],[x0,z1]]],y,up,mat,o)}
  // vertical planar shape with arbitrary outline: a->b gives the s axis; loops in (s,y)
  panel(a,b,loops,mat){
    const L=Math.hypot(b[0]-a[0],b[1]-a[1]),ux=(b[0]-a[0])/L,uz=(b[1]-a[1])/L;
    const V=loops.map(l=>l.map(p=>new T.Vector2(p[0],p[1])));if(T.ShapeUtils.isClockWise(V[0]))V[0].reverse();for(let i=1;i<V.length;i++)if(!T.ShapeUtils.isClockWise(V[i]))V[i].reverse();
    const tri=T.ShapeUtils.triangulateShape(V[0],V.slice(1)),all=V.flat();
    let s0=1e9,y0=1e9,s1=-1e9,y1=-1e9;for(const p of V[0]){s0=Math.min(s0,p.x);y0=Math.min(y0,p.y);s1=Math.max(s1,p.x);y1=Math.max(y1,p.y)}
    const id=this._surf(s1-s0,y1-y0,(u,v,p,n)=>{const s=s0+Math.min(s1-s0,Math.max(0,u));p.set(a[0]+ux*s,y0+Math.min(y1-y0,Math.max(0,v)),a[1]+uz*s);n.set(-uz,0,ux)});
    const bb=this._b(this.B,mat),f=bb.n;
    for(const p of all){bb.pos.push(a[0]+ux*p.x,p.y,a[1]+uz*p.x);bb.nor.push(-uz,0,ux);bb.uv.push(p.x,p.y);bb.lm.push(id,p.x-s0,p.y-y0);bb.n++}
    for(const t of tri)bb.idx.push(f+t[0],f+t[1],f+t[2]);
  }
  // big facade wall a->b (s axis): rectangular holes [s0,y0,s1,y1], and openings with round corners {r:[..],R,c:[bl,br,tr,tl]}
  face(a,b,s0,s1,y0,y1,rects,mat,rounds=[]){const L=Math.hypot(b[0]-a[0],b[1]-a[1]),ux=(b[0]-a[0])/L,uz=(b[1]-a[1])/L,n=[-uz,0,ux];
    const id=this._surf(s1-s0,y1-y0,(u,v,p,m)=>{const s=s0+Math.min(s1-s0,Math.max(0,u));p.set(a[0]+ux*s,y0+Math.min(y1-y0,Math.max(0,v)),a[1]+uz*s);m.set(...n)});const q=this._b(this.B,mat);
    const V=(s,y)=>{q.pos.push(a[0]+ux*s,y,a[1]+uz*s);q.nor.push(...n);q.uv.push(s,y);q.lm.push(id,s-s0,y-y0);return q.n++};const H=[...rects,...rounds.map(o=>o.r)];
    const cs=[...new Set([s0,s1,...H.flatMap(h=>[h[0],h[2]])].map(v=>+Math.min(s1,Math.max(s0,v)).toFixed(4)))].sort((x,y)=>x-y),cy=[...new Set([y0,y1,...H.flatMap(h=>[h[1],h[3]])].map(v=>+Math.min(y1,Math.max(y0,v)).toFixed(4)))].sort((x,y)=>x-y);
    for(let i=0;i+1<cs.length;i++)for(let j=0;j+1<cy.length;j++){const s=(cs[i]+cs[i+1])/2,y=(cy[j]+cy[j+1])/2;if(H.some(h=>s>h[0]&&s<h[2]&&y>h[1]&&y<h[3]))continue;const f=V(cs[i],cy[j]);V(cs[i],cy[j+1]);V(cs[i+1],cy[j]);V(cs[i+1],cy[j+1]);q.idx.push(f,f+2,f+1,f+1,f+2,f+3)}
    for(const{r,R,c}of rounds){const C=[[r[0],r[1],1,1],[r[2],r[1],-1,1],[r[2],r[3],-1,-1],[r[0],r[3],1,-1]];C.forEach(([x,y,sx,sy],k)=>{if(!c[k])return;const f=V(x,y),N=10;for(let i=0;i<=N;i++){const t=i/N*Math.PI/2;V(x+sx*R*(1-Math.cos(t)),y+sy*R*(1-Math.sin(t)))}for(let i=0;i<N;i++)sx*sy>0?q.idx.push(f,f+2+i,f+1+i):q.idx.push(f,f+1+i,f+2+i)})}}
  // lightmapped axis box (outer faces)
  lbox(x0,y0,z0,x1,y1,z1,mat,o={}){
    this.strip([[x0,z0],[x0,z1]],y0,y1,mat);this.strip([[x0,z1],[x1,z1]],y0,y1,mat);this.strip([[x1,z1],[x1,z0]],y0,y1,mat);this.strip([[x1,z0],[x0,z0]],y0,y1,mat);
    if(!o.noTop)this.rect(x0,z0,x1,z1,y1,true,o.top||mat);if(o.bottom)this.rect(x0,z0,x1,z1,y0,false,o.bottom===true?mat:o.bottom)}
  // ---- props: per-vertex baked light -----------------------------------------
  prop(g,mat,m){const b=this._b(this.P,mat),f=b.n,p=g.attributes.position,n=g.attributes.normal,u=g.attributes.uv;_m3.getNormalMatrix(m);const flip=m.determinant()<0;
    for(let i=0;i<p.count;i++){_v.fromBufferAttribute(p,i).applyMatrix4(m);_n.fromBufferAttribute(n,i).applyMatrix3(_m3).normalize();b.pos.push(_v.x,_v.y,_v.z);b.nor.push(_n.x,_n.y,_n.z);b.uv.push(u?u.getX(i):0,u?u.getY(i):0)}
    const ix=g.index;const c=ix?ix.count:p.count;for(let i=0;i<c;i+=3){const a=ix?ix.getX(i):i,d=ix?ix.getX(i+1):i+1,e=ix?ix.getX(i+2):i+2;flip?b.idx.push(f+a,f+e,f+d):b.idx.push(f+a,f+d,f+e)}b.n+=p.count}
  light(x,y,z,I,col=[1,.8,.58],k=2.2){(this.roomLights[this.room]??=[]).push([x,y,z,I,...col,k])}
  // ---- finish ------------------------------------------------------------------
  pack(){ // shelf packing, 2 texel gutter
    const r=this.surfs.map((s,i)=>({i,w:Math.max(3,Math.ceil(s.w/this.tx)+1),h:Math.max(3,Math.ceil(s.h/this.tx)+1)}));
    for(const q of r){q.rot=q.h>q.w;if(q.rot)[q.w,q.h]=[q.h,q.w];if(q.w>this.S-4)throw Error(this.name+' surface too long '+q.w)}
    r.sort((a,b)=>b.h-a.h||b.w-a.w||a.i-b.i);let x=2,y=2,sh=0;
    for(const q of r){if(x+q.w+2>this.S){x=2;y+=sh+3;sh=0}if(y+q.h+2>this.S)throw Error(this.name+' atlas full');q.x=x;q.y=y;x+=q.w+3;sh=Math.max(sh,q.h);this.surfs[q.i].r=q}
    this.used=(y+sh)/this.S;return this}
  meshes(){const out=[];let vo=0;
    for(const[kind,map]of[['surf',this.B],['prop',this.P]])for(const b of map.values()){
      const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(b.pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(b.nor,3));g.setAttribute('uv',new T.Float32BufferAttribute(b.uv,2));g.setIndex(b.idx);
      if(kind=='surf'){const a=new Float32Array(b.n*2);for(let i=0;i<b.n;i++){const s=this.surfs[b.lm[i*3]],q=s.r;let u=b.lm[i*3+1]/s.w*(( q.rot?q.h:q.w)-1),v=b.lm[i*3+2]/s.h*((q.rot?q.w:q.h)-1);if(q.rot)[u,v]=[v,u];a[i*2]=(q.x+.5+u)/this.S;a[i*2+1]=(q.y+.5+v)/this.S}g.setAttribute('uv1',new T.BufferAttribute(a,2))}
      out.push({kind,mat:b.mat,room:b.room,geo:g,vo:kind=='prop'?vo:0,n:b.n});if(kind=='prop')vo+=b.n}
    this.propVerts=vo;return out}
  // texel world positions for baking
  texels(){const S=this.S,pos=new Float32Array(S*S*4),nor=new Float32Array(S*S*4),id=new Int32Array(S*S).fill(-1),p=new T.Vector3(),n=new T.Vector3();
    this.surfs.forEach((s,si)=>{const q=s.r;for(let j=-1;j<=q.h;j++)for(let i=-1;i<=q.w;i++){let a=i/((q.w-1)||1),b=j/((q.h-1)||1);if(q.rot)[a,b]=[b,a];
      // nudge inside so edge texels do not sit in a corner
      const e=.012;s.ev(Math.min(s.w-e,Math.max(e,a*s.w)),Math.min(s.h-e,Math.max(e,b*s.h)),p,n);const k=(q.y+j)*S+q.x+i;if(k<0||k>=S*S)continue;pos.set([p.x,p.y,p.z,1],k*4);nor.set([n.x,n.y,n.z,s.room],k*4);id[k]=si}});return{pos,nor,id}}
}
// ---- prop primitives -------------------------------------------------------------
const cache=new Map();const memo=(k,f)=>{let g=cache.get(k);if(!g)cache.set(k,g=f());return g};
export function rbox(w,h,d,r=.02,step=.28){r=Math.min(r,w/2-.001,h/2-.001,d/2-.001);return memo('r'+[w,h,d,r,step].map(v=>v.toFixed(3)).join(),()=>{
  const ax=L=>{const a=[-L/2];if(r>.0015){const k=r>.03?2:1;for(let i=1;i<=k;i++)a.push(-L/2+r*i/k)}const i0=-L/2+(r>.0015?r:0),n=Math.max(1,Math.round((L-2*r)/step));for(let i=1;i<=n;i++)a.push(i0+(-2*i0)*i/n);if(r>.0015){const k=r>.03?2:1;for(let i=1;i<=k;i++)a.push(L/2-r+r*i/k)}return a};
  const X=ax(w),Y=ax(h),Z=ax(d),pos=[],nor=[],uv=[],idx=[];const hx=w/2-r,hy=h/2-r,hz=d/2-r,c=(v,m)=>Math.max(-m,Math.min(m,v));
  const face=(A,B,f,fl)=>{const s=pos.length/3;for(const b of B)for(const a of A){const q=f(a,b);const i=[c(q[0],hx),c(q[1],hy),c(q[2],hz)];let n=[q[0]-i[0],q[1]-i[1],q[2]-i[2]];
      // spread the corner nodes evenly in angle
      if(r>.0015)n=n.map(v=>Math.tan(Math.max(-1,Math.min(1,v/r))*Math.PI/4));const l=Math.hypot(...n)||1;n=n.map(v=>v/l);pos.push(i[0]+n[0]*r,i[1]+n[1]*r,i[2]+n[2]*r);nor.push(...n);uv.push(a,b)}
    for(let j=0;j+1<B.length;j++)for(let i=0;i+1<A.length;i++){const a=s+j*A.length+i,b=a+1,e=a+A.length,g=e+1;fl?idx.push(a,b,g,a,g,e):idx.push(a,g,b,a,e,g)}};
  face(X,Y,(a,b)=>[a,b,d/2],1);face(X,Y,(a,b)=>[a,b,-d/2],0);face(Z,Y,(a,b)=>[w/2,b,a],0);face(Z,Y,(a,b)=>[-w/2,b,a],1);face(X,Z,(a,b)=>[a,h/2,b],0);face(X,Z,(a,b)=>[a,-h/2,b],1);
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);
  if(r<=.0015){ // sharp box: true face normals
    const n=g.attributes.normal;let o=0;[[X,Y,0,0,1],[X,Y,0,0,-1],[Z,Y,1,0,0],[Z,Y,-1,0,0],[X,Z,0,1,0],[X,Z,0,-1,0]].forEach(([A,B,x,y,z])=>{for(let i=0;i<A.length*B.length;i++)n.setXYZ(o++,x,y,z)})}
  return g})}
export const cyl=(r0,r1,h,s=20,open=false)=>memo('c'+[r0,r1,h,s,open],()=>new T.CylinderGeometry(r0,r1,h,s,Math.max(1,Math.round(h/.35)),open));
export const sph=(r,a=16,b=10)=>memo('s'+[r,a,b],()=>new T.SphereGeometry(r,a,b));
export const lathe=(pts,s=24)=>memo('l'+JSON.stringify(pts)+s,()=>new T.LatheGeometry(pts.map(p=>new T.Vector2(p[0],p[1])),s));
export const tube=(pts,r,s=8,n=24)=>new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p))),n,r,s);
export const roundRect=(x0,y0,x1,y1,r,n=6)=>{const R=Array.isArray(r)?r:[r,r,r,r],o=[];const c=[[x0,y0,1,1,Math.PI],[x1,y0,-1,1,1.5*Math.PI],[x1,y1,-1,-1,0],[x0,y1,1,-1,.5*Math.PI]];c.forEach(([x,y,sx,sy,a],i)=>{const q=R[i];if(q<.001)o.push([x,y]);else for(let k=0;k<=n;k++){const t=a+k/n*Math.PI/2;o.push([x+sx*q+Math.cos(t)*q,y+sy*q+Math.sin(t)*q])}});return o};
// placement helper: local frame at (x,y,z) turned by quarter-friendly angle; f=-1 mirrors local x
export class Pen{constructor(b,x,y,z,ry=0,f=1){this.b=b;this.M=new T.Matrix4().makeTranslation(x,y,z).multiply(new T.Matrix4().makeRotationY(ry)).multiply(new T.Matrix4().makeScale(f,1,1))}
  put(g,mat,x=0,y=0,z=0,rx=0,ry=0,rz=0,sx=1,sy=sx,sz=sx){const m=new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),new T.Vector3(sx,sy,sz));this.b.prop(g,mat,m.premultiply(this.M));return this}
  box(mat,w,h,d,x,y,z,r=.008,step){return this.put(rbox(w,h,d,r,step),mat,x,y+h/2,z)}} // y = underside
