#!/usr/bin/env node
/**
 * Frame-accurate headless Chromium + GSAP timeline renderer with true shutter motion blur.
 * Supports:
 *   - Built-in presets: draft | preview | 1080p60 | 4k
 *   - Parallel chunked multi-worker rendering with auto-resume (--workers N --chunk S)
 *   - Built-in static server mounting /kit/* and /vendor/gsap/* automatically (zero file:// CORS issues)
 *   - Auto procedural SFX synthesis (--sfx auto) + music bed + limiter mixdown
 *   - Provenance report (<out>.render.json) with SHA-256 hash
 */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn, execFileSync } from 'node:child_process';
import { chromium } from 'playwright-core';
import {
  SKILL_ROOT,
  findChromeExecutable,
  resolveSceneTarget,
  startStaticServer,
  fileSha256,
  parseCliArgs
} from './lib/runtime.mjs';
import { generateSfxPack, mixSfxTrack } from './sfx.mjs';

export const RENDER_PRESETS = {
  draft: { fps: 30, scale: 0.5, mblur: 1, shutter: 0.5, crf: '22', preset: 'veryfast' },
  preview: { fps: 30, scale: 1, mblur: 3, shutter: 0.5, crf: '18', preset: 'medium' },
  '1080p60': { fps: 60, scale: 1, mblur: 3, shutter: 0.5, crf: '15', preset: 'medium' },
  '4k': { fps: 30, scale: 2, mblur: 4, shutter: 0.5, crf: '14', preset: 'medium', downscale1080p: true },
  '4k60': { fps: 60, scale: 2, mblur: 3, shutter: 0.5, crf: '14', preset: 'medium', downscale1080p: true }
};

async function openScenePage(baseUrl, sceneFile, scale) {
  const executablePath = findChromeExecutable();
  const browser = await chromium.launch({
    executablePath,
    args: ['--force-color-profile=srgb', '--disable-lcd-text', '--autoplay-policy=no-user-gesture-required']
  });
  const context = await browser.newContext({
    viewport: { width: 1920, height: 1080 },
    deviceScaleFactor: scale
  });
  const page = await context.newPage();
  await page.addInitScript(() => {
    window.__RENDER_MODE__ = true;
  });
  page.on('console', (m) => {
    if (m.type() === 'error') console.error('[page]', m.text());
  });
  page.on('pageerror', (e) => {
    console.error('[pageerror]', e.message);
  });

  await page.goto(`${baseUrl}/${encodeURIComponent(sceneFile)}`, { waitUntil: 'networkidle' });
  const stageSize = await page.evaluate(() => {
    const s = document.querySelector('#stage');
    if (!s) throw new Error('Missing #stage element');
    return { w: s.offsetWidth, h: s.offsetHeight };
  });
  await page.setViewportSize({ width: stageSize.w, height: stageSize.h });
  await page.waitForFunction(() => window.__ready === true, null, { timeout: 60000 });
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all([...document.images].map((i) => i.decode().catch(() => {})));
  });

  const meta = await page.evaluate(() => ({
    duration: Number(window.__duration || 0),
    cues: Array.isArray(window.__cues) ? window.__cues : []
  }));

  return { browser, page, stageSize, meta };
}

