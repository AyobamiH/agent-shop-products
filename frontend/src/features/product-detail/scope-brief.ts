import type { Product } from "@/domain/catalog/types";
import { absoluteUrl } from "@/lib/site";

// Fixed public source metadata; never user-supplied text or identifiers.
const clean = (value: string, maximum = 340) => {
  const text = value.replace(/\s+/g, " ").trim();
  return text.length <= maximum ? text : text.slice(0, maximum - 1).trimEnd() + "?";
};

function items(heading: string, source: readonly string[]): string[] {
  if (!source.length) return [];
  return [heading, ...source.slice(0, 3).map((item) => "- " + clean(item, 260))];
}

export function productEnquiryBrief(product: Product): string {
  return [
    "Agent Shop ? source-backed integration enquiry",
    "",
    "Capability: " + clean(product.name, 180),
    "Public reference: " + absoluteUrl("/products/" + product.slug),
    "",
    "Problem to assess: " + clean(product.problem, 420),
    "",
    ...items("Published outcomes to discuss:", product.coreOutcomes),
    "",
    ...items("Prerequisites to confirm:", product.requirements),
    "",
    ...items("Boundaries to preserve:", product.boundaries),
    "",
    "Request: Please review feasibility, access permissions, the smallest useful scope, acceptance evidence and a quote before any implementation.",
    "No credentials, private customer records, purchases or authorisation are included.",
    "Review the complete public capability record before accepting work.",
  ].join("\n");
}
