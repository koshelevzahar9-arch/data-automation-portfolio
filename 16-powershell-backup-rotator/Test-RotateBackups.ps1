Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$rotator = Join-Path $scriptDir "Rotate-Backups.ps1"
$tmpRoot = Join-Path ([System.IO.Path]::GetTempPath()) ("ps-backup-test-" + [guid]::NewGuid().ToString("N"))
$srcDir = Join-Path $tmpRoot "src"
$bkpDir = Join-Path $tmpRoot "bkp"
New-Item -ItemType Directory -Force -Path $srcDir, $bkpDir | Out-Null

try {
  "data=1" | Set-Content -Path (Join-Path $srcDir "report.txt") -Encoding UTF8

  for ($i = 1; $i -le 4; $i++) {
    Start-Sleep -Milliseconds 30
    $null = & $rotator -SourceDir $srcDir -BackupDir $bkpDir -KeepLast 2 -Prefix "snap"
  }

  $zips = @(Get-ChildItem -Path $bkpDir -Filter "snap-*.zip")
  $manifests = @(Get-ChildItem -Path $bkpDir -Filter "snap-*.sha256.json")
  if ($zips.Count -ne 2) { throw "Expected 2 kept zips, got $($zips.Count)" }
  if ($manifests.Count -ne 2) { throw "Expected 2 kept manifests, got $($manifests.Count)" }

  $latestZip = ($zips | Sort-Object Name -Descending)[0]
  $manifestObj = Get-Content -Path "$($latestZip.FullName).sha256.json" -Raw | ConvertFrom-Json
  $actualHash = (Get-FileHash -Path $latestZip.FullName -Algorithm SHA256).Hash
  if ($manifestObj.sha256 -ne $actualHash) { throw "SHA-256 manifest mismatch!" }

  Write-Host "PowerShell BackupRotator tests passed: 3/3 assertions OK"
} finally {
  if (Test-Path $tmpRoot) { Remove-Item -Path $tmpRoot -Recurse -Force }
}
