@echo off
rem Opens PowerShell in the project folder, with the server command in the clipboard (paste it, Enter)
cd /d "%~dp0"
start "" powershell -NoExit -Command "$Host.UI.RawUI.WindowTitle = 'geo-quiz server 8009'; Set-Clipboard 'py tools\geo_quiz_server.py 8009'; Write-Host 'In der Zwischenablage: py tools\geo_quiz_server.py 8009'"
