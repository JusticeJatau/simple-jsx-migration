import supabase from "../config/supabase.js";

export const validateEcho8VPayment = async (notification) => {
  const { reference, amount, currency } = notification.transaction;
  const { userId } = notification.customer;

  // Find the order using the Echo8V payment reference.
  const { data: order, error } = await supabase
    .from("orders")
    .select("id, total_ngn, payment_status, payment_reference")
    .eq("payment_reference", reference)
    .single();

  if (error) {
    // A missing order is a mismatch.
    // Other database errors should trigger a retry.
    if (error.code === "PGRST116") {
      return {
        valid: false,
        reason: "No Tradish order matches this payment reference.",
        code: "ORDER_NOT_FOUND",
      };
    }

    throw error;
  }

  // Confirm that this notification belongs to the expected order.
  if (String(order.id) !== String(userId)) {
    return {
      valid: false,
      reason: "Payment customer does not match the order.",
      code: "CUSTOMER_MISMATCH",
    };
  }

  // Confirm the actual expected payment amount.
  const expectedAmount = Number(order.total_ngn) * 100;

  if (Number(amount) !== expectedAmount) {
    return {
      valid: false,
      reason: "Payment amount does not match the order total.",
      code: "AMOUNT_MISMATCH",
    };
  }

  if (currency !== "NGN") {
    return {
      valid: false,
      reason: "Unexpected payment currency.",
      code: "CURRENCY_MISMATCH",
    };
  }

  if (order.payment_status !== "pending" &&
      order.payment_status !== "paid") {
    return {
      valid: false,
      reason: `Order cannot accept payment in its current state: ${order.payment_status}`,
      code: "INVALID_ORDER_STATUS",
    };
  }

  return {
    valid: true,
    localTransaction: order,
  };
};


export const handlePaymentSuccessful = async (
  notification,
  context
) => {
  const order = context.localTransaction;

  // A previously completed order should not be processed again.
  if (order.payment_status === "paid") {
    return {
      success: true,
      alreadyApplied: true,
    };
  }

  // Update only the matching pending order.
  const { data, error } = await supabase
    .from("orders")
    .update({
      payment_status: "paid",
    })
    .eq("id", order.id)
    .eq("payment_reference", notification.transaction.reference)
    .eq("payment_status", "pending")
    .select("id")
    .maybeSingle();

  if (error) {
    throw error;
  }

  if (!data) {
    // Check whether another delivery already completed the update.
    const { data: currentOrder, error: checkError } = await supabase
      .from("orders")
      .select("payment_status")
      .eq("id", order.id)
      .single();

    if (checkError) throw checkError;

    if (currentOrder.payment_status === "paid") {
      return {
        success: true,
        alreadyApplied: true,
      };
    }

    // Throwing allows Echo8V to retry rather than silently
    // acknowledging an order that was not updated.
    throw new Error("Could not update Tradish order payment status.");
  }

  console.log(
    `[Tradish] Payment confirmed for order ${order.id}`
  );

  return {
    success: true,
    orderId: order.id,
    paymentStatus: "paid",
  };
};

