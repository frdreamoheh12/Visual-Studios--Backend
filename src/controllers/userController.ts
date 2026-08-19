import { Response } from "express";
import { User } from "../models/User";
import { asyncHandler, ApiError } from "../utils/asyncHandler";
import { AuthedRequest } from "../middleware/auth";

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

/** PUT /api/users/me — profile fields shown on the Profile page. */
export const updateProfile = asyncHandler(async (req: AuthedRequest, res: Response) => {
  const { username, bio, avatarUrl } = req.body as { username?: string; bio?: string; avatarUrl?: string };

  const user = await User.findById(req.userId);
  if (!user) throw new ApiError(404, "User not found.");

  if (username && username !== user.username) {
    const taken = await User.exists({ username, _id: { $ne: user._id } });
    if (taken) throw new ApiError(409, "That username is already taken.");
    user.username = username;
  }

  if (bio !== undefined) user.bio = bio.slice(0, 280);
  if (avatarUrl !== undefined) user.avatarUrl = avatarUrl;

  await user.save();
  res.json({ success: true, user: publicUser(user) });
});

/** PUT /api/users/me/password — security tab on Settings. */
export const changePassword = asyncHandler(async (req: AuthedRequest, res: Response) => {
  const { currentPassword, newPassword } = req.body as { currentPassword?: string; newPassword: string };

  const user = await User.findById(req.userId).select("+password");
  if (!user) throw new ApiError(404, "User not found.");

  if (user.password) {
    if (!currentPassword || !(await user.comparePassword(currentPassword))) {
      throw new ApiError(401, "Your current password is incorrect.");
    }
  }

  user.password = newPassword;
  await user.save();

  res.json({ success: true, message: "Password updated." });
});

/** GET /api/users/me/connections — which OAuth providers are linked. */
export const getConnections = asyncHandler(async (req: AuthedRequest, res: Response) => {
  const user = await User.findById(req.userId);
  if (!user) throw new ApiError(404, "User not found.");

  res.json({
    success: true,
    data: {
      google: Boolean(user.googleId),
      discord: Boolean(user.discordId),
      hasPassword: Boolean(user.password),
    },
  });
});
