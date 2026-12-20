import { useEffect, useMemo, useState } from "react";
import { Search, X } from "lucide-react";

import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { MenuCard } from "@/components/menu-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useMenuData } from "@/lib/menu";
import { cn } from "@/lib/utils";

export default function Menu() {
  const { data, isLoading, isError, refetch } = useMenuData();
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [query, setQuery] = useState("");

  useEffect(() => {
    document.title = "Menu — Tradish";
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

  const clearFilters = () => {
    setSelectedCategory("all");
    setQuery("");
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <SiteHeader />

      <main className="mx-auto max-w-6xl px-5 pb-12 pt-10 sm:px-8 sm:pt-14">
        <header className="max-w-2xl">
          <h1 className="font-display text-4xl text-foreground sm:text-5xl">Our menu</h1>
          <p className="mt-2.5 text-base text-muted-foreground">
            Everything we are preparing at Tradish. Filter by category or search for a dish.
          </p>
        </header>

        {/* Controls */}
        <div className="mt-8 flex flex-col gap-4 border-b border-border pb-6 lg:flex-row lg:items-center lg:justify-between">
          <div
            className="flex flex-wrap items-center gap-1.5"
            role="tablist"
            aria-label="Filter menu by category"
          >
            <button
              type="button"
              role="tab"
              aria-selected={selectedCategory === "all"}
              onClick={() => setSelectedCategory("all")}
              className={cn(
                "h-9 rounded-md px-3.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                selectedCategory === "all"
                  ? "bg-foreground text-background"
                  : "bg-secondary text-secondary-foreground hover:bg-muted"
              )}
            >
              All
            </button>
            {categories.map((category) => (
              <button
                key={category.id}
                type="button"
                role="tab"
                aria-selected={selectedCategory === category.id}
                onClick={() => setSelectedCategory(category.id)}
                className={cn(
                  "h-9 rounded-md px-3.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  selectedCategory === category.id
                    ? "bg-foreground text-background"
                    : "bg-secondary text-secondary-foreground hover:bg-muted"
                )}
              >
                {category.name}
              </button>
            ))}
          </div>

          <div className="relative w-full lg:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search dishes..."
              aria-label="Search menu items"
              className="h-10 bg-card pl-9 pr-9"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 grid h-6 w-6 -translate-y-1/2 place-items-center rounded text-muted-foreground hover:text-foreground"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Content */}
        {isLoading ? (
          <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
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
          <div className="mt-12 rounded-lg border border-border bg-card p-10 text-center">
            <h2 className="font-sans text-base font-semibold text-foreground">
              Could not load the menu
            </h2>
            <p className="mt-1.5 text-sm text-muted-foreground">
              Something went wrong while fetching dishes. Please try again.
            </p>
            <Button variant="outline" size="sm" className="mt-5 rounded-md" onClick={() => refetch()}>
              Try again
            </Button>
          </div>
        ) : allItems.length === 0 || categories.length === 0 ? (
          <div className="mt-12 rounded-lg border border-border bg-card p-10 text-center">
            <h2 className="font-sans text-base font-semibold text-foreground">
              No menu items yet
            </h2>
            <p className="mt-1.5 text-sm text-muted-foreground">
              Check back soon for fresh dishes from our kitchen.
            </p>
          </div>
        ) : groupedSections ? (
          <div className="mt-10 space-y-14">
            {groupedSections.map(({ category, items }) => (
              <section key={category.id} aria-labelledby={`cat-${category.id}`}>
                <div className="mb-6 flex items-baseline gap-3">
                  <h2 id={`cat-${category.id}`} className="font-display text-2xl text-foreground sm:text-3xl">
                    {category.name}
                  </h2>
                  <span className="text-xs tabular-nums text-muted-foreground">
                    {items.length} {items.length === 1 ? "item" : "items"}
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {items.map((item) => (
                    <MenuCard key={item.id} item={item} />
                  ))}
                </div>
              </section>
            ))}
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="mt-12 rounded-lg border border-border bg-card p-10 text-center">
            <h2 className="font-sans text-base font-semibold text-foreground">
              No matching dishes
            </h2>
            <p className="mt-1.5 text-sm text-muted-foreground">
              Try another keyword or clear your filters to see everything on the menu.
            </p>
            {hasFilters && (
              <Button variant="outline" size="sm" className="mt-5 rounded-md" onClick={clearFilters}>
                Clear filters
              </Button>
            )}
          </div>
        ) : (
          <div className="mt-8">
            <div className="mb-6 flex items-center justify-between gap-4">
              <p className="text-sm text-muted-foreground tabular-nums">
                Showing {filteredItems.length} {filteredItems.length === 1 ? "dish" : "dishes"}
                {selectedCategory !== "all" ? ` in ${categoriesById.get(selectedCategory)}` : ""}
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
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {filteredItems.map((item) => (
                <MenuCard
                  key={item.id}
                  item={item}
                  categoryName={selectedCategory === "all" ? categoriesById.get(item.category_id) : undefined}
                />
              ))}
            </div>
          </div>
        )}
      </main>

      <SiteFooter />
    </div>
  );
}
