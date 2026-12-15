\set ON_ERROR_STOP on
BEGIN;
DO $$
DECLARE t uuid; e uuid;
BEGIN
 IF current_user <> 'sd_migrator' THEN RAISE EXCEPTION 'Wrong migration role'; END IF;
 IF (SELECT count(*) FROM sd_migrations.applied WHERE version IN ('0001_identity.sql','0002_catalog_access.sql','0003_platform.sql','0004_knowledge_archive.sql')) <> 4 THEN RAISE EXCEPTION 'Missing migrations'; END IF;
 IF (SELECT count(*) FROM information_schema.tables WHERE table_schema='sd' AND table_type='BASE TABLE') <> 20 THEN RAISE EXCEPTION 'Wrong identity schema table count'; END IF;
 IF NOT EXISTS (SELECT 1 FROM sd.permission_catalog WHERE action='role.assign' AND scope='team') THEN RAISE EXCEPTION 'Missing permission'; END IF;
 INSERT INTO sd.teams(name) VALUES ('Smoke-' || gen_random_uuid()) RETURNING id INTO t;
 INSERT INTO sd.employees(name,team_id) VALUES ('Smoke employee',t) RETURNING id INTO e;
 BEGIN
   UPDATE sd.employees SET capacity=0 WHERE id=e;
   RAISE EXCEPTION 'Capacity constraint missing';
 EXCEPTION WHEN check_violation THEN NULL;
 END;
 BEGIN
   DELETE FROM sd.teams WHERE id=t;
   RAISE EXCEPTION 'Team FK missing';
 EXCEPTION WHEN foreign_key_violation THEN NULL;
 END;
 IF has_table_privilege('sd_app','sd.audit_events','UPDATE') OR has_table_privilege('sd_app','sd.audit_events','DELETE') OR has_table_privilege('sd_app','sd.permission_catalog','UPDATE') OR has_schema_privilege('sd_app','sd','CREATE') OR has_database_privilege('sd_app','servicedesk','CREATE') OR has_schema_privilege('sd_app','sd_migrations','USAGE') THEN RAISE EXCEPTION 'Unexpected runtime privilege'; END IF;
 IF NOT has_table_privilege('sd_app','sd.permission_catalog','SELECT') THEN RAISE EXCEPTION 'Runtime catalog read missing'; END IF;
 IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname IN ('sd_app','sd_migrator') AND (rolsuper OR rolcreaterole OR rolcreatedb OR rolreplication OR rolbypassrls)) THEN RAISE EXCEPTION 'Unsafe role attributes'; END IF;
END; $$;
ROLLBACK;
SELECT version, applied_at FROM sd_migrations.applied ORDER BY version;
