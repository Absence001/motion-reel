#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { SKILL_ROOT, parseCliArgs } from './lib/runtime.mjs';

const VALID_PRESETS = ['launch-reel', 'feature-story', 'app-demo'];

export function initProject(targetDir, { preset = 'launch-reel', brand = null, format = null, accent = null } = {}) {
  if (!VALID_PRESETS.includes(preset)) {
    throw new Error(`Unknown preset "${preset}". Choose one of: ${VALID_PRESETS.join(', ')}`);
  }

  const absTarget = path.resolve(targetDir);
  const templateDir = path.join(SKILL_ROOT, 'templates', preset);
  if (!fs.existsSync(templateDir)) {
    throw new Error(`Template directory missing: ${templateDir}`);
  }

  fs.mkdirSync(absTarget, { recursive: true });
  fs.mkdirSync(path.join(absTarget, 'assets'), { recursive: true });
  fs.mkdirSync(path.join(absTarget, 'out'), { recursive: true });

  for (const file of fs.readdirSync(templateDir)) {
    const src = path.join(templateDir, file);
    const dst = path.join(absTarget, file);
    if (fs.statSync(src).isFile()) {
      fs.copyFileSync(src, dst);
    }
  }

  const cfgPath = path.join(absTarget, 'config.json');
  if (fs.existsSync(cfgPath)) {
    const cfg = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
    if (brand) cfg.brand = brand;
    if (format) cfg.format = format;
    if (accent) cfg.accent = accent;
    fs.writeFileSync(cfgPath, JSON.stringify(cfg, null, 2) + '\n', 'utf8');
  }

  // Showtime-inspired run manifest to track takes, config & verification
  const runManifest = {
    schema_version: 1,
    preset,
    created_at: new Date().toISOString(),
    project_dir: absTarget,
    takes: [],
    status: 'initialized'
  };
  fs.writeFileSync(path.join(absTarget, 'run.json'), JSON.stringify(runManifest, null, 2) + '\n', 'utf8');

  return { targetDir: absTarget, preset };
}

if (import.meta.url === `file://${process.argv[1]?.replace(/\\/g, '/')}` || process.argv[1]?.endsWith('init-project.mjs')) {
  const { opts, pos } = parseCliArgs(process.argv.slice(2));
  const dir = pos[0] || './my-reel';
  const res = initProject(dir, {
    preset: opts.preset || 'launch-reel',
    brand: opts.brand || null,
    format: opts.format || null,
    accent: opts.accent || null
  });
  console.log(`Initialized "${res.preset}" project in ${res.targetDir}`);
  console.log(`Next steps:\n  1. Edit ${path.join(res.targetDir, 'config.json')} (and drop screenshots in assets/)`);
  console.log(`  2. Live preview: node "${path.join(SKILL_ROOT, 'scripts', 'cli.mjs')}" preview "${res.targetDir}"`);
  console.log(`  3. Render draft: node "${path.join(SKILL_ROOT, 'scripts', 'cli.mjs')}" render "${res.targetDir}" --preset draft`);
}
