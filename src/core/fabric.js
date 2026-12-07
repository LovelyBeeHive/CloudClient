// Fabric mod loader: fetch its launcher profile and save it as a version JSON.
const path = require('path');
const { fetchJson, writeJson } = require('./util');

const META = 'https://meta.fabricmc.net/v2';

/** Set of Minecraft versions Fabric supports. */
async function fabricGameVersions() {
  const list = await fetchJson(`${META}/versions/game`);
  return list.map((v) => v.version);
}

/** Install the Fabric profile for `gameVersion`; returns the version id to launch. */
async function installFabric(versionsDir, gameVersion, loaderVersion) {
  if (!loaderVersion) {
    const loaders = await fetchJson(`${META}/versions/loader/${encodeURIComponent(gameVersion)}`);
    if (!loaders.length) throw new Error(`Fabric does not support Minecraft ${gameVersion} yet.`);
    loaderVersion = (loaders.find((l) => l.loader.stable) || loaders[0]).loader.version;
  }
  const profile = await fetchJson(
    `${META}/versions/loader/${encodeURIComponent(gameVersion)}/${encodeURIComponent(loaderVersion)}/profile/json`,
  );
  await writeJson(path.join(versionsDir, profile.id, `${profile.id}.json`), profile);
  return { launchVersionId: profile.id, loaderVersion };
}

module.exports = { fabricGameVersions, installFabric };
