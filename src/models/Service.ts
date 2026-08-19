import { Schema, model, Document, Types } from "mongoose";

export interface IService extends Document {
  _id: Types.ObjectId;
  title: string;
  slug: string;
  category: string;
  shortDescription: string;
  description: string;
  priceFrom: number;
  deliveryTime: string;
  icon: string;
  isActive: boolean;
  isFeatured: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const ServiceSchema = new Schema<IService>(
  {
    title: { type: String, required: true, trim: true, maxlength: 80 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    category: { type: String, required: true },
    shortDescription: { type: String, required: true, maxlength: 160 },
    description: { type: String, required: true, maxlength: 5000 },
    priceFrom: { type: Number, required: true, min: 0 },
    deliveryTime: { type: String, default: "3-5 days" },
    icon: { type: String, default: "Wrench" },
    isActive: { type: Boolean, default: true },
    isFeatured: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const Service = model<IService>("Service", ServiceSchema);
