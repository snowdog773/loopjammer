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
  auth0Subject: string;
};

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

function projectSelect(whereClause: string): string {
  return `SELECT p.id::text AS id,
                 p.owner_auth0_id AS "ownerAuth0Id",
                 p.title,
                 p.created_at::text AS "createdAt",
                 p.updated_at::text AS "updatedAt"
          FROM daw_projects p
          WHERE ${whereClause}`;
}

async function loadRevision(revisionId: string): Promise<RevisionRow | null> {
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
     WHERE r.id = $1`,
    [revisionId]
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
      const result = await dawPostgresPool.query<ProjectRow>(
        `${projectSelect("p.owner_auth0_id = $1")} ORDER BY p.updated_at DESC`,
        [context.auth0Subject]
      );
      return result.rows;
    },
    dawProject: async (
      _parent: unknown,
      { projectId }: { projectId: string },
      _context: DawContext
    ): Promise<ProjectRow | null> => {
      const result = await dawPostgresPool.query<ProjectRow>(
        projectSelect("p.id = $1"),
        [parseUuid(projectId, "projectId")]
      );
      return result.rows[0] ?? null;
    },
    dawProjectPreview: async (
      _parent: unknown,
      { projectId }: { projectId: string },
      context: DawContext
    ): Promise<ProjectDocument | null> => {
      const id = parseUuid(projectId, "projectId");
      const result = await dawPostgresPool.query<{ snapshot: unknown }>(
        `SELECT r.snapshot
         FROM daw_projects p
         JOIN daw_branches b
           ON b.project_id = p.id AND b.name = 'main'
         JOIN daw_revisions r ON r.id = b.head_revision_id
         WHERE p.id = $1 AND p.owner_auth0_id = $2`,
        [id, context.auth0Subject]
      );
      const row = result.rows[0];
      return row ? parseProjectSnapshot(row.snapshot) : null;
    },
    dawProjectBranches: async (
      _parent: unknown,
      { projectId }: { projectId: string },
      _context: DawContext
    ): Promise<BranchRow[]> => {
      const id = parseUuid(projectId, "projectId");
      const result = await dawPostgresPool.query<BranchRow>(
        `SELECT id::text AS id,
                project_id::text AS "projectId",
                name,
                head_revision_id::text AS "headRevisionId",
                created_at::text AS "createdAt"
         FROM daw_branches
         WHERE project_id = $1
         ORDER BY created_at`,
        [id]
      );
      return result.rows;
    },
    dawBranchHead: async (
      _parent: unknown,
      { branchId }: { branchId: string },
      _context: DawContext
    ): Promise<RevisionRow | null> => {
      const id = parseUuid(branchId, "branchId");
      const result = await dawPostgresPool.query<{ headRevisionId: string | null }>(
        `SELECT b.head_revision_id::text AS "headRevisionId"
         FROM daw_branches b
        WHERE b.id = $1`,
        [id]
      );
      const revisionId = result.rows[0]?.headRevisionId;
      return revisionId ? loadRevision(revisionId) : null;
    },
    dawRevision: async (
      _parent: unknown,
      { revisionId }: { revisionId: string },
      _context: DawContext
    ): Promise<RevisionRow | null> => {
      return loadRevision(parseUuid(revisionId, "revisionId"));
    },
  },
  Mutation: {
    createDawProject: async (
      _parent: unknown,
      { snapshot: value }: { snapshot: unknown },
      context: DawContext
    ): Promise<ProjectRow> => {
      const auth0Subject = context.auth0Subject;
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
          projectSelect("p.id = $1"),
          [projectId]
        );
        return result.rows[0];
      });
    },
    cloneDawProject: async (
      _parent: unknown,
      { projectId }: { projectId: string },
      context: DawContext
    ): Promise<ProjectRow> => {
      const sourceProjectId = parseUuid(projectId, "projectId");
      const auth0Subject = context.auth0Subject;

      return withTransaction(async (client) => {
        const source = await client.query<{ snapshot: unknown }>(
          `SELECT r.snapshot
           FROM daw_projects p
           JOIN daw_branches b
             ON b.project_id = p.id AND b.name = 'main'
           JOIN daw_revisions r ON r.id = b.head_revision_id
           WHERE p.id = $1 AND p.owner_auth0_id = $2
           FOR SHARE OF p`,
          [sourceProjectId, auth0Subject]
        );
        if (!source.rows[0]) {
          throw new GraphQLError("Project not found", {
            extensions: { code: "NOT_FOUND" },
          });
        }

        const sourceSnapshot = parseProjectSnapshot(source.rows[0].snapshot);
        const snapshot = {
          ...sourceSnapshot,
          title: `${sourceSnapshot.title} (copy)`,
        };
        const clonedProjectId = randomUUID();
        const branchId = randomUUID();
        const revisionId = randomUUID();

        await client.query(
          `INSERT INTO daw_projects (id, owner_auth0_id, title)
           VALUES ($1, $2, $3)`,
          [clonedProjectId, auth0Subject, snapshot.title]
        );
        await client.query(
          `INSERT INTO daw_project_members (project_id, auth0_id, role)
           VALUES ($1, $2, 'owner')`,
          [clonedProjectId, auth0Subject]
        );
        await client.query(
          `INSERT INTO daw_branches (id, project_id, name)
           VALUES ($1, $2, 'main')`,
          [branchId, clonedProjectId]
        );
        await client.query(
          `INSERT INTO daw_revisions
             (id, project_id, branch_id, author_auth0_id, format_version, snapshot)
           VALUES ($1, $2, $3, $4, $5, $6)`,
          [
            revisionId,
            clonedProjectId,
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
          projectSelect("p.id = $1"),
          [clonedProjectId]
        );
        return result.rows[0];
      });
    },
    deleteDawProject: async (
      _parent: unknown,
      { projectId }: { projectId: string },
      context: DawContext
    ): Promise<boolean> => {
      const id = parseUuid(projectId, "projectId");
      return withTransaction(async (client) => {
        const ownedProject = await client.query(
          `SELECT id
           FROM daw_projects
           WHERE id = $1 AND owner_auth0_id = $2
           FOR UPDATE`,
          [id, context.auth0Subject]
        );
        if (!ownedProject.rowCount) {
          throw new GraphQLError("Project not found", {
            extensions: { code: "NOT_FOUND" },
          });
        }

        await client.query(
          `DELETE FROM daw_revision_parents
           WHERE revision_id IN (
             SELECT id FROM daw_revisions WHERE project_id = $1
           )
           OR parent_revision_id IN (
             SELECT id FROM daw_revisions WHERE project_id = $1
           )`,
          [id]
        );
        await client.query(`DELETE FROM daw_projects WHERE id = $1`, [id]);
        return true;
      });
    },
    createDawBranch: async (
      _parent: unknown,
      {
        projectId,
        name,
        fromRevisionId,
      }: { projectId: string; name: string; fromRevisionId?: string | null },
      _context: DawContext
    ): Promise<BranchRow> => {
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
      const auth0Subject = context.auth0Subject;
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
           WHERE b.id = $1
           FOR UPDATE`,
          [branchUuid]
        );
        const branch = branchResult.rows[0];
        if (!branch) {
          throw new GraphQLError("Song not found", {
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
      }: { projectId: string; auth0Id: string; role: "EDITOR" | "VIEWER" }
    ) => {
      const id = parseUuid(projectId, "projectId");
      const collaboratorAuth0Id = auth0Id.trim();
      if (!collaboratorAuth0Id || collaboratorAuth0Id.length > 255) {
        throw new GraphQLError("Invalid Auth0 user identifier", {
          extensions: { code: "BAD_USER_INPUT" },
        });
      }

      return withTransaction(async (client) => {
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
