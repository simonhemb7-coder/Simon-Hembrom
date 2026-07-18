import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { QuizRunner } from "@/components/course/QuizRunner";

interface PageProps {
  params: Promise<{ slug: string; quizId: string }>;
}

export default async function QuizPage({ params }: PageProps) {
  const { slug, quizId } = await params;
  const user = await getCurrentUser();
  if (!user) redirect(`/login?redirect=/learn/${slug}/quiz/${quizId}`);
  if (user.role !== "STUDENT") redirect(`/courses/${slug}`);

  return <QuizRunner slug={slug} quizId={quizId} />;
}
