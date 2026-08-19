import { Schema, model, Document, Types } from "mongoose";

/**
 * Products power four dashboard routes (marketplace, resources, plugins,
 * builds-catalog) from a single collection. `kind` distinguishes what
 * section a listing belongs to; `category` is a free-text sub-label
 * shown as a filter chip (e.g. "Economy", "Terrain", "Configuration").
 */
export type ProductKind = "plugin" | "resource" | "build" | "configuration";
export type ProductStatus = "published" | "draft";

export interface IProduct extends Document {
  _id: Types.ObjectId;
  title: string;
  slug: string;
  kind: ProductKind;
  category: string;
  shortDescription: string;
  description: string;
  tags: string[];
  price: number; // 0 = free
  authorName: string;
  minecraftVersion: string;
  version: string;
  gradient: string;
  fileUrl?: string;
  status: ProductStatus;
  isFeatured: boolean;
  downloadsCount: number;
  ratingAvg: number;
  ratingCount: number;
  createdAt: Date;
  updatedAt: Date;
}

const ProductSchema = new Schema<IProduct>(
  {
    title: { type: String, required: true, trim: true, maxlength: 80 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    kind: {
      type: String,
      enum: ["plugin", "resource", "build", "configuration"],
      required: true,
      index: true,
    },
    category: { type: String, required: true, trim: true },
    shortDescription: { type: String, required: true, maxlength: 160 },
    description: { type: String, required: true, maxlength: 5000 },
    tags: { type: [String], default: [] },
    price: { type: Number, default: 0, min: 0 },
    authorName: { type: String, required: true },
    minecraftVersion: { type: String, default: "1.21" },
    version: { type: String, default: "1.0.0" },
    gradient: {
      type: String,
      default: "from-accent-violet/30 via-accent-blue/20 to-transparent",
    },
    fileUrl: { type: String },
    status: { type: String, enum: ["published", "draft"], default: "published", index: true },
    isFeatured: { type: Boolean, default: false },
    downloadsCount: { type: Number, default: 0 },
    ratingAvg: { type: Number, default: 0 },
    ratingCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

ProductSchema.index({ title: "text", shortDescription: "text", tags: "text" });

export const Product = model<IProduct>("Product", ProductSchema);
