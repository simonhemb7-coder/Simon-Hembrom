import Link from "next/link";
import { GraduationCap } from "lucide-react";

export function Footer() {
  return (
    <footer className="border-t border-espresso-100 bg-ivory-100">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 text-sm text-espresso-500 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex items-center gap-2">
          <GraduationCap className="h-5 w-5 text-gold-600" />
          <span className="font-serif font-semibold text-espresso-800">
            Digital University
          </span>
        </div>
        <p>Learn without limits. Certificates that mean something.</p>
        <div className="flex gap-4">
          <Link href="/courses" className="hover:text-espresso-800">
            Courses
          </Link>
          <Link href="/login" className="hover:text-espresso-800">
            Sign in
          </Link>
        </div>
      </div>
    </footer>
  );
}
