import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export function useMenuData() {
  return useQuery({
    queryKey: ["menu"],
    queryFn: async () => {
      const [{ data: cats, error: catError }, { data: items, error: itemError }] = await Promise.all([
        supabase.from("categories").select("*").order("sort_order"),
        supabase.from("menu_items").select("*").order("sort_order"),
      ]);
      if (catError) throw catError;
      if (itemError) throw itemError;
      return {
        categories: (cats ?? []).filter((c) => c.active !== false),
        items: items ?? [],
      };
    },
    staleTime: 60_000,
  });
}

export function slugifyFoodName(name) {
  return String(name ?? "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

export function getFoodSlug(item) {
  if (!item) return "";
  if (item.slug) return item.slug;
  const fromName = slugifyFoodName(item.name);
  return fromName || String(item.id ?? "");
}

export function findFoodBySlug(items, slug) {
  if (!Array.isArray(items) || !slug) return null;
  const target = String(slug).toLowerCase();
  return (
    items.find((item) => item.slug && String(item.slug).toLowerCase() === target) ||
    items.find((item) => slugifyFoodName(item.name) === target) ||
    items.find((item) => String(item.id).toLowerCase() === target) ||
    null
  );
}
