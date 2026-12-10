import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { parseKitCatalogue } from "../src/features/commercial/kit-offer.ts";

// The deployment gate must reject stale commercial copy, not merely test the source generator.
const obsoleteClaims = [
  "Agent Shop purchase and paid kit fulfilment: not available.",
  "Paid execution kits, bundles and install/buy/update CLI commands are not live.",
  "Enhanced private execution kits and curated bundles are proposed offers",
  "Agent Shop provides capability metadata only; it does not accept paid jobs",
];
const obsoleteBuyerCopy = [
  "A proposed private execution pack",
  "Once purchases open,",
];

export function verifyCommercialGuidance({
  agentsText, llmsText, privateKitHtml, canonicalOrigin, catalogue,
}) {
  if (!/^https?:\/\/[a-z0-9.-]+(?::[0-9]{1,5})?$/i.test(canonicalOrigin)) {
    throw Error("INVALID_CANONICAL_ORIGIN");
  }
  const offersUrl = canonicalOrigin + "/api/v1/commerce/offers";
  const buyerUrl = canonicalOrigin + "/private-kits";
  for (const [name, content] of [
    ["agents.txt", agentsText], ["llms.txt", llmsText],
  ]) {
    if (typeof content !== "string" ||
      !content.includes(offersUrl) || !content.includes(buyerUrl)) {
      throw Error(name + ": MISSING_RUNTIME_OFFER_AUTHORITY");
    }
    if (obsoleteClaims.some((claim) => content.includes(claim))) {
      throw Error(name + ": STALE_COMMERCIAL_CLAIM");
    }
  }
  if (typeof privateKitHtml !== "string" ||
    obsoleteBuyerCopy.some((claim) => privateKitHtml.includes(claim))) {
    throw Error("private-kits: STALE_BUYER_COPY");
  }
  // Null represents unavailable authority. Malformed successful responses must throw.
  const offer = catalogue === null ? null : parseKitCatalogue(catalogue);
  const state = offer === null ? "unresolved" : offer.commerceActive ? "open" : "closed";
  const parser = fileURLToPath(new URL("./read-private-offer.py", import.meta.url));
  const [text, buttons, links] = JSON.parse(execFileSync("python3", [parser], {
    input: privateKitHtml, encoding: "utf8", stdio: ["pipe", "pipe", "pipe"],
  }));
  const checkout = "Continue to secure checkout";
  const pending = text.includes("Checking current kit availability and price.");
  const unavailable = text.includes("Current kit availability cannot be confirmed");
  const closed = text.includes("Private-kit checkout is not yet open");
  const planned = text.includes("Planned introductory price:");
  const prices = text.match(/\u00a3[\d,.]+/g) ?? [];
  const price = prices.length === 1 && prices[0] === "\u00a39.00";
  const allowed = new Set(["/products/production-agent-operating-files", "/integration-services"]);
  if (state === "open") {
    const legal = [offer.offer.termsUrl, offer.offer.licenceUrl, offer.offer.refundUrl];
    for (const url of legal) allowed.add(url);
    if (buttons.length !== 1 || buttons[0] !== checkout || !legal.every(url => links.includes(url)) ||
        !price || planned || pending || unavailable || closed) throw Error("OPEN_OFFER_HTML_MISMATCH");
  } else {
    if (buttons.length || text.includes(checkout) || (state === "unresolved" && prices.length)) throw Error("UNSAFE_CHECKOUT");
    if (state === "closed" && (!closed || pending || unavailable || prices.length !== 1 ||
        !text.includes("Planned introductory price: \u00a39 one-off."))) throw Error("CLOSED_OFFER_HTML_MISMATCH");
    if (state === "unresolved" && (closed || planned || pending === unavailable)) {
      throw Error("UNRESOLVED_OFFER_HTML_MISMATCH");
    }
  }
  if (links.some(url => !allowed.has(url))) throw Error("UNSAFE_OFFER_LINK");
  return { commercialGuidance: "PASS" };
}
