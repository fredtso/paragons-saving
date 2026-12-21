import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { once } from 'node:events';
import { makeServer } from './server.mjs';
import { open,decide } from './store.mjs';

async function start(db){
  const s=makeServer(db).listen(0,'127.0.0.1');
  await once(s,'listening');
  return {s,url:'http://127.0.0.1:'+s.address().port};
}
const stop=s=>new Promise(resolve=>s.close(resolve));
const sample={name:'Sample Member',email:'sample@example.test',accepted:true};
const post=(url,payload,headers={})=>fetch(url+'/api/signup',{method:'POST',
  headers:{'Content-Type':'application/json',...headers},body:JSON.stringify(payload)});

test('real HTTP signup saves once, survives a server restart, and returns the decision',async()=>{
  const dir=mkdtempSync(join(tmpdir(),'signup-'));
  const file=join(dir,'test.sqlite');
  let db=open(file), active;
  try {
    active=await start(db);
    assert.match(await (await fetch(active.url)).text(),/Savings signup/);
    for(const bad of [{...sample,email:'real@somewhere.com'},{...sample,accepted:false}]){
      assert.equal((await post(active.url,bad)).status,422);
    }
    assert.equal((await post(active.url,sample,{Origin:'https://other.test'})).status,403);
    assert.equal((await post(active.url,{...sample,name:'a'.repeat(5000)})).status,413);
    const results=await Promise.all([post(active.url,sample),post(active.url,{...sample,email:' SAMPLE@EXAMPLE.TEST '})]);
    assert.ok(results.every(r=>r.status===200));
    const [one,two]=await Promise.all(results.map(r=>r.json()));
    assert.equal(one.status,'pending_approval');
    assert.deepEqual(one,two);
    assert.equal(db.prepare('SELECT count(*) AS n FROM requests').get().n,1);
    await stop(active.s); active=undefined;
    db.close(); db=open(file);
    assert.equal(db.prepare('SELECT count(*) AS n FROM requests').get().n,1);
    assert.equal(decide(db,one.receipt,'approve'),true);
    assert.equal(decide(db,one.receipt,'decline'),false);
    active=await start(db);
    const retry=await (await post(active.url,sample)).json();
    assert.deepEqual(retry,{ok:true,status:'approved',receipt:one.receipt});
  } finally {
    if(active)await stop(active.s);
    db.close(); rmSync(dir,{recursive:true,force:true});
  }
});
test('unavailable datastore cannot produce a success response',async()=>{
  const db=open(':memory:');
  const {s,url}=await start(db);
  try {
    db.close();
    const response=await post(url,sample);
    assert.equal(response.status,503);
    assert.deepEqual(await response.json(),{ok:false});
  } finally {await stop(s);}
});
