import React, { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { ALL_LEADS, LeadName } from '../../types/ecg';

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

  const leads = ALL_LEADS.filter((l) => l !== excludedLead);
  const activeText = accentColor === 'green' ? 'text-[#00F068]' : 'text-[#38BDF8]';
  const activeBg =
    accentColor === 'green'
      ? 'bg-[#00F068]/15 border-[#00F068] text-[#00F068]'
      : 'bg-[#38BDF8]/15 border-[#38BDF8] text-[#38BDF8]';

  return (
    <div className="relative">
      <div className="flex items-center gap-2 text-xs">
        {label && <span className="text-[#839BA8] shrink-0">{label}</span>}
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          className={`min-h-[34px] px-2.5 py-1 bg-[#050A0E] border text-xs font-mono-tabular inline-flex items-center gap-1.5 transition-colors rounded-sm ${
            open ? 'border-[#38BDF8]' : 'border-[#192A37] hover:border-[#38BDF8]/70'
          }`}
        >
          <span className={value ? activeText : 'text-[#839BA8]'}>
            {value ? `Deriv. ${value}` : 'Ninguna'}
          </span>
          {open ? (
            <ChevronUp className="w-3.5 h-3.5 text-[#839BA8]" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5 text-[#839BA8]" />
          )}
        </button>
      </div>

      {open && (
        <div className="mt-1.5 p-2 border border-[#192A37] bg-[#050A0E] grid grid-cols-4 sm:grid-cols-6 gap-1">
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
                  : 'bg-[#070E14] border-[#192A37] text-[#839BA8] hover:text-[#E6EFF4]'
              }`}
            >
              Ninguna
            </button>
          )}
          {leads.map((lead) => (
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
                  : 'bg-[#070E14] border-[#192A37] text-[#E6EFF4] hover:border-[#38BDF8]'
              }`}
            >
              {lead}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
