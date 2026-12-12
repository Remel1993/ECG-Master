import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Circle,
  Eraser,
  Highlighter,
  MousePointer2,
  PenTool,
  Pin,
  PinOff,
  Radio,
  Ruler,
  Search,
  Trash2,
  Type,
  Undo2,
  Wand2,
  X,
} from 'lucide-react';
import {
  RecentStrokeHint,
  beautifyFreehandStroke,
  pointsToSmoothSvgPath,
} from '../../utils/strokeBeautifier';
import { LeftEdgeScrollStrip } from './LeftEdgeScrollStrip';

export type DiagramTool =
  | 'explore'
  | 'pen'
  | 'highlighter'
  | 'laser'
  | 'loupe'
  | 'arrow'
  | 'circle'
  | 'caliper'
  | 'text'
  | 'eraser';

export interface DiagramPoint {
  x: number;
  y: number;
  t?: number;
}

export interface DiagramAnnotation {
  id: string;
  tool: 'pen' | 'highlighter' | 'arrow' | 'circle' | 'caliper' | 'text';
  color: string;
  width: number;
  points?: DiagramPoint[];
  start?: DiagramPoint;
  end?: DiagramPoint;
  text?: string;
}

export interface DiagramLoupePos {
  sx: number;
  sy: number;
  isTouch: boolean;
}

export const DIAGRAM_INK_COLORS = [
  { id: 'emerald', hex: '#38BDF8', label: 'Verde esmeralda' },
  { id: 'amber', hex: '#F59E0B', label: 'Ámbar' },
  { id: 'red', hex: '#E34F55', label: 'Rojo clínico' },
  { id: 'sky', hex: '#38BDF8', label: 'Azul cian' },
  { id: 'white', hex: '#F8FAFC', label: 'Blanco' },
  { id: 'dark', hex: '#0F172A', label: 'Negro tinta' },
];

export const DIAGRAM_STROKE_WIDTHS = [
  { id: 'thin', value: 2.2, label: 'Fino' },
  { id: 'med', value: 4.0, label: 'Medio' },
  { id: 'thick', value: 7.0, label: 'Grueso' },
  { id: 'xl', value: 11.0, label: 'XL' },
];

export const DIAGRAM_HIGHLIGHTER_WIDTHS = [
  { id: 'sm', value: 12, label: '12' },
  { id: 'md', value: 20, label: '20' },
  { id: 'lg', value: 30, label: '30' },
  { id: 'xl', value: 40, label: '40' },
];

// Session persistence per diagram key so annotations stay synced between normal & fullscreen views
const diagramAnnotationsStore = new Map<string, DiagramAnnotation[]>();

function distToSegment(p: DiagramPoint, a: DiagramPoint, b: DiagramPoint): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(p.x - a.x, p.y - a.y);
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / lenSq));
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}

function hitTestDiagramAnnotation(
  ann: DiagramAnnotation,
  p: DiagramPoint,
  tol: number
): boolean {
  if ((ann.tool === 'pen' || ann.tool === 'highlighter') && ann.points) {
    const extra = ann.tool === 'highlighter' ? ann.width * 2 : ann.width;
    for (let i = 0; i < ann.points.length; i++) {
      if (i === 0) {
        if (Math.hypot(p.x - ann.points[0].x, p.y - ann.points[0].y) <= tol + extra) {
          return true;
        }
      } else if (distToSegment(p, ann.points[i - 1], ann.points[i]) <= tol + extra) {
        return true;
      }
    }
    return false;
  }
  if ((ann.tool === 'arrow' || ann.tool === 'caliper') && ann.start && ann.end) {
    return distToSegment(p, ann.start, ann.end) <= tol + ann.width;
  }
  if (ann.tool === 'circle' && ann.start && ann.end) {
    const cx = (ann.start.x + ann.end.x) / 2;
    const cy = (ann.start.y + ann.end.y) / 2;
    const rx = Math.max(8, Math.abs(ann.end.x - ann.start.x) / 2);
    const ry = Math.max(8, Math.abs(ann.end.y - ann.start.y) / 2);
    const norm = Math.hypot((p.x - cx) / rx, (p.y - cy) / ry);
    return Math.abs(norm - 1) <= 0.25 || norm <= 0.25;
  }
  if (ann.tool === 'text' && ann.start && ann.text) {
    const approxW = Math.max(48, ann.text.length * 10 + 18);
    return (
      p.x >= ann.start.x - 10 &&
      p.x <= ann.start.x + approxW + 10 &&
      p.y >= ann.start.y - 22 &&
      p.y <= ann.start.y + 18
    );
  }
  return false;
}

export interface UseDiagramAnnotatorOptions {
  persistKey?: string;
  defaultColor?: string;
}

