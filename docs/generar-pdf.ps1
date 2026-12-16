# Genera descargas/cartilla-iag-docentes.pdf a partir de index.html con Chrome sin interfaz.
# Uso (desde la carpeta del proyecto):  powershell -ExecutionPolicy Bypass -File docs\generar-pdf.ps1
# Vuelva a ejecutarlo cada vez que cambie el contenido de la cartilla.
$ErrorActionPreference = 'Stop'
$raiz = Split-Path -Parent $PSScriptRoot
$chrome = @(
  "$env:ProgramFiles\Google\Chrome\Application\chrome.exe",
  "${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe",
  "$env:LOCALAPPDATA\Google\Chrome\Application\chrome.exe",
  "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe"
) | Where-Object { Test-Path $_ } | Select-Object -First 1
if (-not $chrome) { throw 'No se encontró Chrome ni Edge.' }

$salida = Join-Path $raiz 'descargas'
New-Item -ItemType Directory -Force $salida | Out-Null
$pdf = Join-Path $salida 'cartilla-iag-docentes.pdf'
$perfil = Join-Path $env:TEMP 'cartilla-iag-pdf-perfil'
$url = ([System.Uri](Join-Path $raiz 'index.html')).AbsoluteUri

if (Test-Path $pdf) { Remove-Item $pdf }
# Chrome escribe avisos en stderr: no deben detener el script
$ErrorActionPreference = 'Continue'
& $chrome --headless=new --disable-gpu --no-pdf-header-footer --allow-file-access-from-files `
  "--user-data-dir=$perfil" --virtual-time-budget=8000 "--print-to-pdf=$pdf" $url 2>$null | Out-Null
$ErrorActionPreference = 'Stop'
Start-Sleep -Milliseconds 500
if (-not (Test-Path $pdf)) { throw 'No se generó el PDF.' }
Write-Output ("PDF generado: {0} ({1:N0} KB)" -f $pdf, ((Get-Item $pdf).Length / 1KB))
