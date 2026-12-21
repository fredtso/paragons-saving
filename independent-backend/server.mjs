import http from 'node:http';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { open, register } from './store.mjs';
const files = {
  '/':['text/html; charset=utf-8',readFileSync(new URL('./index.html',import.meta.url))],
  '/app.js':['text/javascript; charset=utf-8',readFileSync(new URL('./app.js',import.meta.url))]
};
export function makeServer(db) {
  return http.createServer(async (req,res)=>{
    const send=(status,type,body)=>{
      res.writeHead(status,{'Content-Type':type,'Cache-Control':'no-store',
        'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer',
        'Content-Security-Policy':"default-src 'none'; script-src 'self'; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'"});
      res.end(body);
    };
    const json=(code,body)=>send(code,'application/json',JSON.stringify(body));
    const validHost=/^(?:127\.0\.0\.1|localhost)(?::\d{1,5})?$/.test(req.headers.host??'');
    if (!validHost) return json(403,{ok:false});
    if (req.method==='GET' && Object.hasOwn(files,req.url)) return send(200,...files[req.url]);
    if (req.method!=='POST' || req.url!=='/api/signup') return json(404,{ok:false});
    if (req.headers.origin && req.headers.origin!==`http://${req.headers.host}`) return json(403,{ok:false});
    if (req.headers['content-type']?.split(';')[0]!=='application/json') return json(415,{ok:false});
    const chunks=[]; let size=0;
    try {
      for await (const chunk of req) {
        size+=chunk.length;
        if(size>4096) {json(413,{ok:false}); return;}
        chunks.push(chunk);
      }
    } catch { return; }
    let input;
    try { input=JSON.parse(Buffer.concat(chunks).toString('utf8')); }
    catch { return json(400,{ok:false}); }
    try {
      const result=register(db,input);
      return result ? json(200,result) : json(422,{ok:false});
    } catch { return json(503,{ok:false}); }
  });
}
if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  process.umask(0o077);
  const port=Number(process.env.PORT??3000);
  const db=open(process.env.SAVINGS_DB??'savings-local.sqlite');
  makeServer(db).listen(port,'127.0.0.1',()=>console.log(`Open http://127.0.0.1:${port}`));
}
