# Build the Slime City MSIX for internal testing, plus a portable zip. The package is signed with a
# throwaway self-signed certificate created on this machine; it is NOT a store
# or release signature. Usage:
#   pwsh package.ps1 -Web <bundled web folder> -Out <output folder>
param(
  [Parameter(Mandatory = $true)][string]$Web,
  [Parameter(Mandatory = $true)][string]$Out
)
$ErrorActionPreference = 'Stop'
$here = Split-Path -Parent $MyInvocation.MyCommand.Path
$stage = Join-Path $Out 'stage'
New-Item -ItemType Directory -Force -Path $Out | Out-Null
if (Test-Path $stage) { Remove-Item -Recurse -Force $stage }

dotnet publish (Join-Path $here 'SlimeCity.csproj') -c Release -o $stage
if ($LASTEXITCODE -ne 0) { throw 'dotnet publish failed' }
Copy-Item -Recurse -Force $Web (Join-Path $stage 'web')
Copy-Item -Force (Join-Path $here 'Package.appxmanifest') (Join-Path $stage 'AppxManifest.xml')
if (-not (Test-Path (Join-Path $stage 'web\index.html'))) { throw 'web bundle missing' }

$kit = Get-ChildItem 'C:\Program Files (x86)\Windows Kits\10\bin' -Directory |
  Where-Object { Test-Path (Join-Path $_.FullName 'x64\makeappx.exe') } |
  Sort-Object Name | Select-Object -Last 1
$makeappx = Join-Path $kit.FullName 'x64\makeappx.exe'
$signtool = Join-Path $kit.FullName 'x64\signtool.exe'

$msix = Join-Path $Out 'SlimeCity-internal.msix'
& $makeappx pack /o /d $stage /p $msix
if ($LASTEXITCODE -ne 0) { throw 'makeappx failed' }

# Portable build for the public download page: the same files without the
# package manifest, in a "Slime City" folder. Runs from any folder without a
# certificate (Windows SmartScreen still warns until it is code-signed).
Remove-Item -Force (Join-Path $stage 'AppxManifest.xml')
$folder = Join-Path $Out 'Slime City'
if (Test-Path $folder) { Remove-Item -Recurse -Force $folder }
Move-Item $stage $folder
Compress-Archive -Path $folder -DestinationPath (Join-Path $Out 'SlimeCity-windows-x64.zip') -Force
Remove-Item -Recurse -Force $folder

$cert = New-SelfSignedCertificate -Type Custom -Subject 'CN=Kind Robots Internal Test' `
  -KeyUsage DigitalSignature -FriendlyName 'Slime City internal test' `
  -CertStoreLocation 'Cert:\CurrentUser\My' `
  -TextExtension @('2.5.29.37={text}1.3.6.1.5.5.7.3.3', '2.5.29.19={text}')
$throwaway = ConvertTo-SecureString -String ([guid]::NewGuid().ToString()) -Force -AsPlainText
$pfx = Join-Path $env:RUNNER_TEMP 'slime-city-test.pfx'
Export-PfxCertificate -Cert $cert -FilePath $pfx -Password $throwaway | Out-Null
Export-Certificate -Cert $cert -FilePath (Join-Path $Out 'SlimeCity-internal-test.cer') | Out-Null
$plain = [Runtime.InteropServices.Marshal]::PtrToStringAuto(
  [Runtime.InteropServices.Marshal]::SecureStringToBSTR($throwaway))
& $signtool sign /fd SHA256 /f $pfx /p $plain $msix
if ($LASTEXITCODE -ne 0) { throw 'signtool failed' }
Remove-Item -Force $pfx
Get-ChildItem $Out | Format-Table Name, Length
