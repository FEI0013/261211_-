'use strict';
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const rootArg=process.argv[2],port=Number(process.argv[3]||50127);
if(!rootArg||!path.isAbsolute(rootArg)||!Number.isInteger(port)||port<1024||port>65535)throw Error('用法：node serve-release.cjs <绝对静态目录> [端口]');
const root=fs.realpathSync(rootArg);
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.svg':'image/svg+xml','.woff2':'font/woff2','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.map':'application/json'};
http.createServer((req,res)=>{
 if(!['GET','HEAD'].includes(req.method)){res.writeHead(405).end();return}
 let name;try{name=decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname)}catch{res.writeHead(400).end();return}
 if(name==='/_component_health'){try{const manifest=JSON.parse(fs.readFileSync(path.join(root,'release-manifest.json'),'utf8'));res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'}).end(JSON.stringify({runId:manifest.runId,componentTree:manifest.componentTree}))}catch{res.writeHead(503).end()}return}
 let file;try{file=fs.realpathSync(path.join(root,name==='/'?'index.html':name));if(!file.startsWith(root+path.sep)||!fs.statSync(file).isFile())throw Error('invalid')}catch{res.writeHead(404).end();return}
 res.writeHead(200,{'Content-Type':mime[path.extname(file).toLowerCase()]||'application/octet-stream','Cache-Control':'no-cache','X-Content-Type-Options':'nosniff'});
 if(req.method==='HEAD')res.end();else fs.createReadStream(file).on('error',()=>res.destroy()).pipe(res);
}).listen(port,'127.0.0.1',()=>console.log('组件中心独立服务：http://127.0.0.1:'+port+'/'));
