import { NewCourseForm } from "@/components/instructor/NewCourseForm";

export const metadata = { title: "New course — Instructor Studio" };

export default function NewCoursePage() {
  return (
    <div>
      <h2 className="mb-4 font-display text-xl font-semibold text-espresso">Create a course</h2>
      <NewCourseForm />
    </div>
  );
}
