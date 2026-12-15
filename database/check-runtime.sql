\set ON_ERROR_STOP on
DO $$ BEGIN
 IF current_user <> 'sd_app' THEN RAISE EXCEPTION 'Wrong runtime role'; END IF;
 IF NOT EXISTS (SELECT 1 FROM sd.permission_catalog WHERE action='ticket.read' AND scope='own') THEN RAISE EXCEPTION 'Runtime catalog unavailable'; END IF;
 BEGIN
   DELETE FROM sd.audit_events WHERE false;
   RAISE EXCEPTION 'Runtime can delete audit history';
 EXCEPTION WHEN insufficient_privilege THEN NULL;
 END;
 BEGIN
   UPDATE sd.permission_catalog SET scope=scope WHERE false;
   RAISE EXCEPTION 'Runtime can write catalog';
 EXCEPTION WHEN insufficient_privilege THEN NULL;
 END;
END; $$;
SELECT current_user, current_database(), count(*) AS permission_scope_pairs FROM sd.permission_catalog;
