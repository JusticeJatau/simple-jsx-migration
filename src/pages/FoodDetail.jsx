import { motion } from "framer-motion";
import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, CheckCircle2, XCircle } from "lucide-react";
import { toast } from "sonner";

import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { FoodImage } from "@/components/food-image";
import { MenuCard } from "@/components/menu-card";
import { QuantityStepper } from "@/components/quantity-stepper";
import { FoodDetailSkeleton } from "@/components/skeletons";
import { useCart } from "@/lib/cart.jsx";
import { formatNaira } from "@/lib/format";
import { findFoodBySlug, useMenuData } from "@/lib/menu";

export default function FoodDetail() {
  const { slug } = useParams();
  const { data, isLoading, isError, refetch } = useMenuData();
  const { add, items: cartItems } = useCart();
  const [quantity, setQuantity] = useState(1);

  const item = useMemo(() => findFoodBySlug(data?.items, slug), [data?.items, slug]);

  const category = useMemo(
    () => (data?.categories ?? []).find((c) => c.id === item?.category_id) ?? null,
    [data?.categories, item?.category_id]
  );

  const relatedItems = useMemo(() => {
    if (!item || !data?.items) return [];
    const activeCatIds = new Set((data.categories ?? []).map((c) => c.id));
    const others = data.items.filter(
      (i) => i.id !== item.id && i.available !== false && activeCatIds.has(i.category_id)
    );
    const sameCategory = others.filter((i) => i.category_id === item.category_id);
    const otherCategories = others.filter((i) => i.category_id !== item.category_id);
    return [...sameCategory, ...otherCategories].slice(0, 3);
  }, [data?.categories, data?.items, item]);

  const inCartQty = useMemo(
    () => cartItems.find((i) => i.id === item?.id)?.quantity ?? 0,
    [cartItems, item?.id]
  );

  useEffect(() => {
    setQuantity(1);
    window.scrollTo({ top: 0 });
  }, [slug]);

  useEffect(() => {
    if (item) {
      document.title = `${item.name} - Tradish`;
    } else {
      document.title = "Dish - Tradish";
    }
  }, [item]);

  const available = item?.available !== false;

  const handleAdd = () => {
    if (!item || !available) return;
    add(
      {
        id: item.id,
        name: item.name,
        price: item.price_ngn,
        image_url: item.image_url,
      },
      quantity
    );
    toast.success(`Added ${quantity} × ${item.name} to your order`);
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <SiteHeader />

      <main className="mx-auto max-w-6xl px-5 pb-14 pt-8 sm:px-8 sm:pt-12">
        <Link
          to="/menu"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to menu
        </Link>

        {isLoading ? (
          <FoodDetailSkeleton />
        ) : isError ? (
          <div className="mt-10 rounded-2xl bg-card p-12 text-center shadow-card">
            <h1 className="font-sans text-base font-semibold text-foreground">
              Could not load this dish
            </h1>
            <p className="mt-1.5 text-sm text-muted-foreground">
              Please try again or return to the menu.
            </p>
            <div className="mt-6 flex justify-center gap-3">
              <button
                type="button"
                onClick={() => refetch()}
                className="inline-flex h-10 items-center justify-center rounded-full bg-secondary px-5 text-sm font-medium text-secondary-foreground hover:bg-muted"
              >
                Try again
              </button>
              <Link
                to="/menu"
                className="inline-flex h-10 items-center justify-center rounded-full bg-primary px-5 text-sm font-medium text-primary-foreground hover:bg-primary/90"
              >
                View menu
              </Link>
            </div>
          </div>
        ) : !item ? (
          <div className="mt-10 rounded-2xl bg-card p-12 text-center shadow-card">
            <h1 className="font-display text-2xl text-foreground">Dish not found</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              This dish may have been removed or renamed.
            </p>
            <Link
              to="/menu"
              className="mt-6 inline-flex h-10 items-center justify-center rounded-full bg-primary px-6 text-sm font-medium text-primary-foreground hover:bg-primary/90"
            >
              Explore our menu
            </Link>
          </div>
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="mt-8 grid gap-10 lg:grid-cols-12 lg:items-start lg:gap-14">
              <div className="lg:col-span-7">
                <div className="aspect-[4/3] overflow-hidden rounded-2xl bg-muted shadow-media">
                  <FoodImage
                    src={item.image_url}
                    alt={item.name}
                    loading="eager"
                    fetchPriority="high"
                    className={available ? undefined : "opacity-60 grayscale-[25%]"}
                  />
                </div>
              </div>

              <div className="lg:col-span-5">
                {category && (
                  <p className="text-sm font-medium text-muted-foreground">{category.name}</p>
                )}

                <h1 className="mt-2 font-display text-3xl font-extrabold leading-tight tracking-[-0.025em] text-foreground sm:text-4xl">
                  {item.name}
                </h1>

                <p className="mt-4 text-2xl font-semibold tabular-nums tracking-[-0.02em] text-foreground">
                  {formatNaira(item.price_ngn)}
                </p>

                <div className="mt-4 flex items-center gap-2 text-sm">
                  {available ? (
                    <>
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                      <span className="text-foreground">Available now</span>
                    </>
                  ) : (
                    <>
                      <XCircle className="h-4 w-4 text-muted-foreground" />
                      <span className="text-muted-foreground">Currently sold out</span>
                    </>
                  )}
                </div>

                {item.description && (
                  <p className="mt-6 border-t border-border/70 pt-6 text-base leading-relaxed text-muted-foreground">
                    {item.description}
                  </p>
                )}

                <div className="mt-8 space-y-5">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-foreground">Quantity</span>
                    <QuantityStepper
                      quantity={quantity}
                      onIncrement={() => setQuantity((q) => q + 1)}
                      onDecrement={() => setQuantity((q) => Math.max(1, q - 1))}
                      size="lg"
                      tone="subtle"
                      itemName={item.name}
                      min={1}
                      className={!available ? "pointer-events-none opacity-45" : undefined}
                    />
                  </div>

                  <motion.button
                    type="button"
                    whileTap={available ? { scale: 0.98 } : undefined}
                    disabled={!available}
                    onClick={handleAdd}
                    className="inline-flex h-12 w-full cursor-pointer items-center justify-center rounded-full bg-primary px-6 text-sm font-medium tabular-nums text-primary-foreground shadow-sm transition-colors duration-150 hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50"
                  >
                    {available
                      ? `Add to order · ${formatNaira(item.price_ngn * quantity)}`
                      : "Currently unavailable"}
                  </motion.button>

                  {inCartQty > 0 && (
                    <p className="text-center text-sm text-muted-foreground">
                      <span className="tabular-nums font-medium text-foreground">
                        {inCartQty}
                      </span>{" "}
                      already in your cart.{" "}
                      <Link to="/checkout" className="font-medium text-primary hover:underline">
                        Go to checkout
                      </Link>
                    </p>
                  )}
                </div>
              </div>
            </div>

            {relatedItems.length > 0 && (
              <section className="mt-20 border-t border-border/70 pt-12">
                <div className="flex items-baseline justify-between gap-4">
                  <h2 className="font-display text-2xl text-foreground sm:text-3xl">
                    More from the menu
                  </h2>
                  <Link
                    to="/menu"
                    className="text-sm font-medium text-primary hover:underline whitespace-nowrap"
                  >
                    View all
                  </Link>
                </div>
                <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-7">
                  {relatedItems.map((related) => (
                    <MenuCard key={related.id} item={related} />
                  ))}
                </div>
              </section>
            )}
          </motion.div>
        )}
      </main>

      <SiteFooter />
    </div>
  );
}
