import { Router } from "express";
import { body } from "express-validator";
import { requireAuth, requireAdmin, attachUserIfPresent } from "../middleware/auth";
import { validate } from "../middleware/validate";
import {
  listProducts,
  getProduct,
  downloadProduct,
  adminCreateProduct,
  adminUpdateProduct,
  adminDeleteProduct,
  adminListAllProducts,
} from "../controllers/productController";

const router = Router();

router.get("/", attachUserIfPresent, listProducts);
router.get("/admin/all", requireAuth, requireAdmin, adminListAllProducts);
router.get("/:idOrSlug", attachUserIfPresent, getProduct);
router.post("/:id/download", requireAuth, downloadProduct);

router.post(
  "/",
  requireAuth,
  requireAdmin,
  validate([
    body("title").trim().notEmpty().withMessage("Title is required."),
    body("kind").isIn(["plugin", "resource", "build", "configuration"]).withMessage("Invalid kind."),
    body("category").trim().notEmpty().withMessage("Category is required."),
    body("shortDescription").trim().notEmpty().withMessage("Short description is required."),
    body("description").trim().notEmpty().withMessage("Description is required."),
    body("authorName").trim().notEmpty().withMessage("Author is required."),
    body("price").isFloat({ min: 0 }).withMessage("Price must be 0 or more."),
  ]),
  adminCreateProduct
);
router.put("/:id", requireAuth, requireAdmin, adminUpdateProduct);
router.delete("/:id", requireAuth, requireAdmin, adminDeleteProduct);

export default router;
