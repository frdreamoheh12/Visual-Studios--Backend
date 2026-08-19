import { Router } from "express";
import { requireAuth } from "../middleware/auth";
import {
  listMyBuilds,
  createBuild,
  getMyBuild,
  updateBuild,
  deleteBuild,
} from "../controllers/buildController";

const router = Router();

router.use(requireAuth);
router.get("/", listMyBuilds);
router.post("/", createBuild);
router.get("/:id", getMyBuild);
router.put("/:id", updateBuild);
router.delete("/:id", deleteBuild);

export default router;
