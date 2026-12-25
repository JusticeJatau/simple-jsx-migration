import express from "express";
import { createExpressWebhook } from "@echo8v/notifications/express";
import { echo8vStorage } from "../config/echo8vStorage.js";
import { validateEcho8VPayment, handlePaymentSuccessful } from "../controllers/echo8vNotifications.controller.js";

const router = express.Router();

const echo8vWebhook = createExpressWebhook({
    applicationId: process.env.ECHO8V_APP_ID,
    secret: process.env.ECHO8V_WEBHOOK_SECRET,
    previousSecret: process.env.ECHO8V_PREVIOUS_WEBHOOK_SECRET,
    storage: echo8vStorage,
    logger: console,
    validateTransaction: validateEcho8VPayment,
    onPaymentSuccessful: handlePaymentSuccessful,
})

router.post("/echo8v",
    express.raw({
        type: "application/json",
        limit: "1mb",
    }),
    // (req,res)=>{
    //     console.log(req.body);
    //     res.status(200).send("Webhook received");
    // },
    echo8vWebhook
);

export default router;