import { gql } from "@apollo/client";

export const CREATE_USER = gql`
  mutation CreateUser(
    $name: String!
    $userName: String!
    $email: String!
    $title: String
    $firstName: String
    $lastName: String
    $address1: String
    $address2: String
    $city: String
    $postCode: String
    $country: String
    $phoneNumber: String
    $auth0Id: String
    $picture: String
  ) {
    createUser(
      name: $name
      userName: $userName
      email: $email
      title: $title
      firstName: $firstName
      lastName: $lastName
      address1: $address1
      address2: $address2
      city: $city
      postCode: $postCode
      country: $country
      phoneNumber: $phoneNumber
      auth0Id: $auth0Id
      picture: $picture
    ) {
      _id
    }
  }
`;
