# Catalogue Contract

## Purpose

The catalogue is a machine-readable discovery layer over real product source. It is not a marketing database and must not become a place where missing facts are invented.

## Authority model

Each product owns its payload and metadata locally:

```text
products/<product-id>/
  PROMPT.md or SKILL.md
  product.json
```

`PROMPT.md` is the canonical product payload for a public prompt.

`SKILL.md` is the canonical product payload for a public skill.

`product.json` is the canonical editable discovery metadata for that product.

A skill may include supporting resources beneath its product directory when
`SKILL.md` references them. Keep relative paths intact and record every
supporting file in `catalog/sources.json` so the packaged source remains
verifiable.

Central catalogue files are indexes or projections. They are not an independent place to author product truth.

## Files

### `products/<product-id>/product.json`

Canonical product discovery metadata.

Allowed fields include:

- `schemaVersion`
- `id`
- `slug`
- `name`
- `productType`
- `category`
- `summary`
- `problem`
- `coreOutcomes`
- `requirements`
- `boundaries`
- `tags`
- `source`

`source` is relative to the product directory. It resolves to `PROMPT.md` for prompt products and `SKILL.md` for skill products.

### `catalog/manifest.json`

Small product index mapping stable product IDs to canonical metadata paths.

This file exists so consumers and future catalogue tooling do not need to know directory conventions.

### `catalog/products.public.json`

Aggregated public projection suitable for the current website, search surfaces, and future CLI consumption.

Treat this as a generated/read-only projection of the individual `product.json` records.

Until a deterministic build script is introduced, changes to product metadata must begin in the relevant `product.json`; any affected aggregate projection must then be synchronised and reviewed for equality.

Do not author a product only inside the aggregate.

### `catalog/sources.json`

Source/provenance manifest containing:

- canonical repository and payload path;
- canonical payload blob SHA;
- original repository/branch/path;
- original payload blob SHA.
- supporting-file paths and blob SHAs when a skill has a resource bundle.

For a skill migrated from the owner's unversioned profile, record
`sourceKind: "owner-profile"` and a profile-relative `.agents/skills/<name>/...`
path instead of inventing a repository or branch. Never publish absolute
machine paths. Preserve the original payload and supporting files byte-for-byte
unless a separately reviewed content change is required.

It is an integrity record, not storefront copy.

### `catalog/skill-coverage.json`

A separate procedure-coverage record for the reviewed work. It is not a product inventory or a public product projection.

The record contains the review scope, sanitised evidence sources, procedures and their evidence limits, mappings to every catalogue product, explicitly observed supporting platform skills, and inherited or unfinished work. Each procedure references existing product IDs and evidence-source IDs. Each product mapping must agree with the procedures that reference it.

A procedure-to-product match does not prove that the product payload was invoked. Explicitly observed named platform skills are dependencies and do not become products unless separately authorised, authored and indexed through the normal product contract. Historical or partial evidence must not be upgraded into installation or live acceptance claims.

Products added after a dated procedure review must be marked as post-review
catalogue additions with `not-established-in-reviewed-work` coverage unless new
evidence is separately reviewed. This records catalogue membership only; it
does not imply historical use or procedure validation.

`docs/SKILL_COVERAGE.md` is the readable index of this record. Keep the two files consistent. Omit private implementation references and raw evidence from the public coverage record.

### `catalog/capability-inventory.json`

A dated metadata snapshot of external platform capabilities advertised to the review session. It records distinct skill names with cloud/executor surfaces, exact tool names grouped by provider, and separately declared orchestration controls. Counts derive from those records.

This is not a product inventory, an installation manifest or proof that the capabilities work. Do not copy external skill implementations or privileged tool instructions into it. Keep account IDs, plugin IDs, package paths, credentials and private examples outside the public record. Owner execution exclusions remain distinct from metadata presence.

`docs/CAPABILITY_INVENTORY.md` is its readable count and boundary summary. Refresh both after a meaningful capability-surface change. The inventory does not change the shop's CLI-first interface.

## Integrity validation

Run `python3 scripts/validate_catalog.py` with Python 3.10 or later. This standard-library check is read-only and fails on invalid metadata, duplicate IDs/slugs, unresolved or escaping source paths, unindexed products, public projection drift, canonical source-hash drift, and invalid coverage references. It does not generate catalogue files or verify live operation, remote origin availability or the factual truth of an evidence summary.

Run `python3 scripts/validate_capability_inventory.py` for capability metadata shape, duplicate names, provider membership, surface counts and total consistency. Neither validator invokes the advertised capabilities.

## Missing fields

Absence is meaningful.

If no authoritative value exists for:

- price;
- currency;
- model compatibility;
- evidence level;
- version;
- ratings;
- reviews;
- customer count;
- checkout URL;
- availability;

omit the field.

Do not use `TBD`, `coming soon`, dummy values, fake zeroes, or guessed compatibility to satisfy a UI component.

## Product-to-source invariant

For every product:

1. `id` and `slug` are unique;
2. the manifest resolves to exactly one `product.json`;
3. `product.json.source` resolves within that product directory;
4. the source payload exists;
5. source-backed claims do not exceed the prompt's introductory description, requirements, and explicit boundaries;
6. the matching source-provenance entry exists;
7. the public aggregate, when present, is equivalent to the canonical metadata projection rather than a competing source of truth.

## Future commerce separation

When payment is implemented, commercial state should live in an independently governed record keyed by product ID, for example:

```ts
type CommerceRecord = {
  productId: string;
  priceMinor: number;
  currency: string;
  availability: "active" | "paused" | "retired";
  checkoutProductId: string;
};
```

Do not make price or checkout provider IDs part of the prompt payload or source-backed product metadata.

## Future compiler

When repeated manual projection becomes a maintenance cost, add a small deterministic catalogue compiler that:

1. reads `catalog/manifest.json`;
2. loads each referenced `product.json`;
3. validates schema and unique IDs/slugs;
4. verifies source paths and provenance entries;
5. emits `catalog/products.public.json`;
6. optionally emits raw/Markdown discovery projections;
7. fails on drift rather than silently repairing it.

Keep parsing, validation, projection, and file emission in separate small modules. Do not build a monolithic catalogue script.

LLMs may help draft editorial wording, but deterministic validation and source records remain authoritative.
# External acquisition listings and coding bugs

The 9 October owner instruction authorises all names in `capability-inventory.json` in Shop discovery. They remain external metadata, separate from original `products/*` payloads. `capability-acquisition.json` supplies quote-first original integration deliverables and boundaries. `agentic-coding-bugs.json` supplies sanitised stable bug/evidence IDs, failure mechanisms, regression checks and next acceptance. These records do not grant provider access or promote historical/candidate evidence into fresh production verification.


## Owner-profile skill imports

The 22 reviewed owner-profile skills and their supporting source files
retain separate canonical and owner-profile Git blob identities. See
[3 December 2026 import review and bounded exceptions](OWNER_PROFILE_IMPORT_REVIEW_20261203.md).
Imported generators are user-invoked source, not Worker start-up jobs.
Consumers must obtain their own rights to third-party creative assets.
