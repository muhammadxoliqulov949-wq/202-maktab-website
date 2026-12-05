"use client";

import Link from "next/link";
import { useEffect } from "react";
import { Icon } from "@/components/ui/Icon";

/**
 * Route-level error boundary: an unexpected render/data error shows a calm,
 * on-brand page with a retry instead of Next's bare default.
 */
export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    // Digest only — never the message/stack — so nothing sensitive reaches the console.
    console.error("page_error", error.digest ?? "no-digest");
  }, [error]);

  return (
    <section className="flex min-h-[80svh] items-center">
      <div className="container-x py-28 text-center">
        <p className="eyebrow justify-center">Xatolik</p>
        <h1 className="mx-auto mt-6 max-w-[18ch] font-display text-[clamp(2.2rem,7vw,4rem)] font-extrabold leading-tight tracking-tight">
          Nimadir <em className="em-accent">noto‘g‘ri ketdi.</em>
        </h1>
        <p className="mx-auto mt-5 max-w-[46ch] text-[1rem] leading-relaxed text-muted">
          Sahifani yuklashda kutilmagan xatolik yuz berdi. Qayta urinib ko‘ring yoki bosh sahifaga qayting.
        </p>
        <div className="mt-9 flex flex-wrap justify-center gap-4">
          <button type="button" onClick={reset} className="btn btn-accent btn-lg">
            Qayta urinib ko‘rish
          </button>
          <Link href="/" className="btn btn-ghost btn-lg">
            Bosh sahifaga
            <Icon name="arrow-right" size={18} className="btn-ar" />
          </Link>
        </div>
      </div>
    </section>
  );
}
