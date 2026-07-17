import { Compass } from "lucide-react";
import { LinkButton } from "@/components/ui";

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-4 px-4 py-24 text-center">
      <Compass className="h-12 w-12 text-gold-500" />
      <h1 className="font-serif text-3xl font-semibold text-espresso-900">Page not found</h1>
      <p className="text-espresso-500">
        The page you&apos;re looking for doesn&apos;t exist or may have moved.
      </p>
      <LinkButton href="/">Back to home</LinkButton>
    </div>
  );
}
