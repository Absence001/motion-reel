#!/usr/bin/env node
/**
 * Unified CLI for motion-reel:
 *   doctor | init | preview | sfx | density | render | sheet | qa | beats | warp
 */
import fs from 'node:fs';
import path from 'node:path';
import { SKILL_ROOT, parseCliArgs, resolveSceneTarget, startStaticServer } from './lib/runtime.mjs';
import { runDoctor } from './doctor.mjs';
import { initProject } from './init-project.mjs';
import { generateSfxPack } from './sfx.mjs';
import { checkDensity } from './density.mjs';
import { renderScene } from './render.mjs';
import { buildContactSheet } from './contact-sheet.mjs';
import { auditVideo } from './qa.mjs';
import { buildBeatGrid, computeWarp } from './beat-sync.mjs';

const HELP = `motion-reel — AI-native 60fps product launch reel & motion studio

Commands:
  doctor [--json]
      Check Node, FFmpeg, FFprobe, Chrome/Edge, GSAP & Playwright.

  init <dir> [--preset custom|launch-reel|feature-story|app-demo] [--brand Name] [--format 16x9|1x1|9x16|4x5] [--accent #3B82F6]
      Scaffold a ready-to-render video project (default: custom blank-canvas for original product-native direction).

  preview <dir-or-html>
      Serve the project locally with an interactive timeline scrubber (Space = play/pause, Left/Right = ±1 frame).

  render <dir-or-html> [out.mp4] [--preset draft|preview|1080p60|4k|4k60] [--workers 2] [--music track.wav] [--silent]
      Frame-accurate headless Chromium render with true shutter motion blur & procedural UI SFX.

  density <dir-or-html> [--scale 2]
      Audit raster asset sharpness across the entire timeline before rendering.

  sheet <video.mp4> [out/sheet_%02d.jpg] [--fps 4]
      Generate timestamped visual inspection contact sheets & count hard scene cuts.

  qa <video.mp4> [--fps 60] [--report qa.json]
      Verify H.264 yuv420p, exact frame cadence, non-static motion, and audio peaks.

  sfx [out-dir]
      Generate the 13-file procedural WAV UI SFX pack.

  beats --bpm 120 --dur 18 [--offset 0] [--out beats.json]
      Generate a musical beat grid JSON.

  warp <beats.json> <warp.json> <t1> <t2> ... [--half] [--dur 17]
      Compute non-destructive piecewise-linear time-warp points for M.applyWarp().
`;

const [cmd, ...rest] = process.argv.slice(2);

if (!cmd || cmd === '-h' || cmd === '--help' || cmd === 'help') {
  console.log(HELP);
  process.exit(0);
}

