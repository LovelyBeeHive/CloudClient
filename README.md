<div align="center">

# ☁️ CloudClient

**A clean, fast Minecraft: Java Edition launcher for Windows and macOS.**

Separate instances, one-click mods, resource packs and shaders from Modrinth, your own skin, partner servers, and Java handled for you.

![CloudClient home](docs/screenshots/home.png)

</div>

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

## Run it from source

You need [Node.js](https://nodejs.org) 20 or newer.

```bash
git clone https://github.com/LovelyBeeHive/CloudClient.git
cd CloudClient
npm install
npm start
```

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

## Credits

Mods and packs from [Modrinth]. Mod loader by [FabricMC](https://fabricmc.net).

CloudClient is not an official Minecraft product and is not approved by or associated with Mojang or Microsoft.

[Modrinth]: https://modrinth.com
