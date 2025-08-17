// /graphql/typeDefs/user.ts
import { gql } from "@apollo/client";

export const userTypeDefs = `
  type User {
    _id: ID!
    name: String!
    email: String!
    title: String
    firstName: String
    lastName: String
    address1: String
    address2: String
    city: String
    postCode: String
    country: String
    phoneNumber: String
    auth0Id: String
  }

  type Query {
    users: [User!]!
    userByEmail(email: String!): User
  }

  
  type Mutation {
   createUser(name: String!, email: String!, title: String, firstName: String, lastName: String, address1: String, address2: String, city: String, postCode: String, country: String, phoneNumber: String, auth0Id: String): User!
  }
`;
