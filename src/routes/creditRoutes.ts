import { Router } from "express";
import { body } from "express-validator";
import { requireAuth, requireAdmin } from "../middleware/auth";
import { validate } from "../middleware/validate";
import { listMyTransactions, adminGrantCredits } from "../controllers/creditController";

const router = Router();

router.use(requireAuth);
router.get("/transactions", listMyTransactions);
router.post(
  "/admin/:userId/grant",
  requireAdmin,
  validate([body("amount").isFloat().withMessage("Amount must be a number.")]),
  adminGrantCredits
);

export default router;
