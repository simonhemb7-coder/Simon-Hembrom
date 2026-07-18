import Link from "next/link";
import { redirect } from "next/navigation";
import { BookOpen, Trophy, TrendingUp, Award, CheckCircle2, FileQuestion, XCircle } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { getStudentDashboard } from "@/lib/dashboard";
import { EmptyState } from "@/components/EmptyState";

export const metadata = { title: "Dashboard — Digital University" };

function timeAgo(date: Date): string {
  const seconds = Math.floor((Date.now() - date.getTime()) / 1000);
  const units: [number, string][] = [
    [60, "s"],
    [60, "m"],
    [24, "h"],
    [7, "d"],
  ];
  let value = seconds;
  let unit = "s";
  for (const [size, label] of units) {
    if (value < size) {
      unit = label;
      break;
    }
    value = Math.floor(value / size);
    unit = label;
  }
  if (seconds < 60) return "just now";
  return `${value}${unit} ago`;
}

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?redirect=/dashboard");
  if (user.role !== "STUDENT") redirect(user.role === "ADMIN" ? "/admin" : "/instructor");

  const { enrollments, activity, totalCertificates, avgProgress } = await getStudentDashboard(user.id);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <h1 className="font-display text-2xl font-semibold text-espresso sm:text-3xl">
        Welcome back, {user.name.split(" ")[0]}
      </h1>
      <p className="mt-1 text-sm text-espresso-soft">Here&apos;s where you left off.</p>

      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-espresso/10 bg-white p-4">
          <BookOpen size={18} className="mb-2 text-gold" />
          <p className="font-display text-xl font-semibold text-espresso">{enrollments.length}</p>
          <p className="text-xs text-espresso-soft">Enrolled courses</p>
        </div>
        <div className="rounded-xl border border-espresso/10 bg-white p-4">
          <TrendingUp size={18} className="mb-2 text-gold" />
          <p className="font-display text-xl font-semibold text-espresso">{avgProgress}%</p>
          <p className="text-xs text-espresso-soft">Average progress</p>
        </div>
        <div className="rounded-xl border border-espresso/10 bg-white p-4">
          <Award size={18} className="mb-2 text-gold" />
          <p className="font-display text-xl font-semibold text-espresso">{totalCertificates}</p>
          <p className="text-xs text-espresso-soft">Certificates earned</p>
        </div>
        <div className="rounded-xl border border-espresso/10 bg-white p-4">
          <Trophy size={18} className="mb-2 text-gold" />
          <p className="font-display text-xl font-semibold text-espresso">
            {enrollments.filter((e) => e.completedAt).length}
          </p>
          <p className="text-xs text-espresso-soft">Courses completed</p>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <h2 className="mb-3 font-display text-lg font-semibold text-espresso">My courses</h2>
          {enrollments.length === 0 ? (
            <EmptyState
              icon={BookOpen}
              title="No enrollments yet"
              description="Browse the catalog and start your first course — there's even a free one to try."
              actionHref="/courses"
              actionLabel="Browse courses"
            />
          ) : (
            <div className="flex flex-col gap-3">
              {enrollments.map((e) => (
                <Link
                  key={e.courseId}
                  href={
                    e.completedAt
                      ? `/courses/${e.courseSlug}`
                      : e.progress.nextLesson
                        ? `/learn/${e.courseSlug}/${e.progress.nextLesson.lessonId}`
                        : `/courses/${e.courseSlug}`
                  }
                  className="flex items-center gap-4 rounded-xl border border-espresso/10 bg-white p-4 transition hover:border-gold"
                >
                  <div
                    className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg text-2xl"
                    style={{ background: `linear-gradient(135deg, ${e.coverColorFrom}, ${e.coverColorTo})` }}
                  >
                    {e.coverEmoji}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-espresso">{e.courseTitle}</p>
                    <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-ivory-dim">
                      <div className="h-full rounded-full bg-gold" style={{ width: `${e.progress.percent}%` }} />
                    </div>
                    <p className="mt-1 text-xs text-espresso-soft">
                      {e.completedAt
                        ? "Completed"
                        : e.progress.nextLesson
                          ? `Next: ${e.progress.nextLesson.title}`
                          : `${e.progress.percent}% complete`}
                    </p>
                  </div>
                  {e.completedAt && <Trophy size={18} className="shrink-0 text-gold" />}
                </Link>
              ))}
            </div>
          )}
        </div>

        <div>
          <h2 className="mb-3 font-display text-lg font-semibold text-espresso">Recent activity</h2>
          {activity.length === 0 ? (
            <p className="text-sm text-espresso-soft">Nothing yet — complete a lesson to see it here.</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {activity.map((item, i) => (
                <li key={i} className="flex items-start gap-2 rounded-lg border border-espresso/10 bg-white p-3">
                  {item.type === "lesson" ? (
                    <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-emerald-600" />
                  ) : item.passed ? (
                    <FileQuestion size={16} className="mt-0.5 shrink-0 text-gold" />
                  ) : (
                    <XCircle size={16} className="mt-0.5 shrink-0 text-red-500" />
                  )}
                  <div className="min-w-0">
                    <p className="truncate text-xs font-medium text-espresso">{item.label}</p>
                    <p className="text-xs text-espresso-soft">
                      {item.courseTitle} · {timeAgo(item.at)}
                      {item.type === "quiz" ? ` · ${item.score}%` : ""}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
