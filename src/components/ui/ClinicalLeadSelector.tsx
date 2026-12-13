import React, { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import {
  ALL_LEADS,
  LeadName,
  POSTERIOR_EXTENDED_LEADS,
  RIGHT_EXTENDED_LEADS,
} from '../../types/ecg';

interface ClinicalLeadSelectorProps {
  label?: string;
  value: LeadName | null;
  allowNone?: boolean;
  excludedLead?: LeadName;
  accentColor?: 'green' | 'blue';
  onChange: (lead: LeadName | null) => void;
}

export const ClinicalLeadSelector: React.FC<ClinicalLeadSelectorProps> = ({
  label,
  value,
  allowNone = false,
  excludedLead,
  accentColor = 'blue',
  onChange,
}) => {
  const [open, setOpen] = useState(false);

  const standardLeads = ALL_LEADS.filter((l) => l !== excludedLead);
  const rightLeads = RIGHT_EXTENDED_LEADS.filter((l) => l !== excludedLead);
  const posteriorLeads = POSTERIOR_EXTENDED_LEADS.filter((l) => l !== excludedLead);
  const activeText = accentColor === 'green' ? 'text-[#20D69A]' : 'text-[#38BDF8]';
  const activeBg =
    accentColor === 'green'
      ? 'bg-[#20D69A]/15 border-[#20D69A] text-[#20D69A]'
      : 'bg-[#38BDF8]/15 border-[#38BDF8] text-[#38BDF8]';

  return (
    <div className="relative">
      <div className="flex items-center gap-2 text-xs">
        {label && <span className="text-[#889DBB] shrink-0">{label}</span>}
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          className={`min-h-[34px] px-2.5 py-1 bg-[#0B1220] border text-xs font-mono-tabular inline-flex items-center gap-1.5 transition-colors rounded-sm ${
            open ? 'border-[#BAE6FD]' : 'border-[#24344D] hover:border-[#BAE6FD]/70'
          }`}
        >
          <span className={value ? activeText : 'text-[#889DBB]'}>
            {value ? `Deriv. ${value}` : 'Ninguna'}
          </span>
          {open ? (
            <ChevronUp className="w-3.5 h-3.5 text-[#889DBB]" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5 text-[#889DBB]" />
          )}
        </button>
      </div>

      {open && (
        <div className="mt-1.5 p-2 border border-[#24344D] bg-[#0B1220] space-y-2">
          <div className="grid grid-cols-4 sm:grid-cols-6 gap-1">
            {allowNone && (
              <button
                type="button"
                onClick={() => {
                  onChange(null);
                  setOpen(false);
                }}
                className={`col-span-2 px-2 py-1.5 text-[11px] font-mono-tabular border transition-colors rounded-sm ${
                  value === null
                    ? activeBg
                    : 'bg-[#0F172A] border-[#24344D] text-[#889DBB] hover:text-[#EDF4FC]'
                }`}
              >
                Ninguna
              </button>
            )}
            {standardLeads.map((lead) => (
              <button
                key={lead}
                type="button"
                onClick={() => {
                  onChange(lead);
                  setOpen(false);
                }}
                className={`px-2 py-1.5 text-[11px] font-mono-tabular border transition-colors rounded-sm ${
                  value === lead
                    ? activeBg
                    : 'bg-[#0F172A] border-[#24344D] text-[#EDF4FC] hover:border-[#BAE6FD]'
                }`}
              >
                {lead}
              </button>
            ))}
          </div>

          <div className="pt-1.5 border-t border-[#24344D]/80 space-y-1">
            <div className="text-[10px] font-mono-tabular text-[#889DBB]">
              Derechas (VD) y Posteriores
            </div>
            <div className="grid grid-cols-4 sm:grid-cols-7 gap-1">
              {[...rightLeads, ...posteriorLeads].map((lead) => (
                <button
                  key={lead}
                  type="button"
                  onClick={() => {
                    onChange(lead);
                    setOpen(false);
                  }}
                  className={`px-2 py-1.5 text-[11px] font-mono-tabular border transition-colors rounded-sm ${
                    value === lead
                      ? activeBg
                      : 'bg-[#0F172A] border-[#24344D] text-[#CBD9EC] hover:border-[#BAE6FD]'
                  }`}
                >
                  {lead}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
