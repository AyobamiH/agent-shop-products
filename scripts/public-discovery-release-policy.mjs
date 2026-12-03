/**
 * Exact public discovery counts belong to catalogue source, not commerce.
 * Deployed-surface verification compares the complete product and capability
 * records; this guard additionally fences its summarized acceptance receipt.
 */
import {readFileSync} from "node:fs";

function fromSource(filename) {
  return JSON.parse(readFileSync(new URL("../" + filename, import.meta.url), "utf8"));
}

export function expectedPublicDiscoveryCounts({
  catalogue=fromSource("catalog/products.public.json"),
  inventory=fromSource("catalog/capability-inventory.json"),
  bugs=fromSource("catalog/agentic-coding-bugs.json"),
}={}) {
  if (catalogue?.schemaVersion !== "1.0.0" ||
      !Array.isArray(catalogue.products) || !catalogue.products.length ||
      !Array.isArray(inventory?.skills) || !Array.isArray(inventory?.tools) ||
      !Array.isArray(inventory?.orchestrationControls) ||
      !Array.isArray(bugs?.bugs)) throw Error("PUBLIC_DISCOVERY_SCHEMA_INVALID");
  const count=(items)=>items.length;
  const products=count(catalogue.products),skills=count(inventory.skills);
  const tools=count(inventory.tools),controls=count(inventory.orchestrationControls);
  const metadata=inventory.counts;
  if (!metadata || metadata.uniqueSkills!==skills || metadata.advertisedTools!==tools ||
      metadata.orchestrationControls!==controls) {
    throw Error("PUBLIC_DISCOVERY_PROJECTION_DRIFT");
  }
  return Object.freeze({products,externalCapabilities:skills+tools+controls,
    codingBugs:count(bugs.bugs)});
}

export function matchesPublicDiscoveryCounts(result,counts=expectedPublicDiscoveryCounts()) {
  return result?.status==="PASS" &&
    Number.isSafeInteger(result.products) &&
    Number.isSafeInteger(result.externalCapabilities) &&
    Number.isSafeInteger(result.codingBugs) &&
    result.products===counts.products &&
    result.externalCapabilities===counts.externalCapabilities &&
    result.codingBugs===counts.codingBugs;
}
