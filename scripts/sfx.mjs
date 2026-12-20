#!/usr/bin/env node
/**
 * Zero-dependency procedural UI SFX pack generator (48 kHz, 16-bit mono WAV).
 * Synthesizes crisp, tactile, modern interface & motion cues without Python/scipy:
 *   tap, click, pop, type, whoosh, swoosh, coins, riser, success, hit, tear, shimmer, warp
 */
import fs from 'node:fs';
import path from 'node:path';

const SR = 48000;

function makeRng(seed = 2026) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function gaussian(rng) {
  const u = Math.max(1e-7, rng());
  const v = rng();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

// Second-order biquad filter (lowpass / highpass / bandpass)
function biquad(samples, type, freq, q = 0.707) {
  const out = new Float64Array(samples.length);
  const w0 = (2 * Math.PI * Math.min(freq, SR * 0.45)) / SR;
  const cosw = Math.cos(w0);
  const sinw = Math.sin(w0);
  const alpha = sinw / (2 * q);
  let b0 = 0, b1 = 0, b2 = 0, a0 = 1, a1 = 0, a2 = 0;

  if (type === 'low') {
    b0 = (1 - cosw) / 2;
    b1 = 1 - cosw;
    b2 = (1 - cosw) / 2;
    a0 = 1 + alpha;
    a1 = -2 * cosw;
    a2 = 1 - alpha;
  } else if (type === 'high') {
    b0 = (1 + cosw) / 2;
    b1 = -(1 + cosw);
    b2 = (1 + cosw) / 2;
    a0 = 1 + alpha;
    a1 = -2 * cosw;
    a2 = 1 - alpha;
  } else {
    // bandpass (constant 0 dB peak gain)
    b0 = alpha;
    b1 = 0;
    b2 = -alpha;
    a0 = 1 + alpha;
    a1 = -2 * cosw;
    a2 = 1 - alpha;
  }

  b0 /= a0; b1 /= a0; b2 /= a0; a1 /= a0; a2 /= a0;
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < samples.length; i++) {
    const x0 = samples[i];
    const y0 = b0 * x0 + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
    out[i] = y0;
    x2 = x1; x1 = x0; y2 = y1; y1 = y0;
  }
  return out;
}

function env(n, attackSec, decaySec) {
  const out = new Float64Array(n);
  const ak = Math.max(1, Math.floor(SR * attackSec));
  for (let i = 0; i < n; i++) {
    const a = i < ak ? i / ak : 1;
    out[i] = a * Math.exp(-i / SR / decaySec);
  }
  return out;
}

function writeWav(filePath, samples, peak = 0.65) {
  const n = samples.length;
  const fadeSamples = Math.min(n, Math.floor(SR * 0.004));
  let maxAbs = 1e-9;
  const buf = new Float64Array(samples);
  for (let i = 0; i < fadeSamples; i++) {
    buf[n - 1 - i] *= i / fadeSamples;
  }
  for (let i = 0; i < n; i++) {
    const a = Math.abs(buf[i]);
    if (a > maxAbs) maxAbs = a;
  }
  const scale = peak / maxAbs;
  const wav = Buffer.alloc(44 + n * 2);
  wav.write('RIFF', 0);
  wav.writeUInt32LE(36 + n * 2, 4);
  wav.write('WAVE', 8);
  wav.write('fmt ', 12);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20); // PCM
  wav.writeUInt16LE(1, 22); // mono
  wav.writeUInt32LE(SR, 24);
  wav.writeUInt32LE(SR * 2, 28);
  wav.writeUInt16LE(2, 32);
  wav.writeUInt16LE(16, 34);
  wav.write('data', 36);
  wav.writeUInt32LE(n * 2, 40);

  for (let i = 0; i < n; i++) {
    const v = Math.max(-1, Math.min(1, buf[i] * scale));
    wav.writeInt16LE(Math.round(v * 32767), 44 + i * 2);
  }
  fs.writeFileSync(filePath, wav);
}

