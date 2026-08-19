import { Router } from "express";
import { requireAuth } from "../middleware/auth";
import { listFavorites, addFavorite, removeFavorite } from "../controllers/favoriteController";

const router = Router();

router.use(requireAuth);
router.get("/", listFavorites);
router.post("/:productId", addFavorite);
router.delete("/:productId", removeFavorite);

export default router;
