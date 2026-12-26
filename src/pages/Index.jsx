import { motion } from "framer-motion";
import { useEffect, useMemo } from "react";
import { Link, useLocation } from "react-router-dom";
import { ArrowRight, CheckCircle2, ShoppingBag, Truck, UtensilsCrossed } from "lucide-react";

import heroImg from "@/assets/hero-feast.jpg";
import chefImg from "@/assets/chef.jpg";

import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { MenuCard } from "@/components/menu-card";
import { FoodImage } from "@/components/food-image";
import { FoodCardSkeleton } from "@/components/skeletons";
import { useMenuData } from "@/lib/menu";

const steps = [
  {
    number: "01",
    icon: UtensilsCrossed,
    title: "Explore the menu",
    description: "Browse what we are cooking and check what is currently available.",
  },
  {
    number: "02",
    icon: ShoppingBag,
    title: "Choose your food",
    description: "Add dishes and drinks to your order and adjust quantities anytime.",
  },
  {
    number: "03",
    icon: CheckCircle2,
    title: "Place your order",
    description: "Enter your delivery details, see the delivery fee, and complete checkout.",
  },
  {
    number: "04",
    icon: Truck,
    title: "Receive your order",
    description: "We prepare your meal fresh and send it out to your address.",
  },
];

export default function Index() {
  const { hash } = useLocation();
  const { data, isLoading, isError, refetch } = useMenuData();

  useEffect(() => {
    document.title = "Tradish - Fresh Nigerian food, ordered simply";
  }, []);

  useEffect(() => {
    if (hash === "#about") {
      const el = document.getElementById("about");
      if (el) el.scrollIntoView({ behavior: "smooth" });
    }
  }, [hash]);

  const categoriesById = useMemo(() => {
    const map = new Map();
    for (const cat of data?.categories ?? []) {
      map.set(cat.id, cat.name);
    }
    return map;
  }, [data?.categories]);

  const popularPicks = useMemo(() => {
    const activeCatIds = new Set((data?.categories ?? []).map((c) => c.id));
    const items = (data?.items ?? []).filter(
      (item) => item.available !== false && activeCatIds.has(item.category_id)
    );
    return items.slice(0, 6);
  }, [data?.categories, data?.items]);

  return (
    <div id="home" className="min-h-screen bg-background text-foreground">
      <SiteHeader />

      <main>
        {/* Hero */}
        <section className="mx-auto max-w-6xl px-5 pb-14 pt-10 sm:px-8 sm:pb-22 sm:pt-14">
          <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
              className="lg:col-span-5"
            >
              <p className="text-sm font-semibold text-primary">Tradish Restaurant</p>
              <h1 className="mt-3 font-display text-4xl font-extrabold leading-[1.06] tracking-[-0.03em] text-foreground sm:text-5xl lg:text-[3.5rem]">
                Good food. No long stories.
              </h1>
              <p className="mt-5 max-w-md text-base leading-relaxed text-muted-foreground sm:text-[17px]">
                Nigerian dishes cooked fresh from our kitchen in Damaturu. Browse the menu, pick your meal, and order directly from Tradish.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-4">
                <Link
                  to="/menu"
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-primary px-7 text-sm font-semibold text-primary-foreground shadow-sm transition-all duration-150 hover:bg-primary/90 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                >
                  Explore menu
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <a
                  href="#how-it-works"
                  className="inline-flex h-12 items-center justify-center rounded-full bg-secondary px-6 text-sm font-medium text-foreground transition-colors duration-150 hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  How it works
                </a>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.985 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
              className="lg:col-span-7"
            >
              <div className="aspect-[16/11] overflow-hidden rounded-2xl bg-muted shadow-media">
                <FoodImage
                  src={heroImg}
                  alt="Nigerian jollof rice, grilled suya skewers, fried plantain, and puff-puff prepared at Tradish"
                  loading="eager"
                  fetchPriority="high"
                />
              </div>
            </motion.div>
          </div>
        </section>

        {/* Popular dishes */}
        <section className="py-16 sm:py-22">
          <div className="mx-auto max-w-6xl px-5 sm:px-8">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-sm font-semibold text-primary">On the menu</p>
                <h2 className="mt-1.5 font-display text-3xl font-bold tracking-[-0.025em] text-foreground sm:text-4xl">
                  Popular dishes
                </h2>
                <p className="mt-2 max-w-md text-sm text-muted-foreground sm:text-base">
                  A selection straight from our current menu.
                </p>
              </div>
              <Link
                to="/menu"
                className="group inline-flex items-center gap-1.5 whitespace-nowrap text-sm font-semibold text-primary transition-colors hover:text-primary/80"
              >
                See the full menu
                <ArrowRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5" />
              </Link>
            </div>

            {isLoading ? (
              <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-7">
                {Array.from({ length: 6 }).map((_, i) => (
                  <FoodCardSkeleton key={i} />
                ))}
              </div>
            ) : isError ? (
              <div className="mt-10 rounded-2xl bg-card p-10 text-center shadow-card">
                <p className="text-sm text-muted-foreground">
                  We could not load the menu right now.
                </p>
                <button
                  type="button"
                  onClick={() => refetch()}
                  className="mt-4 inline-flex h-9 items-center justify-center rounded-full bg-secondary px-5 text-xs font-medium text-secondary-foreground transition-colors hover:bg-muted active:scale-95"
                >
                  Try again
                </button>
              </div>
            ) : popularPicks.length === 0 ? (
              <div className="mt-10 rounded-2xl bg-card p-10 text-center shadow-card">
                <p className="text-sm text-muted-foreground">
                  Our menu is currently being updated. Check back shortly.
                </p>
              </div>
            ) : (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-7"
              >
                {popularPicks.map((item) => (
                  <MenuCard
                    key={item.id}
                    item={item}
                    categoryName={categoriesById.get(item.category_id)}
                  />
                ))}
              </motion.div>
            )}
          </div>
        </section>

        {/* About Tradish */}
        <section id="about" className="py-16 sm:py-24">
          <div className="mx-auto max-w-6xl px-5 sm:px-8">
            <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-16">
              <div className="lg:col-span-5">
                <div className="aspect-[4/5] overflow-hidden rounded-2xl bg-muted shadow-media">
                  <FoodImage
                    src={chefImg}
                    alt="Cooking freshly prepared rice in the Tradish kitchen"
                  />
                </div>
              </div>

              <div className="lg:col-span-7">
                <p className="text-sm font-semibold text-primary">About Tradish</p>
                <h2 className="mt-2 font-display text-3xl font-bold leading-tight tracking-[-0.025em] text-foreground sm:text-4xl">
                  One kitchen, cooked fresh when you order.
                </h2>
                <div className="mt-6 max-w-xl space-y-4 text-base leading-relaxed text-muted-foreground">
                  <p>
                    Tradish is a single Nigerian restaurant focused on keeping things straightforward: familiar dishes, clear prices in Naira, and simple online ordering.
                  </p>
                  <p>
                    Whether you are picking up lunch for yourself or ordering dinner for the people around you, everything comes straight from our kitchen in Damaturu without middlemen or clutter.
                  </p>
                </div>
                <div className="mt-8">
                  <Link
                    to="/menu"
                    className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-secondary px-6 text-sm font-semibold text-foreground transition-all duration-150 hover:bg-muted active:scale-[0.97]"
                  >
                    Browse dishes
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* How ordering works */}
        <section id="how-it-works" className="border-t border-border/70 py-16 sm:py-22">
          <div className="mx-auto max-w-6xl px-5 sm:px-8">
            <div className="max-w-xl">
              <p className="text-sm font-semibold text-primary">Simple process</p>
              <h2 className="mt-1.5 font-display text-3xl font-bold tracking-[-0.025em] text-foreground sm:text-4xl">
                How ordering works
              </h2>
              <p className="mt-2 text-sm text-muted-foreground sm:text-base">
                Four simple steps from browsing to eating.
              </p>
            </div>

            <ol className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {steps.map(({ number, icon: Icon, title, description }) => (
                <li
                  key={number}
                  className="flex flex-col rounded-2xl bg-card p-6 shadow-card"
                >
                  <div className="flex items-center justify-between">
                    <span className="grid h-10 w-10 place-items-center rounded-xl bg-secondary text-primary">
                      <Icon className="h-5 w-5" strokeWidth={1.75} />
                    </span>
                    <span className="font-display text-sm font-bold tabular-nums text-muted-foreground">
                      {number}
                    </span>
                  </div>
                  <h3 className="mt-5 font-display text-lg font-bold tracking-[-0.015em] text-foreground">
                    {title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                    {description}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Final CTA */}
        <section className="py-12 sm:py-16">
          <div className="mx-auto max-w-6xl px-5 sm:px-8">
            <div className="flex flex-col items-start justify-between gap-8 rounded-2xl bg-charcoal px-7 py-12 text-charcoal-foreground shadow-media sm:flex-row sm:items-center sm:px-12 sm:py-14">
              <div className="max-w-lg">
                <h2 className="font-display text-2xl font-bold leading-tight tracking-[-0.025em] sm:text-3xl">
                  Ready to decide what you are eating?
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-charcoal-muted sm:text-base">
                  Check the menu, add what looks good, and place your order in a couple of minutes.
                </p>
              </div>
              <Link
                to="/menu"
                className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-full bg-primary px-7 text-sm font-semibold text-primary-foreground shadow-sm transition-all duration-150 hover:bg-primary/90 active:scale-[0.97] whitespace-nowrap"
              >
                Explore menu
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
