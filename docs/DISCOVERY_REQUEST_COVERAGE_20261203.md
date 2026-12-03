# Independent request coverage ? 3 December 2026

The absence of consented Google Analytics session rows does **not** establish
that nobody encountered Agent Shop. This read-only workflow records
independent aggregate Cloudflare Worker request/error counts for a fixed
UTC window without changing consent, adding cookies, logging IP addresses,
fingerprinting browsers, or exposing raw referrers.

- Cloudflare Workers Analytics GraphQL uses script "agent-shop" and an
  exact scoped account. The result counts **Worker invocations**, including
  automated crawlers, repeated visitors, static resources and other requests.
  It does **not** count unique humans, assistant citations, customers or
  sales. Requests blocked before reaching the Worker are excluded.
- The existing separate Google Analytics Data API stream 16129921164
  only measures sessions when the visitor consented. A comparison may be
  imported via an aggregate-only JSON file. A response with zero session
  rows is labelled "no_rows_returned", sessions null, not zero visitors.
- Both streams must use the same start/end UTC dates and GA4 host. Their
  counts are different units and must never be subtracted or converted
  into a visitor conversion rate.
- Provider errors, missing rows, malformed shapes and negative counters
  fail closed. No provider body, bearer token or customer details are
  ever emitted by the observation script.

Run with the existing owner credential file (the path is an environment
variable, not a token in a shell argument):

    AGENT_SHOP_MANAGED_CREDENTIAL_FILE=/path/to/owner-scoped-agent-shop.env       node scripts/report-discovery-request-coverage.mjs       --start 2026-11-25 --end 2026-12-03

The end UTC day is exclusive. Windows are limited to 31 days. Standard
CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID environment variables
are an alternative. Do not expose these environment variables in logs.
The optional AGENT_SHOP_CONSENTED_GA4_SUMMARY_FILE must contain a
pre-existing authenticated Data API aggregate with source, host, streamId,
startUTC, endUTCExclusive, rowCount and (when nonempty) sessions.
No new OAuth authority or Google Analytics integration is created.

Source and tests: scripts/discovery-request-coverage.mjs and
scripts/discovery-request-coverage.node-check.mjs.
The report closes the infrastructure request-observation gap, not the
independent real-person, assistant-citation or revenue evidence gaps.
