import zlib from 'zlib';
import { ALL_LEADS, LeadName, StandardLeadName } from '../types/ecg';
import { MorphologyEvaluationResult } from './morphologyEvaluator';
import { SignalAnalysisResult } from './signalAnalyzer';

/**
 * Pure TypeScript PNG encoder + 25 mm/s 12-lead ECG paper & annotation rasterizer.
 * Zero external native dependencies (uses Node built-in zlib only).
 */

const PALETTE: Array<[number, number, number, number]> = [
  [255, 251, 248, 255], // 0: ECG paper background (#FFFBF8)
  [248, 224, 220, 255], // 1: Minor 1mm grid (#F8E0DC)
  [233, 182, 176, 255], // 2: Major 5mm grid (#E9B6B0)
  [24, 28, 32, 255],    // 3: ECG ink & primary dark text (#181C20)
  [96, 108, 118, 255],  // 4: Secondary muted text (#606C76)
  [16, 152, 92, 255],   // 5: R-peak marker (green)
  [0, 128, 184, 255],   // 6: QRS onset/offset [J] marker (cyan-blue)
  [214, 122, 0, 255],   // 7: Anterograde P marker (amber)
  [196, 28, 144, 255],  // 8: Retrograde P' marker (magenta)
  [112, 64, 200, 255],  // 9: T-wave marker (purple)
  [220, 72, 16, 255],   // 10: Extra diastolic P marker (orange)
  [200, 32, 48, 255],   // 11: Error / failed lead highlight (red)
  [255, 238, 238, 255], // 12: Failed lead header tint
  [242, 245, 247, 255], // 13: Top banner background
  [210, 218, 224, 255], // 14: Divider / border gray
  [180, 120, 0, 255],   // 15: Warning highlight (dark amber)
];

const C_BG = 0;
const C_GRID_MINOR = 1;
const C_GRID_MAJOR = 2;
const C_INK = 3;
const C_MUTED = 4;
const C_R = 5;
const C_QRS = 6;
const C_P = 7;
const C_P_PRIME = 8;
const C_T = 9;
const C_P_EXTRA = 10;
const C_ERR = 11;
const C_ERR_BG = 12;
const C_HEADER_BG = 13;
const C_BORDER = 14;
const C_WARN = 15;

