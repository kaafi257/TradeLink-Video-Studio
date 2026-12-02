# Asks for the renderer settings and writes ".env" next to this file. Used by install-renderer.bat.
# The password is typed hidden and goes straight into .env on this computer. It is never printed or sent anywhere.
$ErrorActionPreference = 'Stop'
$dir = Split-Path -Parent $MyInvocation.MyCommand.Path
$envFile = Join-Path $dir '.env'
$example = Join-Path $dir '.env.example'
if (-not (Test-Path $example)) { Write-Host '.env.example is missing from this folder.'; exit 1 }

Write-Host ''
Write-Host 'Renderer settings (from the Studio Supabase project, see docs/WINDOWS-RENDERER.md step 1).'
Write-Host ''
do {
  $url = (Read-Host 'Studio project URL (https://xxxx.supabase.co)').Trim().TrimEnd('/')
  $okUrl = $url -match '^https://[a-z0-9-]+\.supabase\.co$'
  if (-not $okUrl) { Write-Host 'That does not look like a Supabase project URL. Try again.' }
} until ($okUrl)
do {
  $key = (Read-Host 'Publishable (anon) key').Trim()
  $okKey = ($key.Length -gt 20) -and ($key -notmatch '^sb_secret_') -and ($key -notmatch '\s')
  if (-not $okKey) { Write-Host 'Paste the PUBLISHABLE key. A secret or service_role key is not allowed here. Try again.' }
} until ($okKey)
do {
  $mail = (Read-Host 'Renderer login email').Trim()
  $okMail = $mail -match '^[^@\s]+@[^@\s]+\.[^@\s]+$'
  if (-not $okMail) { Write-Host 'That is not an email address. Try again.' }
} until ($okMail)
$sec = Read-Host 'Renderer login password (hidden)' -AsSecureString
$pw = [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($sec))
if ([string]::IsNullOrEmpty($pw)) { Write-Host 'The password was empty. Nothing was saved.'; exit 1 }

$lines = Get-Content -LiteralPath $example -Encoding UTF8 | ForEach-Object {
  if ($_ -match '^STUDIO_SUPABASE_URL=') { "STUDIO_SUPABASE_URL=$url" }
  elseif ($_ -match '^STUDIO_SUPABASE_PUBLISHABLE_KEY=') { "STUDIO_SUPABASE_PUBLISHABLE_KEY=$key" }
  elseif ($_ -match '^RENDERER_EMAIL=') { "RENDERER_EMAIL=$mail" }
  elseif ($_ -match '^RENDERER_PASSWORD=') { "RENDERER_PASSWORD=$pw" }
  else { $_ }
}
[IO.File]::WriteAllText($envFile, (($lines -join "`r`n") + "`r`n"), (New-Object Text.UTF8Encoding($false)))
Write-Host ''
Write-Host '.env saved in this folder. Keep it private.'
