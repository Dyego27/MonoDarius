@echo off
setlocal
cd /d "%~dp0"
set "PYTHONUTF8=1"
set "pyexe="
for %%P in ("%~dp0.venv\Scripts\python.exe" "%LOCALAPPDATA%\Programs\Python\Python312\python.exe" "%USERPROFILE%\.cache\codex-runtimes\codex-primary-runtime\dependencies\python\python.exe") do (
  if not defined pyexe if exist "%%~P" set "pyexe=%%~P"
)
if not defined pyexe (
  py -3 -c "import sys;sys.exit(sys.version_info < (3,11))" >nul 2>&1
  if not errorlevel 1 set "pyexe=py"
)
if not defined pyexe (
  python -c "import sys;sys.exit(sys.version_info < (3,11))" >nul 2>&1
  if not errorlevel 1 set "pyexe=python"
)
if not defined pyexe (
  echo Instalando Python 3.12 somente para o usuario atual...
  winget install --exact --id Python.Python.3.12 --scope user --source winget
  if exist "%LOCALAPPDATA%\Programs\Python\Python312\python.exe" set "pyexe=%LOCALAPPDATA%\Programs\Python\Python312\python.exe"
)
if not defined pyexe (
  echo Falta Python 3.11 ou posterior com pip. Consulte o README.
  if "%~1"=="" pause
  exit /b 1
)
"%pyexe%" scripts\run.py %*
set "rc=%ERRORLEVEL%"
if "%~1"=="" (
  if "%rc%"=="0" (echo Coleta verificada. Revise os trechos antes de criar os guias.) else (echo Coleta incompleta. Consulte data\raw_youtube\progress.log e execute novamente para retomar.)
  pause
)
exit /b %rc%
