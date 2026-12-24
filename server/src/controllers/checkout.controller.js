import { createCheckout } from "../services/checkout.service.js";
import { env } from "../config/env.js";

export const initializeCheckout = async (req, res, next) => {
    const clientOrigin = req.get("Origin");

    if(!clientOrigin || !env.clientOrigins.includes(clientOrigin)) {
        return res.status(403).json({
            success: false,
            message: "Invalid client origin.",
        });
    }

    try {
        const result = await createCheckout({
            ...req.body,
            clientOrigin,
        });
        res.status(200).json(result);
    } catch (error) {
        console.error("Checkout initialization error:", error);

        return res.status(400).json({
            success: false,
            error:error.message || "Could not initialize checkout. Please check your request data.",
        })
    }
};