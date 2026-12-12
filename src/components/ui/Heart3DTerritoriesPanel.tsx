import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  Activity,
  Compass,
  Layers,
  Pause,
  Play,
  RotateCcw,
  SlidersHorizontal,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import { LeadName, RhythmId } from '../../types/ecg';
import { LeftEdgeScrollStrip } from './LeftEdgeScrollStrip';

export type TerritoryId =
  | 'septal'
  | 'anterior'
  | 'lateral'
  | 'inferior'
  | 'posterior'
  | 'rv';

export type LeadAxisId =
  | 'I'
  | 'II'
  | 'III'
  | 'aVR'
  | 'aVL'
  | 'aVF'
  | 'V1'
  | 'V2'
  | 'V3'
  | 'V4'
  | 'V5'
  | 'V6'
  | 'V3R'
  | 'V4R'
  | 'V7'
  | 'V8'
  | 'V9';

type LeadFilterMode = 'all' | 'standard12' | 'frontal' | 'precordial' | 'extended';

interface TerritorySpec {
  id: TerritoryId;
  name: string;
  leadsLabel: string;
  leadsColorClass: string;
  leadIds: LeadAxisId[];
  artery: string;
  finding: string;
  mirror: string;
  colorHex: string;
  colorNum: number;
  camPos: [number, number, number];
  simRhythm: RhythmId;
  simLead: LeadName;
}

interface LeadAxisSpec {
  id: LeadAxisId;
  plane: 'frontal' | 'precordial' | 'extended';
  territoryId: TerritoryId | null;
  territoryLabel: string;
  angleOrSite: string;
  artery: string;
  clinicalNote: string;
  colorHex: string;
  colorNum: number;
  /** Unit anatomical direction vector (patient left = +X, superior = +Y, anterior = +Z) */
  dir: [number, number, number];
  badgeRadius: number;
  camPos: [number, number, number];
  simRhythm: RhythmId;
  simLead: LeadName;
}

const TERRITORIES: TerritorySpec[] = [
  {
    id: 'septal',
    name: 'Territorio Septal',
    leadsLabel: 'V1 – V2',
    leadsColorClass: 'text-[#E34F55]',
    leadIds: ['V1', 'V2'],
    artery: 'Perforantes septales (DA)',
    finding: '↑ST o pérdida de R en V1–V2 (se combina con V3–V4 en IAM anteroseptal)',
    mirror: 'Puede acompañarse de bloqueo de rama derecha nuevo',
    colorHex: '#EF4444',
    colorNum: 0xef4444,
    camPos: [-1.95, 0.55, 6.05],
    simRhythm: 'stemi_septal',
    simLead: 'V2',
  },
  {
    id: 'anterior',
    name: 'Territorio Anterior',
    leadsLabel: 'V3 – V4',
    leadsColorClass: 'text-[#E5B85C]',
    leadIds: ['V3', 'V4'],
    artery: 'Descendente Anterior (DA / LAD)',
    finding: '↑ST ≥ 2 mm en V2–V3 (varones) y ≥ 1 mm en V4; máxima masa miocárdica en riesgo',
    mirror: 'Descenso recíproco del ST en cara inferior (II, III, aVF)',
    colorHex: '#F59E0B',
    colorNum: 0xf59e0b,
    camPos: [2.05, 0.25, 6.05],
    simRhythm: 'stemi_anterior',
    simLead: 'V3',
  },
  {
    id: 'lateral',
    name: 'Territorio Lateral',
    leadsLabel: 'I, aVL, V5, V6',
    leadsColorClass: 'text-[#38BDF8]',
    leadIds: ['I', 'aVL', 'V5', 'V6'],
    artery: 'Circunfleja (Cx) y 1.ª Diagonal (DA)',
    finding: '↑ST en I, aVL (lateral alto) y V5–V6 (lateral bajo); aVL + V2 sugiere 1.ª diagonal',
    mirror: 'Descenso recíproco en III y aVF',
    colorHex: '#38BDF8',
    colorNum: 0x38bdf8,
    camPos: [5.95, 0.8, 2.15],
    simRhythm: 'stemi_lateral',
    simLead: 'V6',
  },
  {
    id: 'inferior',
    name: 'Territorio Inferior / Diafragmático',
    leadsLabel: 'II, III, aVF',
    leadsColorClass: 'text-[#20D69A]',
    leadIds: ['II', 'III', 'aVF'],
    artery: 'Coronaria Derecha (80%) o Circunfleja (20%)',
    finding: '↑ST en II, III y aVF; si ST III > ST II orienta a Coronaria Derecha proximal',
    mirror: 'Descenso recíproco precoz en aVL e I (diferencia de pericarditis)',
    colorHex: '#20D69A',
    colorNum: 0x20d69a,
    camPos: [0.95, -5.65, 3.05],
    simRhythm: 'stemi_inferior',
    simLead: 'II',
  },
  {
    id: 'posterior',
    name: 'Territorio Posterior / Dorsal',
    leadsLabel: 'V7, V8, V9',
    leadsColorClass: 'text-[#FDA4AF]',
    leadIds: ['V7', 'V8', 'V9'],
    artery: 'Circunfleja (Cx) o posterolateral (CD)',
    finding: '↑ST ≥ 0,5 mm directo en V7–V9; se oculta tras la pared dorsal del VI',
    mirror: 'Imagen en espejo en V1–V3: ↓ST horizontal, R alta y T positiva',
    colorHex: '#F472B6',
    colorNum: 0xf472b6,
    camPos: [2.05, 0.6, -6.05],
    simRhythm: 'stemi_posterior',
    simLead: 'V2',
  },
  {
    id: 'rv',
    name: 'Ventrículo Derecho',
    leadsLabel: 'V3R, V4R',
    leadsColorClass: 'text-[#818CF8]',
    leadIds: ['V3R', 'V4R'],
    artery: 'Coronaria Derecha proximal (marginales)',
    finding: '↑ST ≥ 0,5–1 mm en V4R; tríada: hipotensión + yugulares ingurgitadas + pulmón limpio',
    mirror: 'Frecuente asociación con IAM inferior; evitar nitratos/precarga baja',
    colorHex: '#A78BFA',
    colorNum: 0xa78bfa,
    camPos: [-5.45, 0.4, 3.25],
    simRhythm: 'stemi_biventricular',
    simLead: 'V1',
  },
];

const LEAD_AXES: LeadAxisSpec[] = [
  {
    id: 'I',
    plane: 'frontal',
    territoryId: 'lateral',
    territoryLabel: 'Lateral Alto',
    angleOrSite: '0° (plano frontal)',
    artery: 'Circunfleja (Cx) / 1.ª Diagonal',
    clinicalNote: 'Explora cara lateral izquierda alta junto a aVL.',
    colorHex: '#38BDF8',
    colorNum: 0x38bdf8,
    dir: [0.99, 0.08, -0.05],
    badgeRadius: 2.55,
    camPos: [6.15, 0.85, 1.45],
    simRhythm: 'stemi_lateral',
    simLead: 'I',
  },
  {
    id: 'II',
    plane: 'frontal',
    territoryId: 'inferior',
    territoryLabel: 'Inferior Izquierdo',
    angleOrSite: '+60° (plano frontal)',
    artery: 'Coronaria Derecha / Circunfleja',
    clinicalNote: 'Paralela al eje eléctrico auriculoventricular; derivación clave inferior.',
    colorHex: '#20D69A',
    colorNum: 0x20d69a,
    dir: [0.5, -0.86, 0.08],
    badgeRadius: 2.35,
    camPos: [2.95, -4.85, 2.85],
    simRhythm: 'stemi_inferior',
    simLead: 'II',
  },
  {
    id: 'III',
    plane: 'frontal',
    territoryId: 'inferior',
    territoryLabel: 'Inferior Derecho',
    angleOrSite: '+120° (plano frontal)',
    artery: 'Coronaria Derecha (80%)',
    clinicalNote: 'Si ↑ST III > ↑ST II sugiere oclusión de Coronaria Derecha proximal.',
    colorHex: '#20D69A',
    colorNum: 0x20d69a,
    dir: [-0.5, -0.86, 0.08],
    badgeRadius: 2.35,
    camPos: [-2.95, -4.85, 2.85],
    simRhythm: 'stemi_inferior',
    simLead: 'III',
  },
  {
    id: 'aVR',
    plane: 'frontal',
    territoryId: null,
    territoryLabel: 'Cavidad Derecha / Tronco Común',
    angleOrSite: '−150° (hombro derecho)',
    artery: 'Tronco Común Izquierdo / Proximal multivaso',
    clinicalNote: 'Mira desde arriba y derecha hacia las cavidades; ↑ST en aVR ≥ V1 sugiere Tronco Común.',
    colorHex: '#FB7185',
    colorNum: 0xfb7185,
    dir: [-0.86, 0.5, 0.08],
    badgeRadius: 2.38,
    camPos: [-5.3, 3.05, 2.2],
    simRhythm: 'stemi_anterior',
    simLead: 'aVR',
  },
  {
    id: 'aVL',
    plane: 'frontal',
    territoryId: 'lateral',
    territoryLabel: 'Lateral Alto',
    angleOrSite: '−30° (hombro izquierdo)',
    artery: '1.ª Diagonal (DA) / Circunfleja',
    clinicalNote: 'Elevación en aVL + V2 identifica la 1.ª diagonal; descenso en aVL es espejo precoz inferior.',
    colorHex: '#38BDF8',
    colorNum: 0x38bdf8,
    dir: [0.86, 0.5, 0.08],
    badgeRadius: 2.38,
    camPos: [5.3, 3.05, 2.2],
    simRhythm: 'stemi_lateral',
    simLead: 'aVL',
  },
  {
    id: 'aVF',
    plane: 'frontal',
    territoryId: 'inferior',
    territoryLabel: 'Inferior Vertical',
    angleOrSite: '+90° (plano frontal)',
    artery: 'Descendente Posterior (CD / Cx)',
    clinicalNote: 'Apunta directo hacia el diafragma; confirma lesión inferior junto a II y III.',
    colorHex: '#20D69A',
    colorNum: 0x20d69a,
    dir: [0.0, -0.99, 0.08],
    badgeRadius: 2.55,
    camPos: [0.45, -5.95, 2.4],
    simRhythm: 'stemi_inferior',
    simLead: 'aVF',
  },
  {
    id: 'V1',
    plane: 'precordial',
    territoryId: 'septal',
    territoryLabel: 'Septal / Aurícula Der.',
    angleOrSite: '4.º EIC paraesternal derecho',
    artery: 'Perforantes septales (DA)',
    clinicalNote: 'Ideal para onda P, morfología de bloqueo de rama y espejo posterior (V7–V9).',
    colorHex: '#EF4444',
    colorNum: 0xef4444,
    dir: [-0.38, 0.08, 0.92],
    badgeRadius: 2.26,
    camPos: [-2.5, 0.65, 5.8],
    simRhythm: 'stemi_septal',
    simLead: 'V1',
  },
  {
    id: 'V2',
    plane: 'precordial',
    territoryId: 'septal',
    territoryLabel: 'Septal',
    angleOrSite: '4.º EIC paraesternal izquierdo',
    artery: 'Perforantes septales (DA)',
    clinicalNote: 'Detecta isquemia septal y depresión en espejo de cara posterior.',
    colorHex: '#EF4444',
    colorNum: 0xef4444,
    dir: [-0.11, 0.04, 0.99],
    badgeRadius: 2.54,
    camPos: [-0.75, 0.45, 6.2],
    simRhythm: 'stemi_septal',
    simLead: 'V2',
  },
  {
    id: 'V3',
    plane: 'precordial',
    territoryId: 'anterior',
    territoryLabel: 'Anterior',
    angleOrSite: 'Entre V2 y V4',
    artery: 'Descendente Anterior (DA)',
    clinicalNote: 'Zona de transición precordial y núcleo de la cara anterior del VI.',
    colorHex: '#F59E0B',
    colorNum: 0xf59e0b,
    dir: [0.21, -0.08, 0.97],
    badgeRadius: 2.26,
    camPos: [1.35, 0.2, 6.15],
    simRhythm: 'stemi_anterior',
    simLead: 'V3',
  },
  {
    id: 'V4',
    plane: 'precordial',
    territoryId: 'anterior',
    territoryLabel: 'Anterior / Ápex',
    angleOrSite: '5.º EIC línea medioclavicular izq.',
    artery: 'Descendente Anterior distal (DA)',
    clinicalNote: 'Explora el ápex ventricular izquierdo y pared anterior baja.',
    colorHex: '#F59E0B',
    colorNum: 0xf59e0b,
    dir: [0.54, -0.2, 0.82],
    badgeRadius: 2.54,
    camPos: [3.35, -0.25, 5.25],
    simRhythm: 'stemi_anterior',
    simLead: 'V4',
  },
  {
    id: 'V5',
    plane: 'precordial',
    territoryId: 'lateral',
    territoryLabel: 'Lateral Bajo',
    angleOrSite: '5.º EIC línea axilar anterior izq.',
    artery: 'Circunfleja (OM) / Diagonal',
    clinicalNote: 'Pared anterolateral baja del ventrículo izquierdo.',
    colorHex: '#38BDF8',
    colorNum: 0x38bdf8,
    dir: [0.81, -0.16, 0.56],
    badgeRadius: 2.28,
    camPos: [5.05, 0.15, 3.75],
    simRhythm: 'stemi_lateral',
    simLead: 'V5',
  },
  {
    id: 'V6',
    plane: 'precordial',
    territoryId: 'lateral',
    territoryLabel: 'Lateral Puro',
    angleOrSite: '5.º EIC línea axilar media izq.',
    artery: 'Circunfleja (Cx) / Obtusa Marginal',
    clinicalNote: 'Mira directamente la pared libre lateral izquierda del VI.',
    colorHex: '#38BDF8',
    colorNum: 0x38bdf8,
    dir: [0.96, -0.14, 0.22],
    badgeRadius: 2.28,
    camPos: [6.05, 0.2, 2.0],
    simRhythm: 'stemi_lateral',
    simLead: 'V6',
  },
  {
    id: 'V3R',
    plane: 'extended',
    territoryId: 'rv',
    territoryLabel: 'Ventrículo Derecho',
    angleOrSite: 'Derecho equivalente a V3',
    artery: 'Coronaria Derecha proximal',
    clinicalNote: 'Complementa a V4R para valorar extensión derecha en IAM inferior.',
    colorHex: '#A78BFA',
    colorNum: 0xa78bfa,
    dir: [-0.64, -0.06, 0.76],
    badgeRadius: 2.28,
    camPos: [-4.05, 0.35, 4.75],
    simRhythm: 'stemi_biventricular',
    simLead: 'V1',
  },
  {
    id: 'V4R',
    plane: 'extended',
    territoryId: 'rv',
    territoryLabel: 'Ventrículo Derecho',
    angleOrSite: '5.º EIC medioclavicular derecho',
    artery: 'Ramas marginales de CD proximal',
    clinicalNote: 'Derivación más sensible y específica para infarto de ventrículo derecho (↑ST ≥ 1 mm).',
    colorHex: '#A78BFA',
    colorNum: 0xa78bfa,
    dir: [-0.86, -0.16, 0.48],
    badgeRadius: 2.52,
    camPos: [-5.35, 0.2, 3.15],
    simRhythm: 'stemi_biventricular',
    simLead: 'V1',
  },
  {
    id: 'V7',
    plane: 'extended',
    territoryId: 'posterior',
    territoryLabel: 'Posterior / Posterolateral',
    angleOrSite: '5.º EIC línea axilar posterior izq.',
    artery: 'Circunfleja (Cx)',
    clinicalNote: 'Transición entre pared lateral baja (V6) y cara dorsal verdadera.',
    colorHex: '#F472B6',
    colorNum: 0xf472b6,
    dir: [0.84, -0.06, -0.54],
    badgeRadius: 2.28,
    camPos: [5.25, 0.45, -3.4],
    simRhythm: 'stemi_posterior',
    simLead: 'V6',
  },
  {
    id: 'V8',
    plane: 'extended',
    territoryId: 'posterior',
    territoryLabel: 'Posterior Medio',
    angleOrSite: 'Línea medioescapular izq.',
    artery: 'Circunfleja / Posterolateral (CD)',
    clinicalNote: 'Confirma IAM posterior verdadero (↑ST ≥ 0,5 mm directo).',
    colorHex: '#F472B6',
    colorNum: 0xf472b6,
    dir: [0.44, -0.06, -0.9],
    badgeRadius: 2.52,
    camPos: [2.8, 0.55, -5.65],
    simRhythm: 'stemi_posterior',
    simLead: 'V2',
  },
  {
    id: 'V9',
    plane: 'extended',
    territoryId: 'posterior',
    territoryLabel: 'Posterior / Dorsal Estricto',
    angleOrSite: 'Borde paraespinal izquierdo',
    artery: 'Circunfleja distal / Posterolateral',
    clinicalNote: 'Explora la pared basal dorsal opuesta a V1–V2.',
    colorHex: '#F472B6',
    colorNum: 0xf472b6,
    dir: [0.06, -0.04, -0.99],
    badgeRadius: 2.28,
    camPos: [0.65, 0.6, -6.2],
    simRhythm: 'stemi_posterior',
    simLead: 'V2',
  },
];

