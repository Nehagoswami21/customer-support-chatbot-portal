@echo off
echo Starting Customer Support Chatbot Portal...
echo.

REM Check if .env exists
if not exist .env (
    echo Creating .env file from template...
    copy .env.example .env
    echo.
    echo Please edit .env file with your configuration before running again.
    echo Especially set your OPENAI_API_KEY for chatbot functionality.
    pause
    exit /b 1
)

echo Starting services with Docker Compose...
docker-compose up --build

pause