import { Link } from "react-router-dom";
import { Plus } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { FoodImage } from "@/components/food-image";
import { useCart } from "@/lib/cart.jsx";
import { formatNaira } from "@/lib/format";
import { getFoodSlug } from "@/lib/menu";

export function MenuCard({ item, categoryName }) {
  const { add } = useCart();
  const slug = getFoodSlug(item);
  const available = item.available !== false;

  const onAdd = () => {
    if (!available) return;
    add({
      id: item.id,
      name: item.name,
      price: item.price_ngn,
      image_url: item.image_url,
    });
    toast.success(`${item.name} added to your order`);
  };

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-lg bg-card shadow-sm transition-shadow duration-200 hover:shadow-md">
      <Link
        to={`/food/${slug}`}
        className="relative block aspect-[4/3] overflow-hidden bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
      >
        <FoodImage
          src={item.image_url}
          alt={item.name}
          className={
            available
              ? "transition-transform duration-300 group-hover:scale-[1.03]"
              : "opacity-60 grayscale-[30%]"
          }
        />
      </Link>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-baseline justify-between gap-3">
          {categoryName ? (
            <span className="text-xs text-muted-foreground">{categoryName}</span>
          ) : (
            <span />
          )}
          {!available && (
            <span className="text-xs font-medium text-muted-foreground">Sold out</span>
          )}
        </div>

        <h3 className="mt-1 font-sans text-base font-semibold leading-snug text-foreground">
          <Link
            to={`/food/${slug}`}
            className="transition-colors hover:text-primary focus-visible:outline-none focus-visible:underline"
          >
            {item.name}
          </Link>
        </h3>

        {item.description && (
          <p className="mt-1.5 line-clamp-2 flex-1 text-sm leading-relaxed text-muted-foreground">
            {item.description}
          </p>
        )}

        <div className="mt-5 flex items-center justify-between gap-3 pt-1">
          <span className="text-[15px] font-semibold tabular-nums text-foreground">
            {formatNaira(item.price_ngn)}
          </span>
          <Button
            size="sm"
            variant={available ? "default" : "secondary"}
            disabled={!available}
            onClick={onAdd}
            className="h-9 shrink-0 gap-1.5 rounded-md px-3.5 text-xs font-medium whitespace-nowrap"
          >
            {available ? (
              <>
                <Plus className="h-3.5 w-3.5" />
                Add
              </>
            ) : (
              "Unavailable"
            )}
          </Button>
        </div>
      </div>
    </article>
  );
}