// 5x7 bitmap font glyphs (5 columns wide, 7 rows tall, MSB=leftmost bit in 5-bit row)
const FONT_5X7: Record<string, number[]> = {
  ' ': [0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00],
  '!': [0x04, 0x04, 0x04, 0x04, 0x04, 0x00, 0x04],
  '"': [0x0a, 0x0a, 0x0a, 0x00, 0x00, 0x00, 0x00],
  '#': [0x0a, 0x0a, 0x1f, 0x0a, 0x1f, 0x0a, 0x0a],
  '%': [0x19, 0x1a, 0x04, 0x04, 0x0b, 0x13, 0x00],
  "'": [0x04, 0x04, 0x08, 0x00, 0x00, 0x00, 0x00],
  '(': [0x02, 0x04, 0x08, 0x08, 0x08, 0x04, 0x02],
  ')': [0x08, 0x04, 0x02, 0x02, 0x02, 0x04, 0x08],
  '+': [0x00, 0x04, 0x04, 0x1f, 0x04, 0x04, 0x00],
  ',': [0x00, 0x00, 0x00, 0x00, 0x00, 0x04, 0x08],
  '-': [0x00, 0x00, 0x00, 0x1f, 0x00, 0x00, 0x00],
  '.': [0x00, 0x00, 0x00, 0x00, 0x00, 0x04, 0x04],
  '/': [0x01, 0x02, 0x02, 0x04, 0x08, 0x08, 0x10],
  '0': [0x0e, 0x11, 0x13, 0x15, 0x19, 0x11, 0x0e],
  '1': [0x04, 0x0c, 0x04, 0x04, 0x04, 0x04, 0x0e],
  '2': [0x0e, 0x11, 0x01, 0x06, 0x08, 0x10, 0x1f],
  '3': [0x0e, 0x11, 0x01, 0x06, 0x01, 0x11, 0x0e],
  '4': [0x02, 0x06, 0x0a, 0x12, 0x1f, 0x02, 0x02],
  '5': [0x1f, 0x10, 0x1e, 0x01, 0x01, 0x11, 0x0e],
  '6': [0x06, 0x08, 0x10, 0x1e, 0x11, 0x11, 0x0e],
  '7': [0x1f, 0x01, 0x02, 0x04, 0x08, 0x08, 0x08],
  '8': [0x0e, 0x11, 0x11, 0x0e, 0x11, 0x11, 0x0e],
  '9': [0x0e, 0x11, 0x11, 0x0f, 0x01, 0x02, 0x0c],
  ':': [0x00, 0x04, 0x04, 0x00, 0x04, 0x04, 0x00],
  ';': [0x00, 0x04, 0x04, 0x00, 0x04, 0x04, 0x08],
  '<': [0x02, 0x04, 0x08, 0x10, 0x08, 0x04, 0x02],
  '=': [0x00, 0x00, 0x1f, 0x00, 0x1f, 0x00, 0x00],
  '>': [0x08, 0x04, 0x02, 0x01, 0x02, 0x04, 0x08],
  '[': [0x0e, 0x08, 0x08, 0x08, 0x08, 0x08, 0x0e],
  ']': [0x0e, 0x02, 0x02, 0x02, 0x02, 0x02, 0x0e],
  '_': [0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x1f],
  '|': [0x04, 0x04, 0x04, 0x04, 0x04, 0x04, 0x04],
  'A': [0x0e, 0x11, 0x11, 0x1f, 0x11, 0x11, 0x11],
  'B': [0x1e, 0x11, 0x11, 0x1e, 0x11, 0x11, 0x1e],
  'C': [0x0e, 0x11, 0x10, 0x10, 0x10, 0x11, 0x0e],
  'D': [0x1c, 0x12, 0x11, 0x11, 0x11, 0x12, 0x1c],
  'E': [0x1f, 0x10, 0x10, 0x1e, 0x10, 0x10, 0x1f],
  'F': [0x1f, 0x10, 0x10, 0x1e, 0x10, 0x10, 0x10],
  'G': [0x0e, 0x11, 0x10, 0x17, 0x11, 0x11, 0x0f],
  'H': [0x11, 0x11, 0x11, 0x1f, 0x11, 0x11, 0x11],
  'I': [0x0e, 0x04, 0x04, 0x04, 0x04, 0x04, 0x0e],
  'J': [0x07, 0x02, 0x02, 0x02, 0x12, 0x12, 0x0c],
  'K': [0x11, 0x12, 0x14, 0x18, 0x14, 0x12, 0x11],
  'L': [0x10, 0x10, 0x10, 0x10, 0x10, 0x10, 0x1f],
  'M': [0x11, 0x1b, 0x15, 0x15, 0x11, 0x11, 0x11],
  'N': [0x11, 0x19, 0x15, 0x13, 0x11, 0x11, 0x11],
  'O': [0x0e, 0x11, 0x11, 0x11, 0x11, 0x11, 0x0e],
  'P': [0x1e, 0x11, 0x11, 0x1e, 0x10, 0x10, 0x10],
  'Q': [0x0e, 0x11, 0x11, 0x11, 0x15, 0x12, 0x0d],
  'R': [0x1e, 0x11, 0x11, 0x1e, 0x14, 0x12, 0x11],
  'S': [0x0f, 0x10, 0x10, 0x0e, 0x01, 0x01, 0x1e],
  'T': [0x1f, 0x04, 0x04, 0x04, 0x04, 0x04, 0x04],
  'U': [0x11, 0x11, 0x11, 0x11, 0x11, 0x11, 0x0e],
  'V': [0x11, 0x11, 0x11, 0x11, 0x11, 0x0a, 0x04],
  'W': [0x11, 0x11, 0x11, 0x15, 0x15, 0x1b, 0x11],
  'X': [0x11, 0x11, 0x0a, 0x04, 0x0a, 0x11, 0x11],
  'Y': [0x11, 0x11, 0x0a, 0x04, 0x04, 0x04, 0x04],
  'Z': [0x1f, 0x01, 0x02, 0x04, 0x08, 0x10, 0x1f],
  'a': [0x00, 0x00, 0x0e, 0x01, 0x0f, 0x11, 0x0f],
  'b': [0x10, 0x10, 0x1e, 0x11, 0x11, 0x11, 0x1e],
  'c': [0x00, 0x00, 0x0f, 0x10, 0x10, 0x10, 0x0f],
  'd': [0x01, 0x01, 0x0f, 0x11, 0x11, 0x11, 0x0f],
  'e': [0x00, 0x00, 0x0e, 0x11, 0x1f, 0x10, 0x0f],
  'f': [0x06, 0x09, 0x08, 0x1e, 0x08, 0x08, 0x08],
  'g': [0x00, 0x0f, 0x11, 0x11, 0x0f, 0x01, 0x0e],
  'h': [0x10, 0x10, 0x1e, 0x11, 0x11, 0x11, 0x11],
  'i': [0x04, 0x00, 0x0c, 0x04, 0x04, 0x04, 0x0e],
  'j': [0x02, 0x00, 0x06, 0x02, 0x02, 0x12, 0x0c],
  'k': [0x10, 0x10, 0x12, 0x14, 0x18, 0x14, 0x12],
  'l': [0x0c, 0x04, 0x04, 0x04, 0x04, 0x04, 0x0e],
  'm': [0x00, 0x00, 0x1a, 0x15, 0x15, 0x15, 0x11],
  'n': [0x00, 0x00, 0x1e, 0x11, 0x11, 0x11, 0x11],
  'o': [0x00, 0x00, 0x0e, 0x11, 0x11, 0x11, 0x0e],
  'p': [0x00, 0x1e, 0x11, 0x11, 0x1e, 0x10, 0x10],
  'q': [0x00, 0x0f, 0x11, 0x11, 0x0f, 0x01, 0x01],
  'r': [0x00, 0x00, 0x16, 0x19, 0x10, 0x10, 0x10],
  's': [0x00, 0x00, 0x0f, 0x10, 0x0e, 0x01, 0x1e],
  't': [0x08, 0x08, 0x1e, 0x08, 0x08, 0x09, 0x06],
  'u': [0x00, 0x00, 0x11, 0x11, 0x11, 0x11, 0x0f],
  'v': [0x00, 0x00, 0x11, 0x11, 0x11, 0x0a, 0x04],
  'w': [0x00, 0x00, 0x11, 0x11, 0x15, 0x15, 0x0a],
  'x': [0x00, 0x00, 0x11, 0x0a, 0x04, 0x0a, 0x11],
  'y': [0x00, 0x11, 0x11, 0x0f, 0x01, 0x11, 0x0e],
  'z': [0x00, 0x00, 0x1f, 0x02, 0x04, 0x08, 0x1f],
  '°': [0x06, 0x09, 0x06, 0x00, 0x00, 0x00, 0x00],
  '≥': [0x10, 0x08, 0x04, 0x08, 0x10, 0x00, 0x1f],
  '≤': [0x02, 0x04, 0x08, 0x04, 0x02, 0x00, 0x1f],
  '±': [0x04, 0x04, 0x1f, 0x04, 0x04, 0x00, 0x1f],
  '·': [0x00, 0x00, 0x00, 0x04, 0x00, 0x00, 0x00],
};

