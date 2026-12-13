[CmdletBinding()]
param(
    # Use the release profile exactly as configured in Cargo.toml. This enables
    # full LTO and single-unit code generation, which takes longer to link.
    [switch]$FullOptimization
)

$ErrorActionPreference = "Stop"
$projectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $projectRoot

$cargoPath = (Get-Command cargo.exe -ErrorAction SilentlyContinue).Source
$cargoBin = Join-Path $env:USERPROFILE ".cargo\bin"
if (-not $cargoPath) {
    $cargoCandidate = Join-Path $cargoBin "cargo.exe"
    if (Test-Path -LiteralPath $cargoCandidate) { $cargoPath = $cargoCandidate }
}

if (-not $cargoPath) {
    $winget = Get-Command winget.exe -ErrorAction SilentlyContinue
    if (-not $winget) { $winget = Get-Command winget -ErrorAction SilentlyContinue }
    if (-not $winget) {
        throw "Rust/Cargo is missing and winget is unavailable. Install Rust using https://rustup.rs, choose the MSVC toolchain, restart PowerShell, and rerun this script."
    }

    Write-Host "Rust is missing. Installing rustup with winget..." -ForegroundColor Yellow
    & $winget.Source install --exact --id Rustlang.Rustup --accept-package-agreements --accept-source-agreements
    if ($LASTEXITCODE -ne 0) {
        throw "Rustup installation failed (winget exit code $LASTEXITCODE). Install Rust from https://rustup.rs, choose the MSVC toolchain, then rerun this script."
    }

    # Refresh PATH so rustup and cargo installed into the user's profile can run now.
    $machinePath = [Environment]::GetEnvironmentVariable("Path", "Machine")
    $userPath = [Environment]::GetEnvironmentVariable("Path", "User")
    $env:Path = "$cargoBin;$machinePath;$userPath;$env:Path"
    $rustupPath = Join-Path $cargoBin "rustup.exe"
    $cargoPath = Join-Path $cargoBin "cargo.exe"

    if (-not (Test-Path -LiteralPath $rustupPath)) {
        throw "Rustup was installed, but $rustupPath was not found. Close PowerShell, open a new window, and rerun this script."
    }

    Write-Host "Setting the Rust toolchain to stable MSVC..."
    & $rustupPath default stable-msvc
    if ($LASTEXITCODE -ne 0) {
        throw "Could not install the stable MSVC Rust toolchain. Run 'rustup default stable-msvc' in a new PowerShell window, then rerun this script."
    }
}

if (-not (Test-Path -LiteralPath $cargoPath)) {
    throw "Rustup was found, but Cargo is not available at $cargoPath. Open a new PowerShell window and rerun this script."
}

# Tauri's Windows target needs the Visual C++ linker and a Windows SDK.
$programFilesX86 = [Environment]::GetFolderPath("ProgramFilesX86")
$vswherePath = Join-Path $programFilesX86 "Microsoft Visual Studio\Installer\vswhere.exe"
$msvcInstallPath = $null
if (Test-Path -LiteralPath $vswherePath) {
    $msvcInstallPath = & $vswherePath -latest -products '*' -requires Microsoft.VisualStudio.Component.VC.Tools.x86.x64 -property installationPath |
        Select-Object -First 1
}
$msvcToolsPath = if ($msvcInstallPath) {
    Join-Path $msvcInstallPath "VC\Tools\MSVC"
}
$windowsSdkPath = Join-Path $programFilesX86 "Windows Kits\10\Include"
$hasWindowsSdk = (Test-Path -LiteralPath $windowsSdkPath) -and
    (@(Get-ChildItem -LiteralPath $windowsSdkPath -Directory -ErrorAction SilentlyContinue).Count -gt 0)
if (-not $msvcToolsPath -or -not (Test-Path -LiteralPath $msvcToolsPath) -or -not $hasWindowsSdk) {
    throw "The Microsoft C++ build tools and Windows SDK are required for a Tauri Windows build. Install Visual Studio Build Tools with the 'Desktop development with C++' workload and a Windows 10/11 SDK, then rerun this script: https://visualstudio.microsoft.com/visual-cpp-build-tools/"
}

