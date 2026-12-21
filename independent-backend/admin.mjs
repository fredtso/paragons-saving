import { open, decide } from './store.mjs';
const [action,id]=process.argv.slice(2);
if (action!=='list' && (!['approve','decline'].includes(action) || !id)) {
  console.error('Use: npm run admin -- list | approve RECEIPT | decline RECEIPT');
  process.exit(1);
}
process.umask(0o077);
const db=open(process.env.SAVINGS_DB??'savings-local.sqlite');
if (action==='list') console.table(db.prepare('SELECT * FROM requests ORDER BY created_at DESC').all());
else if (!decide(db,id,action)) { console.error('No pending request with that receipt.'); process.exitCode=1; }
else console.log('Decision saved.');
db.close();
