import { Response } from "express";
import { Order } from "../models/Order";
import { Product } from "../models/Product";
import { User } from "../models/User";
import { CreditTransaction } from "../models/CreditTransaction";
import { Notification } from "../models/Notification";
import { asyncHandler, ApiError } from "../utils/asyncHandler";
import { AuthedRequest } from "../middleware/auth";
import { charge, PaymentError } from "../services/paymentService";

function generateOrderNumber(): string {
  const stamp = Date.now().toString(36).toUpperCase();
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `VS-${stamp}-${rand}`;
}

/**
 * POST /api/orders
 * body: { productIds: string[], paymentMethod: "credits" | "mock_card" }
 *
 * Real payment providers aren't wired up yet (see paymentService.ts) —
 * this endpoint is production-shaped so one can be dropped in later
 * without changing the order/credit/notification logic below.
 */
export const createOrder = asyncHandler(async (req: AuthedRequest, res: Response) => {
  const { productIds, paymentMethod = "credits" } = req.body as {
    productIds: string[];
    paymentMethod?: "credits" | "mock_card";
  };

  if (!Array.isArray(productIds) || productIds.length === 0) {
    throw new ApiError(400, "Select at least one item to purchase.");
  }

  const products = await Product.find({ _id: { $in: productIds }, status: "published" });
  if (products.length !== productIds.length) {
    throw new ApiError(404, "One or more items in your order could not be found.");
  }

  const payableProducts = products.filter((p) => p.price > 0);
  const total = payableProducts.reduce((sum, p) => sum + p.price, 0);

  if (total === 0) {
    throw new ApiError(400, "This order only contains free items — download them directly instead.");
  }

  const user = await User.findById(req.userId);
  if (!user) throw new ApiError(404, "User not found.");

  if (paymentMethod === "credits" && user.credits < total) {
    throw new ApiError(402, "You don't have enough credits for this purchase.");
  }

  let chargeResult;
  try {
    chargeResult = await charge({ method: paymentMethod, amount: total, currency: "credits" });
  } catch (error) {
    if (error instanceof PaymentError) throw new ApiError(402, error.message);
    throw error;
  }

  if (!chargeResult.success) {
    throw new ApiError(402, "Payment failed. Please try again.");
  }

  const orderNumber = generateOrderNumber();

  const order = await Order.create({
    user: user._id,
    orderNumber,
    items: products.map((p) => ({ product: p._id, title: p.title, price: p.price })),
    total,
    paymentMethod,
    status: "completed",
  });

  if (paymentMethod === "credits") {
    user.credits -= total;
    await user.save();

    await CreditTransaction.create({
      user: user._id,
      amount: -total,
      type: "purchase",
      description: `Purchase — ${products.map((p) => p.title).join(", ")}`,
      balanceAfter: user.credits,
      order: order._id,
    });
  }

  await Promise.all([
    Product.updateMany({ _id: { $in: payableProducts.map((p) => p._id) } }, { $inc: { downloadsCount: 1 } }),
    Notification.create({
      user: user._id,
      title: "Order confirmed",
      message: `Your order ${orderNumber} for ${products.length} item${products.length > 1 ? "s" : ""} is complete.`,
      type: "success",
    }),
  ]);

  res.status(201).json({ success: true, data: { order } });
});

export const listMyOrders = asyncHandler(async (req: AuthedRequest, res: Response) => {
  const orders = await Order.find({ user: req.userId }).sort({ createdAt: -1 });
  res.json({ success: true, data: { orders } });
});

export const getMyOrder = asyncHandler(async (req: AuthedRequest, res: Response) => {
  const order = await Order.findOne({ _id: req.params.id, user: req.userId });
  if (!order) throw new ApiError(404, "Order not found.");
  res.json({ success: true, data: { order } });
});

// --- Admin -----------------------------------------------------------------

export const adminListOrders = asyncHandler(async (_req: AuthedRequest, res: Response) => {
  const orders = await Order.find().sort({ createdAt: -1 }).limit(200).populate("user", "username email");
  res.json({ success: true, data: { orders } });
});

export const adminUpdateOrderStatus = asyncHandler(async (req: AuthedRequest, res: Response) => {
  const { status } = req.body;
  if (!["completed", "pending", "refunded", "failed"].includes(status)) {
    throw new ApiError(400, "Invalid order status.");
  }

  const order = await Order.findById(req.params.id);
  if (!order) throw new ApiError(404, "Order not found.");

  const wasCompleted = order.status === "completed";
  order.status = status;
  await order.save();

  // Refunding credits-paid orders returns the balance to the user.
  if (status === "refunded" && wasCompleted && order.paymentMethod === "credits") {
    const user = await User.findById(order.user);
    if (user) {
      user.credits += order.total;
      await user.save();
      await CreditTransaction.create({
        user: user._id,
        amount: order.total,
        type: "refund",
        description: `Refund — order ${order.orderNumber}`,
        balanceAfter: user.credits,
        order: order._id,
      });
    }
  }

  res.json({ success: true, data: { order } });
});
