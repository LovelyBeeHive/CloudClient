// Parallel downloader with checksum checks, retries and progress.
const fsp = require('fs').promises;
const path = require('path');
const { USER_AGENT, sha1, sha1File } = require('./util');

/** True when the file is already on disk and looks right. */
async function isValid(task) {
  try {
    const stat = await fsp.stat(task.path);
    // Checking size is fast; hashing thousands of assets on every launch is not.
    if (task.size != null) return stat.size === task.size;
    if (task.sha1) return (await sha1File(task.path)) === task.sha1;
    return stat.size > 0;
  } catch {
    return false;
  }
}

async function downloadOne(task, attempt = 1) {
  try {
    const res = await fetch(task.url, { headers: { 'User-Agent': USER_AGENT } });
    if (!res.ok) throw new Error(`HTTP ${res.status} for ${task.url}`);
    const buf = Buffer.from(await res.arrayBuffer());
    if (task.sha1 && sha1(buf) !== task.sha1) throw new Error(`Checksum mismatch for ${task.url}`);
    await fsp.mkdir(path.dirname(task.path), { recursive: true });
    const part = `${task.path}.part`;
    await fsp.writeFile(part, buf);
    await fsp.rename(part, task.path);
    if (task.executable) await fsp.chmod(task.path, 0o755);
  } catch (err) {
    if (attempt < 4) {
      await new Promise((r) => setTimeout(r, 500 * attempt));
      return downloadOne(task, attempt + 1);
    }
    throw err;
  }
}

/**
 * Download every task that is missing or wrong.
 * task = { url, path, sha1?, size?, executable? }
 */
async function downloadAll(tasks, { concurrency = 16, onProgress } = {}) {
  const unique = [...new Map(tasks.filter((t) => t.url).map((t) => [t.path, t])).values()];

  const todo = [];
  for (const task of unique) if (!(await isValid(task))) todo.push(task);

  let done = 0;
  const total = todo.length;
  onProgress?.(done, total);

  let next = 0;
  const errors = [];
  async function worker() {
    while (next < todo.length) {
      const task = todo[next++];
      try {
        await downloadOne(task);
      } catch (err) {
        errors.push(err);
      }
      done++;
      onProgress?.(done, total);
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, todo.length) }, worker));

  if (errors.length) {
    throw new Error(`${errors.length} file(s) failed to download. First error: ${errors[0].message}`);
  }
}

module.exports = { downloadAll };
