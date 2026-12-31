import http from 'node:http';
import { createReadStream, statSync } from 'node:fs';
import { resolve, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
const root=fileURLToPath(new URL('../Frontend/dist/',import.meta.url));
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.jpg':'image/jpeg','.avif':'image/avif','.svg':'image/svg+xml','.ico':'image/x-icon','.woff2':'font/woff2','.json':'application/json'};
http.createServer((req,res)=>{
 try{
   const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
   if(pathname.startsWith('/api/')){
     const upstream=http.request({host:'127.0.0.1',port:Number(process.env.ERP_API_PORT||5000),path:req.url,method:req.method,headers:req.headers},r=>{res.writeHead(r.statusCode,r.headers);r.pipe(res);});
     upstream.on('error',()=>{res.writeHead(503,{'Content-Type':'application/json'});res.end(JSON.stringify({message:'ERP API is starting. Try again shortly.'}));});
     req.pipe(upstream);return;
   }
   let file=resolve(root,'.'+pathname);
   if(file!==resolve(root) && !file.startsWith(resolve(root)+sep)){res.writeHead(403).end();return;}
   try{if(!statSync(file).isFile())file=resolve(root,'index.html');}catch{file=resolve(root,'index.html');}
   const s=statSync(file); res.writeHead(200,{'Content-Type':types[extname(file)]||'application/octet-stream','Content-Length':s.size,'Cache-Control':'no-cache'});
   if(req.method==='HEAD')res.end();else createReadStream(file).pipe(res);
 }catch(e){res.writeHead(404).end('Frontend build unavailable. Run npm run build in Frontend.');}
}).listen(Number(process.env.PORT||5173),process.env.ERP_PREVIEW_BIND||'127.0.0.1',()=>console.log('ERP frontend: http://127.0.0.1:5173'));
