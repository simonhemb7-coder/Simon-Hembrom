import { Spinner } from "@/components/ui";

export function PageLoading() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center">
      <Spinner className="h-8 w-8 text-gold-500" />
    </div>
  );
}
