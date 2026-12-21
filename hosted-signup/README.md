# Hosted Paragons signup releases

This directory contains the Worker and database migrations for two separate
deployments. It excludes database contents, site IDs, credentials and the
configured administrator email. The original Apps Script is not used.

- `private-signup-test/`: fictional signup demo. Deploy only as an owner-private
  site. It accepts only sample addresses; it must not be made public.
- `member-registration/`: real requests via platform-provided ChatGPT sign-in.
  The portal allows public landing-page access but requires sign-in for applications.
  Approvals are restricted to the verified administrator. No payments or balances.

## Deploy in ChatGPT Sites

Use a Cloudflare Worker Site with its own D1 database. For each deployment, copy
the hosting template to `.openai/hosting.json`, set its distinct project ID,
and retain binding `DB`. Package the matching `worker/index.js` as
`dist/server/index.js` and include its ordered `drizzle/` schema migrations
in the build. For member registration, set `ADMIN_EMAIL` privately in the Site's
runtime configuration, never in this repository. Deploy privately, test access
and approval roles, then enable the intended audience. Do not use client-supplied
identity headers on other hosting: this Worker assumes the Sites sign-in layer
supplies and protects those headers.
