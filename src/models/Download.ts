import { Schema, model, Document, Types } from "mongoose";

/**
 * Records every time a user pulls a file into their library — either a
 * free grab or a redownload of something they own. This is what powers
 * /downloads (distinct from /orders, which is billing history).
 */
export interface IDownload extends Document {
  user: Types.ObjectId;
  product: Types.ObjectId;
  createdAt: Date;
}

const DownloadSchema = new Schema<IDownload>(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    product: { type: Schema.Types.ObjectId, ref: "Product", required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

export const Download = model<IDownload>("Download", DownloadSchema);
