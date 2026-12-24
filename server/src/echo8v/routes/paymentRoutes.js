/**
 * Echo8V Outbound Payment Routes (Express Router)
 *
 * Purpose:
 *   Declares the developer-facing backend routes called by your frontend:
 *   - `POST /api/v1/initialize` (mount this router at `/api/v1`)
 *   - `GET  /api/v1/plans`      (mount this router at `/api/v1`)
 *
 * Communicates with:
 *   - Delegates request handling to `controllers/paymentController.js`.
 *
 * Mounting instructions (register AFTER `app.use(express.json())`):
 *   ```js
 *   import paymentRoutes from "./echo8v/routes/paymentRoutes.js";
 *   app.use(express.json());
 *   app.use("/api/v1", paymentRoutes);
 *   ```
 *
 * Customization required:
 *   - OPTIONAL: Add your authentication middleware (e.g., `requireAuth`) to
 *     `POST /initialize` so only authenticated users can start payments.
 *   - OPTIONAL: Add rate limiting to prevent abuse of payment initialization.
 */

import express from "express";
import {
  handleGetPlans,
  handleInitializePayment,
} from "../controllers/paymentController.js";

const router = express.Router();

/**
 * POST /api/v1/initialize
 * Caller: Your frontend application (requires JSON body parsing middleware).
 * Auth: OPTIONAL (recommended) — attach your session/JWT auth middleware here.
 * Body: `{ paymentType: "one_time", amount, currency, ... }` or `{ paymentType: "plan", planId, ... }`.
 * Status codes: 200 (ok), 400 (invalid request), 401/403/502/503/504 (Payment Hub error), 500 (config/internal error).
 */
router.post("/initialize", handleInitializePayment);

/**
 * GET /api/v1/plans
 * Caller: Your frontend application.
 * Auth: Typically public or authenticated depending on your product.
 * Status codes: 200 (ok), 401/403/502/503/504 (Payment Hub error), 500 (config/internal error).
 */
router.get("/plans", handleGetPlans);

export default router;
