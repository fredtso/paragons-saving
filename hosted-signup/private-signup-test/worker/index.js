const html = '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Paragons Signup Test</title><link rel="stylesheet" href="/style.css"><main><p class="label">PRIVATE TEST · NO REAL ACCOUNTS</p><h1>Paragons signup</h1><p>Save a fictional registration to the new database, then approve or decline it. No money moves and no password is collected.</p><form><label for="email">Fictional email</label><input id="email" type="email" value="member@example.test" required maxlength="95"><button>Save test signup</button></form><p id="result" role="status">No request checked yet.</p><fieldset disabled><legend>Decide the test request</legend><button id="approve">Approve</button> <button id="decline">Decline</button></fieldset></main><script src="/app.js" defer></script></html>';
const css = 'body{font:1rem/1.55 system-ui,sans-serif;background:#f0f4ee;color:#18342b;padding:1rem}main{max-width:31rem;margin:6vh auto;background:white;border-radius:1.1rem;padding:clamp(1rem,5vw,2rem);box-shadow:0 1rem 3rem #18342b18}h1{font-size:2rem;margin:.2rem 0}.label{font-weight:750;letter-spacing:.08em;color:#2b6451}label,input{display:block}input,button{font:inherit;padding:.6rem .8rem;border-radius:.5rem;margin:.4rem 0;border:1px solid #526c62}input{box-sizing:border-box;width:100%}button{background:#185645;color:white}button:disabled{opacity:.65}fieldset{border:1px solid #afc5bc;border-radius:.5rem}#result{min-height:2rem;overflow-wrap:anywhere}';
const js = "const form=document.querySelector('form'), field=document.querySelector('fieldset'), msg=document.querySelector('#result');let receipt=null,busy=false;async function call(path,data){if(busy)return;busy=true;form.querySelector('button').disabled=true;field.disabled=true;msg.textContent='Checking the database…';try{const r=await fetch(path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}), j=await r.json();if(!r.ok||!j.ok)throw Error();receipt=j.receipt;msg.textContent=({pending_approval:'Saved. Pending approval',approved:'Approved',declined:'Declined'}[j.status])+'. Receipt: '+receipt;field.disabled=j.status!=='pending_approval';}catch{msg.textContent='Could not confirm a save or decision. Use a fictional @example.test email and retry.';}finally{busy=false;form.querySelector('button').disabled=false;}} form.addEventListener('submit',e=>{e.preventDefault();call('/api/signup',{email:document.querySelector('#email').value});}); for(const action of ['approve','decline']) document.querySelector('#'+action).onclick=()=>call('/api/decide',{action,receipt});";
const response=(body,status=200,type='application/json')=>new Response(type==='application/json'?JSON.stringify(body):body,{status,headers:{'Content-Type':type,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; connect-src 'self'; script-src 'self'; style-src 'self'; base-uri 'none'; form-action 'self'"}});
export default {async fetch(req,env){
  const url=new URL(req.url);
  if(req.method==='GET'){
    if(url.pathname==='/')return response(html,200,'text/html; charset=utf-8');
    if(url.pathname==='/app.js')return response(js,200,'text/javascript; charset=utf-8');
    if(url.pathname==='/style.css')return response(css,200,'text/css; charset=utf-8');
  }
  if(req.method!=='POST'||!['/api/signup','/api/decide'].includes(url.pathname))return response({ok:false},404);
  if(req.headers.get('origin') && req.headers.get('origin')!==url.origin)return response({ok:false},403);
  if(req.headers.get('content-type')?.split(';')[0]!=='application/json')return response({ok:false},415);
  if(!req.body)return response({ok:false},400);
  const reader=req.body.getReader(), decoder=new TextDecoder();let count=0, raw='';
  while(true){const {value,done}=await reader.read();if(done)break;count+=value.length;if(count>2048){await reader.cancel();return response({ok:false},413);}raw+=decoder.decode(value,{stream:true});}
  let input;try{input=JSON.parse(raw+decoder.decode());}catch{return response({ok:false},400);}
  const user=req.headers.get('oai-authenticated-user-id');
  // The owner-private access gate protects service requests; no browser data shares the smoke scope.
  const scope=user ? 'visitor:'+user : 'deployment-smoke';
  try{
    if(url.pathname==='/api/signup'){
      const email=typeof input?.email==='string'?input.email.trim().toLowerCase():'';
      if(email.length>95||!/^[a-z0-9][a-z0-9._+-]*@example\.test$/.test(email)||(!user&&!/^qa-[0-9a-f]{12}@example\.test$/.test(email)))return response({ok:false},422);
      const created=await env.DB.prepare("INSERT INTO signup_requests(scope,email,receipt,status) VALUES (?,?,?,'pending_approval') ON CONFLICT(scope,email) DO NOTHING RETURNING receipt,status").bind(scope,email,crypto.randomUUID()).first();
      const record=created??await env.DB.prepare('SELECT receipt,status FROM signup_requests WHERE scope=? AND email=?').bind(scope,email).first();
      return record?response({ok:true,...record}):response({ok:false},503);
    }
    const status=input?.action==='approve'?'approved':input?.action==='decline'?'declined':null;
    if(!status||typeof input?.receipt!=='string'||!/^[0-9a-f-]{36}$/.test(input.receipt))return response({ok:false},422);
    const updated=await env.DB.prepare("UPDATE signup_requests SET status=? WHERE scope=? AND receipt=? AND status='pending_approval' RETURNING receipt,status").bind(status,scope,input.receipt).first();
    return updated?response({ok:true,...updated}):response({ok:false},409);
  }catch{return response({ok:false},503);}
}};
