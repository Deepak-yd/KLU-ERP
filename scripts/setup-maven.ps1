$mavenVersion = "3.9.6"
$downloadUrl = "https://archive.apache.org/dist/maven/maven-$($mavenVersion.Split('.')[0])/$mavenVersion/binaries/apache-maven-$mavenVersion-bin.zip"
$installDir = "$HOME\.maven"
$zipFile = "$installDir\maven.zip"

if (!(Test-Path $installDir)) {
    New-Item -ItemType Directory -Path $installDir | Out-Null
}

Invoke-WebRequest -Uri $downloadUrl -OutFile $zipFile
Expand-Archive -Path $zipFile -DestinationPath $installDir -Force
Remove-Item -Path $zipFile -ErrorAction SilentlyContinue
Write-Host "Apache Maven $mavenVersion installed to $installDir\apache-maven-$mavenVersion"
