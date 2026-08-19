import { Schema, model, Document, Types } from "mongoose";

export type ServiceRequestStatus = "pending" | "in_review" | "accepted" | "completed" | "declined";

export interface IServiceRequest extends Document {
  _id: Types.ObjectId;
  user: Types.ObjectId;
  service: Types.ObjectId;
  message: string;
  budget?: number;
  status: ServiceRequestStatus;
  createdAt: Date;
  updatedAt: Date;
}

const ServiceRequestSchema = new Schema<IServiceRequest>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    service: { type: Schema.Types.ObjectId, ref: "Service", required: true },
    message: { type: String, required: true, maxlength: 2000 },
    budget: { type: Number, min: 0 },
    status: {
      type: String,
      enum: ["pending", "in_review", "accepted", "completed", "declined"],
      default: "pending",
      index: true,
    },
  },
  { timestamps: true }
);

export const ServiceRequest = model<IServiceRequest>("ServiceRequest", ServiceRequestSchema);
