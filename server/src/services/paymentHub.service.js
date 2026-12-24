import paymentHub from "../config/paymentHub.js";

export const initializePayment = async (paymentData) => {
    const payment = await paymentHub.initialize(paymentData);

    if (!payment?.reference || !payment?.authorizationUrl) {
        throw new Error("Payment Hub returned invalid payment response.");
    }

    return payment;
}

export const verifyPaymentHubConnection = async () => {
    return await paymentHub.verifyAuth();
}

console.log(verifyPaymentHubConnection());