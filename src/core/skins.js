// Player skins for offline accounts: upload a PNG, or copy any Minecraft player's skin by name.
// Skins live in <data>/skins/<accountId>.png. On Fabric instances the CustomSkinLoader mod
// shows them in-game (it reads CustomSkinLoader/LocalSkin/skins/<name>.png in the game folder).
const fsp = require('fs').promises;
const path = require('path');
const { USER_AGENT } = require('./util');

/** Width and height of a PNG, or null if it isn't one. */
function pngSize(buf) {
  const sig = '89504e470d0a1a0a';
  if (buf.length < 24 || buf.subarray(0, 8).toString('hex') !== sig || buf.toString('ascii', 12, 16) !== 'IHDR') return null;
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
}

/** Throws unless `buf` is a Minecraft skin (64×64, or the old 64×32 format). */
function checkSkin(buf) {
  const size = pngSize(buf);
  if (!size) throw new Error('That file isn’t a PNG image.');
  if (size.width !== 64 || (size.height !== 64 && size.height !== 32)) {
    throw new Error(`Skins must be 64×64 pixels (this one is ${size.width}×${size.height}).`);
  }
}

async function fetchOk(url, what) {
  const res = await fetch(url, { headers: { 'User-Agent': USER_AGENT } });
  if (res.status === 404 || res.status === 204) throw new Error(`No Minecraft player is called “${what}”.`);
  if (!res.ok) throw new Error(`Mojang answered ${res.status}. Try again in a minute.`);
  return res;
}

/** Download the skin a real (paid) Minecraft player is wearing. */
async function skinFromUsername(name) {
  name = String(name || '').trim();
  if (!/^[A-Za-z0-9_]{1,16}$/.test(name)) throw new Error('That isn’t a valid Minecraft name.');
  const res = await fetchOk(`https://api.mojang.com/users/profiles/minecraft/${encodeURIComponent(name)}`, name);
  const { id, name: realName } = await res.json();
  const profile = await (await fetchOk(`https://sessionserver.mojang.com/session/minecraft/profile/${id}`, name)).json();
  const prop = profile.properties?.find((p) => p.name === 'textures');
  const textures = prop ? JSON.parse(Buffer.from(prop.value, 'base64').toString('utf8')).textures : {};
  if (!textures.SKIN?.url) throw new Error(`${realName} uses a default skin.`);
  const png = Buffer.from(await (await fetchOk(textures.SKIN.url.replace(/^http:/, 'https:'), name)).arrayBuffer());
  checkSkin(png);
  return { png, model: textures.SKIN.metadata?.model === 'slim' ? 'slim' : 'classic', from: realName };
}

const skinFile = (dataDir, accountId) => path.join(dataDir, 'skins', `${accountId}.png`);

async function saveSkin(dataDir, accountId, png) {
  checkSkin(png);
  await fsp.mkdir(path.join(dataDir, 'skins'), { recursive: true });
  await fsp.writeFile(skinFile(dataDir, accountId), png);
}

async function readSkinDataUrl(dataDir, accountId) {
  const png = await fsp.readFile(skinFile(dataDir, accountId)).catch(() => null);
  return png ? `data:image/png;base64,${png.toString('base64')}` : null;
}

module.exports = { pngSize, checkSkin, skinFromUsername, skinFile, saveSkin, readSkinDataUrl };
