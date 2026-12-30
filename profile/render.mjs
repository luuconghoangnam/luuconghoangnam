import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import * as simpleIcons from 'simple-icons';
import subsetFont from 'subset-font';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const CONFIG_PATH = path.join(__dirname, 'config.json');
const DATA_PATH = path.join(__dirname, 'data', 'github.json');
const CARDS_DIR = path.join(__dirname, 'cards');
const README_PATH = path.join(ROOT, 'README.md');

const FONT_REGULAR_PATH = path.join(
  ROOT,
  'node_modules/@fontsource/jetbrains-mono/files/jetbrains-mono-latin-400-normal.woff2'
);
const FONT_BOLD_PATH = path.join(
  ROOT,
  'node_modules/@fontsource/jetbrains-mono/files/jetbrains-mono-latin-700-normal.woff2'
);

// 5x7 pixel font for header short name
const PIXEL_FONT_5X7 = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01111', '10000', '10000', '10000', '10000', '10000', '01111'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  G: ['01111', '10000', '10000', '10111', '10001', '10001', '01110'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['11111', '00100', '00100', '00100', '00100', '00100', '11111'],
  J: ['00111', '00010', '00010', '00010', '10010', '10010', '01100'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  Q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  W: ['10001', '10001', '10001', '10101', '10101', '11011', '10001'],
  X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
  '0': ['01110', '10011', '10101', '10101', '11001', '10001', '01110'],
  '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '2': ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
  '3': ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  '5': ['11111', '10000', '10000', '11110', '00001', '00001', '11110'],
  '6': ['01110', '10000', '10000', '11110', '10001', '10001', '01110'],
  '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  '9': ['01110', '10001', '10001', '01111', '00001', '00001', '01110'],
  ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
  '-': ['00000', '00000', '00000', '11111', '00000', '00000', '00000'],
  '.': ['00000', '00000', '00000', '00000', '00000', '01100', '01100'],
};

// Simple line icon fallbacks when simple-icons doesn't ship a mark
const CUSTOM_ICONS = {
  csharp: `<path d="M12 2.5L20 7v10l-8 4.5L4 17V7l8-4.5z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M10.4 9.5a2.8 2.8 0 1 0 0 5M14.2 10.6h2.6M14.2 13.4h2.6M15 9.6v4.8M16.2 9.6v4.8" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>`,
  linkedin: `<rect x="3" y="3" width="18" height="18" rx="3" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="7.8" cy="8.2" r="1.1" fill="currentColor"/><path d="M7.8 11v6M11.8 17v-6M11.8 13.2a2.5 2.5 0 0 1 4.9.8V17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>`,
  globe: `<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M3 12h18M12 3a13.5 13.5 0 0 1 0 18M12 3a13.5 13.5 0 0 0 0 18" fill="none" stroke="currentColor" stroke-width="1.5"/>`,
  mail: `<rect x="3" y="5" width="18" height="14" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M3 7l9 6 9-6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`,
  instagram: `<rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="17.5" cy="6.5" r="1.1" fill="currentColor"/>`,
};

const ICON_INDEX = new Map(
  Object.entries(simpleIcons).map(([k, v]) => [k.toLowerCase(), v])
);

function getIconMarkup(name, color, size = 24, x = 0, y = 0) {
  const key = String(name || '').toLowerCase();
  const si = ICON_INDEX.get(`si${key}`);
  const scale = size / 24;
  if (si && si.path) {
    return `<g transform="translate(${x}, ${y}) scale(${scale.toFixed(4)})"><path d="${si.path}" fill="${color}"/></g>`;
  }
  const custom = CUSTOM_ICONS[key] || CUSTOM_ICONS.globe;
  return `<g transform="translate(${x}, ${y}) scale(${scale.toFixed(4)})" style="color:${color}">${custom}</g>`;
}

function escapeXml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function shortHash(text) {
  return crypto.createHash('sha1').update(String(text)).digest('hex').slice(0, 7);
}

