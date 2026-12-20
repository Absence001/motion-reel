#!/usr/bin/env node
/**
 * Generates timestamped visual inspection contact sheets + detects hard cuts.
 * Cross-platform font handling avoids FFmpeg Fontconfig crashes on Windows.
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { escapeFfmpegFontPath, findSystemFont, parseCliArgs } from './lib/runtime.mjs';

export function buildContactSheet(videoPath, outPattern, { fps = 4, cols = 6, rows = 6, tileWidth = 420, sceneThreshold = 0.25 } = {}) {
  const absVid = path.resolve(videoPath);
  if (!fs.existsSync(absVid)) throw new Error(`Video not found: ${absVid}`);

  const outDir = path.dirname(path.resolve(outPattern || path.join(path.dirname(absVid), 'sheet_%02d.jpg')));
  fs.mkdirSync(outDir, { recursive: true });
  const targetPattern = path.resolve(outPattern || path.join(outDir, 'sheet_%02d.jpg'));

  const font = escapeFfmpegFontPath(findSystemFont());
  const draw = font
    ? `,drawtext=fontfile='${font}':text='%{pts\\:flt}s':x=8:y=8:fontsize=18:fontcolor=white:box=1:boxcolor=black@0.68`
    : '';
  const vf = `fps=${fps},scale=${tileWidth}:-2${draw},tile=${cols}x${rows}:padding=3:color=black`;

  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', absVid, '-vf', vf, '-q:v', '3', targetPattern], { windowsHide: true });

  // Detect hard scene cuts
  const cutRun = spawnSync('ffmpeg', ['-v', 'info', '-i', absVid, '-vf', `select='gt(scene,${sceneThreshold})',showinfo`, '-f', 'null', '-'], {
    encoding: 'utf8',
    windowsHide: true
  });
  const cuts = [];
  for (const line of `${cutRun.stderr || ''}`.split(/\r?\n/)) {
    const m = line.match(/pts_time:([0-9.]+)/);
    if (m) cuts.push(+Number(m[1]).toFixed(3));
  }

  const baseDir = path.dirname(targetPattern);
  const prefix = path.basename(targetPattern).split('%')[0];
  const ext = path.extname(targetPattern);
  const generated = fs
    .readdirSync(baseDir)
    .filter((f) => f.startsWith(prefix) && f.endsWith(ext))
    .sort()
    .map((f) => path.join(baseDir, f));

  return { sheets: generated, hardCuts: cuts, sceneThreshold };
}

if (import.meta.url === `file://${process.argv[1]?.replace(/\\/g, '/')}` || process.argv[1]?.endsWith('contact-sheet.mjs')) {
  const { opts, pos } = parseCliArgs(process.argv.slice(2));
  if (!pos[0]) {
    console.error('Usage: node contact-sheet.mjs <video.mp4> [out/sheet_%02d.jpg] [--fps 4] [--cols 6] [--rows 6]');
    process.exit(1);
  }
  const res = buildContactSheet(pos[0], pos[1], {
    fps: Number(opts.fps || 4),
    cols: Number(opts.cols || 6),
    rows: Number(opts.rows || 6),
    tileWidth: Number(opts.width || 420),
    sceneThreshold: Number(opts.threshold || 0.25)
  });
  console.log(`Generated ${res.sheets.length} contact sheet(s):`);
  for (const s of res.sheets) console.log(' ', s);
  console.log(`Hard cuts (scene > ${res.sceneThreshold}): ${res.hardCuts.length}${res.hardCuts.length ? ` @ [${res.hardCuts.join('s, ')}s]` : ''}`);
}
