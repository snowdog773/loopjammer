// /graphql/schema.ts
import { mergeTypeDefs } from "@graphql-tools/merge";
import { userTypeDefs } from "./typeDefs/user";
import { feedPostTypeDefs } from "./typeDefs/feedPost";
// import { postTypeDefs } from "./typeDefs/post";

export const typeDefs = mergeTypeDefs([
  userTypeDefs,
  feedPostTypeDefs,
  //   postTypeDefs,
]);
