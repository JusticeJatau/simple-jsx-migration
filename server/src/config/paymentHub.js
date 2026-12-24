// import "dotenv/config";
import { createEcho8VPaymentClient } from "@echo8v/notifications/client";
import { env } from "../config/env.js";

const apiKey = env.echo8vApiKey;
const paymentHubUrl = env.echo8vPaymentHubUrl;
if (!apiKey || !paymentHubUrl) {
    throw new Error("ECHO8V_API_KEY and ECHO8V_PAYMENT_HUB_URL must be set in the environment.");
}


const paymentHub = createEcho8VPaymentClient({
    apiKey,
    paymentHubUrl,
});

export default paymentHub;