function seededRand(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

function wrapText(text, maxChars, maxLines = 2) {
  const words = String(text || '').split(/\s+/).filter(Boolean);
  const lines = [];
  let line = '';
  for (const w of words) {
    const next = line ? `${line} ${w}` : w;
    if (next.length <= maxChars) {
      line = next;
    } else {
      if (line) lines.push(line);
      line = w;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (line && lines.length < maxLines) {
    const consumed = lines.join(' ').split(/\s+/).filter(Boolean).length;
    const rest = words.slice(consumed).join(' ');
    lines.push(rest.length > maxChars ? `${rest.slice(0, maxChars - 1)}…` : rest);
  }
  return lines;
}

function formatDateShort(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(`${dateStr}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
}

function generateSampleData(username) {
  const rand = seededRand(20261230);
  const today = new Date('2026-12-30T00:00:00Z');
  const totalDays = 53 * 7;
  const start = new Date(today);
  start.setUTCDate(start.getUTCDate() - (totalDays - 1));

  const weeks = [];
  let totalContributions = 0;
  let longest = { length: 0, start: null, end: null };
  let runLen = 0;
  let runStart = null;
  let dayIndex = 0;

  for (let w = 0; w < 53; w++) {
    const week = [];
    for (let d = 0; d < 7; d++) {
      const dt = new Date(start);
      dt.setUTCDate(dt.getUTCDate() + dayIndex);
      const iso = dt.toISOString().slice(0, 10);
      // Plant a clear 14-day streak near weeks 33-34
      const inShowcaseStreak = dayIndex >= 230 && dayIndex <= 243;
      const inCurrentStreak = dayIndex >= totalDays - 5;
      let count = 0;
      if (inShowcaseStreak) {
        count = 3 + Math.floor(rand() * 8);
      } else if (inCurrentStreak) {
        count = 1 + Math.floor(rand() * 4);
      } else {
        const roll = rand();
        if (roll > 0.72) count = 1 + Math.floor(rand() * 3);
        if (roll > 0.88) count = 4 + Math.floor(rand() * 6);
        if (roll > 0.96) count = 10 + Math.floor(rand() * 6);
      }
      const level = count === 0 ? 0 : count <= 2 ? 1 : count <= 5 ? 2 : count <= 9 ? 3 : 4;
      totalContributions += count;
      if (count > 0) {
        if (runLen === 0) runStart = iso;
        runLen += 1;
        if (runLen > longest.length) {
          longest = { length: runLen, start: runStart, end: iso };
        }
      } else {
        runLen = 0;
        runStart = null;
      }
      week.push({ date: iso, count, level });
      dayIndex += 1;
    }
    weeks.push(week);
  }

  return {
    fetchedAt: null,
    isSample: true,
    username,
    stats: {
      commits: 412,
      prs: 28,
      issues: 19,
      stars: 33,
      repos: 24,
      followers: 12,
    },
    calendar: {
      totalContributions,
      weeks,
      streaks: {
        current: {
          length: 5,
          start: weeks.flat()[totalDays - 5].date,
          end: weeks.flat()[totalDays - 1].date,
        },
        longest,
      },
    },
    languages: [
      { name: 'C#', color: '#178600', percent: 34 },
      { name: 'Python', color: '#3572A5', percent: 21 },
      { name: 'Java', color: '#B07219', percent: 15 },
      { name: 'JavaScript', color: '#F1E05A', percent: 12 },
      { name: 'PHP', color: '#4F5D95', percent: 10 },
      { name: 'Other', color: '#8E8E93', percent: 8 },
    ],
  };
}

let fontRegularBuf;
let fontBoldBuf;

async function buildFontFaceCss(chars, needBold = true) {
  const uniqueChars = [...new Set([' ', ...chars.split('')])].join('');
  const regSub = await subsetFont(fontRegularBuf, uniqueChars, { targetFormat: 'woff2' });
  let css = `@font-face{font-family:'JetBrains Mono';font-style:normal;font-weight:400;src:url(data:font/woff2;base64,${regSub.toString('base64')}) format('woff2');}`;
  if (needBold) {
    const boldSub = await subsetFont(fontBoldBuf, uniqueChars, { targetFormat: 'woff2' });
    css += `@font-face{font-family:'JetBrains Mono';font-style:normal;font-weight:700;src:url(data:font/woff2;base64,${boldSub.toString('base64')}) format('woff2');}`;
  }
  return css;
}

function cornerReticles(width, height, color) {
  const m = 12;
  const leg = 12;
  return `<g fill="none" stroke="${color}" stroke-width="1.5" stroke-linecap="square">
    <path d="M${m} ${m + leg} V${m} H${m + leg}"/>
    <path d="M${width - m - leg} ${m} H${width - m} V${m + leg}"/>
    <path d="M${m} ${height - m - leg} V${height - m} H${m + leg}"/>
    <path d="M${width - m - leg} ${height - m} H${width - m} V${height - m - leg}"/>
  </g>`;
}

function wrapSvg({ width, height, title, palette, fontCss, extraCss, body, defs = '' }) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${escapeXml(title)}">
  <title>${escapeXml(title)}</title>
  <defs>
    <pattern id="dotGrid" width="20" height="20" patternUnits="userSpaceOnUse">
      <rect x="9" y="9" width="1.5" height="1.5" rx="0.5" fill="${palette.border}" opacity="0.55"/>
    </pattern>
    <clipPath id="cardClip">
      <rect x="1.5" y="1.5" width="${width - 3}" height="${height - 3}" rx="12.5"/>
    </clipPath>
    ${defs}
  </defs>
  <style>
    ${fontCss}
    text { font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace; }
    .card-bg { fill: ${palette.bg}; stroke: ${palette.border}; stroke-width: 1.5; }
    .fg { fill: ${palette.text}; }
    .muted { fill: ${palette.textSecondary}; }
    .accent { fill: ${palette.accent}; }
    ${extraCss}
    @media (prefers-reduced-motion: reduce) {
      *, *::before, *::after {
        animation: none !important;
        transition: none !important;
      }
      .anim-visible { opacity: 1 !important; transform: none !important; }
      .transient-fx { opacity: 0 !important; }
      .branch-line { stroke-dashoffset: 0 !important; }
      .branch-spur { stroke-dashoffset: 0 !important; }
    }
  </style>
  <rect class="card-bg" x="1" y="1" width="${width - 2}" height="${height - 2}" rx="14"/>
  <rect x="1.5" y="1.5" width="${width - 3}" height="${height - 3}" fill="url(#dotGrid)" clip-path="url(#cardClip)"/>
  ${cornerReticles(width, height, palette.borderStrong)}
  ${body}
</svg>
`;
}

function sampleBadge(x, y, palette) {
  return `<g>
    <rect x="${x}" y="${y}" width="88" height="20" rx="4" fill="${palette.surface}" stroke="${palette.border}" stroke-width="1"/>
    <rect x="${x + 7}" y="${y + 7.5}" width="5" height="5" rx="1" fill="${palette.accent}"/>
    <text x="${x + 49}" y="${y + 13.5}" text-anchor="middle" font-size="9" font-weight="700" fill="${palette.textSecondary}">Sample data</text>
  </g>`;
}

// Compute 40x40 avatar matrix in 7 discrete shade levels (0..6)
async function buildAvatarMatrix(avatarPath) {
  const { data, info } = await sharp(avatarPath)
    .resize(40, 40, { fit: 'cover', position: 'attention' })
    .grayscale()
    .normalize()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const grid = [];
  for (let r = 0; r < info.height; r++) {
    const row = [];
    for (let c = 0; c < info.width; c++) {
      const val = data[r * info.width + c]; // 0 (dark) .. 255 (bright)
      let level = Math.min(6, Math.floor((val / 256) * 7));
      if (val < 22) level = 0;
      row.push(level);
    }
    grid.push(row);
  }
  return grid;
}

// 1. Header Card (1280x420) — Monochrome B&W Portrait + Red Biometric Scan + Glitch Pixel Name
async function renderHeaderCard(config, palette, mode, avatarGrid) {
  const width = 1280;
  const height = 420;
  const shortName = String(config.shortName || config.username || 'DEV').toUpperCase().slice(0, 8);
  const role = config.role || '';
  const location = config.location || '';
  const handle = `@${config.username}`;
  const camLabel = 'CAM_01 · 40x40';
  const recLabel = 'REC';
  const statusLine = `01 // ${location.toUpperCase()}`;
  const promptText = `·  $ whoami -> ${shortName.toLowerCase()}`;

  const usedChars = `${shortName}${role}${location}${handle}${camLabel}${recLabel}${statusLine}${promptText}0123456789/._-—·&`;
  const fontCss = await buildFontFaceCss(usedChars, true);

  // Left: 40x40 monochrome rounded-square face mosaic
  const cell = 6.7;
  const gap = 1.5;
  const step = cell + gap;
  const avatarW = 40 * step - gap;
  const avatarH = 40 * step - gap;
  const avatarX0 = 44;
  const avatarY0 = 56;
  const shades = palette.avatarShades;
  const avatarRects = [];

  for (let r = 0; r < 40; r++) {
    for (let c = 0; c < 40; c++) {
      const rawLevel = avatarGrid[r][c];
      const level = mode === 'light' ? (rawLevel === 0 ? 0 : 7 - rawLevel) : rawLevel;
      const fill = level === 0 ? palette.squares[0] : shades[level];
      const delay = ((r + c) * 0.012).toFixed(3);
      const x = (avatarX0 + c * step).toFixed(1);
      const y = (avatarY0 + r * step).toFixed(1);
      if (level === 0) {
        avatarRects.push(`<rect x="${x}" y="${y}" width="${cell}" height="${cell}" rx="1.4" fill="${fill}" opacity="0.42"/>`);
      } else {
        avatarRects.push(`<rect class="av-px anim-visible" x="${x}" y="${y}" width="${cell}" height="${cell}" rx="1.4" fill="${fill}" style="animation-delay:${delay}s"/>`);
      }
    }
  }

  // Right: 5x7 pixel font name on a grid of squares + glitch echo
  const cols = shortName.length * 6 - 1;
  const gridCols = Math.max(cols, 41);
  const gridRows = 9;
  const offsetCol = Math.floor((gridCols - cols) / 2);
  const namePixels = new Set();
  for (let i = 0; i < shortName.length; i++) {
    const glyph = PIXEL_FONT_5X7[shortName[i]] || PIXEL_FONT_5X7[' '];
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 5; c++) {
        if (glyph[r][c] === '1') {
          namePixels.add(`${offsetCol + i * 6 + c},${r + 1}`);
        }
      }
    }
  }

  const pxSize = 15.5;
  const pxGap = 3.2;
  const pxStep = pxSize + pxGap;
  const nameX0 = 432;
  const nameY0 = 86;
  const nameTotalW = gridCols * pxStep;
  const nameTotalH = gridRows * pxStep;
  const rand = seededRand(1337);
  const nameBgRects = [];
  const nameLitRects = [];
  const glitchRects = [];

  let bgIdx = 0;
  for (let r = 0; r < gridRows; r++) {
    for (let c = 0; c < gridCols; c++) {
      const isLit = namePixels.has(`${c},${r}`);
      const x = (nameX0 + c * pxStep).toFixed(1);
      const y = (nameY0 + r * pxStep).toFixed(1);
      const bgLevel = Math.floor(rand() * 3);
      const bgColor = bgLevel === 0 ? palette.squares[0] : palette.squares[1];
      if (isLit) {
        const delay = (c * 0.03 + r * 0.015).toFixed(3);
        const litColor = palette.squares[4];
        nameBgRects.push(
          `<rect x="${x}" y="${y}" width="${pxSize}" height="${pxSize}" rx="3" fill="${bgColor}" opacity="0.48"/>`
        );
        nameLitRects.push(
          `<rect class="nm-lit anim-visible" x="${x}" y="${y}" width="${pxSize}" height="${pxSize}" rx="3" fill="${litColor}" style="animation-delay:${delay}s"/>`
        );
        glitchRects.push(
          `<rect x="${(Number(x) + 2.5).toFixed(1)}" y="${y}" width="${pxSize}" height="${pxSize}" rx="3" fill="${palette.accent}"/>`
        );
      } else {
        const isRedBlip = bgIdx === 19 || bgIdx === 187;
        const isTwinkle = !isRedBlip && (bgIdx % 11 === 3);
        if (isRedBlip) {
          const delay = bgIdx === 19 ? '0.6s' : '2.4s';
          nameBgRects.push(
            `<rect class="bg-blip" x="${x}" y="${y}" width="${pxSize}" height="${pxSize}" rx="3" fill="${palette.accent}" opacity="0.35" style="animation-delay:${delay}"/>`
          );
        } else if (isTwinkle) {
          const dur = (3.5 + (bgIdx % 6) * 0.5).toFixed(1);
          const delay = ((bgIdx % 7) * 0.45).toFixed(2);
          nameBgRects.push(
            `<rect class="bg-twinkle" x="${x}" y="${y}" width="${pxSize}" height="${pxSize}" rx="3" fill="${palette.squares[2]}" opacity="0.4" style="animation-duration:${dur}s; animation-delay:${delay}s"/>`
          );
        } else {
          nameBgRects.push(
            `<rect x="${x}" y="${y}" width="${pxSize}" height="${pxSize}" rx="3" fill="${bgColor}" opacity="${bgLevel === 0 ? '0.45' : '0.32'}"/>`
          );
        }
        bgIdx += 1;
      }
    }
  }

  // Bottom right: 8-bar pixel signal equalizer (7 mono + 1 signal-red peak bar)
  const eqBaseX = width - 108;
  const eqBaseY = 354;
  const eqBarW = 6;
  const eqGap = 3;
  const eqHeights = [10, 18, 13, 24, 16, 20, 12, 22];
  const eqBars = eqHeights
    .map((h, i) => {
      const isPeak = i === 3;
      const x = eqBaseX + i * (eqBarW + eqGap);
      const y = eqBaseY - h;
      const dur = (1.1 + (i % 4) * 0.28).toFixed(2);
      const delay = (i * 0.14).toFixed(2);
      return `<rect class="eq-bar anim-visible" x="${x}" y="${y}" width="${eqBarW}" height="${h}" rx="1.5" fill="${isPeak ? palette.accent : palette.squares[3]}" style="transform-origin:${x + eqBarW / 2}px ${eqBaseY}px; animation-duration:${dur}s; animation-delay:${delay}s"/>`;
    })
    .join('');

  const sheenW = 140;
  const railW = width - 42 - nameX0;
  const lockCx = avatarX0 + avatarW * 0.54;
  const lockCy = avatarY0 + avatarH * 0.44;
  const defs = `
    <linearGradient id="sheenGrad" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="${palette.bg}" stop-opacity="0"/>
      <stop offset="50%" stop-color="${palette.text}" stop-opacity="0.7"/>
      <stop offset="100%" stop-color="${palette.bg}" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="scanGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${palette.accent}" stop-opacity="0"/>
      <stop offset="55%" stop-color="${palette.accent}" stop-opacity="0.45"/>
      <stop offset="88%" stop-color="${palette.accent}" stop-opacity="0.9"/>
      <stop offset="100%" stop-color="${palette.accent}" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="sparkGrad" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="${palette.accent}" stop-opacity="0"/>
      <stop offset="45%" stop-color="${palette.text}" stop-opacity="0.85"/>
      <stop offset="80%" stop-color="${palette.accent}" stop-opacity="1"/>
      <stop offset="100%" stop-color="${palette.accent}" stop-opacity="0"/>
    </linearGradient>
    <clipPath id="avatarClip">
      <rect x="${avatarX0}" y="${avatarY0}" width="${avatarW.toFixed(1)}" height="${avatarH.toFixed(1)}" rx="4"/>
    </clipPath>
    <clipPath id="nameClip">
      <rect x="${nameX0}" y="${nameY0}" width="${nameTotalW.toFixed(1)}" height="${nameTotalH.toFixed(1)}" rx="6"/>
    </clipPath>
    <clipPath id="railClip">
      <rect x="${nameX0}" y="314" width="${railW}" height="4"/>
    </clipPath>
  `;

  const extraCss = `
    .av-px {
      animation: avPop 12s cubic-bezier(0.22, 1, 0.36, 1) infinite both;
    }
    @keyframes avPop {
      0%, 2% { opacity: 0.12; }
      14%, 86% { opacity: 1; }
      95%, 100% { opacity: 0.12; }
    }
    .rec-dot {
      animation: recBlink 1.8s steps(2, start) infinite;
    }
    @keyframes recBlink {
      0%, 55% { opacity: 1; }
      56%, 100% { opacity: 0.25; }
    }
    .scan-beam {
      animation: scanDown 12s linear infinite;
    }
    @keyframes scanDown {
      0%, 10% { transform: translateY(-20px); opacity: 0; }
      14% { opacity: 1; }
      38% { transform: translateY(${(avatarH + 20).toFixed(1)}px); opacity: 1; }
      41%, 100% { transform: translateY(${(avatarH + 20).toFixed(1)}px); opacity: 0; }
    }
    .face-lock {
      animation: lockSnap 12s cubic-bezier(0.22, 1, 0.36, 1) infinite;
    }
    @keyframes lockSnap {
      0%, 34% { transform: scale(1.35); opacity: 0; }
      38% { transform: scale(1); opacity: 0.9; }
      49% { transform: scale(1); opacity: 0.85; }
      54%, 100% { transform: scale(0.95); opacity: 0; }
    }
    .bg-twinkle {
      animation: bgTwk 4.5s ease-in-out infinite alternate;
    }
    @keyframes bgTwk {
      0% { opacity: 0.22; }
      100% { opacity: 0.72; }
    }
    .bg-blip {
      animation: bgBlip 3.8s ease-in-out infinite;
    }
    @keyframes bgBlip {
      0%, 100% { opacity: 0.15; }
      45%, 55% { opacity: 0.85; }
    }
    .nm-lit {
      animation: nmLight 12s ease-in-out infinite both;
    }
    @keyframes nmLight {
      0%, 4% { opacity: 0; }
      16%, 86% { opacity: 1; }
      95%, 100% { opacity: 0; }
    }
    .glitch-red {
      animation: glitchEcho 12s steps(1, end) infinite;
    }
    @keyframes glitchEcho {
      0%, 25.5% { opacity: 0; transform: translateX(0); }
      26% { opacity: 0.85; transform: translateX(1.5px); }
      27.2% { opacity: 0; transform: translateX(0); }
      28% { opacity: 0.65; transform: translateX(-2px); }
      29.2%, 61.5% { opacity: 0; transform: translateX(0); }
      62% { opacity: 0.8; transform: translateX(2px); }
      63.2% { opacity: 0.4; transform: translateX(-1px); }
      64%, 100% { opacity: 0; transform: translateX(0); }
    }
    .sheen {
      animation: sweep 12s ease-in-out infinite;
    }
    @keyframes sweep {
      0%, 22% { transform: translateX(${-sheenW}px); opacity: 0; }
      28% { opacity: 0.45; }
      44% { transform: translateX(${nameTotalW + sheenW}px); opacity: 0; }
      100% { transform: translateX(${nameTotalW + sheenW}px); opacity: 0; }
    }
    .rail-spark {
      animation: sparkZip 6s ease-in-out infinite;
    }
    @keyframes sparkZip {
      0%, 15% { transform: translateX(-48px); opacity: 0; }
      22% { opacity: 1; }
      48% { transform: translateX(${railW + 48}px); opacity: 0.9; }
      52%, 100% { transform: translateX(${railW + 48}px); opacity: 0; }
    }
    .blink {
      animation: cur 1.1s steps(2, start) infinite;
    }
    @keyframes cur {
      to { opacity: 0; }
    }
    .eq-bar {
      animation: eqPulse 1.4s ease-in-out infinite alternate;
    }
    @keyframes eqPulse {
      0% { transform: scaleY(0.32); }
      100% { transform: scaleY(1); }
    }
  `;

  const frameX = avatarX0 - 10;
  const frameY = avatarY0 - 24;
  const frameW = avatarW + 20;
  const frameH = avatarH + 34;

  const body = `
    <!-- Avatar hardware frame -->
    <rect x="${frameX}" y="${frameY}" width="${frameW.toFixed(1)}" height="${frameH.toFixed(1)}" rx="10" fill="${palette.surface}" stroke="${palette.border}" stroke-width="1.2"/>
    <circle class="rec-dot" cx="${avatarX0 + 5}" cy="${avatarY0 - 11}" r="3.2" fill="${palette.accent}"/>
    <text x="${avatarX0 + 14}" y="${avatarY0 - 7.5}" font-size="9.5" font-weight="700" fill="${palette.accent}">${recLabel}</text>
    <text x="${(avatarX0 + avatarW).toFixed(1)}" y="${avatarY0 - 7.5}" text-anchor="end" font-size="9.5" font-weight="700" class="muted">${camLabel}</text>

    <!-- Monochrome 40x40 portrait + red biometric scanline + target lock-on -->
    <g clip-path="url(#avatarClip)">
      ${avatarRects.join('')}
      <rect class="scan-beam transient-fx" opacity="0" x="${avatarX0}" y="${avatarY0}" width="${avatarW.toFixed(1)}" height="14" fill="url(#scanGrad)"/>
      <g class="face-lock transient-fx" opacity="0" style="transform-origin:${lockCx.toFixed(1)}px ${lockCy.toFixed(1)}px" fill="none" stroke="${palette.accent}" stroke-width="1.4" stroke-linecap="square">
        <path d="M${(lockCx - 24).toFixed(1)} ${(lockCy - 14).toFixed(1)} V${(lockCy - 24).toFixed(1)} H${(lockCx - 14).toFixed(1)}"/>
        <path d="M${(lockCx + 14).toFixed(1)} ${(lockCy - 24).toFixed(1)} H${(lockCx + 24).toFixed(1)} V${(lockCy - 14).toFixed(1)}"/>
        <path d="M${(lockCx - 24).toFixed(1)} ${(lockCy + 14).toFixed(1)} V${(lockCy + 24).toFixed(1)} H${(lockCx - 14).toFixed(1)}"/>
        <path d="M${(lockCx + 14).toFixed(1)} ${(lockCy + 24).toFixed(1)} H${(lockCx + 24).toFixed(1)} V${(lockCy + 14).toFixed(1)}"/>
        <path d="M${(lockCx - 6).toFixed(1)} ${lockCy.toFixed(1)} H${(lockCx + 6).toFixed(1)} M${lockCx.toFixed(1)} ${(lockCy - 6).toFixed(1)} V${(lockCy + 6).toFixed(1)}" stroke-width="1"/>
      </g>
    </g>

    <!-- Inner portrait registration ticks -->
    <g fill="none" stroke="${palette.borderStrong}" stroke-width="1.2">
      <path d="M${avatarX0 - 2} ${avatarY0 + 8} V${avatarY0 - 2} H${avatarX0 + 8}"/>
      <path d="M${(avatarX0 + avatarW - 8).toFixed(1)} ${avatarY0 - 2} H${(avatarX0 + avatarW + 2).toFixed(1)} V${avatarY0 + 8}"/>
      <path d="M${avatarX0 - 2} ${(avatarY0 + avatarH - 8).toFixed(1)} V${(avatarY0 + avatarH + 2).toFixed(1)} H${avatarX0 + 8}"/>
      <path d="M${(avatarX0 + avatarW - 8).toFixed(1)} ${(avatarY0 + avatarH + 2).toFixed(1)} H${(avatarX0 + avatarW + 2).toFixed(1)} V${(avatarY0 + avatarH - 8).toFixed(1)}"/>
    </g>

    <!-- Top meta bar -->
    <rect x="${nameX0}" y="47" width="6" height="6" rx="1.2" fill="${palette.accent}"/>
    <text x="${nameX0 + 13}" y="55" font-size="13" font-weight="700" class="fg">${escapeXml(handle)}</text>
    <text x="${width - 42}" y="55" text-anchor="end" font-size="11.5" font-weight="700" class="muted">${escapeXml(statusLine)}</text>

    <!-- Pixel name matrix + chromatic red glitch echo + sheen -->
    <g>${nameBgRects.join('')}</g>
    <g class="glitch-red transient-fx" opacity="0">${glitchRects.join('')}</g>
    <g>${nameLitRects.join('')}</g>
    <g clip-path="url(#nameClip)">
      <rect class="sheen transient-fx" opacity="0" x="${nameX0}" y="${nameY0}" width="${sheenW}" height="${nameTotalH.toFixed(1)}" fill="url(#sheenGrad)"/>
    </g>

    <!-- Role & location HUD underneath -->
    <text x="${nameX0}" y="294" font-size="18.5" font-weight="700" class="fg">${escapeXml(role)}</text>
    <line x1="${nameX0}" y1="316" x2="${width - 42}" y2="316" stroke="${palette.border}" stroke-width="1.2"/>
    <g clip-path="url(#railClip)">
      <rect class="rail-spark transient-fx" opacity="0" x="${nameX0}" y="315" width="44" height="2.2" fill="url(#sparkGrad)"/>
    </g>

    <g transform="translate(${nameX0}, 352)">
      <rect x="0" y="-14" width="8" height="8" rx="1.5" fill="${palette.accent}"/>
      <text x="16" y="-5" font-size="14" font-weight="700" class="fg">${escapeXml(location)}</text>
      <text x="108" y="-5" font-size="14" class="muted">${escapeXml(promptText)}</text>
      <rect class="blink" x="${108 + Math.round(promptText.length * 8.4) + 10}" y="-17" width="8" height="15" rx="1.5" fill="${palette.accent}"/>
    </g>

    <!-- Signal equalizer -->
    <g>${eqBars}</g>
  `;

  return wrapSvg({
    width,
    height,
    title: `${shortName} — ${role}`,
    palette,
    fontCss,
    extraCss,
    defs,
    body,
  });
}

// 2. About Card — git log --graph with branch spur & HEAD radar ping (1280x300)
async function renderAboutCard(config, palette) {
  const width = 1280;
  const height = 300;
  const commits = (config.about || []).slice(0, 4).map((c, idx) => ({
    ...c,
    hash: shortHash(`${c.date}:${c.message}`),
    isHead: idx === 0,
  }));

  const hudTag = '02 // GIT_LOG';
  const cmdText = '$ git log --graph --oneline --decorate -n 4';
  const syncLabel = `SYNCED · ${commits.length} COMMITS`;
  const usedChars =
    hudTag +
    cmdText +
    syncLabel +
    ' (HEAD -> main) *' +
    commits.map((c) => `${c.hash}${c.message}${c.date}`).join('');
  const fontCss = await buildFontFaceCss(usedChars, true);

  const startY = 104;
  const rowH = 46;
  const lineX = 58;
  const spurX = 78;
  const totalLineLen = (commits.length - 1) * rowH;
  const spurPath = `M${lineX} ${startY + 8} C${lineX} ${startY + 26} ${spurX} ${startY + 22} ${spurX} ${startY + 46} V${startY + rowH * 2 - 14} C${spurX} ${startY + rowH * 2 + 2} ${lineX} ${startY + rowH * 2 - 2} ${lineX} ${startY + rowH * 2 + 4}`;

  const rowsSvg = commits
    .map((c, i) => {
      const y = startY + i * rowH;
      const delay = (0.3 + i * 0.4).toFixed(2);
      const nodeFill = c.isHead ? palette.accent : palette.squares[3];
      const badge = c.isHead
        ? `<g>
            <rect x="174" y="${y - 10}" width="114" height="22" rx="4" fill="${palette.accentSoft}" stroke="${palette.accent}" stroke-width="1"/>
            <text x="231" y="${y + 5}" text-anchor="middle" font-size="11.5" font-weight="700" fill="${palette.accent}">HEAD -&gt; main</text>
          </g>`
        : '';
      const msgX = c.isHead ? 302 : 174;
      const pingRing = c.isHead
        ? `<rect class="head-ping transient-fx" opacity="0" x="${lineX - 6}" y="${y - 6}" width="12" height="12" rx="3" fill="none" stroke="${palette.accent}" stroke-width="1.5" style="transform-origin:${lineX}px ${y}px"/>`
        : '';
      const dateW = Math.max(76, String(c.date).length * 9 + 20);
      return `<g class="log-row anim-visible" style="animation-delay:${delay}s">
        ${pingRing}
        <rect x="${lineX - 6}" y="${y - 6}" width="12" height="12" rx="3" fill="${nodeFill}" stroke="${palette.bg}" stroke-width="2"/>
        ${i === 1 ? `<rect x="${spurX - 3.5}" y="${y - 3.5}" width="7" height="7" rx="2" fill="${palette.bg}" stroke="${palette.borderStrong}" stroke-width="1.5"/>` : ''}
        <text x="98" y="${y + 5}" font-size="13.5" font-weight="700" class="muted">${c.hash}</text>
        ${badge}
        <text x="${msgX}" y="${y + 5}" font-size="15" font-weight="${c.isHead ? '700' : '400'}" class="fg">${escapeXml(c.message)}</text>
        <rect x="${width - 42 - dateW}" y="${y - 11}" width="${dateW}" height="24" rx="4" fill="${palette.surface}" stroke="${palette.border}" stroke-width="1"/>
        <text x="${width - 42 - dateW / 2}" y="${y + 5}" text-anchor="middle" font-size="12" font-weight="700" class="muted">${escapeXml(c.date)}</text>
      </g>`;
    })
    .join('');

  const extraCss = `
    .branch-line {
      stroke-dasharray: ${totalLineLen};
      stroke-dashoffset: ${totalLineLen};
      animation: drawLine 12s ease-out infinite;
    }
    @keyframes drawLine {
      0%, 3% { stroke-dashoffset: ${totalLineLen}; }
      20%, 86% { stroke-dashoffset: 0; }
      95%, 100% { stroke-dashoffset: ${totalLineLen}; }
    }
    .branch-spur {
      stroke-dasharray: 160;
      stroke-dashoffset: 160;
      animation: drawSpur 12s ease-out infinite;
    }
    @keyframes drawSpur {
      0%, 6% { stroke-dashoffset: 160; }
      24%, 86% { stroke-dashoffset: 0; }
      95%, 100% { stroke-dashoffset: 160; }
    }
    .log-row {
      animation: rowIn 12s cubic-bezier(0.22, 1, 0.36, 1) infinite both;
    }
    @keyframes rowIn {
      0%, 2% { opacity: 0; transform: translateX(-10px); }
      10%, 86% { opacity: 1; transform: translateX(0); }
      95%, 100% { opacity: 0; transform: translateX(-6px); }
    }
    .head-ping {
      animation: ping 2.4s ease-out infinite;
    }
    @keyframes ping {
      0% { transform: scale(1); opacity: 0.9; }
      75%, 100% { transform: scale(2.4); opacity: 0; }
    }
    .git-pkt {
      animation: pktTravel 12s ease-in-out infinite;
    }
    @keyframes pktTravel {
      0%, 31% { transform: translateY(0); opacity: 0; }
      35% { opacity: 1; }
      54% { transform: translateY(${totalLineLen}px); opacity: 1; }
      59%, 100% { transform: translateY(${totalLineLen}px); opacity: 0; }
    }
    .sync-dot {
      animation: syncBreath 2.6s ease-in-out infinite;
    }
    @keyframes syncBreath {
      0%, 100% { opacity: 0.3; }
      50% { opacity: 0.95; }
    }
    .blink {
      animation: cur 1.1s steps(2, start) infinite;
    }
    @keyframes cur { to { opacity: 0; } }
  `;

  const body = `
    <text x="42" y="46" font-size="13" font-weight="700" class="muted">${escapeXml(hudTag)}</text>
    <text x="172" y="46" font-size="13.5" font-weight="700" class="fg">${escapeXml(cmdText)}</text>
    <rect class="blink" x="518" y="34" width="7.5" height="14" rx="1.2" fill="${palette.accent}"/>
    <rect class="sync-dot anim-visible" x="${width - 186}" y="38.5" width="6" height="6" rx="1.2" fill="${palette.squares[3]}"/>
    <text x="${width - 42}" y="46" text-anchor="end" font-size="11" font-weight="700" class="muted">${escapeXml(syncLabel)}</text>
    <line x1="42" y1="64" x2="${width - 42}" y2="64" stroke="${palette.border}" stroke-width="1.2"/>

    <line x1="${lineX}" y1="${startY}" x2="${lineX}" y2="${startY + totalLineLen}" stroke="${palette.border}" stroke-width="2.5" stroke-linecap="round"/>
    <path d="${spurPath}" fill="none" stroke="${palette.border}" stroke-width="2" stroke-linecap="round"/>
    <path class="branch-spur" d="${spurPath}" fill="none" stroke="${palette.borderStrong}" stroke-width="2" stroke-linecap="round"/>
    <line class="branch-line" x1="${lineX}" y1="${startY}" x2="${lineX}" y2="${startY + totalLineLen}" stroke="${palette.text}" stroke-width="2.5" stroke-linecap="round"/>
    <rect class="git-pkt transient-fx" opacity="0" x="${lineX - 3}" y="${startY - 3}" width="6" height="6" rx="1.5" fill="${palette.accent}" stroke="${palette.text}" stroke-width="0.8"/>
    ${rowsSvg}
  `;

  return wrapSvg({
    width,
    height,
    title: 'About — git log',
    palette,
    fontCss,
    extraCss,
    body,
  });
}

// 3. Stack Card — Mechanical Pixel Keycaps (1280x280)
async function renderStackCard(config, palette) {
  const width = 1280;
  const height = 280;
  const stack = (config.stack || []).slice(0, 16);
  const hudTag = '03 // ARSENAL';
  const meta = `${stack.length} modules · core marked`;
  const usedChars = `${hudTag}${meta}` + stack.map((s) => s.name).join('');
  const fontCss = await buildFontFaceCss(usedChars, true);

  const cols = 8;
  const tileW = 136;
  const tileH = 78;
  const gapX = 15;
  const gapY = 16;
  const x0 = 42;
  const y0 = 78;

  const tiles = stack
    .map((item, i) => {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const x = x0 + col * (tileW + gapX);
      const y = y0 + row * (tileH + gapY);
      const delay = (0.08 + i * 0.075).toFixed(3);
      const cx = x + tileW / 2;
      const isCore = Boolean(item.core);
      const snakeIdx = row === 0 ? col : (cols - 1 - col) + cols;
      const scanDelay = (4.1 + snakeIdx * 0.19).toFixed(3);
      const iconSvg = getIconMarkup(item.icon, palette.text, 24, Math.round(cx - 12), y + 15);
      const ledColor = isCore ? palette.accent : palette.squares[2];
      return `<g class="tile anim-visible" style="animation-delay:${delay}s; transform-origin:${cx}px ${y + tileH / 2}px">
        <rect x="${x}" y="${y + 3}" width="${tileW}" height="${tileH}" rx="10" fill="${palette.border}"/>
        <rect x="${x}" y="${y}" width="${tileW}" height="${tileH - 2}" rx="10" fill="${palette.surface}" stroke="${isCore ? palette.borderStrong : palette.border}" stroke-width="1.2"/>
        <rect x="${x + tileW - 14}" y="${y + 8}" width="5.5" height="5.5" rx="1.2" fill="${ledColor}"/>
        <g class="key-scan transient-fx" opacity="0" style="animation-delay:${scanDelay}s">
          <rect x="${x + 1}" y="${y + 1}" width="${tileW - 2}" height="${tileH - 4}" rx="9" fill="none" stroke="${isCore ? palette.accent : palette.borderStrong}" stroke-width="1.4"/>
          <rect x="${x + tileW - 14}" y="${y + 8}" width="5.5" height="5.5" rx="1.2" fill="${palette.accent}"/>
        </g>
        ${iconSvg}
        <text x="${cx}" y="${y + 61}" text-anchor="middle" font-size="11.5" font-weight="700" class="fg">${escapeXml(item.name)}</text>
      </g>`;
    })
    .join('');

  const extraCss = `
    .tile {
      animation: flipTile 12s cubic-bezier(0.22, 1, 0.36, 1) infinite both;
    }
    @keyframes flipTile {
      0%, 2% { opacity: 0; transform: translateY(8px) scaleY(0.4); }
      12%, 86% { opacity: 1; transform: translateY(0) scaleY(1); }
      95%, 100% { opacity: 0; transform: translateY(6px) scaleY(0.4); }
    }
    .key-scan {
      animation: keyWave 12s ease-out infinite;
    }
    @keyframes keyWave {
      0%, 2% { opacity: 0; }
      5% { opacity: 0.95; }
      12%, 100% { opacity: 0; }
    }
  `;

  const body = `
    <text x="42" y="45" font-size="13" font-weight="700" class="fg">${escapeXml(hudTag)}</text>
    <rect x="${width - 230}" y="37" width="6" height="6" rx="1.2" fill="${palette.accent}"/>
    <text x="${width - 42}" y="45" text-anchor="end" font-size="12" class="muted">${escapeXml(meta)}</text>
    <line x1="42" y1="60" x2="${width - 42}" y2="60" stroke="${palette.border}" stroke-width="1.2"/>
    ${tiles}
  `;

  return wrapSvg({
    width,
    height,
    title: 'Tech Stack',
    palette,
    fontCss,
    extraCss,
    body,
  });
}

// 4. Stats Card — Half width (630x320), monochrome block towers + signal-red peak cap
async function renderStatsCard(data, palette) {
  const width = 630;
  const height = 320;
  const s = data.stats;
  const items = [
    { label: 'COMMITS', value: s.commits },
    { label: 'PRs', value: s.prs },
    { label: 'ISSUES', value: s.issues },
    { label: 'STARS', value: s.stars },
    { label: 'REPOS', value: s.repos },
  ];

  const hudTag = '04 // TELEMETRY';
  const usedChars =
    `${hudTag}log scale1K100100Sample data` +
    items.map((i) => `${i.label}${i.value}`).join('');
  const fontCss = await buildFontFaceCss(usedChars, true);

  const maxLog = Math.max(...items.map((i) => Math.log10(i.value + 1)), 1);
  const maxBlocks = 10;
  const blockW = 66;
  const blockH = 12;
  const blockGap = 4;
  const colGap = 36;
  const x0 = 78;
  const baseY = 258;
  const chartW = items.length * blockW + (items.length - 1) * colGap;

  // Faint horizontal dashed scale axis
  const axisTicks = [
    { label: '1K', y: baseY - 10 * (blockH + blockGap) + 6 },
    { label: '100', y: baseY - 7 * (blockH + blockGap) + 6 },
    { label: '10', y: baseY - 4 * (blockH + blockGap) + 6 },
    { label: '0', y: baseY },
  ];
  const axisSvg = axisTicks
    .map(
      (t) => `<g>
        <text x="64" y="${t.y + 4}" text-anchor="end" font-size="9.5" class="muted">${t.label}</text>
        <line x1="72" y1="${t.y}" x2="${x0 + chartW + 8}" y2="${t.y}" stroke="${palette.border}" stroke-width="1" stroke-dasharray="3 4" opacity="0.65"/>
      </g>`
    )
    .join('');

  const towers = items
    .map((item, idx) => {
      const blocks =
        item.value === 0
          ? 0
          : Math.max(1, Math.round((Math.log10(item.value + 1) / maxLog) * maxBlocks));
      const x = x0 + idx * (blockW + colGap);
      const rects = [];
      for (let b = 0; b < maxBlocks; b++) {
        const y = baseY - (b + 1) * (blockH + blockGap);
        if (b < blocks) {
          const isTop = b === blocks - 1;
          const shadeIdx = Math.min(4, 1 + Math.floor((b / maxBlocks) * 3));
          const fill = isTop ? palette.accent : palette.squares[shadeIdx];
          const delay = (0.1 + idx * 0.14 + b * 0.055).toFixed(3);
          rects.push(
            `<rect class="blk anim-visible" x="${x}" y="${y}" width="${blockW}" height="${blockH}" rx="2.5" fill="${fill}" style="animation-delay:${delay}s"/>`
          );
          if (isTop) {
            const flashDelay = (4.8 + idx * 0.42).toFixed(2);
            rects.push(
              `<rect class="peak-flash transient-fx" opacity="0" x="${x}" y="${y}" width="${blockW}" height="${blockH}" rx="2.5" fill="${palette.text}" style="animation-delay:${flashDelay}s"/>`
            );
          }
        } else {
          rects.push(
            `<rect x="${x}" y="${y}" width="${blockW}" height="${blockH}" rx="2.5" fill="${palette.squares[0]}" opacity="0.38"/>`
          );
        }
      }
      const valY = baseY - blocks * (blockH + blockGap) - 10;
      const delayVal = (0.25 + idx * 0.14 + blocks * 0.05).toFixed(2);
      return `<g>
        ${rects.join('')}
        <text class="val-pop anim-visible fg" x="${x + blockW / 2}" y="${valY}" text-anchor="middle" font-size="16" font-weight="700" style="animation-delay:${delayVal}s">${item.value}</text>
        <text x="${x + blockW / 2}" y="${baseY + 24}" text-anchor="middle" font-size="11" font-weight="700" class="muted">${item.label}</text>
      </g>`;
    })
    .join('');

  const extraCss = `
    .blk {
      animation: dropIn 12s cubic-bezier(0.34, 1.25, 0.64, 1) infinite both;
    }
    @keyframes dropIn {
      0%, 2% { opacity: 0; transform: translateY(-26px); }
      11%, 86% { opacity: 1; transform: translateY(0); }
      95%, 100% { opacity: 0; transform: translateY(-10px); }
    }
    .val-pop {
      animation: fadeVal 12s ease-out infinite both;
    }
    @keyframes fadeVal {
      0%, 5% { opacity: 0; }
      14%, 86% { opacity: 1; }
      95%, 100% { opacity: 0; }
    }
    .peak-flash {
      animation: vuFlash 12s ease-out infinite;
    }
    @keyframes vuFlash {
      0%, 2% { opacity: 0; }
      5% { opacity: 0.55; }
      11%, 100% { opacity: 0; }
    }
    .stat-scan {
      animation: rulerScan 12s ease-in-out infinite;
    }
    @keyframes rulerScan {
      0%, 36% { transform: translateX(0); opacity: 0; }
      40% { opacity: 0.95; }
      64% { transform: translateX(${chartW - 18}px); opacity: 0.9; }
      68%, 100% { transform: translateX(${chartW - 18}px); opacity: 0; }
    }
  `;

  const body = `
    <text x="32" y="42" font-size="13" font-weight="700" class="fg">${escapeXml(hudTag)}</text>
    ${data.isSample ? sampleBadge(width - 120, 27, palette) : `<text x="${width - 32}" y="42" text-anchor="end" font-size="11.5" class="muted">log scale</text>`}
    <line x1="32" y1="56" x2="${width - 32}" y2="56" stroke="${palette.border}" stroke-width="1.2"/>
    ${axisSvg}
    ${towers}
    <rect class="stat-scan transient-fx" opacity="0" x="${x0}" y="${baseY + 2}" width="18" height="2.5" rx="1" fill="${palette.accent}"/>
  `;

  return wrapSvg({
    width,
    height,
    title: 'GitHub Stats',
    palette,
    fontCss,
    extraCss,
    body,
  });
}

// 5. Languages Card — Half width (630x320), monochrome 10x10 waffle grid
async function renderLanguagesCard(data, palette) {
  const width = 630;
  const height = 320;
  const langs = (data.languages || []).slice(0, 6);
  const hudTag = '05 // LANG_MATRIX';

  const rawSum = langs.reduce((s, l) => s + l.percent, 0) || 1;
  let remaining = 100;
  const normalized = langs.map((l, i) => {
    const pct =
      i === langs.length - 1
        ? Math.max(0, remaining)
        : Math.max(1, Math.round((l.percent / rawSum) * 100));
    remaining -= pct;
    return { ...l, pct };
  });

  // Strictly monochrome tiers for languages 1..6
  const langColors = [
    palette.squares[4],
    palette.squares[3],
    palette.squares[2],
    palette.squares[1],
    palette.borderStrong,
    palette.border,
  ];
  normalized.forEach((l, i) => {
    l.fill = langColors[i] || palette.squares[0];
  });

  const usedChars =
    `${hudTag}1 sq = 1%Sample data%0123456789.` + normalized.map((l) => `${l.name}${l.pct}%`).join('');
  const fontCss = await buildFontFaceCss(usedChars, true);

  const sq = 18;
  const gap = 3.5;
  const step = sq + gap;
  const gx0 = 36;
  const gy0 = 78;

  const cells = [];
  let ptr = 0;
  for (let idx = 0; idx < normalized.length; idx++) {
    const lang = normalized[idx];
    for (let k = 0; k < lang.pct && ptr < 100; k++, ptr++) {
      const r = Math.floor(ptr / 10);
      const c = ptr % 10;
      const x = (gx0 + c * step).toFixed(1);
      const y = (gy0 + r * step).toFixed(1);
      const delay = (0.04 + ptr * 0.015).toFixed(3);
      const leadStroke = ptr === 0 ? ` stroke="${palette.accent}" stroke-width="1.8"` : '';
      cells.push(
        `<rect x="${x}" y="${y}" width="${sq}" height="${sq}" rx="3.5" fill="${palette.squares[0]}" opacity="0.45"/>` +
        `<rect class="lg-px anim-visible" x="${x}" y="${y}" width="${sq}" height="${sq}" rx="3.5" fill="${lang.fill}"${leadStroke} style="animation-delay:${delay}s"/>`
      );
    }
  }

  const legendX = 282;
  const legendY = 96;
  const legendSvg = normalized
    .map((l, i) => {
      const y = legendY + i * 33;
      const delay = (0.2 + i * 0.11).toFixed(2);
      const isPrimary = i === 0;
      const filledDots = Math.max(1, Math.min(5, Math.round(l.pct / 10)));
      const miniBar = Array.from({ length: 5 }, (_, d) => {
        const bx = width - 98 + d * 7;
        return `<rect x="${bx}" y="${y - 8}" width="5" height="5" rx="1" fill="${d < filledDots ? palette.squares[4] : palette.squares[0]}"/>`;
      }).join('');
      const pingCx = (legendX + 24 + l.name.length * 8.6 + 8).toFixed(1);
      const pingCy = (y - 4.5).toFixed(1);
      return `<g class="lg-row anim-visible" style="animation-delay:${delay}s">
        <rect x="${legendX}" y="${y - 12}" width="14" height="14" rx="3" fill="${l.fill}"${isPrimary ? ` stroke="${palette.accent}" stroke-width="1.2"` : ''}/>
        <text x="${legendX + 24}" y="${y}" font-size="13.5" font-weight="700" class="fg">${escapeXml(l.name)}</text>
        ${isPrimary ? `<circle class="lang-ping transient-fx" opacity="0" cx="${pingCx}" cy="${pingCy}" r="2.6" fill="none" stroke="${palette.accent}" stroke-width="1.2" style="transform-origin:${pingCx}px ${pingCy}px"/><circle cx="${pingCx}" cy="${pingCy}" r="2.6" fill="${palette.accent}"/>` : ''}
        ${miniBar}
        <text x="${width - 34}" y="${y}" text-anchor="end" font-size="13" font-weight="700" class="muted">${l.pct}%</text>
      </g>`;
    })
    .join('');

  const gridTotalW = (10 * step - gap).toFixed(1);
  const gridTotalH = (10 * step - gap).toFixed(1);
  const defs = `
    <linearGradient id="waffleGrad" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="${palette.text}" stop-opacity="0"/>
      <stop offset="50%" stop-color="${palette.text}" stop-opacity="0.32"/>
      <stop offset="100%" stop-color="${palette.text}" stop-opacity="0"/>
    </linearGradient>
    <clipPath id="waffleClip">
      <rect x="${gx0}" y="${gy0}" width="${gridTotalW}" height="${gridTotalH}" rx="4"/>
    </clipPath>
  `;

  const extraCss = `
    .lg-px {
      animation: lgPop 12s cubic-bezier(0.22, 1, 0.36, 1) infinite both;
    }
    @keyframes lgPop {
      0%, 2% { opacity: 0; }
      10%, 86% { opacity: 1; }
      95%, 100% { opacity: 0; }
    }
    .lg-row {
      animation: lgRow 12s ease-out infinite both;
    }
    @keyframes lgRow {
      0%, 2% { opacity: 0; transform: translateX(8px); }
      12%, 86% { opacity: 1; transform: translateX(0); }
      95%, 100% { opacity: 0; transform: translateX(4px); }
    }
    .waffle-sweep {
      animation: wafSweep 12s ease-in-out infinite;
    }
    @keyframes wafSweep {
      0%, 35% { transform: translate(-110px, -40px) skewX(-22deg); opacity: 0; }
      40% { opacity: 0.9; }
      52% { transform: translate(310px, -40px) skewX(-22deg); opacity: 0.8; }
      55%, 100% { transform: translate(310px, -40px) skewX(-22deg); opacity: 0; }
    }
    .lang-ping {
      animation: lPing 3s ease-out infinite;
    }
    @keyframes lPing {
      0% { transform: scale(1); opacity: 0.85; }
      75%, 100% { transform: scale(2.8); opacity: 0; }
    }
  `;

  const body = `
    <text x="32" y="42" font-size="13" font-weight="700" class="fg">${escapeXml(hudTag)}</text>
    ${data.isSample ? sampleBadge(width - 120, 27, palette) : `<text x="${width - 32}" y="42" text-anchor="end" font-size="11.5" class="muted">1 sq = 1%</text>`}
    <line x1="32" y1="56" x2="${width - 32}" y2="56" stroke="${palette.border}" stroke-width="1.2"/>
    ${cells.join('')}
    <g clip-path="url(#waffleClip)">
      <rect class="waffle-sweep transient-fx" opacity="0" x="${gx0}" y="${gy0 - 10}" width="64" height="${(Number(gridTotalH) + 30).toFixed(1)}" fill="url(#waffleGrad)"/>
    </g>
    ${legendSvg}
  `;

  return wrapSvg({
    width,
    height,
    title: 'Languages',
    palette,
    fontCss,
    extraCss,
    defs,
    body,
  });
}

// 6. Streak Card (1280x295) — Monochrome calendar + Signal-Red Longest Streak Ignition
async function renderStreakCard(data, palette) {
  const width = 1280;
  const height = 295;
  const cal = data.calendar;
  const { current, longest } = cal.streaks;
  const totalStr = cal.totalContributions.toLocaleString('en-US');
  const curRange = current.start ? `${formatDateShort(current.start)} – ${formatDateShort(current.end)}` : '—';
  const longRange = longest.start ? `${formatDateShort(longest.start)} – ${formatDateShort(longest.end)}` : '—';

  const hudTag = '06 // ACTIVITY_STREAM';
  const legendText = 'LESSMOREPEAK STREAK';
  const usedChars = `${hudTag}${legendText}Sample dataTOTALCURRENTLONGESTdays${totalStr}${current.length}${longest.length}${curRange}${longRange}–—`;
  const fontCss = await buildFontFaceCss(usedChars, true);

  const sq = 13;
  const gap = 3;
  const step = sq + gap;
  const gx0 = 42;
  const gy0 = 92;

  const rects = [];
  let streakDayIdx = 0;

  for (let w = 0; w < cal.weeks.length; w++) {
    const week = cal.weeks[w];
    for (let d = 0; d < week.length; d++) {
      const day = week[d];
      const x = gx0 + w * step;
      const y = gy0 + d * step;
      const inLongest =
        longest.start && longest.end && day.date >= longest.start && day.date <= longest.end;
      const baseFill = palette.squares[day.level] || palette.squares[0];
      if (inLongest) {
        const delay = (0.35 + streakDayIdx * 0.08).toFixed(2);
        const sparkDelay = (5.2 + streakDayIdx * 0.14).toFixed(2);
        streakDayIdx += 1;
        rects.push(
          `<rect x="${x}" y="${y}" width="${sq}" height="${sq}" rx="2.5" fill="${baseFill}"/>` +
          `<rect class="stk-hl anim-visible" x="${x}" y="${y}" width="${sq}" height="${sq}" rx="2.5" fill="${palette.accent}" stroke="${palette.text}" stroke-width="0.9" style="animation-delay:${delay}s"/>` +
          `<rect class="stk-spark transient-fx" opacity="0" x="${x}" y="${y}" width="${sq}" height="${sq}" rx="2.5" fill="${palette.text}" style="animation-delay:${sparkDelay}s"/>`
        );
      } else {
        const delay = (0.02 + w * 0.015).toFixed(3);
        rects.push(
          `<rect class="cal-px anim-visible" x="${x}" y="${y}" width="${sq}" height="${sq}" rx="2.5" fill="${baseFill}" style="animation-delay:${delay}s"/>`
        );
      }
    }
  }

  // Monochrome legend + Red Peak Streak key
  const legY = 232;
  const legendSwatches = [0, 1, 2, 3, 4]
    .map(
      (i) =>
        `<rect x="${80 + i * 16}" y="${legY - 9}" width="11" height="11" rx="2" fill="${palette.squares[i]}"/>`
    )
    .join('');

  const statX = 930;
  const extraCss = `
    .cal-px {
      animation: calIn 12s ease-out infinite both;
    }
    @keyframes calIn {
      0%, 2% { opacity: 0.15; }
      12%, 86% { opacity: 1; }
      95%, 100% { opacity: 0.15; }
    }
    .stk-hl {
      animation: stkGlow 12s ease-out infinite both;
    }
    @keyframes stkGlow {
      0%, 8% { opacity: 0; }
      18%, 86% { opacity: 1; }
      95%, 100% { opacity: 0; }
    }
    .stk-spark {
      animation: stkCombo 12s ease-out infinite;
    }
    @keyframes stkCombo {
      0%, 1% { opacity: 0; }
      3% { opacity: 0.72; }
      9%, 100% { opacity: 0; }
    }
    .stk-badge-pulse {
      animation: stkBeat 2.4s ease-in-out infinite;
    }
    @keyframes stkBeat {
      0%, 100% { transform: scale(1); opacity: 1; }
      50% { transform: scale(1.28); opacity: 0.72; }
    }
  `;

  const body = `
    <text x="42" y="44" font-size="13" font-weight="700" class="fg">${escapeXml(hudTag)}</text>
    ${data.isSample ? sampleBadge(width - 130, 29, palette) : ''}
    <line x1="42" y1="60" x2="${width - 42}" y2="60" stroke="${palette.border}" stroke-width="1.2"/>

    <g>${rects.join('')}</g>

    <!-- Calendar scale legend -->
    <g>
      <text x="42" y="${legY}" font-size="10" font-weight="700" class="muted">LESS</text>
      ${legendSwatches}
      <text x="164" y="${legY}" font-size="10" font-weight="700" class="muted">MORE</text>
      <rect x="220" y="${legY - 9}" width="11" height="11" rx="2" fill="${palette.accent}"/>
      <text x="237" y="${legY}" font-size="10" font-weight="700" fill="${palette.accent}">PEAK STREAK</text>
    </g>

    <line x1="${statX - 24}" y1="84" x2="${statX - 24}" y2="252" stroke="${palette.border}" stroke-width="1.2"/>

    <text x="${statX}" y="106" font-size="11" font-weight="700" class="muted">TOTAL CONTRIBUTIONS</text>
    <text x="${statX}" y="134" font-size="28" font-weight="700" class="fg">${escapeXml(totalStr)}</text>

    <text x="${statX}" y="172" font-size="11" font-weight="700" class="muted">CURRENT STREAK</text>
    <text x="${statX}" y="194" font-size="18" font-weight="700" class="fg">${current.length} days</text>
    <text x="${statX + 104}" y="194" font-size="12" class="muted">${escapeXml(curRange)}</text>

    <rect class="stk-badge-pulse anim-visible" x="${statX}" y="216" width="7" height="7" rx="1.5" fill="${palette.accent}" style="transform-origin:${statX + 3.5}px 219.5px"/>
    <text x="${statX + 14}" y="224" font-size="11" font-weight="700" fill="${palette.accent}">LONGEST STREAK</text>
    <text x="${statX}" y="248" font-size="18" font-weight="700" fill="${palette.accent}">${longest.length} days</text>
    <text x="${statX + 104}" y="248" font-size="12" class="muted">${escapeXml(longRange)}</text>
  `;

  return wrapSvg({
    width,
    height,
    title: 'Contribution Streak',
    palette,
    fontCss,
    extraCss,
    body,
  });
}

// 7a. Projects Heading Card (1280x74)
async function renderProjectsHeadingCard(palette) {
  const width = 1280;
  const height = 74;
  const title = '07 // PINNED_BUILDS';
  const sub = 'click any build to inspect →';
  const fontCss = await buildFontFaceCss(title + sub, true);

  const extraCss = `
    .bar-px { animation: barPop 12s ease-out infinite both; }
    @keyframes barPop {
      0%, 2% { opacity: 0.25; }
      12%, 86% { opacity: 1; }
      95%, 100% { opacity: 0.25; }
    }
    .active-pip { animation: pipBlink 1.8s steps(2, start) infinite; }
    @keyframes pipBlink {
      0%, 55% { opacity: 1; }
      56%, 100% { opacity: 0.25; }
    }
  `;

  const dots = [0, 1, 2, 3, 4]
    .map((i) => {
      const isActive = i === 4;
      const fill = isActive ? palette.accent : palette.squares[Math.min(4, i + 1)];
      const cls = isActive ? 'active-pip' : 'bar-px anim-visible';
      return `<rect class="${cls}" x="${42 + i * 16}" y="31" width="11" height="11" rx="2.5" fill="${fill}" style="animation-delay:${(i * 0.1).toFixed(2)}s"/>`;
    })
    .join('');

  const body = `
    ${dots}
    <text x="134" y="42" font-size="14.5" font-weight="700" class="fg">${escapeXml(title)}</text>
    <text x="${width - 42}" y="42" text-anchor="end" font-size="12" class="muted">${escapeXml(sub)}</text>
  `;

  return wrapSvg({
    width,
    height,
    title: 'Pinned Projects',
    palette,
    fontCss,
    extraCss,
    body,
  });
}

// 7b. Individual Project Card — Half width (630x210)
async function renderProjectCard(project, index, palette) {
  const width = 630;
  const height = 210;
  const serial = `BUILD_0${index + 1}`;
  const lines = wrapText(project.description, 56, 2);
  const tags = (project.tags || []).slice(0, 3);
  const usedChars = `${serial}${project.name}${lines.join('')}${project.language}${tags.join('')}↗`;
  const fontCss = await buildFontFaceCss(usedChars, true);

  let tagX = 32;
  const tagY = 164;
  const tagsSvg = tags
    .map((t, i) => {
      const tw = Math.max(54, t.length * 8 + 20);
      const html = `<g class="tg anim-visible" style="animation-delay:${(0.2 + i * 0.12).toFixed(2)}s">
        <rect x="${tagX}" y="${tagY - 14}" width="${tw}" height="24" rx="5" fill="${palette.surface}" stroke="${palette.border}" stroke-width="1"/>
        <text x="${tagX + tw / 2}" y="${tagY + 2}" text-anchor="middle" font-size="11" font-weight="700" class="muted">${escapeXml(t)}</text>
      </g>`;
      tagX += tw + 10;
      return html;
    })
    .join('');

  const extraCss = `
    .pj-bar { animation: pjGrow 12s ease-out infinite both; }
    @keyframes pjGrow {
      0%, 2% { opacity: 0.25; }
      14%, 86% { opacity: 1; }
      95%, 100% { opacity: 0.25; }
    }
    .pj-eq { animation: pjWave 2.8s ease-in-out infinite; }
    @keyframes pjWave {
      0%, 100% { opacity: 0.3; }
      40% { opacity: 1; }
    }
    .card-sheen { animation: cSheen 12s ease-in-out infinite; }
    @keyframes cSheen {
      0%, 28% { transform: translateX(-140px) skewX(-20deg); opacity: 0; }
      34% { opacity: 1; }
      46% { transform: translateX(${width + 140}px) skewX(-20deg); opacity: 0.85; }
      50%, 100% { transform: translateX(${width + 140}px) skewX(-20deg); opacity: 0; }
    }
    .pj-pip { animation: pipPulse 2.2s ease-in-out infinite; }
    @keyframes pipPulse {
      0%, 100% { opacity: 1; }
      50% { opacity: 0.35; }
    }
    .pj-arrow { animation: arrNudge 3s ease-in-out infinite; }
    @keyframes arrNudge {
      0%, 70%, 100% { transform: translate(0, 0); }
      85% { transform: translate(2px, -2px); }
    }
    .tg { animation: tgIn 12s ease-out infinite both; }
    @keyframes tgIn {
      0%, 3% { opacity: 0; }
      14%, 86% { opacity: 1; }
      95%, 100% { opacity: 0; }
    }
  `;

  const monoSquares = [0, 1, 2]
    .map(
      (i) =>
        `<rect class="pj-eq anim-visible" x="${108 + i * 13}" y="27" width="9" height="9" rx="2" fill="${palette.squares[1 + i]}" style="animation-delay:${(index * 0.25 + i * 0.22).toFixed(2)}s"/>`
    )
    .join('');

  // Sparse red: accent dot only for primary C# builds
  const isAccentLang = String(project.language || '').toUpperCase() === 'C#';
  const langDotColor = isAccentLang ? palette.accent : palette.squares[3];

  const defs = `
    <linearGradient id="projSheenGrad" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="${palette.text}" stop-opacity="0"/>
      <stop offset="50%" stop-color="${palette.text}" stop-opacity="0.08"/>
      <stop offset="100%" stop-color="${palette.text}" stop-opacity="0"/>
    </linearGradient>
  `;

  const body = `
    <g clip-path="url(#cardClip)">
      <rect class="card-sheen transient-fx" opacity="0" x="0" y="-10" width="90" height="${height + 20}" fill="url(#projSheenGrad)" style="animation-delay:${(index * 0.8).toFixed(2)}s"/>
    </g>
    <rect x="32" y="21" width="66" height="20" rx="4" fill="${palette.surface}" stroke="${palette.border}" stroke-width="1"/>
    <text x="65" y="34.5" text-anchor="middle" font-size="9.5" font-weight="700" class="muted">${serial}</text>
    ${monoSquares}
    <rect class="pj-pip anim-visible" x="147" y="27" width="9" height="9" rx="2" fill="${palette.accent}" style="animation-delay:${(index * 0.35).toFixed(2)}s"/>

    <text class="pj-arrow muted" x="${width - 32}" y="38" text-anchor="end" font-size="14" font-weight="700">↗</text>

    <line x1="32" y1="52" x2="${width - 32}" y2="52" stroke="${palette.border}" stroke-width="1"/>
    <text x="32" y="80" font-size="19" font-weight="700" class="fg">${escapeXml(project.name)}</text>
    <text x="32" y="108" font-size="13.5" class="muted">${escapeXml(lines[0] || '')}</text>
    <text x="32" y="128" font-size="13.5" class="muted">${escapeXml(lines[1] || '')}</text>
    ${tagsSvg}
    <g transform="translate(${width - 32}, ${tagY + 2})">
      <text text-anchor="end" font-size="12.5" font-weight="700" class="fg">${escapeXml(project.language || '')}</text>
      <circle cx="${-((project.language || '').length * 8 + 14)}" cy="-4" r="4.5" fill="${langDotColor}"/>
    </g>
  `;

  return wrapSvg({
    width,
    height,
    title: project.name,
    palette,
    fontCss,
    extraCss,
    defs,
    body,
  });
}

// 8. Link Button Card — Hardware Keycap Silhouette (296x112)
async function renderLinkCard(link, index, palette) {
  const width = 296;
  const height = 112;
  const usedChars = `${link.label}${link.handle || ''}↗`;
  const fontCss = await buildFontFaceCss(usedChars, true);

  const iconSvg = getIconMarkup(link.icon, palette.text, 24, 34, 42);
  const extraCss = `
    .lk-led { animation: lkSeq 4s ease-in-out infinite; }
    @keyframes lkSeq {
      0%, 100% { opacity: 0.25; }
      20%, 38% { opacity: 1; }
    }
    .lk-cap { animation: lkPress 4s ease-in-out infinite; }
    @keyframes lkPress {
      0%, 16%, 42%, 100% { transform: translateY(0); }
      22%, 34% { transform: translateY(1.8px); }
    }
  `;

  const body = `
    <!-- Keycap bevel plate -->
    <rect x="10" y="13" width="${width - 20}" height="${height - 22}" rx="10" fill="${palette.border}"/>
    <g class="lk-cap anim-visible" style="animation-delay:${(index * 0.9).toFixed(2)}s">
      <rect x="10" y="9" width="${width - 20}" height="${height - 22}" rx="10" fill="${palette.surface}" stroke="${palette.borderStrong}" stroke-width="1"/>

      <!-- Icon socket -->
      <rect x="24" y="30" width="44" height="48" rx="8" fill="${palette.bg}" stroke="${palette.border}" stroke-width="1"/>
      ${iconSvg}

      <text x="82" y="49" font-size="16.5" font-weight="700" class="fg">${escapeXml(link.label)}</text>
      <text x="82" y="69" font-size="11.5" class="muted">${escapeXml(link.handle || '')}</text>

      <!-- Signal-red sequential LED -->
      <rect class="lk-led anim-visible" x="${width - 30}" y="22" width="6" height="6" rx="1.2" fill="${palette.accent}" style="animation-delay:${(index * 0.9).toFixed(2)}s"/>
      <text x="${width - 24}" y="${height - 22}" text-anchor="end" font-size="13" font-weight="700" class="muted">↗</text>
    </g>
  `;

  return wrapSvg({
    width,
    height,
    title: link.label,
    palette,
    fontCss,
    extraCss,
    body,
  });
}

// 9. Footer Card (1280x92) — Progress bar with moving red lead square + checkmark
async function renderFooterCard(palette) {
  const width = 1280;
  const height = 92;
  const cmd = 'git push origin main';
  const right = 'Everything up-to-date';
  const fontCss = await buildFontFaceCss(`$${cmd}${right}`, true);

  const count = 28;
  const sq = 16;
  const gap = 6;
  const step = sq + gap;
  const startX = 330;
  const y = 38;

  const bar = Array.from({ length: count }, (_, i) => {
    const delay = (0.1 + i * 0.065).toFixed(3);
    const shade = palette.squares[Math.min(4, 1 + Math.floor((i / count) * 3))];
    return (
      `<rect x="${startX + i * step}" y="${y}" width="${sq}" height="${sq}" rx="3" fill="${palette.squares[0]}"/>` +
      `<rect class="ft-px anim-visible" x="${startX + i * step}" y="${y}" width="${sq}" height="${sq}" rx="3" fill="${shade}" style="animation-delay:${delay}s"/>`
    );
  }).join('');

  const travelX = (count - 1) * step;
  const barTotalW = count * step - gap;
  const defs = `
    <linearGradient id="ftSheenGrad" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="${palette.text}" stop-opacity="0"/>
      <stop offset="50%" stop-color="${palette.text}" stop-opacity="0.5"/>
      <stop offset="100%" stop-color="${palette.text}" stop-opacity="0"/>
    </linearGradient>
    <clipPath id="ftBarClip">
      <rect x="${startX}" y="${y}" width="${barTotalW}" height="${sq}" rx="3"/>
    </clipPath>
  `;
  const extraCss = `
    .ft-px { animation: ftFill 12s ease-out infinite both; }
    @keyframes ftFill {
      0%, 2% { opacity: 0; }
      8%, 86% { opacity: 1; }
      95%, 100% { opacity: 0; }
    }
    .ft-head { animation: ftRide 12s linear infinite; }
    @keyframes ftRide {
      0%, 1% { transform: translateX(0); opacity: 0; }
      3% { opacity: 1; }
      20% { transform: translateX(${travelX}px); opacity: 1; }
      24%, 100% { transform: translateX(${travelX}px); opacity: 0; }
    }
    .ft-sheen { animation: ftSweep 12s ease-in-out infinite; }
    @keyframes ftSweep {
      0%, 51% { transform: translateX(-80px); opacity: 0; }
      56% { opacity: 0.9; }
      66% { transform: translateX(${barTotalW + 80}px); opacity: 0.85; }
      69%, 100% { transform: translateX(${barTotalW + 80}px); opacity: 0; }
    }
    .ft-done { animation: ftText 12s ease-out infinite both; }
    @keyframes ftText {
      0%, 18% { opacity: 0; }
      25%, 86% { opacity: 1; }
      95%, 100% { opacity: 0; }
    }
    .ft-ring { animation: ftPing 3s ease-out infinite; }
    @keyframes ftPing {
      0%, 25% { transform: scale(1); opacity: 0; }
      35% { opacity: 0.75; }
      85%, 100% { transform: scale(1.9); opacity: 0; }
    }
  `;

  const body = `
    <text x="42" y="51" font-size="14.5" font-weight="700" fill="${palette.accent}">$</text>
    <text x="58" y="51" font-size="14.5" font-weight="700" class="fg">${escapeXml(cmd)}</text>
    ${bar}
    <g clip-path="url(#ftBarClip)">
      <rect class="ft-sheen transient-fx" opacity="0" x="${startX}" y="${y}" width="60" height="${sq}" fill="url(#ftSheenGrad)"/>
    </g>
    <rect class="ft-head transient-fx" opacity="0" x="${startX}" y="${y}" width="${sq}" height="${sq}" rx="3" fill="${palette.accent}"/>
    <g class="ft-done anim-visible">
      <rect class="ft-ring transient-fx" opacity="0" x="${width - 238}" y="38" width="16" height="16" rx="3" fill="none" stroke="${palette.accent}" stroke-width="1.3" style="transform-origin:${width - 230}px 46px"/>
      <rect x="${width - 238}" y="38" width="16" height="16" rx="3" fill="${palette.accent}"/>
      <path d="M${width - 234} 46 l3 3 l5.5 -6" fill="none" stroke="${palette.bg}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
      <text x="${width - 42}" y="51" text-anchor="end" font-size="14" font-weight="700" class="fg">${escapeXml(right)}</text>
    </g>
  `;

  return wrapSvg({
    width,
    height,
    title: 'git push origin main — Everything up-to-date',
    palette,
    fontCss,
    extraCss,
    defs,
    body,
  });
}

function pictureTag(name, alt, width) {
  return `<picture>
  <source media="(prefers-color-scheme: dark)" srcset="profile/cards/${name}-dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="profile/cards/${name}-light.svg" />
  <img alt="${escapeXml(alt)}" src="profile/cards/${name}-light.svg" width="${width}" />
</picture>`;
}

function linkedPicture(name, alt, width, url) {
  return `<a href="${escapeXml(url)}">${pictureTag(name, alt, width)}</a>`;
}

function buildReadme(config) {
  const projects = (config.projects || []).slice(0, 4);
  const links = (config.links || []).slice(0, 4);

  const projectRows = [];
  for (let i = 0; i < projects.length; i += 2) {
    const a = projects[i];
    const b = projects[i + 1];
    projectRows.push(
      `<p align="center">\n  ${linkedPicture(`project-${i + 1}`, `${a.name}: ${a.description}`, '49%', a.url)}${
        b ? `\n  &nbsp;\n  ${linkedPicture(`project-${i + 2}`, `${b.name}: ${b.description}`, '49%', b.url)}` : ''
      }\n</p>`
    );
  }

  const linkRow = links
    .map((l, i) => `  ${linkedPicture(`link-${i + 1}`, `${l.label} (${l.handle || l.url})`, '23%', l.url)}`)
    .join('\n  &nbsp;\n');

  return `<p align="center">
  ${pictureTag('header', `${config.shortName} — ${config.role}`, '100%')}
</p>

<p align="center">
  ${pictureTag('about', `About ${config.shortName} as git log`, '100%')}
</p>

<p align="center">
  ${pictureTag('stack', 'Tech stack and tools', '100%')}
</p>

<p align="center">
  ${pictureTag('stats', 'GitHub stats towers', '49%')}
  &nbsp;
  ${pictureTag('languages', 'Top languages grid', '49%')}
</p>

<p align="center">
  ${pictureTag('streak', 'GitHub contribution calendar and streaks', '100%')}
</p>

<p align="center">
  ${pictureTag('projects-heading', 'Pinned projects heading', '100%')}
</p>

${projectRows.join('\n\n')}

<p align="center">
${linkRow}
</p>

<p align="center">
  ${pictureTag('footer', 'git push origin main — Everything up-to-date', '100%')}
</p>
`;
}

async function main() {
  fontRegularBuf = await fs.readFile(FONT_REGULAR_PATH);
  fontBoldBuf = await fs.readFile(FONT_BOLD_PATH);

  const config = JSON.parse(await fs.readFile(CONFIG_PATH, 'utf8'));

  let data;
  try {
    data = JSON.parse(await fs.readFile(DATA_PATH, 'utf8'));
    console.log(`Loaded fetched GitHub data from ${path.relative(ROOT, DATA_PATH)}`);
  } catch {
    console.log('No fetched profile/data/github.json found; rendering with labeled sample data.');
    data = generateSampleData(config.username);
  }

  const avatarPath = path.resolve(ROOT, config.avatar || 'profile/avatar.jpg');
  const avatarGrid = await buildAvatarMatrix(avatarPath);

  await fs.mkdir(CARDS_DIR, { recursive: true });

  const written = [];
  for (const mode of ['light', 'dark']) {
    const palette = config.theme[mode];
    const tasks = [
      ['header', renderHeaderCard(config, palette, mode, avatarGrid)],
      ['about', renderAboutCard(config, palette)],
      ['stack', renderStackCard(config, palette)],
      ['stats', renderStatsCard(data, palette)],
      ['languages', renderLanguagesCard(data, palette)],
      ['streak', renderStreakCard(data, palette)],
      ['projects-heading', renderProjectsHeadingCard(palette)],
      ['footer', renderFooterCard(palette)],
    ];

    (config.projects || []).slice(0, 4).forEach((p, i) => {
      tasks.push([`project-${i + 1}`, renderProjectCard(p, i, palette)]);
    });

    (config.links || []).slice(0, 4).forEach((l, i) => {
      tasks.push([`link-${i + 1}`, renderLinkCard(l, i, palette)]);
    });

    for (const [name, promise] of tasks) {
      const svg = await promise;
      const outPath = path.join(CARDS_DIR, `${name}-${mode}.svg`);
      await fs.writeFile(outPath, svg, 'utf8');
      written.push(`${name}-${mode}.svg`);
    }
  }

  await fs.writeFile(README_PATH, buildReadme(config), 'utf8');
  console.log(`Rendered ${written.length} SVG cards to profile/cards/ and updated README.md (sample=${data.isSample}).`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
