import { cn } from "@/lib/utils";

export function ContentSkeleton({ className }) {
  return <div aria-hidden="true" className={cn("skeleton-shimmer rounded-md", className)} />;
}

export function FoodCardSkeleton({ className }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "flex h-full flex-col overflow-hidden rounded-[14px] bg-card shadow-card",
        className
      )}
    >
      <div className="skeleton-shimmer aspect-[4/3] w-full" />
      <div className="flex flex-1 flex-col p-5">
        <ContentSkeleton className="h-5 w-3/4 rounded-md" />
        <div className="mt-2.5 space-y-2">
          <ContentSkeleton className="h-3.5 w-full rounded" />
          <ContentSkeleton className="h-3.5 w-5/6 rounded" />
        </div>
        <div className="mt-auto flex items-center justify-between gap-3 pt-5">
          <ContentSkeleton className="h-5 w-20 rounded-md" />
          <ContentSkeleton className="h-9 w-28 rounded-full" />
        </div>
      </div>
    </div>
  );
}

export function MenuSectionSkeleton({ cards = 6, showHeading = true }) {
  return (
    <div className="space-y-12" role="status" aria-label="Loading menu items">
      <div className="space-y-6">
        {showHeading && (
          <div className="flex items-baseline gap-3">
            <ContentSkeleton className="h-8 w-44 rounded-md" />
            <ContentSkeleton className="h-4 w-16 rounded" />
          </div>
        )}
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-7">
          {Array.from({ length: cards }).map((_, i) => (
            <FoodCardSkeleton key={i} />
          ))}
        </div>
      </div>
      <span className="sr-only">Loading menu items...</span>
    </div>
  );
}

export function FoodDetailSkeleton() {
  return (
    <div
      className="mt-8 grid gap-10 lg:grid-cols-12 lg:items-start lg:gap-12"
      role="status"
      aria-label="Loading dish details"
    >
      <div className="lg:col-span-7">
        <div className="skeleton-shimmer aspect-[4/3] w-full rounded-[14px]" />
      </div>
      <div className="space-y-5 lg:col-span-5">
        <ContentSkeleton className="h-4 w-24 rounded" />
        <ContentSkeleton className="h-10 w-4/5 rounded-md" />
        <ContentSkeleton className="h-8 w-28 rounded-md" />
        <ContentSkeleton className="h-5 w-32 rounded" />
        <div className="space-y-2.5 border-t border-border/70 pt-6">
          <ContentSkeleton className="h-4 w-full rounded" />
          <ContentSkeleton className="h-4 w-full rounded" />
          <ContentSkeleton className="h-4 w-2/3 rounded" />
        </div>
        <div className="flex items-center justify-between pt-4">
          <ContentSkeleton className="h-4 w-16 rounded" />
          <ContentSkeleton className="h-11 w-32 rounded-full" />
        </div>
        <ContentSkeleton className="h-12 w-full rounded-full" />
      </div>
      <span className="sr-only">Loading dish details...</span>
    </div>
  );
}
