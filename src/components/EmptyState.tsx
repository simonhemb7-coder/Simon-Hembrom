import type { LucideIcon } from "lucide-react";
import Link from "next/link";

export function EmptyState({
  icon: Icon,
  title,
  description,
  actionHref,
  actionLabel,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  actionHref?: string;
  actionLabel?: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-espresso/20 bg-ivory-dim/60 px-6 py-14 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-white text-gold shadow-sm">
        <Icon size={26} />
      </div>
      <h3 className="font-display text-lg font-semibold text-espresso">{title}</h3>
      <p className="mt-1.5 max-w-sm text-sm text-espresso-soft">{description}</p>
      {actionHref && actionLabel && (
        <Link
          href={actionHref}
          className="mt-5 rounded-full bg-espresso px-5 py-2.5 text-sm font-medium text-ivory hover:bg-espresso-soft"
        >
          {actionLabel}
        </Link>
      )}
    </div>
  );
}
