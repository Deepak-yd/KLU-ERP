$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $PSScriptRoot
if (!(Get-Command java -ErrorAction SilentlyContinue) -or !(Get-Command node -ErrorAction SilentlyContinue)) {
  throw "Install Java 17+ and Node.js 18+ first."
}
$Backend = Join-Path $Root "Backend"
$Jar = Join-Path $Backend "target/backend-0.0.1-SNAPSHOT.jar"
if (!(Test-Path $Jar)) { throw "Build Backend with mvn package, or use the supplied preview package." }
if (!(Test-Path (Join-Path $Root "Frontend/dist/index.html"))) { throw "Run npm ci and npm run build in Frontend." }
$Secure = Read-Host "Set the local admin password (12+ characters; existing database keeps its original password)" -AsSecureString
$env:KLU_ERP_ADMIN_PASSWORD = [System.Net.NetworkCredential]::new("", $Secure).Password
if ($env:KLU_ERP_ADMIN_PASSWORD.Length -lt 12) { throw "Password must have at least 12 characters." }
$Bytes = New-Object byte[] 48
$Rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
$Rng.GetBytes($Bytes); $Rng.Dispose()
$env:APP_JWT_SECRET = [Convert]::ToBase64String($Bytes)
$Proc = Start-Process java -ArgumentList @("-jar", "`"$Jar`"", "--spring.profiles.active=local-preview,admin-bootstrap") -WorkingDirectory $Backend -PassThru
try {
  Write-Host "Starting ERP API and local database. Login: admin (your chosen password)."
  Start-Sleep -Seconds 15
  Start-Process "http://127.0.0.1:5173"
  node (Join-Path $Root "scripts/serve-preview.mjs")
} finally {
  if (!$Proc.HasExited) { Stop-Process -Id $Proc.Id }
  Remove-Item Env:KLU_ERP_ADMIN_PASSWORD -ErrorAction SilentlyContinue
  Remove-Item Env:APP_JWT_SECRET -ErrorAction SilentlyContinue
}
