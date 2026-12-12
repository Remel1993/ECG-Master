import { RhythmDefinition } from '../types/ecg';
import { normalizeTextForSearch } from './docExtractor';

export interface RhythmSearchHit {
  rhythm: RhythmDefinition;
  score: number;
  matchedReasons: string[];
  clinicalComparisonNote: string;
}

interface ClinicalCriterionMatcher {
  label: string;
  patterns: RegExp[];
  test: (r: RhythmDefinition, searchableBlob: string) => boolean;
  boost: number;
}

const CLINICAL_CRITERIA: ClinicalCriterionMatcher[] = [
  {
    label: 'QRS ancho (≥ 120 ms)',
    patterns: [/qrs\s*ancho/, /complejo\s*ancho/, /ensanchamiento\s*(del\s*)?qrs/, /wide\s*qrs/],
    test: (r, blob) =>
      r.defaultParams.qrsDurationMs >= 120 ||
      blob.includes('qrs ancho') ||
      blob.includes('>= 120 ms') ||
      blob.includes('≥ 120 ms'),
    boost: 10,
  },
  {
    label: 'QRS estrecho (< 120 ms)',
    patterns: [/qrs\s*estrecho/, /complejo\s*estrecho/, /narrow\s*qrs/],
    test: (r, blob) =>
      (r.defaultParams.qrsDurationMs > 0 && r.defaultParams.qrsDurationMs < 120 && r.id !== 'vfib' && r.id !== 'asystole') ||
      blob.includes('qrs estrecho') ||
      blob.includes('< 120 ms'),
    boost: 10,
  },
  {
    label: 'Ritmo irregular',
    patterns: [/ritmo\s*irregular/, /\birregular\b/, /irregularmente/, /r-?r\s*irregular/],
    test: (r, blob) =>
      r.defaultParams.rrRegularity >= 0.08 ||
      blob.includes('irregular') ||
      r.id === 'pac' ||
      r.id === 'pac_aberrant_rbbb' ||
      r.id === 'atrial_bigeminy' ||
      r.id === 'atrial_trigeminy' ||
      r.id === 'pjc' ||
      r.id === 'pvc' ||
      r.id === 'pvc_polymorphic' ||
      r.id === 'pvc_r_on_t' ||
      r.id === 'ashman_phenomenon' ||
      r.id === 'sinus_pause' ||
      r.id === 'sinoatrial_block' ||
      r.id === 'avb_2_mobitz1' ||
      r.id === 'avb_2_mobitz2' ||
      r.id === 'avb_2_advanced' ||
      r.id === 'aflutter_variable' ||
      r.id === 'interpolated_pvc',
    boost: 10,
  },
  {
    label: 'Ritmo regular',
    patterns: [/ritmo\s*regular/, /\bregular\b/],
    test: (r, blob) =>
      r.defaultParams.rrRegularity < 0.08 &&
      (blob.includes('regular') || blob.includes('constante')),
    boost: 8,
  },
  {
    label: 'PR corto (< 120 ms)',
    patterns: [/pr\s*corto/, /intervalo\s*pr\s*corto/],
    test: (r, blob) =>
      (r.defaultParams.pWaveMv > 0.01 && r.defaultParams.prIntervalMs < 120) ||
      (r.id !== 'mahaim_preexcitation' && (blob.includes('pr corto') || blob.includes('pr < 120 ms'))),
    boost: 10,
  },
  {
    label: 'PR largo / prolongado (> 200 ms)',
    patterns: [/pr\s*(largo|prolongado)/, /bloqueo\s*av/],
    test: (r, blob) =>
      r.defaultParams.prIntervalMs > 200 ||
      r.megaCategory === 'bloqueos_av' ||
      blob.includes('pr prolongado') ||
      blob.includes('> 200 ms'),
    boost: 10,
  },
  {
    label: 'Onda delta / Preexcitación',
    patterns: [/onda\s*delta/, /\bdelta\b/, /preexcitacion/, /wpw/, /wolff/, /\bfbi\b/],
    test: (r, blob) =>
      r.id === 'wpw' ||
      r.id === 'wpw_afib' ||
      (r.id !== 'lgl_syndrome' &&
        r.id !== 'physiological_short_pr' &&
        (blob.includes('onda delta') || blob.includes('preexcitacion'))),
    boost: 14,
  },
  {
    label: 'Ausencia o alteración de ondas P',
    patterns: [/sin\s*ondas?\s*p/, /ausencia\s*de\s*(ondas?\s*)?p/, /ondas?\s*p\s*ausentes?/],
    test: (r, blob) =>
      r.defaultParams.pWaveMv <= 0.02 ||
      blob.includes('ausente') ||
      blob.includes('sin onda p') ||
      blob.includes('disociad'),
    boost: 10,
  },
  {
    label: 'Ondas F en diente de sierra',
    patterns: [/ondas?\s*f\b/, /diente\s*de\s*sierra/, /flutter/],
    test: (r, blob) => r.id === 'aflutter' || r.id === 'aflutter_variable' || r.id === 'aflutter_atypical' || blob.includes('diente de sierra'),
    boost: 14,
  },
  {
    label: 'Elevación del segmento ST',
    patterns: [/elevacion\s*(del\s*)?st/, /supradesnivel\s*(del\s*)?st/, /stemi/, /iamcest/, /scacest/, /sgarbossa/, /brugada/, /pericarditis/, /dressler/, /helmet/, /casco\s*prusiano/],
    test: (r, blob) =>
      r.defaultParams.stDeviationMv >= 0.12 ||
      r.id === 'sgarbossa_lbbb' ||
      r.id === 'brugada_type1' ||
      r.id === 'brugada_type2' ||
      r.id === 'brugada_phenocopy' ||
      r.id === 'lmca_avr_pattern' ||
      r.id === 'spiked_helmet_sign' ||
      r.id === 'myopericarditis' ||
      r.id === 'dressler_syndrome' ||
      r.id === 'ventricular_aneurysm_inferior' ||
      r.id === 'stemi_circumflex_lateral' ||
      r.id === 'stemi_biventricular' ||
      blob.includes('elevacion') ||
      blob.includes('supradesnivel'),
    boost: 11,
  },
  {
    label: 'Descenso del segmento ST',
    patterns: [/descenso\s*(del\s*)?st/, /infradesnivel\s*(del\s*)?st/, /depresion\s*(del\s*)?st/, /scasest/, /subendocardic/, /tronco\s*comun/],
    test: (r, blob) =>
      r.defaultParams.stDeviationMv <= -0.08 ||
      r.id === 'lmca_avr_pattern' ||
      blob.includes('descenso') ||
      blob.includes('infradesnivel') ||
      blob.includes('cubeta'),
    boost: 11,
  },
  {
    label: 'Onda U prominente',
    patterns: [/onda\s*u\b/, /hipopotasemia/, /hipokalemia/, /andersen/, /tawil/, /lqt7/],
    test: (r, blob) =>
      r.id !== 'hypokalemia_flat_st_no_u' &&
      (r.id === 'hypokalemia' ||
        r.id === 'hypokalemia_flat_stt' ||
        r.id === 'hypokalemia_inverted_t' ||
        r.id === 'hypokalemia_severe' ||
        r.id === 'hypomagnesemia' ||
        r.id === 'andersen_tawil' ||
        blob.includes('onda u')),
    boost: 14,
  },
  {
    label: 'Hipopotasemia con ST plano sin onda U',
    patterns: [/sin\s*onda\s*u/, /hipopotasemia.*sin\s*(onda\s*)?u/, /hipokalemia.*sin\s*(onda\s*)?u/],
    test: (r) => r.id === 'hypokalemia_flat_st_no_u',
    boost: 28,
  },
  {
    label: 'Hipopotasemia con ST plano',
    patterns: [/st\s*plano/, /hipokalemia.*plano/, /hipopotasemia.*plano/],
    test: (r) => r.id === 'hypokalemia_flat_st_no_u' || r.id === 'hypokalemia_flat_stt',
    boost: 16,
  },
  {
    label: 'QT largo (> 460 ms)',
    patterns: [/qt\s*(largo|prolongado)/, /qtc\s*(largo|prolongado)/, /torsades/, /andersen/, /cerebral/],
    test: (r, blob) =>
      r.defaultParams.qtIntervalMs >= 470 ||
      r.id === 'long_qt' ||
      r.id === 'andersen_tawil' ||
      r.id === 'cerebral_t_waves' ||
      r.id === 'torsades' ||
      r.id === 'hypocalcemia' ||
      r.id === 'hypomagnesemia' ||
      r.id === 'tca_toxicity' ||
      blob.includes('qt prolongado'),
    boost: 12,
  },
  {
    label: 'QT corto (< 340 ms)',
    patterns: [/qt\s*corto/, /hipercalcemia/],
    test: (r, blob) => r.defaultParams.qtIntervalMs <= 320 || r.id === 'short_qt' || r.id === 'hypercalcemia',
    boost: 12,
  },
  {
    label: 'Espículas / Marcapasos',
    patterns: [/espicula/, /marcapaso/, /\baai\b/, /\bvvi\b/, /\bddd\b/, /\btrc\b/, /biventricular/, /captura/, /sensado/, /sobresensado/, /fusion/, /pseudofusion/, /errante/],
    test: (r) => r.id.startsWith('pacemaker') || r.id === 'wandering_pacemaker',
    boost: 14,
  },
  {
    label: 'Isquemia / Síndrome coronario',
    patterns: [
      /isquemia/,
      /infarto/,
      /coronari/,
      /wellens/,
      /de\s*winter/,
      /hiperagud/,
      /sgarbossa/,
      /tronco\s*comun/,
      /\bavr\b/,
      /prinzmetal/,
      /vasoespasm/,
      /sudafrica/,
      /lapida/,
      /tombston/,
      /anterolateral/,
      /inferolateral/,
      /inferoposterior/,
      /posterolateral/,
      /anterior\s*extenso/,
      /septal/,
      /infarto\s*auricular/,
      /\bliu\b/,
      /aslanger/,
      /apical/,
      /lateral\s*bajo/,
      /aneurisma/,
      /subagud/,
      /reperfusion/,
    ],
    test: (r, blob) => r.megaCategory === 'coronarios_isquemia' || blob.includes('isquemia'),
    boost: 11,
  },
  {
    label: 'Trastorno electrolítico / endocrino / fármaco / tóxico',
    patterns: [/hiperpotasemia/, /hiperkalemia/, /sinusoidal/, /sinusoide/, /sinoventricular/, /pre[\s-]*sinusoidal/, /hipopotasemia/, /hipercalcemia/, /hipocalcemia/, /hipomagnesemia/, /hipermagnesemia/, /acidosis/, /cetoacidosis/, /hipotermia/, /hipotiroidismo/, /mixedema/, /osborn/, /digital/, /digoxina/, /betabloqueant/, /calcioantagonista/, /triciclic/, /amitriptilina/, /bicarbonato/, /flecainida/, /cocaina/, /canales\s*de\s*sodio/],
    test: (r) => r.megaCategory === 'electrolitos_metabolicos' || r.id === 'bidirectional_vt' || r.id === 'cpvt',
    boost: 12,
  },
  {
    label: 'Hiperpotasemia pre-sinusoidal (sinusoide agudo / ritmo sinoventricular)',
    patterns: [/sinusoide\s*agudo/, /pre[\s-]*sinusoidal/, /presinusoidal/, /antes\s*de\s*la\s*onda\s*sinusoidal/, /sinoventricular/, /qrs\s*(?:muy\s*)?(?:ancho|ensanchado).*(?:onda\s*t|t\s*picuda)/],
    test: (r) => r.id === 'hyperkalemia_pre_sinusoidal' || r.id === 'hyperkalemia_sinoventricular',
    boost: 16,
  },
  {
    label: 'Aberrancia de Ashman / Fase 3 / Fase 4 / PAC aberrante / Fenómeno R-sobre-T',
    patterns: [/ashman/, /aberranci/, /aberrante/, /fase\s*3/, /fase\s*4/, /largo[\s-]+corto/, /r[\s-]+sobre[\s-]+t/, /r[\s-]+on[\s-]+t/],
    test: (r) =>
      r.id === 'ashman_phenomenon' ||
      r.id === 'phase3_aberrancy' ||
      r.id === 'phase4_aberrancy' ||
      r.id === 'pac_aberrant_rbbb' ||
      r.id === 'pvc_r_on_t',
    boost: 14,
  },
  {
    label: 'Bajo voltaje / Variante juvenil / Disociación AV',
    patterns: [/bajo\s*voltaje/, /microvoltaje/, /amiloidosis/, /taponamiento/, /juvenil/, /isorr[ií]tmic/, /disociacion\s*av/, /interpolad/, /tap\s*con\s*bloqueo/, /anteroseptal/],
    test: (r) =>
      r.id === 'low_voltage_qrs' ||
      r.id === 'low_voltage_limb' ||
      r.id === 'amyloidosis_low_voltage' ||
      r.id === 'juvenile_t_wave' ||
      r.id === 'av_dissociation_isorhythmic' ||
      r.id === 'interpolated_pvc' ||
      r.id === 'pat_with_block' ||
      r.id === 'stemi_anteroseptal',
    boost: 14,
  },
  {
    label: 'Ondas T aplanadas / Variantes cotidianas / EPOC',
    patterns: [
      /ondas?\s*t\s*aplanad/,
      /ondas?\s*aplanad/,
      /linea\s*plana\s*st/,
      /st[\s-]*t\s*plan/,
      /inespec[ií]fic/,
      /pobre\s*progresion/,
      /q\s*aislada/,
      /\bepoc\b/,
      /enfisema/,
      /patron\s*masculino/,
      /transicion\s*precoz/,
      /rotacion\s*antihoraria/,
      /t\s*b[ií]fida/,
      /t\s*mellada/,
      /p[\s-]+sobre[\s-]+t/,
      /p[\s-]+on[\s-]+t/,
      /bigeminismo\s*auricular/,
      /trigeminismo\s*auricular/,
      /colocacion\s*alta/,
      /2\.\s*eic/,
    ],
    test: (r) =>
      r.id === 'nonspecific_st_t' ||
      r.id === 'hypokalemia_flat_stt' ||
      r.id === 'hypokalemia_flat_st_no_u' ||
      r.id === 'hypothyroidism' ||
      r.id === 'poor_r_progression' ||
      r.id === 'isolated_q3' ||
      r.id === 'copd_emphysema' ||
      r.id === 'normal_male_pattern' ||
      r.id === 'early_precordial_transition' ||
      r.id === 'bifid_notched_t_wave' ||
      r.id === 'isolated_t_inversion_diii_avl' ||
      r.id === 'sinus_tachy_p_on_t' ||
      r.id === 'atrial_bigeminy' ||
      r.id === 'atrial_trigeminy' ||
      r.id === 'high_v1_v2_misplacement' ||
      r.id === 'physiological_short_pr',
    boost: 16,
  },
  {
    label: 'Síndrome de Lown-Ganong-Levine (PR corto sin onda delta)',
    patterns: [/lown/, /ganong/, /levine/, /\blgl\b/, /\bjames\b/, /sin\s*(onda\s*)?delta/],
    test: (r) => r.id === 'lgl_syndrome',
    boost: 16,
  },
  {
    label: 'Síndrome de Bayés / Bloqueo interauricular (Bachmann)',
    patterns: [/bayes/, /interauricular/, /bachmann/],
    test: (r) => r.id === 'bayes_syndrome' || r.id === 'interatrial_block_partial',
    boost: 16,
  },
  {
    label: 'Taquicardia de Coumel / PJRT y TRAV antidrómica',
    patterns: [/coumel/, /\bpjrt\b/, /reciprocante/, /antidromic/, /rp\s*largo/, /mahaim/, /atriofascicular/],
    test: (r) => r.id === 'pjrt_coumel' || r.id === 'avrt_antidromic' || r.id === 'mahaim_preexcitation',
    boost: 16,
  },
  {
    label: 'TV Idiopática (Belhassen / Tracto de salida VD)',
    patterns: [/belhassen/, /fascicular/, /verapamil/, /tracto\s*de\s*salida/, /\btsvd\b/, /\brvot\b/],
    test: (r) => r.id === 'vt_fascicular_verapamil' || r.id === 'vt_outflow_tract',
    boost: 16,
  },
  {
    label: 'Pericarditis (estadios I–IV), Miopericarditis y Signo del Casco Prusiano',
    patterns: [/pericarditis/, /spodick/, /miopericarditis/, /helmet/, /casco\s*prusiano/, /pickelhaube/],
    test: (r) =>
      r.id === 'pericarditis' ||
      r.id === 'pericarditis_stage2' ||
      r.id === 'pericarditis_stage3' ||
      r.id === 'pericarditis_stage4' ||
      r.id === 'myopericarditis' ||
      r.id === 'spiked_helmet_sign',
    boost: 16,
  },
  {
    label: 'Síndrome de Haïssaguerre (Repolarización precoz maligna)',
    patterns: [/haissaguerre/, /repolarizacion\s*(precoz\s*)?maligna/],
    test: (r) => r.id === 'haissaguerre_syndrome',
    boost: 16,
  },
  {
    label: 'Síndrome de Kounis (SCA / vasoespasmo alérgico)',
    patterns: [/kounis/, /anafilax/, /alergi/],
    test: (r) => r.id === 'kounis_syndrome',
    boost: 16,
  },
  {
    label: 'Síndrome Neurocardíaco (Ondas T cerebrales / HSA)',
    patterns: [/t\s*cerebral/, /neurocard/, /subaracnoidea/, /\bhsa\b/],
    test: (r) => r.id === 'cerebral_t_waves',
    boost: 16,
  },
  {
    label: 'Síndromes Especiales (Frederick, Double Fire, Cabrera/Chapman, Memoria Cardíaca, Chagas, Ebstein, Katz-Wachtel)',
    patterns: [/frederick/, /double\s*fire/, /cabrera/, /chapman/, /chatterjee/, /memoria\s*cardiaca/, /chagas/, /ebstein/, /himalaya/, /katz[\s-]*wachtel/, /biventricular/, /cpvt/, /runaway/, /\bpmt\b/],
    test: (r) =>
      r.id === 'frederick_syndrome' ||
      r.id === 'dual_av_nodal_double_fire' ||
      r.id === 'cabrera_chapman_lbbb' ||
      r.id === 'cardiac_memory' ||
      r.id === 'chagas_cardiomyopathy' ||
      r.id === 'ebstein_anomaly' ||
      r.id === 'katz_wachtel' ||
      r.id === 'stemi_biventricular' ||
      r.id === 'cpvt' ||
      r.id === 'pacemaker_pmt' ||
      r.id === 'pacemaker_runaway',
    boost: 16,
  },
  {
    label: 'Ritmos de Alto Voltaje Extremo (Yamaguchi, Pompe, Estenosis Aórtica, Atleta, HVD Extrema, Katz-Wachtel)',
    patterns: [
      /alto\s*voltaje/,
      /voltajes?\s*(alt|extremo|gigant)/,
      /yamaguchi/,
      /pompe/,
      /glucogenosis/,
      /atleta/,
      /deportista/,
      /sokolow/,
      /estenosis\s*aortic/,
      /hipertension\s*pulmonar/,
      /mch\s*apical/,
    ],
    test: (r) =>
      r.id === 'hcm_apical' ||
      r.id === 'lvh_extreme_voltage' ||
      r.id === 'pompe_disease' ||
      r.id === 'athlete_high_voltage' ||
      r.id === 'rvh_extreme' ||
      r.id === 'katz_wachtel' ||
      r.id === 'lvh_strain' ||
      r.id === 'hcm_septal',
    boost: 18,
  },
  {
    label: 'Artefacto, dextrocardia o error técnico',
    patterns: [/artefacto/, /electrodo/, /inversion/, /60\s*hz/, /temblor/, /suelto/, /dextrocardia/, /situs\s*inversus/, /plana\s*en\s*ii/, /la[\s-]*ll/, /ra[\s-]*rl/],
    test: (r) => r.megaCategory === 'artefactos_simulaciones' || r.id === 'dextrocardia',
    boost: 14,
  },
  {
    label: 'SCACEST con morfología cóncava, recta, meseta, punto J alto, convexa o elevación mínima',
    patterns: [/concav/, /rect[oa]/, /meseta/, /convex/, /punto\s*j/, /elevacion\s*minim/, /sutil/, /limitrof/],
    test: (r) =>
      r.id === 'stemi_anterior_concave' ||
      r.id === 'stemi_anterior_straight' ||
      r.id === 'stemi_high_j_straight' ||
      r.id === 'stemi_high_j_plateau' ||
      r.id === 'stemi_high_j_concave' ||
      r.id === 'stemi_high_j_convex' ||
      r.id === 'stemi_anterior_minimal' ||
      r.id === 'stemi_inferior_concave' ||
      r.id === 'stemi_inferior_straight' ||
      r.id === 'stemi_inferior_high_j_plateau' ||
      r.id === 'stemi_inferior_high_j_convex' ||
      r.id === 'stemi_inferior_minimal',
    boost: 16,
  },
  {
    label: 'Taquicardia (> 100 lpm)',
    patterns: [/taquicardia/, /frecuencia\s*rapida/, /rapido/],
    test: (r) => r.defaultParams.heartRate > 100,
    boost: 7,
  },
  {
    label: 'Bradicardia (< 60 lpm)',
    patterns: [/bradicardia/, /frecuencia\s*lenta/, /lento/, /escape/, /pausa/, /bloqueada/],
    test: (r) => (r.defaultParams.heartRate > 0 && r.defaultParams.heartRate < 60) || r.id === 'blocked_pac' || r.id === 'blocked_atrial_bigeminy' || r.id === 'avb_2_2to1' || r.id === 'pacemaker_oversensing',
    boost: 7,
  },
  {
    label: 'SCASEST sutil: T aplanada y Pseudonormalización de T',
    patterns: [/scasest\s*aplanad/, /t\s*aplanad.*scasest/, /scasest.*t\s*aplanad/, /pseudonormalizacion/, /pseudonormal/, /t\s*pseudonormal/, /scasest\s*sutil/],
    test: (r) => r.id === 'nstemi_flat_t' || r.id === 'nstemi_t_pseudonormalization',
    boost: 26,
  },
  {
    label: 'ST ascendente rápido en taquicardia (J-depression fisiológica)',
    patterns: [/descenso\s*ascendente/, /upsloping/, /j[\s-]*depression/, /pendiente\s*ascendente/, /taquicardia.*st\s*ascendente/],
    test: (r) => r.id === 'tachycardia_upsloping_st',
    boost: 26,
  },
  {
    label: 'Bigeminismo auricular bloqueado (Pseudo-bradicardia)',
    patterns: [/bigeminismo\s*auricular\s*bloqueado/, /pseudo[\s-]*bradicardia/, /pseudobradicardia/, /extrasistole\s*bloquead.*bigeminismo/],
    test: (r) => r.id === 'blocked_atrial_bigeminy',
    boost: 26,
  },
  {
    label: 'BAV de 1.º grado extremo con P sobre T (PR > 300 ms)',
    patterns: [/bav\s*(de\s*)?1\.?\s*(er|o)?\s*grado\s*extremo/, /pr\s*(>|mayor)\s*300/, /pr\s*extremo/, /p[\s-]+sobre[\s-]+t.*bav/],
    test: (r) => r.id === 'avb1_extreme_p_on_t',
    boost: 26,
  },
  {
    label: 'Intercambio de electrodos precordiales V2 ↔ V4 / V1 ↔ V2 y Mason-Likar',
    patterns: [/intercambio\s*precordial/, /v2\s*(y|e|↔|-|<->)?\s*v4/, /v1\s*(y|e|↔|-|<->)?\s*v2/, /mason[\s-]*likar/, /electrodos?\s*precordial/],
    test: (r) => r.id === 'precordial_v2_v4_swap' || r.id === 'precordial_v1_v2_swap' || r.id === 'mason_likar_limb_shift',
    boost: 26,
  },
  {
    label: 'Errores de calibración (50 mm/s, 5 mm/mV, 20 mm/mV) y oscilación basal',
    patterns: [/50\s*mm\/?s/, /5\s*mm\/?mv/, /20\s*mm\/?mv/, /calibracion/, /ganancia/, /velocidad\s*(del\s*)?papel/, /oscilacion\s*(de\s*linea\s*)?basal/, /baseline\s*wander/],
    test: (r) =>
      r.id === 'calibration_error_50mms' ||
      r.id === 'calibration_error_gain_half' ||
      r.id === 'calibration_error_gain_double' ||
      r.id === 'artifact_baseline_wander',
    boost: 26,
  },
  {
    label: 'ECG cotidiano fisiológico y fármacos (betabloqueante, pediátrico, embarazo, obesidad, QT por fármaco)',
    patterns: [/betabloqueant/, /pediatric/, /nino/, /embaraz/, /gestacion/, /obesidad/, /cuadrigeminismo/, /parasistolia/, /biauricular/, /s1s2s3/, /rotacion\s*horaria/, /hvi.*voltaje/, /solo\s*voltaje/, /pausa\s*post[\s-]*conversion/, /frecuencia[\s-]*dependiente/],
    test: (r) =>
      r.id === 'beta_blocker_therapeutic' ||
      r.id === 'pediatric_sinus_baseline' ||
      r.id === 'pregnancy_physiological_ecg' ||
      r.id === 'obesity_horizontal_axis' ||
      r.id === 'atrial_quadrigeminy' ||
      r.id === 'afib_post_conversion_pause' ||
      r.id === 'ventricular_quadrigeminy' ||
      r.id === 'ventricular_parasystole' ||
      r.id === 'bifascicular_rbbb_lpfb' ||
      r.id === 'rate_dependent_lbbb' ||
      r.id === 'lvh_voltage_only' ||
      r.id === 'biauricular_enlargement' ||
      r.id === 's1s2s3_pattern' ||
      r.id === 'clockwise_rotation_isolated' ||
      r.id === 'drug_induced_mild_lqt',
    boost: 24,
  },
];

