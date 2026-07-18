"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle } from "lucide-react";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center px-4 text-center">
      <AlertTriangle size={40} className="mb-4 text-red-500" />
      <h1 className="font-display text-xl font-semibold text-espresso">Something went wrong</h1>
      <p className="mt-2 max-w-sm text-sm text-espresso-soft">
        An unexpected error occurred. You can try again, or head back to the homepage.
      </p>
      <div className="mt-6 flex gap-3">
        <button
          onClick={reset}
          className="rounded-full bg-espresso px-5 py-2.5 text-sm font-medium text-ivory hover:bg-espresso-soft"
        >
          Try again
        </button>
        <Link href="/" className="rounded-full border border-espresso/20 px-5 py-2.5 text-sm font-medium text-espresso">
          Go home
        </Link>
      </div>
    </div>
  );
}
