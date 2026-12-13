import React, { useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  GraduationCap,
  HelpCircle,
  Maximize2,
  Stethoscope,
} from 'lucide-react';
import { getBibliographyPlateByKey } from '../../data/bibliography';
import {
  LectureStepTone,
  getPlateMasterclass,
} from '../../data/plateTeachingGuides';

// 6 brand-new AI-generated HD medical pathology plates
import platePericarditis from '../../assets/images/path_pericarditis_effusion_hd_1797109522840.jpg';
import platePulmonaryEmbolism from '../../assets/images/path_pulmonary_embolism_hd_1797109524417.jpg';
import plateWpwAccessory from '../../assets/images/path_wpw_accessory_1796789214259.jpg';
import plateBundleBranchBlock from '../../assets/images/path_bundle_branch_block_1796789215762.jpg';
import plateAvBlockDissociation from '../../assets/images/path_av_block_dissociation_1796789216593.jpg';
import plateTakotsuboApical from '../../assets/images/path_takotsubo_apical_1796789216942.jpg';

// 6 high-resolution editorial bibliography plates
import plateArrhythmiaReentry from '../../assets/images/bib_arrhythmia_reentry_1796787747922.jpg';
import plateIschemiaCoronary from '../../assets/images/bib_ischemia_coronary_occl_1796787749027.jpg';
import platePacemakerLeads from '../../assets/images/bib_pacemaker_leads_heart_1796787750032.jpg';
import plateChannelopathiesIon from '../../assets/images/bib_channelopathies_ion_1796787751845.jpg';
import plateEpAtlas from '../../assets/images/bib_electrophysiology_atlas_1796787754592.jpg';

// 8 high-resolution clinical anatomy & electrophysiology atlas plates
import plateConductionSystem from '../../assets/images/cardiac_conduction_system_1796634056969.jpg';
import plateEcgTorso from '../../assets/images/ecg_torso_clean_1796634185360.jpg';
import plateActionPotential from '../../assets/images/atlas_action_potential_membrane_1796671386842.jpg';
import plateAnatomyValves from '../../assets/images/atlas_cardiac_anatomy_valves_1796671384241.jpg';
import plateCardiacCycle from '../../assets/images/atlas_cardiac_cycle_systole_1796671386435.jpg';
import plateCardiacVectors from '../../assets/images/atlas_cardiac_vectors_hd_1797109526419.jpg';
import plateCoronaryArteries from '../../assets/images/atlas_coronary_arteries_hd_1797109527598.jpg';
import plateHypertrophyChambers from '../../assets/images/atlas_hypertrophy_chambers_hd_1797109527236.jpg';

export const RASTER_PLATE_MAP: Record<string, string> = {
  // 6 new pathology plates
  path_pericarditis_effusion: platePericarditis,
  path_pulmonary_embolism: platePulmonaryEmbolism,
  path_wpw_accessory: plateWpwAccessory,
  path_bundle_branch_block: plateBundleBranchBlock,
  path_av_block_dissociation: plateAvBlockDissociation,
  path_takotsubo_apical: plateTakotsuboApical,
  // 6 editorial bibliography plates
  arrhythmia_reentry: plateArrhythmiaReentry,
  ischemia_coronary_occl: plateIschemiaCoronary,
  pacemaker_leads: platePacemakerLeads,
  channelopathies_ion: plateChannelopathiesIon,
  electrophysiology_atlas: plateEpAtlas,
  // 8 core anatomy & physiology atlas plates
  conduction_system: plateConductionSystem,
  ecg_torso: plateEcgTorso,
  action_potential: plateActionPotential,
  anatomy_valves: plateAnatomyValves,
  cardiac_cycle: plateCardiacCycle,
  cardiac_vectors: plateCardiacVectors,
  coronary_arteries: plateCoronaryArteries,
  hypertrophy_chambers: plateHypertrophyChambers,
};

const SVG_GRID_DEFS = `
  <defs>
    <pattern id="ecgSmall" width="16" height="16" patternUnits="userSpaceOnUse">
      <path d="M 16 0 L 0 0 0 16" fill="none" stroke="#162822" stroke-width="0.7"/>
    </pattern>
    <pattern id="ecgBig" width="80" height="80" patternUnits="userSpaceOnUse">
      <rect width="80" height="80" fill="url(#ecgSmall)"/>
      <path d="M 80 0 L 0 0 0 80" fill="none" stroke="#1F3A31" stroke-width="1.2"/>
    </pattern>
    <linearGradient id="kGrad" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#38BDF8"/>
      <stop offset="35%" stop-color="#E5B85C"/>
      <stop offset="70%" stop-color="#F97316"/>
      <stop offset="100%" stop-color="#E34F55"/>
    </linearGradient>
    <filter id="glow" x="-15%" y="-15%" width="130%" height="130%">
      <feGaussianBlur stdDeviation="3" result="blur"/>
      <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
  </defs>
`;

