for(let i=0;i<40&&!(await J('!!window.bake'));i++)await zz(300);
const a=process.argv[4].split(','),spp=+process.argv[5];if(process.argv[6])await J('window.PROF=1');await J(`void window.bake(${JSON.stringify(a)},${spp})`);let n=0;
for(;;){const L=JSON.parse(await J('JSON.stringify(window.LOG)'));for(;n<L.length;n++)console.log(L[n]);if(await J('window.DONE===true'))break;await zz(1000)}
