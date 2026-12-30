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

// Chunky bold arcade pixel font (2px-thick stems, 7 rows tall, variable width)
const PIXEL_FONT_CHUNKY = {
  A: ['0011100', '0111110', '1100011', '1111111', '1111111', '1100011', '1100011'],
  B: ['1111100', '1111110', '1100011', '1111110', '1100011', '1111110', '1111100'],
  C: ['0111110', '1111111', '1100000', '1100000', '1100000', '1111111', '0111110'],
  D: ['1111100', '1111110', '1100011', '1100011', '1100011', '1111110', '1111100'],
  E: ['111111', '111111', '110000', '111110', '110000', '111111', '111111'],
  F: ['111111', '111111', '110000', '111110', '110000', '110000', '110000'],
  G: ['0111110', '1111111', '1100000', '1101111', '1100011', '1111111', '0111110'],
  H: ['1100011', '1100011', '1100011', '1111111', '1100011', '1100011', '1100011'],
  I: ['11111', '11111', '00110', '00110', '00110', '11111', '11111'],
  J: ['001111', '001111', '000011', '000011', '110011', '111111', '011110'],
  K: ['1100011', '1100110', '1101100', '1111000', '1101100', '1100110', '1100011'],
  L: ['110000', '110000', '110000', '110000', '110000', '111111', '111111'],
  M: ['1100011', '1110111', '1111111', '1101011', '1100011', '1100011', '1100011'],
  N: ['1100011', '1110011', '1111011', '1101111', '1100111', '1100011', '1100011'],
  O: ['0111110', '1111111', '1100011', '1100011', '1100011', '1111111', '0111110'],
  P: ['1111100', '1111110', '1100011', '1111110', '1100000', '1100000', '1100000'],
  Q: ['0111110', '1111111', '1100011', '1100011', '1101011', '1111110', '0111101'],
  R: ['1111100', '1111110', '1100011', '1111110', '1101100', '1100110', '1100011'],
  S: ['0111110', '1111111', '1100000', '0111110', '0000011', '1111111', '0111110'],
  T: ['1111111', '1111111', '0011100', '0011100', '0011100', '0011100', '0011100'],
  U: ['1100011', '1100011', '1100011', '1100011', '1100011', '1111111', '0111110'],
  V: ['1100011', '1100011', '1100011', '1100011', '0110110', '0011100', '0001000'],
  W: ['1100011', '1100011', '1100011', '1101011', '1111111', '1110111', '1100011'],
  X: ['1100011', '1100011', '0110110', '0011100', '0110110', '1100011', '1100011'],
  Y: ['1100011', '1100011', '0110110', '0011100', '0011100', '0011100', '0011100'],
  Z: ['1111111', '1111111', '0001110', '0011100', '0111000', '1111111', '1111111'],
  '0': ['011110', '111111', '110111', '111111', '111011', '111111', '011110'],
  '1': ['001100', '011100', '111100', '001100', '001100', '111111', '111111'],
  '2': ['011110', '111111', '000011', '011110', '110000', '111111', '111111'],
  '3': ['111110', '111111', '000011', '011110', '000011', '111111', '111110'],
  '4': ['110011', '110011', '110011', '111111', '000011', '000011', '000011'],
  '5': ['111111', '111111', '110000', '111110', '000011', '111111', '111110'],
  '6': ['011110', '111111', '110000', '111110', '110011', '111111', '011110'],
  '7': ['111111', '111111', '000110', '001100', '011000', '011000', '011000'],
  '8': ['011110', '111111', '110011', '011110', '110011', '111111', '011110'],
  '9': ['011110', '111111', '110011', '011111', '000011', '111111', '011110'],
  ' ': ['000', '000', '000', '000', '000', '000', '000'],
  '-': ['00000', '00000', '00000', '11111', '00000', '00000', '00000'],
  '.': ['00', '00', '00', '00', '00', '11', '11'],
};

function renderPixelHeart(x, y, s, fill, cls = '') {
  const map = ['01010', '11111', '11111', '01110', '00100'];
  const rects = [];
  for (let r = 0; r < map.length; r++) {
    for (let c = 0; c < map[r].length; c++) {
      if (map[r][c] === '1') {
        rects.push(`<rect x="${(x + c * s).toFixed(1)}" y="${(y + r * s).toFixed(1)}" width="${s}" height="${s}" rx="0" fill="${fill}"/>`);
      }
    }
  }
  return `<g${cls ? ` class="${cls}"` : ''}>${rects.join('')}</g>`;
}

function renderSprite(x, y, s, rows, colorMap, cls = '', extra = '') {
  const rects = [];
  for (let r = 0; r < rows.length; r++) {
    const row = rows[r];
    for (let c = 0; c < row.length; c++) {
      const ch = row[c];
      const fill = colorMap[ch];
      if (!fill) continue;
      rects.push(`<rect x="${(x + c * s).toFixed(1)}" y="${(y + r * s).toFixed(1)}" width="${s}" height="${s}" rx="0" fill="${fill}"/>`);
    }
  }
  return `<g${cls ? ` class="${cls}"` : ''}${extra}>${rects.join('')}</g>`;
}

