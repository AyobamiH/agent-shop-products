import { useEffect, useState } from "react";
import { createFileRoute, Link, Outlet, useMatchRoute } from "@tanstack/react-router";
import { getGlobalStartContext } from "@tanstack/react-start";
import { PageShell } from "@/components/layout/PageShell";
import { SectionHeading } from "@/components/layout/SectionHeading";
import { buildPageHead } from "@/lib/seo/meta";
import { KIT_ID, isKitOfferPage, parseKitCatalogue, verifiedCheckoutRedirect, type KitOffer, type VerifiedCatalogue } from "@/features/commercial/kit-offer";

type CheckoutReceipt = { orderId: string; claimToken: string; checkoutUrl: string };
const OFFER_URL = "/api/v1/commerce/offers";
const PLANNED_PRICE_LABEL = "Planned introductory price: £9 one-off.";

function initialKitOffer(): VerifiedCatalogue | null | undefined {
  // Browser navigation still uses the existing offers GET; SSR uses only the
  // request-local public projection supplied by the Worker, never raw bindings.
  if (typeof window !== "undefined") return undefined;
  try {
    const context = getGlobalStartContext() as { kitOfferSnapshot?: VerifiedCatalogue | null } | undefined;
    return context?.kitOfferSnapshot ?? null;
  } catch { return null; }
}

export const Route = createFileRoute("/private-kits")({
  loader: ({ location }) => isKitOfferPage(location.pathname) ? initialKitOffer() : undefined,
  head: () => buildPageHead({
    title: "Private execution kits — Agent Shop",
    description: "Explore the Private Production Agent Operating Kit, its contents, licence, support and availability.",
    path: "/private-kits",
  }),
  component: PrivateKitsLayout,
});

function PrivateKitsLayout() {
  const matchRoute = useMatchRoute();
  return matchRoute({ to: "/private-kits/complete" }) ? <Outlet /> : <PrivateKitsPage />;
}

