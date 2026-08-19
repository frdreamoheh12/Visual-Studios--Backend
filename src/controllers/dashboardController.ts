import { Response } from "express";
import { User } from "../models/User";
import { Notification } from "../models/Notification";
import { Order } from "../models/Order";
import { Favorite } from "../models/Favorite";
import { Download } from "../models/Download";
import { Build } from "../models/Build";
import { asyncHandler, ApiError } from "../utils/asyncHandler";
import { AuthedRequest } from "../middleware/auth";

/**
 * All stats below are now backed by real collections (Order, Favorite,
 * Download, Build) instead of the earlier demo placeholders.
 */
export const getDashboardSummary = asyncHandler(async (req: AuthedRequest, res: Response) => {
  const user = await User.findById(req.userId);
  if (!user) throw new ApiError(404, "User not found.");

  const [unreadNotifications, recentNotifications, purchases, favoritesCount, downloadsCount, projectsCount] =
    await Promise.all([
      Notification.countDocuments({ user: user._id, read: false }),
      Notification.find({ user: user._id }).sort({ createdAt: -1 }).limit(6),
      Order.countDocuments({ user: user._id, status: "completed" }),
      Favorite.countDocuments({ user: user._id }),
      Download.countDocuments({ user: user._id }),
      Build.countDocuments({ user: user._id }),
    ]);

  res.json({
    success: true,
    data: {
      user: {
        id: user._id,
        username: user.username,
        avatarUrl: user.avatarUrl,
        role: user.role,
        credits: user.credits,
        memberSince: user.createdAt,
      },
      stats: {
        downloads: downloadsCount,
        purchases,
        favorites: favoritesCount,
        credits: user.credits,
        projects: projectsCount,
      },
      unreadNotifications,
      recentActivity: recentNotifications.map((n) => ({
        id: n._id,
        title: n.title,
        message: n.message,
        type: n.type,
        read: n.read,
        createdAt: n.createdAt,
      })),
    },
  });
});
