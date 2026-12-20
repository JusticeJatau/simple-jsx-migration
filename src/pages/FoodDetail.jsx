import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, CheckCircle2, Minus, Plus, XCircle } from "lucide-react";
import { toast } from "sonner";

import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { FoodImage } from "@/components/food-image";
import { MenuCard } from "@/components/menu-card";
import { Button } from "@/components/ui/button";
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
      document.title = `${item.name} — Tradish`;
    } else {
      document.title = "Dish — Tradish";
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

      <main className="mx-auto max-w-6xl px-5 pb-12 pt-8 sm:px-8 sm:pt-12">
        <Link
          to="/menu"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to menu
        </Link>

        {isLoading ? (
          <div className="mt-8 grid gap-10 lg:grid-cols-12">
            <div className="aspect-[4/3] animate-pulse rounded-lg bg-muted lg:col-span-7" />
            <div className="space-y-4 lg:col-span-5">
              <div className="h-4 w-24 animate-pulse rounded bg-muted" />
              <div className="h-9 w-3/4 animate-pulse rounded bg-muted" />
              <div className="h-6 w-28 animate-pulse rounded bg-muted" />
              <div className="h-20 w-full animate-pulse rounded bg-muted" />
              <div className="h-11 w-full animate-pulse rounded bg-muted" />
            </div>
          </div>
        ) : isError ? (
          <div className="mt-10 rounded-lg border border-border bg-card p-10 text-center">
            <h1 className="font-sans text-base font-semibold text-foreground">
              Could not load this dish
            </h1>
            <p className="mt-1.5 text-sm text-muted-foreground">
              Please try again or return to the menu.
            </p>
            <div className="mt-5 flex justify-center gap-3">
              <Button variant="outline" size="sm" className="rounded-md" onClick={() => refetch()}>
                Try again
              </Button>
              <Button asChild size="sm" className="rounded-md">
                <Link to="/menu">View menu</Link>
              </Button>
            </div>
          </div>
        ) : !item ? (
          <div className="mt-10 rounded-lg border border-border bg-card p-10 text-center">
            <h1 className="font-display text-2xl text-foreground">Dish not found</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              This dish may have been removed or renamed.
            </p>
            <Button asChild className="mt-6 rounded-md">
              <Link to="/menu">Explore our menu</Link>
            </Button>
          </div>
        ) : (
          <>
            <div className="mt-8 grid gap-10 lg:grid-cols-12 lg:items-start lg:gap-12">
              <div className="lg:col-span-7">
                <div className="aspect-[4/3] overflow-hidden rounded-lg bg-muted">
                  <FoodImage
                    src={item.image_url}
                    alt={item.name}
                    loading="eager"
                    className={available ? undefined : "opacity-65 grayscale-[25%]"}
                  />
                </div>
              </div>

              <div className="lg:col-span-5">
                {category && (
                  <p className="text-sm text-muted-foreground">{category.name}</p>
                )}

                <h1 className="mt-2 font-display text-3xl leading-tight text-foreground sm:text-4xl">
                  {item.name}
                </h1>

                <p className="mt-4 text-2xl font-semibold tabular-nums text-foreground">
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
                  <p className="mt-6 border-t border-border pt-6 text-base leading-relaxed text-muted-foreground">
                    {item.description}
                  </p>
                )}

                <div className="mt-8 space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-foreground">Quantity</span>
                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        disabled={!available || quantity <= 1}
                        onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                        className="h-10 w-10 rounded-md"
                        aria-label="Decrease quantity"
                      >
                        <Minus className="h-4 w-4" />
                      </Button>
                      <span className="w-10 text-center text-base font-medium tabular-nums">
                        {quantity}
                      </span>
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        disabled={!available}
                        onClick={() => setQuantity((q) => q + 1)}
                        className="h-10 w-10 rounded-md"
                        aria-label="Increase quantity"
                      >
                        <Plus className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>

                  <Button
                    type="button"
                    size="lg"
                    disabled={!available}
                    onClick={handleAdd}
                    className="h-12 w-full rounded-md text-sm font-medium tabular-nums"
                  >
                    {available
                      ? `Add to order · ${formatNaira(item.price_ngn * quantity)}`
                      : "Currently unavailable"}
                  </Button>

                  {inCartQty > 0 && (
                    <p className="text-center text-sm text-muted-foreground">
                      <span className="tabular-nums">{inCartQty}</span> already in your cart.{" "}
                      <Link to="/checkout" className="font-medium text-primary hover:underline">
                        Go to checkout
                      </Link>
                    </p>
                  )}
                </div>
              </div>
            </div>

            {relatedItems.length > 0 && (
              <section className="mt-16 border-t border-border pt-12">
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
                <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {relatedItems.map((related) => (
                    <MenuCard key={related.id} item={related} />
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </main>

      <SiteFooter />
    </div>
  );
}
