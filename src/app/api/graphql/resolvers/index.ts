import { userResolvers } from "./users";
import { feedPostResolvers } from "./feedPosts";
import { discussionResolvers } from "./discussions";
// import { postResolvers } from "post.js";
// import other resolver files as you add more resources

export const resolvers = {
  FeedPost: {
    ...feedPostResolvers.FeedPost,
  },
  User: {
    ...userResolvers.User,
  },
  Query: {
    ...userResolvers.Query,
    ...feedPostResolvers.Query,
    ...discussionResolvers.Query,
    // ...postResolvers.Query,
    // ...otherResolvers.Query
  },
  Mutation: {
    ...userResolvers.Mutation,
    ...feedPostResolvers.Mutation,
    // ...postResolvers.Mutation,
    // ...otherResolvers.Mutation
  },
  // If you have custom types/resolvers (e.g., User: {...}) add them here
};