const FILTER_OPTIONS: Array<{
  id: LeadFilterMode;
  label: string;
  camPos: [number, number, number];
}> = [
  { id: 'frontal', label: 'Derivaciones frontales', camPos: [0.0, 0.15, 7.25] },
  { id: 'precordial', label: 'Precordiales', camPos: [2.15, 1.85, 6.45] },
  { id: 'extended', label: 'Derivaciones posteriores o derechas', camPos: [1.85, 1.05, -6.65] },
  { id: 'standard12', label: '12 derivaciones', camPos: [2.85, 1.05, 6.75] },
  { id: 'all', label: 'Todas', camPos: [2.85, 1.05, 6.75] },
];

type AnatomicalPlaneId = 'coronal_frontal' | 'transversal' | 'sagital' | 'posterior';

const ANATOMICAL_PLANE_PRESETS: Array<{
  id: AnatomicalPlaneId;
  label: string;
  shortDesc: string;
  camPos: [number, number, number];
  accent: string;
}> = [
  {
    id: 'coronal_frontal',
    label: 'Coronal / Frontal',
    shortDesc: 'Plano AP (I–III, aVR–aVF)',
    camPos: [0.0, 0.15, 7.2],
    accent: '#38BDF8',
  },
  {
    id: 'transversal',
    label: 'Transversal (Axial)',
    shortDesc: 'Plano horizontal (V1–V9)',
    camPos: [0.0, 7.2, 0.35],
    accent: '#E5B85C',
  },
  {
    id: 'sagital',
    label: 'Sagital (Lateral)',
    shortDesc: 'Eje anteroposterior',
    camPos: [7.2, 0.2, 0.15],
    accent: '#20D69A',
  },
  {
    id: 'posterior',
    label: 'Coronal Posterior',
    shortDesc: 'Cara dorsal (V7–V9)',
    camPos: [0.0, 0.15, -7.2],
    accent: '#F472B6',
  },
];

const HEART_CENTER = new THREE.Vector3(0.03, -0.04, 0.04);
const DEFAULT_CAM_POS = new THREE.Vector3(2.85, 1.05, 6.75);
const MIN_ZOOM_DIST = 1.35;
const MAX_ZOOM_DIST = 18.0;

// Reusable scratch math objects (zero per-frame GC churn)
const _vA = new THREE.Vector3();
const _vB = new THREE.Vector3();
const _vC = new THREE.Vector3();
const _camFwd = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _twistQuat = new THREE.Quaternion();
const _tmpEuler = new THREE.Euler(0, 0, 0, 'YXZ');
const _upVec = new THREE.Vector3(0, 1, 0);

