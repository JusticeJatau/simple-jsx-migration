import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useMemo, useState } from "react";
import { Search, X } from "lucide-react";

import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { MenuCard } from "@/components/menu-card";
import { MenuSectionSkeleton } from "@/components/skeletons";
import { useMenuData } from "@/lib/menu";
import { cn } from "@/lib/utils";

export default function Menu() {
  const { data, isLoading, isError, refetch } = useMenuData();
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [query, setQuery] = useState("");

  useEffect(() => {
    document.title = "Menu - Tradish";
  }, []);

  const categories = data?.categories ?? [];
  const allItems = data?.items ?? [];

  const categoriesById = useMemo(() => {
    const map = new Map();
    for (const cat of categories) {
      map.set(cat.id, cat.name);
    }
    return map;
  }, [categories]);

  const normalizedQuery = query.trim().toLowerCase();

  const filteredItems = useMemo(() => {
    return allItems.filter((item) => {
      if (!categoriesById.has(item.category_id)) return false;
      if (selectedCategory !== "all" && item.category_id !== selectedCategory) return false;
      if (!normalizedQuery) return true;
      const nameMatch = item.name?.toLowerCase().includes(normalizedQuery);
      const descMatch = item.description?.toLowerCase().includes(normalizedQuery);
      const catMatch = categoriesById.get(item.category_id)?.toLowerCase().includes(normalizedQuery);
      return nameMatch || descMatch || catMatch;
    });
  }, [allItems, categoriesById, selectedCategory, normalizedQuery]);

  const groupedSections = useMemo(() => {
    if (selectedCategory !== "all" || normalizedQuery) return null;
    return categories
      .map((category) => ({
        category,
        items: allItems.filter((item) => item.category_id === category.id),
      }))
      .filter((group) => group.items.length > 0);
  }, [categories, allItems, selectedCategory, normalizedQuery]);

  const hasFilters = selectedCategory !== "all" || normalizedQuery.length > 0;
  const viewKey = `${selectedCategory}-${normalizedQuery}`;

  const clearFilters = () => {
    setSelectedCategory("all");
    setQuery("");
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <SiteHeader />

      <main className="mx-auto max-w-6xl px-5 pb-14 pt-10 sm:px-8 sm:pt-14">
        <header className="max-w-2xl">
          <p className="text-sm font-semibold text-primary">Tradish Kitchen</p>
          <h1 className="mt-1.5 font-display text-4xl font-extrabold tracking-[-0.03em] text-foreground sm:text-5xl">
            Our menu
          </h1>
          <p className="mt-2.5 text-base text-muted-foreground">
            Everything we are preparing at Tradish. Filter by category or search for a dish.
          </p>
        </header>

        {/* Controls */}
        <div className="mt-8 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div
            className="no-scrollbar -mx-5 flex items-center gap-1.5 overflow-x-auto px-5 pb-1 lg:mx-0 lg:px-0 lg:pb-0"
            role="tablist"
            aria-label="Filter menu by category"
          >
            {[{ id: "all", name: "All" }, ...categories].map((category) => {
              const active = selectedCategory === category.id;
              return (
                <button
                  key={category.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedCategory(category.id)}
                  className={cn(
                    "relative inline-flex h-10 shrink-0 cursor-pointer items-center justify-center rounded-full px-4 text-sm font-medium whitespace-nowrap transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    active
                      ? "text-background"
                      : "bg-secondary/80 text-secondary-foreground hover:bg-secondary"
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="menu-category-pill"
                      transition={{ type: "spring", stiffness: 450, damping: 34 }}
                      className="absolute inset-0 rounded-full bg-foreground shadow-sm"
                    />
                  )}
                  <span className="relative z-10">{category.name}</span>
                </button>
              );
            })}
          </div>

          <div className="relative w-full lg:w-72">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search dishes..."
              aria-label="Search menu items"
              className="h-10 w-full rounded-full bg-card pl-10 pr-10 text-sm text-foreground shadow-card placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 grid h-6 w-6 -translate-y-1/2 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Content */}
        <div className="mt-10">
          {isLoading ? (
            <MenuSectionSkeleton cards={6} />
          ) : isError ? (
            <div className="rounded-2xl bg-card p-12 text-center shadow-card">
              <h2 className="font-sans text-base font-semibold text-foreground">
                Could not load the menu
              </h2>
              <p className="mt-1.5 text-sm text-muted-foreground">
                Something went wrong while fetching dishes. Please try again.
              </p>
              <button
                type="button"
                onClick={() => refetch()}
                className="mt-5 inline-flex h-10 items-center justify-center rounded-full bg-primary px-6 text-sm font-medium text-primary-foreground shadow-sm transition-all hover:bg-primary/90 active:scale-95"
              >
                Try again
              </button>
            </div>
          ) : allItems.length === 0 || categories.length === 0 ? (
            <div className="rounded-2xl bg-card p-12 text-center shadow-card">
              <h2 className="font-sans text-base font-semibold text-foreground">
                No menu items yet
              </h2>
              <p className="mt-1.5 text-sm text-muted-foreground">
                Check back soon for fresh dishes from our kitchen.
              </p>
            </div>
          ) : (
            <AnimatePresence mode="wait" initial={false}>
              {groupedSections ? (
                <motion.div
                  key="grouped"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                  className="space-y-16"
                >
                  {groupedSections.map(({ category, items }) => (
                    <section key={category.id} aria-labelledby={`cat-${category.id}`}>
                      <div className="mb-6 flex items-baseline gap-3">
                        <h2
                          id={`cat-${category.id}`}
                          className="font-display text-2xl text-foreground sm:text-3xl"
                        >
                          {category.name}
                        </h2>
                        <span className="text-xs tabular-nums text-muted-foreground">
                          {items.length} {items.length === 1 ? "item" : "items"}
                        </span>
                      </div>
                      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-7">
                        {items.map((item) => (
                          <MenuCard key={item.id} item={item} />
                        ))}
                      </div>
                    </section>
                  ))}
                </motion.div>
              ) : filteredItems.length === 0 ? (
                <motion.div
                  key="empty"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.18 }}
                  className="rounded-2xl bg-card p-12 text-center shadow-card"
                >
                  <h2 className="font-sans text-base font-semibold text-foreground">
                    No matching dishes
                  </h2>
                  <p className="mt-1.5 text-sm text-muted-foreground">
                    Try another keyword or clear your filters to see everything on the menu.
                  </p>
                  {hasFilters && (
                    <button
                      type="button"
                      onClick={clearFilters}
                      className="mt-5 inline-flex h-10 items-center justify-center rounded-full bg-secondary px-6 text-sm font-medium text-secondary-foreground transition-colors hover:bg-muted active:scale-95"
                    >
                      Clear filters
                    </button>
                  )}
                </motion.div>
              ) : (
                <motion.div
                  key={viewKey}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                >
                  <div className="mb-6 flex items-center justify-between gap-4">
                    <p className="text-sm text-muted-foreground tabular-nums">
                      Showing {filteredItems.length}{" "}
                      {filteredItems.length === 1 ? "dish" : "dishes"}
                      {selectedCategory !== "all"
                        ? ` in ${categoriesById.get(selectedCategory)}`
                        : ""}
                      {normalizedQuery ? ` for "${query.trim()}"` : ""}
                    </p>
                    {hasFilters && (
                      <button
                        type="button"
                        onClick={clearFilters}
                        className="text-sm font-medium text-primary hover:underline"
                      >
                        Clear filters
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-7">
                    {filteredItems.map((item) => (
                      <MenuCard
                        key={item.id}
                        item={item}
                        categoryName={
                          selectedCategory === "all"
                            ? categoriesById.get(item.category_id)
                            : undefined
                        }
                      />
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          )}
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
