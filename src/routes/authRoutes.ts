import { Router } from "express";
import rateLimit from "express-rate-limit";
import { body } from "express-validator";
import passport from "passport";
import {
  register,
  login,
  logout,
  me,
  forgotPassword,
  resetPassword,
  oauthCallback,
} from "../controllers/authController";
import { validate } from "../middleware/validate";
import { requireAuth } from "../middleware/auth";
import { env } from "../config/env";

const router = Router();

const authLimiter = rateLimit({
  windowMs: env.authRateLimit.windowMs,
  max: env.authRateLimit.max,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Too many attempts. Please try again later." },
});

const passwordRule = body("password")
  .isLength({ min: 8 })
  .withMessage("Password must be at least 8 characters long.")
  .matches(/[A-Z]/)
  .withMessage("Password must include an uppercase letter.")
  .matches(/[0-9]/)
  .withMessage("Password must include a number.");

router.post(
  "/register",
  authLimiter,
  validate([
    body("username")
      .trim()
      .isLength({ min: 3, max: 24 })
      .withMessage("Username must be 3-24 characters.")
      .matches(/^[a-zA-Z0-9_]+$/)
      .withMessage("Username can only contain letters, numbers, and underscores."),
    body("email").isEmail().withMessage("Enter a valid email address.").normalizeEmail(),
    passwordRule,
    body("confirmPassword").custom((value, { req }) => {
      if (value !== req.body.password) {
        throw new Error("Passwords do not match.");
      }
      return true;
    }),
  ]),
  register
);

router.post(
  "/login",
  authLimiter,
  validate([
    body("email").isEmail().withMessage("Enter a valid email address.").normalizeEmail(),
    body("password").notEmpty().withMessage("Password is required."),
  ]),
  login
);

router.post("/logout", logout);
router.get("/me", requireAuth, me);

router.post(
  "/forgot-password",
  authLimiter,
  validate([body("email").isEmail().withMessage("Enter a valid email address.").normalizeEmail()]),
  forgotPassword
);

router.post(
  "/reset-password",
  authLimiter,
  validate([body("token").notEmpty().withMessage("Reset token is missing."), passwordRule]),
  resetPassword
);

// --- OAuth ---
router.get("/google", passport.authenticate("google", { scope: ["profile", "email"], session: false }));
router.get(
  "/google/callback",
  passport.authenticate("google", { session: false, failureRedirect: `${env.clientUrl}/login?error=oauth_failed` }),
  oauthCallback
);

router.get("/discord", passport.authenticate("discord", { session: false }));
router.get(
  "/discord/callback",
  passport.authenticate("discord", { session: false, failureRedirect: `${env.clientUrl}/login?error=oauth_failed` }),
  oauthCallback
);

export default router;
