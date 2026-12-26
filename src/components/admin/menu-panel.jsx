import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ImagePlus,
  Loader2,
  Pencil,
  Plus,
  Search,
  Trash2,
  UploadCloud,
  Utensils,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatNaira } from "@/lib/format";
import { cn } from "@/lib/utils";

const MAX_IMAGE_SIZE_BYTES = 10 * 1024 * 1024;

function DishThumb({ src, alt }) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    return (
      <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-muted text-muted-foreground">
        <Utensils className="h-4 w-4 opacity-50" strokeWidth={1.6} />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      onError={() => setFailed(true)}
      className="h-12 w-12 shrink-0 rounded-xl bg-muted object-cover"
    />
  );
}

export function MenuPanel() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ["admin-menu"],
    queryFn: async () => {
      const [{ data: cats }, { data: items }] = await Promise.all([
        supabase.from("categories").select("*").order("sort_order"),
        supabase.from("menu_items").select("*").order("sort_order"),
      ]);
      return { categories: cats ?? [], items: items ?? [] };
    },
  });

  const [editing, setEditing] = useState(null);
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");

  const categories = data?.categories ?? [];
  const items = data?.items ?? [];

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (categoryFilter !== "all" && item.category_id !== categoryFilter) return false;
      if (!q) return true;
      return (
        (item.name ?? "").toLowerCase().includes(q) ||
        (item.description ?? "").toLowerCase().includes(q)
      );
    });
  }, [items, search, categoryFilter]);

  const availableCount = useMemo(
    () => items.filter((it) => it.available).length,
    [items]
  );

  const toggleAvailable = async (item, next) => {
    const { error } = await supabase
      .from("menu_items")
      .update({ available: next })
      .eq("id", item.id);
    if (error) {
      toast.error(error.message);
    } else {
      toast.success(next ? `${item.name} is now available` : `${item.name} marked unavailable`);
      qc.invalidateQueries({ queryKey: ["admin-menu"] });
    }
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    setDeleteBusy(true);
    const { error } = await supabase.from("menu_items").delete().eq("id", deleting.id);
    setDeleteBusy(false);
    if (error) {
      toast.error(error.message);
    } else {
      toast.success(`"${deleting.name}" deleted`);
      qc.invalidateQueries({ queryKey: ["admin-menu"] });
      setDeleting(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="flex flex-col gap-4 rounded-2xl border border-border/80 bg-card p-4 shadow-card sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div>
          <p className="font-display text-lg font-bold text-foreground">
            {isLoading ? "Loading menu..." : `${items.length} dishes`}
          </p>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {isLoading
              ? "Fetching categories and items"
              : `${availableCount} available across ${categories.length} categories`}
          </p>
        </div>

        <Button
          onClick={() => setCreating(true)}
          className="h-10 rounded-full bg-primary px-5 text-primary-foreground hover:bg-primary/90"
        >
          <Plus className="mr-1.5 h-4 w-4" />
          Add dish
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search dishes by name or description"
            className="h-10 rounded-full bg-card pl-10 pr-9 text-sm"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <Select value={categoryFilter} onValueChange={setCategoryFilter}>
          <SelectTrigger className="h-10 w-full rounded-full bg-card sm:w-[220px]">
            <SelectValue placeholder="All categories" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All categories</SelectItem>
            {categories.map((c) => (
              <SelectItem key={c.id} value={c.id}>
                {c.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Loading skeleton */}
      {isLoading && (
        <div className="space-y-3 rounded-2xl border border-border/80 bg-card p-5 shadow-card">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="flex items-center gap-4 py-2">
              <div className="skeleton-shimmer h-12 w-12 shrink-0 rounded-xl" />
              <div className="flex-1 space-y-2">
                <div className="skeleton-shimmer h-4 w-40 rounded-full" />
                <div className="skeleton-shimmer h-3 w-64 rounded-full" />
              </div>
              <div className="skeleton-shimmer h-4 w-20 rounded-full" />
            </div>
          ))}
        </div>
      )}

      {/* Empty state */}
      {!isLoading && filteredItems.length === 0 && (
        <div className="rounded-2xl border border-dashed border-border bg-card/60 px-6 py-16 text-center">
          <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-muted text-muted-foreground">
            <Utensils className="h-5 w-5" />
          </div>
          <h3 className="mt-4 font-display text-lg font-bold text-foreground">
            {items.length === 0 ? "No dishes on the menu yet" : "No dishes match your filters"}
          </h3>
          <p className="mt-1 text-sm text-muted-foreground">
            {items.length === 0
              ? "Add your first dish to start taking orders from customers."
              : "Try a different search term or category."}
          </p>
          {items.length === 0 ? (
            <Button onClick={() => setCreating(true)} className="mt-5 rounded-full">
              <Plus className="mr-1.5 h-4 w-4" />
              Add dish
            </Button>
          ) : (
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setSearch("");
                setCategoryFilter("all");
              }}
              className="mt-5 rounded-full"
            >
              Reset filters
            </Button>
          )}
        </div>
      )}

      {/* Desktop table */}
      {!isLoading && filteredItems.length > 0 && (
        <>
          <div className="hidden overflow-hidden rounded-2xl border border-border/80 bg-card shadow-card md:block">
            <table className="w-full text-sm">
              <thead className="border-b border-border/80 bg-muted/35 text-left text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                <tr>
                  <th className="px-5 py-3.5">Dish</th>
                  <th className="px-4 py-3.5">Category</th>
                  <th className="px-4 py-3.5">Price</th>
                  <th className="px-4 py-3.5">Available</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                {filteredItems.map((item) => {
                  const cat = categories.find((c) => c.id === item.category_id);
                  return (
                    <tr
                      key={item.id}
                      className="transition-colors hover:bg-muted/25"
                    >
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3.5">
                          <DishThumb src={item.image_url} alt={item.name} />
                          <div className="min-w-0">
                            <p className="truncate font-medium text-foreground">{item.name}</p>
                            {item.description && (
                              <p className="mt-0.5 line-clamp-1 max-w-sm text-xs text-muted-foreground">
                                {item.description}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-muted-foreground">
                        {cat?.name ?? "-"}
                      </td>
                      <td className="px-4 py-3.5 font-semibold tabular-nums text-foreground">
                        {formatNaira(item.price_ngn)}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2.5">
                          <Switch
                            checked={!!item.available}
                            onCheckedChange={(v) => toggleAvailable(item, v)}
                            aria-label={`Toggle availability for ${item.name}`}
                          />
                          <span className="text-xs text-muted-foreground">
                            {item.available ? "On menu" : "Hidden"}
                          </span>
                        </div>
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex justify-end gap-1">
                          <Button
                            size="icon"
                            variant="ghost"
                            aria-label={`Edit ${item.name}`}
                            className="h-9 w-9 rounded-full"
                            onClick={() => setEditing(item)}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            aria-label={`Delete ${item.name}`}
                            className="h-9 w-9 rounded-full text-destructive hover:bg-destructive/10 hover:text-destructive"
                            onClick={() => setDeleting(item)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile stacked cards */}
          <div className="space-y-3 md:hidden">
            {filteredItems.map((item) => {
              const cat = categories.find((c) => c.id === item.category_id);
              return (
                <div
                  key={item.id}
                  className="rounded-2xl border border-border/80 bg-card p-4 shadow-card"
                >
                  <div className="flex items-start gap-3.5">
                    <DishThumb src={item.image_url} alt={item.name} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <p className="font-medium text-foreground">{item.name}</p>
                        <span className="shrink-0 font-semibold tabular-nums text-foreground">
                          {formatNaira(item.price_ngn)}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {cat?.name ?? "-"}
                      </p>
                      {item.description && (
                        <p className="mt-1.5 line-clamp-2 text-xs text-muted-foreground">
                          {item.description}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="mt-3.5 flex items-center justify-between border-t border-border/70 pt-3">
                    <div className="flex items-center gap-2">
                      <Switch
                        checked={!!item.available}
                        onCheckedChange={(v) => toggleAvailable(item, v)}
                        aria-label={`Toggle availability for ${item.name}`}
                      />
                      <span className="text-xs font-medium text-muted-foreground">
                        {item.available ? "Available" : "Hidden"}
                      </span>
                    </div>
                    <div className="flex gap-1">
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-8 rounded-full px-3 text-xs"
                        onClick={() => setEditing(item)}
                      >
                        <Pencil className="mr-1.5 h-3.5 w-3.5" />
                        Edit
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        aria-label={`Delete ${item.name}`}
                        className="h-8 w-8 rounded-full text-destructive hover:bg-destructive/10 hover:text-destructive"
                        onClick={() => setDeleting(item)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      <MenuItemDialog
        open={creating || !!editing}
        onOpenChange={(o) => {
          if (!o) {
            setCreating(false);
            setEditing(null);
          }
        }}
        categories={categories}
        item={editing}
        onSaved={() => qc.invalidateQueries({ queryKey: ["admin-menu"] })}
      />

      <AlertDialog open={!!deleting} onOpenChange={(o) => !o && !deleteBusy && setDeleting(null)}>
        <AlertDialogContent className="rounded-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-display">Delete dish?</AlertDialogTitle>
            <AlertDialogDescription>
              This will remove <span className="font-medium text-foreground">{deleting?.name}</span> from your menu. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-full" disabled={deleteBusy}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                confirmDelete();
              }}
              disabled={deleteBusy}
              className="rounded-full bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleteBusy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Delete dish
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function MenuItemDialog({ open, onOpenChange, categories, item, onSaved }) {
  const isEdit = !!item;
  const [form, setForm] = useState({
    name: "",
    description: "",
    price_ngn: "",
    image_url: "",
    category_id: "",
    available: true,
    sort_order: 0,
  });
  const [errors, setErrors] = useState({});
  const [dragActive, setDragActive] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState("");
  const [saving, setSaving] = useState(false);
  const fileRef = useRef(null);

  useEffect(() => {
    if (open) {
      setErrors({});
      setUploadStatus("");
      setDragActive(false);
      setForm(
        item
          ? {
              name: item.name ?? "",
              description: item.description ?? "",
              price_ngn: item.price_ngn ?? "",
              image_url: item.image_url ?? "",
              category_id: item.category_id ?? "",
              available: item.available ?? true,
              sort_order: item.sort_order ?? 0,
            }
          : {
              name: "",
              description: "",
              price_ngn: "",
              image_url: "",
              category_id: categories[0]?.id ?? "",
              available: true,
              sort_order: 0,
            }
      );
    }
  }, [open, item, categories]);

  const validateAndUpload = async (file) => {
    if (!file) return;
    if (!file.type || !file.type.startsWith("image/")) {
      setErrors((prev) => ({
        ...prev,
        image: "Please choose a valid image file (JPG, PNG, or WebP).",
      }));
      return;
    }
    if (file.size > MAX_IMAGE_SIZE_BYTES) {
      setErrors((prev) => ({
        ...prev,
        image: "Image must be 10 MB or smaller.",
      }));
      return;
    }

    setErrors((prev) => ({ ...prev, image: undefined }));
    setUploading(true);
    setUploadStatus("Uploading image to storage...");
    try {
      const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
      const path = `${crypto.randomUUID()}.${ext}`;
      const { error } = await supabase.storage
        .from("menu-images")
        .upload(path, file, { cacheControl: "3600" });
      if (error) throw error;
      setUploadStatus("Generating image URL...");
      const { data } = await supabase.storage
        .from("menu-images")
        .createSignedUrl(path, 60 * 60 * 24 * 365 * 5);
      if (!data?.signedUrl) throw new Error("Could not get image URL");
      setForm((f) => ({ ...f, image_url: data.signedUrl }));
      setUploadStatus("");
      toast.success("Image uploaded");
    } catch (e) {
      setUploadStatus("");
      const msg = e instanceof Error ? e.message : "Upload failed";
      setErrors((prev) => ({ ...prev, image: msg }));
      toast.error(msg);
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (uploading) return;
    const file = e.dataTransfer?.files?.[0];
    if (file) validateAndUpload(file);
  };

  const removeImage = () => {
    setForm((f) => ({ ...f, image_url: "" }));
    setErrors((prev) => ({ ...prev, image: undefined }));
  };

  const save = async () => {
    const nextErrors = {};
    const trimmedName = form.name.trim();
    const numericPrice = Number(form.price_ngn);

    if (!trimmedName) nextErrors.name = "Dish name is required.";
    if (!form.category_id) nextErrors.category_id = "Select a category.";
    if (form.price_ngn === "" || Number.isNaN(numericPrice) || numericPrice < 0) {
      nextErrors.price_ngn = "Enter a valid price in Naira.";
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      toast.error("Please review the required fields");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: trimmedName,
        description: form.description.trim(),
        price_ngn: numericPrice,
        category_id: form.category_id,
        available: !!form.available,
        sort_order: Number(form.sort_order) || 0,
        image_url: form.image_url || null,
      };
      const { error } = isEdit
        ? await supabase.from("menu_items").update(payload).eq("id", item.id)
        : await supabase.from("menu_items").insert(payload);
      if (error) throw error;
      toast.success(isEdit ? "Dish updated" : "Dish added");
      onSaved();
      onOpenChange(false);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Save failed");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !saving && !uploading && onOpenChange(o)}>
      <DialogContent className="max-h-[90vh] max-w-xl overflow-y-auto rounded-2xl p-6">
        <DialogHeader>
          <DialogTitle className="font-display text-xl font-bold">
            {isEdit ? "Edit dish" : "Add new dish"}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-5 py-1">
          {/* Dedicated image upload zone */}
          <div className="space-y-2">
            <Label>Dish photo</Label>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              hidden
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) validateAndUpload(file);
              }}
            />

            {form.image_url ? (
              <div className="overflow-hidden rounded-2xl border border-border bg-muted/30">
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-muted">
                  <img
                    src={form.image_url}
                    alt={form.name || "Dish preview"}
                    className="h-full w-full object-cover"
                  />
                  {uploading && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-charcoal/70 text-charcoal-foreground backdrop-blur-xs">
                      <Loader2 className="h-6 w-6 animate-spin text-primary" />
                      <span className="text-xs font-medium">{uploadStatus || "Uploading..."}</span>
                    </div>
                  )}
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                  <p className="text-xs text-muted-foreground">
                    Shown on the menu and dish detail page.
                  </p>
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={uploading}
                      onClick={() => fileRef.current?.click()}
                      className="h-8 rounded-full px-3 text-xs"
                    >
                      <ImagePlus className="mr-1.5 h-3.5 w-3.5" />
                      Replace
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      disabled={uploading}
                      onClick={removeImage}
                      className="h-8 rounded-full px-3 text-xs text-destructive hover:bg-destructive/10 hover:text-destructive"
                    >
                      <Trash2 className="mr-1.5 h-3.5 w-3.5" />
                      Remove
                    </Button>
                  </div>
                </div>
              </div>
            ) : (
              <button
                type="button"
                disabled={uploading}
                onClick={() => fileRef.current?.click()}
                onDragEnter={(e) => {
                  e.preventDefault();
                  setDragActive(true);
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragActive(true);
                }}
                onDragLeave={(e) => {
                  e.preventDefault();
                  setDragActive(false);
                }}
                onDrop={handleDrop}
                className={cn(
                  "flex w-full flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-8 text-center transition-colors",
                  dragActive
                    ? "border-primary bg-primary/5"
                    : "border-border bg-muted/25 hover:border-primary/50 hover:bg-muted/40",
                  uploading && "cursor-not-allowed opacity-70"
                )}
              >
                {uploading ? (
                  <>
                    <Loader2 className="h-7 w-7 animate-spin text-primary" />
                    <p className="mt-3 text-sm font-medium text-foreground">
                      {uploadStatus || "Uploading image..."}
                    </p>
                  </>
                ) : (
                  <>
                    <div className="grid h-11 w-11 place-items-center rounded-full bg-card text-primary shadow-card">
                      <UploadCloud className="h-5 w-5" />
                    </div>
                    <p className="mt-3 text-sm font-medium text-foreground">
                      Click to upload or drag and drop
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      JPG, PNG, or WebP up to 10 MB
                    </p>
                  </>
                )}
              </button>
            )}
            {errors.image && (
              <p className="text-xs font-medium text-destructive">{errors.image}</p>
            )}
          </div>

          {/* Core dish fields */}
          <div className="space-y-1.5">
            <Label htmlFor="dish-name">Dish name *</Label>
            <Input
              id="dish-name"
              value={form.name}
              placeholder="e.g. Smoky Party Jollof"
              onChange={(e) => {
                setForm({ ...form, name: e.target.value });
                if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
              }}
              className={cn(errors.name && "border-destructive")}
            />
            {errors.name && (
              <p className="text-xs font-medium text-destructive">{errors.name}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="dish-desc">Description</Label>
            <Textarea
              id="dish-desc"
              rows={3}
              placeholder="Short description of ingredients, sides, or spice level."
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="dish-price">Price (₦) *</Label>
              <Input
                id="dish-price"
                type="number"
                min={0}
                placeholder="3500"
                value={form.price_ngn}
                onChange={(e) => {
                  setForm({ ...form, price_ngn: e.target.value });
                  if (errors.price_ngn) setErrors((prev) => ({ ...prev, price_ngn: undefined }));
                }}
                className={cn("tabular-nums", errors.price_ngn && "border-destructive")}
              />
              {errors.price_ngn && (
                <p className="text-xs font-medium text-destructive">{errors.price_ngn}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label>Category *</Label>
              <Select
                value={form.category_id}
                onValueChange={(v) => {
                  setForm({ ...form, category_id: v });
                  if (errors.category_id) setErrors((prev) => ({ ...prev, category_id: undefined }));
                }}
              >
                <SelectTrigger className={cn(errors.category_id && "border-destructive")}>
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.category_id && (
                <p className="text-xs font-medium text-destructive">{errors.category_id}</p>
              )}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 sm:items-end">
            <div className="space-y-1.5">
              <Label htmlFor="dish-sort">Sort order</Label>
              <Input
                id="dish-sort"
                type="number"
                value={form.sort_order}
                onChange={(e) => setForm({ ...form, sort_order: e.target.value })}
                className="tabular-nums"
              />
            </div>

            <div className="flex h-10 items-center justify-between rounded-xl border border-border bg-muted/25 px-3.5">
              <Label htmlFor="dish-available" className="cursor-pointer text-sm font-medium">
                Available to order
              </Label>
              <Switch
                id="dish-available"
                checked={!!form.available}
                onCheckedChange={(v) => setForm({ ...form, available: v })}
              />
            </div>
          </div>
        </div>

        <DialogFooter className="gap-2 pt-2">
          <Button
            variant="outline"
            className="rounded-full"
            disabled={saving || uploading}
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            onClick={save}
            disabled={saving || uploading}
            className="rounded-full bg-primary px-6 text-primary-foreground hover:bg-primary/90"
          >
            {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {isEdit ? "Save changes" : "Add dish"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
