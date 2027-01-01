// GPU path tracer: fills each group's lightmap and per-vertex light.
import * as T from 'three';
import {MeshBVH,MeshBVHUniformStruct,BVHShaderGLSL,FloatVertexAttributeTexture,SAH} from 'three-mesh-bvh';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {group,ORDER,PLAN} from './groups.js';
import {ALB,EMIT} from './mats.js';
import {SUN,SUNE,SKY} from './sky.js';
import {PITCH} from './core.js';
const log=m=>{document.title=m;(window.LOG??=[]).push(m);console.log(m)};
const r=new T.WebGLRenderer({powerPreference:'high-performance'});r.setSize(64,64);document.body.append(r.domElement);r.autoClear=false;
const wait=()=>new Promise(f=>{const c=new MessageChannel();c.port1.onmessage=f;c.port2.postMessage(0)});
export const MAXE=8;
// split long triangles so the ray tree stays tight
function chop(g){const P=Array.from(g.attributes.position.array),I=g.index.array,out=[];const D=(a,c)=>{const x=P[a*3]-P[c*3],y=P[a*3+1]-P[c*3+1],z=P[a*3+2]-P[c*3+2];return x*x+y*y+z*z};const st=[];for(let i=0;i<I.length;i+=3){st.push(I[i],I[i+1],I[i+2]);while(st.length){const c=st.pop(),b=st.pop(),a=st.pop();const x=D(a,b),y=D(b,c),z=D(c,a),m=Math.max(x,y,z);const near=P[a*3]>-3&&P[a*3]<31&&P[a*3+2]>-3&&P[a*3+2]<31;if(m<(near?2.6:170)){out.push(a,b,c);continue}const[p,q,r]=m==x?[a,b,c]:m==y?[b,c,a]:[c,a,b];const n=P.length/3;P.push((P[p*3]+P[q*3])/2,(P[p*3+1]+P[q*3+1])/2,(P[p*3+2]+P[q*3+2])/2);st.push(p,n,r,n,q,r)}}const o=new T.BufferGeometry();o.setAttribute('position',new T.Float32BufferAttribute(P,3));o.setIndex(out);return o}
const inP=(p,x,z)=>{let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++)if(p[i][1]>z!=p[j][1]>z&&x<(p[j][0]-p[i][0])*(z-p[i][1])/(p[j][1]-p[i][1])+p[i][0])c=!c;return c};
async function run(name,spp=256){const n=name.replace('F','');const t0=performance.now();const{b}=group(name);const ms=b.meshes();const ext=n=='ext';
  const polys=ext?[]:PLAN[n].rooms.map(r=>({id:r.id,b:r.b,p:r.loops[0].map(e=>e.a)}));const roomOf=(x,z,d)=>{for(const r of polys)if(x>r.b[0]&&x<r.b[2]&&z>r.b[1]&&z<r.b[3]&&inP(r.p,x,z))return r.id;return d};
  // glowing strips are sampled directly, per room
  const em={};for(const m of ms){const c=EMIT[m.mat];if(!c||m.mat=='spot'||m.room>=1000)continue;const P=m.geo.attributes.position,I=m.geo.index;const k=ext?0:Math.max(0,m.room);for(let i=0;i<I.count;i+=3){const[a,d,e]=[0,1,2].map(q=>new T.Vector3().fromBufferAttribute(P,I.getX(i+q)));d.sub(a);e.sub(a);const A=new T.Vector3().crossVectors(d,e).length()/2;if(A>1e-8)(em[k]??=[]).push([a,d,e,A,c])}}
  const gs=[];const add=(g0,alb,em,room)=>{const g=chop(g0);const q=new T.BufferGeometry();const c=g.attributes.position.count;q.setAttribute('position',g.attributes.position);q.setIndex(g.index);const A=new Float32Array(c*4),E=new Float32Array(c*4);for(let i=0;i<c;i++){A.set([...alb,1],i*4);E.set([...em,room],i*4)}q.setAttribute('A',new T.BufferAttribute(A,4));q.setAttribute('E',new T.BufferAttribute(E,4));gs.push(q)};
  for(const m of ms){if(m.room>=1000&&!ext&&['black','steel'].includes(m.mat))continue;if(['shade','sheer','sglass','smoke','mirror'].includes(m.mat))continue;add(m.geo,m.mat=='xglass'?[.04,.04,.05]:ALB[m.mat]??(console.warn('no albedo',m.mat),[.5,.5,.5]),m.mat=='spot'?[0,0,0]:EMIT[m.mat]??[0,0,0],m.room>=1000||m.room<0?(m.room>=1000?-1:0):m.room)}
  if(!ext){const pl=(y,up)=>{const g=new T.PlaneGeometry(4,4).rotateX(up?-Math.PI/2:Math.PI/2).translate(13.76,y,12);add(g,[.7,.68,.63],[.12,.1,.08],0)};if(n!='top')pl(PITCH+.02,false);if(n!='gnd')pl(-.02,true);if(n=='typ'||n=='roof'){const g=new T.BoxGeometry(27.4,.02,23).translate(13.76,-.06,11.6);add(g,[.5,.47,.42],[0,0,0],0);}
    // ground and facing buildings far below/around give a believable bounce
    const gy=n=='typ'?-7.2:n=='roof'?-18:n=='top'?-21.6:-.15;const g=new T.PlaneGeometry(400,400).rotateX(-Math.PI/2).translate(13,gy,13);add(g,n=='gnd'?[.45,.42,.36]:[.22,.2,.18],[0,0,0],0);}
  const geo=mergeGeometries(gs);const bvh=new MeshBVH(geo,{strategy:SAH,maxLeafTris:3});log(n+' bvh '+(geo.index.count/3|0)+' tris '+((performance.now()-t0)|0)+'ms');
  const bu=new MeshBVHUniformStruct();bu.updateFrom(bvh);const tA=new FloatVertexAttributeTexture(),tE=new FloatVertexAttributeTexture();tA.updateFrom(geo.attributes.A);tE.updateFrom(geo.attributes.E);
  // lights, sorted by room
  const Ls=[],rng={};for(const k in b.roomLights){rng[k]=[Ls.length,b.roomLights[k].length];Ls.push(...b.roomLights[k])}const LW=Math.max(1,Ls.length),ld=new Float32Array(LW*8);Ls.forEach((l,i)=>{ld.set([l[0],l[1],l[2],l[3]],i*4);ld.set([l[4],l[5],l[6],l[7]],(LW+i)*4)});const tL=new T.DataTexture(ld,LW,2,T.RGBAFormat,T.FloatType);tL.needsUpdate=true;
  const rr=new Float32Array(64*4);for(const k in rng){const i=ext?0:Math.max(0,+k);rr.set([...rng[k],0,0],i*4)}
  let ne=0;const el=[];for(const k in em){rr[k*4+2]=ne;rr[k*4+3]=em[k].length;let A=0;for(const[a,d,e,ar,c]of em[k]){A+=ar;el.push(a.x,a.y,a.z,A,d.x,d.y,d.z,0,e.x,e.y,e.z,0,...c,0);ne++}}const eh=Math.max(1,Math.ceil(ne*4/2048)),ed=new Float32Array(2048*eh*4);ed.set(el);const tT=new T.DataTexture(ed,2048,eh,T.RGBAFormat,T.FloatType);tT.needsUpdate=true;const tR=new T.DataTexture(rr,64,1,T.RGBAFormat,T.FloatType);tR.needsUpdate=true;
  const passes=[];{const t=b.texels();passes.push({W:b.S,H:b.S,...t,kind:'lm'})}
  if(b.propVerts){const W=2048,H=Math.ceil(b.propVerts/W),pos=new Float32Array(W*H*4),nor=new Float32Array(W*H*4);let i=0;for(const m of ms){if(m.kind!='prop')continue;const P=m.geo.attributes.position,N=m.geo.attributes.normal,I=m.geo.index.array,C=P.count,sx=new Float32Array(C*4);const pa=P.array,na=N.array;const link=(a,c)=>{if(na[a*3]*na[c*3]+na[a*3+1]*na[c*3+1]+na[a*3+2]*na[c*3+2]<.9)return;sx[a*4]+=pa[c*3];sx[a*4+1]+=pa[c*3+1];sx[a*4+2]+=pa[c*3+2];sx[a*4+3]++};for(let q=0;q<I.length;q+=3)for(const[u,v]of[[0,1],[1,2],[2,0]]){link(I[q+u],I[q+v]);link(I[q+v],I[q+u])}const in_=(k,o)=>{const w=sx[k*4+3];if(!w)return 0;const d=[0,1,2].map(j=>sx[k*4+j]/w-pa[k*3+j]),l=Math.hypot(...d);return l<1e-5?0:d[o]*Math.min(.45,.07/l)};const rm=m.room>=1000?-1:Math.max(0,m.room);for(let k=0;k<P.count;k++,i++){pos.set([P.getX(k)+in_(k,0),P.getY(k)+in_(k,1),P.getZ(k)+in_(k,2),1],i*4);nor.set([N.getX(k),N.getY(k),N.getZ(k),ext?0:roomOf(P.getX(k)+N.getX(k)*.14,P.getZ(k)+N.getZ(k)*.14,rm)],i*4)}}passes.push({W,H,pos,nor,kind:'vx'})}
  for(const p of passes){const K=512,mk=a=>{const t=new T.DataTexture(a,K,K,T.RGBAFormat,T.FloatType);t.needsUpdate=true;return t};const bp=new Float32Array(K*K*4),bn=new Float32Array(K*K*4),xP=mk(bp),xN=mk(bn);
    const rt=new T.WebGLRenderTarget(K,K,{type:T.FloatType,minFilter:T.NearestFilter,magFilter:T.NearestFilter,depthBuffer:false});
    const mat=new T.ShaderMaterial({glslVersion:T.GLSL3,depthTest:false,depthWrite:false,transparent:true,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,blendSrcAlpha:T.OneFactor,blendDstAlpha:T.OneFactor,
      uniforms:{bvh:{value:bu},tA:{value:tA},tE:{value:tE},tP:{value:xP},tN:{value:xN},tL:{value:tL},tR:{value:tR},tT:{value:tT},seed:{value:0},sunD:{value:SUN},sunE:{value:new T.Vector3(...SUNE)}},
      vertexShader:`void main(){gl_Position=vec4(position.xy,0.,1.);}`,
      fragmentShader:`precision highp float;precision highp int;precision highp isampler2D;precision highp usampler2D;
#define SUND sunD
#define CLOUDK .35
${BVHShaderGLSL.common_functions}
${BVHShaderGLSL.bvh_struct_definitions}
${BVHShaderGLSL.bvh_ray_functions}
uniform BVH bvh;uniform sampler2D tA,tE,tP,tN,tL,tR,tT;uniform int seed;uniform vec3 sunD,sunE;out vec4 o;uvec4 st;
${SKY}
uint pcg(){st=st*1664525u+1013904223u;st.x+=st.y*st.w;st.y+=st.z*st.x;st.z+=st.x*st.y;st.w+=st.y*st.z;st^=st>>16u;st.x+=st.y*st.w;st.y+=st.z*st.x;st.z+=st.x*st.y;st.w+=st.y*st.z;return st.x;}
float rnd(){return float(pcg())/4294967296.;}
bool hit(vec3 p,vec3 d,out vec3 n,out uvec4 fi,out vec3 bc,out float side,out float t){return bvhIntersectFirstHit(bvh,p,d,fi,n,bc,side,t);}
vec3 cosd(vec3 n){float u=rnd()*6.2831853,z=rnd()*2.-1.,r=sqrt(1.-z*z);return normalize(n+vec3(r*cos(u),r*sin(u),z)*.9995);}
vec3 lights(vec3 p,vec3 n,float room){
#ifdef NOL
return vec3(0);
#endif
if(room<0.)return vec3(0);vec4 R=texelFetch(tR,ivec2(int(room),0),0);if(R.y<.5)return vec3(0);int i=int(R.x)+min(int(rnd()*R.y),int(R.y)-1);vec4 a=texelFetch(tL,ivec2(i,0),0),c=texelFetch(tL,ivec2(i,1),0);vec3 L=a.xyz+vec3(rnd()-.5,0.,rnd()-.5)*.06-p;float d=length(L);L/=d;float k=dot(n,L);if(k<=0.||L.y<=0.)return vec3(0);vec3 fn,bc;uvec4 f;float s,t;if(hit(p,L,fn,f,bc,s,t)&&t<d-.03)return vec3(0);return c.rgb*a.w*pow(L.y,c.w)*k/max(d*d,.04)*R.y;}
vec4 tt(int i){return texelFetch(tT,ivec2(i&2047,i>>11),0);}
float stripA(float room){if(room<0.)return 0.;vec4 R=texelFetch(tR,ivec2(int(room),0),0);return R.w<.5?0.:tt((int(R.z)+int(R.w)-1)*4).w;}
vec3 strips(vec3 p,vec3 n,float room){if(room<0.)return vec3(0);vec4 R=texelFetch(tR,ivec2(int(room),0),0);int c=int(R.w),s0=int(R.z);if(c<1)return vec3(0);float A=tt((s0+c-1)*4).w,x=rnd()*A;int lo=0,hi=c-1;for(int k=0;k<15;k++){if(lo>=hi)break;int m=(lo+hi)>>1;if(tt((s0+m)*4).w<x)lo=m+1;else hi=m;}
 int b=(s0+lo)*4;vec3 v=tt(b).xyz,e1=tt(b+1).xyz,e2=tt(b+2).xyz,Le=tt(b+3).rgb;float r1=sqrt(rnd()),r2=rnd();vec3 L=v+e1*r1*(1.-r2)+e2*r1*r2-p;float d=length(L);if(d<.002)return vec3(0);L/=d;float k=dot(n,L),kl=-dot(normalize(cross(e1,e2)),L);if(k<=0.||kl<=0.)return vec3(0);vec3 fn,bc;uvec4 f;float s,t;if(hit(p,L,fn,f,bc,s,t)&&t<d-.004)return vec3(0);float pl=d*d/(kl*A),pb=k/3.14159265;return Le*k/(pl+pb);}
vec3 sun(vec3 p,vec3 n){
#ifdef NOS
return vec3(0);
#endif
float k=dot(n,sunD);if(k<=0.)return vec3(0);vec3 fn,bc;uvec4 f;float s,t;vec3 d=normalize(sunD+(vec3(rnd(),rnd(),rnd())-.5)*.02);if(hit(p,d,fn,f,bc,s,t))return vec3(0);return sunE*k;}
void main(){ivec2 q=ivec2(gl_FragCoord.xy);vec4 P=texelFetch(tP,q,0);o=vec4(0);if(P.w>.5){vec4 N=texelFetch(tN,q,0);st=uvec4(q.x,q.y,seed,q.x*7+q.y*131+seed*977);pcg();
 vec3 sum=vec3(0);float ok=0.;
 for(int s=0;s<SPP;s++){vec3 p=P.xyz+N.xyz*.004,n=normalize(N.xyz);vec3 E=lights(p,n,N.w)+strips(p,n,N.w),th=vec3(3.14159265);bool bad=false;float rm=N.w;
  for(int b=0;b<BNC;b++){vec3 d=cosd(n),fn,bc;uvec4 f;float sd,t;
   if(!hit(p,d,fn,f,bc,sd,t)){E+=th*skyCol(d);break;}
   if(sd<0.&&b==0&&t<.12){bad=true;break;}
   vec4 A=texelFetch1D(tA,f.x),M=texelFetch1D(tE,f.x);float pb=dot(n,d)/3.14159265;p=p+d*t;n=sd<0.?-fn:fn;if(dot(n,d)>0.)n=-n;p+=n*.003;
   if(M.r+M.g>.5){float a=M.w==rm?stripA(rm):0.;if(sd>0.)E+=th*M.rgb*(a>0.?pb/(pb+t*t/(max(dot(n,-d),1e-4)*a)):1.);break;}
   if(M.r>0.)E+=th*M.rgb;
   rm=M.w;vec3 dl=sun(p,n)+lights(p,n,rm)+strips(p,n,rm);E+=th*A.rgb*dl/3.14159265;th*=A.rgb;if(max(th.r,th.g)<.05)break;}
  if(!bad){float em=max(E.r,E.g);sum+=em>14.?E*(14./em):E;ok+=1.;}}
 o=vec4(sum,ok);}}`,defines:{SPP:2,BNC:4}});
    const tri=new T.Mesh(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3)),mat);tri.frustumCulled=false;const sc=new T.Scene();sc.add(tri);const cam=new T.Camera();
    const H=p.kind=='lm'?Math.ceil(b.used*p.H):p.H;const gl=r.getContext(),T0=performance.now(),N=Math.max(16,spp/(p.kind=='vx'?8:2)|0),px=new Float32Array(4),out=new Float32Array(p.W*p.H*4),rd=new Float32Array(K*K*4);let th=64,lp=T0,ly=T0;r.setClearColor(0,0);
    for(let Y=0;Y<H;Y+=K)for(let X=0;X<p.W;X+=K){bp.fill(0);bn.fill(0);let any=0;const hh=Math.min(K,H-Y);for(let y=0;y<hh;y++){const a=((Y+y)*p.W+X)*4;bp.set(p.pos.subarray(a,a+K*4),y*K*4);bn.set(p.nor.subarray(a,a+K*4),y*K*4)}for(let i=3;i<bp.length;i+=4)if(bp[i]){any=1;break}if(!any)continue;xP.needsUpdate=xN.needsUpdate=true;
      rt.scissorTest=false;r.setRenderTarget(rt);r.clear();rt.scissorTest=true;
      for(let s=0;s<N;s++){mat.uniforms.seed.value=s+1+(X/K+Y/K*7)*1009;for(let y=0;y<hh;){const h=Math.min(th,hh-y),a=performance.now();rt.scissor.set(0,y,K,h);r.setRenderTarget(rt);r.render(sc,cam);r.readRenderTargetPixels(rt,0,0,1,1,px);const q=performance.now(),e=q-a;if(e>140)th=Math.max(8,th>>1);else if(e<45&&h==th)th=Math.min(K,th*2);y+=h;if(q-ly>400){await wait();ly=performance.now()}if(q-lp>10000){lp=q;log(`.. ${n} ${p.kind} block ${X},${Y} of ${H} pass ${s} th ${th} ${((q-T0)/1000)|0}s`)}if(gl.isContextLost())throw Error('graphics context lost')}}
      rt.scissorTest=false;r.readRenderTargetPixels(rt,0,0,K,K,rd);for(let y=0;y<hh;y++)out.set(rd.subarray(y*K*4,(y+1)*K*4),((Y+y)*p.W+X)*4)}
    log(`${name} ${p.kind} traced ${((performance.now()-T0)/1000)|0}s`);rt.dispose();xP.dispose();xN.dispose();
    let C=new Float32Array(p.W*p.H*3),ok=new Uint8Array(p.W*p.H);for(let i=0;i<ok.length;i++){const w=out[i*4+3];if(w>N*2*.35){ok[i]=1;for(let c=0;c<3;c++)C[i*3+c]=out[i*4+c]/w}}
    if(p.kind=='vx'){ // vertices buried in a neighbour take the light of the rest of their face
      for(let it=0;it<8;it++){const a=new Float32Array(ok.length*4);let miss=0,i0=0;for(const m of ms){if(m.kind!='prop')continue;const I=m.geo.index.array,N=m.geo.attributes.normal.array;for(let q=0;q<I.length;q+=3)for(const[u,v]of[[0,1],[1,2],[2,0],[1,0],[2,1],[0,2]]){const x=I[q+u],y=I[q+v],X=x+i0,Y=y+i0;if(ok[X]||!ok[Y])continue;const d=N[x*3]*N[y*3]+N[x*3+1]*N[y*3+1]+N[x*3+2]*N[y*3+2];if(d<(it<4?.8:-.2))continue;a[X*4]+=C[Y*3];a[X*4+1]+=C[Y*3+1];a[X*4+2]+=C[Y*3+2];a[X*4+3]++}i0+=m.geo.attributes.position.count}
        for(let i=0;i<b.propVerts;i++)if(!ok[i]&&a[i*4+3]){for(let c=0;c<3;c++)C[i*3+c]=a[i*4+c]/a[i*4+3];ok[i]=1}else if(!ok[i])miss++;if(it==7)log(name+' unlit vertices '+miss)}}
    if(p.kind=='lm'){ // two small edge-aware blurs inside each surface, then grow into invalid texels
      const W=p.W;const med=S=>{const O=S.slice(),q=[];for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){const i=y*W+x;if(!ok[i])continue;q.length=0;for(let v=-1;v<=1;v++)for(let u=-1;u<=1;u++){const k=i+v*W+u;if(ok[k]&&p.id[k]==p.id[i])q.push(k)}if(q.length<5)continue;q.sort((a,b)=>S[a*3+1]-S[b*3+1]);const m=q[q.length>>1],lo=S[q[1]*3+1],hi=S[q[q.length-2]*3+1],g=S[i*3+1];if(g<lo||g>hi){O[i*3]=S[m*3];O[i*3+1]=S[m*3+1];O[i*3+2]=S[m*3+2]}}return O};C=med(med(C));let pass=0;for(const st of[1,2,4,2,1]){const rng_=pass++<2?34:60;const D=C.slice();for(let y=2;y<H-2;y++)for(let x=2;x<W-2;x++){const i=y*W+x;if(!ok[i])continue;const l=C[i*3]+C[i*3+1]+C[i*3+2]+.02;let a=0,e=0,c=0,w=0;for(let v=-2;v<=2;v++)for(let u=-2;u<=2;u++){const xx=x+u*st,yy=y+v*st;if(xx<0||yy<0||xx>=W||yy>=p.H)continue;const k=yy*W+xx;if(!ok[k]||p.id[k]!=p.id[i])continue;const m=C[k*3]+C[k*3+1]+C[k*3+2]+.02,dl=Math.abs(m-l)/(m+l);const g=Math.exp(-(u*u+v*v)*.35-dl*dl*rng_);a+=C[k*3]*g;e+=C[k*3+1]*g;c+=C[k*3+2]*g;w+=g}D[i*3]=a/w;D[i*3+1]=e/w;D[i*3+2]=c/w}C=D}
      for(let it=0;it<14;it++){const D=C.slice(),O=ok.slice();for(let y=1;y<p.H-1;y++)for(let x=1;x<W-1;x++){const i=y*W+x;if(ok[i])continue;let w=0,a=0,e=0,c=0;for(const k of[i-1,i+1,i-W,i+W])if(ok[k]&&(p.id[i]<0||p.id[k]==p.id[i])){w++;a+=C[k*3];e+=C[k*3+1];c+=C[k*3+2]}if(w){D[i*3]=a/w;D[i*3+1]=e/w;D[i*3+2]=c/w;O[i]=1}}C=D;ok=O}}
    const enc=v=>Math.round(255*Math.sqrt(Math.min(1,Math.max(0,v)/MAXE)));let mean=0,cnt=0;
    if(p.kind=='lm'){const c=document.createElement('canvas');c.width=p.W;c.height=p.H;const g=c.getContext('2d'),im=g.createImageData(p.W,p.H);for(let i=0;i<p.W*p.H;i++){for(let k=0;k<3;k++)im.data[i*4+k]=Math.max(0,Math.min(255,Math.round(255*Math.sqrt(Math.min(1,C[i*3+k]/MAXE))+(p.id[i]>=0?Math.random()-.5:0))));im.data[i*4+3]=255;if(p.id[i]>=0){mean+=C[i*3+1];cnt++}}g.putImageData(im,0,0);const bl=await new Promise(f=>c.toBlob(f,'image/webp',.985));await fetch(`/src/bake/${name}.webp`,{method:'PUT',body:bl});log(`${name} lightmap saved ${(bl.size/1e6).toFixed(2)}MB mean ${(mean/cnt).toFixed(2)}`)}
    else{const u=new Uint8Array(b.propVerts*3);for(let i=0;i<b.propVerts;i++){for(let k=0;k<3;k++)u[i*3+k]=enc(C[i*3+k]);mean+=C[i*3+1]}await fetch(`/src/bake/${name}.bin`,{method:'PUT',body:u});log(`${name} vertices saved ${b.propVerts} mean ${(mean/b.propVerts).toFixed(2)}`)}}
  geo.dispose();bu.dispose?.();await wait()}
window.bake=async(list=ORDER,spp=256)=>{const e=r.debug;r.debug.onShaderError=(gl,p,v,f)=>log('SHADER '+gl.getShaderInfoLog(f));window.DONE=false;try{for(const n of list)await run(n,spp);log('ALL DONE')}catch(x){log('ERR '+x.stack)}window.DONE=true};
log('ready '+r.getContext().getParameter(r.getContext().getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL||7937));