function buildSearchableBlob(r: RhythmDefinition): string {
  const sheet = r.clinicalSheet;
  return normalizeTextForSearch(
    [
      r.name,
      r.category,
      r.subcategory ?? '',
      r.rateRange,
      r.regularity,
      r.pWaves,
      r.prInterval,
      r.qrsComplex,
      ...r.characteristics,
      r.physiologicalExplanation,
      r.clinicalRelevance,
      r.guidelineReference,
      sheet?.classification ?? '',
      sheet?.definition ?? '',
      sheet?.stSegment ?? '',
      sheet?.tWave ?? '',
      sheet?.qtInterval ?? '',
      sheet?.characteristicMorphology ?? '',
      ...(sheet?.diagnosticCriteria ?? []),
      ...(sheet?.commonCauses ?? []),
      ...(sheet?.subtypes ?? []),
    ].join(' ')
  );
}

export function buildDifferentialComparison(
  rhythm: RhythmDefinition,
  catalog: RhythmDefinition[]
): string {
  const related = rhythm.clinicalSheet?.relatedRhythmIds ?? [];
  if (related.length > 0) {
    const names = related
      .map((id) => catalog.find((item) => item.id === id)?.name)
      .filter((n): n is string => Boolean(n));
    if (names.length > 0) {
      return `Diferenciar frente a ${names.slice(0, 3).join(', ')} evaluando relación P:QRS, duración QRS y derivaciones óptimas (${(rhythm.clinicalSheet?.bestLeads ?? ['II']).join(', ')}).`;
    }
  }
  if (rhythm.differentialDiagnosis.length > 0) {
    return `Diagnóstico diferencial clave: ${rhythm.differentialDiagnosis.slice(0, 3).join('; ')}.`;
  }
  return rhythm.clinicalRelevance;
}

