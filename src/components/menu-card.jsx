import { AnimatePresence, motion } from "framer-motion";
import { Link } from "react-router-dom";
import { toast } from "sonner";

import { FoodImage } from "@/components/food-image";
import { QuantityStepper } from "@/components/quantity-stepper";
import { useCart } from "@/lib/cart.jsx";
import { formatNaira } from "@/lib/format";
import { getFoodSlug } from "@/lib/menu";
import { cn } from "@/lib/utils";

export function MenuCard({ item, categoryName }) {
  const { items, add, increment, decrement } = useCart();
  const slug = getFoodSlug(item);
  const available = item.available !== false;
  const cartItem = items.find((p) => p.id === item.id);
  const quantity = cartItem?.quantity ?? 0;

  const handleAdd = () => {
    if (!available) return;
    add({
      id: item.id,
      name: item.name,
      price: item.price_ngn,
      image_url: item.image_url,
    });
    toast.success(`${item.name} added to your order`);
  };

  const handleIncrement = () => {
    if (!available) return;
    increment(item.id);
  };

  const handleDecrement = () => {
    decrement(item.id);
  };

  return (
    <article
      className={cn(
        "group relative flex h-full flex-col overflow-hidden rounded-[14px] bg-card shadow-card transition-[transform,box-shadow] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
        available && "md:hover:-translate-y-0.5 md:hover:shadow-card-hover"
      )}
    >
      <Link
        to={`/food/${slug}`}
        className="relative block aspect-[4/3] w-full overflow-hidden bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
        aria-label={`View details for ${item.name}`}
      >
        <FoodImage
          src={item.image_url}
          alt={item.name}
          className={cn(
            "transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]",
            available
              ? "md:group-hover:scale-[1.045]"
              : "opacity-55 grayscale-[35%]"
          )}
        />
        {!available && (
          <div className="pointer-events-none absolute inset-x-3 bottom-3 flex justify-start">
            <span className="rounded-full bg-foreground/85 px-3 py-1 text-xs font-medium text-background backdrop-blur-sm">
              Sold out
            </span>
          </div>
        )}
      </Link>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            {categoryName && (
              <p className="mb-1 text-xs font-medium text-muted-foreground">
                {categoryName}
              </p>
            )}
            <h3 className="font-sans text-[17px] font-semibold leading-snug tracking-[-0.01em] text-foreground">
              <Link
                to={`/food/${slug}`}
                className="transition-colors duration-150 hover:text-primary focus-visible:outline-none focus-visible:underline"
              >
                {item.name}
              </Link>
            </h3>
          </div>
        </div>

        {item.description && (
          <p className="mt-1.5 line-clamp-2 text-[13.5px] leading-relaxed text-muted-foreground">
            {item.description}
          </p>
        )}

        <div className="mt-auto flex items-center justify-between gap-3 pt-5">
          <span className="text-base font-semibold tabular-nums tracking-[-0.01em] text-foreground">
            {formatNaira(item.price_ngn)}
          </span>

          {!available ? (
            <span className="inline-flex h-9 shrink-0 items-center rounded-full bg-muted px-4 text-xs font-medium text-muted-foreground whitespace-nowrap">
              Unavailable
            </span>
          ) : (
            <div className="relative flex h-9 shrink-0 items-center justify-end">
              <AnimatePresence mode="popLayout" initial={false}>
                {quantity === 0 ? (
                  <motion.button
                    key="add"
                    type="button"
                    initial={{ opacity: 0, scale: 0.92 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.92 }}
                    transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                    whileTap={{ scale: 0.94 }}
                    onClick={handleAdd}
                    className="inline-flex h-9 cursor-pointer items-center justify-center rounded-full bg-primary px-4 text-xs font-medium text-primary-foreground shadow-sm transition-colors duration-150 hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 whitespace-nowrap"
                  >
                    Add to order
                  </motion.button>
                ) : (
                  <motion.div
                    key="stepper"
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <QuantityStepper
                      quantity={quantity}
                      onIncrement={handleIncrement}
                      onDecrement={handleDecrement}
                      size="md"
                      tone="primary"
                      itemName={item.name}
                      showTrashOnOne
                    />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}