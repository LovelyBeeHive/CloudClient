// Downloads the Java runtime Mojang ships for each Minecraft version,
// so players never have to install Java themselves.
const fsp = require('fs').promises;
const path = require('path');
const { fetchJson, readJson, writeJson, exists } = require('./util');
const { downloadAll } = require('./download');

const RUNTIME_INDEX =
  'https://launchermeta.mojang.com/v1/products/java-runtime/2ec0cc96c44e5a76b9c8b7c39df7210883d12871/all.json';

/** Platform keys to try, best first (Apple Silicon falls back to Intel builds under Rosetta). */
function platformKeys() {
  const { platform, arch } = process;
  if (platform === 'darwin') return arch === 'arm64' ? ['mac-os-arm64', 'mac-os'] : ['mac-os'];
  if (platform === 'win32') {
    if (arch === 'arm64') return ['windows-arm64', 'windows-x64'];
    return arch === 'ia32' ? ['windows-x86'] : ['windows-x64'];
  }
  return arch === 'ia32' ? ['linux-i386'] : ['linux'];
}

function javaExecutable(runtimeDir) {
  if (process.platform === 'darwin') return path.join(runtimeDir, 'jre.bundle/Contents/Home/bin/java');
  if (process.platform === 'win32') return path.join(runtimeDir, 'bin', 'javaw.exe');
  return path.join(runtimeDir, 'bin', 'java');
}

/** Make sure the runtime `component` (e.g. "java-runtime-delta") is installed; return the java path. */
async function ensureJava(runtimesDir, component = 'jre-legacy', onProgress) {
  const runtimeDir = path.join(runtimesDir, component);
  const marker = path.join(runtimeDir, '.cloudclient.json');
  const exe = javaExecutable(runtimeDir);
  if ((await readJson(marker, null)) && (await exists(exe))) return exe;

  const index = await fetchJson(RUNTIME_INDEX);
  let entry;
  for (const key of platformKeys()) {
    entry = index[key]?.[component]?.[0];
    if (entry) break;
  }
  if (!entry) throw new Error(`Mojang has no Java runtime "${component}" for this computer.`);

  const manifest = await fetchJson(entry.manifest.url);
  const files = Object.entries(manifest.files);
  const tasks = [];
  const links = [];
  for (const [rel, info] of files) {
    const target = path.join(runtimeDir, rel);
    if (info.type === 'directory') await fsp.mkdir(target, { recursive: true });
    else if (info.type === 'link') links.push([target, info.target]);
    else if (info.type === 'file') {
      const raw = info.downloads.raw;
      tasks.push({ url: raw.url, path: target, sha1: raw.sha1, size: raw.size, executable: info.executable });
    }
  }

  await downloadAll(tasks, { onProgress });
  for (const [linkPath, linkTarget] of links) {
    await fsp.mkdir(path.dirname(linkPath), { recursive: true });
    await fsp.symlink(linkTarget, linkPath).catch((e) => {
      if (e.code !== 'EEXIST') throw e;
    });
  }

  await writeJson(marker, { component, version: entry.version.name });
  return exe;
}

module.exports = { ensureJava };
