import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { z } from "zod";
import { ArrowLeft, Loader2, CreditCard, MapPin } from "lucide-react";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { SiteHeader } from "@/components/site-header";
import { useCart } from "@/lib/cart.jsx";
import { formatNaira } from "@/lib/format";
import {
  CUSTOM_LOCATION_VALUE,
  resolveDeliveryFee,
  useDeliveryLocations,
  useDeliveryRegions,
} from "@/lib/delivery";

const schema = z.object({
  customer_name: z.string().trim().min(2, "Please enter your full name").max(100),
  customer_email: z.string().trim().email("Enter a valid email address").max(150),
  customer_phone: z.string().trim().min(7, "Enter a valid phone number").max(20).regex(/^[+\d\s-]+$/, "Numbers only"),
  delivery_address: z.string().trim().min(6, "Please enter a delivery address").max(300),
  landmark: z.string().trim().max(160).optional().default(""),
  custom_location: z.string().trim().max(160).optional().default(""),
  notes: z.string().trim().max(500).optional().default(""),
});

export default function Checkout() {
  const navigate = useNavigate();
  const { items, subtotal, clear } = useCart();
  const [submitting, setSubmitting] = useState(false);
  const [regionId, setRegionId] = useState("");
  const [locationValue, setLocationValue] = useState("");
  const [form, setForm] = useState({
    customer_name: "",
    customer_email: "",
    customer_phone: "",
    delivery_address: "",
    landmark: "",
    custom_location: "",
    notes: "",
  });

  const { data: regions = [], isLoading: regionsLoading } = useDeliveryRegions();
  const { data: locations = [], isLoading: locationsLoading } = useDeliveryLocations(regionId);

  useEffect(() => {
    if (!regionId && regions.length) setRegionId(regions[0].id);
  }, [regions, regionId]);

  const region = regions.find((r) => r.id === regionId) ?? null;
  const isCustom = locationValue === CUSTOM_LOCATION_VALUE;
  const location = isCustom ? null : locations.find((l) => l.id === locationValue) ?? null;
  const hasLocation = isCustom || !!location;

  const deliveryFee = useMemo(
    () => (hasLocation ? resolveDeliveryFee({ region, location, isCustom }) : 0),
    [region, location, isCustom, hasLocation],
  );
  const total = subtotal + (items.length ? deliveryFee : 0);

  const onSubmit = async (e) => {
  e.preventDefault();

  if (items.length === 0) {
    toast.error("Your cart is empty");
    return;
  }

  if (!region) {
    toast.error("Please select a delivery region");
    return;
  }

  if (!hasLocation) {
    toast.error("Please select your delivery area");
    return;
  }

  const parsed = schema.safeParse(form);

  if (!parsed.success) {
    toast.error(
      parsed.error.issues[0]?.message ??
        "Please check the form"
    );
    return;
  }

  if (
    isCustom &&
    !parsed.data.custom_location
  ) {
    toast.error(
      "Please enter your custom area or neighbourhood"
    );
    return;
  }

  setSubmitting(true);

  const API_URL = import.meta.env.VITE_API_URL;
  if (!API_URL) {
    toast.error(
      "API URL is not configured. Please contact support."
    );
    setSubmitting(false);
    return;
  }

  try {
    // --------------------------------------------------
    // 1. Ask the Supabase Edge Function to create
    //    the order AND initialize Paystack.
    // --------------------------------------------------
    // --------------------------------------------------
    // 1. We now integrated it to Echo8v payment hub assking the
    //    Backend to create the order AND initialize Paystack via the notification System.
    // --------------------------------------------------

    // const { data: payment, error } =
    const response = await fetch(`${API_URL}/api/v1/initialize`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        customer_name:
          parsed.data.customer_name,

        customer_email:
          parsed.data.customer_email,

        customer_phone:
          parsed.data.customer_phone,

        delivery_address:
          parsed.data.delivery_address,

        landmark:
          parsed.data.landmark || "",

        notes:
          parsed.data.notes || "",

        delivery_region_id:
          region.id,

        delivery_location_id:
          isCustom
            ? null
            : location.id,

        custom_location:
          isCustom
            ? parsed.data.custom_location
            : null,

        items: items.map((item) => ({
          menu_item_id: item.id,
          quantity: item.quantity,
        })),
      }),
    });

    const payment = await response.json();
    console.log("Payment initialization response:", payment);

    // --------------------------------------------------
    // 2. Check whether the API Request succeeded.
    // --------------------------------------------------

    if(!response.ok) {
      throw new Error(
        payment?.message ||
        payment?.error ||
        "Could not initialize payment"
      );
    }

    // --------------------------------------------------
    // 3. Make sure Paystack gave us a checkout URL.
    // --------------------------------------------------

    if(!payment.authorization_url) {
      throw new Error(
        "Paystack did not return a checkout URL"
      );
    }

    // --------------------------------------------------
    // 4. Send the customer to Paystack.
    // --------------------------------------------------

    window.location.href = payment.authorization_url;

  } catch (err) {
    console.error("Checkout error:", err);

    toast.error(
      err?.message ||
        "Could not start payment. Please try again."
    );

    setSubmitting(false);
  }
};

  const deliveryLabel = isCustom
    ? `Custom delivery - ${formatNaira(deliveryFee)}`
    : location
      ? `Delivery to ${location.name} - ${formatNaira(deliveryFee)}`
      : null;

  return (
    <div className="min-h-screen bg-background text-foreground">
      <SiteHeader />
      <main className="mx-auto max-w-6xl px-5 pb-16 pt-8 sm:px-8 sm:pt-12">
        <Link
          to="/menu"
          className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" /> Back to menu
        </Link>

        <header className="max-w-xl">
          <h1 className="font-display text-3xl font-extrabold tracking-[-0.025em] text-foreground sm:text-4xl">
            Checkout
          </h1>
          <p className="mt-1.5 text-base text-muted-foreground">
            Enter your delivery details to complete your order.
          </p>
        </header>

        {items.length === 0 ? (
          <div className="mt-10 rounded-2xl bg-card p-12 text-center shadow-card">
            <p className="text-base font-medium text-foreground">Your cart is empty</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Add dishes from the menu before checking out.
            </p>
            <Link
              to="/menu"
              className="mt-6 inline-flex h-11 items-center justify-center rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground shadow-sm transition-all hover:bg-primary/90 active:scale-[0.97]"
            >
              Browse menu
            </Link>
          </div>
        ) : (
          <div className="mt-8 grid gap-8 lg:grid-cols-12 lg:items-start">
            <form
              onSubmit={onSubmit}
              className="space-y-8 rounded-2xl bg-card p-6 shadow-card sm:p-8 lg:col-span-7"
            >
              <section className="space-y-5">
                <h2 className="font-display text-lg font-bold text-foreground">
                  Contact details
                </h2>
                <div className="grid gap-5 sm:grid-cols-2">
                  <div className="space-y-1.5 sm:col-span-2">
                    <Label htmlFor="name">Full name</Label>
                    <Input
                      id="name"
                      className="h-11 rounded-lg bg-background"
                      value={form.customer_name}
                      onChange={(e) => setForm({ ...form, customer_name: e.target.value })}
                      placeholder="Adaeze Okonkwo"
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="phone">Phone number</Label>
                    <Input
                      id="phone"
                      className="h-11 rounded-lg bg-background"
                      type="tel"
                      value={form.customer_phone}
                      onChange={(e) => setForm({ ...form, customer_phone: e.target.value })}
                      placeholder="+234 800 000 0000"
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="email">Email address</Label>
                    <Input
                      id="email"
                      className="h-11 rounded-lg bg-background"
                      type="email"
                      value={form.customer_email}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          customer_email: e.target.value,
                        })
                      }
                      placeholder="you@example.com"
                      required
                    />
                  </div>
                </div>
              </section>

              <section className="space-y-5 border-t border-border/70 pt-7">
                <h2 className="font-display text-lg font-bold text-foreground">
                  Delivery information
                </h2>

                <div className="grid gap-5 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label>Delivery region</Label>
                    <Select
                      value={regionId}
                      onValueChange={(v) => { setRegionId(v); setLocationValue(""); }}
                      disabled={regionsLoading || regions.length === 0}
                    >
                      <SelectTrigger className="h-11 rounded-lg bg-background">
                        <SelectValue placeholder={regionsLoading ? "Loading regions..." : "Select region"} />
                      </SelectTrigger>
                      <SelectContent>
                        {regions.map((r) => (
                          <SelectItem key={r.id} value={r.id}>
                            {r.name}{r.state ? ` · ${r.state}` : ""}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <Label>Select your area</Label>
                    <Select
                      value={locationValue}
                      onValueChange={setLocationValue}
                      disabled={!regionId || locationsLoading}
                    >
                      <SelectTrigger className="h-11 rounded-lg bg-background">
                        <SelectValue placeholder={locationsLoading ? "Loading areas..." : "Select your area"} />
                      </SelectTrigger>
                      <SelectContent>
                        {locations.map((l) => (
                          <SelectItem key={l.id} value={l.id}>
                            {l.name} · {formatNaira(l.delivery_fee_ngn)}
                          </SelectItem>
                        ))}
                        <SelectItem value={CUSTOM_LOCATION_VALUE}>Other / Custom location</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {!isCustom && (
                  <p className="text-xs text-muted-foreground">
                    Can&apos;t find your location?{" "}
                    <button
                      type="button"
                      onClick={() => setLocationValue(CUSTOM_LOCATION_VALUE)}
                      className="font-medium text-primary underline underline-offset-4"
                    >
                      Use a custom location
                    </button>
                  </p>
                )}

                {isCustom && (
                  <div className="space-y-1.5">
                    <Label htmlFor="custom">Custom area / location</Label>
                    <Input
                      id="custom"
                      className="h-11 rounded-lg bg-background"
                      value={form.custom_location}
                      onChange={(e) => setForm({ ...form, custom_location: e.target.value })}
                      placeholder="Enter your area or neighborhood"
                    />
                  </div>
                )}

                {deliveryLabel && (
                  <div className="flex items-center gap-2.5 rounded-xl bg-secondary px-4 py-3 text-sm font-medium text-foreground tabular-nums">
                    <MapPin className="h-4 w-4 shrink-0 text-primary" />
                    <span>{deliveryLabel}</span>
                  </div>
                )}

                <div className="space-y-1.5">
                  <Label htmlFor="address">Delivery address</Label>
                  <Textarea
                    id="address"
                    className="rounded-lg bg-background"
                    value={form.delivery_address}
                    onChange={(e) => setForm({ ...form, delivery_address: e.target.value })}
                    placeholder="Enter your house/building address, street, landmark, bus stop, or any useful directions for the rider."
                    rows={3}
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="landmark">Landmark / bus stop (optional)</Label>
                  <Input
                    id="landmark"
                    className="h-11 rounded-lg bg-background"
                    value={form.landmark}
                    onChange={(e) => setForm({ ...form, landmark: e.target.value })}
                    placeholder="e.g. Opposite YSU main gate"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="notes">Order notes (optional)</Label>
                  <Textarea
                    id="notes"
                    className="rounded-lg bg-background"
                    value={form.notes}
                    onChange={(e) => setForm({ ...form, notes: e.target.value })}
                    placeholder="Extra pepper, no plantain, gate code..."
                    rows={2}
                  />
                </div>
              </section>

              <section className="space-y-4 border-t border-border/70 pt-7">
                <div className="flex items-start gap-3 rounded-xl bg-secondary/70 p-4">
                  <CreditCard className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
                  <div>
                    <p className="text-sm font-semibold text-foreground">Payment via Paystack</p>
                    <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                      You&apos;ll be securely redirected to Paystack to complete your payment.
                    </p>
                  </div>
                </div>

                <Button
                  type="submit"
                  disabled={submitting}
                  className="h-12 w-full rounded-full bg-primary text-sm font-semibold text-primary-foreground shadow-sm hover:bg-primary/90 active:scale-[0.99] tabular-nums"
                  size="lg"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Placing order...
                    </>
                  ) : (
                    `Pay ${formatNaira(total)}`
                  )}
                </Button>
              </section>
            </form>

            <aside className="rounded-2xl bg-card p-6 shadow-card sm:p-7 lg:sticky lg:top-24 lg:col-span-5">
              <h2 className="font-display text-lg font-bold text-foreground">Order summary</h2>
              <ul className="mt-5 divide-y divide-border/70">
                {items.map((i) => (
                  <li key={i.id} className="flex items-center gap-3.5 py-3.5 first:pt-0">
                    {i.image_url ? (
                      <img
                        src={i.image_url}
                        alt={i.name}
                        className="h-14 w-14 shrink-0 rounded-lg bg-muted object-cover"
                      />
                    ) : (
                      <div className="h-14 w-14 shrink-0 rounded-lg bg-muted" />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-foreground">{i.name}</p>
                      <p className="mt-0.5 text-xs tabular-nums text-muted-foreground">
                        {i.quantity} × {formatNaira(i.price)}
                      </p>
                    </div>
                    <span className="shrink-0 text-sm font-semibold tabular-nums text-foreground">
                      {formatNaira(i.price * i.quantity)}
                    </span>
                  </li>
                ))}
              </ul>

              <div className="mt-5 space-y-2.5 border-t border-border/70 pt-5 text-sm">
                <div className="flex justify-between text-muted-foreground">
                  <span>Subtotal</span>
                  <span className="tabular-nums text-foreground">{formatNaira(subtotal)}</span>
                </div>
                <div className="flex justify-between text-muted-foreground">
                  <span>
                    Delivery{isCustom ? " · custom" : location ? ` · ${location.name}` : ""}
                  </span>
                  <span className="tabular-nums text-foreground">
                    {hasLocation ? formatNaira(deliveryFee) : "Select area"}
                  </span>
                </div>
                <div className="flex items-baseline justify-between border-t border-border/70 pt-4">
                  <span className="font-display text-base font-bold text-foreground">Total</span>
                  <span className="font-display text-2xl font-extrabold tabular-nums text-foreground">
                    {formatNaira(total)}
                  </span>
                </div>
              </div>
            </aside>
          </div>
        )}
      </main>
    </div>
  );
}
