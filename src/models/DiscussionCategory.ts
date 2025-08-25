import mongoose, { Schema, Document, Model } from "mongoose";

export interface ICategory extends Document {
  category: string;
  description: string;
}

const CategorySchema: Schema = new Schema<ICategory>(
  {
    category: { type: String, required: true },
    description: { type: String, required: true },
  },
  {
    collection: "discussion.categorys", // manual-only collection
    timestamps: false, // no createdAt/updatedAt
  }
);

const DiscussionCategory: Model<ICategory> =
  mongoose.models.Category ||
  mongoose.model<ICategory>("Category", CategorySchema);

export default DiscussionCategory;