function detectSoftwareWebGL(): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function hash2(x: number, y: number): number {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

function smoothNoise2(x: number, y: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy);
  const b = hash2(ix + 1, iy);
  const c = hash2(ix, iy + 1);
  const d = hash2(ix + 1, iy + 1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function fbm2(x: number, y: number): number {
  return (
    0.55 * smoothNoise2(x, y) +
    0.29 * smoothNoise2(x * 2.07 + 11.3, y * 2.07 + 7.1) +
    0.16 * smoothNoise2(x * 4.19 + 23.7, y * 4.19 + 19.4)
  );
}

/**
 * Generates satin-matte anatomical myocardium PBR maps (256x256 for fast Whiteboard startup)
 * without harsh plastic glare.
 */
function createSatinMyocardiumMaps(): {
  albedo: THREE.CanvasTexture;
  normal: THREE.DataTexture;
  roughness: THREE.DataTexture;
} {
  const size = 256;
  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const ctx = albedoCanvas.getContext('2d');
  const heightField = new Float32Array(size * size);

  if (ctx) {
    const img = ctx.createImageData(size, size);
    const data = img.data;

    for (let y = 0; y < size; y += 1) {
      const v = y / size;
      for (let x = 0; x < size; x += 1) {
        const u = x / size;
        const nMacro = fbm2(u * 5.5, v * 5.5);
        const nMicro = fbm2(u * 20 + 3.1, v * 20 + 8.4);
        const wrinkle = Math.sin((u * 14 + v * 9 + nMacro * 2.4) * Math.PI * 2) * 0.5 + 0.5;
        const fineGrain = Math.sin((u * 52 + v * 28 + nMicro * 1.9) * Math.PI * 2) * 0.5 + 0.5;

        const fasciaThread = Math.exp(-Math.pow((nMacro - 0.58) / 0.055, 2));
        const capThread = Math.exp(-Math.pow((nMicro - 0.44) / 0.025, 2));

        const h = 0.42 * wrinkle + 0.22 * fineGrain + 0.36 * nMicro;
        heightField[y * size + x] = h;

        const r = THREE.MathUtils.clamp(
          164 + nMacro * 40 + fasciaThread * 46 - capThread * 34 + wrinkle * 14,
          0,
          255
        );
        const g = THREE.MathUtils.clamp(
          52 + nMacro * 24 + fasciaThread * 40 - capThread * 18 + wrinkle * 8,
          0,
          255
        );
        const b = THREE.MathUtils.clamp(
          56 + nMacro * 20 + fasciaThread * 34 - capThread * 14 + wrinkle * 8,
          0,
          255
        );

        const idx = (y * size + x) * 4;
        data[idx] = r;
        data[idx + 1] = g;
        data[idx + 2] = b;
        data[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
  }

  const albedo = new THREE.CanvasTexture(albedoCanvas);
  albedo.colorSpace = THREE.SRGBColorSpace;
  albedo.wrapS = THREE.RepeatWrapping;
  albedo.wrapT = THREE.RepeatWrapping;
  albedo.repeat.set(2, 2);

  const normalData = new Uint8Array(size * size * 4);
  const roughData = new Uint8Array(size * size * 4);
  const strength = 2.35;

  for (let y = 0; y < size; y += 1) {
    const ym = (y - 1 + size) % size;
    const yp = (y + 1) % size;
    for (let x = 0; x < size; x += 1) {
      const xm = (x - 1 + size) % size;
      const xp = (x + 1) % size;
      const dX = (heightField[y * size + xp] - heightField[y * size + xm]) * strength;
      const dY = (heightField[yp * size + x] - heightField[ym * size + x]) * strength;
      const nx = -dX;
      const ny = -dY;
      const nz = 1.0;
      const invLen = 1 / Math.hypot(nx, ny, nz);

      const idx = (y * size + x) * 4;
      normalData[idx] = Math.round((nx * invLen * 0.5 + 0.5) * 255);
      normalData[idx + 1] = Math.round((ny * invLen * 0.5 + 0.5) * 255);
      normalData[idx + 2] = Math.round((nz * invLen * 0.5 + 0.5) * 255);
      normalData[idx + 3] = 255;

      // Satin-matte biological finish (no shiny plastic highlights)
      const h = heightField[y * size + x];
      const roughVal = Math.round(THREE.MathUtils.clamp(155 + (1 - h) * 75, 145, 240));
      roughData[idx] = roughVal;
      roughData[idx + 1] = roughVal;
      roughData[idx + 2] = roughVal;
      roughData[idx + 3] = 255;
    }
  }

  const normal = new THREE.DataTexture(normalData, size, size, THREE.RGBAFormat);
  normal.wrapS = THREE.RepeatWrapping;
  normal.wrapT = THREE.RepeatWrapping;
  normal.repeat.set(2, 2);
  normal.needsUpdate = true;

  const roughness = new THREE.DataTexture(roughData, size, size, THREE.RGBAFormat);
  roughness.wrapS = THREE.RepeatWrapping;
  roughness.wrapT = THREE.RepeatWrapping;
  roughness.repeat.set(2, 2);
  roughness.needsUpdate = true;

  return { albedo, normal, roughness };
}

function createGreatVesselAlbedoMap(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const img = ctx.createImageData(size, size);
    const data = img.data;
    for (let y = 0; y < size; y += 1) {
      const v = y / size;
      for (let x = 0; x < size; x += 1) {
        const u = x / size;
        const n1 = fbm2(u * 6.5 + 4.1, v * 6.5 + 1.9);
        const n2 = fbm2(u * 14 + 9.7, v * 14 + 13.3);
        const blush = THREE.MathUtils.smoothstep(n1, 0.36, 0.68);
        const streak = Math.sin((u * 18 + n2 * 1.8) * Math.PI * 2) * 0.5 + 0.5;

        const r = THREE.MathUtils.clamp(222 - blush * 38 + streak * 10, 0, 255);
        const g = THREE.MathUtils.clamp(156 - blush * 92 + streak * 8, 0, 255);
        const b = THREE.MathUtils.clamp(144 - blush * 88 + streak * 6, 0, 255);

        const idx = (y * size + x) * 4;
        data[idx] = r;
        data[idx + 1] = g;
        data[idx + 2] = b;
        data[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
    grad.addColorStop(0, 'rgba(0, 0, 0, 0.58)');
    grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.2)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * High-contrast, ultra-legible SQUARE clinical badge for ECG lead labels
 */
function createSquareLeadBadgeTexture(label: string, colorHex: string, active: boolean): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 104;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 128, 104);

    // Sharp-cornered square clinical card (4px crisp corner)
    const x = 6;
    const y = 6;
    const w = 116;
    const h = 92;

    ctx.fillStyle = active ? colorHex : '#090D16';
    ctx.fillRect(x, y, w, h);

    // Solid color top header stripe when inactive
    if (!active) {
      ctx.fillStyle = colorHex;
      ctx.fillRect(x, y, w, 13);
    }

    // Sharp border
    ctx.lineWidth = active ? 5 : 4;
    ctx.strokeStyle = active ? '#FFFFFF' : colorHex;
    ctx.strokeRect(x, y, w, h);

    // Large, ultra-legible centered typography
    const fontSize = label.length >= 3 ? 40 : label.length === 2 ? 48 : 52;
    ctx.font = `800 ${fontSize}px "IBM Plex Mono", "Inter", system-ui, sans-serif`;
    ctx.fillStyle = active ? '#070B12' : '#FFFFFF';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    ctx.fillText(label, 64, active ? 54 : 58);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * High-efficiency, anatomically faithful sculpted biventricular mass (76x56 segments)
 */
function createUnifiedVentricularMassGeometry(): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(1, 76, 56);
  const pos = geo.attributes.position;
  const count = pos.count;
  const colors = new Float32Array(count * 3);

  const cMuscleDeep = new THREE.Color(0x6d141d);
  const cMuscleRv = new THREE.Color(0x821e28);
  const cFasciaPink = new THREE.Color(0xdd8d82);
  const tmpColor = new THREE.Color();

  for (let i = 0; i < count; i += 1) {
    const ux = pos.getX(i);
    const uy = pos.getY(i);
    const uz = pos.getZ(i);

    const t = THREE.MathUtils.clamp((uy + 1) * 0.5, 0, 1);

    const axialProfile = Math.pow(Math.sin(Math.pow(t, 0.72) * Math.PI * 0.89), 0.5);
    let x = ux * (0.39 + 0.58 * axialProfile) * 0.88;
    let z = uz * (0.36 + 0.52 * axialProfile) * 0.76;
    let y = uy * 0.88;

    const apexFactor = Math.pow(1 - t, 1.52);
    x += 0.34 * apexFactor + 0.02;
    z += 0.22 * apexFactor + 0.03;
    y -= 0.14 * apexFactor;

    const rvMask =
      THREE.MathUtils.smoothstep(-ux, -0.35, 0.65) *
      THREE.MathUtils.smoothstep(uz, -0.38, 0.55) *
      THREE.MathUtils.smoothstep(t, 0.14, 0.48);
    const rvExpand = 0.22 * rvMask * Math.sin(t * Math.PI);
    x -= rvExpand * 0.9;
    z += rvExpand * 0.66;

    const conusDist = Math.hypot(ux + 0.22, uy - 0.64, uz - 0.54);
    const conusMask = Math.exp(-Math.pow(conusDist / 0.36, 2));
    y += 0.26 * conusMask;
    z += 0.16 * conusMask;
    x -= 0.06 * conusMask;

    const lvBulge =
      THREE.MathUtils.smoothstep(ux, -0.05, 0.72) *
      THREE.MathUtils.smoothstep(t, 0.22, 0.8) *
      (1 - 0.38 * Math.max(0, t - 0.72));
    x += 0.15 * lvBulge;
    z -= 0.06 * lvBulge * THREE.MathUtils.smoothstep(-uz, 0, 0.65);

    if (y < -0.46 && uz < 0.28) {
      const flatBlend = THREE.MathUtils.smoothstep(-y, 0.46, 0.84);
      y = THREE.MathUtils.lerp(y, -0.6 - 0.17 * Math.max(0, x), flatBlend * 0.52);
    }

    const antSulcusCenterX = -0.1 + 0.44 * (1 - t);
    const antSulcusDist = Math.abs(x - antSulcusCenterX);
    const antSulcusMask =
      uz > 0.05
        ? Math.exp(-Math.pow(antSulcusDist / 0.115, 2)) *
          THREE.MathUtils.smoothstep(t, 0.08, 0.3) *
          THREE.MathUtils.smoothstep(1 - t, 0.04, 0.24) *
          THREE.MathUtils.smoothstep(uz, 0.05, 0.35)
        : 0;

    const postSulcusCenterX = -0.05 + 0.26 * (1 - t);
    const postSulcusDist = Math.abs(x - postSulcusCenterX);
    const postSulcusMask =
      uz < -0.05
        ? Math.exp(-Math.pow(postSulcusDist / 0.115, 2)) *
          THREE.MathUtils.smoothstep(t, 0.12, 0.36) *
          THREE.MathUtils.smoothstep(1 - t, 0.14, 0.45) *
          THREE.MathUtils.smoothstep(-uz, 0.05, 0.35)
        : 0;

    const avPlaneDist = Math.abs(y - (0.35 - 0.14 * x));
    const avSulcusMask =
      Math.exp(-Math.pow(avPlaneDist / 0.105, 2)) * THREE.MathUtils.smoothstep(t, 0.5, 0.84);

    const foldWave =
      0.015 * Math.sin(ux * 11 + uy * 7 + uz * 4) +
      0.008 * Math.cos(ux * 21 - uy * 15 + uz * 13);
    const totalSulcus = Math.min(1, antSulcusMask + postSulcusMask + avSulcusMask * 0.88);
    const radialAdjust = 1 - 0.052 * totalSulcus + foldWave;
    x *= radialAdjust;
    z *= radialAdjust;

    pos.setXYZ(i, x, y, z);

    const lvWeight = THREE.MathUtils.smoothstep(ux, -0.25, 0.35);
    tmpColor.copy(cMuscleRv).lerp(cMuscleDeep, lvWeight);

    const upperBaseCushion =
      THREE.MathUtils.smoothstep(t, 0.54, 0.86) *
      THREE.MathUtils.smoothstep(uz, -0.3, 0.65);
    const cushionNoise = 0.72 + 0.28 * Math.sin(ux * 9 + uy * 12);
    const fasciaAmount = THREE.MathUtils.clamp(
      Math.max(
        upperBaseCushion * 0.76 * cushionNoise,
        antSulcusMask * 0.86 + postSulcusMask * 0.72 + avSulcusMask * 0.82
      ),
      0,
      0.92
    );
    tmpColor.lerp(cFasciaPink, fasciaAmount);

    colors[i * 3] = tmpColor.r;
    colors[i * 3 + 1] = tmpColor.g;
    colors[i * 3 + 2] = tmpColor.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  geo.computeTangents();
  return geo;
}

function createAtriumGeometry(side: 'right' | 'left'): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(0.36, 32, 24);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i += 1) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    if (side === 'right') {
      x *= 0.92;
      y *= 1.14;
      z *= 0.9;
      const auricleMask =
        THREE.MathUtils.smoothstep(z, 0.0, 0.32) *
        THREE.MathUtils.smoothstep(y, -0.1, 0.28) *
        THREE.MathUtils.smoothstep(x, -0.12, 0.3);
      x += 0.21 * auricleMask;
      z += 0.16 * auricleMask;
      const pectinate = 0.015 * auricleMask * Math.sin(y * 42 + z * 18);
      x += pectinate;
      z += pectinate;
    } else {
      x *= 1.24;
      y *= 0.86;
      z *= 0.8;
      const laaMask =
        THREE.MathUtils.smoothstep(x, 0.12, 0.44) *
        THREE.MathUtils.smoothstep(z, -0.05, 0.28);
      z += 0.32 * laaMask;
      x += 0.08 * laaMask;
      y -= 0.09 * laaMask;
      const scallop = 0.016 * laaMask * Math.sin(z * 34 + x * 22);
      y += scallop;
      z += scallop * 0.5;
    }

    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  geo.computeTangents();
  return geo;
}

function addVesselLumenCap(
  parent: THREE.Group,
  curve: THREE.CatmullRomCurve3,
  radius: number,
  wallMat: THREE.Material,
  lumenMat: THREE.Material,
  track: <T extends { dispose: () => void }>(res: T) => T
) {
  const endPt = curve.getPointAt(1);
  const tangent = curve.getTangentAt(1).normalize();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), tangent);

  const rim = new THREE.Mesh(
    track(new THREE.TorusGeometry(radius * 0.84, radius * 0.18, 8, 16)),
    wallMat
  );
  rim.position.copy(endPt);
  rim.quaternion.copy(q);
  parent.add(rim);

  const lumen = new THREE.Mesh(track(new THREE.CircleGeometry(radius * 0.8, 16)), lumenMat);
  lumen.position.copy(endPt).addScaledVector(tangent, -0.005);
  lumen.quaternion.copy(q);
  parent.add(lumen);
}

interface Heart3DTerritoriesPanelProps {
  compact?: boolean;
  mirrorOnly?: boolean;
  initialTerritoryId?: TerritoryId | null;
}

export const Heart3DTerritoriesPanel: React.FC<Heart3DTerritoriesPanelProps> = ({
  compact = false,
  mirrorOnly = false,
  initialTerritoryId = null,
}) => {
  const loadRhythmInSimulator = useAppStore((s) => s.loadRhythmInSimulator);
  const updateMonitorSettings = useAppStore((s) => s.updateMonitorSettings);

  const mountRef = useRef<HTMLDivElement>(null);
  const [selectedTerritoryId, setSelectedTerritoryId] = useState<TerritoryId | null>(
    initialTerritoryId
  );
  const [selectedLeadId, setSelectedLeadId] = useState<LeadAxisId | null>(null);
  const [leadFilter, setLeadFilter] = useState<LeadFilterMode>('all');
  const [activePlanePreset, setActivePlanePreset] = useState<AnatomicalPlaneId | null>(null);
  const [showPlanes, setShowPlanes] = useState<boolean>(false);
  const [showAxisControls, setShowAxisControls] = useState<boolean>(!compact);
  const [heartRotDeg, setHeartRotDeg] = useState<{ coronal: number; frontal: number; transversal: number }>({
    coronal: 0,
    frontal: 0,
    transversal: 0,
  });
  // In Whiteboard compact mode, start paused for 0-CPU idle smoothness (1-click Play/Latido anytime)
  const [isBeating, setIsBeating] = useState<boolean>(!compact);

  const selectedTerritoryRef = useRef<TerritoryId | null>(selectedTerritoryId);
  const selectedLeadRef = useRef<LeadAxisId | null>(selectedLeadId);
  const leadFilterRef = useRef<LeadFilterMode>(leadFilter);
  const showPlanesRef = useRef<boolean>(showPlanes);
  const isBeatingRef = useRef<boolean>(isBeating);

  selectedTerritoryRef.current = selectedTerritoryId;
  selectedLeadRef.current = selectedLeadId;
  leadFilterRef.current = leadFilter;
  showPlanesRef.current = showPlanes;
  isBeatingRef.current = isBeating;

  const sceneControlRef = useRef<{
    focusCamera: (pos: THREE.Vector3, resetHeartRotation?: boolean) => void;
    setHeartEulerDeg: (coronal: number, frontal: number, transversal: number) => void;
    resetView: () => void;
    zoomBy: (factor: number) => void;
    refreshVisuals: () => void;
  } | null>(null);

  const activeTerritory = useMemo(
    () => TERRITORIES.find((t) => t.id === selectedTerritoryId) ?? null,
    [selectedTerritoryId]
  );

  const activeLead = useMemo(
    () => LEAD_AXES.find((l) => l.id === selectedLeadId) ?? null,
    [selectedLeadId]
  );

  useEffect(() => {
    if (mirrorOnly) return;
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const disposables: Array<{ dispose: () => void }> = [];
    const track = <T extends { dispose: () => void }>(res: T): T => {
      disposables.push(res);
      return res;
    };

    const width = Math.max(240, container.clientWidth);
    const height = Math.max(220, container.clientHeight);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
      alpha: false,
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.02;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(width, height);
    // Keep shadowMap off so Whiteboard & tablets sustain locked 60fps
    renderer.shadowMap.enabled = false;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.touchAction = 'none';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x141518);
    scene.fog = new THREE.Fog(0x141518, 20, 48);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTex = track(pmremGenerator.fromScene(roomEnv, 0.04).texture);
    scene.environment = envTex;
    roomEnv.dispose();
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(38, width / height, 0.05, 65);
    camera.position.copy(DEFAULT_CAM_POS);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(HEART_CENTER);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.075;
    controls.enablePan = true;
    controls.screenSpacePanning = true;
    controls.panSpeed = 0.65;
    controls.enableZoom = true;
    controls.zoomSpeed = 1.4;
    controls.minDistance = MIN_ZOOM_DIST;
    controls.maxDistance = MAX_ZOOM_DIST;
    controls.rotateSpeed = 0.85;
    controls.touches = {
      ONE: THREE.TOUCH.ROTATE,
      TWO: THREE.TOUCH.DOLLY_ROTATE,
    };
    controls.update();

    // Balanced Satin-Matte Studio Lighting (soft depth without harsh wet glare)
    const hemiLight = new THREE.HemisphereLight(0xf3f6ff, 0x1b1518, 0.84);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff4ea, 1.58);
    keyLight.position.set(3.4, 4.8, 4.6);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xdbeafe, 0.78);
    rimLight.position.set(-4.2, 2.5, -3.5);
    scene.add(rimLight);

    const underFill = new THREE.DirectionalLight(0xfca5a5, 0.42);
    underFill.position.set(0.8, -3.8, 2.4);
    scene.add(underFill);

    // Contact grounding shadow
    const shadowTex = track(createContactShadowTexture());
    const shadowPlane = new THREE.Mesh(
      track(new THREE.PlaneGeometry(3.8, 3.8)),
      track(
        new THREE.MeshBasicMaterial({
          map: shadowTex,
          transparent: true,
          depthWrite: false,
          opacity: 0.72,
        })
      )
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.set(0, -1.62, 0);
    scene.add(shadowPlane);

    // =========================================================================
    // SATIN-MATTE ANATOMICAL 3D HEART SPECIMEN (FAST MeshStandardMaterial)
    // =========================================================================
    const heartRoot = new THREE.Group();
    heartRoot.rotation.order = 'YXZ';
    scene.add(heartRoot);

    // Anatomical Orthogonal Reference Planes (Coronal/Frontal XY, Transversal XZ, Sagital YZ)
    const planesGroup = new THREE.Group();
    planesGroup.visible = showPlanesRef.current;
    heartRoot.add(planesGroup);

    const addAnatomicalPlane = (colorHex: number, rotX: number, rotY: number) => {
      const planeSub = new THREE.Group();
      planeSub.rotation.set(rotX, rotY, 0);

      const disc = new THREE.Mesh(
        track(new THREE.CircleGeometry(1.94, 48)),
        track(
          new THREE.MeshBasicMaterial({
            color: colorHex,
            transparent: true,
            opacity: 0.045,
            side: THREE.DoubleSide,
            depthWrite: false,
          })
        )
      );
      planeSub.add(disc);

      const ring = new THREE.Mesh(
        track(new THREE.TorusGeometry(1.95, 0.011, 8, 64)),
        track(
          new THREE.MeshBasicMaterial({
            color: colorHex,
            transparent: true,
            opacity: 0.42,
          })
        )
      );
      planeSub.add(ring);

      planesGroup.add(planeSub);
    };

    // Coronal / Frontal (XY) -> Cyan
    addAnatomicalPlane(0x38bdf8, 0, 0);
    // Transversal / Horizontal (XZ) -> Amber
    addAnatomicalPlane(0xe5b85c, Math.PI / 2, 0);
    // Sagital (YZ) -> Emerald
    addAnatomicalPlane(0x20d69a, 0, Math.PI / 2);

    const myocardiumGroup = new THREE.Group();
    heartRoot.add(myocardiumGroup);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const myoMaps = createSatinMyocardiumMaps();
    const vesselAlbedo = createGreatVesselAlbedoMap();
    track(myoMaps.albedo);
    track(myoMaps.normal);
    track(myoMaps.roughness);
    track(vesselAlbedo);
    myoMaps.albedo.anisotropy = maxAniso;
    myoMaps.normal.anisotropy = maxAniso;
    myoMaps.roughness.anisotropy = maxAniso;
    vesselAlbedo.anisotropy = maxAniso;

    const ventricularMat = track(
      new THREE.MeshStandardMaterial({
        map: myoMaps.albedo,
        normalMap: myoMaps.normal,
        normalScale: new THREE.Vector2(0.88, 0.88),
        roughnessMap: myoMaps.roughness,
        roughness: 0.76,
        metalness: 0.0,
        envMapIntensity: 0.3,
        vertexColors: true,
      })
    );

    const atriumMat = track(
      new THREE.MeshStandardMaterial({
        map: myoMaps.albedo,
        normalMap: myoMaps.normal,
        normalScale: new THREE.Vector2(0.75, 0.75),
        roughnessMap: myoMaps.roughness,
        color: 0x761d26,
        roughness: 0.8,
        metalness: 0.0,
        envMapIntensity: 0.28,
      })
    );

    const greatVesselMat = track(
      new THREE.MeshStandardMaterial({
        map: vesselAlbedo,
        normalMap: myoMaps.normal,
        normalScale: new THREE.Vector2(0.32, 0.32),
        roughness: 0.68,
        metalness: 0.0,
        envMapIntensity: 0.34,
      })
    );

    const lumenDarkMat = track(
      new THREE.MeshBasicMaterial({
        color: 0x100407,
        side: THREE.DoubleSide,
      })
    );

    const ligamentMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xd9a7a0,
        roughness: 0.78,
        metalness: 0.0,
        envMapIntensity: 0.25,
      })
    );

    // 1. Unified Sculpted Biventricular Mass
    const ventriclesMesh = new THREE.Mesh(
      track(createUnifiedVentricularMassGeometry()),
      ventricularMat
    );
    myocardiumGroup.add(ventriclesMesh);

    // 2. Right Atrium & Pectinate Right Auricle
    const raMesh = new THREE.Mesh(track(createAtriumGeometry('right')), atriumMat);
    raMesh.position.set(-0.52, 0.42, 0.04);
    myocardiumGroup.add(raMesh);

    // 3. Left Atrium & Scalloped Left Auricle
    const laMesh = new THREE.Mesh(track(createAtriumGeometry('left')), atriumMat);
    laMesh.position.set(0.18, 0.5, -0.32);
    myocardiumGroup.add(laMesh);

    // 4. Four Pulmonary Veins entering posterior Left Atrium
    const pvSpecs: THREE.Vector3[][] = [
      [new THREE.Vector3(0.35, 0.6, -0.34), new THREE.Vector3(0.76, 0.7, -0.42)],
      [new THREE.Vector3(0.35, 0.42, -0.38), new THREE.Vector3(0.74, 0.38, -0.5)],
      [new THREE.Vector3(-0.02, 0.6, -0.4), new THREE.Vector3(-0.46, 0.68, -0.5)],
      [new THREE.Vector3(-0.02, 0.42, -0.42), new THREE.Vector3(-0.44, 0.36, -0.54)],
    ];
    pvSpecs.forEach((pts) => {
      const pvCurve = new THREE.CatmullRomCurve3(pts);
      heartRoot.add(
        new THREE.Mesh(
          track(new THREE.TubeGeometry(pvCurve, 12, 0.062, 10, false)),
          greatVesselMat
        )
      );
      addVesselLumenCap(heartRoot, pvCurve, 0.062, greatVesselMat, lumenDarkMat, track);
    });

    // 5. Aortic Root + Ascending Aorta + Arch + Descending Thoracic Aorta
    const sinusOffsets: Array<[number, number, number]> = [
      [-0.08, 0.44, 0.08],
      [0.06, 0.44, 0.05],
      [-0.02, 0.44, -0.05],
    ];
    sinusOffsets.forEach(([sx, sy, sz]) => {
      const sinus = new THREE.Mesh(track(new THREE.SphereGeometry(0.115, 14, 10)), greatVesselMat);
      sinus.scale.set(0.95, 1.15, 0.95);
      sinus.position.set(sx, sy, sz);
      heartRoot.add(sinus);
    });

    const aortaCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.02, 0.36, 0.03),
      new THREE.Vector3(-0.14, 0.82, 0.08),
      new THREE.Vector3(0.06, 1.18, -0.04),
      new THREE.Vector3(0.34, 1.14, -0.32),
      new THREE.Vector3(0.28, 0.56, -0.54),
      new THREE.Vector3(0.22, -0.48, -0.56),
    ]);
    heartRoot.add(
      new THREE.Mesh(
        track(new THREE.TubeGeometry(aortaCurve, 34, 0.15, 16, false)),
        greatVesselMat
      )
    );
    addVesselLumenCap(heartRoot, aortaCurve, 0.15, greatVesselMat, lumenDarkMat, track);

    const archBranches: Array<{ pts: THREE.Vector3[]; r: number }> = [
      {
        pts: [
          new THREE.Vector3(0.02, 1.14, 0.01),
          new THREE.Vector3(0.02, 1.32, 0.0),
          new THREE.Vector3(0.02, 1.48, -0.01),
        ],
        r: 0.06,
      },
      {
        pts: [
          new THREE.Vector3(0.15, 1.19, -0.08),
          new THREE.Vector3(0.17, 1.37, -0.1),
          new THREE.Vector3(0.19, 1.52, -0.12),
        ],
        r: 0.046,
      },
      {
        pts: [
          new THREE.Vector3(0.27, 1.15, -0.2),
          new THREE.Vector3(0.32, 1.32, -0.24),
          new THREE.Vector3(0.36, 1.46, -0.27),
        ],
        r: 0.048,
      },
    ];
    archBranches.forEach(({ pts, r }) => {
      const bCurve = new THREE.CatmullRomCurve3(pts);
      heartRoot.add(
        new THREE.Mesh(track(new THREE.TubeGeometry(bCurve, 12, r, 12, false)), greatVesselMat)
      );
      addVesselLumenCap(heartRoot, bCurve, r, greatVesselMat, lumenDarkMat, track);
    });

    // 6. Pulmonary Trunk + Bifurcation + Ligamentum Arteriosum
    const leftPulmCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.14, 0.34, 0.34),
      new THREE.Vector3(-0.04, 0.66, 0.34),
      new THREE.Vector3(0.22, 0.84, 0.16),
      new THREE.Vector3(0.56, 0.82, -0.04),
      new THREE.Vector3(0.76, 0.78, -0.14),
    ]);
    heartRoot.add(
      new THREE.Mesh(
        track(new THREE.TubeGeometry(leftPulmCurve, 28, 0.135, 14, false)),
        greatVesselMat
      )
    );
    addVesselLumenCap(heartRoot, leftPulmCurve, 0.135, greatVesselMat, lumenDarkMat, track);

    const leftPulmUpperBranch = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.52, 0.82, -0.02),
      new THREE.Vector3(0.72, 0.96, -0.08),
    ]);
    heartRoot.add(
      new THREE.Mesh(
        track(new THREE.TubeGeometry(leftPulmUpperBranch, 10, 0.072, 10, false)),
        greatVesselMat
      )
    );
    addVesselLumenCap(heartRoot, leftPulmUpperBranch, 0.072, greatVesselMat, lumenDarkMat, track);

    const rightPulmCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.14, 0.82, 0.12),
      new THREE.Vector3(-0.3, 0.8, -0.14),
      new THREE.Vector3(-0.76, 0.76, -0.22),
    ]);
    heartRoot.add(
      new THREE.Mesh(
        track(new THREE.TubeGeometry(rightPulmCurve, 16, 0.095, 12, false)),
        greatVesselMat
      )
    );
    addVesselLumenCap(heartRoot, rightPulmCurve, 0.095, greatVesselMat, lumenDarkMat, track);

    const ligCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.24, 0.9, 0.06),
      new THREE.Vector3(0.24, 1.04, -0.08),
    ]);
    heartRoot.add(
      new THREE.Mesh(track(new THREE.TubeGeometry(ligCurve, 6, 0.018, 6, false)), ligamentMat)
    );

    // 7. Superior & Inferior Vena Cava + Posterior Coronary Sinus
    const svcCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.5, 0.56, 0.0),
      new THREE.Vector3(-0.52, 1.04, -0.04),
      new THREE.Vector3(-0.54, 1.44, -0.06),
    ]);
    heartRoot.add(
      new THREE.Mesh(track(new THREE.TubeGeometry(svcCurve, 16, 0.11, 12, false)), greatVesselMat)
    );
    addVesselLumenCap(heartRoot, svcCurve, 0.11, greatVesselMat, lumenDarkMat, track);

    const ivcCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.52, 0.18, -0.18),
      new THREE.Vector3(-0.54, -0.44, -0.25),
    ]);
    heartRoot.add(
      new THREE.Mesh(track(new THREE.TubeGeometry(ivcCurve, 12, 0.112, 12, false)), greatVesselMat)
    );
    addVesselLumenCap(heartRoot, ivcCurve, 0.112, greatVesselMat, lumenDarkMat, track);

    const csCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.42, 0.24, -0.42),
      new THREE.Vector3(0.08, 0.18, -0.54),
      new THREE.Vector3(-0.32, 0.22, -0.34),
    ]);
    heartRoot.add(
      new THREE.Mesh(track(new THREE.TubeGeometry(csCurve, 14, 0.036, 9, false)), atriumMat)
    );

    // 8. Tortuous Subepicardial Coronary Tree & Cardiac Veins
    const coronaryMats: Record<string, THREE.MeshStandardMaterial> = {};
    const makeCoronary = (
      id: string,
      pts: THREE.Vector3[],
      radius: number,
      territories: TerritoryId[]
    ) => {
      const mat = track(
        new THREE.MeshStandardMaterial({
          color: 0x8b1723,
          roughness: 0.56,
          metalness: 0.0,
          envMapIntensity: 0.35,
          emissive: 0x000000,
          emissiveIntensity: 0,
        })
      );
      mat.userData.territories = territories;
      coronaryMats[id] = mat;

      const curve = new THREE.CatmullRomCurve3(pts);
      myocardiumGroup.add(
        new THREE.Mesh(track(new THREE.TubeGeometry(curve, 26, radius, 7, false)), mat)
      );
    };

    const cardiacVeinMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x5c1824,
        roughness: 0.62,
        metalness: 0.0,
        envMapIntensity: 0.32,
      })
    );
    const makeCardiacVein = (pts: THREE.Vector3[], radius: number) => {
      const curve = new THREE.CatmullRomCurve3(pts);
      myocardiumGroup.add(
        new THREE.Mesh(track(new THREE.TubeGeometry(curve, 20, radius, 7, false)), cardiacVeinMat)
      );
    };

    makeCoronary(
      'lmca',
      [
        new THREE.Vector3(0.02, 0.42, 0.14),
        new THREE.Vector3(0.05, 0.4, 0.36),
        new THREE.Vector3(0.03, 0.36, 0.47),
      ],
      0.03,
      ['anterior', 'septal', 'lateral']
    );
    makeCoronary(
      'lad',
      [
        new THREE.Vector3(0.03, 0.36, 0.47),
        new THREE.Vector3(-0.05, 0.18, 0.61),
        new THREE.Vector3(0.04, -0.02, 0.65),
        new THREE.Vector3(0.09, -0.22, 0.66),
        new THREE.Vector3(0.21, -0.44, 0.61),
        new THREE.Vector3(0.32, -0.68, 0.5),
        new THREE.Vector3(0.38, -0.88, 0.36),
        new THREE.Vector3(0.38, -0.94, 0.18),
      ],
      0.023,
      ['anterior', 'septal']
    );
    makeCoronary(
      'diag1',
      [
        new THREE.Vector3(0.01, 0.1, 0.62),
        new THREE.Vector3(0.24, 0.02, 0.61),
        new THREE.Vector3(0.46, -0.14, 0.5),
        new THREE.Vector3(0.62, -0.34, 0.33),
        new THREE.Vector3(0.67, -0.52, 0.18),
      ],
      0.016,
      ['anterior', 'lateral']
    );
    makeCoronary(
      'diag2',
      [
        new THREE.Vector3(0.11, -0.24, 0.65),
        new THREE.Vector3(0.32, -0.34, 0.58),
        new THREE.Vector3(0.5, -0.5, 0.4),
        new THREE.Vector3(0.58, -0.66, 0.24),
      ],
      0.013,
      ['anterior', 'lateral']
    );
    makeCoronary(
      'rv_conus_twig',
      [
        new THREE.Vector3(-0.02, 0.12, 0.62),
        new THREE.Vector3(-0.22, -0.04, 0.62),
        new THREE.Vector3(-0.36, -0.24, 0.56),
      ],
      0.011,
      ['septal', 'rv']
    );
    makeCoronary(
      'lcx',
      [
        new THREE.Vector3(0.03, 0.36, 0.47),
        new THREE.Vector3(0.38, 0.32, 0.38),
        new THREE.Vector3(0.66, 0.22, 0.08),
        new THREE.Vector3(0.64, 0.06, -0.34),
        new THREE.Vector3(0.36, -0.08, -0.56),
      ],
      0.022,
      ['lateral', 'posterior']
    );
    makeCoronary(
      'om1',
      [
        new THREE.Vector3(0.64, 0.22, 0.1),
        new THREE.Vector3(0.75, -0.02, 0.08),
        new THREE.Vector3(0.7, -0.32, 0.08),
        new THREE.Vector3(0.56, -0.62, 0.14),
      ],
      0.015,
      ['lateral']
    );
    makeCoronary(
      'om2',
      [
        new THREE.Vector3(0.62, 0.08, -0.3),
        new THREE.Vector3(0.58, -0.2, -0.38),
        new THREE.Vector3(0.44, -0.52, -0.32),
      ],
      0.013,
      ['lateral', 'posterior']
    );
    makeCoronary(
      'rca',
      [
        new THREE.Vector3(-0.14, 0.36, 0.28),
        new THREE.Vector3(-0.46, 0.22, 0.46),
        new THREE.Vector3(-0.68, -0.02, 0.32),
        new THREE.Vector3(-0.66, -0.24, -0.06),
        new THREE.Vector3(-0.36, -0.28, -0.44),
        new THREE.Vector3(-0.04, -0.26, -0.54),
      ],
      0.023,
      ['rv', 'inferior']
    );
    makeCoronary(
      'acute_marginal',
      [
        new THREE.Vector3(-0.65, -0.04, 0.32),
        new THREE.Vector3(-0.56, -0.32, 0.38),
        new THREE.Vector3(-0.28, -0.56, 0.4),
      ],
      0.015,
      ['rv']
    );
    makeCoronary(
      'pda',
      [
        new THREE.Vector3(-0.04, -0.26, -0.54),
        new THREE.Vector3(0.06, -0.48, -0.42),
        new THREE.Vector3(0.18, -0.68, -0.18),
        new THREE.Vector3(0.28, -0.82, 0.06),
      ],
      0.017,
      ['inferior', 'posterior']
    );

    makeCardiacVein(
      [
        new THREE.Vector3(0.28, -0.56, 0.56),
        new THREE.Vector3(0.14, -0.2, 0.65),
        new THREE.Vector3(0.05, 0.16, 0.58),
        new THREE.Vector3(0.42, 0.28, 0.34),
        new THREE.Vector3(0.64, 0.16, -0.14),
      ],
      0.014
    );
    makeCardiacVein(
      [
        new THREE.Vector3(0.2, -0.66, -0.2),
        new THREE.Vector3(0.08, -0.34, -0.48),
        new THREE.Vector3(-0.04, 0.06, -0.54),
      ],
      0.013
    );

    // =========================================================================
    // 9. ALL 17 ECG LEAD AXES WITH HIGH-CONTRAST SQUARE CLINICAL BADGES
    // =========================================================================
    heartRoot.updateMatrixWorld(true);
    const surfaceRaycaster = new THREE.Raycaster();
    const axisClickables: THREE.Object3D[] = [];
    const leadVisuals = new Map<
      LeadAxisId,
      {
        spec: LeadAxisSpec;
        group: THREE.Group;
        shaftMat: THREE.MeshBasicMaterial;
        headMat: THREE.MeshStandardMaterial;
        collarMat: THREE.MeshBasicMaterial;
        sprite: THREE.Sprite;
        spriteMat: THREE.SpriteMaterial;
        baseTex: THREE.CanvasTexture;
        activeTex: THREE.CanvasTexture;
      }
    >();

    LEAD_AXES.forEach((lead) => {
      const dirVec = new THREE.Vector3(...lead.dir).normalize();
      const group = new THREE.Group();
      heartRoot.add(group);

      _quat.setFromUnitVectors(_upVec, dirVec);

      const rayStart = _vA.copy(HEART_CENTER).addScaledVector(dirVec, 3.0);
      const rayDir = _vB.copy(dirVec).negate();
      surfaceRaycaster.set(rayStart, rayDir);
      const surfHits = surfaceRaycaster.intersectObject(ventriclesMesh, false);
      const wallPos =
        surfHits.length > 0
          ? surfHits[0].point.clone()
          : HEART_CENTER.clone().addScaledVector(dirVec, 0.65);

      const arrowDist = lead.badgeRadius - 0.32;
      const shaftEnd = arrowDist - 0.06;
      const shaftStart = -1.32;
      const shaftLen = shaftEnd - shaftStart;
      const shaftMid = (shaftEnd + shaftStart) * 0.5;

      const shaftMat = track(
        new THREE.MeshBasicMaterial({
          color: lead.colorNum,
          transparent: true,
          opacity: 0.48,
        })
      );
      const shaftMesh = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.012, 0.012, shaftLen, 8)),
        shaftMat
      );
      shaftMesh.position.copy(HEART_CENTER).addScaledVector(dirVec, shaftMid);
      shaftMesh.quaternion.copy(_quat);
      group.add(shaftMesh);

      const headMat = track(
        new THREE.MeshStandardMaterial({
          color: lead.colorNum,
          emissive: lead.colorNum,
          emissiveIntensity: 0.25,
          roughness: 0.45,
          metalness: 0.15,
          transparent: true,
          opacity: 0.94,
        })
      );
      const headMesh = new THREE.Mesh(track(new THREE.ConeGeometry(0.052, 0.17, 10)), headMat);
      headMesh.position.copy(HEART_CENTER).addScaledVector(dirVec, arrowDist);
      headMesh.quaternion.copy(_quat);
      group.add(headMesh);

      const collarMat = track(
        new THREE.MeshBasicMaterial({
          color: lead.colorNum,
          transparent: true,
          opacity: 0.65,
          side: THREE.DoubleSide,
        })
      );
      const collarMesh = new THREE.Mesh(track(new THREE.TorusGeometry(0.062, 0.01, 6, 16)), collarMat);
      collarMesh.position.copy(wallPos);
      collarMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), dirVec);
      group.add(collarMesh);

      // High-contrast square clinical badge
      const baseTex = track(createSquareLeadBadgeTexture(lead.id, lead.colorHex, false));
      const activeTex = track(createSquareLeadBadgeTexture(lead.id, lead.colorHex, true));
      baseTex.anisotropy = maxAniso;
      activeTex.anisotropy = maxAniso;

      const spriteMat = track(
        new THREE.SpriteMaterial({
          map: baseTex,
          transparent: true,
          alphaTest: 0.1,
          depthTest: true,
          depthWrite: false,
        })
      );
      const sprite = new THREE.Sprite(spriteMat);
      sprite.position.copy(HEART_CENTER).addScaledVector(dirVec, lead.badgeRadius);
      sprite.scale.set(0.4, 0.325, 1);
      sprite.renderOrder = 4;
      group.add(sprite);

      // Layer-1 hit proxies
      const hitProxy = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.15, 0.15, arrowDist - 0.3, 6)),
        track(new THREE.MeshBasicMaterial({ visible: false }))
      );
      hitProxy.position.copy(HEART_CENTER).addScaledVector(dirVec, (arrowDist + 0.3) * 0.5);
      hitProxy.quaternion.copy(_quat);
      hitProxy.layers.set(1);
      hitProxy.userData.leadId = lead.id;
      group.add(hitProxy);
      axisClickables.push(hitProxy);

      const badgeHit = new THREE.Mesh(
        track(new THREE.SphereGeometry(0.25, 6, 6)),
        track(new THREE.MeshBasicMaterial({ visible: false }))
      );
      badgeHit.position.copy(sprite.position);
      badgeHit.layers.set(1);
      badgeHit.userData.leadId = lead.id;
      group.add(badgeHit);
      axisClickables.push(badgeHit);

      leadVisuals.set(lead.id, {
        spec: lead,
        group,
        shaftMat,
        headMat,
        collarMat,
        sprite,
        spriteMat,
        baseTex,
        activeTex,
      });
    });

    // Camera & heart orientation transition state
    let camTransitionActive = false;
    let heartRotTransitionActive = false;
    const desiredCamPos = new THREE.Vector3().copy(DEFAULT_CAM_POS);
    const desiredTarget = new THREE.Vector3().copy(HEART_CENTER);
    const desiredHeartQuat = new THREE.Quaternion();

    const syncEulerStateFromQuat = (q: THREE.Quaternion) => {
      _tmpEuler.setFromQuaternion(q, 'YXZ');
      const wrapDeg = (rad: number) => {
        const deg = Math.round(THREE.MathUtils.radToDeg(rad));
        if (deg > 180) return deg - 360;
        if (deg < -180) return deg + 360;
        return deg;
      };
      setHeartRotDeg({
        coronal: wrapDeg(_tmpEuler.z),
        frontal: wrapDeg(_tmpEuler.x),
        transversal: wrapDeg(_tmpEuler.y),
      });
    };

    const refreshVisuals = () => {
      planesGroup.visible = showPlanesRef.current;

      const selTer = selectedTerritoryRef.current;
      const selLead = selectedLeadRef.current;
      const filter = leadFilterRef.current;

      const hasSelection = selLead !== null || selTer !== null;

      leadVisuals.forEach((vis, leadId) => {
        const isDirectLead = selLead === leadId;
        const isInTerritory = selTer !== null && vis.spec.territoryId === selTer;
        const isHighlighted = isDirectLead || (!selLead && isInTerritory);

        const passesFilter =
          filter === 'all'
            ? true
            : filter === 'standard12'
              ? vis.spec.plane !== 'extended'
              : vis.spec.plane === filter;

        vis.group.visible = passesFilter;
        const dim = hasSelection && !isHighlighted;

        vis.shaftMat.opacity = isHighlighted ? 0.94 : dim ? 0.14 : 0.48;
        vis.headMat.opacity = isHighlighted ? 1 : dim ? 0.22 : 0.92;
        vis.headMat.emissiveIntensity = isHighlighted ? 0.85 : dim ? 0.08 : 0.25;
        vis.collarMat.opacity = isHighlighted ? 0.96 : dim ? 0.14 : 0.62;

        vis.spriteMat.map = isHighlighted ? vis.activeTex : vis.baseTex;
        vis.spriteMat.opacity = isHighlighted ? 1 : dim ? 0.38 : 0.96;
        vis.sprite.scale.set(
          isHighlighted ? 0.48 : 0.4,
          isHighlighted ? 0.39 : 0.325,
          1
        );
        vis.sprite.renderOrder = isHighlighted ? 10 : 4;
      });

      const activeTerForCoronary: TerritoryId | null =
        selTer ??
        (selLead ? LEAD_AXES.find((l) => l.id === selLead)?.territoryId ?? null : null);

      Object.values(coronaryMats).forEach((mat) => {
        const list = (mat.userData.territories as TerritoryId[]) || [];
        const active = activeTerForCoronary !== null && list.includes(activeTerForCoronary);
        mat.emissive.setHex(active ? 0xf43f5e : 0x000000);
        mat.emissiveIntensity = active ? 0.95 : 0;
      });
    };

    const setHeartEulerDeg = (coronal: number, frontal: number, transversal: number) => {
      _tmpEuler.set(
        THREE.MathUtils.degToRad(frontal),
        THREE.MathUtils.degToRad(transversal),
        THREE.MathUtils.degToRad(coronal),
        'YXZ'
      );
      desiredHeartQuat.setFromEuler(_tmpEuler);
      heartRotTransitionActive = true;
      requestRender();
    };

    const focusCamera = (pos: THREE.Vector3, resetHeartRotation = false) => {
      desiredTarget.copy(HEART_CENTER);
      if (resetHeartRotation) {
        desiredHeartQuat.identity();
        heartRotTransitionActive = true;
        desiredCamPos.copy(pos);
      } else {
        desiredCamPos
          .copy(pos)
          .sub(HEART_CENTER)
          .applyQuaternion(desiredHeartQuat)
          .add(HEART_CENTER);
      }
      camTransitionActive = true;
      refreshVisuals();
      requestRender();
    };

    const resetView = () => {
      selectedTerritoryRef.current = null;
      selectedLeadRef.current = null;
      setSelectedTerritoryId(null);
      setSelectedLeadId(null);
      setActivePlanePreset(null);
      desiredHeartQuat.identity();
      heartRotTransitionActive = true;
      setHeartRotDeg({ coronal: 0, frontal: 0, transversal: 0 });
      desiredTarget.copy(HEART_CENTER);
      desiredCamPos.copy(DEFAULT_CAM_POS);
      camTransitionActive = true;
      refreshVisuals();
      requestRender();
    };

    const zoomBy = (factor: number) => {
      const baseTarget = camTransitionActive ? desiredTarget : controls.target;
      const basePos = camTransitionActive ? desiredCamPos : camera.position;
      _vC.copy(basePos).sub(baseTarget);
      const curDist = Math.max(0.01, _vC.length());
      const nextDist = THREE.MathUtils.clamp(curDist * factor, MIN_ZOOM_DIST, MAX_ZOOM_DIST);
      _vC.setLength(nextDist);
      desiredTarget.copy(baseTarget);
      desiredCamPos.copy(baseTarget).add(_vC);
      camTransitionActive = true;
      requestRender();
    };

    refreshVisuals();

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);
    const pointerNdc = new THREE.Vector2();
    const activePointers = new Map<number, { x: number; y: number }>();
    let downX = 0;
    let downY = 0;
    let wasMultiTouch = false;
    let prevTwistAngle: number | null = null;

    const getTwoPointerMetrics = (): { angle: number; dist: number } | null => {
      if (activePointers.size !== 2) return null;
      const pts = Array.from(activePointers.values());
      const dx = pts[1].x - pts[0].x;
      const dy = pts[1].y - pts[0].y;
      return {
        angle: Math.atan2(dy, dx),
        dist: Math.hypot(dx, dy),
      };
    };

    const onPointerDown = (e: PointerEvent) => {
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (activePointers.size === 1) {
        downX = e.clientX;
        downY = e.clientY;
        wasMultiTouch = false;
        prevTwistAngle = null;
      } else {
        wasMultiTouch = true;
        const m = getTwoPointerMetrics();
        prevTwistAngle = m && m.dist >= 16 ? m.angle : null;
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!activePointers.has(e.pointerId)) return;
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (activePointers.size === 2) {
        const m = getTwoPointerMetrics();
        if (!m || m.dist < 16) {
          prevTwistAngle = null;
          return;
        }
        if (prevTwistAngle === null) {
          prevTwistAngle = m.angle;
          return;
        }
        let dTheta = m.angle - prevTwistAngle;
        if (dTheta > Math.PI) dTheta -= Math.PI * 2;
        if (dTheta < -Math.PI) dTheta += Math.PI * 2;

        if (Math.abs(dTheta) >= 0.65) {
          prevTwistAngle = m.angle;
          return;
        }
        if (Math.abs(dTheta) > 0.0004) {
          camera.getWorldDirection(_camFwd);
          _twistQuat.setFromAxisAngle(_camFwd, dTheta);
          desiredHeartQuat.premultiply(_twistQuat).normalize();
          heartRoot.quaternion.copy(desiredHeartQuat);
          heartRotTransitionActive = false;
          prevTwistAngle = m.angle;
          syncEulerStateFromQuat(desiredHeartQuat);
          setActivePlanePreset(null);
          requestRender();
        }
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!activePointers.has(e.pointerId)) return;
      const wasSingle = activePointers.size === 1 && !wasMultiTouch;
      activePointers.delete(e.pointerId);
      if (activePointers.size === 2) {
        const m = getTwoPointerMetrics();
        prevTwistAngle = m && m.dist >= 16 ? m.angle : null;
      } else if (activePointers.size < 2) {
        prevTwistAngle = null;
      }
      if (!wasSingle) return;
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return;
      heartRoot.updateMatrixWorld(true);
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(axisClickables, false);
      if (hits.length > 0) {
        const hitLead = hits[0].object.userData.leadId as LeadAxisId | undefined;
        if (hitLead) {
          const spec = LEAD_AXES.find((l) => l.id === hitLead);
          const togglingOff = selectedLeadRef.current === hitLead;
          const nextLead = togglingOff ? null : hitLead;
          const nextTer = togglingOff ? null : spec?.territoryId ?? null;
          selectedLeadRef.current = nextLead;
          selectedTerritoryRef.current = nextTer;
          setSelectedLeadId(nextLead);
          setSelectedTerritoryId(nextTer);
          setActivePlanePreset(null);
          if (nextLead && spec) {
            focusCamera(_vA.set(...spec.camPos));
          } else {
            focusCamera(DEFAULT_CAM_POS);
          }
        }
      }
    };

    const onPointerCancel = (e: PointerEvent) => {
      if (!activePointers.has(e.pointerId)) return;
      activePointers.delete(e.pointerId);
      if (activePointers.size === 2) {
        const m = getTwoPointerMetrics();
        prevTwistAngle = m && m.dist >= 16 ? m.angle : null;
      } else if (activePointers.size < 2) {
        prevTwistAngle = null;
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerCancel);

    // =========================================================================
    // RENDER & ANIMATION LOOP (Visibility-Aware + Software-WebGL Safe + Smooth)
    // =========================================================================
    let disposed = false;
    let isInViewport = true;
    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let lastTickMs = performance.now();
    let beatPhase = 0;

    const afterDraw = (cb: () => void) => {
      try {
        const gl = renderer.getContext() as WebGL2RenderingContext;
        const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        if (!sync) {
          frameId = window.setTimeout(cb, 80);
          return;
        }
        gl.flush();
        const poll = () => {
          if (disposed) {
            gl.deleteSync(sync);
            return;
          }
          const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      } catch {
        frameId = window.setTimeout(cb, 80);
      }
    };

    const advanceScene = (delta: number) => {
      if (camTransitionActive) {
        camera.position.x = THREE.MathUtils.damp(camera.position.x, desiredCamPos.x, 7.5, delta);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, desiredCamPos.y, 7.5, delta);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, desiredCamPos.z, 7.5, delta);
        controls.target.x = THREE.MathUtils.damp(controls.target.x, desiredTarget.x, 7.5, delta);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, desiredTarget.y, 7.5, delta);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, desiredTarget.z, 7.5, delta);
        if (
          camera.position.distanceTo(desiredCamPos) < 0.015 &&
          controls.target.distanceTo(desiredTarget) < 0.01
        ) {
          camera.position.copy(desiredCamPos);
          controls.target.copy(desiredTarget);
          camTransitionActive = false;
        }
      }

      if (heartRotTransitionActive) {
        const alpha = 1 - Math.exp(-9 * delta);
        heartRoot.quaternion.slerp(desiredHeartQuat, alpha);
        if (heartRoot.quaternion.angleTo(desiredHeartQuat) < 0.002) {
          heartRoot.quaternion.copy(desiredHeartQuat);
          heartRotTransitionActive = false;
        }
      }

      if (isBeatingRef.current) {
        beatPhase = (beatPhase + delta * 1.05) % 1;
        const sys1 = Math.exp(-Math.pow((beatPhase - 0.16) / 0.055, 2));
        const sys2 = 0.45 * Math.exp(-Math.pow((beatPhase - 0.29) / 0.075, 2));
        const squeeze = sys1 + sys2;
        const sXZ = 1 - 0.028 * squeeze;
        const sY = 1 + 0.014 * squeeze;
        myocardiumGroup.scale.set(sXZ, sY, sXZ);
      } else {
        myocardiumGroup.scale.set(1, 1, 1);
      }

      controls.update();
      controls.target.sub(HEART_CENTER).clampLength(0, 1.15).add(HEART_CENTER);
    };

    function requestRender() {
      if (disposed || !isInViewport) return;
      if (isBeatingRef.current) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        if (disposed || !isInViewport) {
          renderBusy = false;
          return;
        }
        renderDirty = false;
        const now = performance.now();
        const dt = Math.min(0.05, Math.max(0.001, (now - lastTickMs) / 1000));
        lastTickMs = now;
        advanceScene(dt);
        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (
            !disposed &&
            isInViewport &&
            (renderDirty ||
              camTransitionActive ||
              heartRotTransitionActive ||
              (controls.enableDamping && _vA.copy(camera.position).sub(_vB).lengthSq() > 1e-6))
          ) {
            _vB.copy(camera.position);
            requestRender();
          }
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    }

    const tick = () => {
      if (disposed || !isInViewport) return;
      const now = performance.now();
      const dt = Math.min(0.06, Math.max(0.001, (now - lastTickMs) / 1000));
      lastTickMs = now;

      advanceScene(dt);
      renderer.render(scene, camera);

      if (isBeatingRef.current) {
        if (isSoftwareGl) afterDraw(tick);
        else frameId = requestAnimationFrame(tick);
      }
    };

    const onControlsStart = () => {
      camTransitionActive = false;
    };
    const onControlsChange = () => {
      if (!isBeatingRef.current) requestRender();
    };
    controls.addEventListener('start', onControlsStart);
    controls.addEventListener('change', onControlsChange);

    // Pause rendering automatically when widget is scrolled out of view in Whiteboard / scroll panes
    const visibilityObserver =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              const visible = entries.some((entry) => entry.isIntersecting);
              isInViewport = visible;
              if (visible) {
                lastTickMs = performance.now();
                if (isBeatingRef.current) {
                  cancelAnimationFrame(frameId);
                  clearTimeout(frameId);
                  frameId = requestAnimationFrame(tick);
                } else {
                  requestRender();
                }
              } else {
                cancelAnimationFrame(frameId);
                clearTimeout(frameId);
              }
            },
            { threshold: 0.02 }
          )
        : null;
    visibilityObserver?.observe(container);

    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            if (disposed) return;
            const w = Math.max(240, container.clientWidth);
            const h = Math.max(220, container.clientHeight);
            camera.aspect = w / h;
            camera.updateProjectionMatrix();
            renderer.setSize(w, h);
            if (!isBeatingRef.current) requestRender();
          })
        : null;
    resizeObserver?.observe(container);

    if (isBeatingRef.current) {
      frameId = requestAnimationFrame(tick);
    } else {
      requestRender();
    }

    sceneControlRef.current = {
      refreshVisuals: () => {
        refreshVisuals();
        if (isBeatingRef.current && isInViewport) {
          cancelAnimationFrame(frameId);
          clearTimeout(frameId);
          lastTickMs = performance.now();
          frameId = requestAnimationFrame(tick);
        } else {
          requestRender();
        }
      },
      focusCamera: (pos, resetHeartRotation = false) => {
        focusCamera(pos, resetHeartRotation);
        if (!isBeatingRef.current) requestRender();
      },
      setHeartEulerDeg: (coronal, frontal, transversal) => {
        setHeartEulerDeg(coronal, frontal, transversal);
        if (!isBeatingRef.current) requestRender();
      },
      resetView: () => {
        resetView();
        if (!isBeatingRef.current) requestRender();
      },
      zoomBy: (factor) => {
        zoomBy(factor);
        if (!isBeatingRef.current) requestRender();
      },
    };

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      visibilityObserver?.disconnect();
      resizeObserver?.disconnect();
      controls.removeEventListener('start', onControlsStart);
      controls.removeEventListener('change', onControlsChange);
      controls.dispose();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerCancel);
      disposables.forEach((d) => {
        try {
          d.dispose();
        } catch {
          // ignore
        }
      });
      renderer.dispose();
    };
  }, [mirrorOnly]);

  useEffect(() => {
    sceneControlRef.current?.refreshVisuals();
  }, [selectedTerritoryId, selectedLeadId, leadFilter, showPlanes, isBeating]);

  const handleSelectTerritory = (id: TerritoryId) => {
    const next = selectedTerritoryId === id && !selectedLeadId ? null : id;
    setSelectedTerritoryId(next);
    setSelectedLeadId(null);
    if (next) {
      const ter = TERRITORIES.find((t) => t.id === next);
      // Ensure the filter shows the territory's leads cleanly
      if (next === 'posterior' || next === 'rv') {
        if (leadFilter === 'standard12' || leadFilter === 'frontal' || leadFilter === 'precordial') {
          setLeadFilter('all');
        }
      } else if (leadFilter === 'extended') {
        setLeadFilter('all');
      }
      if (ter) sceneControlRef.current?.focusCamera(new THREE.Vector3(...ter.camPos));
    } else {
      sceneControlRef.current?.focusCamera(DEFAULT_CAM_POS);
    }
  };

  const handleSelectLead = (id: LeadAxisId) => {
    const spec = LEAD_AXES.find((l) => l.id === id);
    if (!spec) return;
    const togglingOff = selectedLeadId === id;
    const nextLead = togglingOff ? null : id;
    const nextTer = togglingOff ? null : spec.territoryId;
    setSelectedLeadId(nextLead);
    setSelectedTerritoryId(nextTer);
    if (nextLead) {
      // Ensure chosen lead is visible under current filter
      if (
        (leadFilter === 'frontal' && spec.plane !== 'frontal') ||
        (leadFilter === 'precordial' && spec.plane !== 'precordial') ||
        (leadFilter === 'extended' && spec.plane !== 'extended') ||
        (leadFilter === 'standard12' && spec.plane === 'extended')
      ) {
        setLeadFilter('all');
      }
      sceneControlRef.current?.focusCamera(new THREE.Vector3(...spec.camPos));
    } else {
      sceneControlRef.current?.focusCamera(DEFAULT_CAM_POS);
    }
  };

  const handleSelectFilter = (mode: LeadFilterMode, camPos: [number, number, number]) => {
    setLeadFilter(mode);
    // Clear selected lead if it belongs to a hidden group
    if (selectedLeadId) {
      const spec = LEAD_AXES.find((l) => l.id === selectedLeadId);
      const visible =
        mode === 'all' ||
        (mode === 'standard12' && spec?.plane !== 'extended') ||
        spec?.plane === mode;
      if (!visible) {
        setSelectedLeadId(null);
        setSelectedTerritoryId(null);
      }
    }
    sceneControlRef.current?.focusCamera(new THREE.Vector3(...camPos));
  };

  const handleSelectPlanePreset = (presetId: AnatomicalPlaneId) => {
    const preset = ANATOMICAL_PLANE_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setActivePlanePreset(presetId);
    setShowPlanes(true);
    setHeartRotDeg({ coronal: 0, frontal: 0, transversal: 0 });
    sceneControlRef.current?.focusCamera(new THREE.Vector3(...preset.camPos), true);
  };

  const handleChangeAxisDeg = (axis: 'coronal' | 'frontal' | 'transversal', value: number) => {
    const clamped = Math.max(-180, Math.min(180, Math.round(value)));
    const next = { ...heartRotDeg, [axis]: clamped };
    setHeartRotDeg(next);
    setActivePlanePreset(null);
    sceneControlRef.current?.setHeartEulerDeg(next.coronal, next.frontal, next.transversal);
  };

  const handleResetHeartAxes = () => {
    setHeartRotDeg({ coronal: 0, frontal: 0, transversal: 0 });
    setActivePlanePreset(null);
    sceneControlRef.current?.setHeartEulerDeg(0, 0, 0);
  };

  return (
    <div className="border border-[#24344D] bg-[#0F172A] divide-y divide-[#24344D]">
      {/* Top Hint & Active Lead Strip (above viewport, never overlapping heart) */}
      <div className="px-3 py-2 bg-[#0F172A] flex flex-wrap items-center justify-between gap-2">
        <div className="text-[11px] font-medium text-[#CBD9EC]">
          Corazón anatómico 3D · Gira con 1 o 2 dedos (torsión coronal y órbita) · Pellizca para zoom · Toca una derivación
        </div>
        {(activeLead || activeTerritory) && (
          <div
            className="border px-2 py-0.5 text-[11px] font-mono-tabular font-semibold bg-[#131E33] text-[#EDF4FC]"
            style={{
              borderColor: activeLead?.colorHex ?? activeTerritory?.colorHex ?? '#38BDF8',
            }}
          >
            {activeLead
              ? `Derivación ${activeLead.id} · ${activeLead.territoryLabel}`
              : `${activeTerritory?.name} (${activeTerritory?.leadsLabel})`}
          </div>
        )}
      </div>

      {/* Dedicated Unobstructed 3D WebGL Viewport + Left-Edge Scroll Strip */}
      <div className="flex flex-row items-stretch w-full bg-[#141518]">
        {!compact && !mirrorOnly && (
          <LeftEdgeScrollStrip label="Borde lateral para deslizar la pantalla sobre el corazón 3D" />
        )}
        {mirrorOnly ? (
          <div
            className={`flex-1 min-w-0 bg-[#141518] flex items-center justify-center text-xs text-[#889DBB] ${
              compact ? 'h-[320px]' : 'h-[390px] sm:h-[490px]'
            }`}
          >
            Corazón anatómico 3D interactivo
          </div>
        ) : (
          <div
            ref={mountRef}
            data-no-board-pan="true"
            onWheel={(e) => e.stopPropagation()}
            className={`flex-1 min-w-0 bg-[#141518] select-none touch-none cursor-grab active:cursor-grabbing ${
              compact ? 'h-[320px]' : 'h-[390px] sm:h-[490px]'
            }`}
            aria-label="Corazón anatómico 3D interactivo atravesado por derivaciones del ECG"
          />
        )}
      </div>

      {/* Bottom Control Bar (below viewport, never covering heart or inferior leads) */}
      <div className="px-2.5 py-2 bg-[#0B1220] flex flex-col items-center gap-2">
        {/* Anatomical Plane Views (Coronal / Frontal / Transversal / Sagital) */}
        <div
          className="w-full flex flex-wrap items-center justify-center gap-1"
          role="group"
          aria-label="Vistas por plano anatómico"
        >
          {ANATOMICAL_PLANE_PRESETS.map((preset) => {
            const active = activePlanePreset === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleSelectPlanePreset(preset.id)}
                title={preset.shortDesc}
                aria-pressed={active}
                className={`min-h-[30px] px-2.5 py-1 border text-[11px] font-semibold inline-flex items-center gap-1.5 transition-colors ${
                  active
                    ? 'bg-[#1B2942] text-[#EDF4FC]'
                    : 'border-[#24344D] bg-[#131E33] text-[#CBD9EC] hover:border-[#38BDF8]'
                }`}
                style={{
                  borderColor: active ? preset.accent : undefined,
                }}
              >
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: preset.accent }}
                  aria-hidden="true"
                />
                <span>{preset.label}</span>
              </button>
            );
          })}
        </div>

        {/* Explicit Lead-Group Selector Buttons */}
        <div
          className="flex flex-wrap items-center justify-center gap-1"
          role="group"
          aria-label="Filtrar derivaciones en el corazón 3D"
        >
          {FILTER_OPTIONS.map((opt) => {
            const active = leadFilter === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleSelectFilter(opt.id, opt.camPos)}
                aria-pressed={active}
                className={`min-h-[30px] px-2.5 py-1 border text-[11px] font-semibold transition-colors ${
                  active
                    ? 'border-[#38BDF8] bg-[#38BDF8]/15 text-[#38BDF8]'
                    : 'border-[#24344D] bg-[#131E33] text-[#889DBB] hover:border-[#38BDF8] hover:text-[#EDF4FC]'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        {/* Navigation, Planes & Playback Controls */}
        <div className="flex flex-wrap items-center justify-center gap-1.5">
          <button
            type="button"
            onClick={() => sceneControlRef.current?.zoomBy(0.74)}
            title="Acercar zoom"
            aria-label="Acercar zoom"
            className="min-h-[30px] px-2.5 py-1 border border-[#24344D] bg-[#131E33] hover:bg-[#1B2942] hover:border-[#38BDF8] text-[11px] font-medium text-[#CBD9EC] inline-flex items-center gap-1 transition-colors"
          >
            <ZoomIn className="w-3.5 h-3.5 text-[#38BDF8]" aria-hidden="true" />
            Acercar
          </button>

          <button
            type="button"
            onClick={() => sceneControlRef.current?.zoomBy(1.36)}
            title="Alejar zoom"
            aria-label="Alejar zoom"
            className="min-h-[30px] px-2.5 py-1 border border-[#24344D] bg-[#131E33] hover:bg-[#1B2942] hover:border-[#38BDF8] text-[11px] font-medium text-[#CBD9EC] inline-flex items-center gap-1 transition-colors"
          >
            <ZoomOut className="w-3.5 h-3.5 text-[#38BDF8]" aria-hidden="true" />
            Alejar
          </button>

          <button
            type="button"
            onClick={() => setShowPlanes((v) => !v)}
            aria-pressed={showPlanes}
            title="Mostrar anillos de referencia Coronal, Transversal y Sagital"
            className={`min-h-[30px] px-2.5 py-1 border text-[11px] font-semibold inline-flex items-center gap-1 transition-colors ${
              showPlanes
                ? 'border-[#E5B85C] bg-[#E5B85C]/15 text-[#E5B85C]'
                : 'border-[#24344D] bg-[#131E33] text-[#CBD9EC] hover:border-[#38BDF8]'
            }`}
          >
            <Layers className="w-3.5 h-3.5" aria-hidden="true" />
            Planos 3D
          </button>

          <button
            type="button"
            onClick={() => setShowAxisControls((v) => !v)}
            aria-pressed={showAxisControls}
            title="Controles de giro por plano Coronal, Frontal y Transversal"
            className={`min-h-[30px] px-2.5 py-1 border text-[11px] font-semibold inline-flex items-center gap-1 transition-colors ${
              showAxisControls
                ? 'border-[#38BDF8] bg-[#38BDF8]/15 text-[#38BDF8]'
                : 'border-[#24344D] bg-[#131E33] text-[#CBD9EC] hover:border-[#38BDF8]'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
            Giros
          </button>

          <button
            type="button"
            onClick={() => sceneControlRef.current?.resetView()}
            className="min-h-[30px] px-2.5 py-1 border border-[#24344D] bg-[#131E33] hover:bg-[#1B2942] text-[11px] font-medium text-[#CBD9EC] inline-flex items-center gap-1 transition-colors"
          >
            <RotateCcw className="w-3 h-3 text-[#38BDF8]" aria-hidden="true" />
            Reiniciar vista
          </button>

          <button
            type="button"
            onClick={() => setIsBeating((v) => !v)}
            aria-pressed={isBeating}
            className={`min-h-[30px] px-2.5 py-1 border text-[11px] font-semibold inline-flex items-center gap-1 transition-colors ${
              isBeating
                ? 'border-[#20D69A] bg-[#20D69A]/15 text-[#20D69A]'
                : 'border-[#24344D] bg-[#131E33] text-[#CBD9EC]'
            }`}
          >
            {isBeating ? (
              <>
                <Pause className="w-3 h-3" aria-hidden="true" />
                Pausar latido
              </>
            ) : (
              <>
                <Play className="w-3 h-3" aria-hidden="true" />
                Latido
              </>
            )}
          </button>
        </div>

        {/* 3-Axis Anatomical Rotation Sliders (Coronal, Frontal/Sagital, Transversal) */}
        {showAxisControls && (
          <div className="w-full border border-[#24344D] bg-[#0F172A] p-2.5 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#EDF4FC]">
                <Compass className="w-3.5 h-3.5 text-[#38BDF8]" aria-hidden="true" />
                <span>Giros de proporción anatómica (Coronal · Frontal · Transversal)</span>
              </div>
              {(heartRotDeg.coronal !== 0 ||
                heartRotDeg.frontal !== 0 ||
                heartRotDeg.transversal !== 0) && (
                <button
                  type="button"
                  onClick={handleResetHeartAxes}
                  className="min-h-[24px] px-2 border border-[#24344D] bg-[#131E33] hover:border-[#38BDF8] text-[10px] font-mono-tabular text-[#BAE6FD]"
                >
                  Centrar 0°
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {(
                [
                  {
                    key: 'coronal' as const,
                    label: 'Coronal (Eje Z · Roll)',
                    color: '#38BDF8',
                    val: heartRotDeg.coronal,
                  },
                  {
                    key: 'frontal' as const,
                    label: 'Frontal / Sagital (Eje X)',
                    color: '#20D69A',
                    val: heartRotDeg.frontal,
                  },
                  {
                    key: 'transversal' as const,
                    label: 'Transversal (Eje Y · Axial)',
                    color: '#E5B85C',
                    val: heartRotDeg.transversal,
                  },
                ]
              ).map((item) => (
                <div
                  key={item.key}
                  className="border border-[#24344D] bg-[#0B1220] px-2.5 py-1.5 space-y-1"
                >
                  <div className="flex items-center justify-between gap-1 text-[10px] font-mono-tabular">
                    <span className="font-semibold text-[#CBD9EC] flex items-center gap-1.5">
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: item.color }}
                        aria-hidden="true"
                      />
                      {item.label}
                    </span>
                    <span style={{ color: item.color }} className="font-bold">
                      {item.val > 0 ? `+${item.val}°` : `${item.val}°`}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleChangeAxisDeg(item.key, item.val - 45)}
                      aria-label={`Girar ${item.label} -45 grados`}
                      className="min-h-[24px] px-1.5 border border-[#24344D] bg-[#131E33] hover:border-[#38BDF8] text-[10px] font-mono-tabular text-[#CBD9EC]"
                    >
                      −45°
                    </button>
                    <input
                      type="range"
                      min={-180}
                      max={180}
                      step={1}
                      value={item.val}
                      aria-label={item.label}
                      onChange={(e) => handleChangeAxisDeg(item.key, Number(e.target.value))}
                      className="flex-1 min-w-0 accent-[#38BDF8] cursor-pointer"
                    />
                    <button
                      type="button"
                      onClick={() => handleChangeAxisDeg(item.key, item.val + 45)}
                      aria-label={`Girar ${item.label} +45 grados`}
                      className="min-h-[24px] px-1.5 border border-[#24344D] bg-[#131E33] hover:border-[#38BDF8] text-[10px] font-mono-tabular text-[#CBD9EC]"
                    >
                      +45°
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Bottom Clinical Section Explicitly Titled "Territorios" */}
      <div className="px-2.5 sm:px-3.5 py-2.5 bg-[#0F172A] flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <h4 className="text-xs sm:text-sm font-bold text-[#EDF4FC]">
            Territorios
          </h4>
          <p className="text-[11px] text-[#889DBB] leading-snug">
            Toca un territorio o cualquier derivación (I, II, III, aVR, aVL, aVF, V1–V6, V3R–V4R, V7–V9) para enfocar su eje 3D y arteria coronaria.
          </p>
        </div>
        {(selectedTerritoryId || selectedLeadId) && (
          <button
            type="button"
            onClick={() => sceneControlRef.current?.resetView()}
            className="min-h-[30px] px-2.5 py-1 border border-[#24344D] bg-[#131E33] hover:border-[#38BDF8] text-[11px] font-semibold text-[#38BDF8]"
          >
            Ver todas las derivaciones
          </button>
        )}
      </div>

      {/* 6 Myocardial Territories */}
      <div
        className={`p-2 sm:p-3 bg-[#0B1220] grid gap-2 ${
          compact ? 'grid-cols-2' : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
        }`}
      >
        {TERRITORIES.map((ter) => {
          const active = selectedTerritoryId === ter.id;
          return (
            <button
              key={ter.id}
              type="button"
              onClick={() => handleSelectTerritory(ter.id)}
              className={`text-left p-2.5 border transition-colors ${
                active
                  ? 'bg-[#1B2942] border-[#38BDF8]'
                  : 'bg-[#131E33] border-[#24344D] hover:bg-[#1B2942] hover:border-[#38BDF8]'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-2.5 h-2.5 rounded-sm shrink-0"
                    style={{ backgroundColor: ter.colorHex }}
                    aria-hidden="true"
                  />
                  <span className="text-xs font-semibold text-[#EDF4FC] leading-snug">
                    {ter.name}
                  </span>
                </div>
                <span
                  className={`text-[11px] font-mono-tabular font-bold shrink-0 ${ter.leadsColorClass}`}
                >
                  {ter.leadsLabel}
                </span>
              </div>
              <div className="mt-1 text-[11px] text-[#889DBB] leading-snug">
                Arteria: <span className="text-[#CBD9EC] font-medium">{ter.artery}</span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Complete 17-Lead Selector Matrix */}
      <div className="px-2.5 sm:px-3.5 py-2.5 bg-[#0F172A] space-y-2">
        <div className="text-[11px] font-semibold text-[#CBD9EC]">
          Derivaciones (frontales, precordiales, derechas y posteriores)
        </div>
        <div
          className={`grid gap-1.5 ${
            compact ? 'grid-cols-6' : 'grid-cols-4 sm:grid-cols-6 lg:grid-cols-9'
          }`}
        >
          {LEAD_AXES.map((lead) => {
            const isDirect = selectedLeadId === lead.id;
            const isInTer =
              !selectedLeadId && selectedTerritoryId === lead.territoryId && lead.territoryId !== null;
            const active = isDirect || isInTer;
            return (
              <button
                key={lead.id}
                type="button"
                onClick={() => handleSelectLead(lead.id)}
                className={`min-h-[32px] px-2 py-1 border text-[11px] font-mono-tabular font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${
                  active
                    ? 'bg-[#1B2942] text-[#EDF4FC]'
                    : 'bg-[#131E33] border-[#24344D] text-[#CBD9EC] hover:border-[#38BDF8]'
                }`}
                style={{
                  borderColor: active ? lead.colorHex : undefined,
                }}
              >
                <span
                  className="w-2 h-2 rounded-sm shrink-0"
                  style={{ backgroundColor: lead.colorHex }}
                  aria-hidden="true"
                />
                <span>{lead.id}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Lead or Territory Clinical Breakdown */}
      {(activeLead || activeTerritory) && (
        <div className="p-3 sm:px-3.5 bg-[#131E33] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1 text-xs min-w-0">
            {activeLead ? (
              <>
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className="w-2.5 h-2.5 rounded-sm shrink-0"
                    style={{ backgroundColor: activeLead.colorHex }}
                  />
                  <span className="font-bold text-[#EDF4FC]">
                    Derivación {activeLead.id} — {activeLead.territoryLabel}
                  </span>
                  <span className="font-mono-tabular text-[11px] text-[#38BDF8]">
                    {activeLead.angleOrSite}
                  </span>
                </div>
                <p className="text-[11.5px] text-[#CBD9EC] leading-relaxed">
                  <strong className="text-[#EDF4FC]">Arteria asociada: </strong>
                  {activeLead.artery}. {activeLead.clinicalNote}
                </p>
                {activeTerritory && (
                  <p className="text-[11px] text-[#889DBB] leading-relaxed">
                    <strong className="text-[#CBD9EC]">Criterio del territorio ({activeTerritory.leadsLabel}): </strong>
                    {activeTerritory.finding}
                  </p>
                )}
              </>
            ) : (
              activeTerritory && (
                <>
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className="w-2.5 h-2.5 rounded-sm shrink-0"
                      style={{ backgroundColor: activeTerritory.colorHex }}
                    />
                    <span className="font-bold text-[#EDF4FC]">{activeTerritory.name}</span>
                    <span className={`font-mono-tabular text-[11px] font-bold ${activeTerritory.leadsColorClass}`}>
                      {activeTerritory.leadsLabel}
                    </span>
                  </div>
                  <p className="text-[11.5px] text-[#CBD9EC] leading-relaxed">
                    <strong className="text-[#EDF4FC]">Criterio ECG: </strong>
                    {activeTerritory.finding}
                  </p>
                  <p className="text-[11px] text-[#889DBB] leading-relaxed">
                    <strong className="text-[#CBD9EC]">Imagen recíproca / Alerta: </strong>
                    {activeTerritory.mirror}
                  </p>
                </>
              )
            )}
          </div>

          {!compact && (
            <button
              type="button"
              onClick={() => {
                const targetLead = activeLead?.simLead ?? activeTerritory?.simLead ?? 'II';
                const targetRhythm =
                  activeLead?.simRhythm ?? activeTerritory?.simRhythm ?? 'stemi_anterior';
                updateMonitorSettings({ activeLead: targetLead });
                loadRhythmInSimulator(targetRhythm, true);
              }}
              className="shrink-0 min-h-[34px] px-3 py-1.5 bg-[#38BDF8] hover:bg-[#60CFFF] text-[#061221] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
            >
              <Activity className="w-3.5 h-3.5" aria-hidden="true" />
              Ver en Simulador ({activeLead?.simLead ?? activeTerritory?.simLead})
            </button>
          )}
        </div>
      )}
    </div>
  );
};
