// An instance's content: mods, resource packs and shader packs.
// Files are identified by SHA-1 against Modrinth, so mods added by hand get
// names, icons, authors and update checks too.
const fs = require('fs');
const fsp = fs.promises;
const path = require('path');
const AdmZip = require('adm-zip');
const { USER_AGENT, sha1File } = require('./util');
const { downloadAll } = require('./download');

const API = 'https://api.modrinth.com/v2';

const TYPES = {
  mod: { dir: 'mods', ext: '.jar', label: 'Mod', loaders: (inst) => [inst.loader] },
  resourcepack: { dir: 'resourcepacks', ext: '.zip', label: 'Resource pack', loaders: () => ['minecraft'] },
  shader: { dir: 'shaderpacks', ext: '.zip', label: 'Shader', loaders: () => ['iris', 'optifine'] },
};

async function api(method, url, body) {
  const res = await fetch(`${API}${url}`, {
    method,
    headers: { 'User-Agent': USER_AGENT, ...(body ? { 'Content-Type': 'application/json' } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) throw new Error(`Modrinth answered ${res.status}`);
  return res.json();
}

/** Every content file in the instance, with its hash. */
async function scan(instDir) {
  const items = [];
  for (const [type, t] of Object.entries(TYPES)) {
    const dir = path.join(instDir, t.dir);
    let names = [];
    try {
      names = await fsp.readdir(dir);
    } catch {
      continue;
    }
    for (const file of names) {
      const base = file.replace(/\.disabled$/, '');
      if (!base.toLowerCase().endsWith(t.ext)) continue;
      const full = path.join(dir, file);
      const stat = await fsp.stat(full);
      if (!stat.isFile()) continue;
      items.push({ type, file, enabled: !file.endsWith('.disabled'), size: stat.size, sha1: await sha1File(full) });
    }
  }
  return items;
}

/** Fill `cache` (sha1 -> project info) for hashes it doesn't know yet. */
async function identify(items, cache) {
  const unknown = [...new Set(items.map((i) => i.sha1).filter((h) => !cache[h]))];
  if (!unknown.length) return false;

  const versions = await api('POST', '/version_files', { hashes: unknown, algorithm: 'sha1' });
  const projectIds = [...new Set(Object.values(versions).map((v) => v.project_id))];
  const projects = projectIds.length ? await api('GET', `/projects?ids=${encodeURIComponent(JSON.stringify(projectIds))}`) : [];
  const teamIds = [...new Set(projects.map((p) => p.team))];
  const teams = teamIds.length ? await api('GET', `/teams?ids=${encodeURIComponent(JSON.stringify(teamIds))}`) : [];

  const ownerOf = {};
  for (const members of teams) {
    const owner = members.find((m) => m.is_owner || m.role === 'Owner') || members[0];
    if (owner) ownerOf[owner.team_id] = { name: owner.user.username, avatar: owner.user.avatar_url };
  }
  const projectById = Object.fromEntries(projects.map((p) => [p.id, p]));

  for (const hash of unknown) {
    const v = versions[hash];
    const p = v && projectById[v.project_id];
    cache[hash] = p
      ? {
          projectId: p.id,
          versionId: v.id,
          versionNumber: v.version_number,
          title: p.title,
          slug: p.slug,
          iconUrl: p.icon_url,
          author: ownerOf[p.team]?.name || null,
          authorAvatar: ownerOf[p.team]?.avatar || null,
        }
      : { unknown: true };
  }
  return true;
}

/** sha1 -> newest compatible version, for files that have a newer one. */
async function findUpdates(items, cache, inst) {
  const updates = {};
  for (const [type, t] of Object.entries(TYPES)) {
    const hashes = items.filter((i) => i.type === type && cache[i.sha1]?.versionId).map((i) => i.sha1);
    if (!hashes.length) continue;
    const latest = await api('POST', '/version_files/update', {
      hashes,
      algorithm: 'sha1',
      loaders: t.loaders(inst),
      game_versions: [inst.gameVersion],
    });
    for (const [hash, newest] of Object.entries(latest)) {
      let v = newest;
      // Only offer stable releases: if the newest build is a beta, look for the newest release.
      if (v.version_type !== 'release') {
        const params = new URLSearchParams({ loaders: JSON.stringify(t.loaders(inst)), game_versions: JSON.stringify([inst.gameVersion]) });
        const list = await api('GET', `/project/${v.project_id}/version?${params}`).catch(() => []);
        v = list.find((x) => x.version_type === 'release');
        if (!v) continue;
      }
      if (v.id === cache[hash].versionId) continue;
      // Skip "updates" that are older than what is installed.
      const current = await api('GET', `/version/${cache[hash].versionId}`).catch(() => null);
      if (current && new Date(current.date_published) >= new Date(v.date_published)) continue;
      const file = v.files.find((f) => f.primary) || v.files[0];
      updates[hash] = { versionId: v.id, versionNumber: v.version_number, url: file.url, filename: file.filename, sha1: file.hashes.sha1, size: file.size };
    }
  }
  return updates;
}

/** Replace one file with its update, keeping it disabled if it was. */
async function applyUpdate(instDir, item, update, cache) {
  const dir = path.join(instDir, TYPES[item.type].dir);
  const target = path.join(dir, update.filename + (item.enabled ? '' : '.disabled'));
  await downloadAll([{ url: update.url, path: target, sha1: update.sha1, size: update.size }]);
  if (path.join(dir, item.file) !== target) await fsp.rm(path.join(dir, item.file), { force: true });
  cache[update.sha1] = { ...cache[item.sha1], versionId: update.versionId, versionNumber: update.versionNumber };
}

/** Which kind of content a dropped/uploaded file is. */
function detectType(file) {
  const lower = file.toLowerCase();
  if (lower.endsWith('.jar')) return 'mod';
  if (!lower.endsWith('.zip')) return null;
  try {
    const entries = new AdmZip(file).getEntries().map((e) => e.entryName);
    if (entries.some((e) => /^([^/]+\/)?shaders\//.test(e))) return 'shader';
    return 'resourcepack';
  } catch {
    return null;
  }
}

module.exports = { TYPES, scan, identify, findUpdates, applyUpdate, detectType };
