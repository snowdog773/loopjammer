import { userResolvers } from "./users";
// import { postResolvers } from "post.js";
// import other resolver files as you add more resources

export const resolvers = {
  Query: {
    ...userResolvers.Query,
    // ...postResolvers.Query,
    // ...otherResolvers.Query
  },
  Mutation: {
    ...userResolvers.Mutation,
    // ...postResolvers.Mutation,
    // ...otherResolvers.Mutation
  },
  // If you have custom types/resolvers (e.g., User: {...}) add them here
};