function normalizeGlyphChar(ch: string): string {
  if (FONT_5X7[ch]) return ch;
  const map: Record<string, string> = {
    á: 'a',
    é: 'e',
    í: 'i',
    ó: 'o',
    ú: 'u',
    ü: 'u',
    ñ: 'n',
    Á: 'A',
    É: 'E',
    Í: 'I',
    Ó: 'O',
    Ú: 'U',
    Ü: 'U',
    Ñ: 'N',
    'º': '°',
    '—': '-',
    '–': '-',
    '→': '>',
  };
  return map[ch] ?? '?';
}

class IndexedCanvas {
  readonly width: number;
  readonly height: number;
  readonly data: Uint8Array;

  constructor(width: number, height: number, fillIdx: number) {
    this.width = width;
    this.height = height;
    this.data = new Uint8Array(width * height);
    this.data.fill(fillIdx);
  }

  setPixel(x: number, y: number, colorIdx: number): void {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (ix < 0 || ix >= this.width || iy < 0 || iy >= this.height) return;
    this.data[iy * this.width + ix] = colorIdx;
  }

  fillRect(x: number, y: number, w: number, h: number, colorIdx: number): void {
    const x0 = Math.max(0, Math.floor(x));
    const y0 = Math.max(0, Math.floor(y));
    const x1 = Math.min(this.width, Math.ceil(x + w));
    const y1 = Math.min(this.height, Math.ceil(y + h));
    for (let py = y0; py < y1; py++) {
      const row = py * this.width;
      for (let px = x0; px < x1; px++) {
        this.data[row + px] = colorIdx;
      }
    }
  }

