import { useEffect, useMemo } from "react";
import { Link, useLocation } from "react-router-dom";
import { ArrowRight } from "lucide-react";

import heroImg from "@/assets/hero-feast.jpg";
import chefImg from "@/assets/chef.jpg";

import { Button } from "@/components/ui/button";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { MenuCard } from "@/components/menu-card";
import { FoodImage } from "@/components/food-image";
import { useMenuData } from "@/lib/menu";

const steps = [
  {
    number: "01",
    title: "Explore the menu",
    description: "Browse what we are cooking and check what is currently available.",
  },
  {
    number: "02",
    title: "Choose your food",
    description: "Add the dishes and drinks you want to your cart and adjust quantities.",
  },
  {
    number: "03",
    title: "Place your order",
    description: "Enter your delivery details, see the delivery fee, and complete checkout.",
  },
  {
    number: "04",
    title: "Receive your order",
    description: "We prepare your meal fresh and send it out to your address.",
  },
];

export default function Index() {
  const { hash } = useLocation();
  const { data, isLoading, isError, refetch } = useMenuData();

  useEffect(() => {
    document.title = "Tradish — Fresh Nigerian food, ordered simply";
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
        <section className="mx-auto max-w-6xl px-5 pb-16 pt-12 sm:px-8 sm:pb-24 sm:pt-16">
          <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-6">
              <p className="text-sm font-medium text-primary">Tradish Restaurant</p>
              <h1 className="mt-3 font-display text-4xl leading-[1.08] text-foreground sm:text-5xl lg:text-[3.5rem]">
                Good food. No long stories.
              </h1>
              <p className="mt-5 max-w-lg text-base leading-relaxed text-muted-foreground sm:text-lg">
                Hungry? Find something you love, place your order, and let Tradish handle the rest.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-5">
                <Button asChild size="lg" className="h-11 rounded-md px-6 text-sm font-medium">
                  <Link to="/menu">
                    Explore our menu
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
                <a
                  href="#how-it-works"
                  className="text-sm font-medium text-foreground underline underline-offset-4 transition-colors hover:text-primary"
                >
                  How ordering works
                </a>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="aspect-[4/3] overflow-hidden rounded-lg bg-muted">
                <FoodImage
                  src={heroImg}
                  alt="Nigerian jollof rice, grilled suya skewers, fried plantain, and puff-puff prepared at Tradish"
                  loading="eager"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Popular picks */}
        <section className="border-t border-border/80 bg-card/50 py-16 sm:py-20">
          <div className="mx-auto max-w-6xl px-5 sm:px-8">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h2 className="font-display text-3xl text-foreground sm:text-4xl">
                  Popular picks
                </h2>
                <p className="mt-2 max-w-md text-sm text-muted-foreground sm:text-base">
                  A few dishes straight from our current menu.
                </p>
              </div>
              <Link
                to="/menu"
                className="inline-flex items-center gap-1.5 whitespace-nowrap text-sm font-medium text-primary transition-colors hover:text-primary/80"
              >
                See the full menu
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            {isLoading ? (
              <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="overflow-hidden rounded-lg bg-card shadow-sm">
                    <div className="aspect-[4/3] animate-pulse bg-muted" />
                    <div className="space-y-3 p-5">
                      <div className="h-4 w-2/3 animate-pulse rounded bg-muted" />
                      <div className="h-3 w-full animate-pulse rounded bg-muted" />
                      <div className="h-8 w-full animate-pulse rounded bg-muted" />
                    </div>
                  </div>
                ))}
              </div>
            ) : isError ? (
              <div className="mt-10 rounded-lg border border-border bg-card p-8 text-center">
                <p className="text-sm text-muted-foreground">
                  We could not load the menu right now.
                </p>
                <Button variant="outline" size="sm" className="mt-4 rounded-md" onClick={() => refetch()}>
                  Try again
                </Button>
              </div>
            ) : popularPicks.length === 0 ? (
              <div className="mt-10 rounded-lg border border-border bg-card p-8 text-center">
                <p className="text-sm text-muted-foreground">
                  Our menu is currently being updated. Check back shortly.
                </p>
              </div>
            ) : (
              <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {popularPicks.map((item) => (
                  <MenuCard
                    key={item.id}
                    item={item}
                    categoryName={categoriesById.get(item.category_id)}
                  />
                ))}
              </div>
            )}
          </div>
        </section>

        {/* About Tradish */}
        <section id="about" className="py-16 sm:py-24">
          <div className="mx-auto max-w-6xl px-5 sm:px-8">
            <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-14">
              <div className="lg:col-span-5">
                <div className="aspect-[4/5] overflow-hidden rounded-lg bg-muted">
                  <FoodImage
                    src={chefImg}
                    alt="Cooking freshly prepared rice in the Tradish kitchen"
                  />
                </div>
              </div>

              <div className="lg:col-span-7">
                <p className="text-sm font-medium text-primary">About Tradish</p>
                <h2 className="mt-3 font-display text-3xl leading-tight text-foreground sm:text-4xl">
                  One kitchen, cooked fresh when you order.
                </h2>
                <div className="mt-5 max-w-xl space-y-4 text-base leading-relaxed text-muted-foreground">
                  <p>
                    Tradish is a single Nigerian restaurant focused on keeping things simple:
                    familiar dishes, clear prices, and straightforward online ordering.
                  </p>
                  <p>
                    Whether you are picking up lunch for yourself or ordering dinner for the
                    people around you, everything comes straight from our kitchen in Damaturu
                    without middlemen or clutter.
                  </p>
                </div>
                <div className="mt-7">
                  <Button asChild variant="outline" className="h-10 rounded-md px-5 text-sm font-medium">
                    <Link to="/menu">Browse dishes</Link>
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* How ordering works */}
        <section id="how-it-works" className="border-t border-border/80 py-16 sm:py-20">
          <div className="mx-auto max-w-6xl px-5 sm:px-8">
            <div className="max-w-xl">
              <h2 className="font-display text-3xl text-foreground sm:text-4xl">
                How ordering works
              </h2>
              <p className="mt-2 text-sm text-muted-foreground sm:text-base">
                Four simple steps from browsing to eating.
              </p>
            </div>

            <ol className="mt-10 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
              {steps.map((step) => (
                <li key={step.number} className="border-t border-border pt-5">
                  <span className="text-xs font-semibold tabular-nums text-primary">
                    {step.number}
                  </span>
                  <h3 className="mt-2 font-sans text-base font-semibold text-foreground">
                    {step.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                    {step.description}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Final CTA */}
        <section className="py-12 sm:py-16">
          <div className="mx-auto max-w-6xl px-5 sm:px-8">
            <div className="flex flex-col items-start justify-between gap-6 rounded-lg bg-secondary px-7 py-10 sm:flex-row sm:items-center sm:px-12 sm:py-12">
              <div className="max-w-lg">
                <h2 className="font-display text-2xl text-foreground sm:text-3xl">
                  Ready to decide what you are eating?
                </h2>
                <p className="mt-2 text-sm text-muted-foreground sm:text-base">
                  Check the menu, add what looks good, and place your order in a couple of minutes.
                </p>
              </div>
              <Button asChild size="lg" className="h-11 shrink-0 rounded-md px-6 text-sm font-medium whitespace-nowrap">
                <Link to="/menu">
                  Explore our menu
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
