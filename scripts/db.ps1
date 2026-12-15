param([Parameter(Mandatory=$true)][ValidateSet('up','migrate','check','status','stop')][string]$Action)
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
Push-Location $root
try {
    if (-not (Test-Path 'database/.env.local')) { throw 'Run scripts/init-db-env.ps1 first.' }
    function Invoke-Compose {
        & docker compose --env-file database/.env.local -f compose.db.yaml @args
        if ($LASTEXITCODE -ne 0) { throw "Docker Compose failed (exit $LASTEXITCODE)" }
    }
    switch ($Action) {
        'up' {
            Invoke-Compose up -d --wait db
            Invoke-Compose exec -T db sh /opt/sd-db/manage.sh bootstrap
            Invoke-Compose exec -T db sh /opt/sd-db/manage.sh migrate
            Invoke-Compose exec -T db sh /opt/sd-db/manage.sh check
        }
        'migrate' { Invoke-Compose exec -T db sh /opt/sd-db/manage.sh migrate }
        'check' { Invoke-Compose exec -T db sh /opt/sd-db/manage.sh check }
        'status' { Invoke-Compose ps }
        'stop' { Invoke-Compose stop db }
    }
} finally { Pop-Location }
