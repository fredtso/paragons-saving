# Independent savings signup

A fresh, private signup backend. Nothing depends on the original Apps Script,
owners, or datastore. Registration is only confirmed after the SQLite write,
and an email retry returns the same receipt. This runs locally with Node 24+,
requires no account or dependency install, and accepts only fictional emails.

1. Run `npm start`, then open http://127.0.0.1:3000.
2. Submit the sample account. Run `npm run admin -- list` to verify the
   persisted request, or `npm run admin -- approve RECEIPT` (or `decline`).
3. Restart the server and submit again to see the same receipt and status.
   Run `npm test` to check the workflow automatically.

The local database is ignored by Git. This is a working private signup and
approval workflow, not a live savings system: there is no member login, real
data, public service, payments, or migration. Before opening it to members,
add managed identity, an authorized administrator interface, abuse protection,
private backups and HTTPS. Do not expose the local test server on the Internet.
