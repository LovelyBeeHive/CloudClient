<div align="center">

# ☁️ CloudClient

**A clean, fast Minecraft: Java Edition launcher for Windows and macOS.**

Separate instances, one-click mods, resource packs and shaders from Modrinth, your own skin, partner servers, and Java handled for you.

![CloudClient home](docs/screenshots/home.png)

</div>

## Download

| | |
|---|---|
| 🍎 **Mac** (Apple Silicon: M1 and newer) | [CloudClient-mac-arm64.dmg](https://github.com/LovelyBeeHive/CloudClient/releases/latest/download/CloudClient-mac-arm64.dmg) |
| 🍎 **Mac** (Intel) | [CloudClient-mac-x64.dmg](https://github.com/LovelyBeeHive/CloudClient/releases/latest/download/CloudClient-mac-x64.dmg) |
| 🪟 **Windows** 10 and 11 | [CloudClient-Setup.exe](https://github.com/LovelyBeeHive/CloudClient/releases/latest/download/CloudClient-Setup.exe) |

Not sure which Mac you have? Apple menu  › About This Mac: "Chip: Apple M…" means Apple Silicon.

**First time opening it.** CloudClient isn't signed with a paid Apple or Microsoft certificate yet, so your computer asks once:

- **Mac:** open the `.dmg` and drag CloudClient into Applications, then open it. When macOS says it can't check the app, go to **System Settings › Privacy & Security**, scroll down and press **Open Anyway**.
- **Windows:** if SmartScreen says "Windows protected your PC", click **More info**, then **Run anyway**.
- **Windows 11 with Smart App Control:** if it says "Smart App Control blocked an app that may be unsafe", there is no way to run CloudClient yet. Smart App Control blocks every unsigned app. A signed Windows installer is on the way. We don't recommend turning Smart App Control off for this, since on many PCs it can't be turned back on without resetting Windows.

All versions are on the [Releases page](https://github.com/LovelyBeeHive/CloudClient/releases). See the [Code signing policy](#code-signing-policy).

## Features

- **Instances.** Each one is its own Minecraft install with its own version, mods, packs and worlds. Vanilla (any version, including snapshots) and Fabric.
- **Mods, resource packs and shaders** from [Modrinth], installed in one click. Required dependencies come along automatically, and picking a shader also installs Iris.
- **Boost FPS in one click.** Installs Sodium, Lithium, FerriteCore, EntityCulling, ImmediatelyFast and ModernFix (whichever are out for your version). Every game also launches with tuned Java settings that cut down on stutter.
- **Your character in 3D.** Upload a skin, or copy any player's skin by name, and pick Classic or Slim arms. On Fabric instances CloudClient adds CustomSkinLoader so you see your skin in-game too.
- **Servers with live status.** Player counts, ping and version for every server, and **Play** launches the game straight into it. Our partner server, **SoulzySMP**, is always at the top.
- **One page per instance** with Content, Files, Worlds and Logs tabs.
- **Updates in one click.** CloudClient recognises every file, including ones you drop in yourself, and shows when a newer version is out.
- **Turn things on and off** without deleting them, or select several and update, disable or remove them together.
- **Drag and drop** `.jar` and `.zip` files straight onto an instance.
- **Worlds at a glance:** game mode, version, size and when you last played.
- **Java is automatic.** CloudClient downloads the Java version each Minecraft version needs, so you don't have to install it.
- **Live game logs**, play time tracking, and deleted files go to the Trash so mistakes can be undone.

## Screenshots

| Instance | Skin editor |
|---|---|
| ![Instance page](docs/screenshots/content.png) | ![Customize skin](docs/screenshots/skin.png) |
| **Discover** | **Worlds** |
| ![Discover shaders](docs/screenshots/discover.png) | ![Worlds tab](docs/screenshots/worlds.png) |

![Content menu](docs/screenshots/menu.png)

## Accounts

- **Offline accounts:** pick any player name. Works in singleplayer and on servers with `online-mode=false`.
- **Microsoft accounts:** coming soon. CloudClient is waiting for Mojang to approve it for Microsoft sign-in.
- **Skins** on offline accounts are stored on your computer only.

## Run it from source (for developers)

You need [Node.js](https://nodejs.org) 20 or newer.

```bash
git clone https://github.com/LovelyBeeHive/CloudClient.git
cd CloudClient
npm install
npm start
```

Build the installers yourself with `npm run dist:mac` or `npm run dist:win` (they land in `dist/`). Pushing a version tag such as `v0.1.0` makes GitHub build both and publish a release.

End-to-end test without the UI (installs a version, launches the game, closes it and cleans up):

```bash
npm run test:launch -- latest fabric
```

## How it's built

| Folder | What it does |
|---|---|
| `src/core/` | The launcher itself, in plain Node with no Electron. Downloads versions, libraries, assets and Java, builds the game command, and talks to Fabric and Modrinth. |
| `src/main/` | The Electron main process and the preload bridge (`window.cloud`). |
| `src/renderer/` | The UI, in plain HTML, CSS and JS. |

Game data lives in `~/Library/Application Support/CloudClient` on macOS and `%APPDATA%\CloudClient` on Windows.

## Privacy

CloudClient only talks to Mojang (game files), Fabric (mod loader), Modrinth (mods and packs), the servers you list (to show their status), GitHub (the partner server list) and, once enabled, Microsoft (sign-in). It has no analytics and no accounts of its own. Sign-in tokens are encrypted with your system keychain and stay on your computer.

## Code signing policy

Free code signing provided by [SignPath.io](https://about.signpath.io), certificate by [SignPath Foundation](https://signpath.org).

Windows installers are built from this repository's source by [GitHub Actions](.github/workflows/release.yml), and each release is approved by hand before it is signed.

- Committers and reviewers: [LovelyBeeHive](https://github.com/LovelyBeeHive)
- Approvers: [LovelyBeeHive](https://github.com/LovelyBeeHive)

Changes from anyone outside this team (for example pull requests) are reviewed by a team member before they are merged.

Privacy policy: see [Privacy](#privacy). CloudClient only contacts the services listed there, to do what you ask it to (download the game, install mods, sign in, show server status), and it sends no analytics.

## Credits

Mods and packs from [Modrinth]. Mod loader by [FabricMC](https://fabricmc.net).

CloudClient is open source under the [MIT License](LICENSE).

CloudClient is not an official Minecraft product and is not approved by or associated with Mojang or Microsoft.

[Modrinth]: https://modrinth.com