export function searchRhythmsSmart(
  query: string,
  catalog: RhythmDefinition[]
): RhythmSearchHit[] {
  const raw = query.trim();
  if (!raw) {
    return catalog.map((rhythm) => ({
      rhythm,
      score: 1,
      matchedReasons: [],
      clinicalComparisonNote: buildDifferentialComparison(rhythm, catalog),
    }));
  }

  const normQuery = normalizeTextForSearch(raw);
  const activeMatchers = CLINICAL_CRITERIA.filter((criterion) =>
    criterion.patterns.some((pat) => pat.test(normQuery))
  );

  const stopWords = new Set([
    'con', 'sin', 'del', 'los', 'las', 'una', 'uno', 'para', 'por', 'que', 'como', 'entre', 'y', 'o', 'de', 'el', 'la', 'en',
  ]);
  const tokens = normQuery
    .split(/\s+/)
    .map((t) => t.replace(/[^\w]/g, ''))
    .filter((t) => t.length >= 2 && !stopWords.has(t));

  const hits: RhythmSearchHit[] = [];

  for (const rhythm of catalog) {
    const blob = buildSearchableBlob(rhythm);
    const normName = normalizeTextForSearch(rhythm.name);
    let score = 0;
    const matchedReasons: string[] = [];

    if (normName === normQuery) {
      score += 32;
      matchedReasons.push('Coincidencia exacta en nombre');
    } else if (normName.startsWith(normQuery)) {
      score += 29;
      matchedReasons.push('Coincidencia directa al inicio del nombre');
    } else if (normName.includes(normQuery)) {
      score += 24;
      matchedReasons.push('Coincidencia directa en nombre');
    } else if (blob.includes(normQuery)) {
      score += 12;
      matchedReasons.push('Frase clínica presente en ficha');
    }

    let matchedCriteriaCount = 0;
    for (const criterion of activeMatchers) {
      if (criterion.test(rhythm, blob)) {
        matchedCriteriaCount++;
        score += criterion.boost;
        matchedReasons.push(criterion.label);
      }
    }

    // Bonus when all requested clinical criteria match simultaneously (e.g. "QRS ancho y ritmo irregular")
    if (activeMatchers.length >= 2 && matchedCriteriaCount === activeMatchers.length) {
      score += 18;
    }

    let tokenHits = 0;
    for (const tok of tokens) {
      if (normName.includes(tok)) {
        score += 6;
        tokenHits++;
      } else if (blob.includes(tok)) {
        score += 2;
        tokenHits++;
      }
    }
    if (tokens.length > 0 && tokenHits === tokens.length) {
      score += 5;
    }

    // If structured criteria were clearly requested and none matched, skip weak incidental hits
    if (activeMatchers.length >= 2 && matchedCriteriaCount === 0 && !normName.includes(normQuery)) {
      continue;
    }

    if (rhythm.id === 'wpw' && activeMatchers.some((m) => m.label.includes('Onda delta')) && activeMatchers.some((m) => m.label.includes('PR corto'))) {
      score += 10;
    }

    if (score > 0) {
      hits.push({
        rhythm,
        score,
        matchedReasons: Array.from(new Set(matchedReasons)),
        clinicalComparisonNote: buildDifferentialComparison(rhythm, catalog),
      });
    }
  }

  return hits.sort(
    (a, b) =>
      b.score - a.score ||
      a.rhythm.name.length - b.rhythm.name.length ||
      a.rhythm.name.localeCompare(b.rhythm.name)
  );
}
