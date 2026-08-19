import { Response } from "express";
import { Download } from "../models/Download";
import { Order } from "../models/Order";
import { asyncHandler } from "../utils/asyncHandler";
import { AuthedRequest } from "../middleware/auth";

/**
 * GET /api/library — everything a user can currently redownload: every
 * purchased product (from completed orders) plus anything free they've
 * grabbed at least once. Distinct from /orders, which is billing history.
 */
export const getLibrary = asyncHandler(async (req: AuthedRequest, res: Response) => {
  const [orders, downloads] = await Promise.all([
    Order.find({ user: req.userId, status: "completed" }).populate("items.product"),
    Download.find({ user: req.userId }).sort({ createdAt: -1 }).populate("product"),
  ]);

  const seen = new Map<string, any>();

  for (const order of orders) {
    for (const item of order.items) {
      const p: any = item.product;
      if (!p) continue;
      const id = p._id.toString();
      if (!seen.has(id)) {
        seen.set(id, {
          id: p._id,
          title: p.title,
          slug: p.slug,
          kind: p.kind,
          category: p.category,
          gradient: p.gradient,
          price: p.price,
          source: "purchased",
          acquiredAt: order.createdAt,
        });
      }
    }
  }

  for (const dl of downloads) {
    const p: any = dl.product;
    if (!p) continue;
    const id = p._id.toString();
    if (!seen.has(id)) {
      seen.set(id, {
        id: p._id,
        title: p.title,
        slug: p.slug,
        kind: p.kind,
        category: p.category,
        gradient: p.gradient,
        price: p.price,
        source: "free",
        acquiredAt: dl.createdAt,
      });
    }
  }

  const items = Array.from(seen.values()).sort(
    (a, b) => new Date(b.acquiredAt).getTime() - new Date(a.acquiredAt).getTime()
  );

  res.json({ success: true, data: { items } });
});
