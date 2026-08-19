import { Schema, model, Document, Types } from "mongoose";

export type BuildStatus = "planning" | "in_progress" | "completed" | "archived";

export interface IBuild extends Document {
  _id: Types.ObjectId;
  user: Types.ObjectId;
  name: string;
  description: string;
  status: BuildStatus;
  version: string;
  createdAt: Date;
  updatedAt: Date;
}

const BuildSchema = new Schema<IBuild>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    description: { type: String, default: "", maxlength: 2000 },
    status: {
      type: String,
      enum: ["planning", "in_progress", "completed", "archived"],
      default: "planning",
    },
    version: { type: String, default: "0.1.0" },
  },
  { timestamps: true }
);

export const Build = model<IBuild>("Build", BuildSchema);
