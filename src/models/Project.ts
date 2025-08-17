import mongoose, { Schema, Document, Model } from "mongoose";

export interface IProject extends Document {
  name: string;
  ownerId: string;
  description?: string;
}

const ProjectSchema: Schema<IProject> = new Schema({
  name: { type: String, required: true },
  ownerId: { type: String, required: true },
  description: { type: String },
});

export const Project: Model<IProject> =
  (mongoose.models.Project as Model<IProject>) ||
  mongoose.model<IProject>("Project", ProjectSchema);
