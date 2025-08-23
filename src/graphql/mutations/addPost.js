import { gql } from "@apollo/client";

export const ADD_POST = gql`
  mutation addFeedPost($auth0Id: String!, $type: String, $content: String) {
    addFeedPost(auth0Id: $auth0Id, type: $type, content: $content) {
      _id
    }
  }
`;
