import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  ArrowUpRight,
  Box,
  Camera,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ChevronsUpDown,
  Circle,
  Crosshair,
  Eraser,
  Eye,
  EyeOff,
  FilePlus2,
  FileText,
  GraduationCap,
  Grid,
  GripVertical,
  Hand,
  HeartPulse,
  HelpCircle,
  Highlighter,
  Image as ImageIcon,
  ImageOff,
  Layers,
  ListChecks,
  Lock,
  Maximize2,
  Minimize2,
  Monitor,
  MoveHorizontal,
  PanelRight,
  Pause,
  PenTool,
  Pin,
  PinOff,
  Play,
  Radio,
  Redo2,
  Ruler,
  Search,
  Shuffle,
  Trash2,
  Type,
  Undo2,
  Unlock,
  Upload,
  Video,
  Wand2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  BeautifiedStrokeKind,
  RecentStrokeHint,
  beautifyFreehandStroke,
  pointsToSmoothSvgPath,
} from '../utils/strokeBeautifier';
import torsoCleanImg from '../assets/images/ecg_torso_clean_1796634185360.jpg';
import conductionSystemImg from '../assets/images/cardiac_conduction_system_1796634056969.jpg';
import { ClinicalAnatomyAtlas } from '../components/ui/ClinicalAnatomyAtlas';
import { ClinicalSelect } from '../components/ui/ClinicalSelect';
import { EcgWaveMeasurementsCard } from '../components/ui/EcgWaveMeasurementsCard';
import { Heart3DTerritoriesPanel } from '../components/ui/Heart3DTerritoriesPanel';
import { HexaxialAxisCard } from '../components/ui/HexaxialAxisCard';
import {
  PinnedMedicalPlateWidget,
  getPlateImageSrc,
} from '../components/ui/MedicalPlateVisual';
import { RhythmReadingCard } from '../components/ui/RhythmReadingCard';
import { VisualAtlasStage } from '../components/ui/VisualAtlasStage';
import { WhiteboardClassesModal } from '../components/ui/WhiteboardClassesModal';
import {
  BoardWidgetKind,
  BoardWidgetRequest,
  CriteriaCategory,
  PinnedCriteriaWidget,
  ReferencePanelTab,
  WhiteboardReferencePanel,
} from '../components/ui/WhiteboardReferencePanel';
import { getBibliographyPlateByKey } from '../data/bibliography';
import { getVisualAtlasById } from '../data/visualAtlases';
import {
  WhiteboardClassDeck,
  WhiteboardClassSlide,
  getWhiteboardBasicRhythmIds,
} from '../data/whiteboardClasses';
import { ECG_500_CATALOG, ECG_500_CATALOG_ORDERED } from '../data/ecg500';
import { RHYTHM_CATALOG, getRhythmById } from '../data/rhythms';
import {
  DEFAULT_ECG_PARAMS,
  applyNoisePreset,
  generateLeadSeries,
  generateTwelveLeadChunk,
  getDisplayedHeartRate,
  sampleLeadAtTime,
} from '../engine/ecgMath';
import { useAppStore } from '../store/useAppStore';
import {
  ALL_19_LEADS,
  ALL_LEADS,
  DisplayTheme,
  EcgParameters,
  LeadName,
  NoisePreset,
  StandardLeadName,
} from '../types/ecg';
import { notifySubViewPushed, useBackInterceptor } from '../utils/backNavigation';
import { getEcgPalette, savePngDataUrl } from '../utils/ecgCanvasTheme';
import { MachineEcgReport, buildMachineEcgReport } from '../utils/ecgMachineReport';
import { computeLoupeLensPosition } from '../utils/loupeMath';
import { playCaptureShutterSound } from '../utils/monitorAudio';

const cachedMachineReportMap = new Map<string, MachineEcgReport>();
function getCachedMachineReport(
  params: EcgParameters,
  key: string,
  viewMode: 'single' | 'twelve',
  activeLead: LeadName
): MachineEcgReport {
  const fullKey = `${key}|${viewMode}|${activeLead}`;
  const existing = cachedMachineReportMap.get(fullKey);
  if (existing) return existing;
  const computed = buildMachineEcgReport(params, {
    sex: 'male',
    speedMmPerSec: 25,
    gainMmPerMv: 10,
    viewMode,
    activeLead,
  });
  if (cachedMachineReportMap.size > 24) {
    cachedMachineReportMap.clear();
  }
  cachedMachineReportMap.set(fullKey, computed);
  return computed;
}

const WORLD_W = 1600;
const WORLD_H = 960;
const BG_SCALE = 2; // 3200x1920 native high-definition ECG & Atlas buffer for crisp zoom

type DrawTool =
  | 'pen'
  | 'laser'
  | 'loupe'
  | 'march'
  | 'highlighter'
  | 'arrow'
  | 'circle'
  | 'caliper'
  | 'text'
  | 'pan'
  | 'eraser';

interface MarchingCaliperState {
  active: boolean;
  x1: number;
  x2: number;
  y: number;
  mode: 'RR' | 'PP';
  locked: boolean;
  showGhostSteps: boolean;
}

interface LoupeState {
  screenX: number;
  screenY: number;
  worldX: number;
  worldY: number;
  isTouch: boolean;
}

type BoardBgKind =
  | 'ecg_strip'
  | 'ecg_12lead'
  | 'blank_grid'
  | 'blank_white'
  | 'empty'
  | 'atlas_electrodes'
  | 'atlas_conduction'
  | 'atlas_hexaxial'
  | 'custom_image';

interface Point {
  x: number;
  y: number;
  t?: number;
}

interface ErasedStroke {
  radius: number;
  points: Point[];
  passId?: number;
}

interface Annotation {
  id: string;
  tool: 'pen' | 'highlighter' | 'arrow' | 'circle' | 'caliper' | 'text';
  color: string;
  width: number;
  points?: Point[];
  erasedStrokes?: ErasedStroke[];
  start?: Point;
  end?: Point;
  text?: string;
}

interface ActiveEcgSource {
  title: string;
  subtitle: string;
  params: EcgParameters;
  findings: string[];
  prLabel: string;
  qrsLabel: string;
  qtcLabel: string;
  sourceKind: 'base' | 'archive500' | 'simulator';
}

const INK_COLORS = [
  { id: 'red', hex: '#E34F55', label: 'Rojo clínico' },
  { id: 'amber', hex: '#F59E0B', label: 'Ámbar' },
  { id: 'emerald', hex: '#38BDF8', label: 'Verde esmeralda' },
  { id: 'sky', hex: '#38BDF8', label: 'Azul cian' },
  { id: 'white', hex: '#F8FAFC', label: 'Blanco' },
  { id: 'dark', hex: '#0F172A', label: 'Negro tinta' },
];

const STROKE_WIDTHS = [
  { id: 'thin', value: 2.5, label: 'Fino' },
  { id: 'med', value: 4.5, label: 'Medio' },
  { id: 'thick', value: 8.0, label: 'Grueso' },
  { id: 'xl', value: 12.5, label: 'XL' },
];

const HIGHLIGHTER_WIDTHS = [
  { id: 'sm', value: 6, label: '6' },
  { id: 'md', value: 14, label: '14' },
  { id: 'lg', value: 24, label: '24' },
  { id: 'xl', value: 42, label: '42' },
];

const ERASER_SIZES = [
  { id: 'sm', value: 16, label: '16' },
  { id: 'md', value: 28, label: '28' },
  { id: 'lg', value: 48, label: '48' },
  { id: 'xl', value: 76, label: '76' },
];

const TWELVE_LEAD_GRID: StandardLeadName[][] = [
  ['I', 'aVR', 'V1', 'V4'],
  ['II', 'aVL', 'V2', 'V5'],
  ['III', 'aVF', 'V3', 'V6'],
];

function formatDurationBadge(
  start: Point,
  end: Point,
  pxPerMm: number | null
): string {
  const dx = Math.abs(end.x - start.x);
  const dy = Math.abs(end.y - start.y);
  if (!pxPerMm || pxPerMm <= 0) {
    return `${Math.round(Math.hypot(dx, dy))} px`;
  }
  const mmX = dx / pxPerMm;
  const mmY = dy / pxPerMm;
  const ms = Math.round(mmX * 40);
  const mv = (mmY * 0.1).toFixed(2);
  if (dy > dx * 1.4) {
    return `${mmY.toFixed(1)} mm · ${mv} mV`;
  }
  const bpm = ms >= 160 && ms <= 2500 ? ` · ${Math.round(60000 / ms)} lpm` : '';
  return `${ms} ms (${mmX.toFixed(1)} mm)${bpm}`;
}

function drawAlignedGrid(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  originX: number,
  originY: number,
  step: number,
  strokeStyle: string,
  lineWidth: number
) {
  ctx.beginPath();
  ctx.strokeStyle = strokeStyle;
  ctx.lineWidth = lineWidth;
  for (let x = originX; x <= w; x += step) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
  }
  for (let x = originX - step; x >= 0; x -= step) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
  }
  for (let y = originY; y <= h; y += step) {
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
  }
  for (let y = originY - step; y >= 0; y -= step) {
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
  }
  ctx.stroke();
}

interface AnnBounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

const annBoundsCache = new WeakMap<
  Annotation,
  {
    ptsLen: number;
    sx?: number;
    sy?: number;
    ex?: number;
    ey?: number;
    box: AnnBounds | null;
  }
>();

const freehandPathCache = new WeakMap<
  Annotation,
  {
    ptsRef: Point[];
    ptsLen: number;
    path: Path2D;
  }
>();

interface ErasedBitmapEntry {
  canvas: HTMLCanvasElement;
  pointsRef: Point[];
  ptsLen: number;
  color: string;
  strokeW: number;
  minX: number;
  minY: number;
  bw: number;
  bh: number;
  scale: number;
  wPx: number;
  hPx: number;
  erasedRef: ErasedStroke[];
  erasedLen: number;
  firstErRef: ErasedStroke | null;
  lastErRef: ErasedStroke | null;
  lastErPtsLen: number;
  lastPassId?: number;
  lastPunchedPt: Point | null;
}

const erasedStrokeBitmapCache = new Map<string, ErasedBitmapEntry>();
const MAX_ERASED_BITMAP_CACHE = 48;
let visibilityTestCanvas: HTMLCanvasElement | null = null;
const textWidthCache = new Map<string, number>();

function measureTextWidthCached(
  ctx: CanvasRenderingContext2D,
  font: string,
  text: string
): number {
  ctx.font = font;
  const key = `${font}|${text}`;
  const cached = textWidthCache.get(key);
  if (cached !== undefined) return cached;
  const w = ctx.measureText(text).width;
  if (textWidthCache.size >= 400) {
    const firstKey = textWidthCache.keys().next().value;
    if (firstKey !== undefined) textWidthCache.delete(firstKey);
  }
  textWidthCache.set(key, w);
  return w;
}

const mergedEcgParamsCache = new WeakMap<
  EcgParameters,
  Map<NoisePreset, { merged: EcgParameters; key: string }>
>();
const ecgParamsKeyOnlyCache = new WeakMap<EcgParameters, string>();

function getMergedEcgParamsWithKey(
  rawParams: EcgParameters,
  noisePreset: NoisePreset
): { merged: EcgParameters; key: string } {
  let byPreset = mergedEcgParamsCache.get(rawParams);
  if (!byPreset) {
    byPreset = new Map();
    mergedEcgParamsCache.set(rawParams, byPreset);
  }
  const cached = byPreset.get(noisePreset);
  if (cached) return cached;
  const merged = applyNoisePreset({ ...DEFAULT_ECG_PARAMS, ...rawParams }, noisePreset);
  const key = JSON.stringify(merged);
  ecgParamsKeyOnlyCache.set(merged, key);
  const entry = { merged, key };
  byPreset.set(noisePreset, entry);
  return entry;
}

function getEcgParamsKeyFast(params: EcgParameters): string {
  let key = ecgParamsKeyOnlyCache.get(params);
  if (key === undefined) {
    key = JSON.stringify(params);
    ecgParamsKeyOnlyCache.set(params, key);
  }
  return key;
}

function getStrokeRenderedWidth(ann: Annotation): number {
  return ann.tool === 'highlighter' ? (ann.width ?? 4) * 4.4 : (ann.width ?? 4);
}

function getAnnotationBounds(ann: Annotation): AnnBounds | null {
  if (ann.tool === 'caliper') return null;
  const ptsLen = ann.points?.length ?? 0;
  const cached = annBoundsCache.get(ann);
  if (
    cached &&
    cached.ptsLen === ptsLen &&
    cached.sx === ann.start?.x &&
    cached.sy === ann.start?.y &&
    cached.ex === ann.end?.x &&
    cached.ey === ann.end?.y
  ) {
    return cached.box;
  }

  let box: AnnBounds | null = null;
  if (ann.tool === 'pen' || ann.tool === 'highlighter') {
    const pts = ann.points;
    if (pts && pts.length > 0) {
      const pad = getStrokeRenderedWidth(ann) * 0.5 + 6;
      let minX = Infinity;
      let minY = Infinity;
      let maxX = -Infinity;
      let maxY = -Infinity;
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i];
        if (p.x < minX) minX = p.x;
        if (p.y < minY) minY = p.y;
        if (p.x > maxX) maxX = p.x;
        if (p.y > maxY) maxY = p.y;
      }
      box = { minX: minX - pad, minY: minY - pad, maxX: maxX + pad, maxY: maxY + pad };
    }
  } else if ((ann.tool === 'arrow' || ann.tool === 'circle') && ann.start && ann.end) {
    const pad = Math.max(24, (ann.width ?? 4) * 5);
    box = {
      minX: Math.min(ann.start.x, ann.end.x) - pad,
      minY: Math.min(ann.start.y, ann.end.y) - pad,
      maxX: Math.max(ann.start.x, ann.end.x) + pad,
      maxY: Math.max(ann.start.y, ann.end.y) + pad,
    };
  } else if (ann.tool === 'text' && ann.start && ann.text) {
    const fontSize = Math.round(20 + (ann.width ?? 4) * 2.2);
    const approxW = Math.max(80, ann.text.length * fontSize * 0.72 + 32);
    const approxH = fontSize + 24;
    box = {
      minX: ann.start.x - 16,
      minY: ann.start.y - approxH / 2 - 12,
      maxX: ann.start.x + approxW,
      maxY: ann.start.y + approxH / 2 + 12,
    };
  }

  annBoundsCache.set(ann, {
    ptsLen,
    sx: ann.start?.x,
    sy: ann.start?.y,
    ex: ann.end?.x,
    ey: ann.end?.y,
    box,
  });
  return box;
}

function getFreehandPath2D(ann: Annotation, pts: Point[]): Path2D | null {
  if (typeof Path2D === 'undefined') return null;
  const cached = freehandPathCache.get(ann);
  if (cached && cached.ptsRef === pts && cached.ptsLen === pts.length) {
    return cached.path;
  }
  const path = new Path2D();
  if (pts.length === 1) {
    path.moveTo(pts[0].x, pts[0].y);
    path.lineTo(pts[0].x + 0.1, pts[0].y + 0.1);
  } else {
    path.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length - 1; i++) {
      const mx = (pts[i].x + pts[i + 1].x) / 2;
      const my = (pts[i].y + pts[i + 1].y) / 2;
      path.quadraticCurveTo(pts[i].x, pts[i].y, mx, my);
    }
    const last = pts[pts.length - 1];
    path.lineTo(last.x, last.y);
  }
  freehandPathCache.set(ann, { ptsRef: pts, ptsLen: pts.length, path });
  return path;
}

function drawFreehandStrokePath(ctx: CanvasRenderingContext2D, pts: Point[], ann?: Annotation) {
  if (ann && pts.length > 1) {
    const cachedPath = getFreehandPath2D(ann, pts);
    if (cachedPath) {
      ctx.stroke(cachedPath);
      return;
    }
  }
  ctx.beginPath();
  if (pts.length === 1) {
    ctx.moveTo(pts[0].x, pts[0].y);
    ctx.lineTo(pts[0].x + 0.1, pts[0].y + 0.1);
  } else {
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length - 1; i++) {
      const mx = (pts[i].x + pts[i + 1].x) / 2;
      const my = (pts[i].y + pts[i + 1].y) / 2;
      ctx.quadraticCurveTo(pts[i].x, pts[i].y, mx, my);
    }
    const last = pts[pts.length - 1];
    ctx.lineTo(last.x, last.y);
  }
  ctx.stroke();
}

function punchSingleErasedSegment(
  sCtx: CanvasRenderingContext2D,
  from: Point,
  to: Point,
  radius: number,
  isPointOnly: boolean
) {
  sCtx.globalCompositeOperation = 'destination-out';
  sCtx.fillStyle = '#000000';
  sCtx.strokeStyle = '#000000';
  sCtx.globalAlpha = 1;
  sCtx.lineCap = 'round';
  sCtx.lineJoin = 'round';
  if (isPointOnly) {
    sCtx.beginPath();
    sCtx.arc(from.x, from.y, radius, 0, Math.PI * 2);
    sCtx.fill();
  } else {
    sCtx.lineWidth = radius * 2;
    sCtx.beginPath();
    sCtx.moveTo(from.x, from.y);
    sCtx.lineTo(to.x, to.y);
    sCtx.stroke();
  }
}

function punchErasedStrokes(sCtx: CanvasRenderingContext2D, erasedStrokes: ErasedStroke[]) {
  sCtx.globalCompositeOperation = 'destination-out';
  sCtx.fillStyle = '#000000';
  sCtx.strokeStyle = '#000000';
  sCtx.globalAlpha = 1;
  sCtx.lineCap = 'round';
  sCtx.lineJoin = 'round';
  for (let ei = 0; ei < erasedStrokes.length; ei++) {
    const er = erasedStrokes[ei];
    if (!er.points || er.points.length === 0) continue;
    if (er.points.length === 1) {
      sCtx.beginPath();
      sCtx.arc(er.points[0].x, er.points[0].y, er.radius, 0, Math.PI * 2);
      sCtx.fill();
    } else {
      sCtx.lineWidth = er.radius * 2;
      sCtx.beginPath();
      sCtx.moveTo(er.points[0].x, er.points[0].y);
      for (let pi = 1; pi < er.points.length; pi++) {
        sCtx.lineTo(er.points[pi].x, er.points[pi].y);
      }
      sCtx.stroke();
    }
  }
}

function renderAnnotationToCtx(
  ctx: CanvasRenderingContext2D,
  ann: Annotation,
  pxPerMm: number | null,
  viewScale = 0.45,
  isGesture = false,
  isDraft = false
) {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (ann.tool === 'pen' || ann.tool === 'highlighter') {
    const pts = ann.points ?? [];
    if (pts.length === 0) {
      ctx.restore();
      return;
    }
    const strokeW = getStrokeRenderedWidth(ann);
    const erased = ann.erasedStrokes;
    if (erased && erased.length > 0) {
      const bounds = getAnnotationBounds(ann);
      if (!bounds) {
        ctx.restore();
        return;
      }
      const minX = bounds.minX;
      const minY = bounds.minY;
      const bw = Math.max(1, bounds.maxX - minX);
      const bh = Math.max(1, bounds.maxY - minY);

      const m = ctx.getTransform();
      const ctxScale = Math.max(Math.hypot(m.a, m.b), Math.hypot(m.c, m.d), 1);
      const maxArea = 1_200_000;
      const areaScale = Math.sqrt(maxArea / Math.max(1, bw * bh));
      const safeScale = Math.max(0.25, Math.min(ctxScale, 2048 / bw, 2048 / bh, areaScale));

      const cached = erasedStrokeBitmapCache.get(ann.id);
      const lastEr = erased[erased.length - 1];
      const lastErLen = lastEr?.points.length ?? 0;
      const baseMatches = Boolean(
        cached &&
          cached.pointsRef === pts &&
          cached.ptsLen === pts.length &&
          cached.color === ann.color &&
          cached.strokeW === strokeW
      );

      let entry: ErasedBitmapEntry | null = null;
      if (baseMatches && cached) {
        const scaleOkay = isGesture || (safeScale <= cached.scale * 1.45 && safeScale >= cached.scale * 0.45);
        if (
          cached.erasedRef === erased ||
          (cached.erasedLen === erased.length &&
            cached.lastErPtsLen === lastErLen &&
            cached.lastPassId === lastEr?.passId &&
            cached.firstErRef === erased[0] &&
            cached.lastErRef === lastEr)
        ) {
          if (scaleOkay) {
            entry = cached;
          }
        } else if (
          lastEr &&
          cached.erasedLen === erased.length &&
          erased.length >= 1 &&
          (erased.length === 1 || erased[0] === cached.firstErRef) &&
          lastEr.passId !== undefined &&
          lastEr.passId === cached.lastPassId &&
          lastErLen === cached.lastErPtsLen + 1 &&
          cached.lastPunchedPt
        ) {
          // Incremental O(1) punch during active eraser drag on the same stroke
          const sCtx = cached.canvas.getContext('2d');
          const newPt = lastEr.points[lastErLen - 1];
          if (sCtx && newPt) {
            sCtx.save();
            sCtx.setTransform(cached.scale, 0, 0, cached.scale, -cached.minX * cached.scale, -cached.minY * cached.scale);
            punchSingleErasedSegment(sCtx, cached.lastPunchedPt, newPt, lastEr.radius, false);
            sCtx.restore();
            cached.erasedRef = erased;
            cached.lastErRef = lastEr;
            cached.lastErPtsLen = lastErLen;
            cached.lastPunchedPt = newPt;
            entry = cached;
          }
        } else if (
          lastEr &&
          erased.length === cached.erasedLen + 1 &&
          cached.erasedLen >= 1 &&
          erased[cached.erasedLen - 1] === cached.lastErRef &&
          lastEr.passId !== undefined &&
          lastEr.points.length >= 1
        ) {
          const sCtx = cached.canvas.getContext('2d');
          if (sCtx) {
            sCtx.save();
            sCtx.setTransform(cached.scale, 0, 0, cached.scale, -cached.minX * cached.scale, -cached.minY * cached.scale);
            punchErasedStrokes(sCtx, [lastEr]);
            sCtx.restore();
            cached.erasedRef = erased;
            cached.erasedLen = erased.length;
            cached.lastErRef = lastEr;
            cached.lastErPtsLen = lastErLen;
            cached.lastPassId = lastEr.passId;
            cached.lastPunchedPt = lastEr.points[lastErLen - 1] ?? null;
            entry = cached;
          }
        }
      }

      if (!entry) {
        const wPx = Math.max(1, Math.ceil(bw * safeScale));
        const hPx = Math.max(1, Math.ceil(bh * safeScale));
        const offCanvas = cached && baseMatches && cached.wPx === wPx && cached.hPx === hPx
          ? cached.canvas
          : document.createElement('canvas');
        if (offCanvas.width !== wPx) offCanvas.width = wPx;
        if (offCanvas.height !== hPx) offCanvas.height = hPx;
        const sCtx = offCanvas.getContext('2d');
        if (sCtx) {
          sCtx.save();
          sCtx.setTransform(1, 0, 0, 1, 0, 0);
          sCtx.clearRect(0, 0, wPx, hPx);
          sCtx.scale(safeScale, safeScale);
          sCtx.translate(-minX, -minY);
          sCtx.lineCap = 'round';
          sCtx.lineJoin = 'round';
          sCtx.strokeStyle = ann.color;
          sCtx.lineWidth = strokeW;
          sCtx.globalAlpha = 1;
          sCtx.globalCompositeOperation = 'source-over';
          drawFreehandStrokePath(sCtx, pts, ann);
          punchErasedStrokes(sCtx, erased);
          sCtx.restore();

          entry = {
            canvas: offCanvas,
            pointsRef: pts,
            ptsLen: pts.length,
            color: ann.color,
            strokeW,
            minX,
            minY,
            bw,
            bh,
            scale: safeScale,
            wPx,
            hPx,
            erasedRef: erased,
            erasedLen: erased.length,
            firstErRef: erased[0] ?? null,
            lastErRef: lastEr ?? null,
            lastErPtsLen: lastErLen,
            lastPassId: lastEr?.passId,
            lastPunchedPt: lastEr && lastErLen > 0 ? lastEr.points[lastErLen - 1] : null,
          };
          erasedStrokeBitmapCache.delete(ann.id);
          erasedStrokeBitmapCache.set(ann.id, entry);
          if (erasedStrokeBitmapCache.size > MAX_ERASED_BITMAP_CACHE) {
            const oldest = erasedStrokeBitmapCache.keys().next().value;
            if (oldest !== undefined) erasedStrokeBitmapCache.delete(oldest);
          }
        }
      } else {
        erasedStrokeBitmapCache.delete(ann.id);
        erasedStrokeBitmapCache.set(ann.id, entry);
      }

      if (entry) {
        ctx.globalAlpha = ann.tool === 'highlighter' ? 0.32 : 1;
        ctx.drawImage(
          entry.canvas,
          0,
          0,
          entry.wPx,
          entry.hPx,
          entry.minX,
          entry.minY,
          entry.wPx / entry.scale,
          entry.hPx / entry.scale
        );
        ctx.restore();
        return;
      }
    }

    ctx.strokeStyle = ann.color;
    ctx.lineWidth = strokeW;
    ctx.globalAlpha = ann.tool === 'highlighter' ? 0.32 : 1;
    drawFreehandStrokePath(ctx, pts, isDraft ? undefined : ann);
  } else if (ann.tool === 'arrow' && ann.start && ann.end) {
    const { start, end } = ann;
    const angle = Math.atan2(end.y - start.y, end.x - start.x);
    const headLen = Math.max(16, ann.width * 4.5);
    ctx.strokeStyle = ann.color;
    ctx.fillStyle = ann.color;
    ctx.lineWidth = ann.width;
    ctx.beginPath();
    ctx.moveTo(start.x, start.y);
    ctx.lineTo(end.x, end.y);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(end.x, end.y);
    ctx.lineTo(
      end.x - headLen * Math.cos(angle - Math.PI / 6.5),
      end.y - headLen * Math.sin(angle - Math.PI / 6.5)
    );
    ctx.lineTo(
      end.x - headLen * Math.cos(angle + Math.PI / 6.5),
      end.y - headLen * Math.sin(angle + Math.PI / 6.5)
    );
    ctx.closePath();
    ctx.fill();
  } else if (ann.tool === 'circle' && ann.start && ann.end) {
    const cx = (ann.start.x + ann.end.x) / 2;
    const cy = (ann.start.y + ann.end.y) / 2;
    const rx = Math.max(4, Math.abs(ann.end.x - ann.start.x) / 2);
    const ry = Math.max(4, Math.abs(ann.end.y - ann.start.y) / 2);
    ctx.strokeStyle = ann.color;
    ctx.lineWidth = ann.width;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else if (ann.tool === 'caliper' && ann.start && ann.end) {
    const { start, end } = ann;
    const dx = Math.abs(end.x - start.x);
    const dy = Math.abs(end.y - start.y);
    const dist = Math.hypot(end.x - start.x, end.y - start.y);
    const vertical = dy > dx * 1.4;

    // Dynamic screen-adaptive sizing: stays small, crisp & legible as zoom changes
    const effScale = Math.max(0.14, viewScale);
    const invS = 1 / effScale;
    const zoomCompact = effScale > 0.65 ? Math.max(0.8, 1 - Math.log2(effScale / 0.65) * 0.065) : 1;
    const uiS = invS * zoomCompact;

    ctx.strokeStyle = ann.color;
    ctx.lineWidth = Math.max(0.9, Math.min(ann.width * 0.78, 2.0 * uiS));

    // If only anchor Point A is pinned (dist < 4), draw clear crosshair target + compact hint
    if (dist < 4) {
      ctx.save();
      ctx.setLineDash([5 * uiS, 4 * uiS]);
      ctx.globalAlpha = 0.85;
      ctx.lineWidth = Math.max(0.8, 1.2 * uiS);
      ctx.beginPath();
      ctx.moveTo(start.x, start.y - 44 * uiS);
      ctx.lineTo(start.x, start.y + 44 * uiS);
      ctx.moveTo(start.x - 28 * uiS, start.y);
      ctx.lineTo(start.x + 28 * uiS, start.y);
      ctx.stroke();
      ctx.restore();

      ctx.beginPath();
      ctx.arc(start.x, start.y, 12 * uiS, 0, Math.PI * 2);
      ctx.strokeStyle = ann.color;
      ctx.lineWidth = Math.max(1, 1.6 * uiS);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(start.x, start.y, 5.5 * uiS, 0, Math.PI * 2);
      ctx.fillStyle = ann.color;
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = Math.max(0.9, 1.4 * uiS);
      ctx.stroke();

      const hint = 'PUNTO A · Toca o arrastra Punto B';
      const hintFontPx = 10.5 * uiS;
      ctx.font = `700 ${hintFontPx.toFixed(2)}px "IBM Plex Mono", monospace`;
      const tw = ctx.measureText(hint).width;
      const bw = tw + 14 * uiS;
      const bh = 20 * uiS;
      const bx = Math.max(8, Math.min(WORLD_W - bw - 8, start.x - bw / 2));
      const by = Math.max(8, start.y - 36 * uiS);
      ctx.fillStyle = 'rgba(10, 18, 16, 0.92)';
      ctx.strokeStyle = ann.color;
      ctx.lineWidth = Math.max(0.9, 1.3 * uiS);
      ctx.fillRect(bx, by, bw, bh);
      ctx.strokeRect(bx, by, bw, bh);
      ctx.fillStyle = '#F8FAFC';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(hint, bx + bw / 2, by + bh / 2 + 0.5 * uiS);
      ctx.restore();
      return;
    }

    // Reference vertical/horizontal guide hairlines scaled cleanly to screen
    const guideHalf = (vertical ? 34 : 46) * uiS;
    ctx.save();
    ctx.setLineDash([5 * uiS, 4 * uiS]);
    ctx.globalAlpha = 0.78;
    ctx.lineWidth = Math.max(0.75, 1.15 * uiS);
    ctx.beginPath();
    if (vertical) {
      ctx.moveTo(start.x - guideHalf, start.y);
      ctx.lineTo(start.x + guideHalf, start.y);
      ctx.moveTo(end.x - guideHalf, end.y);
      ctx.lineTo(end.x + guideHalf, end.y);
    } else {
      ctx.moveTo(start.x, start.y - guideHalf);
      ctx.lineTo(start.x, start.y + guideHalf);
      ctx.moveTo(end.x, end.y - guideHalf);
      ctx.lineTo(end.x, end.y + guideHalf);
    }
    ctx.stroke();
    ctx.restore();

    // Solid measurement bar
    ctx.beginPath();
    ctx.moveTo(start.x, start.y);
    ctx.lineTo(end.x, end.y);
    ctx.stroke();

    // Dynamic graduated millimeter/time ticks along the ruler bar proportional to zoom
    if (pxPerMm && pxPerMm > 0 && dist >= 16 * uiS) {
      const screenPxPerMm = pxPerMm * effScale;
      const stepMm =
        screenPxPerMm >= 14 ? 0.5 : screenPxPerMm >= 5 ? 1 : screenPxPerMm * 5 >= 10 ? 5 : 0;
      if (stepMm > 0) {
        const segX = end.x - start.x;
        const segY = end.y - start.y;
        const ux = segX / dist;
        const uy = segY / dist;
        // Perpendicular normal pointing upward/left cleanly
        let nx = -uy;
        let ny = ux;
        if (ny > 0.2) {
          nx = -nx;
          ny = -ny;
        }
        const axisSpanPx = vertical ? dy : dx;
        const totalMm = axisSpanPx / pxPerMm;
        const showTickNumbers = screenPxPerMm * 5 >= 28;
        const tickFontPx = 8.5 * uiS;

        ctx.save();
        ctx.strokeStyle = ann.color;
        ctx.fillStyle = ann.color;
        ctx.globalAlpha = 0.85;
        ctx.font = `600 ${tickFontPx.toFixed(2)}px "IBM Plex Mono", monospace`;
        ctx.textAlign = vertical ? 'left' : 'center';
        ctx.textBaseline = vertical ? 'middle' : 'bottom';

        const maxSteps = Math.min(260, Math.floor(totalMm / stepMm));
        for (let s = 1; s <= maxSteps; s++) {
          const mmVal = Number((s * stepMm).toFixed(2));
          const frac = Math.min(1, mmVal / Math.max(0.0001, totalMm));
          if (frac > 0.995) break;
          const tx = start.x + segX * frac;
          const ty = start.y + segY * frac;
          const isFiveMm = Math.abs(mmVal % 5) < 0.01;
          const isOneMm = Math.abs(mmVal % 1) < 0.01;
          const tickLen = (isFiveMm ? 7.5 : isOneMm ? 4.2 : 2.6) * uiS;

          ctx.lineWidth = Math.max(0.65, (isFiveMm ? 1.25 : 0.85) * uiS);
          ctx.beginPath();
          ctx.moveTo(tx, ty);
          ctx.lineTo(tx + nx * tickLen, ty + ny * tickLen);
          ctx.stroke();

          if (isFiveMm && showTickNumbers) {
            const labelTick = vertical ? `${mmVal}` : `${Math.round(mmVal * 40)}`;
            ctx.fillText(
              labelTick,
              tx + nx * (tickLen + 2.5 * uiS),
              ty + ny * (tickLen + 2.5 * uiS)
            );
          }
        }
        ctx.restore();
      }
    }

    // Draggable high-contrast circular handles at start (A) and end (B)
    [start, end].forEach((p) => {
      ctx.beginPath();
      ctx.arc(p.x, p.y, 9.5 * uiS, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(10, 18, 16, 0.68)';
      ctx.fill();

      ctx.beginPath();
      ctx.arc(p.x, p.y, 5.4 * uiS, 0, Math.PI * 2);
      ctx.fillStyle = ann.color;
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = Math.max(0.9, 1.4 * uiS);
      ctx.stroke();
    });

    // Floating measurement readout pill (compact, small & crisp at any zoom)
    const label = formatDurationBadge(start, end, pxPerMm);
    const pillFontPx = 11 * uiS;
    ctx.font = `700 ${pillFontPx.toFixed(2)}px "IBM Plex Mono", monospace`;
    const textW = ctx.measureText(label).width;
    const padX = 8 * uiS;
    const boxW = textW + padX * 2;
    const boxH = 19 * uiS;
    const midX = (start.x + end.x) / 2;
    const offsetGap = 20 * uiS;
    const aboveY = Math.min(start.y, end.y) - offsetGap;
    const belowY = Math.max(start.y, end.y) + offsetGap;
    const preferBelow = aboveY - boxH / 2 < 8;
    const midY = preferBelow ? belowY : aboveY;
    const bx = Math.max(6, Math.min(WORLD_W - boxW - 6, midX - boxW / 2));
    const by = Math.max(6, Math.min(WORLD_H - boxH - 6, midY - boxH / 2));

    ctx.fillStyle = 'rgba(10, 18, 16, 0.94)';
    ctx.strokeStyle = ann.color;
    ctx.lineWidth = Math.max(0.9, 1.3 * uiS);
    ctx.fillRect(bx, by, boxW, boxH);
    ctx.strokeRect(bx, by, boxW, boxH);

    ctx.fillStyle = '#F8FAFC';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, bx + boxW / 2, by + boxH / 2 + 0.5 * uiS);
  } else if (ann.tool === 'text' && ann.start && ann.text) {
    const fontSize = Math.round(20 + ann.width * 2.2);
    ctx.font = `700 ${fontSize}px "IBM Plex Mono", system-ui, sans-serif`;
    const metrics = ctx.measureText(ann.text);
    const padX = 10;
    const padY = 6;
    const boxW = metrics.width + padX * 2;
    const boxH = fontSize + padY * 2;
    const bx = ann.start.x;
    const by = ann.start.y - boxH / 2;

    const isDarkInk = ann.color === '#0F172A';
    ctx.fillStyle = isDarkInk ? 'rgba(255, 250, 248, 0.92)' : 'rgba(10, 18, 16, 0.86)';
    ctx.strokeStyle = ann.color;
    ctx.lineWidth = 2;
    ctx.fillRect(bx, by, boxW, boxH);
    ctx.strokeRect(bx, by, boxW, boxH);

    ctx.fillStyle = ann.color;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(ann.text, bx + padX, ann.start.y + 1);
  }

  ctx.restore();
}

function pointToSegmentDist(p: Point, start: Point, end: Point): number {
  const l2 = (end.x - start.x) ** 2 + (end.y - start.y) ** 2;
  if (l2 === 0) return Math.hypot(p.x - start.x, p.y - start.y);
  const t = Math.max(
    0,
    Math.min(1, ((p.x - start.x) * (end.x - start.x) + (p.y - start.y) * (end.y - start.y)) / l2)
  );
  const projX = start.x + t * (end.x - start.x);
  const projY = start.y + t * (end.y - start.y);
  return Math.hypot(p.x - projX, p.y - projY);
}

function segmentsIntersect(a1: Point, a2: Point, b1: Point, b2: Point): boolean {
  const ccw = (p1: Point, p2: Point, p3: Point) =>
    (p3.y - p1.y) * (p2.x - p1.x) - (p2.y - p1.y) * (p3.x - p1.x);
  const d1 = ccw(b1, b2, a1);
  const d2 = ccw(b1, b2, a2);
  const d3 = ccw(a1, a2, b1);
  const d4 = ccw(a1, a2, b2);
  if (((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0))) {
    return true;
  }
  const onSeg = (p: Point, q: Point, r: Point) =>
    q.x <= Math.max(p.x, r.x) + 1e-6 &&
    q.x >= Math.min(p.x, r.x) - 1e-6 &&
    q.y <= Math.max(p.y, r.y) + 1e-6 &&
    q.y >= Math.min(p.y, r.y) - 1e-6;
  if (Math.abs(d1) < 1e-6 && onSeg(b1, a1, b2)) return true;
  if (Math.abs(d2) < 1e-6 && onSeg(b1, a2, b2)) return true;
  if (Math.abs(d3) < 1e-6 && onSeg(a1, b1, a2)) return true;
  if (Math.abs(d4) < 1e-6 && onSeg(a1, b2, a2)) return true;
  return false;
}

function segmentToSegmentDist(a1: Point, a2: Point, b1: Point, b2: Point): number {
  if (segmentsIntersect(a1, a2, b1, b2)) return 0;
  return Math.min(
    pointToSegmentDist(a1, b1, b2),
    pointToSegmentDist(a2, b1, b2),
    pointToSegmentDist(b1, a1, a2),
    pointToSegmentDist(b2, a1, a2)
  );
}

function hitTestAnnotationSegment(
  ann: Annotation,
  segStart: Point,
  segEnd: Point,
  threshold = 24
): boolean {
  const minSegX = Math.min(segStart.x, segEnd.x);
  const maxSegX = Math.max(segStart.x, segEnd.x);
  const minSegY = Math.min(segStart.y, segEnd.y);
  const maxSegY = Math.max(segStart.y, segEnd.y);

  const bounds = getAnnotationBounds(ann);
  if (bounds) {
    if (
      bounds.maxX + threshold < minSegX ||
      bounds.minX - threshold > maxSegX ||
      bounds.maxY + threshold < minSegY ||
      bounds.minY - threshold > maxSegY
    ) {
      return false;
    }
  }

  if (ann.tool === 'pen' || ann.tool === 'highlighter') {
    const pts = ann.points ?? [];
    if (pts.length === 0) return false;
    const hitRadius = threshold + getStrokeRenderedWidth(ann) * 0.5;
    if (pts.length === 1) {
      return pointToSegmentDist(pts[0], segStart, segEnd) <= hitRadius;
    }
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i];
      const p1 = pts[i + 1];
      if (
        Math.max(p0.x, p1.x) + hitRadius < minSegX ||
        Math.min(p0.x, p1.x) - hitRadius > maxSegX ||
        Math.max(p0.y, p1.y) + hitRadius < minSegY ||
        Math.min(p0.y, p1.y) - hitRadius > maxSegY
      ) {
        continue;
      }
      if (segmentToSegmentDist(p0, p1, segStart, segEnd) <= hitRadius) {
        return true;
      }
    }
    return false;
  }

  if ((ann.tool === 'arrow' || ann.tool === 'caliper') && ann.start && ann.end) {
    const hitRadius = threshold + (ann.width ?? 2) * 0.5;
    return segmentToSegmentDist(ann.start, ann.end, segStart, segEnd) <= hitRadius;
  }

  if (ann.tool === 'circle' && ann.start && ann.end) {
    const cx = (ann.start.x + ann.end.x) / 2;
    const cy = (ann.start.y + ann.end.y) / 2;
    const rx = Math.max(8, Math.abs(ann.end.x - ann.start.x) / 2);
    const ry = Math.max(8, Math.abs(ann.end.y - ann.start.y) / 2);
    const hitRadius = threshold + (ann.width ?? 2) * 0.5;
    if (
      cx + rx + hitRadius < minSegX ||
      cx - rx - hitRadius > maxSegX ||
      cy + ry + hitRadius < minSegY ||
      cy - ry - hitRadius > maxSegY
    ) {
      return false;
    }
    const SEG_COUNT = 20;
    let prevPt: Point = { x: cx + rx, y: cy };
    for (let i = 1; i <= SEG_COUNT; i++) {
      const theta = (i / SEG_COUNT) * Math.PI * 2;
      const nextPt: Point = {
        x: cx + rx * Math.cos(theta),
        y: cy + ry * Math.sin(theta),
      };
      if (segmentToSegmentDist(prevPt, nextPt, segStart, segEnd) <= hitRadius) {
        return true;
      }
      prevPt = nextPt;
    }
    return false;
  }

  if (ann.tool === 'text' && ann.start && ann.text) {
    const approxW = Math.max(60, ann.text.length * 16 + 24);
    const approxH = 44;
    const x0 = ann.start.x - 8 - threshold;
    const x1 = ann.start.x + approxW + 8 + threshold;
    const y0 = ann.start.y - approxH / 2 - 8 - threshold;
    const y1 = ann.start.y + approxH / 2 + 8 + threshold;
    const inside = (pt: Point) => pt.x >= x0 && pt.x <= x1 && pt.y >= y0 && pt.y <= y1;
    if (inside(segStart) || inside(segEnd)) return true;
    const tl = { x: x0, y: y0 };
    const tr = { x: x1, y: y0 };
    const br = { x: x1, y: y1 };
    const bl = { x: x0, y: y1 };
    return (
      segmentsIntersect(segStart, segEnd, tl, tr) ||
      segmentsIntersect(segStart, segEnd, tr, br) ||
      segmentsIntersect(segStart, segEnd, br, bl) ||
      segmentsIntersect(segStart, segEnd, bl, tl)
    );
  }

  return false;
}

function isCapsuleAlreadyErased(
  erasedStrokes: ErasedStroke[] | undefined,
  segStart: Point,
  segEnd: Point,
  radius: number,
  currentPassId: number
): boolean {
  if (!erasedStrokes || erasedStrokes.length === 0) return false;
  for (let i = 0; i < erasedStrokes.length; i++) {
    const er = erasedStrokes[i];
    if (er.passId === currentPassId || er.radius + 0.01 < radius || er.points.length === 0) {
      continue;
    }
    if (er.points.length === 1) {
      const p = er.points[0];
      if (
        Math.hypot(segStart.x - p.x, segStart.y - p.y) + radius <= er.radius + 0.01 &&
        Math.hypot(segEnd.x - p.x, segEnd.y - p.y) + radius <= er.radius + 0.01
      ) {
        return true;
      }
      continue;
    }
    for (let j = 0; j < er.points.length - 1; j++) {
      const a = er.points[j];
      const b = er.points[j + 1];
      if (
        pointToSegmentDist(segStart, a, b) + radius <= er.radius + 0.01 &&
        pointToSegmentDist(segEnd, a, b) + radius <= er.radius + 0.01
      ) {
        return true;
      }
    }
  }
  return false;
}

function applyEraserSegmentToAnnotations(
  list: Annotation[],
  segStart: Point,
  segEnd: Point,
  radius: number,
  passId: number,
  touchedIds: Set<string>
): { next: Annotation[]; changed: boolean } {
  let changed = false;
  const next: Annotation[] = [];

  for (let i = 0; i < list.length; i++) {
    const ann = list[i];
    if (!hitTestAnnotationSegment(ann, segStart, segEnd, radius)) {
      next.push(ann);
      continue;
    }

    // Preserve exact whole-object erase behavior for arrows, circles, calipers & text
    if (ann.tool !== 'pen' && ann.tool !== 'highlighter') {
      changed = true;
      continue;
    }

    if (isCapsuleAlreadyErased(ann.erasedStrokes, segStart, segEnd, radius, passId)) {
      next.push(ann);
      continue;
    }

    const prevErased = ann.erasedStrokes ?? [];
    const lastEr = prevErased.length > 0 ? prevErased[prevErased.length - 1] : null;
    const sameActivePass = Boolean(
      lastEr &&
        lastEr.passId === passId &&
        Math.abs(lastEr.radius - radius) < 1e-3 &&
        lastEr.points.length > 0
    );
    const lastPt = sameActivePass && lastEr ? lastEr.points[lastEr.points.length - 1] : null;
    const isContiguous = Boolean(
      lastPt && Math.hypot(lastPt.x - segStart.x, lastPt.y - segStart.y) < 1e-3
    );

    let nextErased: ErasedStroke[];
    if (sameActivePass && isContiguous && lastEr && lastPt) {
      if (Math.hypot(lastPt.x - segEnd.x, lastPt.y - segEnd.y) < 1e-3) {
        next.push(ann);
        continue;
      }
      nextErased = [
        ...prevErased.slice(0, -1),
        {
          ...lastEr,
          points: [...lastEr.points, { x: segEnd.x, y: segEnd.y }],
        },
      ];
    } else {
      const isPointOnly = Math.hypot(segEnd.x - segStart.x, segEnd.y - segStart.y) < 1e-3;
      nextErased = [
        ...prevErased,
        {
          radius,
          passId,
          points: isPointOnly
            ? [{ x: segStart.x, y: segStart.y }]
            : [
                { x: segStart.x, y: segStart.y },
                { x: segEnd.x, y: segEnd.y },
              ],
        },
      ];
    }

    changed = true;
    touchedIds.add(ann.id);
    next.push({
      ...ann,
      erasedStrokes: nextErased,
    });
  }

  return { next: changed ? next : list, changed };
}

function hasAnyVisibleStrokePixels(ann: Annotation): boolean {
  if ((ann.tool !== 'pen' && ann.tool !== 'highlighter') || !ann.erasedStrokes?.length) {
    return true;
  }
  const pts = ann.points ?? [];
  const bounds = getAnnotationBounds(ann);
  if (!bounds) return true;
  const minX = bounds.minX;
  const minY = bounds.minY;
  const bw = Math.max(1, bounds.maxX - minX);
  const bh = Math.max(1, bounds.maxY - minY);
  const strokeW = getStrokeRenderedWidth(ann);
  const minVisibilityScale = Math.min(1, 1.3 / Math.max(1, strokeW));
  const testScale = Math.max(minVisibilityScale, Math.min(1, 256 / bw, 256 / bh));
  const wPx = Math.max(1, Math.ceil(bw * testScale));
  const hPx = Math.max(1, Math.ceil(bh * testScale));

  if (!visibilityTestCanvas) {
    visibilityTestCanvas = document.createElement('canvas');
  }
  if (visibilityTestCanvas.width !== wPx) visibilityTestCanvas.width = wPx;
  if (visibilityTestCanvas.height !== hPx) visibilityTestCanvas.height = hPx;
  const sCtx =
    visibilityTestCanvas.getContext('2d', { willReadFrequently: true }) ??
    visibilityTestCanvas.getContext('2d');
  if (!sCtx) return true;

  sCtx.save();
  sCtx.setTransform(1, 0, 0, 1, 0, 0);
  sCtx.clearRect(0, 0, wPx, hPx);
  sCtx.scale(testScale, testScale);
  sCtx.translate(-minX, -minY);
  sCtx.lineCap = 'round';
  sCtx.lineJoin = 'round';
  sCtx.strokeStyle = '#000000';
  sCtx.lineWidth = strokeW;
  sCtx.globalAlpha = 1;
  sCtx.globalCompositeOperation = 'source-over';
  drawFreehandStrokePath(sCtx, pts, ann);
  punchErasedStrokes(sCtx, ann.erasedStrokes);
  sCtx.restore();

  try {
    const data = sCtx.getImageData(0, 0, wPx, hPx).data;
    for (let i = 3; i < data.length; i += 4) {
      if (data[i] > 6) return true;
    }
    return false;
  } catch {
    return true;
  }
}

interface BgRenderSpec {
  bgKind: BoardBgKind;
  boardTheme: DisplayTheme;
  selectedLead: LeadName;
  noisePreset: NoisePreset;
  ecgSource: ActiveEcgSource;
  hideDiagnosis: boolean;
  customImageUrl: string | null;
  customImageName: string;
}

interface SlideSessionState {
  annotations: Annotation[];
  undoSnapshots: Annotation[][];
  redoSnapshots: Annotation[][];
  zoom: number;
  pan: Point;
  lastFocusWorld: Point | null;
  revealed: boolean;
}

interface WhiteboardSessionSnapshot {
  activeClassDeck: WhiteboardClassDeck | null;
  activeSlideIdx: number;
  classForceBlind: boolean;
  showTeacherNotes: boolean;
  ecgSource: ActiveEcgSource;
  bgKind: BoardBgKind;
  boardTheme: DisplayTheme;
  selectedLead: LeadName;
  customImageUrl: string | null;
  customImageName: string;
  blindMode: boolean;
  revealed: boolean;
  showQuestion: boolean;
  questionText: string;
  annotations: Annotation[];
  undoSnapshots: Annotation[][];
  redoSnapshots: Annotation[][];
  zoom: number;
  pan: Point;
  lastFocusWorld: Point | null;
  tool: DrawTool;
  inkColor: string;
  strokeWidth: number;
  highlighterWidth: number;
  eraserSize?: number;
  strokeAssist?: boolean;
  marching: MarchingCaliperState;
  refPanelOpen: boolean;
  refPanelTab: ReferencePanelTab;
  refPanelCategory: CriteriaCategory;
  refPanelPercent: number;
  widgetsLocked: boolean;
  pinnedWidgets: Array<{
    id: string;
    kind: BoardWidgetKind;
    title: string;
    criteriaId?: string;
    atlasId?: string;
    plateKey?: string;
    x: number;
    y: number;
    w: number;
    innerW: number;
    maxInnerH: number;
    z?: number;
    criteriaChecks?: Record<number, boolean>;
  }>;
  lastStoreParamsKey: string;
  liveSimActive?: boolean;
  liveSimRunning?: boolean;
  liveSimTimeSec?: number;
}

interface LiveEcgChunkCache {
  mode: 'single' | 'twelve';
  lead: LeadName;
  paramsKey: string;
  startSec: number;
  hz: number;
  sampleCount: number;
  singleSamples?: Float32Array;
  twelveBuffers?: Record<StandardLeadName, Float32Array>;
}

const LIVE_SIM_HZ = 500;
const LIVE_CHUNK_SECONDS = 24;
const MAX_UNDO_STEPS = 40;
const slideSessionMemory = new Map<string, SlideSessionState>();
let savedWhiteboardSession: WhiteboardSessionSnapshot | null = null;
const loadedRasterCache = new Map<string, HTMLImageElement>();
const bgCanvasLruCache = new Map<string, HTMLCanvasElement>();
const staticEcgGridCache = new Map<string, HTMLCanvasElement>();
const MAX_BG_CACHE_ENTRIES = 18;
let dotPatternTileCanvas: HTMLCanvasElement | null = null;

function getDotPatternTile(): HTMLCanvasElement {
  if (!dotPatternTileCanvas) {
    const tile = document.createElement('canvas');
    tile.width = 40;
    tile.height = 40;
    const tctx = tile.getContext('2d');
    if (tctx) {
      tctx.fillStyle = '#CBD5E1';
      tctx.fillRect(0, 0, 2, 2);
    }
    dotPatternTileCanvas = tile;
  }
  return dotPatternTileCanvas;
}

function getRasterSrcForBgKind(
  bgKind: BoardBgKind,
  customImageUrl: string | null
): string | null {
  if (bgKind === 'atlas_electrodes') return torsoCleanImg;
  if (bgKind === 'atlas_conduction') return conductionSystemImg;
  if (bgKind === 'custom_image' && customImageUrl) return customImageUrl;
  return null;
}

function isRasterPlateKind(bgKind: BoardBgKind): boolean {
  return (
    bgKind === 'custom_image' ||
    bgKind === 'atlas_electrodes' ||
    bgKind === 'atlas_conduction'
  );
}

function getRasterPlateLayout(img: HTMLImageElement): {
  dx: number;
  dy: number;
  dw: number;
  dh: number;
} {
  const scale = Math.min(WORLD_W / img.naturalWidth, WORLD_H / img.naturalHeight);
  const dw = img.naturalWidth * scale;
  const dh = img.naturalHeight * scale;
  const dx = (WORLD_W - dw) / 2;
  const dy = (WORLD_H - dh) / 2;
  return { dx, dy, dw, dh };
}

function getRasterPlateCaption(spec: Pick<BgRenderSpec, 'bgKind' | 'customImageName'>): string {
  if (spec.bgKind === 'atlas_electrodes') {
    return 'LÁMINA ANATÓMICA · COLOCACIÓN DE ELECTRODOS (12 DERIV.)';
  }
  if (spec.bgKind === 'atlas_conduction') {
    return 'LÁMINA ANATÓMICA · SISTEMA DE CONDUCCIÓN CARDÍACO';
  }
  return `IMAGEN CLÍNICA · ${spec.customImageName.toUpperCase()}`;
}

function buildBgCacheKey(spec: BgRenderSpec): string {
  const { bgKind, boardTheme, selectedLead, noisePreset, ecgSource, hideDiagnosis, customImageUrl, customImageName } = spec;
  if (bgKind === 'blank_grid') {
    return `blank_grid|${boardTheme}`;
  }
  if (bgKind === 'blank_white') {
    return 'blank_white';
  }
  if (bgKind === 'empty') {
    return 'empty';
  }
  if (bgKind === 'atlas_hexaxial') {
    return 'atlas_hexaxial';
  }
  if (bgKind === 'atlas_electrodes' || bgKind === 'atlas_conduction') {
    return bgKind;
  }
  if (bgKind === 'custom_image') {
    return `custom_image|${customImageName}|${customImageUrl ?? ''}`;
  }
  return JSON.stringify([
    bgKind,
    boardTheme,
    bgKind === 'ecg_strip' ? selectedLead : '12L',
    noisePreset,
    hideDiagnosis,
    ecgSource.title,
    ecgSource.prLabel,
    ecgSource.qrsLabel,
    ecgSource.qtcLabel,
    ecgSource.params,
  ]);
}

function drawBackgroundSpecToCanvas(
  bgCanvas: HTMLCanvasElement,
  spec: BgRenderSpec,
  rasterImg: HTMLImageElement | null
) {
  const targetW = WORLD_W * BG_SCALE;
  const targetH = WORLD_H * BG_SCALE;
  if (bgCanvas.width !== targetW || bgCanvas.height !== targetH) {
    bgCanvas.width = targetW;
    bgCanvas.height = targetH;
  }
  const ctx = bgCanvas.getContext('2d');
  if (!ctx) return;

  ctx.setTransform(BG_SCALE, 0, 0, BG_SCALE, 0, 0);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  const {
    bgKind,
    boardTheme,
    selectedLead,
    noisePreset,
    ecgSource,
    hideDiagnosis,
    customImageName,
  } = spec;

  const palette = getEcgPalette(boardTheme);
  const mergedParams = applyNoisePreset(
    { ...DEFAULT_ECG_PARAMS, ...ecgSource.params },
    noisePreset
  );

  ctx.clearRect(0, 0, WORLD_W, WORLD_H);

  if (bgKind === 'empty') {
    return;
  }

  if (bgKind === 'blank_white') {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, WORLD_W, WORLD_H);
    return;
  }

  if (bgKind === 'blank_grid') {
    const pxPerMm = 10;
    ctx.fillStyle = palette.bg;
    ctx.fillRect(0, 0, WORLD_W, WORLD_H);
    drawAlignedGrid(ctx, WORLD_W, WORLD_H, 50, WORLD_H / 2, pxPerMm, palette.gridMinor, 0.85);
    drawAlignedGrid(ctx, WORLD_W, WORLD_H, 50, WORLD_H / 2, pxPerMm * 5, palette.gridMajor, 1.5);
    return;
  }

  if (bgKind === 'atlas_hexaxial') {
    const cx = WORLD_W / 2;
    const cy = WORLD_H / 2 + 12;
    const R = 345;
    ctx.fillStyle = '#080E1A';
    ctx.fillRect(0, 0, WORLD_W, WORLD_H);

    drawAlignedGrid(ctx, WORLD_W, WORLD_H, cx, cy, 40, 'rgba(38,68,60,0.22)', 1);

    const drawSector = (startDeg: number, endDeg: number, fill: string) => {
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, R, (startDeg * Math.PI) / 180, (endDeg * Math.PI) / 180, false);
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
    };
    drawSector(-30, 90, 'rgba(32, 214, 154, 0.14)');
    drawSector(-90, -30, 'rgba(229, 184, 92, 0.14)');
    drawSector(90, 180, 'rgba(56, 189, 248, 0.14)');
    drawSector(180, 270, 'rgba(227, 79, 85, 0.14)');

    [0.33, 0.66, 1].forEach((f, idx) => {
      ctx.beginPath();
      ctx.arc(cx, cy, R * f, 0, Math.PI * 2);
      ctx.strokeStyle = idx === 2 ? 'rgba(184,243,217,0.55)' : 'rgba(143,168,159,0.22)';
      ctx.lineWidth = idx === 2 ? 2.4 : 1.2;
      ctx.stroke();
    });

    const leads = [
      { name: 'I', deg: 0, neg: '±180°' },
      { name: 'II', deg: 60, neg: '−120°' },
      { name: 'aVF', deg: 90, neg: '−90°' },
      { name: 'III', deg: 120, neg: '−60°' },
      { name: 'aVR', deg: -150, neg: '+30°' },
      { name: 'aVL', deg: -30, neg: '+150°' },
    ];
    leads.forEach((ld) => {
      const rad = (ld.deg * Math.PI) / 180;
      const px = cx + Math.cos(rad) * R;
      const py = cy + Math.sin(rad) * R;
      const nx = cx - Math.cos(rad) * R;
      const ny = cy - Math.sin(rad) * R;

      ctx.save();
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(nx, ny);
      ctx.strokeStyle = 'rgba(143, 168, 159, 0.45)';
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.restore();

      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(px, py);
      ctx.strokeStyle = '#BAE6FD';
      ctx.lineWidth = 2.6;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(px, py, 6, 0, Math.PI * 2);
      ctx.fillStyle = '#38BDF8';
      ctx.fill();

      const lx = cx + Math.cos(rad) * (R + 48);
      const ly = cy + Math.sin(rad) * (R + 48);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '700 22px "IBM Plex Mono", monospace';
      ctx.fillStyle = '#38BDF8';
      ctx.fillText(`+${ld.name}`, lx, ly - 10);
      ctx.font = '600 15px "IBM Plex Mono", monospace';
      ctx.fillStyle = '#CBD9EC';
      const degText = ld.deg === 0 ? '0°' : ld.deg > 0 ? `+${ld.deg}°` : `−${Math.abs(ld.deg)}°`;
      ctx.fillText(degText, lx, ly + 12);

      const nlx = cx - Math.cos(rad) * (R + 36);
      const nly = cy - Math.sin(rad) * (R + 36);
      ctx.font = '600 14px "IBM Plex Mono", monospace';
      ctx.fillStyle = '#889DBB';
      ctx.fillText(ld.neg, nlx, nly);
    });

    ctx.beginPath();
    ctx.arc(cx, cy, 7, 0, Math.PI * 2);
    ctx.fillStyle = '#EDF4FC';
    ctx.fill();

    const quadCards = [
      { x: 36, y: 120, color: '#E34F55', title: 'EJE EXTREMO', range: '−90° a ±180° (DI − · aVF −)' },
      { x: WORLD_W - 320, y: 120, color: '#E5B85C', title: 'DESV. IZQUIERDA', range: '−30° a −90° (DI + · aVF −)' },
      { x: 36, y: WORLD_H - 120, color: '#38BDF8', title: 'DESV. DERECHA', range: '+90° a +180° (DI − · aVF +)' },
      { x: WORLD_W - 320, y: WORLD_H - 120, color: '#38BDF8', title: 'EJE NORMAL', range: '−30° a +90° (DI + · aVF +)' },
    ];
    quadCards.forEach((qc) => {
      ctx.fillStyle = 'rgba(19, 32, 29, 0.88)';
      ctx.strokeStyle = qc.color;
      ctx.lineWidth = 1.8;
      ctx.fillRect(qc.x, qc.y, 284, 62);
      ctx.strokeRect(qc.x, qc.y, 284, 62);
      ctx.textAlign = 'left';
      ctx.font = '700 15px "IBM Plex Mono", monospace';
      ctx.fillStyle = qc.color;
      ctx.fillText(qc.title, qc.x + 14, qc.y + 24);
      ctx.font = '500 13px "IBM Plex Mono", monospace';
      ctx.fillStyle = '#CBD9EC';
      ctx.fillText(qc.range, qc.x + 14, qc.y + 45);
    });

    ctx.textAlign = 'left';
    ctx.font = '700 20px "IBM Plex Mono", monospace';
    ctx.fillStyle = '#EDF4FC';
    ctx.fillText('SISTEMA HEXAXIAL DE BAILEY · EJE ELÉCTRICO CARDÍACO (PLANO FRONTAL)', 32, 42);
    return;
  }

  if (isRasterPlateKind(bgKind)) {
    ctx.fillStyle = '#080E1A';
    ctx.fillRect(0, 0, WORLD_W, WORLD_H);
    if (rasterImg && rasterImg.naturalWidth > 0) {
      const { dx, dy, dw, dh } = getRasterPlateLayout(rasterImg);
      ctx.drawImage(rasterImg, dx, dy, dw, dh);
    }
    ctx.font = '600 16px "IBM Plex Mono", monospace';
    ctx.fillStyle = 'rgba(207, 224, 217, 0.78)';
    ctx.fillText(getRasterPlateCaption({ bgKind, customImageName }), 24, 34);
    return;
  }

  if (bgKind === 'ecg_strip' || bgKind === 'ecg_12lead') {
    drawStaticEcgSheetToCtx(ctx, bgKind, boardTheme);
  }

  if (bgKind === 'ecg_strip') {
    const pxPerMm = 9.4;
    const pxPerMv = 10 * pxPerMm;
    const baseline = WORLD_H * 0.56;
    const pulseStartX = 48;
    const pulseW = 5 * pxPerMm;
    const traceStartX = pulseStartX + pulseW + 18;
    const traceW = 150 * pxPerMm;

    const samples = generateLeadSeries(selectedLead, mergedParams, 6.0, 1000, 0);
    const denom = Math.max(1, samples.length - 1);
    ctx.beginPath();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    for (let i = 0; i < samples.length; i++) {
      const x = traceStartX + (i / denom) * traceW;
      const y = baseline - samples[i] * pxPerMv;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    if (palette.traceGlow !== 'transparent') {
      ctx.strokeStyle = palette.traceGlow;
      ctx.lineWidth = 6;
      ctx.stroke();
    }
    ctx.strokeStyle = palette.tracePrimary;
    ctx.lineWidth = boardTheme === 'paper' ? 2.7 : 2.6;
    ctx.stroke();
    return;
  }

  // 12-Lead complete sheet
  const pxPerMm = 5.4;
  const pxPerMv = 10 * pxPerMm;
  const leftPad = 110;
  const colW = 62.5 * pxPerMm;
  const sheetW = colW * 4;
  const rowBaselines = [215, 420, 625];
  const rhythmBaseline = 828;

  // Generate 10.0s chunk once: 12 leads all use [0..2.5s] (exact same compás) and bottom Lead II uses [0..10.0s] (general rhythm compás)
  const sheetChunk = generateTwelveLeadChunk(mergedParams, 0, 10001, 1000);
  const colSampleLen = 2501;

  rowBaselines.forEach((by, rIdx) => {
    TWELVE_LEAD_GRID[rIdx].forEach((leadName, cIdx) => {
      const startX = leftPad + cIdx * colW;
      const samples = sheetChunk[leadName].subarray(0, colSampleLen);
      const denom = Math.max(1, samples.length - 1);

      ctx.save();
      ctx.beginPath();
      ctx.rect(startX + 1, 0, colW - 2, WORLD_H);
      ctx.clip();
      ctx.beginPath();
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      for (let i = 0; i < samples.length; i++) {
        const x = startX + (i / denom) * colW;
        const y = by - samples[i] * pxPerMv;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = palette.tracePrimary;
      ctx.lineWidth = 2.0;
      ctx.stroke();
      ctx.restore();
    });
  });

  const rhythmSamples = sheetChunk.II;
  const rDenom = Math.max(1, rhythmSamples.length - 1);
  ctx.beginPath();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  for (let i = 0; i < rhythmSamples.length; i++) {
    const x = leftPad + (i / rDenom) * sheetW;
    const y = rhythmBaseline - rhythmSamples[i] * pxPerMv;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.strokeStyle = palette.tracePrimary;
  ctx.lineWidth = 2.0;
  ctx.stroke();
}

function drawStaticEcgSheetToCtx(
  ctx: CanvasRenderingContext2D,
  bgKind: 'ecg_strip' | 'ecg_12lead',
  boardTheme: DisplayTheme
) {
  const palette = getEcgPalette(boardTheme);

  if (bgKind === 'ecg_strip') {
    const pxPerMm = 9.4;
    const pxPerMv = 10 * pxPerMm;
    const baseline = WORLD_H * 0.56;
    const pulseStartX = 48;
    const pulseW = 5 * pxPerMm;
    const pulseH = pxPerMv;
    const traceStartX = pulseStartX + pulseW + 18;

    ctx.fillStyle = palette.bg;
    ctx.fillRect(0, 0, WORLD_W, WORLD_H);
    drawAlignedGrid(ctx, WORLD_W, WORLD_H, traceStartX, baseline, pxPerMm, palette.gridMinor, 0.85);
    drawAlignedGrid(ctx, WORLD_W, WORLD_H, traceStartX, baseline, pxPerMm * 5, palette.gridMajor, 1.55);

    ctx.beginPath();
    ctx.strokeStyle = palette.tracePrimary;
    ctx.lineWidth = 2.6;
    ctx.moveTo(28, baseline);
    ctx.lineTo(pulseStartX, baseline);
    ctx.lineTo(pulseStartX, baseline - pulseH);
    ctx.lineTo(pulseStartX + pulseW, baseline - pulseH);
    ctx.lineTo(pulseStartX + pulseW, baseline);
    ctx.lineTo(traceStartX, baseline);
    ctx.stroke();
    return;
  }

  const pxPerMm = 5.4;
  const pxPerMv = 10 * pxPerMm;
  const leftPad = 110;
  const colW = 62.5 * pxPerMm;
  const rowBaselines = [215, 420, 625];
  const rhythmBaseline = 828;

  ctx.fillStyle = palette.bg;
  ctx.fillRect(0, 0, WORLD_W, WORLD_H);
  drawAlignedGrid(ctx, WORLD_W, WORLD_H, leftPad, rowBaselines[0], pxPerMm, palette.gridMinor, 0.7);
  drawAlignedGrid(ctx, WORLD_W, WORLD_H, leftPad, rowBaselines[0], pxPerMm * 5, palette.gridMajor, 1.3);

  const drawCalPulse = (by: number) => {
    const pw = 5 * pxPerMm;
    const ph = pxPerMv;
    const sx = leftPad - pw - 22;
    ctx.beginPath();
    ctx.strokeStyle = palette.tracePrimary;
    ctx.lineWidth = 2;
    ctx.moveTo(sx - 12, by);
    ctx.lineTo(sx, by);
    ctx.lineTo(sx, by - ph);
    ctx.lineTo(sx + pw, by - ph);
    ctx.lineTo(sx + pw, by);
    ctx.lineTo(sx + pw + 12, by);
    ctx.stroke();
  };

  rowBaselines.forEach((by) => {
    drawCalPulse(by);
    for (let cIdx = 1; cIdx < 4; cIdx++) {
      const startX = leftPad + cIdx * colW;
      ctx.beginPath();
      ctx.strokeStyle = palette.divider;
      ctx.lineWidth = 1.6;
      ctx.moveTo(startX, by - 96);
      ctx.lineTo(startX, by + 96);
      ctx.stroke();
    }
  });
  drawCalPulse(rhythmBaseline);
}

function getOrRenderStaticEcgGridCanvas(
  bgKind: 'ecg_strip' | 'ecg_12lead',
  boardTheme: DisplayTheme
): HTMLCanvasElement {
  const key = `${bgKind}|${boardTheme}`;
  const existing = staticEcgGridCache.get(key);
  if (existing) return existing;
  const canvas = document.createElement('canvas');
  canvas.width = WORLD_W * BG_SCALE;
  canvas.height = WORLD_H * BG_SCALE;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.setTransform(BG_SCALE, 0, 0, BG_SCALE, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.clearRect(0, 0, WORLD_W, WORLD_H);
    drawStaticEcgSheetToCtx(ctx, bgKind, boardTheme);
  }
  staticEcgGridCache.set(key, canvas);
  return canvas;
}

function drawLiveEcgTracesToCtx(
  ctx: CanvasRenderingContext2D,
  spec: BgRenderSpec,
  simTimeSec: number,
  isSweeping: boolean,
  evalSample: (
    tSec: number,
    lead: LeadName,
    params: EcgParameters,
    mode: 'single' | 'twelve',
    paramsKey?: string
  ) => number
) {
  const { bgKind, boardTheme, selectedLead, noisePreset, ecgSource } = spec;
  if (bgKind !== 'ecg_strip' && bgKind !== 'ecg_12lead') return;

  const palette = getEcgPalette(boardTheme);
  const { merged: mergedParams, key: mergedParamsKey } = getMergedEcgParamsWithKey(
    ecgSource.params,
    noisePreset
  );

  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  if (bgKind === 'ecg_strip') {
    const pxPerMm = 9.4;
    const pxPerMv = 10 * pxPerMm;
    const baseline = WORLD_H * 0.56;
    const pulseStartX = 48;
    const pulseW = 5 * pxPerMm;
    const traceStartX = pulseStartX + pulseW + 18;
    const traceW = 150 * pxPerMm;
    const visibleDuration = 6.0;
    const pxPerSec = traceW / visibleDuration;
    const sweepPosSec = ((simTimeSec % visibleDuration) + visibleDuration) % visibleDuration;
    const sweepX = traceStartX + sweepPosSec * pxPerSec;
    const cycleBase = Math.floor(simTimeSec / visibleDuration) * visibleDuration;
    const gapPx = isSweeping ? 26 : 0;
    const traceEndX = traceStartX + traceW;
    const stepPx = 1.5;

    const strokeSegment = (xFrom: number, xTo: number, timeBase: number, alpha: number) => {
      if (xTo - xFrom < 0.8) return;
      ctx.beginPath();
      for (let x = xFrom; x < xTo; x += stepPx) {
        const t = timeBase + (x - traceStartX) / pxPerSec;
        const y = baseline - evalSample(t, selectedLead, mergedParams, 'single', mergedParamsKey) * pxPerMv;
        if (x === xFrom) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      const tEnd = timeBase + (xTo - traceStartX) / pxPerSec;
      ctx.lineTo(
        xTo,
        baseline - evalSample(tEnd, selectedLead, mergedParams, 'single', mergedParamsKey) * pxPerMv
      );

      if (palette.traceGlow !== 'transparent') {
        ctx.globalAlpha = alpha * 0.34;
        ctx.strokeStyle = palette.traceGlow;
        ctx.lineWidth = 6;
        ctx.stroke();
      }
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = palette.tracePrimary;
      ctx.lineWidth = boardTheme === 'paper' ? 2.7 : 2.6;
      ctx.stroke();
    };

    strokeSegment(traceStartX, sweepX, cycleBase, 1);

    if (cycleBase > 0 && sweepX + gapPx < traceEndX) {
      strokeSegment(
        sweepX + gapPx,
        traceEndX,
        cycleBase - visibleDuration,
        isSweeping ? 0.52 : 0.82
      );
    }

    if (isSweeping) {
      const tipMv = evalSample(simTimeSec, selectedLead, mergedParams, 'single', mergedParamsKey);
      const tipY = baseline - tipMv * pxPerMv;
      ctx.globalAlpha = 1;
      ctx.fillStyle = palette.traceTip;
      ctx.beginPath();
      ctx.arc(sweepX, tipY, 4.8, 0, Math.PI * 2);
      ctx.fill();
    } else if (cycleBase > 0) {
      ctx.save();
      ctx.globalAlpha = 0.35;
      ctx.strokeStyle = boardTheme === 'paper' ? '#0F172A' : '#38BDF8';
      ctx.lineWidth = 1.4;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.moveTo(sweepX, baseline - 120);
      ctx.lineTo(sweepX, baseline + 120);
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
    return;
  }

  // 12-Lead synchronized real-time sweep across 4 x 2.5s columns + continuous 10.0s Lead II rhythm strip
  const pxPerMm = 5.4;
  const pxPerMv = 10 * pxPerMm;
  const leftPad = 110;
  const colW = 62.5 * pxPerMm;
  const sheetW = colW * 4;
  const rowBaselines = [215, 420, 625];
  const rhythmBaseline = 828;
  const visibleDuration = 10.0;
  const pxPerSec = sheetW / visibleDuration;
  const sweepPosSec = ((simTimeSec % visibleDuration) + visibleDuration) % visibleDuration;
  const cycleBase = Math.floor(simTimeSec / visibleDuration) * visibleDuration;
  const gapSec = isSweeping ? 0.18 : 0;
  const stepPx = 1.5;

  const strokeTimedLead = (
    leadName: LeadName,
    by: number,
    secStart: number,
    secEnd: number,
    timeOffsetSec: number,
    alpha: number
  ) => {
    if (secEnd - secStart < 0.01) return;
    const xStart = leftPad + secStart * pxPerSec;
    const xEnd = leftPad + secEnd * pxPerSec;
    ctx.beginPath();
    for (let x = xStart; x < xEnd; x += stepPx) {
      const localSec = (x - leftPad) / pxPerSec;
      const y = by - evalSample(timeOffsetSec + localSec, leadName, mergedParams, 'twelve', mergedParamsKey) * pxPerMv;
      if (x === xStart) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    const endLocalSec = (xEnd - leftPad) / pxPerSec;
    ctx.lineTo(
      xEnd,
      by - evalSample(timeOffsetSec + endLocalSec, leadName, mergedParams, 'twelve', mergedParamsKey) * pxPerMv
    );
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = palette.tracePrimary;
    ctx.lineWidth = 2.0;
    ctx.stroke();
  };

  rowBaselines.forEach((by, rIdx) => {
    TWELVE_LEAD_GRID[rIdx].forEach((leadName, cIdx) => {
      const startX = leftPad + cIdx * colW;
      const colStartSec = cIdx * 2.5;
      const colEndSec = (cIdx + 1) * 2.5;

      ctx.save();
      ctx.beginPath();
      ctx.rect(startX + 1, 0, colW - 2, WORLD_H);
      ctx.clip();

      const freshEnd = Math.min(colEndSec, sweepPosSec);
      if (freshEnd > colStartSec) {
        strokeTimedLead(leadName, by, colStartSec, freshEnd, cycleBase, 1);
      }

      if (cycleBase > 0) {
        const trailStart = Math.max(colStartSec, sweepPosSec + gapSec);
        if (colEndSec > trailStart) {
          strokeTimedLead(
            leadName,
            by,
            trailStart,
            colEndSec,
            cycleBase - visibleDuration,
            isSweeping ? 0.52 : 0.82
          );
        }
      }

      ctx.restore();
    });
  });

  strokeTimedLead('II', rhythmBaseline, 0, sweepPosSec, cycleBase, 1);
  if (cycleBase > 0 && sweepPosSec + gapSec < visibleDuration) {
    strokeTimedLead(
      'II',
      rhythmBaseline,
      sweepPosSec + gapSec,
      visibleDuration,
      cycleBase - visibleDuration,
      isSweeping ? 0.52 : 0.82
    );
  }

  const sweepX = leftPad + sweepPosSec * pxPerSec;
  if (isSweeping) {
    const activeColIdx = Math.min(3, Math.floor(sweepPosSec / 2.5));
    ctx.globalAlpha = 1;
    ctx.fillStyle = palette.traceTip;
    rowBaselines.forEach((by, rIdx) => {
      const leadName = TWELVE_LEAD_GRID[rIdx][activeColIdx];
      const mv = evalSample(simTimeSec, leadName, mergedParams, 'twelve', mergedParamsKey);
      ctx.beginPath();
      ctx.arc(sweepX, by - mv * pxPerMv, 3.6, 0, Math.PI * 2);
      ctx.fill();
    });
    const rTipMv = evalSample(simTimeSec, 'II', mergedParams, 'twelve', mergedParamsKey);
    ctx.beginPath();
    ctx.arc(sweepX, rhythmBaseline - rTipMv * pxPerMv, 3.6, 0, Math.PI * 2);
    ctx.fill();
  } else if (cycleBase > 0) {
    ctx.save();
    ctx.globalAlpha = 0.3;
    ctx.strokeStyle = boardTheme === 'paper' ? '#0F172A' : '#38BDF8';
    ctx.lineWidth = 1.4;
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.moveTo(sweepX, 120);
    ctx.lineTo(sweepX, 900);
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}

function renderBoardTracingOverlay(
  ctx: CanvasRenderingContext2D,
  spec: BgRenderSpec,
  viewScale: number,
  viewBounds?: { minX: number; minY: number; maxX: number; maxY: number },
  isExport = false,
  isGesture = false
) {
  const { bgKind, boardTheme, selectedLead, noisePreset, ecgSource, hideDiagnosis } = spec;
  if (bgKind !== 'blank_grid' && bgKind !== 'ecg_strip' && bgKind !== 'ecg_12lead') {
    return;
  }

  const palette = getEcgPalette(boardTheme);
  const effScale = isExport ? 1.0 : Math.max(0.14, viewScale);
  const invS = 1 / effScale;
  const zoomCompact = isExport
    ? 1
    : effScale > 0.65
      ? Math.max(0.8, 1 - Math.log2(effScale / 0.65) * 0.065)
      : 1;
  const uiS = invS * zoomCompact;
  const adaptiveFont = (exportWorld: number, screenTarget: number, maxWorld: number) =>
    isExport ? exportWorld : Math.min(maxWorld, screenTarget * uiS);

  ctx.save();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';

  if (bgKind === 'blank_grid') {
    const pxPerMm = 10;
    const capFont = adaptiveFont(17, 10.5, 24);
    ctx.font = `600 ${capFont.toFixed(2)}px "IBM Plex Mono", monospace`;
    ctx.fillStyle = palette.textMuted;
    ctx.fillText(
      'PIZARRA MILIMETRADA · 25 mm/s · 10 mm/mV (1 cuadro = 40 ms × 0,1 mV)',
      28,
      24 + capFont * 0.9,
      WORLD_W - 56
    );

    // Dynamic graduated scale ruler along the bottom edge
    const rawRulerY = WORLD_H - 22;
    const rulerY = viewBounds
      ? Math.max(80, Math.min(rawRulerY, viewBounds.maxY - 12 * uiS))
      : rawRulerY;
    const startX = 50;
    const endX = WORLD_W - 50;
    const screenPxPerMm = pxPerMm * effScale;
    const majorStepMm = screenPxPerMm * 5 >= 22 ? 5 : 10;
    const minorStepMm = !isGesture && screenPxPerMm >= 6 ? 1 : majorStepMm;
    const tickFont = adaptiveFont(12, 9.2, 16);

    ctx.strokeStyle = palette.textAccent;
    ctx.fillStyle = palette.textAccent;
    ctx.lineWidth = Math.max(0.8, 1.3 * uiS);
    ctx.beginPath();
    ctx.moveTo(startX, rulerY);
    ctx.lineTo(endX, rulerY);
    ctx.stroke();

    ctx.font = `600 ${tickFont.toFixed(2)}px "IBM Plex Mono", monospace`;
    ctx.textAlign = 'center';
    const maxMm = Math.floor((endX - startX) / pxPerMm);
    for (let mm = 0; mm <= maxMm; mm += minorStepMm) {
      const tx = startX + mm * pxPerMm;
      if (viewBounds && (tx < viewBounds.minX - 60 || tx > viewBounds.maxX + 60)) continue;
      const isMajor = mm % majorStepMm === 0;
      const tickH = (isMajor ? 9 : 4.5) * uiS;
      ctx.beginPath();
      ctx.moveTo(tx, rulerY - tickH);
      ctx.lineTo(tx, rulerY);
      ctx.stroke();
      if (isMajor && (mm === 0 || mm * pxPerMm * effScale >= 24)) {
        const ms = mm * 40;
        const lbl = mm === 0 ? '0' : screenPxPerMm * 5 >= 38 ? `${ms}ms` : `${mm}mm`;
        if (mm === 0 || (mm % (screenPxPerMm * majorStepMm >= 34 ? majorStepMm : majorStepMm * 2) === 0)) {
          ctx.fillText(lbl, tx, rulerY - tickH - 3 * uiS);
        }
      }
    }
    ctx.restore();
    return;
  }

  const { merged: mergedParams, key: mergedParamsKey } = getMergedEcgParamsWithKey(ecgSource.params, noisePreset);

  if (bgKind === 'ecg_strip') {
    const pxPerMm = 9.4;
    const pxPerSec = 25 * pxPerMm;
    const pulseStartX = 48;
    const pulseW = 5 * pxPerMm;
    const traceStartX = pulseStartX + pulseW + 18;
    const traceW = 150 * pxPerMm;

    // Header variables (shrink proportionally with zoom so they stay crisp & out of the way)
    const headerTopY = viewBounds
      ? Math.max(20, Math.min(38, viewBounds.minY + 18 * uiS))
      : 38;
    const leadFont = adaptiveFont(24, 12.5, 30);
    const metaFont = adaptiveFont(17, 10, 22);
    const hrFont = adaptiveFont(26, 13, 32);

    const leadFontCss = `700 ${leadFont.toFixed(2)}px "IBM Plex Mono", monospace`;
    const leadText = `DERIV. ${selectedLead}`;
    const leadTextW = measureTextWidthCached(ctx, leadFontCss, leadText);
    ctx.fillStyle = palette.stampBg;
    ctx.fillRect(28, headerTopY - leadFont * 0.9, leadTextW + 12 * uiS, leadFont * 1.25);
    ctx.fillStyle = palette.textPrimary;
    ctx.fillText(leadText, 34, headerTopY + leadFont * 0.1);

    const stripReport = hideDiagnosis
      ? null
      : getCachedMachineReport(mergedParams, mergedParamsKey, 'single', selectedLead);

    let hrTextW = 0;
    if (!hideDiagnosis && stripReport) {
      const hr = getDisplayedHeartRate(mergedParams);
      const hrText = `FC ${stripReport.measurements.ventricularHrText}`;
      const hrFontCss = `700 ${hrFont.toFixed(2)}px "IBM Plex Mono", monospace`;
      hrTextW = measureTextWidthCached(ctx, hrFontCss, hrText);
      ctx.fillStyle = palette.stampBg;
      ctx.fillRect(
        WORLD_W - 34 - hrTextW - 10 * uiS,
        headerTopY - hrFont * 0.9,
        hrTextW + 16 * uiS,
        hrFont * 1.25
      );
      ctx.fillStyle = hr !== null ? palette.hrColor : palette.alertColor;
      ctx.textAlign = 'right';
      ctx.fillText(hrText, WORLD_W - 34, headerTopY + hrFont * 0.1);
      ctx.textAlign = 'left';
    }

    const metaX = 34 + leadTextW + 18 * uiS;
    const maxMetaW = Math.max(120, WORLD_W - metaX - hrTextW - 64);
    ctx.font = `600 ${metaFont.toFixed(2)}px "IBM Plex Mono", monospace`;
    ctx.fillStyle = palette.textMuted;
    ctx.fillText(
      hideDiagnosis || !stripReport
        ? 'CASO CLÍNICO OCULTO · 25 mm/s · 10 mm/mV · 0.05–150 Hz'
        : `DIAGNÓSTICO ECG: ${stripReport.primaryDiagnosis} · 25 mm/s · 10 mm/mV · 0.05–150 Hz`,
      metaX,
      headerTopY + metaFont * 0.1,
      maxMetaW
    );

    // Dynamic graduated bottom time ruler (0s..6s, adding 1s, 0.2s / 200ms, and 40ms ticks on zoom!)
    const rawRulerY = WORLD_H - 40;
    const yRuler = viewBounds
      ? Math.max(120, Math.min(rawRulerY, viewBounds.maxY - 10 * uiS))
      : rawRulerY;
    const screenPxPerSec = pxPerSec * effScale;
    const rulerFont = adaptiveFont(16, 9.8, 22);
    const subTickFont = adaptiveFont(12, 8.6, 15);

    ctx.strokeStyle = palette.textAccent;
    ctx.lineWidth = Math.max(0.8, 1.45 * uiS);
    ctx.beginPath();
    ctx.moveTo(traceStartX, yRuler);
    ctx.lineTo(traceStartX + traceW, yRuler);
    ctx.stroke();

    // Fine 40 ms (1 mm) ticks at high zoom (skipped during active pinch/pan for 60fps, restored on lift)
    if (!isGesture && screenPxPerSec * 0.04 >= 7) {
      ctx.strokeStyle = palette.textAccent;
      ctx.globalAlpha = 0.52;
      ctx.lineWidth = Math.max(0.6, 0.85 * uiS);
      ctx.beginPath();
      for (let i = 1; i < 150; i++) {
        if (i % 5 === 0) continue;
        const tx = traceStartX + i * pxPerMm;
        if (viewBounds && (tx < viewBounds.minX - 20 || tx > viewBounds.maxX + 20)) continue;
        ctx.moveTo(tx, yRuler - 4 * uiS);
        ctx.lineTo(tx, yRuler);
      }
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // 200 ms (5 mm / 1 large square) subdivisions when zoomed in enough
    const show200msTicks = !isGesture && screenPxPerSec * 0.2 >= 18;
    const show200msLabels = !isGesture && screenPxPerSec * 0.2 >= 56;
    if (show200msTicks) {
      ctx.strokeStyle = palette.textAccent;
      ctx.lineWidth = Math.max(0.75, 1.15 * uiS);
      ctx.beginPath();
      for (let q = 1; q < 30; q++) {
        if (q % 5 === 0) continue;
        const tx = traceStartX + q * 0.2 * pxPerSec;
        if (viewBounds && (tx < viewBounds.minX - 30 || tx > viewBounds.maxX + 30)) continue;
        ctx.moveTo(tx, yRuler - 7.5 * uiS);
        ctx.lineTo(tx, yRuler);
      }
      ctx.stroke();

      if (show200msLabels) {
        ctx.font = `600 ${subTickFont.toFixed(2)}px "IBM Plex Mono", monospace`;
        ctx.fillStyle = palette.textMuted;
        ctx.textAlign = 'center';
        for (let q = 1; q < 30; q++) {
          if (q % 5 === 0) continue;
          const tx = traceStartX + q * 0.2 * pxPerSec;
          if (viewBounds && (tx < viewBounds.minX - 30 || tx > viewBounds.maxX + 30)) continue;
          ctx.fillText(`${(q * 0.2).toFixed(1)}s`, tx, yRuler - 10 * uiS);
        }
      }
    }

    // Major second ticks (0s..6s)
    const secStep = screenPxPerSec >= 75 ? 1 : 3;
    ctx.strokeStyle = palette.textAccent;
    ctx.lineWidth = Math.max(0.9, 1.5 * uiS);
    ctx.beginPath();
    for (let s = 0; s <= 6; s += secStep) {
      const tx = traceStartX + s * pxPerSec;
      ctx.moveTo(tx, yRuler - 11.5 * uiS);
      ctx.lineTo(tx, yRuler);
    }
    ctx.stroke();

    ctx.font = `700 ${rulerFont.toFixed(2)}px "IBM Plex Mono", monospace`;
    ctx.fillStyle = palette.textAccent;
    for (let s = 0; s <= 6; s += secStep) {
      const tx = traceStartX + s * pxPerSec;
      if (viewBounds && (tx < viewBounds.minX - 90 || tx > viewBounds.maxX + 90)) continue;
      if (s === 0) {
        ctx.textAlign = 'left';
        ctx.fillText('0 s', tx + 4 * uiS, yRuler - 14 * uiS);
      } else if (s === 6) {
        ctx.textAlign = 'right';
        ctx.fillText(
          screenPxPerSec >= 110 ? '6 s (30 cg)' : '6 s (30 cuadros grandes)',
          tx - 4 * uiS,
          yRuler - 14 * uiS
        );
      } else {
        ctx.textAlign = 'center';
        ctx.fillText(s === 3 && secStep === 3 ? '3 s (15 cg)' : `${s} s`, tx, yRuler - 14 * uiS);
      }
    }

    ctx.restore();
    return;
  }

  // 12-Lead complete sheet dynamic labels & time ruler
  const pxPerMm = 5.4;
  const pxPerSec = 25 * pxPerMm;
  const leftPad = 110;
  const colW = 62.5 * pxPerMm;
  const sheetW = colW * 4;
  const rowBaselines = [215, 420, 625];
  const rhythmBaseline = 828;

  const titleFont = adaptiveFont(21, 11.5, 26);
  const subFont = adaptiveFont(15.5, 9.5, 20);
  const leadFont = adaptiveFont(18, 10.2, 23);
  const hrFont = adaptiveFont(21, 11.5, 26);

  const report12 = hideDiagnosis
    ? null
    : getCachedMachineReport(mergedParams, mergedParamsKey, 'twelve', selectedLead);

  ctx.font = `700 ${titleFont.toFixed(2)}px "IBM Plex Mono", monospace`;
  ctx.fillStyle = palette.textPrimary;
  const titleStr =
    hideDiagnosis || !report12
      ? 'REPORTE ECG 12 DERIVACIONES · CASO INCÓGNITO'
      : `DIAGNÓSTICO ECG: ${report12.primaryDiagnosis}`;

  let rightTextW = 0;
  if (!hideDiagnosis && report12) {
    const hr = getDisplayedHeartRate(mergedParams);
    const m12 = report12.measurements;
    const hrLine =
      hr !== null
        ? `[${report12.statusBadge}] FC ${m12.ventricularHrText} · PR ${m12.prText} · QRS ${m12.qrsText} · QTcF ${m12.qtQtcfText.split('/')[1]?.trim() ?? '—'}`
        : `[${report12.statusBadge}] FC ${m12.ventricularHrText}`;
    const hrFontCss = `700 ${hrFont.toFixed(2)}px "IBM Plex Mono", monospace`;
    rightTextW = measureTextWidthCached(ctx, hrFontCss, hrLine);
    ctx.fillStyle = hr !== null ? palette.hrColor : palette.alertColor;
    ctx.textAlign = 'right';
    ctx.fillText(hrLine, WORLD_W - 36, 48, Math.min(WORLD_W * 0.54, rightTextW + 8));
    ctx.textAlign = 'left';
  }

  ctx.font = `700 ${titleFont.toFixed(2)}px "IBM Plex Mono", monospace`;
  ctx.fillStyle = palette.textPrimary;
  ctx.fillText(titleStr, 36, 46, Math.max(200, WORLD_W - rightTextW - 108));

  ctx.font = `600 ${subFont.toFixed(2)}px "IBM Plex Mono", monospace`;
  ctx.fillStyle = palette.textMuted;
  ctx.fillText(
    hideDiagnosis || !report12
      ? '25 mm/s · 10 mm/mV · Filtro 0.05–150 Hz · 12 deriv. simultáneas (2,5 s) + Tira II (10 s)'
      : `REPORTE ECG · ${report12.dateText} ${report12.timeText} · 25 mm/s · 10 mm/mV · 0.05–150 Hz · Ejes P/QRS/T: ${report12.measurements.axesText}`,
    36,
    46 + subFont * 1.45,
    WORLD_W - 72
  );

  // Crisp zoom-adaptive lead labels inside every 12-lead cell
  const leadFontCss = `700 ${leadFont.toFixed(2)}px "IBM Plex Mono", monospace`;
  ctx.font = leadFontCss;
  rowBaselines.forEach((by, rIdx) => {
    TWELVE_LEAD_GRID[rIdx].forEach((leadName, cIdx) => {
      const startX = leftPad + cIdx * colW;
      const lw = measureTextWidthCached(ctx, leadFontCss, leadName) + 8 * uiS;
      const lh = leadFont * 1.28;
      const lx = startX + 6;
      const ly = by - 70;
      ctx.fillStyle = palette.stampBg;
      ctx.fillRect(lx - 3 * uiS, ly - leadFont * 0.95, lw, lh);
      ctx.fillStyle = palette.textPrimary;
      ctx.fillText(leadName, lx, ly);
    });
  });

  // Rhythm strip label + dynamic time ticks (0s..10s, plus 0.2s on zoom)
  const rLabel = 'II (Tira general de ritmo · 10 s)';
  const rLabelW = measureTextWidthCached(ctx, leadFontCss, rLabel) + 10 * uiS;
  ctx.fillStyle = palette.stampBg;
  ctx.fillRect(leftPad + 5, rhythmBaseline - 68 - leadFont * 0.95, rLabelW, leadFont * 1.28);
  ctx.fillStyle = palette.textPrimary;
  ctx.fillText(rLabel, leftPad + 8, rhythmBaseline - 68);

  const screenPxPerSec = pxPerSec * effScale;
  if (screenPxPerSec >= 42) {
    const rRulerY = WORLD_H - 22;
    const tickFont = adaptiveFont(13, 8.8, 17);
    ctx.strokeStyle = palette.textAccent;
    ctx.fillStyle = palette.textAccent;
    ctx.lineWidth = Math.max(0.75, 1.2 * uiS);
    ctx.beginPath();
    ctx.moveTo(leftPad, rRulerY);
    ctx.lineTo(leftPad + sheetW, rRulerY);
    ctx.stroke();

    const showSub = !isGesture && screenPxPerSec * 0.2 >= 20;
    if (showSub) {
      ctx.beginPath();
      for (let q = 1; q < 50; q++) {
        if (q % 5 === 0) continue;
        const tx = leftPad + q * 0.2 * pxPerSec;
        if (viewBounds && (tx < viewBounds.minX - 20 || tx > viewBounds.maxX + 20)) continue;
        ctx.moveTo(tx, rRulerY - 5 * uiS);
        ctx.lineTo(tx, rRulerY);
      }
      ctx.stroke();
    }

    const stepS = screenPxPerSec >= 65 ? 1 : 2;
    ctx.font = `600 ${tickFont.toFixed(2)}px "IBM Plex Mono", monospace`;
    ctx.textAlign = 'center';
    for (let s = 0; s <= 10; s += stepS) {
      const tx = leftPad + s * pxPerSec;
      if (viewBounds && (tx < viewBounds.minX - 40 || tx > viewBounds.maxX + 40)) continue;
      ctx.beginPath();
      ctx.moveTo(tx, rRulerY - 9 * uiS);
      ctx.lineTo(tx, rRulerY);
      ctx.stroke();
      ctx.fillText(`${s}s`, tx, rRulerY - 11 * uiS);
    }
  }

  ctx.restore();
}

function getOrRenderCachedBackgroundCanvas(
  spec: BgRenderSpec,
  rasterImg: HTMLImageElement | null
): { canvas: HTMLCanvasElement; cached: boolean } {
  const key = buildBgCacheKey(spec);
  const existing = bgCanvasLruCache.get(key);
  if (existing) {
    bgCanvasLruCache.delete(key);
    bgCanvasLruCache.set(key, existing);
    return { canvas: existing, cached: true };
  }

  const canvas = document.createElement('canvas');
  drawBackgroundSpecToCanvas(canvas, spec, rasterImg);

  const needsRaster =
    spec.bgKind === 'atlas_electrodes' ||
    spec.bgKind === 'atlas_conduction' ||
    spec.bgKind === 'custom_image';
  const rasterReady = !needsRaster || Boolean(rasterImg && rasterImg.naturalWidth > 0);
  if (rasterReady) {
    bgCanvasLruCache.set(key, canvas);
    if (bgCanvasLruCache.size > MAX_BG_CACHE_ENTRIES) {
      const oldestKey = bgCanvasLruCache.keys().next().value;
      if (oldestKey !== undefined) {
        bgCanvasLruCache.delete(oldestKey);
      }
    }
  }
  return { canvas, cached: rasterReady };
}

function buildSlideBgSpec(
  slide: WhiteboardClassSlide,
  fallbackSource: ActiveEcgSource,
  fallbackLead: LeadName,
  fallbackTheme: DisplayTheme,
  noisePreset: NoisePreset,
  forceBlind: boolean
): BgRenderSpec {
  let ecgSource = fallbackSource;
  if (slide.rhythmId && (slide.bgKind === 'ecg_strip' || slide.bgKind === 'ecg_12lead')) {
    const rhythm = getRhythmById(slide.rhythmId);
    if (rhythm) {
      const params: EcgParameters = {
        ...DEFAULT_ECG_PARAMS,
        ...rhythm.defaultParams,
        rhythmId: rhythm.id,
      };
      const hr = Math.max(20, getDisplayedHeartRate(params) ?? params.heartRate);
      const rrSec = 60 / hr;
      const qtc = Math.round(params.qtIntervalMs / Math.sqrt(rrSec));
      ecgSource = {
        title: rhythm.name,
        subtitle: rhythm.category,
        params,
        findings: rhythm.characteristics.slice(0, 3),
        prLabel:
          params.pWaveMv <= 0.01 ? 'No medible' : `${Math.round(params.prIntervalMs)} ms`,
        qrsLabel: `${Math.round(params.qrsDurationMs)} ms`,
        qtcLabel: `${qtc} ms`,
        sourceKind: 'base',
      };
    }
  }
  const shouldBlind =
    slide.bgKind === 'ecg_strip' || slide.bgKind === 'ecg_12lead';
  return {
    bgKind: slide.bgKind,
    boardTheme: slide.theme ?? fallbackTheme,
    selectedLead: slide.lead ?? fallbackLead,
    noisePreset,
    ecgSource,
    hideDiagnosis: shouldBlind,
    customImageUrl: null,
    customImageName: 'Imagen clínica',
  };
}

export const WhiteboardView: React.FC = () => {
  const storeParams = useAppStore((s) => s.ecgParams);
  const storeLead = useAppStore((s) => s.monitorSettings.activeLead);
  const storeTheme = useAppStore((s) => s.monitorSettings.displayTheme ?? 'monitor');
  const noisePreset = useAppStore((s) => s.persisted.settings.noisePreset);
  const uiSoundEnabled = useAppStore((s) => s.persisted.settings.uiSoundEnabled ?? true);
  const pendingWhiteboardAtlasId = useAppStore((s) => s.pendingWhiteboardAtlasId);
  const clearPendingWhiteboardAtlasId = useAppStore((s) => s.clearPendingWhiteboardAtlasId);
  const pendingWhiteboardPlate = useAppStore((s) => s.pendingWhiteboardPlate);
  const clearPendingWhiteboardPlate = useAppStore((s) => s.clearPendingWhiteboardPlate);

  const storeParamsKey = useMemo(() => JSON.stringify(storeParams), [storeParams]);
  const initialSessionRef = useRef<WhiteboardSessionSnapshot | null | undefined>(undefined);
  if (initialSessionRef.current === undefined) {
    const snap = savedWhiteboardSession;
    if (snap && (snap.activeClassDeck || snap.lastStoreParamsKey === storeParamsKey)) {
      initialSessionRef.current = snap;
    } else {
      initialSessionRef.current = null;
    }
  }
  const restored = initialSessionRef.current;

  // Build initial ECG source from currently active simulator rhythm
  const initialSource = useMemo<ActiveEcgSource>(() => {
    const def = getRhythmById(storeParams.rhythmId);
    const params = { ...DEFAULT_ECG_PARAMS, ...storeParams };
    const rrSec = 60 / Math.max(25, params.heartRate);
    const qtc = Math.round(params.qtIntervalMs / Math.sqrt(rrSec));
    return {
      title: def.name,
      subtitle: `${def.category} · Trazo del Simulador`,
      params,
      findings: def.characteristics.slice(0, 3),
      prLabel: params.pWaveMv <= 0.01 ? 'No medible' : `${Math.round(params.prIntervalMs)} ms`,
      qrsLabel: `${Math.round(params.qrsDurationMs)} ms`,
      qtcLabel: `${qtc} ms`,
      sourceKind: 'simulator',
    };
  }, [storeParams]);

  const [ecgSource, setEcgSource] = useState<ActiveEcgSource>(
    () => restored?.ecgSource ?? initialSource
  );
  const [bgKind, setBgKind] = useState<BoardBgKind>(() => restored?.bgKind ?? 'ecg_strip');
  const [boardTheme, setBoardTheme] = useState<DisplayTheme>(() => restored?.boardTheme ?? storeTheme);
  const [selectedLead, setSelectedLead] = useState<LeadName>(
    () => restored?.selectedLead ?? storeLead ?? 'II'
  );
  const [customImageUrl, setCustomImageUrl] = useState<string | null>(
    () => restored?.customImageUrl ?? null
  );
  const [customImageName, setCustomImageName] = useState<string>(
    () => restored?.customImageName ?? 'Imagen clínica'
  );

  // Teaching / blind mode controls (always hide ECG diagnosis at top unless intentionally revealed)
  const [blindMode, setBlindMode] = useState<boolean>(() => restored?.blindMode ?? true);
  const [revealed, setRevealed] = useState<boolean>(() => restored?.revealed ?? false);
  const revealedRef = useRef<boolean>(revealed);
  revealedRef.current = revealed;
  const [showQuestion, setShowQuestion] = useState<boolean>(() => restored?.showQuestion ?? false);
  const [questionText, setQuestionText] = useState<string>(
    () => restored?.questionText ?? '¿Qué ritmo observas y cuál sería tu conducta inicial?'
  );
  const [editingQuestion, setEditingQuestion] = useState<boolean>(false);

  // Modals / fullscreen / TikTok live focus mode
  const [pickerOpen, setPickerOpen] = useState<boolean>(false);
  const [pickerTab, setPickerTab] = useState<'archive500' | 'base124' | 'templates'>('base124');
  const [pickerQuery, setPickerQuery] = useState<string>('');
  const [measuresOpen, setMeasuresOpen] = useState<boolean>(false);
  const [fullscreen, setFullscreen] = useState<boolean>(false);
  const [liveFocusMode, setLiveFocusMode] = useState<boolean>(false);
  const [liveStyleOpen, setLiveStyleOpen] = useState<boolean>(false);
  const liveStyleOpenRef = useRef<boolean>(false);
  liveStyleOpenRef.current = liveStyleOpen;
  const [confirmClear, setConfirmClear] = useState<boolean>(false);
  const [liveSimActive, setLiveSimActive] = useState<boolean>(
    () => restored?.liveSimActive ?? false
  );
  const [liveSimRunning, setLiveSimRunning] = useState<boolean>(
    () => restored?.liveSimRunning ?? false
  );
  const liveSimActiveRef = useRef<boolean>(liveSimActive);
  liveSimActiveRef.current = liveSimActive;
  const liveSimRunningRef = useRef<boolean>(liveSimRunning);
  liveSimRunningRef.current = liveSimRunning;
  const liveSimTimeRef = useRef<number>(restored?.liveSimTimeSec ?? 6.2);
  const liveWorkerRef = useRef<Worker | null>(null);
  const livePrimaryChunkRef = useRef<LiveEcgChunkCache | null>(null);
  const liveNextChunkRef = useRef<LiveEcgChunkCache | null>(null);
  const liveInFlightKeyRef = useRef<string | null>(null);
  const liveRequestSeqRef = useRef<number>(0);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const statusTimerRef = useRef<number | null>(null);
  const confirmClearTimerRef = useRef<number | null>(null);

  const showStatus = useCallback((msg: string, ms = 3500) => {
    if (statusTimerRef.current !== null) {
      window.clearTimeout(statusTimerRef.current);
    }
    setStatusMsg(msg);
    statusTimerRef.current = window.setTimeout(() => {
      setStatusMsg(null);
      statusTimerRef.current = null;
    }, ms);
  }, []);

  // Drawing state + full snapshot history (covers strokes, shapes, text, eraser & clear)
  const [tool, setTool] = useState<DrawTool>(() => restored?.tool ?? 'pan');
  const [inkColor, setInkColor] = useState<string>(
    () => restored?.inkColor ?? (storeTheme === 'paper' ? '#E34F55' : '#F59E0B')
  );
  const [strokeWidth, setStrokeWidth] = useState<number>(() => restored?.strokeWidth ?? 4.5);
  const [highlighterWidth, setHighlighterWidth] = useState<number>(
    () => restored?.highlighterWidth ?? 20
  );
  const [eraserSize, setEraserSize] = useState<number>(() => restored?.eraserSize ?? 28);
  const eraserSizeRef = useRef<number>(eraserSize);
  eraserSizeRef.current = eraserSize;
  const lastEraserWorldRef = useRef<Point | null>(null);
  const eraserCursorRef = useRef<Point | null>(null);
  const [strokeAssist, setStrokeAssist] = useState<boolean>(
    () => restored?.strokeAssist ?? true
  );
  const strokeAssistRef = useRef<boolean>(strokeAssist);
  strokeAssistRef.current = strokeAssist;
  const recentStrokeHintsRef = useRef<RecentStrokeHint[]>([]);
  const [strokeAssistFeedback, setStrokeAssistFeedback] = useState<{
    label: string;
    kind: BeautifiedStrokeKind;
  } | null>(null);
  const strokeFeedbackTimerRef = useRef<number | null>(null);
  const triggerStrokeFeedback = useCallback((label: string, kind: BeautifiedStrokeKind) => {
    if (strokeFeedbackTimerRef.current !== null) {
      window.clearTimeout(strokeFeedbackTimerRef.current);
    }
    setStrokeAssistFeedback({ label, kind });
    strokeFeedbackTimerRef.current = window.setTimeout(() => {
      setStrokeAssistFeedback(null);
      strokeFeedbackTimerRef.current = null;
    }, 1900);
  }, []);
  const [annotations, setAnnotations] = useState<Annotation[]>(() => restored?.annotations ?? []);
  const annotationsRef = useRef<Annotation[]>(annotations);
  const [undoSnapshots, setUndoSnapshots] = useState<Annotation[][]>(
    () => restored?.undoSnapshots ?? []
  );
  const undoSnapshotsRef = useRef<Annotation[][]>(undoSnapshots);
  undoSnapshotsRef.current = undoSnapshots;
  const [redoSnapshots, setRedoSnapshots] = useState<Annotation[][]>(
    () => restored?.redoSnapshots ?? []
  );
  const redoSnapshotsRef = useRef<Annotation[][]>(redoSnapshots);
  redoSnapshotsRef.current = redoSnapshots;
  const [draftAnn, setDraftAnn] = useState<Annotation | null>(null);
  const draftAnnRef = useRef<Annotation | null>(null);

  // Inline text placement
  const [pendingTextPt, setPendingTextPt] = useState<Point | null>(null);
  const [pendingTextValue, setPendingTextValue] = useState<string>('');

  // Zoom & Pan (1 = fit inside viewport)
  const [zoom, setZoom] = useState<number>(() => restored?.zoom ?? 1);
  const [pan, setPan] = useState<Point>(() => restored?.pan ?? { x: 0, y: 0 });
  const zoomRef = useRef(zoom);
  const panRef = useRef(pan);

  // Refs for canvases & images
  const stageRef = useRef<HTMLDivElement>(null);
  const bgDisplayCanvasRef = useRef<HTMLCanvasElement>(null);
  const displayCanvasRef = useRef<HTMLCanvasElement>(null);
  const bgCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const currentBgSpecRef = useRef<BgRenderSpec | null>(null);
  const loadedImageRef = useRef<HTMLImageElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const zoomBadgeHeaderRef = useRef<HTMLSpanElement>(null);
  const zoomBadgeToolbarRef = useRef<HTMLSpanElement>(null);
  const centrarBtnZoomRef = useRef<HTMLSpanElement>(null);
  const marchingReadoutRef = useRef<HTMLSpanElement>(null);
  const widgetElemRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const redrawRafRef = useRef<number>(0);
  const dirtyBgRef = useRef<boolean>(false);
  const dirtyOverlayRef = useRef<boolean>(false);
  const isGestureActiveRef = useRef<boolean>(false);
  const overlayHasDrawnRef = useRef<boolean>(false);
  const committedOverlayCacheRef = useRef<{
    canvas: HTMLCanvasElement;
    annotations: Annotation[];
    targetW: number;
    targetH: number;
    dpr: number;
    scale: number;
    ox: number;
    oy: number;
    pxPerMm: number | null;
  } | null>(null);
  const annotationsBoundsRef = useRef<{
    minWx: number;
    maxWx: number;
    minWy: number;
    maxWy: number;
  }>({
    minWx: 0,
    maxWx: WORLD_W,
    minWy: 0,
    maxWy: WORLD_H,
  });
  const viewportCommitTimerRef = useRef<number | null>(null);

  // Active pointers for pinch-to-zoom & smooth touch handling
  const activePointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchStartRef = useRef<{
    dist: number;
    zoom: number;
    anchorWorldX: number;
    anchorWorldY: number;
  } | null>(null);
  const lastFocusWorldRef = useRef<Point | null>(restored?.lastFocusWorld ?? null);
  const lastTapRef = useRef<{ t: number; x: number; y: number } | null>(null);
  const panStartClientRef = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const [zoomFocusUi, setZoomFocusUi] = useState<{ x: number; y: number; key: number } | null>(null);
  const zoomFocusTimerRef = useRef<number | null>(null);
  const isDrawingRef = useRef(false);
  const wasPinchGestureRef = useRef(false);
  const erasePreSnapshotRef = useRef<Annotation[] | null>(null);
  const erasePassIdRef = useRef<number>(0);
  const eraseDidChangeRef = useRef<boolean>(false);
  const eraseTouchedIdsRef = useRef<Set<string>>(new Set());
  const panDragStartRef = useRef<{ clientX: number; clientY: number; panX: number; panY: number } | null>(null);
  const pinnedCaliperRef = useRef<Annotation | null>(null);
  const [caliperFineMode, setCaliperFineMode] = useState<boolean>(true);
  const caliperFineModeRef = useRef<boolean>(caliperFineMode);
  caliperFineModeRef.current = caliperFineMode;
  const caliperPreSnapshotRef = useRef<Annotation[] | null>(null);
  const draggingCaliperHandleRef = useRef<{
    id: string;
    mode: 'start' | 'end' | 'move';
    pointerId: number;
    startWorld: Point;
    origStart: Point;
    origEnd: Point;
    moved: boolean;
  } | null>(null);
  const activeDrawPointerIdRef = useRef<number | null>(null);
  const strokeStartMsRef = useRef<number | null>(null);
  const [imageReadyVersion, setImageReadyVersion] = useState(0);

  useEffect(() => {
    annotationsRef.current = annotations;
    let minWx = 0;
    let maxWx = WORLD_W;
    let minWy = 0;
    let maxWy = WORLD_H;
    for (let i = 0; i < annotations.length; i++) {
      const a = annotations[i];
      if (a.start) {
        if (a.start.x < minWx) minWx = a.start.x;
        if (a.start.x > maxWx) maxWx = a.start.x;
        if (a.start.y < minWy) minWy = a.start.y;
        if (a.start.y > maxWy) maxWy = a.start.y;
      }
      if (a.end) {
        if (a.end.x < minWx) minWx = a.end.x;
        if (a.end.x > maxWx) maxWx = a.end.x;
        if (a.end.y < minWy) minWy = a.end.y;
        if (a.end.y > maxWy) maxWy = a.end.y;
      }
      if (a.points) {
        for (let j = 0; j < a.points.length; j++) {
          const p = a.points[j];
          if (p.x < minWx) minWx = p.x;
          if (p.x > maxWx) maxWx = p.x;
          if (p.y < minWy) minWy = p.y;
          if (p.y > maxWy) maxWy = p.y;
        }
      }
    }
    annotationsBoundsRef.current = { minWx, maxWx, minWy, maxWy };
  }, [annotations]);

  // Floating Magnifier Loupe (optical temporary overlay, never saved to PNG)
  const [loupeZoom, setLoupeZoom] = useState<number>(2.5);
  const [loupePinned, setLoupePinned] = useState<boolean>(false);
  const [loupePos, setLoupePos] = useState<LoupeState | null>(null);
  const loupePosRef = useRef<LoupeState | null>(null);
  useEffect(() => {
    loupePosRef.current = loupePos;
  }, [loupePos]);

  // Marching Calipers (R-R / P-P walking divider overlay, persists while switching to pen/laser!)
  const [marching, setMarching] = useState<MarchingCaliperState>(
    () =>
      restored?.marching ?? {
        active: false,
        x1: 520,
        x2: 708,
        y: 360,
        mode: 'RR',
        locked: false,
        showGhostSteps: true,
      }
  );
  const marchingRef = useRef(marching);
  marchingRef.current = marching;
  const draggingMarchRef = useRef<
    | { part: 'leg1' | 'leg2'; pointerId: number; startWorldX: number; origX1: number; origX2: number }
    | { part: 'bridge'; pointerId: number; startWorldX: number; startWorldY: number; origX1: number; origX2: number; origY: number }
    | null
  >(null);

  // Interactive Side-by-Side Sliding Reference Panel (Criteria / Hexaxial / Atlas / Measurements)
  const [refPanelOpen, setRefPanelOpen] = useState<boolean>(() => restored?.refPanelOpen ?? false);
  const [refPanelTab, setRefPanelTab] = useState<ReferencePanelTab>(
    () => restored?.refPanelTab ?? 'criteria'
  );
  const [refPanelCategory, setRefPanelCategory] = useState<CriteriaCategory>(
    () => restored?.refPanelCategory ?? 'all'
  );
  const [refPanelPercent, setRefPanelPercent] = useState<number>(
    () => restored?.refPanelPercent ?? 38
  );
  const refPanelPercentRef = useRef<number>(refPanelPercent);
  refPanelPercentRef.current = refPanelPercent;
  const slideAutoOpenedRefPanelRef = useRef<boolean>(false);
  const [isPortraitSplit, setIsPortraitSplit] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? window.innerWidth < 768 || window.innerHeight > window.innerWidth
      : false
  );
  const [isDraggingSplit, setIsDraggingSplit] = useState<boolean>(false);
  const splitContainerRef = useRef<HTMLDivElement>(null);

  // Prepared Interactive Classes (Clases para pizarra)
  const [classesModalOpen, setClassesModalOpen] = useState<boolean>(false);
  const [activeClassDeck, setActiveClassDeck] = useState<WhiteboardClassDeck | null>(
    () => restored?.activeClassDeck ?? null
  );
  const [activeSlideIdx, setActiveSlideIdx] = useState<number>(() => restored?.activeSlideIdx ?? 0);
  const [classForceBlind, setClassForceBlind] = useState<boolean>(
    () => restored?.classForceBlind ?? false
  );
  const [showTeacherNotes, setShowTeacherNotes] = useState<boolean>(
    () => restored?.showTeacherNotes ?? false
  );

  // Live interactive widgets pinned directly onto the infinite white canvas (Hexaxial, Atlas, Measures, Criteria)
  interface PinnedBoardWidget {
    id: string;
    kind: BoardWidgetKind;
    title: string;
    criteriaId?: string;
    atlasId?: string;
    plateKey?: string;
    x: number; // world X
    y: number; // world Y
    w: number; // world width
    innerW: number; // logical CSS width for crisp internal layout
    maxInnerH: number; // max scrollable body height in logical CSS px
    z?: number;
    criteriaChecks?: Record<number, boolean>;
  }
  const [pinnedWidgets, setPinnedWidgets] = useState<PinnedBoardWidget[]>(
    () => restored?.pinnedWidgets ?? []
  );
  const pinnedWidgetsRef = useRef<PinnedBoardWidget[]>(pinnedWidgets);
  pinnedWidgetsRef.current = pinnedWidgets;
  const maxWidgetZRef = useRef<number>(
    Math.max(1, ...(restored?.pinnedWidgets ?? []).map((w) => w.z ?? 1))
  );
  const [widgetsLocked, setWidgetsLocked] = useState<boolean>(
    () => restored?.widgetsLocked ?? false
  );
  const [stageSize, setStageSize] = useState<{ w: number; h: number }>({ w: 800, h: 480 });
  const draggingWidgetRef = useRef<
    | { mode: 'move'; id: string; startClientX: number; startClientY: number; origX: number; origY: number; liveX: number; liveY: number }
    | { mode: 'resize'; id: string; startClientX: number; origW: number; liveW: number }
    | null
  >(null);
  const widgetPanDragRef = useRef<{
    pointerId: number;
    startClientX: number;
    startClientY: number;
    origPanX: number;
    origPanY: number;
    didDrag: boolean;
    dragThreshold?: number;
  } | null>(null);
  const suppressWidgetClickUntilRef = useRef<number>(0);
  const pageScrollGripRef = useRef<{
    pointerId: number;
    startClientY: number;
    origScrollY: number;
    didDrag: boolean;
  } | null>(null);
  const [isDraggingScrollGrip, setIsDraggingScrollGrip] = useState<boolean>(false);

  const handlePinWidgetToBoard = useCallback((req: BoardWidgetRequest) => {
    const isNarrow = typeof window !== 'undefined' && window.innerWidth < 900;
    const stage = stageRef.current;
    // Estimate post-close stage dimensions on narrow mobile so placement lands right in open white space
    const containerW = splitContainerRef.current?.clientWidth ?? stage?.clientWidth ?? 400;
    const cw = isNarrow ? containerW : (stage?.clientWidth ?? 800);
    const ch = stage?.clientHeight ?? 520;
    const isPortrait = ch > cw * 1.05;

    const innerW =
      (req.kind === 'heart3d'
        ? 520
        : req.kind === 'hd_plate'
          ? 480
          : req.kind === 'fundamental_atlas'
            ? 460
            : req.kind === 'rhythm_guide'
              ? 410
              : req.kind === 'criteria_card'
                ? 360
                : 440) + 36;
    const maxInnerH =
      req.kind === 'heart3d'
        ? 480
        : req.kind === 'hd_plate'
          ? 460
          : req.kind === 'fundamental_atlas'
            ? 420
            : req.kind === 'rhythm_guide'
              ? 430
              : req.kind === 'criteria_card'
                ? 320
                : 360;

    setPinnedWidgets((prev) => {
      const idx = prev.length;
      let worldW: number;
      let x: number;
      let y: number;

      if (zoomRef.current > 1.25 && stage) {
        const baseScale = Math.min(cw / WORLD_W, ch / WORLD_H);
        const curScale = Math.max(0.05, baseScale * zoomRef.current);
        const ox = (cw - WORLD_W * curScale) / 2 + panRef.current.x;
        const oy = (ch - WORLD_H * curScale) / 2 + panRef.current.y;
        const visCx = (cw / 2 - ox) / curScale;
        const visLowerY = (ch * 0.52 - oy) / curScale;
        worldW = Math.min(
          isPortrait ? Math.round(WORLD_W * 0.88) : 880,
          Math.max(460, Math.round((cw * 0.88) / curScale))
        );
        x = Math.round(visCx - worldW / 2) + (idx % 2) * 28;
        y = Math.round(visLowerY) + (idx % 3) * 32;
      } else if (bgKind === 'empty' && idx === 0) {
        worldW = isPortrait ? Math.round(WORLD_W * 0.88) : 880;
        x = Math.round((WORLD_W - worldW) / 2);
        y = 30;
      } else if (isPortrait) {
        worldW = Math.round(WORLD_W * 0.88);
        x = Math.round((WORLD_W - worldW) / 2) + (idx % 2 === 1 ? 32 : 0);
        // Place cleanly below the ECG plate in visible white space so full unclipped cards never cover the trace
        y = WORLD_H + 36 + idx * 96;
      } else {
        // Landscape: place beside the ECG plate (right side first, then left, then below)
        worldW =
          req.kind === 'criteria_card'
            ? 680
            : req.kind === 'rhythm_guide'
              ? 760
              : req.kind === 'heart3d'
                ? 920
                : req.kind === 'hd_plate'
                  ? 900
                  : req.kind === 'fundamental_atlas'
                    ? 880
                    : 820;
        if (idx % 3 === 0) {
          x = WORLD_W + 45;
          y = 30;
        } else if (idx % 3 === 1) {
          x = -worldW - 45;
          y = 30;
        } else {
          x = 120 + (idx * 60) % 600;
          y = WORLD_H + 45;
        }
      }

      const next: PinnedBoardWidget = {
        id: `pw_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        kind: req.kind,
        title: req.title,
        criteriaId: req.criteriaId,
        atlasId: req.atlasId,
        plateKey: req.plateKey,
        x,
        y,
        w: worldW,
        innerW,
        maxInnerH,
        z: ++maxWidgetZRef.current,
      };
      return [...prev, next];
    });

    if (isNarrow) {
      setRefPanelOpen(false);
      slideAutoOpenedRefPanelRef.current = false;
    }
    setTool('pan');
    showStatus(`"${req.title}" colocado. Arrastra el cuadro o usa la banda izquierda Mover para desplazarlo.`);
  }, [bgKind, showStatus]);

  const hasRhythmGuideWidget = useMemo(
    () => pinnedWidgets.some((w) => w.kind === 'rhythm_guide'),
    [pinnedWidgets]
  );

  const hasHeart3dWidget = useMemo(
    () => pinnedWidgets.some((w) => w.kind === 'heart3d'),
    [pinnedWidgets]
  );

  const handleToggleRhythmGuideWidget = useCallback(() => {
    const existing = pinnedWidgetsRef.current.find((w) => w.kind === 'rhythm_guide');
    if (existing) {
      setPinnedWidgets((prev) => {
        const next = prev.filter((w) => w.kind !== 'rhythm_guide');
        if (next.length === 0) setWidgetsLocked(false);
        return next;
      });
      return;
    }
    handlePinWidgetToBoard({
      kind: 'rhythm_guide',
      title: 'Laminilla · Lectura del Ritmo',
    });
  }, [handlePinWidgetToBoard]);

  const handleToggleHeart3dWidget = useCallback(() => {
    const existing = pinnedWidgetsRef.current.find((w) => w.kind === 'heart3d');
    if (existing) {
      setPinnedWidgets((prev) => {
        const next = prev.filter((w) => w.kind !== 'heart3d');
        if (next.length === 0) setWidgetsLocked(false);
        return next;
      });
      return;
    }
    handlePinWidgetToBoard({
      kind: 'heart3d',
      title: 'Corazón 3D · Territorios',
    });
  }, [handlePinWidgetToBoard]);

  // Automatically pin any atlas opened directly from Fundamentos Visuales
  useEffect(() => {
    if (!pendingWhiteboardAtlasId) return;
    const atlas = getVisualAtlasById(pendingWhiteboardAtlasId);
    handlePinWidgetToBoard({
      kind: 'fundamental_atlas',
      title: `Atlas ${atlas.number} · ${atlas.title}`,
      atlasId: atlas.id,
    });
    if (
      (atlas.embedWidget === 'heart3d' || atlas.id === 'atlas-09-derivaciones-territorios') &&
      !pinnedWidgetsRef.current.some((w) => w.kind === 'heart3d')
    ) {
      handlePinWidgetToBoard({
        kind: 'heart3d',
        title: 'Corazón 3D · Territorios',
      });
    }
    clearPendingWhiteboardAtlasId();
  }, [pendingWhiteboardAtlasId, handlePinWidgetToBoard, clearPendingWhiteboardAtlasId]);

  // Update CSS zIndex without reordering DOM nodes so active pointer captures never drop mid-gesture
  const bringWidgetToFront = useCallback((id: string) => {
    setPinnedWidgets((prev) => {
      const target = prev.find((w) => w.id === id);
      if (!target || (target.z ?? 0) >= maxWidgetZRef.current) return prev;
      const nextZ = ++maxWidgetZRef.current;
      return prev.map((w) => (w.id === id ? { ...w, z: nextZ } : w));
    });
  }, []);

  const removePinnedWidget = useCallback((id: string) => {
    setPinnedWidgets((prev) => {
      const next = prev.filter((w) => w.id !== id);
      if (next.length === 0) setWidgetsLocked(false);
      return next;
    });
  }, []);

  const nudgeWidgetSize = useCallback((id: string, factor: number) => {
    setPinnedWidgets((prev) =>
      prev.map((w) =>
        w.id === id
          ? { ...w, w: Math.max(420, Math.min(2200, Math.round(w.w * factor))) }
          : w
      )
    );
  }, []);

  // Current calibrated pxPerMm for ECG caliper tool
  const activePxPerMm = useMemo<number | null>(() => {
    if (bgKind === 'ecg_strip') return 9.4;
    if (bgKind === 'ecg_12lead') return 5.4;
    if (bgKind === 'blank_grid') return 10;
    return null;
  }, [bgKind]);

  // Back interceptor for modals / fullscreen
  useEffect(() => {
    if (pickerOpen || measuresOpen || fullscreen) {
      notifySubViewPushed();
    }
  }, [pickerOpen, measuresOpen, fullscreen]);

  const commitAnnotationsWithUndo = useCallback((next: Annotation[], prevSnapshot?: Annotation[]) => {
    const prev = prevSnapshot ?? annotationsRef.current;
    const nextUndo = [...undoSnapshotsRef.current, prev];
    if (nextUndo.length > MAX_UNDO_STEPS) {
      nextUndo.splice(0, nextUndo.length - MAX_UNDO_STEPS);
    }
    undoSnapshotsRef.current = nextUndo;
    redoSnapshotsRef.current = [];
    annotationsRef.current = next;
    setUndoSnapshots(nextUndo);
    setRedoSnapshots([]);
    setAnnotations(next);
  }, []);

  const handleUndo = useCallback(() => {
    const past = undoSnapshotsRef.current;
    if (past.length > 0) {
      const prevAnns = past[past.length - 1];
      const nextPast = past.slice(0, -1);
      const nextFuture = [...redoSnapshotsRef.current, annotationsRef.current];
      if (nextFuture.length > MAX_UNDO_STEPS) {
        nextFuture.splice(0, nextFuture.length - MAX_UNDO_STEPS);
      }
      undoSnapshotsRef.current = nextPast;
      redoSnapshotsRef.current = nextFuture;
      annotationsRef.current = prevAnns;
      setUndoSnapshots(nextPast);
      setRedoSnapshots(nextFuture);
      setAnnotations(prevAnns);
      return;
    }
    // Fallback if annotations were restored without snapshots
    const curr = annotationsRef.current;
    if (curr.length === 0) return;
    const prevAnns = curr.slice(0, -1);
    const nextFuture = [...redoSnapshotsRef.current, curr];
    redoSnapshotsRef.current = nextFuture;
    annotationsRef.current = prevAnns;
    setRedoSnapshots(nextFuture);
    setAnnotations(prevAnns);
  }, []);

  const handleRedo = useCallback(() => {
    const future = redoSnapshotsRef.current;
    if (future.length === 0) return;
    const nextAnns = future[future.length - 1];
    const nextFuture = future.slice(0, -1);
    const nextPast = [...undoSnapshotsRef.current, annotationsRef.current];
    if (nextPast.length > MAX_UNDO_STEPS) {
      nextPast.splice(0, nextPast.length - MAX_UNDO_STEPS);
    }
    undoSnapshotsRef.current = nextPast;
    redoSnapshotsRef.current = nextFuture;
    annotationsRef.current = nextAnns;
    setUndoSnapshots(nextPast);
    setRedoSnapshots(nextFuture);
    setAnnotations(nextAnns);
  }, []);

  const keyboardDepsRef = useRef({
    fullscreen,
    liveFocusMode,
    measuresOpen,
    pickerOpen,
    classesModalOpen,
    pendingTextPt,
    confirmClear,
    loupePinned,
    activeClassDeck,
    activeSlideIdx,
    goToSlide: (_idx: number) => {},
  });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTextFocused = Boolean(
        target &&
          (target.tagName === 'INPUT' ||
            target.tagName === 'TEXTAREA' ||
            target.tagName === 'SELECT' ||
            target.isContentEditable)
      );
      const st = keyboardDepsRef.current;

      if (e.key === 'Escape') {
        if (st.pendingTextPt) setPendingTextPt(null);
        else if (st.confirmClear) setConfirmClear(false);
        else if (st.pickerOpen) setPickerOpen(false);
        else if (st.measuresOpen) setMeasuresOpen(false);
        else if (st.loupePinned) setLoupePinned(false);
        else if (st.liveFocusMode) setLiveFocusMode(false);
        else if (st.fullscreen) setFullscreen(false);
        return;
      }

      if (isTextFocused || st.pendingTextPt) return;

      if ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === 'z' || e.key.toLowerCase() === 'y')) {
        e.preventDefault();
        if (e.key.toLowerCase() === 'y' || e.shiftKey) {
          handleRedo();
        } else {
          handleUndo();
        }
        return;
      }

      if (
        st.activeClassDeck &&
        !st.pickerOpen &&
        !st.measuresOpen &&
        !st.classesModalOpen &&
        (e.key === 'ArrowLeft' || e.key === 'ArrowRight')
      ) {
        const delta = e.key === 'ArrowRight' ? 1 : -1;
        const targetIdx = st.activeSlideIdx + delta;
        if (targetIdx >= 0 && targetIdx < st.activeClassDeck.slides.length) {
          e.preventDefault();
          st.goToSlide(targetIdx);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleRedo, handleUndo]);

  useBackInterceptor(() => {
    if (pendingTextPt) {
      setPendingTextPt(null);
      return true;
    }
    if (pickerOpen) {
      setPickerOpen(false);
      return true;
    }
    if (measuresOpen) {
      setMeasuresOpen(false);
      return true;
    }
    if (fullscreen) {
      setLiveFocusMode(false);
      setFullscreen(false);
      return true;
    }
    return false;
  });

  // Clear any pinned caliper anchor if user switches away from the ruler tool
  useEffect(() => {
    if (tool !== 'caliper' && pinnedCaliperRef.current) {
      pinnedCaliperRef.current = null;
      draftAnnRef.current = null;
      setDraftAnn(null);
    }
  }, [tool]);

  // Load raster image when switching to atlas or custom image (with module-level cache)
  useEffect(() => {
    const src = getRasterSrcForBgKind(bgKind, customImageUrl);

    if (!src) {
      loadedImageRef.current = null;
      return;
    }

    const cached = loadedRasterCache.get(src);
    if (cached && cached.naturalWidth > 0) {
      loadedImageRef.current = cached;
      setImageReadyVersion((v) => v + 1);
      if (bgKind === 'custom_image' && cached.naturalHeight > cached.naturalWidth) {
        requestAnimationFrame(() => {
          const stage = stageRef.current;
          if (
            stage &&
            stage.clientHeight > stage.clientWidth &&
            Math.abs(panRef.current.x) < 2 &&
            Math.abs(panRef.current.y) < 2 &&
            Math.abs(zoomRef.current - 1) < 0.04
          ) {
            const cw = Math.max(200, stage.clientWidth);
            const ch = Math.max(200, stage.clientHeight);
            const { dw, dh } = getRasterPlateLayout(cached);
            const baseScale = Math.min(cw / WORLD_W, ch / WORLD_H);
            const fitScale = Math.min(cw / Math.max(1, dw), ch / Math.max(1, dh)) * 0.96;
            const smartZoom = Math.max(1, Math.min(2.8, fitScale / Math.max(0.01, baseScale)));
            if (smartZoom > 1.04) {
              zoomRef.current = smartZoom;
              syncInteractiveDomFromRefs();
              scheduleRedraw();
              flushViewportCommit();
            }
          }
        });
      }
      return;
    }

    let cancelled = false;
    const img = new Image();
    const markReady = () => {
      if (!cancelled && img.naturalWidth > 0) {
        if (loadedRasterCache.size >= 10) {
          for (const key of loadedRasterCache.keys()) {
            if (key.startsWith('data:')) {
              loadedRasterCache.delete(key);
              break;
            }
          }
        }
        loadedRasterCache.set(src, img);
        loadedImageRef.current = img;
        setImageReadyVersion((v) => v + 1);
        if (bgKind === 'custom_image' && img.naturalHeight > img.naturalWidth) {
          requestAnimationFrame(() => {
            const stage = stageRef.current;
            if (
              !cancelled &&
              stage &&
              stage.clientHeight > stage.clientWidth &&
              Math.abs(panRef.current.x) < 2 &&
              Math.abs(panRef.current.y) < 2 &&
              Math.abs(zoomRef.current - 1) < 0.04
            ) {
              const cw = Math.max(200, stage.clientWidth);
              const ch = Math.max(200, stage.clientHeight);
              const { dw, dh } = getRasterPlateLayout(img);
              const baseScale = Math.min(cw / WORLD_W, ch / WORLD_H);
              const fitScale = Math.min(cw / Math.max(1, dw), ch / Math.max(1, dh)) * 0.96;
              const smartZoom = Math.max(1, Math.min(2.8, fitScale / Math.max(0.01, baseScale)));
              if (smartZoom > 1.04) {
                zoomRef.current = smartZoom;
                syncInteractiveDomFromRefs();
                scheduleRedraw();
                flushViewportCommit();
              }
            }
          });
        }
      }
    };
    img.onload = markReady;
    img.src = src;
    if (img.complete && img.naturalWidth > 0) {
      markReady();
    }
    return () => {
      cancelled = true;
    };
  }, [bgKind, customImageUrl]);

  // Snapshot refs synced on render so navigating away to another app screen preserves class, slide & zoom
  const snapshotLatestRef = useRef({
    activeClassDeck,
    activeSlideIdx,
    classForceBlind,
    showTeacherNotes,
    ecgSource,
    bgKind,
    boardTheme,
    selectedLead,
    customImageUrl,
    customImageName,
    blindMode,
    showQuestion,
    questionText,
    tool,
    inkColor,
    strokeWidth,
    highlighterWidth,
    eraserSize,
    strokeAssist,
    refPanelOpen,
    refPanelTab,
    refPanelCategory,
    refPanelPercent,
    widgetsLocked,
    storeParamsKey,
    liveSimActive,
    liveSimRunning,
  });
  snapshotLatestRef.current = {
    activeClassDeck,
    activeSlideIdx,
    classForceBlind,
    showTeacherNotes,
    ecgSource,
    bgKind,
    boardTheme,
    selectedLead,
    customImageUrl,
    customImageName,
    blindMode,
    showQuestion,
    questionText,
    tool,
    inkColor,
    strokeWidth,
    highlighterWidth,
    eraserSize,
    strokeAssist,
    refPanelOpen,
    refPanelTab,
    refPanelCategory,
    refPanelPercent,
    widgetsLocked,
    storeParamsKey,
    liveSimActive,
    liveSimRunning,
  };
  currentBgSpecRef.current = {
    bgKind,
    boardTheme,
    selectedLead,
    noisePreset,
    ecgSource,
    hideDiagnosis: blindMode && !revealed,
    customImageUrl,
    customImageName,
  };

  useEffect(() => {
    return () => {
      const cur = snapshotLatestRef.current;
      if (cur.activeClassDeck) {
        const currSlide = cur.activeClassDeck.slides[cur.activeSlideIdx];
        if (currSlide) {
          slideSessionMemory.set(`${cur.activeClassDeck.id}::${currSlide.id}`, {
            annotations: [...annotationsRef.current],
            undoSnapshots: [...undoSnapshotsRef.current],
            redoSnapshots: [...redoSnapshotsRef.current],
            zoom: zoomRef.current,
            pan: { ...panRef.current },
            lastFocusWorld: lastFocusWorldRef.current ? { ...lastFocusWorldRef.current } : null,
            revealed: revealedRef.current,
          });
        }
      }
      savedWhiteboardSession = {
        activeClassDeck: cur.activeClassDeck,
        activeSlideIdx: cur.activeSlideIdx,
        classForceBlind: cur.classForceBlind,
        showTeacherNotes: cur.showTeacherNotes,
        ecgSource: cur.ecgSource,
        bgKind: cur.bgKind,
        boardTheme: cur.boardTheme,
        selectedLead: cur.selectedLead,
        customImageUrl: cur.customImageUrl,
        customImageName: cur.customImageName,
        blindMode: cur.blindMode,
        revealed: revealedRef.current,
        showQuestion: cur.showQuestion,
        questionText: cur.questionText,
        annotations: [...annotationsRef.current],
        undoSnapshots: [...undoSnapshotsRef.current],
        redoSnapshots: [...redoSnapshotsRef.current],
        zoom: zoomRef.current,
        pan: { ...panRef.current },
        lastFocusWorld: lastFocusWorldRef.current ? { ...lastFocusWorldRef.current } : null,
        tool: cur.tool,
        inkColor: cur.inkColor,
        strokeWidth: cur.strokeWidth,
        highlighterWidth: cur.highlighterWidth,
        eraserSize: cur.eraserSize,
        strokeAssist: cur.strokeAssist,
        marching: { ...marchingRef.current },
        refPanelOpen: cur.refPanelOpen,
        refPanelTab: cur.refPanelTab,
        refPanelCategory: cur.refPanelCategory,
        refPanelPercent: cur.refPanelPercent,
        widgetsLocked: cur.widgetsLocked,
        pinnedWidgets: [...pinnedWidgetsRef.current],
        lastStoreParamsKey: cur.storeParamsKey,
        liveSimActive: cur.liveSimActive,
        liveSimRunning: cur.liveSimRunning,
        liveSimTimeSec: liveSimTimeRef.current,
      };
    };
  }, []);

  const evalLiveSample = useCallback(
    (
      tSec: number,
      lead: LeadName,
      mergedParams: EcgParameters,
      mode: 'single' | 'twelve',
      precomputedKey?: string
    ): number => {
      const t = Math.max(0, tSec);
      const pKey = precomputedKey ?? getEcgParamsKeyFast(mergedParams);

      const lookupChunk = (chunk: LiveEcgChunkCache | null): number | null => {
        if (!chunk || chunk.mode !== mode || chunk.paramsKey !== pKey) return null;
        if (mode === 'single' && chunk.lead !== lead) return null;
        const arr =
          mode === 'single'
            ? chunk.singleSamples
            : chunk.twelveBuffers && ALL_LEADS.includes(lead as StandardLeadName)
              ? chunk.twelveBuffers[lead as StandardLeadName]
              : undefined;
        if (!arr) return null;
        const exactIdx = (t - chunk.startSec) * chunk.hz;
        const i0 = Math.floor(exactIdx);
        if (i0 < 0 || i0 + 1 >= arr.length) return null;
        const frac = exactIdx - i0;
        return arr[i0] * (1 - frac) + arr[i0 + 1] * frac;
      };

      const vPrimary = lookupChunk(livePrimaryChunkRef.current);
      if (vPrimary !== null) return vPrimary;

      const vNext = lookupChunk(liveNextChunkRef.current);
      if (vNext !== null) {
        if (liveNextChunkRef.current && t >= liveNextChunkRef.current.startSec + 11.0) {
          livePrimaryChunkRef.current = liveNextChunkRef.current;
          liveNextChunkRef.current = null;
        }
        return vNext;
      }

      return sampleLeadAtTime(t, lead, mergedParams);
    },
    []
  );

  // Compute current view transform mapping WORLD -> display CSS pixels
  const getViewTransform = useCallback(() => {
    const stage = stageRef.current;
    if (!stage) return { cw: 800, ch: 480, scale: 0.5, ox: 0, oy: 0 };
    const cw = Math.max(200, stage.clientWidth);
    const ch = Math.max(200, stage.clientHeight);
    const baseScale = Math.min(cw / WORLD_W, ch / WORLD_H);
    const scale = baseScale * zoomRef.current;
    const ox = (cw - WORLD_W * scale) / 2 + panRef.current.x;
    const oy = (ch - WORLD_H * scale) / 2 + panRef.current.y;
    return { cw, ch, scale, ox, oy };
  }, []);

  const clientToWorld = useCallback(
    (clientX: number, clientY: number): Point => {
      const canvas = displayCanvasRef.current;
      if (!canvas) return { x: 0, y: 0 };
      const rect = canvas.getBoundingClientRect();
      const sx = clientX - rect.left;
      const sy = clientY - rect.top;
      const { scale, ox, oy } = getViewTransform();
      return {
        x: (sx - ox) / scale,
        y: (sy - oy) / scale,
      };
    },
    [getViewTransform]
  );

  const renderBgDisplayCanvas = useCallback(() => {
    const bgDisplay = bgDisplayCanvasRef.current;
    const stage = stageRef.current;
    const bg = bgCanvasRef.current;
    if (!bgDisplay || !stage || !bg) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cw = Math.max(200, stage.clientWidth);
    const ch = Math.max(200, stage.clientHeight);
    const targetW = Math.floor(cw * dpr);
    const targetH = Math.floor(ch * dpr);

    if (bgDisplay.width !== targetW || bgDisplay.height !== targetH) {
      bgDisplay.width = targetW;
      bgDisplay.height = targetH;
    }
    const bgCtx = bgDisplay.getContext('2d');
    if (!bgCtx) return;

    const isGesture = isGestureActiveRef.current;
    bgCtx.save();
    bgCtx.scale(dpr, dpr);
    bgCtx.imageSmoothingEnabled = true;
    bgCtx.imageSmoothingQuality = isGesture ? 'low' : 'medium';
    bgCtx.fillStyle = '#FFFFFF';
    bgCtx.fillRect(0, 0, cw, ch);

    const { scale: bScale, ox: bOx, oy: bOy } = getViewTransform();
    bgCtx.translate(bOx, bOy);
    bgCtx.scale(bScale, bScale);

    const spec = currentBgSpecRef.current;
    const isEmptyStage = spec?.bgKind === 'empty';
    const viewMinX = -bOx / bScale;
    const viewMinY = -bOy / bScale;
    const viewMaxX = (cw - bOx) / bScale;
    const viewMaxY = (ch - bOy) / bScale;

    if (!isEmptyStage && !isGesture && bScale > 0.18) {
      const pattern = bgCtx.createPattern(getDotPatternTile(), 'repeat');
      if (pattern) {
        bgCtx.fillStyle = pattern;
        bgCtx.fillRect(viewMinX, viewMinY, viewMaxX - viewMinX, viewMaxY - viewMinY);
      }
    }

    if (!isEmptyStage) {
      // Subtle fast paper elevation without per-frame Gaussian shadowBlur over 3200x1920 buffer
      bgCtx.fillStyle = 'rgba(15, 23, 42, 0.06)';
      bgCtx.fillRect(-3, 2, WORLD_W + 6, WORLD_H + 8);
      bgCtx.fillStyle = 'rgba(15, 23, 42, 0.10)';
      bgCtx.fillRect(0, 4, WORLD_W, WORLD_H);

      // Crop offscreen HD bitmap blit to visible world rect for fast mobile pinch/zoom,
      // and sample native raster image pixels at rest so uploaded images never lose resolution.
      const vx0 = Math.max(0, viewMinX);
      const vy0 = Math.max(0, viewMinY);
      const vx1 = Math.min(WORLD_W, viewMaxX);
      const vy1 = Math.min(WORLD_H, viewMaxY);
      if (vx1 > vx0 && vy1 > vy0) {
        const nativeRasterImg =
          !isGesture &&
          spec &&
          isRasterPlateKind(spec.bgKind) &&
          loadedImageRef.current &&
          loadedImageRef.current.naturalWidth > 0
            ? loadedImageRef.current
            : null;
        if (nativeRasterImg && spec) {
          bgCtx.imageSmoothingQuality = 'high';
          bgCtx.fillStyle = '#080E1A';
          bgCtx.fillRect(vx0, vy0, vx1 - vx0, vy1 - vy0);
          const { dx, dy, dw, dh } = getRasterPlateLayout(nativeRasterImg);
          const ix0 = Math.max(vx0, dx);
          const iy0 = Math.max(vy0, dy);
          const ix1 = Math.min(vx1, dx + dw);
          const iy1 = Math.min(vy1, dy + dh);
          if (ix1 > ix0 && iy1 > iy0 && dw > 0 && dh > 0) {
            const srcX = ((ix0 - dx) / dw) * nativeRasterImg.naturalWidth;
            const srcY = ((iy0 - dy) / dh) * nativeRasterImg.naturalHeight;
            const srcW = ((ix1 - ix0) / dw) * nativeRasterImg.naturalWidth;
            const srcH = ((iy1 - iy0) / dh) * nativeRasterImg.naturalHeight;
            bgCtx.drawImage(
              nativeRasterImg,
              srcX,
              srcY,
              srcW,
              srcH,
              ix0,
              iy0,
              ix1 - ix0,
              iy1 - iy0
            );
          }
          if (vx0 < 950 && vy0 < 60) {
            bgCtx.font = '600 16px "IBM Plex Mono", monospace';
            bgCtx.fillStyle = 'rgba(207, 224, 217, 0.78)';
            bgCtx.fillText(getRasterPlateCaption(spec), 24, 34);
          }
        } else {
          const sx = bg.width / WORLD_W;
          const sy = bg.height / WORLD_H;
          bgCtx.drawImage(
            bg,
            vx0 * sx,
            vy0 * sy,
            (vx1 - vx0) * sx,
            (vy1 - vy0) * sy,
            vx0,
            vy0,
            vx1 - vx0,
            vy1 - vy0
          );
        }
      }

      if (
        liveSimActiveRef.current &&
        spec &&
        (spec.bgKind === 'ecg_strip' || spec.bgKind === 'ecg_12lead')
      ) {
        drawLiveEcgTracesToCtx(
          bgCtx,
          spec,
          liveSimTimeRef.current,
          liveSimRunningRef.current,
          evalLiveSample
        );
      }

      if (spec) {
        renderBoardTracingOverlay(
          bgCtx,
          spec,
          bScale,
          {
            minX: viewMinX,
            minY: viewMinY,
            maxX: viewMaxX,
            maxY: viewMaxY,
          },
          false,
          isGesture
        );
      }

      bgCtx.strokeStyle = '#94A3B8';
      bgCtx.lineWidth = Math.max(1.2, 1.5 / bScale);
      bgCtx.strokeRect(0, 0, WORLD_W, WORLD_H);
    }
    bgCtx.restore();
  }, [evalLiveSample, getViewTransform]);

  // Foreground interactive ink, laser, calipers & loupe overlay canvas (decoupled from background redraws)
  const redrawOverlayDisplay = useCallback(() => {
    const canvas = displayCanvasRef.current;
    const stage = stageRef.current;
    const bg = bgCanvasRef.current;
    if (!canvas || !stage || !bg) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cw = Math.max(200, stage.clientWidth);
    const ch = Math.max(200, stage.clientHeight);
    const targetW = Math.floor(cw * dpr);
    const targetH = Math.floor(ch * dpr);

    let resized = false;
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
      resized = true;
      overlayHasDrawnRef.current = false;
    }

    const activeAnns = annotationsRef.current;
    const curDraft = draftAnnRef.current ?? pinnedCaliperRef.current;
    const trail = laserTrailRef.current;
    const mc = marchingRef.current;
    const lp = loupePosRef.current;
    const hasLoupe = Boolean(lp && (tool === 'loupe' || loupePinned));
    const hasEraserRing = Boolean(tool === 'eraser' && eraserCursorRef.current);

    const hasAnything =
      activeAnns.length > 0 ||
      Boolean(curDraft) ||
      trail.length > 0 ||
      mc.active ||
      hasLoupe ||
      hasEraserRing;

    if (!hasAnything) {
      committedOverlayCacheRef.current = null;
      if (overlayHasDrawnRef.current && !resized) {
        const clearCtx = canvas.getContext('2d');
        clearCtx?.clearRect(0, 0, canvas.width, canvas.height);
      }
      overlayHasDrawnRef.current = false;
      return;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    overlayHasDrawnRef.current = true;

    const { scale, ox, oy } = getViewTransform();
    const isGesture = isGestureActiveRef.current;
    const viewMinX = -ox / scale;
    const viewMinY = -oy / scale;
    const viewMaxX = (cw - ox) / scale;
    const viewMaxY = (ch - oy) / scale;

    // Cache committed annotations bitmap whenever stationary (covers drawing, eraser, laser, loupe, marching)
    const canUseCommittedCache =
      activeAnns.length > 0 && !isGesture && !draggingCaliperHandleRef.current;
    if (canUseCommittedCache) {
      let cache = committedOverlayCacheRef.current;
      const cacheValid =
        cache &&
        cache.annotations === activeAnns &&
        cache.targetW === targetW &&
        cache.targetH === targetH &&
        cache.dpr === dpr &&
        cache.scale === scale &&
        cache.ox === ox &&
        cache.oy === oy &&
        cache.pxPerMm === activePxPerMm;
      if (!cacheValid) {
        const cCanvas = cache?.canvas ?? document.createElement('canvas');
        if (cCanvas.width !== targetW || cCanvas.height !== targetH) {
          cCanvas.width = targetW;
          cCanvas.height = targetH;
        }
        const cCtx = cCanvas.getContext('2d');
        if (cCtx) {
          cCtx.clearRect(0, 0, targetW, targetH);
          cCtx.save();
          cCtx.scale(dpr, dpr);
          cCtx.translate(ox, oy);
          cCtx.scale(scale, scale);
          for (let i = 0; i < activeAnns.length; i++) {
            const ann = activeAnns[i];
            const b = getAnnotationBounds(ann);
            if (b && (b.maxX < viewMinX || b.minX > viewMaxX || b.maxY < viewMinY || b.minY > viewMaxY)) {
              continue;
            }
            renderAnnotationToCtx(cCtx, ann, activePxPerMm, scale, false, false);
          }
          cCtx.restore();
        }
        cache = {
          canvas: cCanvas,
          annotations: activeAnns,
          targetW,
          targetH,
          dpr,
          scale,
          ox,
          oy,
          pxPerMm: activePxPerMm,
        };
        committedOverlayCacheRef.current = cache;
      }
      if (cache) {
        ctx.drawImage(cache.canvas, 0, 0);
      }
    } else if (isGesture || draggingCaliperHandleRef.current) {
      committedOverlayCacheRef.current = null;
    }

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = isGesture ? 'low' : 'medium';

    ctx.translate(ox, oy);
    ctx.scale(scale, scale);

    // Draw saved annotations (or just active draft if committed layer was blitted from cache)
    if (!canUseCommittedCache) {
      for (let i = 0; i < activeAnns.length; i++) {
        const ann = activeAnns[i];
        const b = getAnnotationBounds(ann);
        if (b && (b.maxX < viewMinX || b.minX > viewMaxX || b.maxY < viewMinY || b.minY > viewMaxY)) {
          continue;
        }
        renderAnnotationToCtx(ctx, ann, activePxPerMm, scale, isGesture, false);
      }
    }
    if (curDraft) {
      renderAnnotationToCtx(ctx, curDraft, activePxPerMm, scale, isGesture, true);
    }

    // Draw temporary fading laser pointer trail (never saved to annotations or PNG)
    const now = performance.now();
    const LASER_TTL_MS = 1100;
    while (trail.length > 0 && now - trail[0].t > LASER_TTL_MS) {
      trail.shift();
    }
    if (trail.length > 0) {
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (let i = 0; i < trail.length; i++) {
        const curr = trail[i];
        const prev = i > 0 ? trail[i - 1] : null;
        const next = i + 1 < trail.length ? trail[i + 1] : null;
        const samePrev = Boolean(prev && prev.strokeId === curr.strokeId);
        const sameNext = Boolean(next && next.strokeId === curr.strokeId);
        const age = (now - curr.t) / LASER_TTL_MS;
        const alpha = Math.max(0, 1 - age);
        if (alpha <= 0.01) continue;

        if (samePrev && prev) {
          // Soft outer laser glow (only connect points belonging to the same stroke)
          ctx.strokeStyle = `rgba(239, 68, 68, ${(alpha * 0.35).toFixed(3)})`;
          ctx.lineWidth = Math.max(4, 16 * alpha);
          ctx.beginPath();
          ctx.moveTo(prev.x, prev.y);
          ctx.lineTo(curr.x, curr.y);
          ctx.stroke();

          // Crisp core beam
          ctx.strokeStyle = `rgba(255, 92, 92, ${(alpha * 0.95).toFixed(3)})`;
          ctx.lineWidth = Math.max(2, 6 * alpha);
          ctx.beginPath();
          ctx.moveTo(prev.x, prev.y);
          ctx.lineTo(curr.x, curr.y);
          ctx.stroke();
        } else if (!sameNext && i < trail.length - 1) {
          // Isolated single-tap point from a previous press: render fading dot without bridging lines
          ctx.beginPath();
          ctx.arc(curr.x, curr.y, Math.max(4, 11 * alpha), 0, Math.PI * 2);
          ctx.fillStyle = `rgba(239, 68, 68, ${(alpha * 0.32).toFixed(3)})`;
          ctx.fill();
          ctx.beginPath();
          ctx.arc(curr.x, curr.y, Math.max(2, 4.5 * alpha), 0, Math.PI * 2);
          ctx.fillStyle = `rgba(255, 110, 110, ${(alpha * 0.92).toFixed(3)})`;
          ctx.fill();
        }
      }
      const head = trail[trail.length - 1];
      const headAlpha = Math.max(0, 1 - (now - head.t) / LASER_TTL_MS);
      if (headAlpha > 0.05) {
        ctx.beginPath();
        ctx.arc(head.x, head.y, 13, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(239, 68, 68, ${(headAlpha * 0.32).toFixed(3)})`;
        ctx.fill();
        ctx.beginPath();
        ctx.arc(head.x, head.y, 6, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 255, 255, ${headAlpha.toFixed(3)})`;
        ctx.fill();
        ctx.strokeStyle = `rgba(239, 68, 68, ${headAlpha.toFixed(3)})`;
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }
      ctx.restore();
    }

    // Draw interactive Marching Calipers (R-R / P-P walking divider, optical overlay)
    if (mc.active) {
      const leftX = Math.min(mc.x1, mc.x2);
      const rightX = Math.max(mc.x1, mc.x2);
      const span = Math.max(8, rightX - leftX);
      const accent = mc.mode === 'RR' ? '#0EA5E9' : '#F59E0B';
      const accentDark = mc.mode === 'RR' ? '#0369A1' : '#B45309';
      const effScale = Math.max(0.14, scale);
      const invS = 1 / effScale;
      const zoomCompact = effScale > 0.65 ? Math.max(0.8, 1 - Math.log2(effScale / 0.65) * 0.065) : 1;
      const uiS = invS * zoomCompact;
      const legTop = Math.max(24, mc.y - 96 * uiS);
      const legBottom = mc.y + 110 * uiS;

      ctx.save();
      // Dashed marching ghost steps extending left and right across visible world
      if (mc.showGhostSteps && span >= 12) {
        const minK = Math.max(-18, Math.floor((viewMinX - leftX) / span) - 1);
        const maxK = Math.min(18, Math.ceil((viewMaxX - rightX) / span) + 1);
        ctx.strokeStyle = mc.mode === 'RR' ? 'rgba(14, 165, 233, 0.52)' : 'rgba(245, 158, 11, 0.58)';
        ctx.lineWidth = Math.max(0.85, 1.35 * uiS);
        ctx.setLineDash([6 * uiS, 5 * uiS]);
        ctx.font = `600 ${(9.8 * uiS).toFixed(2)}px ui-monospace, SFMono-Regular, monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';

        for (let k = minK; k <= maxK; k++) {
          if (k === 0 || k === 1) continue;
          const gx = leftX + k * span;
          if (gx < viewMinX - 40 || gx > viewMaxX + 40) continue;
          ctx.beginPath();
          ctx.moveTo(gx, Math.max(0, viewMinY));
          ctx.lineTo(gx, Math.min(WORLD_H, viewMaxY));
          ctx.stroke();

          // Step index badge (+1, +2, -1...) near crossbar height
          const label = k > 1 ? `+${k - 1}` : `${k}`;
          ctx.fillStyle = accentDark;
          ctx.fillText(label, gx, mc.y - 7 * uiS);
        }
        ctx.setLineDash([]);
      }

      // Soft vertical hairline projection for Leg 1 & Leg 2 across ECG plate
      ctx.strokeStyle = mc.mode === 'RR' ? 'rgba(14, 165, 233, 0.35)' : 'rgba(245, 158, 11, 0.38)';
      ctx.lineWidth = Math.max(0.75, 1.1 * uiS);
      ctx.beginPath();
      ctx.moveTo(mc.x1, 0);
      ctx.lineTo(mc.x1, WORLD_H);
      ctx.moveTo(mc.x2, 0);
      ctx.lineTo(mc.x2, WORLD_H);
      ctx.stroke();

      // Subtle translucent band between the two main legs
      ctx.fillStyle = mc.mode === 'RR' ? 'rgba(14, 165, 233, 0.08)' : 'rgba(245, 158, 11, 0.09)';
      ctx.fillRect(leftX, mc.y, span, legBottom - mc.y);

      // Solid main caliper needle legs
      ctx.strokeStyle = accent;
      ctx.lineWidth = Math.max(1.2, 2.3 * uiS);
      ctx.beginPath();
      ctx.moveTo(mc.x1, legTop + 26 * uiS);
      ctx.lineTo(mc.x1, legBottom);
      ctx.moveTo(mc.x2, legTop + 26 * uiS);
      ctx.lineTo(mc.x2, legBottom);
      ctx.stroke();

      // Sharp inverted triangle tips at bottom of legs
      const tipH = 10 * uiS;
      const tipW = 4.2 * uiS;
      ctx.fillStyle = accent;
      for (const lx of [mc.x1, mc.x2]) {
        ctx.beginPath();
        ctx.moveTo(lx, legBottom + tipH);
        ctx.lineTo(lx - tipW, legBottom - 1 * uiS);
        ctx.lineTo(lx + tipW, legBottom - 1 * uiS);
        ctx.closePath();
        ctx.fill();
      }

      // Bridge crossbar (draggable handle to slide entire caliper)
      ctx.fillStyle = accentDark;
      const barH = 8.5 * uiS;
      ctx.fillRect(leftX, mc.y - barH / 2, span, barH);
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = Math.max(0.75, 1.0 * uiS);
      ctx.strokeRect(leftX, mc.y - barH / 2, span, barH);

      // Center grip notch on bridge
      const midX = (leftX + rightX) / 2;
      ctx.fillStyle = '#FFFFFF';
      for (const offset of [-5, 0, 5]) {
        if (span > 36 * uiS) {
          ctx.fillRect(midX + offset * uiS - 0.8 * uiS, mc.y - 2.4 * uiS, 1.6 * uiS, 4.8 * uiS);
        }
      }

      // Circular endpoint handles on Leg A and Leg B
      const handleR = 9.2 * uiS;
      for (const [lx, tag] of [
        [mc.x1, 'A'],
        [mc.x2, 'B'],
      ] as const) {
        ctx.beginPath();
        ctx.arc(lx, mc.y, handleR, 0, Math.PI * 2);
        ctx.fillStyle = '#0B1220';
        ctx.fill();
        ctx.strokeStyle = accent;
        ctx.lineWidth = Math.max(1.2, 2.0 * uiS);
        ctx.stroke();
        ctx.fillStyle = '#FFFFFF';
        ctx.font = `700 ${(8.8 * uiS).toFixed(2)}px ui-monospace, SFMono-Regular, monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(tag, lx, mc.y + 0.5 * uiS);
      }

      // Floating measurement badge directly above crossbar
      const badgeLabel = (() => {
        if (!activePxPerMm || activePxPerMm <= 0) {
          return `${mc.mode} · ${Math.round(span)} px`;
        }
        const mm = span / activePxPerMm;
        const ms = Math.round(mm * 40);
        const bpm = ms >= 160 && ms <= 2500 ? ` · ${Math.round(60000 / ms)} lpm` : '';
        return `${mc.mode} ${ms} ms (${mm.toFixed(1)} mm)${bpm}`;
      })();

      const fontSize = 10.8 * uiS;
      ctx.font = `700 ${fontSize.toFixed(2)}px ui-monospace, SFMono-Regular, monospace`;
      const textW = ctx.measureText(badgeLabel).width;
      const padX = 8 * uiS;
      const boxW = textW + padX * 2;
      const boxH = 19 * uiS;
      const boxX = midX - boxW / 2;
      const boxY = mc.y - 31 * uiS;

      ctx.fillStyle = 'rgba(16, 26, 24, 0.94)';
      ctx.fillRect(boxX, boxY, boxW, boxH);
      ctx.strokeStyle = accent;
      ctx.lineWidth = Math.max(0.9, 1.25 * uiS);
      ctx.strokeRect(boxX, boxY, boxW, boxH);
      ctx.fillStyle = '#F8FAFC';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(badgeLabel, midX, boxY + boxH / 2 + 0.5 * uiS);

      ctx.restore();
    }

    if (tool === 'eraser' && eraserCursorRef.current) {
      const ep = eraserCursorRef.current;
      const eRadius = eraserSizeRef.current / Math.max(1, zoomRef.current * 0.6);
      ctx.save();
      ctx.beginPath();
      ctx.arc(ep.x, ep.y, eRadius, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
      ctx.fill();
      ctx.lineWidth = Math.max(1.2, 2 / Math.max(0.08, scale));
      ctx.strokeStyle = 'rgba(12, 22, 20, 0.72)';
      ctx.stroke();
      ctx.lineWidth = Math.max(0.8, 1.3 / Math.max(0.08, scale));
      ctx.strokeStyle = '#E34F55';
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();

    // Draw Floating Magnifier Loupe in screen-space using native HD bgCanvas + crisp vector annotations
    if (lp && (tool === 'loupe' || loupePinned)) {
      const radius = cw < 520 ? 64 : 86;
      const { lensX, lensY } = computeLoupeLensPosition(
        lp.screenX,
        lp.screenY,
        lp.isTouch,
        cw,
        ch,
        radius
      );
      const magScale = scale * loupeZoom;

      ctx.save();
      ctx.scale(dpr, dpr);

      // On touch offset, draw target reticle + rim-aligned leader line at exact sampled point
      const linkDx = lensX - lp.screenX;
      const linkDy = lensY - lp.screenY;
      const linkDist = Math.hypot(linkDx, linkDy);
      if (lp.isTouch && linkDist > radius + 12) {
        const ux = linkDx / linkDist;
        const uy = linkDy / linkDist;
        ctx.strokeStyle = 'rgba(32, 214, 154, 0.88)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(lp.screenX + ux * 8, lp.screenY + uy * 8);
        ctx.lineTo(lensX - ux * radius, lensY - uy * radius);
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(lp.screenX, lp.screenY, 7, 0, Math.PI * 2);
        ctx.strokeStyle = '#38BDF8';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(lp.screenX, lp.screenY, 2.2, 0, Math.PI * 2);
        ctx.fillStyle = '#20D69A';
        ctx.fill();
      }

      // Fast crisp elevation ring behind circular lens (avoid heavy per-frame shadowBlur)
      ctx.beginPath();
      ctx.arc(lensX, lensY + 4, radius + 3, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(8, 14, 12, 0.28)';
      ctx.fill();

      // Clip interior of lens and render HD zoomed view
      ctx.save();
      ctx.beginPath();
      ctx.arc(lensX, lensY, radius - 1, 0, Math.PI * 2);
      ctx.clip();

      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(lensX - radius, lensY - radius, radius * 2, radius * 2);

      ctx.translate(lensX, lensY);
      ctx.scale(magScale, magScale);
      ctx.translate(-lp.worldX, -lp.worldY);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      const loupeSpec = currentBgSpecRef.current;
      const loupeRaster =
        loupeSpec &&
        isRasterPlateKind(loupeSpec.bgKind) &&
        loadedImageRef.current &&
        loadedImageRef.current.naturalWidth > 0
          ? loadedImageRef.current
          : null;
      if (loupeRaster && loupeSpec) {
        const halfWorld = radius / magScale;
        const lx0 = Math.max(0, lp.worldX - halfWorld);
        const ly0 = Math.max(0, lp.worldY - halfWorld);
        const lx1 = Math.min(WORLD_W, lp.worldX + halfWorld);
        const ly1 = Math.min(WORLD_H, lp.worldY + halfWorld);
        if (lx1 > lx0 && ly1 > ly0) {
          ctx.fillStyle = '#080E1A';
          ctx.fillRect(lx0, ly0, lx1 - lx0, ly1 - ly0);
          const { dx, dy, dw, dh } = getRasterPlateLayout(loupeRaster);
          const ix0 = Math.max(lx0, dx);
          const iy0 = Math.max(ly0, dy);
          const ix1 = Math.min(lx1, dx + dw);
          const iy1 = Math.min(ly1, dy + dh);
          if (ix1 > ix0 && iy1 > iy0 && dw > 0 && dh > 0) {
            const srcX = ((ix0 - dx) / dw) * loupeRaster.naturalWidth;
            const srcY = ((iy0 - dy) / dh) * loupeRaster.naturalHeight;
            const srcW = ((ix1 - ix0) / dw) * loupeRaster.naturalWidth;
            const srcH = ((iy1 - iy0) / dh) * loupeRaster.naturalHeight;
            ctx.drawImage(
              loupeRaster,
              srcX,
              srcY,
              srcW,
              srcH,
              ix0,
              iy0,
              ix1 - ix0,
              iy1 - iy0
            );
          }
          if (lx0 < 950 && ly0 < 60) {
            ctx.font = '600 16px "IBM Plex Mono", monospace';
            ctx.fillStyle = 'rgba(207, 224, 217, 0.78)';
            ctx.fillText(getRasterPlateCaption(loupeSpec), 24, 34);
          }
        }
      } else {
        ctx.drawImage(bg, 0, 0, WORLD_W, WORLD_H);
      }
      if (
        liveSimActiveRef.current &&
        currentBgSpecRef.current &&
        (currentBgSpecRef.current.bgKind === 'ecg_strip' ||
          currentBgSpecRef.current.bgKind === 'ecg_12lead')
      ) {
        drawLiveEcgTracesToCtx(
          ctx,
          currentBgSpecRef.current,
          liveSimTimeRef.current,
          liveSimRunningRef.current,
          evalLiveSample
        );
      }
      if (currentBgSpecRef.current) {
        renderBoardTracingOverlay(ctx, currentBgSpecRef.current, magScale);
      }

      const activeAnnsLoupe = annotationsRef.current;
      for (let i = 0; i < activeAnnsLoupe.length; i++) {
        renderAnnotationToCtx(ctx, activeAnnsLoupe[i], activePxPerMm, magScale);
      }
      if (curDraft) {
        renderAnnotationToCtx(ctx, curDraft, activePxPerMm, magScale);
      }
      ctx.restore();

      // Delicate optical crosshair at center of lens
      ctx.strokeStyle = 'rgba(32, 214, 154, 0.55)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(lensX - 14, lensY);
      ctx.lineTo(lensX - 3, lensY);
      ctx.moveTo(lensX + 3, lensY);
      ctx.lineTo(lensX + 14, lensY);
      ctx.moveTo(lensX, lensY - 14);
      ctx.lineTo(lensX, lensY - 3);
      ctx.moveTo(lensX, lensY + 3);
      ctx.lineTo(lensX, lensY + 14);
      ctx.stroke();

      // Clinical double bezel ring
      ctx.beginPath();
      ctx.arc(lensX, lensY, radius, 0, Math.PI * 2);
      ctx.strokeStyle = '#0B1220';
      ctx.lineWidth = 5;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(lensX, lensY, radius, 0, Math.PI * 2);
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Magnification readout tag at bottom rim of lens
      const magLabel = `${loupeZoom}×${loupePinned ? ' FIJA' : ''}`;
      ctx.font = '700 10px ui-monospace, SFMono-Regular, monospace';
      const mw = ctx.measureText(magLabel).width + 12;
      ctx.fillStyle = '#0B1220';
      ctx.fillRect(lensX - mw / 2, lensY + radius - 11, mw, 16);
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 1;
      ctx.strokeRect(lensX - mw / 2, lensY + radius - 11, mw, 16);
      ctx.fillStyle = '#38BDF8';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(magLabel, lensX, lensY + radius - 3);

      ctx.restore();
    }
  }, [activePxPerMm, evalLiveSample, getViewTransform, loupePinned, loupeZoom, tool]);

  const redrawDisplay = useCallback(() => {
    renderBgDisplayCanvas();
    redrawOverlayDisplay();
  }, [renderBgDisplayCanvas, redrawOverlayDisplay]);

  const laserTrailRef = useRef<Array<{ x: number; y: number; t: number; strokeId: number }>>([]);
  const laserStrokeIdRef = useRef(0);
  const laserPointerIdRef = useRef<number | null>(null);
  const laserRafRef = useRef<number>(0);
  const pendingLaserRef = useRef<{
    pointerId: number;
    strokeId: number;
    wp: { x: number; y: number };
    clientX: number;
    clientY: number;
    startedAt: number;
  } | null>(null);
  const pendingLaserTimerRef = useRef<number | null>(null);
  const activeLaserStartedAtRef = useRef(0);
  const suppressLaserUntilRef = useRef(0);
  const redrawRef = useRef(redrawDisplay);
  redrawRef.current = redrawDisplay;
  const renderBgOnlyRef = useRef(renderBgDisplayCanvas);
  renderBgOnlyRef.current = renderBgDisplayCanvas;
  const redrawOverlayRef = useRef(redrawOverlayDisplay);
  redrawOverlayRef.current = redrawOverlayDisplay;

  const flushScheduledRedraw = useCallback(() => {
    if (redrawRafRef.current) return;
    redrawRafRef.current = requestAnimationFrame(() => {
      redrawRafRef.current = 0;
      const needBg = dirtyBgRef.current;
      const needOv = dirtyOverlayRef.current;
      dirtyBgRef.current = false;
      dirtyOverlayRef.current = false;
      if (needBg) renderBgOnlyRef.current();
      if (needOv) redrawOverlayRef.current();
    });
  }, []);

  const scheduleRedraw = useCallback(() => {
    dirtyBgRef.current = true;
    dirtyOverlayRef.current = true;
    flushScheduledRedraw();
  }, [flushScheduledRedraw]);

  const scheduleOverlayRedraw = useCallback(() => {
    dirtyOverlayRef.current = true;
    flushScheduledRedraw();
  }, [flushScheduledRedraw]);

  const syncInteractiveDomFromRefs = useCallback(() => {
    const pct = `${Math.round(zoomRef.current * 100)}%`;
    if (zoomBadgeHeaderRef.current) {
      zoomBadgeHeaderRef.current.textContent = pct;
    }
    if (zoomBadgeToolbarRef.current) {
      zoomBadgeToolbarRef.current.textContent = pct;
    }
    if (centrarBtnZoomRef.current) {
      centrarBtnZoomRef.current.textContent = `Centrar (${pct})`;
    }
    const widgets = pinnedWidgetsRef.current;
    if (widgets.length > 0 && stageRef.current) {
      const cw = Math.max(200, stageRef.current.clientWidth);
      const ch = Math.max(200, stageRef.current.clientHeight);
      const baseScale = Math.min(cw / WORLD_W, ch / WORLD_H);
      const curScale = Math.max(0.05, baseScale * zoomRef.current);
      const ox = (cw - WORLD_W * curScale) / 2 + panRef.current.x;
      const oy = (ch - WORLD_H * curScale) / 2 + panRef.current.y;
      for (let i = 0; i < widgets.length; i++) {
        const w = widgets[i];
        const el = widgetElemRefs.current.get(w.id);
        if (!el) continue;
        const leftPx = ox + w.x * curScale;
        const topPx = oy + w.y * curScale;
        const cssScale = (w.w * curScale) / w.innerW;
        el.style.transform = `translate3d(${leftPx}px, ${topPx}px, 0) scale(${cssScale})`;
      }
    }
  }, []);

  const flushViewportCommit = useCallback(() => {
    if (viewportCommitTimerRef.current !== null) {
      window.clearTimeout(viewportCommitTimerRef.current);
      viewportCommitTimerRef.current = null;
    }
    setZoom(zoomRef.current);
    setPan({ ...panRef.current });
  }, []);

  const scheduleViewportCommit = useCallback(
    (immediate = false) => {
      if (immediate) {
        flushViewportCommit();
        return;
      }
      if (viewportCommitTimerRef.current !== null) {
        window.clearTimeout(viewportCommitTimerRef.current);
      }
      viewportCommitTimerRef.current = window.setTimeout(() => {
        viewportCommitTimerRef.current = null;
        setZoom(zoomRef.current);
        setPan({ ...panRef.current });
      }, 90);
    },
    [flushViewportCommit]
  );

  // Render or retrieve cached 3200x1920 background buffer for instant slide switching & live grid separation
  useEffect(() => {
    const spec: BgRenderSpec = {
      bgKind,
      boardTheme,
      selectedLead,
      noisePreset,
      ecgSource,
      hideDiagnosis: blindMode && !revealed,
      customImageUrl,
      customImageName,
    };
    currentBgSpecRef.current = spec;
    if (liveSimActive && (bgKind === 'ecg_strip' || bgKind === 'ecg_12lead')) {
      bgCanvasRef.current = getOrRenderStaticEcgGridCanvas(bgKind, boardTheme);
    } else {
      const { canvas } = getOrRenderCachedBackgroundCanvas(spec, loadedImageRef.current);
      bgCanvasRef.current = canvas;
    }
    redrawRef.current();
  }, [
    bgKind,
    boardTheme,
    blindMode,
    revealed,
    ecgSource,
    selectedLead,
    noisePreset,
    customImageName,
    customImageUrl,
    imageReadyVersion,
    liveSimActive,
  ]);

  const requestLiveWorkerChunk = useCallback(
    (startSec: number, asNext: boolean) => {
      const worker = liveWorkerRef.current;
      const spec = currentBgSpecRef.current;
      if (!worker || !spec || (spec.bgKind !== 'ecg_strip' && spec.bgKind !== 'ecg_12lead')) return;
      const mode: 'single' | 'twelve' = spec.bgKind === 'ecg_12lead' ? 'twelve' : 'single';
      const mergedParams = applyNoisePreset(
        { ...DEFAULT_ECG_PARAMS, ...spec.ecgSource.params },
        spec.noisePreset
      );
      const pKey = JSON.stringify(mergedParams);
      const cleanStart = Math.max(0, startSec);
      const inFlightKey = `${mode}|${spec.selectedLead}|${pKey}|${cleanStart.toFixed(2)}`;
      if (liveInFlightKeyRef.current === inFlightKey) return;
      liveInFlightKeyRef.current = inFlightKey;
      const reqId = ++liveRequestSeqRef.current;
      const meta = { reqId, mode, lead: spec.selectedLead, paramsKey: pKey, startSec: cleanStart, asNext, inFlightKey };
      const metaMap = (worker as unknown as { __metaMap?: Map<number, typeof meta> }).__metaMap;
      if (metaMap) {
        metaMap.set(reqId, meta);
      }

      worker.postMessage({
        type: mode === 'twelve' ? 'generate_twelve' : 'generate_single',
        requestId: reqId,
        startTimeSec: cleanStart,
        sampleCount: LIVE_CHUNK_SECONDS * LIVE_SIM_HZ,
        samplingRateHz: LIVE_SIM_HZ,
        lead: spec.selectedLead,
        params: mergedParams,
      });
    },
    []
  );

  // Worker lifecycle for zero-jank real-time ECG waveform precomputation
  useEffect(() => {
    if (!liveSimActive) {
      if (liveWorkerRef.current) {
        liveWorkerRef.current.terminate();
        liveWorkerRef.current = null;
      }
      livePrimaryChunkRef.current = null;
      liveNextChunkRef.current = null;
      liveInFlightKeyRef.current = null;
      return;
    }

    try {
      const worker = new Worker(new URL('../engine/ecgWorker.ts', import.meta.url), {
        type: 'module',
      });
      const metaMap = new Map<
        number,
        {
          reqId: number;
          mode: 'single' | 'twelve';
          lead: LeadName;
          paramsKey: string;
          startSec: number;
          asNext: boolean;
          inFlightKey: string;
        }
      >();
      (worker as unknown as { __metaMap?: typeof metaMap }).__metaMap = metaMap;
      worker.onmessage = (e) => {
        const reqId = e.data?.requestId as number | undefined;
        if (typeof reqId !== 'number') return;
        const meta = metaMap.get(reqId);
        metaMap.delete(reqId);
        if (!meta) return;
        if (liveInFlightKeyRef.current === meta.inFlightKey) {
          liveInFlightKeyRef.current = null;
        }
        // Discard stale responses superseded by a newer layout/params reset
        if (meta.reqId < liveRequestSeqRef.current - 2) return;

        const chunk: LiveEcgChunkCache = {
          mode: meta.mode,
          lead: meta.lead,
          paramsKey: meta.paramsKey,
          startSec: e.data.startTimeSec,
          hz: LIVE_SIM_HZ,
          sampleCount: LIVE_CHUNK_SECONDS * LIVE_SIM_HZ,
          singleSamples: e.data?.type === 'single_chunk' ? e.data.samples : undefined,
          twelveBuffers: e.data?.type === 'twelve_chunk' ? e.data.buffers : undefined,
        };
        if (meta.asNext && livePrimaryChunkRef.current) {
          liveNextChunkRef.current = chunk;
        } else {
          livePrimaryChunkRef.current = chunk;
          liveNextChunkRef.current = null;
        }
        if (!liveSimRunningRef.current) {
          redrawRef.current();
        }
      };
      liveWorkerRef.current = worker;
      return () => {
        metaMap.clear();
        worker.terminate();
        liveWorkerRef.current = null;
        liveInFlightKeyRef.current = null;
      };
    } catch {
      return undefined;
    }
  }, [liveSimActive]);

  // Pre-warm chunk whenever signal parameters or layout change while liveSimActive is enabled
  useEffect(() => {
    if (!liveSimActive || (bgKind !== 'ecg_strip' && bgKind !== 'ecg_12lead')) return;
    livePrimaryChunkRef.current = null;
    liveNextChunkRef.current = null;
    liveInFlightKeyRef.current = null;
    requestLiveWorkerChunk(Math.max(0, liveSimTimeRef.current - 11), false);
  }, [liveSimActive, bgKind, selectedLead, noisePreset, ecgSource, requestLiveWorkerChunk]);

  // Ensure toggling between sweeping and frozen draws the updated cursor/trace state immediately
  useEffect(() => {
    if (!liveSimActive) return;
    redrawRef.current();
  }, [liveSimActive, liveSimRunning]);

  // 60fps real-time simulator sweep animation loop on the whiteboard
  useEffect(() => {
    if (!liveSimActive || !liveSimRunning || (bgKind !== 'ecg_strip' && bgKind !== 'ecg_12lead')) {
      return;
    }

    let rafId = 0;
    let lastPerf = performance.now();

    const tick = (now: number) => {
      const dtReal = Math.min(0.05, Math.max(0, (now - lastPerf) / 1000));
      lastPerf = now;

      liveSimTimeRef.current += dtReal;

      const curPrimary = livePrimaryChunkRef.current;
      const spec = currentBgSpecRef.current;
      if (spec && (spec.bgKind === 'ecg_strip' || spec.bgKind === 'ecg_12lead')) {
        const mode: 'single' | 'twelve' = spec.bgKind === 'ecg_12lead' ? 'twelve' : 'single';
        if (!curPrimary || curPrimary.mode !== mode) {
          requestLiveWorkerChunk(Math.max(0, liveSimTimeRef.current - 11), false);
        } else {
          const endSec = curPrimary.startSec + curPrimary.sampleCount / curPrimary.hz;
          if (!liveNextChunkRef.current && liveSimTimeRef.current > endSec - 10.5) {
            requestLiveWorkerChunk(Math.max(0, endSec - 11.0), true);
          }
        }
      }

      if (tool === 'loupe' || loupePinned || laserTrailRef.current.length > 0) {
        redrawRef.current();
      } else {
        renderBgOnlyRef.current();
      }

      if (liveSimActiveRef.current && liveSimRunningRef.current) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [liveSimActive, liveSimRunning, bgKind, tool, loupePinned, requestLiveWorkerChunk]);

  // Pre-warm adjacent class slides during idle time so Anterior / Siguiente transitions are instantaneous
  useEffect(() => {
    if (!activeClassDeck) return;
    const neighborIndices = [activeSlideIdx + 1, activeSlideIdx - 1].filter(
      (idx) => idx >= 0 && idx < activeClassDeck.slides.length
    );
    if (neighborIndices.length === 0) return;

    let cancelled = false;
    const timer = window.setTimeout(() => {
      if (cancelled) return;
      for (const idx of neighborIndices) {
        const slide = activeClassDeck.slides[idx];
        if (!slide) continue;
        const spec = buildSlideBgSpec(
          slide,
          ecgSource,
          selectedLead,
          boardTheme,
          noisePreset,
          classForceBlind
        );
        const rasterSrc = getRasterSrcForBgKind(spec.bgKind, spec.customImageUrl);
        if (rasterSrc) {
          const cachedImg = loadedRasterCache.get(rasterSrc);
          if (cachedImg && cachedImg.naturalWidth > 0) {
            getOrRenderCachedBackgroundCanvas(spec, cachedImg);
          } else {
            const preloadImg = new Image();
            preloadImg.onload = () => {
              if (!cancelled && preloadImg.naturalWidth > 0) {
                loadedRasterCache.set(rasterSrc, preloadImg);
                getOrRenderCachedBackgroundCanvas(spec, preloadImg);
              }
            };
            preloadImg.src = rasterSrc;
          }
        } else {
          getOrRenderCachedBackgroundCanvas(spec, null);
        }
      }
    }, 90);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [
    activeClassDeck,
    activeSlideIdx,
    ecgSource,
    selectedLead,
    boardTheme,
    noisePreset,
    classForceBlind,
  ]);

  const scheduleLaserFadeLoop = useCallback(() => {
    if (laserRafRef.current) return;
    const tick = () => {
      redrawOverlayRef.current();
      if (laserTrailRef.current.length > 0) {
        laserRafRef.current = requestAnimationFrame(tick);
      } else {
        laserRafRef.current = 0;
      }
    };
    laserRafRef.current = requestAnimationFrame(tick);
  }, []);

  useEffect(() => {
    return () => {
      if (laserRafRef.current) cancelAnimationFrame(laserRafRef.current);
      if (redrawRafRef.current) cancelAnimationFrame(redrawRafRef.current);
      if (viewportCommitTimerRef.current !== null) {
        window.clearTimeout(viewportCommitTimerRef.current);
      }
      if (statusTimerRef.current !== null) {
        window.clearTimeout(statusTimerRef.current);
      }
      if (confirmClearTimerRef.current !== null) {
        window.clearTimeout(confirmClearTimerRef.current);
      }
      if (pendingLaserTimerRef.current !== null) {
        window.clearTimeout(pendingLaserTimerRef.current);
        pendingLaserTimerRef.current = null;
      }
      pendingLaserRef.current = null;
    };
  }, []);

  useEffect(() => {
    activePointersRef.current.clear();
    pinchStartRef.current = null;
    wasPinchGestureRef.current = false;
    isGestureActiveRef.current = false;
    isDrawingRef.current = false;
    activeDrawPointerIdRef.current = null;
    draggingMarchRef.current = null;
    draggingCaliperHandleRef.current = null;
    caliperPreSnapshotRef.current = null;
    erasePreSnapshotRef.current = null;
    eraseDidChangeRef.current = false;
    eraseTouchedIdsRef.current.clear();
    panDragStartRef.current = null;
    panStartClientRef.current = null;
    widgetPanDragRef.current = null;
    draggingWidgetRef.current = null;
    laserPointerIdRef.current = null;
    if (pendingLaserTimerRef.current !== null) {
      window.clearTimeout(pendingLaserTimerRef.current);
      pendingLaserTimerRef.current = null;
    }
    pendingLaserRef.current = null;
  }, [tool]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onWinResize = () => {
      setIsPortraitSplit(window.innerWidth < 768 || window.innerHeight > window.innerWidth);
    };
    onWinResize();
    window.addEventListener('resize', onWinResize);
    return () => window.removeEventListener('resize', onWinResize);
  }, []);

  useEffect(() => {
    scheduleRedraw();
  }, [scheduleRedraw, renderBgDisplayCanvas, fullscreen, liveFocusMode, refPanelOpen, refPanelPercent, isPortraitSplit]);

  useEffect(() => {
    scheduleOverlayRedraw();
  }, [scheduleOverlayRedraw, redrawOverlayDisplay, annotations, marching, loupePos]);

  const flashZoomFocusAtScreen = useCallback((sx: number, sy: number) => {
    setZoomFocusUi({ x: sx, y: sy, key: performance.now() });
    if (zoomFocusTimerRef.current !== null) {
      window.clearTimeout(zoomFocusTimerRef.current);
    }
    zoomFocusTimerRef.current = window.setTimeout(() => {
      setZoomFocusUi(null);
      zoomFocusTimerRef.current = null;
    }, 450);
  }, []);

  const finalizeEraserGesture = useCallback(
    (pre: Annotation[]) => {
      const touchedIds = eraseTouchedIdsRef.current;
      const didChange = eraseDidChangeRef.current;
      eraseDidChangeRef.current = false;

      let cleaned = annotationsRef.current;
      if (touchedIds.size > 0) {
        cleaned = cleaned.filter(
          (a) => !touchedIds.has(a.id) || hasAnyVisibleStrokePixels(a)
        );
        touchedIds.clear();
      }

      if (didChange || cleaned.length !== pre.length) {
        commitAnnotationsWithUndo(cleaned, pre);
      } else {
        scheduleOverlayRedraw();
      }
    },
    [commitAnnotationsWithUndo, scheduleOverlayRedraw]
  );

  useEffect(() => {
    const cleanupPointer = (pointerId: number) => {
      if (activePointersRef.current.has(pointerId)) {
        activePointersRef.current.delete(pointerId);
        if (activePointersRef.current.size < 2) {
          pinchStartRef.current = null;
        }
      }
      if (widgetPanDragRef.current?.pointerId === pointerId) {
        widgetPanDragRef.current = null;
      }
      if (draggingMarchRef.current?.pointerId === pointerId) {
        draggingMarchRef.current = null;
        setMarching({ ...marchingRef.current });
      }
      if (draggingCaliperHandleRef.current?.pointerId === pointerId) {
        if (caliperPreSnapshotRef.current && draggingCaliperHandleRef.current.moved) {
          commitAnnotationsWithUndo(annotationsRef.current, caliperPreSnapshotRef.current);
        }
        caliperPreSnapshotRef.current = null;
        draggingCaliperHandleRef.current = null;
      }
      if (activeDrawPointerIdRef.current === pointerId) {
        activeDrawPointerIdRef.current = null;
      }
      if (activePointersRef.current.size === 0) {
        const wasGesture = isGestureActiveRef.current;
        isGestureActiveRef.current = false;
        wasPinchGestureRef.current = false;
        panDragStartRef.current = null;
        widgetPanDragRef.current = null;
        draggingWidgetRef.current = null;
        if (draggingMarchRef.current) {
          draggingMarchRef.current = null;
          setMarching({ ...marchingRef.current });
        }
        draggingCaliperHandleRef.current = null;
        caliperPreSnapshotRef.current = null;
        activeDrawPointerIdRef.current = null;
        if (erasePreSnapshotRef.current) {
          const pre = erasePreSnapshotRef.current;
          erasePreSnapshotRef.current = null;
          finalizeEraserGesture(pre);
        }
        if (wasGesture) {
          scheduleRedraw();
        }
        flushViewportCommit();
      }
    };
    const onWinPointerUp = (e: PointerEvent) => cleanupPointer(e.pointerId);
    const onWinBlur = () => {
      const wasGesture = isGestureActiveRef.current;
      isGestureActiveRef.current = false;
      activePointersRef.current.clear();
      pinchStartRef.current = null;
      wasPinchGestureRef.current = false;
      if (pendingLaserTimerRef.current !== null) {
        window.clearTimeout(pendingLaserTimerRef.current);
        pendingLaserTimerRef.current = null;
      }
      pendingLaserRef.current = null;
      laserPointerIdRef.current = null;
      panDragStartRef.current = null;
      widgetPanDragRef.current = null;
      draggingWidgetRef.current = null;
      if (draggingMarchRef.current) {
        draggingMarchRef.current = null;
        setMarching({ ...marchingRef.current });
      }
      draggingCaliperHandleRef.current = null;
      caliperPreSnapshotRef.current = null;
      activeDrawPointerIdRef.current = null;
      if (erasePreSnapshotRef.current) {
        const pre = erasePreSnapshotRef.current;
        erasePreSnapshotRef.current = null;
        finalizeEraserGesture(pre);
      }
      isDrawingRef.current = false;
      if (wasGesture) {
        scheduleRedraw();
      }
      flushViewportCommit();
    };
    window.addEventListener('pointerup', onWinPointerUp);
    window.addEventListener('pointercancel', onWinPointerUp);
    window.addEventListener('blur', onWinBlur);
    return () => {
      window.removeEventListener('pointerup', onWinPointerUp);
      window.removeEventListener('pointercancel', onWinPointerUp);
      window.removeEventListener('blur', onWinBlur);
      if (zoomFocusTimerRef.current !== null) {
        window.clearTimeout(zoomFocusTimerRef.current);
      }
    };
  }, [commitAnnotationsWithUndo, finalizeEraserGesture, flushViewportCommit, scheduleRedraw]);

  const clampPanForView = useCallback((targetZoom: number, rawPan: Point): Point => {
    const stage = stageRef.current;
    const cw = Math.max(200, stage?.clientWidth ?? 800);
    const ch = Math.max(200, stage?.clientHeight ?? 480);
    const baseScale = Math.min(cw / WORLD_W, ch / WORLD_H);
    const scale = Math.max(0.05, baseScale * targetZoom);
    const ox0 = (cw - WORLD_W * scale) / 2;
    const oy0 = (ch - WORLD_H * scale) / 2;

    let { minWx, maxWx, minWy, maxWy } = annotationsBoundsRef.current;
    const widgets = pinnedWidgetsRef.current;
    for (let i = 0; i < widgets.length; i++) {
      const w = widgets[i];
      if (w.x < minWx) minWx = w.x;
      if (w.x + w.w > maxWx) maxWx = w.x + w.w;
      if (w.y < minWy) minWy = w.y;
      if (w.y + w.w * 1.25 > maxWy) maxWy = w.y + w.w * 1.25;
    }

    // Generous open whiteboard margins so any corner, side, or pulled-out widget can be centered & zoomed freely
    const padWx = WORLD_W * 0.85;
    const padWy = WORLD_H * 0.85;
    minWx -= padWx;
    maxWx += padWx;
    minWy -= padWy;
    maxWy += padWy;

    const marginX = 24;
    const marginY = 24;
    const minPanX = marginX - ox0 - maxWx * scale;
    const maxPanX = cw - marginX - ox0 - minWx * scale;
    const minPanY = marginY - oy0 - maxWy * scale;
    const maxPanY = ch - marginY - oy0 - minWy * scale;

    return {
      x: Math.max(Math.min(minPanX, maxPanX), Math.min(Math.max(minPanX, maxPanX), rawPan.x)),
      y: Math.max(Math.min(minPanY, maxPanY), Math.min(Math.max(minPanY, maxPanY), rawPan.y)),
    };
  }, []);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || typeof ResizeObserver === 'undefined') return;
    let rafId = 0;
    const syncSizeNow = () => {
      const w = Math.max(200, stage.clientWidth);
      const h = Math.max(200, stage.clientHeight);
      setStageSize((prev) => (prev.w === w && prev.h === h ? prev : { w, h }));
      panRef.current = clampPanForView(zoomRef.current, panRef.current);
      syncInteractiveDomFromRefs();
      scheduleRedraw();
    };
    const syncSize = () => {
      if (rafId) return;
      rafId = requestAnimationFrame(() => {
        rafId = 0;
        syncSizeNow();
      });
    };
    syncSizeNow();
    const obs = new ResizeObserver(syncSize);
    obs.observe(stage);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      obs.disconnect();
    };
  }, [clampPanForView, scheduleRedraw, syncInteractiveDomFromRefs]);

  const applyZoomAndPan = useCallback(
    (
      rawNextZoom: number,
      rawNextPan: Point,
      commitMode: 'immediate' | 'debounced' | 'raf-only' = 'debounced'
    ) => {
      const wasMoved =
        Math.abs(zoomRef.current - 1) > 0.02 ||
        Math.abs(panRef.current.x) > 4 ||
        Math.abs(panRef.current.y) > 4;
      const clampedZoom = Math.max(0.25, Math.min(10, Number(rawNextZoom.toFixed(3))));
      const clampedPan = clampPanForView(clampedZoom, rawNextPan);
      zoomRef.current = clampedZoom;
      panRef.current = clampedPan;
      const nowMoved =
        Math.abs(clampedZoom - 1) > 0.02 ||
        Math.abs(clampedPan.x) > 4 ||
        Math.abs(clampedPan.y) > 4;

      syncInteractiveDomFromRefs();
      scheduleRedraw();

      if (commitMode === 'immediate' || wasMoved !== nowMoved) {
        flushViewportCommit();
      } else if (commitMode === 'debounced') {
        scheduleViewportCommit(false);
      }
    },
    [
      clampPanForView,
      flushViewportCommit,
      scheduleRedraw,
      scheduleViewportCommit,
      syncInteractiveDomFromRefs,
    ]
  );

  const applyPanOnly = useCallback(
    (
      rawNextPan: Point,
      commitMode: 'immediate' | 'debounced' | 'raf-only' = 'raf-only'
    ) => {
      const wasMoved =
        Math.abs(zoomRef.current - 1) > 0.02 ||
        Math.abs(panRef.current.x) > 4 ||
        Math.abs(panRef.current.y) > 4;
      const clampedPan = clampPanForView(zoomRef.current, rawNextPan);
      panRef.current = clampedPan;
      const nowMoved =
        Math.abs(zoomRef.current - 1) > 0.02 ||
        Math.abs(clampedPan.x) > 4 ||
        Math.abs(clampedPan.y) > 4;

      syncInteractiveDomFromRefs();
      scheduleRedraw();

      if (commitMode === 'immediate' || wasMoved !== nowMoved) {
        flushViewportCommit();
      } else if (commitMode === 'debounced') {
        scheduleViewportCommit(false);
      }
    },
    [
      clampPanForView,
      flushViewportCommit,
      scheduleRedraw,
      scheduleViewportCommit,
      syncInteractiveDomFromRefs,
    ]
  );

  const zoomToLevelAtScreenPoint = useCallback(
    (
      sx: number,
      sy: number,
      rawNextZoom: number,
      showPulse = false,
      commitMode: 'immediate' | 'debounced' | 'raf-only' = 'immediate'
    ) => {
      const prevZoom = zoomRef.current;
      const nextZoom = Math.max(0.25, Math.min(10, Number(rawNextZoom.toFixed(3))));
      if (Math.abs(nextZoom - prevZoom) < 0.001) return;

      const { cw, ch } = getViewTransform();
      const baseScale = Math.min(cw / WORLD_W, ch / WORLD_H);
      const prevScale = baseScale * prevZoom;
      const nextScale = baseScale * nextZoom;
      const prevOx = (cw - WORLD_W * prevScale) / 2 + panRef.current.x;
      const prevOy = (ch - WORLD_H * prevScale) / 2 + panRef.current.y;
      const wx = (sx - prevOx) / prevScale;
      const wy = (sy - prevOy) / prevScale;
      const nextPanX = sx - wx * nextScale - (cw - WORLD_W * nextScale) / 2;
      const nextPanY = sy - wy * nextScale - (ch - WORLD_H * nextScale) / 2;

      lastFocusWorldRef.current = { x: wx, y: wy };
      applyZoomAndPan(nextZoom, { x: nextPanX, y: nextPanY }, commitMode);
      if (showPulse) {
        flashZoomFocusAtScreen(sx, sy);
      }
    },
    [applyZoomAndPan, flashZoomFocusAtScreen, getViewTransform]
  );

  // Smooth mouse wheel / trackpad zoom anchored around exact pointer spot
  const zoomAtClientPoint = useCallback(
    (clientX: number, clientY: number, deltaY: number) => {
      const stageEl = displayCanvasRef.current ?? stageRef.current;
      if (!stageEl) return;
      const rect = stageEl.getBoundingClientRect();
      const sx = clientX - rect.left;
      const sy = clientY - rect.top;
      const clampedDelta = Math.max(-180, Math.min(180, deltaY));
      const factor = Math.pow(0.9985, clampedDelta);
      zoomToLevelAtScreenPoint(sx, sy, zoomRef.current * factor, false, 'debounced');
    },
    [zoomToLevelAtScreenPoint]
  );

  const startPinchFromActivePointers = useCallback(() => {
    const iter = activePointersRef.current.values();
    const p0 = iter.next().value;
    const p1 = iter.next().value;
    if (!p0 || !p1) return;
    wasPinchGestureRef.current = true;
    isGestureActiveRef.current = true;
    const midX = (p0.x + p1.x) / 2;
    const midY = (p0.y + p1.y) / 2;
    const stageEl = displayCanvasRef.current ?? stageRef.current;
    const rect = stageEl?.getBoundingClientRect();
    const sx = rect ? midX - rect.left : midX;
    const sy = rect ? midY - rect.top : midY;
    const { scale, ox, oy } = getViewTransform();
    const anchorWorldX = (sx - ox) / scale;
    const anchorWorldY = (sy - oy) / scale;
    lastFocusWorldRef.current = { x: anchorWorldX, y: anchorWorldY };
    pinchStartRef.current = {
      dist: Math.max(40, Math.hypot(p1.x - p0.x, p1.y - p0.y)),
      zoom: zoomRef.current,
      anchorWorldX,
      anchorWorldY,
    };
  }, [getViewTransform]);

  const updatePinchFromActivePointers = useCallback(() => {
    const pinch = pinchStartRef.current;
    if (!pinch || activePointersRef.current.size < 2) return;
    const iter = activePointersRef.current.values();
    const p0 = iter.next().value;
    const p1 = iter.next().value;
    if (!p0 || !p1) return;
    isGestureActiveRef.current = true;
    const dist = Math.max(40, Math.hypot(p1.x - p0.x, p1.y - p0.y));
    const midX = (p0.x + p1.x) / 2;
    const midY = (p0.y + p1.y) / 2;
    const ratio = dist / pinch.dist;
    const nextZoom = Math.max(0.25, Math.min(10, pinch.zoom * ratio));

    const stageEl = displayCanvasRef.current ?? stageRef.current;
    const rect = stageEl?.getBoundingClientRect();
    const curSx = rect ? midX - rect.left : midX;
    const curSy = rect ? midY - rect.top : midY;

    const { cw, ch } = getViewTransform();
    const baseScale = Math.min(cw / WORLD_W, ch / WORLD_H);
    const nextScale = baseScale * nextZoom;
    const nextPanX = curSx - pinch.anchorWorldX * nextScale - (cw - WORLD_W * nextScale) / 2;
    const nextPanY = curSy - pinch.anchorWorldY * nextScale - (ch - WORLD_H * nextScale) / 2;

    applyZoomAndPan(nextZoom, { x: nextPanX, y: nextPanY }, 'raf-only');
  }, [applyZoomAndPan, getViewTransform]);

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    zoomAtClientPoint(e.clientX, e.clientY, e.deltaY);
  };

  const resetView = () => {
    lastFocusWorldRef.current = null;
    let defaultZoom = 1;
    const stage = stageRef.current;
    const img = loadedImageRef.current;
    if (
      bgKind === 'custom_image' &&
      img &&
      img.naturalWidth > 0 &&
      img.naturalHeight > img.naturalWidth &&
      stage &&
      stage.clientHeight > stage.clientWidth
    ) {
      const cw = Math.max(200, stage.clientWidth);
      const ch = Math.max(200, stage.clientHeight);
      const { dw, dh } = getRasterPlateLayout(img);
      const baseScale = Math.min(cw / WORLD_W, ch / WORLD_H);
      const fitScale = Math.min(cw / Math.max(1, dw), ch / Math.max(1, dh)) * 0.96;
      defaultZoom = Math.max(1, Math.min(2.8, fitScale / Math.max(0.01, baseScale)));
    }
    zoomRef.current = defaultZoom;
    panRef.current = { x: 0, y: 0 };
    syncInteractiveDomFromRefs();
    scheduleRedraw();
    flushViewportCommit();
  };

  const adjustZoom = (deltaFactor: number) => {
    const { cw, ch, scale, ox, oy } = getViewTransform();
    let sx = cw / 2;
    let sy = ch / 2;
    const focus = lastFocusWorldRef.current;
    if (focus) {
      const fx = ox + focus.x * scale;
      const fy = oy + focus.y * scale;
      if (fx >= 0 && fx <= cw && fy >= 0 && fy <= ch) {
        sx = fx;
        sy = fy;
      }
    }
    zoomToLevelAtScreenPoint(sx, sy, zoomRef.current * deltaFactor, true, 'immediate');
  };

  // Pointer events (supports single-finger draw, double-tap focal zoom, and 2-finger pinch-to-zoom/pan!)
  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic/iframe pointer capture errors
    }
    if (liveStyleOpenRef.current && tool !== 'pan') {
      setLiveStyleOpen(false);
    }
    if (e.pointerType === 'mouse' || e.isPrimary) {
      activePointersRef.current.clear();
      pinchStartRef.current = null;
      wasPinchGestureRef.current = false;
    }
    activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    // If 2 pointers down -> switch smoothly into focal pinch-to-zoom / two-finger pan
    if (activePointersRef.current.size === 2) {
      const nowMs = performance.now();
      isDrawingRef.current = false;
      activeDrawPointerIdRef.current = null;
      laserPointerIdRef.current = null;
      if (pendingLaserTimerRef.current !== null) {
        window.clearTimeout(pendingLaserTimerRef.current);
        pendingLaserTimerRef.current = null;
      }
      pendingLaserRef.current = null;
      suppressLaserUntilRef.current = nowMs + 260;
      if (nowMs - activeLaserStartedAtRef.current < 300) {
        const dropStrokeId = laserStrokeIdRef.current;
        const prevLen = laserTrailRef.current.length;
        if (prevLen > 0) {
          laserTrailRef.current = laserTrailRef.current.filter((pt) => pt.strokeId !== dropStrokeId);
          if (laserTrailRef.current.length !== prevLen) {
            scheduleOverlayRedraw();
          }
        }
      }
      draftAnnRef.current = null;
      setDraftAnn(null);
      panDragStartRef.current = null;
      panStartClientRef.current = null;
      widgetPanDragRef.current = null;
      draggingMarchRef.current = null;
      if (draggingCaliperHandleRef.current && caliperPreSnapshotRef.current) {
        annotationsRef.current = caliperPreSnapshotRef.current;
        scheduleRedraw();
      }
      caliperPreSnapshotRef.current = null;
      draggingCaliperHandleRef.current = null;
      if (erasePreSnapshotRef.current) {
        const pre = erasePreSnapshotRef.current;
        erasePreSnapshotRef.current = null;
        finalizeEraserGesture(pre);
      } else {
        eraseDidChangeRef.current = false;
        eraseTouchedIdsRef.current.clear();
      }
      startPinchFromActivePointers();
      return;
    }

    if (activePointersRef.current.size > 2) return;

    if (tool === 'pan') {
      panDragStartRef.current = {
        clientX: e.clientX,
        clientY: e.clientY,
        panX: panRef.current.x,
        panY: panRef.current.y,
      };
      panStartClientRef.current = { x: e.clientX, y: e.clientY, moved: false };
      return;
    }

    const wp = clientToWorld(e.clientX, e.clientY);
    lastFocusWorldRef.current = wp;

    // Floating Magnifier Loupe interaction
    if (tool === 'loupe') {
      const rect = e.currentTarget.getBoundingClientRect();
      const nextLoupe: LoupeState = {
        screenX: e.clientX - rect.left,
        screenY: e.clientY - rect.top,
        worldX: wp.x,
        worldY: wp.y,
        isTouch: e.pointerType === 'touch',
      };
      loupePosRef.current = nextLoupe;
      setLoupePos(nextLoupe);
      scheduleOverlayRedraw();
      return;
    }

    // Marching Caliper interaction (hit-test Leg A, Leg B, or top bridge crossbar)
    if (tool === 'march') {
      const mc = marchingRef.current;
      if (!mc.active) {
        const defaultSpan = activePxPerMm ? Math.round(activePxPerMm * 20) : 180;
        const nextX1 = wp.x - defaultSpan / 2;
        const nextX2 = wp.x + defaultSpan / 2;
        setMarching((prev) => ({ ...prev, active: true, x1: nextX1, x2: nextX2, y: wp.y }));
        return;
      }
      const { scale } = getViewTransform();
      const invS = 1 / Math.max(0.08, scale);
      const hitR = 44 * invS;
      const legBand = 32 * invS;
      const leftX = Math.min(mc.x1, mc.x2);
      const rightX = Math.max(mc.x1, mc.x2);
      const midX = (leftX + rightX) / 2;
      const d1Circle = Math.hypot(wp.x - mc.x1, wp.y - mc.y);
      const d2Circle = Math.hypot(wp.x - mc.x2, wp.y - mc.y);

      // Grabbing the floating measurement badge directly above crossbar drags the whole caliper bridge
      if (
        wp.y >= mc.y - 54 * invS &&
        wp.y <= mc.y - 14 * invS &&
        Math.abs(wp.x - midX) <= Math.max(85 * invS, (rightX - leftX) / 2 + 12 * invS) &&
        d1Circle > 24 * invS &&
        d2Circle > 24 * invS
      ) {
        draggingMarchRef.current = {
          part: 'bridge',
          pointerId: e.pointerId,
          startWorldX: wp.x,
          startWorldY: wp.y,
          origX1: mc.x1,
          origX2: mc.x2,
          origY: mc.y,
        };
        return;
      }

      const onLeg1Band =
        Math.abs(wp.x - mc.x1) <= legBand && wp.y >= mc.y - 76 * invS && wp.y <= mc.y + 145 * invS;
      const onLeg2Band =
        Math.abs(wp.x - mc.x2) <= legBand && wp.y >= mc.y - 76 * invS && wp.y <= mc.y + 145 * invS;
      const hitLeg1 = d1Circle <= hitR || onLeg1Band;
      const hitLeg2 = d2Circle <= hitR || onLeg2Band;

      if (hitLeg1 || hitLeg2) {
        if (mc.locked) {
          draggingMarchRef.current = {
            part: 'bridge',
            pointerId: e.pointerId,
            startWorldX: wp.x,
            startWorldY: wp.y,
            origX1: mc.x1,
            origX2: mc.x2,
            origY: mc.y,
          };
          return;
        }
        const score1 = d1Circle <= hitR ? d1Circle : Math.abs(wp.x - mc.x1) + 20 * invS;
        const score2 = d2Circle <= hitR ? d2Circle : Math.abs(wp.x - mc.x2) + 20 * invS;
        const chosenPart = hitLeg1 && (!hitLeg2 || score1 <= score2) ? 'leg1' : 'leg2';
        draggingMarchRef.current = {
          part: chosenPart,
          pointerId: e.pointerId,
          startWorldX: wp.x,
          origX1: mc.x1,
          origX2: mc.x2,
        };
        return;
      }

      if (wp.x >= leftX - 24 * invS && wp.x <= rightX + 24 * invS && wp.y >= mc.y - 54 * invS && wp.y <= mc.y + 150 * invS) {
        draggingMarchRef.current = {
          part: 'bridge',
          pointerId: e.pointerId,
          startWorldX: wp.x,
          startWorldY: wp.y,
          origX1: mc.x1,
          origX2: mc.x2,
          origY: mc.y,
        };
        return;
      }

      // Tap far from existing caliper while in 'march' mode: reposition caliper centered at tapped point
      const halfSpan = Math.abs(mc.x2 - mc.x1) / 2;
      const nextX1 = wp.x - halfSpan;
      const nextX2 = wp.x + halfSpan;
      setMarching((prev) => ({ ...prev, x1: nextX1, x2: nextX2, y: wp.y }));
      draggingMarchRef.current = {
        part: 'bridge',
        pointerId: e.pointerId,
        startWorldX: wp.x,
        startWorldY: wp.y,
        origX1: nextX1,
        origX2: nextX2,
        origY: wp.y,
      };
      return;
    }

    if (tool === 'text') {
      setPendingTextPt(wp);
      setPendingTextValue('');
      return;
    }

    if (tool === 'laser') {
      const nowMs = performance.now();
      if (wasPinchGestureRef.current || nowMs < suppressLaserUntilRef.current) {
        return;
      }
      isDrawingRef.current = true;
      activeDrawPointerIdRef.current = e.pointerId;
      const strokeId = ++laserStrokeIdRef.current;
      laserPointerIdRef.current = e.pointerId;
      activeLaserStartedAtRef.current = nowMs;

      if (e.pointerType === 'touch') {
        if (pendingLaserTimerRef.current !== null) {
          window.clearTimeout(pendingLaserTimerRef.current);
          pendingLaserTimerRef.current = null;
        }
        const pointerId = e.pointerId;
        pendingLaserRef.current = {
          pointerId,
          strokeId,
          wp,
          clientX: e.clientX,
          clientY: e.clientY,
          startedAt: nowMs,
        };
        pendingLaserTimerRef.current = window.setTimeout(() => {
          pendingLaserTimerRef.current = null;
          const pending = pendingLaserRef.current;
          if (
            !pending ||
            pending.strokeId !== strokeId ||
            pending.pointerId !== pointerId ||
            wasPinchGestureRef.current ||
            activePointersRef.current.size !== 1 ||
            laserPointerIdRef.current !== pointerId ||
            performance.now() < suppressLaserUntilRef.current
          ) {
            return;
          }
          pendingLaserRef.current = null;
          laserTrailRef.current.push({
            x: pending.wp.x,
            y: pending.wp.y,
            t: performance.now(),
            strokeId: pending.strokeId,
          });
          if (laserTrailRef.current.length > 140) {
            laserTrailRef.current.shift();
          }
          scheduleLaserFadeLoop();
        }, 75);
        return;
      }

      laserTrailRef.current.push({ x: wp.x, y: wp.y, t: nowMs, strokeId });
      if (laserTrailRef.current.length > 140) {
        laserTrailRef.current.shift();
      }
      scheduleLaserFadeLoop();
      return;
    }

    if (tool === 'eraser') {
      isDrawingRef.current = true;
      activeDrawPointerIdRef.current = e.pointerId;
      const pre = annotationsRef.current;
      erasePreSnapshotRef.current = pre;
      erasePassIdRef.current += 1;
      eraseDidChangeRef.current = false;
      eraseTouchedIdsRef.current.clear();
      lastEraserWorldRef.current = wp;
      eraserCursorRef.current = wp;
      const radius = eraserSizeRef.current / Math.max(1, zoomRef.current * 0.6);
      const { next, changed } = applyEraserSegmentToAnnotations(
        pre,
        wp,
        wp,
        radius,
        erasePassIdRef.current,
        eraseTouchedIdsRef.current
      );
      if (changed) {
        annotationsRef.current = next;
        eraseDidChangeRef.current = true;
      }
      scheduleOverlayRedraw();
      return;
    }

    if (tool === 'caliper') {
      // 1) If a Point A was already pinned by tap, anchor Point B at tapped spot (and allow drag fine-tuning)
      if (pinnedCaliperRef.current && pinnedCaliperRef.current.start) {
        isDrawingRef.current = true;
        activeDrawPointerIdRef.current = e.pointerId;
        const updated: Annotation = {
          ...pinnedCaliperRef.current,
          end: wp,
        };
        pinnedCaliperRef.current = null;
        draftAnnRef.current = updated;
        if (bgKind === 'empty' && annotationsRef.current.length === 0) {
          setDraftAnn(updated);
        }
        scheduleOverlayRedraw();
        return;
      }

      // 2) Check if user grabbed an existing caliper's A/B handle (closest wins) OR the ruler bar itself
      const { scale } = getViewTransform();
      const invS = 1 / Math.max(0.08, scale);
      const handleRadius = 48 * invS;
      const barRadius = 34 * invS;
      const currentAnns = annotationsRef.current;
      for (let i = currentAnns.length - 1; i >= 0; i--) {
        const a = currentAnns[i];
        if (a.tool !== 'caliper' || !a.start || !a.end) continue;
        const distEnd = Math.hypot(wp.x - a.end.x, wp.y - a.end.y);
        const distStart = Math.hypot(wp.x - a.start.x, wp.y - a.start.y);
        if (distEnd <= handleRadius || distStart <= handleRadius) {
          caliperPreSnapshotRef.current = currentAnns;
          draggingCaliperHandleRef.current = {
            id: a.id,
            mode: distEnd <= distStart ? 'end' : 'start',
            pointerId: e.pointerId,
            startWorld: wp,
            origStart: { ...a.start },
            origEnd: { ...a.end },
            moved: false,
          };
          return;
        }
        if (pointToSegmentDist(wp, a.start, a.end) <= barRadius) {
          caliperPreSnapshotRef.current = currentAnns;
          draggingCaliperHandleRef.current = {
            id: a.id,
            mode: 'move',
            pointerId: e.pointerId,
            startWorld: wp,
            origStart: { ...a.start },
            origEnd: { ...a.end },
            moved: false,
          };
          return;
        }
      }

      // 3) Otherwise place new Point A anchor and drag out to Point B
      isDrawingRef.current = true;
      activeDrawPointerIdRef.current = e.pointerId;
      const id = `cal_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const initCal: Annotation = {
        id,
        tool: 'caliper',
        color: inkColor,
        width: strokeWidth,
        start: wp,
        end: wp,
      };
      draftAnnRef.current = initCal;
      if (bgKind === 'empty' && annotationsRef.current.length === 0) {
        setDraftAnn(initCal);
      }
      scheduleOverlayRedraw();
      return;
    }

    isDrawingRef.current = true;
    activeDrawPointerIdRef.current = e.pointerId;
    const strokeStartPerf = performance.now();
    strokeStartMsRef.current = strokeStartPerf;
    const id = `ann_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    if (tool === 'pen' || tool === 'highlighter') {
      const initStroke: Annotation = {
        id,
        tool,
        color: inkColor,
        width: tool === 'highlighter' ? highlighterWidth / 4.4 : strokeWidth,
        points: [{ ...wp, t: strokeStartPerf }],
      };
      draftAnnRef.current = initStroke;
      if (bgKind === 'empty' && annotationsRef.current.length === 0) {
        setDraftAnn(initStroke);
      }
    } else {
      const initShape: Annotation = {
        id,
        tool,
        color: inkColor,
        width: strokeWidth,
        start: wp,
        end: wp,
      };
      draftAnnRef.current = initShape;
      if (bgKind === 'empty' && annotationsRef.current.length === 0) {
        setDraftAnn(initShape);
      }
    }
    scheduleOverlayRedraw();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    // Live hover tracking for floating magnifier loupe (mouse/stylus when not pinned)
    if (
      tool === 'loupe' &&
      !loupePinned &&
      e.pointerType !== 'touch' &&
      activePointersRef.current.size < 2
    ) {
      const rect = e.currentTarget.getBoundingClientRect();
      const wp = clientToWorld(e.clientX, e.clientY);
      const nextLoupe: LoupeState = {
        screenX: e.clientX - rect.left,
        screenY: e.clientY - rect.top,
        worldX: wp.x,
        worldY: wp.y,
        isTouch: false,
      };
      const hadLoupe = Boolean(loupePosRef.current);
      loupePosRef.current = nextLoupe;
      if (pinnedWidgetsRef.current.length > 0 || !hadLoupe) {
        setLoupePos(nextLoupe);
      }
      scheduleOverlayRedraw();
    }

    if (
      tool === 'eraser' &&
      !isDrawingRef.current &&
      e.pointerType !== 'touch' &&
      activePointersRef.current.size === 0
    ) {
      eraserCursorRef.current = clientToWorld(e.clientX, e.clientY);
      scheduleOverlayRedraw();
    }

    // Allow live hover preview from a pinned caliper Point A (mouse/stylus)
    if (
      !activePointersRef.current.has(e.pointerId) &&
      tool === 'caliper' &&
      pinnedCaliperRef.current &&
      pinnedCaliperRef.current.start
    ) {
      const wp = clientToWorld(e.clientX, e.clientY);
      draftAnnRef.current = {
        ...pinnedCaliperRef.current,
        end: wp,
      };
      scheduleOverlayRedraw();
      return;
    }

    if (!activePointersRef.current.has(e.pointerId)) return;
    activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    // 2-finger focal pinch zoom & pan
    if (activePointersRef.current.size === 2 && pinchStartRef.current) {
      suppressLaserUntilRef.current = performance.now() + 240;
      updatePinchFromActivePointers();
      return;
    }

    if (tool === 'pan' && panDragStartRef.current) {
      const dx = e.clientX - panDragStartRef.current.clientX;
      const dy = e.clientY - panDragStartRef.current.clientY;
      const dist = Math.hypot(dx, dy);
      if (dist >= 4) {
        isGestureActiveRef.current = true;
      }
      if (panStartClientRef.current && dist >= 6) {
        panStartClientRef.current.moved = true;
        lastFocusWorldRef.current = null;
      }
      applyPanOnly(
        {
          x: panDragStartRef.current.panX + dx,
          y: panDragStartRef.current.panY + dy,
        },
        'raf-only'
      );
      return;
    }

    if (tool === 'loupe' && activePointersRef.current.size === 1 && !wasPinchGestureRef.current) {
      const rect = e.currentTarget.getBoundingClientRect();
      const wp = clientToWorld(e.clientX, e.clientY);
      const nextLoupe: LoupeState = {
        screenX: e.clientX - rect.left,
        screenY: e.clientY - rect.top,
        worldX: wp.x,
        worldY: wp.y,
        isTouch: e.pointerType === 'touch',
      };
      loupePosRef.current = nextLoupe;
      if (pinnedWidgetsRef.current.length > 0) {
        setLoupePos(nextLoupe);
      }
      scheduleOverlayRedraw();
      return;
    }

    if (draggingMarchRef.current && e.pointerId === draggingMarchRef.current.pointerId) {
      const drag = draggingMarchRef.current;
      const wp = clientToWorld(e.clientX, e.clientY);
      const sens = drag.part !== 'bridge' && caliperFineModeRef.current ? 0.5 : 1;
      const dx = (wp.x - drag.startWorldX) * sens;
      const prevMc = marchingRef.current;
      let nextMc: MarchingCaliperState;
      if (drag.part === 'bridge') {
        const dy = wp.y - drag.startWorldY;
        nextMc = {
          ...prevMc,
          x1: drag.origX1 + dx,
          x2: drag.origX2 + dx,
          y: Math.max(40, Math.min(WORLD_H - 60, drag.origY + dy)),
        };
      } else if (drag.part === 'leg1') {
        nextMc = {
          ...prevMc,
          x1: drag.origX1 + dx,
        };
      } else {
        nextMc = {
          ...prevMc,
          x2: drag.origX2 + dx,
        };
      }
      marchingRef.current = nextMc;
      if (marchingReadoutRef.current) {
        const span = Math.abs(nextMc.x2 - nextMc.x1);
        if (!activePxPerMm || activePxPerMm <= 0) {
          marchingReadoutRef.current.textContent = `${Math.round(span)} px`;
        } else {
          const mm = span / activePxPerMm;
          const ms = Math.round(mm * 40);
          const bpm = ms >= 160 && ms <= 2500 ? ` · ${Math.round(60000 / ms)} lpm` : '';
          marchingReadoutRef.current.textContent = `${ms} ms · ${mm.toFixed(1)} mm${bpm}`;
        }
      }
      scheduleOverlayRedraw();
      return;
    }

    if (draggingCaliperHandleRef.current && e.pointerId === draggingCaliperHandleRef.current.pointerId) {
      const drag = draggingCaliperHandleRef.current;
      const wp = clientToWorld(e.clientX, e.clientY);
      const sens = drag.mode !== 'move' && caliperFineModeRef.current ? 0.45 : 1;
      const dx = (wp.x - drag.startWorld.x) * sens;
      const dy = (wp.y - drag.startWorld.y) * sens;
      if (Math.hypot(dx, dy) > 0.4) {
        drag.moved = true;
      }
      annotationsRef.current = annotationsRef.current.map((a) => {
        if (a.id !== drag.id) return a;
        if (drag.mode === 'move') {
          return {
            ...a,
            start: { x: drag.origStart.x + dx, y: drag.origStart.y + dy },
            end: { x: drag.origEnd.x + dx, y: drag.origEnd.y + dy },
          };
        }
        const base = drag.mode === 'start' ? drag.origStart : drag.origEnd;
        return {
          ...a,
          [drag.mode]: { x: base.x + dx, y: base.y + dy },
        };
      });
      scheduleOverlayRedraw();
      return;
    }

    if (!isDrawingRef.current || (activeDrawPointerIdRef.current !== null && e.pointerId !== activeDrawPointerIdRef.current)) return;
    const wp = clientToWorld(e.clientX, e.clientY);

    if (tool === 'laser') {
      if (
        e.pointerId !== laserPointerIdRef.current ||
        activePointersRef.current.size !== 1 ||
        wasPinchGestureRef.current ||
        performance.now() < suppressLaserUntilRef.current ||
        (e.pointerType === 'mouse' && e.buttons === 0)
      ) {
        if (pendingLaserTimerRef.current !== null) {
          window.clearTimeout(pendingLaserTimerRef.current);
          pendingLaserTimerRef.current = null;
        }
        pendingLaserRef.current = null;
        isDrawingRef.current = false;
        laserPointerIdRef.current = null;
        return;
      }
      const now = performance.now();
      const pending = pendingLaserRef.current;
      if (pending && pending.pointerId === e.pointerId) {
        const movedPx = Math.hypot(e.clientX - pending.clientX, e.clientY - pending.clientY);
        if (movedPx < 6 && now - pending.startedAt < 75) {
          return;
        }
        if (pendingLaserTimerRef.current !== null) {
          window.clearTimeout(pendingLaserTimerRef.current);
          pendingLaserTimerRef.current = null;
        }
        pendingLaserRef.current = null;
        laserTrailRef.current.push({
          x: pending.wp.x,
          y: pending.wp.y,
          t: now,
          strokeId: pending.strokeId,
        });
      }
      const strokeId = laserStrokeIdRef.current;
      const trail = laserTrailRef.current;
      const last = trail[trail.length - 1];
      if (!last || last.strokeId !== strokeId || Math.hypot(wp.x - last.x, wp.y - last.y) >= 2.2) {
        trail.push({ x: wp.x, y: wp.y, t: now, strokeId });
        if (trail.length > 140) trail.shift();
      }
      scheduleLaserFadeLoop();
      return;
    }

    if (tool === 'eraser') {
      const nativeEvt = e.nativeEvent as PointerEvent & {
        getCoalescedEvents?: () => PointerEvent[];
      };
      const coalesced =
        typeof nativeEvt.getCoalescedEvents === 'function'
          ? nativeEvt.getCoalescedEvents()
          : null;
      const radius = eraserSizeRef.current / Math.max(1, zoomRef.current * 0.6);
      const minEraseStep = Math.max(1.5, radius * 0.22);
      const passId = erasePassIdRef.current;
      let curr = annotationsRef.current;
      let prevPt = lastEraserWorldRef.current ?? wp;
      let changed = false;

      if (coalesced && coalesced.length > 1 && curr.length > 0) {
        for (let ci = 0; ci < coalesced.length; ci++) {
          const ce = coalesced[ci];
          const subWp = clientToWorld(ce.clientX, ce.clientY);
          if (Math.hypot(subWp.x - prevPt.x, subWp.y - prevPt.y) < minEraseStep) {
            continue;
          }
          const res = applyEraserSegmentToAnnotations(
            curr,
            prevPt,
            subWp,
            radius,
            passId,
            eraseTouchedIdsRef.current
          );
          if (res.changed) {
            curr = res.next;
            changed = true;
          }
          prevPt = subWp;
        }
      }
      if (curr.length > 0 && (Math.hypot(wp.x - prevPt.x, wp.y - prevPt.y) >= 0.4 || !coalesced?.length)) {
        const res = applyEraserSegmentToAnnotations(
          curr,
          prevPt,
          wp,
          radius,
          passId,
          eraseTouchedIdsRef.current
        );
        if (res.changed) {
          curr = res.next;
          changed = true;
        }
      }
      lastEraserWorldRef.current = wp;
      eraserCursorRef.current = wp;
      if (changed) {
        annotationsRef.current = curr;
        eraseDidChangeRef.current = true;
      }
      scheduleOverlayRedraw();
      return;
    }

    const curr = draftAnnRef.current;
    if (!curr) return;
    if (curr.tool === 'pen' || curr.tool === 'highlighter') {
      const pts = curr.points ?? [];
      const last = pts[pts.length - 1];
      const minStep = Math.max(1.4, 2.2 / Math.max(0.35, getViewTransform().scale));
      if (last && Math.hypot(wp.x - last.x, wp.y - last.y) < minStep) return;
      pts.push({ ...wp, t: performance.now() });
      curr.points = pts;
      scheduleOverlayRedraw();
    } else {
      curr.end = wp;
      scheduleOverlayRedraw();
    }
  };

  const handlePointerUpOrCancel = (e: React.PointerEvent<HTMLCanvasElement>) => {
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore synthetic release errors
    }
    const wasPinchingNow = Boolean(pinchStartRef.current);
    const wasPinchGesture = wasPinchGestureRef.current;
    activePointersRef.current.delete(e.pointerId);
    if (wasPinchingNow || wasPinchGesture) {
      suppressLaserUntilRef.current = performance.now() + 240;
      if (pendingLaserTimerRef.current !== null) {
        window.clearTimeout(pendingLaserTimerRef.current);
        pendingLaserTimerRef.current = null;
      }
      pendingLaserRef.current = null;
    }
    if (activePointersRef.current.size < 2) {
      pinchStartRef.current = null;
    }
    if (tool === 'pan' && wasPinchingNow && activePointersRef.current.size === 1) {
      const remainingEntry = activePointersRef.current.entries().next().value;
      if (remainingEntry) {
        panDragStartRef.current = {
          clientX: remainingEntry[1].x,
          clientY: remainingEntry[1].y,
          panX: panRef.current.x,
          panY: panRef.current.y,
        };
        widgetPanDragRef.current = {
          pointerId: remainingEntry[0],
          startClientX: remainingEntry[1].x,
          startClientY: remainingEntry[1].y,
          origPanX: panRef.current.x,
          origPanY: panRef.current.y,
          didDrag: true,
        };
      }
      return;
    }
    if (activePointersRef.current.size === 0) {
      const wasGesture = isGestureActiveRef.current;
      isGestureActiveRef.current = false;
      wasPinchGestureRef.current = false;
      if (panDragStartRef.current) {
        panDragStartRef.current = null;
      }
      if (wasGesture) {
        scheduleRedraw();
      }
    }
    // Double-tap / double-click focal zoom in Pan mode right at tapped spot
    if (tool === 'pan' && e.type === 'pointerup' && activePointersRef.current.size === 0 && panStartClientRef.current) {
      const tapInfo = panStartClientRef.current;
      panStartClientRef.current = null;
      if (!tapInfo.moved && !wasPinchGesture) {
        const now = performance.now();
        const prev = lastTapRef.current;
        if (prev && now - prev.t < 320 && Math.hypot(e.clientX - prev.x, e.clientY - prev.y) < 32) {
          lastTapRef.current = null;
          const rect = e.currentTarget.getBoundingClientRect();
          const sx = e.clientX - rect.left;
          const sy = e.clientY - rect.top;
          if (zoomRef.current >= 1.8) {
            zoomToLevelAtScreenPoint(sx, sy, 1, true, 'immediate');
          } else {
            zoomToLevelAtScreenPoint(sx, sy, Math.max(2.2, zoomRef.current * 1.9), true, 'immediate');
          }
          return;
        }
        lastTapRef.current = { t: now, x: e.clientX, y: e.clientY };
        lastFocusWorldRef.current = clientToWorld(e.clientX, e.clientY);
      }
    } else if (activePointersRef.current.size === 0) {
      panStartClientRef.current = null;
    }
    if (activePointersRef.current.size === 0 && (wasPinchGesture || tool === 'pan')) {
      flushViewportCommit();
    }
    if (draggingMarchRef.current && e.pointerId === draggingMarchRef.current.pointerId) {
      draggingMarchRef.current = null;
      setMarching({ ...marchingRef.current });
      return;
    }
    if (tool === 'loupe' && loupePosRef.current) {
      setLoupePos(loupePosRef.current);
      scheduleOverlayRedraw();
      return;
    }
    if (draggingCaliperHandleRef.current && e.pointerId === draggingCaliperHandleRef.current.pointerId) {
      const drag = draggingCaliperHandleRef.current;
      const pre = caliperPreSnapshotRef.current;
      draggingCaliperHandleRef.current = null;
      caliperPreSnapshotRef.current = null;
      if (pre && drag.moved) {
        commitAnnotationsWithUndo(annotationsRef.current, pre);
      } else {
        scheduleOverlayRedraw();
      }
      return;
    }
    if (erasePreSnapshotRef.current) {
      const pre = erasePreSnapshotRef.current;
      erasePreSnapshotRef.current = null;
      lastEraserWorldRef.current = null;
      if (e.pointerType === 'touch' || e.type === 'pointercancel') {
        eraserCursorRef.current = null;
      }
      finalizeEraserGesture(pre);
      isDrawingRef.current = false;
      activeDrawPointerIdRef.current = null;
      return;
    }
    const curDraft = draftAnnRef.current;
    if (
      isDrawingRef.current &&
      curDraft &&
      (activeDrawPointerIdRef.current === null || e.pointerId === activeDrawPointerIdRef.current)
    ) {
      // For caliper: if user tapped to place Point A (didn't drag >= 18 screen px), pin Point A so they can tap/drag Point B!
      const { scale } = getViewTransform();
      const screenSpan =
        curDraft.start && curDraft.end
          ? Math.hypot(curDraft.end.x - curDraft.start.x, curDraft.end.y - curDraft.start.y) * scale
          : 0;
      if (curDraft.tool === 'caliper' && curDraft.start && curDraft.end && screenSpan < 18) {
        const anchor: Annotation = { ...curDraft, end: curDraft.start };
        pinnedCaliperRef.current = anchor;
        draftAnnRef.current = anchor;
        setDraftAnn(anchor);
        scheduleOverlayRedraw();
        isDrawingRef.current = false;
        activeDrawPointerIdRef.current = null;
        return;
      }

      const releaseMs = performance.now();
      const strokeStartMs = strokeStartMsRef.current ?? undefined;
      strokeStartMsRef.current = null;

      let finished: Annotation =
        curDraft.points
          ? { ...curDraft, points: curDraft.points.map(({ x, y }) => ({ x, y })) }
          : { ...curDraft };

      if (
        strokeAssistRef.current &&
        curDraft.tool === 'pen' &&
        curDraft.points &&
        curDraft.points.length >= 3
      ) {
        const nowMs = Date.now();
        const beautified = beautifyFreehandStroke(curDraft.points, {
          tool: 'pen',
          viewScale: scale,
          recentStrokes: recentStrokeHintsRef.current,
          nowMs,
          strokeStartMs,
          releaseMs,
        });
        if (!beautified.isShading && beautified.label) {
          finished = { ...curDraft, points: beautified.points.map(({ x, y }) => ({ x, y })) };
          triggerStrokeFeedback(beautified.label, beautified.kind);
        }
        const pts = curDraft.points;
        recentStrokeHintsRef.current = [
          ...recentStrokeHintsRef.current.slice(-13),
          {
            bbox: beautified.bbox,
            timestamp: nowMs,
            kind: beautified.kind,
            tool: 'pen',
            start: { x: pts[0].x, y: pts[0].y },
            end: { x: pts[pts.length - 1].x, y: pts[pts.length - 1].y },
            isShading: beautified.isShading,
          },
        ];
      }

      draftAnnRef.current = null;
      setDraftAnn((prev) => (prev === null ? prev : null));
      commitAnnotationsWithUndo([...annotationsRef.current, finished]);
    }
    if (pendingLaserRef.current?.pointerId === e.pointerId) {
      const pending = pendingLaserRef.current;
      pendingLaserRef.current = null;
      if (pendingLaserTimerRef.current !== null) {
        window.clearTimeout(pendingLaserTimerRef.current);
        pendingLaserTimerRef.current = null;
      }
      if (
        e.type === 'pointerup' &&
        tool === 'laser' &&
        !wasPinchingNow &&
        !wasPinchGesture &&
        activePointersRef.current.size === 0 &&
        performance.now() >= suppressLaserUntilRef.current
      ) {
        laserTrailRef.current.push({
          x: pending.wp.x,
          y: pending.wp.y,
          t: performance.now(),
          strokeId: pending.strokeId,
        });
        if (laserTrailRef.current.length > 140) {
          laserTrailRef.current.shift();
        }
        scheduleLaserFadeLoop();
      }
    }
    if (e.pointerId === laserPointerIdRef.current || activePointersRef.current.size === 0) {
      laserPointerIdRef.current = null;
    }
    if (e.pointerId === activeDrawPointerIdRef.current || activePointersRef.current.size === 0) {
      activeDrawPointerIdRef.current = null;
      isDrawingRef.current = false;
      strokeStartMsRef.current = null;
    }
  };

  const commitPendingText = () => {
    const trimmed = pendingTextValue.trim();
    if (pendingTextPt && trimmed) {
      const newAnn: Annotation = {
        id: `txt_${Date.now()}`,
        tool: 'text',
        color: inkColor,
        width: strokeWidth,
        start: pendingTextPt,
        text: trimmed,
      };
      commitAnnotationsWithUndo([...annotationsRef.current, newAnn]);
    }
    setPendingTextPt(null);
    setPendingTextValue('');
  };

  const handleClearAll = () => {
    if (!confirmClear) {
      setConfirmClear(true);
      if (confirmClearTimerRef.current !== null) {
        window.clearTimeout(confirmClearTimerRef.current);
      }
      confirmClearTimerRef.current = window.setTimeout(() => {
        setConfirmClear(false);
        confirmClearTimerRef.current = null;
      }, 3200);
      return;
    }
    if (confirmClearTimerRef.current !== null) {
      window.clearTimeout(confirmClearTimerRef.current);
      confirmClearTimerRef.current = null;
    }
    pinnedCaliperRef.current = null;
    draftAnnRef.current = null;
    setDraftAnn(null);
    if (annotationsRef.current.length > 0) {
      commitAnnotationsWithUndo([]);
    }
    setConfirmClear(false);
  };

  const handleExportBoardPng = async () => {
    const bg = bgCanvasRef.current;
    if (!bg) return;
    if (uiSoundEnabled) {
      playCaptureShutterSound();
    }

    // Expand export bounds automatically if user wrote notes on the surrounding white board
    let minX = 0;
    let minY = 0;
    let maxX = WORLD_W;
    let maxY = WORLD_H;
    const expand = (x: number, y: number, pad = 48) => {
      if (x - pad < minX) minX = x - pad;
      if (y - pad < minY) minY = y - pad;
      if (x + pad > maxX) maxX = x + pad;
      if (y + pad > maxY) maxY = y + pad;
    };
    annotations.forEach((a) => {
      a.points?.forEach((p) => expand(p.x, p.y, 40));
      if (a.start) expand(a.start.x, a.start.y, a.tool === 'text' ? 220 : 60);
      if (a.end) expand(a.end.x, a.end.y, 60);
    });

    const trimmedQuestion = showQuestion ? questionText.trim() : '';
    const hasQuestion = Boolean(trimmedQuestion);
    const rawW = Math.ceil(maxX - minX);
    let questionLines: string[] = [];
    let questionBarH = 0;
    const questionFont = '700 20px "IBM Plex Mono", sans-serif';
    if (hasQuestion) {
      const measureCtx = document.createElement('canvas').getContext('2d');
      const maxLineW = Math.max(240, rawW - 56);
      if (measureCtx) {
        measureCtx.font = questionFont;
        const paragraphs = trimmedQuestion.split(/\r?\n/);
        for (const para of paragraphs) {
          const words = para.trim().split(/\s+/).filter(Boolean);
          if (words.length === 0) {
            questionLines.push('');
            continue;
          }
          let line = words[0];
          for (let wi = 1; wi < words.length; wi++) {
            const candidate = `${line} ${words[wi]}`;
            if (measureCtx.measureText(candidate).width <= maxLineW) {
              line = candidate;
            } else {
              questionLines.push(line);
              line = words[wi];
            }
          }
          questionLines.push(line);
        }
      } else {
        questionLines = [trimmedQuestion];
      }
      if (questionLines.length === 0) {
        questionLines = [trimmedQuestion];
      }
      questionBarH = questionLines.length * 28 + 26;
      maxY += questionBarH + 4;
    }

    // Export at 2x HD sharpness, or up to native raster image density (capped at 4096px for safe mobile memory)
    const rawH = Math.ceil(maxY - minY);
    const exportSpec = currentBgSpecRef.current;
    const exportRasterImg =
      exportSpec &&
      isRasterPlateKind(exportSpec.bgKind) &&
      loadedImageRef.current &&
      loadedImageRef.current.naturalWidth > 0
        ? loadedImageRef.current
        : null;
    let desiredScale = BG_SCALE;
    if (exportRasterImg) {
      const { dw } = getRasterPlateLayout(exportRasterImg);
      if (dw > 0) {
        desiredScale = Math.max(BG_SCALE, exportRasterImg.naturalWidth / dw);
      }
    }
    const maxDim = exportRasterImg ? 4096 : 3840;
    const scaleOut = Math.min(desiredScale, maxDim / Math.max(rawW, rawH));

    const exportCanvas = document.createElement('canvas');
    exportCanvas.width = Math.max(1, Math.round(rawW * scaleOut));
    exportCanvas.height = Math.max(1, Math.round(rawH * scaleOut));
    const ctx = exportCanvas.getContext('2d');
    if (!ctx) return;

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, exportCanvas.width, exportCanvas.height);

    ctx.save();
    ctx.scale(scaleOut, scaleOut);
    ctx.translate(-minX, -minY);
    if (exportRasterImg && exportSpec) {
      ctx.fillStyle = '#080E1A';
      ctx.fillRect(0, 0, WORLD_W, WORLD_H);
      const { dx, dy, dw, dh } = getRasterPlateLayout(exportRasterImg);
      ctx.drawImage(exportRasterImg, dx, dy, dw, dh);
      ctx.font = '600 16px "IBM Plex Mono", monospace';
      ctx.fillStyle = 'rgba(207, 224, 217, 0.78)';
      ctx.fillText(getRasterPlateCaption(exportSpec), 24, 34);
    } else {
      ctx.drawImage(bg, 0, 0, WORLD_W, WORLD_H);
    }
    if (
      liveSimActiveRef.current &&
      currentBgSpecRef.current &&
      (currentBgSpecRef.current.bgKind === 'ecg_strip' ||
        currentBgSpecRef.current.bgKind === 'ecg_12lead')
    ) {
      drawLiveEcgTracesToCtx(
        ctx,
        currentBgSpecRef.current,
        liveSimTimeRef.current,
        false,
        evalLiveSample
      );
    }
    if (currentBgSpecRef.current) {
      renderBoardTracingOverlay(ctx, currentBgSpecRef.current, 1.0, undefined, true);
    }
    for (let i = 0; i < annotations.length; i++) {
      renderAnnotationToCtx(ctx, annotations[i], activePxPerMm, 1.0);
    }
    if (hasQuestion) {
      const barY = maxY - questionBarH;
      ctx.fillStyle = 'rgba(10, 18, 16, 0.92)';
      ctx.fillRect(minX, barY, rawW, questionBarH);
      ctx.fillStyle = '#38BDF8';
      ctx.font = questionFont;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const lineStep = 28;
      const firstLineY = barY + (questionBarH - (questionLines.length - 1) * lineStep) / 2;
      for (let li = 0; li < questionLines.length; li++) {
        ctx.fillText(
          questionLines[li],
          minX + rawW / 2,
          firstLineY + li * lineStep,
          Math.max(240, rawW - 56)
        );
      }
    }
    ctx.restore();

    const dataUrl = exportCanvas.toDataURL('image/png');
    const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    const res = await savePngDataUrl(dataUrl, `ECG-Pizarra-${stamp}.png`);
    const widgetNote =
      pinnedWidgetsRef.current.length > 0
        ? ' (Nota: las tarjetas flotantes ancladas no se incluyen en el PNG)'
        : '';
    showStatus(`${res.message}${widgetNote}`, 4200);
  };

  const handleUploadCustomImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setLiveSimActive(false);
        setLiveSimRunning(false);
        setCustomImageUrl(reader.result);
        setCustomImageName(file.name.replace(/\.[^.]+$/, ''));
        setBgKind('custom_image');
        setPickerOpen(false);
        resetView();
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const clearBoardContentRefsAndState = useCallback(() => {
    if (confirmClearTimerRef.current !== null) {
      window.clearTimeout(confirmClearTimerRef.current);
      confirmClearTimerRef.current = null;
    }
    pinnedCaliperRef.current = null;
    draggingMarchRef.current = null;
    draggingCaliperHandleRef.current = null;
    erasePreSnapshotRef.current = null;
    eraseDidChangeRef.current = false;
    eraseTouchedIdsRef.current.clear();
    draftAnnRef.current = null;
    setDraftAnn(null);
    annotationsRef.current = [];
    erasedStrokeBitmapCache.clear();
    undoSnapshotsRef.current = [];
    redoSnapshotsRef.current = [];
    recentStrokeHintsRef.current = [];
    setAnnotations([]);
    setUndoSnapshots([]);
    setRedoSnapshots([]);
    setPendingTextPt(null);
    setPendingTextValue('');
    setConfirmClear(false);
    setMarching((prev) => (prev.active ? { ...prev, active: false } : prev));
    setLoupePinned(false);
    loupePosRef.current = null;
    setLoupePos(null);
    pinnedWidgetsRef.current = [];
    setPinnedWidgets([]);
    setShowQuestion(false);
    setEditingQuestion(false);
    setActiveClassDeck(null);
    setActiveSlideIdx(0);
    setShowTeacherNotes(false);
    if (slideAutoOpenedRefPanelRef.current) {
      setRefPanelOpen(false);
      slideAutoOpenedRefPanelRef.current = false;
    }
  }, []);

  const handleNewBlankCanvas = () => {
    setLiveSimActive(false);
    setLiveSimRunning(false);
    clearBoardContentRefsAndState();
    loadedImageRef.current = null;
    setCustomImageUrl(null);
    setCustomImageName('Imagen clínica');
    setBgKind('blank_white');
    if (inkColor.toUpperCase() === '#F8FAFC') {
      setInkColor('#0F172A');
    }
    resetView();
    showStatus('Nuevo lienzo blanco listo para dibujar.', 2600);
  };

  const handleLoadFromSimulator = () => {
    const { ecgParams: liveParams, monitorSettings: liveMonitor } = useAppStore.getState();
    const def = getRhythmById(liveParams.rhythmId);
    const params: EcgParameters = { ...DEFAULT_ECG_PARAMS, ...liveParams };
    const hr = Math.max(20, getDisplayedHeartRate(params) ?? params.heartRate);
    const rrSec = 60 / hr;
    const qtc = Math.round(params.qtIntervalMs / Math.sqrt(rrSec));
    const nextLead = liveMonitor.activeLead ?? 'II';
    const nextTheme = liveMonitor.displayTheme ?? 'monitor';
    const targetBg: 'ecg_strip' | 'ecg_12lead' = bgKind === 'ecg_12lead' ? 'ecg_12lead' : 'ecg_strip';

    clearBoardContentRefsAndState();
    loadedImageRef.current = null;
    setCustomImageUrl(null);
    setCustomImageName('Imagen clínica');
    setEcgSource({
      title: def.name,
      subtitle: `${def.category} · Trazo del Simulador`,
      params,
      findings: def.characteristics.slice(0, 3),
      prLabel: params.pWaveMv <= 0.01 ? 'No medible' : `${Math.round(params.prIntervalMs)} ms`,
      qrsLabel: `${Math.round(params.qrsDurationMs)} ms`,
      qtcLabel: `${qtc} ms`,
      sourceKind: 'simulator',
    });
    setSelectedLead(nextLead);
    setBoardTheme(nextTheme);
    setBgKind(targetBg);
    liveSimTimeRef.current = targetBg === 'ecg_12lead' ? 10.3 : 6.2;
    setLiveSimActive(true);
    setLiveSimRunning(true);
    setBlindMode(true);
    setRevealed(false);
    resetView();
    showStatus(
      `Simulador en movimiento cargado (Deriv. ${nextLead}). Usa "Pausar" para congelar y medir.`,
      3400
    );
  };

  const handleToggleLiveSimMotion = () => {
    if (bgKind !== 'ecg_strip' && bgKind !== 'ecg_12lead') return;
    if (!liveSimActive) {
      liveSimTimeRef.current = bgKind === 'ecg_12lead' ? 10.3 : 6.2;
      setLiveSimActive(true);
      setLiveSimRunning(true);
    } else if (liveSimRunning) {
      setLiveSimRunning(false);
    } else {
      setLiveSimRunning(true);
    }
  };

  const handleRemoveCurrentImage = () => {
    setLiveSimActive(false);
    setLiveSimRunning(false);
    clearBoardContentRefsAndState();
    loadedImageRef.current = null;
    setCustomImageUrl(null);
    setCustomImageName('Imagen clínica');
    setBgKind('empty');
    if (inkColor.toUpperCase() === '#F8FAFC') {
      setInkColor('#0F172A');
    }
    resetView();
    showStatus('Imagen actual y contenido quitados.', 2600);
  };

  // Search filters for background picker
  const filteredBase124 = useMemo(() => {
    const q = pickerQuery.trim().toLowerCase();
    if (!q) return RHYTHM_CATALOG;
    return RHYTHM_CATALOG.filter(
      (r) =>
        r.name.toLowerCase().includes(q) ||
        r.category.toLowerCase().includes(q) ||
        r.physiologicalExplanation.toLowerCase().includes(q) ||
        r.characteristics.some((c) => c.toLowerCase().includes(q))
    );
  }, [pickerQuery]);

  const filteredArchive500 = useMemo(() => {
    const q = pickerQuery.trim().toLowerCase();
    if (!q) return ECG_500_CATALOG_ORDERED.slice(0, 80);
    return ECG_500_CATALOG_ORDERED.filter(
      (r) =>
        r.diagnosisName.toLowerCase().includes(q) ||
        r.categoryLabel.toLowerCase().includes(q) ||
        r.id.toLowerCase().includes(q)
    ).slice(0, 80);
  }, [pickerQuery]);

  const isEcgBg = bgKind === 'ecg_strip' || bgKind === 'ecg_12lead';

  const loadRandomBasicClassroomRhythm = (statusText: string) => {
    const targetIs12Lead = bgKind === 'ecg_12lead';
    const poolIds = getWhiteboardBasicRhythmIds(targetIs12Lead);
    if (poolIds.length === 0) return;

    let pickedId = poolIds[Math.floor(Math.random() * poolIds.length)];
    let pick = getRhythmById(pickedId);
    for (let tries = 0; tries < 8 && pick.name === ecgSource.title; tries++) {
      pickedId = poolIds[Math.floor(Math.random() * poolIds.length)];
      pick = getRhythmById(pickedId);
    }

    const params: EcgParameters = {
      ...DEFAULT_ECG_PARAMS,
      ...pick.defaultParams,
      rhythmId: pick.id,
    };
    const isArrestFlatOrChaotic = pick.id === 'vfib' || pick.id === 'asystole' || params.heartRate === 0;
    const displayedHr = getDisplayedHeartRate(params) ?? params.heartRate;
    const hr = Math.max(25, displayedHr);
    const rrSec = 60 / hr;
    const qtc = Math.round(params.qtIntervalMs / Math.sqrt(rrSec));

    setEcgSource({
      title: pick.name,
      subtitle: `${pick.category} · Ritmo básico de clase`,
      params,
      findings: pick.characteristics.slice(0, 3),
      prLabel:
        isArrestFlatOrChaotic || params.pWaveMv <= 0.01
          ? 'No medible'
          : pick.id === 'avb_3'
            ? 'Variable (Disociación AV)'
            : `${Math.round(params.prIntervalMs)} ms`,
      qrsLabel: isArrestFlatOrChaotic ? 'Ausente' : `${Math.round(params.qrsDurationMs)} ms`,
      qtcLabel: isArrestFlatOrChaotic ? 'No medible' : `${qtc} ms`,
      sourceKind: 'base',
    });
    if (!isEcgBg) setBgKind('ecg_strip');
    if (liveSimActive) {
      liveSimTimeRef.current = targetIs12Lead ? 10.3 : 6.2;
      setLiveSimRunning(true);
    } else {
      setLiveSimActive(false);
      setLiveSimRunning(false);
    }
    setBlindMode(true);
    setRevealed(false);
    pinnedCaliperRef.current = null;
    draggingMarchRef.current = null;
    draggingCaliperHandleRef.current = null;
    erasePreSnapshotRef.current = null;
    eraseDidChangeRef.current = false;
    eraseTouchedIdsRef.current.clear();
    draftAnnRef.current = null;
    setDraftAnn(null);
    undoSnapshotsRef.current = [];
    redoSnapshotsRef.current = [];
    annotationsRef.current = [];
    setAnnotations([]);
    setUndoSnapshots([]);
    setRedoSnapshots([]);
    setConfirmClear(false);
    resetView();
    showStatus(statusText);
  };

  const handleLoadRandomCase = () => {
    loadRandomBasicClassroomRhythm(
      'Ritmo básico aleatorio cargado en modo ciego. Toca "Revelar" para mostrar el diagnóstico.'
    );
  };

  const handleLoadRandomBasicCase = () => {
    loadRandomBasicClassroomRhythm(
      'Ritmo básico aleatorio cargado en modo ciego. Toca "Revelar" para mostrar el diagnóstico.'
    );
  };

  const saveCurrentSlideToMemory = useCallback(
    (deck: WhiteboardClassDeck | null, slideIdx: number) => {
      if (!deck) return;
      const currSlide = deck.slides[slideIdx];
      if (!currSlide) return;
      slideSessionMemory.set(`${deck.id}::${currSlide.id}`, {
        annotations: [...annotationsRef.current],
        undoSnapshots: [...undoSnapshotsRef.current],
        redoSnapshots: [...redoSnapshotsRef.current],
        zoom: zoomRef.current,
        pan: { ...panRef.current },
        lastFocusWorld: lastFocusWorldRef.current ? { ...lastFocusWorldRef.current } : null,
        revealed: revealedRef.current,
      });
    },
    []
  );

  // Apply a prepared interactive class slide to the whiteboard (preserving prior zoom, pan & ink per slide)
  const applyClassSlide = useCallback(
    (deckId: string, slide: WhiteboardClassSlide, forceBlind: boolean) => {
      setLiveSimActive(false);
      setLiveSimRunning(false);
      if (slide.rhythmId && (slide.bgKind === 'ecg_strip' || slide.bgKind === 'ecg_12lead')) {
        const rhythm = getRhythmById(slide.rhythmId);
        if (rhythm) {
          const params: EcgParameters = {
            ...DEFAULT_ECG_PARAMS,
            ...rhythm.defaultParams,
            rhythmId: rhythm.id,
          };
          const hr = Math.max(20, getDisplayedHeartRate(params) ?? params.heartRate);
          const rrSec = 60 / hr;
          const qtc = Math.round(params.qtIntervalMs / Math.sqrt(rrSec));
          setEcgSource({
            title: rhythm.name,
            subtitle: rhythm.category,
            params,
            findings: rhythm.characteristics.slice(0, 3),
            prLabel:
              params.pWaveMv <= 0.01 ? 'No medible' : `${Math.round(params.prIntervalMs)} ms`,
            qrsLabel: `${Math.round(params.qrsDurationMs)} ms`,
            qtcLabel: `${qtc} ms`,
            sourceKind: 'base',
          });
        }
      }

      setBgKind(slide.bgKind);
      if (slide.lead) setSelectedLead(slide.lead);
      if (slide.theme) setBoardTheme(slide.theme);

      const saved = slideSessionMemory.get(`${deckId}::${slide.id}`);
      const shouldBlind =
        slide.bgKind === 'ecg_strip' || slide.bgKind === 'ecg_12lead';
      setBlindMode(shouldBlind);
      setRevealed(saved ? saved.revealed : false);

      if (slide.question && slide.question.trim()) {
        setQuestionText(slide.question);
        setShowQuestion(true);
        setEditingQuestion(false);
      } else {
        setShowQuestion(false);
        setEditingQuestion(false);
      }

      if (slide.openRefPanel) {
        setRefPanelTab(slide.openRefPanel.tab);
        if (slide.openRefPanel.criteriaCategory) {
          setRefPanelCategory(slide.openRefPanel.criteriaCategory);
        }
        setRefPanelOpen(true);
        slideAutoOpenedRefPanelRef.current = true;
      } else if (slideAutoOpenedRefPanelRef.current) {
        setRefPanelOpen(false);
        slideAutoOpenedRefPanelRef.current = false;
      }

      if (slide.autoMarching) {
        const pxPerMm = slide.bgKind === 'ecg_12lead' ? 5.4 : 9.4;
        const defaultSpan = Math.round(pxPerMm * 20);
        setMarching({
          active: true,
          x1: Math.round(WORLD_W / 2 - defaultSpan / 2),
          x2: Math.round(WORLD_W / 2 + defaultSpan / 2),
          y: slide.bgKind === 'ecg_12lead' ? 760 : 380,
          mode: slide.autoMarching,
          locked: false,
          showGhostSteps: true,
        });
      } else {
        setMarching((prev) => (prev.active ? { ...prev, active: false } : prev));
      }

      pinnedCaliperRef.current = null;
      draggingMarchRef.current = null;
      draggingCaliperHandleRef.current = null;
      erasePreSnapshotRef.current = null;
      eraseDidChangeRef.current = false;
      eraseTouchedIdsRef.current.clear();
      draftAnnRef.current = null;
      setDraftAnn(null);
      const nextAnns = saved ? [...saved.annotations] : [];
      const nextUndo = saved ? [...saved.undoSnapshots] : [];
      const nextRedo = saved ? [...saved.redoSnapshots] : [];
      annotationsRef.current = nextAnns;
      undoSnapshotsRef.current = nextUndo;
      redoSnapshotsRef.current = nextRedo;
      setUndoSnapshots(nextUndo);
      setRedoSnapshots(nextRedo);
      setConfirmClear(false);
      setAnnotations(nextAnns);

      const nextZoom = saved ? saved.zoom : 1;
      const nextPan = saved ? { ...saved.pan } : { x: 0, y: 0 };
      lastFocusWorldRef.current = saved?.lastFocusWorld ? { ...saved.lastFocusWorld } : null;
      zoomRef.current = nextZoom;
      panRef.current = nextPan;
      if (viewportCommitTimerRef.current !== null) {
        window.clearTimeout(viewportCommitTimerRef.current);
        viewportCommitTimerRef.current = null;
      }
      setZoom(nextZoom);
      setPan(nextPan);
      syncInteractiveDomFromRefs();
      scheduleRedraw();
    },
    [scheduleRedraw, syncInteractiveDomFromRefs]
  );

  const handleLaunchClass = useCallback(
    (
      deck: WhiteboardClassDeck,
      startIndex = 0,
      forceBlind = false,
      resetDeckSession = false
    ) => {
      if (resetDeckSession) {
        const prefix = `${deck.id}::`;
        for (const key of Array.from(slideSessionMemory.keys())) {
          if (key.startsWith(prefix)) {
            slideSessionMemory.delete(key);
          }
        }
      } else if (activeClassDeck) {
        saveCurrentSlideToMemory(activeClassDeck, activeSlideIdx);
      }
      const clampedIdx = Math.max(0, Math.min(deck.slides.length - 1, startIndex));
      setActiveClassDeck(deck);
      setActiveSlideIdx(clampedIdx);
      setClassForceBlind(forceBlind);
      setShowTeacherNotes(false);
      const targetSlide = deck.slides[clampedIdx];
      if (targetSlide) {
        applyClassSlide(deck.id, targetSlide, forceBlind);
        showStatus(`Clase iniciada: ${deck.title} (${clampedIdx + 1}/${deck.slides.length})`, 3200);
      }
    },
    [activeClassDeck, activeSlideIdx, applyClassSlide, saveCurrentSlideToMemory, showStatus]
  );

  const handleGoToClassSlide = useCallback(
    (nextIdx: number) => {
      if (!activeClassDeck) return;
      if (nextIdx < 0 || nextIdx >= activeClassDeck.slides.length) return;
      saveCurrentSlideToMemory(activeClassDeck, activeSlideIdx);
      setActiveSlideIdx(nextIdx);
      const nextSlide = activeClassDeck.slides[nextIdx];
      if (nextSlide) {
        applyClassSlide(activeClassDeck.id, nextSlide, classForceBlind);
      }
    },
    [activeClassDeck, activeSlideIdx, applyClassSlide, classForceBlind, saveCurrentSlideToMemory]
  );

  keyboardDepsRef.current = {
    fullscreen,
    liveFocusMode,
    measuresOpen,
    pickerOpen,
    classesModalOpen,
    pendingTextPt,
    confirmClear,
    loupePinned,
    activeClassDeck,
    activeSlideIdx,
    goToSlide: handleGoToClassSlide,
  };

  const handleExitClass = () => {
    saveCurrentSlideToMemory(activeClassDeck, activeSlideIdx);
    setActiveClassDeck(null);
    setActiveSlideIdx(0);
    setShowTeacherNotes(false);
    if (slideAutoOpenedRefPanelRef.current) {
      setRefPanelOpen(false);
      slideAutoOpenedRefPanelRef.current = false;
    }
  };

  // Drag handler for horizontal/vertical sliding split pane divider (uses sync ref for instant touch response)
  const isDraggingSplitRef = useRef<boolean>(false);

  const handleSplitDividerPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic capture errors
    }
    isDraggingSplitRef.current = true;
    setIsDraggingSplit(true);
  };

  const handleSplitDividerPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingSplitRef.current || !splitContainerRef.current) return;
    e.preventDefault();
    e.stopPropagation();
    const rect = splitContainerRef.current.getBoundingClientRect();
    if (isPortraitSplit) {
      if (rect.height <= 0) return;
      const panelHeightPx = rect.bottom - e.clientY;
      const nextPct = Math.max(12, Math.min(78, Math.round((panelHeightPx / rect.height) * 100)));
      refPanelPercentRef.current = nextPct;
      setRefPanelPercent(nextPct);
    } else {
      if (rect.width <= 0) return;
      const panelWidthPx = rect.right - e.clientX;
      const nextPct = Math.max(12, Math.min(82, Math.round((panelWidthPx / rect.width) * 100)));
      refPanelPercentRef.current = nextPct;
      setRefPanelPercent(nextPct);
    }
  };

  const handleSplitDividerPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingSplitRef.current) return;
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore synthetic release errors
    }
    isDraggingSplitRef.current = false;
    setIsDraggingSplit(false);
    // Natural swipe-to-close if dragged almost all the way out (outside state updater for React 19 purity)
    const curr = refPanelPercentRef.current;
    if (curr < 18) {
      slideAutoOpenedRefPanelRef.current = false;
      setRefPanelOpen(false);
      refPanelPercentRef.current = 38;
      setRefPanelPercent(38);
    } else {
      const clamped = Math.max(24, Math.min(80, curr));
      refPanelPercentRef.current = clamped;
      setRefPanelPercent(clamped);
    }
  };

  const selectTool = (next: DrawTool) => {
    // Tapping an already active tool a second time disables it and returns to hand drag ('pan')
    if (next !== 'pan' && tool === next) {
      if (next === 'loupe') {
        setLoupePinned(false);
        loupePosRef.current = null;
        setLoupePos(null);
      }
      if (next === 'march') {
        setMarching((prev) => ({ ...prev, active: false }));
      }
      if (next === 'caliper' && pinnedCaliperRef.current) {
        pinnedCaliperRef.current = null;
        draftAnnRef.current = null;
        setDraftAnn(null);
      }
      if (next === 'eraser') {
        eraserCursorRef.current = null;
        lastEraserWorldRef.current = null;
        scheduleOverlayRedraw();
      }
      setTool('pan');
      return;
    }

    setTool(next);
    if (next === 'march' && !marching.active) {
      const defaultSpan = activePxPerMm ? Math.round(activePxPerMm * 20) : 180; // ~800 ms (75 lpm)
      setMarching((prev) => ({
        ...prev,
        active: true,
        x1: Math.round(WORLD_W / 2 - defaultSpan / 2),
        x2: Math.round(WORLD_W / 2 + defaultSpan / 2),
        y: bgKind === 'ecg_12lead' ? 760 : 380,
      }));
    }
    if (next !== 'loupe' && !loupePinned) {
      loupePosRef.current = null;
      setLoupePos(null);
    }
    if (next !== 'caliper' && pinnedCaliperRef.current) {
      pinnedCaliperRef.current = null;
      draftAnnRef.current = null;
      setDraftAnn(null);
    }
    if (next !== 'eraser') {
      eraserCursorRef.current = null;
      lastEraserWorldRef.current = null;
      scheduleOverlayRedraw();
    }
  };

  const handleSelectBoardBgFromPanel = useCallback(
    (kind: 'atlas_electrodes' | 'atlas_conduction' | 'atlas_hexaxial' | 'upload') => {
      if (kind === 'upload') {
        fileInputRef.current?.click();
        return;
      }
      setBgKind(kind);
      setLiveSimActive(false);
      setLiveSimRunning(false);
      setRefPanelOpen(false);
      slideAutoOpenedRefPanelRef.current = false;
      resetView();
    },
    [resetView]
  );

  const handleSelectPlateBg = useCallback(
    (plateKey: string) => {
      const src = getPlateImageSrc(plateKey);
      if (!src) return;
      const plate = getBibliographyPlateByKey(plateKey);
      const label = plate?.title ?? 'Lámina médica HD';
      setCustomImageUrl(src);
      setCustomImageName(label);
      setBgKind('custom_image');
      setLiveSimActive(false);
      setLiveSimRunning(false);
      setRefPanelOpen(false);
      slideAutoOpenedRefPanelRef.current = false;
      resetView();
      showStatus(`Fondo activo: "${label}". Ya puedes dibujar y anotar encima.`, 3200);
    },
    [resetView, showStatus]
  );

  // Automatically open any HD plate sent directly from Bibliografía / Atlas Visual
  useEffect(() => {
    if (!pendingWhiteboardPlate) return;
    const { plateKey, mode } = pendingWhiteboardPlate;
    const plate = getBibliographyPlateByKey(plateKey);
    if (mode === 'background') {
      handleSelectPlateBg(plateKey);
    } else {
      handlePinWidgetToBoard({
        kind: 'hd_plate',
        title: plate?.title ?? 'Lámina médica HD',
        plateKey,
      });
    }
    clearPendingWhiteboardPlate();
  }, [
    pendingWhiteboardPlate,
    handleSelectPlateBg,
    handlePinWidgetToBoard,
    clearPendingWhiteboardPlate,
  ]);

  const stepMarching = (direction: -1 | 1) => {
    setMarching((prev) => {
      const span = Math.abs(prev.x2 - prev.x1);
      if (span < 4) return prev;
      const delta = span * direction;
      return { ...prev, x1: prev.x1 + delta, x2: prev.x2 + delta };
    });
  };

  const marchingReadout = useMemo(() => {
    const span = Math.abs(marching.x2 - marching.x1);
    if (!activePxPerMm || activePxPerMm <= 0) {
      return `${Math.round(span)} px`;
    }
    const mm = span / activePxPerMm;
    const ms = Math.round(mm * 40);
    const bpm = ms >= 160 && ms <= 2500 ? ` · ${Math.round(60000 / ms)} lpm` : '';
    return `${ms} ms · ${mm.toFixed(1)} mm${bpm}`;
  }, [marching.x1, marching.x2, activePxPerMm]);

  const toolsMeta: Array<{
    id: DrawTool;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'pen', label: 'Lápiz', icon: PenTool },
    { id: 'pan', label: 'Mover', icon: Hand },
    { id: 'eraser', label: 'Borrar', icon: Eraser },
    { id: 'laser', label: 'Láser', icon: Radio },
    { id: 'loupe', label: 'Lupa', icon: Search },
    { id: 'march', label: 'Compás', icon: MoveHorizontal },
    { id: 'highlighter', label: 'Resaltar', icon: Highlighter },
    { id: 'arrow', label: 'Flecha', icon: ArrowUpRight },
    { id: 'circle', label: 'Círculo', icon: Circle },
    { id: 'caliper', label: 'Regla', icon: Ruler },
    { id: 'text', label: 'Texto', icon: Type },
  ];

  const isViewMoved =
    Math.abs(zoom - 1) > 0.02 || Math.abs(pan.x) > 4 || Math.abs(pan.y) > 4;

  const shellClasses = fullscreen
    ? 'fixed inset-0 z-50 w-full max-w-full h-[100dvh] bg-[#0B1220] flex flex-col overflow-x-hidden pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)]'
    : 'w-full max-w-full min-w-0 space-y-2.5 flex flex-col';

  const isLiveFocus = fullscreen && liveFocusMode;

  const isBoardCompletelyEmpty =
    bgKind === 'empty' &&
    annotations.length === 0 &&
    !draftAnn &&
    pinnedWidgets.length === 0 &&
    !showQuestion &&
    !marching.active;

  return (
    <div className={shellClasses}>
      {/* Top Clinical Bar (Pizarra) */}
      {!isLiveFocus && (
      <div
        className={`w-full max-w-full min-w-0 border border-[#24344D] bg-[#0F172A] overflow-hidden shadow-sm shrink-0 ${
          fullscreen ? 'rounded-none border-x-0 border-t-0' : 'rounded-xl'
        }`}
      >
        {/* Tier 1: Active Case / Canvas Identity + Source & Canvas Actions */}
        <div className="px-3 py-2 bg-[#152238] border-b border-[#24344D]/85 flex flex-col xl:flex-row xl:items-center xl:justify-between gap-2 min-w-0">
          {/* Active Canvas Identity & Telemetry */}
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              aria-hidden="true"
              className="w-8 h-8 rounded-lg bg-[#0B1220] border border-[#24344D] flex items-center justify-center shrink-0 text-[#38BDF8]"
            >
              {isEcgBg ? (
                <Activity className="w-4 h-4" />
              ) : bgKind === 'blank_white' ? (
                <FilePlus2 className="w-4 h-4 text-[#EDF4FC]" />
              ) : bgKind === 'empty' ? (
                <ImageOff className="w-4 h-4 text-[#889DBB]" />
              ) : bgKind === 'blank_grid' ? (
                <Grid className="w-4 h-4" />
              ) : (
                <ImageIcon className="w-4 h-4" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-start sm:items-center gap-2 min-w-0">
                <div className="flex-1 min-w-0 text-xs sm:text-[13px] font-semibold text-[#EDF4FC] leading-snug break-words">
                  {isEcgBg
                    ? blindMode && !revealed
                      ? 'Caso clínico oculto'
                      : ecgSource.title
                    : bgKind === 'blank_white'
                      ? 'Lienzo blanco'
                      : bgKind === 'empty'
                        ? 'Sin imagen ni lienzo activo'
                        : bgKind === 'blank_grid'
                          ? 'Papel milimetrado en blanco'
                          : bgKind === 'atlas_electrodes'
                            ? 'Lámina: Electrodos (12 Deriv.)'
                            : bgKind === 'atlas_conduction'
                              ? 'Lámina: Sistema de Conducción'
                              : bgKind === 'atlas_hexaxial'
                                ? 'Lámina: Sistema Hexaxial (Bailey)'
                                : customImageName}
                </div>
                {isEcgBg && liveSimActive && (
                  <span
                    className={`hidden sm:inline-flex items-center px-1.5 py-0.5 rounded border text-[10px] font-mono-tabular font-semibold shrink-0 ${
                      liveSimRunning
                        ? 'bg-[#38BDF8]/15 border-[#38BDF8]/60 text-[#38BDF8]'
                        : 'bg-[#E5B85C]/15 border-[#E5B85C]/60 text-[#E5B85C]'
                    }`}
                  >
                    {liveSimRunning ? 'EN VIVO' : 'PAUSADO'}
                  </span>
                )}
              </div>
              <div className="text-[10.5px] font-mono-tabular text-[#889DBB] leading-snug">
                Pizarra Clínica · Zoom{' '}
                <span ref={zoomBadgeHeaderRef} className="text-[#BAE6FD] font-semibold">
                  {Math.round(zoom * 100)}%
                </span>
                {isEcgBg && (
                  <span className="hidden sm:inline">
                    {' · '}
                    {bgKind === 'ecg_12lead' ? '12 Derivaciones' : `Deriv. ${selectedLead} (6 s)`}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Canvas & Source Action Groups (Horizontally Scrollable Strip) */}
          <div className="flex items-center gap-1.5 flex-nowrap overflow-x-auto no-scrollbar touch-pan-x min-w-0 max-w-full">
            <button
              type="button"
              onClick={() => setPickerOpen(true)}
              className="min-h-[32px] px-2.5 rounded-lg bg-[#38BDF8]/15 hover:bg-[#38BDF8]/25 border border-[#38BDF8] text-[#38BDF8] text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 whitespace-nowrap transition-colors"
            >
              <Layers className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Elegir ECG / Fondo</span>
            </button>

            <div className="inline-flex items-center flex-nowrap bg-[#0B1220] border border-[#24344D] rounded-lg p-0.5 gap-0.5 shrink-0">
              <button
                type="button"
                onClick={handleNewBlankCanvas}
                title="Crear un nuevo lienzo blanco limpio para dibujar"
                className={`min-h-[28px] px-2.5 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 whitespace-nowrap transition-colors ${
                  bgKind === 'blank_white'
                    ? 'bg-[#EDF4FC]/15 text-[#EDF4FC] border border-[#EDF4FC]/50'
                    : 'text-[#CBD9EC] hover:bg-[#131E33] hover:text-[#EDF4FC] border border-transparent'
                }`}
              >
                <FilePlus2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Nuevo lienzo blanco</span>
              </button>

              <button
                type="button"
                onClick={handleLoadFromSimulator}
                title="Cargar el trazado y derivación actuales del Simulador en movimiento"
                className={`min-h-[28px] px-2.5 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 whitespace-nowrap transition-colors ${
                  isEcgBg && ecgSource.sourceKind === 'simulator'
                    ? 'bg-[#38BDF8]/15 text-[#38BDF8] border border-[#38BDF8]/60'
                    : 'text-[#CBD9EC] hover:bg-[#131E33] hover:text-[#38BDF8] border border-transparent'
                }`}
              >
                <Activity className="w-3.5 h-3.5 text-[#38BDF8] shrink-0" aria-hidden="true" />
                <span>Cargar simulador</span>
              </button>

              <button
                type="button"
                onClick={handleRemoveCurrentImage}
                disabled={isBoardCompletelyEmpty}
                title="Quitar el lienzo o imagen actual y borrar todo su contenido"
                className="min-h-[28px] px-2.5 rounded-md border border-transparent hover:border-[#E34F55]/50 hover:bg-[#E34F55]/15 disabled:opacity-40 disabled:pointer-events-none text-xs font-semibold text-[#FCA5A5] inline-flex items-center gap-1.5 shrink-0 whitespace-nowrap transition-colors"
              >
                <ImageOff className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Quitar imagen actual</span>
              </button>
            </div>

            <div className="inline-flex items-center flex-nowrap bg-[#0B1220] border border-[#24344D] rounded-lg p-0.5 gap-0.5 shrink-0">
              <button
                type="button"
                onClick={() => setClassesModalOpen(true)}
                aria-pressed={!!activeClassDeck}
                title="Abrir clases interactivas preparadas y reagrupables para pizarra"
                className={`min-h-[28px] px-2.5 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 whitespace-nowrap transition-colors ${
                  activeClassDeck
                    ? 'bg-[#38BDF8]/20 text-[#38BDF8] border border-[#38BDF8]/60'
                    : 'text-[#CBD9EC] hover:bg-[#131E33] hover:text-[#38BDF8] border border-transparent'
                }`}
              >
                <GraduationCap className="w-3.5 h-3.5 text-[#38BDF8] shrink-0" aria-hidden="true" />
                <span>Clases</span>
              </button>

              <button
                type="button"
                onClick={handleLoadRandomCase}
                title="Cargar un ritmo básico aleatorio en modo ciego para clase en vivo"
                className="min-h-[28px] px-2.5 rounded-md border border-transparent hover:bg-[#131E33] text-[#E5B85C] text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 whitespace-nowrap transition-colors"
              >
                <Shuffle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Al azar</span>
              </button>
            </div>
          </div>
        </div>

        {/* Tier 2: ECG Display / Paper / Motion & Teaching Utilities (Sliding Strip + Pinned Live/Fullscreen) */}
        <div className="px-2.5 py-1 bg-[#0F172A] flex items-center justify-between gap-1.5 min-w-0">
          {/* Left Sliding Strip: ECG Layout, Theme, Live Sweep, Blind Reveal & Classroom Reference */}
          <div className="flex-1 min-w-0 flex items-center gap-1.5 flex-nowrap overflow-x-auto no-scrollbar touch-pan-x pr-1">
            {isEcgBg && (
              <>
                <div className="inline-flex items-center rounded-lg border border-[#24344D] bg-[#0B1220] p-0.5 gap-0.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setBgKind('ecg_strip');
                      resetView();
                    }}
                    className={`min-h-[30px] px-2.5 rounded-md text-[11px] font-semibold whitespace-nowrap transition-colors ${
                      bgKind === 'ecg_strip'
                        ? 'bg-[#1B2942] text-[#38BDF8] border border-[#38BDF8]/40'
                        : 'text-[#889DBB] hover:text-[#EDF4FC] border border-transparent'
                    }`}
                  >
                    Tira 6s
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setBgKind('ecg_12lead');
                      resetView();
                    }}
                    className={`min-h-[30px] px-2.5 rounded-md text-[11px] font-semibold whitespace-nowrap transition-colors ${
                      bgKind === 'ecg_12lead'
                        ? 'bg-[#1B2942] text-[#38BDF8] border border-[#38BDF8]/40'
                        : 'text-[#889DBB] hover:text-[#EDF4FC] border border-transparent'
                    }`}
                  >
                    12 Deriv.
                  </button>
                </div>

                {bgKind === 'ecg_strip' && (
                  <ClinicalSelect<LeadName>
                    value={selectedLead}
                    onChange={(lead) => setSelectedLead(lead)}
                    title="Seleccionar derivación (Tira 6 s)"
                    ariaLabel="Seleccionar derivación"
                    prefixLabel="Deriv."
                    layout="grid"
                    compact
                    className="shrink-0 whitespace-nowrap"
                    options={ALL_19_LEADS.map((l) => {
                      const hintMap: Record<LeadName, string> = {
                        I: 'Lat. alta',
                        II: 'Inferior',
                        III: 'Inferior',
                        aVR: 'Cavidad',
                        aVL: 'Lat. alta',
                        aVF: 'Inferior',
                        V1: 'Septal',
                        V2: 'Septal',
                        V3: 'Anterior',
                        V4: 'Anterior',
                        V5: 'Lat. baja',
                        V6: 'Lat. baja',
                        V3R: 'VD derecha',
                        V4R: 'VD derecha',
                        V5R: 'VD derecha',
                        V6R: 'VD derecha',
                        V7: 'Posterior',
                        V8: 'Posterior',
                        V9: 'Posterior',
                      };
                      return { value: l, label: l, hint: hintMap[l] };
                    })}
                  />
                )}
              </>
            )}

            {(isEcgBg || bgKind === 'blank_grid') && (
              <button
                type="button"
                onClick={() => setBoardTheme((t) => (t === 'paper' ? 'monitor' : 'paper'))}
                title={
                  boardTheme === 'paper'
                    ? 'Cambiar a pantalla OLED oscura'
                    : 'Cambiar a papel milimetrado térmico'
                }
                className={`min-h-[34px] px-2.5 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                  boardTheme === 'paper'
                    ? 'bg-[#FDA4AF]/15 border-[#FDA4AF]/60 text-[#FECDD3] hover:bg-[#FDA4AF]/22'
                    : 'bg-[#0B1220] border-[#24344D] text-[#38BDF8] hover:border-[#38BDF8]'
                }`}
              >
                {boardTheme === 'paper' ? (
                  <>
                    <Grid className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Papel</span>
                  </>
                ) : (
                  <>
                    <Monitor className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>OLED</span>
                  </>
                )}
              </button>
            )}

            {isEcgBg && (
              <button
                type="button"
                onClick={handleToggleLiveSimMotion}
                aria-pressed={liveSimActive && liveSimRunning}
                title={
                  liveSimActive && liveSimRunning
                    ? 'Pausar (congelar) el trazo ECG en movimiento para medir o anotar'
                    : liveSimActive
                      ? 'Reanudar el movimiento del trazo ECG'
                      : 'Animar este trazo ECG en movimiento en tiempo real'
                }
                className={`min-h-[34px] px-2.5 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                  liveSimActive && liveSimRunning
                    ? 'bg-[#38BDF8]/18 border-[#38BDF8] text-[#38BDF8]'
                    : liveSimActive
                      ? 'bg-[#E5B85C]/15 border-[#E5B85C] text-[#E5B85C]'
                      : 'bg-[#0B1220] hover:bg-[#1B2942] border-[#24344D] text-[#CBD9EC] hover:border-[#38BDF8] hover:text-[#38BDF8]'
                }`}
              >
                {liveSimActive && liveSimRunning ? (
                  <>
                    <Pause className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Pausar</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>{liveSimActive ? 'Reanudar' : 'En movimiento'}</span>
                  </>
                )}
              </button>
            )}

            {isEcgBg && (
              <button
                type="button"
                onClick={() => {
                  if (!blindMode) {
                    setBlindMode(true);
                    setRevealed(false);
                  } else {
                    setRevealed((v) => !v);
                  }
                }}
                className={`min-h-[34px] px-2.5 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                  !blindMode || revealed
                    ? 'bg-[#38BDF8]/15 border-[#38BDF8] text-[#38BDF8]'
                    : 'bg-[#E5B85C]/15 border-[#E5B85C] text-[#E5B85C]'
                }`}
              >
                {!blindMode || revealed ? (
                  <>
                    <EyeOff className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Ocultar</span>
                  </>
                ) : (
                  <>
                    <Eye className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Revelar</span>
                  </>
                )}
              </button>
            )}
            <div className="w-px h-5 bg-[#24344D] shrink-0 mx-0.5" />

            <div className="inline-flex items-center flex-nowrap bg-[#0B1220] border border-[#24344D] rounded-lg p-0.5 gap-0.5 shrink-0">
              <button
                type="button"
                onClick={() => setShowQuestion((v) => !v)}
                className={`min-h-[30px] px-2.5 rounded-md text-[11px] font-medium inline-flex items-center gap-1 shrink-0 whitespace-nowrap transition-colors ${
                  showQuestion
                    ? 'bg-[#BAE6FD]/15 border border-[#BAE6FD]/60 text-[#BAE6FD]'
                    : 'border border-transparent text-[#889DBB] hover:bg-[#131E33] hover:text-[#EDF4FC]'
                }`}
              >
                <HelpCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span className="hidden sm:inline">Pregunta</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  slideAutoOpenedRefPanelRef.current = false;
                  setRefPanelOpen((v) => !v);
                }}
                aria-pressed={refPanelOpen}
                title="Abrir criterios clínicos y atlas interactivo a la par del trazado"
                className={`min-h-[30px] px-2.5 rounded-md text-[11px] font-medium inline-flex items-center gap-1 shrink-0 whitespace-nowrap transition-colors ${
                  refPanelOpen
                    ? 'bg-[#38BDF8]/15 border border-[#38BDF8]/60 text-[#38BDF8]'
                    : 'border border-transparent text-[#CBD9EC] hover:bg-[#131E33] hover:text-[#38BDF8]'
                }`}
              >
                <PanelRight className="w-3.5 h-3.5 text-[#38BDF8] shrink-0" aria-hidden="true" />
                <span>Atlas / Criterios</span>
              </button>

              <button
                type="button"
                onClick={handleToggleHeart3dWidget}
                aria-pressed={hasHeart3dWidget}
                title={
                  hasHeart3dWidget
                    ? 'Quitar lámina interactiva del Corazón 3D de la pizarra'
                    : 'Sacar lámina interactiva del Corazón 3D (17 derivaciones y territorios) a la pizarra'
                }
                className={`min-h-[30px] px-2.5 rounded-md text-[11px] font-semibold inline-flex items-center gap-1 shrink-0 whitespace-nowrap touch-manipulation transition-colors ${
                  hasHeart3dWidget
                    ? 'bg-[#20D69A]/18 border border-[#20D69A] text-[#20D69A]'
                    : 'border border-transparent text-[#CBD9EC] hover:bg-[#131E33] hover:text-[#20D69A]'
                }`}
              >
                <Box className="w-3.5 h-3.5 text-[#20D69A] shrink-0" aria-hidden="true" />
                <span>Corazón 3D</span>
              </button>

              <button
                type="button"
                onClick={() => setMeasuresOpen(true)}
                className="min-h-[30px] px-2.5 rounded-md border border-transparent hover:bg-[#131E33] text-[11px] font-medium text-[#CBD9EC] inline-flex items-center gap-1 shrink-0 whitespace-nowrap transition-colors"
              >
                <Ruler className="w-3.5 h-3.5 text-[#38BDF8] shrink-0" aria-hidden="true" />
                <span className="hidden sm:inline">Medidas</span>
              </button>

              <button
                type="button"
                onClick={() => void handleExportBoardPng()}
                aria-label="Guardar foto de la pizarra como imagen PNG"
                title="Guardar foto de la pizarra (PNG)"
                className="min-h-[30px] px-2.5 rounded-md border border-[#38BDF8]/40 bg-[#38BDF8]/10 hover:bg-[#38BDF8]/20 text-[11px] font-medium text-[#BAE6FD] inline-flex items-center gap-1 shrink-0 whitespace-nowrap transition-colors"
              >
                <Camera className="w-3.5 h-3.5 text-[#38BDF8] shrink-0" aria-hidden="true" />
                <span>Foto</span>
              </button>
            </div>
          </div>

          {/* Right Pinned: Presentation & Live Modes */}
          <div className="shrink-0 flex items-center gap-1.5 pl-1.5 border-l border-[#24344D]">
            <button
              type="button"
              onClick={() => {
                setFullscreen(true);
                setLiveFocusMode(true);
              }}
              title="Modo Enfoque / TikTok Live: pantalla limpia con herramientas flotantes esenciales"
              aria-label="Activar modo enfoque para clase en vivo o TikTok"
              className="min-h-[32px] px-2.5 rounded-lg border border-[#38BDF8]/70 bg-[#38BDF8]/12 hover:bg-[#38BDF8]/22 text-[11px] font-semibold text-[#38BDF8] inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
            >
              <Video className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Enfoque Live</span>
            </button>

            <button
              type="button"
              onClick={() =>
                setFullscreen((v) => {
                  const next = !v;
                  if (!next) setLiveFocusMode(false);
                  return next;
                })
              }
              aria-label={fullscreen ? 'Salir de pantalla completa' : 'Modo presentación pantalla completa'}
              title={fullscreen ? 'Salir de pantalla completa' : 'Pantalla completa'}
              className="min-h-[32px] w-8 rounded-lg border border-[#24344D] bg-[#0B1220] hover:bg-[#1B2942] hover:border-[#38BDF8] text-[11px] font-medium text-[#CBD9EC] inline-flex items-center justify-center transition-colors"
            >
              {fullscreen ? (
                <Minimize2 className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </div>
      )}

      {/* Optional Editable Clinical Question Banner */}
      {showQuestion && (!isLiveFocus || questionText.trim().length > 0) && (
        <div
          className={`border border-[#24344D] bg-[#0F172A] px-3 py-2 flex items-start justify-between gap-2 ${
            fullscreen ? 'rounded-none border-x-0 border-t-0 shrink-0' : 'rounded-xl'
          }`}
        >
          {editingQuestion ? (
            <form
              className="flex-1 min-w-0 flex flex-col sm:flex-row sm:items-end gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                setEditingQuestion(false);
              }}
            >
              <textarea
                rows={2}
                autoFocus
                value={questionText}
                onChange={(e) => setQuestionText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    setEditingQuestion(false);
                  } else if (e.key === 'Escape') {
                    setEditingQuestion(false);
                  }
                }}
                placeholder="Escribe una pregunta clínica para la clase"
                className="flex-1 min-w-0 w-full min-h-[46px] max-h-[140px] resize-y px-2.5 py-1.5 rounded-lg bg-[#0B1220] border border-[#38BDF8] text-xs sm:text-sm leading-snug text-[#EDF4FC] select-text focus:outline-none"
              />
              <button
                type="submit"
                className="min-h-[34px] px-3 rounded-lg bg-[#38BDF8] text-[#061221] text-xs font-semibold shrink-0 self-end"
              >
                Listo
              </button>
            </form>
          ) : (
            <>
              <button
                type="button"
                onClick={() => setEditingQuestion(true)}
                className="text-left text-xs sm:text-sm font-semibold text-[#BAE6FD] hover:text-[#38BDF8] flex-1 min-w-0 whitespace-pre-wrap break-words leading-snug"
                title="Toca para editar la pregunta"
              >
                {questionText || 'Toca para escribir una pregunta clínica'}
              </button>
              <button
                type="button"
                onClick={() => setEditingQuestion(true)}
                className="text-[10px] font-mono-tabular text-[#889DBB] hover:text-[#EDF4FC] shrink-0 pt-0.5"
              >
                Editar
              </button>
            </>
          )}
        </div>
      )}

      {/* Non-layout-shifting Floating Toast Status */}
      {statusMsg && !isLiveFocus && (
        <div
          role="status"
          className={`fixed ${
            fullscreen ? 'bottom-4' : 'bottom-[calc(4.75rem+env(safe-area-inset-bottom))] lg:bottom-4'
          } left-1/2 -translate-x-1/2 z-[60] pointer-events-none max-w-[92vw] rounded-xl border border-[#38BDF8]/60 bg-[#080E1A]/96 px-3.5 py-2 text-xs text-[#BAE6FD] shadow-xl text-center leading-snug`}
        >
          {statusMsg}
        </div>
      )}

      {/* Drawing Tools + Undo/Redo + Ink Style + Zoom Sliding Bar */}
      {!isLiveFocus && (
      <div
        className={`w-full max-w-full min-w-0 border border-[#24344D] bg-[#0F172A] px-2 py-1 flex items-center gap-1.5 flex-nowrap overflow-x-auto no-scrollbar touch-pan-x ${
          fullscreen ? 'rounded-none border-x-0 border-t-0 shrink-0' : 'rounded-xl'
        }`}
      >
        <div className="inline-flex items-center gap-1.5 flex-nowrap shrink-0">
          {/* Group 1: Lápiz, Mover (Mano), Atrás (Deshacer), Rehacer, Borrar, Limpiar */}
          <div className="inline-flex items-center flex-nowrap bg-[#0B1220] border border-[#24344D] rounded-lg p-0.5 gap-0.5 shrink-0">
            {toolsMeta.slice(0, 2).map((t) => {
              const Icon = t.icon;
              const active = tool === t.id;
              const isAiPen = t.id === 'pen' && strokeAssist;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => selectTool(t.id)}
                  aria-pressed={active}
                  title={isAiPen ? `${t.label} (Modo IA activo)` : t.label}
                  className={`min-h-[30px] px-2 rounded-md border text-[11px] font-medium inline-flex items-center gap-1 shrink-0 whitespace-nowrap transition-colors ${
                    active
                      ? isAiPen
                        ? 'bg-[#EF4444]/15 border-[#EF4444] text-[#EF4444]'
                        : 'bg-[#38BDF8]/15 border-[#38BDF8] text-[#38BDF8]'
                      : isAiPen
                        ? 'border-transparent text-[#CBD9EC] hover:border-[#EF4444]/70 hover:text-[#FCA5A5]'
                        : 'border-transparent text-[#889DBB] hover:bg-[#131E33] hover:text-[#EDF4FC]'
                  }`}
                >
                  <Icon
                    className={`w-3.5 h-3.5 ${isAiPen ? 'text-[#EF4444]' : ''}`}
                    aria-hidden="true"
                  />
                  <span className="hidden lg:inline">{t.label}</span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={handleUndo}
              disabled={annotations.length === 0 && undoSnapshots.length === 0}
              aria-label="Deshacer"
              title="Deshacer / Atrás (Ctrl+Z)"
              className="min-h-[30px] px-2 rounded-md border border-transparent text-[#CBD9EC] disabled:opacity-35 hover:bg-[#131E33] shrink-0"
            >
              <Undo2 className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={handleRedo}
              disabled={redoSnapshots.length === 0}
              aria-label="Rehacer"
              title="Rehacer (Ctrl+Y)"
              className="min-h-[30px] px-2 rounded-md border border-transparent text-[#CBD9EC] disabled:opacity-35 hover:bg-[#131E33] shrink-0"
            >
              <Redo2 className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            {toolsMeta.slice(2, 3).map((t) => {
              const Icon = t.icon;
              const active = tool === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => selectTool(t.id)}
                  aria-pressed={active}
                  title={t.label}
                  className={`min-h-[30px] px-2 rounded-md border text-[11px] font-medium inline-flex items-center gap-1 shrink-0 whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-[#38BDF8]/15 border-[#38BDF8] text-[#38BDF8]'
                      : 'border-transparent text-[#889DBB] hover:bg-[#131E33] hover:text-[#EDF4FC]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                  <span className="hidden lg:inline">{t.label}</span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={handleClearAll}
              disabled={annotations.length === 0 && !draftAnn}
              aria-label="Limpiar pantalla"
              title="Limpiar todas las anotaciones"
              className={`min-h-[30px] px-2 rounded-md border text-[11px] font-semibold inline-flex items-center gap-1 shrink-0 whitespace-nowrap disabled:opacity-35 transition-colors ${
                confirmClear
                  ? 'bg-[#E34F55]/20 border-[#E34F55] text-[#E34F55]'
                  : 'border-transparent text-[#CBD9EC] hover:bg-[#131E33] hover:text-[#E34F55]'
              }`}
            >
              <Trash2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{confirmClear ? '¿Confirmar?' : 'Limpiar'}</span>
            </button>
          </div>

          {/* Group 2: Precision, Shapes & Measurement Tools */}
          <div className="inline-flex items-center flex-nowrap bg-[#0B1220] border border-[#24344D] rounded-lg p-0.5 gap-0.5 shrink-0">
            {toolsMeta.slice(3).map((t) => {
              const Icon = t.icon;
              const active = tool === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => selectTool(t.id)}
                  aria-pressed={active}
                  title={t.label}
                  className={`min-h-[30px] px-2 rounded-md border text-[11px] font-medium inline-flex items-center gap-1 shrink-0 whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-[#38BDF8]/15 border-[#38BDF8] text-[#38BDF8]'
                      : 'border-transparent text-[#889DBB] hover:bg-[#131E33] hover:text-[#EDF4FC]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                  <span className="hidden xl:inline">{t.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="inline-flex items-center gap-1.5 flex-nowrap shrink-0 xl:ml-auto">
          {/* Group 3: Ink Color Swatches + Stroke Width + Auto-trazo IA */}
          <div className="inline-flex items-center flex-nowrap gap-1.5 bg-[#0B1220] border border-[#24344D] rounded-lg px-2 py-0.5 shrink-0">
            <div className="flex items-center gap-1 shrink-0">
              {INK_COLORS.map((c) => {
                const active = inkColor === c.hex;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setInkColor(c.hex)}
                    aria-label={c.label}
                    title={c.label}
                    className={`w-5 h-5 rounded border shrink-0 transition-transform ${
                      active ? 'border-[#38BDF8] scale-110 ring-1 ring-[#38BDF8]' : 'border-[#334A6D]'
                    }`}
                    style={{ backgroundColor: c.hex }}
                  />
                );
              })}
            </div>

            <div className="w-px h-5 bg-[#24344D] shrink-0" />

            <div className="flex items-center gap-1.5 shrink-0">
              <span
                aria-hidden="true"
                className="inline-flex items-center justify-center w-5 h-5 rounded bg-[#061221] border border-[#24344D] shrink-0"
              >
                <span
                  className="rounded-full ring-1 ring-black/25"
                  style={{
                    backgroundColor: tool === 'eraser' ? '#E34F55' : inkColor,
                    opacity: tool === 'highlighter' ? 0.5 : tool === 'eraser' ? 0.85 : 1,
                    width: `${
                      tool === 'eraser'
                        ? Math.max(5, Math.min(17, eraserSize * 0.22))
                        : tool === 'highlighter'
                          ? Math.max(4, Math.min(18, highlighterWidth * 0.34))
                          : Math.max(3, Math.min(17, strokeWidth))
                    }px`,
                    height: `${
                      tool === 'eraser'
                        ? Math.max(5, Math.min(17, eraserSize * 0.22))
                        : tool === 'highlighter'
                          ? Math.max(4, Math.min(18, highlighterWidth * 0.34))
                          : Math.max(3, Math.min(17, strokeWidth))
                    }px`,
                  }}
                />
              </span>
              {tool === 'eraser' ? (
                <>
                  <input
                    type="range"
                    min={12}
                    max={96}
                    step={2}
                    value={eraserSize}
                    aria-label="Tamaño del borrador"
                    onChange={(e) => setEraserSize(Number(e.target.value))}
                    className="w-16 sm:w-20 accent-[#E34F55] cursor-pointer touch-none"
                  />
                  <span className="text-[10px] font-mono-tabular text-[#FCA5A5] w-8 text-right shrink-0">
                    {eraserSize}px
                  </span>
                  <div className="flex items-center gap-0.5 shrink-0">
                    {ERASER_SIZES.map((es) => (
                      <button
                        key={es.id}
                        type="button"
                        onClick={() => setEraserSize(es.value)}
                        className={`min-h-[26px] px-1.5 rounded border text-[10px] font-mono-tabular shrink-0 ${
                          Math.abs(eraserSize - es.value) <= 2
                            ? 'bg-[#E34F55]/20 border-[#E34F55] text-[#FCA5A5]'
                            : 'bg-[#0F172A] border-[#24344D] text-[#889DBB]'
                        }`}
                      >
                        {es.label}
                      </button>
                    ))}
                  </div>
                </>
              ) : tool === 'highlighter' ? (
                <>
                  <button
                    type="button"
                    onClick={() => setHighlighterWidth((w) => Math.max(4, w - 2))}
                    aria-label="Hacer punta del marcador más fina"
                    title="Punta más fina"
                    className="min-h-[26px] min-w-[24px] px-1 rounded border border-[#24344D] bg-[#0F172A] text-xs font-bold text-[#CBD9EC] hover:border-[#38BDF8]"
                  >
                    −
                  </button>
                  <input
                    type="range"
                    min={4}
                    max={64}
                    step={1}
                    value={highlighterWidth}
                    aria-label="Grosor del marcador"
                    onChange={(e) => setHighlighterWidth(Number(e.target.value))}
                    className="w-16 sm:w-20 accent-[#38BDF8] cursor-pointer touch-none"
                  />
                  <button
                    type="button"
                    onClick={() => setHighlighterWidth((w) => Math.min(64, w + 2))}
                    aria-label="Hacer punta del marcador más gruesa"
                    title="Punta más gruesa"
                    className="min-h-[26px] min-w-[24px] px-1 rounded border border-[#24344D] bg-[#0F172A] text-xs font-bold text-[#CBD9EC] hover:border-[#38BDF8]"
                  >
                    +
                  </button>
                  <span className="text-[10px] font-mono-tabular text-[#BAE6FD] w-8 text-right shrink-0">
                    {highlighterWidth}px
                  </span>
                  <div className="flex items-center gap-0.5 shrink-0">
                    {HIGHLIGHTER_WIDTHS.map((hw) => (
                      <button
                        key={hw.id}
                        type="button"
                        onClick={() => setHighlighterWidth(hw.value)}
                        className={`min-h-[26px] px-1.5 rounded border text-[10px] font-mono-tabular shrink-0 ${
                          Math.abs(highlighterWidth - hw.value) < 0.5
                            ? 'bg-[#1B2942] border-[#38BDF8] text-[#38BDF8]'
                            : 'bg-[#0F172A] border-[#24344D] text-[#889DBB]'
                        }`}
                      >
                        {hw.label}
                      </button>
                    ))}
                  </div>
                </>
              ) : (
                <>
                  <input
                    type="range"
                    min={1.5}
                    max={20}
                    step={0.5}
                    value={strokeWidth}
                    aria-label="Grosor del lápiz"
                    onChange={(e) => setStrokeWidth(Number(e.target.value))}
                    className="w-16 sm:w-20 accent-[#38BDF8] cursor-pointer touch-none"
                  />
                  <span className="text-[10px] font-mono-tabular text-[#BAE6FD] w-9 text-right shrink-0">
                    {strokeWidth.toFixed(1)}px
                  </span>
                  <div className="flex items-center gap-0.5 shrink-0">
                    {STROKE_WIDTHS.map((sw) => (
                      <button
                        key={sw.id}
                        type="button"
                        onClick={() => setStrokeWidth(sw.value)}
                        className={`min-h-[26px] px-1.5 rounded border text-[10px] font-mono-tabular shrink-0 ${
                          Math.abs(strokeWidth - sw.value) < 0.25
                            ? 'bg-[#1B2942] border-[#38BDF8] text-[#38BDF8]'
                            : 'bg-[#0F172A] border-[#24344D] text-[#889DBB]'
                        }`}
                      >
                        {sw.id === 'xl' ? 'XL' : sw.label[0]}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>

            <div className="w-px h-5 bg-[#24344D] shrink-0" />

            <button
              type="button"
              onClick={() => setStrokeAssist((v) => !v)}
              aria-pressed={strokeAssist}
              title="Asistente de trazos con lápiz (solo en trazos rápidos y soltando pronto; si es lento o tardas en soltar el dedo, conserva el trazo libre)"
              className={`min-h-[28px] px-2 rounded-md border text-[11px] font-semibold inline-flex items-center gap-1 shrink-0 whitespace-nowrap transition-colors ${
                strokeAssist
                  ? 'bg-[#38BDF8]/15 border-[#38BDF8] text-[#38BDF8]'
                  : 'border-transparent text-[#889DBB] hover:bg-[#131E33] hover:text-[#EDF4FC]'
              }`}
            >
              <Wand2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Auto-trazo</span>
            </button>
          </div>

          {/* Group 4: Zoom & Center Controls */}
          <div className="inline-flex items-center flex-nowrap bg-[#0B1220] border border-[#24344D] rounded-lg p-0.5 gap-0.5 shrink-0">
            <button
              type="button"
              onClick={() => adjustZoom(0.8)}
              aria-label="Alejar zoom"
              className="min-h-[28px] px-2 rounded-md text-[#CBD9EC] hover:bg-[#131E33] shrink-0"
            >
              <ZoomOut className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <span
              ref={zoomBadgeToolbarRef}
              className="text-[11px] font-mono-tabular text-[#BAE6FD] w-11 text-center shrink-0"
            >
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => adjustZoom(1.25)}
              aria-label="Acercar zoom"
              className="min-h-[28px] px-2 rounded-md text-[#CBD9EC] hover:bg-[#131E33] shrink-0"
            >
              <ZoomIn className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={resetView}
              aria-label="Centrar pizarra al 100%"
              title="Centrar pantalla (100%)"
              className={`min-h-[28px] px-2.5 rounded-md border text-[11px] font-semibold inline-flex items-center gap-1 shrink-0 whitespace-nowrap transition-colors ${
                isViewMoved
                  ? 'bg-[#38BDF8]/15 border-[#38BDF8] text-[#38BDF8]'
                  : 'border-transparent text-[#889DBB] hover:bg-[#131E33] hover:text-[#EDF4FC]'
              }`}
            >
              <Crosshair className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Centrar</span>
            </button>
          </div>
        </div>
      </div>
      )}

      {/* Active Prepared Class Presenter Strip */}
      {activeClassDeck && !isLiveFocus && (() => {
        const currentSlide = activeClassDeck.slides[activeSlideIdx];
        return (
          <div
            className={`border border-[#38BDF8]/60 bg-[#0F172A] overflow-hidden shrink-0 ${
              fullscreen ? 'rounded-none border-x-0 border-t-0' : 'rounded-xl'
            }`}
          >
            <div className="px-3 py-1.5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-1.5">
              <div className="flex items-center gap-2 min-w-0">
                <GraduationCap className="w-4 h-4 text-[#38BDF8] shrink-0" aria-hidden="true" />
                <div className="min-w-0">
                  <div className="text-[11px] font-semibold text-[#EDF4FC] leading-snug break-words">
                    {activeClassDeck.title}
                    {currentSlide ? ` · ${currentSlide.title}` : ''}
                  </div>
                  {currentSlide && (
                    <div className="text-[10px] text-[#889DBB] leading-snug break-words">
                      Diapositiva {activeSlideIdx + 1} de {activeClassDeck.slides.length} ·{' '}
                      {currentSlide.subtitle}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-1 flex-nowrap overflow-x-auto no-scrollbar touch-pan-x min-w-0 max-w-full">
                <button
                  type="button"
                  onClick={() => handleGoToClassSlide(activeSlideIdx - 1)}
                  disabled={activeSlideIdx === 0}
                  className="min-h-[28px] px-2 rounded-md border border-[#24344D] bg-[#0B1220] hover:border-[#38BDF8] text-[#CBD9EC] text-[11px] font-medium inline-flex items-center gap-0.5 disabled:opacity-35 shrink-0 whitespace-nowrap"
                >
                  <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">Anterior</span>
                </button>

                {/* Quick slide step buttons */}
                <div className="flex items-center flex-nowrap gap-0.5 px-0.5 shrink-0">
                  {activeClassDeck.slides.map((s, idx) => (
                    <button
                      key={`${s.id}_${idx}`}
                      type="button"
                      onClick={() => handleGoToClassSlide(idx)}
                      title={`${idx + 1}. ${s.title}`}
                      className={`min-w-[24px] min-h-[28px] px-1 rounded border text-[10px] font-mono-tabular font-semibold shrink-0 transition-colors ${
                        idx === activeSlideIdx
                          ? 'bg-[#38BDF8] border-[#38BDF8] text-[#061221]'
                          : 'bg-[#0B1220] border-[#24344D] text-[#889DBB] hover:text-[#EDF4FC]'
                      }`}
                    >
                      {idx + 1}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => handleGoToClassSlide(activeSlideIdx + 1)}
                  disabled={activeSlideIdx >= activeClassDeck.slides.length - 1}
                  className="min-h-[28px] px-2 rounded-md border border-[#24344D] bg-[#0B1220] hover:border-[#38BDF8] text-[#CBD9EC] text-[11px] font-medium inline-flex items-center gap-0.5 disabled:opacity-35 shrink-0 whitespace-nowrap"
                >
                  <span className="hidden sm:inline">Siguiente</span>
                  <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={() => setShowTeacherNotes((v) => !v)}
                  aria-pressed={showTeacherNotes}
                  title="Mostrar u ocultar puntos clave para el docente"
                  className={`min-h-[28px] px-2 rounded-md border text-[11px] font-medium inline-flex items-center gap-1 shrink-0 whitespace-nowrap transition-colors ${
                    showTeacherNotes
                      ? 'bg-[#38BDF8]/15 border-[#38BDF8] text-[#38BDF8]'
                      : 'bg-[#0B1220] border-[#24344D] text-[#CBD9EC] hover:text-[#EDF4FC]'
                  }`}
                >
                  <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">Guía</span>
                </button>

                <button
                  type="button"
                  onClick={() => setClassesModalOpen(true)}
                  className="min-h-[28px] px-2 rounded-md border border-[#24344D] bg-[#0B1220] hover:border-[#38BDF8] text-[10px] text-[#889DBB] hover:text-[#EDF4FC] shrink-0 whitespace-nowrap"
                >
                  Cambiar
                </button>

                <button
                  type="button"
                  onClick={handleExitClass}
                  aria-label="Salir de la clase"
                  title="Salir de la clase"
                  className="min-h-[28px] px-1.5 rounded-md border border-[#24344D] bg-[#0B1220] text-[#889DBB] hover:border-[#E34F55] hover:text-[#E34F55] shrink-0"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>

            {showTeacherNotes && currentSlide && currentSlide.teacherNotes.length > 0 && (
              <div className="px-3 py-2 border-t border-[#24344D] bg-[#0B1220] flex flex-wrap gap-x-5 gap-y-1 text-[11px] text-[#CBD9EC]">
                {currentSlide.teacherNotes.map((note, i) => (
                  <div key={i} className="flex items-start gap-1.5">
                    <span className="text-[#38BDF8] font-mono-tabular font-bold">{i + 1}.</span>
                    <span>{note}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })()}

      {/* Main Interactive Zoomable Canvas Stage + Responsive Split-Screen Reference Panel */}
      <div
        ref={splitContainerRef}
        className={`relative flex ${
          isPortraitSplit ? 'flex-col' : 'flex-row'
        } min-h-0 w-full overflow-hidden border border-[#24344D] bg-[#0B1220] ${
          fullscreen
            ? 'flex-1 border-0 rounded-none'
            : 'rounded-xl h-[52dvh] sm:h-[58dvh] [@media(max-height:500px)]:h-[60dvh] min-h-[290px] sm:min-h-[360px] [@media(max-height:500px)]:min-h-[200px] max-h-[680px] shadow-sm'
        }`}
      >
        <div
          ref={stageRef}
          className={`relative flex-1 overflow-hidden bg-white ${
            isPortraitSplit ? 'w-full min-h-0' : 'min-w-0 h-full'
          }`}
        >
          {/* Layer 1 (z-1): Background ECG / Grid / Plate canvas (handles pan/pinch on empty white space) */}
          <canvas
            ref={bgDisplayCanvasRef}
            onWheel={handleWheel}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUpOrCancel}
            onPointerCancel={handlePointerUpOrCancel}
            style={{ zIndex: 1 }}
            className={`absolute inset-0 block w-full h-full touch-none ${
              tool === 'pan' ? 'cursor-grab active:cursor-grabbing' : ''
            }`}
          />

          {/* Layer 3 (z-10): Transparent Foreground Ink, Laser, Calipers & Loupe Canvas (draws ABOVE pinned widgets!) */}
          <canvas
            ref={displayCanvasRef}
            onWheel={handleWheel}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUpOrCancel}
            onPointerCancel={handlePointerUpOrCancel}
            onPointerLeave={(e) => {
              if (e.pointerType !== 'touch' && tool === 'loupe' && !loupePinned) {
                loupePosRef.current = null;
                setLoupePos(null);
                scheduleOverlayRedraw();
              }
              if (tool === 'eraser' && eraserCursorRef.current) {
                eraserCursorRef.current = null;
                scheduleOverlayRedraw();
              }
            }}
            style={{ zIndex: 10 }}
            className={`absolute inset-0 block w-full h-full touch-none ${
              tool === 'pan'
                ? 'pointer-events-none'
                : tool === 'text'
                  ? 'pointer-events-auto cursor-text'
                  : tool === 'eraser'
                    ? 'pointer-events-auto cursor-cell'
                    : tool === 'loupe'
                      ? 'pointer-events-auto cursor-zoom-in'
                      : tool === 'march'
                        ? 'pointer-events-auto cursor-ew-resize'
                        : 'pointer-events-auto cursor-crosshair'
            }`}
          />

          {/* Subtle Empty Stage Hint when current canvas & content are removed */}
          {bgKind === 'empty' && annotations.length === 0 && !draftAnn && pinnedWidgets.length === 0 && (
            <div className="pointer-events-none absolute inset-0 z-15 flex items-center justify-center p-6">
              <div className="border border-dashed border-[#CBD5E1] bg-white/90 px-4 py-3 text-center max-w-sm shadow-sm">
                <div className="text-xs font-semibold text-[#1E293B]">
                  Sin imagen ni lienzo activo
                </div>
                <p className="text-[11px] text-[#64748B] mt-0.5">
                  Usa Nuevo lienzo blanco, Cargar simulador o Elegir ECG / Fondo.
                </p>
              </div>
            </div>
          )}

          {/* Organized Thin Sliding Live / TikTok HUD (Two Attached Top Strips) */}
          {isLiveFocus && (
            <div className="absolute top-0 inset-x-0 z-30 flex flex-col pointer-events-none">
              {/* Top Strip 1: Main Live Controls (horizontally scrollable) + Pinned Slide Stepper & Exit */}
              <div className="pointer-events-auto w-full h-8 px-1.5 bg-[#080E1A]/96 border-b border-[#293C59] flex items-center justify-between gap-1 min-w-0">
                <div className="flex-1 min-w-0 flex items-center gap-1 flex-nowrap overflow-x-auto no-scrollbar touch-pan-x pr-1">
                  <button
                    type="button"
                    onClick={() => {
                      setLiveFocusMode(false);
                      setLiveStyleOpen(false);
                    }}
                    title="Volver a la barra completa de Pizarra"
                    className="h-6 px-2 rounded-md border border-[#293C59] bg-[#152238] hover:border-[#38BDF8] text-[10.5px] font-semibold text-[#EDF4FC] inline-flex items-center gap-1 shrink-0 whitespace-nowrap transition-colors"
                  >
                    <Layers className="w-3 h-3 text-[#38BDF8] shrink-0" aria-hidden="true" />
                    <span>Controles</span>
                  </button>

                  <div className="w-px h-4 bg-[#24344D] shrink-0 mx-0.5" />

                  <button
                    type="button"
                    onClick={handleNewBlankCanvas}
                    title="Nuevo lienzo blanco"
                    className={`h-6 px-2 rounded-md border text-[10.5px] font-semibold inline-flex items-center gap-1 shrink-0 whitespace-nowrap transition-colors ${
                      bgKind === 'blank_white'
                        ? 'bg-[#EDF4FC]/15 border-[#EDF4FC]/70 text-[#EDF4FC]'
                        : 'border-transparent bg-[#152238] hover:border-[#EDF4FC]/60 text-[#CBD9EC] hover:text-[#EDF4FC]'
                    }`}
                  >
                    <FilePlus2 className="w-3 h-3 shrink-0" aria-hidden="true" />
                    <span className="hidden sm:inline">Lienzo blanco</span>
                    <span className="sm:hidden">Blanco</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleLoadFromSimulator}
                    title="Cargar simulador en movimiento"
                    className={`h-6 px-2 rounded-md border text-[10.5px] font-semibold inline-flex items-center gap-1 shrink-0 whitespace-nowrap transition-colors ${
                      isEcgBg && ecgSource.sourceKind === 'simulator'
                        ? 'bg-[#38BDF8]/15 border-[#38BDF8] text-[#38BDF8]'
                        : 'border-transparent bg-[#152238] hover:border-[#38BDF8] text-[#38BDF8]'
                    }`}
                  >
                    <Activity className="w-3 h-3 shrink-0" aria-hidden="true" />
                    <span>Simulador</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleLoadRandomBasicCase}
                    title="Cargar un ritmo básico aleatorio en modo ciego para preguntar en vivo"
                    className="h-6 px-2 rounded-md border border-[#E5B85C]/50 bg-[#152238] hover:border-[#E5B85C] text-[#E5B85C] text-[10.5px] font-semibold inline-flex items-center gap-1 shrink-0 whitespace-nowrap transition-colors"
                  >
                    <Shuffle className="w-3 h-3 shrink-0" aria-hidden="true" />
                    <span>Azar Básico</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      slideAutoOpenedRefPanelRef.current = false;
                      if (refPanelOpen && refPanelTab === 'atlas') {
                        setRefPanelOpen(false);
                      } else {
                        setRefPanelTab('atlas');
                        setRefPanelOpen(true);
                      }
                    }}
                    aria-pressed={refPanelOpen && refPanelTab === 'atlas'}
                    title="Introducir Atlas anatómicos, Hexaxial o los 20 Atlas visuales al modo Live"
                    className={`h-6 px-2 rounded-md border text-[10.5px] font-semibold inline-flex items-center gap-1 shrink-0 whitespace-nowrap transition-colors ${
                      refPanelOpen && refPanelTab === 'atlas'
                        ? 'bg-[#38BDF8]/20 border-[#38BDF8] text-[#38BDF8]'
                        : 'border-[#293C59] bg-[#152238] hover:border-[#38BDF8] text-[#CBD9EC] hover:text-[#38BDF8]'
                    }`}
                  >
                    <HeartPulse className="w-3 h-3 text-[#38BDF8] shrink-0" aria-hidden="true" />
                    <span>Atlas</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleToggleHeart3dWidget}
                    aria-pressed={hasHeart3dWidget}
                    title={
                      hasHeart3dWidget
                        ? 'Quitar Corazón 3D interactivo de la pizarra'
                        : 'Sacar Corazón 3D interactivo a la pizarra en vivo'
                    }
                    className={`h-6 px-2 rounded-md border text-[10.5px] font-semibold inline-flex items-center gap-1 shrink-0 whitespace-nowrap touch-manipulation transition-colors ${
                      hasHeart3dWidget
                        ? 'bg-[#20D69A]/20 border-[#20D69A] text-[#20D69A]'
                        : 'border-[#20D69A]/50 bg-[#152238] hover:border-[#20D69A] text-[#20D69A]'
                    }`}
                  >
                    <Box className="w-3 h-3 shrink-0" aria-hidden="true" />
                    <span>Corazón 3D</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleToggleRhythmGuideWidget}
                    aria-pressed={hasRhythmGuideWidget}
                    title={
                      hasRhythmGuideWidget
                        ? 'Quitar laminilla interactiva de lectura del ritmo'
                        : 'Sacar laminilla interactiva para lectura didáctica del ritmo'
                    }
                    className={`h-6 px-2 rounded-md border text-[10.5px] font-semibold inline-flex items-center gap-1 shrink-0 whitespace-nowrap transition-colors ${
                      hasRhythmGuideWidget
                        ? 'bg-[#38BDF8]/20 border-[#38BDF8] text-[#38BDF8]'
                        : 'border-[#38BDF8]/50 bg-[#152238] hover:border-[#38BDF8] text-[#38BDF8]'
                    }`}
                  >
                    <ListChecks className="w-3 h-3 shrink-0" aria-hidden="true" />
                    <span>Guía Ritmo</span>
                  </button>

                  {!isBoardCompletelyEmpty && (
                    <button
                      type="button"
                      onClick={handleRemoveCurrentImage}
                      title="Quitar el lienzo o imagen actual y borrar su contenido"
                      className="h-6 px-2 rounded-md border border-[#E34F55]/55 bg-[#E34F55]/15 hover:bg-[#E34F55]/25 text-[10.5px] font-semibold text-[#FCA5A5] inline-flex items-center gap-1 shrink-0 whitespace-nowrap transition-colors"
                    >
                      <ImageOff className="w-3 h-3 shrink-0" aria-hidden="true" />
                      <span className="hidden sm:inline">Quitar imagen actual</span>
                      <span className="sm:hidden">Quitar</span>
                    </button>
                  )}

                  {(isEcgBg || bgKind === 'blank_grid' || bgKind === 'blank_white' || bgKind === 'empty') && (
                    <div className="w-px h-4 bg-[#24344D] shrink-0 mx-0.5" />
                  )}

                  {(isEcgBg || bgKind === 'blank_grid' || bgKind === 'blank_white' || bgKind === 'empty') && (
                    <button
                      type="button"
                      onClick={() => {
                        if (bgKind === 'blank_white' || bgKind === 'empty') {
                          setBgKind('blank_grid');
                          setBoardTheme('paper');
                        } else {
                          setBoardTheme((t) => (t === 'paper' ? 'monitor' : 'paper'));
                        }
                      }}
                      aria-pressed={
                        (isEcgBg || bgKind === 'blank_grid') && boardTheme === 'paper'
                      }
                      title={
                        bgKind === 'blank_white' || bgKind === 'empty'
                          ? 'Cambiar fondo a papel milimetrado térmico'
                          : boardTheme === 'paper'
                            ? 'Cambiar papel a pantalla OLED oscura'
                            : 'Cambiar a papel milimetrado térmico'
                      }
                      className={`h-6 px-2 rounded-md border text-[10.5px] font-semibold inline-flex items-center gap-1 shrink-0 whitespace-nowrap transition-colors ${
                        (isEcgBg || bgKind === 'blank_grid') && boardTheme === 'paper'
                          ? 'bg-[#FDA4AF]/18 border-[#FDA4AF]/70 text-[#FECDD3] hover:bg-[#FDA4AF]/26'
                          : 'bg-[#152238] border-[#293C59] text-[#38BDF8] hover:border-[#38BDF8]'
                      }`}
                    >
                      {(isEcgBg || bgKind === 'blank_grid') && boardTheme === 'monitor' ? (
                        <>
                          <Monitor className="w-3 h-3 shrink-0" aria-hidden="true" />
                          <span>OLED</span>
                        </>
                      ) : (
                        <>
                          <Grid className="w-3 h-3 shrink-0" aria-hidden="true" />
                          <span>Papel</span>
                        </>
                      )}
                    </button>
                  )}

                  {isEcgBg && (
                    <button
                      type="button"
                      onClick={handleToggleLiveSimMotion}
                      aria-pressed={liveSimActive && liveSimRunning}
                      title={
                        liveSimActive && liveSimRunning
                          ? 'Pausar (congelar) trazo en movimiento'
                          : liveSimActive
                            ? 'Reanudar movimiento del ECG'
                            : 'Animar ECG en movimiento'
                      }
                      className={`h-6 px-2 rounded-md border text-[10.5px] font-semibold inline-flex items-center gap-1 shrink-0 whitespace-nowrap transition-colors ${
                        liveSimActive && liveSimRunning
                          ? 'bg-[#38BDF8]/20 border-[#38BDF8] text-[#38BDF8]'
                          : liveSimActive
                            ? 'bg-[#E5B85C]/20 border-[#E5B85C] text-[#E5B85C]'
                            : 'bg-[#152238] border-[#293C59] text-[#CBD9EC] hover:border-[#38BDF8]'
                      }`}
                    >
                      {liveSimActive && liveSimRunning ? (
                        <>
                          <Pause className="w-3 h-3 shrink-0" aria-hidden="true" />
                          <span>Pausar</span>
                        </>
                      ) : (
                        <>
                          <Play className="w-3 h-3 shrink-0" aria-hidden="true" />
                          <span>{liveSimActive ? 'Reanudar' : 'En vivo'}</span>
                        </>
                      )}
                    </button>
                  )}

                  {isEcgBg && (
                    <button
                      type="button"
                      onClick={() => {
                        if (!blindMode) {
                          setBlindMode(true);
                          setRevealed(true);
                        } else {
                          setRevealed((v) => !v);
                        }
                      }}
                      className={`h-6 px-2 rounded-md border text-[10.5px] font-semibold inline-flex items-center gap-1 shrink-0 whitespace-nowrap transition-colors ${
                        blindMode && revealed
                          ? 'bg-[#38BDF8]/20 border-[#38BDF8] text-[#38BDF8]'
                          : 'bg-[#E5B85C]/20 border-[#E5B85C] text-[#E5B85C]'
                      }`}
                    >
                      {blindMode && revealed ? (
                        <>
                          <EyeOff className="w-3 h-3 shrink-0" aria-hidden="true" />
                          <span>Ocultar</span>
                        </>
                      ) : (
                        <>
                          <Eye className="w-3 h-3 shrink-0" aria-hidden="true" />
                          <span>Revelar</span>
                        </>
                      )}
                    </button>
                  )}
                </div>

                {/* Right Pinned: Slide Stepper & Exit Fullscreen */}
                <div className="shrink-0 flex items-center gap-1 pl-1 border-l border-[#24344D]">
                  {activeClassDeck && (
                    <div className="flex items-center gap-0.5 pr-1 border-r border-[#24344D]">
                      <button
                        type="button"
                        onClick={() => handleGoToClassSlide(activeSlideIdx - 1)}
                        disabled={activeSlideIdx === 0}
                        aria-label="Diapositiva anterior"
                        className="h-6 px-1 rounded-md border border-transparent bg-[#152238] hover:border-[#38BDF8] text-[#CBD9EC] disabled:opacity-35 inline-flex items-center justify-center"
                      >
                        <ChevronLeft className="w-3 h-3" aria-hidden="true" />
                      </button>
                      <span className="px-1 text-[10px] font-mono-tabular font-semibold text-[#38BDF8]">
                        {activeSlideIdx + 1}/{activeClassDeck.slides.length}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleGoToClassSlide(activeSlideIdx + 1)}
                        disabled={activeSlideIdx >= activeClassDeck.slides.length - 1}
                        aria-label="Siguiente diapositiva"
                        className="h-6 px-1 rounded-md border border-transparent bg-[#152238] hover:border-[#38BDF8] text-[#CBD9EC] disabled:opacity-35 inline-flex items-center justify-center"
                      >
                        <ChevronRight className="w-3 h-3" aria-hidden="true" />
                      </button>
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setLiveFocusMode(false);
                      setLiveStyleOpen(false);
                      setFullscreen(false);
                    }}
                    aria-label="Salir de pantalla completa"
                    title="Salir de pantalla completa"
                    className="h-6 px-2 rounded-md border border-transparent bg-[#152238] hover:border-[#E34F55] text-[10.5px] font-semibold text-[#CBD9EC] hover:text-[#E34F55] inline-flex items-center gap-1 whitespace-nowrap transition-colors"
                  >
                    <Minimize2 className="w-3 h-3 shrink-0" aria-hidden="true" />
                    <span className="hidden sm:inline">Salir</span>
                  </button>
                </div>
              </div>

              {/* Top Strip 2: Attached Thin Sliding Lead & 12-Lead Switcher */}
              {isEcgBg && (
                <div className="pointer-events-auto w-full h-7 px-1.5 bg-[#080E1A]/95 border-b border-[#293C59] flex items-center gap-1 flex-nowrap overflow-x-auto no-scrollbar touch-pan-x">
                  <button
                    type="button"
                    onClick={() => {
                      if (bgKind !== 'ecg_12lead') {
                        setBgKind('ecg_12lead');
                        resetView();
                      }
                    }}
                    aria-pressed={bgKind === 'ecg_12lead'}
                    className={`h-5 px-2 rounded border text-[10px] font-mono-tabular font-semibold shrink-0 whitespace-nowrap transition-colors ${
                      bgKind === 'ecg_12lead'
                        ? 'bg-[#38BDF8]/20 border-[#38BDF8] text-[#38BDF8]'
                        : 'bg-[#152238] border-transparent text-[#CBD9EC] hover:text-[#EDF4FC]'
                    }`}
                  >
                    12 Deriv.
                  </button>

                  <div className="w-px h-3.5 bg-[#24344D] shrink-0 mx-0.5" />

                  {ALL_LEADS.map((lead) => {
                    const active = bgKind === 'ecg_strip' && selectedLead === lead;
                    return (
                      <button
                        key={lead}
                        type="button"
                        onClick={() => {
                          const fromOtherLayout = bgKind !== 'ecg_strip';
                          setSelectedLead(lead);
                          if (fromOtherLayout) {
                            setBgKind('ecg_strip');
                            resetView();
                          }
                        }}
                        aria-pressed={active}
                        aria-label={`Derivación ${lead}`}
                        className={`h-5 px-2 rounded border text-[10px] font-mono-tabular font-semibold shrink-0 transition-colors ${
                          active
                            ? 'bg-[#38BDF8]/20 border-[#38BDF8] text-[#38BDF8]'
                            : 'bg-[#152238] border-transparent text-[#889DBB] hover:text-[#EDF4FC]'
                        }`}
                      >
                        {lead}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Floating Ruler / Caliper Precision Controls */}
          {tool === 'caliper' && (
            <div
              className={`absolute ${
                isLiveFocus
                  ? isEcgBg
                    ? loupePinned
                      ? 'top-[108px]'
                      : 'top-[66px]'
                    : loupePinned
                      ? 'top-[80px]'
                      : 'top-[38px]'
                  : loupePinned
                    ? 'top-12'
                    : 'top-2'
              } left-2 z-20 max-w-[calc(100%-16px)] flex flex-wrap items-center gap-1 rounded-xl bg-[#080E1A]/96 border border-[#334A6D] px-2.5 py-1 shadow-lg text-[11px]`}
            >
              <Ruler className="w-3.5 h-3.5 text-[#38BDF8] shrink-0" aria-hidden="true" />
              <span className="font-mono-tabular text-[#EDF4FC] font-semibold mr-0.5 hidden sm:inline">
                Regla
              </span>
              <button
                type="button"
                onClick={() => setCaliperFineMode((v) => !v)}
                aria-pressed={caliperFineMode}
                title="Amortiguación fina al ajustar extremos A y B para evitar saltos"
                className={`min-h-[26px] px-2 rounded-md border text-[10px] font-mono-tabular transition-colors ${
                  caliperFineMode
                    ? 'bg-[#38BDF8]/20 border-[#38BDF8] text-[#38BDF8] font-bold'
                    : 'bg-[#131E33] border-[#24344D] text-[#CBD9EC] hover:border-[#38BDF8]'
                }`}
              >
                {caliperFineMode ? 'Fino 0.45×' : 'Normal 1×'}
              </button>
              {pinnedCaliperRef.current && (
                <button
                  type="button"
                  onClick={() => {
                    pinnedCaliperRef.current = null;
                    draftAnnRef.current = null;
                    setDraftAnn(null);
                    scheduleOverlayRedraw();
                  }}
                  className="min-h-[26px] px-2 rounded-md border border-[#E5B85C]/70 bg-[#E5B85C]/15 text-[10px] font-semibold text-[#E5B85C]"
                >
                  Soltar A
                </button>
              )}
            </div>
          )}

          {/* Floating Eraser Size Quick Controls (Pizarra + Live) */}
          {tool === 'eraser' && (
            <div
              className={`absolute ${
                isLiveFocus
                  ? isEcgBg
                    ? loupePinned
                      ? 'top-[108px]'
                      : 'top-[66px]'
                    : loupePinned
                      ? 'top-[80px]'
                      : 'top-[38px]'
                  : loupePinned
                    ? 'top-12'
                    : 'top-2'
              } left-2 z-20 max-w-[calc(100%-16px)] flex flex-wrap items-center gap-1 rounded-xl bg-[#080E1A]/96 border border-[#E34F55]/75 px-2.5 py-1 shadow-lg text-[11px]`}
            >
              <Eraser className="w-3.5 h-3.5 text-[#FCA5A5] shrink-0" aria-hidden="true" />
              <span className="font-mono-tabular text-[#EDF4FC] font-semibold mr-0.5 hidden sm:inline">
                Borrador
              </span>
              {ERASER_SIZES.map((es) => (
                <button
                  key={es.id}
                  type="button"
                  onClick={() => setEraserSize(es.value)}
                  className={`min-h-[26px] px-1.5 rounded-md font-mono-tabular border text-[10px] transition-colors ${
                    Math.abs(eraserSize - es.value) <= 2
                      ? 'bg-[#E34F55] border-[#E34F55] text-white font-bold'
                      : 'bg-[#131E33] border-[#24344D] text-[#CBD9EC] hover:border-[#E34F55]'
                  }`}
                >
                  {es.label}
                </button>
              ))}
              <input
                type="range"
                min={12}
                max={96}
                step={2}
                value={eraserSize}
                aria-label="Tamaño del borrador"
                onChange={(e) => setEraserSize(Number(e.target.value))}
                className="w-16 sm:w-20 accent-[#E34F55] cursor-pointer touch-none"
              />
              <span className="font-mono-tabular text-[10px] text-[#FCA5A5] font-semibold">
                {eraserSize}px
              </span>
            </div>
          )}

          {/* Floating Magnifier Loupe Controls */}
          {(tool === 'loupe' || loupePinned) && (
            <div
              className={`absolute ${
                isLiveFocus
                  ? isEcgBg
                    ? 'top-[66px]'
                    : 'top-[38px]'
                  : 'top-2'
              } left-2 z-20 max-w-[calc(100%-16px)] flex flex-wrap items-center gap-1 rounded-xl bg-[#080E1A]/96 border border-[#38BDF8] px-2.5 py-1 shadow-lg text-[11px]`}
            >
              <Search className="w-3.5 h-3.5 text-[#38BDF8] shrink-0" aria-hidden="true" />
              <span className="font-mono-tabular text-[#EDF4FC] font-semibold mr-1 hidden sm:inline">
                Lupa
              </span>
              {[2, 2.5, 3, 4].map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setLoupeZoom(lvl)}
                  className={`min-h-[26px] px-1.5 rounded-md font-mono-tabular border text-[10px] transition-colors ${
                    loupeZoom === lvl
                      ? 'bg-[#38BDF8] border-[#38BDF8] text-[#061221] font-bold'
                      : 'bg-[#131E33] border-[#24344D] text-[#CBD9EC] hover:border-[#38BDF8]'
                  }`}
                >
                  {lvl}×
                </button>
              ))}
              <button
                type="button"
                onClick={() => setLoupePinned((v) => !v)}
                disabled={!loupePos && !loupePinned}
                title={loupePinned ? 'Soltar lupa' : 'Fijar lupa en su posición actual'}
                className={`min-h-[26px] px-1.5 rounded-md border text-[10px] inline-flex items-center gap-1 disabled:opacity-40 ${
                  loupePinned
                    ? 'bg-[#F59E0B]/20 border-[#F59E0B] text-[#F59E0B]'
                    : 'bg-[#131E33] border-[#24344D] text-[#CBD9EC] hover:text-[#EDF4FC]'
                }`}
              >
                {loupePinned ? (
                  <PinOff className="w-3 h-3" aria-hidden="true" />
                ) : (
                  <Pin className="w-3 h-3" aria-hidden="true" />
                )}
                <span className="hidden sm:inline">{loupePinned ? 'Soltar' : 'Fijar'}</span>
              </button>
              {(loupePinned || loupePos) && (
                <button
                  type="button"
                  onClick={() => {
                    setLoupePinned(false);
                    loupePosRef.current = null;
                    setLoupePos(null);
                    scheduleOverlayRedraw();
                  }}
                  aria-label="Ocultar lupa"
                  title="Ocultar lupa"
                  className="min-h-[26px] px-1.5 rounded-md border border-[#24344D] bg-[#131E33] text-[#889DBB] hover:text-[#E34F55]"
                >
                  <X className="w-3 h-3" aria-hidden="true" />
                </button>
              )}
            </div>
          )}

          {/* Floating Marching Calipers (R-R / P-P) Controls */}
          {marching.active && (
            <div
              className={`absolute ${
                isLiveFocus
                  ? isEcgBg
                    ? tool === 'loupe' || loupePinned
                      ? 'top-[108px] sm:top-[66px]'
                      : 'top-[66px]'
                    : tool === 'loupe' || loupePinned
                      ? 'top-[80px] sm:top-[38px]'
                      : 'top-[38px]'
                  : tool === 'loupe' || loupePinned
                    ? 'top-12 sm:top-2'
                    : 'top-2'
              } right-2 z-20 flex flex-wrap items-center justify-end gap-1 max-w-[calc(100%-16px)] rounded-xl bg-[#080E1A]/96 border border-[#334A6D] px-2.5 py-1 shadow-lg text-[11px]`}
            >
              <button
                type="button"
                onClick={() =>
                  setMarching((prev) => ({
                    ...prev,
                    mode: prev.mode === 'RR' ? 'PP' : 'RR',
                  }))
                }
                title="Alternar entre compás R-R y P-P"
                className={`min-h-[26px] px-2 rounded-md font-mono-tabular font-bold border text-[10px] ${
                  marching.mode === 'RR'
                    ? 'bg-[#0EA5E9]/20 border-[#0EA5E9] text-[#38BDF8]'
                    : 'bg-[#F59E0B]/20 border-[#F59E0B] text-[#F59E0B]'
                }`}
              >
                {marching.mode === 'RR' ? 'R-R' : 'P-P'}
              </button>
              <span
                ref={marchingReadoutRef}
                className="font-mono-tabular text-[10px] text-[#EDF4FC] px-1 whitespace-nowrap"
              >
                {marchingReadout}
              </span>
              <button
                type="button"
                onClick={() => stepMarching(-1)}
                title="Caminar compás un paso a la izquierda"
                className="min-h-[26px] px-1.5 rounded-md border border-[#24344D] bg-[#131E33] hover:border-[#38BDF8] text-[#CBD9EC] text-[10px] inline-flex items-center"
              >
                <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Paso</span>
              </button>
              <button
                type="button"
                onClick={() => stepMarching(1)}
                title="Caminar compás un paso a la derecha"
                className="min-h-[26px] px-1.5 rounded-md border border-[#24344D] bg-[#131E33] hover:border-[#38BDF8] text-[#CBD9EC] text-[10px] inline-flex items-center"
              >
                <span className="hidden sm:inline">Paso</span>
                <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() =>
                  setMarching((prev) => ({ ...prev, locked: !prev.locked }))
                }
                aria-pressed={marching.locked}
                title={marching.locked ? 'Desbloquear apertura' : 'Bloquear apertura del compás'}
                className={`min-h-[26px] px-1.5 rounded-md border text-[10px] inline-flex items-center ${
                  marching.locked
                    ? 'bg-[#38BDF8]/20 border-[#38BDF8] text-[#38BDF8]'
                    : 'bg-[#131E33] border-[#24344D] text-[#889DBB] hover:text-[#EDF4FC]'
                }`}
              >
                {marching.locked ? (
                  <Lock className="w-3 h-3" aria-hidden="true" />
                ) : (
                  <Unlock className="w-3 h-3" aria-hidden="true" />
                )}
              </button>
              <button
                type="button"
                onClick={() =>
                  setMarching((prev) => ({
                    ...prev,
                    showGhostSteps: !prev.showGhostSteps,
                  }))
                }
                aria-pressed={marching.showGhostSteps}
                title="Mostrar u ocultar líneas de marcha periódicas"
                className={`min-h-[26px] px-1.5 rounded-md border text-[10px] ${
                  marching.showGhostSteps
                    ? 'bg-[#1B2942] border-[#38BDF8] text-[#BAE6FD]'
                    : 'bg-[#131E33] border-[#24344D] text-[#889DBB]'
                }`}
              >
                Pasos
              </button>
              <button
                type="button"
                onClick={() => {
                  setMarching((prev) => ({ ...prev, active: false }));
                  if (tool === 'march') setTool('pan');
                }}
                aria-label="Cerrar compás de marcha"
                className="min-h-[26px] px-1.5 rounded-md border border-[#24344D] bg-[#131E33] text-[#889DBB] hover:border-[#E34F55] hover:text-[#E34F55]"
              >
                <X className="w-3 h-3" aria-hidden="true" />
              </button>
            </div>
          )}

          {/* Non-layout-shifting Revealed Diagnosis Overlay (cleanly wrapped, zero horizontal clipping) */}
          {isEcgBg && blindMode && revealed && (
            <div
              className={`pointer-events-none absolute ${
                isLiveFocus ? 'top-[64px]' : 'top-2'
              } inset-x-2 z-[25] flex justify-center`}
            >
              <div className="pointer-events-auto w-full max-w-3xl rounded-xl border border-[#38BDF8] bg-[#080E1A]/96 px-3 py-2 shadow-xl flex items-start gap-2 text-xs min-w-0">
                <span className="font-mono-tabular text-[10px] text-[#38BDF8] font-semibold shrink-0 pt-0.5">
                  DIAGNÓSTICO:
                </span>
                <div className="flex-1 min-w-0 max-h-[28dvh] overflow-y-auto text-xs leading-snug break-words">
                  <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                    <strong className="text-[#EDF4FC] font-semibold">{ecgSource.title}</strong>
                    <span className="text-[11px] font-mono-tabular text-[#889DBB]">
                      (PR {ecgSource.prLabel} · QRS {ecgSource.qrsLabel} · QTc {ecgSource.qtcLabel})
                    </span>
                    {ecgSource.findings[0] && (
                      <span className="text-[11px] text-[#BAE6FD]">
                        · {ecgSource.findings[0]}
                      </span>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setRevealed(false)}
                  aria-label="Ocultar diagnóstico"
                  title="Ocultar diagnóstico"
                  className="w-6 h-6 shrink-0 rounded-md border border-[#24344D] bg-[#152238] text-[#889DBB] hover:border-[#38BDF8] hover:text-[#EDF4FC] inline-flex items-center justify-center"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          )}

          {/* Inline floating text input dialog when user taps with Text tool */}
          {pendingTextPt && (
            <div className="absolute inset-0 z-30 bg-[#060B14]/45 overflow-y-auto flex items-center justify-center p-3 sm:p-4">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  commitPendingText();
                }}
                className="w-full max-w-sm max-h-[calc(100dvh-2rem)] overflow-y-auto border border-[#38BDF8] bg-[#0F172A] p-3.5 space-y-2.5 shadow-xl my-auto"
              >
                <div className="text-xs font-semibold text-[#EDF4FC]">
                  Agregar etiqueta sobre la pizarra
                </div>
                <input
                  type="text"
                  autoFocus
                  value={pendingTextValue}
                  onChange={(e) => setPendingTextValue(e.target.value)}
                  placeholder='Ej: "Onda delta", "ST ↑ 3 mm", "PR 280 ms"'
                  className="w-full min-h-[38px] px-3 bg-[#0B1220] border border-[#24344D] text-xs text-[#EDF4FC] focus:outline-none focus:border-[#38BDF8]"
                />
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setPendingTextPt(null)}
                    className="min-h-[34px] px-3 border border-[#24344D] bg-[#0B1220] text-xs text-[#889DBB]"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="min-h-[34px] px-3 bg-[#38BDF8] text-[#061221] text-xs font-semibold"
                  >
                    Insertar texto
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Live Interactive Pinned Widgets on the Infinite White Canvas */}
          {pinnedWidgets.length > 0 && (() => {
            const baseScale = Math.min(stageSize.w / WORLD_W, stageSize.h / WORLD_H);
            const curScale = Math.max(0.05, baseScale * zoom);
            const ox = (stageSize.w - WORLD_W * curScale) / 2 + pan.x;
            const oy = (stageSize.h - WORLD_H * curScale) / 2 + pan.y;
            const interactive = tool === 'pan';

            return (
              <div
                className="absolute inset-0 overflow-hidden pointer-events-none"
                style={{ zIndex: 5 }}
              >
                {pinnedWidgets.map((w, idx) => {
                  const leftPx = ox + w.x * curScale;
                  const topPx = oy + w.y * curScale;
                  const cssScale = (w.w * curScale) / w.innerW;

                  const handleMovePointerDown = (e: React.PointerEvent<HTMLElement>) => {
                    if (!interactive || widgetsLocked) return;
                    e.stopPropagation();
                    try {
                      e.currentTarget.setPointerCapture(e.pointerId);
                    } catch {
                      // Ignore synthetic capture errors
                    }
                    bringWidgetToFront(w.id);
                    draggingWidgetRef.current = {
                      mode: 'move',
                      id: w.id,
                      startClientX: e.clientX,
                      startClientY: e.clientY,
                      origX: w.x,
                      origY: w.y,
                      liveX: w.x,
                      liveY: w.y,
                    };
                  };

                  const handleMovePointerMove = (e: React.PointerEvent<HTMLElement>) => {
                    const d = draggingWidgetRef.current;
                    if (!d || d.mode !== 'move' || d.id !== w.id) return;
                    e.stopPropagation();
                    const dxWorld = (e.clientX - d.startClientX) / curScale;
                    const dyWorld = (e.clientY - d.startClientY) / curScale;
                    d.liveX = d.origX + dxWorld;
                    d.liveY = d.origY + dyWorld;
                    const el = widgetElemRefs.current.get(w.id);
                    if (el) {
                      const nextLeftPx = ox + d.liveX * curScale;
                      const nextTopPx = oy + d.liveY * curScale;
                      el.style.transform = `translate3d(${nextLeftPx}px, ${nextTopPx}px, 0) scale(${cssScale})`;
                    }
                  };

                  const handleMovePointerEnd = (e: React.PointerEvent<HTMLElement>) => {
                    const d = draggingWidgetRef.current;
                    if (d?.id === w.id && d.mode === 'move') {
                      e.stopPropagation();
                      try {
                        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                          e.currentTarget.releasePointerCapture(e.pointerId);
                        }
                      } catch {
                        // Ignore synthetic release errors
                      }
                      draggingWidgetRef.current = null;
                      const { liveX, liveY } = d;
                      setPinnedWidgets((prev) =>
                        prev.map((item) =>
                          item.id === w.id ? { ...item, x: liveX, y: liveY } : item
                        )
                      );
                    }
                  };

                  return (
                    <div
                      key={w.id}
                      ref={(el) => {
                        if (el) widgetElemRefs.current.set(w.id, el);
                        else widgetElemRefs.current.delete(w.id);
                      }}
                      onWheel={(e) => {
                        if (!interactive) return;
                        e.stopPropagation();
                        zoomAtClientPoint(e.clientX, e.clientY, e.deltaY);
                      }}
                      onPointerDown={(e) => {
                        if (!interactive) return;
                        bringWidgetToFront(w.id);
                        lastFocusWorldRef.current = clientToWorld(e.clientX, e.clientY);
                        if (e.pointerType === 'mouse' && e.button !== 0) return;
                        if (e.pointerType === 'mouse' || e.isPrimary) {
                          activePointersRef.current.clear();
                          pinchStartRef.current = null;
                          wasPinchGestureRef.current = false;
                        }
                        const targetEl = e.target as HTMLElement | null;
                        const isProtectedControl =
                          !widgetsLocked &&
                          Boolean(targetEl?.closest('[data-no-board-pan="true"], input, textarea, select'));
                        // Block 1-finger panning over sliders / inside hexaxial circle when unlocked,
                        // but still allow a 2nd finger to initiate pinch-zoom/pan!
                        if (isProtectedControl && activePointersRef.current.size === 0) {
                          return;
                        }
                        const isClickableControl = Boolean(
                          targetEl?.closest(
                            widgetsLocked
                              ? 'button, a, [data-criteria-check="true"]'
                              : 'button, a, input, select, textarea, [data-criteria-check="true"], [data-no-board-pan="true"]'
                          )
                        );
                        activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
                        if (activePointersRef.current.size === 2) {
                          widgetPanDragRef.current = null;
                          panDragStartRef.current = null;
                          startPinchFromActivePointers();
                          try {
                            e.currentTarget.setPointerCapture(e.pointerId);
                          } catch {
                            // Ignore capture errors on synthetic pointers
                          }
                          return;
                        }
                        if (activePointersRef.current.size > 2) return;

                        if (!isClickableControl) {
                          try {
                            e.currentTarget.setPointerCapture(e.pointerId);
                          } catch {
                            // Ignore capture errors on synthetic pointers
                          }
                        }

                        widgetPanDragRef.current = {
                          pointerId: e.pointerId,
                          startClientX: e.clientX,
                          startClientY: e.clientY,
                          origPanX: panRef.current.x,
                          origPanY: panRef.current.y,
                          didDrag: false,
                          dragThreshold: isClickableControl ? 8 : 4,
                        };
                      }}
                      onPointerMove={(e) => {
                        if (!interactive || !activePointersRef.current.has(e.pointerId)) return;
                        activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

                        if (activePointersRef.current.size === 2 && pinchStartRef.current) {
                          updatePinchFromActivePointers();
                          return;
                        }

                        const drag = widgetPanDragRef.current;
                        if (!drag || drag.pointerId !== e.pointerId) return;
                        const dx = e.clientX - drag.startClientX;
                        const dy = e.clientY - drag.startClientY;
                        const threshold = drag.dragThreshold ?? 4;
                        if (!drag.didDrag && Math.hypot(dx, dy) >= threshold) {
                          drag.didDrag = true;
                          lastFocusWorldRef.current = null;
                          if (!e.currentTarget.hasPointerCapture(e.pointerId)) {
                            try {
                              e.currentTarget.setPointerCapture(e.pointerId);
                            } catch {
                              // Ignore capture errors
                            }
                          }
                        }
                        if (drag.didDrag) {
                          isGestureActiveRef.current = true;
                          applyPanOnly(
                            {
                              x: drag.origPanX + dx,
                              y: drag.origPanY + dy,
                            },
                            'raf-only'
                          );
                        }
                      }}
                      onPointerUp={(e) => {
                        const wasPinching = Boolean(pinchStartRef.current);
                        activePointersRef.current.delete(e.pointerId);
                        if (activePointersRef.current.size < 2) {
                          pinchStartRef.current = null;
                        }
                        if (wasPinching && activePointersRef.current.size === 1) {
                          const remainingEntry = activePointersRef.current.entries().next().value;
                          if (remainingEntry) {
                            widgetPanDragRef.current = {
                              pointerId: remainingEntry[0],
                              startClientX: remainingEntry[1].x,
                              startClientY: remainingEntry[1].y,
                              origPanX: panRef.current.x,
                              origPanY: panRef.current.y,
                              didDrag: true,
                            };
                            panDragStartRef.current = {
                              clientX: remainingEntry[1].x,
                              clientY: remainingEntry[1].y,
                              panX: panRef.current.x,
                              panY: panRef.current.y,
                            };
                          }
                          return;
                        }
                        const drag = widgetPanDragRef.current;
                        let didDoubleTapZoom = false;
                        if (drag && drag.pointerId === e.pointerId) {
                          const wasTap = !drag.didDrag && !wasPinching;
                          if (drag.didDrag) {
                            suppressWidgetClickUntilRef.current = performance.now() + 280;
                          }
                          try {
                            if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                              e.currentTarget.releasePointerCapture(e.pointerId);
                            }
                          } catch {
                            // Ignore release errors
                          }
                          widgetPanDragRef.current = null;
                          const isCriteriaCheckTap = Boolean(
                            (e.target as HTMLElement | null)?.closest('[data-criteria-check="true"]')
                          );
                          if (wasTap && widgetsLocked && !isCriteriaCheckTap && activePointersRef.current.size === 0) {
                            const now = performance.now();
                            const prev = lastTapRef.current;
                            if (prev && now - prev.t < 320 && Math.hypot(e.clientX - prev.x, e.clientY - prev.y) < 32) {
                              lastTapRef.current = null;
                              const stageEl = displayCanvasRef.current ?? stageRef.current;
                              if (stageEl) {
                                const rect = stageEl.getBoundingClientRect();
                                const sx = e.clientX - rect.left;
                                const sy = e.clientY - rect.top;
                                didDoubleTapZoom = true;
                                if (zoomRef.current >= 1.8) {
                                  zoomToLevelAtScreenPoint(sx, sy, 1, true, 'immediate');
                                } else {
                                  zoomToLevelAtScreenPoint(sx, sy, Math.max(2.2, zoomRef.current * 1.9), true, 'immediate');
                                }
                              }
                            } else {
                              lastTapRef.current = { t: now, x: e.clientX, y: e.clientY };
                            }
                          }
                        }
                        if (activePointersRef.current.size === 0) {
                          const wasGesture = isGestureActiveRef.current;
                          isGestureActiveRef.current = false;
                          if (wasGesture) {
                            scheduleRedraw();
                          }
                          if (!didDoubleTapZoom) {
                            flushViewportCommit();
                          }
                        }
                      }}
                      onPointerCancel={(e) => {
                        activePointersRef.current.delete(e.pointerId);
                        if (activePointersRef.current.size < 2) {
                          pinchStartRef.current = null;
                        }
                        if (widgetPanDragRef.current?.pointerId === e.pointerId) {
                          widgetPanDragRef.current = null;
                        }
                        if (activePointersRef.current.size === 0) {
                          const wasGesture = isGestureActiveRef.current;
                          isGestureActiveRef.current = false;
                          if (wasGesture) {
                            scheduleRedraw();
                          }
                          flushViewportCommit();
                        }
                      }}
                      onClickCapture={(e) => {
                        if (performance.now() < suppressWidgetClickUntilRef.current) {
                          e.preventDefault();
                          e.stopPropagation();
                        }
                      }}
                      style={{
                        position: 'absolute',
                        left: 0,
                        top: 0,
                        width: `${w.innerW}px`,
                        zIndex: w.z ?? idx + 1,
                        transform: `translate3d(${leftPx}px, ${topPx}px, 0) scale(${cssScale})`,
                        transformOrigin: 'top left',
                      }}
                      className={`border-2 flex flex-row items-stretch ${
                        widgetsLocked ? 'border-[#E5B85C]/90' : 'border-[#38BDF8]/85'
                      } bg-[#0F172A] shadow-2xl overflow-hidden ${
                        interactive ? 'pointer-events-auto touch-none' : 'pointer-events-none opacity-95'
                      }`}
                    >
                      {/* Dedicated Left-Side Drag Strip (Banda Lateral Izquierda) */}
                      <div
                        role="button"
                        tabIndex={-1}
                        aria-label={`Banda lateral para arrastrar ${w.title}`}
                        title={
                          widgetsLocked
                            ? 'Controles bloqueados: arrastra para mover la pizarra'
                            : 'Arrastra desde esta banda lateral izquierda para mover la ventana libremente'
                        }
                        onPointerDown={handleMovePointerDown}
                        onPointerMove={handleMovePointerMove}
                        onPointerUp={handleMovePointerEnd}
                        onPointerCancel={handleMovePointerEnd}
                        className={`w-9 shrink-0 border-r border-[#24344D] flex flex-col items-center justify-center gap-3 touch-none select-none transition-colors ${
                          widgetsLocked
                            ? 'bg-[#0F172A] cursor-grab active:cursor-grabbing'
                            : 'bg-[#131E33] hover:bg-[#1B2942] active:bg-[#233452] cursor-move'
                        }`}
                      >
                        <GripVertical
                          className={`w-4 h-4 shrink-0 ${
                            widgetsLocked ? 'text-[#E5B85C]' : 'text-[#38BDF8]'
                          }`}
                          aria-hidden="true"
                        />
                        <span
                          className={`text-[9px] font-mono-tabular font-bold tracking-widest uppercase [writing-mode:vertical-rl] rotate-180 ${
                            widgetsLocked ? 'text-[#E5B85C]/80' : 'text-[#7DD3FC]'
                          }`}
                        >
                          {widgetsLocked ? 'Fijo' : 'Mover'}
                        </span>
                        <GripVertical
                          className={`w-4 h-4 shrink-0 ${
                            widgetsLocked ? 'text-[#E5B85C]' : 'text-[#38BDF8]'
                          }`}
                          aria-hidden="true"
                        />
                      </div>

                      <div className="flex-1 min-w-0 flex flex-col">
                        {/* Draggable Widget Header Bar */}
                        <div
                          onPointerDown={handleMovePointerDown}
                          onPointerMove={handleMovePointerMove}
                          onPointerUp={handleMovePointerEnd}
                          onPointerCancel={handleMovePointerEnd}
                          className={`min-h-[34px] px-2.5 py-1.5 bg-[#131E33] border-b border-[#24344D] flex items-center justify-between gap-2 touch-none select-none ${
                            widgetsLocked ? 'cursor-grab active:cursor-grabbing' : 'cursor-move'
                          }`}
                        >
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className="text-xs font-semibold text-[#EDF4FC] leading-snug">
                              {w.title}
                            </span>
                          </div>
                          <div
                            className="flex items-center gap-1 shrink-0"
                            onPointerDown={(e) => e.stopPropagation()}
                          >
                            <button
                              type="button"
                              onClick={() => setWidgetsLocked((v) => !v)}
                              aria-pressed={widgetsLocked}
                              aria-label={
                                widgetsLocked
                                  ? 'Desbloquear controles interactivos'
                                  : 'Candado: bloquear controles para mover la pizarra sin tocarlos'
                              }
                              title={
                                widgetsLocked
                                  ? 'Desbloquear controles interactivos'
                                  : 'Candado: bloquear controles para arrastrar la pizarra libremente'
                              }
                              className={`w-6 h-6 border flex items-center justify-center transition-colors ${
                                widgetsLocked
                                  ? 'bg-[#E5B85C] border-[#E5B85C] text-[#061221]'
                                  : 'bg-[#0B1220] border-[#24344D] text-[#CBD9EC] hover:border-[#38BDF8]'
                              }`}
                            >
                              {widgetsLocked ? (
                                <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                              ) : (
                                <Unlock className="w-3.5 h-3.5" aria-hidden="true" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => nudgeWidgetSize(w.id, 0.85)}
                              aria-label="Reducir tamaño"
                              title="Reducir tamaño"
                              className="w-6 h-6 border border-[#24344D] bg-[#0B1220] text-[#CBD9EC] hover:border-[#38BDF8] text-xs font-mono-tabular flex items-center justify-center"
                            >
                              −
                            </button>
                            <button
                              type="button"
                              onClick={() => nudgeWidgetSize(w.id, 1.18)}
                              aria-label="Aumentar tamaño"
                              title="Aumentar tamaño"
                              className="w-6 h-6 border border-[#24344D] bg-[#0B1220] text-[#CBD9EC] hover:border-[#38BDF8] text-xs font-mono-tabular flex items-center justify-center"
                            >
                              +
                            </button>
                            <button
                              type="button"
                              onClick={() => removePinnedWidget(w.id)}
                              aria-label={`Quitar ${w.title} de la pizarra`}
                              title="Quitar de la pizarra"
                              className="w-6 h-6 border border-[#24344D] bg-[#0B1220] text-[#889DBB] hover:border-[#E34F55] hover:text-[#E34F55] flex items-center justify-center"
                            >
                              <X className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </div>

                        {/* Interactive Widget Body (flush without extra concentric inset frame) */}
                        <div
                          className={`bg-[#0B1220] ${
                            interactive ? 'touch-none cursor-grab active:cursor-grabbing' : ''
                          }`}
                        >
                          <div className={widgetsLocked ? 'pointer-events-none select-none opacity-95' : ''}>
                            {w.kind === 'hexaxial' && <HexaxialAxisCard compact />}
                            {w.kind === 'electrodes' && (
                              <ClinicalAnatomyAtlas initialTab="electrodes" compact />
                            )}
                            {w.kind === 'conduction' && (
                              <ClinicalAnatomyAtlas initialTab="conduction" compact />
                            )}
                            {w.kind === 'heart3d' && <Heart3DTerritoriesPanel compact />}
                            {w.kind === 'measures' && <EcgWaveMeasurementsCard compact />}
                            {w.kind === 'rhythm_guide' && <RhythmReadingCard compact />}
                            {w.kind === 'criteria_card' && w.criteriaId && (
                              <PinnedCriteriaWidget
                                criteriaId={w.criteriaId}
                                checkedMap={w.criteriaChecks}
                                onToggleCheck={(checkIdx) =>
                                  setPinnedWidgets((prev) =>
                                    prev.map((item) =>
                                      item.id === w.id
                                        ? {
                                            ...item,
                                            criteriaChecks: {
                                              ...(item.criteriaChecks ?? {}),
                                              [checkIdx]: !item.criteriaChecks?.[checkIdx],
                                            },
                                          }
                                        : item
                                    )
                                  )
                                }
                              />
                            )}
                            {w.kind === 'fundamental_atlas' && w.atlasId && (
                              <VisualAtlasStage
                                atlas={getVisualAtlasById(w.atlasId)}
                                compact
                                syncKey={w.id}
                              />
                            )}
                            {w.kind === 'hd_plate' && w.plateKey && (
                              <PinnedMedicalPlateWidget
                                plateKey={w.plateKey}
                                onSetAsBackground={handleSelectPlateBg}
                              />
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Bottom-right corner drag-to-resize handle */}
                      {interactive && !widgetsLocked && (
                        <div
                          role="separator"
                          aria-label="Redimensionar tarjeta"
                          title="Arrastra para cambiar tamaño"
                          onPointerDown={(e) => {
                            e.stopPropagation();
                            try {
                              e.currentTarget.setPointerCapture(e.pointerId);
                            } catch {
                              // Ignore synthetic capture errors
                            }
                            draggingWidgetRef.current = {
                              mode: 'resize',
                              id: w.id,
                              startClientX: e.clientX,
                              origW: w.w,
                              liveW: w.w,
                            };
                          }}
                          onPointerMove={(e) => {
                            const d = draggingWidgetRef.current;
                            if (!d || d.mode !== 'resize' || d.id !== w.id) return;
                            e.stopPropagation();
                            const nextW = Math.max(
                              420,
                              Math.min(2200, Math.round(d.origW + (e.clientX - d.startClientX) / curScale))
                            );
                            d.liveW = nextW;
                            const el = widgetElemRefs.current.get(w.id);
                            if (el) {
                              const nextCssScale = (nextW * curScale) / w.innerW;
                              el.style.transform = `translate3d(${leftPx}px, ${topPx}px, 0) scale(${nextCssScale})`;
                            }
                          }}
                          onPointerUp={(e) => {
                            const d = draggingWidgetRef.current;
                            if (d?.id === w.id && d.mode === 'resize') {
                              e.stopPropagation();
                              try {
                                if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                                  e.currentTarget.releasePointerCapture(e.pointerId);
                                }
                              } catch {
                                // Ignore synthetic release errors
                              }
                              draggingWidgetRef.current = null;
                              const { liveW } = d;
                              setPinnedWidgets((prev) =>
                                prev.map((item) => (item.id === w.id ? { ...item, w: liveW } : item))
                              );
                            }
                          }}
                          onPointerCancel={(e) => {
                            const d = draggingWidgetRef.current;
                            if (d?.id === w.id && d.mode === 'resize') {
                              e.stopPropagation();
                              try {
                                if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                                  e.currentTarget.releasePointerCapture(e.pointerId);
                                }
                              } catch {
                                // Ignore synthetic release errors
                              }
                              draggingWidgetRef.current = null;
                              const { liveW } = d;
                              setPinnedWidgets((prev) =>
                                prev.map((item) => (item.id === w.id ? { ...item, w: liveW } : item))
                              );
                            }
                          }}
                          className="absolute bottom-0 right-0 w-9 h-9 cursor-nwse-resize touch-none flex items-end justify-end p-1 bg-[#131E33]/85 border-t border-l border-[#38BDF8]/75"
                        >
                          <div className="w-3 h-3 border-r-2 border-b-2 border-[#38BDF8]" />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            );
          })()}

          {/* Optical DOM Magnifier Lens Extension for Pinned Atlases & Diagrams (z-12) */}
          {pinnedWidgets.length > 0 && (tool === 'loupe' || loupePinned) && loupePos && (() => {
            const cw = Math.max(200, stageSize.w);
            const ch = Math.max(200, stageSize.h);
            const radius = cw < 520 ? 64 : 86;
            const { lensX, lensY } = computeLoupeLensPosition(
              loupePos.screenX,
              loupePos.screenY,
              loupePos.isTouch,
              cw,
              ch,
              radius
            );
            const baseScale = Math.min(cw / WORLD_W, ch / WORLD_H);
            const curScale = Math.max(0.05, baseScale * zoom);
            const ox = (cw - WORLD_W * curScale) / 2 + pan.x;
            const oy = (ch - WORLD_H * curScale) / 2 + pan.y;

            // Only show DOM lens mirror when the loupe region intersects at least one pinned widget
            const loupeWorldRadius = radius / (curScale * loupeZoom);
            const hitsWidget = pinnedWidgets.some((w) => {
              const approxH = (w.w * 1.15);
              return (
                loupePos.worldX + loupeWorldRadius >= w.x &&
                loupePos.worldX - loupeWorldRadius <= w.x + w.w &&
                loupePos.worldY + loupeWorldRadius >= w.y &&
                loupePos.worldY - loupeWorldRadius <= w.y + approxH
              );
            });
            if (!hitsWidget) return null;

            return (
              <div
                className="absolute pointer-events-none rounded-full overflow-hidden"
                style={{
                  zIndex: 12,
                  left: `${lensX - radius}px`,
                  top: `${lensY - radius}px`,
                  width: `${radius * 2}px`,
                  height: `${radius * 2}px`,
                }}
              >
                <div
                  className="relative"
                  style={{
                    width: `${cw}px`,
                    height: `${ch}px`,
                    transform: `translate(${radius - loupePos.screenX * loupeZoom}px, ${
                      radius - loupePos.screenY * loupeZoom
                    }px) scale(${loupeZoom})`,
                    transformOrigin: '0 0',
                  }}
                >
                  {pinnedWidgets.map((w, idx) => {
                    const leftPx = ox + w.x * curScale;
                    const topPx = oy + w.y * curScale;
                    const cssScale = (w.w * curScale) / w.innerW;
                    return (
                      <div
                        key={`loupe-${w.id}`}
                        style={{
                          position: 'absolute',
                          left: 0,
                          top: 0,
                          width: `${w.innerW}px`,
                          zIndex: w.z ?? idx + 1,
                          transform: `translate3d(${leftPx}px, ${topPx}px, 0) scale(${cssScale})`,
                          transformOrigin: 'top left',
                        }}
                        className="border-2 border-[#38BDF8]/85 bg-[#0F172A] overflow-hidden flex flex-row items-stretch"
                      >
                        <div className="w-9 shrink-0 border-r border-[#24344D] bg-[#131E33]" />
                        <div className="flex-1 min-w-0 flex flex-col">
                          <div className="px-2.5 py-1.5 bg-[#131E33] border-b border-[#24344D] text-xs font-semibold text-[#EDF4FC] leading-snug">
                            {w.title}
                          </div>
                          <div className="bg-[#0B1220]">
                            {w.kind === 'hexaxial' && <HexaxialAxisCard compact />}
                            {w.kind === 'electrodes' && (
                              <ClinicalAnatomyAtlas initialTab="electrodes" compact />
                            )}
                            {w.kind === 'conduction' && (
                              <ClinicalAnatomyAtlas initialTab="conduction" compact />
                            )}
                            {w.kind === 'heart3d' && (
                              <Heart3DTerritoriesPanel compact mirrorOnly />
                            )}
                            {w.kind === 'measures' && <EcgWaveMeasurementsCard compact />}
                            {w.kind === 'rhythm_guide' && <RhythmReadingCard compact />}
                            {w.kind === 'criteria_card' && w.criteriaId && (
                              <PinnedCriteriaWidget
                                criteriaId={w.criteriaId}
                                checkedMap={w.criteriaChecks}
                              />
                            )}
                            {w.kind === 'fundamental_atlas' && w.atlasId && (
                              <VisualAtlasStage
                                atlas={getVisualAtlasById(w.atlasId)}
                                compact
                                syncKey={w.id}
                                mirrorOnly
                              />
                            )}
                            {w.kind === 'hd_plate' && w.plateKey && (
                              <PinnedMedicalPlateWidget plateKey={w.plateKey} />
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}

                  {/* Vector annotations drawn over the pinned widgets inside the loupe */}
                  <svg
                    width={cw}
                    height={ch}
                    className="absolute inset-0 overflow-visible"
                    style={{ zIndex: 20 }}
                  >
                    <g transform={`translate(${ox}, ${oy}) scale(${curScale})`}>
                      {[...annotations, ...(draftAnnRef.current ? [draftAnnRef.current] : [])].map((ann) => {
                        if ((ann.tool === 'pen' || ann.tool === 'highlighter') && ann.points && ann.points.length > 0) {
                          const d = pointsToSmoothSvgPath(ann.points);
                          return (
                            <path
                              key={`la-${ann.id}`}
                              d={d}
                              fill="none"
                              stroke={ann.color}
                              strokeWidth={ann.tool === 'highlighter' ? ann.width * 4.4 : ann.width}
                              strokeOpacity={ann.tool === 'highlighter' ? 0.32 : 1}
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          );
                        }
                        if (ann.tool === 'arrow' && ann.start && ann.end) {
                          return (
                            <line
                              key={`la-${ann.id}`}
                              x1={ann.start.x}
                              y1={ann.start.y}
                              x2={ann.end.x}
                              y2={ann.end.y}
                              stroke={ann.color}
                              strokeWidth={ann.width}
                              strokeLinecap="round"
                            />
                          );
                        }
                        if (ann.tool === 'circle' && ann.start && ann.end) {
                          return (
                            <ellipse
                              key={`la-${ann.id}`}
                              cx={(ann.start.x + ann.end.x) / 2}
                              cy={(ann.start.y + ann.end.y) / 2}
                              rx={Math.max(4, Math.abs(ann.end.x - ann.start.x) / 2)}
                              ry={Math.max(4, Math.abs(ann.end.y - ann.start.y) / 2)}
                              fill="none"
                              stroke={ann.color}
                              strokeWidth={ann.width}
                            />
                          );
                        }
                        if (ann.tool === 'caliper' && ann.start && ann.end) {
                          const midX = (ann.start.x + ann.end.x) / 2;
                          const midY = (ann.start.y + ann.end.y) / 2;
                          const badgeText = formatDurationBadge(ann.start, ann.end, activePxPerMm);
                          const lScale = Math.max(0.25, curScale * loupeZoom);
                          const lUi = 1 / lScale;
                          return (
                            <g key={`la-${ann.id}`}>
                              <line
                                x1={ann.start.x}
                                y1={ann.start.y}
                                x2={ann.end.x}
                                y2={ann.end.y}
                                stroke={ann.color}
                                strokeWidth={Math.max(1, 2 * lUi)}
                              />
                              <circle cx={ann.start.x} cy={ann.start.y} r={5 * lUi} fill={ann.color} />
                              <circle cx={ann.end.x} cy={ann.end.y} r={5 * lUi} fill={ann.color} />
                              <text
                                x={midX}
                                y={midY - 12 * lUi}
                                fill={ann.color}
                                fontSize={11 * lUi}
                                fontWeight="700"
                                textAnchor="middle"
                              >
                                {badgeText}
                              </text>
                            </g>
                          );
                        }
                        if (ann.tool === 'text' && ann.start && ann.text) {
                          return (
                            <text
                              key={`la-${ann.id}`}
                              x={ann.start.x}
                              y={ann.start.y}
                              fill={ann.color}
                              fontSize={Math.round(20 + ann.width * 2.2)}
                              fontWeight="700"
                            >
                              {ann.text}
                            </text>
                          );
                        }
                        return null;
                      })}
                    </g>
                  </svg>
                </div>

                {/* Re-render crisp crosshair, double bezel, and zoom tag on top */}
                <div
                  className="absolute inset-0 pointer-events-none flex items-center justify-center"
                  aria-hidden="true"
                >
                  <div className="relative w-7 h-7">
                    <span className="absolute left-0 right-0 top-1/2 h-px bg-[#38BDF8]/60" />
                    <span className="absolute top-0 bottom-0 left-1/2 w-px bg-[#38BDF8]/60" />
                  </div>
                </div>
                <div
                  className="absolute inset-0 rounded-full pointer-events-none"
                  style={{
                    boxShadow: 'inset 0 0 0 2px #38BDF8, inset 0 0 0 5px #0B1220',
                  }}
                />
                <div className="absolute bottom-1 left-1/2 -translate-x-1/2 px-1.5 py-0.5 bg-[#0B1220] border border-[#38BDF8] text-[10px] font-mono-tabular font-bold text-[#38BDF8] whitespace-nowrap">
                  {loupeZoom}×{loupePinned ? ' FIJA' : ''}
                </div>
              </div>
            );
          })()}

          {/* Ephemeral Zoom Anchor Crosshair Feedback */}
          {zoomFocusUi && (
            <div
              key={zoomFocusUi.key}
              className="pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-1/2"
              style={{ left: `${zoomFocusUi.x}px`, top: `${zoomFocusUi.y}px` }}
            >
              <div className="w-7 h-7 rounded-full border-2 border-[#38BDF8] bg-[#38BDF8]/15 shadow-sm animate-ping" />
            </div>
          )}

          {/* Dedicated Lateral Page Scroll Control on the Whiteboard (▲ / drag / ▼) */}
          {!fullscreen && (
            <div
              data-no-board-pan="true"
              onPointerDown={(e) => e.stopPropagation()}
              className="absolute left-1 top-1/2 -translate-y-1/2 z-30 flex flex-col items-center bg-[#0F172A]/95 border border-[#24344D] hover:border-[#38BDF8]/70 rounded shadow-sm overflow-hidden select-none transition-colors"
            >
              <button
                type="button"
                aria-label="Subir scroll de la página"
                title="Subir página"
                onClick={() => {
                  const docEl = document.scrollingElement || document.documentElement;
                  const cur = Math.max(window.scrollY || 0, docEl?.scrollTop || 0);
                  window.scrollTo({ top: Math.max(0, cur - 220), behavior: 'smooth' });
                }}
                className="w-6 h-5 flex items-center justify-center text-[#38BDF8] hover:bg-[#1B2942] active:bg-[#233452] border-b border-[#24344D]/80 transition-colors"
              >
                <ChevronUp className="w-3 h-3" aria-hidden="true" />
              </button>

              <button
                type="button"
                aria-label="Botón lateral de arrastre del scroll"
                title="Desliza arriba o abajo para mover el scroll de la página (toca para ir arriba o centrar)"
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  try {
                    e.currentTarget.setPointerCapture(e.pointerId);
                  } catch {
                    // Ignore capture errors
                  }
                  const docEl = document.scrollingElement || document.documentElement;
                  const origScrollY = Math.max(window.scrollY || 0, docEl?.scrollTop || 0);
                  pageScrollGripRef.current = {
                    pointerId: e.pointerId,
                    startClientY: e.clientY,
                    origScrollY,
                    didDrag: false,
                  };
                  setIsDraggingScrollGrip(true);
                }}
                onPointerMove={(e) => {
                  const drag = pageScrollGripRef.current;
                  if (!drag || drag.pointerId !== e.pointerId) return;
                  e.preventDefault();
                  e.stopPropagation();
                  const dy = e.clientY - drag.startClientY;
                  if (!drag.didDrag && Math.abs(dy) >= 4) {
                    drag.didDrag = true;
                  }
                  const targetY = Math.max(0, drag.origScrollY + dy * 1.6);
                  window.scrollTo({ top: targetY, behavior: 'auto' });
                  const docEl = document.scrollingElement || document.documentElement;
                  if (docEl) docEl.scrollTop = targetY;
                }}
                onPointerUp={(e) => {
                  const drag = pageScrollGripRef.current;
                  if (!drag || drag.pointerId !== e.pointerId) return;
                  e.stopPropagation();
                  if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                    e.currentTarget.releasePointerCapture(e.pointerId);
                  }
                  const wasTap = !drag.didDrag;
                  pageScrollGripRef.current = null;
                  setIsDraggingScrollGrip(false);
                  if (wasTap) {
                    const docEl = document.scrollingElement || document.documentElement;
                    const currentY = Math.max(window.scrollY || 0, docEl?.scrollTop || 0);
                    if (currentY > 24) {
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    } else {
                      stageRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    }
                  }
                }}
                onPointerCancel={(e) => {
                  if (pageScrollGripRef.current?.pointerId === e.pointerId) {
                    pageScrollGripRef.current = null;
                    setIsDraggingScrollGrip(false);
                  }
                }}
                className={`w-6 h-6 flex items-center justify-center touch-none select-none transition-colors ${
                  isDraggingScrollGrip
                    ? 'bg-[#38BDF8] text-[#061221] cursor-ns-resize'
                    : 'bg-transparent hover:bg-[#131E33] text-[#EDF4FC] cursor-ns-resize'
                }`}
              >
                <ChevronsUpDown
                  className={`w-3 h-3 shrink-0 ${
                    isDraggingScrollGrip ? 'text-current' : 'text-[#38BDF8]'
                  }`}
                  aria-hidden="true"
                />
              </button>

              <button
                type="button"
                aria-label="Bajar scroll de la página"
                title="Bajar página"
                onClick={() => {
                  const docEl = document.scrollingElement || document.documentElement;
                  const cur = Math.max(window.scrollY || 0, docEl?.scrollTop || 0);
                  window.scrollTo({ top: cur + 220, behavior: 'smooth' });
                }}
                className="w-6 h-5 flex items-center justify-center text-[#38BDF8] hover:bg-[#1B2942] active:bg-[#233452] border-t border-[#24344D]/80 transition-colors"
              >
                <ChevronDown className="w-3 h-3" aria-hidden="true" />
              </button>
            </div>
          )}

          {/* Floating Pen Thickness & Ink Color Popover in TikTok / Live Mode */}
          {isLiveFocus && liveStyleOpen && (
            <div className="pointer-events-none absolute bottom-12 inset-x-2 z-40 flex justify-center">
              <div className="pointer-events-auto w-full max-w-[360px] rounded-xl bg-[#080E1A]/96 border border-[#38BDF8] p-3 shadow-2xl space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    aria-hidden="true"
                    className="inline-flex items-center justify-center w-6 h-6 rounded-md bg-[#061221] border border-[#24344D] shrink-0"
                  >
                    <span
                      className="rounded-full ring-1 ring-black/25"
                      style={{
                        backgroundColor: tool === 'eraser' ? '#E34F55' : inkColor,
                        opacity: tool === 'highlighter' ? 0.5 : tool === 'eraser' ? 0.85 : 1,
                        width: `${
                          tool === 'eraser'
                            ? Math.max(6, Math.min(18, eraserSize * 0.22))
                            : tool === 'highlighter'
                              ? Math.max(4, Math.min(18, highlighterWidth * 0.34))
                              : Math.max(3, Math.min(17, strokeWidth))
                        }px`,
                        height: `${
                          tool === 'eraser'
                            ? Math.max(6, Math.min(18, eraserSize * 0.22))
                            : tool === 'highlighter'
                              ? Math.max(4, Math.min(18, highlighterWidth * 0.34))
                              : Math.max(3, Math.min(17, strokeWidth))
                        }px`,
                      }}
                    />
                  </span>
                  <span className="text-[11px] font-semibold text-[#EDF4FC]">
                    {tool === 'eraser'
                      ? 'Tamaño del borrador'
                      : tool === 'highlighter'
                        ? 'Grosor del marcador'
                        : 'Grosor de pluma'}
                  </span>
                  <span
                    className={`text-[11px] font-mono-tabular font-bold ${
                      tool === 'eraser' ? 'text-[#FCA5A5]' : 'text-[#38BDF8]'
                    }`}
                  >
                    {tool === 'eraser'
                      ? `${eraserSize}px`
                      : tool === 'highlighter'
                        ? `${highlighterWidth}px`
                        : `${strokeWidth.toFixed(1)}px`}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setLiveStyleOpen(false)}
                  aria-label="Cerrar panel de grosor y color"
                  className="min-h-[26px] px-2.5 rounded-md border border-[#24344D] bg-[#131E33] text-[10px] font-semibold text-[#CBD9EC] hover:border-[#38BDF8]"
                >
                  Listo
                </button>
              </div>

              {tool === 'eraser' ? (
                <div className="space-y-1.5">
                  <input
                    type="range"
                    min={12}
                    max={96}
                    step={2}
                    value={eraserSize}
                    aria-label="Tamaño del borrador"
                    onChange={(e) => setEraserSize(Number(e.target.value))}
                    className="w-full accent-[#E34F55] cursor-pointer"
                  />
                  <div className="grid grid-cols-4 gap-1">
                    {ERASER_SIZES.map((es) => (
                      <button
                        key={es.id}
                        type="button"
                        onClick={() => setEraserSize(es.value)}
                        className={`min-h-[28px] rounded-md border text-[10px] font-mono-tabular ${
                          Math.abs(eraserSize - es.value) <= 2
                            ? 'bg-[#E34F55]/25 border-[#E34F55] text-[#FCA5A5] font-bold'
                            : 'bg-[#131E33] border-[#24344D] text-[#CBD9EC]'
                        }`}
                      >
                        {es.label} px
                      </button>
                    ))}
                  </div>
                </div>
              ) : tool === 'highlighter' ? (
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setHighlighterWidth((w) => Math.max(4, w - 2))}
                      aria-label="Hacer punta del marcador más fina"
                      className="min-h-[28px] min-w-[30px] rounded-md border border-[#24344D] bg-[#131E33] text-xs font-bold text-[#CBD9EC] hover:border-[#38BDF8]"
                    >
                      −
                    </button>
                    <input
                      type="range"
                      min={4}
                      max={64}
                      step={1}
                      value={highlighterWidth}
                      aria-label="Grosor del marcador"
                      onChange={(e) => setHighlighterWidth(Number(e.target.value))}
                      className="flex-1 accent-[#38BDF8] cursor-pointer"
                    />
                    <button
                      type="button"
                      onClick={() => setHighlighterWidth((w) => Math.min(64, w + 2))}
                      aria-label="Hacer punta del marcador más gruesa"
                      className="min-h-[28px] min-w-[30px] rounded-md border border-[#24344D] bg-[#131E33] text-xs font-bold text-[#CBD9EC] hover:border-[#38BDF8]"
                    >
                      +
                    </button>
                  </div>
                  <div className="grid grid-cols-4 gap-1">
                    {HIGHLIGHTER_WIDTHS.map((hw) => (
                      <button
                        key={hw.id}
                        type="button"
                        onClick={() => setHighlighterWidth(hw.value)}
                        className={`min-h-[28px] rounded-md border text-[10px] font-mono-tabular ${
                          Math.abs(highlighterWidth - hw.value) < 0.5
                            ? 'bg-[#38BDF8]/20 border-[#38BDF8] text-[#38BDF8] font-bold'
                            : 'bg-[#131E33] border-[#24344D] text-[#CBD9EC]'
                        }`}
                      >
                        {hw.label} px
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="space-y-1.5">
                  <input
                    type="range"
                    min={1.5}
                    max={20}
                    step={0.5}
                    value={strokeWidth}
                    aria-label="Grosor de pluma"
                    onChange={(e) => setStrokeWidth(Number(e.target.value))}
                    className="w-full accent-[#38BDF8] cursor-pointer"
                  />
                  <div className="grid grid-cols-4 gap-1">
                    {STROKE_WIDTHS.map((sw) => (
                      <button
                        key={sw.id}
                        type="button"
                        onClick={() => setStrokeWidth(sw.value)}
                        className={`min-h-[28px] rounded-md border text-[10px] font-medium ${
                          Math.abs(strokeWidth - sw.value) < 0.25
                            ? 'bg-[#38BDF8]/20 border-[#38BDF8] text-[#38BDF8] font-bold'
                            : 'bg-[#131E33] border-[#24344D] text-[#CBD9EC]'
                        }`}
                      >
                        {sw.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {tool !== 'eraser' && (
              <div className="flex items-center justify-between gap-1.5 pt-1.5 border-t border-[#24344D]">
                <span className="text-[10px] text-[#889DBB] shrink-0">Color:</span>
                <div className="flex items-center gap-1.5">
                  {INK_COLORS.map((c) => {
                    const active = inkColor === c.hex;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setInkColor(c.hex)}
                        aria-label={c.label}
                        title={c.label}
                        className={`w-6 h-6 rounded-md border transition-transform ${
                          active ? 'border-[#38BDF8] scale-110 ring-1 ring-[#38BDF8]' : 'border-[#334A6D]'
                        }`}
                        style={{ backgroundColor: c.hex }}
                      />
                    );
                  })}
                </div>
              </div>
              )}
            </div>
          </div>
          )}

          {/* Bottom Sliding Live Quick Tool Strip (Single-Row Scrollable, Edge-Anchored) */}
          {isLiveFocus && (
            <div className="pointer-events-none absolute bottom-0 inset-x-0 z-30">
              <div className="pointer-events-auto w-full overflow-x-auto no-scrollbar touch-pan-x bg-[#080E1A]/96 border-t border-[#293C59] px-1.5 py-1 flex">
                <div className="inline-flex items-center gap-1 flex-nowrap mx-auto shrink-0">
                  {/* Group 1: Lápiz, Mover (Mano), Atrás (Deshacer), Rehacer, Borrar */}
                  <div className="inline-flex items-center gap-1 shrink-0">
                    {(['pen', 'pan'] as const).map((tid) => {
                      const meta = toolsMeta.find((t) => t.id === tid);
                      if (!meta) return null;
                      const Icon = meta.icon;
                      const active = tool === tid;
                      const isAiPen = tid === 'pen' && strokeAssist;
                      return (
                        <button
                          key={tid}
                          type="button"
                          onClick={() => {
                            selectTool(tid);
                            if (tid === 'pan') {
                              setLiveStyleOpen(false);
                            }
                          }}
                          aria-pressed={active}
                          aria-label={isAiPen ? `${meta.label} (Modo IA activo)` : meta.label}
                          title={isAiPen ? `${meta.label} (Modo IA activo)` : meta.label}
                          className={`w-8 h-8 shrink-0 rounded-lg border flex items-center justify-center transition-colors ${
                            active
                              ? isAiPen
                                ? 'bg-[#EF4444]/20 border-[#EF4444] text-[#EF4444]'
                                : 'bg-[#38BDF8]/20 border-[#38BDF8] text-[#38BDF8]'
                              : isAiPen
                                ? 'bg-[#152238] border-transparent text-[#EF4444] hover:border-[#EF4444]/70'
                                : 'bg-[#152238] border-transparent text-[#CBD9EC] hover:text-[#EDF4FC]'
                          }`}
                        >
                          <Icon
                            className={`w-4 h-4 ${isAiPen ? 'text-[#EF4444]' : ''}`}
                            aria-hidden="true"
                          />
                        </button>
                      );
                    })}

                    <button
                      type="button"
                      onClick={handleUndo}
                      disabled={annotations.length === 0 && undoSnapshots.length === 0}
                      aria-label="Deshacer"
                      title="Atrás / Deshacer"
                      className="w-8 h-8 shrink-0 rounded-lg border border-transparent bg-[#152238] text-[#CBD9EC] hover:text-[#EDF4FC] disabled:opacity-35 flex items-center justify-center"
                    >
                      <Undo2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={handleRedo}
                      disabled={redoSnapshots.length === 0}
                      aria-label="Rehacer"
                      title="Rehacer"
                      className="w-8 h-8 shrink-0 rounded-lg border border-transparent bg-[#152238] text-[#CBD9EC] hover:text-[#EDF4FC] disabled:opacity-35 flex items-center justify-center"
                    >
                      <Redo2 className="w-4 h-4" aria-hidden="true" />
                    </button>

                    {(['eraser'] as const).map((tid) => {
                      const meta = toolsMeta.find((t) => t.id === tid);
                      if (!meta) return null;
                      const Icon = meta.icon;
                      const active = tool === tid;
                      return (
                        <button
                          key={tid}
                          type="button"
                          onClick={() => {
                            selectTool(tid);
                            setLiveStyleOpen(false);
                          }}
                          aria-pressed={active}
                          aria-label={meta.label}
                          title={meta.label}
                          className={`w-8 h-8 shrink-0 rounded-lg border flex items-center justify-center transition-colors ${
                            active
                              ? 'bg-[#38BDF8]/20 border-[#38BDF8] text-[#38BDF8]'
                              : 'bg-[#152238] border-transparent text-[#CBD9EC] hover:text-[#EDF4FC]'
                          }`}
                        >
                          <Icon className="w-4 h-4" aria-hidden="true" />
                        </button>
                      );
                    })}
                  </div>

                  <div className="w-px h-5 bg-[#24344D] shrink-0 mx-0.5" />

                  {/* Group 2: Puntero y Medición (Láser, Lupa, Regla, Compás) */}
                  <div className="inline-flex items-center gap-1 shrink-0">
                    {(['laser', 'loupe', 'caliper', 'march'] as const).map((tid) => {
                      const meta = toolsMeta.find((t) => t.id === tid);
                      if (!meta) return null;
                      const Icon = meta.icon;
                      const active = tool === tid;
                      return (
                        <button
                          key={tid}
                          type="button"
                          onClick={() => {
                            selectTool(tid);
                            setLiveStyleOpen(false);
                          }}
                          aria-pressed={active}
                          aria-label={meta.label}
                          title={meta.label}
                          className={`w-8 h-8 shrink-0 rounded-lg border flex items-center justify-center transition-colors ${
                            active
                              ? 'bg-[#38BDF8]/20 border-[#38BDF8] text-[#38BDF8]'
                              : 'bg-[#152238] border-transparent text-[#CBD9EC] hover:text-[#EDF4FC]'
                          }`}
                        >
                          <Icon className="w-4 h-4" aria-hidden="true" />
                        </button>
                      );
                    })}
                  </div>

                  <div className="w-px h-5 bg-[#24344D] shrink-0 mx-0.5" />

                  {/* Group 3: Resaltado, Formas y Texto */}
                  <div className="inline-flex items-center gap-1 shrink-0">
                    {(['highlighter', 'arrow', 'circle', 'text'] as const).map((tid) => {
                      const meta = toolsMeta.find((t) => t.id === tid);
                      if (!meta) return null;
                      const Icon = meta.icon;
                      const active = tool === tid;
                      return (
                        <button
                          key={tid}
                          type="button"
                          onClick={() => selectTool(tid)}
                          aria-pressed={active}
                          aria-label={meta.label}
                          title={meta.label}
                          className={`w-8 h-8 shrink-0 rounded-lg border flex items-center justify-center transition-colors ${
                            active
                              ? 'bg-[#38BDF8]/20 border-[#38BDF8] text-[#38BDF8]'
                              : 'bg-[#152238] border-transparent text-[#CBD9EC] hover:text-[#EDF4FC]'
                          }`}
                        >
                          <Icon className="w-4 h-4" aria-hidden="true" />
                        </button>
                      );
                    })}
                  </div>

                  <div className="w-px h-5 bg-[#24344D] shrink-0 mx-0.5" />

                  {/* Group 4: Estilo (Grosor, Color), Auto-trazo IA, Limpiar */}
                  <div className="inline-flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => setLiveStyleOpen((v) => !v)}
                      aria-pressed={liveStyleOpen}
                      aria-label={
                        tool === 'eraser'
                          ? 'Tamaño del borrador'
                          : tool === 'highlighter'
                            ? 'Grosor del marcador'
                            : 'Grosor de pluma'
                      }
                      title={
                        tool === 'eraser'
                          ? 'Tamaño del borrador'
                          : tool === 'highlighter'
                            ? 'Grosor del marcador y color'
                            : 'Grosor de pluma y color'
                      }
                      className={`min-w-[42px] h-8 px-1.5 shrink-0 rounded-lg border flex items-center justify-center gap-1 transition-colors ${
                        liveStyleOpen
                          ? 'bg-[#38BDF8]/20 border-[#38BDF8] text-[#38BDF8]'
                          : 'bg-[#152238] border-transparent text-[#CBD9EC] hover:text-[#EDF4FC]'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className="inline-flex items-center justify-center w-3.5 h-3.5"
                      >
                        <span
                          className="rounded-full"
                          style={{
                            backgroundColor: tool === 'eraser' ? '#E34F55' : inkColor,
                            width: `${
                              tool === 'eraser'
                                ? Math.max(5, Math.min(13, eraserSize * 0.16))
                                : tool === 'highlighter'
                                  ? Math.max(4, Math.min(13, highlighterWidth * 0.28))
                                  : Math.max(3, Math.min(12, strokeWidth * 0.78))
                            }px`,
                            height: `${
                              tool === 'eraser'
                                ? Math.max(5, Math.min(13, eraserSize * 0.16))
                                : tool === 'highlighter'
                                  ? Math.max(4, Math.min(13, highlighterWidth * 0.28))
                                  : Math.max(3, Math.min(12, strokeWidth * 0.78))
                            }px`,
                          }}
                        />
                      </span>
                      <span className="text-[9.5px] font-mono-tabular font-semibold leading-none">
                        {tool === 'eraser'
                          ? eraserSize
                          : tool === 'highlighter'
                            ? highlighterWidth
                            : strokeWidth.toFixed(1).replace(/\.0$/, '')}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        const idx = INK_COLORS.findIndex((c) => c.hex === inkColor);
                        const next = INK_COLORS[(idx + 1) % INK_COLORS.length];
                        setInkColor(next.hex);
                      }}
                      aria-label="Cambiar color de tinta"
                      title="Cambiar color de tinta"
                      className="w-8 h-8 shrink-0 rounded-lg border border-[#334A6D] bg-[#152238] flex items-center justify-center"
                    >
                      <span
                        className="w-4 h-4 rounded-full border border-white/40"
                        style={{ backgroundColor: inkColor }}
                      />
                    </button>

                    <button
                      type="button"
                      onClick={() => setStrokeAssist((v) => !v)}
                      aria-pressed={strokeAssist}
                      aria-label="Asistente de trazos (rectos, redondos y escritura)"
                      title="Auto-trazo rápido: perfila rectos, redondea círculos y detecta letras (si dibujas lento o tardas en soltar, queda libre)"
                      className={`w-8 h-8 shrink-0 rounded-lg border flex items-center justify-center transition-colors ${
                        strokeAssist
                          ? 'bg-[#38BDF8]/20 border-[#38BDF8] text-[#38BDF8]'
                          : 'bg-[#152238] border-transparent text-[#889DBB] hover:text-[#EDF4FC]'
                      }`}
                    >
                      <Wand2 className="w-4 h-4" aria-hidden="true" />
                    </button>

                    <button
                      type="button"
                      onClick={handleClearAll}
                      disabled={annotations.length === 0 && !draftAnn}
                      aria-label="Limpiar anotaciones"
                      title={confirmClear ? 'Toca otra vez para confirmar' : 'Limpiar anotaciones'}
                      className={`w-8 h-8 shrink-0 rounded-lg border flex items-center justify-center disabled:opacity-35 transition-colors ${
                        confirmClear
                          ? 'bg-[#E34F55]/25 border-[#E34F55] text-[#E34F55]'
                          : 'border-transparent bg-[#152238] text-[#CBD9EC] hover:text-[#E34F55]'
                      }`}
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Interactive Lock + Subtle Active Tool Hint */}
          <div
            className={`absolute ${
              isLiveFocus ? 'bottom-12' : 'bottom-2'
            } left-2 z-20 flex items-center flex-wrap gap-1.5 max-w-[calc(100%-145px)] pointer-events-none`}
          >

            {pinnedWidgets.length > 0 && (
              <button
                type="button"
                onClick={() => setWidgetsLocked((v) => !v)}
                aria-pressed={widgetsLocked}
                title={
                  widgetsLocked
                    ? 'Desbloquear tarjetas interactivas'
                    : 'Candado: bloquear tarjetas interactivas para arrastrar la pizarra sin tocarlas por error'
                }
                className={`pointer-events-auto shrink-0 min-h-[36px] px-2.5 py-1 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1.5 shadow-md select-none transition-colors ${
                  widgetsLocked
                    ? 'bg-[#E5B85C] border-[#E5B85C] text-[#061221]'
                    : 'bg-[#080E1A]/92 hover:bg-[#131E33] border-[#24344D] text-[#CBD9EC] hover:border-[#38BDF8]'
                }`}
              >
                {widgetsLocked ? (
                  <Lock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                ) : (
                  <Unlock className="w-3.5 h-3.5 shrink-0 text-[#38BDF8]" aria-hidden="true" />
                )}
                <span>{widgetsLocked ? 'Bloqueado' : 'Candado'}</span>
              </button>
            )}

            {strokeAssistFeedback && (
              <div
                aria-live="polite"
                className="px-2.5 py-1 rounded-lg bg-[#080E1A]/92 border border-[#38BDF8]/70 text-[10px] font-mono-tabular font-semibold text-[#38BDF8] shadow-md pointer-events-none inline-flex items-center gap-1"
              >
                <Wand2 className="w-3 h-3 shrink-0" aria-hidden="true" />
                <span>{strokeAssistFeedback.label}</span>
              </div>
            )}

            <div
              className={`${
                fullscreen ? (isLiveFocus || isViewMoved ? 'hidden sm:block' : 'block') : 'hidden md:block'
              } max-w-[calc(100%-16px)] leading-snug px-2.5 py-1 rounded-lg bg-[#060B14]/82 border border-[#24344D] text-[10px] font-mono-tabular text-[#CBD9EC] pointer-events-none`}
            >
              {tool === 'loupe'
                ? 'Toca y desliza para ampliar sin que tape tu pulgar · Al soltar se mantiene visible · Fijar la conserva al cambiar de herramienta'
                : tool === 'march'
                  ? 'Arrastra A o B para medir · Arrastra la barra para deslizar · Sigue visible al usar Lápiz o Láser'
                  : tool === 'caliper'
                    ? pinnedCaliperRef.current
                      ? 'Punto A fijado · Arrastra o toca el Punto B para medir'
                      : 'Coloca el punto A y arrastra hasta B (o mueve los extremos para ajustar)'
                    : tool === 'pan'
                      ? pinnedWidgets.length > 0
                        ? widgetsLocked
                          ? 'Candado activo · Arrastra para mover · Checks de criterios siguen activos'
                          : 'Toca los cuadros para mover la pantalla · Candado bloquea controles · 2 dedos para zoom'
                        : 'Arrastra para desplazar · 2 dedos para zoom'
                      : tool === 'text'
                        ? 'Toca cualquier punto para escribir una etiqueta'
                        : `${toolsMeta.find((t) => t.id === tool)?.label ?? tool} · 2 dedos: zoom/mover`}
            </div>
          </div>

          {/* Floating quick Centrar button whenever user zooms or pans away */}
          {isViewMoved && (
            <button
              type="button"
              onClick={resetView}
              className={`absolute ${
                isLiveFocus ? 'bottom-12' : 'bottom-2'
              } right-2 z-10 min-h-[32px] px-2.5 py-1 rounded-lg bg-[#080E1A]/92 hover:bg-[#131E33] border border-[#38BDF8] text-[#38BDF8] text-[11px] font-semibold inline-flex items-center gap-1.5 shadow-md transition-colors`}
            >
              <Crosshair className="w-3.5 h-3.5" aria-hidden="true" />
              <span ref={centrarBtnZoomRef}>Centrar ({Math.round(zoom * 100)}%)</span>
            </button>
          )}
          {/* Subtle slim edge pull-tab to slide open the reference panel */}
          {!refPanelOpen && !isLiveFocus && (
            <button
              type="button"
              onClick={() => {
                slideAutoOpenedRefPanelRef.current = false;
                setRefPanelOpen(true);
              }}
              aria-label="Deslizar panel interactivo de Atlas y Criterios"
              title="Abrir panel interactivo"
              className={
                isPortraitSplit
                  ? 'absolute bottom-0 left-1/2 -translate-x-1/2 z-10 h-5 w-10 bg-[#0F172A]/85 hover:bg-[#131E33] border border-b-0 border-[#38BDF8]/60 text-[#38BDF8] rounded-t flex items-center justify-center shadow transition-colors'
                  : 'absolute right-0 top-1/2 -translate-y-1/2 z-10 w-5 h-9 bg-[#0F172A]/80 hover:bg-[#131E33] border border-r-0 border-[#38BDF8]/60 text-[#38BDF8] rounded-l flex items-center justify-center shadow transition-colors'
              }
            >
              {isPortraitSplit ? (
                <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
              )}
            </button>
          )}
        </div>

        {/* Draggable Sliding Divider Handle (vertical on wide screens, horizontal on portrait phones) */}
        {refPanelOpen && (
          <div
            className={`relative shrink-0 z-20 select-none ${
              isPortraitSplit ? 'h-2 w-full' : 'w-2 h-full'
            }`}
          >
            {/* Slim visible seam */}
            <div
              className={`w-full h-full transition-colors ${
                isPortraitSplit ? 'border-y' : 'border-x'
              } ${
                isDraggingSplit
                  ? 'bg-[#38BDF8]/40 border-[#38BDF8]'
                  : 'bg-[#131E33] border-[#24344D]'
              }`}
            />
            {/* Generous 44px invisible touch/pointer grab zone straddling the seam */}
            <div
              role="separator"
              aria-orientation={isPortraitSplit ? 'horizontal' : 'vertical'}
              aria-label="Arrastra para redimensionar o cerrar el panel interactivo"
              onPointerDown={handleSplitDividerPointerDown}
              onPointerMove={handleSplitDividerPointerMove}
              onPointerUp={handleSplitDividerPointerUp}
              onPointerCancel={handleSplitDividerPointerUp}
              title={
                isPortraitSplit
                  ? 'Arrastra arriba o abajo para ajustar (o hasta abajo para cerrar)'
                  : 'Arrastra a la izquierda o derecha para deslizar (o hasta el borde para cerrar)'
              }
              className={
                isPortraitSplit
                  ? 'absolute inset-x-0 -top-5 -bottom-5 cursor-row-resize touch-none flex items-center justify-center group'
                  : 'absolute inset-y-0 -left-5 -right-5 cursor-col-resize touch-none flex items-center justify-center group'
              }
            >
              <div
                className={`${
                  isPortraitSplit ? 'h-5 w-12' : 'w-5 h-12'
                } rounded-full border flex items-center justify-center shadow-md transition-colors ${
                  isDraggingSplit
                    ? 'bg-[#38BDF8] border-[#38BDF8] text-[#061221] scale-105'
                    : 'bg-[#0F172A]/95 border-[#38BDF8]/80 text-[#38BDF8] group-hover:bg-[#131E33]'
                }`}
              >
                <GripVertical
                  className={`w-3.5 h-3.5 ${isPortraitSplit ? 'rotate-90' : ''}`}
                  aria-hidden="true"
                />
              </div>
            </div>
          </div>
        )}

        {/* Sliding Side-by-Side / Bottom-Docked Interactive Reference Panel */}
        <div
          className={`${isPortraitSplit ? 'w-full' : 'h-full'} shrink-0 overflow-hidden ${
            isDraggingSplit
              ? ''
              : isPortraitSplit
                ? 'transition-[height] duration-200 ease-out'
                : 'transition-[width] duration-200 ease-out'
          }`}
          style={
            isPortraitSplit
              ? { height: refPanelOpen ? `${refPanelPercent}%` : '0%' }
              : { width: refPanelOpen ? `${refPanelPercent}%` : '0%' }
          }
        >
          {refPanelOpen && (
            <WhiteboardReferencePanel
              activeTab={refPanelTab}
              onChangeTab={setRefPanelTab}
              initialCategory={refPanelCategory}
              splitPercent={refPanelPercent}
              onSetSplitPercent={setRefPanelPercent}
              onPinToBoard={handlePinWidgetToBoard}
              onSelectBoardBg={handleSelectBoardBgFromPanel}
              onSelectPlateBg={handleSelectPlateBg}
              onClose={() => {
                slideAutoOpenedRefPanelRef.current = false;
                setRefPanelOpen(false);
              }}
              fullscreen={fullscreen}
            />
          )}
        </div>
      </div>

      {/* Hidden file input for local image upload */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleUploadCustomImage}
        className="hidden"
      />

      {/* Background / Frozen ECG Picker View (Full-width edge-to-edge) */}
      {pickerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Seleccionar trazo ECG congelado o fondo"
          className="fixed inset-0 z-[60] bg-[#131E33] w-full h-[100dvh] pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] flex flex-col overflow-hidden"
        >
          <div className="w-full h-full flex flex-col overflow-hidden">
            <div className="px-4 py-3 border-b border-[#24344D] flex flex-wrap items-center justify-between gap-2 bg-[#0F172A] shrink-0">
              <div className="min-w-0 flex-1">
                <h3 className="text-sm font-semibold text-[#EDF4FC]">
                  Seleccionar ECG Congelado o Fondo
                </h3>
                <p className="text-[11px] text-[#889DBB]">
                  Elige cualquier trazo del catálogo ({RHYTHM_CATALOG.length} base o {ECG_500_CATALOG.length} archivo), una lámina anatómica o una imagen propia.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPickerOpen(false)}
                aria-label="Cerrar selector"
                className="p-1.5 border border-[#24344D] bg-[#0B1220] text-[#CBD9EC] hover:text-[#EDF4FC] shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-2.5 border-b border-[#24344D] bg-[#0B1220] flex flex-wrap items-center gap-1.5 shrink-0">
              {(
                [
                  { id: 'base124', label: `Modelos Base (${RHYTHM_CATALOG.length})` },
                  { id: 'archive500', label: `Archivo ECG (${ECG_500_CATALOG.length})` },
                  { id: 'templates', label: 'Papel, Atlas e Imagen' },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setPickerTab(t.id)}
                  className={`min-h-[34px] px-3 text-xs font-semibold border transition-colors ${
                    pickerTab === t.id
                      ? 'bg-[#38BDF8]/15 border-[#38BDF8] text-[#38BDF8]'
                      : 'bg-[#0F172A] border-[#24344D] text-[#889DBB] hover:text-[#EDF4FC]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {pickerTab !== 'templates' && (
              <div className="p-2.5 border-b border-[#24344D] bg-[#0F172A] shrink-0">
                <div className="relative">
                  <Search className="w-4 h-4 text-[#889DBB] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="search"
                    value={pickerQuery}
                    onChange={(e) => setPickerQuery(e.target.value)}
                    placeholder="Buscar por ritmo, bloqueo, arritmia o patología"
                    className="w-full min-h-[38px] pl-9 pr-3 bg-[#0B1220] border border-[#24344D] text-xs text-[#EDF4FC] focus:outline-none focus:border-[#38BDF8]"
                  />
                </div>
              </div>
            )}

            <div className="flex-1 min-h-0 overflow-y-auto divide-y divide-[#24344D]">
              {pickerTab === 'base124' &&
                filteredBase124.map((r) => {
                  const params = { ...DEFAULT_ECG_PARAMS, ...r.defaultParams };
                  const rr = 60 / Math.max(25, params.heartRate);
                  const qtc = Math.round(params.qtIntervalMs / Math.sqrt(rr));
                  return (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => {
                        setEcgSource({
                          title: r.name,
                          subtitle: r.category,
                          params,
                          findings: r.characteristics.slice(0, 3),
                          prLabel: params.pWaveMv <= 0.01 ? 'No medible' : `${Math.round(params.prIntervalMs)} ms`,
                          qrsLabel: `${Math.round(params.qrsDurationMs)} ms`,
                          qtcLabel: `${qtc} ms`,
                          sourceKind: 'base',
                        });
                        if (!isEcgBg) setBgKind('ecg_strip');
                        setBlindMode(true);
                        setRevealed(false);
                        setPickerOpen(false);
                        resetView();
                      }}
                      className="w-full px-4 py-2.5 text-left hover:bg-[#1B2942] flex items-center justify-between gap-3 transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-[#EDF4FC] leading-snug">{r.name}</div>
                        <div className="text-[11px] text-[#889DBB] leading-snug">
                          {r.category} · {r.characteristics[0] ?? r.rateRange}
                        </div>
                      </div>
                      <span className="text-[10px] font-mono-tabular text-[#38BDF8] shrink-0">
                        {Math.round(params.heartRate)} lpm
                      </span>
                    </button>
                  );
                })}

              {pickerTab === 'archive500' &&
                filteredArchive500.map((rec) => (
                  <button
                    key={rec.id}
                    type="button"
                    onClick={() => {
                      setEcgSource({
                        title: rec.diagnosisName,
                        subtitle: `${rec.id} · ${rec.categoryLabel}`,
                        params: { ...DEFAULT_ECG_PARAMS, ...rec.params },
                        findings: rec.characteristicFindings?.slice(0, 3) ?? [],
                        prLabel: rec.measurements.prDisplay,
                        qrsLabel: rec.measurements.qrsDisplay,
                        qtcLabel: rec.measurements.qtcBazettMs ? `${rec.measurements.qtcBazettMs} ms` : rec.measurements.qtDisplay,
                        sourceKind: 'archive500',
                      });
                      if (!isEcgBg) setBgKind('ecg_strip');
                      setBlindMode(true);
                      setRevealed(false);
                      setPickerOpen(false);
                      resetView();
                    }}
                    className="w-full px-4 py-2.5 text-left hover:bg-[#1B2942] flex items-center justify-between gap-3 transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#EDF4FC] leading-snug">
                        <span className="font-mono-tabular text-[#BAE6FD] mr-1.5">{rec.id}</span>
                        {rec.diagnosisName}
                      </div>
                      <div className="text-[11px] text-[#889DBB] leading-snug">
                        {rec.categoryLabel} · {rec.level}
                      </div>
                    </div>
                    <span className="text-[10px] font-mono-tabular text-[#38BDF8] shrink-0">
                      {rec.measurements.rateDisplay}
                    </span>
                  </button>
                ))}

              {pickerTab === 'templates' && (
                <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      handleNewBlankCanvas();
                      setPickerOpen(false);
                    }}
                    className="sm:col-span-2 p-3.5 border border-[#24344D] bg-[#0B1220] hover:border-[#38BDF8] text-left space-y-1 transition-colors"
                  >
                    <div className="text-xs font-semibold text-[#EDF4FC]">
                      Nuevo Lienzo Blanco Puro (Sin cuadrícula)
                    </div>
                    <p className="text-[11px] text-[#889DBB]">
                      Hoja blanca limpia para explicaciones libres, esquemas y anotaciones desde cero.
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setBgKind('blank_grid');
                      setBoardTheme('paper');
                      setLiveSimActive(false);
                      setLiveSimRunning(false);
                      setPickerOpen(false);
                      resetView();
                    }}
                    className="p-3.5 border border-[#24344D] bg-[#0B1220] hover:border-[#38BDF8] text-left space-y-1 transition-colors"
                  >
                    <div className="text-xs font-semibold text-[#EDF4FC]">
                      Papel Milimetrado en Blanco (Térmico)
                    </div>
                    <p className="text-[11px] text-[#889DBB]">
                      Cuadrícula calibrada roja para dibujar ondas desde cero.
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setBgKind('blank_grid');
                      setBoardTheme('monitor');
                      setLiveSimActive(false);
                      setLiveSimRunning(false);
                      setPickerOpen(false);
                      resetView();
                    }}
                    className="p-3.5 border border-[#24344D] bg-[#0B1220] hover:border-[#38BDF8] text-left space-y-1 transition-colors"
                  >
                    <div className="text-xs font-semibold text-[#EDF4FC]">
                      Pizarra Milimetrada Oscura (OLED)
                    </div>
                    <p className="text-[11px] text-[#889DBB]">
                      Fondo oscuro clínico de alto contraste para explicar en clase.
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setBgKind('atlas_electrodes');
                      setLiveSimActive(false);
                      setLiveSimRunning(false);
                      setPickerOpen(false);
                      resetView();
                    }}
                    className="p-2.5 border border-[#24344D] bg-[#0B1220] hover:border-[#38BDF8] text-left space-y-2 transition-colors overflow-hidden"
                  >
                    <div className="aspect-[16/10] w-full bg-[#080E1A] border border-[#24344D] overflow-hidden">
                      <img
                        src={torsoCleanImg}
                        alt="Vista previa lámina de electrodos"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div>
                      <div className="text-xs font-semibold text-[#38BDF8] inline-flex items-center gap-1.5">
                        <ImageIcon className="w-3.5 h-3.5" />
                        Atlas: Tórax y Electrodos
                      </div>
                      <p className="text-[11px] text-[#889DBB]">
                        Señala o pregunta dónde va cada electrodo V1–V6 y extremidades.
                      </p>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setBgKind('atlas_conduction');
                      setLiveSimActive(false);
                      setLiveSimRunning(false);
                      setPickerOpen(false);
                      resetView();
                    }}
                    className="p-2.5 border border-[#24344D] bg-[#0B1220] hover:border-[#38BDF8] text-left space-y-2 transition-colors overflow-hidden"
                  >
                    <div className="aspect-[16/10] w-full bg-[#080E1A] border border-[#24344D] overflow-hidden">
                      <img
                        src={conductionSystemImg}
                        alt="Vista previa sistema de conducción cardíaco"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div>
                      <div className="text-xs font-semibold text-[#38BDF8] inline-flex items-center gap-1.5">
                        <ImageIcon className="w-3.5 h-3.5" />
                        Atlas: Sistema de Conducción
                      </div>
                      <p className="text-[11px] text-[#889DBB]">
                        Dibuja bloqueos de rama, reentradas o focos ectópicos sobre el corazón.
                      </p>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setBgKind('atlas_hexaxial');
                      setLiveSimActive(false);
                      setLiveSimRunning(false);
                      setPickerOpen(false);
                      resetView();
                    }}
                    className="sm:col-span-2 p-3.5 border border-[#24344D] bg-[#0B1220] hover:border-[#38BDF8] text-left space-y-1 transition-colors"
                  >
                    <div className="text-xs font-semibold text-[#38BDF8] inline-flex items-center gap-1.5">
                      <ImageIcon className="w-3.5 h-3.5" />
                      Atlas: Sistema Hexaxial de Bailey (Eje Eléctrico 360°)
                    </div>
                    <p className="text-[11px] text-[#889DBB]">
                      Rueda de 6 derivaciones frontales (I, II, III, aVR, aVL, aVF) y cuadrantes para trazar vectores del eje QRS.
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (!pinnedWidgetsRef.current.some((w) => w.kind === 'heart3d')) {
                        handlePinWidgetToBoard({
                          kind: 'heart3d',
                          title: 'Corazón 3D · Territorios',
                        });
                      }
                      setTool('pan');
                      setPickerOpen(false);
                    }}
                    className="sm:col-span-2 p-3.5 border border-[#20D69A]/70 bg-[#0B1220] hover:border-[#20D69A] text-left space-y-1 transition-colors"
                  >
                    <div className="text-xs font-semibold text-[#20D69A] inline-flex items-center gap-1.5">
                      <Box className="w-3.5 h-3.5" />
                      Corazón 3D Interactivo (17 Derivaciones y Territorios)
                    </div>
                    <p className="text-[11px] text-[#889DBB]">
                      Coloca el corazón anatómico 3D giratorio directamente en la pizarra para rotarlo, enfocar arterias coronarias y dibujar encima.
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="sm:col-span-2 p-4 border border-dashed border-[#334A6D] bg-[#0F172A] hover:border-[#38BDF8] text-center space-y-1 transition-colors"
                  >
                    <div className="text-xs font-semibold text-[#BAE6FD] inline-flex items-center gap-1.5">
                      <Upload className="w-4 h-4" />
                      Cargar imagen propia desde tu dispositivo (100% local)
                    </div>
                    <p className="text-[11px] text-[#889DBB]">
                      Ideal para analizar una foto o captura de ECG anonimizada con zoom y anotaciones.
                    </p>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Quick Measurements Reference View (Full-width edge-to-edge) */}
      {measuresOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Cuadro rápido de medidas normales del ECG"
          className="fixed inset-0 z-[60] bg-[#131E33] w-full h-[100dvh] pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] flex flex-col overflow-hidden"
        >
          <div className="w-full h-full flex flex-col overflow-hidden">
            <div className="px-4 py-2.5 border-b border-[#24344D] bg-[#0F172A] flex flex-wrap items-center justify-between gap-2 shrink-0">
              <span className="text-xs sm:text-sm font-semibold text-[#EDF4FC] min-w-0 flex-1 break-words">
                Referencia Rápida · Medidas Normales P–QRS–T
              </span>
              <button
                type="button"
                onClick={() => setMeasuresOpen(false)}
                aria-label="Cerrar tabla de medidas"
                className="p-1.5 border border-[#24344D] bg-[#0B1220] text-[#CBD9EC] shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 min-h-0 p-3.5 sm:p-4 overflow-y-auto">
              <EcgWaveMeasurementsCard compact />
            </div>
          </div>
        </div>
      )}
      {/* Prepared Interactive Classes Modal */}
      <WhiteboardClassesModal
        open={classesModalOpen}
        onClose={() => setClassesModalOpen(false)}
        onLaunchClass={handleLaunchClass}
        activeClassId={activeClassDeck?.id ?? null}
      />
    </div>
  );
};
