export const discussionTypeDefs = `
  type Discussion {
    _id: ID!
 category: String
 description : String
  }

  type Query {
    discussions: [Discussion!]!
 
  }


`;
