@echo off
rem Cai agent va skill vao .claude (tro ly noi qua cau thiet bi khong ghi thang vao .claude duoc)
cd /d "%~dp0"
xcopy /E /I /Y "claude-config\agents" ".claude\agents" >nul
xcopy /E /I /Y "claude-config\skills" ".claude\skills" >nul
echo Da cai agent va skill vao .claude
pause
