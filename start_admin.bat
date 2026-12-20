@echo off
rem Opens PowerShell in the project folder, with the server command in the clipboard (paste it, Enter)
cd /d "%~dp0"
start "" powershell -NoExit -Command "Set-Clipboard 'py tools\admin_server.py 8001'; Write-Host 'In der Zwischenablage: py tools\admin_server.py 8001'"
