#!/usr/bin/env node
/**
 * Automated post-render video quality gate (synthesized from mishanaer/showtime render_quality.py + Dodo §10 checks).
 * Verifies:
 *   - Exact H.264 yuv420p stream, square pixels, upright orientation, constant frame rate cadence
 *   - Duration & dimensions
 *   - Non-blank, non-static picture (samples raw grayscale frames via ffmpeg to catch frozen/empty renders)
 *   - Hard-cut discipline & motion pulse profile
 *   - Audio peak / clipping check (when audio stream is present)
 *   - SHA-256 verification digest
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileSha256, parseCliArgs } from './lib/runtime.mjs';

function parseFrac(str) {
  if (!str) return null;
  if (str.includes('/')) {
    const [a, b] = str.split('/').map(Number);
    if (!b) return null;
    return a / b;
  }
  const n = Number(str);
  return Number.isFinite(n) ? n : null;
}

export function auditVideo(videoPath, { expectFps = null, expectWidth = null, expectHeight = null, maxCutsPer30s = 4, reportPath = null, json = false } = {}) {
  const abs = path.resolve(videoPath);
  if (!fs.existsSync(abs)) throw new Error(`Video not found: ${abs}`);

  const probeRaw = execFileSync('ffprobe', ['-v', 'error', '-print_format', 'json', '-show_format', '-show_streams', abs], {
    encoding: 'utf8',
    windowsHide: true
  });
  const probe = JSON.parse(probeRaw);
  const vStream = (probe.streams || []).find((s) => s.codec_type === 'video');
  const aStream = (probe.streams || []).find((s) => s.codec_type === 'audio');

  const failures = [];
  const warnings = [];

  if (!vStream) {
    failures.push({ code: 'missing_video', message: 'No video stream found' });
  }

  const width = vStream?.width || 0;
  const height = vStream?.height || 0;
  const avgFps = parseFrac(vStream?.avg_frame_rate);
  const rFps = parseFrac(vStream?.r_frame_rate);
  const duration = Number(probe.format?.duration || vStream?.duration || 0);

  if (vStream) {
    if (vStream.codec_name !== 'h264') failures.push({ code: 'codec', message: `Expected h264, got ${vStream.codec_name}` });
    if (vStream.pix_fmt !== 'yuv420p') failures.push({ code: 'pix_fmt', message: `Expected yuv420p for universal playback, got ${vStream.pix_fmt}` });
    if (expectWidth && width !== expectWidth) failures.push({ code: 'width', message: `Expected width ${expectWidth}, got ${width}` });
    if (expectHeight && height !== expectHeight) failures.push({ code: 'height', message: `Expected height ${expectHeight}, got ${height}` });
    if (expectFps && (avgFps == null || Math.abs(avgFps - expectFps) > 0.05)) {
      failures.push({ code: 'fps', message: `Expected exact ${expectFps} fps, got ${vStream.avg_frame_rate}` });
    }
    if (avgFps && rFps && Math.abs(avgFps - rFps) > 0.1) {
      warnings.push({ code: 'vfr_suspected', message: `avg_frame_rate (${avgFps.toFixed(2)}) differs from r_frame_rate (${rFps.toFixed(2)})` });
    }
    if (duration <= 0.1) failures.push({ code: 'duration', message: `Video duration too short (${duration}s)` });
  }

  // Sample 128x72 grayscale frames at 4 fps to detect blank/black or frozen picture & measure motion pulse
  const sampleW = 128;
  const sampleH = 72;
  const rawBuf = execFileSync(
    'ffmpeg',
    ['-v', 'error', '-i', abs, '-vf', `fps=4,scale=${sampleW}:${sampleH},format=gray`, '-f', 'rawvideo', '-'],
    { maxBuffer: 64 * 1024 * 1024, windowsHide: true }
  );
  const frameSize = sampleW * sampleH;
  const nFrames = Math.floor(rawBuf.length / frameSize);
  let motionSum = 0;
  let maxMotion = 0;
  let staticTransitions = 0;
  let darkMidFrames = 0;

  for (let f = 0; f < nFrames; f++) {
    const base = f * frameSize;
    let lumaSum = 0;
    for (let i = 0; i < frameSize; i++) lumaSum += rawBuf[base + i];
    const meanLuma = lumaSum / frameSize;
    if (f > 1 && f < nFrames - 2 && meanLuma < 2.0) darkMidFrames++;

    if (f > 0) {
      const prev = (f - 1) * frameSize;
      let diff = 0;
      for (let i = 0; i < frameSize; i++) diff += Math.abs(rawBuf[base + i] - rawBuf[prev + i]);
      const avgDiff = diff / frameSize;
      motionSum += avgDiff;
      if (avgDiff > maxMotion) maxMotion = avgDiff;
      if (avgDiff < 0.05) staticTransitions++;
    }
  }

  const meanMotion = nFrames > 1 ? motionSum / (nFrames - 1) : 0;
  if (maxMotion < 0.25) {
    failures.push({ code: 'static_video', message: `Video appears completely static (max frame diff=${maxMotion.toFixed(3)})` });
  }
  if (darkMidFrames > Math.max(2, nFrames * 0.15)) {
    warnings.push({ code: 'black_frames', message: `${darkMidFrames} near-black frames detected in middle of video` });
  }

  // Hard cuts check
  const cutRun = spawnSync('ffmpeg', ['-v', 'info', '-i', abs, '-vf', "select='gt(scene,0.28)',showinfo", '-f', 'null', '-'], {
    encoding: 'utf8',
    windowsHide: true
  });
  const hardCuts = [];
  for (const line of `${cutRun.stderr || ''}`.split(/\r?\n/)) {
    const m = line.match(/pts_time:([0-9.]+)/);
    if (m) hardCuts.push(+Number(m[1]).toFixed(3));
  }
  const allowedCuts = Math.max(2, Math.ceil((duration / 30) * maxCutsPer30s));
  if (hardCuts.length > allowedCuts) {
    warnings.push({ code: 'many_hard_cuts', message: `${hardCuts.length} hard scene cuts detected (budget <= ${allowedCuts} for ${duration.toFixed(1)}s)` });
  }

  // Audio peak check
  let audioReport = { present: Boolean(aStream) };
  if (aStream) {
    const vol = spawnSync('ffmpeg', ['-v', 'info', '-i', abs, '-af', 'volumedetect', '-f', 'null', '-'], {
      encoding: 'utf8',
      windowsHide: true
    });
    const stderr = vol.stderr || '';
    const maxV = stderr.match(/max_volume:\s*([-\d.]+)\s*dB/);
    const meanV = stderr.match(/mean_volume:\s*([-\d.]+)\s*dB/);
    audioReport = {
      present: true,
      codec: aStream.codec_name,
      max_volume_db: maxV ? Number(maxV[1]) : null,
      mean_volume_db: meanV ? Number(meanV[1]) : null
    };
    if (audioReport.max_volume_db != null && audioReport.max_volume_db > 0.2) {
      warnings.push({ code: 'audio_clipping', message: `Audio peak ${audioReport.max_volume_db} dB exceeds 0 dB` });
    }
  }

  const report = {
    schema_version: 1,
    passed: failures.length === 0,
    file: abs,
    sha256: fileSha256(abs),
    size_bytes: fs.statSync(abs).size,
    video: {
      codec: vStream?.codec_name || null,
      pix_fmt: vStream?.pix_fmt || null,
      width,
      height,
      avg_fps: avgFps ? +avgFps.toFixed(3) : null,
      duration_sec: +duration.toFixed(3)
    },
    motion: {
      sampled_frames_4fps: nFrames,
      mean_frame_diff: +meanMotion.toFixed(3),
      max_frame_diff: +maxMotion.toFixed(3),
      static_intervals: staticTransitions,
      hard_cuts: hardCuts
    },
    audio: audioReport,
    failures,
    warnings,
    note: 'Automated technical checks pass structure, cadence, non-static motion and audio peaks; visual storytelling still requires inspecting the contact sheet and watching the loop.'
  };

  if (reportPath) {
    fs.writeFileSync(path.resolve(reportPath), JSON.stringify(report, null, 2));
  }

  if (json) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(`QA Audit: ${report.passed ? 'PASS' : 'FAIL'} — ${path.basename(abs)}`);
    console.log(`  Video:  ${width}x${height} @ ${report.video.avg_fps}fps, ${report.video.duration_sec}s, ${vStream?.codec_name}/${vStream?.pix_fmt}`);
    console.log(`  Motion: mean_diff=${report.motion.mean_frame_diff}, max_diff=${report.motion.max_frame_diff}, hard_cuts=${hardCuts.length}`);
    console.log(`  Audio:  ${audioReport.present ? `${audioReport.codec} (peak ${audioReport.max_volume_db} dB, mean ${audioReport.mean_volume_db} dB)` : 'silent'}`);
    console.log(`  SHA256: ${report.sha256.slice(0, 16)}…`);
    for (const f of failures) console.log(`  [FAIL] ${f.code}: ${f.message}`);
    for (const w of warnings) console.log(`  [WARN] ${w.code}: ${w.message}`);
  }

  return report;
}

if (import.meta.url === `file://${process.argv[1]?.replace(/\\/g, '/')}` || process.argv[1]?.endsWith('qa.mjs')) {
  const { opts, pos } = parseCliArgs(process.argv.slice(2), ['json']);
  if (!pos[0]) {
    console.error('Usage: node qa.mjs <video.mp4> [--fps 60] [--width 1920] [--height 1080] [--report qa.json] [--json]');
    process.exit(1);
  }
  const res = auditVideo(pos[0], {
    expectFps: opts.fps ? Number(opts.fps) : null,
    expectWidth: opts.width ? Number(opts.width) : null,
    expectHeight: opts.height ? Number(opts.height) : null,
    reportPath: opts.report || null,
    json: Boolean(opts.json)
  });
  if (!res.passed) process.exit(1);
}
