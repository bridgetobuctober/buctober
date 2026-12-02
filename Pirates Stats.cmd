@echo off
rem Opens the Pirates stats app in its own lightweight Edge app window
rem (separate profile: no tabs, no extensions, no address bar).
start "" "msedge.exe" --app="file:///%~dp0hitting.html" --user-data-dir="%LOCALAPPDATA%\PiratesStatsApp" --window-size=1440,900 --no-first-run
