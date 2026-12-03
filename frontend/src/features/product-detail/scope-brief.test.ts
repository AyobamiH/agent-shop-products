import { describe, expect, it } from "vitest";
import { listProducts } from "@/domain/catalog/repository";
import { productEnquiryBrief } from "./scope-brief";

describe("source-backed product enquiry preparation", () => {
  it("generates a bounded brief from every real catalogue record", () => {
    const products = listProducts();
    expect(products).toHaveLength(59);
    for (const product of products) {
      const brief = productEnquiryBrief(product);
      expect(brief).toContain("Capability: " + product.name);
      expect(brief).toContain("https://agents.proofandstate.com/products/" + product.slug);
      expect(brief).toContain("Problem to assess:");
      expect(brief).toContain("Boundaries to preserve:");
      expect(brief).toContain("No credentials, private customer records");
      expect(brief.length).toBeLessThan(4200);
      expect(brief).not.toContain("price_");
      expect(brief).not.toContain("sk_live_");
      expect(brief).not.toContain("sk_test_");
      expect(brief).not.toContain("Customer paid");
    }
  });

  it("does not invent pricing or accepted work", () => {
    const brief = productEnquiryBrief(listProducts()[0]!);
    expect(brief).toContain("acceptance evidence and a quote before any implementation");
    expect(brief).not.toContain("?9");
    expect(brief).not.toContain("guaranteed");
    expect(brief).not.toContain("checkout");
  });
});
