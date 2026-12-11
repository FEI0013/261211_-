@echo off
setlocal
set "TABLE_LAB_DEMO_ROOT=%~dp0"
powershell.exe -NoProfile -NonInteractive -Command "$ErrorActionPreference='Stop'; $c=Get-Command node -ErrorAction SilentlyContinue; if($c){$n=$c.Source}else{$r=Get-AppxPackage -Name '*CodexPrimaryRuntime*' | Sort-Object Version -Descending | Select-Object -First 1; if(-not $r){throw 'Node.js 22.12+ is required.'}; $n=Join-Path $r.InstallLocation 'dependencies/node/bin/node.exe'}; & $n (Join-Path $env:TABLE_LAB_DEMO_ROOT 'scripts/start-demo.mjs'); exit $LASTEXITCODE"
if errorlevel 1 pause
endlocal
