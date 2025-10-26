import DiscussionThread from "../../../../models/DiscussionThread"; // adjust path
import { dbConnect } from "../../../../lib/mongoose";
import { stringToObjectId } from "../../../../utils/stringToObjectId";
import { id } from "zod/v4/locales";
export const threadResolvers = {
  Query: {
    threads: async (_, { categoryId }) => {
      await dbConnect();
      return await DiscussionThread.aggregate([
        {
          $match: { categoryId: stringToObjectId(categoryId) }, // Match threads by categoryId
        },
        {
          $lookup: {
            from: "users", // The 'users' collection
            localField: "auth0Id", // Field in DiscussionThread that references a user (this can be 'userId')
            foreignField: "auth0Id", // Field in the 'users' collection that contains the Auth0 ID
            as: "user", // The alias for the resulting array of user data
          },
        },
        {
          $unwind: {
            path: "$user", // Flatten the 'user' array to access user fields directly
            preserveNullAndEmptyArrays: true, // In case there's no user found, we'll keep the thread
          },
        },
        {
          $project: {
            title: 1, // Include the title of the thread
            content: 1, // Include the content of the thread
            categoryId: 1, // Include the categoryId
            auth0Id: 1, // Include the auth0Id
            user: 1, //  the 'user' object
          },
        },
      ]);
    },
    thread: async (_, { id }) => {
      await dbConnect();
      return await DiscussionThread.findById(id);
    },
  },
  Mutation: {
    createThread: async (_, { input }) => {
      await dbConnect();
      const newThread = new DiscussionThread({
        ...input,
      });
      await newThread.save();
      return newThread;
    },
  },
};
