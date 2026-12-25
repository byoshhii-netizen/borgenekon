@echo off
setlocal enabledelayedexpansion
chcp 65001 >nul
title BORGENEKON
cd /d "%~dp0"
if "%~1"==":ac" goto :tarayiciac

echo.
echo   ==========================================
echo      B O R G E N E K O N          [ BETA ]
echo   ==========================================
echo.

rem ------------------------------------------------------------
rem  1) Bos port bul (8731'den baslayarak)
rem ------------------------------------------------------------
set PORT=
for /L %%p in (8731,1,8760) do (
    if not defined PORT (
        netstat -ano -p tcp | findstr /r /c:":%%p .*LISTENING" >nul 2>nul
        if errorlevel 1 set PORT=%%p
    )
)
if not defined PORT set PORT=8731
set URL=http://127.0.0.1:%PORT%/index.html

rem ------------------------------------------------------------
rem  Varsayilan tarayici Chrome, Edge ya da Brave ise oyun kendi
rem  penceresinde acilir: adres cubugu yok, Ctrl+W gibi tarayici
rem  kisayollari da oyuna karismaz. Kayitlar ayni yerde durur.
rem  Taninmayan tarayicida eskisi gibi normal sekme acilir.
rem ------------------------------------------------------------
set "TARAYICI="
set "SECILI="
for /f "tokens=2,*" %%a in ('reg query "HKCU\Software\Microsoft\Windows\Shell\Associations\UrlAssociations\http\UserChoice" /v ProgId 2^>nul ^| findstr /i "ProgId"') do set "SECILI=%%b"
if defined SECILI (
    if /i not "!SECILI:Chrome=!"=="!SECILI!" call :yolbul chrome.exe "Google\Chrome\Application"
    if /i not "!SECILI:MSEdge=!"=="!SECILI!" call :yolbul msedge.exe "Microsoft\Edge\Application"
    if /i not "!SECILI:Brave=!"=="!SECILI!" call :yolbul brave.exe "BraveSoftware\Brave-Browser\Application"
)

rem ------------------------------------------------------------
rem  2) Guncel dosyalari onbelleksiz sunan motoru tercih et
rem ------------------------------------------------------------
set MOTOR=
set KOMUT=

if not defined MOTOR (
    node --version >nul 2>nul
    if not errorlevel 1 (
        set MOTOR=Node.js - onbelleksiz
        set KOMUT=node sunucu.js %PORT%
    )
)

if not defined MOTOR (
    python --version >nul 2>nul
    if not errorlevel 1 (
        set MOTOR=Python
        set KOMUT=python -m http.server %PORT% --bind 127.0.0.1
    )
)

if not defined MOTOR (
    py --version >nul 2>nul
    if not errorlevel 1 (
        set MOTOR=Python ^(py^)
        set KOMUT=py -m http.server %PORT% --bind 127.0.0.1
    )
)

if not defined MOTOR goto :motoryok

rem ------------------------------------------------------------
rem  3) Tarayiciyi sunucu ayaga kalktiktan SONRA ac
rem ------------------------------------------------------------
echo   Sunucu    : !MOTOR!
echo   Adres     : %URL%
echo.
echo   Tarayici birkac saniye icinde acilacak.
echo   Oyunu kapatmak icin bu pencereyi kapat veya Ctrl+C.
echo.
echo   Ipucu: F11 tam ekran. Oyun icinde ESC ile duraklatirsin,
echo          tam ekrandan cikmaz.
echo          Yukleme bitince ana menu otomatik acilir.
echo          Ses ilk fare/klavye etkilesiminde etkinlesir.
echo.

start "" /min cmd /c call "%~f0" :ac
!KOMUT!
goto :bitti

rem ------------------------------------------------------------
:motoryok
echo   [HATA] Calisan bir Python veya Node.js bulunamadi.
echo.
echo   Oyun yerel bir sunucu ister: tarayicilar guvenlik
echo   nedeniyle dosyadan dogrudan modul yuklemesine izin vermez.
echo.
echo   Cozum 1: https://www.python.org/downloads/
echo            Kurulumda "Add python.exe to PATH" isaretli olsun,
echo            sonra bu dosyayi tekrar cift tikla.
echo.
echo   Cozum 2: https://nodejs.org  (LTS surumu yeter)
echo.
echo   Cozum 3: VS Code'da klasoru ac, "Live Server" eklentisiyle
echo            index.html'i baslat.
echo.
echo   Not: Microsoft Store'un bos "python" kisayolu ise yaramaz;
echo        gercek kurulumu yap.
echo.
pause
goto :eof

:bitti
echo.
echo   Sunucu kapatildi.
pause
goto :eof

rem ------------------------------------------------------------
rem  Ayri, kucuk pencerede calisir: sunucuyu bekler, tarayiciyi acar
rem ------------------------------------------------------------
:tarayiciac
timeout /t 2 /nobreak >nul
if not defined TARAYICI goto :sekmeac
start "" "%TARAYICI%" --app=%URL% --start-maximized
exit
:sekmeac
start "" "%URL%"
exit

rem ------------------------------------------------------------
rem  %1 = exe adi, %2 = Program Files altindaki olagan klasoru
rem ------------------------------------------------------------
:yolbul
if defined TARAYICI goto :eof
if exist "%ProgramFiles%\%~2\%~1" set "TARAYICI=%ProgramFiles%\%~2\%~1"
if defined TARAYICI goto :eof
if exist "%ProgramFiles(x86)%\%~2\%~1" set "TARAYICI=%ProgramFiles(x86)%\%~2\%~1"
if defined TARAYICI goto :eof
if exist "%LocalAppData%\%~2\%~1" set "TARAYICI=%LocalAppData%\%~2\%~1"
goto :eof
