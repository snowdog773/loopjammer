// /graphql/schema.ts
import { mergeTypeDefs } from "@graphql-tools/merge";
import { userTypeDefs } from "./typeDefs/user";
// import { postTypeDefs } from "./typeDefs/post";

export const typeDefs = mergeTypeDefs([
  userTypeDefs,
  //   postTypeDefs,
]);
