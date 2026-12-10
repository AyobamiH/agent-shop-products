import "./lib/error-capture";

import { consumeLastCapturedError } from "./lib/error-capture";
import { renderErrorPage } from "./lib/error-page";
import { handleCommerceRequest } from "./server/commerce/handler";
import { publicOfferCatalogue, type CommerceEnv } from "./server/commerce/config";
import { isKitOfferPage, parseKitCatalogue, type VerifiedCatalogue } from "./features/commercial/kit-offer";

// Nitro's Cloudflare adapter attaches bindings to the incoming Request.
// The inner TanStack service receives that same Request, not a second env
// argument. A process-global __env__ can change during lazy/async dispatch.
function resolveCommerceEnv(request: Request, explicitEnv: unknown): CommerceEnv {
  if (explicitEnv && typeof explicitEnv === "object") return explicitEnv as CommerceEnv;
  const adapterEnv = (request as Request & {
    runtime?: { cloudflare?: { env?: unknown } };
  }).runtime?.cloudflare?.env;
  if (adapterEnv && typeof adapterEnv === "object") return adapterEnv as CommerceEnv;
  // Missing deployment bindings must mean no purchasable offers; checkout still
  // fails closed, not 503 for harmless GET-only catalogue inspection.
  return {};
}

/** Only the validated public projection may enter SSR request context. */
function kitOfferSnapshot(env: CommerceEnv): VerifiedCatalogue | null {
  try { return parseKitCatalogue(publicOfferCatalogue(env)); }
  catch { return null; }
}

function withoutOfferCaching(response: Response): Response {
  const headers = new Headers(response.headers);
  headers.set("Cache-Control", "no-store, private");
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

type ServerEntry = {
  fetch: (request: Request, env: unknown, ctx: unknown) => Promise<Response> | Response;
};

let serverEntryPromise: Promise<ServerEntry> | undefined;
async function getServerEntry(): Promise<ServerEntry> {
  if (!serverEntryPromise) {
    serverEntryPromise = import("@tanstack/react-start/server-entry").then(
      (m) => (m.default ?? m) as ServerEntry,
    );
  }
  return serverEntryPromise;
}

async function normalizeCatastrophicSsrResponse(response: Response): Promise<Response> {
  if (response.status < 500) return response;
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) return response;

  const body = await response.clone().text();
  if (!isH3SwallowedErrorBody(body)) return response;

  console.error(consumeLastCapturedError() ?? new Error(`h3 swallowed SSR error: ${body}`));
  return new Response(renderErrorPage(), {
    status: 500,
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

function isH3SwallowedErrorBody(body: string): boolean {
  try {
    const payload = JSON.parse(body) as { unhandled?: unknown; message?: unknown };
    return payload.unhandled === true && payload.message === "HTTPError";
  } catch {
    return false;
  }
}

export default {
  async fetch(request: Request, env: unknown, ctx: unknown) {
    const offerPage = isKitOfferPage(new URL(request.url).pathname);
    try {
      const commerceEnv = resolveCommerceEnv(request, env);
      const commerce = await handleCommerceRequest(request, commerceEnv);
      if (commerce) return commerce;
      const handler = await getServerEntry();
      const response = offerPage
        ? await handler.fetch(request, { context: { kitOfferSnapshot: kitOfferSnapshot(commerceEnv) } }, ctx)
        : await handler.fetch(request, env, ctx);
      const normalized = await normalizeCatastrophicSsrResponse(response);
      return offerPage ? withoutOfferCaching(normalized) : normalized;
    } catch (error) {
      console.error(error);
      const response = new Response(renderErrorPage(), {
        status: 500,
        headers: { "content-type": "text/html; charset=utf-8" },
      });
      return offerPage ? withoutOfferCaching(response) : response;
    }
  },
};
