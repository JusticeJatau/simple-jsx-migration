import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Bell,
  BellOff,
  CheckCircle2,
  ClipboardList,
  MapPin,
  Phone,
  Search,
  User,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { OrderStatusBadge } from "@/components/order-status-badge";
import { formatNaira, statusLabel } from "@/lib/format";
import { cn } from "@/lib/utils";

const STATUSES = ["pending", "preparing", "ready", "out_for_delivery", "completed", "cancelled"];
const FILTER_OPTIONS = ["all", ...STATUSES];

export function OrdersPanel() {
  const qc = useQueryClient();
  const [soundOn, setSoundOn] = useState(() => {
    if (typeof window === "undefined") return true;
    return localStorage.getItem("tradish_admin_sound") !== "off";
  });
  const [statusFilter, setStatusFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [updatingId, setUpdatingId] = useState(null);

  const audioCtxRef = useRef(null);
  const seenIdsRef = useRef(new Set());
  const seededRef = useRef(false);

  const ensureCtx = useCallback(() => {
    if (typeof window === "undefined") return null;
    if (!audioCtxRef.current) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return null;
      audioCtxRef.current = new Ctx();
    }
    if (audioCtxRef.current.state === "suspended") {
      audioCtxRef.current.resume().catch(() => {});
    }
    return audioCtxRef.current;
  }, []);

  const playChime = useCallback(() => {
    if (!soundOn) return;
    const ctx = ensureCtx();
    if (!ctx) return;
    // Two-tone bell: E5 then A5
    const notes = [
      { freq: 659.25, start: 0, dur: 0.35 },
      { freq: 880.0, start: 0.18, dur: 0.55 },
    ];
    const now = ctx.currentTime;
    notes.forEach(({ freq, start, dur }) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, now + start);
      gain.gain.exponentialRampToValueAtTime(0.28, now + start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + start + dur);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now + start);
      osc.stop(now + start + dur + 0.05);
    });
  }, [soundOn, ensureCtx]);

  const toggleSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    localStorage.setItem("tradish_admin_sound", next ? "on" : "off");
    if (next) {
      ensureCtx();
      setTimeout(() => playChime(), 60);
    }
  };

  const { data: orders, isLoading } = useQuery({
    queryKey: ["admin-orders"],
    queryFn: async () => {
      const { data } = await supabase
        .from("orders")
        .select("*, order_items(*)")
        .eq("payment_status", "paid")
        .order("created_at", { ascending: false });
      return data ?? [];
    },
    refetchInterval: 10000,
    refetchIntervalInBackground: true,
  });

  // Seed once with existing history, then chime for anything new that shows up
  // in a poll (fallback in case realtime isn't enabled on the orders table).
  useEffect(() => {
    if (!orders) return;
    if (!seededRef.current) {
      orders.forEach((o) => seenIdsRef.current.add(o.id));
      seededRef.current = true;
      return;
    }
    const fresh = orders.filter((o) => !seenIdsRef.current.has(o.id));
    if (fresh.length === 0) return;
    fresh.forEach((o) => seenIdsRef.current.add(o.id));
    playChime();
    fresh.forEach((o) => {
      toast.success("New delivery order", {
        description: `${o.order_number ?? "Order"} - ${formatNaira(o.total_ngn ?? 0)}${
          o.customer_name ? ` - ${o.customer_name}` : ""
        }`,
        duration: 8000,
      });
    });
  }, [orders, playChime]);

  // Realtime subscription for new orders.
  useEffect(() => {
    const channel = supabase
      .channel("admin-orders-stream")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "orders" },
        (payload) => {
          const order = payload.new;
          if (!order || seenIdsRef.current.has(order.id)) return;
          seenIdsRef.current.add(order.id);
          playChime();
          toast.success("New delivery order", {
            description: `${order.order_number ?? "Order"} - ${formatNaira(order.total_ngn ?? 0)}${
              order.customer_name ? ` - ${order.customer_name}` : ""
            }`,
            duration: 8000,
          });
          qc.invalidateQueries({ queryKey: ["admin-orders"] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [playChime, qc]);

  const updateStatus = async (id, status) => {
    setUpdatingId(id);
    const { error } = await supabase.from("orders").update({ status }).eq("id", id);
    setUpdatingId(null);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success(`Order marked as ${statusLabel(status).toLowerCase()}`);
    qc.invalidateQueries({ queryKey: ["admin-orders"] });
  };

  const allOrders = orders ?? [];

  const counts = useMemo(() => {
    const map = {
      total: allOrders.length,
      pending: 0,
      preparing: 0,
      ready: 0,
      out_for_delivery: 0,
      completed: 0,
      cancelled: 0,
    };
    allOrders.forEach((o) => {
      if (o.status in map) map[o.status] += 1;
    });
    return map;
  }, [allOrders]);

  const filteredOrders = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allOrders.filter((o) => {
      if (statusFilter !== "all" && o.status !== statusFilter) return false;
      if (!q) return true;
      return (
        (o.order_number ?? "").toLowerCase().includes(q) ||
        (o.customer_name ?? "").toLowerCase().includes(q) ||
        (o.customer_phone ?? "").toLowerCase().includes(q) ||
        (o.delivery_area ?? o.delivery_location_name ?? o.custom_location ?? "")
          .toLowerCase()
          .includes(q)
      );
    });
  }, [allOrders, statusFilter, query]);

  const summaryItems = [
    { key: "all", label: "Total orders", value: counts.total },
    { key: "pending", label: "Pending", value: counts.pending },
    { key: "preparing", label: "Preparing", value: counts.preparing },
    { key: "ready", label: "Ready", value: counts.ready },
  ];

  return (
    <div className="space-y-6">
      {/* Live status & sound alert bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border/80 bg-card px-4 py-3 shadow-card sm:px-5">
        <div className="flex items-center gap-2.5 text-sm">
          <span className="relative flex h-2.5 w-2.5 shrink-0">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-60" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-primary" />
          </span>
          <span className="font-medium text-foreground">Live order feed</span>
          <span className="hidden text-muted-foreground sm:inline">
            - listening for paid orders
          </span>
        </div>
        <Button
          size="sm"
          variant={soundOn ? "default" : "outline"}
          onClick={toggleSound}
          className="h-9 gap-1.5 rounded-full px-4"
        >
          {soundOn ? <Bell className="h-3.5 w-3.5" /> : <BellOff className="h-3.5 w-3.5" />}
          Sound {soundOn ? "on" : "off"}
        </Button>
      </div>

      {/* Real counts derived strictly from fetched orders */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {summaryItems.map((item) => {
          const active = statusFilter === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setStatusFilter(item.key)}
              className={cn(
                "rounded-2xl border p-4 text-left transition-all duration-150",
                active
                  ? "border-primary/40 bg-primary/5 shadow-card"
                  : "border-border/80 bg-card hover:border-border hover:bg-muted/30"
              )}
            >
              <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                {item.label}
              </p>
              <p className="mt-2 font-display text-2xl font-bold tabular-nums text-foreground sm:text-3xl">
                {isLoading ? "-" : item.value}
              </p>
            </button>
          );
        })}
      </div>

      {/* Search and status filter strip */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
          {FILTER_OPTIONS.map((key) => {
            const active = statusFilter === key;
            const count = key === "all" ? counts.total : counts[key] ?? 0;
            const label = key === "all" ? "All" : statusLabel(key);
            return (
              <button
                key={key}
                type="button"
                onClick={() => setStatusFilter(key)}
                className={cn(
                  "inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors",
                  active
                    ? "bg-foreground text-background"
                    : "border border-border/80 bg-card text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
              >
                <span>{label}</span>
                <span
                  className={cn(
                    "tabular-nums opacity-75",
                    active ? "text-background/80" : "text-muted-foreground"
                  )}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-72 shrink-0">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search order #, name, phone"
            className="h-10 rounded-full bg-card pl-10 pr-9 text-sm"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Loading skeletons */}
      {isLoading && (
        <div className="space-y-4">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="rounded-2xl border border-border/80 bg-card p-5 shadow-card"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-2">
                  <div className="skeleton-shimmer h-5 w-36 rounded-full" />
                  <div className="skeleton-shimmer h-4 w-48 rounded-full" />
                </div>
                <div className="skeleton-shimmer h-10 w-44 rounded-full" />
              </div>
              <div className="mt-5 grid gap-4 sm:grid-cols-3">
                <div className="skeleton-shimmer h-20 rounded-xl" />
                <div className="skeleton-shimmer h-20 rounded-xl sm:col-span-2" />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Empty states */}
      {!isLoading && allOrders.length === 0 && (
        <div className="rounded-2xl border border-dashed border-border bg-card/60 px-6 py-16 text-center">
          <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-muted text-muted-foreground">
            <ClipboardList className="h-5 w-5" />
          </div>
          <h3 className="mt-4 font-display text-lg font-bold text-foreground">
            No paid orders yet
          </h3>
          <p className="mx-auto mt-1.5 max-w-sm text-sm text-muted-foreground">
            New orders will appear here automatically and chime if sound alerts are turned on.
          </p>
        </div>
      )}

      {!isLoading && allOrders.length > 0 && filteredOrders.length === 0 && (
        <div className="rounded-2xl border border-dashed border-border bg-card/60 px-6 py-14 text-center">
          <p className="font-display text-base font-bold text-foreground">
            No matching orders
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            Try clearing your search or switching the status filter.
          </p>
          <Button
            variant="outline"
            size="sm"
            className="mt-4 rounded-full"
            onClick={() => {
              setStatusFilter("all");
              setQuery("");
            }}
          >
            Reset filters
          </Button>
        </div>
      )}

      {/* Order cards */}
      {!isLoading && filteredOrders.length > 0 && (
        <div className="space-y-4">
          {filteredOrders.map((o) => {
            const items = o.order_items ?? [];
            const itemsSubtotal = items.reduce(
              (sum, it) => sum + (Number(it.price_ngn) || 0) * (Number(it.quantity) || 0),
              0
            );
            const deliveryFee = Number(o.delivery_fee_ngn ?? 0);
            const areaLabel = o.custom_location ?? o.delivery_location_name ?? "-";
            const isUpdating = updatingId === o.id;

            return (
              <article
                key={o.id}
                className="overflow-hidden rounded-2xl border border-border/80 bg-card shadow-card transition-shadow hover:shadow-card-hover"
              >
                {/* Card header */}
                <div className="flex flex-col gap-3 border-b border-border/70 bg-muted/20 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-display text-lg font-bold tabular-nums text-foreground">
                        {o.order_number}
                      </span>
                      <OrderStatusBadge status={o.status} />
                      {o.payment_status === "paid" && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-800 border border-emerald-200/80 dark:bg-emerald-950/50 dark:text-emerald-200 dark:border-emerald-800/60">
                          <CheckCircle2 className="h-3 w-3" />
                          Paid
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
                      {new Date(o.created_at).toLocaleString()}
                      <span className="mx-1.5 opacity-60">-</span>
                      <span className="font-semibold tabular-nums text-foreground">
                        {formatNaira(o.total_ngn ?? 0)}
                      </span>
                    </p>
                  </div>

                  <div className="flex items-center gap-2 sm:shrink-0">
                    <Select
                      value={o.status}
                      disabled={isUpdating}
                      onValueChange={(v) => updateStatus(o.id, v)}
                    >
                      <SelectTrigger className="h-10 w-full rounded-full bg-background sm:w-[190px]">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {STATUSES.map((s) => (
                          <SelectItem key={s} value={s}>
                            {statusLabel(s)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {/* Card body */}
                <div className="grid gap-6 p-5 lg:grid-cols-12">
                  {/* Customer & delivery details */}
                  <div className="grid gap-5 sm:grid-cols-2 lg:col-span-7">
                    <div className="space-y-2 text-sm">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                        Customer
                      </p>
                      <div className="space-y-1.5">
                        <p className="flex items-center gap-2 font-medium text-foreground">
                          <User className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                          <span className="truncate">{o.customer_name || "-"}</span>
                        </p>
                        <p className="flex items-center gap-2 text-muted-foreground">
                          <Phone className="h-3.5 w-3.5 shrink-0" />
                          <a
                            href={o.customer_phone ? `tel:${o.customer_phone}` : undefined}
                            className="tabular-nums hover:text-foreground"
                          >
                            {o.customer_phone || "-"}
                          </a>
                        </p>
                      </div>
                    </div>

                    <div className="space-y-2 text-sm">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                        Delivery
                      </p>
                      <dl className="space-y-1.5">
                        <div className="flex items-baseline justify-between gap-2 sm:justify-start">
                          <dt className="text-xs text-muted-foreground">Region:</dt>
                          <dd className="font-medium text-foreground">
                            {o.delivery_region_name ?? "-"}
                          </dd>
                        </div>
                        <div className="flex items-baseline justify-between gap-2 sm:justify-start">
                          <dt className="text-xs text-muted-foreground">Area:</dt>
                          <dd className="font-medium text-foreground">{areaLabel}</dd>
                        </div>
                        <div className="flex items-baseline justify-between gap-2 sm:justify-start">
                          <dt className="text-xs text-muted-foreground">Fee:</dt>
                          <dd className="font-medium tabular-nums text-foreground">
                            {formatNaira(deliveryFee)}
                          </dd>
                        </div>
                      </dl>
                    </div>

                    <div className="space-y-2 text-sm sm:col-span-2">
                      <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                        <MapPin className="h-3 w-3" />
                        Address & instructions
                      </p>
                      <p className="select-all whitespace-pre-wrap rounded-xl bg-muted/40 px-3.5 py-2.5 text-sm leading-relaxed text-foreground">
                        {o.delivery_address || "-"}
                      </p>
                      {o.landmark && (
                        <p className="text-xs text-muted-foreground">
                          <span className="font-medium text-foreground">Landmark:</span>{" "}
                          <span className="select-all">{o.landmark}</span>
                        </p>
                      )}
                      {o.notes && (
                        <p className="rounded-xl border border-primary/20 bg-primary/5 px-3.5 py-2 text-xs text-foreground">
                          <span className="font-semibold text-primary">Order note:</span>{" "}
                          {o.notes}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Items receipt */}
                  <div className="flex flex-col rounded-xl border border-border/80 bg-background/70 p-4 lg:col-span-5">
                    <p className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Order items ({items.reduce((sum, it) => sum + (Number(it.quantity) || 0), 0)})
                    </p>
                    <ul className="flex-1 divide-y divide-border/70 text-sm">
                      {items.map((it) => (
                        <li key={it.id} className="flex items-start justify-between gap-3 py-2 first:pt-0">
                          <span className="text-foreground">
                            <span className="mr-1.5 font-semibold tabular-nums text-primary">
                              {it.quantity}x
                            </span>
                            {it.name}
                          </span>
                          <span className="shrink-0 font-medium tabular-nums text-foreground">
                            {formatNaira(it.price_ngn * it.quantity)}
                          </span>
                        </li>
                      ))}
                    </ul>
                    <div className="mt-3 space-y-1.5 border-t border-border/80 pt-3 text-xs">
                      <div className="flex justify-between text-muted-foreground">
                        <span>Subtotal</span>
                        <span className="tabular-nums">{formatNaira(itemsSubtotal)}</span>
                      </div>
                      <div className="flex justify-between text-muted-foreground">
                        <span>Delivery fee</span>
                        <span className="tabular-nums">{formatNaira(deliveryFee)}</span>
                      </div>
                      <div className="flex justify-between pt-1.5 text-sm font-bold text-foreground">
                        <span>Total</span>
                        <span className="font-display tabular-nums">
                          {formatNaira(o.total_ngn ?? itemsSubtotal + deliveryFee)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
