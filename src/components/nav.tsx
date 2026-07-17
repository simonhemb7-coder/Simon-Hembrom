"use client";

import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { useState } from "react";
import { GraduationCap, Menu, X, LogOut } from "lucide-react";
import { cn } from "@/lib/utils";

type NavUser = {
  name: string;
  email: string;
  role: "STUDENT" | "INSTRUCTOR" | "ADMIN";
} | null;

export function Nav({ user }: { user: NavUser }) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const pathname = usePathname();

  const links: { href: string; label: string }[] = [
    { href: "/courses", label: "Courses" },
  ];
  if (user?.role === "STUDENT") {
    links.push({ href: "/dashboard", label: "Dashboard" });
    links.push({ href: "/orders", label: "Orders" });
  }
  if (user?.role === "INSTRUCTOR") {
    links.push({ href: "/instructor", label: "My Courses" });
  }
  if (user?.role === "ADMIN") {
    links.push({ href: "/admin", label: "Admin" });
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-40 border-b border-espresso-100 bg-ivory-50/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-espresso-900 text-gold-300">
            <GraduationCap className="h-5 w-5" />
          </span>
          <span className="font-serif text-lg font-semibold tracking-tight text-espresso-900">
            Digital University
          </span>
        </Link>

        <nav className="hidden items-center gap-6 md:flex">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={cn(
                "text-sm font-medium text-espresso-700 hover:text-espresso-900",
                pathname?.startsWith(l.href) && "text-gold-600"
              )}
            >
              {l.label}
            </Link>
          ))}
          {user ? (
            <div className="flex items-center gap-4">
              <span className="text-sm text-espresso-500">Hi, {user.name.split(" ")[0]}</span>
              <button
                onClick={handleLogout}
                className="flex items-center gap-1 rounded-full border border-espresso-200 px-3 py-1.5 text-sm font-medium text-espresso-700 hover:border-espresso-400"
              >
                <LogOut className="h-4 w-4" /> Sign out
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-3">
              <Link
                href="/login"
                className="text-sm font-medium text-espresso-700 hover:text-espresso-900"
              >
                Sign in
              </Link>
              <Link
                href="/register"
                className="rounded-full bg-espresso-900 px-4 py-2 text-sm font-medium text-gold-300 hover:bg-espresso-800"
              >
                Get started
              </Link>
            </div>
          )}
        </nav>

        <button
          className="md:hidden"
          onClick={() => setOpen((o) => !o)}
          aria-label="Toggle menu"
        >
          {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {open && (
        <div className="border-t border-espresso-100 bg-ivory-50 px-4 pb-4 md:hidden">
          <nav className="flex flex-col gap-1 pt-2">
            {links.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                onClick={() => setOpen(false)}
                className="rounded-md px-2 py-2.5 text-sm font-medium text-espresso-700 hover:bg-ivory-100"
              >
                {l.label}
              </Link>
            ))}
            {user ? (
              <button
                onClick={handleLogout}
                className="mt-2 flex items-center gap-2 rounded-md px-2 py-2.5 text-left text-sm font-medium text-espresso-700 hover:bg-ivory-100"
              >
                <LogOut className="h-4 w-4" /> Sign out ({user.name})
              </button>
            ) : (
              <div className="mt-2 flex flex-col gap-2">
                <Link
                  href="/login"
                  onClick={() => setOpen(false)}
                  className="rounded-md px-2 py-2.5 text-sm font-medium text-espresso-700 hover:bg-ivory-100"
                >
                  Sign in
                </Link>
                <Link
                  href="/register"
                  onClick={() => setOpen(false)}
                  className="rounded-full bg-espresso-900 px-4 py-2.5 text-center text-sm font-medium text-gold-300"
                >
                  Get started
                </Link>
              </div>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}
