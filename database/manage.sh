#!/bin/sh
set -eu
export PGHOST=127.0.0.1 PGPORT=5432 PGDATABASE=servicedesk
case "${1:-}" in
  bootstrap) PGPASSWORD="$POSTGRES_PASSWORD" psql -X -U postgres -v ON_ERROR_STOP=1 -f /opt/sd-db/bootstrap.sql;;
  migrate) sh /opt/sd-db/migrate.sh;;
  check)
    PGPASSWORD="$SD_DB_MIGRATOR_PASSWORD" psql -X -U sd_migrator -v ON_ERROR_STOP=1 -f /opt/sd-db/check.sql
    PGPASSWORD="$SD_DB_APP_PASSWORD" psql -X -U sd_app -v ON_ERROR_STOP=1 -f /opt/sd-db/check-runtime.sql
    echo 'ServiceDesk database checks passed'
    ;;
  *) echo 'Usage: manage.sh bootstrap|migrate|check' >&2; exit 2;;
esac
