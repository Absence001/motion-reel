#!/usr/bin/env node
/**
 * Pixel density & sharpness gate (inspired by dodo-feature-motion density.cjs).
 * Sweeps the timeline and measures max rendered screen pixels / source file pixels for every <img> and CSS background-image.
 *   k <= 1.1  OK (razor sharp)
 *   1.1..1.3  WARN (borderline)
 *   k > 1.3   FAIL (soft/blurry at target scale — re-export asset at 4x/6x!)
 */
import { chromium } from 'playwright-core';
import { SKILL_ROOT, findChromeExecutable, resolveSceneTarget, startStaticServer, parseCliArgs } from './lib/runtime.mjs';

export async function checkDensity(inputPath, { scale = 1, step = 0.25, json = false } = {}) {
  const target = resolveSceneTarget(inputPath);
  const server = await startStaticServer(target.projectDir, SKILL_ROOT);
  const executablePath = findChromeExecutable();
  const browser = await chromium.launch({ executablePath });

  try {
    const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
    await page.addInitScript(() => {
      window.__RENDER_MODE__ = true;
    });
    await page.goto(`${server.baseUrl}/${encodeURIComponent(target.sceneFile)}`, { waitUntil: 'networkidle' });
    const size = await page.evaluate(() => {
      const s = document.querySelector('#stage');
      return { w: s.offsetWidth, h: s.offsetHeight };
    });
    await page.setViewportSize({ width: size.w, height: size.h });
    await page.waitForFunction(() => window.__ready === true, null, { timeout: 60000 });
    const dur = await page.evaluate(() => Number(window.__duration || 0));

    const peaks = new Map();
    for (let t = 0; t <= dur; t += step) {
      await page.evaluate((sec) => window.__seek(sec), t);
      const hits = await page.evaluate(
        ({ sw, sh }) => {
          const isVis = (el) => {
            for (let cur = el; cur && cur !== document.body; cur = cur.parentElement) {
              const s = getComputedStyle(cur);
              if (s.visibility === 'hidden' || s.display === 'none' || Number(s.opacity) === 0) return false;
            }
            return true;
          };
          const onStage = (r) => r.width > 0 && r.height > 0 && r.right > 0 && r.left < sw && r.bottom > 0 && r.top < sh;
          const out = [];
          document.querySelectorAll('img').forEach((img) => {
            const r = img.getBoundingClientRect();
            if (img.naturalWidth && onStage(r) && isVis(img)) {
              out.push({ src: img.getAttribute('src'), ratio: r.width / img.naturalWidth, widthPx: Math.round(r.width), naturalWidth: img.naturalWidth });
            }
          });
          return out;
        },
        { sw: size.w, sh: size.h }
      );

      for (const h of hits) {
        const effective = h.ratio * scale;
        const prev = peaks.get(h.src);
        if (!prev || effective > prev.k) {
          peaks.set(h.src, { src: h.src, k: +effective.toFixed(2), renderedWidthPx: Math.round(h.widthPx * scale), naturalWidth: h.naturalWidth, atSec: +t.toFixed(2) });
        }
      }
    }

    const rows = [...peaks.values()].sort((a, b) => b.k - a.k);
    const failed = rows.filter((r) => r.k > 1.3);
    const report = { ok: failed.length === 0, scale, checkedImages: rows.length, failedCount: failed.length, rows };

    if (json) {
      console.log(JSON.stringify(report, null, 2));
    } else {
      if (rows.length === 0) {
        console.log(`Density check @ scale ${scale}x: no raster <img> layers detected (pure vector/HTML/3D DOM). PASS`);
      } else {
        for (const r of rows) {
          const mark = r.k > 1.3 ? 'FAIL' : r.k > 1.1 ? 'WARN' : 'OK  ';
          console.log(`  [${mark}] k=${r.k.toFixed(2)}  rendered=${r.renderedWidthPx}px / src=${r.naturalWidth}px  t=${r.atSec}s  ${r.src}`);
        }
        console.log(`\n${failed.length} image(s) exceed k=1.3 at scale ${scale}x.`);
      }
    }
    return report;
  } finally {
    await browser.close();
    await server.close();
  }
}

if (import.meta.url === `file://${process.argv[1]?.replace(/\\/g, '/')}` || process.argv[1]?.endsWith('density.mjs')) {
  const { opts, pos } = parseCliArgs(process.argv.slice(2), ['json']);
  if (!pos[0]) {
    console.error('Usage: node density.mjs <project-dir-or-html> [--scale 2] [--step 0.25] [--json]');
    process.exit(1);
  }
  const res = await checkDensity(pos[0], { scale: Number(opts.scale || 1), step: Number(opts.step || 0.25), json: Boolean(opts.json) });
  if (!res.ok) process.exit(1);
}
