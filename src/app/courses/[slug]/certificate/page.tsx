import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth";
import { formatDate } from "@/lib/format";
import { GraduationCap, Award } from "lucide-react";
import { LinkButton } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function CertificatePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const session = await getSession();
  if (!session || session.role !== "STUDENT") {
    redirect(`/login?redirect=/courses/${slug}/certificate`);
  }

  const course = await prisma.course.findUnique({ where: { slug } });
  if (!course) notFound();

  const certificate = await prisma.certificate.findUnique({
    where: { studentId_courseId: { studentId: session.sub, courseId: course.id } },
  });
  if (!certificate) redirect(`/courses/${slug}`);

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <div className="relative overflow-hidden rounded-2xl border-4 border-double border-gold-500 bg-ivory-50 p-10 text-center shadow-lg print:border-2">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-espresso-900 text-gold-300">
          <GraduationCap className="h-7 w-7" />
        </div>
        <p className="mt-4 text-sm uppercase tracking-[0.3em] text-gold-600">
          Digital University
        </p>
        <h1 className="mt-4 font-serif text-3xl font-semibold text-espresso-900">
          Certificate of Completion
        </h1>
        <p className="mt-6 text-espresso-500">This certifies that</p>
        <p className="mt-2 font-serif text-2xl font-semibold text-espresso-900">
          {session.name}
        </p>
        <p className="mt-4 text-espresso-500">has successfully completed the course</p>
        <p className="mt-2 font-serif text-xl font-semibold text-gold-700">{course.title}</p>
        <div className="mx-auto mt-8 flex max-w-sm items-center justify-center gap-2 text-sm text-espresso-500">
          <Award className="h-4 w-4 text-gold-600" />
          Issued {formatDate(certificate.issuedAt)}
        </div>
        <p className="mt-6 font-mono text-xs text-espresso-300">
          Certificate ID: {certificate.certificateCode}
        </p>
      </div>
      <div className="mt-6 flex justify-center gap-3 print:hidden">
        <LinkButton href={`/courses/${slug}`} variant="secondary">
          Back to course
        </LinkButton>
        <LinkButton href="/dashboard">Go to dashboard</LinkButton>
      </div>
    </div>
  );
}
