# Paragons Saving

A static **demo** of a member savings dashboard. All records are fictional. There is no sign-in, backend, data collection, live balance, payment or withdrawal request. Deposits and withdrawals only change the sample ledger in the current page; reload or choose **Reset demo** to restore it.

## Try it locally

```sh
python3 -m http.server 8000
```

Open http://localhost:8000/ and choose **Open the demo dashboard**. Use fictional whole-UGX amounts. The ES modules are served over HTTP rather than opened directly as files.

```sh
node --test ledger.test.mjs
```

## Before enabling real accounts

The earlier static app's external service was not tested or changed. This demo intentionally removes those calls and the credential forms. The earlier sign-in flow is not suitable for real accounts and should not be re-enabled.

Real accounts need a separately reviewed backend with established authentication, server-side authorization for each account and operation, a verified ledger and audit trail, and documented recovery and privacy procedures. Review the old endpoint and deployment with the service owner before any real use. This branch is not a migration or production launch.
