import fs from 'node:fs';
import path from 'node:path';

const repoRoot = path.resolve(import.meta.dirname, '..');
const readmePath = path.join(repoRoot, 'README.md');
const builderPath = path.join(repoRoot, 'electron-builder.yml');
const workflowPath = path.join(repoRoot, '.github', 'workflows', 'release.yml');
const setupExePath = path.join(repoRoot, 'dist', 'CapiView-Setup.exe');

const readme = fs.readFileSync(readmePath, 'utf8');
const builderYml = fs.readFileSync(builderPath, 'utf8');
const workflowYml = fs.readFileSync(workflowPath, 'utf8');

const expectedDownloadUrl = 'https://github.com/MiloRuback/CapiView/releases/latest/download/CapiView-Setup.exe';
const expectedReleasePageUrl = 'https://github.com/MiloRuback/CapiView/releases/latest';

const checks = [
  {
    name: 'README.md contains direct latest-release download link',
    ok: readme.includes(expectedDownloadUrl)
  },
  {
    name: 'README.md contains latest release page link',
    ok: readme.includes(expectedReleasePageUrl)
  },
  {
    name: 'electron-builder.yml defines deterministic artifactName CapiView-Setup.exe',
    ok: builderYml.includes('artifactName: CapiView-Setup.exe')
  },
  {
    name: '.github/workflows/release.yml uploads dist/CapiView-Setup.exe',
    ok: workflowYml.includes('dist/CapiView-Setup.exe')
  },
  {
    name: 'Local installer dist/CapiView-Setup.exe exists and is non-empty',
    ok: fs.existsSync(setupExePath) && fs.statSync(setupExePath).size > 50 * 1024 * 1024
  }
];

let failed = false;
for (const c of checks) {
  console.log(`${c.ok ? '[PASS]' : '[FAIL]'} ${c.name}`);
  if (!c.ok) failed = true;
}

if (process.argv.includes('--check-remote')) {
  for (const url of [expectedReleasePageUrl, expectedDownloadUrl]) {
    try {
      const res = await fetch(url, { method: 'HEAD', redirect: 'follow' });
      console.log(`[REMOTE] ${url} -> HTTP ${res.status} (${res.url})`);
      if (res.status >= 400) failed = true;
    } catch (err) {
      console.log(`[REMOTE] ${url} -> ERROR: ${err.message}`);
      failed = true;
    }
  }
}

if (failed) {
  process.exit(1);
}