  drawHLine(x0: number, x1: number, y: number, colorIdx: number): void {
    const iy = Math.round(y);
    if (iy < 0 || iy >= this.height) return;
    const start = Math.max(0, Math.floor(Math.min(x0, x1)));
    const end = Math.min(this.width - 1, Math.ceil(Math.max(x0, x1)));
    const row = iy * this.width;
    for (let px = start; px <= end; px++) this.data[row + px] = colorIdx;
  }

  drawVLine(x: number, y0: number, y1: number, colorIdx: number): void {
    const ix = Math.round(x);
    if (ix < 0 || ix >= this.width) return;
    const start = Math.max(0, Math.floor(Math.min(y0, y1)));
    const end = Math.min(this.height - 1, Math.ceil(Math.max(y0, y1)));
    for (let py = start; py <= end; py++) this.data[py * this.width + ix] = colorIdx;
  }

  drawLine(x0: number, y0: number, x1: number, y1: number, colorIdx: number, thickness = 1): void {
    let ix0 = Math.round(x0);
    let iy0 = Math.round(y0);
    const ix1 = Math.round(x1);
    const iy1 = Math.round(y1);
    const dx = Math.abs(ix1 - ix0);
    const dy = Math.abs(iy1 - iy0);
    const sx = ix0 < ix1 ? 1 : -1;
    const sy = iy0 < iy1 ? 1 : -1;
    let err = dx - dy;

    while (true) {
      if (thickness <= 1) {
        this.setPixel(ix0, iy0, colorIdx);
      } else {
        this.setPixel(ix0, iy0, colorIdx);
        this.setPixel(ix0, iy0 + 1, colorIdx);
        this.setPixel(ix0 + 1, iy0, colorIdx);
      }
      if (ix0 === ix1 && iy0 === iy1) break;
      const e2 = 2 * err;
      if (e2 > -dy) {
        err -= dy;
        ix0 += sx;
      }
      if (e2 < dx) {
        err += dx;
        iy0 += sy;
      }
    }
  }

