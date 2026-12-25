import supabase from "../config/supabase.js";
import updatePaymentStatus from "./payment.controller.js";

export const validateEcho8VPayment = async (notification) => {
  console.log("[DEBUG] Entered function check passed");  
  const { reference, amount, currency } = notification.transaction;
  const { userId } = notification.customer;

  // Find the order using the Echo8V payment reference.
  const { data: order, error } = await supabase
    .from("orders")
    .select("id, total_ngn, payment_status, payment_reference")
    .eq("payment_reference", reference)
    .single();

    console.log("[DEBUG] Order check passed");  
    console.error("[DEBUG] Order check passed", {
      error,
      order,
      reference,
    });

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

  console.log("[DEBUG] Error check passed");  

  // Confirm that this notification belongs to the expected order.
  if (String(order.id) !== String(userId)) {
    return {
      valid: false,
      reason: "Payment customer does not match the order.",
      code: "CUSTOMER_MISMATCH",
    };
  }

  console.log("[DEBUG] ID check passed");  

  // Confirm the actual expected payment amount.
  const expectedAmount = Number(order.total_ngn) * 100;

  if (Number(amount) !== expectedAmount) {
    return {
      valid: false,
      reason: "Payment amount does not match the order total.",
      code: "AMOUNT_MISMATCH",
    };
  }
  console.log("[DEBUG] amount check passed");  

  if (currency !== "NGN") {
    return {
      valid: false,
      reason: "Unexpected payment currency.",
      code: "CURRENCY_MISMATCH",
    };
  }

  console.log("[DEBUG] currency check passed");  

  if (order.payment_status !== "pending" &&
      order.payment_status !== "paid") {
    return {
      valid: false,
      reason: `Order cannot accept payment in its current state: ${order.payment_status}`,
      code: "INVALID_ORDER_STATUS",
    };
  }

  console.log("[DEBUG] validation passed", {
    valid: true,
    orderId: order.id,
    reference: order?.payment_reference
  });

  return {
    valid: true,
    localTransaction: order,
  };
};


export const handlePaymentSuccessful = async (
  notification,
  context
) => {
  console.log(
    `[Tradish] Handling successful payment notification for order ${context.localTransaction.id}`
  );
  const order = context.localTransaction;
  const { metadata, transaction } = notification;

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

  // Update the order's payment status in the database.
  await updatePaymentStatus(metadata, transaction);

  return {
    success: true,
    orderId: order.id,
    paymentStatus: "paid",
  };
};

