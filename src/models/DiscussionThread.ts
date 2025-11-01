import mongoose, { Schema, Document, Model, Types } from "mongoose";

export interface IThread extends Document {
  title: string;
  auth0Id: string;
  content: string;
  categoryId: Types.ObjectId; // reference to Category
  createdAt: Date;
  updatedAt: Date;
  replyTo?: string | null;
}

const ThreadSchema: Schema = new Schema<IThread>(
  {
    title: { type: String, default: "" },
    auth0Id: { type: String, required: true },
    content: { type: String, required: true },
    replyTo: { type: String, default: null },
    categoryId: {
      type: Schema.Types.ObjectId,
      ref: "Category", // reference the Category model
      required: true,
    },
  },
  {
    collection: "discussion.threads",
    timestamps: true, // adds createdAt, updatedAt
  }
);

const DiscussionThread: Model<IThread> =
  mongoose.models.Thread || mongoose.model<IThread>("Thread", ThreadSchema);

export default DiscussionThread;
