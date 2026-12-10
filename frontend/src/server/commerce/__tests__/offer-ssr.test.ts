import { beforeEach, describe, expect, it, vi } from "vitest";
import appServer from "../../../server";
import { parseKitCatalogue } from "../../../features/commercial/kit-offer";
import type { CommerceEnv } from "../config";

const inner = vi.hoisted(() => ({ fetch: vi.fn() }));
vi.mock("@tanstack/react-start/server-entry", () => ({ default: inner }));

const origin = "https://agents.proofandstate.com";
const page = origin + "/private-kits";
const offers = origin + "/api/v1/commerce/offers";

function liveEnv(): CommerceEnv {
  return {
    COMMERCE_ENABLED: "true",
    COMMERCE_MODE: "live",
    COMMERCE_LIVE_APPROVED: "yes:fixture.approval",
    COMMERCE_OFFER_APPROVAL: JSON.stringify({
      offerId: "private-production-agent-operating-kit", version: "2026.10.1",
      stripeProductId: "prod_fixture123456", priceId: "price_fixture123456",
      unitAmountPence: 900, currency: "gbp", paymentModel: "managed_payments",
      taxCode: "txcd_10202003", commercialDecisionId: "fixture.approval",
      termsVersion: "2026-10-16.1", licenceVersion: "2026-10-16.1",
      refundPolicyVersion: "2026-10-16.1", termsUrl: origin + "/legal/kit-terms",
      licenceUrl: origin + "/legal/kit-licence", refundUrl: origin + "/legal/kit-refunds",
    }),
    STRIPE_SECRET_KEY: "rk_live_fixture_not_a_real_key",
    STRIPE_WEBHOOK_SECRET: "whsec_fixture_not_a_real_secret",
    COMMERCE_DB: { prepare: vi.fn(), batch: vi.fn() } as CommerceEnv["COMMERCE_DB"],
    PRIVATE_KITS: { head: vi.fn(), get: vi.fn() },
    COMMERCE_RATE_LIMITER: { limit: vi.fn() },
  } as CommerceEnv;
}

describe("private-kit request scoped SSR offer", () => {
  beforeEach(() => {
    inner.fetch.mockReset();
    inner.fetch.mockImplementation(async (_request: Request, options: unknown) =>
      Response.json(options, { headers: { "Cache-Control": "public, max-age=300" } }));
  });

  it("passes only the validated public projection, identical to the offers API", async () => {
    const env = liveEnv();
    const api = await appServer.fetch(new Request(offers), env, undefined);
    const response = await appServer.fetch(new Request(page), env, undefined);
    const expected = parseKitCatalogue(await api.json());
    expect(expected.commerceActive).toBe(true);
    expect(response.headers.get("cache-control")).toBe("no-store, private");
    const body = await response.text();
    expect(JSON.parse(body)).toEqual({ context: { kitOfferSnapshot: expected } });
    for (const forbidden of ["rk_live_fixture", "whsec_fixture", "price_fixture",
      "prod_fixture", "assetKey", "COMMERCE_DB", "COMMERCE_OFFER_APPROVAL"]) {
      expect(body).not.toContain(forbidden);
    }
    expect(env.COMMERCE_DB!.prepare).not.toHaveBeenCalled();
    expect(env.PRIVATE_KITS!.head).not.toHaveBeenCalled();
    expect(env.COMMERCE_RATE_LIMITER!.limit).not.toHaveBeenCalled();
  });

  it("keeps live and closed concurrent requests distinct", async () => {
    const live = liveEnv();
    const [open, closed] = await Promise.all([
      appServer.fetch(new Request(page), live, undefined),
      appServer.fetch(new Request(page + "/"), { ...live, COMMERCE_ENABLED: "false" }, undefined),
    ]);
    expect((await open.json()).context.kitOfferSnapshot.commerceActive).toBe(true);
    expect((await closed.json()).context.kitOfferSnapshot).toMatchObject({
      commerceActive: false, offer: { availability: "planned" },
    });
    expect(closed.headers.get("cache-control")).toBe("no-store, private");
  });

  it("uses the adapter's request-bound env even when the global belongs to another invocation", async () => {
    const live = liveEnv();
    const closed = { ...live, COMMERCE_ENABLED: "false" };
    const bind = (url: string, env: CommerceEnv) =>
      Object.assign(new Request(url), { runtime: { cloudflare: { env } } });
    vi.stubGlobal("__env__", closed);
    try {
      const [openPage, closedPage, api] = await Promise.all([
        appServer.fetch(bind(page, live), undefined, undefined),
        appServer.fetch(bind(page, closed), undefined, undefined),
        appServer.fetch(bind(offers, live), undefined, undefined),
      ]);
      expect((await openPage.json()).context.kitOfferSnapshot.commerceActive).toBe(true);
      expect((await closedPage.json()).context.kitOfferSnapshot.commerceActive).toBe(false);
      expect((await api.json()).commerceActive).toBe(true);
      vi.stubGlobal("__env__", live);
      const unbound = await appServer.fetch(new Request(offers), undefined, undefined);
      expect((await unbound.json()).commerceActive).toBe(false);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("does not present a test offer as a live or closed production offer", async () => {
    const env = { ...liveEnv(), COMMERCE_MODE: "test", STRIPE_SECRET_KEY: "rk_test_fixture" };
    const response = await appServer.fetch(new Request(page), env, undefined);
    expect((await response.json()).context.kitOfferSnapshot).toBeNull();
  });

  it("does not pass an offer snapshot to the completion page", async () => {
    const response = await appServer.fetch(new Request(page + "/complete"), {}, undefined);
    expect(await response.json()).toEqual({});
    expect(inner.fetch.mock.calls[0]?.[1]).toEqual({});
  });

  it("preserves private order, receipt and download headers and authorization", async () => {
    const env = liveEnv();
    for (const path of ["orders", "purchase-record", "download"]) {
      const response = await appServer.fetch(new Request(
        origin + "/api/v1/commerce/" + path + "/00000000-0000-4000-8000-000000000000"
      ), env, undefined);
      expect(response.status).toBe(401);
      expect(response.headers.get("cache-control")).toBe("no-store, private");
      expect(response.headers.get("x-robots-tag")).toBe("noindex, nofollow");
      expect(response.headers.get("referrer-policy")).toBe("no-referrer");
    }
    expect(env.COMMERCE_DB!.prepare).not.toHaveBeenCalled();
    expect(env.PRIVATE_KITS!.get).not.toHaveBeenCalled();
    expect(inner.fetch).not.toHaveBeenCalled();
  });

  it("does not allow caching if the SSR handler fails", async () => {
    inner.fetch.mockRejectedValueOnce(new Error("synthetic SSR failure"));
    const response = await appServer.fetch(new Request(page), liveEnv(), undefined);
    expect(response.status).toBe(500);
    expect(response.headers.get("cache-control")).toBe("no-store, private");
  });
});
