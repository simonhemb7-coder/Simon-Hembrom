import { LinkButton } from "@/components/ui";
import { GraduationCap, ShieldCheck, Sparkles } from "lucide-react";

export default function Home() {
  return (
    <div>
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
        <div className="flex flex-col items-start gap-6">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-gold-100 px-3 py-1 text-xs font-medium text-gold-700">
            <Sparkles className="h-3.5 w-3.5" /> Premium online learning
          </span>
          <h1 className="max-w-2xl font-serif text-4xl font-semibold leading-tight text-espresso-900 sm:text-5xl">
            Learn without limits. Certificates that mean something.
          </h1>
          <p className="max-w-xl text-lg text-espresso-600">
            Digital University brings together expert instructors, hands-on
            quizzes, and verifiable certificates — all in one focused,
            distraction-free platform.
          </p>
          <div className="flex flex-wrap gap-3">
            <LinkButton href="/courses" size="lg">
              Browse courses
            </LinkButton>
            <LinkButton href="/register" size="lg" variant="secondary">
              Become an instructor
            </LinkButton>
          </div>
        </div>
      </section>

      <section className="border-t border-espresso-100 bg-ivory-100">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-14 sm:grid-cols-3 sm:px-6">
          <Feature
            icon={<GraduationCap className="h-6 w-6" />}
            title="Structured courses"
            desc="Modules, lessons, and quizzes designed to build real skill, step by step."
          />
          <Feature
            icon={<ShieldCheck className="h-6 w-6" />}
            title="Verified certificates"
            desc="Earn a certificate the moment you complete 100% of a course."
          />
          <Feature
            icon={<Sparkles className="h-6 w-6" />}
            title="Learn on the go"
            desc="A mobile-first experience so you can study from anywhere."
          />
        </div>
      </section>
    </div>
  );
}

function Feature({
  icon,
  title,
  desc,
}: {
  icon: React.ReactNode;
  title: string;
  desc: string;
}) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex h-11 w-11 items-center justify-center rounded-full bg-espresso-900 text-gold-300">
        {icon}
      </div>
      <h3 className="font-serif text-lg font-semibold text-espresso-900">
        {title}
      </h3>
      <p className="text-sm text-espresso-600">{desc}</p>
    </div>
  );
}
