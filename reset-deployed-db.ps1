# Resets the deployed database.
# Prompts for ADMIN_SECRET (set via `wrangler secret put ADMIN_SECRET`).

param(
	[string]$Url = "https://live-chat.lempinen-rasmus.workers.dev"
)

$secret = Read-Host "ADMIN_SECRET"

if (-not $secret) {
	Write-Error "ADMIN_SECRET is required"
	exit 1
}

Invoke-RestMethod -Method POST "$Url/api/admin/reset" `
	-Headers @{ Authorization = "Bearer $secret" }
