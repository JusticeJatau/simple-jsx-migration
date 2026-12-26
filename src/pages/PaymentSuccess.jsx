import { useEffect, useState } from "react";
import { useSearchParams, Link } from "react-router-dom";
import { CheckCircle2, Clock, Loader2 } from "lucide-react";

import { supabase } from "../integrations/supabase/client";
import { useCart } from "@/lib/cart.jsx";
import { Button } from "@/components/ui/button";
import { formatNaira, statusLabel } from "@/lib/format";

function PaymentSuccess() {
  const [searchParams] = useSearchParams();
  const { clear } = useCart();

  const reference = searchParams.get("reference");

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    if (!reference) {
      setLoading(false);
      return;
    }

    findOrder();
  }, [reference]);

  async function findOrder() {
    setChecking(true);

    const { data, error } = await supabase
      .from("orders")
      .select("*")
      .eq("payment_reference", reference)
      .single();

    if (!error && data) {
      setOrder(data);
    }

    setChecking(false);
    setLoading(false);
  }

  useEffect(() => {
    if (order?.payment_status === "paid") clear();
  }, [order?.payment_status, clear]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-4 text-foreground">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" />
          <span>Confirming your payment...</span>
        </div>
      </div>
    );
  }

  if (!reference) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-4 text-foreground">
        <div className="max-w-sm rounded-2xl bg-card p-8 text-center shadow-card">
          <h1 className="font-display text-2xl font-bold">Invalid payment</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            No payment reference was provided.
          </p>
          <Button asChild className="mt-6 rounded-full px-6">
            <Link to="/menu">Back to menu</Link>
          </Button>
        </div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-4 text-foreground">
        <div className="max-w-sm rounded-2xl bg-card p-8 text-center shadow-card">
          <Clock className="mx-auto h-8 w-8 text-primary" />
          <h1 className="mt-4 font-display text-2xl font-bold">
            Payment confirmation in progress
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            We're checking your payment. Please wait a moment.
          </p>
          <Button
            onClick={findOrder}
            disabled={checking}
            className="mt-6 rounded-full px-6"
          >
            {checking ? "Checking..." : "Check payment status"}
          </Button>
        </div>
      </div>
    );
  }

  const paid = order.payment_status === "paid";

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 text-foreground">
      <div className="w-full max-w-md rounded-2xl bg-card p-8 text-center shadow-card">
        {paid ? (
          <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600 dark:text-emerald-400" />
        ) : (
          <Clock className="mx-auto h-10 w-10 text-primary" />
        )}

        <h1 className="mt-4 font-display text-3xl font-extrabold">
          {paid ? "Payment successful" : "Payment processing"}
        </h1>

        <p className="mt-2 text-sm text-muted-foreground">
          {paid
            ? "Your order has been confirmed."
            : "We're still confirming your payment."}
        </p>

        <div className="mt-7 space-y-3 rounded-xl bg-secondary/70 p-5 text-left text-sm">
          <div className="flex justify-between gap-4">
            <span className="text-muted-foreground">Order</span>
            <strong className="font-semibold tabular-nums">{order.order_number}</strong>
          </div>

          <div className="flex justify-between gap-4">
            <span className="text-muted-foreground">Amount</span>
            <strong className="font-semibold tabular-nums">
              {formatNaira(Number(order.total_ngn))}
            </strong>
          </div>

          <div className="flex justify-between gap-4">
            <span className="text-muted-foreground">Delivery</span>
            <span className="text-right">
              {order.delivery_location_name || order.custom_location || "Delivery"}
            </span>
          </div>

          <div className="flex justify-between gap-4">
            <span className="text-muted-foreground">Status</span>
            <strong className="font-semibold">{statusLabel(order.status)}</strong>
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
          {!paid && (
            <Button
              onClick={findOrder}
              disabled={checking}
              className="rounded-full px-6"
            >
              {checking ? "Checking..." : "Check again"}
            </Button>
          )}

          {paid && order.id && (
            <Button asChild className="rounded-full px-6">
              <Link to={`/order/${order.id}`}>Track order</Link>
            </Button>
          )}

          <Button asChild variant={paid ? "outline" : "ghost"} className="rounded-full px-6">
            <Link to="/">Back to Tradish</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}

export default PaymentSuccess;
