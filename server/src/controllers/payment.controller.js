import supabase from "../config/supabase.js";

const updatePaymentStatus = async (metadata, transaction) => {
    console.log(
        `[Tradish] Updating payment status for order ${metadata.orderId} with reference ${transaction.reference}`
    );
  const { data, error } = await supabase
    .from("orders")
    .update({
      payment_reference: transaction.reference,
        payment_status: "paid",
    })
    .eq("id", metadata.orderId)
    .eq("payment_status", "pending")
    .select("id")
    .single();

  if (error) {
    throw error;
  }

  if (!data) {
    // Check whether another delivery already completed the update.
    const { data: currentOrder, error: checkError } = await supabase
      .from("orders")
      .select("payment_status")
      .eq("id", metadata.orderId)
      .single();

    if (checkError) throw checkError;

    if (currentOrder.payment_status === "paid") {
      return;
    }

    throw new Error("Could not update Tradish order payment status.");

  }
}

export default updatePaymentStatus;