async function renderSegment({ baseUrl, sceneFile, outMp4, from, to, fps, scale, mblur, shutter, crf, encoderPreset, label = '' }) {
  const { browser, page, stageSize } = await openScenePage(baseUrl, sceneFile, scale);
  const frames = Math.max(1, Math.round((to - from) * fps));
  fs.mkdirSync(path.dirname(path.resolve(outMp4)), { recursive: true });

  const vf =
    mblur > 1
      ? `tmix=frames=${mblur}:weights='${Array(mblur).fill(1).join(' ')}',select='not(mod(n+1\\,${mblur}))',setpts=N/${fps}/TB,format=yuv420p`
      : 'format=yuv420p';

  const ff = spawn(
    'ffmpeg',
    [
      '-v', 'error',
      '-y',
      '-f', 'image2pipe',
      '-framerate', String(fps * mblur),
      '-i', '-',
      '-vf', vf,
      '-r', String(fps),
      '-c:v', 'libx264',
      '-preset', encoderPreset,
      '-crf', String(crf),
      '-pix_fmt', 'yuv420p',
      '-color_primaries', 'bt709',
      '-color_trc', 'bt709',
      '-colorspace', 'bt709',
      '-movflags', '+faststart',
      outMp4
    ],
    { stdio: ['pipe', 'inherit', 'inherit'], windowsHide: true }
  );

  const ffExit = new Promise((resolve, reject) => {
    ff.on('error', reject);
    ff.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg exited with code ${code}`))));
  });

  const t0 = Date.now();
  try {
    for (let f = 0; f < frames; f++) {
      for (let s = 0; s < mblur; s++) {
        const subOffset = mblur > 1 ? (s / (mblur - 1) - 0.5) * shutter : 0;
        const t = from + (f + subOffset) / fps;
        await page.evaluate((sec) => window.__seek(Math.max(0, sec)), t);
        const buf = await page.screenshot({ type: 'png', animations: 'disabled', caret: 'hide' });
        if (!ff.stdin.write(buf)) {
          await new Promise((r) => ff.stdin.once('drain', r));
        }
      }
      if (f % Math.max(15, Math.floor(fps / 2)) === 0 || f === frames - 1) {
        const elapsed = ((Date.now() - t0) / 1000).toFixed(0);
        process.stdout.write(`\r${label}${f + 1}/${frames} frames (${elapsed}s)   `);
      }
    }
    ff.stdin.end();
    await ffExit;
  } finally {
    await browser.close();
  }

  return {
    frames,
    width: Math.round(stageSize.w * scale),
    height: Math.round(stageSize.h * scale),
    elapsedSec: +((Date.now() - t0) / 1000).toFixed(2)
  };
}

function muxAudio({ videoPath, outPath, duration, from, cues, music, sfxDir, musicGain }) {
  const sfxWav = outPath.replace(/\.mp4$/i, '') + '.sfx.wav';
  const sfxMix = sfxDir ? mixSfxTrack({ cues, sfxDir, durationSec: duration, fromSec: from, outWavPath: sfxWav }) : { applied: 0, wavPath: null };

  try {
    if (!music && !sfxMix.wavPath) {
      fs.renameSync(videoPath, outPath);
      return { audioMuxed: false, sfxCount: 0 };
    }

    if (music && sfxMix.wavPath) {
      const fc = `[1:a]atrim=start=${from}:duration=${duration.toFixed(3)},asetpts=PTS-STARTPTS,volume=${musicGain}[m];[2:a]volume=1[s];[m][s]amix=inputs=2:normalize=0:duration=first,alimiter=limit=0.95[a]`;
      execFileSync(
        'ffmpeg',
        [
          '-v', 'error', '-y',
          '-i', videoPath,
          '-i', path.resolve(music),
          '-i', sfxMix.wavPath,
          '-filter_complex', fc,
          '-map', '0:v', '-map', '[a]',
          '-c:v', 'copy',
          '-c:a', 'aac', '-b:a', '256k',
          '-t', duration.toFixed(3),
          '-movflags', '+faststart',
          outPath
        ],
        { windowsHide: true }
      );
    } else if (music) {
      const af = `atrim=start=${from}:duration=${duration.toFixed(3)},asetpts=PTS-STARTPTS,volume=${musicGain},alimiter=limit=0.95`;
      execFileSync(
        'ffmpeg',
        [
          '-v', 'error', '-y',
          '-i', videoPath,
          '-i', path.resolve(music),
          '-af', af,
          '-map', '0:v', '-map', '1:a',
          '-c:v', 'copy',
          '-c:a', 'aac', '-b:a', '256k',
          '-t', duration.toFixed(3),
          '-movflags', '+faststart',
          outPath
        ],
        { windowsHide: true }
      );
    } else {
      execFileSync(
        'ffmpeg',
        [
          '-v', 'error', '-y',
          '-i', videoPath,
          '-i', sfxMix.wavPath,
          '-map', '0:v', '-map', '1:a',
          '-c:v', 'copy',
          '-c:a', 'aac', '-b:a', '256k',
          '-t', duration.toFixed(3),
          '-movflags', '+faststart',
          outPath
        ],
        { windowsHide: true }
      );
    }
    return { audioMuxed: true, sfxCount: sfxMix.applied };
  } finally {
    if (fs.existsSync(sfxWav)) fs.unlinkSync(sfxWav);
  }
}

export async function renderScene(inputPath, outPath, options = {}) {
  const presetName = options.preset || 'preview';
  const presetCfg = RENDER_PRESETS[presetName] || RENDER_PRESETS.preview;

  const fps = Number(options.fps ?? presetCfg.fps);
  const scale = Number(options.scale ?? presetCfg.scale);
  const mblur = Math.max(1, Number(options.mblur ?? presetCfg.mblur));
  const shutter = Number(options.shutter ?? presetCfg.shutter);
  const crf = String(options.crf ?? presetCfg.crf);
  const encoderPreset = String(options.encoderPreset ?? presetCfg.preset);
  const workers = Math.max(1, Math.min(4, Number(options.workers ?? 1)));
  const chunkSec = Number(options.chunk ?? 4);
  const music = options.music || null;
  const musicGain = Number(options.musicGain ?? 0.58);
  const silent = Boolean(options.silent);

  const target = resolveSceneTarget(inputPath);
  const finalOut = path.resolve(outPath || path.join(target.projectDir, 'out', `${presetName}.mp4`));
  fs.mkdirSync(path.dirname(finalOut), { recursive: true });

  const server = await startStaticServer(target.projectDir, SKILL_ROOT);
  const tStart = Date.now();

  try {
    // Probe duration & cues
    const probe = await openScenePage(server.baseUrl, target.sceneFile, 1);
    const totalDur = probe.meta.duration;
    const allCues = probe.meta.cues;
    const stageW = probe.stageSize.w;
    const stageH = probe.stageSize.h;
    await probe.browser.close();

    const from = Math.max(0, Number(options.from ?? 0));
    const to = Math.min(totalDur, Number(options.to ?? totalDur));
    const span = Math.max(0.05, to - from);
    const activeCues = allCues.filter((c) => c.at >= from && c.at < to);

    console.log(
      `Rendering ${target.sceneFile} [${presetName}] → ${Math.round(stageW * scale)}x${Math.round(stageH * scale)} @ ${fps}fps, mblur=${mblur}, span=${from.toFixed(2)}..${to.toFixed(2)}s (${span.toFixed(2)}s), workers=${workers}`
    );

    const videoOnlyPath = finalOut.replace(/\.mp4$/i, '') + '.video.mp4';

    if (workers > 1 && span > chunkSec * 1.25) {
      const chunksDir = path.join(path.dirname(finalOut), `.chunks_${path.basename(finalOut, '.mp4')}`);
      fs.mkdirSync(chunksDir, { recursive: true });
      const chunks = [];
      let idx = 0;
      for (let t = from; t < to - 0.0001; t += chunkSec) {
        const cTo = Math.min(to, t + chunkSec);
        chunks.push({
          idx,
          from: t,
          to: cTo,
          file: path.join(chunksDir, `seg_${String(idx).padStart(3, '0')}.mp4`)
        });
        idx++;
      }

      let cursor = 0;
      async function runWorker(workerId) {
        while (cursor < chunks.length) {
          const item = chunks[cursor++];
          if (fs.existsSync(item.file) && fs.statSync(item.file).size > 1024 && !options.force) {
            continue;
          }
          const tmpSeg = item.file + '.tmp.mp4';
          await renderSegment({
            baseUrl: server.baseUrl,
            sceneFile: target.sceneFile,
            outMp4: tmpSeg,
            from: item.from,
            to: item.to,
            fps,
            scale,
            mblur,
            shutter,
            crf,
            encoderPreset,
            label: `[w${workerId} seg ${item.idx + 1}/${chunks.length}] `
          });
          fs.renameSync(tmpSeg, item.file);
        }
      }

      await Promise.all(Array.from({ length: workers }, (_, i) => runWorker(i + 1)));
      process.stdout.write('\n');

      const concatList = path.join(chunksDir, 'concat.txt');
      fs.writeFileSync(
        concatList,
        chunks.map((c) => `file '${path.basename(c.file)}'`).join('\n') + '\n',
        'utf8'
      );
      execFileSync(
        'ffmpeg',
        ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', concatList, '-c', 'copy', '-movflags', '+faststart', videoOnlyPath],
        { windowsHide: true }
      );
    } else {
      await renderSegment({
        baseUrl: server.baseUrl,
        sceneFile: target.sceneFile,
        outMp4: videoOnlyPath,
        from,
        to,
        fps,
        scale,
        mblur,
        shutter,
        crf,
        encoderPreset
      });
      process.stdout.write('\n');
    }

    // Resolve SFX directory (auto-synthesize if requested or cues exist and not silent)
    let sfxDir = options.sfx || null;
    if (!silent && (!sfxDir || sfxDir === 'auto') && activeCues.length > 0) {
      sfxDir = path.join(os.tmpdir(), 'motion-reel-sfx-v1');
      if (!fs.existsSync(path.join(sfxDir, 'tap.wav'))) {
        generateSfxPack(sfxDir);
      }
    }

    const audioRes = silent
      ? (fs.renameSync(videoOnlyPath, finalOut), { audioMuxed: false, sfxCount: 0 })
      : muxAudio({
          videoPath: videoOnlyPath,
          outPath: finalOut,
          duration: span,
          from,
          cues: activeCues,
          music,
          sfxDir,
          musicGain
        });

    if (fs.existsSync(videoOnlyPath) && !options.keep) {
      fs.unlinkSync(videoOnlyPath);
    }

    // Optional Lanczos 1080p master sibling when rendering 4K
    let sibling1080p = null;
    if (presetCfg.downscale1080p && scale >= 2 && !options.noDownscale) {
      sibling1080p = finalOut.replace(/\.mp4$/i, '') + '_1080p.mp4';
      execFileSync(
        'ffmpeg',
        [
          '-v', 'error',
          '-y',
          '-i', finalOut,
          '-vf', `scale=${stageW}:${stageH}:flags=lanczos`,
          '-c:v', 'libx264',
          '-preset', 'slow',
          '-crf', '14',
          '-pix_fmt', 'yuv420p',
          '-c:a', 'copy',
          '-movflags', '+faststart',
          sibling1080p
        ],
        { windowsHide: true }
      );
    }

    const cuesPath = finalOut.replace(/\.mp4$/i, '') + '.cues.json';
    fs.writeFileSync(cuesPath, JSON.stringify(activeCues, null, 2));

    const report = {
      schema_version: 1,
      scene: target.fullPath,
      output: finalOut,
      output_sha256: fileSha256(finalOut),
      sibling_1080p: sibling1080p,
      preset: presetName,
      width: Math.round(stageW * scale),
      height: Math.round(stageH * scale),
      fps,
      mblur,
      shutter,
      from,
      to,
      duration_sec: +span.toFixed(3),
      audio_muxed: audioRes.audioMuxed,
      sfx_cues_applied: audioRes.sfxCount,
      elapsed_sec: +((Date.now() - tStart) / 1000).toFixed(2),
      rendered_at: new Date().toISOString()
    };

    const reportPath = finalOut.replace(/\.mp4$/i, '') + '.render.json';
    fs.writeFileSync(reportPath, JSON.stringify(report, null, 2));

    console.log(`Done in ${report.elapsed_sec}s → ${finalOut} (${(fs.statSync(finalOut).size / 1024 / 1024).toFixed(2)} MB)`);
    return report;
  } finally {
    await server.close();
  }
}

if (import.meta.url === `file://${process.argv[1]?.replace(/\\/g, '/')}` || process.argv[1]?.endsWith('render.mjs')) {
  const { opts, pos } = parseCliArgs(process.argv.slice(2), ['silent', 'keep', 'force', 'no-downscale']);
  if (!pos[0]) {
    console.error('Usage: node render.mjs <project-dir-or-html> [out.mp4] [--preset draft|preview|1080p60|4k] [--fps 60] [--scale 1] [--mblur 3] [--workers 2] [--music track.wav] [--silent]');
    process.exit(1);
  }
  await renderScene(pos[0], pos[1], {
    preset: opts.preset,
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
}
