import crypto from "crypto";
import { Response } from "express";
import { User } from "../models/User";
import { asyncHandler, ApiError } from "../utils/asyncHandler";
import { signToken } from "../utils/jwt";
import { env } from "../config/env";
import { AuthedRequest } from "../middleware/auth";

const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: env.isProduction,
  sameSite: "lax" as const,
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  path: "/",
};

function issueSession(res: Response, userId: string, role: "user" | "admin") {
  const token = signToken({ sub: userId, role });
  res.cookie(env.cookieName, token, COOKIE_OPTIONS);
  return token;
}

function publicUser(user: any) {
  return {
    id: user._id,
    username: user.username,
    email: user.email,
    avatarUrl: user.avatarUrl,
    bio: user.bio,
    role: user.role,
    credits: user.credits,
    emailVerified: user.emailVerified,
    createdAt: user.createdAt,
  };
}

export const register = asyncHandler(async (req: AuthedRequest, res: Response) => {
  const { username, email, password } = req.body;

  const existing = await User.findOne({ $or: [{ email }, { username }] });
  if (existing) {
    throw new ApiError(
      409,
      existing.email === email.toLowerCase()
        ? "An account with this email already exists."
        : "That username is already taken."
    );
  }

  const user = await User.create({ username, email, password });
  issueSession(res, user._id.toString(), user.role);

  res.status(201).json({ success: true, user: publicUser(user) });
});

export const login = asyncHandler(async (req: AuthedRequest, res: Response) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select("+password");
  if (!user || !(await user.comparePassword(password))) {
    throw new ApiError(401, "Incorrect email or password.");
  }
  if (user.isBanned) {
    throw new ApiError(403, "This account has been suspended.");
  }

  issueSession(res, user._id.toString(), user.role);
  res.json({ success: true, user: publicUser(user) });
});

export const logout = asyncHandler(async (_req: AuthedRequest, res: Response) => {
  res.clearCookie(env.cookieName, { ...COOKIE_OPTIONS, maxAge: undefined });
  res.json({ success: true, message: "Signed out." });
});

export const me = asyncHandler(async (req: AuthedRequest, res: Response) => {
  const user = await User.findById(req.userId);
  if (!user) throw new ApiError(404, "User not found.");
  res.json({ success: true, user: publicUser(user) });
});

export const forgotPassword = asyncHandler(async (req: AuthedRequest, res: Response) => {
  const { email } = req.body;
  const user = await User.findOne({ email });

  // Always respond the same way whether or not the account exists,
  // so the endpoint can't be used to enumerate registered emails.
  if (user) {
    const token = crypto.randomBytes(32).toString("hex");
    user.resetPasswordToken = crypto.createHash("sha256").update(token).digest("hex");
    user.resetPasswordExpires = new Date(Date.now() + 60 * 60 * 1000); // 1 hour
    await user.save();

    // TODO: wire up a real email provider (Resend/SendGrid/SES). For now,
    // the reset link is logged so the flow is testable end-to-end locally.
    const resetUrl = `${env.clientUrl}/reset-password?token=${token}`;
    console.log(`[auth] Password reset link for ${user.email}: ${resetUrl}`);
  }

  res.json({
    success: true,
    message: "If an account exists for that email, a reset link has been sent.",
  });
});

export const resetPassword = asyncHandler(async (req: AuthedRequest, res: Response) => {
  const { token, password } = req.body;
  const hashedToken = crypto.createHash("sha256").update(token).digest("hex");

  const user = await User.findOne({
    resetPasswordToken: hashedToken,
    resetPasswordExpires: { $gt: new Date() },
  }).select("+resetPasswordToken +resetPasswordExpires");

  if (!user) {
    throw new ApiError(400, "This reset link is invalid or has expired.");
  }

  user.password = password;
  user.resetPasswordToken = undefined;
  user.resetPasswordExpires = undefined;
  await user.save();

  res.json({ success: true, message: "Your password has been updated. You can now sign in." });
});

/** Called after passport has authenticated the user via Google/Discord. */
export const oauthCallback = (req: AuthedRequest, res: Response) => {
  const user = req.user as any;
  if (!user) {
    return res.redirect(`${env.clientUrl}/login?error=oauth_failed`);
  }
  issueSession(res, user._id.toString(), user.role);
  res.redirect(`${env.clientUrl}/dashboard`);
};
