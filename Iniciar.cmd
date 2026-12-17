@echo off
setlocal
cd /d "%~dp0"
if not defined PORT set "PORT=8097"
set "HOST=127.0.0.1"
set "APP=MonoDarius.jar"
if exist "backend\build\libs\MonoDarius.jar" set "APP=backend\build\libs\MonoDarius.jar"
if not exist "%APP%" (
  echo Falta o MonoDarius.jar. Extraia o pacote inteiro ou siga o README para compilar.
  pause
  exit /b 1
)
java -version >nul 2>&1
if errorlevel 1 (
  echo Instale o Java 21 e confira se java esta no PATH.
  pause
  exit /b 1
)
echo Mono Darius - Aguarde a inicializacao e abra http://127.0.0.1:%PORT%/
echo Mantenha esta janela aberta enquanto estiver jogando. Ctrl+C encerra o servidor.
java -jar "%APP%"
if errorlevel 1 (
  echo Verifique o Java 21 e se a porta %PORT% ja esta em uso. Consulte o README.
  pause
  exit /b 1
)
