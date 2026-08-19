import { Router } from "express";
import { requireAuth, requireAdmin } from "../middleware/auth";
import {
  createOrder,
  listMyOrders,
  getMyOrder,
  adminListOrders,
  adminUpdateOrderStatus,
} from "../controllers/orderController";

const router = Router();

router.use(requireAuth);
router.get("/", listMyOrders);
router.post("/", createOrder);
router.get("/admin/all", requireAdmin, adminListOrders);
router.patch("/admin/:id/status", requireAdmin, adminUpdateOrderStatus);
router.get("/:id", getMyOrder);

export default router;
