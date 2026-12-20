
@echo off
chcp 65001 >nul
title MeTab 本地预览管理器

cd /d "%~dp0"

echo ==========================================
echo          MeTab 本地预览管理器
echo ==========================================
echo.

where python >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Python 未安装或未配置环境变量。
    pause
    exit /b
)

python manage.py

echo.
echo ==========================================
echo          管理程序已退出
echo ==========================================
pause
