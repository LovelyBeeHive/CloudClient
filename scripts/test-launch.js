// End-to-end check without the UI:
//   node scripts/test-launch.js [version] [vanilla|fabric] [boost]
// Creates a throwaway instance and account, launches the game, waits until it
// has loaded its resources, closes it, and cleans up. Game files stay cached.
const os = require('os');
const path = require('path');
const { CloudCore } = require('../src/core');

const version = process.argv[2] || 'latest';
const loader = process.argv[3] || 'vanilla';
const boost = process.argv[4] === 'boost';

function dataDir() {
  if (process.platform === 'darwin') return path.join(os.homedir(), 'Library/Application Support/CloudClient');
  if (process.platform === 'win32') return path.join(process.env.APPDATA, 'CloudClient');
  return path.join(process.env.XDG_CONFIG_HOME || path.join(os.homedir(), '.config'), 'CloudClient');
}

(async () => {
  const core = new CloudCore(dataDir());
  const gameVersion = version === 'latest' ? (await core.listVersions()).latest.release : version;
  console.log(`Testing ${loader} ${gameVersion} in ${core.dataDir}`);

  const before = await core.getAccounts();
  const accounts = await core.addOfflineAccount(`Tester${Math.floor(Math.random() * 9000 + 1000)}`);
  const testAccount = accounts.accounts.find((a) => a.id === accounts.selected);
  const instance = await core.createInstance({ name: 'cc-test', version: gameVersion, loader });

  let lastStage = '';
  core.on('progress', ({ stage, done, total }) => {
    const line = total ? `${stage} ${done}/${total}` : stage;
    if (stage !== lastStage || done === total) console.log(line);
    lastStage = stage;
  });

  let result = 'timeout';
  try {
    if (loader === 'fabric') {
      const added = await core.installProject(instance.id, 'modmenu', 'mod');
      console.log('Installed mods:', added.map((m) => `${m.title} ${m.versionNumber}`).join(', '));
      if (boost) {
        const res = await core.boostInstance(instance.id);
        console.log('FPS boost added:', res.added.map((m) => m.title).join(', ') || 'nothing', '| not out yet:', res.unavailable.join(', ') || 'none');
        const again = await core.boostInstance(instance.id);
        console.log('Boost again: added', again.added.length, '| already had', again.alreadyHad);
      }
    }

    result = await new Promise((resolve) => {
      const timer = setTimeout(() => resolve('timeout'), 5 * 60 * 1000);
      core.on('log', ({ line }) => {
        if (/Sound engine started|Created: \d+x\d+/.test(line)) {
          clearTimeout(timer);
          resolve(`game loaded: "${line.trim().slice(0, 120)}"`);
        }
        if (/Exception|ERROR|\[CloudClient\]|Unrecognized VM option|Could not create the Java/.test(line)) console.log('  log>', line.slice(0, 200));
      });
      core.on('state', ({ state, message, code }) => {
        console.log(`state: ${state}${message ? ` (${message})` : ''}${code != null ? ` code ${code}` : ''}`);
        if (state === 'error' || state === 'stopped') {
          clearTimeout(timer);
          resolve(`failed: ${state}`);
        }
      });
      core.launch(instance.id);
    });
  } finally {
    console.log('Result:', result);
    if (core.processes.has(instance.id)) {
      await new Promise((r) => {
        core.processes.get(instance.id).once('exit', r);
        core.kill(instance.id);
      });
    }
    await core.deleteInstance(instance.id);
    await core.removeAccount(testAccount.id);
    if (before.selected) await core.selectAccount(before.selected);
    process.exit(result.startsWith('game loaded') ? 0 : 1);
  }
})();
