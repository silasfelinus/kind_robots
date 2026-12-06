# Install the internal MSIX, launch it from its Start menu identity, check the
# window, resize and full screen, then uninstall cleanly. Writes evidence to
# -Out. Usage: pwsh smoke.ps1 -Msix <file> -Cer <file> -Out <folder>
param(
  [Parameter(Mandatory = $true)][string]$Msix,
  [Parameter(Mandatory = $true)][string]$Cer,
  [Parameter(Mandatory = $true)][string]$Out,
  [string]$Portable
)
$ErrorActionPreference = 'Stop'
New-Item -ItemType Directory -Force -Path $Out | Out-Null
Add-Type -AssemblyName System.Windows.Forms, System.Drawing
Add-Type @'
using System;
using System.Runtime.InteropServices;
public static class Win {
  [DllImport("user32.dll")] public static extern bool MoveWindow(IntPtr h, int x, int y, int w, int ht, bool r);
  [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h);
  [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr h, out RECT r);
  public struct RECT { public int Left, Top, Right, Bottom; }
}
'@

function Shot([string]$name) {
  $b = [System.Windows.Forms.Screen]::PrimaryScreen.Bounds
  $bmp = New-Object System.Drawing.Bitmap $b.Width, $b.Height
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.CopyFromScreen($b.Location, [System.Drawing.Point]::Empty, $b.Size)
  $bmp.Save((Join-Path $Out "$name.png"))
  $g.Dispose(); $bmp.Dispose()
}

$log = Join-Path $Out 'smoke.txt'
Import-Certificate -FilePath $Cer -CertStoreLocation 'Cert:\LocalMachine\TrustedPeople' | Out-Null
Add-AppxPackage -Path $Msix
$pkg = Get-AppxPackage -Name 'KindRobots.SlimeCity'
if (-not $pkg) { throw 'package did not install' }
"installed $($pkg.PackageFullName)" | Tee-Object -FilePath $log -Append
$start = Get-StartApps | Where-Object { $_.Name -eq 'Slime City' }
"start menu entry: $($start.AppID)" | Tee-Object -FilePath $log -Append
if (-not $start) { throw 'no Start menu entry' }

Start-Process "shell:AppsFolder\$($pkg.PackageFamilyName)!SlimeCity"
Start-Sleep -Seconds 35
$proc = Get-Process -Name 'SlimeCity' -ErrorAction SilentlyContinue | Select-Object -First 1
if (-not $proc) { throw 'SlimeCity.exe is not running' }
$proc.Refresh()
"running pid $($proc.Id) title '$($proc.MainWindowTitle)'" | Tee-Object -FilePath $log -Append
[Win]::SetForegroundWindow($proc.MainWindowHandle) | Out-Null
Shot 'launch'

[Win]::MoveWindow($proc.MainWindowHandle, 40, 40, 520, 760, $true) | Out-Null
Start-Sleep -Seconds 4
$r = New-Object Win+RECT
[Win]::GetWindowRect($proc.MainWindowHandle, [ref]$r) | Out-Null
"resized to $($r.Right - $r.Left)x$($r.Bottom - $r.Top)" | Tee-Object -FilePath $log -Append
Shot 'narrow'

[System.Windows.Forms.SendKeys]::SendWait('{F11}')
Start-Sleep -Seconds 4
Shot 'fullscreen'
[System.Windows.Forms.SendKeys]::SendWait('{ESC}')
Start-Sleep -Seconds 2

Start-Process 'slimecity://play/slime-city-pvp'
Start-Sleep -Seconds 6
"protocol launch processes: $((Get-Process -Name 'SlimeCity' -ErrorAction SilentlyContinue).Count)" |
  Tee-Object -FilePath $log -Append

Get-Process -Name 'SlimeCity' -ErrorAction SilentlyContinue | Stop-Process -Force
Remove-AppxPackage -Package $pkg.PackageFullName
if (Get-AppxPackage -Name 'KindRobots.SlimeCity') { throw 'package did not uninstall' }
'uninstalled cleanly' | Tee-Object -FilePath $log -Append

if ($Portable) {
  # The public download: unzip anywhere and run, no install or certificate.
  $dir = Join-Path $env:RUNNER_TEMP 'slime-city-portable'
  if (Test-Path $dir) { Remove-Item -Recurse -Force $dir }
  Expand-Archive -Path $Portable -DestinationPath $dir
  $exe = Join-Path $dir 'Slime City\SlimeCity.exe'
  if (-not (Test-Path $exe)) { throw 'portable zip has no Slime City\SlimeCity.exe' }
  Start-Process $exe
  Start-Sleep -Seconds 30
  $proc = Get-Process -Name 'SlimeCity' -ErrorAction SilentlyContinue | Select-Object -First 1
  if (-not $proc) { throw 'portable SlimeCity.exe is not running' }
  $proc.Refresh()
  "portable running title '$($proc.MainWindowTitle)'" | Tee-Object -FilePath $log -Append
  [Win]::SetForegroundWindow($proc.MainWindowHandle) | Out-Null
  Shot 'portable'
  Get-Process -Name 'SlimeCity' -ErrorAction SilentlyContinue | Stop-Process -Force
}
