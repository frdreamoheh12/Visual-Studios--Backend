import { Response } from "express";
import { Favorite } from "../models/Favorite";
import { Product } from "../models/Product";
import { asyncHandler, ApiError } from "../utils/asyncHandler";
import { AuthedRequest } from "../middleware/auth";
import { ownedProductIdSet } from "../services/ownershipService";

export const listFavorites = asyncHandler(async (req: AuthedRequest, res: Response) => {
  const favorites = await Favorite.find({ user: req.userId }).sort({ createdAt: -1 }).populate("product");
  const ownedIds = await ownedProductIdSet(req.userId!);

  const products = favorites
    .filter((f) => f.product) // guard against a deleted product
    .map((f: any) => {
      const p = f.product;
      return {
        id: p._id,
        title: p.title,
        slug: p.slug,
        kind: p.kind,
        category: p.category,
        shortDescription: p.shortDescription,
        price: p.price,
        isFree: p.price === 0,
        authorName: p.authorName,
        minecraftVersion: p.minecraftVersion,
        gradient: p.gradient,
        downloadsCount: p.downloadsCount,
        ratingAvg: p.ratingAvg,
        ratingCount: p.ratingCount,
        isFavorited: true,
        isOwned: p.price === 0 ? true : ownedIds.has(p._id.toString()),
        favoritedAt: f.createdAt,
      };
    });

  res.json({ success: true, data: { products } });
});

export const addFavorite = asyncHandler(async (req: AuthedRequest, res: Response) => {
  const product = await Product.findOne({ _id: req.params.productId, status: "published" });
  if (!product) throw new ApiError(404, "That listing doesn't exist or was removed.");

  await Favorite.updateOne(
    { user: req.userId, product: product._id },
    { $setOnInsert: { user: req.userId, product: product._id } },
    { upsert: true }
  );

  res.status(201).json({ success: true, message: "Added to favorites." });
});

export const removeFavorite = asyncHandler(async (req: AuthedRequest, res: Response) => {
  await Favorite.deleteOne({ user: req.userId, product: req.params.productId });
  res.json({ success: true, message: "Removed from favorites." });
});
