# Product-count release guard correction ? 3 December 2026

Source history: the exact main candidate
3cefd776fde60c6341b7a9631dbfb1fd2bc08b9f
contains 59 source-backed public products after PR #78. A prior
commerce-release-policy guard still hard-coded 37 products, rejecting a
successful outside-in candidate verification at preview
release-3cefd776-agent-shop.woeinvests.workers.dev.

The one-shot Cloudflare upload for that SHA created immutable Worker version
333b0079-3a8a-4d7b-b2f2-275413aa2752. It was **not promoted**; production
remained on 85123331-7820-4e20-b0b0-04bfd32822e9 at 100% traffic.
No second upload for the old SHA is authorised.

This correction moves catalogue/count authority into
scripts/public-discovery-release-policy.mjs and uses the validated
canonical product and capability inventory plus the bug registry, not a
hard-coded number in commercial terms. The original commerce release
validator retains all live Merchant/Checkout approval and pricing checks.
The outside-in frontend verification remains responsible for testing exact
remote product pages, raw metadata, full registry names, and sitemap content;
the summarized acceptance gate still requires exact source-derived counts.

Regression tests reject the old 37-product result, wrong catalogue or bug
counts, malformed source projections and false PASS output. The new source
must be signed, locally accepted at its exact merged-main commit and
deployed as a new fenced Worker candidate; do not rewrite the already
uploaded candidate or bypass the original release guard.

The live and candidate runtime offer states were independently compared:
both reported the same live, purchase-available private-kit offer as of
3 December. This correction does not toggle COMMERCE_ENABLED, modify payment
policy, collect new browser data or imply customer conversions.