try {
  if (cmd === 'doctor') {
    const { opts } = parseCliArgs(rest, ['json']);
    const res = runDoctor({ json: Boolean(opts.json) });
    if (!res.ok) process.exit(1);
  } else if (cmd === 'init') {
    const { opts, pos } = parseCliArgs(rest);
    const res = initProject(pos[0] || './my-reel', {
      preset: opts.preset || 'custom',
      brand: opts.brand || null,
      format: opts.format || null,
      accent: opts.accent || null
    });
    console.log(`Initialized "${res.preset}" project → ${res.targetDir}`);
  } else if (cmd === 'preview') {
    const { pos } = parseCliArgs(rest);
    if (!pos[0]) throw new Error('Specify a project directory or HTML file');
    const target = resolveSceneTarget(pos[0]);
    const srv = await startStaticServer(target.projectDir, SKILL_ROOT);
    console.log(`Live preview running at ${srv.baseUrl}/${target.sceneFile}`);
    console.log('Controls: Space (Play/Pause), Left/Right (±1 frame). Press Ctrl+C to stop.');
    await new Promise(() => {});
  } else if (cmd === 'sfx') {
    const { pos } = parseCliArgs(rest);
    const res = generateSfxPack(path.resolve(pos[0] || 'sfx'));
    console.log(`Generated ${res.files.length} WAV files in ${res.outDir}`);
  } else if (cmd === 'density') {
    const { opts, pos } = parseCliArgs(rest, ['json']);
    if (!pos[0]) throw new Error('Specify a project directory or HTML file');
    const res = await checkDensity(pos[0], {
      scale: Number(opts.scale || 1),
      step: Number(opts.step || 0.25),
      json: Boolean(opts.json)
    });
    if (!res.ok) process.exit(1);
  } else if (cmd === 'render') {
    const { opts, pos } = parseCliArgs(rest, ['silent', 'keep', 'force', 'no-downscale']);
    if (!pos[0]) throw new Error('Specify a project directory or HTML file');
    await renderScene(pos[0], pos[1], {
      preset: opts.preset || 'preview',
      fps: opts.fps,
      scale: opts.scale,
      mblur: opts.mblur,
      shutter: opts.shutter,
      crf: opts.crf,
      workers: opts.workers,
      chunk: opts.chunk,
      from: opts.from,
      to: opts.to,
      music: opts.music,
      musicGain: opts['music-gain'],
      sfx: opts.sfx,
      silent: opts.silent,
      keep: opts.keep,
      force: opts.force,
      noDownscale: opts['no-downscale']
    });
  } else if (cmd === 'sheet') {
    const { opts, pos } = parseCliArgs(rest);
    if (!pos[0]) throw new Error('Specify a video file');
    const res = buildContactSheet(pos[0], pos[1], {
      fps: Number(opts.fps || 4),
      cols: Number(opts.cols || 6),
      rows: Number(opts.rows || 6),
      tileWidth: Number(opts.width || 420),
      sceneThreshold: Number(opts.threshold || 0.25)
    });
    console.log(`Generated ${res.sheets.length} contact sheet(s):`, res.sheets);
    console.log(`Hard cuts: ${res.hardCuts.length}${res.hardCuts.length ? ` @ [${res.hardCuts.join('s, ')}s]` : ''}`);
  } else if (cmd === 'qa') {
    const { opts, pos } = parseCliArgs(rest, ['json']);
    if (!pos[0]) throw new Error('Specify a video file');
    const res = auditVideo(pos[0], {
      expectFps: opts.fps ? Number(opts.fps) : null,
      expectWidth: opts.width ? Number(opts.width) : null,
      expectHeight: opts.height ? Number(opts.height) : null,
      reportPath: opts.report || null,
      json: Boolean(opts.json)
    });
    if (!res.passed) process.exit(1);
  } else if (cmd === 'beats') {
    const { opts } = parseCliArgs(rest);
    const data = buildBeatGrid({
      bpm: Number(opts.bpm || 120),
      duration: Number(opts.dur || 20),
      offset: Number(opts.offset || 0)
    });
    const out = path.resolve(opts.out || 'beats.json');
    fs.writeFileSync(out, JSON.stringify(data, null, 2));
    console.log(`Wrote ${data.beats.length} beats @ ${data.tempo} BPM → ${out}`);
  } else if (cmd === 'warp') {
    const { opts, pos } = parseCliArgs(rest, ['half']);
    if (pos.length < 3) throw new Error('Usage: warp <beats.json> <warp.json> <t1> [t2 ...] [--half] [--dur 17]');
    const beats = JSON.parse(fs.readFileSync(pos[0], 'utf8')).beats;
    const events = pos.slice(2).map(Number).filter((x) => !Number.isNaN(x));
    const pts = computeWarp(beats, events, { half: Boolean(opts.half), duration: opts.dur ? Number(opts.dur) : null });
    fs.writeFileSync(pos[1], JSON.stringify(pts));
    for (const [s, o] of pts) console.log(`${s.toFixed(3).padStart(7)}s → ${o.toFixed(3).padStart(7)}s`);
  } else {
    throw new Error(`Unknown command "${cmd}". Run with --help for usage.`);
  }
} catch (err) {
  console.error(`Error: ${err.message}`);
  process.exit(1);
}
