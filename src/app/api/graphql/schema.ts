// /graphql/schema.ts
import { mergeTypeDefs } from "@graphql-tools/merge";
import { userTypeDefs } from "./typeDefs/user";
import { feedPostTypeDefs } from "./typeDefs/feedPost";
import { discussionTypeDefs } from "./typeDefs/discussions";
import { threadTypeDefs } from "./typeDefs/thread";
import { dawProjectTypeDefs } from "./typeDefs/dawProjects";
// import { postTypeDefs } from "./typeDefs/post";

export const typeDefs = mergeTypeDefs([
  userTypeDefs,
  feedPostTypeDefs,
  discussionTypeDefs,
  threadTypeDefs,
  dawProjectTypeDefs,

  //   postTypeDefs,
]);
