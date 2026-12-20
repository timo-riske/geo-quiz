@echo off
rem Opens PowerShell in the project folder, with the server command in the clipboard (paste it, Enter)
cd /d "%~dp0"
start "" powershell -NoExit -Command "Set-Clipboard 'py tools\static_server.py 8009'; Write-Host 'In der Zwischenablage: py tools\static_server.py 8009'"
