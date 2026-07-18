import Link from "next/link";
import { redirect } from "next/navigation";
import { LayoutGrid, PlusCircle, BarChart3 } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";

export default async function InstructorLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login?redirect=/instructor");
  if (user.role !== "INSTRUCTOR" && user.role !== "ADMIN") redirect("/dashboard");

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-semibold text-espresso sm:text-3xl">Instructor Studio</h1>
          <p className="text-sm text-espresso-soft">Manage your courses, content, and revenue.</p>
        </div>
        <nav className="flex flex-wrap gap-2">
          <Link
            href="/instructor"
            className="flex items-center gap-1.5 rounded-full border border-espresso/15 px-3.5 py-2 text-sm font-medium text-espresso-soft hover:border-gold hover:text-gold"
          >
            <LayoutGrid size={15} /> My courses
          </Link>
          <Link
            href="/instructor/revenue"
            className="flex items-center gap-1.5 rounded-full border border-espresso/15 px-3.5 py-2 text-sm font-medium text-espresso-soft hover:border-gold hover:text-gold"
          >
            <BarChart3 size={15} /> Revenue
          </Link>
          <Link
            href="/instructor/courses/new"
            className="flex items-center gap-1.5 rounded-full bg-espresso px-3.5 py-2 text-sm font-medium text-ivory hover:bg-espresso-soft"
          >
            <PlusCircle size={15} /> New course
          </Link>
        </nav>
      </div>
      {children}
    </div>
  );
}
