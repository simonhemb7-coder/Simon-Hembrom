import Link from "next/link";
import { redirect } from "next/navigation";
import { LayoutGrid, BookOpen, BarChart3 } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login?redirect=/admin");
  if (user.role !== "ADMIN") redirect("/dashboard");

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-semibold text-espresso sm:text-3xl">Admin Console</h1>
          <p className="text-sm text-espresso-soft">Platform-wide oversight and controls.</p>
        </div>
        <nav className="flex flex-wrap gap-2">
          <Link
            href="/admin"
            className="flex items-center gap-1.5 rounded-full border border-espresso/15 px-3.5 py-2 text-sm font-medium text-espresso-soft hover:border-gold hover:text-gold"
          >
            <LayoutGrid size={15} /> Overview
          </Link>
          <Link
            href="/admin/courses"
            className="flex items-center gap-1.5 rounded-full border border-espresso/15 px-3.5 py-2 text-sm font-medium text-espresso-soft hover:border-gold hover:text-gold"
          >
            <BookOpen size={15} /> Courses
          </Link>
          <Link
            href="/admin/revenue"
            className="flex items-center gap-1.5 rounded-full border border-espresso/15 px-3.5 py-2 text-sm font-medium text-espresso-soft hover:border-gold hover:text-gold"
          >
            <BarChart3 size={15} /> Revenue
          </Link>
        </nav>
      </div>
      {children}
    </div>
  );
}
