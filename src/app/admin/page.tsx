import { Users, GraduationCap, BookOpen, ClipboardList, CheckCircle2 } from "lucide-react";
import { getPlatformStats } from "@/lib/admin-analytics";

export const metadata = { title: "Overview — Admin Console" };

export default async function AdminOverviewPage() {
  const stats = await getPlatformStats();

  const cards = [
    { label: "Students", value: stats.totalStudents, icon: Users },
    { label: "Instructors", value: stats.totalInstructors, icon: GraduationCap },
    { label: "Courses", value: stats.totalCourses, icon: BookOpen },
    { label: "Enrollments", value: stats.totalEnrollments, icon: ClipboardList },
    { label: "Completion rate", value: `${stats.completionRate}%`, icon: CheckCircle2 },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
      {cards.map((c) => (
        <div key={c.label} className="rounded-xl border border-espresso/10 bg-white p-4">
          <c.icon size={18} className="mb-2 text-gold" />
          <p className="font-display text-2xl font-semibold text-espresso">{c.value}</p>
          <p className="text-xs text-espresso-soft">{c.label}</p>
        </div>
      ))}
    </div>
  );
}
