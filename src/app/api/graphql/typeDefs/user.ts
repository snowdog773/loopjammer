import { MenuIcon } from "lucide-react";

export const userTypeDefs = `
  type User {
    _id: ID!
    name: String!
    userName: String!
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
    picture: String
    createdAt: String
    postCount: Int
  }

  type Query {
    users: [User!]!
    userByEmail(email: String!): User
    userByAuth0Id(auth0Id: String!): User
  }

  
  type Mutation {
   createUser(name: String!, userName: String!, email: String!, title: String, firstName: String, lastName: String, address1: String, address2: String, city: String, postCode: String, country: String, phoneNumber: String, auth0Id: String, picture: String): User!
  }
`;
