import { dbConnect } from "../../../../lib/mongoose";
import DiscussionCategory from "../../../../models/DiscussionCategory";
import DiscussionThread from "../../../../models/DiscussionThread";
import { userByAuth0Id } from "../services/userService";

export const discussionResolvers = {
  Query: {
    discussions: async (parent, args, context) => {
      console.log("discussion ran resolver");
      await dbConnect();

      try {
        const discussions = await DiscussionCategory.find();
        return discussions; // Returns null if not found
      } catch (error) {
        console.error("Error finding discussions:", error);
        throw new Error("Failed to fetch discussions");
      }
    },
  },
};
