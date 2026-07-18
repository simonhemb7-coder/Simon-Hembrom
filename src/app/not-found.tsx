import Link from "next/link";
import { Compass } from "lucide-react";

export default function NotFound() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center px-4 text-center">
      <Compass size={40} className="mb-4 text-gold" />
      <h1 className="font-display text-xl font-semibold text-espresso">Page not found</h1>
      <p className="mt-2 max-w-sm text-sm text-espresso-soft">
        The page you&apos;re looking for doesn&apos;t exist or may have been moved.
      </p>
      <Link
        href="/"
        className="mt-6 rounded-full bg-espresso px-5 py-2.5 text-sm font-medium text-ivory hover:bg-espresso-soft"
      >
        Go home
      </Link>
    </div>
  );
}
