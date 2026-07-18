import { notFound } from "next/navigation";
import Link from "next/link";
import { BadgeCheck, ShieldCheck } from "lucide-react";
import { prisma } from "@/lib/db";

interface PageProps {
  params: Promise<{ code: string }>;
}

export default async function CertificatePage({ params }: PageProps) {
  const { code } = await params;
  const certificate = await prisma.certificate.findUnique({
    where: { certificateCode: code },
    include: {
      user: { select: { name: true } },
      course: { select: { title: true, slug: true, category: true, instructor: { select: { name: true } } } },
    },
  });
  if (!certificate) notFound();

  const issuedDate = new Intl.DateTimeFormat("en-IN", { dateStyle: "long" }).format(certificate.issuedAt);

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
      <div className="filigree-border rounded-2xl border-4 border-double border-gold bg-white p-8 text-center shadow-lg sm:p-12">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-espresso text-2xl font-bold text-gold-light">
          DU
        </div>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">Certificate of Completion</p>
        <h1 className="mt-4 font-display text-3xl font-semibold text-espresso">{certificate.user.name}</h1>
        <p className="mt-2 text-sm text-espresso-soft">has successfully completed the course</p>
        <h2 className="mt-2 font-display text-xl font-semibold text-espresso">{certificate.course.title}</h2>
        <p className="mt-1 text-sm text-espresso-soft">{certificate.course.category}</p>

        <div className="mx-auto mt-8 flex max-w-sm items-center justify-between border-t border-espresso/10 pt-6 text-sm text-espresso-soft">
          <div className="text-left">
            <p className="font-medium text-espresso">{certificate.course.instructor.name}</p>
            <p className="text-xs">Instructor</p>
          </div>
          <div className="text-right">
            <p className="font-medium text-espresso">{issuedDate}</p>
            <p className="text-xs">Date issued</p>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-center gap-1.5 text-xs text-espresso-soft">
          <ShieldCheck size={14} className="text-gold" />
          Verification code: <span className="font-mono">{certificate.certificateCode}</span>
        </div>
      </div>

      <div className="mt-6 flex items-center justify-center gap-2 text-sm text-emerald-700">
        <BadgeCheck size={16} />
        This certificate is verified against Digital University&apos;s records.
      </div>

      <div className="mt-6 text-center">
        <Link href={`/courses/${certificate.course.slug}`} className="text-sm font-medium text-gold hover:underline">
          View course
        </Link>
      </div>
    </div>
  );
}
