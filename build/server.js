// dev server: static files + PUT to save baked light
const http=require('http'),fs=require('fs'),path=require('path'),root=path.resolve(__dirname,'..');
const M={'.html':'text/html; charset=utf-8','.js':'text/javascript','.json':'application/json','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.bin':'application/octet-stream'};
http.createServer((q,r)=>{const p=path.join(root,decodeURIComponent(q.url.split('?')[0]));if(!p.startsWith(root)){r.writeHead(403);return r.end()}
 if(q.method=='PUT'){if(!/^[\\/](src[\\/]bake|build)[\\/][\w.-]+$/.test(p.slice(root.length))){r.writeHead(403);return r.end()}fs.mkdirSync(path.dirname(p),{recursive:true});return q.pipe(fs.createWriteStream(p)).on('finish',()=>r.end('ok'))}
 fs.readFile(p,(e,d)=>{if(e){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':M[path.extname(p)]||'application/octet-stream','cache-control':'no-store'});r.end(d)})}).listen(5119,'127.0.0.1',()=>console.log('http://127.0.0.1:5119'));
