import { useRef, useState } from "react";
import type { Product } from "@/domain/catalog/types";
import { productEnquiryBrief } from "../scope-brief";

/** Optional manual handoff; does not contact the provider or collect analytics. */
export function ProductEnquiryBrief({ product }: { product: Product }) {
  const text = productEnquiryBrief(product);
  const field = useRef<HTMLTextAreaElement>(null);
  const [status, setStatus] = useState<"idle" | "copied" | "select">("idle");

  async function copyBrief() {
    try {
      if (!navigator.clipboard?.writeText) throw Error("CLIPBOARD_UNAVAILABLE");
      await navigator.clipboard.writeText(text);
      setStatus("copied");
    } catch {
      field.current?.focus();
      field.current?.select();
      setStatus("select");
    }
  }

  return (
    <section className="rounded-lg border border-border bg-surface p-5">
      <details>
        <summary className="cursor-pointer text-sm font-semibold text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary">
          Prepare a source-backed enquiry brief
        </summary>
        <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
          Use this public capability record to discuss feasibility with the implementation provider.
          Copy the brief, then paste it into the existing quote form. Do not include API keys or
          private customer data.
        </p>
        <textarea
          key={product.slug}
          ref={field}
          aria-label="Source-backed integration enquiry brief"
          className="mt-4 block w-full max-w-full resize-y rounded border border-border bg-background p-3 font-mono text-xs leading-relaxed text-foreground"
          readOnly
          rows={10}
          value={text}
        />
        <button
          type="button"
          onClick={() => {
            void copyBrief();
          }}
          className="mt-3 inline-flex min-h-11 items-center rounded-md border border-border px-4 py-2 text-sm font-medium hover:bg-background focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
        >
          Copy enquiry brief
        </button>
        <p role="status" aria-live="polite" className="mt-2 text-xs text-muted-foreground">
          {status === "copied"
            ? "Brief copied. Paste it into the quote form."
            : status === "select"
              ? "Select the highlighted text and copy it manually."
              : ""}
        </p>
        <p className="mt-2 text-xs text-muted-foreground">
          This is preparation only. No request, payment or provider access has been created.
        </p>
      </details>
    </section>
  );
}
