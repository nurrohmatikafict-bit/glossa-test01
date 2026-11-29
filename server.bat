@echo off
title Glossa Server Manager (Experiment)
cd /d "%~dp0"

if "%1"=="start" goto cli_start_local
if "%1"=="local" goto cli_start_local
if "%1"=="online" goto cli_start_online
if "%1"=="tunnel" goto cli_start_online
if "%1"=="stop" goto cli_stop
if "%1"=="restart" goto cli_restart
if "%1"=="status" goto cli_status

:menu
cls
echo ========================================================
echo        GLOSSA SERVER MANAGER (EXPERIMENT - PORT 8001)   
echo ========================================================
echo.
echo   [1] Start Server Lokal  (http://localhost:8001)
echo   [2] Start Server Online (Cloudflare Tunnel: glossa.web.id)
echo   [3] Stop Server         (Matikan Nginx, PHP, MariaDB, Tunnel)
echo   [4] Restart Server      (Reload Nginx, PHP, MariaDB)
echo   [5] Cek Status Server
echo   [0] Keluar
echo.
echo ========================================================
set "choice="
set /p choice="Pilih menu (0-5): "

if "%choice%"=="1" goto do_start_local
if "%choice%"=="2" goto do_start_online
if "%choice%"=="3" goto do_stop
if "%choice%"=="4" goto do_restart
if "%choice%"=="5" goto do_status
if "%choice%"=="0" exit /b 0
goto menu

:do_start_local
call :core_start_local
echo.
pause
goto menu

:cli_start_local
call :core_start_local
exit /b 0

:core_start_local
echo.
echo [1/3] Menyalakan MariaDB, PHP 8.4-FPM, dan Nginx di WSL Debian...
wsl -u root -d Debian bash -c "systemctl start mariadb php8.4-fpm nginx"
echo [2/3] Memastikan sesi WSL aktif di background...
start /b "" wsl -u root -d Debian bash -c "sleep infinity"
ping 127.0.0.1 -n 2 >nul
echo [3/3] Membuka browser: http://localhost:8001 ...
start http://localhost:8001
echo.
echo ========================================================
echo  [SUKSES] Server Lokal Glossa Sedang Berjalan!
echo  URL: http://localhost:8001
echo ========================================================
goto :eof

:do_start_online
call :core_start_online
goto menu

:cli_start_online
call :core_start_online
exit /b 0

:core_start_online
echo.
echo [1/3] Menyalakan MariaDB, PHP 8.4-FPM, dan Nginx di WSL Debian...
wsl -u root -d Debian bash -c "systemctl start mariadb php8.4-fpm nginx"
echo [2/3] Memastikan sesi WSL aktif di background...
start /b "" wsl -u root -d Debian bash -c "sleep infinity"
ping 127.0.0.1 -n 2 >nul
echo [3/3] Menghubungkan Cloudflare Tunnel ke https://glossa.web.id ...
echo (Jendela terminal ini akan tetap aktif untuk melayani traffic publik)
echo Tekan Ctrl+C untuk menghentikan tunnel.
where cloudflared >nul 2>&1 || if exist "C:\Program Files (x86)\cloudflared\cloudflared.exe" set "PATH=%PATH%;C:\Program Files (x86)\cloudflared"
cloudflared tunnel run --url http://localhost:8001 glossa
goto :eof

:do_stop
call :core_stop
echo.
pause
goto menu

:cli_stop
call :core_stop
exit /b 0

:core_stop
echo.
echo Menghentikan Cloudflare Tunnel...
taskkill /f /im cloudflared.exe >nul 2>&1
echo Menghentikan Nginx, PHP 8.4-FPM, dan MariaDB di WSL Debian...
wsl -u root -d Debian bash -c "systemctl stop nginx php8.4-fpm mariadb"
echo.
echo ========================================================
echo  [SUKSES] Seluruh layanan Glossa telah dihentikan.
echo ========================================================
goto :eof

:do_restart
call :core_restart
echo.
pause
goto menu

:cli_restart
call :core_restart
exit /b 0

:core_restart
echo.
echo Merestart layanan Nginx, PHP 8.4-FPM, dan MariaDB...
wsl -u root -d Debian bash -c "systemctl restart mariadb php8.4-fpm nginx"
echo.
echo ========================================================
echo  [SUKSES] Layanan berhasil direstart.
echo ========================================================
goto :eof

:do_status
call :core_status
echo.
pause
goto menu

:cli_status
call :core_status
exit /b 0

:core_status
echo.
echo ========================================================
echo                STATUS LAYANAN GLOSSA                   
echo ========================================================
wsl -u root -d Debian bash -c "echo -n 'Nginx     : '; systemctl is-active nginx; echo -n 'PHP 8.4   : '; systemctl is-active php8.4-fpm; echo -n 'MariaDB   : '; systemctl is-active mariadb"
echo ========================================================
goto :eof
