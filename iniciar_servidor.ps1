# Mantiene el servidor de Moncopulli siempre encendido: si se cae, lo vuelve a levantar.
# Lo ejecuta la tarea programada "Moncopulli Servidor" al iniciar sesión en Windows.
$ErrorActionPreference = 'Continue'
$base = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $base
$python = Join-Path $base 'venv\Scripts\python.exe'
New-Item -ItemType Directory -Force (Join-Path $base 'logs') | Out-Null
while ($true) {
    # cmd /c para que PowerShell no marque como error la salida normal del servidor
    cmd.exe /c "`"$python`" servidor.py >> logs\salida.log 2>&1"
    Add-Content (Join-Path $base 'logs\salida.log') "$(Get-Date -Format s) servidor detenido (codigo $LASTEXITCODE); reiniciando en 10 s"
    Start-Sleep -Seconds 10
}
