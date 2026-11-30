import { userResolvers } from "./users";
import { feedPostResolvers } from "./feedPosts";
import { discussionResolvers } from "./discussions";
import { threadResolvers } from "./threads";
import { dawProjectResolvers } from "./dawProjects";
// import { postResolvers } from "post.js";
// import other resolver files as you add more resources

export const resolvers = {
  JSON: dawProjectResolvers.JSON,
  FeedPost: {
    ...feedPostResolvers.FeedPost,
  },
  User: {
    ...userResolvers.User,
  },
  DawProjectMember: {
    ...dawProjectResolvers.DawProjectMember,
  },
  Query: {
    ...userResolvers.Query,
    ...feedPostResolvers.Query,
    ...discussionResolvers.Query,
    ...threadResolvers.Query,
    ...dawProjectResolvers.Query,
    // ...postResolvers.Query,
    // ...otherResolvers.Query
  },
  Mutation: {
    ...userResolvers.Mutation,
    ...feedPostResolvers.Mutation,
    ...threadResolvers.Mutation,
    ...dawProjectResolvers.Mutation,
    // ...postResolvers.Mutation,
    // ...otherResolvers.Mutation
  },
  // If you have custom types/resolvers (e.g., User: {...}) add them here
};
