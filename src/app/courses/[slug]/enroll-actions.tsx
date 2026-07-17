"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ShoppingCart, LogIn } from "lucide-react";
import { Button, LinkButton } from "@/components/ui";
import { useToast } from "@/components/toast";

export function EnrollActions({
  courseId,
  courseSlug,
  isFree,
  isLoggedIn,
  isStudent,
}: {
  courseId: string;
  courseSlug: string;
  isFree: boolean;
  isLoggedIn: boolean;
  isStudent: boolean;
}) {
  const router = useRouter();
  const { showToast } = useToast();
  const [loading, setLoading] = useState(false);

  if (!isLoggedIn) {
    return (
      <LinkButton href={`/login?redirect=/courses/${courseSlug}`} className="w-full">
        <LogIn className="h-4 w-4" /> Sign in to enroll
      </LinkButton>
    );
  }

  if (!isStudent) {
    return (
      <p className="text-center text-sm text-espresso-500">
        Sign in as a student account to enroll in this course.
      </p>
    );
  }

  async function handleFreeEnroll() {
    setLoading(true);
    try {
      const res = await fetch("/api/enrollments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ courseId }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error ?? "Could not enroll.", "error");
        return;
      }
      showToast("Enrolled! Let's get started.", "success");
      router.refresh();
    } catch {
      showToast("Network error. Please try again.", "error");
    } finally {
      setLoading(false);
    }
  }

  if (isFree) {
    return (
      <Button onClick={handleFreeEnroll} disabled={loading} className="w-full">
        {loading ? "Enrolling…" : "Enroll for free"}
      </Button>
    );
  }

  return (
    <LinkButton href={`/checkout/${courseId}`} className="w-full">
      <ShoppingCart className="h-4 w-4" /> Buy course
    </LinkButton>
  );
}
