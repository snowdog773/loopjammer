export const feedPostTypeDefs = `
type FeedPost {
    _id: ID!
    auth0Id: String!
    user: User
    type: String
    content: String
    createdAt: String
  }

 

 type Query {
     feedPosts: [FeedPost!]!

   }

  
  type Mutation {
    addFeedPost(auth0Id: String!, type: String, content: String): FeedPost!
  }
`;

//dont add anything here unless the resolver is also implemented. Mismatches will cause errors in the GraphQL server.

// type Query {
//     feedPosts: [FeedPost!]!
//     feedPostById(id: ID!): FeedPost
//   }
