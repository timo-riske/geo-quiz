@echo off
rem Opens PowerShell in the project folder, with the server command in the clipboard (paste it, Enter)
cd /d "%~dp0"
start "" powershell -NoExit -Command "$Host.UI.RawUI.WindowTitle = 'geo-quiz admin server 8001'; Set-Clipboard 'py tools\geo_quiz_admin_server.py 8001'; Write-Host 'In der Zwischenablage: py tools\geo_quiz_admin_server.py 8001'"
