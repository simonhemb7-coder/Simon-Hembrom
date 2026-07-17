"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { UserPlus } from "lucide-react";
import { Button, Card } from "@/components/ui";
import { useToast } from "@/components/toast";
import { cn } from "@/lib/utils";

export default function RegisterPage() {
  const router = useRouter();
  const { showToast } = useToast();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"STUDENT" | "INSTRUCTOR">("STUDENT");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password, role }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Something went wrong.");
        return;
      }
      showToast(`Welcome to Digital University, ${data.user.name.split(" ")[0]}!`, "success");
      router.push(role === "INSTRUCTOR" ? "/instructor" : "/dashboard");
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
        Create your account
      </h1>
      <p className="mt-2 text-sm text-espresso-500">
        Join as a student to learn, or an instructor to teach.
      </p>
      <Card className="mt-8 p-6">
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {error && (
            <div className="rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">
              {error}
            </div>
          )}
          <div className="flex gap-2">
            {(["STUDENT", "INSTRUCTOR"] as const).map((r) => (
              <button
                type="button"
                key={r}
                onClick={() => setRole(r)}
                className={cn(
                  "flex-1 rounded-lg border px-3 py-2.5 text-sm font-medium capitalize",
                  role === r
                    ? "border-gold-500 bg-gold-100 text-espresso-900"
                    : "border-espresso-200 text-espresso-600"
                )}
              >
                {r.toLowerCase()}
              </button>
            ))}
          </div>
          <label className="flex flex-col gap-1.5 text-sm font-medium text-espresso-700">
            Full name
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="rounded-lg border border-espresso-200 px-3 py-2.5 text-base focus:border-gold-500 focus:outline-none"
              placeholder="Ada Lovelace"
            />
          </label>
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
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="rounded-lg border border-espresso-200 px-3 py-2.5 text-base focus:border-gold-500 focus:outline-none"
              placeholder="At least 8 characters"
            />
          </label>
          <Button type="submit" disabled={loading} className="mt-2 w-full">
            <UserPlus className="h-4 w-4" />
            {loading ? "Creating account…" : "Create account"}
          </Button>
        </form>
      </Card>
      <p className="mt-6 text-center text-sm text-espresso-500">
        Already have an account?{" "}
        <Link href="/login" className="font-medium text-gold-600 hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}
