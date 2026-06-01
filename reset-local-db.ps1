# Reads ADMIN_SECRET from apps/worker/.dev.vars and resets the local dev database.
# Requires the dev server to be running (`npm run dev`).

$devVarsPath = Join-Path $PSScriptRoot "apps/worker/.dev.vars"

if (-not (Test-Path $devVarsPath)) {
	Write-Error ".dev.vars not found at $devVarsPath"
	exit 1
}

$secret = Get-Content $devVarsPath |
	Where-Object { $_ -match "^ADMIN_SECRET\s*=" } |
	Select-Object -First 1 |
	ForEach-Object { ($_ -split "=", 2)[1].Trim() }

if (-not $secret) {
	Write-Error "ADMIN_SECRET not found in .dev.vars"
	exit 1
}

Invoke-RestMethod -Method POST http://localhost:8787/api/admin/reset `
	-Headers @{ Authorization = "Bearer $secret" }
