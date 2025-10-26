import { ObjectId } from "mongodb";

// Utility function to convert string to ObjectId with validation
export const stringToObjectId = (id) => {
  if (!ObjectId.isValid(id)) {
    throw new Error("Invalid ObjectId format");
  }
  return ObjectId.createFromHexString(id); // Return ObjectId instance
};
