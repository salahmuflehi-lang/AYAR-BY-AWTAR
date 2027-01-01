// Furniture positions read off the architect's plan (metres). Corner flats are mirrored the way the sheet mirrors them.
import {Kit} from './furn.js';
import {Pen,cyl} from './core.js';
import {PLAN} from './interior.js';
const inside=(r,x,z)=>{let c=false;const p=r.loops[0].map(e=>e.a);for(let i=0,j=p.length-1;i<p.length;j=i++)if(p[i][1]>z!=p[j][1]>z&&x<(p[j][0]-p[i][0])*(z-p[i][1])/(p[j][1]-p[i][1])+p[i][0])c=!c;return c};
const STAGE=['sofa','arm','coffee','side','rug','tv','bed','night','wardrobe','vanity','dining','plant','art','pendant','shelf','fridge','kitchen'];
// kitchens are handed over empty: water points, sockets and a floor drain
function bare(b,n,furn){if(furn)return;for(const r of PLAN[n].rooms){if(r.type!='kitchen')continue;const len=e=>Math.hypot(e.b[0]-e.a[0],e.b[1]-e.a[1]),e=r.loops[0].filter(e=>!e.o.length).sort((a,c)=>len(c)-len(a))[0],L=len(e),ux=(e.b[0]-e.a[0])/L,uz=(e.b[1]-e.a[1])/L;b.room=r.id;const p=new Pen(b,(e.a[0]+e.b[0])/2-uz*.005,0,(e.a[1]+e.b[1])/2+ux*.005,Math.atan2(-uz,ux));for(const s of[-1,1]){p.put(cyl(.022,.022,.006,14),'chrome',s*.07,.56,.002,Math.PI/2);p.put(cyl(.011,.013,.06,12),'chrome',s*.07,.56,.03,Math.PI/2);p.put(cyl(.018,.018,.022,12),'chrome',s*.07,.58,.05);p.box('plate',.086,.086,.01,s*L*.3,1.07,0,.003);p.box('linen',.03,.04,.004,s*L*.3,1.093,.006,.001)}p.put(cyl(.022,.022,.03,14),'black',0,.43,.012,Math.PI/2);p.box('plate',.086,.15,.01,.32,.52,0,.003);p.box('steel',.15,.006,.15,0,0,1.25,.001);p.box('black',.12,.002,.12,0,.006,1.25,.0005);p.box('steel',.09,.002,.09,0,.0075,1.25,.0005)}}
function kit(b,n,furn){const k=new Kit(b);k.ac=()=>{};if(!furn)for(const m of STAGE)k[m]=()=>{};const at=k.at.bind(k);k.at=(x,z,f,c)=>{let X=k.mx?27.52-x:x,Z=k.mz?26.52-z:z;const d={S:[0,.25],N:[0,-.25],E:[.25,0],W:[-.25,0]}[f],dx=k.mx?-d[0]:d[0],dz=k.mz?-d[1]:d[1];
  const r=PLAN[n].rooms.find(r=>inside(r,X+dx,Z+dz));b.room=r?r.id:-1;if(!r)(k.miss??=[]).push([x,z,f]);return at(x,z,f,c)};return k}
