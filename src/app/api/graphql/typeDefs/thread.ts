export const threadTypeDefs = `
  type Thread {
    _id: ID!
    title: String
    auth0Id: String!
    content: String!
    categoryId: ID!
    createdAt: String!
    updatedAt: String!
    user: User!
    replyTo: String
  }

  input CreateThreadInput {
    title: String
    auth0Id: String! 
    content: String!
    categoryId: ID!
    replyTo: String
  }

  type Mutation {
    createThread(input: CreateThreadInput!): Thread!
  }

  type Query {
    threads(categoryId: ID!): [Thread!]!
    thread(id: ID!): Thread
    threadsAsReplies(threadId: ID!): [Thread!]!
  }
`;
