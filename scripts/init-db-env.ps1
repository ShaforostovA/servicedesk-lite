$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$path = Join-Path $root 'database/.env.local'
if (Test-Path -LiteralPath $path) {
    Write-Host 'database/.env.local already exists. Preserving credentials.'
    exit 0
}
function New-Secret {
    $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
    try {
        $bytes = New-Object byte[] 32
        $rng.GetBytes($bytes)
        return [BitConverter]::ToString($bytes).Replace('-', '').ToLowerInvariant()
    } finally { $rng.Dispose() }
}
$lines = @(
    "SD_DB_ADMIN_PASSWORD=$(New-Secret)"
    "SD_DB_MIGRATOR_PASSWORD=$(New-Secret)"
    "SD_DB_APP_PASSWORD=$(New-Secret)"
    'SD_DB_PORT=55432'
)
# CreateNew prevents accidentally replacing existing credentials.
$stream = [System.IO.File]::Open($path, [System.IO.FileMode]::CreateNew)
try {
    $writer = New-Object System.IO.StreamWriter($stream, (New-Object System.Text.UTF8Encoding($false)))
    try { $writer.Write(($lines -join "`n") + "`n") } finally { $writer.Dispose() }
} finally { $stream.Dispose() }
Write-Host 'Created database/.env.local (ignored by Git). Do not share its contents.'
