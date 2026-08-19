import { Types } from "mongoose";
import { Order } from "../models/Order";

/**
 * A product is "owned" by a user if it's free (price 0, always ownable)
 * or if there's a completed order containing it. Centralized here so
 * downloads, the library view, and product detail pages agree on what
 * "owned" means.
 */
export async function userOwnsProduct(
  userId: string | Types.ObjectId,
  productId: string | Types.ObjectId,
  productPrice: number
): Promise<boolean> {
  if (productPrice <= 0) return true;

  const order = await Order.exists({
    user: userId,
    status: "completed",
    "items.product": productId,
  });

  return Boolean(order);
}

export async function ownedProductIdSet(userId: string | Types.ObjectId): Promise<Set<string>> {
  const orders = await Order.find({ user: userId, status: "completed" }).select("items.product");
  const ids = new Set<string>();
  for (const order of orders) {
    for (const item of order.items) {
      ids.add(item.product.toString());
    }
  }
  return ids;
}
