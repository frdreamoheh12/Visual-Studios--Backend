import { Schema, model, Document, Types } from "mongoose";

export type OrderStatus = "completed" | "pending" | "refunded" | "failed";
export type PaymentMethod = "credits" | "mock_card";

export interface IOrderItem {
  product: Types.ObjectId;
  title: string;
  price: number;
}

export interface IOrder extends Document {
  _id: Types.ObjectId;
  user: Types.ObjectId;
  orderNumber: string;
  items: IOrderItem[];
  total: number;
  paymentMethod: PaymentMethod;
  status: OrderStatus;
  createdAt: Date;
  updatedAt: Date;
}

const OrderItemSchema = new Schema<IOrderItem>(
  {
    product: { type: Schema.Types.ObjectId, ref: "Product", required: true },
    title: { type: String, required: true },
    price: { type: Number, required: true },
  },
  { _id: false }
);

const OrderSchema = new Schema<IOrder>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    orderNumber: { type: String, required: true, unique: true },
    items: { type: [OrderItemSchema], required: true },
    total: { type: Number, required: true, min: 0 },
    paymentMethod: { type: String, enum: ["credits", "mock_card"], default: "credits" },
    status: { type: String, enum: ["completed", "pending", "refunded", "failed"], default: "completed" },
  },
  { timestamps: true }
);

export const Order = model<IOrder>("Order", OrderSchema);
