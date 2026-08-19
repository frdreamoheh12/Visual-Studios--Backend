import { Response } from "express";
import { CreditTransaction } from "../models/CreditTransaction";
import { User } from "../models/User";
import { Notification } from "../models/Notification";
import { asyncHandler, ApiError } from "../utils/asyncHandler";
import { AuthedRequest } from "../middleware/auth";

export const listMyTransactions = asyncHandler(async (req: AuthedRequest, res: Response) => {
  const transactions = await CreditTransaction.find({ user: req.userId }).sort({ createdAt: -1 }).limit(100);
  res.json({ success: true, data: { transactions } });
});

/** Admin-only: grant (or deduct, with a negative amount) credits to a user. */
export const adminGrantCredits = asyncHandler(async (req: AuthedRequest, res: Response) => {
  const { amount, reason } = req.body as { amount: number; reason?: string };

  if (typeof amount !== "number" || amount === 0) {
    throw new ApiError(400, "Provide a non-zero credit amount.");
  }

  const user = await User.findById(req.params.userId);
  if (!user) throw new ApiError(404, "User not found.");

  user.credits = Math.max(0, user.credits + amount);
  await user.save();

  await CreditTransaction.create({
    user: user._id,
    amount,
    type: "admin_grant",
    description: reason || (amount > 0 ? "Credits granted by admin" : "Credits adjusted by admin"),
    balanceAfter: user.credits,
  });

  await Notification.create({
    user: user._id,
    title: amount > 0 ? "Credits added" : "Credits adjusted",
    message: `${amount > 0 ? "+" : ""}${amount} credits — ${reason || "adjusted by an admin"}.`,
    type: amount > 0 ? "success" : "info",
  });

  res.json({ success: true, data: { credits: user.credits } });
});
