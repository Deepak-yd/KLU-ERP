param(
    [switch]$SingleBackend
)

$ErrorActionPreference = "Stop"
$repoRoot = Split-Path -Parent $PSScriptRoot
$mvn = "$env:USERPROFILE\.maven\apache-maven-3.9.6\bin\mvn.cmd"
if (!(Test-Path $mvn)) {
    $mvn = "mvn"
}

$env:SPRING_DATASOURCE_USERNAME = if ($env:SPRING_DATASOURCE_USERNAME) { $env:SPRING_DATASOURCE_USERNAME } else { "root" }
$env:SPRING_DATASOURCE_PASSWORD = if ($env:SPRING_DATASOURCE_PASSWORD) { $env:SPRING_DATASOURCE_PASSWORD } else { "root" }

if (-not $env:APP_JWT_SECRET) {
    $bytes = New-Object byte[] 32
    $rng = [Security.Cryptography.RandomNumberGenerator]::Create()
    $rng.GetBytes($bytes)
    $env:APP_JWT_SECRET = [Convert]::ToBase64String($bytes)
    $rng.Dispose()
}

$env:EUREKA_ENABLED = "true"

Write-Host "Starting Eureka Service Registry on :8761..."
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$repoRoot\eureka-server'; & '$mvn' spring-boot:run"
Start-Sleep -Seconds 8

if ($SingleBackend) {
    Write-Host "Starting ERP Backend (registered with Eureka) on :5000..."
    Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$repoRoot\Backend'; & '$mvn' spring-boot:run"
    Start-Sleep -Seconds 8
    Write-Host "Starting Spring Cloud API Gateway on :8080 (routing to lb://nexus-backend)..."
    $gwCmd = "Set-Location '$repoRoot\api-gateway'; " +
             "`$env:AUTH_SERVICE_URI='lb://nexus-backend'; " +
             "`$env:ACADEMIC_SERVICE_URI='lb://nexus-backend'; " +
             "`$env:FINANCE_SERVICE_URI='lb://nexus-backend'; " +
             "`$env:CAMPUS_SERVICE_URI='lb://nexus-backend'; " +
             "`$env:WORKFLOW_SERVICE_URI='lb://nexus-backend'; " +
             "& '$mvn' spring-boot:run"
    Start-Process powershell -ArgumentList "-NoExit", "-Command", $gwCmd
} else {
    foreach ($svc in @("auth-rbac", "academic-exam", "finance-hr", "campus-klerp", "workflow-outbox")) {
        Write-Host "Starting $svc-service..."
        Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$repoRoot\Backend'; & '$mvn' spring-boot:run -Dspring-boot.run.profiles=$svc"
    }
    Start-Sleep -Seconds 5
    Write-Host "Starting Spring Cloud API Gateway on :8080..."
    Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$repoRoot\api-gateway'; & '$mvn' spring-boot:run"
}
