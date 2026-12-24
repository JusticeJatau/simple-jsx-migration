import { createCheckout } from "../services/checkout.service.js";

export const initializeCheckout = async (req, res, next) => {
  try {
    const result = await createCheckout(req.body);
    res.status(200).json(result);
  } catch (error) {
    console.error("Checkout initialization error:", error);

    return res.status(400).json({
        success: false,
        error:error.message || "Could not initialize checkout. Please check your request data.",
    })
  }
};