function PrivateKitsPage() {
  const initial = Route.useLoaderData();
  const [offer, setOffer] = useState<KitOffer | null>(initial?.offer ?? null);
  const [loading, setLoading] = useState(initial === undefined);
  const [revalidated, setRevalidated] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [commerceActive, setCommerceActive] = useState(initial?.commerceActive ?? false);
  const [offerLookupFailed, setOfferLookupFailed] = useState(initial === null);

  useEffect(() => {
    const abort = new AbortController();
    fetch(OFFER_URL, { signal: abort.signal, cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("Commerce availability could not be checked");
        return response.json() as Promise<unknown>;
      })
      .then((data) => {
        if (abort.signal.aborted) return;
        const catalogue = parseKitCatalogue(data);
        setOfferLookupFailed(false);
        setRevalidated(true);
        setCommerceActive(catalogue.commerceActive);
        setOffer(catalogue.offer);
        setLoading(false);
      })
      .catch(() => {
        if (!abort.signal.aborted) {
          setOfferLookupFailed(true);
          setRevalidated(false);
          setOffer(null);
          setCommerceActive(false);
          setError("Availability is temporarily unavailable. Please try again. No payment has been started.");
          setLoading(false);
        }
      });
    return () => abort.abort();
  }, []);

  const available = !offerLookupFailed && commerceActive && offer?.availability === "purchase_available" && typeof offer.unitAmountPence === "number" && Number.isSafeInteger(offer.unitAmountPence) && offer.unitAmountPence > 0;
  const price = available
    ? new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP" }).format(offer!.unitAmountPence! / 100)
    : null;

  async function beginPurchase() {
    if (!available || !revalidated || busy) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/v1/commerce/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Idempotency-Key": crypto.randomUUID() },
        body: JSON.stringify({ offerId: KIT_ID }),
        cache: "no-store",
      });
      const data = await response.json() as Partial<CheckoutReceipt> & { error?: string };
      if (!response.ok || !data.orderId || !data.claimToken || !data.checkoutUrl) {
        throw new Error(data.error || "CHECKOUT_UNAVAILABLE");
      }
      const redirect = verifiedCheckoutRedirect(data.checkoutUrl);
      sessionStorage.setItem("agent-shop:commerce-order", data.orderId);
      sessionStorage.setItem("agent-shop:commerce-claim", data.claimToken);
      window.location.assign(redirect.toString());
    } catch {
      setError("Checkout could not be opened. Please try again or contact us for help.");
      setBusy(false);
    }
  }

  return (
    <PageShell>
      <div className="max-w-3xl">
        <nav aria-label="Breadcrumb" className="text-xs text-muted-foreground">
          <Link to="/shop" className="underline underline-offset-4">Public catalogue</Link>
          <span aria-hidden="true"> / </span>
          <span aria-current="page">Private execution kits</span>
        </nav>
        <div className="mt-8">
          <SectionHeading
            as="h1"
            eyebrow="Original implementation kit"
            title="Private execution kits"
            description="Explore reference examples, runtime verification cases and failure-handling guidance for building agent systems."
          />
        </div>
        <section className="mt-8 rounded-xl border border-border bg-surface p-6" aria-label="Private kit offer">
          <p className="text-xs uppercase tracking-wide text-muted-foreground">Private Production Agent Operating Kit · v2026.10.1</p>
          <h2 className="mt-3 text-xl font-semibold">{offer?.title || "Private Production Agent Operating Kit"}</h2>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            {offer?.summary || "A private execution pack with checked templates, runtime verification cases and failure-handling examples."}
          </p>
          <p className="mt-4 text-sm">
            Open source stays free:{" "}
            <a className="underline underline-offset-4" href="/products/production-agent-operating-files">
              Production Agent Operating Files
            </a>.
          </p>
          <div className="mt-5 border-t border-border pt-5">
            {loading ? (
              <div>
                <p className="font-medium">Checking current kit availability and price.</p>
                <p role="status" className="mt-2 text-sm text-muted-foreground">
                  Checking whether online orders are open. No payment has been started.
                </p>
                <a href="/integration-services" className="mt-4 inline-block text-sm text-primary underline underline-offset-4">
                  Enquire about professional integration
                </a>
              </div>
            ) : offerLookupFailed ? (
              <div>
                <p className="font-medium">Current kit availability cannot be confirmed</p>
                <p className="mt-2 text-sm text-muted-foreground">
                  The live offer could not be checked. Availability and price are unknown,
                  and no payment has been started. Please try again.
                </p>
                <a href="/integration-services" className="mt-4 inline-block text-sm text-primary underline underline-offset-4">
                  Enquire about professional integration
                </a>
              </div>
            ) : (
              available ? (
                <>
                  <p className="text-lg font-semibold">{price}</p>
                  <p className="mt-2 text-xs text-muted-foreground">
                    Business/professional use only. One-off digital delivery through Stripe
                    Managed Payments. Stripe may present an equivalent local-currency amount;
                    review the exact total before paying.
                  </p>
                  <div className="mt-3 flex flex-wrap gap-4 text-sm">
                    <a href={offer?.termsUrl} className="underline">Purchase terms</a>
                    <a href={offer?.licenceUrl} className="underline">Kit licence</a>
                    <a href={offer?.refundUrl} className="underline">Refunds and cancellation</a>
                  </div>
                  <button type="button" disabled={busy || !revalidated} onClick={beginPurchase}
                    className="mt-4 min-h-11 rounded-md bg-primary px-5 py-3 text-sm font-medium text-white disabled:opacity-60">
                    {busy ? "Opening secure checkout…" : "Continue to secure checkout"}
                  </button>
                </>
              ) : (
                <>
                  <p className="font-medium">Private-kit checkout is not yet open</p>
                  <p className="mt-2 text-sm text-muted-foreground">
                    {PLANNED_PRICE_LABEL} Online purchases are currently unavailable.
                    Browse the public skills or contact us about integration work.
                  </p>
                  <a className="mt-4 inline-flex min-h-11 items-center rounded-md border border-border px-4 text-sm underline"
                    href="/integration-services">Enquire about integration</a>
                </>
              )
            )}
            {error && <p role="alert" className="mt-4 text-sm text-destructive">{error}</p>}
          </div>
        </section>
        <section aria-labelledby="private-kit-value" className="mt-8 border-t border-border pt-8">
          <h2 id="private-kit-value" className="text-lg font-semibold">
            What is different from the free public reference?
          </h2>
          <ul className="mt-4 list-disc space-y-2 pl-5 text-sm leading-relaxed text-muted-foreground">
            <li>Private, versioned runtime guard and integration fixtures, not a paid copy of the public prompt.</li>
            <li>Executable verification and failure-handling cases for authorised agent workflows.</li>
            <li>Rollback and recovery worksheets for reviewing changes before applying them.</li>
          </ul>
          <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
            Where purchase is offered, delivery is for the purchased version with 30 days of bounded
            archive-access and documented-test assistance. No automatic upgrade or deployment
            authority is included. The stated refund policy allows 14-day full refunds, including
            after download.
          </p>
        </section>
        <nav aria-label="Buyer information" className="mt-6 flex flex-wrap gap-4 text-sm">
          <a href="/legal/kit-terms" className="underline">Purchase terms</a>
          <a href="/legal/kit-licence" className="underline">Licence</a>
          <a href="/legal/kit-refunds" className="underline">Refunds</a>
          <a href="/legal/kit-privacy" className="underline">Privacy</a>
        </nav>
        <section className="mt-10 max-w-2xl text-sm leading-relaxed text-muted-foreground">
          <h2 className="text-lg font-semibold text-foreground">Using the kit</h2>
          <p className="mt-3">
            Review and adapt the examples for your environment before running them. You are
            responsible for obtaining the permissions needed to connect accounts, change
            repositories, deploy code or incur charges.
          </p>
        </section>
      </div>
    </PageShell>
  );
}
