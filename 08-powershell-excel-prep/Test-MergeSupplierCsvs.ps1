Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$merger = Join-Path $scriptDir "Merge-SupplierCsvs.ps1"
$tmpRoot = Join-Path ([System.IO.Path]::GetTempPath()) ("ps-csv-test-" + [guid]::NewGuid().ToString("N"))
$inDir = Join-Path $tmpRoot "in"
$outCsv = Join-Path $tmpRoot "out\merged.csv"
$outJson = Join-Path $tmpRoot "out\audit.json"

New-Item -ItemType Directory -Force -Path $inDir | Out-Null

try {
  @(
    "sku;product_name;price",
    "wb-1;Кружка;500",
    "wb-2;Тарелка;300",
    ";Без артикула;100"
  ) | Set-Content -Path (Join-Path $inDir "a.csv") -Encoding UTF8

  @(
    "sku,product_name,price",
    "WB-1,Кружка дубль,550",
    "oz-3,Ваза,900"
  ) | Set-Content -Path (Join-Path $inDir "b.csv") -Encoding UTF8

  $summary = & $merger -InputDir $inDir -OutputCsv $outCsv -AuditJson $outJson

  if ($summary.input_rows -ne 5) { throw "Expected input_rows=5, got $($summary.input_rows)" }
  if ($summary.unique_output_rows -ne 3) { throw "Expected unique_output_rows=3, got $($summary.unique_output_rows)" }
  if ($summary.duplicates_removed -ne 1) { throw "Expected duplicates_removed=1, got $($summary.duplicates_removed)" }
  if ($summary.missing_key_rows -ne 1) { throw "Expected missing_key_rows=1, got $($summary.missing_key_rows)" }
  if (-not $summary.checksum_verified) { throw "Checksum failed!" }

  $bytes = [System.IO.File]::ReadAllBytes($outCsv)
  if ($bytes[0] -ne 0xEF -or $bytes[1] -ne 0xBB -or $bytes[2] -ne 0xBF) {
    throw "Output CSV is missing UTF-8 BOM!"
  }

  $rows = Import-Csv -Path $outCsv -Delimiter ';' -Encoding UTF8
  if ($rows.Count -ne 3) { throw "Expected 3 CSV rows, got $($rows.Count)" }
  if ($rows[0].sku -ne "WB-1" -or $rows[0].product_name -ne "Кружка") {
    throw "Expected normalized first row WB-1 Кружка"
  }

  Write-Host "PowerShell Merge-SupplierCsvs tests passed: 8/8 assertions OK"
} finally {
  if (Test-Path $tmpRoot) {
    Remove-Item -Path $tmpRoot -Recurse -Force
  }
}
