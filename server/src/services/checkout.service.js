import { env } from "../config/env.js";
import supabase from "../config/supabase.js";
import { initializePayment } from "./paymentHub.service.js";

export const createCheckout = async (checkoutData) => {
  const {
    customer_name,
    customer_email,
    customer_phone,
    delivery_address,
    landmark,
    notes,
    delivery_region_id,
    delivery_location_id,
    custom_location,
    items,
    clientOrigin,
  } = checkoutData;

  if (
    !customer_name ||
    !customer_email ||
    !customer_phone ||
    !delivery_address ||
    !delivery_region_id ||
    !Array.isArray(items) ||
    items.length === 0
  ) {
    throw new Error("Missing required checkout information");
  }

  // 1. Validate cart quantities.
  for (const item of items) {
    if (
      !item.menu_item_id ||
      !Number.isSafeInteger(Number(item.quantity)) ||
      Number(item.quantity) < 1
    ) {
      throw new Error("Invalid cart item or quantity");
    }
  }

  // 2. Fetch trusted menu prices from Supabase.
  const menuItemIds = [...new Set(items.map((item) => item.menu_item_id))];

  const { data: menuItems, error: menuError } = await supabase
    .from("menu_items")
    .select("id, name, price_ngn, available")
    .in("id", menuItemIds);

  if (menuError) throw menuError;

  if (!menuItems || menuItems.length !== menuItemIds.length) {
    throw new Error("One or more menu items could not be found");
  }

  const menuMap = new Map(menuItems.map((item) => [item.id, item]));

  let subtotal = 0;

  const orderItems = items.map((item) => {
    const menuItem = menuMap.get(item.menu_item_id);
    const quantity = Number(item.quantity);

    if (!menuItem.available) {
      throw new Error(`${menuItem.name} is currently unavailable`);
    }

    subtotal += menuItem.price_ngn * quantity;

    return {
      menu_item_id: menuItem.id,
      name: menuItem.name,
      price_ngn: menuItem.price_ngn,
      quantity,
    };
  });

  if (!Number.isSafeInteger(subtotal) || subtotal <= 0) {
    throw new Error("Invalid order subtotal");
  }

  // 3. Create the order in Supabase.
  // PostgreSQL calculates delivery_fee_ngn and total_ngn.
  const { data: order, error: orderError } = await supabase
    .from("orders")
    .insert({
      customer_name,
      customer_phone,
      delivery_address,
      landmark: landmark || null,
      notes: notes || null,
      delivery_region_id,
      delivery_location_id: delivery_location_id || null,
      custom_location: custom_location || null,
      subtotal_ngn: subtotal,
      payment_status: "pending",
      payment_provider: "paystack",
    })
    .select(
      "id, order_number, subtotal_ngn, delivery_fee_ngn, total_ngn"
    )
    .single();

  if (orderError) throw orderError;

  // 4. Save order items in Supabase.
  const { error: itemsError } = await supabase
    .from("order_items")
    .insert(
      orderItems.map((item) => ({
        ...item,
        order_id: order.id,
      }))
    );

  if (itemsError) {
    await supabase.from("orders").delete().eq("id", order.id);
    throw itemsError;
  }

  // 5. Initialize payment through Echo8V.
  const payment = await initializePayment({
    userId: order.id,
    amount: order.total_ngn * 100,
    currency: "NGN",
    paymentType: "one_time",
    customerEmail: customer_email,
    customerName: customer_name,
    callbackUrl: `${clientOrigin}/payment-success`,
    description: `Tradish order ${order.order_number}`,
    metadata: {
      orderId: order.id,
      orderNumber: order.order_number,
    },
  });

  // 6. Save the Echo8V payment reference in Supabase.
  console.log("[DEBUG] Saving payment reference", {
    orderId: order.id,
    paymentReference: payment.reference,
  });
  const { error: paymentUpdateError } = await supabase
    .from("orders")
    .update({
      payment_reference: payment.reference,
    })
    .eq("id", order.id);

    console.log("[DEBUG] Payment reference update result", {
      orderId: order.id,
      paymentReference: payment.reference,
      error: paymentUpdateError,
    });

  if (paymentUpdateError) throw paymentUpdateError;

  // 7. Return checkout information.
  return {
    success: true,
    order_id: order.id,
    order_number: order.order_number,
    subtotal_ngn: order.subtotal_ngn,
    delivery_fee_ngn: order.delivery_fee_ngn,
    total_ngn: order.total_ngn,
    payment_reference: payment.reference,
    authorization_url: payment.authorizationUrl,
    access_code: payment.accessCode,
  };
};