const VECTOR_PLATE_SVG_MAP: Record<string, string> = {
  path_svg_hyperkalemia_stages: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 720" width="1280" height="720">
    ${SVG_GRID_DEFS}
    <rect width="1280" height="720" fill="#070C17"/>
    <rect width="1280" height="720" fill="url(#ecgBig)" opacity="0.65"/>
    <rect x="40" y="34" width="1200" height="78" fill="#0C172B" stroke="#24344D" stroke-width="1.5"/>
    <text x="68" y="66" fill="#38BDF8" font-family="ui-monospace, monospace" font-size="14" font-weight="700" letter-spacing="2">LÁMINA DOCENTE · ALTERACIONES ELECTROLÍTICAS</text>
    <text x="68" y="96" fill="#EDF4FC" font-family="system-ui, sans-serif" font-size="28" font-weight="700">Hiperkalemia Evolutiva: Correlación ECG vs K+ Sérico</text>
    <text x="1212" y="84" text-anchor="end" fill="#889DBB" font-family="ui-monospace, monospace" font-size="15">25 mm/s · V2–V4</text>

    <rect x="40" y="132" width="1200" height="14" fill="url(#kGrad)" rx="2"/>
    <text x="48" y="166" fill="#38BDF8" font-family="ui-monospace, monospace" font-size="13" font-weight="700">NORMAL 3.5–5.0</text>
    <text x="355" y="166" fill="#E5B85C" font-family="ui-monospace, monospace" font-size="13" font-weight="700">LEVE 5.5–6.5 mEq/L</text>
    <text x="655" y="166" fill="#F97316" font-family="ui-monospace, monospace" font-size="13" font-weight="700">MODERADA 6.5–7.5 mEq/L</text>
    <text x="955" y="166" fill="#E34F55" font-family="ui-monospace, monospace" font-size="13" font-weight="700">SEVERA &gt; 8.0 mEq/L</text>

    <!-- Panel 1: Leve -->
    <rect x="40" y="186" width="282" height="410" fill="#0C172B" stroke="#38BDF8" stroke-width="1.6"/>
    <rect x="40" y="186" width="282" height="42" fill="#142642"/>
    <text x="58" y="213" fill="#38BDF8" font-family="ui-monospace, monospace" font-size="15" font-weight="700">ESTADIO 1 · 5.5–6.5</text>
    <line x1="56" y1="365" x2="306" y2="365" stroke="#24344D" stroke-width="1" stroke-dasharray="5 5"/>
    <path d="M 56 365 L 88 365 Q 100 342 112 365 L 136 365 L 143 378 L 154 275 L 165 392 L 173 365 L 200 365 Q 222 362 232 246 Q 242 362 264 365 L 306 365" fill="none" stroke="#38BDF8" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round" filter="url(#glow)"/>
    <circle cx="232" cy="246" r="6" fill="#E5B85C"/>
    <text x="232" y="236" text-anchor="middle" fill="#E5B85C" font-family="ui-monospace, monospace" font-size="11" font-weight="700">T PICUDA</text>
    <text x="58" y="446" fill="#EDF4FC" font-family="system-ui, sans-serif" font-size="18" font-weight="700">Ondas T en tienda</text>
    <text x="58" y="476" fill="#CBD9EC" font-family="system-ui, sans-serif" font-size="14">• Altas, estrechas y simétricas</text>
    <text x="58" y="502" fill="#CBD9EC" font-family="system-ui, sans-serif" font-size="14">• Base angosta (V2–V4)</text>
    <text x="58" y="528" fill="#CBD9EC" font-family="system-ui, sans-serif" font-size="14">• Acortamiento del intervalo QT</text>
    <text x="58" y="564" fill="#889DBB" font-family="ui-monospace, monospace" font-size="12">Onda P y QRS aún normales</text>

    <!-- Panel 2: Moderada -->
    <rect x="346" y="186" width="282" height="410" fill="#0C172B" stroke="#E5B85C" stroke-width="1.6"/>
    <rect x="346" y="186" width="282" height="42" fill="#2A2415"/>
    <text x="364" y="213" fill="#E5B85C" font-family="ui-monospace, monospace" font-size="15" font-weight="700">ESTADIO 2 · 6.5–7.5</text>
    <line x1="362" y1="365" x2="612" y2="365" stroke="#24344D" stroke-width="1" stroke-dasharray="5 5"/>
    <path d="M 362 365 L 380 365 Q 395 356 410 365 L 456 365 L 463 382 L 476 285 L 492 398 L 504 365 L 520 365 Q 540 356 552 252 Q 564 356 584 365 L 612 365" fill="none" stroke="#E5B85C" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round" filter="url(#glow)"/>
    <line x1="395" y1="398" x2="460" y2="398" stroke="#E5B85C" stroke-width="2"/>
    <text x="427" y="416" text-anchor="middle" fill="#E5B85C" font-family="ui-monospace, monospace" font-size="11" font-weight="700">PR LARGO + P PLANA</text>
    <text x="364" y="446" fill="#EDF4FC" font-family="system-ui, sans-serif" font-size="18" font-weight="700">Retraso auricular / AV</text>
    <text x="364" y="476" fill="#CBD9EC" font-family="system-ui, sans-serif" font-size="14">• Onda P aplanada y ancha</text>
    <text x="364" y="502" fill="#CBD9EC" font-family="system-ui, sans-serif" font-size="14">• Intervalo PR &gt; 200 ms</text>
    <text x="364" y="528" fill="#CBD9EC" font-family="system-ui, sans-serif" font-size="14">• Inicio de ensanchamiento QRS</text>
    <text x="364" y="564" fill="#889DBB" font-family="ui-monospace, monospace" font-size="12">Inactivación parcial de Nav1.5</text>

    <!-- Panel 3: Avanzada -->
    <rect x="652" y="186" width="282" height="410" fill="#0C172B" stroke="#F97316" stroke-width="1.6"/>
    <rect x="652" y="186" width="282" height="42" fill="#2D1D14"/>
    <text x="670" y="213" fill="#F97316" font-family="ui-monospace, monospace" font-size="15" font-weight="700">ESTADIO 3 · 7.5–8.0</text>
    <line x1="668" y1="365" x2="918" y2="365" stroke="#24344D" stroke-width="1" stroke-dasharray="5 5"/>
    <path d="M 668 365 L 728 365 L 742 384 L 764 272 L 792 414 L 814 358 Q 834 312 852 268 Q 872 320 892 365 L 918 365" fill="none" stroke="#F97316" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round" filter="url(#glow)"/>
    <text x="702" y="346" text-anchor="middle" fill="#F97316" font-family="ui-monospace, monospace" font-size="11" font-weight="700">SIN P</text>
    <text x="772" y="430" text-anchor="middle" fill="#F97316" font-family="ui-monospace, monospace" font-size="11" font-weight="700">QRS BIZARRO</text>
    <text x="670" y="446" fill="#EDF4FC" font-family="system-ui, sans-serif" font-size="18" font-weight="700">Pérdida de P · QRS ancho</text>
    <text x="670" y="476" fill="#CBD9EC" font-family="system-ui, sans-serif" font-size="14">• Ausencia de onda P (ritmo</text>
    <text x="670" y="498" fill="#CBD9EC" font-family="system-ui, sans-serif" font-size="14">  sinoventricular)</text>
    <text x="670" y="528" fill="#CBD9EC" font-family="system-ui, sans-serif" font-size="14">• QRS &gt; 140 ms atípico</text>
    <text x="670" y="564" fill="#F97316" font-family="ui-monospace, monospace" font-size="12">URGENCIA: Gluconato Ca2+ IV</text>

    <!-- Panel 4: Sinusoidal -->
    <rect x="958" y="186" width="282" height="410" fill="#0C172B" stroke="#E34F55" stroke-width="2"/>
    <rect x="958" y="186" width="282" height="42" fill="#321518"/>
    <text x="976" y="213" fill="#E34F55" font-family="ui-monospace, monospace" font-size="15" font-weight="700">ESTADIO 4 · &gt; 8.0–8.5</text>
    <line x1="974" y1="365" x2="1224" y2="365" stroke="#24344D" stroke-width="1" stroke-dasharray="5 5"/>
    <path d="M 974 365 C 1002 250, 1030 250, 1058 365 C 1086 480, 1114 480, 1142 365 C 1170 250, 1198 250, 1224 365" fill="none" stroke="#E34F55" stroke-width="5" stroke-linecap="round" filter="url(#glow)"/>
    <text x="1100" y="246" text-anchor="middle" fill="#E34F55" font-family="ui-monospace, monospace" font-size="12" font-weight="700">PATRÓN SINUSOIDAL</text>
    <text x="976" y="446" fill="#EDF4FC" font-family="system-ui, sans-serif" font-size="18" font-weight="700">Onda sinusoidal pre-paro</text>
    <text x="976" y="476" fill="#CBD9EC" font-family="system-ui, sans-serif" font-size="14">• Fusión completa QRS + ST + T</text>
    <text x="976" y="502" fill="#CBD9EC" font-family="system-ui, sans-serif" font-size="14">• Riesgo inminente de FV</text>
    <text x="976" y="528" fill="#CBD9EC" font-family="system-ui, sans-serif" font-size="14">• Progresión a asistolia / AESP</text>
    <text x="976" y="564" fill="#E34F55" font-family="ui-monospace, monospace" font-size="12">ESTABILIZAR MEMBRANA YA</text>

    <!-- Bottom Teaching Strip -->
    <rect x="40" y="618" width="1200" height="66" fill="#13221E" stroke="#24344D" stroke-width="1.5"/>
    <text x="68" y="647" fill="#E5B85C" font-family="ui-monospace, monospace" font-size="13" font-weight="700">PERLA DOCENTE:</text>
    <text x="206" y="647" fill="#EDF4FC" font-family="system-ui, sans-serif" font-size="15">La correlación ECG–K+ no es estrictamente lineal: un ascenso agudo produce cambios graves a niveles menores que una hiperkalemia crónica.</text>
    <text x="68" y="670" fill="#889DBB" font-family="ui-monospace, monospace" font-size="12">Secuencia terapéutica educativa: 1) Estabilizar (Calcio IV)  ·  2) Redistribuir (Insulina + Dextrosa / Salbutamol)  ·  3) Eliminar (Diálisis / Diuréticos / Resinas)</text>
  </svg>`,

  path_svg_brugada_phenotypes: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 720" width="1280" height="720">
    ${SVG_GRID_DEFS}
    <rect width="1280" height="720" fill="#070C17"/>
    <rect width="1280" height="720" fill="url(#ecgBig)" opacity="0.65"/>
    <rect x="40" y="34" width="1200" height="78" fill="#0C172B" stroke="#24344D" stroke-width="1.5"/>
    <text x="68" y="66" fill="#38BDF8" font-family="ui-monospace, monospace" font-size="14" font-weight="700" letter-spacing="2">LÁMINA DOCENTE · CANALOPATÍAS (ESC 2022)</text>
    <text x="68" y="96" fill="#EDF4FC" font-family="system-ui, sans-serif" font-size="28" font-weight="700">Síndrome de Brugada: Tipo 1 vs Tipo 2 y Precordiales Altas</text>
    <text x="1212" y="84" text-anchor="end" fill="#889DBB" font-family="ui-monospace, monospace" font-size="15">Canal Nav1.5 (SCN5A) · V1–V2</text>

    <!-- Tipo 1 -->
    <rect x="40" y="142" width="420" height="456" fill="#0C172B" stroke="#E34F55" stroke-width="2"/>
    <rect x="40" y="142" width="420" height="46" fill="#321518"/>
    <text x="62" y="171" fill="#E34F55" font-family="ui-monospace, monospace" font-size="16" font-weight="700">TIPO 1 · "COVED" (DIAGNÓSTICO)</text>
    <line x1="64" y1="352" x2="436" y2="352" stroke="#24344D" stroke-width="1.2" stroke-dasharray="6 5"/>
    <line x1="64" y1="286" x2="436" y2="286" stroke="#E34F55" stroke-width="1" stroke-dasharray="3 4" opacity="0.5"/>
    <text x="432" y="280" text-anchor="end" fill="#E34F55" font-family="ui-monospace, monospace" font-size="11">≥ 2 mm (0.2 mV)</text>
    <path d="M 70 352 L 130 352 Q 144 332 158 352 L 188 352 L 200 220 L 214 252 C 244 260, 274 300, 304 378 C 324 416, 344 402, 366 352 L 428 352" fill="none" stroke="#E34F55" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" filter="url(#glow)"/>
    <circle cx="214" cy="252" r="6" fill="#E5B85C"/>
    <text x="226" y="242" fill="#E5B85C" font-family="ui-monospace, monospace" font-size="12" font-weight="700">Punto J ≥ 2 mm</text>
    <text x="326" y="424" text-anchor="middle" fill="#E34F55" font-family="ui-monospace, monospace" font-size="12" font-weight="700">T invertida simétrica</text>
    <text x="64" y="468" fill="#EDF4FC" font-family="system-ui, sans-serif" font-size="16" font-weight="700">Criterio diagnóstico único:</text>
    <text x="64" y="498" fill="#CBD9EC" font-family="system-ui, sans-serif" font-size="14">• Elevación ST convexa en "aleta de tiburón"</text>
    <text x="64" y="524" fill="#CBD9EC" font-family="system-ui, sans-serif" font-size="14">• ≥ 2 mm en ≥ 1 derivación derecha (V1–V2)</text>
    <text x="64" y="550" fill="#CBD9EC" font-family="system-ui, sans-serif" font-size="14">• Descenso gradual directo a onda T negativa</text>
    <text x="64" y="578" fill="#E34F55" font-family="ui-monospace, monospace" font-size="12">Fiebre puede desenmascarar patrón Tipo 1</text>

    <!-- Tipo 2 -->
    <rect x="484" y="142" width="400" height="456" fill="#0C172B" stroke="#E5B85C" stroke-width="1.6"/>
    <rect x="484" y="142" width="400" height="46" fill="#2A2415"/>
    <text x="506" y="171" fill="#E5B85C" font-family="ui-monospace, monospace" font-size="16" font-weight="700">TIPO 2 · "SILLA DE MONTAR"</text>
    <line x1="508" y1="352" x2="860" y2="352" stroke="#24344D" stroke-width="1.2" stroke-dasharray="6 5"/>
    <path d="M 514 352 L 566 352 Q 580 332 594 352 L 622 352 L 634 236 L 652 292 Q 684 328 716 308 Q 748 270 778 352 L 850 352" fill="none" stroke="#E5B85C" stroke-width="4.8" stroke-linecap="round" stroke-linejoin="round" filter="url(#glow)"/>
    <text x="688" y="340" text-anchor="middle" fill="#BAE6FD" font-family="ui-monospace, monospace" font-size="11" font-weight="700">ST ≥ 1 mm cóncavo</text>
    <text x="752" y="266" text-anchor="middle" fill="#E5B85C" font-family="ui-monospace, monospace" font-size="11" font-weight="700">T positiva / bifásica</text>
    <text x="508" y="468" fill="#EDF4FC" font-family="system-ui, sans-serif" font-size="16" font-weight="700">Sospechoso (NO diagnóstico):</text>
    <text x="508" y="498" fill="#CBD9EC" font-family="system-ui, sans-serif" font-size="14">• Onda r’ con base ancha (ángulo β ≥ 58°)</text>
    <text x="508" y="524" fill="#CBD9EC" font-family="system-ui, sans-serif" font-size="14">• Elevación ST en silla de montar ≥ 0.5–1 mm</text>
    <text x="508" y="550" fill="#CBD9EC" font-family="system-ui, sans-serif" font-size="14">• Onda T positiva o bifásica en V2</text>
    <text x="508" y="578" fill="#E5B85C" font-family="ui-monospace, monospace" font-size="12">Repetir en 2.º y 3.er EIC / evaluar clínica</text>

    <!-- Colocación precordiales altas -->
    <rect x="908" y="142" width="332" height="456" fill="#0C172B" stroke="#38BDF8" stroke-width="1.6"/>
    <rect x="908" y="142" width="332" height="46" fill="#142642"/>
    <text x="930" y="171" fill="#38BDF8" font-family="ui-monospace, monospace" font-size="15" font-weight="700">DERIVACIONES ALTAS V1–V2</text>
    <!-- Sternum & ribs schematic -->
    <rect x="1054" y="220" width="40" height="218" rx="14" fill="#192F28" stroke="#284B78" stroke-width="2"/>
    <line x1="946" y1="248" x2="1054" y2="248" stroke="#284B78" stroke-width="8" stroke-linecap="round"/>
    <line x1="1094" y1="248" x2="1202" y2="248" stroke="#284B78" stroke-width="8" stroke-linecap="round"/>
    <line x1="946" y1="306" x2="1054" y2="306" stroke="#284B78" stroke-width="8" stroke-linecap="round"/>
    <line x1="1094" y1="306" x2="1202" y2="306" stroke="#284B78" stroke-width="8" stroke-linecap="round"/>
    <line x1="946" y1="364" x2="1054" y2="364" stroke="#284B78" stroke-width="8" stroke-linecap="round"/>
    <line x1="1094" y1="364" x2="1202" y2="364" stroke="#284B78" stroke-width="8" stroke-linecap="round"/>
    <line x1="946" y1="422" x2="1054" y2="422" stroke="#284B78" stroke-width="8" stroke-linecap="round"/>
    <line x1="1094" y1="422" x2="1202" y2="422" stroke="#284B78" stroke-width="8" stroke-linecap="round"/>

    <!-- Electrodes -->
    <circle cx="1032" cy="277" r="14" fill="#E34F55" opacity="0.9"/>
    <circle cx="1116" cy="277" r="14" fill="#E34F55" opacity="0.9"/>
    <text x="1032" y="281" text-anchor="middle" fill="#FFF" font-family="ui-monospace, monospace" font-size="10" font-weight="700">V1</text>
    <text x="1116" y="281" text-anchor="middle" fill="#FFF" font-family="ui-monospace, monospace" font-size="10" font-weight="700">V2</text>
    <text x="1212" y="281" text-anchor="end" fill="#E34F55" font-family="ui-monospace, monospace" font-size="12" font-weight="700">2.º EIC</text>

    <circle cx="1032" cy="335" r="14" fill="#E5B85C" opacity="0.9"/>
    <circle cx="1116" cy="335" r="14" fill="#E5B85C" opacity="0.9"/>
    <text x="1032" y="339" text-anchor="middle" fill="#061221" font-family="ui-monospace, monospace" font-size="10" font-weight="700">V1</text>
    <text x="1116" y="339" text-anchor="middle" fill="#061221" font-family="ui-monospace, monospace" font-size="10" font-weight="700">V2</text>
    <text x="1212" y="339" text-anchor="end" fill="#E5B85C" font-family="ui-monospace, monospace" font-size="12" font-weight="700">3.er EIC</text>

    <circle cx="1032" cy="393" r="14" fill="#38BDF8"/>
    <circle cx="1116" cy="393" r="14" fill="#38BDF8"/>
    <text x="1032" y="397" text-anchor="middle" fill="#061221" font-family="ui-monospace, monospace" font-size="10" font-weight="700">V1</text>
    <text x="1116" y="397" text-anchor="middle" fill="#061221" font-family="ui-monospace, monospace" font-size="10" font-weight="700">V2</text>
    <text x="1212" y="397" text-anchor="end" fill="#38BDF8" font-family="ui-monospace, monospace" font-size="12" font-weight="700">4.º (Std)</text>

    <text x="932" y="484" fill="#EDF4FC" font-family="system-ui, sans-serif" font-size="15" font-weight="700">Tracto de salida del VD (TSVD):</text>
    <text x="932" y="512" fill="#CBD9EC" font-family="system-ui, sans-serif" font-size="13.5">• Explorar V1–V2 en 2.º y 3.er EIC</text>
    <text x="932" y="536" fill="#CBD9EC" font-family="system-ui, sans-serif" font-size="13.5">  alinea el electrodo sobre el TSVD.</text>
    <text x="932" y="566" fill="#38BDF8" font-family="ui-monospace, monospace" font-size="11.5">Descartar fenocopias (K+, TEP, IAM)</text>

    <rect x="40" y="618" width="1200" height="66" fill="#13221E" stroke="#24344D" stroke-width="1.5"/>
    <text x="68" y="648" fill="#E5B85C" font-family="ui-monospace, monospace" font-size="13" font-weight="700">DIAGNÓSTICO DIFERENCIAL:</text>
    <text x="278" y="648" fill="#EDF4FC" font-family="system-ui, sans-serif" font-size="15">BRDHH atípico · Repolarización precoz · DAVD (ondas épsilon) · Hiperkalemia · IAM anterior · Pericarditis · Pectus excavatum.</text>
    <text x="68" y="670" fill="#889DBB" font-family="ui-monospace, monospace" font-size="12">Evitar fármacos bloqueadores de Na+ (consultar brugadadrugs.org) y tratar la fiebre de forma agresiva con antipiréticos.</text>
  </svg>`,

  path_svg_omi_equivalents: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 720" width="1280" height="720">
    ${SVG_GRID_DEFS}
    <rect width="1280" height="720" fill="#070C17"/>
    <rect width="1280" height="720" fill="url(#ecgBig)" opacity="0.65"/>
    <rect x="40" y="28" width="1200" height="74" fill="#0C172B" stroke="#24344D" stroke-width="1.5"/>
    <text x="68" y="58" fill="#E34F55" font-family="ui-monospace, monospace" font-size="14" font-weight="700" letter-spacing="2">LÁMINA DOCENTE · PARADIGMA OMI (ESC ACS 2023 / SMITH)</text>
    <text x="68" y="88" fill="#EDF4FC" font-family="system-ui, sans-serif" font-size="27" font-weight="700">Equivalentes de Oclusión Coronaria Aguda (Sin IAMCEST Clásico)</text>

    <!-- Q1: Wellens A / B -->
    <rect x="40" y="122" width="588" height="270" fill="#0C172B" stroke="#38BDF8" stroke-width="1.6"/>
    <rect x="40" y="122" width="588" height="38" fill="#142642"/>
    <text x="60" y="147" fill="#38BDF8" font-family="ui-monospace, monospace" font-size="14" font-weight="700">1. SÍNDROME DE WELLENS (DA PROXIMAL · V2–V3)</text>
    <line x1="64" y1="256" x2="318" y2="256" stroke="#24344D" stroke-dasharray="4 4"/>
    <path d="M 70 256 L 106 256 L 114 218 L 126 300 L 136 256 L 160 256 Q 178 218 196 256 Q 214 298 236 256 L 308 256" fill="none" stroke="#38BDF8" stroke-width="4" stroke-linecap="round" filter="url(#glow)"/>
    <text x="190" y="196" text-anchor="middle" fill="#BAE6FD" font-family="ui-monospace, monospace" font-size="12" font-weight="700">TIPO A (25%): T bifásica +/−</text>

    <line x1="342" y1="256" x2="604" y2="256" stroke="#24344D" stroke-dasharray="4 4"/>
    <path d="M 350 256 L 386 256 L 394 218 L 406 300 L 416 256 L 442 256 Q 478 334 514 256 L 594 256" fill="none" stroke="#38BDF8" stroke-width="4" stroke-linecap="round" filter="url(#glow)"/>
    <text x="474" y="196" text-anchor="middle" fill="#38BDF8" font-family="ui-monospace, monospace" font-size="12" font-weight="700">TIPO B (75%): T negativa profunda</text>
    <text x="64" y="346" fill="#CBD9EC" font-family="system-ui, sans-serif" font-size="13.5">• Paciente SIN dolor en el momento del ECG tras episodio de angina.</text>
    <text x="64" y="370" fill="#E34F55" font-family="ui-monospace, monospace" font-size="12">CONTRAINDICADA prueba de esfuerzo → riesgo de IAM anterior extenso.</text>

    <!-- Q2: De Winter -->
    <rect x="652" y="122" width="588" height="270" fill="#0C172B" stroke="#E5B85C" stroke-width="1.6"/>
    <rect x="652" y="122" width="588" height="38" fill="#2A2415"/>
    <text x="672" y="147" fill="#E5B85C" font-family="ui-monospace, monospace" font-size="14" font-weight="700">2. PATRÓN DE DE WINTER (OCLUSIÓN AGUDA DA · V1–V6)</text>
    <line x1="680" y1="264" x2="1210" y2="264" stroke="#24344D" stroke-dasharray="4 4"/>
    <path d="M 700 264 L 780 264 Q 796 244 812 264 L 844 264 L 856 226 L 874 328 L 892 296 L 948 264 Q 982 178 1018 264 L 1188 264" fill="none" stroke="#E5B85C" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round" filter="url(#glow)"/>
    <circle cx="892" cy="296" r="6" fill="#E34F55"/>
    <text x="892" y="326" text-anchor="middle" fill="#E34F55" font-family="ui-monospace, monospace" font-size="11.5" font-weight="700">↓ST 1–3 mm ascendente</text>
    <text x="984" y="198" text-anchor="middle" fill="#E5B85C" font-family="ui-monospace, monospace" font-size="12" font-weight="700">T picuda simétrica gigante</text>
    <text x="676" y="346" fill="#CBD9EC" font-family="system-ui, sans-serif" font-size="13.5">• Presente en ~2% de oclusiones proximales de descendente anterior.</text>
    <text x="676" y="370" fill="#E5B85C" font-family="ui-monospace, monospace" font-size="12">Frecuentemente acompañado de ↑ST 0.5–1 mm en aVR → activar hemodinamia.</text>

    <!-- Q3: Aslanger -->
    <rect x="40" y="414" width="588" height="270" fill="#0C172B" stroke="#F97316" stroke-width="1.6"/>
    <rect x="40" y="414" width="588" height="38" fill="#2D1D14"/>
    <text x="60" y="439" fill="#F97316" font-family="ui-monospace, monospace" font-size="14" font-weight="700">3. PATRÓN DE ASLANGER (IAM INFERIOR + MULTIVASO)</text>
    <!-- DIII -->
    <text x="148" y="484" text-anchor="middle" fill="#F97316" font-family="ui-monospace, monospace" font-size="12" font-weight="700">DIII (↑ST aislado)</text>
    <line x1="68" y1="556" x2="232" y2="556" stroke="#24344D" stroke-dasharray="4 4"/>
    <path d="M 74 556 L 106 556 L 116 498 L 128 534 Q 156 518 184 556 L 226 556" fill="none" stroke="#F97316" stroke-width="4" filter="url(#glow)"/>
    <!-- V4-V6 -->
    <text x="336" y="484" text-anchor="middle" fill="#38BDF8" font-family="ui-monospace, monospace" font-size="12" font-weight="700">V4–V6 (↓ST + T +)</text>
    <line x1="254" y1="556" x2="418" y2="556" stroke="#24344D" stroke-dasharray="4 4"/>
    <path d="M 260 556 L 292 556 L 302 496 L 314 584 L 348 576 Q 370 526 392 556 L 414 556" fill="none" stroke="#38BDF8" stroke-width="4"/>
    <!-- V1 > V2 -->
    <text x="524" y="484" text-anchor="middle" fill="#38BDF8" font-family="ui-monospace, monospace" font-size="12" font-weight="700">ST en V1 &gt; V2</text>
    <line x1="442" y1="556" x2="604" y2="556" stroke="#24344D" stroke-dasharray="4 4"/>
    <path d="M 450 556 L 484 556 L 494 592 L 508 538 Q 534 532 556 556 L 598 556" fill="none" stroke="#38BDF8" stroke-width="4"/>
    <text x="64" y="636" fill="#CBD9EC" font-family="system-ui, sans-serif" font-size="13.5">• Elevación ST en DIII pero NO en otras derivaciones inferiores (ni II ni aVF).</text>
    <text x="64" y="660" fill="#F97316" font-family="ui-monospace, monospace" font-size="12">Indica IAM inferior oclusivo + isquemia subendocárdica crítica multivaso.</text>

    <!-- Q4: Sgarbossa-Smith -->
    <rect x="652" y="414" width="588" height="270" fill="#0C172B" stroke="#E34F55" stroke-width="1.8"/>
    <rect x="652" y="414" width="588" height="38" fill="#321518"/>
    <text x="672" y="439" fill="#E34F55" font-family="ui-monospace, monospace" font-size="14" font-weight="700">4. SGARBOSSA–SMITH EN BRIHH / MARCAPASOS</text>
    <!-- Concordant ST up -->
    <text x="760" y="484" text-anchor="middle" fill="#E34F55" font-family="ui-monospace, monospace" font-size="11.5" font-weight="700">↑ST concord. ≥ 1 mm</text>
    <line x1="678" y1="556" x2="842" y2="556" stroke="#24344D" stroke-dasharray="4 4"/>
    <path d="M 686 556 L 716 556 L 728 494 L 742 508 L 754 494 L 766 534 Q 790 520 812 556 L 836 556" fill="none" stroke="#E34F55" stroke-width="4" filter="url(#glow)"/>
    <!-- Concordant ST down -->
    <text x="946" y="484" text-anchor="middle" fill="#E5B85C" font-family="ui-monospace, monospace" font-size="11.5" font-weight="700">↓ST V1–V3 ≥ 1 mm</text>
    <line x1="864" y1="556" x2="1028" y2="556" stroke="#24344D" stroke-dasharray="4 4"/>
    <path d="M 872 556 L 902 556 L 916 608 L 934 578 L 972 580 Q 992 596 1006 556 L 1024 556" fill="none" stroke="#E5B85C" stroke-width="4"/>
    <!-- Discordant ST/S <= -0.25 -->
    <text x="1132" y="484" text-anchor="middle" fill="#38BDF8" font-family="ui-monospace, monospace" font-size="11.5" font-weight="700">ST / S ≤ −0.25</text>
    <line x1="1050" y1="556" x2="1214" y2="556" stroke="#24344D" stroke-dasharray="4 4"/>
    <path d="M 1058 556 L 1088 556 L 1102 612 L 1122 518 Q 1152 504 1180 556 L 1208 556" fill="none" stroke="#38BDF8" stroke-width="4" filter="url(#glow)"/>
    <text x="676" y="636" fill="#CBD9EC" font-family="system-ui, sans-serif" font-size="13.5">• Criterio de proporcionalidad de Smith: ↑ST discordante ≥ 25% de la onda S.</text>
    <text x="676" y="660" fill="#E34F55" font-family="ui-monospace, monospace" font-size="12">Especificidad ~90–98% · Cualquier criterio positivo sugiere OMI aguda.</text>
  </svg>`,

  path_svg_vt_vs_svt_brugada: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 720" width="1280" height="720">
    ${SVG_GRID_DEFS}
    <rect width="1280" height="720" fill="#070C17"/>
    <rect width="1280" height="720" fill="url(#ecgBig)" opacity="0.65"/>
    <rect x="40" y="34" width="1200" height="78" fill="#0C172B" stroke="#24344D" stroke-width="1.5"/>
    <text x="68" y="66" fill="#38BDF8" font-family="ui-monospace, monospace" font-size="14" font-weight="700" letter-spacing="2">LÁMINA DOCENTE · TAQUICARDIA DE QRS ANCHO (≥ 120 ms)</text>
    <text x="68" y="96" fill="#EDF4FC" font-family="system-ui, sans-serif" font-size="28" font-weight="700">Algoritmo de Brugada: TV vs TSV con Aberrancia</text>
    <text x="1212" y="84" text-anchor="end" fill="#889DBB" font-family="ui-monospace, monospace" font-size="15">4 pasos en V1–V6</text>

    <!-- Paso 1 -->
    <rect x="40" y="148" width="276" height="420" fill="#0C172B" stroke="#38BDF8" stroke-width="1.6"/>
    <rect x="40" y="148" width="276" height="44" fill="#142642"/>
    <text x="58" y="176" fill="#38BDF8" font-family="ui-monospace, monospace" font-size="15" font-weight="700">PASO 1 · CONCORDANCIA</text>
    <line x1="60" y1="296" x2="296" y2="296" stroke="#24344D" stroke-dasharray="4 4"/>
    <path d="M 64 296 L 84 296 L 98 228 L 116 296 L 136 296 L 150 228 L 168 296" fill="none" stroke="#E34F55" stroke-width="4" filter="url(#glow)"/>
    <path d="M 192 296 L 210 296 L 224 364 L 242 296 L 260 296 L 274 364 L 292 296" fill="none" stroke="#E5B85C" stroke-width="4"/>
    <text x="116" y="216" text-anchor="middle" fill="#E34F55" font-family="ui-monospace, monospace" font-size="11">Todo R (+)</text>
    <text x="242" y="384" text-anchor="middle" fill="#E5B85C" font-family="ui-monospace, monospace" font-size="11">Todo QS (−)</text>
    <text x="58" y="426" fill="#EDF4FC" font-family="system-ui, sans-serif" font-size="15" font-weight="700">¿Ausencia de RS en</text>
    <text x="58" y="448" fill="#EDF4FC" font-family="system-ui, sans-serif" font-size="15" font-weight="700">TODAS las precordiales?</text>
    <rect x="58" y="476" width="240" height="34" fill="#321518" stroke="#E34F55"/>
    <text x="178" y="498" text-anchor="middle" fill="#E34F55" font-family="ui-monospace, monospace" font-size="13" font-weight="700">SÍ → DIAGNÓSTICO: TV</text>
    <text x="178" y="540" text-anchor="middle" fill="#889DBB" font-family="ui-monospace, monospace" font-size="12">NO → Ir al Paso 2 ▶</text>

    <!-- Paso 2 -->
    <rect x="348" y="148" width="276" height="420" fill="#0C172B" stroke="#38BDF8" stroke-width="1.6"/>
    <rect x="348" y="148" width="276" height="44" fill="#142642"/>
    <text x="366" y="176" fill="#38BDF8" font-family="ui-monospace, monospace" font-size="15" font-weight="700">PASO 2 · INTERVALO R–S</text>
    <line x1="368" y1="296" x2="604" y2="296" stroke="#24344D" stroke-dasharray="4 4"/>
    <path d="M 380 296 L 424 296 L 460 218 L 520 374 L 552 296 L 594 296" fill="none" stroke="#E5B85C" stroke-width="4.5" filter="url(#glow)"/>
    <line x1="424" y1="204" x2="424" y2="386" stroke="#38BDF8" stroke-width="1.5" stroke-dasharray="3 3"/>
    <line x1="520" y1="204" x2="520" y2="386" stroke="#38BDF8" stroke-width="1.5" stroke-dasharray="3 3"/>
    <line x1="424" y1="392" x2="520" y2="392" stroke="#38BDF8" stroke-width="2.5"/>
    <text x="472" y="408" text-anchor="middle" fill="#38BDF8" font-family="ui-monospace, monospace" font-size="12" font-weight="700">&gt; 100 ms (&gt; 2.5 mm)</text>
    <text x="366" y="426" fill="#EDF4FC" font-family="system-ui, sans-serif" font-size="15" font-weight="700">¿Inicio de R al nadir de</text>
    <text x="366" y="448" fill="#EDF4FC" font-family="system-ui, sans-serif" font-size="15" font-weight="700">S &gt; 100 ms en V1–V6?</text>
    <rect x="366" y="476" width="240" height="34" fill="#321518" stroke="#E34F55"/>
    <text x="486" y="498" text-anchor="middle" fill="#E34F55" font-family="ui-monospace, monospace" font-size="13" font-weight="700">SÍ → DIAGNÓSTICO: TV</text>
    <text x="486" y="540" text-anchor="middle" fill="#889DBB" font-family="ui-monospace, monospace" font-size="12">NO → Ir al Paso 3 ▶</text>

    <!-- Paso 3 -->
    <rect x="656" y="148" width="276" height="420" fill="#0C172B" stroke="#38BDF8" stroke-width="1.6"/>
    <rect x="656" y="148" width="276" height="44" fill="#142642"/>
    <text x="674" y="176" fill="#38BDF8" font-family="ui-monospace, monospace" font-size="15" font-weight="700">PASO 3 · DISOCIACIÓN AV</text>
    <line x1="676" y1="302" x2="912" y2="302" stroke="#24344D" stroke-dasharray="4 4"/>
    <path d="M 676 302 L 692 280 L 708 302 L 722 232 L 740 356 L 758 302 L 780 302 L 792 226 L 800 326 L 808 302 L 832 280 L 848 302 L 866 232 L 884 356 L 902 302" fill="none" stroke="#38BDF8" stroke-width="4" filter="url(#glow)"/>
    <circle cx="692" cy="264" r="5" fill="#E5B85C"/>
    <text x="692" y="252" text-anchor="middle" fill="#E5B85C" font-family="ui-monospace, monospace" font-size="11" font-weight="700">P</text>
    <circle cx="832" cy="264" r="5" fill="#E5B85C"/>
    <text x="832" y="252" text-anchor="middle" fill="#E5B85C" font-family="ui-monospace, monospace" font-size="11" font-weight="700">P</text>
    <text x="796" y="212" text-anchor="middle" fill="#38BDF8" font-family="ui-monospace, monospace" font-size="11" font-weight="700">CAPTURA</text>
    <text x="674" y="426" fill="#EDF4FC" font-family="system-ui, sans-serif" font-size="15" font-weight="700">¿Ondas P independientes,</text>
    <text x="674" y="448" fill="#EDF4FC" font-family="system-ui, sans-serif" font-size="15" font-weight="700">capturas o fusiones?</text>
    <rect x="674" y="476" width="240" height="34" fill="#321518" stroke="#E34F55"/>
    <text x="794" y="498" text-anchor="middle" fill="#E34F55" font-family="ui-monospace, monospace" font-size="13" font-weight="700">SÍ → DIAGNÓSTICO: TV</text>
    <text x="794" y="540" text-anchor="middle" fill="#889DBB" font-family="ui-monospace, monospace" font-size="12">NO → Ir al Paso 4 ▶</text>

    <!-- Paso 4 -->
    <rect x="964" y="148" width="276" height="420" fill="#0C172B" stroke="#38BDF8" stroke-width="1.6"/>
    <rect x="964" y="148" width="276" height="44" fill="#142642"/>
    <text x="982" y="176" fill="#38BDF8" font-family="ui-monospace, monospace" font-size="15" font-weight="700">PASO 4 · MORFOLOGÍA V1</text>
    <line x1="984" y1="302" x2="1220" y2="302" stroke="#24344D" stroke-dasharray="4 4"/>
    <!-- Left ear taller = VT -->
    <path d="M 992 302 L 1010 302 L 1024 214 L 1038 274 L 1052 246 L 1068 302 L 1084 302" fill="none" stroke="#E34F55" stroke-width="4" filter="url(#glow)"/>
    <text x="1038" y="330" text-anchor="middle" fill="#E34F55" font-family="ui-monospace, monospace" font-size="11" font-weight="700">R &gt; r’ = TV</text>
    <!-- Right ear taller = RBBB -->
    <path d="M 1116 302 L 1132 302 L 1144 252 L 1156 324 L 1170 214 L 1186 302 L 1206 302" fill="none" stroke="#38BDF8" stroke-width="4"/>
    <text x="1160" y="346" text-anchor="middle" fill="#38BDF8" font-family="ui-monospace, monospace" font-size="11" font-weight="700">rSR’ = BRDHH</text>
    <text x="982" y="426" fill="#EDF4FC" font-family="system-ui, sans-serif" font-size="15" font-weight="700">¿Criterios de TV en</text>
    <text x="982" y="448" fill="#EDF4FC" font-family="system-ui, sans-serif" font-size="15" font-weight="700">V1–V2 y en V6?</text>
    <rect x="982" y="476" width="240" height="34" fill="#321518" stroke="#E34F55"/>
    <text x="1102" y="498" text-anchor="middle" fill="#E34F55" font-family="ui-monospace, monospace" font-size="13" font-weight="700">SÍ → TV  |  NO → TSV-ab</text>
    <text x="1102" y="540" text-anchor="middle" fill="#BAE6FD" font-family="ui-monospace, monospace" font-size="11.5">V6: QS o R/S &lt; 1 → TV</text>

    <rect x="40" y="600" width="1200" height="82" fill="#13221E" stroke="#E34F55" stroke-opacity="0.55" stroke-width="1.5"/>
    <text x="68" y="632" fill="#E34F55" font-family="ui-monospace, monospace" font-size="14" font-weight="700">REGLA DE ORO CLÍNICA:</text>
    <text x="272" y="632" fill="#EDF4FC" font-family="system-ui, sans-serif" font-size="16" font-weight="600">Toda taquicardia regular de QRS ancho con cardiopatía estructural es TV en &gt; 90% de los casos.</text>
    <text x="68" y="660" fill="#889DBB" font-family="ui-monospace, monospace" font-size="12.5">Ante duda diagnóstica o inestabilidad hemodinámica, trátala SIEMPRE como TV. Evita verapamilo/diltiazem empíricos.</text>
  </svg>`,

  acls_defibrillation: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 720" width="1280" height="720">
    ${SVG_GRID_DEFS}
    <rect width="1280" height="720" fill="#070C17"/>
    <rect width="1280" height="720" fill="url(#ecgBig)" opacity="0.65"/>
    <rect x="40" y="34" width="1200" height="78" fill="#0C172B" stroke="#24344D" stroke-width="1.5"/>
    <text x="68" y="66" fill="#E34F55" font-family="ui-monospace, monospace" font-size="14" font-weight="700" letter-spacing="2">LÁMINA DOCENTE · EMERGENCIAS ACLS</text>
    <text x="68" y="96" fill="#EDF4FC" font-family="system-ui, sans-serif" font-size="28" font-weight="700">Desfibrilación Bifásica y Soporte Vital Avanzado</text>
    <text x="1212" y="84" text-anchor="end" fill="#889DBB" font-family="ui-monospace, monospace" font-size="15">120–200 J Bifásico · Vector Apex–Esternón</text>

    <!-- Panel 1: Desfibrilables -->
    <rect x="40" y="142" width="380" height="440" fill="#0C172B" stroke="#E34F55" stroke-width="2"/>
    <rect x="40" y="142" width="380" height="44" fill="#321518"/>
    <text x="60" y="170" fill="#E34F55" font-family="ui-monospace, monospace" font-size="15" font-weight="700">DESFIBRILABLES · FV / TVsp</text>
    <line x1="60" y1="274" x2="400" y2="274" stroke="#24344D" stroke-dasharray="4 4"/>
    <path d="M 64 274 Q 76 232 88 286 Q 100 322 114 246 Q 128 214 142 292 Q 156 328 170 250 Q 186 226 202 294 Q 218 318 232 248 Q 248 228 264 290 Q 280 322 296 254 Q 312 224 328 296 Q 344 314 360 256 Q 376 238 396 274" fill="none" stroke="#E34F55" stroke-width="4" filter="url(#glow)"/>
    <text x="60" y="218" fill="#E34F55" font-family="ui-monospace, monospace" font-size="12" font-weight="700">FIBRILACIÓN VENTRICULAR (FV)</text>
    <line x1="60" y1="398" x2="400" y2="398" stroke="#24344D" stroke-dasharray="4 4"/>
    <path d="M 64 398 L 80 342 L 98 442 L 116 342 L 134 442 L 152 342 L 170 442 L 188 342 L 206 442 L 224 342 L 242 442 L 260 342 L 278 442 L 296 342 L 314 442 L 332 342 L 350 442 L 368 342 L 386 442 L 396 398" fill="none" stroke="#E5B85C" stroke-width="4" filter="url(#glow)"/>
    <text x="60" y="336" fill="#E5B85C" font-family="ui-monospace, monospace" font-size="12" font-weight="700">TV MONOMÓRFICA SIN PULSO</text>
    <text x="60" y="486" fill="#EDF4FC" font-family="system-ui, sans-serif" font-size="15" font-weight="700">Conducta inmediata:</text>
    <text x="60" y="514" fill="#CBD9EC" font-family="system-ui, sans-serif" font-size="13.5">• Descarga bifásica inmediata (120–200 J)</text>
    <text x="60" y="540" fill="#CBD9EC" font-family="system-ui, sans-serif" font-size="13.5">• Reanudar RCP 2 min sin comprobar pulso</text>
    <text x="60" y="566" fill="#E34F55" font-family="ui-monospace, monospace" font-size="12">Adrenalina 1 mg c/3–5 min · Amiodarona</text>

    <!-- Panel 2: Vector Torácico -->
    <rect x="450" y="142" width="380" height="440" fill="#0C172B" stroke="#38BDF8" stroke-width="1.8"/>
    <rect x="450" y="142" width="380" height="44" fill="#142642"/>
    <text x="470" y="170" fill="#38BDF8" font-family="ui-monospace, monospace" font-size="15" font-weight="700">VECTOR DE DESFIBRILACIÓN</text>
    <rect x="520" y="216" width="240" height="230" rx="28" fill="#132238" stroke="#284B78" stroke-width="2"/>
    <rect x="550" y="242" width="56" height="44" rx="6" fill="#E34F55" stroke="#FCA5A5" stroke-width="1.5"/>
    <text x="578" y="269" text-anchor="middle" fill="#FFF" font-family="ui-monospace, monospace" font-size="11" font-weight="700">ESTERNÓN</text>
    <rect x="678" y="362" width="56" height="44" rx="6" fill="#38BDF8" stroke="#BAE6FD" stroke-width="1.5"/>
    <text x="706" y="389" text-anchor="middle" fill="#061221" font-family="ui-monospace, monospace" font-size="11" font-weight="700">ÁPEX</text>
    <line x1="606" y1="286" x2="678" y2="362" stroke="#E5B85C" stroke-width="4" stroke-dasharray="7 5"/>
    <circle cx="642" cy="324" r="24" fill="#E34F55" opacity="0.25" stroke="#E34F55" stroke-width="1.5"/>
    <text x="642" y="328" text-anchor="middle" fill="#E5B85C" font-family="ui-monospace, monospace" font-size="11" font-weight="700">MIOCARDIO</text>
    <text x="470" y="486" fill="#EDF4FC" font-family="system-ui, sans-serif" font-size="15" font-weight="700">Colocación estándar antero-lateral:</text>
    <text x="470" y="514" fill="#CBD9EC" font-family="system-ui, sans-serif" font-size="13.5">• Parche derecho: infraclavicular derecho</text>
    <text x="470" y="540" fill="#CBD9EC" font-family="system-ui, sans-serif" font-size="13.5">• Parche izquierdo: V5–V6 línea axilar media</text>
    <text x="470" y="566" fill="#38BDF8" font-family="ui-monospace, monospace" font-size="12">Despolarización simultánea ≥ 75% masa VI</text>

    <!-- Panel 3: No Desfibrilables -->
    <rect x="860" y="142" width="380" height="440" fill="#0C172B" stroke="#E5B85C" stroke-width="1.6"/>
    <rect x="860" y="142" width="380" height="44" fill="#2A2415"/>
    <text x="880" y="170" fill="#E5B85C" font-family="ui-monospace, monospace" font-size="15" font-weight="700">NO DESFIBRILABLES · ASISTOLIA</text>
    <text x="880" y="218" fill="#889DBB" font-family="ui-monospace, monospace" font-size="12" font-weight="700">ASISTOLIA (LÍNEA ISOELÉCTRICA)</text>
    <line x1="880" y1="274" x2="1220" y2="274" stroke="#94A3B8" stroke-width="3.5"/>
    <text x="880" y="336" fill="#38BDF8" font-family="ui-monospace, monospace" font-size="12" font-weight="700">AESP (RITMO ORGANIZADO SIN PULSO)</text>
    <line x1="880" y1="398" x2="1220" y2="398" stroke="#24344D" stroke-dasharray="4 4"/>
    <path d="M 884 398 L 914 398 L 924 352 L 936 418 L 948 398 L 1030 398 L 1040 352 L 1052 418 L 1064 398 L 1146 398 L 1156 352 L 1168 418 L 1180 398 L 1216 398" fill="none" stroke="#38BDF8" stroke-width="3.5"/>
    <text x="880" y="486" fill="#EDF4FC" font-family="system-ui, sans-serif" font-size="15" font-weight="700">NO aplicar descarga:</text>
    <text x="880" y="514" fill="#CBD9EC" font-family="system-ui, sans-serif" font-size="13.5">• RCP de alta calidad + Adrenalina precoz</text>
    <text x="880" y="540" fill="#CBD9EC" font-family="system-ui, sans-serif" font-size="13.5">• Confirmar asistolia en 2 derivaciones</text>
    <text x="880" y="566" fill="#E5B85C" font-family="ui-monospace, monospace" font-size="12">Tratar 5 H y 5 T reversibles</text>

    <rect x="40" y="604" width="1200" height="78" fill="#13221E" stroke="#24344D" stroke-width="1.5"/>
    <text x="68" y="636" fill="#E5B85C" font-family="ui-monospace, monospace" font-size="13" font-weight="700">PERLA ACLS:</text>
    <text x="184" y="636" fill="#EDF4FC" font-family="system-ui, sans-serif" font-size="15">Minimizar las pausas pre-descarga y post-descarga (&lt; 10 s) aumenta drásticamente la supervivencia neurológica.</text>
    <text x="68" y="662" fill="#889DBB" font-family="ui-monospace, monospace" font-size="12">5 H: Hipovolemia, Hipoxia, Hidrogeniones (acidosis), Hipo/Hiperkalemia, Hipotermia  ·  5 T: Neumotórax a Tensión, Taponamiento, Toxinas, Trombosis pulmonar, Trombosis coronaria</text>
  </svg>`,
};

const vectorDataUrlCache = new Map<string, string>();

/** Returns an image URL (Vite raster asset or encoded SVG data URL) usable in both <img> and HTMLCanvasElement. */
export function getPlateImageSrc(plateKey: string): string | null {
  if (RASTER_PLATE_MAP[plateKey]) {
    return RASTER_PLATE_MAP[plateKey];
  }
  const svg = VECTOR_PLATE_SVG_MAP[plateKey];
  if (!svg) return null;
  const cached = vectorDataUrlCache.get(plateKey);
  if (cached) return cached;
  const encoded = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  vectorDataUrlCache.set(plateKey, encoded);
  return encoded;
}

interface MedicalPlateVisualProps {
  plateKey: string;
  alt: string;
  className?: string;
}

export const MedicalPlateVisual: React.FC<MedicalPlateVisualProps> = ({
  plateKey,
  alt,
  className = 'w-full h-full object-cover',
}) => {
  const src = getPlateImageSrc(plateKey);
  if (!src) return null;
  return <img src={src} alt={alt} referrerPolicy="no-referrer" className={className} />;
};

const STEP_TONE_STYLES: Record<
  LectureStepTone,
  { badge: string; border: string; text: string }
> = {
  emerald: {
    badge: 'bg-[#38BDF8] text-[#061221]',
    border: 'border-l-[#38BDF8]',
    text: 'text-[#38BDF8]',
  },
  amber: {
    badge: 'bg-[#E5B85C] text-[#1A1305]',
    border: 'border-l-[#E5B85C]',
    text: 'text-[#E5B85C]',
  },
  rose: {
    badge: 'bg-[#E34F55] text-[#FFFFFF]',
    border: 'border-l-[#E34F55]',
    text: 'text-[#F87171]',
  },
  sky: {
    badge: 'bg-[#38BDF8] text-[#05141C]',
    border: 'border-l-[#38BDF8]',
    text: 'text-[#38BDF8]',
  },
};

export interface MasterclassViewerProps {
  plateKey: string;
  titleOverride?: string;
  captionOverride?: string;
  subtitleOverride?: string;
  categoryOverride?: string;
  ecgHallmarksOverride?: string;
  onOpenWhiteboardWidget?: () => void;
  onOpenWhiteboardBg?: () => void;
  /** Optional footer block at the end of the masterclass (e.g. simulator rhythm buttons & source link) */
  practiceSlot?: React.ReactNode;
}

/**
 * Open, spacious, unboxed editorial Masterclass Classroom:
 * - Left pane (sticky on desktop): 100% pure unobstructed HD plate + plain title/hallmarks/whiteboard actions.
 * - Right pane: Unhurried multi-paragraph professor lecture flowing openly on the canvas without cramped nested boxes.
 */
export const MasterclassViewer: React.FC<MasterclassViewerProps> = ({
  plateKey,
  titleOverride,
  captionOverride,
  subtitleOverride,
  categoryOverride,
  ecgHallmarksOverride,
  onOpenWhiteboardWidget,
  onOpenWhiteboardBg,
  practiceSlot,
}) => {
  const plate = getBibliographyPlateByKey(plateKey);
  const lecture = getPlateMasterclass(plateKey);
  const [answerOpen, setAnswerOpen] = useState(false);

  useEffect(() => {
    setAnswerOpen(false);
  }, [plateKey]);

  if (!plate || !lecture) return null;

  const title = titleOverride ?? plate.title;
  const subtitle = subtitleOverride ?? plate.subtitle;
  const category = categoryOverride ?? plate.category;
  const hallmarks = ecgHallmarksOverride ?? plate.ecgHallmarks;
  const caption = captionOverride ?? plate.caption;

  return (
    <div className="w-full px-3 sm:px-6 py-4 sm:py-6 grid grid-cols-1 xl:grid-cols-12 gap-6 xl:gap-10 items-start">
      {/* Left column: Pure image ALWAYS clean, spacious, and visible while reading */}
      <aside className="xl:col-span-5 xl:sticky xl:top-6 space-y-5 text-left">
        <div className="bg-[#060B14] overflow-hidden rounded-sm">
          <MedicalPlateVisual
            plateKey={plate.key}
            alt={title}
            className="w-full aspect-video object-contain bg-[#060B14]"
          />
        </div>

        <div className="space-y-3">
          <div className="text-[11px] font-mono-tabular uppercase tracking-wider text-[#38BDF8]">
            {category}
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-[#EDF4FC] leading-snug">
            {title}
          </h2>
          <p className="text-sm text-[#9FB8AF] leading-relaxed">{subtitle}</p>

          {hallmarks && (
            <div className="border-l-2 border-[#38BDF8] pl-3.5 py-0.5 text-xs sm:text-[13px] font-mono-tabular text-[#BAE6FD] leading-relaxed">
              <span className="text-[#38BDF8] font-bold">Firma ECG: </span>
              {hallmarks}
            </div>
          )}

          {caption && (
            <p className="text-xs sm:text-[13px] text-[#889DBB] leading-relaxed pt-1">
              {caption}
            </p>
          )}

          {(onOpenWhiteboardWidget || onOpenWhiteboardBg) && (
            <div className="flex flex-wrap items-center gap-2.5 pt-2">
              {onOpenWhiteboardWidget && (
                <button
                  type="button"
                  onClick={onOpenWhiteboardWidget}
                  className="px-4 py-2 bg-[#38BDF8] hover:bg-[#0EA5E9] text-xs font-semibold text-[#061221] rounded-sm transition-colors cursor-pointer"
                >
                  Llevar a Pizarra / Live
                </button>
              )}
              {onOpenWhiteboardBg && (
                <button
                  type="button"
                  onClick={onOpenWhiteboardBg}
                  className="px-4 py-2 border border-[#24344D] hover:border-[#38BDF8] text-xs font-medium text-[#BAE6FD] hover:text-[#38BDF8] rounded-sm transition-colors cursor-pointer"
                >
                  Usar como fondo de pizarra
                </button>
              )}
            </div>
          )}
        </div>
      </aside>

      {/* Right column: Open, unboxed, multi-paragraph masterclass article */}
      <article className="xl:col-span-7 space-y-10 text-left">
        {/* 1. Visión Clínica */}
        <section className="space-y-4">
          <div className="flex items-center gap-2 text-xs font-mono-tabular uppercase tracking-wider text-[#38BDF8] border-b border-[#24344D]/80 pb-2.5">
            <GraduationCap className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>1. Visión Clínica y Contexto de la Lámina</span>
          </div>
          <div className="space-y-4 text-[15px] sm:text-base text-[#DCEAE4] leading-[1.82]">
            {lecture.introParagraphs.map((para, idx) => (
              <p key={`intro_${idx}`}>{para}</p>
            ))}
          </div>
        </section>

        {/* 2. Fisiopatología */}
        <section className="space-y-4">
          <div className="flex items-center gap-2 text-xs font-mono-tabular uppercase tracking-wider text-[#BAE6FD] border-b border-[#24344D]/80 pb-2.5">
            <Activity className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>2. Fisiopatología y Mecanismo Electrofisiológico</span>
          </div>
          <div className="space-y-4 text-[15px] sm:text-base text-[#CBD9EC] leading-[1.82]">
            {lecture.mechanismParagraphs.map((para, idx) => (
              <p key={`mech_${idx}`}>{para}</p>
            ))}
          </div>
        </section>

        {/* 3. Paso a paso de la imagen al ECG (open vertical rhythm, no boxes) */}
        <section className="space-y-6">
          <div className="flex items-center gap-2 text-xs font-mono-tabular uppercase tracking-wider text-[#38BDF8] border-b border-[#24344D]/80 pb-2.5">
            <BookOpen className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>3. Lectura Paso a Paso: De la Lámina al Trazado ECG</span>
          </div>
          <div className="space-y-7">
            {lecture.steps.map((step, idx) => {
              const style = STEP_TONE_STYLES[step.tone];
              return (
                <div key={step.id} className={`border-l-2 ${style.border} pl-5 space-y-2.5`}>
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`w-6 h-6 shrink-0 rounded-full text-xs font-mono-tabular font-bold inline-flex items-center justify-center ${style.badge}`}
                    >
                      {idx + 1}
                    </span>
                    <h3 className="text-base sm:text-lg font-bold text-[#EDF4FC] leading-snug">
                      {step.title}
                    </h3>
                  </div>
                  <p className="text-[15px] sm:text-base text-[#CBD9EC] leading-[1.8]">
                    {step.detail}
                  </p>
                  <div
                    className={`inline-flex items-center gap-2 text-xs sm:text-[13px] font-mono-tabular ${style.text}`}
                  >
                    <Activity className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>{step.ecgLink}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* 4. Análisis ECG y Diagnóstico Diferencial */}
        <section className="space-y-5">
          <div className="flex items-center gap-2 text-xs font-mono-tabular uppercase tracking-wider text-[#BAE6FD] border-b border-[#24344D]/80 pb-2.5">
            <Stethoscope className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>4. Análisis Electrocardiográfico y Diagnóstico Diferencial</span>
          </div>

          <div className="border-l-2 border-[#38BDF8] pl-4 py-0.5 text-sm sm:text-[15px] text-[#EDF4FC] leading-relaxed">
            <span className="text-[#38BDF8] font-semibold">Derivaciones prioritarias: </span>
            {lecture.keyLeads}
          </div>

          <div className="space-y-4 text-[15px] sm:text-base text-[#CBD9EC] leading-[1.82]">
            {lecture.ecgAnalysisParagraphs.map((para, idx) => (
              <p key={`ecg_${idx}`}>{para}</p>
            ))}
          </div>

          <div className="pt-2 space-y-4">
            <h4 className="text-sm font-semibold uppercase tracking-wider text-[#E5B85C]">
              Diagnóstico diferencial y errores habituales
            </h4>
            <div className="space-y-4 text-[15px] sm:text-base text-[#CBD9EC] leading-[1.82]">
              {lecture.differentialParagraphs.map((para, idx) => (
                <p key={`diff_${idx}`}>{para}</p>
              ))}
            </div>
          </div>
        </section>

        {/* 5. Conducta Clínica y Perla del Profesor */}
        <section className="space-y-5">
          <div className="flex items-center gap-2 text-xs font-mono-tabular uppercase tracking-wider text-[#38BDF8] border-b border-[#24344D]/80 pb-2.5">
            <Stethoscope className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>5. Conducta Clínica, Seguridad y Decisión en Guardia</span>
          </div>

          <div className="space-y-4 text-[15px] sm:text-base text-[#CBD9EC] leading-[1.82]">
            {lecture.clinicalConductParagraphs.map((para, idx) => (
              <p key={`cond_${idx}`}>{para}</p>
            ))}
          </div>

          <blockquote className="border-l-2 border-[#E5B85C] pl-5 py-1 flex items-start gap-3 text-[15px] text-[#F5D78E] leading-[1.75]">
            <AlertTriangle className="w-5 h-5 shrink-0 mt-1 text-[#E5B85C]" aria-hidden="true" />
            <span>
              <strong className="text-[#FFE4A0]">Perla del profesor: </strong>
              {lecture.clinicalPearl}
            </span>
          </blockquote>
        </section>

        {/* 6. Autoevaluación y Práctica en Simulador */}
        <section className="space-y-5 pt-6 border-t border-[#24344D]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs font-mono-tabular uppercase tracking-wider text-[#38BDF8]">
              <HelpCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>6. Autoevaluación Razonada</span>
            </div>
            <button
              type="button"
              onClick={() => setAnswerOpen((v) => !v)}
              className="px-4 py-1.5 border border-[#38BDF8]/70 hover:border-[#38BDF8] text-xs font-semibold text-[#38BDF8] rounded-sm transition-colors cursor-pointer"
            >
              {answerOpen ? 'Ocultar explicación' : 'Ver respuesta razonada'}
            </button>
          </div>

          <p className="text-base sm:text-lg font-semibold text-[#EDF4FC] leading-relaxed">
            {lecture.checkQuestion}
          </p>

          {answerOpen && (
            <div className="border-l-2 border-[#38BDF8] pl-5 py-1 flex items-start gap-3 text-[15px] text-[#D8E7E1] leading-[1.8]">
              <CheckCircle2 className="w-5 h-5 text-[#38BDF8] shrink-0 mt-1" aria-hidden="true" />
              <span>{lecture.checkAnswer}</span>
            </div>
          )}

          {practiceSlot}
        </section>
      </article>
    </div>
  );
};

interface PinnedMedicalPlateWidgetProps {
  plateKey: string;
  onSetAsBackground?: (plateKey: string) => void;
}

/**
 * Standalone HD medical plate widget pinned onto the live Whiteboard canvas.
 * Keeps the medical artwork 100% clean (zero buttons or badges over the image)
 * and renders calm, unboxed teaching notes below.
 */
export const PinnedMedicalPlateWidget: React.FC<PinnedMedicalPlateWidgetProps> = ({
  plateKey,
  onSetAsBackground,
}) => {
  const plate = getBibliographyPlateByKey(plateKey);
  const lecture = getPlateMasterclass(plateKey);
  const [showNotes, setShowNotes] = useState(true);

  if (!plate) return null;

  return (
    <div className="border border-[#24344D] bg-[#080E1A] overflow-hidden text-left">
      {/* Clean toolbar strictly outside the image */}
      <div className="px-3 py-2 bg-[#0F172A] border-b border-[#24344D] flex flex-wrap items-center justify-between gap-2">
        <span className="text-[10.5px] font-mono-tabular text-[#38BDF8] leading-snug min-w-0">
          {plate.category}
        </span>
        <div className="flex flex-wrap items-center gap-1.5 max-w-full">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setShowNotes((v) => !v);
            }}
            title={showNotes ? 'Ver solo la lámina' : 'Mostrar guía docente'}
            className="px-2.5 py-1 border border-[#24344D] hover:border-[#38BDF8] text-[10.5px] font-medium text-[#EDF4FC] inline-flex items-center gap-1 cursor-pointer"
          >
            <BookOpen className="w-3 h-3" aria-hidden="true" />
            <span>{showNotes ? 'Solo imagen' : 'Ver guía'}</span>
          </button>
          {onSetAsBackground && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onSetAsBackground(plate.key);
              }}
              title="Usar esta lámina como fondo completo de la pizarra para dibujar encima"
              className="px-2.5 py-1 bg-[#38BDF8] hover:bg-[#60CFFF] text-[10.5px] font-semibold text-[#061221] inline-flex items-center gap-1 cursor-pointer"
            >
              <Maximize2 className="w-3 h-3" aria-hidden="true" />
              <span>Fondo</span>
            </button>
          )}
        </div>
      </div>

      {/* 100% pure unobstructed medical illustration */}
      <div className="aspect-video w-full bg-[#060B14]">
        <MedicalPlateVisual
          plateKey={plate.key}
          alt={plate.title}
          className="w-full h-full object-contain bg-[#060B14]"
        />
      </div>

      {showNotes && lecture && (
        <div className="p-4 bg-[#0B1220] border-t border-[#24344D] space-y-3.5">
          <div>
            <div className="text-sm font-bold text-[#EDF4FC] leading-snug">{plate.title}</div>
            <div className="text-xs text-[#889DBB] mt-1">{plate.subtitle}</div>
          </div>

          {plate.ecgHallmarks && (
            <div className="border-l-2 border-[#38BDF8] pl-3 py-0.5 text-[11.5px] font-mono-tabular text-[#BAE6FD] leading-relaxed">
              <span className="text-[#38BDF8] font-bold">ECG: </span>
              {plate.ecgHallmarks}
            </div>
          )}

          <p className="text-xs text-[#CBD9EC] leading-relaxed">
            {lecture.openingConcept}
          </p>

          <div className="divide-y divide-[#24344D]/60">
            {lecture.steps.map((step, idx) => {
              const style = STEP_TONE_STYLES[step.tone];
              return (
                <div key={step.id} className="py-2 first:pt-0 last:pb-0 space-y-0.5">
                  <div className="text-xs font-semibold text-[#EDF4FC]">
                    {idx + 1}. {step.title}
                  </div>
                  <div className={`text-[11px] font-mono-tabular ${style.text}`}>
                    {step.ecgLink}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="border-l-2 border-[#E5B85C] pl-3 py-0.5 text-[11.5px] text-[#ECC778] leading-relaxed flex items-start gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{lecture.clinicalPearl}</span>
          </div>
        </div>
      )}
    </div>
  );
};
