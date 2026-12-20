param(
  [Parameter(Mandatory = $true)]
  [string]$SourceDir,

  [Parameter(Mandatory = $true)]
  [string]$BackupDir,

  [Parameter(Mandatory = $false)]
  [int]$KeepLast = 3,

  [Parameter(Mandatory = $false)]
  [string]$Prefix = "backup"
)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

if (-not (Test-Path -Path $SourceDir)) { throw "SourceDir not found: $SourceDir" }
if (-not (Test-Path -Path $BackupDir)) { New-Item -ItemType Directory -Force -Path $BackupDir | Out-Null }

$stamp = Get-Date -Format "yyyyMMdd-HHmmss-fff"
$zipName = "$Prefix-$stamp.zip"
$zipPath = Join-Path $BackupDir $zipName
$manifestPath = "$zipPath.sha256.json"

Compress-Archive -Path (Join-Path $SourceDir "*") -DestinationPath $zipPath -Force
$hash = (Get-FileHash -Path $zipPath -Algorithm SHA256).Hash

$manifest = [ordered]@{
  archive    = $zipName
  created_at = (Get-Date).ToString("o")
  sha256     = $hash
  size_bytes = (Get-Item $zipPath).Length
}
$manifest | ConvertTo-Json | Set-Content -Path $manifestPath -Encoding UTF8

# Rotate old backups keeping only the newest $KeepLast archives
$allArchives = @(Get-ChildItem -Path $BackupDir -Filter "$Prefix-*.zip" | Sort-Object Name -Descending)
$deleted = @()
if ($allArchives.Count -gt $KeepLast) {
  $toRemove = @($allArchives | Select-Object -Skip $KeepLast)
  foreach ($old in $toRemove) {
    $oldManifest = "$($old.FullName).sha256.json"
    if (Test-Path $oldManifest) { Remove-Item -Path $oldManifest -Force }
    Remove-Item -Path $old.FullName -Force
    $deleted += $old.Name
  }
}

[ordered]@{
  created_archive = $zipName
  sha256          = $hash
  kept_count      = [Math]::Min($allArchives.Count, $KeepLast)
  deleted         = $deleted
}
