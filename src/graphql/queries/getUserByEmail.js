import { gql } from "@apollo/client";

export const GET_USER_BY_EMAIL = gql`
  query GetUserByEmail($email: String!) {
    userByEmail(email: $email) {
      _id
      name
      email
      userName
      auth0Id
      picture
      title
      firstName
      lastName
      address1
      address2
      city
      postCode
      country
      phoneNumber
      createdAt
    }
  }
`;
