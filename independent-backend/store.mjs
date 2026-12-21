import { DatabaseSync } from 'node:sqlite';
import { randomUUID } from 'node:crypto';
export function open(path) {
  const db = new DatabaseSync(path);
  db.exec(`PRAGMA busy_timeout=5000;
  CREATE TABLE IF NOT EXISTS requests (
    id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE, name TEXT NOT NULL,
    status TEXT NOT NULL CHECK(status IN ('pending_approval','approved','declined')),
    created_at TEXT NOT NULL, decided_at TEXT
  ) STRICT;`);
  return db;
}
export function register(db,input) {
  const name = typeof input?.name === 'string' ? input.name.trim() : '';
  const email = typeof input?.email === 'string' ? input.email.trim().toLowerCase() : '';
  if (!name || name.length > 100 || /[\u0000-\u001f\u007f]/.test(name) ||
      email.length > 100 || !/^[a-z0-9][a-z0-9._+-]*@example\.test$/.test(email) ||
      input.accepted !== true) return null;
  db.prepare(`INSERT INTO requests (id,email,name,status,created_at)
    VALUES (?,?,?,'pending_approval',?) ON CONFLICT(email) DO NOTHING`)
    .run(randomUUID(),email,name,new Date().toISOString());
  const row = db.prepare('SELECT id,status FROM requests WHERE email=?').get(email);
  return {ok:true, status:row.status, receipt:row.id};
}
export function decide(db,id,action) {
  const status = {approve:'approved',decline:'declined'}[action];
  if (!['approved','declined'].includes(status)) return false;
  return db.prepare("UPDATE requests SET status=?, decided_at=? WHERE id=? AND status='pending_approval'")
    .run(status,new Date().toISOString(),id).changes === 1;
}
