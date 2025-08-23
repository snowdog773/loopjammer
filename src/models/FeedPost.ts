import mongoose, { Schema, Document, Model } from "mongoose";

export interface IFeedPost extends Document {
  auth0Id: string; // Reference to the user who created the post
  type?: string; // Type of post (e.g., "loop", "comment")
  content?: string; // Content of the post (e.g., loop data, comment text)
  createdAt?: Date; // Timestamp of when the post was created
}

const FeedPostSchema: Schema<IFeedPost> = new Schema({
  auth0Id: { type: String, required: true },
  type: { type: String, default: "comment" }, // Default type is "comment"
  content: { type: String, required: true },
  createdAt: { type: Date, default: Date.now }, // Automatically set to current date
});

export const FeedPost: Model<IFeedPost> =
  (mongoose.models.FeedPost as Model<IFeedPost>) ||
  mongoose.model<IFeedPost>("FeedPost", FeedPostSchema);
