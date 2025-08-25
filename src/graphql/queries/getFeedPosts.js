import { gql } from "@apollo/client";

export const GET_FEED_POSTS = gql`
  query GetFeedPosts {
    feedPosts {
      _id
      user {
        userName
        picture
      }
      type
      content
      createdAt
    }
  }
`;
