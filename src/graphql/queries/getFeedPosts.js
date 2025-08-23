import { gql } from "@apollo/client";

export const GET_FEED_POSTS = gql`
  query GetFeedPosts {
    feedPosts {
      _id
      user {
        userName
      }
      type
      content
      createdAt
    }
  }
`;
