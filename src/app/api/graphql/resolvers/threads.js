import DiscussionThread from "../../../../models/DiscussionThread"; // adjust path
import { User } from "../../../../models/User";
import { dbConnect } from "../../../../lib/mongoose";
import { stringToObjectId } from "../../../../utils/stringToObjectId";
export const threadResolvers = {
  Query: {
    threads: async (_, { categoryId }) => {
      await dbConnect();
      return await DiscussionThread.aggregate([
        {
          $match: { categoryId: stringToObjectId(categoryId), replyTo: null }, // Match threads by categoryId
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
          $sort: { createdAt: -1 }, // 👈 newest first (-1 for descending)
        },
        {
          $project: {
            title: 1, // Include the title of the thread
            content: 1, // Include the content of the thread
            categoryId: 1, // Include the categoryId
            auth0Id: 1, // Include the auth0Id
            user: 1, //  the 'user' object
            createdAt: 1, // Include createdAt
            updatedAt: 1, // Include updatedAt
          },
        },
      ]);
    },
    thread: async (_, { id }) => {
      await dbConnect();
      return await DiscussionThread.findById(id);
    },
    threadsAsReplies: async (_, { threadId }) => {
      await dbConnect();
      return await DiscussionThread.aggregate([
        {
          $match: { replyTo: threadId }, // Match threads by replyTo field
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
          $sort: { createdAt: 1 }, // oldest first (-1 for descending)
        },
        {
          $project: {
            title: 1, // Include the title of the thread
            content: 1, // Include the content of the thread
            categoryId: 1, // Include the categoryId
            auth0Id: 1, // Include the auth0Id
            user: 1, //  the 'user' object
            createdAt: 1, // Include createdAt
            updatedAt: 1, // Include updatedAt
          },
        },
      ]);
    },
  },
  Mutation: {
    createThread: async (_, { input }) => {
      await dbConnect();
      const newThread = new DiscussionThread({
        ...input,
      });
      await newThread.save();
      await User.findOneAndUpdate(
        { auth0Id: input.auth0Id },
        { $inc: { postCount: 1 } }
      );
      return newThread;
    },
  },
};