export function generateSfxPack(outDir, { seed = 2026 } = {}) {
  fs.mkdirSync(outDir, { recursive: true });
  const rng = makeRng(seed);
  const save = (name, samples, peak) => writeWav(path.join(outDir, `${name}.wav`), samples, peak);

  // 1. tap — glassy micro-click + subtle warm low body
  {
    const n = Math.floor(SR * 0.065);
    const noise = Float64Array.from({ length: n }, () => gaussian(rng));
    const click = biquad(noise, 'band', 4200, 1.4);
    const eC = env(n, 0.0003, 0.0028);
    const eB = env(n, 0.001, 0.012);
    const out = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      out[i] = click[i] * eC[i] * 0.9 + Math.sin((2 * Math.PI * 195 * i) / SR) * eB[i] * 0.45;
    }
    save('tap', out, 0.48);
  }

  // 2. click — crisp macOS pointer switch click
  {
    const n = Math.floor(SR * 0.045);
    const noise = Float64Array.from({ length: n }, () => gaussian(rng));
    const snap = biquad(noise, 'band', 5400, 1.8);
    const e = env(n, 0.0002, 0.002);
    const out = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      out[i] = snap[i] * e[i] + Math.sin((2 * Math.PI * 320 * i) / SR) * env(n, 0.0005, 0.005)[i] * 0.35;
    }
    save('click', out, 0.45);
  }

  // 3. pop — warm rounded upward bloop
  {
    const n = Math.floor(SR * 0.13);
    const e = env(n, 0.004, 0.036);
    const out = new Float64Array(n);
    let ph = 0;
    for (let i = 0; i < n; i++) {
      const t = i / SR;
      const f = 500 + 185 * (1 - Math.exp(-t / 0.02));
      ph += (2 * Math.PI * f) / SR;
      out[i] = (Math.sin(ph) + 0.18 * Math.sin(2 * ph)) * e[i];
    }
    save('pop', biquad(out, 'low', 3400), 0.4);
  }

  // 4. type — crisp subtle key tick
  {
    const n = Math.floor(SR * 0.032);
    const noise = Float64Array.from({ length: n }, () => gaussian(rng));
    const bp = biquad(noise, 'band', 5200, 1.6);
    const e = env(n, 0.0002, 0.0028);
    const out = new Float64Array(n);
    for (let i = 0; i < n; i++) out[i] = bp[i] * e[i];
    save('type', out, 0.28);
  }

  // 5. whoosh — airy sweeping bandpass swell
  {
    const n = Math.floor(SR * 0.48);
    const noise = Float64Array.from({ length: n }, () => gaussian(rng));
    const low = biquad(noise, 'band', 900, 1.1);
    const high = biquad(noise, 'band', 2600, 1.2);
    const out = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      const p = i / (n - 1);
      const shape = Math.pow(Math.sin(Math.PI * p), 2);
      out[i] = (low[i] * (1 - p) + high[i] * p) * shape;
    }
    save('whoosh', biquad(out, 'low', 5800), 0.36);
  }

  // 6. swoosh — fast tight gesture swish
  {
    const n = Math.floor(SR * 0.24);
    const noise = Float64Array.from({ length: n }, () => gaussian(rng));
    const bp = biquad(noise, 'band', 2800, 1.0);
    const out = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      const shape = Math.pow(Math.sin((Math.PI * i) / (n - 1)), 2);
      out[i] = bp[i] * shape;
    }
    save('swoosh', out, 0.24);
  }

  // 7. shimmer — crystalline holographic sweep (Dresser Act 4)
  {
    const n = Math.floor(SR * 0.62);
    const out = new Float64Array(n);
    const freqs = [1046.5, 1318.5, 1568.0, 2093.0];
    for (let k = 0; k < freqs.length; k++) {
      const start = Math.floor(k * 0.055 * SR);
      const len = n - start;
      const e = env(len, 0.04, 0.16);
      for (let i = 0; i < len; i++) {
        const f = freqs[k] * (1 + 0.015 * Math.sin((2 * Math.PI * 5 * i) / SR));
        out[start + i] += Math.sin((2 * Math.PI * f * i) / SR) * e[i] * (0.28 / (k + 1));
      }
    }
    save('shimmer', biquad(out, 'low', 6200), 0.32);
  }

  // 8. warp — dramatic portal expansion sub-swell + airy burst (Dresser Act 5)
  {
    const n = Math.floor(SR * 0.65);
    const noise = Float64Array.from({ length: n }, () => gaussian(rng));
    const air = biquad(noise, 'band', 1800, 0.9);
    const out = new Float64Array(n);
    let ph = 0;
    for (let i = 0; i < n; i++) {
      const p = i / (n - 1);
      const f = 90 + 340 * Math.pow(p, 1.6);
      ph += (2 * Math.PI * f) / SR;
      const shape = Math.pow(Math.sin(Math.PI * Math.pow(p, 0.7)), 1.6);
      out[i] = (Math.sin(ph) * 0.65 + air[i] * 0.45) * shape;
    }
    save('warp', biquad(out, 'low', 4800), 0.52);
  }

  // 9. riser — smooth upward tonal progress swell
  {
    const n = Math.floor(SR * 0.9);
    const out = new Float64Array(n);
    let ph = 0;
    for (let i = 0; i < n; i++) {
      const p = i / (n - 1);
      const f = 340 + 540 * Math.pow(p, 1.4);
      ph += (2 * Math.PI * f) / SR;
      const fade = Math.min(1, p * 4) * Math.min(1, (1 - p) * 6);
      out[i] = Math.sin(ph) * Math.pow(p, 1.5) * fade;
    }
    save('riser', biquad(out, 'low', 3200), 0.24);
  }

  // 10. success — warm two-note harmonic chime
  {
    const n = Math.floor(SR * 0.62);
    const out = new Float64Array(n);
    for (const [freq, delay] of [
      [880, 0],
      [1318.5, 0.085]
    ]) {
      const start = Math.floor(delay * SR);
      const len = n - start;
      const e = env(len, 0.003, 0.14);
      for (let i = 0; i < len; i++) {
        const t = i / SR;
        out[start + i] += (Math.sin(2 * Math.PI * freq * t) + 0.22 * Math.sin(2 * Math.PI * freq * 2 * t)) * e[i];
      }
    }
    save('success', biquad(out, 'low', 5500), 0.38);
  }

  // 11. coins — bright metallic cascade
  {
    const n = Math.floor(SR * 0.95);
    const out = new Float64Array(n);
    for (let k = 0; k < 16; k++) {
      const start = Math.floor(rng() * 0.68 * SR);
      const len = Math.min(Math.floor(0.18 * SR), n - start);
      const freq = 2500 + rng() * 2100;
      const gain = 0.35 + rng() * 0.65;
      const e = env(len, 0.001, 0.048);
      for (let i = 0; i < len; i++) {
        const t = i / SR;
        out[start + i] += (Math.sin(2 * Math.PI * freq * t) + 0.32 * Math.sin(2 * Math.PI * freq * 2.41 * t)) * e[i] * gain;
      }
    }
    save('coins', out, 0.34);
  }

  // 12. hit — soft low editorial thud
  {
    const n = Math.floor(SR * 0.32);
    const e = env(n, 0.002, 0.085);
    const out = new Float64Array(n);
    let ph = 0;
    for (let i = 0; i < n; i++) {
      const t = i / SR;
      const f = 68 + 62 * Math.exp(-t / 0.028);
      ph += (2 * Math.PI * f) / SR;
      out[i] = Math.sin(ph) * e[i];
    }
    save('hit', biquad(out, 'low', 680), 0.52);
  }

  // 13. tear — short crisp paper rip
  {
    const n = Math.floor(SR * 0.24);
    const out = new Float64Array(n);
    for (let g = 0; g < 65; g++) {
      const start = Math.floor(rng() * 0.19 * SR);
      const len = Math.min(Math.floor(0.004 * SR), n - start);
      const amp = 0.4 + rng() * 0.6;
      for (let i = 0; i < len; i++) {
        out[start + i] += gaussian(rng) * Math.exp(-i / SR / 0.0008) * amp;
      }
    }
    for (let i = 0; i < n; i++) {
      const p = Math.min(1, i / (0.2 * SR));
      out[i] += gaussian(rng) * Math.sin(Math.PI * p) * 0.22;
    }
    const filtered = biquad(biquad(out, 'band', 4200, 0.8), 'high', 950);
    const e = env(n, 0.002, 0.12);
    for (let i = 0; i < n; i++) filtered[i] *= e[i];
    save('tear', filtered, 0.48);
  }

  const files = fs.readdirSync(outDir).filter((f) => f.endsWith('.wav')).sort();
  return { outDir, files };
}

