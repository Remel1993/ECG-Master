import React, { useState } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  HeartPulse,
  Info,
  RotateCcw,
  ShieldAlert,
  Wand2,
} from 'lucide-react';
import {
  EqualizerAlertItem,
  EqualizerAnalysisReport,
  EqualizerParamKey,
  EqualizerSeverity,
} from '../../engine/ecgMath';
import { EcgParameters } from '../../types/ecg';

interface EqualizerAlertPanelProps {
  report: EqualizerAnalysisReport;
  onRestoreBaseline: () => void;
  onResetToNormal: () => void;
  onResetSingleParam?: (key: EqualizerParamKey) => void;
  onApplyAlternative?: (params: EcgParameters) => void;
  signalLabel?: string;
}

const SEVERITY_META: Record<
  EqualizerSeverity,
  {
    container: string;
    headerText: string;
    badge: string;
    badgeLabel: string;
  }
> = {
  normal: {
    container: 'border-[#38BDF8]/30 bg-[#0B1220]',
    headerText: 'text-[#38BDF8]',
    badge: 'bg-[#38BDF8]/15 border-[#38BDF8]/40 text-[#38BDF8]',
    badgeLabel: 'Normal',
  },
  altered: {
    container: 'border-[#818CF8]/45 bg-[#121831]',
    headerText: 'text-[#A5B4FC]',
    badge: 'bg-[#6366F1]/15 border-[#818CF8]/45 text-[#A5B4FC]',
    badgeLabel: 'Modificado · Fisiológico',
  },
  pathological: {
    container: 'border-[#E5B85C]/55 bg-[#241D11]',
    headerText: 'text-[#E5B85C]',
    badge: 'bg-[#E5B85C]/15 border-[#E5B85C]/50 text-[#E5B85C]',
    badgeLabel: 'Patológico',
  },
  critical: {
    container: 'border-[#E34F55]/70 bg-[#281316]',
    headerText: 'text-[#FF858A]',
    badge: 'bg-[#E34F55]/20 border-[#E34F55]/60 text-[#FF858A]',
    badgeLabel: 'Alerta médica',
  },
  incompatible: {
    container: 'border-[#F43F5E]/80 bg-[#2B121B]',
    headerText: 'text-[#FDA4AF]',
    badge: 'bg-[#F43F5E]/20 border-[#F43F5E]/70 text-[#FDA4AF]',
    badgeLabel: 'Incompatible',
  },
};

function renderSeverityIcon(severity: EqualizerSeverity) {
  switch (severity) {
    case 'incompatible':
      return <AlertOctagon className="w-4 h-4 text-[#FDA4AF] shrink-0" aria-hidden="true" />;
    case 'critical':
      return <ShieldAlert className="w-4 h-4 text-[#FF858A] shrink-0" aria-hidden="true" />;
    case 'pathological':
      return <AlertTriangle className="w-4 h-4 text-[#E5B85C] shrink-0" aria-hidden="true" />;
    case 'altered':
      return <Info className="w-4 h-4 text-[#A5B4FC] shrink-0" aria-hidden="true" />;
    default:
      return <CheckCircle2 className="w-4 h-4 text-[#38BDF8] shrink-0" aria-hidden="true" />;
  }
}

