import { Router } from "express";
import { requireAuth } from "../middleware/auth";
import { getDashboardSummary } from "../controllers/dashboardController";

const router = Router();

router.get("/summary", requireAuth, getDashboardSummary);

export default router;
