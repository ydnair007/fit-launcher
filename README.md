# Fit Launcher

Fit Launcher is a lightweight desktop application for browsing a game catalog, organizing a personal library, and managing downloads. It is built with [Tauri](https://tauri.app/), Rust, and SolidJS.

## Features

- Browse and search the catalog, with genre and download-size filters.
- Save games to a personal library.
- Manage direct and torrent downloads, including pause and resume.
- Configure download, debrid, and application settings.
- Use a compact dark interface designed for desktop.

## Download

Installers are published on the [GitHub Releases page](https://github.com/ydnair007/fit-launcher/releases). For now, you can also build the Windows installer from source using the steps below.

Automatic in-app updates are currently disabled while this project establishes its own signed update key. Download new versions from the Releases page and install them manually.

## Build on Windows

Install the following prerequisites:

- [Node.js LTS](https://nodejs.org/)
- [Rust with the MSVC toolchain](https://rustup.rs/)
- [Visual Studio Build Tools](https://visualstudio.microsoft.com/visual-cpp-build-tools/) with **Desktop development with C++** and a Windows 10 or 11 SDK

Then open PowerShell in the repository folder and run:

```powershell
Set-ExecutionPolicy -Scope Process Bypass
.\build-windows.ps1
```

The script installs JavaScript dependencies and builds the Windows installer. Output is placed under `src-tauri/target/release/bundle/`.

To use the faster default Rust release profile, run the script as shown. Pass `-FullOptimization` for the full Cargo release optimization profile; builds can take longer.

## Development

Install Node.js, Rust, and the Windows C++ build tools above. From the repository root:

```powershell
npm ci
npm run tauri dev
```

Create a production web build with:

```powershell
npm run build
```

## Project layout

- `src/` — SolidJS user interface and frontend services.
- `src-tauri/` — Tauri application, Rust backend, and local crates.
- `build-windows.ps1` — Windows installer build script.
- `doc/` — project documentation.

## Attribution

Fit Launcher is derived from the original Fit Launcher project by [CarrotRub](https://github.com/CarrotRub/Fit-Launcher). Credit and thanks to CarrotRub for creating the project this work builds on.

## License

This repository includes the GNU General Public License v3.0. See [LICENSE](LICENSE).
