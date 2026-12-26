import { useEffect, useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Loader2, MapPin, Pencil, Plus, Trash2 } from "lucide-react";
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
import { useDeliveryAdminData } from "@/lib/delivery";
import { cn } from "@/lib/utils";

export function DeliveryPanel() {
  const qc = useQueryClient();
  const { data, isLoading } = useDeliveryAdminData();
  const regions = data?.regions ?? [];
  const locations = data?.locations ?? [];

  const [selectedRegionId, setSelectedRegionId] = useState("");
  const [regionDialog, setRegionDialog] = useState(null);
  const [locationDialog, setLocationDialog] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null); // { type: "region"|"location", record }
  const [deleteBusy, setDeleteBusy] = useState(false);

  useEffect(() => {
    if ((!selectedRegionId || !regions.some((r) => r.id === selectedRegionId)) && regions.length) {
      setSelectedRegionId(regions[0].id);
    }
  }, [regions, selectedRegionId]);

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["admin-delivery"] });
    qc.invalidateQueries({ queryKey: ["delivery-regions"] });
    qc.invalidateQueries({ queryKey: ["delivery-locations"] });
  };

  const region = regions.find((r) => r.id === selectedRegionId) ?? null;
  const regionLocations = useMemo(
    () => locations.filter((l) => l.region_id === selectedRegionId),
    [locations, selectedRegionId]
  );

  const toggleRegion = async (r, active) => {
    const { error } = await supabase
      .from("delivery_regions")
      .update({ active, updated_at: new Date().toISOString() })
      .eq("id", r.id);
    if (error) toast.error(error.message);
    else refresh();
  };

  const toggleLocation = async (l, active) => {
    const { error } = await supabase
      .from("delivery_locations")
      .update({ active, updated_at: new Date().toISOString() })
      .eq("id", l.id);
    if (error) toast.error(error.message);
    else refresh();
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleteBusy(true);
    if (deleteTarget.type === "region") {
      const { error } = await supabase
        .from("delivery_regions")
        .delete()
        .eq("id", deleteTarget.record.id);
      setDeleteBusy(false);
      if (error) toast.error(error.message);
      else {
        toast.success("Region deleted");
        setSelectedRegionId("");
        setDeleteTarget(null);
        refresh();
      }
    } else {
      const { error } = await supabase
        .from("delivery_locations")
        .delete()
        .eq("id", deleteTarget.record.id);
      setDeleteBusy(false);
      if (error) toast.error(error.message);
      else {
        toast.success("Location deleted");
        setDeleteTarget(null);
        refresh();
      }
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="rounded-2xl border border-border/80 bg-card p-6 shadow-card">
          <div className="skeleton-shimmer h-5 w-40 rounded-full" />
          <div className="mt-4 space-y-3">
            <div className="skeleton-shimmer h-12 w-full rounded-xl" />
            <div className="skeleton-shimmer h-12 w-full rounded-xl" />
          </div>
        </div>
        <div className="rounded-2xl border border-border/80 bg-card p-6 shadow-card">
          <div className="skeleton-shimmer h-5 w-48 rounded-full" />
          <div className="mt-4 space-y-3">
            <div className="skeleton-shimmer h-12 w-full rounded-xl" />
            <div className="skeleton-shimmer h-12 w-full rounded-xl" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Regions section */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-bold text-foreground">Delivery regions</h2>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Only active regions appear to customers at checkout. Select a region to manage its areas.
            </p>
          </div>
          <Button
            className="h-10 rounded-full bg-primary px-5 text-primary-foreground hover:bg-primary/90"
            onClick={() => setRegionDialog({ mode: "create" })}
          >
            <Plus className="mr-1.5 h-4 w-4" />
            Add region
          </Button>
        </div>

        <div className="hidden overflow-hidden rounded-2xl border border-border/80 bg-card shadow-card md:block">
          <table className="w-full text-sm">
            <thead className="border-b border-border/80 bg-muted/35 text-left text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="px-5 py-3.5">Region</th>
                <th className="px-4 py-3.5">State</th>
                <th className="px-4 py-3.5">Areas</th>
                <th className="px-4 py-3.5">Custom location fee</th>
                <th className="px-4 py-3.5">Active</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/70">
              {regions.map((r) => {
                const isSelected = r.id === selectedRegionId;
                const areaCount = locations.filter((l) => l.region_id === r.id).length;
                return (
                  <tr
                    key={r.id}
                    onClick={() => setSelectedRegionId(r.id)}
                    className={cn(
                      "cursor-pointer transition-colors",
                      isSelected ? "bg-primary/5" : "hover:bg-muted/25"
                    )}
                  >
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2.5">
                        <span
                          className={cn(
                            "h-2 w-2 rounded-full",
                            isSelected ? "bg-primary" : "bg-transparent"
                          )}
                        />
                        <span className="font-medium text-foreground">{r.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-muted-foreground">{r.state || "-"}</td>
                    <td className="px-4 py-3.5 tabular-nums text-muted-foreground">{areaCount}</td>
                    <td className="px-4 py-3.5 font-semibold tabular-nums text-foreground">
                      {formatNaira(r.custom_delivery_fee_ngn)}
                    </td>
                    <td className="px-4 py-3.5" onClick={(e) => e.stopPropagation()}>
                      <Switch
                        checked={!!r.active}
                        onCheckedChange={(v) => toggleRegion(r, v)}
                        aria-label={`Toggle ${r.name}`}
                      />
                    </td>
                    <td className="px-5 py-3.5" onClick={(e) => e.stopPropagation()}>
                      <div className="flex justify-end gap-1">
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-9 w-9 rounded-full"
                          aria-label={`Edit ${r.name}`}
                          onClick={() => setRegionDialog({ mode: "edit", region: r })}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-9 w-9 rounded-full text-destructive hover:bg-destructive/10 hover:text-destructive"
                          aria-label={`Delete ${r.name}`}
                          onClick={() => setDeleteTarget({ type: "region", record: r })}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {regions.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-muted-foreground">
                    No regions yet. Add a region to configure delivery fees.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Mobile region cards */}
        <div className="space-y-3 md:hidden">
          {regions.map((r) => {
            const isSelected = r.id === selectedRegionId;
            const areaCount = locations.filter((l) => l.region_id === r.id).length;
            return (
              <div
                key={r.id}
                onClick={() => setSelectedRegionId(r.id)}
                className={cn(
                  "rounded-2xl border bg-card p-4 shadow-card transition-colors",
                  isSelected ? "border-primary/45 bg-primary/5" : "border-border/80"
                )}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-medium text-foreground">{r.name}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {r.state || "-"} - {areaCount} areas
                    </p>
                  </div>
                  <span className="font-semibold tabular-nums text-foreground">
                    {formatNaira(r.custom_delivery_fee_ngn)}
                  </span>
                </div>
                <div
                  className="mt-3 flex items-center justify-between border-t border-border/70 pt-3"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="flex items-center gap-2">
                    <Switch
                      checked={!!r.active}
                      onCheckedChange={(v) => toggleRegion(r, v)}
                    />
                    <span className="text-xs text-muted-foreground">
                      {r.active ? "Active" : "Paused"}
                    </span>
                  </div>
                  <div className="flex gap-1">
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-8 w-8 rounded-full"
                      onClick={() => setRegionDialog({ mode: "edit", region: r })}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-8 w-8 rounded-full text-destructive hover:bg-destructive/10 hover:text-destructive"
                      onClick={() => setDeleteTarget({ type: "region", record: r })}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}
          {regions.length === 0 && (
            <div className="rounded-2xl border border-dashed border-border bg-card/60 p-8 text-center text-sm text-muted-foreground">
              No regions yet.
            </div>
          )}
        </div>
      </section>

      {/* Locations section */}
      <section className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-1.5">
            <h2 className="font-display text-xl font-bold text-foreground">Delivery locations</h2>
            <div className="flex flex-wrap items-center gap-2.5">
              <Label htmlFor="region-select" className="text-sm text-muted-foreground">
                Showing areas in
              </Label>
              <Select value={selectedRegionId} onValueChange={setSelectedRegionId}>
                <SelectTrigger
                  id="region-select"
                  className="h-10 w-56 rounded-full bg-card"
                >
                  <SelectValue placeholder="Select region" />
                </SelectTrigger>
                <SelectContent>
                  {regions.map((r) => (
                    <SelectItem key={r.id} value={r.id}>
                      {r.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <Button
            className="h-10 rounded-full px-5"
            variant="outline"
            disabled={!region}
            onClick={() => setLocationDialog({ mode: "create" })}
          >
            <Plus className="mr-1.5 h-4 w-4" />
            Add location
          </Button>
        </div>

        <div className="hidden overflow-hidden rounded-2xl border border-border/80 bg-card shadow-card md:block">
          <table className="w-full text-sm">
            <thead className="border-b border-border/80 bg-muted/35 text-left text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="px-5 py-3.5">Location</th>
                <th className="px-4 py-3.5">Delivery fee</th>
                <th className="px-4 py-3.5">Notes</th>
                <th className="px-4 py-3.5">Active</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/70">
              {regionLocations.map((l) => (
                <tr key={l.id} className="transition-colors hover:bg-muted/25">
                  <td className="px-5 py-3.5 font-medium text-foreground">{l.name}</td>
                  <td className="px-4 py-3.5 font-semibold tabular-nums text-foreground">
                    {formatNaira(l.delivery_fee_ngn)}
                  </td>
                  <td className="px-4 py-3.5 text-muted-foreground">{l.notes || "-"}</td>
                  <td className="px-4 py-3.5">
                    <Switch
                      checked={!!l.active}
                      onCheckedChange={(v) => toggleLocation(l, v)}
                      aria-label={`Toggle ${l.name}`}
                    />
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="flex justify-end gap-1">
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-9 w-9 rounded-full"
                        aria-label={`Edit ${l.name}`}
                        onClick={() => setLocationDialog({ mode: "edit", location: l })}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-9 w-9 rounded-full text-destructive hover:bg-destructive/10 hover:text-destructive"
                        aria-label={`Delete ${l.name}`}
                        onClick={() => setDeleteTarget({ type: "location", record: l })}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
              {regionLocations.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-5 py-10 text-center text-muted-foreground">
                    <MapPin className="mx-auto mb-2 h-5 w-5 opacity-45" />
                    No locations configured for this region yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Mobile location cards */}
        <div className="space-y-3 md:hidden">
          {regionLocations.map((l) => (
            <div
              key={l.id}
              className="rounded-2xl border border-border/80 bg-card p-4 shadow-card"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-medium text-foreground">{l.name}</p>
                  {l.notes && (
                    <p className="mt-1 text-xs text-muted-foreground">{l.notes}</p>
                  )}
                </div>
                <span className="shrink-0 font-semibold tabular-nums text-foreground">
                  {formatNaira(l.delivery_fee_ngn)}
                </span>
              </div>
              <div className="mt-3 flex items-center justify-between border-t border-border/70 pt-3">
                <div className="flex items-center gap-2">
                  <Switch
                    checked={!!l.active}
                    onCheckedChange={(v) => toggleLocation(l, v)}
                  />
                  <span className="text-xs text-muted-foreground">
                    {l.active ? "Active" : "Paused"}
                  </span>
                </div>
                <div className="flex gap-1">
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-8 w-8 rounded-full"
                    onClick={() => setLocationDialog({ mode: "edit", location: l })}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-8 w-8 rounded-full text-destructive hover:bg-destructive/10 hover:text-destructive"
                    onClick={() => setDeleteTarget({ type: "location", record: l })}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            </div>
          ))}
          {regionLocations.length === 0 && (
            <div className="rounded-2xl border border-dashed border-border bg-card/60 p-8 text-center text-sm text-muted-foreground">
              No locations for this region yet.
            </div>
          )}
        </div>

        {region && (
          <p className="rounded-xl border border-border/70 bg-muted/30 px-4 py-3 text-xs text-muted-foreground">
            Customers who select "Other / Custom location" in{" "}
            <span className="font-medium text-foreground">{region.name}</span> are charged{" "}
            <span className="font-semibold tabular-nums text-foreground">
              {formatNaira(region.custom_delivery_fee_ngn)}
            </span>
            . Edit the region above to update that fee.
          </p>
        )}
      </section>

      <RegionDialog
        state={regionDialog}
        onClose={() => setRegionDialog(null)}
        onSaved={refresh}
      />
      <LocationDialog
        state={locationDialog}
        regionId={selectedRegionId}
        onClose={() => setLocationDialog(null)}
        onSaved={refresh}
      />

      <AlertDialog
        open={!!deleteTarget}
        onOpenChange={(o) => !o && !deleteBusy && setDeleteTarget(null)}
      >
        <AlertDialogContent className="rounded-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-display">
              Delete {deleteTarget?.type === "region" ? "region" : "location"}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              {deleteTarget?.type === "region" ? (
                <>
                  This will remove{" "}
                  <span className="font-medium text-foreground">{deleteTarget.record.name}</span>{" "}
                  and all of its delivery locations. This action cannot be undone.
                </>
              ) : (
                <>
                  This will remove{" "}
                  <span className="font-medium text-foreground">{deleteTarget?.record.name}</span>{" "}
                  from checkout options. This action cannot be undone.
                </>
              )}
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
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function RegionDialog({ state, onClose, onSaved }) {
  const open = !!state;
  const region = state?.region ?? null;
  const [form, setForm] = useState({
    name: "",
    state: "",
    country: "Nigeria",
    custom_delivery_fee_ngn: 2000,
    active: true,
    sort_order: 0,
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setForm(
      region
        ? {
            name: region.name,
            state: region.state ?? "",
            country: region.country ?? "Nigeria",
            custom_delivery_fee_ngn: region.custom_delivery_fee_ngn,
            active: region.active,
            sort_order: region.sort_order ?? 0,
          }
        : {
            name: "",
            state: "",
            country: "Nigeria",
            custom_delivery_fee_ngn: 2000,
            active: true,
            sort_order: 0,
          }
    );
  }, [open, region]);

  const save = async () => {
    if (!form.name.trim()) {
      toast.error("Region name is required");
      return;
    }
    setSaving(true);
    const payload = {
      ...form,
      name: form.name.trim(),
      custom_delivery_fee_ngn: Number(form.custom_delivery_fee_ngn) || 0,
      updated_at: new Date().toISOString(),
    };
    const { error } = region
      ? await supabase.from("delivery_regions").update(payload).eq("id", region.id)
      : await supabase.from("delivery_regions").insert(payload);
    setSaving(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(region ? "Region updated" : "Region added");
    onSaved();
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && !saving && onClose()}>
      <DialogContent className="rounded-2xl">
        <DialogHeader>
          <DialogTitle className="font-display text-xl font-bold">
            {region ? "Edit region" : "Add region"}
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-1">
          <div className="space-y-1.5">
            <Label htmlFor="region-name">Region name</Label>
            <Input
              id="region-name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Damaturu"
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="region-state">State</Label>
              <Input
                id="region-state"
                value={form.state}
                onChange={(e) => setForm({ ...form, state: e.target.value })}
                placeholder="Yobe"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="region-country">Country</Label>
              <Input
                id="region-country"
                value={form.country}
                onChange={(e) => setForm({ ...form, country: e.target.value })}
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="region-fee">Custom location delivery fee (₦)</Label>
            <Input
              id="region-fee"
              type="number"
              min={0}
              className="tabular-nums"
              value={form.custom_delivery_fee_ngn}
              onChange={(e) => setForm({ ...form, custom_delivery_fee_ngn: e.target.value })}
            />
          </div>
          <div className="flex items-center justify-between rounded-xl border border-border bg-muted/25 px-4 py-3">
            <Label htmlFor="region-active" className="cursor-pointer text-sm font-medium">
              Active at checkout
            </Label>
            <Switch
              id="region-active"
              checked={!!form.active}
              onCheckedChange={(v) => setForm({ ...form, active: v })}
            />
          </div>
        </div>
        <DialogFooter className="gap-2">
          <Button variant="outline" className="rounded-full" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button
            onClick={save}
            disabled={saving}
            className="rounded-full bg-primary px-6 text-primary-foreground hover:bg-primary/90"
          >
            {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function LocationDialog({ state, regionId, onClose, onSaved }) {
  const open = !!state;
  const location = state?.location ?? null;
  const [form, setForm] = useState({
    name: "",
    delivery_fee_ngn: 1000,
    active: true,
    notes: "",
    sort_order: 0,
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setForm(
      location
        ? {
            name: location.name,
            delivery_fee_ngn: location.delivery_fee_ngn,
            active: location.active,
            notes: location.notes ?? "",
            sort_order: location.sort_order ?? 0,
          }
        : { name: "", delivery_fee_ngn: 1000, active: true, notes: "", sort_order: 0 }
    );
  }, [open, location]);

  const save = async () => {
    if (!form.name.trim()) {
      toast.error("Location name is required");
      return;
    }
    const targetRegion = location?.region_id ?? regionId;
    if (!targetRegion) {
      toast.error("Select a region first");
      return;
    }
    setSaving(true);
    const payload = {
      region_id: targetRegion,
      name: form.name.trim(),
      delivery_fee_ngn: Number(form.delivery_fee_ngn) || 0,
      active: form.active,
      notes: form.notes.trim() || null,
      sort_order: Number(form.sort_order) || 0,
      updated_at: new Date().toISOString(),
    };
    const { error } = location
      ? await supabase.from("delivery_locations").update(payload).eq("id", location.id)
      : await supabase.from("delivery_locations").insert(payload);
    setSaving(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(location ? "Location updated" : "Location added");
    onSaved();
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && !saving && onClose()}>
      <DialogContent className="rounded-2xl">
        <DialogHeader>
          <DialogTitle className="font-display text-xl font-bold">
            {location ? "Edit location" : "Add location"}
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-1">
          <div className="space-y-1.5">
            <Label htmlFor="loc-name">Location name</Label>
            <Input
              id="loc-name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="YSU"
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="loc-fee">Delivery fee (₦)</Label>
              <Input
                id="loc-fee"
                type="number"
                min={0}
                className="tabular-nums"
                value={form.delivery_fee_ngn}
                onChange={(e) => setForm({ ...form, delivery_fee_ngn: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="loc-sort">Sort order</Label>
              <Input
                id="loc-sort"
                type="number"
                className="tabular-nums"
                value={form.sort_order}
                onChange={(e) => setForm({ ...form, sort_order: e.target.value })}
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="loc-notes">Notes (optional)</Label>
            <Textarea
              id="loc-notes"
              rows={2}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="Riders take the back road after 7pm"
            />
          </div>
          <div className="flex items-center justify-between rounded-xl border border-border bg-muted/25 px-4 py-3">
            <Label htmlFor="loc-active" className="cursor-pointer text-sm font-medium">
              Active at checkout
            </Label>
            <Switch
              id="loc-active"
              checked={!!form.active}
              onCheckedChange={(v) => setForm({ ...form, active: v })}
            />
          </div>
        </div>
        <DialogFooter className="gap-2">
          <Button variant="outline" className="rounded-full" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button
            onClick={save}
            disabled={saving}
            className="rounded-full bg-primary px-6 text-primary-foreground hover:bg-primary/90"
          >
            {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
