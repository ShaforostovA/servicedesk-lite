\set ON_ERROR_STOP on
\getenv migrator_password SD_DB_MIGRATOR_PASSWORD
\getenv app_password SD_DB_APP_PASSWORD
BEGIN;
SELECT pg_advisory_xact_lock(827441, 1);
-- Credentials are provided by the local environment and never committed.
SELECT format('CREATE ROLE sd_migrator LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS PASSWORD %L', :'migrator_password')
WHERE NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'sd_migrator') \gexec
SELECT format('CREATE ROLE sd_app LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS PASSWORD %L', :'app_password')
WHERE NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'sd_app') \gexec
REVOKE ALL ON DATABASE servicedesk FROM PUBLIC;
GRANT CONNECT, CREATE ON DATABASE servicedesk TO sd_migrator;
GRANT CONNECT ON DATABASE servicedesk TO sd_app;
REVOKE ALL ON SCHEMA public FROM PUBLIC;
COMMIT;
