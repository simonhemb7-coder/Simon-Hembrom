"use client";

import { useEffect } from "react";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-4 px-4 py-24 text-center">
      <AlertTriangle className="h-12 w-12 text-danger" />
      <h1 className="font-serif text-2xl font-semibold text-espresso-900">
        Something went wrong
      </h1>
      <p className="text-espresso-500">
        We hit an unexpected error. You can try again, or head back to the homepage.
      </p>
      <Button onClick={reset}>Try again</Button>
    </div>
  );
}