function corner(k,o){ // flats 2,3,5,6 in flat-2 coordinates
  k.sofa(2.65,9.4,'N',3.5);k.sofa(.22,7.35,'E',2.0,'fabA',0,['fabC','fabA']);k.tv(2.9,5.66,'S',1.9);k.rug(2.75,7.5,'S',3.1,2.1);k.coffee(2.75,7.5,'S',1.15);k.side(.6,9.0);k.side(4.8,8.95,false);k.plant(.6,6.05,1.6);k.art(7.0,7.66+.24,'S',.7,1.0);k.wardrobe(8.75,7.9,'S',1.4,2.3);k.ac(4.9,5.66,'S');
  if(o.six){k.bed(1.72,.24,'S',1.8);k.night(.42+.1,.24,'S');k.night(2.92,.24,'S');k.wardrobe(4.05,1.55,'W',2.4);k.vanity(1.95,3.72,'N',1.5);k.ac(3.3,.22,'S')}
  else{k.bed(.24,1.5,'E',1.8);k.night(.24,.46,'E');k.night(.24,2.62-.02,'E');k.wardrobe(1.45,3.72,'N',2.4);k.vanity(4.06,2.1,'W',1.5);k.ac(4.06,1.1,'W');k.art(4.08,3.0,'W',.5,.7,1.6,'art2')}
  k.basin(2.32,3.97,'S');k.wc(1.52,3.97,'S');k.shower(1.02,3.97,'S',.9,-1);
  k.wc(5.8,1.5,'W',1);k.basin(5.8,2.28,'W',1);k.shower(5.8,1.02,'W',.85,o.sh||1,1);
  k.bed(9.44,1.0,'W',1.15,'bed','fabD',1.95);k.bed(9.44,3.55,'W',1.15,'bed','fabD',1.95);k.night(9.44,2.27,'W');k.wardrobe(6.04,1.5,'E',2.1);k.rug(7.6,2.28,'E',1.1,2,'rugB');k.ac(6.04,1.5,'E');
  k.kitchen(7.72,4.43,'S',3.4,{sink:o.sk||.35,kettle:-1});k.kitchen(9.44,6.35,'W',2.5,{hob:o.hb||.3});k.fridge(8.2,7.63,'N');k.kitchen(6.03,5.65,'E',.66,{washer:0},false);
  const m=o.bal?1.1:0;k.sofa(o.six?3.12:2.9+m,9.68,'S',o.six?2.9:3.4,'fabB',0,['fabA','fabD']);k.sofa(2.9+m,13.13,'N',3.4,'fabB',0,['fabA','fabD']);if(!o.bal){k.sofa(.24,11.4,'E',2.1,'fabB',0,['fabA','fabD'])}k.side(o.six?1.32:.55+m,10.0);k.side(.55+m,12.8);if(!o.six)k.side(4.95+m*.9,10.0,false);k.side(4.95+m*.9,12.8,false);k.rug(2.9+m,11.4,'S',3,1.7,'rugB');k.coffee(2.9+m,11.4,'S',1.3);if(!o.six)k.tv(5.97,11.95,'W',1.5);k.ac(5.97,11.95,'W');
  k.basin(7.8,11.4,'W');k.wc(7.8,o.six?10.3:12.52,'W')} // washbasin in the hall, toilet behind the door
export function furnishTyp(b,furn){const k=kit(b,'typ',furn);
  for(const[mx,mz,o]of[[0,0,{}],[0,1,{}],[1,1,{bal:1}],[1,0,{bal:1,six:1}]]){k.mx=mx;k.mz=mz;corner(k,o)}k.mx=k.mz=false;
  // flat 1
  k.bed(13.63,1.0,'W',1.15,'bed','fabD',1.95);k.bed(13.63,3.55,'W',1.15,'bed','fabD',1.95);k.night(13.63,2.27,'W');k.wardrobe(9.73,1.65,'E',2.5);k.rug(11.8,2.28,'E',1.1,2,'rugB');k.ac(9.73,1.65,'E');
  k.bed(17.79,1.75,'W',1.8);k.night(17.79,.6,'W');k.night(17.79,2.9,'W');k.vanity(13.88,2.1,'E',1.5);k.wardrobe(16.55,4.18,'N',2.4);k.ac(13.88,1,'E');
  k.basin(11.66,5.87,'N',1);k.wc(12.35,5.87,'N',1);k.shower(12.85,5.87,'N',.9,-1,1);k.basin(15.72,5.87,'N');k.wc(16.5,5.87,'N');k.shower(17.0,5.87,'N',.9,-1);
  k.sofa(15.08,8.3,'W',2.2);k.sofa(13.0,10.08,'N',2.5);k.side(14.7,9.7);k.tv(12.5,6.13,'S',1.8);k.rug(12.7,8.15,'S',2.7,2);k.coffee(12.7,8.15);k.plant(11.0,9.75,1.5);k.ac(13.1,6.13,'S');k.wardrobe(11.58,10.9,'W',.95,2.3);k.art(9.73,7.8,'E',.9,1.2);
  k.kitchen(17.79,8.0,'W',3.4,{hob:-.25,kettle:-1.2});k.kitchen(16.7,10.06,'N',1.7,{sink:.1});k.fridge(17.35,6.13,'S');k.kitchen(15.36,8.9,'E',.66,{washer:0},false);
  // flat 4
  k.kitchen(9.73,17.0,'E',2.9,{hob:-.2,kettle:1});k.kitchen(10.85,15.5,'S',1.5,{sink:0});k.fridge(11.78-.03,15.5,'S');k.kitchen(9.73,19.0,'E',.66,{washer:0},false);
  k.sofa(12.43,17.1,'E',2.2);k.sofa(14.55,15.5,'S',2.3);k.side(12.8,15.85);k.tv(14.95,19.67,'N',1.8);k.rug(14.5,17.5,'S',2.7,2);k.coffee(14.5,17.5);k.plant(17.45,15.9+3.4,1.5);k.ac(14.9,19.67,'N');k.art(17.79,18,'W',.9,1.2);
  k.wardrobe(10.92,21.62,'S',2.3);k.bed(9.73,24.0,'E',1.7);k.night(9.73,22.9,'E');k.night(9.73,25.08,'E');k.vanity(13.63,23.3,'W',1.5);k.ac(13.63,24.5,'W');
  k.bed(13.88,22.3,'E',1.1,'bed','fabD',1.95);k.bed(13.88,24.6,'E',1.1,'bed','fabD',1.95);k.night(13.88,23.45,'E');k.wardrobe(17.79,24.0,'W',2.2);k.rug(15.8,23.45,'E',1,2,'rugB');k.ac(17.79,24,'W');
  for(const d of[0,4.17]){k.basin(11.78+d,21.34,'N',d);k.wc(11.0+d,21.34,'N',d);k.shower(10.5+d,21.34,'N',.9,1,d)}
  k.shelf(16.6,10.33,'S',1.2);k.plant(8.35,16.45,1.4);bare(b,'typ',furn);return k}