function readPcmWav16(filePath) {
  const buf = fs.readFileSync(filePath);
  if (buf.subarray(0, 4).toString('ascii') !== 'RIFF') return null;
  let offset = 12;
  let channels = 1;
  let sampleRate = SR;
  let dataOffset = -1;
  let dataSize = 0;

  while (offset + 8 <= buf.length) {
    const id = buf.subarray(offset, offset + 4).toString('ascii');
    const size = buf.readUInt32LE(offset + 4);
    if (id === 'fmt ') {
      channels = buf.readUInt16LE(offset + 10);
      sampleRate = buf.readUInt32LE(offset + 12);
    } else if (id === 'data') {
      dataOffset = offset + 8;
      dataSize = Math.min(size, buf.length - dataOffset);
      break;
    }
    offset += 8 + size + (size % 2);
  }
  if (dataOffset < 0) return null;

  const frameCount = Math.floor(dataSize / (2 * channels));
  const mono = new Float32Array(frameCount);
  for (let i = 0; i < frameCount; i++) {
    let sum = 0;
    for (let c = 0; c < channels; c++) {
      sum += buf.readInt16LE(dataOffset + (i * channels + c) * 2) / 32768;
    }
    mono[i] = sum / channels;
  }
  return { sampleRate, samples: mono };
}

