<#
.SYNOPSIS
  Install the motion-reel skill & runtime dependencies for AI coding agents on Windows.
.EXAMPLE
  .\install\install.ps1
  .\install\install.ps1 -Target claude
#>
param(
  [ValidateSet('all', 'claude', 'codex', 'gemini', 'cursor')]
  [string]$Target = 'all'
)

$ErrorActionPreference = 'Stop'
$RepoRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path

Write-Host "Installing npm dependencies in $RepoRoot..." -ForegroundColor Cyan
Push-Location $RepoRoot
try {
  npm install --no-audit --no-fund
} finally {
  Pop-Location
}

$destinations = @()
if ($Target -in @('all', 'claude')) { $destinations += "$env:USERPROFILE\.claude\skills\motion-reel" }
if ($Target -in @('all', 'codex'))  { $destinations += "$env:USERPROFILE\.codex\skills\motion-reel" }
if ($Target -in @('all', 'gemini')) { $destinations += "$env:USERPROFILE\.gemini\skills\motion-reel" }
if ($Target -in @('all', 'cursor')) { $destinations += "$env:USERPROFILE\.cursor\skills\motion-reel" }

foreach ($dest in $destinations) {
  $parent = Split-Path $dest -Parent
  New-Item -ItemType Directory -Force -Path $parent | Out-Null
  if (Test-Path $dest) {
    Remove-Item -Force -Recurse $dest
  }
  try {
    New-Item -ItemType Junction -Path $dest -Target $RepoRoot | Out-Null
    Write-Host "  [LINK] $dest -> $RepoRoot" -ForegroundColor Green
  } catch {
    Copy-Item -Recurse -Force $RepoRoot $dest
    Write-Host "  [COPY] $dest" -ForegroundColor Yellow
  }
}

Write-Host "`nRunning environment check..." -ForegroundColor Cyan
node (Join-Path $RepoRoot 'scripts\cli.mjs') doctor
