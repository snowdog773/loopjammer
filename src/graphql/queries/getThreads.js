import { gql } from "@apollo/client";

export const GET_THREADS_BY_CATEGORY = gql`
  query GetThreadsByCategory($categoryId: ID!) {
    threads(categoryId: $categoryId) {
      title
      _id
      content
      createdAt
      updatedAt
      categoryId
      user {
        userName
        picture
        postCount
      }
    }
  }
`;

export const GET_THREADS_AS_REPLIES = gql`
  query GetThreadsAsReplies($threadId: ID!) {
    threadsAsReplies(threadId: $threadId) {
      title
      _id
      content
      createdAt
      updatedAt
      user {
        userName
        picture
        postCount
      }
    }
  }
`;
