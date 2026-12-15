-- Design migration; apply ONLY in a new, dedicated database after integration review.
-- PostgreSQL 16+. No seeded credentials. The migration runner records execution.
BEGIN;
CREATE SCHEMA sd;
CREATE TABLE sd.teams (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (length(btrim(name)) BETWEEN 1 AND 100),
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX team_name_unique ON sd.teams(lower(btrim(name)));
CREATE TABLE sd.employees (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  legacy_id text UNIQUE,
  team_id uuid REFERENCES sd.teams(id) ON DELETE RESTRICT,
  name text NOT NULL CHECK (length(btrim(name)) BETWEEN 1 AND 100),
  position text, support_line text CHECK (support_line IN ('L1','L2','L3')),
  email text, phone text,
  active boolean NOT NULL DEFAULT true,
  available boolean NOT NULL DEFAULT true,
  capacity integer NOT NULL DEFAULT 8 CHECK (capacity BETWEEN 1 AND 100),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (active OR NOT available)
);
CREATE UNIQUE INDEX employee_email_unique ON sd.employees(lower(btrim(email))) WHERE email IS NOT NULL AND btrim(email) <> '';
CREATE TABLE sd.accounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id uuid UNIQUE REFERENCES sd.employees(id) ON DELETE RESTRICT,
  username text NOT NULL CHECK (length(btrim(username)) BETWEEN 3 AND 100),
  password_hash text NOT NULL CHECK (length(password_hash) > 0),
  active boolean NOT NULL DEFAULT true,
  must_change_password boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX account_username_unique ON sd.accounts(lower(btrim(username)));
-- Authorization memberships, not merely the employee's profile team.
CREATE TABLE sd.account_teams (
  account_id uuid NOT NULL REFERENCES sd.accounts(id) ON DELETE RESTRICT,
  team_id uuid NOT NULL REFERENCES sd.teams(id) ON DELETE RESTRICT,
  PRIMARY KEY(account_id, team_id)
);
CREATE TABLE sd.roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (length(btrim(name)) BETWEEN 1 AND 100),
  description text NOT NULL DEFAULT '',
  is_system_admin boolean NOT NULL DEFAULT false,
  active boolean NOT NULL DEFAULT true,
  CHECK (NOT is_system_admin OR active)
);
CREATE UNIQUE INDEX role_name_unique ON sd.roles(lower(btrim(name)));
CREATE UNIQUE INDEX one_system_admin_role ON sd.roles(is_system_admin) WHERE is_system_admin;
CREATE TABLE sd.permission_catalog (
  action text NOT NULL,
  scope text NOT NULL CHECK (scope IN ('own','team','all')),
  PRIMARY KEY(action,scope)
);
INSERT INTO sd.permission_catalog(action,scope) VALUES
  ('dashboard.read','team'),
  ('dashboard.read','all'),
  ('ticket.read','own'),
  ('ticket.read','team'),
  ('ticket.read','all'),
  ('ticket.create','team'),
  ('ticket.create','all'),
  ('ticket.edit','own'),
  ('ticket.edit','team'),
  ('ticket.edit','all'),
  ('ticket.assign','team'),
  ('ticket.assign','all'),
  ('ticket.transition','own'),
  ('ticket.transition','team'),
  ('ticket.transition','all'),
  ('ticket.comment','own'),
  ('ticket.comment','team'),
  ('ticket.comment','all'),
  ('ticket.archive','team'),
  ('ticket.archive','all'),
  ('employee.read','own'),
  ('employee.read','team'),
  ('employee.read','all'),
  ('employee.create','team'),
  ('employee.create','all'),
  ('employee.edit','team'),
  ('employee.edit','all'),
  ('employee.deactivate','team'),
  ('employee.deactivate','all'),
  ('category.read','all'),
  ('category.manage','all'),
  ('analytics.read','team'),
  ('analytics.read','all'),
  ('analytics.export','team'),
  ('analytics.export','all'),
  ('account.read','team'),
  ('account.read','all'),
  ('account.create','team'),
  ('account.create','all'),
  ('account.disable','all'),
  ('role.read','all'),
  ('role.assign','team'),
  ('role.assign','all'),
  ('role.manage','all'),
  ('permission.override','all'),
  ('audit.read','all'),
  ('settings.manage','all'),
  ('backup.export','all'),
  ('backup.restore','all');
CREATE TABLE sd.role_permissions (
  role_id uuid NOT NULL REFERENCES sd.roles(id) ON DELETE RESTRICT,
  action text NOT NULL,
  scope text NOT NULL,
  effect text NOT NULL CHECK (effect IN ('allow','deny')),
  PRIMARY KEY(role_id,action,scope),
  FOREIGN KEY(action,scope) REFERENCES sd.permission_catalog(action,scope) ON DELETE RESTRICT
);
CREATE TABLE sd.account_roles (
  account_id uuid NOT NULL REFERENCES sd.accounts(id) ON DELETE RESTRICT,
  role_id uuid NOT NULL REFERENCES sd.roles(id) ON DELETE RESTRICT,
  PRIMARY KEY(account_id,role_id)
);
CREATE TABLE sd.account_permission_overrides (
  account_id uuid NOT NULL REFERENCES sd.accounts(id) ON DELETE RESTRICT,
  action text NOT NULL,
  scope text NOT NULL,
  effect text NOT NULL CHECK (effect IN ('allow','deny')),
  PRIMARY KEY(account_id,action,scope),
  FOREIGN KEY(action,scope) REFERENCES sd.permission_catalog(action,scope) ON DELETE RESTRICT
);
CREATE TABLE sd.account_delegable_roles (
  account_id uuid NOT NULL REFERENCES sd.accounts(id) ON DELETE RESTRICT,
  role_id uuid NOT NULL REFERENCES sd.roles(id) ON DELETE RESTRICT,
  PRIMARY KEY(account_id,role_id)
);
CREATE TABLE sd.sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id uuid NOT NULL REFERENCES sd.accounts(id) ON DELETE RESTRICT,
  token_hash bytea NOT NULL UNIQUE CHECK (octet_length(token_hash)=32),
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL,
  revoked_at timestamptz,
  CHECK (expires_at > created_at)
);
CREATE INDEX sessions_account_idx ON sd.sessions(account_id);
CREATE TABLE sd.audit_events (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  actor_id uuid REFERENCES sd.accounts(id) ON DELETE RESTRICT,
  action text NOT NULL,
  entity_type text NOT NULL,
  entity_id text,
  outcome text NOT NULL CHECK (outcome IN ('success','denied','failed')),
  detail jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (jsonb_typeof(detail)='object')
);
CREATE INDEX audit_time_idx ON sd.audit_events(created_at DESC);
CREATE INDEX audit_actor_idx ON sd.audit_events(actor_id,created_at DESC);
-- Application DB role and least-privilege grants are a separate deployment step.
-- The bootstrap service must create the protected role + first administrator atomically.
-- Last-admin guard, account-team changes and role grants require server-side transactions.
COMMIT;
