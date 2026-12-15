// node <skill>/kit/tools/setup.mjs <projectDir>
// Copies the engine (web/) and tools (tools/) into a new project, installs Playwright if needed, checks ffmpeg and a
// headless Chromium. three.js r160 is vendored in web/three.module.js, so no other package is needed.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const kit = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const dest = path.resolve(process.argv[2] || '.');
const sh = (cmd, args, opts = {}) => spawnSync(cmd, args, { encoding: 'utf8', shell: process.platform === 'win32', ...opts });
fs.mkdirSync(dest, { recursive: true });
for (const d of ['web', 'tools']) fs.cpSync(path.join(kit, d), path.join(dest, d), { recursive: true, force: false, errorOnExist: false });
for (const f of ['LICENSE-toon.txt', 'LICENSE-three.txt']) fs.copyFileSync(path.join(kit, f), path.join(dest, f));
for (const d of ['frames', 'stills', 'out', 'work']) fs.mkdirSync(path.join(dest, d), { recursive: true });
if (!fs.existsSync(path.join(dest, 'package.json'))) fs.writeFileSync(path.join(dest, 'package.json'), JSON.stringify({ name: path.basename(dest).toLowerCase().replace(/[^a-z0-9-]/g, '-'), private: true, type: 'module' }, null, 1));
console.log('kit copied to', dest);

const ff = sh('ffmpeg', ['-version']);
console.log(ff.status === 0 ? 'ffmpeg: ' + ff.stdout.split('\n')[0] : 'MISSING: ffmpeg (install it and put it on PATH)');
const nodeMajor = +process.versions.node.split('.')[0];
console.log(`node ${process.versions.node}${nodeMajor < 20 ? '  (need 20+)' : ''}`);

// Playwright: one install shared by every video. Node finds node_modules by walking up the folders, so inside a
// channel (…/canais/<canal>/lotes/<data>/<id>-<slug>) it goes to the channels folder (…/canais/node_modules).
const where = () => sh(process.execPath, ['-e', "process.stdout.write(require.resolve('playwright'))"], { cwd: dest, shell: false });
let pw = where();
if (pw.status !== 0) {
  let root = dest;
  for (let d = dest; path.dirname(d) !== d; d = path.dirname(d)) if (fs.existsSync(path.join(d, 'canal.md'))) { root = path.dirname(d); break; }
  if (!fs.existsSync(path.join(root, 'package.json'))) fs.writeFileSync(path.join(root, 'package.json'), JSON.stringify({ name: 'canais', private: true, type: 'module' }, null, 1));
  console.log(`installing playwright (npm) in ${root} ...`);
  const r = sh('npm', ['i', '--no-audit', '--no-fund', 'playwright'], { cwd: root, stdio: 'inherit' });
  if (r.status !== 0) { console.log(`npm failed: install Playwright manually (cd "${root}" && npm i playwright)`); process.exit(1); }
  pw = where();
}
const probe = sh(process.execPath, ['--input-type=module', '-e', "import { chromium } from 'playwright'; const b = await chromium.launch(); await b.close(); console.log('ok');"], { cwd: dest, shell: false });
if (!/ok/.test(probe.stdout)) {
  console.log('installing Playwright headless Chromium ...');
  sh(process.execPath, [path.join(path.dirname(pw.stdout), 'cli.js'), 'install', 'chromium-headless-shell'], { cwd: dest, stdio: 'inherit', shell: false });
}
console.log('setup done. Next: node tools/timing.mjs voice.wav script.txt');
