import { randomUUID } from "node:crypto";
import { GraphQLError } from "graphql";
import { JSONResolver } from "graphql-scalars";
import { z } from "zod";
import type { PoolClient, QueryResultRow } from "pg";
import {
  ProjectDocumentSchema,
  type ProjectDocument,
} from "@/lib/daw/projectModel";
import { dawPostgresPool } from "@/lib/daw/postgres";

type DawContext = {
  auth0Subject: string | null;
};

type DawProjectRole = "owner" | "editor" | "viewer";

type ProjectRow = QueryResultRow & {
  id: string;
  ownerAuth0Id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
};

type BranchRow = QueryResultRow & {
  id: string;
  projectId: string;
  name: string;
  headRevisionId: string | null;
  createdAt: string;
};

type RevisionRow = QueryResultRow & {
  id: string;
  projectId: string;
  branchId: string;
  authorAuth0Id: string;
  parentRevisionIds: string[];
  snapshot: ProjectDocument;
  createdAt: string;
};

const uuidSchema = z.string().uuid();
const parentRevisionIdsSchema = z
  .array(uuidSchema)
  .max(2)
  .refine((ids) => new Set(ids).size === ids.length);

function requireAuth(context: DawContext): string {
  if (!context.auth0Subject) {
    throw new GraphQLError("Authentication is required", {
      extensions: { code: "UNAUTHENTICATED" },
    });
  }
  return context.auth0Subject;
}

function parseUuid(value: string, label: string): string {
  const parsed = uuidSchema.safeParse(value);
  if (!parsed.success) {
    throw new GraphQLError(`${label} must be a UUID`, {
      extensions: { code: "BAD_USER_INPUT" },
    });
  }
  return parsed.data;
}

function parseProjectSnapshot(value: unknown): ProjectDocument {
  const parsed = ProjectDocumentSchema.safeParse(value);
  if (!parsed.success) {
    throw new GraphQLError("Invalid project snapshot", {
      extensions: {
        code: "BAD_USER_INPUT",
        validationErrors: parsed.error.issues.map((issue) => ({
          path: issue.path.join("."),
          message: issue.message,
        })),
      },
    });
  }
  return parsed.data;
}

async function withTransaction<T>(
  operation: (client: PoolClient) => Promise<T>
): Promise<T> {
  const client = await dawPostgresPool.connect();
  try {
    await client.query("BEGIN");
    try {
      const result = await operation(client);
      await client.query("COMMIT");
      return result;
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    }
  } finally {
    client.release();
  }
}

async function getProjectRole(
  client: PoolClient,
  projectId: string,
  auth0Subject: string
): Promise<DawProjectRole | null> {
  const result = await client.query<{ role: DawProjectRole }>(
    `SELECT role
     FROM daw_project_members
     WHERE project_id = $1 AND auth0_id = $2`,
    [projectId, auth0Subject]
  );
  return result.rows[0]?.role ?? null;
}

function requireProjectRole(
  role: DawProjectRole | null,
  allowedRoles: DawProjectRole[]
): void {
  if (!role || !allowedRoles.includes(role)) {
    throw new GraphQLError("Project not found or access denied", {
      extensions: { code: "FORBIDDEN" },
    });
  }
}

function projectSelect(whereClause: string): string {
  return `SELECT p.id::text AS id,
                 p.owner_auth0_id AS "ownerAuth0Id",
                 p.title,
                 p.created_at::text AS "createdAt",
                 p.updated_at::text AS "updatedAt"
          FROM daw_projects p
          JOIN daw_project_members m ON m.project_id = p.id
          WHERE m.auth0_id = $1 AND ${whereClause}`;
}

async function loadRevision(
  revisionId: string,
  auth0Subject: string
): Promise<RevisionRow | null> {
  const result = await dawPostgresPool.query<RevisionRow>(
    `SELECT r.id::text AS id,
            r.project_id::text AS "projectId",
            r.branch_id::text AS "branchId",
            r.author_auth0_id AS "authorAuth0Id",
            COALESCE(
              ARRAY(
                SELECT p.parent_revision_id::text
                FROM daw_revision_parents p
                WHERE p.revision_id = r.id
                ORDER BY p.parent_order
              ),
              ARRAY[]::text[]
            ) AS "parentRevisionIds",
            r.snapshot,
            r.created_at::text AS "createdAt"
     FROM daw_revisions r
     JOIN daw_project_members m ON m.project_id = r.project_id
     WHERE r.id = $1 AND m.auth0_id = $2`,
    [revisionId, auth0Subject]
  );
  return result.rows[0] ?? null;
}

