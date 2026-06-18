$ErrorActionPreference = "Stop"

$root = Split-Path -Parent $PSScriptRoot
$outDir = Join-Path $root "deploy"
$zipPath = Join-Path $root "limeira-gas-api-deploy.zip"

if (Test-Path $outDir) { Remove-Item $outDir -Recurse -Force }
if (Test-Path $zipPath) { Remove-Item $zipPath -Force }

New-Item -ItemType Directory -Path $outDir | Out-Null

$items = @(
  "package.json",
  "package-lock.json",
  "tsconfig.json",
  "prisma",
  "src"
)

foreach ($item in $items) {
  Copy-Item (Join-Path $root $item) (Join-Path $outDir $item) -Recurse
}

Compress-Archive -Path (Join-Path $outDir "*") -DestinationPath $zipPath

Remove-Item $outDir -Recurse -Force

Write-Host "ZIP pronto: $zipPath"
Write-Host "Faca upload deste arquivo no hPanel -> Node.js Web App"
