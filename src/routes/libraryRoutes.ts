import { Router } from "express";
import { requireAuth } from "../middleware/auth";
import { getLibrary } from "../controllers/libraryController";

const router = Router();

router.get("/", requireAuth, getLibrary);

export default router;
