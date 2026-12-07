// Singleplayer worlds (the instance's saves/ folder).
const fsp = require('fs').promises;
const path = require('path');
const zlib = require('zlib');

/** Read one named tag from an NBT buffer without a full parser (good enough for level.dat). */
function findTag(buf, type, name, from = 0) {
  const key = Buffer.alloc(3 + name.length);
  key[0] = type;
  key.writeUInt16BE(name.length, 1);
  key.write(name, 3, 'utf8');
  const at = buf.indexOf(key, from);
  if (at < 0) return undefined;
  const p = at + key.length;
  switch (type) {
    case 1: return buf.readInt8(p); // byte
    case 3: return buf.readInt32BE(p); // int
    case 4: return Number(buf.readBigInt64BE(p)); // long
    case 8: return buf.toString('utf8', p + 2, p + 2 + buf.readUInt16BE(p)); // string
    default: return undefined;
  }
}

/** level.dat keeps the game version as Data.Version.Name. */
function versionName(nbt) {
  const key = Buffer.from([10, 0, 7, ...Buffer.from('Version')]);
  const at = nbt.indexOf(key);
  return at < 0 ? null : findTag(nbt, 8, 'Name', at) || null;
}

const GAME_MODES = ['Survival', 'Creative', 'Adventure', 'Spectator'];

async function folderSize(dir) {
  let total = 0;
  for (const entry of await fsp.readdir(dir, { withFileTypes: true }).catch(() => [])) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) total += await folderSize(full);
    else if (entry.isFile()) total += (await fsp.stat(full)).size;
  }
  return total;
}

async function listWorlds(instDir) {
  const savesDir = path.join(instDir, 'saves');
  const out = [];
  for (const entry of await fsp.readdir(savesDir, { withFileTypes: true }).catch(() => [])) {
    if (!entry.isDirectory()) continue;
    const dir = path.join(savesDir, entry.name);
    let nbt;
    try {
      nbt = zlib.gunzipSync(await fsp.readFile(path.join(dir, 'level.dat')));
    } catch {
      continue; // not a world
    }
    const hardcore = findTag(nbt, 1, 'hardcore') === 1;
    const icon = await fsp.readFile(path.join(dir, 'icon.png')).catch(() => null);
    const stat = await fsp.stat(dir);
    out.push({
      folder: entry.name,
      name: findTag(nbt, 8, 'LevelName') || entry.name,
      mode: hardcore ? 'Hardcore' : GAME_MODES[findTag(nbt, 3, 'GameType')] || 'Survival',
      lastPlayed: findTag(nbt, 4, 'LastPlayed') || stat.mtimeMs,
      version: versionName(nbt),
      size: await folderSize(dir),
      icon: icon ? `data:image/png;base64,${icon.toString('base64')}` : null,
    });
  }
  return out.sort((a, b) => b.lastPlayed - a.lastPlayed);
}

module.exports = { listWorlds };