export const dawProjectResolvers = {
  JSON: JSONResolver,
  Query: {
    myDawProjects: async (
      _parent: unknown,
      _args: unknown,
      context: DawContext
    ): Promise<ProjectRow[]> => {
      const auth0Subject = requireAuth(context);
      const result = await dawPostgresPool.query<ProjectRow>(
        `${projectSelect("TRUE")} ORDER BY p.updated_at DESC`,
        [auth0Subject]
      );
      return result.rows;
    },
    dawProject: async (
      _parent: unknown,
      { projectId }: { projectId: string },
      context: DawContext
    ): Promise<ProjectRow | null> => {
      const auth0Subject = requireAuth(context);
      const result = await dawPostgresPool.query<ProjectRow>(
        projectSelect("p.id = $2"),
        [auth0Subject, parseUuid(projectId, "projectId")]
      );
      return result.rows[0] ?? null;
    },
    dawProjectBranches: async (
      _parent: unknown,
      { projectId }: { projectId: string },
      context: DawContext
    ): Promise<BranchRow[]> => {
      const auth0Subject = requireAuth(context);
      const id = parseUuid(projectId, "projectId");
      const result = await dawPostgresPool.query<BranchRow>(
        `SELECT id::text AS id,
                project_id::text AS "projectId",
                name,
                head_revision_id::text AS "headRevisionId",
                created_at::text AS "createdAt"
         FROM daw_branches
         WHERE project_id = $1
           AND EXISTS (
             SELECT 1
             FROM daw_project_members
             WHERE project_id = $1 AND auth0_id = $2
           )
         ORDER BY created_at`,
        [id, auth0Subject]
      );
      return result.rows;
    },
    dawBranchHead: async (
      _parent: unknown,
      { branchId }: { branchId: string },
      context: DawContext
    ): Promise<RevisionRow | null> => {
      const auth0Subject = requireAuth(context);
      const id = parseUuid(branchId, "branchId");
      const result = await dawPostgresPool.query<{ headRevisionId: string | null }>(
        `SELECT b.head_revision_id::text AS "headRevisionId"
         FROM daw_branches b
         JOIN daw_project_members m ON m.project_id = b.project_id
         WHERE b.id = $1 AND m.auth0_id = $2`,
        [id, auth0Subject]
      );
      const revisionId = result.rows[0]?.headRevisionId;
      return revisionId ? loadRevision(revisionId, auth0Subject) : null;
    },
    dawRevision: async (
      _parent: unknown,
      { revisionId }: { revisionId: string },
      context: DawContext
    ): Promise<RevisionRow | null> => {
      const auth0Subject = requireAuth(context);
      return loadRevision(
        parseUuid(revisionId, "revisionId"),
        auth0Subject
      );
    },
  },
  Mutation: {
    createDawProject: async (
      _parent: unknown,
      { snapshot: value }: { snapshot: unknown },
      context: DawContext
    ): Promise<ProjectRow> => {
      const auth0Subject = requireAuth(context);
      const snapshot = parseProjectSnapshot(value);
      const projectId = randomUUID();
      const branchId = randomUUID();
      const revisionId = randomUUID();

      return withTransaction(async (client) => {
        await client.query(
          `INSERT INTO daw_projects (id, owner_auth0_id, title)
           VALUES ($1, $2, $3)`,
          [projectId, auth0Subject, snapshot.title]
        );
        await client.query(
          `INSERT INTO daw_project_members (project_id, auth0_id, role)
           VALUES ($1, $2, 'owner')`,
          [projectId, auth0Subject]
        );
        await client.query(
          `INSERT INTO daw_branches (id, project_id, name)
           VALUES ($1, $2, 'main')`,
          [branchId, projectId]
        );
        await client.query(
          `INSERT INTO daw_revisions
             (id, project_id, branch_id, author_auth0_id, format_version, snapshot)
           VALUES ($1, $2, $3, $4, $5, $6)`,
          [
            revisionId,
            projectId,
            branchId,
            auth0Subject,
            snapshot.formatVersion,
            snapshot,
          ]
        );
        await client.query(
          `UPDATE daw_branches SET head_revision_id = $1 WHERE id = $2`,
          [revisionId, branchId]
        );
        const result = await client.query<ProjectRow>(
          `${projectSelect("p.id = $2")}`,
          [auth0Subject, projectId]
        );
        return result.rows[0];
      });
    },
    createDawBranch: async (
      _parent: unknown,
      {
        projectId,
        name,
        fromRevisionId,
      }: { projectId: string; name: string; fromRevisionId?: string | null },
      context: DawContext
    ): Promise<BranchRow> => {
      const auth0Subject = requireAuth(context);
      const projectUuid = parseUuid(projectId, "projectId");
      const branchName = name.trim();
      if (!branchName || branchName.length > 100) {
        throw new GraphQLError("Branch name must be 1 to 100 characters", {
          extensions: { code: "BAD_USER_INPUT" },
        });
      }
      const sourceRevisionId = fromRevisionId
        ? parseUuid(fromRevisionId, "fromRevisionId")
        : null;

      return withTransaction(async (client) => {
        const role = await getProjectRole(client, projectUuid, auth0Subject);
        requireProjectRole(role, ["owner", "editor"]);

        if (sourceRevisionId) {
          const revision = await client.query(
            `SELECT 1 FROM daw_revisions
             WHERE id = $1 AND project_id = $2`,
            [sourceRevisionId, projectUuid]
          );
          if (!revision.rowCount) {
            throw new GraphQLError("Source revision not found", {
              extensions: { code: "NOT_FOUND" },
            });
          }
        }

        const branchId = randomUUID();
        const result = await client.query<BranchRow>(
          `INSERT INTO daw_branches (id, project_id, name, head_revision_id)
           VALUES ($1, $2, $3, $4)
           RETURNING id::text AS id,
                     project_id::text AS "projectId",
                     name,
                     head_revision_id::text AS "headRevisionId",
                     created_at::text AS "createdAt"`,
          [branchId, projectUuid, branchName, sourceRevisionId]
        );
        return result.rows[0];
      });
    },
    saveDawRevision: async (
      _parent: unknown,
      {
        branchId,
        snapshot: value,
        parentRevisionIds: rawParentRevisionIds,
      }: { branchId: string; snapshot: unknown; parentRevisionIds: string[] },
      context: DawContext
    ): Promise<RevisionRow> => {
      const auth0Subject = requireAuth(context);
      const branchUuid = parseUuid(branchId, "branchId");
      const snapshot = parseProjectSnapshot(value);
      const parsedParents = parentRevisionIdsSchema.safeParse(
        rawParentRevisionIds
      );
      if (!parsedParents.success) {
        throw new GraphQLError("At most two unique parent revisions are allowed", {
          extensions: { code: "BAD_USER_INPUT" },
        });
      }
      const parentRevisionIds = parsedParents.data;
      const revisionId = randomUUID();

      return withTransaction(async (client) => {
        const branchResult = await client.query<{
          projectId: string;
          headRevisionId: string | null;
        }>(
          `SELECT b.project_id::text AS "projectId",
                  b.head_revision_id::text AS "headRevisionId"
           FROM daw_branches b
           JOIN daw_project_members m ON m.project_id = b.project_id
           WHERE b.id = $1
             AND m.auth0_id = $2
             AND m.role IN ('owner', 'editor')
           FOR UPDATE`,
          [branchUuid, auth0Subject]
        );
        const branch = branchResult.rows[0];
        if (!branch) {
          throw new GraphQLError("Branch not found or access denied", {
            extensions: { code: "FORBIDDEN" },
          });
        }

        if (
          (branch.headRevisionId === null && parentRevisionIds.length !== 0) ||
          (branch.headRevisionId !== null &&
            parentRevisionIds[0] !== branch.headRevisionId)
        ) {
          throw new GraphQLError("Branch head changed; reload before saving", {
            extensions: { code: "CONFLICT" },
          });
        }
        if (parentRevisionIds.length > (branch.headRevisionId ? 2 : 0)) {
          throw new GraphQLError("Invalid parent revision list for this branch", {
            extensions: { code: "BAD_USER_INPUT" },
          });
        }
        if (parentRevisionIds.length > 0) {
          const parents = await client.query(
            `SELECT id
             FROM daw_revisions
             WHERE project_id = $1 AND id = ANY($2::uuid[])`,
            [branch.projectId, parentRevisionIds]
          );
          if (parents.rowCount !== parentRevisionIds.length) {
            throw new GraphQLError("Parent revision not found in this project", {
              extensions: { code: "BAD_USER_INPUT" },
            });
          }
        }

        const inserted = await client.query<RevisionRow>(
          `INSERT INTO daw_revisions
             (id, project_id, branch_id, author_auth0_id, format_version, snapshot)
           VALUES ($1, $2, $3, $4, $5, $6)
           RETURNING id::text AS id,
                     project_id::text AS "projectId",
                     branch_id::text AS "branchId",
                     author_auth0_id AS "authorAuth0Id",
                     snapshot,
                     created_at::text AS "createdAt"`,
          [
            revisionId,
            branch.projectId,
            branchUuid,
            auth0Subject,
            snapshot.formatVersion,
            snapshot,
          ]
        );
        for (const [index, parentRevisionId] of parentRevisionIds.entries()) {
          await client.query(
            `INSERT INTO daw_revision_parents
               (revision_id, parent_revision_id, parent_order)
             VALUES ($1, $2, $3)`,
            [revisionId, parentRevisionId, index]
          );
        }
        await client.query(
          `UPDATE daw_branches
           SET head_revision_id = $1
           WHERE id = $2`,
          [revisionId, branchUuid]
        );
        await client.query(
          `UPDATE daw_projects
           SET title = $1, updated_at = NOW()
           WHERE id = $2`,
          [snapshot.title, branch.projectId]
        );
        return {
          ...inserted.rows[0],
          parentRevisionIds,
        };
      });
    },
    addDawProjectMember: async (
      _parent: unknown,
      {
        projectId,
        auth0Id,
        role,
      }: { projectId: string; auth0Id: string; role: "EDITOR" | "VIEWER" },
      context: DawContext
    ) => {
      const ownerAuth0Id = requireAuth(context);
      const id = parseUuid(projectId, "projectId");
      const collaboratorAuth0Id = auth0Id.trim();
      if (!collaboratorAuth0Id || collaboratorAuth0Id.length > 255) {
        throw new GraphQLError("Invalid Auth0 user identifier", {
          extensions: { code: "BAD_USER_INPUT" },
        });
      }

      return withTransaction(async (client) => {
        const ownerRole = await getProjectRole(client, id, ownerAuth0Id);
        requireProjectRole(ownerRole, ["owner"]);
        const memberRole = role.toLowerCase() as "editor" | "viewer";
        const result = await client.query(
          `INSERT INTO daw_project_members (project_id, auth0_id, role)
           VALUES ($1, $2, $3)
           ON CONFLICT (project_id, auth0_id)
           DO UPDATE SET role = EXCLUDED.role
           WHERE daw_project_members.role <> 'owner'
           RETURNING project_id::text AS "projectId",
                     auth0_id AS "auth0Id",
                     UPPER(role) AS role,
                     created_at::text AS "createdAt"`,
          [id, collaboratorAuth0Id, memberRole]
        );
        if (result.rows[0]) {
          return result.rows[0];
        }
        const existingOwner = await client.query(
          `SELECT project_id::text AS "projectId",
                  auth0_id AS "auth0Id",
                  UPPER(role) AS role,
                  created_at::text AS "createdAt"
           FROM daw_project_members
           WHERE project_id = $1 AND auth0_id = $2`,
          [id, collaboratorAuth0Id]
        );
        return existingOwner.rows[0];
      });
    },
  },
  DawProjectMember: {
    role: (member: { role: string }) => member.role.toUpperCase(),
  },
};