export function useDiagramAnnotator(options: UseDiagramAnnotatorOptions = {}) {
  const { persistKey, defaultColor = '#38BDF8' } = options;

  const [toolsOpen, setToolsOpen] = useState<boolean>(false);
  const [tool, setTool] = useState<DiagramTool>('explore');
  const [inkColor, setInkColor] = useState<string>(defaultColor);
  const [strokeWidth, setStrokeWidth] = useState<number>(3.5);
  const [highlighterWidth, setHighlighterWidth] = useState<number>(20);
  const [annotations, setAnnotations] = useState<DiagramAnnotation[]>(() =>
    persistKey ? [...(diagramAnnotationsStore.get(persistKey) ?? [])] : []
  );
  const [draftAnn, setDraftAnn] = useState<DiagramAnnotation | null>(null);
  const [loupeZoom, setLoupeZoom] = useState<number>(2.5);
  const [loupePinned, setLoupePinned] = useState<boolean>(false);
  const [loupePos, setLoupePos] = useState<DiagramLoupePos | null>(null);
  const [pendingTextPt, setPendingTextPt] = useState<DiagramPoint | null>(null);
  const [pendingTextValue, setPendingTextValue] = useState<string>('');
  const [laserVersion, setLaserVersion] = useState<number>(0);
  const [strokeAssist, setStrokeAssist] = useState<boolean>(true);
  const [strokeAssistHint, setStrokeAssistHint] = useState<string | null>(null);
  const recentStrokeHintsRef = useRef<RecentStrokeHint[]>([]);
  const strokeHintTimerRef = useRef<number | null>(null);

  const laserTrailRef = useRef<Array<{ x: number; y: number; t: number }>>([]);
  const laserRafRef = useRef<number>(0);

  // Sync when persistKey switches (e.g. changing atlas)
  useEffect(() => {
    if (persistKey) {
      setAnnotations([...(diagramAnnotationsStore.get(persistKey) ?? [])]);
    } else {
      setAnnotations([]);
    }
    setDraftAnn(null);
    setPendingTextPt(null);
    setLoupePinned(false);
    setLoupePos(null);
  }, [persistKey]);

  // Write-through to session store
  useEffect(() => {
    if (persistKey) {
      diagramAnnotationsStore.set(persistKey, annotations);
    }
  }, [persistKey, annotations]);

  // Cleanup animation loop on unmount
  useEffect(() => {
    return () => {
      if (laserRafRef.current) {
        cancelAnimationFrame(laserRafRef.current);
      }
    };
  }, []);

  const scheduleLaserTick = useCallback(() => {
    if (laserRafRef.current) return;
    const tick = () => {
      const now = performance.now();
      laserTrailRef.current = laserTrailRef.current.filter((pt) => now - pt.t <= 1000);
      setLaserVersion((v) => (v + 1) % 10000);
      if (laserTrailRef.current.length > 0) {
        laserRafRef.current = requestAnimationFrame(tick);
      } else {
        laserRafRef.current = 0;
      }
    };
    laserRafRef.current = requestAnimationFrame(tick);
  }, []);

  const selectTool = useCallback(
    (next: DiagramTool) => {
      if (next !== 'explore' && tool === next) {
        if (next === 'loupe') {
          setLoupePinned(false);
          setLoupePos(null);
        }
        setTool('explore');
        return;
      }
      setTool(next);
      setToolsOpen(true);
      if (next !== 'loupe' && !loupePinned) {
        setLoupePos(null);
      }
      if (next !== 'text') {
        setPendingTextPt(null);
      }
    },
    [tool, loupePinned]
  );

  const toggleToolbar = useCallback(() => {
    setToolsOpen((prev) => {
      const next = !prev;
      if (!next) {
        setTool('explore');
        setLoupePinned(false);
        setLoupePos(null);
        setPendingTextPt(null);
      }
      return next;
    });
  }, []);

  const undo = useCallback(() => {
    setAnnotations((prev) => prev.slice(0, -1));
  }, []);

  const clear = useCallback(() => {
    setAnnotations([]);
    setDraftAnn(null);
    setPendingTextPt(null);
  }, []);

  const commitText = useCallback(() => {
    const trimmed = pendingTextValue.trim();
    if (pendingTextPt && trimmed) {
      const next: DiagramAnnotation = {
        id: `txt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        tool: 'text',
        color: inkColor,
        width: strokeWidth,
        start: pendingTextPt,
        text: trimmed,
      };
      setAnnotations((prev) => [...prev, next]);
    }
    setPendingTextPt(null);
    setPendingTextValue('');
  }, [pendingTextPt, pendingTextValue, inkColor, strokeWidth]);

  const notifyStrokeHint = useCallback((label: string) => {
    if (strokeHintTimerRef.current !== null) {
      window.clearTimeout(strokeHintTimerRef.current);
    }
    setStrokeAssistHint(label);
    strokeHintTimerRef.current = window.setTimeout(() => {
      setStrokeAssistHint(null);
      strokeHintTimerRef.current = null;
    }, 1900);
  }, []);

  return {
    toolsOpen,
    setToolsOpen,
    toggleToolbar,
    tool,
    selectTool,
    inkColor,
    setInkColor,
    strokeWidth,
    setStrokeWidth,
    highlighterWidth,
    setHighlighterWidth,
    annotations,
    setAnnotations,
    draftAnn,
    setDraftAnn,
    loupeZoom,
    setLoupeZoom,
    loupePinned,
    setLoupePinned,
    loupePos,
    setLoupePos,
    pendingTextPt,
    setPendingTextPt,
    pendingTextValue,
    setPendingTextValue,
    commitText,
    undo,
    clear,
    laserTrailRef,
    laserVersion,
    scheduleLaserTick,
    strokeAssist,
    setStrokeAssist,
    strokeAssistHint,
    notifyStrokeHint,
    recentStrokeHintsRef,
  };
}

export type DiagramAnnotatorController = ReturnType<typeof useDiagramAnnotator>;

interface DiagramAnnotatorToolbarProps {
  controller: DiagramAnnotatorController;
  compact?: boolean;
}

const TOOL_BUTTONS: Array<{
  id: DiagramTool;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'explore', label: 'Explorar', icon: MousePointer2 },
  { id: 'pen', label: 'Lápiz', icon: PenTool },
  { id: 'highlighter', label: 'Resaltar', icon: Highlighter },
  { id: 'laser', label: 'Láser', icon: Radio },
  { id: 'loupe', label: 'Lupa', icon: Search },
  { id: 'arrow', label: 'Flecha', icon: ArrowUpRight },
  { id: 'circle', label: 'Círculo', icon: Circle },
  { id: 'caliper', label: 'Regla', icon: Ruler },
  { id: 'text', label: 'Texto', icon: Type },
  { id: 'eraser', label: 'Borrar', icon: Eraser },
];

export const DiagramAnnotatorToolbar: React.FC<DiagramAnnotatorToolbarProps> = ({
  controller,
  compact = false,
}) => {
  const {
    toolsOpen,
    tool,
    selectTool,
    inkColor,
    setInkColor,
    strokeWidth,
    setStrokeWidth,
    highlighterWidth,
    setHighlighterWidth,
    annotations,
    undo,
    clear,
    loupeZoom,
    setLoupeZoom,
    loupePinned,
    setLoupePinned,
    loupePos,
    setLoupePos,
    strokeAssist,
    setStrokeAssist,
    strokeAssistHint,
  } = controller;

  const isInkTool =
    tool === 'pen' ||
    tool === 'highlighter' ||
    tool === 'arrow' ||
    tool === 'circle' ||
    tool === 'caliper' ||
    tool === 'text';

  if (!toolsOpen) return null;

  return (
    <div
      data-no-board-pan="true"
      className="border border-[#24344D] bg-[#0B1220] px-2 py-1.5 space-y-1.5"
    >
      {/* Main Interactive Tool Strip */}
      <div className="flex flex-wrap items-center justify-between gap-1.5">
        <div className="flex flex-wrap items-center gap-1">
          {TOOL_BUTTONS.map((btn) => {
            const Icon = btn.icon;
            const active = tool === btn.id;
            const isAiPen = btn.id === 'pen' && strokeAssist;
            return (
              <button
                key={btn.id}
                type="button"
                onClick={() => selectTool(btn.id)}
                title={isAiPen ? `${btn.label} (Modo IA activo)` : btn.label}
                aria-pressed={active}
                className={`min-h-[30px] px-2 py-1 border text-[11px] font-medium inline-flex items-center gap-1 transition-colors ${
                  active
                    ? btn.id === 'laser'
                      ? 'bg-[#E34F55]/20 border-[#E34F55] text-[#FCA5A5]'
                      : isAiPen
                        ? 'bg-[#EF4444]/20 border-[#EF4444] text-[#FCA5A5] font-semibold'
                        : 'bg-[#38BDF8] border-[#38BDF8] text-[#061221] font-semibold'
                    : isAiPen
                      ? 'bg-[#0F172A] border-[#24344D] text-[#CBD9EC] hover:border-[#EF4444] hover:text-[#FCA5A5]'
                      : 'bg-[#0F172A] border-[#24344D] text-[#CBD9EC] hover:border-[#38BDF8] hover:text-[#EDF4FC]'
                }`}
              >
                <Icon
                  className={`w-3.5 h-3.5 shrink-0 ${isAiPen ? 'text-[#EF4444]' : ''}`}
                  aria-hidden="true"
                />
                <span className={compact ? 'hidden sm:inline' : ''}>{btn.label}</span>
              </button>
            );
          })}
        </div>

        {/* History & Auto-trazo Actions */}
        <div className="flex flex-wrap items-center gap-1 max-w-full">
          <button
            type="button"
            onClick={() => setStrokeAssist((v) => !v)}
            aria-pressed={strokeAssist}
            title="Auto-trazo rápido con lápiz: perfila trazos rectos, redondea círculos y detecta letras (si es lento o tardas en soltar el dedo, queda libre)"
            className={`min-h-[30px] px-2 py-1 border text-[11px] font-medium inline-flex items-center gap-1 transition-colors ${
              strokeAssist
                ? 'bg-[#38BDF8]/15 border-[#38BDF8] text-[#38BDF8]'
                : 'bg-[#0F172A] border-[#24344D] text-[#889DBB] hover:text-[#EDF4FC]'
            }`}
          >
            <Wand2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Auto-trazo</span>
          </button>
          <button
            type="button"
            disabled={annotations.length === 0}
            onClick={undo}
            title="Deshacer último trazo"
            aria-label="Deshacer último trazo"
            className="min-h-[30px] px-2 py-1 border border-[#24344D] bg-[#0F172A] text-[11px] text-[#CBD9EC] hover:border-[#38BDF8] disabled:opacity-35 inline-flex items-center gap-1"
          >
            <Undo2 className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            disabled={annotations.length === 0}
            onClick={clear}
            title="Borrar todas las anotaciones de esta lámina"
            aria-label="Limpiar anotaciones"
            className="min-h-[30px] px-2 py-1 border border-[#24344D] bg-[#0F172A] text-[11px] text-[#889DBB] hover:border-[#E34F55] hover:text-[#E34F55] disabled:opacity-35 inline-flex items-center gap-1"
          >
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Limpiar</span>
          </button>
        </div>
      </div>
      {strokeAssistHint && (
        <div className="flex items-center gap-1.5 text-[10px] font-mono-tabular text-[#38BDF8]">
          <Wand2 className="w-3 h-3 shrink-0" aria-hidden="true" />
          <span>{strokeAssistHint}</span>
        </div>
      )}

      {/* Contextual Ink / Loupe Options Row (outside the diagram!) */}
      {(isInkTool || tool === 'loupe' || loupePinned) && (
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-[#24344D]">
          {isInkTool ? (
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1">
                {DIAGRAM_INK_COLORS.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    aria-label={c.label}
                    title={c.label}
                    onClick={() => setInkColor(c.hex)}
                    className={`w-5 h-5 border transition-transform ${
                      inkColor === c.hex
                        ? 'border-white scale-110 ring-1 ring-[#38BDF8]'
                        : 'border-[#334A6D]'
                    }`}
                    style={{ backgroundColor: c.hex }}
                  />
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-1.5 border border-[#24344D] bg-[#0F172A] px-2 py-1">
                <span className="text-[10px] text-[#889DBB] font-medium">
                  {tool === 'highlighter' ? 'Marcador:' : 'Grosor:'}
                </span>
                <span
                  aria-hidden="true"
                  className="inline-flex items-center justify-center w-5 h-5 bg-[#080E1A] border border-[#24344D] shrink-0"
                >
                  <span
                    className="rounded-full"
                    style={{
                      backgroundColor: inkColor,
                      opacity: tool === 'highlighter' ? 0.5 : 1,
                      width: `${
                        tool === 'highlighter'
                          ? Math.max(6, Math.min(18, highlighterWidth * 0.42))
                          : Math.max(3, Math.min(16, strokeWidth * 1.1))
                      }px`,
                      height: `${
                        tool === 'highlighter'
                          ? Math.max(6, Math.min(18, highlighterWidth * 0.42))
                          : Math.max(3, Math.min(16, strokeWidth * 1.1))
                      }px`,
                    }}
                  />
                </span>
                {tool === 'highlighter' ? (
                  <>
                    <input
                      type="range"
                      min={8}
                      max={44}
                      step={1}
                      value={highlighterWidth}
                      aria-label="Grosor del marcador"
                      onChange={(e) => setHighlighterWidth(Number(e.target.value))}
                      className="w-20 sm:w-24 accent-[#38BDF8] cursor-pointer"
                    />
                    <span className="text-[10px] font-mono-tabular text-[#BAE6FD] w-9 text-right">
                      {highlighterWidth} px
                    </span>
                    <div className="flex items-center border border-[#24344D] bg-[#0B1220] divide-x divide-[#24344D]">
                      {DIAGRAM_HIGHLIGHTER_WIDTHS.map((hw) => (
                        <button
                          key={hw.id}
                          type="button"
                          onClick={() => setHighlighterWidth(hw.value)}
                          className={`min-h-[24px] px-1.5 text-[10px] font-mono-tabular ${
                            Math.abs(highlighterWidth - hw.value) < 0.5
                              ? 'bg-[#1B2942] text-[#38BDF8] font-semibold'
                              : 'text-[#889DBB] hover:text-[#EDF4FC]'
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
                      min={1}
                      max={16}
                      step={0.5}
                      value={strokeWidth}
                      aria-label="Grosor del lápiz"
                      onChange={(e) => setStrokeWidth(Number(e.target.value))}
                      className="w-20 sm:w-24 accent-[#38BDF8] cursor-pointer"
                    />
                    <span className="text-[10px] font-mono-tabular text-[#BAE6FD] w-10 text-right">
                      {strokeWidth.toFixed(1)} px
                    </span>
                    <div className="flex items-center border border-[#24344D] bg-[#0B1220] divide-x divide-[#24344D]">
                      {DIAGRAM_STROKE_WIDTHS.map((sw) => (
                        <button
                          key={sw.id}
                          type="button"
                          onClick={() => setStrokeWidth(sw.value)}
                          className={`min-h-[24px] px-1.5 text-[10px] font-mono-tabular ${
                            Math.abs(strokeWidth - sw.value) < 0.25
                              ? 'bg-[#1B2942] text-[#38BDF8] font-semibold'
                              : 'text-[#889DBB] hover:text-[#EDF4FC]'
                          }`}
                        >
                          {sw.label}
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </div>
            </div>
          ) : (
            <div className="text-[11px] text-[#BAE6FD] font-mono-tabular">
              Desliza sobre la lámina para inspeccionar con lupa óptica
            </div>
          )}

          {(tool === 'loupe' || loupePinned) && (
            <div className="flex items-center gap-1">
              <span className="text-[10px] font-mono-tabular text-[#889DBB] mr-0.5">Lupa:</span>
              {[2, 2.5, 3, 4].map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setLoupeZoom(lvl)}
                  className={`min-h-[26px] px-1.5 border text-[10px] font-mono-tabular transition-colors ${
                    loupeZoom === lvl
                      ? 'bg-[#38BDF8] border-[#38BDF8] text-[#061221] font-bold'
                      : 'bg-[#0F172A] border-[#24344D] text-[#CBD9EC] hover:border-[#38BDF8]'
                  }`}
                >
                  {lvl}×
                </button>
              ))}
              <button
                type="button"
                disabled={!loupePos && !loupePinned}
                onClick={() => setLoupePinned((v) => !v)}
                className={`min-h-[26px] px-2 border text-[10px] inline-flex items-center gap-1 disabled:opacity-40 ${
                  loupePinned
                    ? 'bg-[#F59E0B]/20 border-[#F59E0B] text-[#F59E0B]'
                    : 'bg-[#0F172A] border-[#24344D] text-[#CBD9EC] hover:text-[#EDF4FC]'
                }`}
              >
                {loupePinned ? (
                  <>
                    <PinOff className="w-3 h-3" aria-hidden="true" />
                    <span>Soltar</span>
                  </>
                ) : (
                  <>
                    <Pin className="w-3 h-3" aria-hidden="true" />
                    <span>Fijar</span>
                  </>
                )}
              </button>
              {loupePinned && (
                <button
                  type="button"
                  onClick={() => {
                    setLoupePinned(false);
                    if (tool !== 'loupe') setLoupePos(null);
                  }}
                  aria-label="Cerrar lupa fijada"
                  className="min-h-[26px] px-1.5 border border-[#24344D] bg-[#0F172A] text-[#889DBB] hover:text-[#E34F55]"
                >
                  <X className="w-3 h-3" aria-hidden="true" />
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

interface DiagramAnnotatorStageProps {
  controller: DiagramAnnotatorController;
  /** Logical width & height of the diagram coordinate space (matches underlying SVG viewBox) */
  coordW: number;
  coordH: number;
  /** Optional physical millimeter width across the full stage width (enables ms/mm ECG caliper readout) */
  mmWidth?: number;
  className?: string;
  children: React.ReactNode;
}

export const DiagramAnnotatorStage: React.FC<DiagramAnnotatorStageProps> = ({
  controller,
  coordW,
  coordH,
  mmWidth,
  className = '',
  children,
}) => {
  const {
    tool,
    inkColor,
    strokeWidth,
    highlighterWidth,
    annotations,
    setAnnotations,
    draftAnn,
    setDraftAnn,
    loupeZoom,
    loupePinned,
    loupePos,
    setLoupePos,
    pendingTextPt,
    setPendingTextPt,
    pendingTextValue,
    setPendingTextValue,
    commitText,
    laserTrailRef,
    scheduleLaserTick,
    strokeAssist,
    notifyStrokeHint,
    recentStrokeHintsRef,
  } = controller;

  const containerRef = useRef<HTMLDivElement>(null);
  const [stageSize, setStageSize] = useState<{ w: number; h: number }>({ w: 600, h: 450 });
  const isDrawingRef = useRef(false);
  const strokeStartMsRef = useRef<number | null>(null);
  const draftRef = useRef<DiagramAnnotation | null>(null);
  draftRef.current = draftAnn;

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const sync = () => {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) {
        setStageSize({ w: r.width, h: r.height });
      }
    };
    sync();
    const ro = new ResizeObserver(sync);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const viewW = coordW * 2;
  const viewH = coordH * 2;

  const clientToDiagram = useCallback(
    (clientX: number, clientY: number): DiagramPoint => {
      const el = containerRef.current;
      if (!el) return { x: 0, y: 0 };
      const rect = el.getBoundingClientRect();
      const nx = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)));
      const ny = Math.max(0, Math.min(1, (clientY - rect.top) / Math.max(1, rect.height)));
      return { x: nx * viewW, y: ny * viewH };
    },
    [viewW, viewH]
  );

  const clientToLocalPx = useCallback((clientX: number, clientY: number) => {
    const el = containerRef.current;
    if (!el) return { sx: 0, sy: 0 };
    const rect = el.getBoundingClientRect();
    return {
      sx: Math.max(0, Math.min(rect.width, clientX - rect.left)),
      sy: Math.max(0, Math.min(rect.height, clientY - rect.top)),
    };
  }, []);

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (tool === 'explore') return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.stopPropagation();

    if (tool === 'loupe') {
      const pos = clientToLocalPx(e.clientX, e.clientY);
      setLoupePos({ sx: pos.sx, sy: pos.sy, isTouch: e.pointerType === 'touch' });
      isDrawingRef.current = true;
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore synthetic pointer capture errors
      }
      return;
    }

    const pt = clientToDiagram(e.clientX, e.clientY);

    if (tool === 'text') {
      setPendingTextPt(pt);
      setPendingTextValue('');
      return;
    }

    if (tool === 'eraser') {
      isDrawingRef.current = true;
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore
      }
      setAnnotations((prev) =>
        prev.filter((a) => !hitTestDiagramAnnotation(a, pt, 16))
      );
      return;
    }

    if (tool === 'laser') {
      isDrawingRef.current = true;
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore
      }
      laserTrailRef.current.push({ x: pt.x, y: pt.y, t: performance.now() });
      scheduleLaserTick();
      return;
    }

    isDrawingRef.current = true;
    const strokeStart = performance.now();
    strokeStartMsRef.current = strokeStart;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore
    }

    const id = `dann_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    if (tool === 'pen' || tool === 'highlighter') {
      const nextDraft: DiagramAnnotation = {
        id,
        tool,
        color: inkColor,
        width: tool === 'highlighter' ? highlighterWidth / 4.2 : strokeWidth,
        points: [{ ...pt, t: strokeStart }],
      };
      draftRef.current = nextDraft;
      setDraftAnn(nextDraft);
    } else {
      const nextDraft: DiagramAnnotation = {
        id,
        tool,
        color: inkColor,
        width: strokeWidth,
        start: pt,
        end: pt,
      };
      draftRef.current = nextDraft;
      setDraftAnn(nextDraft);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (tool === 'explore') return;

    if (tool === 'loupe' && !loupePinned) {
      if (e.pointerType !== 'touch' || isDrawingRef.current) {
        const pos = clientToLocalPx(e.clientX, e.clientY);
        setLoupePos({ sx: pos.sx, sy: pos.sy, isTouch: e.pointerType === 'touch' });
      }
      return;
    }

    if (!isDrawingRef.current) return;
    const pt = clientToDiagram(e.clientX, e.clientY);

    if (tool === 'laser') {
      laserTrailRef.current.push({ x: pt.x, y: pt.y, t: performance.now() });
      scheduleLaserTick();
      return;
    }

    if (tool === 'eraser') {
      setAnnotations((prev) =>
        prev.filter((a) => !hitTestDiagramAnnotation(a, pt, 16))
      );
      return;
    }

    const curr = draftRef.current;
    if (!curr) return;

    if (curr.tool === 'pen' || curr.tool === 'highlighter') {
      const pts = curr.points ?? [];
      const last = pts[pts.length - 1];
      if (!last || Math.hypot(pt.x - last.x, pt.y - last.y) >= 2.2) {
        const nextDraft: DiagramAnnotation = {
          ...curr,
          points: [...pts, { ...pt, t: performance.now() }],
        };
        draftRef.current = nextDraft;
        setDraftAnn(nextDraft);
      }
    } else {
      const nextDraft: DiagramAnnotation = { ...curr, end: pt };
      draftRef.current = nextDraft;
      setDraftAnn(nextDraft);
    }
  };

  const finishStroke = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore
      }
    }
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;
    const releaseMs = performance.now();
    const strokeStartMs = strokeStartMsRef.current ?? undefined;
    strokeStartMsRef.current = null;

    const curr = draftRef.current;
    if (!curr) return;

    let valid = true;
    if (curr.tool === 'pen' || curr.tool === 'highlighter') {
      valid = (curr.points?.length ?? 0) >= 2;
    } else if (curr.start && curr.end) {
      valid = Math.hypot(curr.end.x - curr.start.x, curr.end.y - curr.start.y) >= 6;
    }

    if (valid) {
      let finalAnn: DiagramAnnotation = curr.points
        ? { ...curr, points: curr.points.map(({ x, y }) => ({ x, y })) }
        : curr;
      if (
        strokeAssist &&
        curr.tool === 'pen' &&
        curr.points &&
        curr.points.length >= 3
      ) {
        const nowMs = Date.now();
        const stageScale = stageSize.w / Math.max(1, viewW);
        const beautified = beautifyFreehandStroke(curr.points, {
          tool: 'pen',
          viewScale: stageScale,
          recentStrokes: recentStrokeHintsRef.current,
          nowMs,
          strokeStartMs,
          releaseMs,
        });
        if (!beautified.isShading && beautified.label) {
          finalAnn = { ...curr, points: beautified.points.map(({ x, y }) => ({ x, y })) };
          notifyStrokeHint(beautified.label);
        }
        recentStrokeHintsRef.current = [
          ...recentStrokeHintsRef.current.slice(-13),
          {
            bbox: beautified.bbox,
            timestamp: nowMs,
            kind: beautified.kind,
            tool: 'pen',
            start: { x: curr.points[0].x, y: curr.points[0].y },
            end: {
              x: curr.points[curr.points.length - 1].x,
              y: curr.points[curr.points.length - 1].y,
            },
            isShading: beautified.isShading,
          },
        ];
      }
      setAnnotations((prev) => [...prev, finalAnn]);
    }
    draftRef.current = null;
    setDraftAnn(null);
  };

  const renderAnnotationSvgElement = (ann: DiagramAnnotation, viewScale = 1) => {
    const invS = 1 / Math.max(0.5, viewScale);
    const uiS = viewScale > 1 ? invS * Math.max(0.84, 1 - Math.log2(viewScale) * 0.08) : 1;

    if ((ann.tool === 'pen' || ann.tool === 'highlighter') && ann.points && ann.points.length > 0) {
      const d = pointsToSmoothSvgPath(ann.points);
      return (
        <path
          key={ann.id}
          d={d}
          fill="none"
          stroke={ann.color}
          strokeWidth={ann.tool === 'highlighter' ? ann.width * 4.2 : ann.width}
          strokeOpacity={ann.tool === 'highlighter' ? 0.34 : 0.96}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      );
    }

    if (ann.tool === 'arrow' && ann.start && ann.end) {
      const dx = ann.end.x - ann.start.x;
      const dy = ann.end.y - ann.start.y;
      const angle = Math.atan2(dy, dx);
      const headLen = Math.max(12, ann.width * 3.8);
      const p1x = ann.end.x - headLen * Math.cos(angle - Math.PI / 6);
      const p1y = ann.end.y - headLen * Math.sin(angle - Math.PI / 6);
      const p2x = ann.end.x - headLen * Math.cos(angle + Math.PI / 6);
      const p2y = ann.end.y - headLen * Math.sin(angle + Math.PI / 6);
      return (
        <g key={ann.id}>
          <line
            x1={ann.start.x}
            y1={ann.start.y}
            x2={ann.end.x}
            y2={ann.end.y}
            stroke={ann.color}
            strokeWidth={ann.width}
            strokeLinecap="round"
          />
          <polygon
            points={`${ann.end.x},${ann.end.y} ${p1x},${p1y} ${p2x},${p2y}`}
            fill={ann.color}
          />
        </g>
      );
    }

    if (ann.tool === 'circle' && ann.start && ann.end) {
      const cx = (ann.start.x + ann.end.x) / 2;
      const cy = (ann.start.y + ann.end.y) / 2;
      const rx = Math.max(6, Math.abs(ann.end.x - ann.start.x) / 2);
      const ry = Math.max(6, Math.abs(ann.end.y - ann.start.y) / 2);
      return (
        <ellipse
          key={ann.id}
          cx={cx}
          cy={cy}
          rx={rx}
          ry={ry}
          fill="none"
          stroke={ann.color}
          strokeWidth={ann.width}
        />
      );
    }

    if (ann.tool === 'caliper' && ann.start && ann.end) {
      const x1 = ann.start.x;
      const y1 = ann.start.y;
      const x2 = ann.end.x;
      const y2 = ann.end.y;
      const midX = (x1 + x2) / 2;
      const midY = (y1 + y2) / 2;
      const dx = Math.abs(x2 - x1);
      const dist = Math.hypot(x2 - x1, y2 - y1);

      let label = `${Math.round((dist / viewW) * 100)}%`;
      const tickLines: Array<{ x1: number; y1: number; x2: number; y2: number; major: boolean }> = [];
      if (mmWidth && mmWidth > 0) {
        const dxMm = (dx / viewW) * mmWidth;
        const ms = Math.round(dxMm * 40);
        const bpm = ms >= 160 && ms <= 2500 ? ` · ${Math.round(60000 / ms)} lpm` : '';
        label = `${ms} ms (${dxMm.toFixed(1)} mm)${bpm}`;

        if (dist >= 12) {
          const pxPerMmStage = (viewW / mmWidth) * viewScale;
          const totalMm = (dist / viewW) * mmWidth;
          const minorMm = pxPerMmStage >= 7 ? 0.5 : pxPerMmStage >= 3.2 ? 1 : 5;
          const ux = (x2 - x1) / dist;
          const uy = (y2 - y1) / dist;
          const nx = -uy;
          const ny = ux;
          for (let mm = minorMm; mm < totalMm - 0.15; mm += minorMm) {
            const t = mm / totalMm;
            const px = x1 + (x2 - x1) * t;
            const py = y1 + (y2 - y1) * t;
            const major = Math.abs(mm / 5 - Math.round(mm / 5)) < 1e-4;
            const whole = Math.abs(mm - Math.round(mm)) < 1e-4;
            const halfLen = (major ? 6.5 : whole ? 3.8 : 2.2) * uiS;
            tickLines.push({
              x1: px - nx * halfLen,
              y1: py - ny * halfLen,
              x2: px + nx * halfLen,
              y2: py + ny * halfLen,
              major,
            });
          }
        }
      }

      const fontSize = 10.5 * uiS;
      const boxH = 17 * uiS;
      const boxW = Math.max(48 * uiS, label.length * (6.7 * uiS) + 14 * uiS);
      const hairH = 14 * uiS;
      const dotR = 4.2 * uiS;
      const badgeGap = 9 * uiS;
      return (
        <g key={ann.id}>
          <line x1={x1} y1={y1 - hairH} x2={x1} y2={y1 + hairH} stroke={ann.color} strokeWidth={1.5 * uiS} strokeDasharray={`${3 * uiS} ${3 * uiS}`} />
          <line x1={x2} y1={y2 - hairH} x2={x2} y2={y2 + hairH} stroke={ann.color} strokeWidth={1.5 * uiS} strokeDasharray={`${3 * uiS} ${3 * uiS}`} />
          <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={ann.color} strokeWidth={2.1 * uiS} />
          {tickLines.map((tk, idx) => (
            <line
              key={idx}
              x1={tk.x1}
              y1={tk.y1}
              x2={tk.x2}
              y2={tk.y2}
              stroke={ann.color}
              strokeWidth={(tk.major ? 1.25 : 0.85) * uiS}
              strokeOpacity={tk.major ? 0.92 : 0.72}
            />
          ))}
          <circle cx={x1} cy={y1} r={dotR} fill={ann.color} stroke="#061221" strokeWidth={1.1 * uiS} />
          <circle cx={x2} cy={y2} r={dotR} fill={ann.color} stroke="#061221" strokeWidth={1.1 * uiS} />
          <rect
            x={midX - boxW / 2}
            y={midY - boxH - badgeGap}
            width={boxW}
            height={boxH}
            rx={2 * uiS}
            fill="rgba(8, 17, 15, 0.92)"
            stroke={ann.color}
            strokeWidth={1.1 * uiS}
          />
          <text
            x={midX}
            y={midY - boxH / 2 - badgeGap}
            fill="#F8FAFC"
            fontSize={fontSize}
            fontWeight="700"
            fontFamily="'IBM Plex Mono', monospace"
            textAnchor="middle"
            dominantBaseline="central"
          >
            {label}
          </text>
        </g>
      );
    }

    if (ann.tool === 'text' && ann.start && ann.text) {
      const fontSize = 14 * uiS;
      const boxH = 24 * uiS;
      const boxW = Math.max(40 * uiS, ann.text.length * (9 * uiS) + 16 * uiS);
      return (
        <g key={ann.id}>
          <rect
            x={ann.start.x}
            y={ann.start.y - 15 * uiS}
            width={boxW}
            height={boxH}
            rx={3 * uiS}
            fill="rgba(8, 17, 15, 0.90)"
            stroke={ann.color}
            strokeWidth={1.5 * uiS}
          />
          <text
            x={ann.start.x + 8 * uiS}
            y={ann.start.y - 3 * uiS}
            fill={ann.color}
            fontSize={fontSize}
            fontWeight="700"
            fontFamily="'IBM Plex Sans', sans-serif"
            dominantBaseline="central"
          >
            {ann.text}
          </text>
        </g>
      );
    }

    return null;
  };

  const renderLaserLayer = () => {
    const now = performance.now();
    const trail = laserTrailRef.current.filter((pt) => now - pt.t <= 1000);
    if (trail.length === 0) return null;
    const head = trail[trail.length - 1];
    const headAlpha = Math.max(0, 1 - (now - head.t) / 1000);
    return (
      <g pointerEvents="none">
        {trail.slice(1).map((curr, idx) => {
          const prev = trail[idx];
          const alpha = Math.max(0, 1 - (now - curr.t) / 1000);
          return (
            <g key={`${curr.t}-${idx}`}>
              <line
                x1={prev.x}
                y1={prev.y}
                x2={curr.x}
                y2={curr.y}
                stroke="#EF4444"
                strokeOpacity={alpha * 0.35}
                strokeWidth={Math.max(4, 15 * alpha)}
                strokeLinecap="round"
              />
              <line
                x1={prev.x}
                y1={prev.y}
                x2={curr.x}
                y2={curr.y}
                stroke="#FF5C5C"
                strokeOpacity={alpha * 0.95}
                strokeWidth={Math.max(2, 5.5 * alpha)}
                strokeLinecap="round"
              />
            </g>
          );
        })}
        <circle cx={head.x} cy={head.y} r={12} fill="#EF4444" fillOpacity={headAlpha * 0.32} />
        <circle
          cx={head.x}
          cy={head.y}
          r={5.5}
          fill="#FFFFFF"
          fillOpacity={headAlpha}
          stroke="#EF4444"
          strokeOpacity={headAlpha}
          strokeWidth={2}
        />
      </g>
    );
  };

  const renderAnnotationsSvg = (interactive: boolean, viewScale = 1) => (
    <svg
      viewBox={`0 0 ${viewW} ${viewH}`}
      preserveAspectRatio="none"
      onPointerDown={interactive ? handlePointerDown : undefined}
      onPointerMove={interactive ? handlePointerMove : undefined}
      onPointerUp={interactive ? finishStroke : undefined}
      onPointerCancel={interactive ? finishStroke : undefined}
      onPointerLeave={
        interactive
          ? () => {
              if (tool === 'loupe' && !loupePinned) {
                setLoupePos(null);
              }
            }
          : undefined
      }
      className={`absolute inset-0 w-full h-full ${
        interactive && tool !== 'explore'
          ? `pointer-events-auto touch-none ${
              tool === 'loupe'
                ? 'cursor-zoom-in'
                : tool === 'text'
                  ? 'cursor-text'
                  : tool === 'eraser'
                    ? 'cursor-cell'
                    : 'cursor-crosshair'
            }`
          : 'pointer-events-none'
      }`}
    >
      {annotations.map((ann) => renderAnnotationSvgElement(ann, viewScale))}
      {draftAnn && renderAnnotationSvgElement(draftAnn, viewScale)}
      {interactive && renderLaserLayer()}
    </svg>
  );

  // Loupe geometry in container pixel coordinates
  const showLoupe = Boolean((tool === 'loupe' || loupePinned) && loupePos);
  const loupeGeo = useMemo(() => {
    if (!showLoupe || !loupePos) return null;
    const r = stageSize.w < 420 ? 58 : 78;
    const lx = Math.max(r + 6, Math.min(stageSize.w - r - 6, loupePos.sx));
    const ly = loupePos.isTouch
      ? Math.max(r + 6, Math.min(stageSize.h - r - 6, loupePos.sy - r - 26))
      : Math.max(r + 6, Math.min(stageSize.h - r - 6, loupePos.sy));
    return {
      r,
      lx,
      ly,
      tx: loupePos.sx,
      ty: loupePos.sy,
      isTouchOffset:
        loupePos.isTouch && Math.hypot(lx - loupePos.sx, ly - loupePos.sy) > r * 0.6,
    };
  }, [showLoupe, loupePos, stageSize]);

  return (
    <div className={`flex flex-row items-stretch ${className}`}>
      {tool !== 'explore' && (
        <LeftEdgeScrollStrip label="Borde lateral para deslizar la pantalla sobre la lámina" />
      )}
      <div
        ref={containerRef}
        className={`relative flex-1 min-w-0 ${className.includes('h-full') ? 'h-full' : ''}`}
      >
        {children}

      {/* Crisp Interactive Vector Annotation Layer */}
      {renderAnnotationsSvg(true)}

      {/* Optical Magnifying Loupe Lens (scales vector SVGs, illustrations, AND drawn annotations crisply) */}
      {loupeGeo && (
        <>
          {loupeGeo.isTouchOffset && (
            <svg
              className="absolute inset-0 w-full h-full pointer-events-none z-20"
              viewBox={`0 0 ${stageSize.w} ${stageSize.h}`}
            >
              <line
                x1={loupeGeo.tx}
                y1={loupeGeo.ty}
                x2={loupeGeo.lx}
                y2={loupeGeo.ly + loupeGeo.r}
                stroke="rgba(32, 214, 154, 0.85)"
                strokeWidth="1.6"
              />
              <circle
                cx={loupeGeo.tx}
                cy={loupeGeo.ty}
                r="5.5"
                fill="none"
                stroke="#38BDF8"
                strokeWidth="2"
              />
            </svg>
          )}

          <div
            className="absolute z-20 pointer-events-none rounded-full overflow-hidden shadow-[0_8px_26px_rgba(0,0,0,0.65)] bg-[#070C17]"
            style={{
              left: `${loupeGeo.lx - loupeGeo.r}px`,
              top: `${loupeGeo.ly - loupeGeo.r}px`,
              width: `${loupeGeo.r * 2}px`,
              height: `${loupeGeo.r * 2}px`,
              boxShadow:
                '0 0 0 2px #38BDF8, 0 0 0 5px #080E1A, 0 10px 28px rgba(0, 0, 0, 0.68)',
            }}
          >
            {/* Magnified Stage Mirror (underlying diagram + vector annotations) */}
            <div
              className="relative"
              style={{
                width: `${stageSize.w}px`,
                height: `${stageSize.h}px`,
                transform: `translate(${loupeGeo.r - loupeGeo.tx * loupeZoom}px, ${
                  loupeGeo.r - loupeGeo.ty * loupeZoom
                }px) scale(${loupeZoom})`,
                transformOrigin: '0 0',
              }}
            >
              {children}
              {renderAnnotationsSvg(false, loupeZoom)}
            </div>

            {/* Delicate Optical Crosshair */}
            <div
              className="absolute inset-0 pointer-events-none flex items-center justify-center"
              aria-hidden="true"
            >
              <div className="relative w-6 h-6">
                <span className="absolute left-0 right-0 top-1/2 h-px bg-[#38BDF8]/60" />
                <span className="absolute top-0 bottom-0 left-1/2 w-px bg-[#38BDF8]/60" />
              </div>
            </div>

            {/* Crisp Zoom Factor Pill on Bottom Rim */}
            <div className="absolute bottom-1.5 left-1/2 -translate-x-1/2 px-1.5 py-0.5 bg-[#070C17]/95 border border-[#38BDF8] text-[9.5px] font-mono-tabular font-bold text-[#38BDF8] whitespace-nowrap">
              {loupeZoom}×{loupePinned ? ' FIJA' : ''}
            </div>
          </div>
        </>
      )}

      {/* Inline Floating Text Label Input */}
      {pendingTextPt && (
        <div
          data-no-board-pan="true"
          className="absolute inset-0 z-30 bg-[#060B14]/55 overflow-y-auto flex items-center justify-center p-3"
          onClick={() => setPendingTextPt(null)}
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={(e) => {
              e.preventDefault();
              commitText();
            }}
            className="w-full max-w-xs max-h-[calc(100dvh-1.5rem)] overflow-y-auto border border-[#38BDF8] bg-[#0F172A] p-3 space-y-2 shadow-xl my-auto"
          >
            <div className="text-xs font-semibold text-[#EDF4FC]">
              Escribir etiqueta sobre la lámina
            </div>
            <input
              type="text"
              autoFocus
              value={pendingTextValue}
              onChange={(e) => setPendingTextValue(e.target.value)}
              placeholder='Ej: "Nodo AV", "ST ↑", "Vector septal"'
              className="w-full min-h-[36px] px-2.5 bg-[#0B1220] border border-[#24344D] text-xs text-[#EDF4FC] focus:outline-none focus:border-[#38BDF8]"
            />
            <div className="flex items-center justify-end gap-1.5">
              <button
                type="button"
                onClick={() => setPendingTextPt(null)}
                className="min-h-[32px] px-2.5 border border-[#24344D] bg-[#0B1220] text-xs text-[#889DBB]"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="min-h-[32px] px-3 bg-[#38BDF8] text-[#061221] text-xs font-semibold"
              >
                Insertar
              </button>
            </div>
          </form>
        </div>
      )}
      </div>
    </div>
  );
};
