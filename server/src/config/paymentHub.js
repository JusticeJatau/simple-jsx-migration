// import "dotenv/config";
import { createEcho8VPaymentClient } from "@echo8v/notifications/client";
import { env } from "../config/env.js";

const apiKey = env.ECHO8V_API_KEY;
if (!apiKey) {
    throw new Error("ECHO8V_API_KEY must be set in the environment.");
}


const paymentHub = createEcho8VPaymentClient({
    apiKey,
});

export default paymentHub;