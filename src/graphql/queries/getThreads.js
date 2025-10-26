import { gql } from "@apollo/client";

export const GET_THREADS_BY_CATEGORY = gql`
  query GetThreasdsByCategory($categoryId: ID!) {
    threads(categoryId: $categoryId) {
      title
      _id
      content
      user {
        userName
      }
    }
  }
`;
