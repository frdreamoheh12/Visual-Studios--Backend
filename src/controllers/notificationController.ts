import { Response } from "express";
import { Notification } from "../models/Notification";
import { asyncHandler, ApiError } from "../utils/asyncHandler";
import { AuthedRequest } from "../middleware/auth";

export const listNotifications = asyncHandler(async (req: AuthedRequest, res: Response) => {
  const [notifications, unreadCount] = await Promise.all([
    Notification.find({ user: req.userId }).sort({ createdAt: -1 }).limit(30),
    Notification.countDocuments({ user: req.userId, read: false }),
  ]);

  res.json({ success: true, data: { notifications, unreadCount } });
});

export const markNotificationRead = asyncHandler(async (req: AuthedRequest, res: Response) => {
  const notification = await Notification.findOneAndUpdate(
    { _id: req.params.id, user: req.userId },
    { read: true },
    { new: true }
  );
  if (!notification) throw new ApiError(404, "Notification not found.");
  res.json({ success: true, data: { notification } });
});

export const markAllNotificationsRead = asyncHandler(async (req: AuthedRequest, res: Response) => {
  await Notification.updateMany({ user: req.userId, read: false }, { read: true });
  res.json({ success: true, message: "All notifications marked as read." });
});
