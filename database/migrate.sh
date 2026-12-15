#!/bin/sh
set -eu
export PGPASSWORD="$SD_DB_MIGRATOR_PASSWORD"
export PGHOST=127.0.0.1 PGPORT=5432 PGUSER=sd_migrator PGDATABASE=servicedesk
# One psql session and transaction for this migration batch. A lock serializes runners.
# The journal and all changes roll back together on error.
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
cat > "$work/run.sql" <<'SQL'
\set ON_ERROR_STOP on
BEGIN;
SELECT pg_advisory_xact_lock(827441, 2);
CREATE SCHEMA IF NOT EXISTS sd_migrations;
REVOKE ALL ON SCHEMA sd_migrations FROM PUBLIC;
CREATE TABLE IF NOT EXISTS sd_migrations.applied (
  version text PRIMARY KEY,
  checksum text NOT NULL CHECK (checksum ~ '^[0-9a-f]{64}$'),
  applied_at timestamptz NOT NULL DEFAULT now()
);
SQL
for f in /opt/sd-db/migrations/[0-9][0-9][0-9][0-9]_*.sql; do
  [ -f "$f" ] || { echo 'No migrations found' >&2; exit 1; }
  name=$(basename "$f")
  case "$name" in *[!a-zA-Z0-9_.-]*) echo 'Invalid migration filename' >&2; exit 1;; esac
  # Normalize CRLF for Windows checkouts; execute the exact normalized content hashed.
  tr -d '\r' < "$f" > "$work/$name"
  sum=$(sha256sum "$work/$name" | cut -d ' ' -f1)
  cat >> "$work/run.sql" <<SQL
SELECT EXISTS(SELECT 1 FROM sd_migrations.applied WHERE version='$name') AS already_applied,
       EXISTS(SELECT 1 FROM sd_migrations.applied WHERE version='$name' AND checksum <> '$sum') AS mismatch \\gset
\\if :mismatch
DO \$\$ BEGIN RAISE EXCEPTION 'Checksum mismatch: $name'; END; \$\$;
\\endif
\\if :already_applied
\\echo Skip $name
\\else
\\echo Apply $name
\\ir $name
INSERT INTO sd_migrations.applied(version, checksum) VALUES ('$name', '$sum');
\\endif
SQL
done
printf '%s\n' 'COMMIT;' >> "$work/run.sql"
psql -X -v ON_ERROR_STOP=1 -f "$work/run.sql"