  drawCircle(cx: number, cy: number, r: number, colorIdx: number): void {
    const r2 = r * r;
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (dx * dx + dy * dy <= r2) {
          this.setPixel(cx + dx, cy + dy, colorIdx);
        }
      }
    }
  }

  drawText(x: number, y: number, text: string, colorIdx: number, scale = 1): void {
    let cursorX = Math.round(x);
    const baseY = Math.round(y);
    for (let idx = 0; idx < text.length; idx++) {
      const ch = normalizeGlyphChar(text[idx]);
      const glyph = FONT_5X7[ch] ?? FONT_5X7[' '];
      for (let row = 0; row < 7; row++) {
        const bits = glyph[row];
        for (let col = 0; col < 5; col++) {
          if ((bits >> (4 - col)) & 1) {
            if (scale === 1) {
              this.setPixel(cursorX + col, baseY + row, colorIdx);
            } else {
              this.fillRect(cursorX + col * scale, baseY + row * scale, scale, scale, colorIdx);
            }
          }
        }
      }
      cursorX += 6 * scale;
    }
  }
}

const CRC32_TABLE = (() => {
  const tbl = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    tbl[n] = c >>> 0;
  }
  return tbl;
})();

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC32_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function encodeIndexedPng(canvas: IndexedCanvas): Buffer {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(canvas.width, 0);
  ihdr.writeUInt32BE(canvas.height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 3; // indexed-color (PLTE)
  ihdr[10] = 0; // compression
  ihdr[11] = 0; // filter
  ihdr[12] = 0; // non-interlaced

  const plte = Buffer.alloc(PALETTE.length * 3);
  for (let i = 0; i < PALETTE.length; i++) {
    plte[i * 3] = PALETTE[i][0];
    plte[i * 3 + 1] = PALETTE[i][1];
    plte[i * 3 + 2] = PALETTE[i][2];
  }

  // Raw scanlines with filter byte 0 per row
  const stride = canvas.width + 1;
  const raw = Buffer.alloc(stride * canvas.height);
  for (let y = 0; y < canvas.height; y++) {
    const dstRow = y * stride;
    raw[dstRow] = 0; // None filter
    const srcStart = y * canvas.width;
    raw.set(canvas.data.subarray(srcStart, srcStart + canvas.width), dstRow + 1);
  }

  const compressed = zlib.deflateSync(raw, { level: 6 });

  return Buffer.concat([
    signature,
    pngChunk('IHDR', ihdr),
    pngChunk('PLTE', plte),
    pngChunk('IDAT', compressed),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

function truncateText(str: string, maxChars: number): string {
  if (str.length <= maxChars) return str;
  return str.slice(0, Math.max(0, maxChars - 3)) + '...';
}

export interface RenderAuditPngInput {
  id: string;
  diagnosis: string;
  evaluation: MorphologyEvaluationResult;
  signals: Record<StandardLeadName, Float32Array>;
}

/**
 * Renders a 12-lead ECG sheet (full 10s per lead at true 25 mm/s, 10 mm/mV)
 * with calibration pulses, millimeter grid, detector annotations (R, QRS onset/J, P, P', T),
 * failed lead highlights, and expected-vs-measured banner.
 */
export function renderFailedEcgPng(input: RenderAuditPngInput): Buffer {
  const { id, diagnosis, evaluation, signals } = input;
  const durationSec = evaluation.durationSec;
  const fs = evaluation.fs;

  // Calibration: 25 mm/s @ 4 px/mm -> 100 px/s; 10 mm/mV @ 4 px/mm -> 40 px/mV
  const pxPerMm = 4;
  const pxPerSec = 25 * pxPerMm; // 100 px/s (1 small box = 4 px = 40 ms, 1 large box = 20 px = 200 ms)
  const pxPerMv = 10 * pxPerMm;  // 40 px/mV (1 small box = 4 px = 0.1 mV, 1 large box = 20 px = 0.5 mV)

  const leftMargin = 112;
  const calWidth = 6 * pxPerMm; // 1mm pre + 5mm pulse (20px) + spacer
  const traceStartX = leftMargin + calWidth + 8;
  const traceWidth = Math.round(durationSec * pxPerSec); // 1000 px for 10s
  const rightMargin = 20;
  const width = traceStartX + traceWidth + rightMargin;

  const failedFindings = evaluation.expectations.filter(
    (e) => e.applicable && !e.passed
  );
  const failedLeadSet = new Set<LeadName>();
  const warnLeadSet = new Set<LeadName>();
  for (const f of failedFindings) {
    const targets = f.failedLeads.length > 0 ? f.failedLeads : f.leads;
    for (const l of targets) {
      if (f.severity === 'error') failedLeadSet.add(l);
      else warnLeadSet.add(l);
    }
  }

  const maxLines = Math.min(8, failedFindings.length);
  const headerHeight = 84 + maxLines * 24 + 28;
  const rowHeight = 88;
  const bottomFooter = 28;
  const height = headerHeight + ALL_LEADS.length * rowHeight + bottomFooter;

  const canvas = new IndexedCanvas(width, height, C_BG);

  // 1. Top header & expected-vs-measured summary banner
  canvas.fillRect(0, 0, width, headerHeight, C_HEADER_BG);
  canvas.drawHLine(0, width - 1, headerHeight - 1, C_BORDER);

  canvas.drawText(16, 14, `${id}  |  ${truncateText(diagnosis, 76)}`, C_INK, 2);
  canvas.drawText(
    16,
    38,
    `RhythmId: ${evaluation.rhythmId}   |   Spec: ${evaluation.specStatus}   |   Errores: ${evaluation.errorCount}   Warnings: ${evaluation.warningCount}   |   Eje medido I/aVF: ${evaluation.axisMeasurement.measuredAxisDeg ?? 'N/A'}° (esp. ${evaluation.axisMeasurement.expectedAxisDeg}°)`,
    C_MUTED,
    1
  );

  // Legend row
  let lx = 16;
  const ly = 56;
  const legendItems: Array<[string, number]> = [
    ['[R] Pico R', C_R],
    ['[[ ]] QRS ini/J', C_QRS],
    ['[P] P anterog.', C_P],
    ["[P'] P' retrog.", C_P_PRIME],
    ['[Pe] P extra', C_P_EXTRA],
    ['[T] Onda T', C_T],
  ];
  canvas.drawText(lx, ly, 'Marcas:', C_INK, 1);
  lx += 54;
  for (const [label, col] of legendItems) {
    canvas.drawCircle(lx + 4, ly + 3, 3, col);
    canvas.drawText(lx + 11, ly, label, col, 1);
    lx += 12 + label.length * 6 + 14;
  }

  // Expected vs measured lines
  let fy = 78;
  for (let i = 0; i < maxLines; i++) {
    const f = failedFindings[i];
    const col = f.severity === 'error' ? C_ERR : C_WARN;
    const tag = f.severity === 'error' ? '[ERROR]' : '[WARN] ';
    const leadTxt = (f.failedLeads.length > 0 ? f.failedLeads : f.leads).join(',');
    canvas.drawText(
      16,
      fy,
      `${tag} (${truncateText(leadTxt, 24)}) Conf=${f.confidence.toFixed(2)} | Esperado: ${truncateText(f.expectedSummary, 118)}`,
      col,
      1
    );
    canvas.drawText(
      70,
      fy + 10,
      `Medido: ${truncateText(f.measuredSummary, 145)}`,
      C_INK,
      1
    );
    fy += 24;
  }
  if (failedFindings.length > maxLines) {
    canvas.drawText(
      16,
      fy,
      `... y ${failedFindings.length - maxLines} hallazgo(s) adicional(es) en audit-morphology.json`,
      C_MUTED,
      1
    );
  }

  canvas.drawText(
    16,
    headerHeight - 16,
    `Calibracion estandar: 25 mm/s (1 cuadro chico = 40 ms, grande = 200 ms) · 10 mm/mV (1 cuadro grande = 0.5 mV) · Duracion: ${durationSec} s`,
    C_MUTED,
    1
  );

  // 2. Millimeter ECG paper grid over trace region
  const gridLeft = leftMargin;
  const gridTop = headerHeight;
  const gridBottom = height - bottomFooter;
  for (let x = gridLeft; x < width - rightMargin; x += pxPerMm) {
    const isMajor = (x - gridLeft) % (5 * pxPerMm) === 0;
    canvas.drawVLine(x, gridTop, gridBottom, isMajor ? C_GRID_MAJOR : C_GRID_MINOR);
  }
  for (let y = gridTop; y <= gridBottom; y += pxPerMm) {
    const isMajor = (y - gridTop) % (5 * pxPerMm) === 0;
    canvas.drawHLine(gridLeft, width - rightMargin - 1, y, isMajor ? C_GRID_MAJOR : C_GRID_MINOR);
  }

  // 3. Draw each of the 12 leads + detector annotations
  for (let rowIdx = 0; rowIdx < ALL_LEADS.length; rowIdx++) {
    const lead = ALL_LEADS[rowIdx];
    const rowTop = headerHeight + rowIdx * rowHeight;
    const baseY = rowTop + Math.round(rowHeight * 0.56);
    const sig = signals[lead];
    const analysis: SignalAnalysisResult = evaluation.analysesByLead[lead];

    const isErrLead = failedLeadSet.has(lead);
    const isWarnLead = !isErrLead && warnLeadSet.has(lead);

    // Left label panel
    canvas.fillRect(0, rowTop, leftMargin - 2, rowHeight, isErrLead ? C_ERR_BG : C_BG);
    canvas.drawHLine(0, width - 1, rowTop, C_BORDER);

    canvas.drawText(12, rowTop + 14, lead, isErrLead ? C_ERR : C_INK, 2);
    if (isErrLead) {
      canvas.drawText(12, rowTop + 34, 'FALLO', C_ERR, 1);
    } else if (isWarnLead) {
      canvas.drawText(12, rowTop + 34, 'WARN', C_WARN, 1);
    }
    const qrsTxt = analysis.meanQrsDurationMs !== null ? `${Math.round(analysis.meanQrsDurationMs)}ms` : '-';
    const hrTxt = analysis.heartRateBpm !== null ? `${analysis.heartRateBpm}lpm` : '-';
    canvas.drawText(12, rowTop + 48, `FC:${hrTxt}`, C_MUTED, 1);
    canvas.drawText(12, rowTop + 60, `QRS:${qrsTxt}`, C_MUTED, 1);
    canvas.drawText(12, rowTop + 72, `P:${analysis.pWaveCount} Q:${analysis.qrsCount}`, C_MUTED, 1);

    // 1 mV calibration pulse (5 mm wide, 10 mm tall)
    const calX = leftMargin + 4;
    const pulseW = 5 * pxPerMm;
    const pulseH = 10 * pxPerMm; // 1.0 mV
    canvas.drawHLine(calX, calX + 4, baseY, C_INK);
    canvas.drawVLine(calX + 4, baseY - pulseH, baseY, C_INK);
    canvas.drawHLine(calX + 4, calX + 4 + pulseW, baseY - pulseH, C_INK);
    canvas.drawVLine(calX + 4 + pulseW, baseY - pulseH, baseY, C_INK);
    canvas.drawHLine(calX + 4 + pulseW, calX + 8 + pulseW, baseY, C_INK);

    // Plot ECG waveform
    const clampY = (mv: number) => {
      const py = baseY - mv * pxPerMv;
      return Math.max(rowTop + 3, Math.min(rowTop + rowHeight - 3, py));
    };

    const sampleToX = (sampleIdx: number) => traceStartX + (sampleIdx / fs) * pxPerSec;
    const timeToX = (timeSec: number) => traceStartX + timeSec * pxPerSec;
    const timeToSample = (timeSec: number) =>
      Math.max(0, Math.min(sig.length - 1, Math.round(timeSec * fs)));

    let prevX = traceStartX;
    let prevY = clampY(sig[0] ?? 0);
    for (let i = 1; i < sig.length; i++) {
      const x = sampleToX(i);
      const y = clampY(sig[i]);
      canvas.drawLine(prevX, prevY, x, y, C_INK, 1);
      prevX = x;
      prevY = y;
    }

    // Annotate detected waves for every beat
    for (const beat of analysis.rPeaks) {
      // QRS onset '[' and offset/J ']'
      const xOn = sampleToX(beat.qrsOnsetSample);
      const xOff = sampleToX(beat.qrsOffsetSample);
      const yOn = clampY(sig[beat.qrsOnsetSample] ?? 0);
      const yOff = clampY(sig[beat.qrsOffsetSample] ?? 0);
      canvas.drawVLine(xOn, yOn - 10, yOn + 10, C_QRS);
      canvas.drawHLine(xOn, xOn + 3, yOn - 10, C_QRS);
      canvas.drawHLine(xOn, xOn + 3, yOn + 10, C_QRS);

      canvas.drawVLine(xOff, yOff - 10, yOff + 10, C_QRS);
      canvas.drawHLine(xOff - 3, xOff, yOff - 10, C_QRS);
      canvas.drawHLine(xOff - 3, xOff, yOff + 10, C_QRS);

      // R peak
      const xR = sampleToX(beat.rSample);
      const yR = clampY(sig[beat.rSample] ?? 0);
      canvas.drawCircle(xR, yR, 2, C_R);
      canvas.drawText(xR - 2, Math.max(rowTop + 2, yR - 11), 'R', C_R, 1);

      // Anterograde P wave
      if (beat.anterogradeP.present && beat.anterogradeP.peakTimeSec !== null) {
        const sP = timeToSample(beat.anterogradeP.peakTimeSec);
        const xP = timeToX(beat.anterogradeP.peakTimeSec);
        const yP = clampY(sig[sP] ?? 0);
        canvas.drawCircle(xP, yP, 2, C_P);
        canvas.drawText(xP - 2, Math.max(rowTop + 2, yP - 10), 'P', C_P, 1);
      }

      // Retrograde P' wave
      if (beat.retrogradePPrime.present && beat.retrogradePPrime.peakTimeSec !== null) {
        const sPp = timeToSample(beat.retrogradePPrime.peakTimeSec);
        const xPp = timeToX(beat.retrogradePPrime.peakTimeSec);
        const yPp = clampY(sig[sPp] ?? 0);
        canvas.drawCircle(xPp, yPp, 2, C_P_PRIME);
        canvas.drawText(xPp - 3, Math.min(rowTop + rowHeight - 9, yPp + 5), "P'", C_P_PRIME, 1);
      }

      // T wave
      if (beat.tWave.present && beat.tWave.peakTimeSec !== null) {
        const sT = timeToSample(beat.tWave.peakTimeSec);
        const xT = timeToX(beat.tWave.peakTimeSec);
        const yT = clampY(sig[sT] ?? 0);
        canvas.drawCircle(xT, yT, 2, C_T);
        canvas.drawText(xT - 2, Math.max(rowTop + 2, yT - 10), 'T', C_T, 1);
      }
    }

    // Extra diastolic P waves (e.g. AVB3, AVB2, VT dissociation)
    for (const ep of analysis.extraDiastolicPWaves) {
      const sE = Math.max(0, Math.min(sig.length - 1, ep.peakSample));
      const xE = sampleToX(sE);
      const yE = clampY(sig[sE] ?? 0);
      canvas.drawCircle(xE, yE, 2, C_P_EXTRA);
      canvas.drawText(xE - 4, Math.max(rowTop + 2, yE - 10), 'Pe', C_P_EXTRA, 1);
    }
  }

  // Bottom time ruler (every 1 s)
  const footerY = height - bottomFooter + 6;
  for (let sec = 0; sec <= Math.floor(durationSec); sec++) {
    const x = traceStartX + sec * pxPerSec;
    canvas.drawVLine(x, height - bottomFooter, height - bottomFooter + 4, C_MUTED);
    canvas.drawText(x - 4, footerY + 2, `${sec}s`, C_MUTED, 1);
  }

  return encodeIndexedPng(canvas);
}
