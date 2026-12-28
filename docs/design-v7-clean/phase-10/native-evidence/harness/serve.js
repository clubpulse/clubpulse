// Static server with SPA fallback for the scratch RN-web preview. Usage: node serve.js <dir> <port>
const http=require('http'),fs=require('fs'),path=require('path');
const [dir,port]=[process.argv[2],+process.argv[3]];
const types={'.js':'text/javascript','.html':'text/html','.png':'image/png','.ttf':'font/ttf','.json':'application/json','.css':'text/css'};
http.createServer((q,r)=>{let p=path.join(dir,decodeURIComponent(q.url.split('?')[0]));
 if(!fs.existsSync(p)||fs.statSync(p).isDirectory())p=path.join(dir,'index.html');
 r.writeHead(200,{'content-type':types[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(r);}).listen(port,'127.0.0.1');
