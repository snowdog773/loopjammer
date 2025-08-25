import { gql } from "@apollo/client";

export const GET_DISCUSSIONS = gql`
  query GetDiscussions {
    discussions {
      _id
      category
      description
    }
  }
`;
