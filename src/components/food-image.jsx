import { useEffect, useRef, useState } from "react";
import { Utensils } from "lucide-react";
import { cn } from "@/lib/utils";

export function FoodImage({
  src,
  alt,
  className,
  containerClassName,
  loading = "lazy",
  fetchPriority,
}) {
  const imgRef = useRef(null);
  const [status, setStatus] = useState(() => (src ? "loading" : "error"));

  useEffect(() => {
    if (!src) {
      setStatus("error");
      return;
    }
    const img = imgRef.current;
    if (img && img.complete) {
      setStatus(img.naturalWidth > 0 ? "loaded" : "error");
    } else {
      setStatus("loading");
    }
  }, [src]);

  if (!src || status === "error") {
    return (
      <div
        className={cn(
          "flex h-full w-full flex-col items-center justify-center gap-2 bg-muted text-muted-foreground",
          containerClassName
        )}
        role="img"
        aria-label={alt || "Dish image unavailable"}
      >
        <Utensils className="h-6 w-6 opacity-45" strokeWidth={1.5} />
        <span className="text-xs font-medium opacity-75">Image unavailable</span>
      </div>
    );
  }

  return (
    <div className={cn("relative h-full w-full overflow-hidden bg-muted", containerClassName)}>
      {status === "loading" && (
        <div
          aria-hidden="true"
          className="skeleton-shimmer absolute inset-0 h-full w-full"
        />
      )}
      <img
        ref={imgRef}
        src={src}
        alt={alt}
        loading={loading}
        fetchPriority={fetchPriority}
        decoding="async"
        referrerPolicy="no-referrer"
        onLoad={() => setStatus("loaded")}
        onError={() => setStatus("error")}
        className={cn(
          "h-full w-full object-cover transition-opacity duration-500 ease-out",
          status === "loaded" ? "opacity-100" : "opacity-0",
          className
        )}
      />
    </div>
  );
}
