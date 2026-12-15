-- At RC4.2 the runtime role can read only the permission catalog.
-- Identity data and session privileges will be granted in RC4.3 as needed.
REVOKE ALL ON SCHEMA sd FROM PUBLIC;
REVOKE ALL ON ALL TABLES IN SCHEMA sd FROM PUBLIC;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA sd FROM PUBLIC;
GRANT USAGE ON SCHEMA sd TO sd_app;
GRANT SELECT ON sd.permission_catalog TO sd_app;
