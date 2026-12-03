# Owner-profile import acceptance ? 3 December 2026

**Scope:** 22 public owner-profile skills in PR #78, reconciled against
the Agent Shop commerce-safety and repository-foundations merges.
This document does not certify security or grant creative asset licences.

## Source custody and execution boundary

- All **308** imported canonical payloads and supporting files match the
  recorded Git blob hashes in catalog/sources.json. Owner-profile originals
  remain present and match their separately pinned original hashes.
- Seven canonical files intentionally differ from their original pinned
  content: the HyperFrames media skill, SFX reference, audio entry and SFX
  module; the media-use resolver test; and two website-to-video references.
  Both source identities remain recorded. Do not flatten away this history.
- Offline syntax acceptance: 63 JavaScript modules, six shell scripts and
  four Python sources. This does not execute optional media-provider calls.
- No sound files, recorded speech, proprietary premium bodies or customer
  data are part of the imported files. Consumers must bring their own
  permitted media, API account and licences. Public skills do not confer
  redistribution rights to externally provided assets.
- Some optional owner-profile scripts invoke subprocesses, request external
  APIs or install dependencies when the user deliberately executes them.
  They are published as source material, **never** loaded by the storefront
  Worker or automatically executed by its build or release.

## Bounded exceptions for verbatim imported source

The following seven owner-profile-pinned executable source files exceed
the usual 400-physical-line maintenance threshold:

- products/website-to-video/scripts/w2h-verify.mjs
- products/product-launch-video/scripts/assemble-index.mjs
- products/pr-to-video/scripts/ingest.mjs
- products/product-launch-video/scripts/build-frame.mjs
- products/pr-to-video/scripts/captions.mjs
- products/product-launch-video/scripts/captions.mjs
- products/faceless-explainer/scripts/captions.mjs

They are retained as **source-preserving exceptions for this import only**,
not a licence to add new monolithic code. Decomposition belongs first in
the owner-profile original, then in a deliberate repin of both source hashes
with regression tests. The new imported-owner-skill-size regression test
rejects any unreviewed additional oversized imported executable.

## Verified boundaries and excluded claims

The local candidate passed catalogue, provenance, capability, SFX
confinement, media-use tests, full source regressions, typecheck, lint,
frontend unit tests, production build, Wrangler dry-run and all real
browser journeys for the 59-product site.

Not run: actual third-party media rendering, Lyria/HeyGen API acceptance,
music/audio licensing, live payment acceptance, customer conversion, and
native macOS. Those outcomes are not established by publishing source.

No private-kit payment setting, live buyer flag or consent rule is altered
by this import. Only provider-confirmed production readback closes release.
