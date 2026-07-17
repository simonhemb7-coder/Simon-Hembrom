"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { LogIn } from "lucide-react";
import { Button, Card } from "@/components/ui";
import { useToast } from "@/components/toast";

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginForm />
    </Suspense>
  );
}

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const { showToast } = useToast();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Something went wrong.");
        return;
      }
      showToast(`Welcome back, ${data.user.name.split(" ")[0]}!`, "success");
      const redirectTo = params.get("redirect") ?? defaultRedirect(data.user.role);
      router.push(redirectTo);
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto flex max-w-md flex-col px-4 py-16 sm:px-6">
      <h1 className="font-serif text-3xl font-semibold text-espresso-900">
        Sign in
      </h1>
      <p className="mt-2 text-sm text-espresso-500">
        Welcome back. Enter your details to continue learning.
      </p>
      <Card className="mt-8 p-6">
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {error && (
            <div className="rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">
              {error}
            </div>
          )}
          <label className="flex flex-col gap-1.5 text-sm font-medium text-espresso-700">
            Email
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="rounded-lg border border-espresso-200 px-3 py-2.5 text-base focus:border-gold-500 focus:outline-none"
              placeholder="you@example.com"
            />
          </label>
          <label className="flex flex-col gap-1.5 text-sm font-medium text-espresso-700">
            Password
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="rounded-lg border border-espresso-200 px-3 py-2.5 text-base focus:border-gold-500 focus:outline-none"
              placeholder="••••••••"
            />
          </label>
          <Button type="submit" disabled={loading} className="mt-2 w-full">
            <LogIn className="h-4 w-4" />
            {loading ? "Signing in…" : "Sign in"}
          </Button>
        </form>
      </Card>
      <p className="mt-6 text-center text-sm text-espresso-500">
        New here?{" "}
        <Link href="/register" className="font-medium text-gold-600 hover:underline">
          Create an account
        </Link>
      </p>
      <div className="mt-8 rounded-xl border border-dashed border-espresso-200 bg-white/50 p-4 text-xs text-espresso-500">
        <p className="font-medium text-espresso-700">Demo accounts (after seeding):</p>
        <p className="mt-1">student1@example.com · instructor1@example.com · admin@example.com</p>
        <p>Password: password123</p>
      </div>
    </div>
  );
}

function defaultRedirect(role: string) {
  if (role === "ADMIN") return "/admin";
  if (role === "INSTRUCTOR") return "/instructor";
  return "/dashboard";
}