/**
 * Sample-accurate offline mixdown of all SFX cues into a single 48 kHz WAV file.
 * Eliminates multi-input FFmpeg amix/apad deadlocks and Windows CLI length limits.
 */
export function mixSfxTrack({ cues, sfxDir, durationSec, fromSec = 0, outWavPath }) {
  const totalSamples = Math.max(1, Math.ceil(durationSec * SR));
  const mix = new Float64Array(totalSamples);
  const cache = new Map();
  let applied = 0;

  for (const cue of cues) {
    const relTime = cue.at - fromSec;
    if (relTime < -0.05 || relTime >= durationSec) continue;
    const wavFile = path.join(sfxDir, `${cue.name}.wav`);
    if (!fs.existsSync(wavFile)) continue;

    let decoded = cache.get(wavFile);
    if (decoded === undefined) {
      decoded = readPcmWav16(wavFile);
      cache.set(wavFile, decoded);
    }
    if (!decoded) continue;

    const startSample = Math.max(0, Math.round(relTime * SR));
    const gain = cue.gain != null ? Number(cue.gain) : 1;
    const ratio = decoded.sampleRate / SR;
    const outLen = Math.floor(decoded.samples.length / ratio);

    for (let i = 0; i < outLen && startSample + i < totalSamples; i++) {
      const srcIdx = Math.min(decoded.samples.length - 1, Math.floor(i * ratio));
      mix[startSample + i] += decoded.samples[srcIdx] * gain;
    }
    applied++;
  }

  if (applied === 0) return { applied: 0, wavPath: null };

  // Soft-knee tanh limiter so overlapping SFX never clip above 0 dB
  const wav = Buffer.alloc(44 + totalSamples * 2);
  wav.write('RIFF', 0);
  wav.writeUInt32LE(36 + totalSamples * 2, 4);
  wav.write('WAVE', 8);
  wav.write('fmt ', 12);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(SR, 24);
  wav.writeUInt32LE(SR * 2, 28);
  wav.writeUInt16LE(2, 32);
  wav.writeUInt16LE(16, 34);
  wav.write('data', 36);
  wav.writeUInt32LE(totalSamples * 2, 40);

  for (let i = 0; i < totalSamples; i++) {
    const x = mix[i];
    const limited = Math.abs(x) <= 0.85 ? x : Math.tanh(x * 1.1) * 0.94;
    const clamped = Math.max(-0.98, Math.min(0.98, limited));
    wav.writeInt16LE(Math.round(clamped * 32767), 44 + i * 2);
  }
  fs.writeFileSync(outWavPath, wav);
  return { applied, wavPath: outWavPath };
}

if (import.meta.url === `file://${process.argv[1]?.replace(/\\/g, '/')}` || process.argv[1]?.endsWith('sfx.mjs')) {
  const outDir = path.resolve(process.argv[2] || 'sfx');
  const res = generateSfxPack(outDir);
  console.log(`Generated ${res.files.length} procedural SFX in ${res.outDir}:`);
  console.log(' ', res.files.join(', '));
}
