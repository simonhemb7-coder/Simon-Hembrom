"use client";

import { useState, FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogIn } from "lucide-react";
import { useAuth } from "@/components/providers/AuthProvider";
import { useToast } from "@/components/providers/ToastProvider";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";

function dashboardHref(role: string) {
  if (role === "ADMIN") return "/admin";
  if (role === "INSTRUCTOR") return "/instructor";
  return "/dashboard";
}

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const { setUser } = useAuth();
  const toast = useToast();
  const router = useRouter();

  async function handleSubmit(e: FormEvent) {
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
      setUser(data.user);
      toast(`Welcome back, ${data.user.name.split(" ")[0]}!`);
      router.push(dashboardHref(data.user.role));
      router.refresh();
    } catch {
      setError("Could not reach the server. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-md flex-col justify-center px-4 py-12">
      <div className="mb-8 text-center">
        <span className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-espresso font-display text-xl font-bold text-gold-light">
          DU
        </span>
        <h1 className="font-display text-2xl font-semibold text-espresso">Welcome back</h1>
        <p className="mt-1 text-sm text-espresso-soft">Sign in to continue your learning journey.</p>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-4 rounded-2xl border border-espresso/10 bg-white/60 p-6 shadow-sm">
        {error && (
          <div className="rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>
        )}
        <Input
          label="Email"
          type="email"
          name="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <Input
          label="Password"
          type="password"
          name="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <Button type="submit" loading={loading} className="mt-2 w-full">
          <LogIn size={16} />
          Sign in
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-espresso-soft">
        New here?{" "}
        <Link href="/register" className="font-medium text-gold hover:underline">
          Create an account
        </Link>
      </p>

      <div className="mt-8 rounded-xl border border-gold/30 bg-ivory-dim p-4 text-xs text-espresso-soft">
        <p className="mb-1 font-semibold text-espresso">Demo accounts (password: password123)</p>
        <p>Student — priya.sharma@student.test</p>
        <p>Instructor — meera.nair@digitaluniversity.test</p>
        <p>Admin — admin@digitaluniversity.test</p>
      </div>
    </div>
  );
}
