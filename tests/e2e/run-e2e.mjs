import { _electron as electron } from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { inspectMediaFile } = require('../../src/main/ffmpeg-service');

const repoRoot = path.resolve(import.meta.dirname, '..', '..');
const docsImgDir = path.join(repoRoot, 'docs', 'images');
fs.mkdirSync(docsImgDir, { recursive: true });

const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'capiview-e2e-'));
const userDataDir = path.join(tmpRoot, 'userData');
const outputDir = path.join(tmpRoot, 'Recordings');
fs.mkdirSync(userDataDir, { recursive: true });
fs.mkdirSync(outputDir, { recursive: true });

console.log('[E2E] Launching Electron CapiView...');
const electronApp = await electron.launch({
  args: [repoRoot],
  env: {
    ...process.env,
    CAPIVIEW_USER_DATA_DIR: userDataDir,
    CAPIVIEW_ALLOW_MULTI_INSTANCE: '1'
  }
});

const consoleErrors = [];
const pageErrors = [];

try {
  const window = await electronApp.firstWindow();
  await window.setViewportSize({ width: 1280, height: 780 });

  window.on('console', (msg) => {
    if (msg.type() === 'error') {
      consoleErrors.push(msg.text());
    }
  });
  window.on('pageerror', (err) => {
    pageErrors.push(err.message);
  });

  await window.waitForSelector('#appRoot[data-ready="true"]', { timeout: 10000 });
  await window.waitForSelector('#previewVideo', { state: 'attached' });
  await window.waitForTimeout(300);

  // 1. Verify default unmirrored orientation and central layout
  const initialMirror = await window.locator('#chkMirrorHorizontal').isChecked();
  assert.equal(initialMirror, false, 'Mirror checkbox must be OFF by default');
  const videoTransform = await window.locator('#previewVideo').evaluate((el) => getComputedStyle(el).transform);
  assert.equal(videoTransform, 'none', 'Preview video must NOT be mirrored');

  // 2. Activate Simulation HDMI Signal & verify live video frames
  await window.click('#btnEmptySimulation');
  await window.waitForFunction(() => {
    const v = document.getElementById('previewVideo');
    return v && v.videoWidth >= 1280 && v.videoHeight >= 720;
  }, { timeout: 8000 });
  await window.waitForTimeout(900);

  const stageRect = await window.locator('#videoStage').boundingBox();
  const sideRect = await window.locator('#sidePanel').boundingBox();
  assert.ok(stageRect.width > 700 && stageRect.height > 500, 'Main viewport must dominate the center');
  assert.ok(sideRect.x > stageRect.x + stageRect.width - 5, 'Side panel must sit beside main stage');

  // Screenshot 1: Main screen with live signal
  await window.screenshot({ path: path.join(docsImgDir, 'capiview-main.png') });
  console.log('[E2E] Captured capiview-main.png');

  // 3. Test Volume slider and Mute toggle
  await window.locator('#volumeSlider').evaluate((el) => {
    el.value = '75';
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  });
  assert.equal(await window.locator('#volumeValue').textContent(), '75%');

  await window.click('#btnMute');
  await window.waitForTimeout(150);
  assert.ok(await window.locator('#btnMute').evaluate((el) => el.classList.contains('is-muted')));
  await window.click('#btnMute'); // unmute back to 75%

  // 4. Open Settings modal, configure 720p, MP4, custom output folder, and inspect Hotkeys tab
  await window.click('#btnOpenSettings');
  await window.waitForSelector('#settingsModal:not(.hidden)');

  // Set custom outputDir cleanly via API bridge to bypass native OS modal dialog
  await window.evaluate(async (dir) => {
    await window.capiview.updateSettings({ recording: { outputDir: dir } });
    document.getElementById('cfgOutputDir').value = dir;
    document.getElementById('summaryOutputDir').textContent = `Pasta: ${dir}`;
  }, outputDir);

  await window.click('.quality-card[data-quality="720p"]');
  await window.selectOption('#cfgExportFormat', 'mp4');
  await window.waitForTimeout(250);

  // Screenshot 2: Settings (Recording & Folder)
  await window.screenshot({ path: path.join(docsImgDir, 'capiview-settings.png') });
  console.log('[E2E] Captured capiview-settings.png');

  // Switch to Hotkeys tab and test interactive key capture
  await window.click('.tab-btn[data-tab="hotkeys"]');
  await window.waitForTimeout(200);
  await window.click('.hotkey-capture-btn[data-hotkey-action="recordStart"]');
  await window.keyboard.press('Control+Shift+R');
  await window.waitForTimeout(200);
  assert.equal(
    await window.locator('.hotkey-capture-btn[data-hotkey-action="recordStart"]').textContent(),
    'Ctrl+Shift+R'
  );

  // Screenshot 3: Hotkeys tab
  await window.screenshot({ path: path.join(docsImgDir, 'capiview-hotkeys.png') });
  console.log('[E2E] Captured capiview-hotkeys.png');

  // Restore F9 for Start so standard shortcut badges stay clean
  await window.click('.hotkey-capture-btn[data-hotkey-action="recordStart"]');
  await window.keyboard.press('F9');
  await window.waitForTimeout(200);
  await window.click('#btnDoneSettings');

  // 5. Enter Maximized / Fullscreen Stage Mode and test ALL controls inside it!
  await window.click('#btnFullscreen');
  await window.waitForSelector('#appRoot.is-stage-fullscreen');
  await window.waitForTimeout(2800);
  assert.equal(
    await window.locator('#appRoot').evaluate((el) => el.classList.contains('hud-hidden')),
    true,
    'Fullscreen HUD should hide after the short inactivity delay'
  );
  await window.mouse.move(640, 700);
  await window.waitForTimeout(100);
  assert.equal(
    await window.locator('#appRoot').evaluate((el) => el.classList.contains('hud-hidden')),
    false,
    'Mouse activity should reveal the fullscreen HUD'
  );

  // Start recording while maximized!
  await window.click('#btnRecStart');
  await window.waitForFunction(() => document.getElementById('btnRecPause').disabled === false);
  await window.waitForTimeout(1300);

  // Recording status belongs to the HUD too: leaving the app window hides it.
  await window.locator('#appRoot').evaluate(() => {
    document.dispatchEvent(new MouseEvent('mouseout', { bubbles: true, relatedTarget: null }));
  });
  await window.waitForTimeout(100);
  assert.equal(await window.locator('#appRoot').evaluate((el) => el.classList.contains('hud-hidden')), true);
  assert.equal(await window.locator('#fullscreenRecPill').evaluate((el) => getComputedStyle(el).opacity), '0');
  await window.mouse.move(640, 700);
  await window.waitForTimeout(100);

  // Screenshot 4: Maximized / Fullscreen HUD while actively recording
  await window.mouse.move(640, 700);
  await window.waitForTimeout(250);
  await window.screenshot({ path: path.join(docsImgDir, 'capiview-fullscreen-hud.png') });
  console.log('[E2E] Captured capiview-fullscreen-hud.png');

  // Pause -> Resume -> Snapshot -> Stop while STILL maximized!
  await window.mouse.move(642, 700);
  await window.click('#btnRecPause');
  await window.waitForTimeout(500);
  assert.equal(await window.locator('#pauseBtnLabel').textContent(), 'Retomar');

  await window.mouse.move(644, 700);
  await window.click('#btnRecPause'); // Resume
  await window.waitForTimeout(900);

  await window.mouse.move(646, 700);
  await window.click('#btnSnapshot');
  await window.waitForTimeout(400);

  await window.click('#btnRecStop');
  await window.waitForFunction(() => {
    const startBtn = document.getElementById('btnRecStart');
    return startBtn && startBtn.disabled === false;
  }, { timeout: 30000 });

  // Exit fullscreen back to normal
  await window.click('#btnHudExitFullscreen');
  await window.waitForTimeout(300);
  assert.equal(await window.locator('#appRoot').evaluate((el) => el.classList.contains('is-stage-fullscreen')), false);

  // 6. Verify exported MP4 (720p) and PNG snapshot on disk via FFmpeg inspection
  const files = fs.readdirSync(outputDir);
  const mp4File = files.find((f) => f.endsWith('.mp4'));
  const pngFile = files.find((f) => f.endsWith('.png'));
  assert.ok(mp4File, `Expected an .mp4 file in ${outputDir}, found: ${files.join(', ')}`);
  assert.ok(pngFile, `Expected a .png snapshot in ${outputDir}, found: ${files.join(', ')}`);

  const mp4Path = path.join(outputDir, mp4File);
  const mp4Stat = fs.statSync(mp4Path);
  assert.ok(mp4Stat.size > 10000, `MP4 file too small (${mp4Stat.size} bytes)`);

  const mediaInfo = await inspectMediaFile(mp4Path);
  assert.match(mediaInfo, /h264/i, 'Exported MP4 must contain H.264 video stream');
  assert.match(mediaInfo, /1280x720/, 'Exported 720p MP4 must have exact 1280x720 resolution');
  assert.match(mediaInfo, /aac/i, 'Exported MP4 must contain AAC audio stream');
  console.log('[E2E] Verified exported 720p MP4 via FFmpeg:', mp4File, `(${mp4Stat.size} bytes)`);

  // 7. Quick check of 360p export profile end-to-end via Settings UI
  await window.click('#btnOpenSettings');
  await window.waitForSelector('#settingsModal:not(.hidden)');
  await window.click('.quality-card[data-quality="360p"]');
  await window.click('#btnDoneSettings');
  await window.waitForTimeout(200);

  await window.click('#btnRecStart');
  await window.waitForFunction(() => document.getElementById('btnRecPause').disabled === false);
  await window.waitForTimeout(1600);
  await window.click('#btnRecStop');
  await window.waitForFunction(() => document.getElementById('btnRecStart').disabled === false, { timeout: 30000 });

  const mp4Files = fs.readdirSync(outputDir).filter((f) => f.endsWith('.mp4')).sort();
  assert.equal(mp4Files.length, 2, 'Expected second 360p MP4 file');
  const secondMp4 = mp4Files.find((f) => f !== mp4File);
  const info360 = await inspectMediaFile(path.join(outputDir, secondMp4));
  assert.match(info360, /640x360/, 'Exported 360p MP4 must have exact 640x360 resolution');
  console.log('[E2E] Verified exported 360p MP4 via FFmpeg:', secondMp4);

  // Check persistence JSON file on disk
  const settingsJsonPath = path.join(userDataDir, 'capiview-settings.json');
  assert.ok(fs.existsSync(settingsJsonPath), 'Settings JSON file must be persisted on disk');

  assert.deepEqual(consoleErrors, [], `Unexpected console errors: ${consoleErrors.join('; ')}`);
  assert.deepEqual(pageErrors, [], `Unexpected page errors: ${pageErrors.join('; ')}`);

  console.log('[E2E] ALL ELECTRON E2E ASSERTIONS PASSED!');
} finally {
  await electronApp.close();
  fs.rmSync(tmpRoot, { recursive: true, force: true });
}
