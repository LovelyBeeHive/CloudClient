// Modrinth API: search projects and install mods, resource packs and shaders
// (mods bring their required dependencies along).
const path = require('path');
const { fetchJson } = require('./util');
const { downloadAll } = require('./download');

const API = 'https://api.modrinth.com/v2';

/** projectType: 'mod' | 'resourcepack' | 'shader' */
async function searchProjects({ query = '', projectType = 'mod', gameVersion, loader, offset = 0, limit = 20, categories = [], sort }) {
  const facets = [[`project_type:${projectType}`]];
  if (projectType === 'mod' && loader) facets.push([`categories:${loader}`]);
  if (gameVersion) facets.push([`versions:${gameVersion}`]);
  for (const c of categories) facets.push([`categories:${c}`]);
  const params = new URLSearchParams({
    query,
    facets: JSON.stringify(facets),
    limit: String(limit),
    offset: String(offset),
    index: sort || (query ? 'relevance' : 'downloads'),
  });
  return fetchJson(`${API}/search?${params}`);
}

async function bestVersion(projectId, gameVersion, loaders) {
  const params = new URLSearchParams({ game_versions: JSON.stringify([gameVersion]) });
  if (loaders) params.set('loaders', JSON.stringify(loaders));
  const versions = await fetchJson(`${API}/project/${encodeURIComponent(projectId)}/version?${params}`);
  return versions.find((v) => v.version_type === 'release') || versions[0] || null;
}

/**
 * Install a project into `dir`, plus its required dependencies (into `depDir`).
 * `installed` is a Set of project ids already present; `cache` maps sha1 -> info.
 * Returns the newly installed records.
 */
async function installProject(dir, projectId, opts, added = []) {
  const { gameVersion, loaders, installed, cache, depDir = dir, depLoaders = loaders } = opts;
  const version = await bestVersion(projectId, gameVersion, loaders);
  if (!version) throw new Error(`No compatible version for Minecraft ${gameVersion}.`);
  if (installed.has(version.project_id)) return added;

  const file = version.files.find((f) => f.primary) || version.files[0];
  await downloadAll([{ url: file.url, path: path.join(dir, file.filename), sha1: file.hashes.sha1, size: file.size }]);

  const [project, members] = await Promise.all([
    fetchJson(`${API}/project/${encodeURIComponent(version.project_id)}`),
    fetchJson(`${API}/project/${encodeURIComponent(version.project_id)}/members`).catch(() => []),
  ]);
  const owner = members.find((m) => m.is_owner || m.role === 'Owner') || members[0];
  const record = {
    projectId: project.id,
    versionId: version.id,
    versionNumber: version.version_number,
    title: project.title,
    slug: project.slug,
    iconUrl: project.icon_url,
    author: owner?.user?.username || null,
    authorAvatar: owner?.user?.avatar_url || null,
  };
  cache[file.hashes.sha1] = record;
  installed.add(project.id);
  added.push(record);

  for (const dep of version.dependencies || []) {
    if (dep.dependency_type !== 'required' || !dep.project_id || installed.has(dep.project_id)) continue;
    await installProject(depDir, dep.project_id, { ...opts, dir: depDir, loaders: depLoaders }, added);
  }
  return added;
}

module.exports = { searchProjects, installProject, bestVersion };
