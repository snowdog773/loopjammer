import { gql } from "@apollo/client";

export const CREATE_THREAD = gql`
  mutation CreateThread($input: CreateThreadInput!) {
    createThread(input: $input) {
      _id
      title
      auth0Id
      content
      categoryId
      createdAt
    }
  }
`;
