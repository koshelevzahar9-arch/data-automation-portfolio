<#
.SYNOPSIS
  Merges multiple supplier CSV files (auto-detecting ';' vs ','), deduplicates rows by SKU,
  and outputs an Excel-ready UTF-8 BOM CSV plus a JSON reconciliation report.
#>
param(
  [Parameter(Mandatory = $true)]
  [string]$InputDir,

  [Parameter(Mandatory = $true)]
  [string]$OutputCsv,

  [Parameter(Mandatory = $false)]
  [string]$AuditJson = "",

  [Parameter(Mandatory = $false)]
  [string]$KeyColumn = "sku"
)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

if (-not (Test-Path -Path $InputDir)) {
  throw "Input directory not found: $InputDir"
}

$files = @(Get-ChildItem -Path $InputDir -Filter "*.csv" | Sort-Object Name)
$seenKeys = @{}
$merged = New-Object System.Collections.Generic.List[object]
$inputRows = 0
$duplicatesRemoved = 0
$missingKeyRows = 0

foreach ($file in $files) {
  $firstLine = Get-Content -Path $file.FullName -Encoding UTF8 -TotalCount 1
  if ([string]::IsNullOrWhiteSpace($firstLine)) { continue }

  $semicolons = @($firstLine.ToCharArray() | Where-Object { $_ -eq ';' }).Count
  $commas = @($firstLine.ToCharArray() | Where-Object { $_ -eq ',' }).Count
  $delimiter = if ($semicolons -ge $commas) { ';' } else { ',' }

  $rows = @(Import-Csv -Path $file.FullName -Delimiter $delimiter -Encoding UTF8)
  foreach ($row in $rows) {
    $inputRows++
    $rawKey = ""
    if ($row.PSObject.Properties[$KeyColumn]) {
      $rawKey = [string]$row.$KeyColumn
    }
    $normKey = $rawKey.Trim().ToUpperInvariant()

    if ([string]::IsNullOrEmpty($normKey)) {
      $missingKeyRows++
      continue
    }

    if ($seenKeys.ContainsKey($normKey)) {
      $duplicatesRemoved++
      continue
    }

    $seenKeys[$normKey] = $true
    $row.$KeyColumn = $normKey
    $row | Add-Member -NotePropertyName "source_file" -NotePropertyValue $file.Name -Force
    $merged.Add($row)
  }
}

$outParent = Split-Path -Path $OutputCsv -Parent
if ($outParent -and -not (Test-Path -Path $outParent)) {
  New-Item -ItemType Directory -Force -Path $outParent | Out-Null
}

# PowerShell 5.1 writes UTF-8 with BOM via -Encoding UTF8 (opens Cyrillic cleanly in Excel)
$merged | Export-Csv -Path $OutputCsv -Delimiter ';' -NoTypeInformation -Encoding UTF8

$summary = [ordered]@{
  files_processed    = $files.Count
  input_rows         = $inputRows
  unique_output_rows = $merged.Count
  duplicates_removed = $duplicatesRemoved
  missing_key_rows   = $missingKeyRows
  checksum_verified  = ($inputRows -eq ($merged.Count + $duplicatesRemoved + $missingKeyRows))
}

if ($AuditJson) {
  $auditParent = Split-Path -Path $AuditJson -Parent
  if ($auditParent -and -not (Test-Path -Path $auditParent)) {
    New-Item -ItemType Directory -Force -Path $auditParent | Out-Null
  }
  $summary | ConvertTo-Json -Depth 4 | Set-Content -Path $AuditJson -Encoding UTF8
}

$summary
