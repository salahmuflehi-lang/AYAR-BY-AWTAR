// Every baked light group, built the same way by the baker and the app.
import {Builder,PITCH} from './core.js';
import {shell,stairs,PLAN} from './interior.js';
import {furnishTyp,furnishRoof} from './layout.js';
import {building,ground,city,lobbyDecor} from './exterior.js';
export const ORDER=['typ','roof','gnd','top','ext','typF','roofF']; // F = the same floor with staged furniture
export const STAIRROOM={typ:20,roof:2,gnd:0,top:0,typF:20,roofF:2};PLAN.typF=PLAN.typ;PLAN.roofF=PLAN.roof;
export function group(g){const furn=g.endsWith('F'),n=g.replace('F','');let b,i={},k={col:[]};
  if(n=='typ'){b=new Builder(n,2048,.05);i=shell(b,n,{furn});flight(b,20);k=furnishTyp(b,furn)}
  if(n=='roof'){b=new Builder(n,2048,.05);i=shell(b,n,{furn});flight(b,2);k=furnishRoof(b,furn)}
  if(n=='gnd'){b=new Builder(n,1024,.05);i=shell(b,n);flight(b,0,1);k=lobbyDecor(b)}
  if(n=='top'){b=new Builder(n,512,.06);i=shell(b,n,{lifts:false})}
  if(n=='ext'){b=new Builder(n,2048,.085);i=building(b);i.gnd=ground(b);city(b);i.blds=b.blds||[]}
  b.pack();return{b,info:i,col:k.col}}
function flight(b,room,glass){const o=b.prop.bind(b);b.prop=(g,m,x)=>{const r=b.room;b.room=room;o(g,m,x);b.room=r};stairs(b,0,glass);b.prop=o}
export {PLAN};