if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    $winget = Get-Command winget.exe -ErrorAction SilentlyContinue
    if (-not $winget) { $winget = Get-Command winget -ErrorAction SilentlyContinue }
    if (-not $winget) {
        throw "Node.js is required. Install Node.js LTS from https://nodejs.org/ and rerun this script."
    }

    Write-Host "Node.js is missing. Installing Node.js LTS with winget..." -ForegroundColor Yellow
    & $winget.Source install --exact --id OpenJS.NodeJS.LTS --accept-package-agreements --accept-source-agreements
    if ($LASTEXITCODE -ne 0) {
        throw "Node.js installation failed (winget exit code $LASTEXITCODE). Install Node.js LTS from https://nodejs.org/ and rerun this script."
    }

    # Refresh PATH in this PowerShell process so the new node/npm can be used immediately.
    $machinePath = [Environment]::GetEnvironmentVariable("Path", "Machine")
    $userPath = [Environment]::GetEnvironmentVariable("Path", "User")
    $env:Path = "$machinePath;$userPath"
    $nodeDir = Join-Path $env:ProgramFiles "nodejs"
    if (Test-Path $nodeDir) { $env:Path = "$nodeDir;$env:Path" }
    if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
        throw "Node.js was installed, but this session cannot find it yet. Close PowerShell, open a new one, and rerun this script."
    }
}
$pnpm = Get-Command pnpm.cmd -ErrorAction SilentlyContinue
if (-not $pnpm) { $pnpm = Get-Command pnpm -ErrorAction SilentlyContinue }
$npm = Get-Command npm.cmd -ErrorAction SilentlyContinue
if (-not $npm) { $npm = Get-Command npm -ErrorAction SilentlyContinue }
if (-not $pnpm -and -not $npm) {
    throw "Neither pnpm nor npm is available. Install Node.js (which includes npm), then rerun this script."
}

$hasPnpmLock = Test-Path -LiteralPath (Join-Path $projectRoot "pnpm-lock.yaml")
$hasNpmLock = Test-Path -LiteralPath (Join-Path $projectRoot "package-lock.json")
$packageManager = if ($hasPnpmLock -and $pnpm) {
    $pnpm
} elseif ($hasNpmLock -and $npm) {
    $npm
} elseif ($pnpm) {
    $pnpm
} else {
    $npm
}
$usingPnpm = $pnpm -and ($packageManager.Source -eq $pnpm.Source)
$tauriCommand = Join-Path $projectRoot "node_modules\.bin\tauri.cmd"
$installDependencies = -not (Test-Path $tauriCommand)

# Tauri rejects plugin JS packages whose installed minor versions do not match
# their Rust crates. This can happen when node_modules was installed from a
# different lockfile/package manager. Compare the installation with the npm
# lockfile and restore its pinned versions before building.
if (-not $installDependencies -and $hasNpmLock -and -not $hasPnpmLock) {
    try {
        $lock = Get-Content -LiteralPath (Join-Path $projectRoot "package-lock.json") -Raw | ConvertFrom-Json
        foreach ($plugin in @("fs", "notification", "process", "shell")) {
            $key = "node_modules/@tauri-apps/plugin-$plugin"
            $lockedEntry = $lock.packages.PSObject.Properties[$key]
            $lockedVersion = if ($lockedEntry) { $lockedEntry.Value.version } else { $null }
            $installedPackage = Join-Path $projectRoot "node_modules\@tauri-apps\plugin-$plugin\package.json"
            if (-not $lockedVersion -or -not (Test-Path -LiteralPath $installedPackage)) {
                $installDependencies = $true
                break
            }
            $installedVersion = (Get-Content -LiteralPath $installedPackage -Raw | ConvertFrom-Json).version
            if ($installedVersion -ne $lockedVersion) {
                Write-Host "Installed Tauri plugin $plugin ($installedVersion) differs from package-lock.json ($lockedVersion). Restoring locked dependencies..." -ForegroundColor Yellow
                $installDependencies = $true
                break
            }
        }
    } catch {
        Write-Host "Could not verify installed Tauri plugin versions; reinstalling locked dependencies..." -ForegroundColor Yellow
        $installDependencies = $true
    }
}

