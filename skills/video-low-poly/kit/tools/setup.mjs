// node <skill>/kit/tools/setup.mjs <projectDir> [--no-fonts] [--persona <nome>]
// --persona mago: the example story/script come from <skill>/personas/<nome>/example/ (a ready-made channel persona).
// Copies the engine (web/), tools and the example story into a new project, installs Playwright if needed,
// checks ffmpeg and a headless Chromium, and fetches the Poppins font (SIL OFL) from github.com/google/fonts.
// three.js r160 is vendored in web/three.module.js. Without network the captions fall back to Segoe UI / Arial Black.
import fs from 'node:fs';
import path from 'node:path';
import https from 'node:https';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const kit = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const dest = path.resolve(process.argv[2] || '.');
const noFonts = process.argv.includes('--no-fonts');
const ip = process.argv.indexOf('--persona'), persona = ip > 0 ? process.argv[ip + 1] : null;
const personaDir = persona ? path.join(path.dirname(kit), 'personas', persona, 'example') : null;
if (personaDir && !fs.existsSync(personaDir)) { console.error(`persona "${persona}" not found in ${path.dirname(personaDir)}`); process.exit(1); }
const sh = (cmd, args, opts = {}) => spawnSync(cmd, args, { encoding: 'utf8', shell: process.platform === 'win32', ...opts });
fs.mkdirSync(dest, { recursive: true });
for (const d of ['web', 'tools']) fs.cpSync(path.join(kit, d), path.join(dest, d), { recursive: true, force: false, errorOnExist: false });
// example story + its timing so the project renders before the first real voiceover
for (const [f, to] of [['example/story.js', 'web/story.js'], ['example/timing.js', 'web/timing.js'], ['example/script.txt', 'work/example-script.txt']]) {
  const fromPersona = personaDir && fs.existsSync(path.join(personaDir, path.basename(f)));
  const src = fromPersona ? path.join(personaDir, path.basename(f)) : path.join(kit, f), dst = path.join(dest, to);
  if (fs.existsSync(src) && !fs.existsSync(dst)) { fs.mkdirSync(path.dirname(dst), { recursive: true }); fs.copyFileSync(src, dst); }
}
fs.copyFileSync(path.join(kit, 'LICENSE-three.txt'), path.join(dest, 'LICENSE-three.txt'));
for (const d of ['frames', 'stills', 'out', 'work']) fs.mkdirSync(path.join(dest, d), { recursive: true });
if (!fs.existsSync(path.join(dest, 'package.json'))) fs.writeFileSync(path.join(dest, 'package.json'), JSON.stringify({ name: path.basename(dest).toLowerCase().replace(/[^a-z0-9-]/g, '-'), private: true, type: 'module' }, null, 1));
console.log('kit copied to', dest + (persona ? ` (persona ${persona})` : ''));

const ff = sh('ffmpeg', ['-version']);
console.log(ff.status === 0 ? 'ffmpeg: ' + ff.stdout.split('\n')[0] : 'MISSING: ffmpeg (install it and put it on PATH)');
const nodeMajor = +process.versions.node.split('.')[0];
console.log(`node ${process.versions.node}${nodeMajor < 20 ? '  (need 20+)' : ''}`);

const get = (url) => new Promise((res, rej) => https.get(url, (r) => { if (r.statusCode >= 300 && r.statusCode < 400 && r.headers.location) return get(r.headers.location).then(res, rej); if (r.statusCode !== 200) return rej(new Error(url + ' ' + r.statusCode)); const b = []; r.on('data', (d) => b.push(d)); r.on('end', () => res(Buffer.concat(b))); }).on('error', rej));
if (!noFonts) {
  const fd = path.join(dest, 'web/fonts'); fs.mkdirSync(fd, { recursive: true });
  for (const f of ['Poppins-SemiBold.ttf', 'Poppins-Bold.ttf', 'Poppins-ExtraBold.ttf', 'Poppins-Black.ttf', 'OFL.txt']) {
    if (fs.existsSync(path.join(fd, f))) continue;
    try { fs.writeFileSync(path.join(fd, f), await get(`https://raw.githubusercontent.com/google/fonts/main/ofl/poppins/${f}`)); console.log('font', f); }
    catch (e) { console.log('font download failed (' + e.message + '): captions will use Segoe UI / Arial Black'); break; }
  }
}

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
