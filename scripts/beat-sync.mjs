#!/usr/bin/env node
/**
 * Non-destructive music beat grid + piecewise-linear time-warp generator.
 * Pure Node.js BPM grid (zero Python needed), also accepts external beats.json from librosa.
 */
import fs from 'node:fs';
import { parseCliArgs } from './lib/runtime.mjs';

export function buildBeatGrid({ bpm, duration = 60, offset = 0 }) {
  const step = 60 / bpm;
  const beats = [];
  for (let t = offset; t <= duration + 0.001; t += step) {
    beats.push(+t.toFixed(3));
  }
  return { tempo: bpm, offset, beat_sec: +step.toFixed(4), beats };
}

export function computeWarp(beats, eventTimes, { half = true, duration = null, minRate = 0.82, maxRate = 1.22 } = {}) {
  let grid = [...beats].sort((a, b) => a - b);
  if (half) {
    const halves = [];
    for (let i = 0; i < grid.length - 1; i++) {
      halves.push(+((grid[i] + grid[i + 1]) / 2).toFixed(3));
    }
    grid = [...grid, ...halves].sort((a, b) => a - b);
  }

  const pts = [[0, 0]];
  for (const s of [...eventTimes].sort((a, b) => a - b)) {
    const [ps, po] = pts[pts.length - 1];
    const dt = Math.max(s - ps, 1e-3);
    const cands = grid.filter((b) => b > po + 0.05 && (b - po) / dt >= minRate && (b - po) / dt <= maxRate);
    if (!cands.length) continue;
    const expected = po + dt;
    const best = cands.reduce((a, b) => (Math.abs(b - expected) < Math.abs(a - expected) ? b : a));
    pts.push([+s.toFixed(3), +best.toFixed(3)]);
  }

  if (duration != null) {
    const [ps, po] = pts[pts.length - 1];
    pts.push([+duration.toFixed(3), +(po + (duration - ps)).toFixed(3)]);
  }
  return pts;
}

if (import.meta.url === `file://${process.argv[1]?.replace(/\\/g, '/')}` || process.argv[1]?.endsWith('beat-sync.mjs')) {
  const { opts, pos } = parseCliArgs(process.argv.slice(2), ['half']);
  const mode = pos[0];
  if (mode === 'grid') {
    const bpm = Number(opts.bpm || 120);
    const dur = Number(opts.dur || 20);
    const offset = Number(opts.offset || 0);
    const out = opts.out || 'beats.json';
    const data = buildBeatGrid({ bpm, duration: dur, offset });
    fs.writeFileSync(out, JSON.stringify(data, null, 2));
    console.log(`Wrote ${data.beats.length} beats @ ${bpm} BPM → ${out}`);
  } else if (mode === 'warp') {
    const beatsFile = pos[1];
    const outFile = pos[2];
    const events = pos.slice(3).map(Number).filter((x) => !Number.isNaN(x));
    const beats = JSON.parse(fs.readFileSync(beatsFile, 'utf8')).beats;
    const pts = computeWarp(beats, events, { half: Boolean(opts.half), duration: opts.dur ? Number(opts.dur) : null });
    fs.writeFileSync(outFile, JSON.stringify(pts));
    for (const [s, o] of pts) console.log(`${s.toFixed(3).padStart(7)}s → ${o.toFixed(3)}s`);
  } else {
    console.log('Usage:\n  node beat-sync.mjs grid --bpm 120 --dur 18 --out beats.json\n  node beat-sync.mjs warp beats.json warp.json 2.1 4.2 8.7 --half --dur 17');
  }
}
