import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { runDoctor } from '../scripts/doctor.mjs';
import { generateSfxPack } from '../scripts/sfx.mjs';
import { buildBeatGrid, computeWarp } from '../scripts/beat-sync.mjs';
import { initProject } from '../scripts/init-project.mjs';
import { checkDensity } from '../scripts/density.mjs';
import { renderScene } from '../scripts/render.mjs';
import { buildContactSheet } from '../scripts/contact-sheet.mjs';
import { auditVideo } from '../scripts/qa.mjs';

test('doctor reports required runtime dependencies healthy', () => {
  const res = runDoctor({ json: false });
  assert.equal(res.ok, true, 'Expected node, ffmpeg, ffprobe, browser, gsap, and playwright-core to be ready');
});

test('procedural SFX synthesizer produces all 13 valid WAV files', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mr-sfx-test-'));
  try {
    const res = generateSfxPack(dir);
    assert.equal(res.files.length, 13);
    for (const file of ['tap.wav', 'click.wav', 'pop.wav', 'whoosh.wav', 'shimmer.wav', 'warp.wav', 'success.wav']) {
      const full = path.join(dir, file);
      assert.equal(fs.existsSync(full), true, `Missing ${file}`);
      const buf = fs.readFileSync(full);
      assert.equal(buf.subarray(0, 4).toString('ascii'), 'RIFF');
      assert.equal(buf.subarray(8, 12).toString('ascii'), 'WAVE');
      assert.ok(buf.length > 1000);
    }
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('beat-sync computes grid and non-destructive warp within speed clamp', () => {
  const grid = buildBeatGrid({ bpm: 120, duration: 18, offset: 0 });
  assert.equal(grid.beat_sec, 0.5);
  assert.ok(grid.beats.length >= 36);

  const warp = computeWarp(grid.beats, [1.55, 4.66, 8.58, 10.94, 14.22], { half: true, duration: 16.6 });
  assert.deepEqual(warp[0], [0, 0]);
  assert.ok(warp.length >= 4);
  for (let i = 1; i < warp.length; i++) {
    const rate = (warp[i][1] - warp[i - 1][1]) / (warp[i][0] - warp[i - 1][0]);
    assert.ok(rate >= 0.81 && rate <= 1.23, `Unexpected warp rate ${rate}`);
  }
});

test('init, density, short render, contact sheet, and QA pass end-to-end', async () => {
  const workDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mr-e2e-'));
  try {
    initProject(workDir, { preset: 'launch-reel', brand: 'TestReel', accent: '#3b82f6' });
    const cfg = JSON.parse(fs.readFileSync(path.join(workDir, 'config.json'), 'utf8'));
    assert.equal(cfg.brand, 'TestReel');
    assert.equal(fs.existsSync(path.join(workDir, 'run.json')), true);

    const dens = await checkDensity(workDir, { scale: 1, step: 1.5 });
    assert.equal(dens.ok, true);

    const outMp4 = path.join(workDir, 'out', 'smoke.mp4');
    const rep = await renderScene(workDir, outMp4, {
      preset: 'draft',
      from: 0,
      to: 2.0,
      fps: 30,
      scale: 0.5,
      mblur: 1
    });
    assert.equal(fs.existsSync(outMp4), true);
    assert.ok(rep.output_sha256.length === 64);
    assert.notEqual(rep.output_sha256, 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');

    const sheet = buildContactSheet(outMp4, path.join(workDir, 'out', 'sheet_%02d.jpg'), { fps: 2, cols: 2, rows: 2 });
    assert.ok(sheet.sheets.length >= 1);

    const qa = auditVideo(outMp4, { expectFps: 30, expectWidth: 960, expectHeight: 540 });
    assert.equal(qa.passed, true, `QA failures: ${JSON.stringify(qa.failures)}`);
    assert.equal(qa.audio.present, true);
  } finally {
    fs.rmSync(workDir, { recursive: true, force: true });
  }
});

test('default custom preset scaffolds 3D dual-world canvas and passes render + QA', async () => {
  const workDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mr-custom-'));
  try {
    const initRes = initProject(workDir, { brand: 'BreathTest', accent: '#60a5fa' });
    assert.equal(initRes.preset, 'custom');
    const outMp4 = path.join(workDir, 'out', 'custom.mp4');
    await renderScene(workDir, outMp4, { preset: 'draft', from: 0, to: 3.6, fps: 30, scale: 0.5, mblur: 1 });
    const qa = auditVideo(outMp4, { expectFps: 30, expectWidth: 960, expectHeight: 540 });
    assert.equal(qa.passed, true, `Custom preset QA failures: ${JSON.stringify(qa.failures)}`);
  } finally {
    fs.rmSync(workDir, { recursive: true, force: true });
  }
});
