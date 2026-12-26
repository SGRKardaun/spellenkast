@echo off
chcp 65001 >nul
setlocal
title Spellenkast online zetten
cd /d "%~dp0"
set "MAP=%CD:\=/%"
set "GIT=git -c safe.directory=%MAP%"
set "REPO=SGRKardaun/spellenkast"

gh auth switch --hostname github.com --user SGRKardaun >nul 2>&1
if not exist node_modules\esbuild call npm install --no-audit --no-fund
echo  Spel bouwen...
node tools\bouw.js
if errorlevel 1 (
  echo  Bouwen mislukt, er is niets geupload.
  goto einde
)

if not exist .git %GIT% init -q -b main
gh repo view %REPO% >nul 2>&1
if errorlevel 1 (
  echo  Plek op GitHub aanmaken...
  gh repo create %REPO% --public --description "Spellenkast voor het gezin"
  if errorlevel 1 (
    echo  Aanmaken mislukt. Ben je ingelogd? Probeer:  gh auth login
    goto einde
  )
)
%GIT% remote get-url origin >nul 2>&1
if errorlevel 1 %GIT% remote add origin https://github.com/%REPO%.git
rem Eerste keer op deze pc: aansluiten op wat er al online staat (je bestanden blijven zoals ze zijn).
%GIT% rev-parse HEAD >nul 2>&1
if errorlevel 1 (
  %GIT% fetch -q origin main >nul 2>&1
  if not errorlevel 1 %GIT% reset -q FETCH_HEAD
)

%GIT% add -A
%GIT% diff --cached --quiet
if errorlevel 1 %GIT% commit -q -m "Update spellenkast"

echo  Uploaden naar GitHub...
%GIT% -c credential.helper= -c "credential.helper=!gh auth git-credential" push -q -u origin main
if errorlevel 1 (
  echo  Uploaden mislukt. Ben je ingelogd? Probeer:  gh auth login
  goto einde
)
gh api repos/%REPO%/pages >nul 2>&1
if errorlevel 1 gh api -X POST repos/%REPO%/pages -f "source[branch]=main" -f "source[path]=/" >nul
echo.
echo  Klaar! Over een minuutje staat hij op:
echo     https://sgrkardaun.github.io/spellenkast/
:einde
echo.
pause
