/**
 * 纯 Node DSP 合成器：生成 31 秒轻快励志的背景音乐（C 大调 / A 小调进行，114 BPM）。
 * 零版权风险（全部数学合成），可精确匹配视频时长。
 * 结构：Cmaj7 → G6 → Am7 → Fmaj7 循环，温暖 pad + 马林巴式琶音 + 贝斯 + 轻鼓组 + 混响。
 *
 * 用法：node scripts/gen_bgm.mjs  → public/audio/bgm.mp3（经本机 ffmpeg 转码）
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.resolve(here, "../public/audio");
fs.mkdirSync(outDir, { recursive: true });

const SR = 44100;
const DURATION = 31.0;
const N = Math.floor(SR * DURATION);
const L = new Float32Array(N);
const R = new Float32Array(N);

const midiHz = (m) => 440 * Math.pow(2, (m - 69) / 12);
const BPM = 114;
const BEAT = 60 / BPM;
const BAR = BEAT * 4;

// 确定性伪随机（噪声）
let seed = 1234567;
const rand = () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
};

function addNote(startSec, durSec, midi, gain, type = "pluck", pan = 0) {
  const start = Math.floor(startSec * SR);
  const len = Math.floor(durSec * SR);
  const freq = midiHz(midi);
  const end = Math.min(N, start + len);
  const gl = gain * Math.cos((pan + 1) * Math.PI / 4);
  const gr = gain * Math.sin((pan + 1) * Math.PI / 4);
  for (let i = start; i < end; i++) {
    if (i < 0) continue;
    const t = (i - start) / SR;
    let v = 0;
    if (type === "pad") {
      const atk = Math.min(1, t / 0.35);
      const rel = Math.min(1, Math.max(0, (durSec - t) / 0.5));
      const env = atk * rel;
      // 温暖三谐波叠加（基波 + 微弱二三次谐波）
      v = (Math.sin(2 * Math.PI * freq * t) * 0.7 +
        Math.sin(2 * Math.PI * freq * 2.0 * t + 0.3) * 0.18 +
        Math.sin(2 * Math.PI * freq * 3.0 * t + 0.7) * 0.08 +
        Math.sin(2 * Math.PI * (freq * 1.003) * t) * 0.25) * env;
    } else if (type === "pluck") {
      // 马林巴/钟琴感：快速起音 + 指数衰减 + 少量泛音
      const env = Math.min(1, t / 0.006) * Math.exp(-t * 4.2);
      v = (Math.sin(2 * Math.PI * freq * t) * 0.85 +
        Math.sin(2 * Math.PI * freq * 2 * t) * 0.22 * Math.exp(-t * 9) +
        Math.sin(2 * Math.PI * freq * 4 * t) * 0.08 * Math.exp(-t * 22)) * env;
    } else if (type === "bass") {
      const env = Math.min(1, t / 0.012) * Math.exp(-t * 3.0);
      v = (Math.sin(2 * Math.PI * freq * t) + 0.3 * Math.sin(4 * Math.PI * freq * t)) * env;
    }
    L[i] += v * gl;
    R[i] += v * gr;
  }
}

function kick(startSec, gain) {
  const start = Math.floor(startSec * SR);
  const len = Math.floor(0.24 * SR);
  let phase = 0;
  for (let i = 0; i < len && start + i < N; i++) {
    const t = i / SR;
    const f = 48 + 95 * Math.exp(-t * 38);
    phase += (2 * Math.PI * f) / SR;
    const env = Math.exp(-t * 16);
    const v = Math.sin(phase) * env * gain;
    L[start + i] += v;
    R[start + i] += v;
  }
}

function hat(startSec, gain) {
  const start = Math.floor(startSec * SR);
  const len = Math.floor(0.045 * SR);
  let prev = 0;
  for (let i = 0; i < len && start + i < N; i++) {
    const t = i / SR;
    const x = rand() * 2 - 1;
    const hp = x - prev; // 简易高通
    prev = x;
    const v = hp * Math.exp(-t * 85) * gain;
    L[start + i] += v * 0.8;
    R[start + i] += v;
  }
}

function snare(startSec, gain) {
  const start = Math.floor(startSec * SR);
  const len = Math.floor(0.13 * SR);
  for (let i = 0; i < len && start + i < N; i++) {
    const t = i / SR;
    const n = (rand() * 2 - 1) * Math.exp(-t * 32) * 0.6;
    const tone = Math.sin(2 * Math.PI * 195 * t) * Math.exp(-t * 38) * 0.4;
    const v = (n + tone) * gain;
    L[start + i] += v;
    R[start + i] += v * 0.9;
  }
}

// 和弦进行（MIDI 音高）
const chords = [
  { bass: 36, notes: [60, 64, 67, 71] }, // Cmaj7
  { bass: 43, notes: [59, 62, 67, 71] }, // G6 (voicing)
  { bass: 45, notes: [57, 60, 64, 67] }, // Am7
  { bass: 41, notes: [57, 60, 65, 69] }, // Fmaj7
];
const arpPattern = [0, 2, 1, 3, 2, 3, 1, 2]; // 八分音符琶音索引

const totalBars = Math.ceil(DURATION / BAR);
for (let b = 0; b < totalBars; b++) {
  const t0 = b * BAR;
  if (t0 > DURATION - 1.5) break;
  const ch = chords[b % 4];

  // Pad（整个和弦长度）
  for (const n of ch.notes) addNote(t0, BAR * 1.05, n, 0.048, "pad", (n - 64) * 0.06);
  // 贝斯（每拍）
  for (let beat = 0; beat < 4; beat++) {
    const nb = beat === 2 ? ch.bass + 7 : ch.bass;
    addNote(t0 + beat * BEAT, BEAT * 0.9, nb, 0.20, "bass");
  }
  // 琶音（八分音符）
  for (let s = 0; s < 8; s++) {
    const idx = arpPattern[(s + b) % arpPattern.length];
    const note = ch.notes[idx % ch.notes.length] + 12;
    addNote(t0 + s * (BEAT / 2), BEAT * 0.6, note, s % 2 === 0 ? 0.085 : 0.058, "pluck", Math.sin(s) * 0.35);
  }
  // 鼓（轻快 4/4，底鼓 1/3 拍，军鼓 2/4 拍）
  for (let beat = 0; beat < 4; beat++) {
    const bt = t0 + beat * BEAT;
    if (bt > DURATION - 2.0) break;
    if (beat === 0 || beat === 2) kick(bt, 0.34);
    if (beat === 1 || beat === 3) snare(bt, 0.11);
    hat(bt, 0.06);
    hat(bt + BEAT / 2, 0.045);
  }
}

// 简单多抽头回声（空间感）
const delays = [Math.floor(0.23 * SR), Math.floor(0.37 * SR), Math.floor(0.51 * SR)];
for (const d of delays) {
  for (let i = d; i < N; i++) {
    const decay = d === delays[0] ? 0.22 : d === delays[1] ? 0.16 : 0.12;
    L[i] += R[i - d] * decay;
    R[i] += L[i - d] * decay;
  }
}

// 软限幅 + 首尾淡入淡出（结尾 2.8 秒淡出）
const fadeInN = Math.floor(0.5 * SR);
const fadeOutStart = Math.floor((DURATION - 2.8) * SR);
for (let i = 0; i < N; i++) {
  let env = 1;
  if (i < fadeInN) env = i / fadeInN;
  if (i > fadeOutStart) env = Math.max(0, 1 - (i - fadeOutStart) / (N - fadeOutStart));
  L[i] = Math.tanh(L[i] * 1.4) * env * 0.8;
  R[i] = Math.tanh(R[i] * 1.4) * env * 0.8;
}

// 写 WAV
const wavPath = path.join(outDir, "bgm.wav");
const buf = Buffer.alloc(44 + N * 4);
buf.write("RIFF", 0);
buf.writeUInt32LE(36 + N * 4, 4);
buf.write("WAVE", 8);
buf.write("fmt ", 12);
buf.writeUInt32LE(16, 16);
buf.writeUInt16LE(1, 20);
buf.writeUInt16LE(2, 22);
buf.writeUInt32LE(SR, 24);
buf.writeUInt32LE(SR * 4, 28);
buf.writeUInt16LE(4, 32);
buf.writeUInt16LE(16, 34);
buf.write("data", 36);
buf.writeUInt32LE(N * 4, 40);
for (let i = 0; i < N; i++) {
  buf.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(L[i] * 32767))), 44 + i * 4);
  buf.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(R[i] * 32767))), 46 + i * 4);
}
fs.writeFileSync(wavPath, buf);
console.log("WAV 已生成:", wavPath);

const mp3Path = path.join(outDir, "bgm.mp3");
execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", wavPath, "-codec:a", "libmp3lame", "-b:a", "192k", mp3Path], { stdio: "inherit" });
fs.unlinkSync(wavPath);
console.log("MP3 已生成:", mp3Path, (fs.statSync(mp3Path).size / 1024).toFixed(0), "KB");
