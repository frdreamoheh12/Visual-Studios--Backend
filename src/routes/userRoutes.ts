import { Router } from "express";
import { body } from "express-validator";
import { requireAuth } from "../middleware/auth";
import { validate } from "../middleware/validate";
import { updateProfile, changePassword, getConnections } from "../controllers/userController";

const router = Router();

router.use(requireAuth);

router.put(
  "/me",
  validate([
    body("username")
      .optional()
      .trim()
      .isLength({ min: 3, max: 24 })
      .withMessage("Username must be 3-24 characters.")
      .matches(/^[a-zA-Z0-9_]+$/)
      .withMessage("Username can only contain letters, numbers, and underscores."),
    body("bio").optional().isLength({ max: 280 }).withMessage("Bio must be 280 characters or fewer."),
  ]),
  updateProfile
);

router.put(
  "/me/password",
  validate([
    body("newPassword")
      .isLength({ min: 8 })
      .withMessage("Password must be at least 8 characters long.")
      .matches(/[A-Z]/)
      .withMessage("Password must include an uppercase letter.")
      .matches(/[0-9]/)
      .withMessage("Password must include a number."),
  ]),
  changePassword
);

router.get("/me/connections", getConnections);

export default router;
