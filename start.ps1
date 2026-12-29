# Sets up anything missing, then starts the API and the website. Press Ctrl+C to stop both.
$ErrorActionPreference = 'Stop'
$backend = Join-Path $PSScriptRoot 'backend'
$frontend = Join-Path $PSScriptRoot 'frontend'
$venv = Join-Path $backend '.venv'
$python = Join-Path $venv 'Scripts\python.exe'
$apiUrl = 'http://127.0.0.1:8000/health'
$startupSeconds = 120

function Assert-LastCommand([string]$step) {
    if ($LASTEXITCODE -ne 0) { throw "$step failed. See the messages above." }
}

function Install-Backend {
    # The marker is written last, so an interrupted install is repeated next time.
    $marker = Join-Path $venv '.installed'
    if (Test-Path $marker) { return }
    Write-Host 'Installing the backend. The first time takes several minutes.'
    if (-not (Test-Path $python)) {
        python -c "import sys; sys.exit(not (3, 11) <= sys.version_info[:2] <= (3, 13))"
        Assert-LastCommand 'Checking for Python 3.11, 3.12 or 3.13'
        python -m venv $venv
        Assert-LastCommand 'Creating the Python environment'
    }
    Push-Location $backend
    try { & $python -m pip install --disable-pip-version-check -e '.[dev]' } finally { Pop-Location }
    Assert-LastCommand 'Installing the backend'
    New-Item -ItemType File -Path $marker | Out-Null
}

function Install-Website {
    # npm writes this file only after a complete install.
    if (Test-Path (Join-Path $frontend 'node_modules\.package-lock.json')) { return }
    Write-Host 'Installing the website.'
    npm.cmd ci --prefix $frontend
    Assert-LastCommand 'Installing the website'
}

function Update-WebsiteBuild {
    $build = Get-Item (Join-Path $frontend '.next\BUILD_ID') -ErrorAction SilentlyContinue
    $sources = 'src', 'public', 'package-lock.json', 'next.config.ts', '.env.local' |
        ForEach-Object { Join-Path $frontend $_ } | Where-Object { Test-Path $_ }
    $newest = Get-ChildItem $sources -Recurse -File |
        Sort-Object LastWriteTime -Descending | Select-Object -First 1
    if ($build -and $build.LastWriteTime -gt $newest.LastWriteTime) { return }
    Write-Host 'Building the website.'
    npm.cmd run build --prefix $frontend
    Assert-LastCommand 'Building the website'
}

function Wait-ForApi($process) {
    Write-Host 'Loading the model.'
    $deadline = (Get-Date).AddSeconds($startupSeconds)
    while ((Get-Date) -lt $deadline) {
        if ($process.HasExited) { throw 'The API stopped. Port 8000 may be in use. See the messages above.' }
        try {
            Invoke-RestMethod $apiUrl -TimeoutSec 2 | Out-Null
            return
        }
        catch { Start-Sleep -Seconds 1 }
    }
    throw "The API did not start within $startupSeconds seconds."
}

Install-Backend
Install-Website
Update-WebsiteBuild

$api = Start-Process $python -ArgumentList '-m', 'uvicorn', 'app.main:app', '--port', '8000' `
    -WorkingDirectory $backend -NoNewWindow -PassThru
try {
    Wait-ForApi $api
    Write-Host 'Open http://localhost:3000 in your browser.'
    npm.cmd run start --prefix $frontend -- --hostname localhost
}
finally {
    if (-not $api.HasExited) { taskkill /PID $api.Id /T /F | Out-Null }
}
