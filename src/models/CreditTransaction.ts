import { Schema, model, Document, Types } from "mongoose";

export type CreditTransactionType = "purchase" | "refund" | "admin_grant" | "bonus";

export interface ICreditTransaction extends Document {
  user: Types.ObjectId;
  amount: number; // positive = credit added, negative = spent
  type: CreditTransactionType;
  description: string;
  balanceAfter: number;
  order?: Types.ObjectId;
  createdAt: Date;
}

const CreditTransactionSchema = new Schema<ICreditTransaction>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    amount: { type: Number, required: true },
    type: { type: String, enum: ["purchase", "refund", "admin_grant", "bonus"], required: true },
    description: { type: String, required: true },
    balanceAfter: { type: Number, required: true },
    order: { type: Schema.Types.ObjectId, ref: "Order" },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

export const CreditTransaction = model<ICreditTransaction>("CreditTransaction", CreditTransactionSchema);
