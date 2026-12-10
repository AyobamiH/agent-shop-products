import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { VerifiedCatalogue } from "./kit-offer";

const state = vi.hoisted(() => ({
  snapshot: undefined as VerifiedCatalogue | null | undefined,
  context: undefined as { kitOfferSnapshot: VerifiedCatalogue | null } | undefined,
  options: undefined as { loader: (ctx: { location: { pathname: string } }) => unknown; component: () => ReactNode } | undefined,
}));
vi.mock("@tanstack/react-router", () => ({
  createFileRoute: () => (options: NonNullable<typeof state.options>) => {
    state.options = options;
    return { ...options, useLoaderData: () => state.snapshot };
  },
  useMatchRoute: () => () => false,
  Link: ({ children, to }: { children: ReactNode; to: string }) => createElement("a", { href: to }, children),
  Outlet: () => null,
}));
vi.mock("@tanstack/react-start", () => ({ getGlobalStartContext: () => state.context }));
vi.mock("@/components/layout/PageShell", () => ({
  PageShell: ({ children }: { children: ReactNode }) => createElement("main", null, children),
}));
vi.mock("@/components/layout/SectionHeading", () => ({
  SectionHeading: ({ title }: { title: string }) => createElement("h1", null, title),
}));
import "../../routes/private-kits";

const live: VerifiedCatalogue = {
  commerceActive: true,
  offer: {
    id: "private-production-agent-operating-kit", title: "Private Production Agent Operating Kit",
    summary: "Source-backed fixture", version: "2026.10.1", availability: "purchase_available",
    mode: "live", currency: "gbp", unitAmountPence: 900,
  },
};
function render(snapshot: VerifiedCatalogue | null | undefined) {
  state.snapshot = snapshot;
  return renderToStaticMarkup(createElement(state.options!.component));
}

describe("private-kit initial HTML without JavaScript", () => {
  it("renders the live price but requires fresh browser verification before purchase", () => {
    const html = render(live);
    expect(html).toContain("£9.00");
    expect(html).toMatch(/<button[^>]*disabled=""[^>]*>/);
    expect(html).not.toContain("Checking current kit availability and price.");
  });
  it("distinguishes confirmed closure, unknown and browser navigation pending", () => {
    expect(render({ commerceActive: false, offer: { ...live.offer, availability: "planned" } }))
      .toContain("Private-kit checkout is not yet open");
    const unknown = render(null);
    expect(unknown).toContain("Current kit availability cannot be confirmed");
    expect(unknown).not.toContain("Continue to secure checkout");
    expect(render(undefined)).toContain("Checking current kit availability and price.");
  });
  it("consumes the request-local snapshot only on the offer page", () => {
    state.context = { kitOfferSnapshot: live };
    expect(state.options!.loader({ location: { pathname: "/private-kits" } })).toEqual(live);
    expect(state.options!.loader({ location: { pathname: "/private-kits/complete" } })).toBeUndefined();
    state.context = undefined;
    expect(state.options!.loader({ location: { pathname: "/private-kits" } })).toBeNull();
  });
});