if ($installDependencies) {
    Write-Host "Installing project dependencies with $($packageManager.Name)..."
    if ($usingPnpm) {
        if ($hasPnpmLock) { & $packageManager.Source install --frozen-lockfile }
        else { & $packageManager.Source install }
    } elseif ($hasNpmLock) {
        & $packageManager.Source ci
    } else {
        & $packageManager.Source install
    }
    if ($LASTEXITCODE -ne 0) { throw "Dependency installation failed with exit code $LASTEXITCODE." }
}
if (-not (Test-Path $tauriCommand)) {
    throw "Tauri CLI was not installed. Check the dependency installation output and rerun this script."
}

$env:Path = (Split-Path $cargoPath) + ";" + $env:Path
$shimDir = $null
$buildConfigPath = Join-Path $env:TEMP ("fit-launcher-build-" + [guid]::NewGuid() + ".json")
$profileVariableNames = @(
    "CARGO_PROFILE_RELEASE_LTO",
    "CARGO_PROFILE_RELEASE_CODEGEN_UNITS",
    "CARGO_PROFILE_RELEASE_INCREMENTAL"
)
$previousProfileValues = @{}
foreach ($name in $profileVariableNames) {
    $previousProfileValues[$name] = [Environment]::GetEnvironmentVariable($name, "Process")
}

try {
    if ($FullOptimization) {
        $releaseProfile = @{
            CARGO_PROFILE_RELEASE_LTO = "true"
            CARGO_PROFILE_RELEASE_CODEGEN_UNITS = "1"
            CARGO_PROFILE_RELEASE_INCREMENTAL = "false"
        }
        Write-Host "Using full release optimization (slower build, maximum LTO)." -ForegroundColor Yellow
    } else {
        # Thin LTO and parallel code generation retain release optimizations
        # while avoiding the project's much slower full-LTO, single-unit link.
        # Incremental compilation keeps later builds from recompiling everything.
        $releaseProfile = @{
            CARGO_PROFILE_RELEASE_LTO = "thin"
            CARGO_PROFILE_RELEASE_CODEGEN_UNITS = "16"
            CARGO_PROFILE_RELEASE_INCREMENTAL = "true"
        }
        Write-Host "Using faster release settings (thin LTO, 16 codegen units, incremental compile)."
    }
    foreach ($name in $profileVariableNames) {
        [Environment]::SetEnvironmentVariable($name, $releaseProfile[$name], "Process")
    }

    if (-not $npm) {
        # Tauri's configured beforeBuildCommand calls `npm run build`; forward it to the available manager.
        $shimDir = Join-Path $env:TEMP ("fit-launcher-npm-" + [guid]::NewGuid())
        New-Item -ItemType Directory -Path $shimDir | Out-Null
        $npmShim = Join-Path $shimDir "npm.cmd"
        $managerPath = $packageManager.Source
        $shim = "@echo off`r`ncall `"$managerPath`" %*`r`nexit /b %errorlevel%`r`n"
        [System.IO.File]::WriteAllText($npmShim, $shim)
        $env:Path = $shimDir + ";" + $env:Path
    }

    # Installer builds do not need updater bundles, which require a private signing key.
    Set-Content -LiteralPath $buildConfigPath -Value '{"bundle":{"createUpdaterArtifacts":false}}' -Encoding ascii
    & $tauriCommand build --bundles nsis --config $buildConfigPath
    if ($LASTEXITCODE -ne 0) { throw "Tauri build failed with exit code $LASTEXITCODE." }

    $installer = Get-ChildItem (Join-Path $projectRoot "src-tauri\target\release\bundle\nsis") -Filter "*-setup.exe" |
        Sort-Object LastWriteTime -Descending |
        Select-Object -First 1
    if (-not $installer) { throw "Build finished but the NSIS installer was not found." }
    Write-Host "`nInstaller ready: $($installer.FullName)" -ForegroundColor Green
} finally {
    if ($shimDir -and (Test-Path $shimDir)) {
        Remove-Item -LiteralPath $shimDir -Recurse -Force
    }
    if (Test-Path $buildConfigPath) {
        Remove-Item -LiteralPath $buildConfigPath -Force
    }
    foreach ($name in $profileVariableNames) {
        [Environment]::SetEnvironmentVariable($name, $previousProfileValues[$name], "Process")
    }
}
