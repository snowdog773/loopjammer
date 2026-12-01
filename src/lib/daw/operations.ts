import { gql } from "@apollo/client";

export interface DawProjectSummary {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
}

export interface DawBranch {
  id: string;
  projectId: string;
  name: string;
  headRevisionId: string | null;
  createdAt: string;
}

export interface DawRevision {
  id: string;
  projectId: string;
  branchId: string;
  authorAuth0Id: string;
  parentRevisionIds: string[];
  snapshot: import("./projectModel").ProjectDocument;
  createdAt: string;
}

export const MY_DAW_PROJECTS = gql`
  query MyDawProjects {
    myDawProjects {
      id
      title
      createdAt
      updatedAt
    }
  }
`;

export const DAW_PROJECT_PREVIEW = gql`
  query DawProjectPreview($projectId: ID!) {
    dawProjectPreview(projectId: $projectId)
  }
`;

export const DAW_PROJECT_BRANCHES = gql`
  query DawProjectBranches($projectId: ID!) {
    dawProjectBranches(projectId: $projectId) {
      id
      projectId
      name
      headRevisionId
      createdAt
    }
  }
`;

export const DAW_BRANCH_HEAD = gql`
  query DawBranchHead($branchId: ID!) {
    dawBranchHead(branchId: $branchId) {
      id
      projectId
      branchId
      authorAuth0Id
      parentRevisionIds
      snapshot
      createdAt
    }
  }
`;

export const CREATE_DAW_PROJECT = gql`
  mutation CreateDawProject($snapshot: JSON!) {
    createDawProject(snapshot: $snapshot) {
      id
      title
      createdAt
      updatedAt
    }
  }
`;

export const CLONE_DAW_PROJECT = gql`
  mutation CloneDawProject($projectId: ID!) {
    cloneDawProject(projectId: $projectId) {
      id
      title
      createdAt
      updatedAt
    }
  }
`;

export const DELETE_DAW_PROJECT = gql`
  mutation DeleteDawProject($projectId: ID!) {
    deleteDawProject(projectId: $projectId)
  }
`;

export const CREATE_DAW_BRANCH = gql`
  mutation CreateDawBranch(
    $projectId: ID!
    $name: String!
    $fromRevisionId: ID
  ) {
    createDawBranch(
      projectId: $projectId
      name: $name
      fromRevisionId: $fromRevisionId
    ) {
      id
      projectId
      name
      headRevisionId
      createdAt
    }
  }
`;

export const SAVE_DAW_REVISION = gql`
  mutation SaveDawRevision(
    $branchId: ID!
    $snapshot: JSON!
    $parentRevisionIds: [ID!]!
  ) {
    saveDawRevision(
      branchId: $branchId
      snapshot: $snapshot
      parentRevisionIds: $parentRevisionIds
    ) {
      id
      projectId
      branchId
      authorAuth0Id
      parentRevisionIds
      snapshot
      createdAt
    }
  }
`;
