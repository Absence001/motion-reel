#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { SKILL_ROOT, checkBinary, findChromeExecutable, findSystemFont, parseCliArgs } from './lib/runtime.mjs';

export function runDoctor({ json = false } = {}) {
  const ffmpeg = checkBinary('ffmpeg', ['-version']);
  const ffprobe = checkBinary('ffprobe', ['-version']);
  const chromePath = findChromeExecutable();
  const gsapOk = fs.existsSync(path.join(SKILL_ROOT, 'node_modules', 'gsap', 'dist', 'gsap.min.js'));
  const customEaseOk = fs.existsSync(path.join(SKILL_ROOT, 'node_modules', 'gsap', 'dist', 'CustomEase.min.js'));
  const pwOk = fs.existsSync(path.join(SKILL_ROOT, 'node_modules', 'playwright-core', 'package.json'));
  const fontPath = findSystemFont();

  const checks = [
    { name: 'node', ok: Number(process.versions.node.split('.')[0]) >= 20, detail: `v${process.versions.node}` },
    { name: 'ffmpeg', ok: ffmpeg.ok, detail: ffmpeg.version || 'not found in PATH' },
    { name: 'ffprobe', ok: ffprobe.ok, detail: ffprobe.version || 'not found in PATH' },
    { name: 'browser', ok: Boolean(chromePath), detail: chromePath || 'no system Chrome/Edge found (set CHROMIUM_PATH or install playwright chromium)' },
    { name: 'gsap', ok: gsapOk && customEaseOk, detail: gsapOk && customEaseOk ? 'gsap + CustomEase ready' : 'run npm install in motion-reel root' },
    { name: 'playwright-core', ok: pwOk, detail: pwOk ? 'installed' : 'run npm install in motion-reel root' },
    { name: 'drawtext-font', ok: Boolean(fontPath), detail: fontPath || 'no monospace font found (contact sheets will omit timestamp burn-in)' }
  ];

  const requiredOk = checks.filter((c) => c.name !== 'drawtext-font').every((c) => c.ok);
  const report = { ok: requiredOk, skillRoot: SKILL_ROOT, platform: process.platform, checks };

  if (json) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(`motion-reel doctor (${SKILL_ROOT})`);
    for (const c of checks) {
      const badge = c.ok ? 'OK  ' : 'FAIL';
      console.log(`  [${badge}] ${c.name.padEnd(16)} ${c.detail}`);
    }
    console.log(requiredOk ? '\nEnvironment ready.' : '\nFix failing checks above before rendering.');
  }
  return report;
}

if (import.meta.url === `file://${process.argv[1]?.replace(/\\/g, '/')}` || process.argv[1]?.endsWith('doctor.mjs')) {
  const { opts } = parseCliArgs(process.argv.slice(2), ['json']);
  const res = runDoctor({ json: Boolean(opts.json) });
  if (!res.ok) process.exit(1);
}
