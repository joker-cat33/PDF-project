@echo off
chcp 65001 >nul
setlocal EnableExtensions
title 客户PDF文档管理系统 - 启动器

rem 项目根目录（本脚本所在目录）
set "ROOT=%~dp0"
set "BACKEND_PORT=3001"
set "FRONTEND_PORT=5173"

rem 可选参数：/nobrowser 不自动打开浏览器
set "OPEN_BROWSER=1"
if /i "%~1"=="/nobrowser" set "OPEN_BROWSER=0"

echo ==========================================
echo   客户 PDF 文档管理系统
echo ==========================================
echo.

rem ---- 检查 Node.js ----
where node >nul 2>nul
if errorlevel 1 (
    echo [错误] 未检测到 Node.js，请先安装 Node.js 18 或更高版本。
    echo        下载地址: https://nodejs.org/
    pause
    exit /b 1
)

rem ---- 检查依赖 ----
if not exist "%ROOT%server\node_modules" (
    echo [1/3] 正在安装后端依赖，请稍候...
    pushd "%ROOT%server"
    call npm install
    if errorlevel 1 (
        echo [错误] 后端依赖安装失败。
        popd
        pause
        exit /b 1
    )
    popd
)
if not exist "%ROOT%client\node_modules" (
    echo [1/3] 正在安装前端依赖，请稍候...
    pushd "%ROOT%client"
    call npm install
    if errorlevel 1 (
        echo [错误] 前端依赖安装失败。
        popd
        pause
        exit /b 1
    )
    popd
)

rem ---- 检测端口是否已有服务在监听 ----
set "BACKEND_RUNNING="
set "FRONTEND_RUNNING="
netstat -ano -p tcp | findstr /c:":%BACKEND_PORT% " | findstr /c:"LISTENING" >nul && set "BACKEND_RUNNING=1"
netstat -ano -p tcp | findstr /c:":%FRONTEND_PORT% " | findstr /c:"LISTENING" >nul && set "FRONTEND_RUNNING=1"

rem ---- 启动后端 ----
if not defined BACKEND_RUNNING (
    echo [2/3] 启动后端服务 ^(http://localhost:%BACKEND_PORT%^)...
    start "PDF管理后端" /d "%ROOT%server" cmd /k "node src\app.js"
) else (
    echo [2/3] 后端服务已在运行，跳过启动。
)

rem ---- 启动前端 ----
if not defined FRONTEND_RUNNING (
    echo [3/3] 启动前端服务 ^(http://localhost:%FRONTEND_PORT%^)...
    start "PDF管理前端" /d "%ROOT%client" cmd /k "npm run dev -- --strictPort"
) else (
    echo [3/3] 前端服务已在运行，跳过启动。
)

rem ---- 等待两个服务就绪（最长 30 秒）----
echo.
echo 正在等待服务就绪...
set /a WAIT_COUNT=0
:WAIT_READY
set /a WAIT_COUNT+=1
ping -n 2 127.0.0.1 >nul
set "BACKEND_UP="
set "FRONTEND_UP="
netstat -ano -p tcp | findstr /c:":%BACKEND_PORT% " | findstr /c:"LISTENING" >nul && set "BACKEND_UP=1"
netstat -ano -p tcp | findstr /c:":%FRONTEND_PORT% " | findstr /c:"LISTENING" >nul && set "FRONTEND_UP=1"
if defined BACKEND_UP if defined FRONTEND_UP goto READY
if %WAIT_COUNT% lss 30 goto WAIT_READY

echo.
echo [警告] 服务未在 30 秒内就绪，请查看弹出的命令行窗口中的错误信息。
pause
exit /b 1

:READY
echo.
echo 启动完成！
echo   前端: http://localhost:%FRONTEND_PORT%/
echo   后端: http://localhost:%BACKEND_PORT%/
echo 关闭弹出的两个命令行窗口即可停止服务。
echo.

if "%OPEN_BROWSER%"=="1" start "" "http://localhost:%FRONTEND_PORT%/"

rem 稍等片刻再关闭本窗口，避免一闪而过
ping -n 3 127.0.0.1 >nul
endlocal
exit /b 0
