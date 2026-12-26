import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, CheckCircle2, MapPin, Phone, User } from "lucide-react";

import { supabase } from "@/integrations/supabase/client";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { OrderStatusBadge } from "@/components/order-status-badge";
import { ContentSkeleton } from "@/components/skeletons";
import { formatNaira, statusLabel } from "@/lib/format";
import { cn } from "@/lib/utils";

const ORDER_STEPS = ["pending", "preparing", "ready", "out_for_delivery", "completed"];

export default function Order() {
  const { id } = useParams();
  const { data, isLoading, error } = useQuery({
    queryKey: ["order", id],
    queryFn: async () => {
      const { data: order, error: e1 } = await supabase.from("orders").select("*").eq("id", id).maybeSingle();
      if (e1) throw e1;
      const { data: items, error: e2 } = await supabase.from("order_items").select("*").eq("order_id", id);
      if (e2) throw e2;
      return { order, items: items ?? [] };
    },
    refetchInterval: 15000,
  });

  const activeStepIdx = data?.order ? ORDER_STEPS.indexOf(data.order.status) : -1;

  return (
    <div className="min-h-screen bg-background text-foreground">
      <SiteHeader />

      <main className="mx-auto max-w-3xl px-5 pb-14 pt-8 sm:px-8 sm:pt-12">
        <Link
          to="/menu"
          className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" /> Back to menu
        </Link>

        {isLoading ? (
          <div className="space-y-6">
            <div className="rounded-2xl bg-card p-6 shadow-card space-y-4">
              <ContentSkeleton className="h-5 w-28" />
              <ContentSkeleton className="h-8 w-48" />
              <ContentSkeleton className="h-4 w-64" />
            </div>
            <div className="rounded-2xl bg-card p-6 shadow-card space-y-3">
              <ContentSkeleton className="h-5 w-32" />
              <ContentSkeleton className="h-4 w-full" />
              <ContentSkeleton className="h-4 w-2/3" />
            </div>
          </div>
        ) : error || !data?.order ? (
          <div className="rounded-2xl bg-card p-12 text-center shadow-card">
            <h1 className="font-display text-2xl font-bold text-foreground">Order not found</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              We could not find that order. Double-check the link or return to the menu.
            </p>
            <Link
              to="/menu"
              className="mt-6 inline-flex h-10 items-center justify-center rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
            >
              Back to menu
            </Link>
          </div>
        ) : (
          <div className="space-y-6">
            <section className="rounded-2xl bg-card p-6 shadow-card sm:p-7">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex items-start gap-4">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                    <CheckCircle2 className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-muted-foreground">Order</p>
                    <h1 className="font-display text-2xl font-extrabold tabular-nums text-foreground sm:text-3xl">
                      {data.order.order_number}
                    </h1>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Thanks {data.order.customer_name.split(" ")[0]}. We have received your order.
                    </p>
                  </div>
                </div>
                <OrderStatusBadge status={data.order.status} />
              </div>

              {activeStepIdx >= 0 && (
                <div className="mt-7 border-t border-border/70 pt-6">
                  <div className="grid grid-cols-5 gap-2">
                    {ORDER_STEPS.map((step, idx) => {
                      const done = idx <= activeStepIdx;
                      return (
                        <div key={step} className="space-y-2">
                          <div
                            className={cn(
                              "h-1.5 rounded-full transition-colors",
                              done ? "bg-primary" : "bg-secondary"
                            )}
                          />
                          <p
                            className={cn(
                              "hidden text-[11px] font-medium sm:block",
                              idx === activeStepIdx
                                ? "text-foreground"
                                : done
                                  ? "text-muted-foreground"
                                  : "text-muted-foreground/60"
                            )}
                          >
                            {statusLabel(step)}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </section>

            <section className="rounded-2xl bg-card p-6 shadow-card sm:p-7">
              <h2 className="font-display text-lg font-bold text-foreground">Delivery details</h2>
              <dl className="mt-4 space-y-3.5 text-sm">
                <div className="flex gap-3">
                  <User className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                  <span className="font-medium text-foreground">{data.order.customer_name}</span>
                </div>
                <div className="flex gap-3">
                  <Phone className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                  <span className="tabular-nums text-foreground">{data.order.customer_phone}</span>
                </div>
                <div className="flex gap-3">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                  <span className="text-foreground">
                    {(data.order.delivery_region_name || data.order.delivery_location_name) && (
                      <span className="block font-medium">
                        {[
                          data.order.delivery_region_name,
                          data.order.custom_location ?? data.order.delivery_location_name,
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </span>
                    )}
                    <span className="text-muted-foreground">{data.order.delivery_address}</span>
                    {data.order.landmark && (
                      <span className="mt-0.5 block text-muted-foreground">
                        Landmark: {data.order.landmark}
                      </span>
                    )}
                  </span>
                </div>
                {data.order.notes && (
                  <div className="rounded-xl bg-secondary px-4 py-3 text-sm text-muted-foreground">
                    Note: {data.order.notes}
                  </div>
                )}
              </dl>
            </section>

            <section className="rounded-2xl bg-card p-6 shadow-card sm:p-7">
              <h2 className="font-display text-lg font-bold text-foreground">Order items</h2>
              <ul className="mt-4 divide-y divide-border/70">
                {data.items.map((i) => (
                  <li key={i.id} className="flex justify-between gap-4 py-3.5 text-sm">
                    <span className="text-foreground">
                      <span className="font-medium tabular-nums">{i.quantity} ×</span> {i.name}
                    </span>
                    <span className="font-semibold tabular-nums text-foreground">
                      {formatNaira(i.price_ngn * i.quantity)}
                    </span>
                  </li>
                ))}
              </ul>
              <div className="mt-4 space-y-2.5 border-t border-border/70 pt-4 text-sm">
                <div className="flex justify-between text-muted-foreground">
                  <span>Subtotal</span>
                  <span className="tabular-nums text-foreground">
                    {formatNaira(data.order.subtotal_ngn)}
                  </span>
                </div>
                <div className="flex justify-between text-muted-foreground">
                  <span>Delivery</span>
                  <span className="tabular-nums text-foreground">
                    {formatNaira(data.order.delivery_fee_ngn)}
                  </span>
                </div>
                <div className="flex items-baseline justify-between border-t border-border/70 pt-3.5">
                  <span className="font-display text-base font-bold text-foreground">Total</span>
                  <span className="font-display text-xl font-extrabold tabular-nums text-foreground">
                    {formatNaira(data.order.total_ngn)}
                  </span>
                </div>
              </div>
            </section>

            <p className="text-center text-xs text-muted-foreground">
              This page updates automatically. Keep it open to track your order.
            </p>
          </div>
        )}
      </main>

      <SiteFooter />
    </div>
  );
}