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
  const activeText = accentColor === 'green' ? 'text-[#20D69A]' : 'text-[#B8F3D9]';
  const activeBg =
    accentColor === 'green'
      ? 'bg-[#20D69A]/15 border-[#20D69A] text-[#20D69A]'
      : 'bg-[#B8F3D9]/15 border-[#B8F3D9] text-[#B8F3D9]';

  return (
    <div className="relative">
      <div className="flex items-center gap-2 text-xs">
        {label && <span className="text-[#8FA89F] shrink-0">{label}</span>}
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          className={`min-h-[34px] px-2.5 py-1 bg-[#101A18] border text-xs font-mono-tabular inline-flex items-center gap-1.5 transition-colors rounded-sm ${
            open ? 'border-[#B8F3D9]' : 'border-[#263B35] hover:border-[#B8F3D9]/70'
          }`}
        >
          <span className={value ? activeText : 'text-[#8FA89F]'}>
            {value ? `Deriv. ${value}` : 'Ninguna'}
          </span>
          {open ? (
            <ChevronUp className="w-3.5 h-3.5 text-[#8FA89F]" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5 text-[#8FA89F]" />
          )}
        </button>
      </div>

      {open && (
        <div className="mt-1.5 p-2 border border-[#263B35] bg-[#101A18] grid grid-cols-4 sm:grid-cols-6 gap-1">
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
                  : 'bg-[#13201D] border-[#263B35] text-[#8FA89F] hover:text-[#EAF3EF]'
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
                  : 'bg-[#13201D] border-[#263B35] text-[#EAF3EF] hover:border-[#B8F3D9]'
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
