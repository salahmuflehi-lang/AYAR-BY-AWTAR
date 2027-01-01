// walks the building with the real movement code and reports what goes wrong
for(let i=0;i<120&&!(await J('window.READY||0'));i++)await zz(300);
await J(`void (async()=>{const A=APP,P=A.P;window.MANUAL=1;const out=[];const K=(c,t)=>dispatchEvent(new KeyboardEvent(t,{code:c}));
const inp=(p,x,z)=>{let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++)if(p[i][1]>z!=p[j][1]>z&&x<(p[j][0]-p[i][0])*(z-p[i][1])/(p[j][1]-p[i][1])+p[i][0])c=!c;return c};
const where=()=>{const F=A.PLAN[['gnd','typ','typ','typ','typ','roof','top'][P.lev]];const r=F.rooms.find(r=>inp(r.loops[0].map(e=>e.a),P.x,P.z));return r?r.type+r.id:'out'};
const put=(l,x,z,yaw)=>{A.setLevel(l);P.x=x;P.z=z;P.yaw=yaw;P.y=l*3.6;P.vx=P.vz=0;A.look()};
const walk=(s)=>{K('KeyW','keydown');for(let i=0;i<s*60;i++)A.update(1/60);K('KeyW','keyup');for(let i=0;i<20;i++)A.update(1/60)};
const to=(x,z,s=12)=>{let st=0;for(let i=0;i<s*60;i++){const dx=x-P.x,dz=z-P.z;if(Math.hypot(dx,dz)<.15)break;P.yaw=Math.atan2(-dx,-dz);K('KeyW','keydown');A.update(1/60)}K('KeyW','keyup');for(let i=0;i<10;i++)A.update(1/60);return Math.hypot(x-P.x,z-P.z)<.4};
// 1 street -> lobby -> stairs to floor 1
put(0,14.6,30,0);out.push(['street>entrance',to(14.6,24.4),where()]);out.push(['into lobby',to(14.6,24.2)&&to(14.6,20),where()]);
out.push(['to stair',to(15.1,15.2)&&to(15.1,13.9),where(),+P.y.toFixed(2)]);out.push(['up 1',to(15.1,10.9)&&to(12.4,10.9)&&to(12.4,14.2),where(),P.lev,+P.y.toFixed(2)]);
out.push(['up 2',to(15.1,14.3)&&to(15.1,10.9)&&to(12.4,10.9)&&to(12.4,14.2),where(),P.lev,+P.y.toFixed(2)]);
out.push(['down 1',to(12.4,10.9)&&to(15.1,10.9)&&to(15.1,14.2),where(),P.lev,+P.y.toFixed(2)]);
let l=P.lev;for(let k=l;k<6;k++){to(15.1,14.3);to(15.1,10.9);to(12.4,10.9);to(12.4,14.2)}out.push(['up to roof',where(),P.lev,+P.y.toFixed(2)]);
// 2 every door: cross it from both sides
const bad=[];let n=0;for(const[l,g]of[[2,'typ'],[5,'roof'],[6,'top']]){A.setLevel(l);for(const d of A.G[g].doors){for(const s of[-1,1]){const cx=d.c[0],cz=d.c[1],vx=d.v[0]*s,vz=d.v[1]*s;put(l,cx-vx*.65,cz-vz*.65,0);A.push();const a=where();to(cx+vx*.7,cz+vz*.7,4);n++;const q=(P.x-cx)*vx+(P.z-cz)*vz;if(q<.3)bad.push([g,d.i,s,a,where(),+q.toFixed(2)])}}}out.push(['doors crossed',n,'failed',bad]);
// 3 run at walls from each room in 8 directions; must stay inside the building
const esc=[];for(const[l,g]of[[2,'typ'],[5,'roof']]){for(const r of A.PLAN[g].rooms){const s=A.spotIn(l,r.id);if(!s){esc.push([g,r.id,r.type,'no place to stand']);continue}for(let a=0;a<6;a++){put(l,s[0],s[1],a*1.047);A.push();K('ShiftLeft','keydown');walk(1.6);K('ShiftLeft','keyup');if(where()=='out'&&!A.G[g].doors.some(d=>Math.hypot(d.c[0]-P.x,d.c[1]-P.z)<.8))esc.push([g,r.type+r.id,a,+P.x.toFixed(2),+P.z.toFixed(2)])}}}out.push(['escapes',esc.slice(0,20),esc.length]);
// 4 menu buttons all work
const M=[];const bs=[...document.querySelectorAll('#list button')];for(const b of bs){b.click();await new Promise(r=>setTimeout(r,420));M.push(b.querySelector('b')?.textContent+':'+P.lev+where())}out.push(['menu',M]);
return out})().then(r=>window.RES=JSON.stringify(r),e=>window.RES='ERR '+e.stack)`);for(let i=0;i<300;i++){const r=await J('window.RES||0');if(r){console.log(r.replace(/\],\[/g,'],\n['));break}await zz(300)}