export const EqualizerAlertPanel: React.FC<EqualizerAlertPanelProps> = ({
  report,
  onRestoreBaseline,
  onResetToNormal,
  onResetSingleParam,
  onApplyAlternative,
  signalLabel,
}) => {
  const [expanded, setExpanded] = useState(true);
  const meta = SEVERITY_META[report.overallSeverity];

  const headline = (() => {
    const prefix = signalLabel ? `${signalLabel} · ` : '';
    switch (report.overallSeverity) {
      case 'incompatible':
        return `${prefix}Incompatibilidad electrofisiológica detectada`;
      case 'critical':
        return `${prefix}Alerta médica · Parámetro de alto riesgo`;
      case 'pathological':
        return `${prefix}Alteración patológica activa (modo didáctico)`;
      case 'altered':
        return `${prefix}Parámetros ajustados en rango fisiológico`;
      default:
        return `${prefix}Fisiología coherente · QTcF ${report.coherence.qtcFridericiaMs || '—'} ms (QTcB ${report.coherence.qtcBazettMs || '—'}) · R-R ${report.coherence.rrIntervalMs} ms`;
    }
  })();

  const visibleAlerts: EqualizerAlertItem[] = expanded
    ? report.alerts
    : report.alerts.slice(0, 2);

  return (
    <div
      role="status"
      aria-live="polite"
      className={`border ${meta.container} p-2.5 sm:p-3 space-y-2 text-xs transition-colors`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-start gap-2 min-w-0">
          <div className="mt-0.5">{renderSeverityIcon(report.overallSeverity)}</div>
          <div className="min-w-0 space-y-0.5">
            <div className={`font-semibold leading-snug break-words ${meta.headerText}`}>
              {headline}
            </div>
            {report.hasAlterations && (
              <div className="text-[10px] font-mono-tabular text-[#CBD9EC]/80">
                {report.alteredKeys.length}{' '}
                {report.alteredKeys.length === 1
                  ? 'parámetro modificado'
                  : 'parámetros modificados'}
                {report.alerts.length > 0 ? ` · ${report.alerts.length} notas clínicas` : ''}
              </div>
            )}
          </div>
        </div>

        {report.alerts.length > 2 && (
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            aria-label={expanded ? 'Contraer alertas médicas' : 'Expandir alertas médicas'}
            className="p-1 border border-[#24344D] bg-[#0B1220]/80 text-[#CBD9EC] hover:text-[#EDF4FC] shrink-0"
          >
            {expanded ? (
              <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
            )}
          </button>
        )}
      </div>

      {visibleAlerts.length > 0 && (
        <div className="space-y-1.5 pt-1 border-t border-[#24344D]/60">
          {visibleAlerts.map((item) => {
            const itemMeta = SEVERITY_META[item.severity];
            return (
              <div
                key={item.id}
                className="bg-[#080E1A]/75 border border-[#24344D]/80 px-2.5 py-2 space-y-1"
              >
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                    <span
                      className={`px-1.5 py-0.5 border text-[10px] font-semibold uppercase tracking-wide ${itemMeta.badge}`}
                    >
                      {itemMeta.badgeLabel}
                    </span>
                    {item.isConsciouslyAltered && item.severity !== 'altered' && (
                      <span className="px-1.5 py-0.5 border border-[#818CF8]/35 bg-[#6366F1]/10 text-[#A5B4FC] text-[10px] font-medium">
                        Alterado
                      </span>
                    )}
                    <span className="font-semibold text-[#EDF4FC] text-[11px] leading-snug">
                      {item.title}
                    </span>
                  </div>

                  {item.isConsciouslyAltered && onResetSingleParam && (
                    <button
                      type="button"
                      onClick={() => onResetSingleParam(item.key)}
                      title={`Regresar ${item.parameterLabel} a como estaba`}
                      className="text-[10px] text-[#BAE6FD] hover:text-[#38BDF8] inline-flex items-center gap-1 shrink-0"
                    >
                      <RotateCcw className="w-3 h-3" aria-hidden="true" />
                      <span>Revertir</span>
                    </button>
                  )}
                </div>
                <p className="text-[11px] text-[#CBD9EC]/90 leading-snug">
                  {item.comment}
                </p>
              </div>
            );
          })}
          {!expanded && report.alerts.length > 2 && (
            <button
              type="button"
              onClick={() => setExpanded(true)}
              className="text-[11px] text-[#BAE6FD] hover:underline font-medium"
            >
              Ver {report.alerts.length - 2} alerta(s) adicionales
            </button>
          )}
        </div>
      )}

      {report.overallSeverity === 'incompatible' && report.suggestedAlternative && (
        <div className="bg-[#080E1A]/90 border border-[#F43F5E]/50 px-2.5 py-2 space-y-1.5">
          <div className="text-[11px] font-semibold text-[#FDA4AF]">
            Alternativa fisiológica más cercana: {report.suggestedAlternative.conflictSummary}
          </div>
          <p className="text-[11px] text-[#CBD9EC]/90 leading-snug">
            {report.suggestedAlternative.explanation}
          </p>
          {onApplyAlternative && (
            <button
              type="button"
              onClick={() => onApplyAlternative(report.suggestedAlternative!.alternativeParams)}
              className="min-h-[30px] px-2.5 py-1 bg-[#F43F5E] hover:bg-[#E11D48] text-white text-[11px] font-semibold inline-flex items-center gap-1.5 rounded-sm transition-colors"
            >
              <Wand2 className="w-3 h-3" aria-hidden="true" />
              <span>{report.suggestedAlternative.alternativeLabel}</span>
            </button>
          )}
        </div>
      )}

      {(report.hasAlterations || !report.isNormalSinusBaseline) && (
        <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-[#24344D]/60">
          {report.hasAlterations && (
            <button
              type="button"
              onClick={onRestoreBaseline}
              className="min-h-[30px] px-2.5 py-1 border border-[#38BDF8]/60 bg-[#38BDF8]/15 hover:bg-[#38BDF8]/25 text-[#BAE6FD] text-[11px] font-semibold inline-flex items-center gap-1.5 rounded-sm transition-colors"
            >
              <RotateCcw className="w-3 h-3" aria-hidden="true" />
              <span>Regresar a como estaba</span>
            </button>
          )}
          {!report.isNormalSinusBaseline && (
            <button
              type="button"
              onClick={onResetToNormal}
              className="min-h-[30px] px-2.5 py-1 border border-[#24344D] bg-[#0F172A] hover:border-[#38BDF8] text-[#EDF4FC] text-[11px] font-medium inline-flex items-center gap-1.5 rounded-sm transition-colors"
            >
              <HeartPulse className="w-3 h-3 text-[#38BDF8]" aria-hidden="true" />
              <span>Volver a normalidad (RSN)</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
};

interface EqualizerStatusStripProps {
  report: EqualizerAnalysisReport;
  signalLabel?: string;
}

/**
 * Fixed-height (36px) single-line status bar for above sliders:
 * guarantees zero layout shift when dragging any slider.
 */
export const EqualizerStatusStrip: React.FC<EqualizerStatusStripProps> = ({
  report,
  signalLabel,
}) => {
  const meta = SEVERITY_META[report.overallSeverity];
  const topAlert = report.alerts[0];
  const prefix = signalLabel ? `${signalLabel} · ` : '';
  const summaryText = topAlert
    ? `${prefix}${topAlert.title}`
    : `${prefix}Fisiología coherente · QTcF ${report.coherence.qtcFridericiaMs || '—'} ms (QTcB ${report.coherence.qtcBazettMs || '—'})`;

  return (
    <div
      role="status"
      aria-live="polite"
      className={`min-h-[36px] px-2.5 py-1.5 border ${meta.container} flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 select-none`}
    >
      <div className="flex items-start sm:items-center gap-1.5 min-w-0 flex-1">
        {renderSeverityIcon(report.overallSeverity)}
        <span className={`text-[11px] font-semibold leading-snug break-words ${meta.headerText}`}>
          {summaryText}
        </span>
      </div>
      <span
        className={`px-1.5 py-0.5 border text-[9px] font-mono-tabular uppercase shrink-0 ${meta.badge}`}
      >
        {report.alerts.length > 0 ? `${report.alerts.length} alerta(s)` : meta.badgeLabel}
      </span>
    </div>
  );
};
