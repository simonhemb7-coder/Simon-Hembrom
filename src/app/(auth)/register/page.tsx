"use client";

import { useState, FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { UserPlus } from "lucide-react";
import { useAuth } from "@/components/providers/AuthProvider";
import { useToast } from "@/components/providers/ToastProvider";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";

export default function RegisterPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"STUDENT" | "INSTRUCTOR">("STUDENT");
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
      setUser(data.user);
      toast(`Welcome to Digital University, ${data.user.name.split(" ")[0]}!`);
      router.push(data.user.role === "INSTRUCTOR" ? "/instructor" : "/dashboard");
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
        <h1 className="font-display text-2xl font-semibold text-espresso">Create your account</h1>
        <p className="mt-1 text-sm text-espresso-soft">Join as a student or start teaching.</p>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-4 rounded-2xl border border-espresso/10 bg-white/60 p-6 shadow-sm">
        {error && (
          <div className="rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>
        )}
        <Input label="Full name" name="name" required value={name} onChange={(e) => setName(e.target.value)} />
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
          autoComplete="new-password"
          minLength={8}
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <div className="flex flex-col gap-1.5">
          <span className="text-sm font-medium text-espresso-soft">I want to</span>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setRole("STUDENT")}
              className={`rounded-lg border px-3 py-2.5 text-sm font-medium transition ${
                role === "STUDENT" ? "border-gold bg-ivory-dim text-espresso" : "border-espresso/20 text-espresso-soft"
              }`}
            >
              Learn
            </button>
            <button
              type="button"
              onClick={() => setRole("INSTRUCTOR")}
              className={`rounded-lg border px-3 py-2.5 text-sm font-medium transition ${
                role === "INSTRUCTOR" ? "border-gold bg-ivory-dim text-espresso" : "border-espresso/20 text-espresso-soft"
              }`}
            >
              Teach
            </button>
          </div>
        </div>
        <Button type="submit" loading={loading} className="mt-2 w-full">
          <UserPlus size={16} />
          Create account
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-espresso-soft">
        Already have an account?{" "}
        <Link href="/login" className="font-medium text-gold hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}
