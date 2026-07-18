"use client";

import Link from "next/link";
import { useState } from "react";
import { usePathname } from "next/navigation";
import { Menu, X, LayoutDashboard, ShoppingBag, LogOut, ShieldCheck, BookOpen } from "lucide-react";
import { useAuth } from "@/components/providers/AuthProvider";

function dashboardHref(role: string) {
  if (role === "ADMIN") return "/admin";
  if (role === "INSTRUCTOR") return "/instructor";
  return "/dashboard";
}

export function Navbar() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  const links = [{ href: "/courses", label: "Courses", icon: BookOpen }];

  return (
    <header className="sticky top-0 z-50 border-b border-espresso/10 bg-ivory/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
        <Link href="/" className="flex items-center gap-2" onClick={() => setOpen(false)}>
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-espresso text-gold-light font-display text-lg font-bold">
            DU
          </span>
          <span className="font-display text-lg font-semibold text-espresso hidden sm:inline">
            Digital University
          </span>
        </Link>

        <nav className="hidden items-center gap-6 md:flex">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={`text-sm font-medium transition hover:text-gold ${
                pathname?.startsWith(l.href) ? "text-gold" : "text-espresso-soft"
              }`}
            >
              {l.label}
            </Link>
          ))}
          {user && (
            <Link
              href={dashboardHref(user.role)}
              className={`flex items-center gap-1 text-sm font-medium transition hover:text-gold ${
                pathname?.startsWith(dashboardHref(user.role)) ? "text-gold" : "text-espresso-soft"
              }`}
            >
              {user.role === "ADMIN" ? <ShieldCheck size={16} /> : <LayoutDashboard size={16} />}
              {user.role === "ADMIN" ? "Console" : user.role === "INSTRUCTOR" ? "Studio" : "Dashboard"}
            </Link>
          )}
          {user && user.role === "STUDENT" && (
            <Link
              href="/orders"
              className={`flex items-center gap-1 text-sm font-medium transition hover:text-gold ${
                pathname?.startsWith("/orders") ? "text-gold" : "text-espresso-soft"
              }`}
            >
              <ShoppingBag size={16} />
              Orders
            </Link>
          )}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          {user ? (
            <>
              <span
                className="flex h-8 w-8 items-center justify-center rounded-full text-xs font-semibold text-white"
                style={{ backgroundColor: user.avatarColor }}
                title={user.name}
              >
                {user.name.charAt(0).toUpperCase()}
              </span>
              <button
                onClick={() => logout()}
                className="flex items-center gap-1 rounded-full border border-espresso/20 px-3 py-1.5 text-sm font-medium text-espresso-soft transition hover:border-gold hover:text-gold"
              >
                <LogOut size={14} />
                Sign out
              </button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="text-sm font-medium text-espresso-soft hover:text-gold"
              >
                Sign in
              </Link>
              <Link
                href="/register"
                className="rounded-full bg-espresso px-4 py-1.5 text-sm font-medium text-ivory transition hover:bg-espresso-soft"
              >
                Get started
              </Link>
            </>
          )}
        </div>

        <button
          className="md:hidden"
          onClick={() => setOpen((v) => !v)}
          aria-label="Toggle menu"
        >
          {open ? <X size={24} className="text-espresso" /> : <Menu size={24} className="text-espresso" />}
        </button>
      </div>

      {open && (
        <div className="border-t border-espresso/10 bg-ivory px-4 py-3 md:hidden">
          <nav className="flex flex-col gap-1">
            {links.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                onClick={() => setOpen(false)}
                className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium text-espresso-soft hover:bg-ivory-dim"
              >
                <BookOpen size={16} />
                {l.label}
              </Link>
            ))}
            {user && (
              <Link
                href={dashboardHref(user.role)}
                onClick={() => setOpen(false)}
                className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium text-espresso-soft hover:bg-ivory-dim"
              >
                <LayoutDashboard size={16} />
                {user.role === "ADMIN" ? "Console" : user.role === "INSTRUCTOR" ? "Studio" : "Dashboard"}
              </Link>
            )}
            {user && user.role === "STUDENT" && (
              <Link
                href="/orders"
                onClick={() => setOpen(false)}
                className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium text-espresso-soft hover:bg-ivory-dim"
              >
                <ShoppingBag size={16} />
                Orders
              </Link>
            )}
            {user ? (
              <button
                onClick={() => {
                  setOpen(false);
                  logout();
                }}
                className="mt-1 flex items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm font-medium text-espresso-soft hover:bg-ivory-dim"
              >
                <LogOut size={16} />
                Sign out
              </button>
            ) : (
              <div className="mt-2 flex gap-2">
                <Link
                  href="/login"
                  onClick={() => setOpen(false)}
                  className="flex-1 rounded-full border border-espresso/20 px-3 py-2 text-center text-sm font-medium text-espresso"
                >
                  Sign in
                </Link>
                <Link
                  href="/register"
                  onClick={() => setOpen(false)}
                  className="flex-1 rounded-full bg-espresso px-3 py-2 text-center text-sm font-medium text-ivory"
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
