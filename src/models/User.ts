import mongoose, { Schema, Document, Model } from "mongoose";

export interface IUser extends Document {
  name: string;
  userName: string;
  email: string;
  title?: string;
  firstName?: string;
  lastName?: string;
  address1?: string;
  address2?: string;
  city?: string;
  postCode?: string;
  country?: string;
  phoneNumber?: string;
  auth0Id?: string;
  picture?: string;
  createdAt?: Date;
  updatedAt?: Date;
  postCount?: number;
}

const UserSchema: Schema<IUser> = new Schema(
  {
    name: { type: String, required: true },
    userName: { type: String, required: true, unique: true },
    email: { type: String, required: true, unique: true },
    title: { type: String },
    firstName: { type: String },
    lastName: { type: String },
    address1: { type: String },
    address2: { type: String },
    city: { type: String },
    postCode: { type: String },
    country: { type: String },
    phoneNumber: { type: String },
    auth0Id: { type: String },
    picture: { type: String },
    postCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export const User: Model<IUser> =
  (mongoose.models.User as Model<IUser>) ||
  mongoose.model<IUser>("User", UserSchema);
