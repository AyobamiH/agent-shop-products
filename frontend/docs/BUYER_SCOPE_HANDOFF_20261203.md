# Source-backed product enquiry preparation ? 3 December 2026

Purpose: improve the problem-to-quote handoff for each original Agent Shop
capability without pretending a source-backed skill is a pre-priced service.
The existing external quote provider remains authoritative.

The product detail screen includes an optional collapsible, copyable brief.
Its text is derived only from the existing public Product record: name,
canonical URL, public problem, published outcomes, preconditions and
boundaries. There is no free-text customer input, automatic provider
submission, cross-domain identifier, payment, new analytics event or
credential access.

The operator copies the brief voluntarily and pastes it into the existing
Tail-Wagging technical enquiry form. Clipboard refusal falls back to
manually selectable text. Copying is not a qualified lead or conversion.
The public product/source remains the same canonical catalogue.

Code: src/features/product-detail/scope-brief.ts and components/
ProductEnquiryBrief.tsx, composed from the existing product route.
Test: every canonical product yields an accurate bounded text brief,
mobile/desktop rendering, keyboard/clipboard and manual fallback,
no private payload and no GA4/customer transmission from preparation.

This is optional source-backed scoping content authorised by DEC-008/020.
It is not a change to CLI-first agent discovery, merchant eligibility,
customer consent, catalogue source authority or downstream acceptance.
