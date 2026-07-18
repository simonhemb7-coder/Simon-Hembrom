import Link from "next/link";

export default function Home() {
  return (
    <div className="flex flex-col items-center justify-center px-4 py-24 text-center">
      <h1 className="font-display text-4xl font-semibold text-espresso">Digital University</h1>
      <p className="mt-3 max-w-lg text-espresso-soft">
        Learn without limits. Browse the catalog, track your progress, and earn certificates.
      </p>
      <Link
        href="/courses"
        className="mt-6 rounded-full bg-espresso px-6 py-3 text-sm font-medium text-ivory hover:bg-espresso-soft"
      >
        Browse courses
      </Link>
    </div>
  );
}