export function furnishRoof(b,furn){const k=kit(b,'roof',furn);
  for(const mx of[0,1]){k.mx=mx;const six=mx;
    k.sofa(.24,18.85,'E',2.2);k.sofa(.24,21.35,'E',2.2);k.sofa(2.75,17.1,'S',3.4);k.side(.6,17.45);k.side(.5,20.1,false);k.rug(2.9,20,'S',2.9,3.9);k.coffee(2.8,19,'E',1.2);k.coffee(2.8,21,'E',1.2);k.tv(5.79,21,'W',2.1);k.plant(5.35,22.6,1.8);k.plant(.6,22.65,1.7,1);k.ac(5.79,20,'W');
    k.sofa(7.5,4.33,'S',3.2,'fabB',0,['fabA','fabD']);k.tv(7.5,7.16,'N',1.8);k.rug(7.5,5.75,'S',2.8,1.3,'rugB');k.side(9.15,4.65);k.ac(7.5,7.16,'N');k.art(4.33,7.8,'E',1,1.4);k.art(4.33,11.5,'E',1,1.4,1.55,'art2');k.art(6.0-.24,9.0,'W',.8,1.1);
    k.trough(2.97,16.83,'N',1.75);k.wardrobe(7.03,16.78,'E',1.5);k.wardrobe(9.44,16.78,'W',1.5);
    k.bed(13.63,2.3,'W',2.0);k.night(13.63,1.0,'W');k.night(13.63,3.6,'W');k.vanity(9.73,2.1,'E',1.6);k.sofa(13.63,5.6,'W',1.8,'fabB',2);k.arm(12.2,6.85,'N');k.side(13.3,4.45,false);k.rug(11.7,2.3,'E',2.6,2.4);k.ac(9.73,1,'E');k.plant(10.05,4.7,1.5);k.art(9.73,3.9,'E',.7,1);
    k.wardrobe(9.73,8.75,'E',2.5);k.basin(13.48,7.82,'W');k.wc(13.48,8.6,'W');k.shower(13.48,9.1,'W',.9,-1);
    if(six){k.bed(1.72,.24,'S',1.8);k.night(.52,.24,'S');k.night(2.92,.24,'S');k.wardrobe(4.05,1.35,'W',2.2);k.vanity(1.95,3.72,'N',1.5);k.ac(3.3,.22,'S')}
    else{k.bed(.24,1.5,'E',1.8);k.night(.24,.46,'E');k.night(.24,2.6,'E');k.wardrobe(1.45,3.72,'N',2.3);k.vanity(4.06,2.1,'W',1.5);k.ac(4.06,1,'W')}
    k.bed(9.44,1.5,'W',1.8);k.night(9.44,.46,'W');k.night(9.44,2.6,'W');k.vanity(6.03,1.5,'E',1.5);k.wardrobe(8.2,4.06,'N',2.4);k.ac(6.03,.7,'E');
    k.wardrobe(1.45,5.65,'S',2.4);k.bed(1.0,9.43,'N',1.15,'bed','fabD',1.95);k.bed(3.3,9.43,'N',1.15,'bed','fabD',1.95);k.night(2.15,9.43,'N');k.rug(2.15,8,'S',.9,1.7,'rugB');k.ac(4.06,7.5,'W');
    k.sofa(.24,12.1,'E',3.2,'fabA',0,['fabD','fabC']);k.sofa(4.06,11.8,'W',2.7,'fabA',0,['fabD','fabC']);k.sofa(2.15,9.7,'S',2.1,'fabA',0,['fabD','fabC']);k.side(.55,10.05);k.side(3.75,10.05);k.rug(2.15,12,'E',3,1.6);k.coffee(2.15,12,'E',1.3);k.tv(1.6,15.02,'N',1.6);k.ac(1.6,15.02,'N');
    k.basin(1.35,16.83,'N');k.wc(.24,16.0,'E');k.basin(2.32,3.97,'S');k.wc(1.52,3.97,'S');k.shower(1.02,3.97,'S',.9,-1);k.wc(5.78,1.5,'W',1);k.basin(5.78,2.28,'W',1);k.shower(5.78,1.02,'W',.85,1,1);
    k.kitchen(7.72,7.43,'S',3.4,{hob:.05,kettle:1.2});k.kitchen(6.03,9.0,'E',1.9,{sink:0});k.kitchen(8.1,11.94,'N',2.6,{kettle:.4},false);k.fridge(9.44,9.5,'W');k.kitchen(11.15,10.33,'S',.66,{washer:0},false);
    k.bed(8.4,12.68,'W',.85,'bed','fabC',1.85);k.wc(9.0,12.2,'S');
    k.dining(7.72,20.9,'E',2.3);k.rug(7.72,20.9,'E',3.2,2.3,'rugB');k.pendant(7.72,20.9,2.05,.5);k.art(6.03,20.2,'E',1.2,.9,1.55,'art2');k.ac(6.03,21.6,'E');
    k.sofa(9.73,21.1,'E',3.1,'fabB',0,['fabA','fabD']);k.sofa(13.63,21.1,'W',3.1,'fabB',0,['fabA','fabD']);k.side(10.05,19.15);k.side(13.3,19.15);k.rug(11.68,21,'E',3,1.7);k.coffee(11.68,21,'E',1.4);k.tv(12.3,17.93,'S',1.7);k.ac(12.3,17.93,'S');k.plant(10.1,23.2,1.6);k.plant(13.25,23.2,1.6);
    k.basin(13.63,17.15,'W');k.wc(13.5,15.9,'W')}
  k.mx=false;bare(b,'roof',furn);if(furn)k.col.push(...terrace(b,0).col.map(c=>(c[4]=0,c)));return k}
export function terrace(b,y){const k=new Kit(b,y);for(const mx of[0,1]){k.mx=mx;b.room=mx?25:8;k.sofa(1.9,25.9,'N',2.4,'linen',0,['fabC','fabB']);k.sofa(.42,24.3,'E',1.5,'linen',2,['fabC','fabB']);k.coffee(2.2,24.3,'S',1.0);k.plant(.75,25.4,1.5,1);k.plant(3.5,25.95,1.3,1);k.plant(9.1,25.95,1.6,1);k.plant(9.95,24.3,1.3,1);k.plant(13.3,26.0,1.3,1);
    const p=k.at(6.7,24.9,'S',[-.45,-.45,.45,.45]);p.box('oak',.9,.04,.9,0,.71,0,.01);for(const a of[-1,1])for(const c of[-1,1])p.box('black',.04,.71,.04,a*.38,0,c*.38,.003);for(const[a,c,r]of[[-.72,0,Math.PI/2],[.72,0,-Math.PI/2]])k.chair(p,a,0,c,r,'fabC')}return k}
