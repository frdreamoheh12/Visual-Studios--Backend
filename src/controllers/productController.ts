import { Response } from "express";
import { Product, ProductKind } from "../models/Product";
import { Favorite } from "../models/Favorite";
import { Download } from "../models/Download";
import { asyncHandler, ApiError } from "../utils/asyncHandler";
import { AuthedRequest } from "../middleware/auth";
import { userOwnsProduct, ownedProductIdSet } from "../services/ownershipService";

const VALID_KINDS: ProductKind[] = ["plugin", "resource", "build", "configuration"];

function slugify(title: string): string {
  return title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

async function shapeList(products: any[], userId?: string) {
  let favoritedIds = new Set<string>();
  let ownedIds = new Set<string>();

  if (userId) {
    const [favorites, owned] = await Promise.all([
      Favorite.find({ user: userId, product: { $in: products.map((p) => p._id) } }).select("product"),
      ownedProductIdSet(userId),
    ]);
    favoritedIds = new Set(favorites.map((f) => f.product.toString()));
    ownedIds = owned;
  }

  return products.map((p) => ({
    id: p._id,
    title: p.title,
    slug: p.slug,
    kind: p.kind,
    category: p.category,
    shortDescription: p.shortDescription,
    tags: p.tags,
    price: p.price,
    isFree: p.price === 0,
    authorName: p.authorName,
    minecraftVersion: p.minecraftVersion,
    version: p.version,
    gradient: p.gradient,
    isFeatured: p.isFeatured,
    downloadsCount: p.downloadsCount,
    ratingAvg: p.ratingAvg,
    ratingCount: p.ratingCount,
    createdAt: p.createdAt,
    isFavorited: favoritedIds.has(p._id.toString()),
    isOwned: p.price === 0 ? true : ownedIds.has(p._id.toString()),
  }));
}

/**
 * GET /api/products?kind=plugin&category=Economy&search=clans&free=true&sort=popular&page=1
 * Shared by marketplace (all kinds), /resources (kind=resource),
 * /plugins (kind=plugin), and the builds catalog (kind=build).
 */
export const listProducts = asyncHandler(async (req: AuthedRequest, res: Response) => {
  const { kind, category, search, free, featured, sort, page = "1", limit = "24" } = req.query as Record<
    string,
    string
  >;

  const filter: Record<string, unknown> = { status: "published" };

  if (kind) {
    if (!VALID_KINDS.includes(kind as ProductKind)) throw new ApiError(400, "Invalid product kind.");
    filter.kind = kind;
  }
  if (category) filter.category = category;
  if (free === "true") filter.price = 0;
  if (free === "false") filter.price = { $gt: 0 };
  if (featured === "true") filter.isFeatured = true;
  if (search) filter.$text = { $search: search };

  const sortMap: Record<string, Record<string, 1 | -1>> = {
    popular: { downloadsCount: -1 },
    newest: { createdAt: -1 },
    rating: { ratingAvg: -1 },
    price_low: { price: 1 },
    price_high: { price: -1 },
  };
  const sortStage = sortMap[sort] ?? sortMap.newest;

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(60, Math.max(1, parseInt(limit, 10) || 24));

  const [products, total, categories] = await Promise.all([
    Product.find(filter)
      .sort(sortStage)
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum),
    Product.countDocuments(filter),
    Product.distinct("category", kind ? { kind, status: "published" } : { status: "published" }),
  ]);

  const shaped = await shapeList(products, req.userId);

  res.json({
    success: true,
    data: {
      products: shaped,
      categories,
      pagination: { page: pageNum, limit: limitNum, total, pages: Math.ceil(total / limitNum) },
    },
  });
});

export const getProduct = asyncHandler(async (req: AuthedRequest, res: Response) => {
  const { idOrSlug } = req.params;
  const query = idOrSlug.match(/^[0-9a-fA-F]{24}$/) ? { _id: idOrSlug } : { slug: idOrSlug };

  const product = await Product.findOne({ ...query, status: "published" });
  if (!product) throw new ApiError(404, "That listing doesn't exist or was removed.");

  const [isFavorited, isOwned] = req.userId
    ? await Promise.all([
        Favorite.exists({ user: req.userId, product: product._id }).then(Boolean),
        userOwnsProduct(req.userId, product._id, product.price),
      ])
    : [false, product.price === 0];

  const related = await Product.find({
    kind: product.kind,
    category: product.category,
    _id: { $ne: product._id },
    status: "published",
  }).limit(4);

  res.json({
    success: true,
    data: {
      product: {
        id: product._id,
        title: product.title,
        slug: product.slug,
        kind: product.kind,
        category: product.category,
        shortDescription: product.shortDescription,
        description: product.description,
        tags: product.tags,
        price: product.price,
        isFree: product.price === 0,
        authorName: product.authorName,
        minecraftVersion: product.minecraftVersion,
        version: product.version,
        gradient: product.gradient,
        isFeatured: product.isFeatured,
        downloadsCount: product.downloadsCount,
        ratingAvg: product.ratingAvg,
        ratingCount: product.ratingCount,
        createdAt: product.createdAt,
        isFavorited,
        isOwned,
      },
      related: await shapeList(related, req.userId),
    },
  });
});

/** POST /api/products/:id/download — records a library download for owned/free items. */
export const downloadProduct = asyncHandler(async (req: AuthedRequest, res: Response) => {
  if (!req.userId) throw new ApiError(401, "Sign in to download.");

  const product = await Product.findOne({ _id: req.params.id, status: "published" });
  if (!product) throw new ApiError(404, "That listing doesn't exist or was removed.");

  const owned = await userOwnsProduct(req.userId, product._id, product.price);
  if (!owned) {
    throw new ApiError(403, "You need to purchase this item before downloading it.");
  }

  await Promise.all([
    Download.create({ user: req.userId, product: product._id }),
    Product.updateOne({ _id: product._id }, { $inc: { downloadsCount: 1 } }),
  ]);

  res.json({
    success: true,
    data: { downloadUrl: product.fileUrl ?? `/downloads/${product.slug}.zip` },
  });
});

// --- Admin CRUD -----------------------------------------------------------

export const adminCreateProduct = asyncHandler(async (req: AuthedRequest, res: Response) => {
  const body = req.body;
  const slug = body.slug ? slugify(body.slug) : slugify(body.title);

  const exists = await Product.exists({ slug });
  if (exists) throw new ApiError(409, "A listing with that slug already exists.");

  const product = await Product.create({ ...body, slug });
  res.status(201).json({ success: true, data: { product } });
});

export const adminUpdateProduct = asyncHandler(async (req: AuthedRequest, res: Response) => {
  const product = await Product.findById(req.params.id);
  if (!product) throw new ApiError(404, "Listing not found.");

  Object.assign(product, req.body);
  await product.save();

  res.json({ success: true, data: { product } });
});

export const adminDeleteProduct = asyncHandler(async (req: AuthedRequest, res: Response) => {
  const product = await Product.findByIdAndDelete(req.params.id);
  if (!product) throw new ApiError(404, "Listing not found.");
  res.json({ success: true, message: "Listing deleted." });
});

export const adminListAllProducts = asyncHandler(async (req: AuthedRequest, res: Response) => {
  const products = await Product.find().sort({ createdAt: -1 }).limit(200);
  res.json({ success: true, data: { products } });
});
