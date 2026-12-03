@echo off
rem Opens the Pirates stats app in its own lightweight Edge app window
rem (separate profile: no tabs, no extensions, no address bar).
start "" "msedge.exe" --app="file:///%~dp0hitting.html" --user-data-dir="%LOCALAPPDATA%\PiratesStatsApp" --window-size=1440,900 --no-first-run
rem Refreshes the MLB Pipeline prospect list in the background, at most once a day.
start "" /min powershell.exe -NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File "%~dp0update-prospects.ps1" -MaxAgeHours 20
