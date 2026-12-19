@echo off
rem ==========================================================================================
rem  Start_Kong.bat - OPTIONAL Kong gateway in front of Surya Fish Adda (only when the app is on the internet).
rem  Needs Docker Desktop. Kong listens on http://localhost:8000 and passes to the app on 8093.
rem  Start_Kong.bat stop  = stop it.
rem ==========================================================================================
setlocal
cd /d "%~dp0"
if /i "%~1"=="stop" ( docker rm -f suryafishadda-kong >nul 2>&1 & echo Kong stopped. & exit /b 0 )
where docker >nul 2>&1 || ( echo Docker Desktop is not installed - Kong is optional; the app works without it. & exit /b 1 )
docker rm -f suryafishadda-kong >nul 2>&1
docker run -d --name suryafishadda-kong --restart unless-stopped ^
  -e KONG_DATABASE=off -e KONG_DECLARATIVE_CONFIG=/kong/kong.yml ^
  -e KONG_PROXY_ACCESS_LOG=/dev/stdout -e KONG_PROXY_ERROR_LOG=/dev/stderr -e KONG_ADMIN_LISTEN=off ^
  -e KONG_NGINX_WORKER_PROCESSES=1 ^
  -v "%~dp0kong:/kong:ro" -p 8000:8000 kong:3.7
if errorlevel 1 ( echo Kong could not start - see the message above. & exit /b 1 )
if not exist "%~dp0logs" mkdir "%~dp0logs"
rem V2.0: Kong's requests and errors are copied into logs\kong.log - the application reads that file into its process log
start "" /min /belownormal cmd /c docker logs -f --since 0s suryafishadda-kong ^> "%~dp0logs\kong.log" 2^>^&1
echo Kong is running: customers use http://localhost:8000/  (it forwards to the app on 8093).
exit /b 0
