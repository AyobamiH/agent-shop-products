import assert from "node:assert/strict";
import test from "node:test";
import { verifyCommercialGuidance } from "./verify-commercial-guidance.mjs";

const canonicalOrigin = "https://agents.proofandstate.com";
const offersUrl = canonicalOrigin + "/api/v1/commerce/offers";
const buyerUrl = canonicalOrigin + "/private-kits";
const wrap = content => '<section aria-label="Private kit offer">' + content + '</section>';
const pending = "Checking current kit availability and price.";
const failure = "Current kit availability cannot be confirmed";
const closedHtml = "Private-kit checkout is not yet open. Planned introductory price: \u00a39 one-off.";
const baseOffer = {id: "private-production-agent-operating-kit", version: "2026.10.1",
  currency: "gbp", title: "Kit", summary: "Kit summary", availability: "planned"};
const closed = {schemaVersion: 1, commerceActive: false, offers: [baseOffer]};
const activeOffer = {...baseOffer, availability: "purchase_available", unitAmountPence: 900,
  mode: "live", paymentModel: "managed_payments", termsVersion: "2026-10-16.1",
  licenceVersion: "2026-10-16.1", refundPolicyVersion: "2026-10-16.1",
  termsUrl: canonicalOrigin + "/legal/kit-terms", licenceUrl: canonicalOrigin + "/legal/kit-licence",
  refundUrl: canonicalOrigin + "/legal/kit-refunds"};
const open = {...closed, commerceActive: true, offers: [activeOffer]};
const button = '<button type="button" disabled>Continue to secure checkout</button>';
const openHtml = "\u00a39.00 " + button + [activeOffer.termsUrl, activeOffer.licenceUrl, activeOffer.refundUrl]
  .map(url => '<a href="' + url + '">Policy</a>').join("");
const valid = {
  canonicalOrigin,
  agentsText: `Private kit availability: ${offersUrl}; buyer path: ${buyerUrl}.
CLI buy/install/update are roadmap only. Private-kit checkout is a separate browser flow.`,
  llmsText: `Private kit purchase availability: ${offersUrl}.
Private kit buyer route: ${buyerUrl}. CLI buy/install/update remain unimplemented.`,
  catalogue: null, privateKitHtml: wrap(pending),
};

test("accepts runtime-linked guidance without claiming a sale", () => {
  assert.deepEqual(verifyCommercialGuidance(valid), { commercialGuidance: "PASS" });
});

test("rejects stale machine claims even when valid links also exist", () => {
  assert.throws(() => verifyCommercialGuidance({
    ...valid, agentsText: valid.agentsText +
      " Agent Shop purchase and paid kit fulfilment: not available.",
  }), /STALE_COMMERCIAL_CLAIM/);
  assert.throws(() => verifyCommercialGuidance({
    ...valid, llmsText: valid.llmsText +
      " Paid execution kits, bundles and install/buy/update CLI commands are not live.",
  }), /STALE_COMMERCIAL_CLAIM/);
  assert.throws(() => verifyCommercialGuidance({
    ...valid, agentsText: valid.agentsText +
      " Agent Shop provides capability metadata only; it does not accept paid jobs",
  }), /STALE_COMMERCIAL_CLAIM/);
});

test("rejects missing live authority, buyer link and malformed origin", () => {
  assert.throws(() => verifyCommercialGuidance({
    ...valid, llmsText: "No buyer route",
  }), /MISSING_RUNTIME_OFFER_AUTHORITY/);
  assert.throws(() => verifyCommercialGuidance({
    ...valid, canonicalOrigin: "https://lookalike.test/path",
  }), /INVALID_CANONICAL_ORIGIN/);
});

test("rejects stale private-kit SSR even if the client would correct it later", () => {
  for (const phrase of [
    "A proposed private execution pack", "Once purchases open,"]) {
    assert.throws(() => verifyCommercialGuidance({
      ...valid, privateKitHtml: valid.privateKitHtml + phrase,
    }), /STALE_BUYER_COPY/);
  }
});

for (const [catalogue, html] of [[open, openHtml], [closed, closedHtml], [null, pending], [null, failure]]) {
  test("accepts " + html.slice(0, 25), () => {
    assert.doesNotThrow(() => verifyCommercialGuidance({...valid, catalogue, privateKitHtml: wrap(html)}));
  });
}
test("rejects conflicting API, HTML, prices, controls and legal destinations", () => {
  const cases = [[open, pending], [closed, openHtml], [null, closedHtml], [null, pending + failure],
    [null, ""], [open, openHtml + closedHtml], [open, openHtml.replace(" disabled", "")],
    [open, openHtml.replace("9.00", "3.00")], [open, openHtml.replace(activeOffer.termsUrl, "/other")],
    [closed, closedHtml + button], [null, pending + '<a href="https://checkout.stripe.com/">Order</a>'],
    [closed, closedHtml + '<form action="/api/checkout"></form>'],
    [{...open, commerceActive: false}, openHtml], [{...closed, commerceActive: true}, closedHtml],
    [undefined, pending]];
  for (const [catalogue, html] of cases) {
    assert.throws(() => verifyCommercialGuidance({...valid, catalogue, privateKitHtml: wrap(html)}));
  }
});
