// pictures of the furnished rooms: argv[4] = JSON list of [name,level,roomId]
for(let i=0;i<120&&!(await J('window.READY||0'));i++)await zz(300);
await J(`window.FR=0;document.querySelector('#hint').style.display='none';void APP.furn(true).then(()=>window.FR=1)`);for(let i=0;i<60&&!(await J('window.FR'));i++)await zz(300);await zz(900);
for(const[n,l,id]of JSON.parse(process.argv[4])){await J(`(()=>{const s=APP.spotIn(${l},${id});APP.view(${l},s[0],s[1],s[2],-.08);return 1})()`);await zz(350);const s=await S('Page.captureScreenshot',{format:'jpeg',quality:82});fs.writeFileSync('build/shots/'+n+'.jpg',Buffer.from(s.data,'base64'))}
