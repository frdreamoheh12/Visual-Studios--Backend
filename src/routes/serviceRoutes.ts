import { Router } from "express";
import { requireAuth, requireAdmin } from "../middleware/auth";
import {
  listServices,
  getService,
  requestService,
  listMyServiceRequests,
  adminCreateService,
  adminUpdateService,
  adminDeleteService,
  adminListServiceRequests,
  adminUpdateServiceRequestStatus,
} from "../controllers/serviceController";

const router = Router();

router.get("/", listServices);
router.get("/requests/mine", requireAuth, listMyServiceRequests);
router.get("/admin/requests", requireAuth, requireAdmin, adminListServiceRequests);
router.patch("/admin/requests/:id/status", requireAuth, requireAdmin, adminUpdateServiceRequestStatus);
router.get("/:idOrSlug", getService);
router.post("/:id/request", requireAuth, requestService);

router.post("/", requireAuth, requireAdmin, adminCreateService);
router.put("/:id", requireAuth, requireAdmin, adminUpdateService);
router.delete("/:id", requireAuth, requireAdmin, adminDeleteService);

export default router;
