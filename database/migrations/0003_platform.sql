-- Server workspace. Previous migration checksums remain unchanged.
CREATE SEQUENCE sd.ticket_number;
CREATE TABLE sd.categories (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name text NOT NULL CHECK(length(btrim(name)) BETWEEN 1 AND 100),
 description text NOT NULL DEFAULT '', target_days integer NOT NULL DEFAULT 3 CHECK(target_days BETWEEN 1 AND 365), enabled boolean NOT NULL DEFAULT true
);
CREATE UNIQUE INDEX category_name_unique ON sd.categories(lower(btrim(name)));
CREATE TABLE sd.sla_policies (
 priority text PRIMARY KEY CHECK(priority IN ('low','normal','high','critical')),
 response_minutes integer NOT NULL CHECK(response_minutes BETWEEN 1 AND 525600),
 resolution_minutes integer NOT NULL CHECK(resolution_minutes BETWEEN response_minutes AND 525600)
);
INSERT INTO sd.sla_policies VALUES ('low',480,2400),('normal',240,1440),('high',60,480),('critical',15,240);
CREATE TABLE sd.tickets (
 id text PRIMARY KEY DEFAULT ('SD-' || nextval('sd.ticket_number')::text),
 team_id uuid NOT NULL REFERENCES sd.teams(id), requester_account_id uuid NOT NULL REFERENCES sd.accounts(id),
 employee_id uuid REFERENCES sd.employees(id), category_id uuid REFERENCES sd.categories(id),
 data jsonb NOT NULL CHECK(jsonb_typeof(data)='object' AND data ? 'status' AND data->>'status' IN ('new','assigned','in-progress','waiting','resolved','closed')),
 response_due_at timestamptz NOT NULL, resolution_due_at timestamptz NOT NULL,
 first_response_at timestamptz, archived_at timestamptz, revision integer NOT NULL DEFAULT 1,
 CHECK (resolution_due_at>=response_due_at)
);
CREATE INDEX tickets_team_idx ON sd.tickets(team_id) WHERE archived_at IS NULL;
CREATE INDEX tickets_employee_idx ON sd.tickets(employee_id) WHERE archived_at IS NULL;
CREATE TABLE sd.knowledge_articles (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), title text NOT NULL CHECK(length(btrim(title)) BETWEEN 1 AND 150),
 body text NOT NULL CHECK(length(btrim(body)) BETWEEN 1 AND 20000), category_id uuid REFERENCES sd.categories(id),
 author_id uuid NOT NULL REFERENCES sd.accounts(id), published boolean NOT NULL DEFAULT false,
 created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE sd.notifications (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, account_id uuid NOT NULL REFERENCES sd.accounts(id),
 ticket_id text REFERENCES sd.tickets(id), message text NOT NULL, created_at timestamptz NOT NULL DEFAULT now(), read_at timestamptz
);
CREATE INDEX notification_account_idx ON sd.notifications(account_id,created_at DESC);
CREATE TABLE sd.login_limits (key text PRIMARY KEY, attempts integer NOT NULL, window_start timestamptz NOT NULL);
CREATE TABLE sd.workspace_settings (key text PRIMARY KEY, value jsonb NOT NULL);
INSERT INTO sd.workspace_settings VALUES ('calendar','{"startHour":9,"endHour":18,"weekdays":[1,2,3,4,5]}'::jsonb);
INSERT INTO sd.permission_catalog VALUES ('knowledge.read','all'),('knowledge.manage','all');
-- Runtime is trusted server code; never connect the browser to the database.
GRANT SELECT, INSERT, UPDATE ON sd.teams, sd.employees, sd.accounts, sd.roles, sd.sessions, sd.categories, sd.tickets, sd.knowledge_articles, sd.notifications, sd.login_limits TO sd_app;
GRANT SELECT, INSERT, DELETE ON sd.account_teams, sd.account_roles, sd.role_permissions, sd.account_permission_overrides, sd.account_delegable_roles TO sd_app;
GRANT SELECT, UPDATE ON sd.sla_policies, sd.workspace_settings TO sd_app;
GRANT SELECT, INSERT ON sd.audit_events TO sd_app;
GRANT USAGE ON SEQUENCE sd.ticket_number,sd.audit_events_id_seq,sd.notifications_id_seq TO sd_app;
-- Attachments are returned as downloads only; bounded at 1 MiB per file.
CREATE TABLE sd.ticket_attachments (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), ticket_id text NOT NULL REFERENCES sd.tickets(id),
 uploader_id uuid NOT NULL REFERENCES sd.accounts(id), filename text NOT NULL CHECK(length(filename) BETWEEN 1 AND 160),
 mime_type text NOT NULL, content bytea NOT NULL CHECK(octet_length(content) BETWEEN 1 AND 1048576),
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX attachments_ticket_idx ON sd.ticket_attachments(ticket_id);
ALTER TABLE sd.notifications ADD COLUMN kind text;
CREATE UNIQUE INDEX notifications_sla_unique ON sd.notifications(account_id,ticket_id,kind) WHERE kind IS NOT NULL;
GRANT SELECT, INSERT ON sd.ticket_attachments TO sd_app;