// Simple line icon fallbacks when simple-icons doesn't ship a mark
const CUSTOM_ICONS = {
  csharp: `<path d="M12 2.5L20 7v10l-8 4.5L4 17V7l8-4.5z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M10.4 9.5a2.8 2.8 0 1 0 0 5M14.2 10.6h2.6M14.2 13.4h2.6M15 9.6v4.8M16.2 9.6v4.8" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>`,
  linkedin: `<rect x="3" y="3" width="18" height="18" rx="0" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="7.8" cy="8.2" r="1.1" fill="currentColor"/><path d="M7.8 11v6M11.8 17v-6M11.8 13.2a2.5 2.5 0 0 1 4.9.8V17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>`,
  globe: `<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M3 12h18M12 3a13.5 13.5 0 0 1 0 18M12 3a13.5 13.5 0 0 0 0 18" fill="none" stroke="currentColor" stroke-width="1.5"/>`,
  mail: `<rect x="3" y="5" width="18" height="14" rx="0" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M3 7l9 6 9-6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`,
  instagram: `<rect x="3" y="3" width="18" height="18" rx="0" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="17.5" cy="6.5" r="1.1" fill="currentColor"/>`,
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

function isDarkPalette(palette) {
  const bg = String(palette.bg || '').toLowerCase();
  return bg.startsWith('#0') || bg.startsWith('#1');
}

function recessedWell(x, y, w, h, _rx, palette, isDark, withScanlines = false) {
  const shadeStroke = isDark ? '#000000' : '#9C9C94';
  const shadeOpacity = isDark ? '0.62' : '0.32';
  const rimOpacity = isDark ? '0.1' : '0.78';
  return `<g>
    <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#recessGrad)" stroke="${palette.border}" stroke-width="1"/>
    ${withScanlines ? `<rect x="${x + 1}" y="${y + 1}" width="${w - 2}" height="${h - 2}" fill="url(#crtScanlines)" opacity="0.9"/>` : ''}
    <path d="M${x + 1} ${y + 1} H${x + w - 1} M${x + 1} ${y + 1} V${y + h - 1}" fill="none" stroke="${shadeStroke}" stroke-width="1.5" stroke-opacity="${shadeOpacity}" stroke-linecap="square"/>
    <path d="M${x + 1} ${y + h - 0.8} H${x + w - 1} M${x + w - 0.8} ${y + 1} V${y + h - 1}" fill="none" stroke="${palette.rimLight}" stroke-width="1" stroke-opacity="${rimOpacity}" stroke-linecap="square"/>
  </g>`;
}

function wrapSvg({ width, height, title, palette, borderColor = null, fontCss, extraCss, body, defs = '' }) {
  const isDark = isDarkPalette(palette);
  const topRimOp = isDark ? '0.14' : '0.85';
  const scanOp = isDark ? '0.11' : '0.045';
  const scanFill = isDark ? '#000000' : '#18181D';
  const strokeCol = borderColor || palette.borderStrong;
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${escapeXml(title)}">
  <title>${escapeXml(title)}</title>
  <defs>
    <pattern id="dotGrid" width="20" height="20" patternUnits="userSpaceOnUse">
      <rect x="9" y="9" width="1.5" height="1.5" fill="${palette.border}" opacity="0.5"/>
    </pattern>
    <pattern id="crtScanlines" width="4" height="4" patternUnits="userSpaceOnUse">
      <rect x="0" y="0" width="4" height="1" fill="${scanFill}" opacity="${scanOp}"/>
    </pattern>
    <linearGradient id="cardDepthGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${palette.elevated}"/>
      <stop offset="18%" stop-color="${palette.bg}"/>
      <stop offset="100%" stop-color="${palette.recess}"/>
    </linearGradient>
    <linearGradient id="keyTopGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${palette.elevated}"/>
      <stop offset="100%" stop-color="${palette.surface}"/>
    </linearGradient>
    <linearGradient id="recessGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${palette.recess}"/>
      <stop offset="100%" stop-color="${palette.bg}"/>
    </linearGradient>
    <clipPath id="cardClip">
      <rect x="2.5" y="2.5" width="${width - 5}" height="${height - 5}"/>
    </clipPath>
    ${defs}
  </defs>
  <style>
    ${fontCss}
    text { font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace; }
    .card-bg { fill: url(#cardDepthGrad); stroke: ${strokeCol}; stroke-width: 2.5; }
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
  <rect class="card-bg" x="1.25" y="1.25" width="${width - 2.5}" height="${height - 2.5}"/>
  <line x1="3" y1="3" x2="${width - 3}" y2="3" stroke="${palette.rimLight}" stroke-opacity="${topRimOp}" stroke-width="1" stroke-linecap="square"/>
  <rect x="2.5" y="2.5" width="${width - 5}" height="${height - 5}" fill="url(#dotGrid)" clip-path="url(#cardClip)"/>
  ${body}
</svg>
`;
}

function sampleBadge(x, y, palette) {
  return `<g>
    <rect x="${x}" y="${y}" width="88" height="20" rx="0" fill="${palette.surface}" stroke="${palette.border}" stroke-width="1"/>
    <rect x="${x + 7}" y="${y + 7.5}" width="5" height="5" rx="0" fill="${palette.accent}"/>
    <text x="${x + 49}" y="${y + 13.5}" text-anchor="middle" font-size="9" font-weight="700" fill="${palette.textSecondary}">Sample data</text>
  </g>`;
}

// Pixel-exact avatar matrix preserving multi-shade crimson red ('R1'..'R4'),
// glowing eyes ('E'), true-value monochrome shades (1..6), and empty cells (0)
async function buildAvatarMatrix(avatarPath) {
  const meta = await sharp(avatarPath).metadata();
  let srcBuf = await fs.readFile(avatarPath);
  let w = meta.width || 0;
  let h = meta.height || 0;

  if (w > h * 1.6 && h > 0) {
    srcBuf = await sharp(srcBuf).extract({ left: 0, top: 0, width: h, height: h }).png().toBuffer();
    w = h;
  }

  let pipe = sharp(srcBuf).ensureAlpha();
  if (meta.hasAlpha) {
    try {
      const trimmed = await pipe.trim({ threshold: 10 }).toBuffer({ resolveWithObject: true });
      pipe = sharp(trimmed.data).ensureAlpha();
      w = trimmed.info.width;
      h = trimmed.info.height;
    } catch {
      pipe = sharp(srcBuf).ensureAlpha();
    }
  }

  // Cap at 48x48 nearest-neighbor + 1px transparent pad = 50x50 crisp pixel grid
  const innerSize = Math.max(w, h) <= 52 ? Math.max(w, h) : 48;
  const gridSize = innerSize + 2;
  const { data } = await pipe
    .resize(innerSize, innerSize, {
      fit: 'contain',
      position: 'centre',
      kernel: 'nearest',
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    })
    .extend({ top: 1, bottom: 1, left: 1, right: 1, background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .raw()
    .toBuffer({ resolveWithObject: true });

  const grid = [];
  let redCount = 0;
  let eyeCount = 0;

  for (let r = 0; r < gridSize; r++) {
    const row = [];
    for (let c = 0; c < gridSize; c++) {
      const i = (r * gridSize + c) * 4;
      const R = data[i];
      const G = data[i + 1];
      const B = data[i + 2];
      const A = data[i + 3];
      if (A < 80) {
        row.push(0);
        continue;
      }
      const lum = 0.299 * R + 0.587 * G + 0.114 * B;
      // Bright glowing warm amber-gold eyes strictly inside the hood face void
      const inEyeZone = r >= Math.floor(gridSize * 0.30) && r <= Math.floor(gridSize * 0.58)
        && c >= Math.floor(gridSize * 0.36) && c <= Math.floor(gridSize * 0.88);
      if (inEyeZone && lum >= 188 && R >= 210 && G >= 145 && (R - B) >= 35) {
        row.push('E');
        eyeCount += 1;
        continue;
      }
      // Multi-shade crimson/red hood & cloak pixels preserved faithfully
      if (R > 68 && R > G * 1.38 && R > B * 1.28 && (R - Math.max(G, B)) > 22) {
        if (R < 118) row.push('R1');
        else if (R < 162) row.push('R2');
        else if (R < 205) row.push('R3');
        else row.push('R4');
        redCount += 1;
        continue;
      }
      // True-value monochrome shades (1 = deepest black, 6 = bright silver/white)
      if (lum < 26) row.push(1);
      else if (lum < 58) row.push(2);
      else if (lum < 102) row.push(3);
      else if (lum < 150) row.push(4);
      else if (lum < 200) row.push(5);
      else row.push(6);
    }
    grid.push(row);
  }

  // Normalize & re-center the two glowing eyes cleanly inside the dark hood void
  // so nearest-neighbor scaling never produces red eyebrows or lopsided eyes
  let voidRowSum = 0, voidColMin = 999, voidColMax = 0, voidHits = 0;
  for (let r = Math.floor(gridSize * 0.28); r <= Math.floor(gridSize * 0.62); r++) {
    let runStart = -1, bestStart = -1, bestLen = 0;
    for (let c = Math.floor(gridSize * 0.38); c <= Math.floor(gridSize * 0.9); c++) {
      const cell = grid[r][c];
      const isDarkOrEye = cell === 1 || cell === 'E';
      if (isDarkOrEye) {
        if (runStart < 0) runStart = c;
        const len = c - runStart + 1;
        if (len > bestLen) { bestLen = len; bestStart = runStart; }
      } else {
        runStart = -1;
      }
    }
    if (bestLen >= 13) {
      voidRowSum += r;
      voidHits += 1;
      if (bestStart < voidColMin) voidColMin = bestStart;
      if (bestStart + bestLen - 1 > voidColMax) voidColMax = bestStart + bestLen - 1;
    }
  }
  if (voidHits >= 5) {
    // Clear any fragmented eye pixels / stray orange caps inside the dark void interior
    const clearTop = Math.floor(gridSize * 0.36);
    const clearBot = Math.floor(gridSize * 0.56);
    const clearL = voidColMin + 1;
    const clearR = voidColMax - 1;
    for (let r = clearTop; r <= clearBot; r++) {
      for (let c = clearL; c <= clearR; c++) {
        if (grid[r][c] !== 0) grid[r][c] = 1;
      }
    }
    // Paint two symmetrical glowing amber-white pill eyes centered on the hood void
    const eyeCx = Math.round((voidColMin + voidColMax) / 2);
    const eyeTop = Math.round(voidRowSum / voidHits) - 3;
    const eyePattern = [
      'A', 'E', 'A',
    ];
    eyeCount = 0;
    for (const centerCol of [eyeCx - 4, eyeCx + 4]) {
      for (let dr = 0; dr < 4; dr++) {
        const rr = eyeTop + dr;
        if (rr < 0 || rr >= gridSize) continue;
        if (dr === 0) {
          grid[rr][centerCol] = 'EA';
          eyeCount += 1;
        } else if (dr === 3) {
          grid[rr][centerCol] = 'EA';
          eyeCount += 1;
        } else {
          for (let dc = -1; dc <= 1; dc++) {
            const cc = centerCol + dc;
            if (cc < 0 || cc >= gridSize) continue;
            grid[rr][cc] = eyePattern[dc + 1] === 'E' ? 'E' : 'EA';
            eyeCount += 1;
          }
        }
      }
    }
    // Symmetrical rounded glowing eye pill (amber halo + bright white core)
    for (const centerCol of [eyeCx - 4, eyeCx + 4]) {
      grid[eyeTop][centerCol] = 'EA';
      grid[eyeTop + 1][centerCol] = 'E';
      grid[eyeTop + 2][centerCol] = 'E';
      grid[eyeTop + 3][centerCol] = 'EA';
    }
  }
  console.log(`Avatar matrix ready: ${meta.width}x${meta.height} -> ${gridSize}x${gridSize} (trimmed ${w}x${h}), red=${redCount}, eyes=${eyeCount}`);
  return { size: gridSize, grid };
}

// 1. Header Card (1280x420) — Title Screen / Player Select HUD + Chunky Arcade GONIE
async function renderHeaderCard(config, data, palette, mode, avatarData) {
  const width = 1280;
  const height = 420;
  const shortName = String(config.shortName || config.username || 'DEV').toUpperCase().slice(0, 8);
  const role = config.role || '';
  const location = config.location || '';
  const handle = `P1 // @${config.username}`;
  const gridSize = avatarData.size;
  const avatarGrid = avatarData.grid;
  const camLabel = `CAM_01 · ${gridSize}x${gridSize}`;
  const recLabel = 'REC';
  const hiScore = String(data?.stats?.commits ?? 0).padStart(4, '0');
  const statusLine = `HI-SCORE ${hiScore} · ${location.toUpperCase()}`;
  const isDark = isDarkPalette(palette);
  const pressStartText = 'PRESS START';
  const siteLabel = 'wsoserious.dev';
  const promptText = `·  $ whoami -> ${shortName.toLowerCase()}`;

  const usedChars = `${shortName}${role}${location}${handle}${camLabel}${recLabel}${statusLine}${pressStartText}${siteLabel}${promptText}0123456789/._-—·&`;
  const fontCss = await buildFontFaceCss(usedChars, true);

  // Left: pixel-exact square CRT mosaic preserving multi-shade crimson red
  const step = 328 / gridSize;
  const gap = Math.max(0.85, Number((step * 0.14).toFixed(2)));
  const cell = Number((step - gap).toFixed(2));
  const avatarW = gridSize * step - gap;
  const avatarH = gridSize * step - gap;
  const avatarX0 = 42;
  const avatarY0 = 56;

  const crimsonShades = isDark
    ? { R1: '#6E0A14', R2: '#A6101E', R3: '#E11D2E', R4: '#FF5260' }
    : { R1: '#6B0A12', R2: '#A3101D', R3: '#D91424', R4: '#E83847' };
  const monoShades = ['#0B0B0D', '#23232B', '#444450', '#727280', '#B4B4C2', '#F5F5F7'];
  const eyeFill = isDark ? '#FFF9EC' : '#FFFDF5';
  const eyeAmber = isDark ? '#FFAE42' : '#F29A24';

  const avatarRects = [];
  for (let r = 0; r < gridSize; r++) {
    for (let c = 0; c < gridSize; c++) {
      const raw = avatarGrid[r][c];
      const delay = ((r + c) * 0.01).toFixed(3);
      const x = (avatarX0 + c * step).toFixed(1);
      const y = (avatarY0 + r * step).toFixed(1);
      if (raw === 0) {
        avatarRects.push(`<rect x="${x}" y="${y}" width="${cell}" height="${cell}" fill="${palette.squares[0]}" opacity="${isDark ? '0.42' : '0.45'}"/>`);
      } else if (raw === 'E' || raw === 'EA') {
        avatarRects.push(`<rect class="av-px anim-visible" x="${x}" y="${y}" width="${cell}" height="${cell}" fill="${raw === 'E' ? eyeFill : eyeAmber}" style="animation-delay:${delay}s"/>`);
      } else if (typeof raw === 'string' && raw.startsWith('R')) {
        avatarRects.push(`<rect class="av-px anim-visible" x="${x}" y="${y}" width="${cell}" height="${cell}" fill="${crimsonShades[raw]}" style="animation-delay:${delay}s"/>`);
      } else {
        const fill = monoShades[Math.max(0, Math.min(5, raw - 1))];
        avatarRects.push(`<rect class="av-px anim-visible" x="${x}" y="${y}" width="${cell}" height="${cell}" fill="${fill}" style="animation-delay:${delay}s"/>`);
      }
    }
  }

  // Right: Chunky variable-width arcade pixel font with 3D drop shadow
  const glyphs = shortName.split('').map((ch) => PIXEL_FONT_CHUNKY[ch] || PIXEL_FONT_CHUNKY[' ']);
  const totalGlyphCols = glyphs.reduce((sum, g, i) => sum + g[0].length + (i > 0 ? 1 : 0), 0);
  const gridCols = Math.max(41, totalGlyphCols + 4);
  const gridRows = 9;
  const offsetCol = Math.floor((gridCols - totalGlyphCols) / 2);

  const namePixels = new Set();
  let cursorCol = offsetCol;
  for (const glyph of glyphs) {
    const gw = glyph[0].length;
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < gw; c++) {
        if (glyph[r][c] === '1') {
          namePixels.add(`${cursorCol + c},${r + 1}`);
        }
      }
    }
    cursorCol += gw + 1;
  }

  // 3D drop shadow pixels at (c+1, r+1) that aren't themselves lit
  const shadowPixels = new Set();
  for (const key of namePixels) {
    const [c, r] = key.split(',').map(Number);
    const sKey = `${c + 1},${r + 1}`;
    if (!namePixels.has(sKey) && c + 1 < gridCols && r + 1 < gridRows) {
      shadowPixels.add(sKey);
    }
  }

  const maxRightW = 800;
  const pxStepRaw = maxRightW / gridCols;
  const pxGap = gridCols > 41 ? Number(Math.max(1.8, pxStepRaw * 0.16).toFixed(2)) : 3.0;
  const pxSize = gridCols > 41 ? Number((pxStepRaw - pxGap).toFixed(2)) : 15.8;
  const pxStep = pxSize + pxGap;
  const nameX0 = 432;
  const nameY0 = 86;
  const nameTotalW = gridCols * pxStep;
  const nameTotalH = gridRows * pxStep;
  const rand = seededRand(1337);
  const nameBgRects = [];
  const nameShadowRects = [];
  const nameLitRects = [];
  const glitchRects = [];

  let bgIdx = 0;
  for (let r = 0; r < gridRows; r++) {
    for (let c = 0; c < gridCols; c++) {
      const key = `${c},${r}`;
      const isLit = namePixels.has(key);
      const isShadow = shadowPixels.has(key);
      const x = (nameX0 + c * pxStep).toFixed(1);
      const y = (nameY0 + r * pxStep).toFixed(1);
      const bgLevel = Math.floor(rand() * 3);
      const bgColor = bgLevel === 0 ? palette.squares[0] : palette.squares[1];
      if (isLit) {
        const delay = (c * 0.028 + r * 0.015).toFixed(3);
        const litColor = palette.squares[4];
        nameBgRects.push(
          `<rect x="${x}" y="${y}" width="${pxSize}" height="${pxSize}" rx="0" fill="${bgColor}" opacity="0.48"/>`
        );
        nameLitRects.push(
          `<rect class="nm-lit anim-visible" x="${x}" y="${y}" width="${pxSize}" height="${pxSize}" rx="0" fill="${litColor}" stroke="${palette.rimLight}" stroke-opacity="${isDark ? '0.3' : '0.15'}" stroke-width="0.6" style="animation-delay:${delay}s"/>`
        );
        glitchRects.push(
          `<rect x="${(Number(x) + 3).toFixed(1)}" y="${y}" width="${pxSize}" height="${pxSize}" rx="0" fill="${palette.accent}"/>`
        );
      } else if (isShadow) {
        const delay = (c * 0.028 + r * 0.015 + 0.05).toFixed(3);
        nameBgRects.push(
          `<rect x="${x}" y="${y}" width="${pxSize}" height="${pxSize}" rx="0" fill="${bgColor}" opacity="0.4"/>`
        );
        nameShadowRects.push(
          `<rect class="nm-lit anim-visible" x="${x}" y="${y}" width="${pxSize}" height="${pxSize}" rx="0" fill="${palette.squares[2]}" opacity="0.9" style="animation-delay:${delay}s"/>`
        );
      } else {
        const isRedBlip = bgIdx === 17 || bgIdx === 152;
        const isTwinkle = !isRedBlip && (bgIdx % 11 === 3);
        if (isRedBlip) {
          const delay = bgIdx === 17 ? '0.6s' : '2.4s';
          nameBgRects.push(
            `<rect class="bg-blip" x="${x}" y="${y}" width="${pxSize}" height="${pxSize}" rx="0" fill="${palette.accent}" opacity="0.35" style="animation-delay:${delay}"/>`
          );
        } else if (isTwinkle) {
          const dur = (3.5 + (bgIdx % 6) * 0.5).toFixed(1);
          const delay = ((bgIdx % 7) * 0.45).toFixed(2);
          nameBgRects.push(
            `<rect class="bg-twinkle" x="${x}" y="${y}" width="${pxSize}" height="${pxSize}" rx="0" fill="${palette.squares[2]}" opacity="0.4" style="animation-duration:${dur}s; animation-delay:${delay}s"/>`
          );
        } else {
          nameBgRects.push(
            `<rect x="${x}" y="${y}" width="${pxSize}" height="${pxSize}" rx="0" fill="${bgColor}" opacity="${bgLevel === 0 ? '0.45' : '0.32'}"/>`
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
      return `<rect class="eq-bar anim-visible" x="${x}" y="${y}" width="${eqBarW}" height="${h}" rx="0" fill="${isPeak ? palette.accent : palette.squares[3]}" style="transform-origin:${x + eqBarW / 2}px ${eqBaseY}px; animation-duration:${dur}s; animation-delay:${delay}s"/>`;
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
      <rect x="${avatarX0}" y="${avatarY0}" width="${avatarW.toFixed(1)}" height="${avatarH.toFixed(1)}" rx="0"/>
    </clipPath>
    <clipPath id="nameClip">
      <rect x="${nameX0}" y="${nameY0}" width="${nameTotalW.toFixed(1)}" height="${nameTotalH.toFixed(1)}" rx="0"/>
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
    .av-eye {
      animation: eyeGlow 3.2s ease-in-out infinite;
    }
    @keyframes eyeGlow {
      0%, 100% { opacity: 1; }
      50% { opacity: 0.65; }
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
    .relief-float {
      animation: relFloat 6s ease-in-out infinite;
    }
    @keyframes relFloat {
      0%, 100% { transform: translateY(0); }
      50% { transform: translateY(-1.5px); }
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
    <!-- Clean recessed avatar CRT well -->
    <rect x="${avatarX0 - 2}" y="${avatarY0 - 20}" width="40" height="14" fill="${palette.recess}" stroke="${palette.border}" stroke-width="0.9"/>
    <rect class="rec-dot" x="${avatarX0 + 3}" y="${avatarY0 - 16}" width="6" height="6" fill="${palette.accent}"/>
    <text x="${avatarX0 + 13}" y="${avatarY0 - 9.5}" font-size="9" font-weight="700" fill="${palette.accent}">${recLabel}</text>
    <text x="${(avatarX0 + avatarW).toFixed(1)}" y="${avatarY0 - 9.5}" text-anchor="end" font-size="9.5" font-weight="700" class="muted">${camLabel}</text>

    ${recessedWell(avatarX0 - 3, avatarY0 - 3, Number((avatarW + 6).toFixed(1)), Number((avatarH + 6).toFixed(1)), 0, palette, isDark, false)}
    <g clip-path="url(#avatarClip)">
      ${avatarRects.join('')}
      <rect x="${avatarX0}" y="${avatarY0}" width="${avatarW.toFixed(1)}" height="${avatarH.toFixed(1)}" fill="url(#crtScanlines)" opacity="0.65"/>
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

    <!-- Top arcade meta bar -->
    <rect x="${nameX0}" y="47" width="6" height="6" rx="0" fill="${palette.accent}"/>
    <text x="${nameX0 + 13}" y="55" font-size="13" font-weight="700" class="fg">${escapeXml(handle)}</text>
    ${renderPixelHeart(nameX0 + 206, 44, 2.3, palette.squares[4])}
    ${renderPixelHeart(nameX0 + 221, 44, 2.3, palette.squares[4])}
    ${renderPixelHeart(nameX0 + 236, 44, 2.3, palette.accent, 'rec-dot')}
    <text x="${width - 42}" y="55" text-anchor="end" font-size="11.5" font-weight="700" class="muted">${escapeXml(statusLine)}</text>

    <!-- Embossed chunky pixel name matrix + 3D drop shadow + chromatic red glitch echo + sheen -->
    <g>${nameBgRects.join('')}</g>
    <g>${nameShadowRects.join('')}</g>
    <g class="glitch-red transient-fx" opacity="0">${glitchRects.join('')}</g>
    <g class="relief-float anim-visible">${nameLitRects.join('')}</g>
    <g clip-path="url(#nameClip)">
      <rect class="sheen transient-fx" opacity="0" x="${nameX0}" y="${nameY0}" width="${sheenW}" height="${nameTotalH.toFixed(1)}" fill="url(#sheenGrad)"/>
    </g>

    <!-- Role & PRESS START HUD underneath -->
    <text x="${nameX0}" y="294" font-size="18.5" font-weight="700" class="fg">${escapeXml(role)}</text>
    <line x1="${nameX0}" y1="316" x2="${width - 42}" y2="316" stroke="${palette.border}" stroke-width="1.2"/>
    <g clip-path="url(#railClip)">
      <rect class="rail-spark transient-fx" opacity="0" x="${nameX0}" y="315" width="44" height="2.2" fill="url(#sparkGrad)"/>
    </g>

    <g transform="translate(${nameX0}, 352)">
      <g class="rec-dot">
        <polygon points="0,-14 8,-9.5 0,-5" fill="${palette.accent}"/>
        <text x="14" y="-5" font-size="12.5" font-weight="700" fill="${palette.accent}">${pressStartText}</text>
      </g>
      <text x="116" y="-5" font-size="13.5" font-weight="700" class="fg">${escapeXml(siteLabel)}</text>
      <text x="${116 + Math.round(siteLabel.length * 8.2) + 16}" y="-5" font-size="13.5" class="muted">${escapeXml(promptText)}</text>
      <rect class="blink" x="${116 + Math.round(siteLabel.length * 8.2) + 16 + Math.round(promptText.length * 8.1) + 10}" y="-17" width="8" height="15" rx="0" fill="${palette.accent}"/>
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

  const hudTag = '02 // QUEST_LOG';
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

  const isDark = isDarkPalette(palette);
  const rowsSvg = commits
    .map((c, i) => {
      const y = startY + i * rowH;
      const delay = (0.3 + i * 0.4).toFixed(2);
      const nodeFill = c.isHead ? palette.accent : palette.squares[3];
      const badge = c.isHead
        ? `<g>
            <rect x="174" y="${y - 8.5}" width="114" height="22" rx="0" fill="${palette.recess}"/>
            <rect x="174" y="${y - 10}" width="114" height="22" rx="0" fill="${palette.accentSoft}" stroke="${palette.accent}" stroke-width="1"/>
            <text x="231" y="${y + 5}" text-anchor="middle" font-size="11.5" font-weight="700" fill="${palette.accent}">HEAD -&gt; main</text>
          </g>`
        : '';
      const msgX = c.isHead ? 302 : 174;
      const pingRing = c.isHead
        ? `<rect class="head-ping transient-fx" opacity="0" x="${lineX - 6}" y="${y - 6}" width="12" height="12" rx="0" fill="none" stroke="${palette.accent}" stroke-width="1.5" style="transform-origin:${lineX}px ${y}px"/>`
        : '';
      const dateW = Math.max(76, String(c.date).length * 9 + 20);
      return `<g class="log-row anim-visible" style="animation-delay:${delay}s">
        ${pingRing}
        <rect x="${lineX - 5}" y="${y - 4.5}" width="12" height="12" rx="0" fill="${palette.recess}"/>
        <rect x="${lineX - 6}" y="${y - 6}" width="12" height="12" rx="0" fill="${nodeFill}" stroke="${palette.bg}" stroke-width="2"/>
        ${i === 1 ? `<rect x="${spurX - 3.5}" y="${y - 3.5}" width="7" height="7" rx="0" fill="${palette.bg}" stroke="${palette.borderStrong}" stroke-width="1.5"/>` : ''}
        <text x="98" y="${y + 5}" font-size="13.5" font-weight="700" class="muted">${c.hash}</text>
        ${badge}
        <text x="${msgX}" y="${y + 5}" font-size="15" font-weight="${c.isHead ? '700' : '400'}" class="fg">${escapeXml(c.message)}</text>
        <rect x="${width - 42 - dateW}" y="${y - 9.5}" width="${dateW}" height="24" rx="0" fill="${palette.recess}"/>
        <rect x="${width - 42 - dateW}" y="${y - 11}" width="${dateW}" height="24" rx="0" fill="url(#keyTopGrad)" stroke="${palette.border}" stroke-width="1"/>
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
    <rect class="blink" x="518" y="34" width="7.5" height="14" rx="0" fill="${palette.accent}"/>
    <rect class="sync-dot anim-visible" x="${width - 186}" y="38.5" width="6" height="6" rx="0" fill="${palette.squares[3]}"/>
    <text x="${width - 42}" y="46" text-anchor="end" font-size="11" font-weight="700" class="muted">${escapeXml(syncLabel)}</text>
    <line x1="42" y1="64" x2="${width - 42}" y2="64" stroke="${palette.border}" stroke-width="1.2"/>

    ${recessedWell(lineX - 8, startY - 14, 16, totalLineLen + 28, 8, palette, isDark, false)}
    <line x1="${lineX}" y1="${startY}" x2="${lineX}" y2="${startY + totalLineLen}" stroke="${palette.border}" stroke-width="2.5" stroke-linecap="round"/>
    <path d="${spurPath}" fill="none" stroke="${palette.border}" stroke-width="2" stroke-linecap="round"/>
    <path class="branch-spur" d="${spurPath}" fill="none" stroke="${palette.borderStrong}" stroke-width="2" stroke-linecap="round"/>
    <line class="branch-line" x1="${lineX}" y1="${startY}" x2="${lineX}" y2="${startY + totalLineLen}" stroke="${palette.text}" stroke-width="2.5" stroke-linecap="round"/>
    <rect class="git-pkt transient-fx" opacity="0" x="${lineX - 3}" y="${startY - 3}" width="6" height="6" rx="0" fill="${palette.accent}" stroke="${palette.text}" stroke-width="0.8"/>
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
  const hudTag = '03 // EQUIPPED_LOADOUT';
  const coreCount = stack.filter((s) => s.core).length;
  const meta = `${coreCount}/${stack.length} equipped · core slots`;
  const usedChars = `${hudTag}${meta}0123456789/equipped` + stack.map((s) => s.name).join('');
  const fontCss = await buildFontFaceCss(usedChars, true);

  const cols = 8;
  const tileW = 136;
  const tileH = 78;
  const gapX = 15;
  const gapY = 16;
  const x0 = 42;
  const y0 = 78;

  const isDark = isDarkPalette(palette);
  const tiles = stack
    .map((item, i) => {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const x = x0 + col * (tileW + gapX);
      const y = y0 + row * (tileH + gapY);
      const delay = (0.08 + i * 0.075).toFixed(3);
      const cx = x + tileW / 2;
      const isCore = Boolean(item.core);
      const slotNo = String(i + 1).padStart(2, '0');
      const snakeIdx = row === 0 ? col : (cols - 1 - col) + cols;
      const scanDelay = (4.1 + snakeIdx * 0.19).toFixed(3);
      const iconSvg = getIconMarkup(item.icon, palette.text, 24, Math.round(cx - 12), y + 15);
      const ledColor = isCore ? palette.accent : palette.squares[2];
      return `<g class="tile anim-visible" style="animation-delay:${delay}s; transform-origin:${cx}px ${y + tileH / 2}px">
        <rect x="${x}" y="${y + 3.5}" width="${tileW}" height="${tileH - 1}" rx="0" fill="${palette.recess}" stroke="${palette.border}" stroke-width="1"/>
        <g class="key-press anim-visible" style="animation-delay:${scanDelay}s">
          <rect x="${x}" y="${y}" width="${tileW}" height="${tileH - 2}" rx="0" fill="url(#keyTopGrad)" stroke="${isCore ? palette.borderStrong : palette.border}" stroke-width="1.2"/>
          <line x1="${x + 10}" y1="${y + 1}" x2="${x + tileW - 10}" y2="${y + 1}" stroke="${palette.rimLight}" stroke-opacity="${isDark ? '0.16' : '0.88'}" stroke-width="0.9"/>
          <text x="${x + 9}" y="${y + 14}" font-size="8.5" font-weight="700" class="muted" opacity="0.72">${slotNo}</text>
          <rect x="${x + tileW - 16}" y="${y + 6.5}" width="9" height="9" rx="0" fill="${palette.recess}" stroke="${palette.border}" stroke-width="0.7"/>
          <rect x="${x + tileW - 14.2}" y="${y + 8.3}" width="5.4" height="5.4" rx="0" fill="${ledColor}"/>
          <g class="key-scan transient-fx" opacity="0" style="animation-delay:${scanDelay}s">
            <rect x="${x + 1}" y="${y + 1}" width="${tileW - 2}" height="${tileH - 4}" rx="0" fill="none" stroke="${isCore ? palette.accent : palette.borderStrong}" stroke-width="1.4"/>
            <rect x="${x + tileW - 14.2}" y="${y + 8.3}" width="5.4" height="5.4" rx="0" fill="${palette.accent}"/>
          </g>
          ${iconSvg}
          <text x="${cx}" y="${y + 61}" text-anchor="middle" font-size="11.5" font-weight="700" class="fg">${escapeXml(item.name)}</text>
        </g>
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
    .key-press {
      animation: kPress 12s ease-out infinite;
    }
    @keyframes kPress {
      0%, 2%, 12%, 100% { transform: translateY(0); }
      5% { transform: translateY(1.8px); }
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
    <rect x="${width - 252}" y="37" width="6" height="6" rx="0" fill="${palette.accent}"/>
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

  const hudTag = '04 // PLAYER_STATS';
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

  const isDark = isDarkPalette(palette);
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
          const capCls = isTop ? 'blk peak-bob anim-visible' : 'blk anim-visible';
          rects.push(
            `<rect class="${capCls}" x="${x}" y="${y}" width="${blockW}" height="${blockH}" rx="0" fill="${fill}" style="animation-delay:${delay}s"/>` +
            `<line x1="${x + 3}" y1="${y + 0.8}" x2="${x + blockW - 3}" y2="${y + 0.8}" stroke="${palette.rimLight}" stroke-opacity="${isDark ? '0.22' : '0.35'}" stroke-width="0.7" opacity="0.8"/>`
          );
          if (isTop) {
            const flashDelay = (4.8 + idx * 0.42).toFixed(2);
            rects.push(
              `<rect class="peak-flash transient-fx" opacity="0" x="${x}" y="${y}" width="${blockW}" height="${blockH}" rx="0" fill="${palette.text}" style="animation-delay:${flashDelay}s"/>`
            );
          }
        } else {
          rects.push(
            `<rect x="${x}" y="${y}" width="${blockW}" height="${blockH}" rx="0" fill="${palette.squares[0]}" opacity="0.38"/>`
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
    .peak-bob {
      animation: dropIn 12s cubic-bezier(0.34, 1.25, 0.64, 1) infinite both;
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
    ${recessedWell(28, 66, width - 56, 204, 8, palette, isDark, false)}
    ${axisSvg}
    ${towers}
    <rect class="stat-scan transient-fx" opacity="0" x="${x0}" y="${baseY + 2}" width="18" height="2.5" rx="0" fill="${palette.accent}"/>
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
  const hudTag = '05 // SKILL_MATRIX';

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

  const isDark = isDarkPalette(palette);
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
      const leadStroke = ptr === 0 ? ` stroke="${palette.accent}" stroke-width="1.8"` : ` stroke="${palette.rimLight}" stroke-opacity="${isDark ? '0.16' : '0.25'}" stroke-width="0.6"`;
      cells.push(
        `<rect x="${x}" y="${y}" width="${sq}" height="${sq}" rx="0" fill="${palette.squares[0]}" opacity="0.45"/>` +
        `<rect class="lg-px anim-visible" x="${x}" y="${y}" width="${sq}" height="${sq}" rx="0" fill="${lang.fill}"${leadStroke} style="animation-delay:${delay}s"/>`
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
        return `<rect x="${bx}" y="${y - 8}" width="5" height="5" rx="0" fill="${d < filledDots ? palette.squares[4] : palette.squares[0]}"/>`;
      }).join('');
      const pingCx = (legendX + 24 + l.name.length * 8.6 + 8).toFixed(1);
      const pingCy = (y - 4.5).toFixed(1);
      return `<g class="lg-row anim-visible" style="animation-delay:${delay}s">
        <rect x="${legendX}" y="${y - 12}" width="14" height="14" rx="0" fill="${l.fill}"${isPrimary ? ` stroke="${palette.accent}" stroke-width="1.2"` : ''}/>
        <text x="${legendX + 24}" y="${y}" font-size="13.5" font-weight="700" class="fg">${escapeXml(l.name)}</text>
        ${isPrimary ? `<rect class="lang-ping transient-fx" opacity="0" x="${(Number(pingCx) - 3).toFixed(1)}" y="${(Number(pingCy) - 3).toFixed(1)}" width="6" height="6" fill="none" stroke="${palette.accent}" stroke-width="1.2" style="transform-origin:${pingCx}px ${pingCy}px"/><rect x="${(Number(pingCx) - 3).toFixed(1)}" y="${(Number(pingCy) - 3).toFixed(1)}" width="6" height="6" fill="${palette.accent}"/>` : ''}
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
      <rect x="${gx0}" y="${gy0}" width="${gridTotalW}" height="${gridTotalH}" rx="0"/>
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
    ${recessedWell(gx0 - 10, gy0 - 10, Number((Number(gridTotalW) + 20).toFixed(1)), Number((Number(gridTotalH) + 20).toFixed(1)), 8, palette, isDark, false)}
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

  const hudTag = '06 // COMBO_STREAK';
  const legendText = 'LESSMOREPEAK STREAKMAX COMBO';
  const usedChars = `${hudTag}${legendText}Sample dataTOTALCURRENTLONGESTdays${totalStr}${current.length}${longest.length}${curRange}${longRange}–—`;
  const fontCss = await buildFontFaceCss(usedChars, true);

  const sq = 13;
  const gap = 3;
  const step = sq + gap;
  const gx0 = 42;
  const gy0 = 92;

  const isDark = isDarkPalette(palette);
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
          `<rect x="${x}" y="${y}" width="${sq}" height="${sq}" rx="0" fill="${baseFill}"/>` +
          `<rect class="stk-hl anim-visible" x="${x + 1.5}" y="${y + 2}" width="${sq}" height="${sq}" rx="0" fill="${isDark ? '#000000' : '#707078'}" opacity="0.5" style="animation-delay:${delay}s"/>` +
          `<rect class="stk-hl anim-visible" x="${x}" y="${y - 0.5}" width="${sq}" height="${sq}" rx="0" fill="${palette.accent}" stroke="${palette.text}" stroke-width="0.9" style="animation-delay:${delay}s"/>` +
          `<rect class="stk-spark transient-fx" opacity="0" x="${x}" y="${y - 0.5}" width="${sq}" height="${sq}" rx="0" fill="${palette.text}" style="animation-delay:${sparkDelay}s"/>`
        );
      } else {
        const delay = (0.02 + w * 0.015).toFixed(3);
        rects.push(
          `<rect class="cal-px anim-visible" x="${x}" y="${y}" width="${sq}" height="${sq}" rx="0" fill="${baseFill}" style="animation-delay:${delay}s"/>`
        );
      }
    }
  }

  // Monochrome legend + Red Peak Streak key
  const legY = 232;
  const legendSwatches = [0, 1, 2, 3, 4]
    .map(
      (i) =>
        `<rect x="${80 + i * 16}" y="${legY - 9}" width="11" height="11" rx="0" fill="${palette.squares[i]}"/>`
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

    ${recessedWell(gx0 - 12, gy0 - 12, cal.weeks.length * step - gap + 24, 7 * step - gap + 24, 8, palette, isDark, false)}
    <g>${rects.join('')}</g>

    <!-- Calendar scale legend -->
    <g>
      <text x="42" y="${legY}" font-size="10" font-weight="700" class="muted">LESS</text>
      ${legendSwatches}
      <text x="164" y="${legY}" font-size="10" font-weight="700" class="muted">MORE</text>
      <rect x="220" y="${legY - 9}" width="11" height="11" rx="0" fill="${palette.accent}"/>
      <text x="237" y="${legY}" font-size="10" font-weight="700" fill="${palette.accent}">PEAK STREAK</text>
    </g>

    <line x1="${statX - 24}" y1="84" x2="${statX - 24}" y2="252" stroke="${palette.border}" stroke-width="1.2"/>

    <text x="${statX}" y="106" font-size="11" font-weight="700" class="muted">TOTAL CONTRIBUTIONS</text>
    <text x="${statX}" y="134" font-size="28" font-weight="700" class="fg">${escapeXml(totalStr)}</text>

    <text x="${statX}" y="172" font-size="11" font-weight="700" class="muted">CURRENT STREAK</text>
    <text x="${statX}" y="194" font-size="18" font-weight="700" class="fg">${current.length} days</text>
    <text x="${statX + 104}" y="194" font-size="12" class="muted">${escapeXml(curRange)}</text>

    <rect class="stk-badge-pulse anim-visible" x="${statX}" y="216" width="7" height="7" rx="0" fill="${palette.accent}" style="transform-origin:${statX + 3.5}px 219.5px"/>
    <text x="${statX + 14}" y="224" font-size="11" font-weight="700" fill="${palette.accent}">LONGEST STREAK · MAX COMBO</text>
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
  const title = '07 // SELECT_CARTRIDGE';
  const sub = 'insert cartridge to inspect →';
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
      return `<rect class="${cls}" x="${42 + i * 16}" y="31" width="11" height="11" rx="0" fill="${fill}" style="animation-delay:${(i * 0.1).toFixed(2)}s"/>`;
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
  const serial = `CART_0${index + 1}`;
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
        <rect x="${tagX}" y="${tagY - 14}" width="${tw}" height="24" rx="0" fill="${palette.surface}" stroke="${palette.border}" stroke-width="1"/>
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
        `<rect class="pj-eq anim-visible" x="${108 + i * 13}" y="27" width="9" height="9" rx="0" fill="${palette.squares[1 + i]}" style="animation-delay:${(index * 0.25 + i * 0.22).toFixed(2)}s"/>`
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

  const isDark = isDarkPalette(palette);
  const body = `
    <g clip-path="url(#cardClip)">
      <rect class="card-sheen transient-fx" opacity="0" x="0" y="-10" width="90" height="${height + 20}" fill="url(#projSheenGrad)" style="animation-delay:${(index * 0.8).toFixed(2)}s"/>
    </g>
    <rect x="32" y="21" width="66" height="20" rx="0" fill="url(#keyTopGrad)" stroke="${palette.border}" stroke-width="1"/>
    <text x="65" y="34.5" text-anchor="middle" font-size="9.5" font-weight="700" class="muted">${serial}</text>
    ${monoSquares}
    <rect class="pj-pip anim-visible" x="147" y="27" width="9" height="9" rx="0" fill="${palette.accent}" style="animation-delay:${(index * 0.35).toFixed(2)}s"/>

    <!-- Carved debossed cartridge grip grooves -->
    <g>
      <line x1="${width - 80}" y1="27" x2="${width - 60}" y2="27" stroke="${palette.recess}" stroke-width="1.6" stroke-linecap="round"/>
      <line x1="${width - 80}" y1="28.3" x2="${width - 60}" y2="28.3" stroke="${palette.rimLight}" stroke-opacity="${isDark ? '0.16' : '0.85'}" stroke-width="0.7" stroke-linecap="round"/>
      <line x1="${width - 80}" y1="32" x2="${width - 60}" y2="32" stroke="${palette.recess}" stroke-width="1.6" stroke-linecap="round"/>
      <line x1="${width - 80}" y1="33.3" x2="${width - 60}" y2="33.3" stroke="${palette.rimLight}" stroke-opacity="${isDark ? '0.16' : '0.85'}" stroke-width="0.7" stroke-linecap="round"/>
      <line x1="${width - 80}" y1="37" x2="${width - 60}" y2="37" stroke="${palette.recess}" stroke-width="1.6" stroke-linecap="round"/>
      <line x1="${width - 80}" y1="38.3" x2="${width - 60}" y2="38.3" stroke="${palette.rimLight}" stroke-opacity="${isDark ? '0.16' : '0.85'}" stroke-width="0.7" stroke-linecap="round"/>
    </g>
    <text class="pj-arrow muted" x="${width - 32}" y="38" text-anchor="end" font-size="14" font-weight="700">↗</text>

    <!-- Recessed cartridge sticker label bay -->
    ${recessedWell(24, 54, width - 48, 86, 8, palette, isDark, false)}
    <text x="36" y="81" font-size="19" font-weight="700" class="fg">${escapeXml(project.name)}</text>
    <text x="36" y="107" font-size="13.5" class="muted">${escapeXml(lines[0] || '')}</text>
    <text x="36" y="127" font-size="13.5" class="muted">${escapeXml(lines[1] || '')}</text>
    ${tagsSvg}
    <g transform="translate(${width - 32}, ${tagY + 2})">
      <text text-anchor="end" font-size="12.5" font-weight="700" class="fg">${escapeXml(project.language || '')}</text>
      <rect x="${-((project.language || '').length * 8 + 18)}" y="-8" width="9" height="9" fill="${langDotColor}"/>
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

// 8. Link Button Card — Clean Single-Frame Arcade Button (296x112)
async function renderLinkCard(link, index, palette) {
  const width = 296;
  const height = 112;
  const padKey = ['A', 'B', 'X', 'Y'][index % 4];
  const usedChars = `${link.label}${link.handle || ''}[${padKey}]ABXY↗`;
  const fontCss = await buildFontFaceCss(usedChars, true);

  const isDark = isDarkPalette(palette);
  const isSiteSpotlight = index === 3 || String(link.label || '').toLowerCase() === 'website';
  const iconSvg = getIconMarkup(link.icon, isSiteSpotlight ? palette.accent : palette.text, 24, 32, 44);
  const extraCss = `
    .lk-led { animation: lkSeq 4s ease-in-out infinite; }
    @keyframes lkSeq {
      0%, 100% { opacity: 0.25; }
      20%, 38% { opacity: 1; }
    }
    .lk-cap { animation: lkPress 4s ease-in-out infinite; }
    @keyframes lkPress {
      0%, 16%, 42%, 100% { transform: translateY(0); }
      22%, 34% { transform: translateY(1.5px); }
    }
    .portal-ring { animation: pRing 2.6s ease-out infinite; }
    @keyframes pRing {
      0% { transform: scale(1); opacity: 0.75; }
      75%, 100% { transform: scale(1.18); opacity: 0; }
    }
  `;

  const body = `
    <g class="lk-cap anim-visible" style="animation-delay:${(index * 0.9).toFixed(2)}s">
      <!-- Subtle recessed icon socket -->
      ${isSiteSpotlight ? `<rect class="portal-ring transient-fx" opacity="0" x="16" y="26" width="56" height="60" fill="none" stroke="${palette.accent}" stroke-width="1.2" style="transform-origin:44px 56px"/>` : ''}
      ${recessedWell(18, 28, 52, 56, 0, palette, isDark, false)}
      ${iconSvg}

      <text x="84" y="49" font-size="17" font-weight="700" class="fg">${escapeXml(link.label)}</text>
      <text x="84" y="70" font-size="11.5" font-weight="${isSiteSpotlight ? '700' : '400'}" fill="${isSiteSpotlight ? palette.accent : palette.textSecondary}">${escapeXml(link.handle || '')}</text>

      <!-- Arcade button tag + signal-red sequential LED -->
      <text x="${width - 30}" y="26.5" text-anchor="end" font-size="9.5" font-weight="700" class="muted">[${padKey}]</text>
      <rect class="lk-led anim-visible" x="${width - 24}" y="20" width="6" height="6" fill="${palette.accent}" style="animation-delay:${(index * 0.9).toFixed(2)}s"/>
      <text x="${width - 18}" y="${height - 16}" text-anchor="end" font-size="13" font-weight="700" fill="${isSiteSpotlight ? palette.accent : palette.textSecondary}">↗</text>
    </g>
  `;

  return wrapSvg({
    width,
    height,
    title: link.label,
    palette,
    borderColor: isSiteSpotlight ? palette.accent : palette.borderStrong,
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
  const saveTag = 'SAVE OK · ';
  const right = 'Everything up-to-date';
  const fontCss = await buildFontFaceCss(`$${cmd}${saveTag}${right}`, true);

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
      `<rect x="${startX + i * step}" y="${y}" width="${sq}" height="${sq}" rx="0" fill="${palette.squares[0]}"/>` +
      `<rect class="ft-px anim-visible" x="${startX + i * step}" y="${y}" width="${sq}" height="${sq}" rx="0" fill="${shade}" style="animation-delay:${delay}s"/>`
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
      <rect x="${startX}" y="${y}" width="${barTotalW}" height="${sq}" rx="0"/>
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

  const isDark = isDarkPalette(palette);
  const body = `
    <text x="42" y="51" font-size="14.5" font-weight="700" fill="${palette.accent}">$</text>
    <text x="58" y="51" font-size="14.5" font-weight="700" class="fg">${escapeXml(cmd)}</text>
    ${recessedWell(startX - 6, y - 5, barTotalW + 12, sq + 10, 6, palette, isDark, false)}
    ${bar}
    <g clip-path="url(#ftBarClip)">
      <rect class="ft-sheen transient-fx" opacity="0" x="${startX}" y="${y}" width="60" height="${sq}" fill="url(#ftSheenGrad)"/>
    </g>
    <rect class="ft-head transient-fx" opacity="0" x="${startX}" y="${y}" width="${sq}" height="${sq}" rx="0" fill="${palette.accent}"/>
    <g class="ft-done anim-visible">
      <rect class="ft-ring transient-fx" opacity="0" x="${width - 292}" y="38" width="16" height="16" fill="none" stroke="${palette.accent}" stroke-width="1.3" style="transform-origin:${width - 284}px 46px"/>
      <rect x="${width - 292}" y="38" width="16" height="16" fill="${palette.accent}"/>
      <path d="M${width - 288} 46 l3 3 l5.5 -6" fill="none" stroke="${palette.bg}" stroke-width="2" stroke-linecap="square" stroke-linejoin="miter"/>
      <text x="${width - 34}" y="51" text-anchor="end" font-size="13.5" font-weight="700"><tspan fill="${palette.textSecondary}">SAVE OK · </tspan><tspan fill="${palette.text}">${escapeXml(right)}</tspan></text>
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

// Scene 1: STAGE 01 // ENDLESS_RUNNER (1280x195)
async function renderRunnerSceneCard(palette) {
  const width = 1280;
  const height = 195;
  const isDark = isDarkPalette(palette);
  const hudLeft = 'STAGE 01 // ENDLESS_RUNNER';
  const hudRight = 'HP';
  const rewindTag = 'REWIND READY';
  const scoreText = '+100';
  const billboardTag = 'WSO';
  const fontCss = await buildFontFaceCss(`${hudLeft}${hudRight}${rewindTag}${scoreText}${billboardTag}0123456789+`, true);

  const stageX = 24;
  const stageY = 48;
  const stageW = width - 48;
  const stageH = 128;
  const groundY = stageY + stageH - 22;

  // Parallax stars
  const rand = seededRand(4201);
  const stars = Array.from({ length: 28 }, (_, i) => {
    const sx = Math.round(stageX + 18 + rand() * (stageW - 36));
    const sy = Math.round(stageY + 10 + rand() * 58);
    const ss = rand() > 0.7 ? 2.8 : 1.8;
    const dur = (2.8 + (i % 5) * 0.6).toFixed(1);
    const delay = ((i % 6) * 0.4).toFixed(2);
    return `<rect class="sc-twinkle" x="${sx}" y="${sy}" width="${ss}" height="${ss}" rx="0" fill="${palette.squares[3]}" opacity="0.55" style="animation-duration:${dur}s; animation-delay:${delay}s"/>`;
  }).join('');

  // Pixel crescent moon
  const moonRows = ['0110', '1100', '1100', '1110', '0110'];
  const moonSvg = renderSprite(width - 130, stageY + 14, 4, moonRows, { '1': palette.squares[3] });

  // Seamless repeating pixel skyline (640px wide * 2 + 1 extra chunk)
  const bldgs = [
    { x: 0, w: 48, h: 36 }, { x: 56, w: 30, h: 52 }, { x: 96, w: 62, h: 28 },
    { x: 170, w: 38, h: 60 }, { x: 220, w: 72, h: 42 }, { x: 304, w: 34, h: 54 },
    { x: 350, w: 58, h: 30 }, { x: 420, w: 46, h: 48 }, { x: 478, w: 66, h: 38 },
    { x: 556, w: 44, h: 58 }, { x: 608, w: 28, h: 32 },
  ];
  const makeCityChunk = (offsetX) =>
    bldgs
      .map((b) => {
        const bx = offsetX + b.x;
        const by = groundY - b.h;
        const win = b.h > 40 ? `<rect x="${bx + 8}" y="${by + 10}" width="4" height="4" fill="${palette.squares[2]}" opacity="0.65"/><rect x="${bx + 18}" y="${by + 20}" width="4" height="4" fill="${palette.squares[2]}" opacity="0.5"/>` : '';
        const billboard = b.h === 60
          ? `<rect x="${bx + 6}" y="${by - 12}" width="26" height="11" rx="0" fill="${palette.surface}" stroke="${palette.borderStrong}" stroke-width="0.9"/>` +
            `<text x="${bx + 19}" y="${by - 3.5}" text-anchor="middle" font-size="6.8" font-weight="700" fill="${palette.text}">${billboardTag}</text>` +
            `<line x1="${bx + 19}" y1="${by - 12}" x2="${bx + 19}" y2="${by - 19}" stroke="${palette.borderStrong}" stroke-width="1"/>` +
            `<rect class="sc-twinkle" x="${bx + 17.5}" y="${by - 21}" width="3" height="3" rx="0" fill="${palette.accent}"/>`
          : '';
        return `<rect x="${bx}" y="${by}" width="${b.w}" height="${b.h}" rx="0" fill="${palette.surface}" stroke="${palette.border}" stroke-width="1"/>${win}${billboard}`;
      })
      .join('');
  const skyline = makeCityChunk(0) + makeCityChunk(640) + makeCityChunk(1280);

  // Seamless checkered pixel ground track
  const tileW = 16;
  const tilesCount = Math.ceil((stageW + 640) / tileW);
  const floorRows = [];
  for (let i = 0; i < tilesCount; i++) {
    const tx = i * tileW;
    floorRows.push(`<rect x="${tx}" y="${groundY}" width="${tileW - 2}" height="9" rx="0" fill="${palette.squares[2]}"/>`);
    floorRows.push(`<rect x="${tx}" y="${groundY + 11}" width="${tileW - 2}" height="9" rx="0" fill="${palette.squares[i % 2 === 0 ? 1 : 0]}"/>`);
  }

  // Pixel hero sprite (2-frame run cycle) with red fluttering scarf
  const heroColors = {
    W: palette.squares[4],
    G: palette.squares[2],
    R: palette.accent,
  };
  const heroFrame1 = [
    '000WWWW0',
    '00WGGWW0',
    '00WWWWW0',
    'RRRWWR00',
    'R0WWWWW0',
    '00WWWW00',
    '00W00W00',
    '0W0000W0',
    '0W0000W0',
  ];
  const heroFrame2 = [
    '000WWWW0',
    '00WGGWW0',
    '00WWWWW0',
    '0RRWWR00',
    'R0WWWW00',
    '00WWWW00',
    '000WW000',
    '00W00W00',
    '00W00W00',
  ];
  const heroX = 190;
  const heroY = groundY - heroFrame1.length * 4;

  // Pixel spike obstacle
  const spikeRows = ['00100', '01110', '01110', '11111', '11111'];
  const gemRows = ['010', '111', '010'];

  // HP bar in header
  const hpBlocks = [0, 1, 2, 3, 4]
    .map((i) => `<rect x="${width - 216 + i * 11}" y="22" width="8" height="10" rx="0" fill="${i === 4 ? palette.accent : palette.squares[4]}"/>`)
    .join('');

  const defs = `
    <clipPath id="stage1Clip">
      <rect x="${stageX}" y="${stageY}" width="${stageW}" height="${stageH}" rx="0"/>
    </clipPath>
  `;

  const extraCss = `
    .sc-twinkle { animation: scTwk 3.5s ease-in-out infinite alternate; }
    @keyframes scTwk { 0% { opacity: 0.2; } 100% { opacity: 0.9; } }
    .city-scroll { animation: cityMove 12s linear infinite; }
    @keyframes cityMove { from { transform: translateX(0); } to { transform: translateX(-640px); } }
    .ground-scroll { animation: gndMove 6s linear infinite; }
    @keyframes gndMove { from { transform: translateX(0); } to { transform: translateX(-640px); } }
    .run-f1 { animation: rf1 0.34s steps(1, end) infinite; }
    .run-f2 { animation: rf2 0.34s steps(1, end) infinite; }
    @keyframes rf1 { 0%, 49% { opacity: 1; } 50%, 100% { opacity: 0; } }
    @keyframes rf2 { 0%, 49% { opacity: 0; } 50%, 100% { opacity: 1; } }
    .hero-jump { animation: hJump 6s cubic-bezier(0.25, 0.85, 0.35, 1) infinite; }
    @keyframes hJump {
      0%, 22% { transform: translateY(0); }
      31% { transform: translateY(-48px); }
      37% { transform: translateY(-48px); }
      46%, 70% { transform: translateY(0); }
      79% { transform: translateY(-44px); }
      85% { transform: translateY(-44px); }
      94%, 100% { transform: translateY(0); }
    }
    .obs-1 { animation: obsRun1 6s linear infinite; }
    @keyframes obsRun1 {
      0% { transform: translateX(0); }
      100% { transform: translateX(-1320px); }
    }
    .obs-2 { animation: obsRun2 6s linear infinite; }
    @keyframes obsRun2 {
      0% { transform: translateX(0); }
      100% { transform: translateX(-1320px); }
    }
    .gem-bob { animation: gemFloat 6s linear infinite; }
    @keyframes gemFloat {
      0% { transform: translateX(0); opacity: 1; }
      33% { opacity: 1; }
      35%, 100% { transform: translateX(-1320px); opacity: 0; }
    }
    .score-pop { animation: scPop 6s ease-out infinite; }
    @keyframes scPop {
      0%, 33% { transform: translateY(0); opacity: 0; }
      37% { opacity: 1; }
      52% { transform: translateY(-22px); opacity: 0; }
      100% { transform: translateY(-22px); opacity: 0; }
    }
    .dust-puff { animation: dPuff 6s ease-out infinite; }
    @keyframes dPuff {
      0%, 20% { transform: translate(0, 0); opacity: 0; }
      24% { opacity: 0.85; }
      34% { transform: translate(-18px, -10px); opacity: 0; }
      45% { transform: translate(0, 0); opacity: 0; }
      49% { opacity: 0.85; }
      58% { transform: translate(-14px, -8px); opacity: 0; }
      100% { opacity: 0; }
    }
  `;

  const body = `
    <text x="42" y="31" font-size="12.5" font-weight="700" class="fg">${escapeXml(hudLeft)}</text>
    <text x="${width - 224}" y="31" text-anchor="end" font-size="10.5" font-weight="700" class="muted">${hudRight}</text>
    ${hpBlocks}
    <rect x="${width - 146}" y="24" width="6" height="6" rx="0" fill="${palette.accent}" class="sc-twinkle"/>
    <text x="${width - 42}" y="31" text-anchor="end" font-size="11" font-weight="700" class="muted">${escapeXml(rewindTag)}</text>

    ${recessedWell(stageX, stageY, stageW, stageH, 8, palette, isDark, true)}
    <g clip-path="url(#stage1Clip)">
      ${stars}
      ${moonSvg}
      <g class="city-scroll">${skyline}</g>
      <g class="ground-scroll">${floorRows.join('')}</g>

      <!-- Obstacles synced with hero jumps -->
      <g class="obs-1">${renderSprite(640, groundY - 20, 4, spikeRows, { '1': palette.squares[3] })}</g>
      <g class="obs-2">${renderSprite(1240, groundY - 20, 4, spikeRows, { '1': palette.squares[3] })}</g>

      <!-- Collectible red pixel gem at jump height -->
      <g class="gem-bob">${renderSprite(646, groundY - 64, 5, gemRows, { '1': palette.accent })}</g>
      <text class="score-pop transient-fx" opacity="0" x="${heroX + 18}" y="${heroY - 40}" font-size="11" font-weight="700" fill="${palette.accent}">${scoreText}</text>

      <!-- Time-rewind ghost afterimage + dust puffs + Pixel Runner Hero -->
      <g class="dust-puff transient-fx" opacity="0">
        <rect x="${heroX - 4}" y="${groundY - 6}" width="4" height="4" rx="0" fill="${palette.squares[3]}"/>
        <rect x="${heroX - 10}" y="${groundY - 10}" width="3" height="3" rx="0" fill="${palette.squares[2]}"/>
        <rect x="${heroX + 4}" y="${groundY - 5}" width="3" height="3" rx="0" fill="${palette.squares[3]}"/>
      </g>
      <g class="hero-jump" style="animation-delay:0.09s" opacity="0.26">
        ${renderSprite(heroX - 10, heroY, 4, heroFrame1, { W: palette.squares[2], G: palette.squares[1], R: palette.accent })}
      </g>
      <g class="hero-jump">
        ${renderSprite(heroX, heroY, 4, heroFrame1, heroColors, 'run-f1')}
        ${renderSprite(heroX, heroY, 4, heroFrame2, heroColors, 'run-f2', ' opacity="0"')}
      </g>
    </g>
  `;

  return wrapSvg({
    width,
    height,
    title: 'Stage 01 — Endless Runner pixel game scene',
    palette,
    fontCss,
    extraCss,
    defs,
    body,
  });
}

// Scene 2: STAGE 02 // FIREFLY_BOSS_FIGHT (1280x205)
async function renderBossSceneCard(palette) {
  const width = 1280;
  const height = 205;
  const isDark = isDarkPalette(palette);
  const hudLeft = 'STAGE 02 // FIREFLY_BOSS';
  const hudBoss = 'BOSS HP';
  const tagRight = 'LOCK-ON ACTIVE';
  const fontCss = await buildFontFaceCss(`${hudLeft}${hudBoss}${tagRight}0123456789`, true);

  const stageX = 24;
  const stageY = 48;
  const stageW = width - 48;
  const stageH = 136;
  const midY = stageY + stageH / 2;

  // Two-layer scrolling pixel starfield
  const rand = seededRand(8802);
  const makeStarLayer = (count, size, fill, offset) =>
    Array.from({ length: count }, () => {
      const sx = Math.round(stageX + rand() * stageW + offset);
      const sy = Math.round(stageY + 10 + rand() * (stageH - 20));
      return `<rect x="${sx}" y="${sy}" width="${size}" height="${size}" rx="0" fill="${fill}" opacity="0.6"/>`;
    }).join('');
  const farStars = makeStarLayer(24, 1.8, palette.squares[2], 0) + makeStarLayer(24, 1.8, palette.squares[2], stageW);
  const nearStars = makeStarLayer(14, 2.8, palette.squares[3], 0) + makeStarLayer(14, 2.8, palette.squares[3], stageW);

  // FireFly Starfighter sprite
  const shipColors = {
    W: palette.squares[4],
    G: palette.squares[2],
    R: palette.accent,
  };
  const shipRows = [
    '000GG000',
    '000WWWW0',
    '0RWWWWW0',
    'RRWWWWWW',
    '0RWWWWW0',
    '000WWWW0',
    '000GG000',
  ];
  const shipX = 160;
  const shipY = midY - 17;

  // Boss Mecha sprite (BUG_MONOLITH)
  const bossColors = {
    A: palette.squares[3],
    D: palette.squares[2],
    R: palette.accent,
    W: palette.squares[4],
  };
  const bossRows = [
    '000DDDDDDDD000',
    '0DDAAAAAAAAADD',
    'DAADAAAAAAADAA',
    'DAAAARRRRQAAAA'.replace('Q', 'R'),
    'AAAAARRWRRAAAA',
    'DAAAARRRRQAAAA'.replace('Q', 'R'),
    'DAADAAAAAAADAA',
    '0DDAAAAAAAAADD',
    '000D0D00D0D000',
  ];
  const bossFlashRows = bossRows.map((row) => row.replace(/[ADR]/g, 'W'));
  const bossX = width - 250;
  const bossY = midY - 27;

  // Boss HP 12 segments depleting in 3 synced volleys
  const hpSegs = Array.from({ length: 12 }, (_, i) => {
    const x = width - 294 + i * 11;
    const fill = i < 3 ? palette.accent : palette.squares[4];
    const cls = i >= 9 ? 'bhp-3' : i >= 6 ? 'bhp-2' : i >= 3 ? 'bhp-1' : '';
    return `<rect x="${x}" y="22" width="8" height="10" rx="0" fill="${palette.squares[0]}"/>` +
      `<rect${cls ? ` class="${cls}"` : ''} x="${x}" y="22" width="8" height="10" rx="0" fill="${fill}"/>`;
  }).join('');

  const travelDx = bossX - (shipX + 46);

  const defs = `
    <clipPath id="stage2Clip">
      <rect x="${stageX}" y="${stageY}" width="${stageW}" height="${stageH}" rx="0"/>
    </clipPath>
  `;

  const extraCss = `
    .sf-far { animation: sfFar 12s linear infinite; }
    @keyframes sfFar { from { transform: translateX(0); } to { transform: translateX(${-stageW}px); } }
    .sf-near { animation: sfNear 6s linear infinite; }
    @keyframes sfNear { from { transform: translateX(0); } to { transform: translateX(${-stageW}px); } }
    .ship-bob { animation: sBob 3.2s ease-in-out infinite; }
    @keyframes sBob { 0%, 100% { transform: translateY(-6px); } 50% { transform: translateY(6px); } }
    .thruster-flk { animation: tFlk 0.25s steps(2, start) infinite; }
    @keyframes tFlk { 0% { opacity: 1; } 100% { opacity: 0.45; } }
    .boss-hover { animation: bHov 3.6s ease-in-out infinite; }
    @keyframes bHov { 0%, 100% { transform: translateY(5px); } 50% { transform: translateY(-5px); } }
    .bolt { animation: boltFire 6s linear infinite; }
    @keyframes boltFire {
      0%, 2% { transform: translateX(0); opacity: 0; }
      4% { opacity: 1; }
      18% { transform: translateX(${travelDx}px); opacity: 1; }
      20%, 100% { transform: translateX(${travelDx}px); opacity: 0; }
    }
    .boss-hit { animation: bFlash 6s ease-out infinite; }
    @keyframes bFlash {
      0%, 18% { opacity: 0; }
      19.5% { opacity: 0.85; }
      23%, 100% { opacity: 0; }
    }
    .hit-spark { animation: hBurst 6s ease-out infinite; }
    @keyframes hBurst {
      0%, 18% { transform: scale(0.4); opacity: 0; }
      20% { transform: scale(1.1); opacity: 1; }
      28%, 100% { transform: scale(1.8); opacity: 0; }
    }
    .bhp-3 { animation: hpCut3 6s steps(1, end) infinite; }
    @keyframes hpCut3 { 0%, 19% { opacity: 1; } 20%, 94% { opacity: 0; } 95%, 100% { opacity: 1; } }
    .bhp-2 { animation: hpCut2 6s steps(1, end) infinite; }
    @keyframes hpCut2 { 0%, 49% { opacity: 1; } 50%, 94% { opacity: 0; } 95%, 100% { opacity: 1; } }
    .bhp-1 { animation: hpCut1 6s steps(1, end) infinite; }
    @keyframes hpCut1 { 0%, 79% { opacity: 1; } 80%, 94% { opacity: 0; } 95%, 100% { opacity: 1; } }
    .ship-recoil { animation: sRecoil 1.8s ease-out infinite; }
    @keyframes sRecoil { 0%, 88%, 100% { transform: translateX(0); } 4% { transform: translateX(-5px); } 16% { transform: translateX(0); } }
    .boss-shield { animation: bShield 6s ease-out infinite; }
    @keyframes bShield { 0%, 30% { opacity: 0; } 34% { opacity: 0.72; } 44%, 100% { opacity: 0; } }
    .boss-orb { animation: bOrb 6s linear infinite; }
    @keyframes bOrb {
      0%, 28% { transform: translateX(0); opacity: 0; }
      32% { opacity: 1; }
      56% { transform: translateX(${-travelDx - 110}px); opacity: 0.9; }
      60%, 100% { transform: translateX(${-travelDx - 110}px); opacity: 0; }
    }
  `;

  const body = `
    <text x="42" y="31" font-size="12.5" font-weight="700" class="fg">${escapeXml(hudLeft)}</text>
    <text x="${width - 302}" y="31" text-anchor="end" font-size="10.5" font-weight="700" class="muted">${hudBoss}</text>
    ${hpSegs}
    <text x="${width - 42}" y="31" text-anchor="end" font-size="11" font-weight="700" fill="${palette.accent}">${escapeXml(tagRight)}</text>

    ${recessedWell(stageX, stageY, stageW, stageH, 8, palette, isDark, true)}
    <g clip-path="url(#stage2Clip)">
      <g class="sf-far">${farStars}</g>
      <g class="sf-near">${nearStars}</g>

      <!-- Subtle dashed targeting sightline -->
      <line x1="${shipX + 54}" y1="${midY}" x2="${bossX - 10}" y2="${midY}" stroke="${palette.border}" stroke-width="1" stroke-dasharray="4 8"/>

      <!-- 3 staggered laser bolts -->
      <g class="bolt transient-fx" opacity="0" style="animation-delay:0s">
        <rect x="${shipX + 48}" y="${midY - 2}" width="26" height="4" rx="0" fill="${palette.squares[4]}"/>
        <rect x="${shipX + 68}" y="${midY - 2}" width="8" height="4" rx="0" fill="${palette.accent}"/>
      </g>
      <g class="bolt transient-fx" opacity="0" style="animation-delay:1.8s">
        <rect x="${shipX + 48}" y="${midY - 2}" width="26" height="4" rx="0" fill="${palette.squares[4]}"/>
        <rect x="${shipX + 68}" y="${midY - 2}" width="8" height="4" rx="0" fill="${palette.accent}"/>
      </g>
      <g class="bolt transient-fx" opacity="0" style="animation-delay:3.6s">
        <rect x="${shipX + 48}" y="${midY - 2}" width="26" height="4" rx="0" fill="${palette.squares[4]}"/>
        <rect x="${shipX + 68}" y="${midY - 2}" width="8" height="4" rx="0" fill="${palette.accent}"/>
      </g>

      <!-- Boss counter-fire plasma orbs -->
      <g class="boss-orb transient-fx" opacity="0">
        <rect x="${bossX - 10}" y="${midY - 26}" width="7" height="7" rx="0" fill="${palette.accent}"/>
        <rect x="${bossX - 8.5}" y="${midY - 24.5}" width="4" height="4" rx="0" fill="${palette.squares[4]}"/>
      </g>
      <g class="boss-orb transient-fx" opacity="0" style="animation-delay:1.4s">
        <rect x="${bossX - 10}" y="${midY + 20}" width="7" height="7" rx="0" fill="${palette.accent}"/>
        <rect x="${bossX - 8.5}" y="${midY + 21.5}" width="4" height="4" rx="0" fill="${palette.squares[4]}"/>
      </g>

      <!-- FireFly starfighter with firing recoil -->
      <g class="ship-bob">
        <g class="ship-recoil anim-visible">
          <rect class="thruster-flk" x="${shipX - 12}" y="${midY - 2}" width="12" height="4" rx="0" fill="${palette.accent}"/>
          ${renderSprite(shipX, shipY, 5, shipRows, shipColors)}
        </g>
      </g>

      <!-- Boss Mecha + shield arc + white hit flash + impact sparks -->
      <g class="boss-hover">
        <path class="boss-shield transient-fx" opacity="0" d="M${bossX - 10} ${midY - 30} Q${bossX - 24} ${midY} ${bossX - 10} ${midY + 30}" fill="none" stroke="${palette.accent}" stroke-width="2" stroke-dasharray="4 3" stroke-linecap="round"/>
        ${renderSprite(bossX, bossY, 6, bossRows, bossColors)}
        ${renderSprite(bossX, bossY, 6, bossFlashRows, { W: palette.squares[4] }, 'boss-hit transient-fx', ' opacity="0"')}
        ${renderSprite(bossX, bossY, 6, bossFlashRows, { W: palette.squares[4] }, 'boss-hit transient-fx', ' opacity="0" style="animation-delay:1.8s"')}
        ${renderSprite(bossX, bossY, 6, bossFlashRows, { W: palette.squares[4] }, 'boss-hit transient-fx', ' opacity="0" style="animation-delay:3.6s"')}
        <g class="hit-spark transient-fx" opacity="0" style="transform-origin:${bossX + 18}px ${midY}px">
          <rect x="${bossX + 6}" y="${midY - 18}" width="5" height="5" rx="0" fill="${palette.accent}"/>
          <rect x="${bossX + 2}" y="${midY + 14}" width="4" height="4" rx="0" fill="${palette.squares[4]}"/>
          <rect x="${bossX + 28}" y="${midY - 20}" width="4" height="4" rx="0" fill="${palette.squares[4]}"/>
          <rect x="${bossX + 24}" y="${midY + 16}" width="5" height="5" rx="0" fill="${palette.accent}"/>
        </g>
      </g>
    </g>
  `;

  return wrapSvg({
    width,
    height,
    title: 'Stage 02 — Space Shooter Boss Fight pixel game scene',
    palette,
    fontCss,
    extraCss,
    defs,
    body,
  });
}

// Action Button Card — Clean Single-Frame Arcade Button (296x72)
async function renderActionCard(action, index, palette) {
  const width = 296;
  const height = 72;
  const isAccent = Boolean(action.accent);
  const tagText = String(action.tag || 'GO').toUpperCase();
  const keyText = String(action.key || '>');
  const labelText = String(action.label || '');
  const usedChars = `${keyText}${tagText}${labelText}[]↗`;
  const fontCss = await buildFontFaceCss(usedChars, true);

  const extraCss = `
    .ac-pip { animation: acPulse 2.4s steps(2, start) infinite; }
    @keyframes acPulse { 0%, 55% { opacity: 1; } 56%, 100% { opacity: 0.25; } }
    .ac-cap { animation: acPress 5s ease-in-out infinite; }
    @keyframes acPress {
      0%, 14%, 36%, 100% { transform: translateY(0); }
      20%, 30% { transform: translateY(1.5px); }
    }
  `;

  const body = `
    <rect x="2.5" y="2.5" width="6" height="${height - 5}" fill="${isAccent ? palette.accent : palette.borderStrong}"/>
    <g class="ac-cap anim-visible" style="animation-delay:${(index * 1.1).toFixed(2)}s">
      <rect x="20" y="22" width="52" height="28" fill="${isAccent ? palette.accent : palette.recess}" stroke="${isAccent ? palette.accent : palette.borderStrong}" stroke-width="1.5"/>
      <text x="46" y="40" text-anchor="middle" font-size="10.5" font-weight="700" fill="${isAccent ? '#FFFFFF' : palette.text}">${escapeXml(tagText)}</text>

      <text x="84" y="41" font-size="14" font-weight="700" class="fg">${escapeXml(labelText)}</text>

      <rect class="ac-pip" x="${width - 24}" y="14" width="6" height="6" fill="${isAccent ? palette.accent : palette.squares[3]}" style="animation-delay:${(index * 0.45).toFixed(2)}s"/>
      <text x="${width - 16}" y="54" text-anchor="end" font-size="13" font-weight="700" fill="${isAccent ? palette.accent : palette.textSecondary}">↗</text>
    </g>
  `;

  return wrapSvg({
    width,
    height,
    title: `${tagText} — ${labelText}`,
    palette,
    borderColor: isAccent ? palette.accent : palette.borderStrong,
    fontCss,
    extraCss,
    body,
  });
}

// Drawer Toggle Card — state: 'closed' (▼) | 'open' (▲) | 'toggle' (▲/▼ for GitHub README)
async function renderDrawerToggleCard(palette, state = 'toggle') {
  const width = 1280;
  const height = 62;
  const left =
    state === 'open'
      ? '[ - ] SECRET ARCHIVE // MORE GAMES & INTERACTIVE QUESTS'
      : state === 'closed'
      ? '[ + ] SECRET ARCHIVE // MORE GAMES & INTERACTIVE QUESTS'
      : '[ +/- ] SECRET ARCHIVE // MORE GAMES & INTERACTIVE QUESTS';
  const right =
    state === 'open'
      ? 'CLICK TO COLLAPSE'
      : state === 'closed'
      ? 'CLICK TO EXPAND'
      : 'TOGGLE ARCHIVE';
  const fontCss = await buildFontFaceCss(left + right, true);

  const extraCss = `
    .dr-pip { animation: drBlink 1.8s steps(2, start) infinite; }
    @keyframes drBlink { 0%, 55% { opacity: 1; } 56%, 100% { opacity: 0.25; } }
    .dr-arr { animation: drBounce 2s ease-in-out infinite; }
    @keyframes drBounce { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(${state === 'open' ? '-2.5px' : '2.5px'}); } }
  `;

  const arrowSvg =
    state === 'open'
      ? `<polygon class="dr-arr" points="${width - 54},35 ${width - 42},35 ${width - 48},27" fill="${palette.accent}"/>`
      : state === 'closed'
      ? `<polygon class="dr-arr" points="${width - 54},27 ${width - 42},27 ${width - 48},35" fill="${palette.accent}"/>`
      : `<polygon points="${width - 53},29 ${width - 43},29 ${width - 48},23" fill="${palette.accent}"/><polygon points="${width - 53},33 ${width - 43},33 ${width - 48},39" fill="${palette.accent}"/>`;

  const body = `
    <rect class="dr-pip" x="26" y="27" width="8" height="8" fill="${palette.accent}"/>
    <text x="44" y="36" font-size="13.5" font-weight="700" class="fg">${escapeXml(left)}</text>
    <rect x="${width - 224}" y="19" width="198" height="24" fill="${palette.surface}" stroke="${palette.border}" stroke-width="1"/>
    <text x="${width - 138}" y="35" text-anchor="middle" font-size="10.5" font-weight="700" class="muted">${escapeXml(right)}</text>
    ${arrowSvg}
  `;

  return wrapSvg({
    width,
    height,
    title: right,
    palette,
    fontCss,
    extraCss,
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
  const actions = (config.actions || []).slice(0, 4);
  const archive = config.archive || [];

  const actionRow = actions
    .map((a, i) => `  ${linkedPicture(`action-${i + 1}`, `${a.tag}: ${a.label}`, '23%', a.url)}`)
    .join('\n  &nbsp;\n');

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

  const archiveRows = archive
    .map((r) => `| [\`${r.name}\`](${r.url}) | ${r.type} | ${r.description} |`)
    .join('\n');

  const questUrl =
    actions.find((a) => String(a.tag || '').toUpperCase() === 'QUEST')?.url ||
    `https://github.com/${config.username}/${config.username}/issues/new`;

  return `<p align="center">
  ${pictureTag('header', `${config.shortName} — ${config.role}`, '100%')}
</p>

<p align="center">
${actionRow}
</p>

<p align="center">
  ${pictureTag('scene-runner', 'Stage 01 — Endless Runner pixel game scene', '100%')}
</p>

<p align="center">
  ${pictureTag('about', `About ${config.shortName} as quest log`, '100%')}
</p>

<p align="center">
  ${pictureTag('stack', 'Equipped tech stack loadout', '100%')}
</p>

<p align="center">
  ${pictureTag('stats', 'Player stats towers', '49%')}
  &nbsp;
  ${pictureTag('languages', 'Skill matrix languages grid', '49%')}
</p>

<p align="center">
  ${pictureTag('streak', 'Combo streak and contribution calendar', '100%')}
</p>

<p align="center">
  ${pictureTag('scene-boss', 'Stage 02 — Space Shooter Boss Fight pixel game scene', '100%')}
</p>

<p align="center">
  ${pictureTag('projects-heading', 'Select cartridge — pinned projects', '100%')}
</p>

${projectRows.join('\n\n')}

<p align="center">
${linkRow}
</p>

<details>
  <summary align="center">
    ${pictureTag('drawer-toggle', 'Click to expand Secret Game Archive & Interactive Quests', '100%')}
  </summary>
  <br />

| Cartridge | Stack | Description |
| :--- | :--- | :--- |
${archiveRows}

  <p align="center">
    <strong>Want to collab or challenge GONIE?</strong> &nbsp;
    <a href="${escapeXml(questUrl)}"><strong>[ ! ] OPEN A QUEST (NEW ISSUE)</strong></a>
    &nbsp; · &nbsp;
    <a href="https://wsoserious.dev"><strong>[ &gt; ] VISIT WSOSERIOUS.DEV</strong></a>
  </p>
</details>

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
      ['header', renderHeaderCard(config, data, palette, mode, avatarGrid)],
      ['scene-runner', renderRunnerSceneCard(palette)],
      ['about', renderAboutCard(config, palette)],
      ['stack', renderStackCard(config, palette)],
      ['stats', renderStatsCard(data, palette)],
      ['languages', renderLanguagesCard(data, palette)],
      ['streak', renderStreakCard(data, palette)],
      ['scene-boss', renderBossSceneCard(palette)],
      ['projects-heading', renderProjectsHeadingCard(palette)],
      ['drawer-toggle', renderDrawerToggleCard(palette, 'toggle')],
      ['drawer-toggle-closed', renderDrawerToggleCard(palette, 'closed')],
      ['drawer-toggle-open', renderDrawerToggleCard(palette, 'open')],
      ['footer', renderFooterCard(palette)],
    ];

    (config.actions || []).slice(0, 4).forEach((a, i) => {
      tasks.push([`action-${i + 1}`, renderActionCard(a, i, palette)]);
    });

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
