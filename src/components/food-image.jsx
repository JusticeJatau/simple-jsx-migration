import { useState } from "react";
import { Utensils } from "lucide-react";
import { cn } from "@/lib/utils";

export function FoodImage({ src, alt, className, containerClassName, loading = "lazy" }) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={cn(
          "flex h-full w-full flex-col items-center justify-center gap-2 bg-muted text-muted-foreground",
          containerClassName
        )}
        role="img"
        aria-label={alt || "Dish image unavailable"}
      >
        <Utensils className="h-6 w-6 opacity-50" strokeWidth={1.5} />
        <span className="text-xs">Image unavailable</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={loading}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={cn("h-full w-full object-cover", className)}
    />
  );
}
