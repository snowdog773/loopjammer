export const dawProjectTypeDefs = `
  scalar JSON

  enum DawProjectRole {
    OWNER
    EDITOR
    VIEWER
  }

  enum DawCollaboratorRole {
    EDITOR
    VIEWER
  }

  type DawProject {
    id: ID!
    ownerAuth0Id: String!
    title: String!
    createdAt: String!
    updatedAt: String!
  }

  type DawBranch {
    id: ID!
    projectId: ID!
    name: String!
    headRevisionId: ID
    createdAt: String!
  }

  type DawRevision {
    id: ID!
    projectId: ID!
    branchId: ID!
    authorAuth0Id: String!
    parentRevisionIds: [ID!]!
    snapshot: JSON!
    createdAt: String!
  }

  type DawProjectMember {
    projectId: ID!
    auth0Id: String!
    role: DawProjectRole!
    createdAt: String!
  }

  extend type Query {
    myDawProjects: [DawProject!]!
    dawProject(projectId: ID!): DawProject
    dawProjectPreview(projectId: ID!): JSON
    dawProjectBranches(projectId: ID!): [DawBranch!]!
    dawBranchHead(branchId: ID!): DawRevision
    dawRevision(revisionId: ID!): DawRevision
  }

  extend type Mutation {
    createDawProject(snapshot: JSON!): DawProject!
    cloneDawProject(projectId: ID!): DawProject!
    deleteDawProject(projectId: ID!): Boolean!
    createDawBranch(projectId: ID!, name: String!, fromRevisionId: ID): DawBranch!
    saveDawRevision(branchId: ID!, snapshot: JSON!, parentRevisionIds: [ID!]!): DawRevision!
    addDawProjectMember(projectId: ID!, auth0Id: String!, role: DawCollaboratorRole!): DawProjectMember!
  }
`;
