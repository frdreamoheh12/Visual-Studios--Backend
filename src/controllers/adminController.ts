import { Response } from "express";
import { User } from "../models/User";
import { Product } from "../models/Product";
import { Order } from "../models/Order";
import { ServiceRequest } from "../models/ServiceRequest";
import { Notification } from "../models/Notification";
import { asyncHandler, ApiError } from "../utils/asyncHandler";
import { AuthedRequest } from "../middleware/auth";

export const getAdminStats = asyncHandler(async (_req: AuthedRequest, res: Response) => {
  const [userCount, productCount, orderStats, pendingRequests, bannedCount] = await Promise.all([
    User.countDocuments(),
    Product.countDocuments(),
    Order.aggregate([
      { $match: { status: "completed" } },
      { $group: { _id: null, revenue: { $sum: "$total" }, count: { $sum: 1 } } },
    ]),
    ServiceRequest.countDocuments({ status: { $in: ["pending", "in_review"] } }),
    User.countDocuments({ isBanned: true }),
  ]);

  const revenue = orderStats[0]?.revenue ?? 0;
  const orderCount = orderStats[0]?.count ?? 0;

  const [recentUsers, recentOrders] = await Promise.all([
    User.find().sort({ createdAt: -1 }).limit(5).select("username email createdAt avatarUrl"),
    Order.find().sort({ createdAt: -1 }).limit(5).populate("user", "username"),
  ]);

  res.json({
    success: true,
    data: {
      stats: {
        users: userCount,
        products: productCount,
        orders: orderCount,
        revenue,
        pendingServiceRequests: pendingRequests,
        bannedUsers: bannedCount,
      },
      recentUsers,
      recentOrders,
    },
  });
});

export const adminListUsers = asyncHandler(async (req: AuthedRequest, res: Response) => {
  const { search, role, page = "1", limit = "25" } = req.query as Record<string, string>;
  const filter: Record<string, unknown> = {};
  if (search) {
    filter.$or = [
      { username: { $regex: search, $options: "i" } },
      { email: { $regex: search, $options: "i" } },
    ];
  }
  if (role) filter.role = role;

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 25));

  const [users, total] = await Promise.all([
    User.find(filter)
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum),
    User.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: { users, pagination: { page: pageNum, limit: limitNum, total, pages: Math.ceil(total / limitNum) } },
  });
});

export const adminUpdateUser = asyncHandler(async (req: AuthedRequest, res: Response) => {
  const { role, isBanned } = req.body as { role?: "user" | "admin"; isBanned?: boolean };

  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, "User not found.");

  if (user._id.toString() === req.userId && (role === "user" || isBanned === true)) {
    throw new ApiError(400, "You can't demote or ban your own account.");
  }

  if (role) user.role = role;
  if (typeof isBanned === "boolean") user.isBanned = isBanned;
  await user.save();

  if (typeof isBanned === "boolean") {
    await Notification.create({
      user: user._id,
      title: isBanned ? "Account suspended" : "Account reinstated",
      message: isBanned
        ? "Your account has been suspended by an administrator."
        : "Your account has been reinstated. Welcome back!",
      type: isBanned ? "error" : "success",
    });
  }

  res.json({ success: true, data: { user } });
});
