CREATE TABLE daw_projects (
  id UUID PRIMARY KEY,
  owner_auth0_id TEXT NOT NULL,
  title TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE daw_project_members (
  project_id UUID NOT NULL REFERENCES daw_projects(id) ON DELETE CASCADE,
  auth0_id TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('owner', 'editor', 'viewer')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (project_id, auth0_id)
);

CREATE INDEX daw_project_members_by_auth0_id
  ON daw_project_members (auth0_id, project_id);

CREATE TABLE daw_branches (
  id UUID PRIMARY KEY,
  project_id UUID NOT NULL REFERENCES daw_projects(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  head_revision_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (project_id, name)
);

CREATE INDEX daw_branches_by_project
  ON daw_branches (project_id);

CREATE TABLE daw_revisions (
  id UUID PRIMARY KEY,
  project_id UUID NOT NULL REFERENCES daw_projects(id) ON DELETE CASCADE,
  branch_id UUID NOT NULL REFERENCES daw_branches(id) ON DELETE CASCADE,
  author_auth0_id TEXT NOT NULL,
  format_version INTEGER NOT NULL,
  snapshot JSONB NOT NULL CHECK (JSONB_TYPEOF(snapshot) = 'object'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX daw_revisions_by_project
  ON daw_revisions (project_id, created_at DESC);

CREATE TABLE daw_revision_parents (
  revision_id UUID NOT NULL REFERENCES daw_revisions(id) ON DELETE CASCADE,
  parent_revision_id UUID NOT NULL REFERENCES daw_revisions(id) ON DELETE RESTRICT,
  parent_order SMALLINT NOT NULL CHECK (parent_order IN (0, 1)),
  PRIMARY KEY (revision_id, parent_order),
  UNIQUE (revision_id, parent_revision_id)
);

ALTER TABLE daw_branches
  ADD CONSTRAINT daw_branches_head_revision_fk
  FOREIGN KEY (head_revision_id)
  REFERENCES daw_revisions(id)
  ON DELETE SET NULL;
