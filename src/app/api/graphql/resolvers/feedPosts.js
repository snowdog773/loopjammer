import { dbConnect } from "../../../../lib/mongoose";
import { FeedPost } from "../../../../models/FeedPost";
import { userByAuth0Id } from "../services/userService";

export const feedPostResolvers = {
  FeedPost: {
    user: async (post, args, { db }) => {
      console.log("Fetching user for post with auth0Id:", post.auth0Id);
      return userByAuth0Id(post, args, { db });
    },
  },
  Query: {
    feedPosts: async () => {
      await dbConnect();
      try {
        const posts = await FeedPost.find().sort({ createdAt: -1 });
        return posts;
      } catch (error) {
        console.error("Error fetching feed posts:", error);
        throw new Error("Failed to fetch feed posts");
      }
    },
  },
  Mutation: {
    addFeedPost: async (_parent, { auth0Id, type, content }) => {
      if (!auth0Id || !content) {
        throw new Error(
          "Missing required fields: auth0Id and content are required"
        );
      }

      console.log("📝 Starting addFeedPost mutation:", {
        auth0Id,
        type,
        content,
      });

      try {
        await dbConnect();
        const newPost = await FeedPost.create({
          auth0Id,
          type: type || "comment",
          content,
        });

        console.log("✅ Feed post created successfully:", {
          id: newPost._id,
          content: newPost.content,
        });

        // Return only necessary fields to avoid triggering user resolver
        return {
          _id: newPost._id,
        };
      } catch (error) {
        console.error("❌ Error in addFeedPost mutation:", error);
        throw new Error(`Failed to create feed post: ${error.message}`);
      }
    },
  },
};
