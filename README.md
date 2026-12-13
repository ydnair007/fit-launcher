# Fit Launcher

Fit Launcher is a lightweight desktop application for browsing a game catalog, organizing a personal library, and managing downloads. It is built with [Tauri](https://tauri.app/), Rust, and SolidJS.

## Features

- Browse and search the catalog, with genre and download-size filters.
- Save games to a personal library.
- Manage direct and torrent downloads, including pause and resume.
- Configure download, debrid, and application settings.
- Use a compact dark interface designed for desktop.

## Screenshots

The interface has been refreshed across the launcher, from game discovery to download management. These screenshots show the current UI.

### Game hub

Featured picks use a compact, clickable card, followed by new additions and recently updated games.

![Fit Launcher game hub showing the featured pick and new games](docs/screenshots/game-hub.png)

### Discovery

Browse the full catalog with filters, game details, and save-to-library controls.

![Fit Launcher discovery page showing catalog cards and filters](docs/screenshots/discovery.png)

### Library

Organize downloaded games and launch or manage them from one place.

![Fit Launcher library showing a downloaded game](docs/screenshots/library.png)

### Downloads

Review transfer activity, progress, and install actions in the download manager.

![Fit Launcher downloads page showing transfer progress and controls](docs/screenshots/downloads.png)

### Settings

Adjust display preferences, themes, network, installation, and download options.

![Fit Launcher settings page showing display preferences and theme controls](docs/screenshots/settings.png)

## Download

Installers are published on the [GitHub Releases page](https://github.com/ydnair007/fit-launcher/releases). For now, you can also build the Windows installer from source using the steps below.

Signed in-app updates are configured for future releases. The current v4.2.0 installer predates this project's update signing key, so it must be updated manually from the Releases page before in-app updates can be used.

To enable signed builds in GitHub Actions, add these repository secrets under **Settings → Secrets and variables → Actions**:

- `TAURI_SIGNING_PRIVATE_KEY` — the contents of your local `fit-launcher.key` file.
- `TAURI_SIGNING_PRIVATE_KEY_PASSWORD` — the password used when generating that key.

Never commit the private key or password. The release workflow creates a draft release with signed updater artifacts and a `latest.json` manifest; publish that draft to make the update available. The first updater-enabled release is v4.2.1, so v4.2.0 users must install it manually once.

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
