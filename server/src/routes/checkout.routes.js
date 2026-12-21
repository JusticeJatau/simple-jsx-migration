import { Router } from "express";
import { initializeCheckout } from "../controllers/checkout.controller.js";

const router = Router();

router.post("/initialize", initializeCheckout);

export default router;