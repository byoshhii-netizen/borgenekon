@echo off
setlocal enabledelayedexpansion
chcp 65001 >nul
title BORGENEKON
cd /d "%~dp0"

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
echo          Hile konsolu: Shift+2 veya cift tirnak; ESC ile kapat.
echo.

start "" /min cmd /c "timeout /t 2 /nobreak >nul & start """" ""%URL%"""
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
