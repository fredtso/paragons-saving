const page='<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Paragons Membership</title><link rel="stylesheet" href="/style.css"><main><p class="eyebrow">PARAGONS · MEMBER REGISTRATION</p><h1>Request membership</h1><p>This is a new registration portal. It does not link to the original savings system, transfer balances, or accept payments.</p><p id="loading" role="status">Checking sign-in…</p><section id="guest" hidden><a class="button" href="/signin-with-chatgpt?return_to=%2F" target="_top">Sign in with ChatGPT</a><p>We never ask for or store your password.</p></section><section id="member" hidden><p>Signed in as <strong id="email"></strong>. <a href="/signout-with-chatgpt?return_to=%2F" target="_top">Sign out</a></p><p id="membership" role="status"></p><form id="request" hidden><label><input id="agree" type="checkbox" required> I agree to share my account email with the project administrator for membership review.</label><p>We keep your account identifier, email, request date and decision. You can remove your request and record here at any time.</p><button>Submit membership request</button></form><button id="remove" hidden>Remove my membership record</button></section><section id="admin" hidden><h2>Pending requests</h2><p>Only the project administrator can see this list.</p><div id="queue"></div></section></main><script src="/app.js" defer></script></html>';
const style='body{margin:0;padding:1rem;background:#edf3ee;color:#19352b;font:1rem/1.55 system-ui,sans-serif}main{max-width:36rem;margin:6vh auto;border-radius:1rem;background:white;padding:clamp(1rem,5vw,2rem);box-shadow:0 .5rem 3rem #19352b15}h1{font-size:clamp(1.8rem,5vw,2.6rem);line-height:1.15}.eyebrow{letter-spacing:.07em;color:#256448;font-weight:bold}button,.button{display:inline-block;font:inherit;background:#195843;color:white;padding:.55rem .9rem;border:0;border-radius:.5rem;text-decoration:none;cursor:pointer}button:disabled{opacity:.6}section{margin:1.4rem 0}#queue div{border-top:1px solid #b8cec2;padding:.6rem 0;overflow-wrap:anywhere}button+button{margin-left:.4rem}a{color:#14563c}';
function browserApp(){
 const $=id=>document.getElementById(id), status=$('loading');
 async function api(path, body){
  const r=await fetch(path,body===undefined?{}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  if(!r.ok)throw Error();return r.json();
 }
 const show=(id,on)=>{$(id).hidden=!on};
 async function render(){
  const x=await api('/api/me');status.textContent='';
  show('guest',!x.signedIn);show('member',x.signedIn);show('admin',x.admin===true);
  if(!x.signedIn)return;
  $('email').textContent=x.email;
  $('membership').textContent=({pending:'Request saved. Waiting for administrator review.',approved:'Membership approved.',declined:'Membership declined.'})[x.status]??'You haven’t requested membership yet.';
  show('request',!x.status);show('remove',!!x.status);
  if(x.admin){
   const {pending}=await api('/api/admin/pending'); const queue=$('queue');queue.replaceChildren();
   if(!pending.length)queue.textContent='No pending requests.';
   for(const p of pending){
    const row=document.createElement('div'), label=document.createElement('p');label.textContent=p.email;row.append(label);
    for(const [value,title] of [['approved','Approve'],['declined','Decline']]){
     const b=document.createElement('button');b.textContent=title;b.onclick=()=>{if(confirm(title+' this request?'))change('/api/admin/decide',{account:p.account,decision:value},b);};row.append(b);
    }
    queue.append(row);
   }
  }
 }
 async function change(url,body,b){b.disabled=true;try{await api(url,body);await render();}catch{status.textContent='Could not confirm the change. Reload the page to check the current status.';}finally{b.disabled=false;}}
 $('request').onsubmit=e=>{e.preventDefault();if($('agree').checked)change('/api/request',{consent:true},e.currentTarget.querySelector('button'));};
 $('remove').onclick=e=>{if(confirm('Remove your registration and its approval status?'))change('/api/remove',{},e.currentTarget);};
 render().catch(()=>{status.textContent='Could not load your membership status. Please reload.';});
}
const send=(body,status=200,type='application/json')=>new Response(type==='application/json'?JSON.stringify(body):body,{status,headers:{
 'Content-Type':type,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer',
 'Content-Security-Policy':"default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'self'"
}});
export default {async fetch(req,env){
 const url=new URL(req.url),p=url.pathname,m=req.method;
 const id=req.headers.get('oai-authenticated-user-id'),email=req.headers.get('oai-authenticated-user-email')?.trim().toLowerCase();
 const signed=!!(id&&email&&email.length<=254),admin=signed&&!!env.ADMIN_EMAIL&&email===env.ADMIN_EMAIL.toLowerCase();
 if(m==='GET'&&p==='/')return send(page,200,'text/html; charset=utf-8');
 if(m==='GET'&&p==='/style.css')return send(style,200,'text/css; charset=utf-8');
 if(m==='GET'&&p==='/app.js')return send('('+browserApp.toString()+')();',200,'text/javascript; charset=utf-8');
 if(m==='GET'&&p==='/api/me'&&!signed)return send({signedIn:false});
 if(!signed)return send({ok:false},401);
 if(p.startsWith('/api/admin/')&&!admin)return send({ok:false},403);
 try{
  const db=env.DB;
  if(m==='GET'&&p==='/api/me'){
   const row=await db.prepare('SELECT status FROM membership WHERE account=?').bind(id).first();
   return send({signedIn:true,email,admin,status:row?.status??null});
  }
  if(m==='GET'&&p==='/api/admin/pending'){
   const {results}=await db.prepare("SELECT account,email,submitted FROM membership WHERE status='pending' ORDER BY submitted LIMIT 100").all();
   return send({pending:results});
  }
  if(m!=='POST')return send({ok:false},404);
  if(req.headers.get('origin')!==url.origin)return send({ok:false},403);
  if(req.headers.get('content-type')?.split(';')[0]!=='application/json')return send({ok:false},415);
  if(!req.body)return send({ok:false},400);
  const reader=req.body.getReader(), decoder=new TextDecoder();let len=0, raw='';
  while(true){const {value,done}=await reader.read();if(done)break;len+=value.length;if(len>2048){await reader.cancel();return send({ok:false},413);}raw+=decoder.decode(value,{stream:true});}
  let body;try{body=JSON.parse(raw+decoder.decode());}catch{return send({ok:false},400);}
  if(p==='/api/request'){
   if(body?.consent!==true)return send({ok:false},422);
   await db.prepare("INSERT INTO membership(account,email,status,submitted) VALUES(?,?,'pending',?) ON CONFLICT(account) DO NOTHING").bind(id,email,new Date().toISOString()).run();
   return send({ok:true});
  }
  if(p==='/api/remove'){
   await db.prepare('DELETE FROM membership WHERE account=?').bind(id).run();return send({ok:true});
  }
  if(p==='/api/admin/decide'){
   if(!['approved','declined'].includes(body?.decision)||typeof body.account!=='string'||body.account.length>256)return send({ok:false},422);
   const row=await db.prepare("UPDATE membership SET status=?,decided=? WHERE account=? AND status='pending' RETURNING status").bind(body.decision,new Date().toISOString(),body.account).first();
   return row?send({ok:true}):send({ok:false},409);
  }
  return send({ok:false},404);
 }catch{return send({ok:false},503);}
}};
