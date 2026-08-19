import { Router } from "express";
import { requireAuth, requireAdmin } from "../middleware/auth";
import { getAdminStats, adminListUsers, adminUpdateUser } from "../controllers/adminController";

const router = Router();

router.use(requireAuth, requireAdmin);
router.get("/stats", getAdminStats);
router.get("/users", adminListUsers);
router.patch("/users/:id", adminUpdateUser);

export default router;
