# Auditoría de Morfología ECG-Master

- **Fecha**: 2026-12-09T03:13:25.118Z
- **Ventana analizada**: 10 s × 12 derivaciones @ 500 Hz
- **Total ECG auditados**: 1200
- **Aprobados**: 891 (con warnings: 1)
- **Fallidos**: 309 (483 hallazgos de error, 12 warnings)
- **Cobertura de especificación**: 10 ritmos con especificación morfológica / 190 ritmos marcados "sin especificación morfológica" (solo reglas comunes)

## Resumen de fallos agrupados por `RhythmId` (ordenados de mayor a menor)

| RhythmId | Estado Spec | Auditados | ECG Fallidos | Errores | Warnings |
| --- | --- | ---: | ---: | ---: | ---: |
| `wpw` | sin especificación morfológica | 10 | 10 | 28 | 0 |
| `avb_3` | especificada | 10 | 10 | 20 | 0 |
| `stemi_extensive_anterior` | sin especificación morfológica | 10 | 10 | 15 | 0 |
| `avrt` | especificada | 9 | 9 | 17 | 9 |
| `vt_fascicular_verapamil` | sin especificación morfológica | 10 | 9 | 9 | 0 |
| `spiked_helmet_sign` | sin especificación morfológica | 8 | 8 | 22 | 0 |
| `myopericarditis` | sin especificación morfológica | 8 | 8 | 15 | 0 |
| `mahaim_preexcitation` | sin especificación morfológica | 8 | 8 | 14 | 0 |
| `vt_mono` | especificada | 27 | 8 | 10 | 0 |
| `vt_poly` | sin especificación morfológica | 12 | 8 | 10 | 0 |
| `lbbb` | sin especificación morfológica | 8 | 8 | 10 | 0 |
| `hypokalemia` | sin especificación morfológica | 9 | 8 | 10 | 0 |
| `atrial_infarction` | sin especificación morfológica | 8 | 8 | 8 | 0 |
| `bidirectional_vt` | sin especificación morfológica | 7 | 7 | 9 | 0 |
| `sick_sinus_tachy_brady` | sin especificación morfológica | 6 | 6 | 12 | 0 |
| `hyperkalemia_sine_wave` | sin especificación morfológica | 6 | 6 | 10 | 0 |
| `nsr` | especificada | 21 | 6 | 9 | 0 |
| `torsades` | sin especificación morfológica | 15 | 6 | 7 | 0 |
| `ivcd` | sin especificación morfológica | 6 | 6 | 7 | 0 |
| `vfib` | especificada | 17 | 6 | 6 | 0 |
| `subendocardial_ischemia` | sin especificación morfológica | 10 | 6 | 6 | 0 |
| `stemi_tombstone` | sin especificación morfológica | 5 | 5 | 10 | 0 |
| `sgarbossa_lbbb` | sin especificación morfológica | 5 | 5 | 9 | 0 |
| `afib` | especificada | 17 | 5 | 5 | 0 |
| `trifascicular_block` | sin especificación morfológica | 5 | 5 | 5 | 0 |
| `sodium_channel_blocker_toxicity` | sin especificación morfológica | 4 | 4 | 14 | 0 |
| `trifascicular_complete` | sin especificación morfológica | 4 | 4 | 11 | 0 |
| `tca_toxicity` | sin especificación morfológica | 6 | 4 | 10 | 0 |
| `avb_1` | sin especificación morfológica | 10 | 4 | 8 | 0 |
| `wpw_intermittent` | sin especificación morfológica | 4 | 4 | 8 | 0 |
| `aflutter` | especificada | 12 | 4 | 7 | 3 |
| `ventricular_aneurysm_inferior` | sin especificación morfológica | 4 | 4 | 7 | 0 |
| `s1q3t3` | sin especificación morfológica | 4 | 4 | 6 | 0 |
| `lbbb_incomplete` | sin especificación morfológica | 4 | 4 | 6 | 0 |
| `atrial_infarction_isolated` | sin especificación morfológica | 4 | 4 | 4 | 0 |
| `cabrera_chapman_lbbb` | sin especificación morfológica | 4 | 4 | 4 | 0 |
| `amyloidosis_low_voltage` | sin especificación morfológica | 3 | 3 | 7 | 0 |
| `pericarditis` | sin especificación morfológica | 5 | 3 | 6 | 0 |
| `pacemaker_ddd` | sin especificación morfológica | 3 | 3 | 6 | 0 |
| `lgl_syndrome` | sin especificación morfológica | 3 | 3 | 6 | 0 |
| `dressler_syndrome` | sin especificación morfológica | 4 | 3 | 6 | 0 |
| `sinus_tachy` | sin especificación morfológica | 15 | 3 | 4 | 0 |
| `stemi_anteroseptal` | sin especificación morfológica | 7 | 3 | 4 | 0 |
| `avb_2_advanced` | sin especificación morfológica | 7 | 3 | 3 | 0 |
| `hypothyroidism` | sin especificación morfológica | 3 | 3 | 3 | 0 |
| `asystole` | especificada | 9 | 3 | 3 | 0 |
| `ebstein_anomaly` | sin especificación morfológica | 3 | 3 | 3 | 0 |
| `pacemaker_runaway` | sin especificación morfológica | 4 | 3 | 3 | 0 |
| `lead_reversal_la_ll` | sin especificación morfológica | 3 | 3 | 3 | 0 |
| `pacemaker_crt` | sin especificación morfológica | 2 | 2 | 6 | 0 |
| `sick_sinus` | sin especificación morfológica | 2 | 2 | 4 | 0 |
| `low_voltage_limb` | sin especificación morfológica | 2 | 2 | 4 | 0 |
| `pericarditis_stage2` | sin especificación morfológica | 7 | 2 | 4 | 0 |
| `avnrt` | especificada | 13 | 2 | 2 | 0 |
| `stemi_anterolateral` | sin especificación morfológica | 5 | 2 | 2 | 0 |
| `stemi_lateral` | sin especificación morfológica | 5 | 2 | 2 | 0 |
| `stemi_high_lateral` | sin especificación morfológica | 6 | 2 | 2 | 0 |
| `hypomagnesemia` | sin especificación morfológica | 5 | 2 | 2 | 0 |
| `copd_emphysema` | sin especificación morfológica | 2 | 2 | 2 | 0 |
| `pacemaker_failure_capture` | sin especificación morfológica | 3 | 2 | 2 | 0 |
| `cpvt` | sin especificación morfológica | 4 | 2 | 2 | 0 |
| `pacemaker_pmt` | sin especificación morfológica | 4 | 2 | 2 | 0 |
| `old_q_inferior` | sin especificación morfológica | 3 | 1 | 2 | 0 |
| `electrical_alternans` | sin especificación morfológica | 4 | 1 | 2 | 0 |
| `phase3_aberrancy` | sin especificación morfológica | 4 | 1 | 2 | 0 |
| `ventricular_bigeminy` | sin especificación morfológica | 10 | 1 | 1 | 0 |
| `ventricular_couplet` | sin especificación morfológica | 12 | 1 | 1 | 0 |
| `wide_tachy` | sin especificación morfológica | 4 | 1 | 1 | 0 |
| `nsvt` | sin especificación morfológica | 7 | 1 | 1 | 0 |
| `avb_2_mobitz2` | sin especificación morfológica | 6 | 1 | 1 | 0 |
| `rbbb` | sin especificación morfológica | 6 | 1 | 1 | 0 |
| `lafb` | sin especificación morfológica | 4 | 1 | 1 | 0 |
| `nstemi` | sin especificación morfológica | 7 | 1 | 1 | 0 |
| `stemi_anterior` | sin especificación morfológica | 10 | 1 | 1 | 0 |
| `lvh_strain` | sin especificación morfológica | 7 | 1 | 1 | 0 |
| `lae` | sin especificación morfológica | 4 | 1 | 1 | 0 |
| `low_voltage_qrs` | sin especificación morfológica | 2 | 1 | 1 | 0 |
| `pacemaker` | sin especificación morfológica | 3 | 1 | 1 | 0 |
| `stemi_posterolateral` | sin especificación morfológica | 9 | 1 | 1 | 0 |
| `phase4_aberrancy` | sin especificación morfológica | 3 | 1 | 1 | 0 |
| `chagas_cardiomyopathy` | sin especificación morfológica | 4 | 1 | 1 | 0 |

## Detalle de fallos por `RhythmId`

### `wpw` — 10/10 fallidos (28 errores) · _sin especificación morfológica_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-245` | Patrón de Wolff-Parkinson-White Clásico (PR 100 ms + Onda Delta) | I, II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: none (presencia 0%, amp 0 mV); II: negative (presencia 8%, amp -0.041 mV); aVF: negative (presencia 15%, amp -0.104 mV) | 0.81 |
| `ECG-245` | Patrón de Wolff-Parkinson-White Clásico (PR 100 ms + Onda Delta) | aVR | P negative con presencia ≥ 65% en aVR | aVR: none (presencia 0%, amp 0 mV) | 0.76 |
| `ECG-246` | Síndrome de WPW Tipo A (Vía Lateral Izquierda, R Alta en V1) | I, II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: negative (presencia 46%, amp -0.211 mV); II: none (presencia 0%, amp 0 mV); aVF: none (presencia 0%, amp 0 mV) | 0.84 |
| `ECG-246` | Síndrome de WPW Tipo A (Vía Lateral Izquierda, R Alta en V1) | aVR | P negative con presencia ≥ 65% en aVR | aVR: none (presencia 0%, amp 0 mV) | 0.76 |
| `ECG-247` | Síndrome de WPW Tipo B (Vía Derecha, Delta Negativa en V1 / II–aVF) | I, II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: negative (presencia 8%, amp -0.411 mV); II: none (presencia 0%, amp 0 mV); aVF: negative (presencia 33%, amp -0.039 mV) | 0.83 |
| `ECG-247` | Síndrome de WPW Tipo B (Vía Derecha, Delta Negativa en V1 / II–aVF) | aVR | P negative con presencia ≥ 65% en aVR | aVR: positive (presencia 8%, amp 0.174 mV) | 1.00 |
| `ECG-247` | Síndrome de WPW Tipo B (Vía Derecha, Delta Negativa en V1 / II–aVF) | I, aVF | Eje desde I/aVF dentro de -32° ± 35° | Eje medido=-96.1° (esperado=-32°, Δ=64.1°, I=-0.089 mV, aVF=-0.717 mV) | 0.44 |
| `ECG-248` | Preexcitación Ventricular Sutil (PR 112 ms, QRS 118 ms) | I, II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: negative (presencia 8%, amp -0.074 mV); II: negative (presencia 8%, amp -0.116 mV); aVF: negative (presencia 8%, amp -0.075 mV) | 0.93 |
| `ECG-248` | Preexcitación Ventricular Sutil (PR 112 ms, QRS 118 ms) | aVR | P negative con presencia ≥ 65% en aVR | aVR: positive (presencia 8%, amp 0.096 mV) | 0.92 |
| `ECG-249` | Síndrome de WPW con Frecuencia Rápida Sinusal (108 lpm) | I, II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: negative (presencia 11%, amp -0.139 mV); II: none (presencia 0%, amp 0 mV); aVF: negative (presencia 6%, amp -0.037 mV) | 0.81 |
| `ECG-249` | Síndrome de WPW con Frecuencia Rápida Sinusal (108 lpm) | aVR | P negative con presencia ≥ 65% en aVR | aVR: none (presencia 0%, amp 0 mV) | 0.76 |
| `ECG-249` | Síndrome de WPW con Frecuencia Rápida Sinusal (108 lpm) | I, aVF | Eje desde I/aVF dentro de 45° ± 35° | Eje medido=97.3° (esperado=45°, Δ=52.3°, I=-0.134 mV, aVF=0.901 mV) | 0.98 |
| `ECG-249` | Síndrome de WPW con Frecuencia Rápida Sinusal (108 lpm) | aVL | Amplitud ≤ 5.5 mV, Einthoven/Goldberger coherentes y polaridad frontal acorde al eje | aVL positiva (+0.219 mV) imposible con eje 97.3° (Δ=127.3°) | 0.98 |
| `ECG-250` | Preexcitación Ventricular Marcada con Onda Delta Prominente (QRS 152 ms) | I, II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: negative (presencia 9%, amp -0.44 mV); II: negative (presencia 9%, amp -0.311 mV); aVF: negative (presencia 9%, amp -0.101 mV) | 1.00 |
| `ECG-250` | Preexcitación Ventricular Marcada con Onda Delta Prominente (QRS 152 ms) | aVR | P negative con presencia ≥ 65% en aVR | aVR: positive (presencia 9%, amp 0.371 mV) | 1.00 |
| `ECG-250` | Preexcitación Ventricular Marcada con Onda Delta Prominente (QRS 152 ms) | I, aVF | Eje desde I/aVF dentro de 24° ± 35° | Eje medido=111.7° (esperado=24°, Δ=87.7°, I=-0.122 mV, aVF=0.266 mV) | 0.97 |
| `ECG-250` | Preexcitación Ventricular Marcada con Onda Delta Prominente (QRS 152 ms) | III | Amplitud ≤ 5.5 mV, Einthoven/Goldberger coherentes y polaridad frontal acorde al eje | III negativa (-0.168 mV) imposible con eje 111.7° (Δ=8.3°) | 0.97 |
| `ECG-584` | Síndrome de Wolff-Parkinson-White (WPW) Tipo A Izquierdo (76 lpm) | I, II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: none (presencia 0%, amp 0 mV); II: none (presencia 0%, amp 0 mV); aVF: none (presencia 0%, amp 0 mV) | 0.76 |
| `ECG-584` | Síndrome de Wolff-Parkinson-White (WPW) Tipo A Izquierdo (76 lpm) | aVR | P negative con presencia ≥ 65% en aVR | aVR: none (presencia 0%, amp 0 mV) | 0.76 |
| `ECG-838` | Patrón de Wolff-Parkinson-White (WPW) Tipo A (Vía Lateral Izquierda · 78 lpm) | I, II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: negative (presencia 15%, amp -0.36 mV); II: none (presencia 0%, amp 0 mV); aVF: negative (presencia 15%, amp -0.07 mV) | 0.87 |
| `ECG-838` | Patrón de Wolff-Parkinson-White (WPW) Tipo A (Vía Lateral Izquierda · 78 lpm) | aVR | P negative con presencia ≥ 65% en aVR | aVR: none (presencia 0%, amp 0 mV) | 0.76 |
| `ECG-838` | Patrón de Wolff-Parkinson-White (WPW) Tipo A (Vía Lateral Izquierda · 78 lpm) | I, aVF | Eje desde I/aVF dentro de 44° ± 35° | Eje medido=96.7° (esperado=44°, Δ=52.7°, I=-0.115 mV, aVF=0.849 mV) | 0.98 |
| `ECG-838` | Patrón de Wolff-Parkinson-White (WPW) Tipo A (Vía Lateral Izquierda · 78 lpm) | aVL | Amplitud ≤ 5.5 mV, Einthoven/Goldberger coherentes y polaridad frontal acorde al eje | aVL positiva (+0.25 mV) imposible con eje 96.7° (Δ=126.7°) | 0.98 |
| `ECG-839` | Patrón de Wolff-Parkinson-White (WPW) Simulando Pseudoinfarto Inferior (70 lpm) | I, II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: none (presencia 0%, amp 0 mV); II: none (presencia 0%, amp 0 mV); aVF: negative (presencia 8%, amp -0.036 mV) | 0.74 |
| `ECG-839` | Patrón de Wolff-Parkinson-White (WPW) Simulando Pseudoinfarto Inferior (70 lpm) | aVR | P negative con presencia ≥ 65% en aVR | aVR: positive (presencia 8%, amp 0.164 mV) | 1.00 |
| `ECG-839` | Patrón de Wolff-Parkinson-White (WPW) Simulando Pseudoinfarto Inferior (70 lpm) | I, aVF | Eje desde I/aVF dentro de -32° ± 35° | Eje medido=-97.4° (esperado=-32°, Δ=65.4°, I=-0.104 mV, aVF=-0.689 mV) | 0.55 |
| `RHYTHM-wpw` | Patrón / Síndrome de Wolff-Parkinson-White (WPW) | I, II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: none (presencia 0%, amp 0 mV); II: none (presencia 0%, amp 0 mV); aVF: none (presencia 0%, amp 0 mV) | 0.76 |
| `RHYTHM-wpw` | Patrón / Síndrome de Wolff-Parkinson-White (WPW) | aVR | P negative con presencia ≥ 65% en aVR | aVR: none (presencia 0%, amp 0 mV) | 0.76 |

### `avb_3` — 10/10 fallidos (20 errores) · _especificada_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-216` | Bloqueo AV Completo (3.º Grado) con Escape Nodal Estrecho (44 lpm) | II | CV de intervalos PP ≤ 0.075 | ppCv=0.483 (P detectadas=9) | 1.00 |
| `ECG-217` | Bloqueo AV Completo con Escape Ventricular Ancho (32 lpm) | II | CV de intervalos PP ≤ 0.075 | ppCv=N/A (P detectadas=0) | 0.90 |
| `ECG-217` | Bloqueo AV Completo con Escape Ventricular Ancho (32 lpm) | II | RR regular (CV ≤ 0.075) y meanRR > meanPP | rrCv=N/A, meanRR=N/A ms, meanPP=N/A ms | 0.80 |
| `ECG-217` | Bloqueo AV Completo con Escape Ventricular Ancho (32 lpm) | II | Más P que QRS (P:QRS ≥ 1.05) | P=0, QRS=0, ratio=N/A | 0.80 |
| `ECG-217` | Bloqueo AV Completo con Escape Ventricular Ancho (32 lpm) | II | Sin relación fija PR (std PR ≥ 25 ms o disociación auriculoventricular) | PRs=[] ms, std=N/A ms, presencia PR=0% | 0.75 |
| `ECG-218` | Bloqueo AV Completo con Escape Nodal Lento (38 lpm) | II | CV de intervalos PP ≤ 0.075 | ppCv=0.261 (P detectadas=12) | 1.00 |
| `ECG-219` | Bloqueo AV Completo Congénito Bien Tolerado (52 lpm, QRS Estrecho) | II | RR regular (CV ≤ 0.075) y meanRR > meanPP | rrCv=0.008, meanRR=1156.8 ms, meanPP=2288 ms | 0.96 |
| `ECG-219` | Bloqueo AV Completo Congénito Bien Tolerado (52 lpm, QRS Estrecho) | II | Más P que QRS (P:QRS ≥ 1.05) | P=4, QRS=9, ratio=0.444 | 0.86 |
| `ECG-219` | Bloqueo AV Completo Congénito Bien Tolerado (52 lpm, QRS Estrecho) | II | Sin relación fija PR (std PR ≥ 25 ms o disociación auriculoventricular) | PRs=[] ms, std=N/A ms, presencia PR=0% | 0.76 |
| `ECG-220` | Bloqueo AV Completo con Escape Ventricular Muy Lento (25 lpm) | II | CV de intervalos PP ≤ 0.075 | ppCv=0.259 (P detectadas=11) | 1.00 |
| `ECG-488` | Bloqueo AV Completo con Inestabilidad Hemodinámica (Escape 28 lpm) | II | CV de intervalos PP ≤ 0.075 | ppCv=N/A (P detectadas=0) | 0.90 |
| `ECG-488` | Bloqueo AV Completo con Inestabilidad Hemodinámica (Escape 28 lpm) | II | RR regular (CV ≤ 0.075) y meanRR > meanPP | rrCv=N/A, meanRR=N/A ms, meanPP=N/A ms | 0.80 |
| `ECG-488` | Bloqueo AV Completo con Inestabilidad Hemodinámica (Escape 28 lpm) | II | Más P que QRS (P:QRS ≥ 1.05) | P=0, QRS=0, ratio=N/A | 0.80 |
| `ECG-488` | Bloqueo AV Completo con Inestabilidad Hemodinámica (Escape 28 lpm) | II | Sin relación fija PR (std PR ≥ 25 ms o disociación auriculoventricular) | PRs=[] ms, std=N/A ms, presencia PR=0% | 0.75 |
| `ECG-489` | Bloqueo AV Completo Inestable en IAM Inferior Agudo (Escape 34 lpm) | II | CV de intervalos PP ≤ 0.075 | ppCv=0.471 (P detectadas=10) | 1.00 |
| `ECG-827` | Bloqueo AV Completo (3.er Grado) con Escape de la Unión Estrecho (46 lpm) | II | CV de intervalos PP ≤ 0.075 | ppCv=0.317 (P detectadas=7) | 1.00 |
| `ECG-827` | Bloqueo AV Completo (3.er Grado) con Escape de la Unión Estrecho (46 lpm) | II | Más P que QRS (P:QRS ≥ 1.05) | P=7, QRS=8, ratio=0.875 | 0.99 |
| `ECG-827` | Bloqueo AV Completo (3.er Grado) con Escape de la Unión Estrecho (46 lpm) | II | Sin relación fija PR (std PR ≥ 25 ms o disociación auriculoventricular) | PRs=[270, 144] ms, std=N/A ms, presencia PR=25% | 1.00 |
| `ECG-828` | Bloqueo AV Completo Congénito en Adulto Joven Asintomático (44 lpm) | II | CV de intervalos PP ≤ 0.075 | ppCv=0.491 (P detectadas=9) | 1.00 |
| `RHYTHM-avb_3` | Bloqueo AV Completo (3.º Grado) | II | CV de intervalos PP ≤ 0.075 | ppCv=0.35 (P detectadas=9) | 1.00 |

### `stemi_extensive_anterior` — 10/10 fallidos (15 errores) · _sin especificación morfológica_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-597` | IAMCEST Anterior Extenso por Oclusión DA Proximal (104 lpm) | I, aVF | Eje desde I/aVF dentro de 28° ± 35° | Eje medido=-28.7° (esperado=28°, Δ=56.7°, I=1.051 mV, aVF=-0.498 mV) | 0.97 |
| `ECG-598` | IAMCEST Anterior Extenso con Taquicardia Pre-Shock (118 lpm) | aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 100%, amp 0.081 mV); II: positive (presencia 100%, amp 0.155 mV); aVF: biphasic (presencia 100%, amp 0.116 mV) | 0.96 |
| `ECG-598` | IAMCEST Anterior Extenso con Taquicardia Pre-Shock (118 lpm) | I, aVF | Eje desde I/aVF dentro de 18° ± 35° | Eje medido=-42° (esperado=18°, Δ=60°, I=1.175 mV, aVF=-0.915 mV) | 0.97 |
| `ECG-599` | IAMCEST Anterior Extenso en Fumador Joven (98 lpm) | I, aVF | Eje desde I/aVF dentro de 34° ± 35° | Eje medido=-12.9° (esperado=34°, Δ=46.9°, I=0.98 mV, aVF=-0.194 mV) | 0.98 |
| `ECG-600` | IAMCEST Anterior Extenso con Hemibloqueo Anterior (108 lpm) | II | Duración QRS < 120 ms | II: 148.6 ms | 0.90 |
| `ECG-601` | IAMCEST Anterior Extenso en Evolución Subaguda (92 lpm) | I, aVF | Eje desde I/aVF dentro de 22° ± 35° | Eje medido=-20.9° (esperado=22°, Δ=42.9°, I=1.115 mV, aVF=-0.368 mV) | 0.97 |
| `ECG-602` | IAMCEST Anterior Extenso vs Pericarditis: Clave Recíproca (100 lpm) | I, aVF | Eje desde I/aVF dentro de 32° ± 35° | Eje medido=-13.2° (esperado=32°, Δ=45.2°, I=1.031 mV, aVF=-0.209 mV) | 0.98 |
| `ECG-603` | IAMCEST Anterior Extenso Hiperagudo Pre-ICP (112 lpm) | aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 100%, amp 0.081 mV); II: positive (presencia 100%, amp 0.147 mV); aVF: biphasic (presencia 100%, amp 0.118 mV) | 0.96 |
| `ECG-603` | IAMCEST Anterior Extenso Hiperagudo Pre-ICP (112 lpm) | I, aVF | Eje desde I/aVF dentro de 26° ± 35° | Eje medido=-34.8° (esperado=26°, Δ=60.8°, I=1.086 mV, aVF=-0.653 mV) | 0.97 |
| `ECG-687` | IAMCEST Anterior Extenso Crítico con Shock Cardiogénico (122 lpm) | aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 100%, amp 0.082 mV); II: positive (presencia 100%, amp 0.154 mV); aVF: biphasic (presencia 100%, amp 0.113 mV) | 0.95 |
| `ECG-687` | IAMCEST Anterior Extenso Crítico con Shock Cardiogénico (122 lpm) | aVR | P negative con presencia ≥ 65% en aVR | aVR: negative (presencia 45%, amp -0.104 mV) | 1.00 |
| `ECG-687` | IAMCEST Anterior Extenso Crítico con Shock Cardiogénico (122 lpm) | I, aVF | Eje desde I/aVF dentro de 24° ± 35° | Eje medido=-42.7° (esperado=24°, Δ=66.7°, I=1.119 mV, aVF=-0.893 mV) | 0.97 |
| `ECG-687` | IAMCEST Anterior Extenso Crítico con Shock Cardiogénico (122 lpm) | II | Amplitud ≤ 5.5 mV, Einthoven/Goldberger coherentes y polaridad frontal acorde al eje | II positiva (+0.889 mV) imposible con eje -42.7° (Δ=102.7°) | 0.97 |
| `ECG-870` | IAMCEST Anterior Extenso (V1–V6, I, aVL) por Oclusión Proximal de DA (102 lpm) | I, aVF | Eje desde I/aVF dentro de 24° ± 35° | Eje medido=-19.3° (esperado=24°, Δ=43.3°, I=1.096 mV, aVF=-0.332 mV) | 0.97 |
| `RHYTHM-stemi_extensive_anterior` | IAMCEST Anterior Extenso (V1–V6, I y aVL) | I, aVF | Eje desde I/aVF dentro de 30° ± 35° | Eje medido=-27.5° (esperado=30°, Δ=57.5°, I=1.03 mV, aVF=-0.465 mV) | 0.97 |

### `avrt` — 9/9 fallidos (17 errores) · _especificada_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-081` | TRAV Ortodrómica por Vía Accesoria (190 lpm, RP > 70 ms) | II, aVF | P' negative con presencia ≥ 50% en II, III, aVF | II: negative (presencia 16%, amp -0.052 mV); III: negative (presencia 50%, amp -0.038 mV); aVF: negative (presencia 16%, amp -0.023 mV) | 0.76 |
| `ECG-081` | TRAV Ortodrómica por Vía Accesoria (190 lpm, RP > 70 ms) | II, V4, V5, V6 | Descenso ST ≤ -0.05 mV en J+60 ms a FC ≥ 150 lpm | II: 0.107 mV; V4: 0.186 mV; V5: 0.047 mV; V6: 0.046 mV | 0.58 |
| `ECG-082` | TRAV Ortodrómica Rápida con Alternancia Eléctrica (210 lpm) | II, III, aVF | P' negative con presencia ≥ 50% en II, III, aVF | II: biphasic (presencia 14%, amp -0.012 mV); III: negative (presencia 31%, amp -0.024 mV); aVF: biphasic (presencia 6%, amp -0.002 mV) | 0.76 |
| `ECG-082` | TRAV Ortodrómica Rápida con Alternancia Eléctrica (210 lpm) | II, V4, V5, V6 | Descenso ST ≤ -0.05 mV en J+60 ms a FC ≥ 150 lpm | II: 0.117 mV; V4: 0.204 mV; V5: 0.055 mV; V6: 0.053 mV | 0.57 |
| `ECG-083` | TRAV Ortodrómica Moderada con P' Retrógrada en Cara Inferior (164 lpm) | aVF | P' negative con presencia ≥ 50% en II, III, aVF | II: negative (presencia 78%, amp -0.046 mV); III: negative (presencia 67%, amp -0.038 mV); aVF: negative (presencia 44%, amp -0.039 mV) | 0.80 |
| `ECG-083` | TRAV Ortodrómica Moderada con P' Retrógrada en Cara Inferior (164 lpm) | II, V4, V5, V6 | Descenso ST ≤ -0.05 mV en J+60 ms a FC ≥ 150 lpm | II: 0.07 mV; V4: 0.155 mV; V5: 0.028 mV; V6: 0.023 mV | 0.84 |
| `ECG-535` | TRAV Ortodrómica por Haz Oculto Izquierdo (192 lpm) | III, aVF | P' negative con presencia ≥ 50% en II, III, aVF | II: negative (presencia 59%, amp -0.052 mV); III: negative (presencia 44%, amp -0.033 mV); aVF: negative (presencia 19%, amp -0.043 mV) | 0.77 |
| `ECG-535` | TRAV Ortodrómica por Haz Oculto Izquierdo (192 lpm) | II, V4, V5, V6 | Descenso ST ≤ -0.05 mV en J+60 ms a FC ≥ 150 lpm | II: 0.101 mV; V4: 0.175 mV; V5: 0.037 mV; V6: 0.035 mV | 0.58 |
| `ECG-536` | TRAV Ortodrómica con Alternancia Eléctrica del QRS (206 lpm) | II, III, aVF | P' negative con presencia ≥ 50% en II, III, aVF | II: negative (presencia 27%, amp 0 mV); III: negative (presencia 29%, amp -0.004 mV); aVF: biphasic (presencia 9%, amp 0.042 mV) | 0.79 |
| `ECG-536` | TRAV Ortodrómica con Alternancia Eléctrica del QRS (206 lpm) | II, V4, V5, V6 | Descenso ST ≤ -0.05 mV en J+60 ms a FC ≥ 150 lpm | II: 0.124 mV; V4: 0.203 mV; V5: 0.057 mV; V6: 0.055 mV | 0.57 |
| `ECG-537` | TRAV Ortodrómica en Portador de WPW Basal (174 lpm) | II, V4, V5, V6 | Descenso ST ≤ -0.05 mV en J+60 ms a FC ≥ 150 lpm | II: 0.066 mV; V4: 0.155 mV; V5: 0.026 mV; V6: 0.022 mV | 0.58 |
| `ECG-742` | TRAV Ortodrómica Paroxística por Vía Lateral Oculta (182 lpm) | II | P' negative con presencia ≥ 50% en II, III, aVF | II: negative (presencia 37%, amp -0.042 mV); III: negative (presencia 60%, amp -0.037 mV); aVF: negative (presencia 50%, amp -0.069 mV) | 0.84 |
| `ECG-742` | TRAV Ortodrómica Paroxística por Vía Lateral Oculta (182 lpm) | II, V4, V5, V6 | Descenso ST ≤ -0.05 mV en J+60 ms a FC ≥ 150 lpm | II: 0.11 mV; V4: 0.012 mV; V5: 0.078 mV; V6: 0 mV | 0.56 |
| `ECG-743` | TRAV Ortodrómica con Alternancia Eléctrica Funcional de QRS (196 lpm) | aVF | P' negative con presencia ≥ 50% en II, III, aVF | II: negative (presencia 64%, amp -0.082 mV); III: negative (presencia 73%, amp -0.038 mV); aVF: negative (presencia 39%, amp -0.065 mV) | 0.87 |
| `ECG-743` | TRAV Ortodrómica con Alternancia Eléctrica Funcional de QRS (196 lpm) | II, V4, V5, V6 | Descenso ST ≤ -0.05 mV en J+60 ms a FC ≥ 150 lpm | II: 0.044 mV; V4: -0.019 mV; V5: 0.103 mV; V6: 0.042 mV | 0.58 |
| `RHYTHM-avrt` | Taquicardia por Reentrada AV (TRAV) | III, aVF | P' negative con presencia ≥ 50% en II, III, aVF | II: negative (presencia 71%, amp -0.05 mV); III: negative (presencia 39%, amp -0.041 mV); aVF: negative (presencia 36%, amp -0.031 mV) | 0.78 |
| `RHYTHM-avrt` | Taquicardia por Reentrada AV (TRAV) | II, V4, V5, V6 | Descenso ST ≤ -0.05 mV en J+60 ms a FC ≥ 150 lpm | II: 0.084 mV; V4: 0.158 mV; V5: 0.029 mV; V6: 0.028 mV | 0.57 |

### `vt_fascicular_verapamil` — 9/10 fallidos (9 errores) · _sin especificación morfológica_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-546` | TV Fascicular Idiopática de Belhassen Clásica (164 lpm) | I, aVF | Eje desde I/aVF dentro de -68° ± 35° | Eje medido=-113.3° (esperado=-68°, Δ=45.3°, I=-0.343 mV, aVF=-0.69 mV) | 0.93 |
| `ECG-547` | TV Fascicular de Belhassen Inducida por Ejercicio (182 lpm) | I, aVF | Eje desde I/aVF dentro de -74° ± 35° | Eje medido=-116.7° (esperado=-74°, Δ=42.7°, I=-0.438 mV, aVF=-0.755 mV) | 0.94 |
| `ECG-548` | TV Fascicular de Belhassen Confundida con TSV Aberrada (152 lpm) | I, aVF | Eje desde I/aVF dentro de -58° ± 35° | Eje medido=-100.7° (esperado=-58°, Δ=42.7°, I=-0.137 mV, aVF=-0.63 mV) | 0.91 |
| `ECG-549` | TV Fascicular Posterior Izquierda Incesante (142 lpm) | I, aVF | Eje desde I/aVF dentro de -62° ± 35° | Eje medido=-103.4° (esperado=-62°, Δ=41.4°, I=-0.184 mV, aVF=-0.669 mV) | 0.92 |
| `ECG-551` | TV Fascicular de Belhassen de Alta Frecuencia (194 lpm) | I, aVF | Eje desde I/aVF dentro de -70° ± 35° | Eje medido=-114.7° (esperado=-70°, Δ=44.7°, I=-0.368 mV, aVF=-0.693 mV) | 0.93 |
| `ECG-552` | TV Fascicular Idiopática en Adolescente (172 lpm) | I, aVF | Eje desde I/aVF dentro de -60° ± 35° | Eje medido=-104.3° (esperado=-60°, Δ=44.3°, I=-0.203 mV, aVF=-0.69 mV) | 0.92 |
| `ECG-782` | TV Fascicular Posterior Idiopática (Belhassen · BRDHH + HBAI) (162 lpm) | I, aVF | Eje desde I/aVF dentro de -68° ± 35° | Eje medido=-111.2° (esperado=-68°, Δ=43.2°, I=-0.309 mV, aVF=-0.689 mV) | 0.93 |
| `ECG-808` | TV Fascicular Posterior en Adulto Joven sin Cardiopatía (182 lpm) | I, aVF | Eje desde I/aVF dentro de -62° ± 35° | Eje medido=-104.4° (esperado=-62°, Δ=42.4°, I=-0.192 mV, aVF=-0.647 mV) | 0.92 |
| `RHYTHM-vt_fascicular_verapamil` | TV Fascicular Idiopática (Belhassen / Sensible a Verapamilo) | I, aVF | Eje desde I/aVF dentro de -65° ± 35° | Eje medido=-109.9° (esperado=-65°, Δ=44.9°, I=-0.281 mV, aVF=-0.674 mV) | 0.92 |

### `spiked_helmet_sign` — 8/8 fallidos (22 errores) · _sin especificación morfológica_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-676` | Signo del Casco Prusiano (Spiked Helmet) en Shock Séptico Abdominal (116 lpm) | I, II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 5%, amp 0.155 mV); II: negative (presencia 100%, amp -0.082 mV); aVF: negative (presencia 53%, amp -0.108 mV) | 0.95 |
| `ECG-676` | Signo del Casco Prusiano (Spiked Helmet) en Shock Séptico Abdominal (116 lpm) | II | Duración QRS < 120 ms | II: 130.3 ms | 0.90 |
| `ECG-677` | Signo del Casco Prusiano en Neumotórax a Tensión / UCI (124 lpm) | I, II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 5%, amp 0.165 mV); II: negative (presencia 71%, amp -0.072 mV); aVF: negative (presencia 48%, amp -0.147 mV) | 0.91 |
| `ECG-677` | Signo del Casco Prusiano en Neumotórax a Tensión / UCI (124 lpm) | aVR | P negative con presencia ≥ 65% en aVR | aVR: positive (presencia 52%, amp 0.013 mV) | 0.70 |
| `ECG-677` | Signo del Casco Prusiano en Neumotórax a Tensión / UCI (124 lpm) | II | Duración QRS < 120 ms | II: 134.5 ms | 0.90 |
| `ECG-678` | Signo del Casco Prusiano en Hemorragia Intracraneal Crítica (108 lpm) | I, II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 56%, amp 0.142 mV); II: negative (presencia 94%, amp -0.106 mV); aVF: negative (presencia 83%, amp -0.101 mV) | 0.99 |
| `ECG-678` | Signo del Casco Prusiano en Hemorragia Intracraneal Crítica (108 lpm) | aVR | P negative con presencia ≥ 65% en aVR | aVR: biphasic (presencia 94%, amp 0.02 mV) | 0.77 |
| `ECG-678` | Signo del Casco Prusiano en Hemorragia Intracraneal Crítica (108 lpm) | II | Duración QRS < 120 ms | II: 120.8 ms | 0.90 |
| `ECG-678` | Signo del Casco Prusiano en Hemorragia Intracraneal Crítica (108 lpm) | aVL | Amplitud ≤ 5.5 mV, Einthoven/Goldberger coherentes y polaridad frontal acorde al eje | aVL negativa (-0.122 mV) imposible con eje 47.7° (Δ=77.7°) | 0.98 |
| `ECG-679` | Signo del Casco Prusiano Precordial en Distrés Respiratorio Grave (128 lpm) | I, II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 5%, amp 0.16 mV); II: negative (presencia 29%, amp -0.059 mV); aVF: negative (presencia 86%, amp -0.082 mV) | 0.87 |
| `ECG-679` | Signo del Casco Prusiano Precordial en Distrés Respiratorio Grave (128 lpm) | aVR | P negative con presencia ≥ 65% en aVR | aVR: positive (presencia 43%, amp 0.014 mV) | 0.71 |
| `ECG-679` | Signo del Casco Prusiano Precordial en Distrés Respiratorio Grave (128 lpm) | II | Duración QRS < 120 ms | II: 136.3 ms | 0.90 |
| `ECG-680` | Signo del Casco Prusiano en Perforación Gástrica y Peritonitis (112 lpm) | I, II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 16%, amp 0.14 mV); II: negative (presencia 100%, amp -0.094 mV); aVF: negative (presencia 84%, amp -0.094 mV) | 0.97 |
| `ECG-680` | Signo del Casco Prusiano en Perforación Gástrica y Peritonitis (112 lpm) | aVR | P negative con presencia ≥ 65% en aVR | aVR: biphasic (presencia 95%, amp 0 mV) | 0.74 |
| `ECG-680` | Signo del Casco Prusiano en Perforación Gástrica y Peritonitis (112 lpm) | II | Duración QRS < 120 ms | II: 126.1 ms | 0.90 |
| `ECG-686` | Emergencia Crítica UCI: Spiked Helmet Sign en Shock Séptico Refractario (132 lpm) | I, II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 5%, amp 0.162 mV); II: negative (presencia 18%, amp -0.089 mV); aVF: negative (presencia 68%, amp -0.061 mV) | 0.89 |
| `ECG-686` | Emergencia Crítica UCI: Spiked Helmet Sign en Shock Séptico Refractario (132 lpm) | aVR | P negative con presencia ≥ 65% en aVR | aVR: positive (presencia 55%, amp 0.031 mV) | 0.71 |
| `ECG-686` | Emergencia Crítica UCI: Spiked Helmet Sign en Shock Séptico Refractario (132 lpm) | II | Duración QRS < 120 ms | II: 129.8 ms | 0.90 |
| `ECG-966` | Signo del Casco Prusiano (Spiked Helmet Sign en Paciente Séptico UCI · 118 lpm) | I, II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 5%, amp 0.155 mV); II: negative (presencia 100%, amp -0.075 mV); aVF: negative (presencia 90%, amp -0.092 mV) | 0.94 |
| `ECG-966` | Signo del Casco Prusiano (Spiked Helmet Sign en Paciente Séptico UCI · 118 lpm) | II | Duración QRS < 120 ms | II: 126.8 ms | 0.90 |
| `RHYTHM-spiked_helmet_sign` | Signo del Casco Prusiano (Spiked Helmet Sign) | I, II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 5%, amp 0.155 mV); II: negative (presencia 100%, amp -0.081 mV); aVF: negative (presencia 53%, amp -0.108 mV) | 0.95 |
| `RHYTHM-spiked_helmet_sign` | Signo del Casco Prusiano (Spiked Helmet Sign) | II | Duración QRS < 120 ms | II: 130.3 ms | 0.90 |

### `myopericarditis` — 8/8 fallidos (15 errores) · _sin especificación morfológica_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-670` | Miopericarditis Aguda Post-Enterovirus con Troponina+ (106 lpm) | I, II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 11%, amp 0.134 mV); II: positive (presencia 11%, amp 0.211 mV); aVF: positive (presencia 12%, amp 0.144 mV) | 1.00 |
| `ECG-670` | Miopericarditis Aguda Post-Enterovirus con Troponina+ (106 lpm) | aVR | P negative con presencia ≥ 65% en aVR | aVR: negative (presencia 11%, amp -0.172 mV) | 1.00 |
| `ECG-671` | Miopericarditis Aguda en Deportista con Ectopia Ventricular (112 lpm) | I, II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 32%, amp 0.16 mV); II: positive (presencia 50%, amp 0.225 mV); aVF: positive (presencia 33%, amp 0.144 mV) | 1.00 |
| `ECG-671` | Miopericarditis Aguda en Deportista con Ectopia Ventricular (112 lpm) | aVR | P negative con presencia ≥ 65% en aVR | aVR: negative (presencia 39%, amp -0.187 mV) | 1.00 |
| `ECG-672` | Miopericarditis Post-Infección Respiratoria Simulando IAM (98 lpm) | I, II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 19%, amp 0.142 mV); II: positive (presencia 6%, amp 0.205 mV); aVF: positive (presencia 7%, amp 0.138 mV) | 1.00 |
| `ECG-672` | Miopericarditis Post-Infección Respiratoria Simulando IAM (98 lpm) | aVR | P negative con presencia ≥ 65% en aVR | aVR: negative (presencia 13%, amp -0.177 mV) | 1.00 |
| `ECG-673` | Miopericarditis Viral con Depresión Sutil del PR y ST Cóncavo (102 lpm) | I, II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 12%, amp 0.144 mV); II: positive (presencia 6%, amp 0.205 mV); aVF: positive (presencia 13%, amp 0.132 mV) | 1.00 |
| `ECG-673` | Miopericarditis Viral con Depresión Sutil del PR y ST Cóncavo (102 lpm) | aVR | P negative con presencia ≥ 65% en aVR | aVR: negative (presencia 6%, amp -0.169 mV) | 1.00 |
| `ECG-674` | Miopericarditis Autoinmune en Brote Sistémico (118 lpm) | aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 95%, amp 0.166 mV); II: positive (presencia 79%, amp 0.233 mV); aVF: positive (presencia 63%, amp 0.153 mV) | 1.00 |
| `ECG-675` | Miopericarditis Aguda con Atenuación Leve del Voltaje (94 lpm) | I, II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 56%, amp 0.148 mV); II: positive (presencia 31%, amp 0.197 mV); aVF: positive (presencia 40%, amp 0.129 mV) | 1.00 |
| `ECG-675` | Miopericarditis Aguda con Atenuación Leve del Voltaje (94 lpm) | aVR | P negative con presencia ≥ 65% en aVR | aVR: negative (presencia 25%, amp -0.168 mV) | 1.00 |
| `ECG-964` | Miopericarditis Aguda Post-Viral con Ectopia Ventricular (108 lpm) | I, II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 11%, amp 0.145 mV); II: positive (presencia 6%, amp 0.205 mV); aVF: positive (presencia 6%, amp 0.138 mV) | 1.00 |
| `ECG-964` | Miopericarditis Aguda Post-Viral con Ectopia Ventricular (108 lpm) | aVR | P negative con presencia ≥ 65% en aVR | aVR: negative (presencia 6%, amp -0.169 mV) | 1.00 |
| `RHYTHM-myopericarditis` | Miopericarditis Aguda (Pericarditis + Lesión Subepicárdica Miocárdica) | I, II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 11%, amp 0.134 mV); II: positive (presencia 11%, amp 0.211 mV); aVF: positive (presencia 12%, amp 0.144 mV) | 1.00 |
| `RHYTHM-myopericarditis` | Miopericarditis Aguda (Pericarditis + Lesión Subepicárdica Miocárdica) | aVR | P negative con presencia ≥ 65% en aVR | aVR: negative (presencia 11%, amp -0.172 mV) | 1.00 |

### `mahaim_preexcitation` — 8/8 fallidos (14 errores) · _sin especificación morfológica_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-577` | Preexcitación de Mahaim en Anomalía de Ebstein (76 lpm) | I, II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: biphasic (presencia 23%, amp 0.033 mV); II: biphasic (presencia 23%, amp 0.056 mV); aVF: biphasic (presencia 20%, amp 0.003 mV) | 0.90 |
| `ECG-577` | Preexcitación de Mahaim en Anomalía de Ebstein (76 lpm) | aVR | P negative con presencia ≥ 65% en aVR | aVR: negative (presencia 31%, amp -0.051 mV) | 0.97 |
| `ECG-578` | Preexcitación de Mahaim con PR Normal en Reposo (80 lpm) | II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 86%, amp 0.079 mV); II: positive (presencia 57%, amp 0.127 mV); aVF: none (presencia 0%, amp 0 mV) | 0.91 |
| `ECG-579` | Preexcitación de Mahaim con Ausencia de q Septal en I/V6 (72 lpm) | I, II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: negative (presencia 8%, amp -0.053 mV); II: negative (presencia 7%, amp -0.046 mV); aVF: none (presencia 0%, amp 0 mV) | 0.80 |
| `ECG-579` | Preexcitación de Mahaim con Ausencia de q Septal en I/V6 (72 lpm) | aVR | P negative con presencia ≥ 65% en aVR | aVR: positive (presencia 8%, amp 0.07 mV) | 0.97 |
| `ECG-580` | Preexcitación de Mahaim en Despistaje Deportivo (66 lpm) | aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 82%, amp 0.076 mV); II: positive (presencia 82%, amp 0.133 mV); aVF: positive (presencia 58%, amp 0.069 mV) | 0.96 |
| `ECG-581` | Preexcitación de Mahaim con Preexcitación Pronunciada (88 lpm) | I, II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: biphasic (presencia 13%, amp 0.002 mV); II: none (presencia 0%, amp 0 mV); aVF: negative (presencia 14%, amp -0.051 mV) | 0.84 |
| `ECG-581` | Preexcitación de Mahaim con Preexcitación Pronunciada (88 lpm) | aVR | P negative con presencia ≥ 65% en aVR | aVR: biphasic (presencia 27%, amp 0.104 mV) | 1.00 |
| `ECG-582` | Preexcitación de Mahaim con Eje Horizontal (84 lpm) | I, II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 29%, amp 0.047 mV); II: negative (presencia 21%, amp -0.055 mV); aVF: none (presencia 0%, amp 0 mV) | 0.88 |
| `ECG-582` | Preexcitación de Mahaim con Eje Horizontal (84 lpm) | aVR | P negative con presencia ≥ 65% en aVR | aVR: biphasic (presencia 36%, amp -0.034 mV) | 0.95 |
| `ECG-840` | Preexcitación por Fibras Atriofasciculares de Mahaim (PR Normal 146 ms) (76 lpm) | I, II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: biphasic (presencia 23%, amp 0.037 mV); II: biphasic (presencia 23%, amp 0.056 mV); aVF: negative (presencia 18%, amp -0.089 mV) | 0.92 |
| `ECG-840` | Preexcitación por Fibras Atriofasciculares de Mahaim (PR Normal 146 ms) (76 lpm) | aVR | P negative con presencia ≥ 65% en aVR | aVR: negative (presencia 31%, amp -0.056 mV) | 0.97 |
| `RHYTHM-mahaim_preexcitation` | Preexcitación por Fibras de Mahaim (Atriofascicular) | I, II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 31%, amp 0.047 mV); II: positive (presencia 46%, amp 0.086 mV); aVF: none (presencia 0%, amp 0 mV) | 0.92 |
| `RHYTHM-mahaim_preexcitation` | Preexcitación por Fibras de Mahaim (Atriofascicular) | aVR | P negative con presencia ≥ 65% en aVR | aVR: biphasic (presencia 23%, amp -0.039 mV) | 0.96 |

### `vt_mono` — 8/27 fallidos (10 errores) · _especificada_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-159` | Taquicardia Ventricular Monomórfica Lenta (124 lpm, "Slow VT") | II | CV de RR ≤ 0.075 | CV RR=0.215 (HR 136 lpm) | 0.96 |
| `ECG-223` | Disociación AV por Taquicardia Ventricular Lenta (118 lpm) | II | CV de RR ≤ 0.075 | CV RR=0.174 (HR 124 lpm) | 0.96 |
| `ECG-450` | Taquicardia Ventricular Sin Pulso Muy Rápida (228 lpm) | I, aVF | Eje desde I/aVF dentro de -68° ± 35° | Eje medido=-31.3° (esperado=-68°, Δ=36.7°, I=1.054 mV, aVF=-0.554 mV) | 0.88 |
| `ECG-451` | Taquicardia Ventricular Sin Pulso con QRS Muy Ancho (184 ms, 178 lpm) | aVR | Amplitud ≤ 5.5 mV, Einthoven/Goldberger coherentes y polaridad frontal acorde al eje | aVR negativa (-0.16 mV) imposible con eje -74.9° (Δ=75.1°) | 0.91 |
| `ECG-453` | Taquicardia Ventricular Sin Pulso de Baja Amplitud (0.72 mV, 188 lpm) | II | CV de RR ≤ 0.075 | CV RR=0.175 (HR 182 lpm) | 0.96 |
| `ECG-454` | Taquicardia Ventricular Sin Pulso en Post-IAM Agudo (212 lpm) | II | CV de RR ≤ 0.075 | CV RR=0.219 (HR 199 lpm) | 0.96 |
| `ECG-455` | Taquicardia Ventricular Sin Pulso Refractaria (218 lpm) | I, aVF | Eje desde I/aVF dentro de -64° ± 35° | Eje medido=-26° (esperado=-64°, Δ=38°, I=1.227 mV, aVF=-0.519 mV) | 0.83 |
| `ECG-455` | Taquicardia Ventricular Sin Pulso Refractaria (218 lpm) | aVR | Amplitud ≤ 5.5 mV, Einthoven/Goldberger coherentes y polaridad frontal acorde al eje | aVR positiva (+0.39 mV) imposible con eje -26° (Δ=124°) | 0.83 |
| `ECG-561` | TV Monomórfica Lenta bajo Amiodarona Oral (126 lpm) | II | CV de RR ≤ 0.075 | CV RR=N/A (HR N/A lpm) | 0.80 |
| `ECG-561` | TV Monomórfica Lenta bajo Amiodarona Oral (126 lpm) | II | FC > 100 lpm | FC=N/A lpm | 0.80 |

### `vt_poly` — 8/12 fallidos (10 errores) · _sin especificación morfológica_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-172` | Taquicardia Ventricular Polimórfica Muy Rápida (224 lpm) | I, aVF | Eje desde I/aVF dentro de -55° ± 35° | Eje medido=0° (esperado=-55°, Δ=55°, I=0.108 mV, aVF=0 mV) | 0.43 |
| `ECG-173` | Taquicardia Ventricular Polimórfica Lenta Inicial (148 lpm) | I, aVF | Eje desde I/aVF dentro de -30° ± 35° | Eje medido=23.2° (esperado=-30°, Δ=53.2°, I=0.062 mV, aVF=0.023 mV) | 0.85 |
| `ECG-174` | Taquicardia Ventricular Polimórfica Catecolaminérgica (196 lpm) | I, aVF | Eje desde I/aVF dentro de -20° ± 35° | Eje medido=34° (esperado=-20°, Δ=54°, I=0.264 mV, aVF=0.154 mV) | 0.42 |
| `ECG-458` | Taquicardia Ventricular Polimórfica Aguda en Tormenta Arrítmica (198 lpm) | I, aVF | Eje desde I/aVF dentro de -38° ± 35° | Eje medido=98.7° (esperado=-38°, Δ=136.7°, I=-0.017 mV, aVF=0.096 mV) | 0.85 |
| `ECG-458` | Taquicardia Ventricular Polimórfica Aguda en Tormenta Arrítmica (198 lpm) | aVL | Amplitud ≤ 5.5 mV, Einthoven/Goldberger coherentes y polaridad frontal acorde al eje | aVL positiva (+0.192 mV) imposible con eje 98.7° (Δ=128.7°) | 0.85 |
| `ECG-459` | Taquicardia Ventricular Polimórfica con Oscilación Caótica (230 lpm) | I, aVF | Eje desde I/aVF dentro de -54° ± 35° | Eje medido=48.6° (esperado=-54°, Δ=102.6°, I=0.106 mV, aVF=0.104 mV) | 0.28 |
| `ECG-564` | TV Polimórfica Isquémica Aguda sin QT Largo (196 lpm) | I, aVF | Eje medido coherente con eje esperado (22° ± 35°) | No se pudo determinar eje neto desde I (0.015 mV) y aVF (-0.023 mV) | 0.35 |
| `ECG-690` | TV Polimórfica Rápida Pre-Fibrilación Ventricular (210 lpm) | I, aVF | Eje desde I/aVF dentro de 38° ± 35° | Eje medido=-153.9° (esperado=38°, Δ=168.1°, I=-0.21 mV, aVF=-0.089 mV) | 0.61 |
| `RHYTHM-vt_poly` | Taquicardia Ventricular Polimórfica | I, aVF | Eje desde I/aVF dentro de 60° ± 35° | Eje medido=-163.2° (esperado=60°, Δ=136.8°, I=-0.092 mV, aVF=-0.024 mV) | 0.62 |
| `RHYTHM-vt_poly` | Taquicardia Ventricular Polimórfica | III | Amplitud ≤ 5.5 mV, Einthoven/Goldberger coherentes y polaridad frontal acorde al eje | III negativa (-0.123 mV) imposible con eje -163.2° (Δ=76.8°) | 0.62 |

### `lbbb` — 8/8 fallidos (10 errores) · _sin especificación morfológica_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-230` | Bloqueo Completo de Rama Izquierda (BRIHH) Clásico (154 ms) | II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 92%, amp 0.078 mV); II: none (presencia 0%, amp 0 mV); aVF: positive (presencia 50%, amp 0.034 mV) | 0.92 |
| `ECG-231` | Bloqueo Completo de Rama Izquierda con Eje Muy Izquierdo (-48°, 160 ms) | II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 100%, amp 0.094 mV); II: none (presencia 0%, amp 0 mV); aVF: positive (presencia 50%, amp 0.08 mV) | 0.95 |
| `ECG-231` | Bloqueo Completo de Rama Izquierda con Eje Muy Izquierdo (-48°, 160 ms) | aVR | P negative con presencia ≥ 65% en aVR | aVR: negative (presencia 40%, amp -0.165 mV) | 1.00 |
| `ECG-232` | Bloqueo Completo de Rama Izquierda con Taquicardia (116 lpm) | II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 79%, amp 0.017 mV); II: none (presencia 0%, amp 0 mV); aVF: none (presencia 0%, amp 0 mV) | 0.87 |
| `ECG-233` | Bloqueo Completo de Rama Izquierda con Voltaje Disminuido (0.76 mV) | II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 92%, amp 0.098 mV); II: none (presencia 0%, amp 0 mV); aVF: none (presencia 0%, amp 0 mV) | 0.93 |
| `ECG-233` | Bloqueo Completo de Rama Izquierda con Voltaje Disminuido (0.76 mV) | aVR | P negative con presencia ≥ 65% en aVR | aVR: negative (presencia 64%, amp -0.119 mV) | 1.00 |
| `ECG-234` | Bloqueo Completo de Rama Izquierda con Bradicardia (52 lpm) | II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 89%, amp 0.098 mV); II: none (presencia 0%, amp 0 mV); aVF: positive (presencia 38%, amp 0.084 mV) | 0.95 |
| `ECG-832` | Bloqueo Completo de Rama Izquierda (BRIHH) en Miocardiopatía Hipertensiva (70 lpm) | II | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 92%, amp 0.095 mV); II: none (presencia 0%, amp 0 mV); aVF: positive (presencia 67%, amp 0.09 mV) | 0.95 |
| `ECG-845` | Bloqueo Completo de Rama Izquierda con Eje Horizontal (−8° · 76 lpm) | II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 92%, amp 0.092 mV); II: positive (presencia 57%, amp 0.129 mV); aVF: none (presencia 0%, amp 0 mV) | 0.95 |
| `RHYTHM-lbbb` | Bloqueo de Rama Izquierda (BRIHH) | II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 100%, amp 0.097 mV); II: positive (presencia 13%, amp 0.138 mV); aVF: none (presencia 0%, amp 0 mV) | 0.95 |

### `hypokalemia` — 8/9 fallidos (10 errores) · _sin especificación morfológica_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-354` | Hipopotasemia Moderada (K+ 2.6 mEq/L: Descenso ST + T Baja + Onda U Prominente) | II | Duración QRS < 120 ms | II: 147.7 ms | 0.90 |
| `ECG-355` | Hipopotasemia Grave (K+ 2.0 mEq/L: Onda U Gigante + Pseudo-QT Largo) | II | Duración QRS < 120 ms | II: 128 ms | 0.90 |
| `ECG-356` | Hipopotasemia Severa con Bradicardia Sinusal (52 lpm, Alto Riesgo Torsades) | II | Duración QRS < 120 ms | II: 171.8 ms | 0.90 |
| `ECG-357` | Hipopotasemia con Extrasistolia Ventricular Frecuente (86 lpm) | II | Duración QRS < 120 ms | II: 151.1 ms | 0.90 |
| `ECG-358` | Hipopotasemia en Taquicardia Sinusal (112 lpm) | I, II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 5%, amp 0.097 mV); II: positive (presencia 5%, amp 0.148 mV); aVF: positive (presencia 5%, amp 0.1 mV) | 1.00 |
| `ECG-358` | Hipopotasemia en Taquicardia Sinusal (112 lpm) | aVR | P negative con presencia ≥ 65% en aVR | aVR: negative (presencia 5%, amp -0.12 mV) | 1.00 |
| `ECG-358` | Hipopotasemia en Taquicardia Sinusal (112 lpm) | II | Duración QRS < 120 ms | II: 136.5 ms | 0.90 |
| `ECG-359` | Hipopotasemia Crónica con Onda P Picuda ("Pseudo-P Pulmonale") | II | Duración QRS < 120 ms | II: 130.8 ms | 0.90 |
| `ECG-920` | Hipopotasemia Moderada (K+ 2.8 mEq/L · ST Descendido + Onda U Prominente · 74 lpm) | II | Duración QRS < 120 ms | II: 167.3 ms | 0.90 |
| `RHYTHM-hypokalemia` | Hipopotasemia (Onda U Prominente) | II | Duración QRS < 120 ms | II: 153.8 ms | 0.90 |

### `atrial_infarction` — 8/8 fallidos (8 errores) · _sin especificación morfológica_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-611` | Infarto Auricular Agudo: Criterio Mayor de Liu en V5–V6/I (96 lpm) | I, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: biphasic (presencia 100%, amp -0.036 mV); II: positive (presencia 88%, amp 0.194 mV); aVF: positive (presencia 50%, amp 0.178 mV) | 0.98 |
| `ECG-612` | Infarto Auricular Derecho por Oclusión Proximal de CD (88 lpm) | I, II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: biphasic (presencia 100%, amp 0.006 mV); II: positive (presencia 53%, amp 0.202 mV); aVF: positive (presencia 7%, amp 0.181 mV) | 0.97 |
| `ECG-613` | Infarto Auricular con Ectopias Auriculares Frecuentes (104 lpm) | I | P positive con presencia ≥ 65% en I, II, aVF | I: biphasic (presencia 83%, amp -0.049 mV); II: positive (presencia 72%, amp 0.2 mV); aVF: positive (presencia 72%, amp 0.187 mV) | 0.99 |
| `ECG-614` | Infarto Auricular Concomitante a IAM Inferior/VD (82 lpm) | I, II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: biphasic (presencia 100%, amp -0.008 mV); II: positive (presencia 50%, amp 0.196 mV); aVF: positive (presencia 7%, amp 0.182 mV) | 0.97 |
| `ECG-615` | Infarto Auricular Subagudo con Ondas P en "M" (92 lpm) | I, II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: biphasic (presencia 100%, amp -0.011 mV); II: positive (presencia 53%, amp 0.212 mV); aVF: positive (presencia 7%, amp 0.191 mV) | 0.98 |
| `ECG-616` | Infarto Auricular con Taquicardia Sinusal Reactiva (114 lpm) | I | P positive con presencia ≥ 65% en I, II, aVF | I: biphasic (presencia 100%, amp -0.068 mV); II: positive (presencia 95%, amp 0.188 mV); aVF: positive (presencia 79%, amp 0.172 mV) | 0.99 |
| `ECG-885` | Infarto Auricular Concomitante en Contexto de IAM Inferior (74 lpm) | I, II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: biphasic (presencia 100%, amp 0.033 mV); II: positive (presencia 50%, amp 0.203 mV); aVF: positive (presencia 8%, amp 0.186 mV) | 0.97 |
| `RHYTHM-atrial_infarction` | Infarto Auricular Agudo (Criterios de Liu) | I, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: biphasic (presencia 100%, amp -0.036 mV); II: positive (presencia 94%, amp 0.194 mV); aVF: positive (presencia 56%, amp 0.179 mV) | 0.98 |

### `bidirectional_vt` — 7/7 fallidos (9 errores) · _sin especificación morfológica_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-175` | Taquicardia Ventricular Bidireccional Clásica (160 lpm) | I, aVF | Eje desde I/aVF dentro de -40° ± 35° | Eje medido=-133.3° (esperado=-40°, Δ=93.3°, I=-1.198 mV, aVF=-1.102 mV) | 0.92 |
| `ECG-175` | Taquicardia Ventricular Bidireccional Clásica (160 lpm) | aVL | Amplitud ≤ 5.5 mV, Einthoven/Goldberger coherentes y polaridad frontal acorde al eje | aVL positiva (+0.339 mV) imposible con eje -133.3° (Δ=103.3°) | 0.92 |
| `ECG-176` | Taquicardia Ventricular Bidireccional Rápida en TVPC (184 lpm) | I, aVF | Eje desde I/aVF dentro de -30° ± 35° | Eje medido=-127.3° (esperado=-30°, Δ=97.3°, I=-0.997 mV, aVF=-1.132 mV) | 0.91 |
| `ECG-464` | Taquicardia Ventricular Bidireccional Inestable en Toxicidad Severa (192 lpm) | I, aVF | Eje desde I/aVF dentro de -42° ± 35° | Eje medido=-125.9° (esperado=-42°, Δ=83.9°, I=-0.611 mV, aVF=-0.73 mV) | 0.89 |
| `ECG-562` | TV Bidireccional por Taquicardia Catecolaminérgica CPVT (168 lpm) | I, aVF | Eje desde I/aVF dentro de -45° ± 35° | Eje medido=-141.1° (esperado=-45°, Δ=96.1°, I=-1.17 mV, aVF=-0.818 mV) | 0.92 |
| `ECG-692` | TV Bidireccional Crítica por Intoxicación Digitálica Masiva (176 lpm) | I, aVF | Eje desde I/aVF dentro de -52° ± 35° | Eje medido=-130° (esperado=-52°, Δ=78°, I=-0.656 mV, aVF=-0.676 mV) | 0.91 |
| `ECG-790` | TV Bidireccional Clásica por Toxicidad Digitálica Avanzada (154 lpm) | I, aVF | Eje desde I/aVF dentro de 44° ± 35° | Eje medido=-52.6° (esperado=44°, Δ=96.6°, I=0.877 mV, aVF=-0.992 mV) | 0.45 |
| `RHYTHM-bidirectional_vt` | Taquicardia Ventricular Bidireccional | I, aVF | Eje desde I/aVF dentro de 60° ± 35° | Eje medido=-43.8° (esperado=60°, Δ=103.8°, I=1.115 mV, aVF=-0.927 mV) | 0.44 |
| `RHYTHM-bidirectional_vt` | Taquicardia Ventricular Bidireccional | II | Amplitud ≤ 5.5 mV, Einthoven/Goldberger coherentes y polaridad frontal acorde al eje | II positiva (+0.257 mV) imposible con eje -43.8° (Δ=103.8°) | 0.44 |

### `sick_sinus_tachy_brady` — 6/6 fallidos (12 errores) · _sin especificación morfológica_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-706` | Síndrome Taquicardia-Bradicardia con Pausa Post-Conversión (86 lpm) | I, II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 54%, amp 0.087 mV); II: positive (presencia 54%, amp 0.12 mV); aVF: positive (presencia 54%, amp 0.079 mV) | 0.99 |
| `ECG-706` | Síndrome Taquicardia-Bradicardia con Pausa Post-Conversión (86 lpm) | aVR | P negative con presencia ≥ 65% en aVR | aVR: negative (presencia 54%, amp -0.102 mV) | 1.00 |
| `ECG-707` | Síndrome Taquicardia-Bradicardia en Cardiopatía Hipertensiva (92 lpm) | I, II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 57%, amp 0.088 mV); II: positive (presencia 57%, amp 0.12 mV); aVF: positive (presencia 50%, amp 0.079 mV) | 0.95 |
| `ECG-707` | Síndrome Taquicardia-Bradicardia en Cardiopatía Hipertensiva (92 lpm) | aVR | P negative con presencia ≥ 65% en aVR | aVR: negative (presencia 57%, amp -0.101 mV) | 0.99 |
| `ECG-708` | Síndrome Taquicardia-Bradicardia Geriátrico Sintomático (78 lpm) | I, II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 54%, amp 0.085 mV); II: positive (presencia 54%, amp 0.118 mV); aVF: positive (presencia 54%, amp 0.076 mV) | 0.98 |
| `ECG-708` | Síndrome Taquicardia-Bradicardia Geriátrico Sintomático (78 lpm) | aVR | P negative con presencia ≥ 65% en aVR | aVR: negative (presencia 54%, amp -0.1 mV) | 1.00 |
| `ECG-709` | Síndrome Taquicardia-Bradicardia Agravado por Amiodarona (70 lpm) | I, II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 50%, amp 0.078 mV); II: positive (presencia 50%, amp 0.113 mV); aVF: positive (presencia 50%, amp 0.076 mV) | 0.97 |
| `ECG-709` | Síndrome Taquicardia-Bradicardia Agravado por Amiodarona (70 lpm) | aVR | P negative con presencia ≥ 65% en aVR | aVR: negative (presencia 50%, amp -0.094 mV) | 0.98 |
| `ECG-710` | Síndrome Taquicardia-Bradicardia Pre-Implante DDD (82 lpm) | I, II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 54%, amp 0.088 mV); II: positive (presencia 54%, amp 0.126 mV); aVF: positive (presencia 54%, amp 0.085 mV) | 1.00 |
| `ECG-710` | Síndrome Taquicardia-Bradicardia Pre-Implante DDD (82 lpm) | aVR | P negative con presencia ≥ 65% en aVR | aVR: negative (presencia 54%, amp -0.105 mV) | 1.00 |
| `RHYTHM-sick_sinus_tachy_brady` | Síndrome Taquicardia-Bradicardia (Nodo Sinusal Enfermo) | I, II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 54%, amp 0.087 mV); II: positive (presencia 54%, amp 0.126 mV); aVF: positive (presencia 54%, amp 0.085 mV) | 0.99 |
| `RHYTHM-sick_sinus_tachy_brady` | Síndrome Taquicardia-Bradicardia (Nodo Sinusal Enfermo) | aVR | P negative con presencia ≥ 65% en aVR | aVR: negative (presencia 54%, amp -0.105 mV) | 1.00 |

### `hyperkalemia_sine_wave` — 6/6 fallidos (10 errores) · _sin especificación morfológica_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-350` | Hiperpotasemia Extrema con Patrón Sinusoidal Clásico (48 lpm) | I, aVF | Eje medido coherente con eje esperado (30° ± 35°) | No se pudo determinar eje neto desde I (0 mV) y aVF (0 mV) | 0.35 |
| `ECG-351` | Patrón Sinusoidal por Hiperpotasemia Rápido (66 lpm) | II, V1, V6 | Duración QRS ≥ 120 ms | II: N/A ms; V1: N/A ms; V6: N/A ms | 0.20 |
| `ECG-351` | Patrón Sinusoidal por Hiperpotasemia Rápido (66 lpm) | I, aVF | Eje medido coherente con eje esperado (35° ± 35°) | No se pudo determinar eje neto desde I (0 mV) y aVF (0 mV) | 0.35 |
| `ECG-352` | Patrón Sinusoidal Terminal Lento (34 lpm) | II, V1, V6 | Duración QRS ≥ 120 ms | II: 96 ms; V1: N/A ms; V6: N/A ms | 0.44 |
| `ECG-352` | Patrón Sinusoidal Terminal Lento (34 lpm) | I, aVF | Eje desde I/aVF dentro de 20° ± 35° | Eje medido=89.5° (esperado=20°, Δ=69.5°, I=0.004 mV, aVF=0.367 mV) | 0.43 |
| `ECG-352` | Patrón Sinusoidal Terminal Lento (34 lpm) | II | Amplitud ≤ 5.5 mV, Einthoven/Goldberger coherentes y polaridad frontal acorde al eje | II negativa (-0.159 mV) imposible con eje 89.5° (Δ=29.5°) | 0.43 |
| `ECG-693` | Hiperpotasemia Extrema con Onda Sinusoidal Premortem (K+ 9.1 · 42 lpm) | I, aVF | Eje medido coherente con eje esperado (60° ± 35°) | No se pudo determinar eje neto desde I (0 mV) y aVF (0 mV) | 0.35 |
| `ECG-919` | Hiperpotasemia Crítica en Patrón Sinusoidal Premortem (K+ 9.0 mEq/L · 44 lpm) | I, aVF | Eje medido coherente con eje esperado (24° ± 35°) | No se pudo determinar eje neto desde I (0 mV) y aVF (0 mV) | 0.35 |
| `RHYTHM-hyperkalemia_sine_wave` | Hiperpotasemia Extrema (Patrón Sinusoidal) | II, V1, V6 | Duración QRS ≥ 120 ms | II: N/A ms; V1: N/A ms; V6: N/A ms | 0.20 |
| `RHYTHM-hyperkalemia_sine_wave` | Hiperpotasemia Extrema (Patrón Sinusoidal) | I, aVF | Eje medido coherente con eje esperado (60° ± 35°) | No se pudo determinar eje neto desde I (0 mV) y aVF (0 mV) | 0.35 |

### `nsr` — 6/21 fallidos (9 errores) · _especificada_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-004` | Ritmo Sinusal Normal con Eje Horizontal (0°) | aVF | P positive con presencia ≥ 75% en I, II, aVF | I: positive (presencia 100%, amp 0.103 mV); II: positive (presencia 100%, amp 0.146 mV); aVF: negative (presencia 100%, amp -0.135 mV) | 0.98 |
| `ECG-009` | Ritmo Sinusal Normal con Temblor Muscular Basal Leve | II | P:QRS en [0.85, 1.15] y presencia P ≥ 75% | P:QRS=1.25 (15 P / 12 QRS), presencia=92% | 0.98 |
| `ECG-037` | Ritmo Auricular Ectópico Bajo (Onda P Invertida en II, 64 lpm) | I, II, aVF | P positive con presencia ≥ 75% en I, II, aVF | I: negative (presencia 100%, amp -0.069 mV); II: negative (presencia 100%, amp -0.093 mV); aVF: negative (presencia 100%, amp -0.059 mV) | 0.91 |
| `ECG-037` | Ritmo Auricular Ectópico Bajo (Onda P Invertida en II, 64 lpm) | aVR | P negative con presencia ≥ 75% en aVR | aVR: positive (presencia 100%, amp 0.081 mV) | 0.97 |
| `ECG-038` | Ritmo Auricular Ectópico Lento (52 lpm) | I, II, aVF | P positive con presencia ≥ 75% en I, II, aVF | I: negative (presencia 100%, amp -0.058 mV); II: negative (presencia 100%, amp -0.089 mV); aVF: negative (presencia 100%, amp -0.06 mV) | 0.88 |
| `ECG-038` | Ritmo Auricular Ectópico Lento (52 lpm) | aVR | P negative con presencia ≥ 75% en aVR | aVR: positive (presencia 100%, amp 0.074 mV) | 0.88 |
| `ECG-039` | Ritmo Auricular Ectópico Acelerado (88 lpm) | I, II, aVF | P positive con presencia ≥ 75% en I, II, aVF | I: negative (presencia 93%, amp -0.071 mV); II: negative (presencia 100%, amp -0.1 mV); aVF: negative (presencia 93%, amp -0.062 mV) | 0.92 |
| `ECG-039` | Ritmo Auricular Ectópico Acelerado (88 lpm) | aVR | P negative con presencia ≥ 75% en aVR | aVR: positive (presencia 100%, amp 0.086 mV) | 1.00 |
| `ECG-422` | Miocarditis con Extrasistolia Ventricular Frecuente (96 lpm) | II | CV de RR ≤ 0.075 | CV RR=0.364 (HR 89 lpm) | 0.96 |

### `torsades` — 6/15 fallidos (7 errores) · _sin especificación morfológica_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-181` | Torsades de Pointes por Síndrome de QT Largo Congénito (194 lpm) | I, aVF | Eje desde I/aVF dentro de -42° ± 35° | Eje medido=-178.5° (esperado=-42°, Δ=136.5°, I=-0.171 mV, aVF=-0.004 mV) | 0.85 |
| `ECG-181` | Torsades de Pointes por Síndrome de QT Largo Congénito (194 lpm) | aVR | Amplitud ≤ 5.5 mV, Einthoven/Goldberger coherentes y polaridad frontal acorde al eje | aVR negativa (-0.086 mV) imposible con eje -178.5° (Δ=28.5°) | 0.85 |
| `ECG-462` | Torsades de Pointes Muy Rápida Pre-FV (242 lpm) | I, aVF | Eje desde I/aVF dentro de -50° ± 35° | Eje medido=6.2° (esperado=-50°, Δ=56.2°, I=0.182 mV, aVF=0.017 mV) | 0.85 |
| `ECG-563` | Torsades de Pointes por Hipokalemia y Macrólidos (204 lpm) | aVL | Amplitud ≤ 5.5 mV, Einthoven/Goldberger coherentes y polaridad frontal acorde al eje | aVL negativa (-0.144 mV) imposible con eje 29.3° (Δ=59.3°) | 0.77 |
| `ECG-788` | Torsades de Pointes Clásica por Hipomagnesemia y Sotalol (194 lpm) | I, aVF | Eje desde I/aVF dentro de 40° ± 35° | Eje medido=-94.2° (esperado=40°, Δ=134.2°, I=-0.017 mV, aVF=-0.199 mV) | 0.81 |
| `ECG-789` | Torsades de Pointes Iniciada por Fenómeno R-sobre-T en SQTL2 (206 lpm) | I, aVF | Eje medido coherente con eje esperado (-25° ± 35°) | No se pudo determinar eje neto desde I (0.021 mV) y aVF (-0.005 mV) | 0.35 |
| `RHYTHM-torsades` | Torsades de Pointes | I, aVF | Eje desde I/aVF dentro de 60° ± 35° | Eje medido=125.4° (esperado=60°, Δ=65.4°, I=-0.178 mV, aVF=0.217 mV) | 0.77 |

### `ivcd` — 6/6 fallidos (7 errores) · _sin especificación morfológica_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-243` | Retraso Inespecífico de Conducción Intraventricular (IVCD, 134 ms) | II | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 100%, amp 0.109 mV); II: positive (presencia 64%, amp 0.111 mV); aVF: positive (presencia 67%, amp 0.084 mV) | 0.99 |
| `ECG-244` | Retraso Inespecífico de Conducción Intraventricular Severo (156 ms) | II | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 100%, amp 0.104 mV); II: none (presencia 0%, amp 0 mV); aVF: positive (presencia 92%, amp 0.073 mV) | 0.96 |
| `ECG-426` | Miocardiopatía Dilatada con Retraso Intraventricular y Bajo Voltaje Periférico | II | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 100%, amp 0.097 mV); II: positive (presencia 60%, amp 0.141 mV); aVF: positive (presencia 100%, amp 0.087 mV) | 1.00 |
| `ECG-427` | Miocardiopatía Dilatada Avanzada con Taquicardia Sinusal (112 lpm, QRS 146 ms) | I, II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 53%, amp 0.088 mV); II: none (presencia 0%, amp 0 mV); aVF: positive (presencia 53%, amp 0.079 mV) | 0.96 |
| `ECG-427` | Miocardiopatía Dilatada Avanzada con Taquicardia Sinusal (112 lpm, QRS 146 ms) | aVR | P negative con presencia ≥ 65% en aVR | aVR: negative (presencia 47%, amp -0.109 mV) | 1.00 |
| `ECG-837` | Retraso Inespecífico de Conducción Intraventricular (RICIV · QRS 134 ms) (76 lpm) | aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 100%, amp 0.11 mV); II: positive (presencia 100%, amp 0.137 mV); aVF: positive (presencia 50%, amp 0.058 mV) | 0.99 |
| `RHYTHM-ivcd` | Retraso Inespecífico de Conducción Intraventricular | aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 100%, amp 0.107 mV); II: positive (presencia 100%, amp 0.136 mV); aVF: positive (presencia 55%, amp 0.081 mV) | 0.99 |

### `vfib` — 6/17 fallidos (6 errores) · _especificada_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-182` | Fibrilación Ventricular Gruesa Clásica (Ondas > 0.5 mV) | I | Sin QRS identificables (QRS ≤ 0 u org ≤ 0.36) | I: QRS=1, org=0.568; II: QRS=0, org=0.336; III: QRS=0, org=0.257; aVR: QRS=0, org=0.297; aVL: QRS=0, org=0.237; aVF: QRS=0, org=0.258 | 0.78 |
| `ECG-183` | Fibrilación Ventricular Estándar Caótica | aVR | Sin QRS identificables (QRS ≤ 0 u org ≤ 0.36) | I: QRS=0, org=0.568; II: QRS=0, org=0.252; III: QRS=0, org=0.14; aVR: QRS=2, org=0.571; aVL: QRS=0, org=0.286; aVF: QRS=0, org=0.28 | 0.78 |
| `ECG-184` | Fibrilación Ventricular Fina (< 0.2 mV) | II | Sin QRS identificables (QRS ≤ 0 u org ≤ 0.36) | I: QRS=0, org=0.568; II: QRS=1, org=0.568; III: QRS=0, org=0.572; aVR: QRS=0, org=0.568; aVL: QRS=0, org=0.575; aVF: QRS=0, org=0.568 | 0.78 |
| `ECG-443` | Fibrilación Ventricular Gruesa Refractaria Post-Primera Descarga | I | Sin QRS identificables (QRS ≤ 0 u org ≤ 0.36) | I: QRS=1, org=0.568; II: QRS=0, org=0.337; III: QRS=0, org=0.177; aVR: QRS=0, org=0.219; aVL: QRS=0, org=0.214; aVF: QRS=0, org=0.281 | 0.78 |
| `ECG-448` | Fibrilación Ventricular Intermedia Caótica de Amplitud Variable | aVR | Sin QRS identificables (QRS ≤ 0 u org ≤ 0.36) | I: QRS=0, org=0.568; II: QRS=0, org=0.241; III: QRS=0, org=0.199; aVR: QRS=2, org=0.57; aVL: QRS=0, org=0.124; aVF: QRS=0, org=0.275 | 0.78 |
| `RHYTHM-vfib` | Fibrilación Ventricular | aVR | Sin QRS identificables (QRS ≤ 0 u org ≤ 0.36) | I: QRS=0, org=0.568; II: QRS=0, org=0.252; III: QRS=0, org=0.14; aVR: QRS=2, org=0.571; aVL: QRS=0, org=0.286; aVF: QRS=0, org=0.28 | 0.78 |

### `subendocardial_ischemia` — 6/10 fallidos (6 errores) · _sin especificación morfológica_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-252` | Isquemia Subendocárdica Severa Descendente (ST -0.30 mV) | aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 100%, amp 0.094 mV); II: positive (presencia 100%, amp 0.123 mV); aVF: positive (presencia 41%, amp 0.079 mV) | 0.96 |
| `ECG-253` | Isquemia Subendocárdica en Taquicardia de Demanda (118 lpm) | aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 100%, amp 0.094 mV); II: positive (presencia 85%, amp 0.125 mV); aVF: positive (presencia 5%, amp 0.095 mV) | 1.00 |
| `ECG-261` | Isquemia Subendocárdica Post-Esfuerzo en Prueba Ergométrica (130 lpm) | II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 100%, amp 0.095 mV); II: positive (presencia 55%, amp 0.126 mV); aVF: positive (presencia 14%, amp 0.074 mV) | 0.98 |
| `ECG-338` | Cambios Isquémicos Dinámicos: Depresión ST Transitoria durante Dolor (94 lpm) | aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 100%, amp 0.097 mV); II: positive (presencia 100%, amp 0.135 mV); aVF: positive (presencia 13%, amp 0.093 mV) | 0.99 |
| `ECG-898` | Isquemia Subendocárdica Silente Durante Crisis Hipertensiva (96 lpm) | aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 100%, amp 0.093 mV); II: positive (presencia 100%, amp 0.129 mV); aVF: positive (presencia 31%, amp 0.089 mV) | 0.98 |
| `RHYTHM-subendocardial_ischemia` | Isquemia Subendocárdica Difusa | aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 100%, amp 0.092 mV); II: positive (presencia 94%, amp 0.126 mV); aVF: positive (presencia 13%, amp 0.077 mV) | 0.95 |

### `stemi_tombstone` — 5/5 fallidos (10 errores) · _sin especificación morfológica_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-279` | IAMCEST Anterior en Lápida ("Tombstoning", ST +0.58 mV) | I, aVF | Eje desde I/aVF dentro de 32° ± 35° | Eje medido=-51.9° (esperado=32°, Δ=83.9°, I=0.665 mV, aVF=-0.734 mV) | 0.94 |
| `ECG-279` | IAMCEST Anterior en Lápida ("Tombstoning", ST +0.58 mV) | II | Amplitud ≤ 5.5 mV, Einthoven/Goldberger coherentes y polaridad frontal acorde al eje | II positiva (+0.088 mV) imposible con eje -51.9° (Δ=111.9°) | 0.94 |
| `ECG-280` | IAMCEST en Lápida Extremo con Bradicardia Relativa (58 lpm) | aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 100%, amp 0.105 mV); II: positive (presencia 100%, amp 0.142 mV); aVF: positive (presencia 53%, amp 0.087 mV) | 0.98 |
| `ECG-280` | IAMCEST en Lápida Extremo con Bradicardia Relativa (58 lpm) | II | Duración QRS < 120 ms | II: 122.4 ms | 0.90 |
| `ECG-280` | IAMCEST en Lápida Extremo con Bradicardia Relativa (58 lpm) | I, aVF | Eje desde I/aVF dentro de 24° ± 35° | Eje medido=-56.6° (esperado=24°, Δ=80.6°, I=0.675 mV, aVF=-0.885 mV) | 0.95 |
| `ECG-627` | IAMCEST en Lápida ("Tombstoning") Anteroseptal Masivo (106 lpm) | I, aVF | Eje desde I/aVF dentro de 32° ± 35° | Eje medido=-52.5° (esperado=32°, Δ=84.5°, I=0.623 mV, aVF=-0.702 mV) | 0.95 |
| `ECG-627` | IAMCEST en Lápida ("Tombstoning") Anteroseptal Masivo (106 lpm) | II | Amplitud ≤ 5.5 mV, Einthoven/Goldberger coherentes y polaridad frontal acorde al eje | II positiva (+0.113 mV) imposible con eje -52.5° (Δ=112.5°) | 0.95 |
| `ECG-873` | IAMCEST Anterior en Morfología en Lápida ("Tombstoning" · 108 lpm) | I, aVF | Eje desde I/aVF dentro de 28° ± 35° | Eje medido=-48.1° (esperado=28°, Δ=76.1°, I=0.519 mV, aVF=-0.501 mV) | 0.95 |
| `ECG-873` | IAMCEST Anterior en Morfología en Lápida ("Tombstoning" · 108 lpm) | II | Amplitud ≤ 5.5 mV, Einthoven/Goldberger coherentes y polaridad frontal acorde al eje | II positiva (+0.268 mV) imposible con eje -48.1° (Δ=108.1°) | 0.95 |
| `RHYTHM-stemi_tombstone` | IAMCEST en Lápida ("Tombstoning" Anterior) | I, aVF | Eje desde I/aVF dentro de 60° ± 35° | Eje medido=-4.2° (esperado=60°, Δ=64.2°, I=0.348 mV, aVF=-0.022 mV) | 0.96 |

### `sgarbossa_lbbb` — 5/5 fallidos (9 errores) · _sin especificación morfológica_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-336` | IAM sobre BRIHH (Criterios de Sgarbossa Positivos, Elevación Concordante) | II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 73%, amp 0.073 mV); II: none (presencia 0%, amp 0 mV); aVF: biphasic (presencia 31%, amp 0.033 mV) | 0.88 |
| `ECG-336` | IAM sobre BRIHH (Criterios de Sgarbossa Positivos, Elevación Concordante) | aVR | P negative con presencia ≥ 65% en aVR | aVR: positive (presencia 7%, amp 0.07 mV) | 0.97 |
| `ECG-337` | IAM sobre BRIHH con Taquicardia y Criterios de Sgarbossa Modificados (108 lpm) | II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 100%, amp 0.044 mV); II: positive (presencia 33%, amp 0.19 mV); aVF: negative (presencia 83%, amp -0.02 mV) | 0.94 |
| `ECG-337` | IAM sobre BRIHH con Taquicardia y Criterios de Sgarbossa Modificados (108 lpm) | aVR | P negative con presencia ≥ 65% en aVR | aVR: positive (presencia 83%, amp 0.037 mV) | 0.99 |
| `ECG-622` | Criterios de Sgarbossa Modificados en BRIHH con IAM Anterior (88 lpm) | II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 80%, amp 0.08 mV); II: none (presencia 0%, amp 0 mV); aVF: positive (presencia 33%, amp 0.059 mV) | 0.90 |
| `ECG-890` | Criterio de Sgarbossa Modificado Positivo en IAM Agudo con BRIHH (84 lpm) | II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 93%, amp 0.078 mV); II: biphasic (presencia 20%, amp 0.122 mV); aVF: positive (presencia 43%, amp 0.073 mV) | 0.96 |
| `ECG-890` | Criterio de Sgarbossa Modificado Positivo en IAM Agudo con BRIHH (84 lpm) | aVR | P negative con presencia ≥ 65% en aVR | aVR: negative (presencia 36%, amp -0.107 mV) | 1.00 |
| `RHYTHM-sgarbossa_lbbb` | IAM con BRIHH (Criterios de Sgarbossa Modificados) | I | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 40%, amp 0.069 mV); II: positive (presencia 73%, amp 0.115 mV); aVF: positive (presencia 67%, amp 0.087 mV) | 0.98 |
| `RHYTHM-sgarbossa_lbbb` | IAM con BRIHH (Criterios de Sgarbossa Modificados) | aVR | P negative con presencia ≥ 65% en aVR | aVR: negative (presencia 60%, amp -0.111 mV) | 1.00 |

### `afib` — 5/17 fallidos (5 errores) · _especificada_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-048` | Fibrilación Auricular con Respuesta Ventricular Muy Rápida (166 lpm) | II | CV de RR ≥ 0.09 (irregularmente irregular) | CV RR=0.074 | 0.96 |
| `ECG-050` | Fibrilación Auricular con Respuesta Lenta por Betabloqueo Excesivo (38 lpm) | II | CV de RR ≥ 0.09 (irregularmente irregular) | CV RR=0.069 | 0.96 |
| `ECG-499` | Fibrilación Auricular con Respuesta Ventricular Extrema Inestable (178 lpm) | II | CV de RR ≥ 0.09 (irregularmente irregular) | CV RR=0.074 | 0.96 |
| `ECG-748` | Fibrilación Auricular Permanente con Control Estricto de Frecuencia (72 lpm) | II | CV de RR ≥ 0.09 (irregularmente irregular) | CV RR=0.088 | 0.96 |
| `ECG-749` | Fibrilación Auricular con Respuesta Ventricular Lenta Vagotónica (48 lpm) | II | CV de RR ≥ 0.09 (irregularmente irregular) | CV RR=0.071 | 0.96 |

### `trifascicular_block` — 5/5 fallidos (5 errores) · _sin especificación morfológica_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-241` | Bloqueo Trifascicular Clásico (BRD + HBAI + BAV 1.º Grado PR 250 ms) | I, aVF | Eje desde I/aVF dentro de -58° ± 35° | Eje medido=-94.4° (esperado=-58°, Δ=36.4°, I=-0.05 mV, aVF=-0.563 mV) | 0.95 |
| `ECG-242` | Bloqueo Trifascicular Avanzado (BRD + HBAI + PR 295 ms) | I, aVF | Eje desde I/aVF dentro de -66° ± 35° | Eje medido=-104.5° (esperado=-66°, Δ=38.5°, I=-0.185 mV, aVF=-0.62 mV) | 0.96 |
| `ECG-590` | Bloqueo Trifascicular Crónico (BRDHH + HBAI + PR 245 ms · 63 lpm) | I, aVF | Eje desde I/aVF dentro de -64° ± 35° | Eje medido=-101.3° (esperado=-64°, Δ=37.3°, I=-0.142 mV, aVF=-0.616 mV) | 0.96 |
| `ECG-836` | Bloqueo Trifascicular Incompleto (BRDHH + HBAI + PR 246 ms) (66 lpm) | I, aVF | Eje desde I/aVF dentro de -54° ± 35° | Eje medido=-90.6° (esperado=-54°, Δ=36.6°, I=-0.007 mV, aVF=-0.59 mV) | 0.95 |
| `RHYTHM-trifascicular_block` | Bloqueo Trifascicular | I, aVF | Eje desde I/aVF dentro de -55° ± 35° | Eje medido=-91.7° (esperado=-55°, Δ=36.7°, I=-0.019 mV, aVF=-0.542 mV) | 0.95 |

### `sodium_channel_blocker_toxicity` — 4/4 fallidos (14 errores) · _sin especificación morfológica_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-913` | Toxicidad por Bloqueadores de Canales de Sodio (Flecainida · QRS 154 ms + R aVR · 122 lpm) | I, II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 5%, amp 0.058 mV); II: positive (presencia 40%, amp 0.099 mV); aVF: positive (presencia 30%, amp 0.066 mV) | 0.82 |
| `ECG-913` | Toxicidad por Bloqueadores de Canales de Sodio (Flecainida · QRS 154 ms + R aVR · 122 lpm) | aVR | P negative con presencia ≥ 65% en aVR | aVR: negative (presencia 5%, amp -0.086 mV) | 0.93 |
| `ECG-913` | Toxicidad por Bloqueadores de Canales de Sodio (Flecainida · QRS 154 ms + R aVR · 122 lpm) | II, V1, V6 | Duración QRS ≥ 120 ms | II: 115.3 ms; V1: 117.2 ms; V6: 97.9 ms | 0.90 |
| `ECG-913` | Toxicidad por Bloqueadores de Canales de Sodio (Flecainida · QRS 154 ms + R aVR · 122 lpm) | I, aVF | Eje desde I/aVF dentro de 112° ± 35° | Eje medido=164.5° (esperado=112°, Δ=52.5°, I=-1.072 mV, aVF=0.257 mV) | 0.84 |
| `ECG-914` | Toxicidad Aguda por Cocaína con Bloqueo Severo INa (QRS 148 ms + ↑R aVR · 132 lpm) | I, II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 5%, amp 0.056 mV); II: positive (presencia 5%, amp 0.085 mV); aVF: positive (presencia 5%, amp 0.056 mV) | 0.77 |
| `ECG-914` | Toxicidad Aguda por Cocaína con Bloqueo Severo INa (QRS 148 ms + ↑R aVR · 132 lpm) | aVR | P negative con presencia ≥ 65% en aVR | aVR: negative (presencia 5%, amp -0.075 mV) | 0.89 |
| `ECG-914` | Toxicidad Aguda por Cocaína con Bloqueo Severo INa (QRS 148 ms + ↑R aVR · 132 lpm) | I, aVF | Eje desde I/aVF dentro de 116° ± 35° | Eje medido=166.2° (esperado=116°, Δ=50.2°, I=-1.052 mV, aVF=0.224 mV) | 0.76 |
| `ECG-915` | Toxicidad por Anestésicos Locales / Propafenona (QRS 160 ms · 116 lpm) | I | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 5%, amp 0.057 mV); II: positive (presencia 79%, amp 0.087 mV); aVF: positive (presencia 68%, amp 0.055 mV) | 0.79 |
| `ECG-915` | Toxicidad por Anestésicos Locales / Propafenona (QRS 160 ms · 116 lpm) | aVR | P negative con presencia ≥ 65% en aVR | aVR: negative (presencia 5%, amp -0.084 mV) | 0.89 |
| `ECG-915` | Toxicidad por Anestésicos Locales / Propafenona (QRS 160 ms · 116 lpm) | I, aVF | Eje desde I/aVF dentro de 108° ± 35° | Eje medido=163.1° (esperado=108°, Δ=55.1°, I=-1.082 mV, aVF=0.285 mV) | 0.95 |
| `RHYTHM-sodium_channel_blocker_toxicity` | Toxicidad por Bloqueadores de Canales de Sodio (Flecainida / Cocaína / Antidepresivos) | I, II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 5%, amp 0.058 mV); II: positive (presencia 45%, amp 0.101 mV); aVF: positive (presencia 30%, amp 0.066 mV) | 0.82 |
| `RHYTHM-sodium_channel_blocker_toxicity` | Toxicidad por Bloqueadores de Canales de Sodio (Flecainida / Cocaína / Antidepresivos) | aVR | P negative con presencia ≥ 65% en aVR | aVR: negative (presencia 5%, amp -0.086 mV) | 0.93 |
| `RHYTHM-sodium_channel_blocker_toxicity` | Toxicidad por Bloqueadores de Canales de Sodio (Flecainida / Cocaína / Antidepresivos) | II, V1, V6 | Duración QRS ≥ 120 ms | II: 109 ms; V1: 117.7 ms; V6: 97.9 ms | 0.90 |
| `RHYTHM-sodium_channel_blocker_toxicity` | Toxicidad por Bloqueadores de Canales de Sodio (Flecainida / Cocaína / Antidepresivos) | I, aVF | Eje desde I/aVF dentro de 112° ± 35° | Eje medido=164.1° (esperado=112°, Δ=52.1°, I=-1.074 mV, aVF=0.265 mV) | 0.92 |

### `trifascicular_complete` — 4/4 fallidos (11 errores) · _sin especificación morfológica_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-814` | Bloqueo Trifascicular Verdadero (BRDHH + HBAI + Mobitz II 3:2) (78 lpm Aur.) | I, II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: none (presencia 0%, amp 0 mV); II: none (presencia 0%, amp 0 mV); aVF: negative (presencia 8%, amp -0.033 mV) | 0.73 |
| `ECG-814` | Bloqueo Trifascicular Verdadero (BRDHH + HBAI + Mobitz II 3:2) (78 lpm Aur.) | aVR | P negative con presencia ≥ 65% en aVR | aVR: positive (presencia 8%, amp 0.036 mV) | 0.70 |
| `ECG-815` | Bloqueo Trifascicular Verdadero Post-TAVI con Ondas P Bloqueadas (74 lpm Aur.) | I, II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 39%, amp 0.097 mV); II: positive (presencia 39%, amp 0.114 mV); aVF: positive (presencia 39%, amp 0.072 mV) | 0.98 |
| `ECG-815` | Bloqueo Trifascicular Verdadero Post-TAVI con Ondas P Bloqueadas (74 lpm Aur.) | aVR | P negative con presencia ≥ 65% en aVR | aVR: negative (presencia 31%, amp -0.11 mV) | 1.00 |
| `ECG-815` | Bloqueo Trifascicular Verdadero Post-TAVI con Ondas P Bloqueadas (74 lpm Aur.) | I, aVF | Eje desde I/aVF dentro de -64° ± 35° | Eje medido=-101.2° (esperado=-64°, Δ=37.2°, I=-0.149 mV, aVF=-0.653 mV) | 0.96 |
| `ECG-816` | Bloqueo Trifascicular Verdadero Degenerativo Senil Sintomático (82 lpm Aur.) | I, II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 14%, amp 0.07 mV); II: positive (presencia 14%, amp 0.093 mV); aVF: positive (presencia 21%, amp 0.047 mV) | 0.87 |
| `ECG-816` | Bloqueo Trifascicular Verdadero Degenerativo Senil Sintomático (82 lpm Aur.) | aVR | P negative con presencia ≥ 65% en aVR | aVR: negative (presencia 13%, amp -0.084 mV) | 0.99 |
| `ECG-816` | Bloqueo Trifascicular Verdadero Degenerativo Senil Sintomático (82 lpm Aur.) | I, aVF | Eje desde I/aVF dentro de -56° ± 35° | Eje medido=-92.5° (esperado=-56°, Δ=36.5°, I=-0.031 mV, aVF=-0.608 mV) | 0.95 |
| `RHYTHM-trifascicular_complete` | Bloqueo Trifascicular Avanzado / Completo (BAV Alto Grado + BRDHH + HBAI) | I, II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 43%, amp 0.097 mV); II: positive (presencia 57%, amp 0.096 mV); aVF: positive (presencia 57%, amp 0.06 mV) | 0.93 |
| `RHYTHM-trifascicular_complete` | Bloqueo Trifascicular Avanzado / Completo (BAV Alto Grado + BRDHH + HBAI) | aVR | P negative con presencia ≥ 65% en aVR | aVR: negative (presencia 57%, amp -0.107 mV) | 1.00 |
| `RHYTHM-trifascicular_complete` | Bloqueo Trifascicular Avanzado / Completo (BAV Alto Grado + BRDHH + HBAI) | I, aVF | Eje desde I/aVF dentro de -62° ± 35° | Eje medido=-100° (esperado=-62°, Δ=38°, I=-0.135 mV, aVF=-0.665 mV) | 0.94 |

### `tca_toxicity` — 4/6 fallidos (10 errores) · _sin especificación morfológica_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-382` | Toxicidad Grave por Antidepresivos Tricíclicos (QRS 148 ms + R Alta en aVR) | I, II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 5%, amp 0.086 mV); II: positive (presencia 5%, amp 0.129 mV); aVF: positive (presencia 5%, amp 0.085 mV) | 1.00 |
| `ECG-382` | Toxicidad Grave por Antidepresivos Tricíclicos (QRS 148 ms + R Alta en aVR) | aVR | P negative con presencia ≥ 65% en aVR | aVR: negative (presencia 18%, amp -0.057 mV) | 0.80 |
| `ECG-382` | Toxicidad Grave por Antidepresivos Tricíclicos (QRS 148 ms + R Alta en aVR) | II | Amplitud ≤ 5.5 mV, Einthoven/Goldberger coherentes y polaridad frontal acorde al eje | II negativa (-0.159 mV) imposible con eje 135.5° (Δ=75.5°) | 0.64 |
| `ECG-500` | Sobredosis Crítica por Antidepresivos Tricíclicos con QRS Muy Ancho (168 ms, 138 lpm) | I, II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 4%, amp 0.088 mV); II: positive (presencia 4%, amp 0.13 mV); aVF: positive (presencia 4%, amp 0.084 mV) | 1.00 |
| `ECG-500` | Sobredosis Crítica por Antidepresivos Tricíclicos con QRS Muy Ancho (168 ms, 138 lpm) | aVR | P negative con presencia ≥ 65% en aVR | aVR: negative (presencia 4%, amp -0.11 mV) | 1.00 |
| `ECG-932` | Intoxicación por Antidepresivos Tricíclicos (Amitriptilina · QRS 150 ms · 126 lpm) | I, II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 5%, amp 0.072 mV); II: biphasic (presencia 10%, amp 0.036 mV); aVF: positive (presencia 10%, amp 0.057 mV) | 0.89 |
| `ECG-932` | Intoxicación por Antidepresivos Tricíclicos (Amitriptilina · QRS 150 ms · 126 lpm) | aVR | P negative con presencia ≥ 65% en aVR | aVR: negative (presencia 5%, amp -0.099 mV) | 1.00 |
| `RHYTHM-tca_toxicity` | Intoxicación por Antidepresivos Tricíclicos (Bloqueo Na+) | I, II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 5%, amp 0.084 mV); II: positive (presencia 5%, amp 0.132 mV); aVF: positive (presencia 5%, amp 0.093 mV) | 1.00 |
| `RHYTHM-tca_toxicity` | Intoxicación por Antidepresivos Tricíclicos (Bloqueo Na+) | aVR | P negative con presencia ≥ 65% en aVR | aVR: negative (presencia 5%, amp -0.121 mV) | 1.00 |
| `RHYTHM-tca_toxicity` | Intoxicación por Antidepresivos Tricíclicos (Bloqueo Na+) | II, V1, V6 | Duración QRS ≥ 120 ms | II: 92.3 ms; V1: 112.3 ms; V6: 83.5 ms | 0.91 |

### `avb_1` — 4/10 fallidos (8 errores) · _sin especificación morfológica_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-198` | Bloqueo AV de Primer Grado Marcado (PR 330 ms, 64 lpm) | I, II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: negative (presencia 46%, amp -0.042 mV); II: biphasic (presencia 46%, amp -0.07 mV); aVF: biphasic (presencia 73%, amp -0.041 mV) | 0.81 |
| `ECG-198` | Bloqueo AV de Primer Grado Marcado (PR 330 ms, 64 lpm) | aVR | P negative con presencia ≥ 65% en aVR | aVR: positive (presencia 27%, amp 0.049 mV) | 0.76 |
| `ECG-199` | Bloqueo AV de Primer Grado Extremo con P Sobre la T Previa (PR 375 ms) | I, II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: none (presencia 0%, amp 0 mV); II: none (presencia 0%, amp 0 mV); aVF: negative (presencia 8%, amp -0.032 mV) | 0.73 |
| `ECG-199` | Bloqueo AV de Primer Grado Extremo con P Sobre la T Previa (PR 375 ms) | aVR | P negative con presencia ≥ 65% en aVR | aVR: none (presencia 0%, amp 0 mV) | 0.76 |
| `ECG-586` | Bloqueo AV 1.º Grado Marcado ("Pseudosíndrome Marcapasos" · 64 lpm) | I, II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: biphasic (presencia 36%, amp -0.048 mV); II: biphasic (presencia 55%, amp -0.005 mV); aVF: biphasic (presencia 91%, amp 0.023 mV) | 0.83 |
| `ECG-586` | Bloqueo AV 1.º Grado Marcado ("Pseudosíndrome Marcapasos" · 64 lpm) | aVR | P negative con presencia ≥ 65% en aVR | aVR: biphasic (presencia 27%, amp 0.058 mV) | 0.82 |
| `ECG-821` | Bloqueo AV 1.er Grado Extremo con P Sobre Onda T Previa ("Pseudo-Marcapasos" · PR 318 ms) | I, II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: biphasic (presencia 23%, amp -0.045 mV); II: biphasic (presencia 23%, amp -0.026 mV); aVF: biphasic (presencia 62%, amp 0.047 mV) | 0.77 |
| `ECG-821` | Bloqueo AV 1.er Grado Extremo con P Sobre Onda T Previa ("Pseudo-Marcapasos" · PR 318 ms) | aVR | P negative con presencia ≥ 65% en aVR | aVR: biphasic (presencia 8%, amp 0.059 mV) | 0.80 |

### `wpw_intermittent` — 4/4 fallidos (8 errores) · _sin especificación morfológica_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-817` | Preexcitación Intermitente (WPW Intermitente) de Bajo Riesgo Basal (74 lpm) | I, II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 54%, amp 0.079 mV); II: positive (presencia 54%, amp 0.101 mV); aVF: positive (presencia 54%, amp 0.066 mV) | 0.96 |
| `ECG-817` | Preexcitación Intermitente (WPW Intermitente) de Bajo Riesgo Basal (74 lpm) | aVR | P negative con presencia ≥ 65% en aVR | aVR: negative (presencia 54%, amp -0.088 mV) | 0.96 |
| `ECG-818` | WPW Intermitente en Holter Ambulatorio de Atleta Asintomático (66 lpm) | I, II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 55%, amp 0.074 mV); II: positive (presencia 55%, amp 0.108 mV); aVF: positive (presencia 55%, amp 0.073 mV) | 0.96 |
| `ECG-818` | WPW Intermitente en Holter Ambulatorio de Atleta Asintomático (66 lpm) | aVR | P negative con presencia ≥ 65% en aVR | aVR: negative (presencia 55%, amp -0.091 mV) | 0.95 |
| `ECG-819` | WPW Intermitente con Pérdida Frecuencia-Dependiente de Preexcitación (84 lpm) | I, II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 57%, amp 0.078 mV); II: positive (presencia 57%, amp 0.103 mV); aVF: positive (presencia 64%, amp 0.075 mV) | 0.95 |
| `ECG-819` | WPW Intermitente con Pérdida Frecuencia-Dependiente de Preexcitación (84 lpm) | aVR | P negative con presencia ≥ 65% en aVR | aVR: negative (presencia 57%, amp -0.09 mV) | 0.97 |
| `RHYTHM-wpw_intermittent` | Preexcitación de Wolff-Parkinson-White Intermitente (Alternancia Delta / Normal) | I, II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 54%, amp 0.084 mV); II: positive (presencia 54%, amp 0.107 mV); aVF: positive (presencia 54%, amp 0.064 mV) | 1.00 |
| `RHYTHM-wpw_intermittent` | Preexcitación de Wolff-Parkinson-White Intermitente (Alternancia Delta / Normal) | aVR | P negative con presencia ≥ 65% en aVR | aVR: negative (presencia 54%, amp -0.094 mV) | 1.00 |

### `aflutter` — 4/12 fallidos (7 errores) · _especificada_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-060` | Flutter Auricular Típico con Conducción 2:1 (150 lpm) | III, aVF | Ondas F entre 250 y 350/min en ≥ 2 derivaciones inferiores | II: 300/min (ptp 0.382 mV); III: N/A/min (ptp 0.205 mV); aVF: N/A/min (ptp 0.273 mV) | 0.82 |
| `ECG-065` | Flutter Auricular Típico con Conducción 1:1 de Alto Riesgo (240 lpm) | II, III, aVF | Ondas F entre 250 y 350/min en ≥ 2 derivaciones inferiores | II: N/A/min (ptp 0.343 mV); III: N/A/min (ptp 0.238 mV); aVF: N/A/min (ptp 0.276 mV) | 0.82 |
| `ECG-065` | Flutter Auricular Típico con Conducción 1:1 de Alto Riesgo (240 lpm) | II, aVF | Ondas F negativas en ≥ 2 de II, III, aVF (fracNeg ≥ 0.5, ptp ≥ 0.075 mV) | II: fracNeg=0.326, ptp=0.343 mV; III: fracNeg=0.609, ptp=0.238 mV; aVF: fracNeg=0.417, ptp=0.276 mV | 0.80 |
| `ECG-072` | Flutter Auricular Típico con Aberrancia de Rama Basal (148 lpm) | II, III, aVF | Ondas F negativas en ≥ 2 de II, III, aVF (fracNeg ≥ 0.5, ptp ≥ 0.075 mV) | II: fracNeg=0.433, ptp=0.565 mV; III: fracNeg=0.237, ptp=0.302 mV; aVF: fracNeg=0.352, ptp=0.426 mV | 0.80 |
| `ECG-072` | Flutter Auricular Típico con Aberrancia de Rama Basal (148 lpm) | II | Duración QRS < 120 ms | II: 207.9 ms | 0.90 |
| `ECG-498` | Flutter Auricular con Conducción 1:1 Inestable (246 lpm) | II, III, aVF | Ondas F entre 250 y 350/min en ≥ 2 derivaciones inferiores | II: N/A/min (ptp 0.356 mV); III: N/A/min (ptp 0.237 mV); aVF: N/A/min (ptp 0.282 mV) | 0.82 |
| `ECG-498` | Flutter Auricular con Conducción 1:1 Inestable (246 lpm) | II, aVF | Ondas F negativas en ≥ 2 de II, III, aVF (fracNeg ≥ 0.5, ptp ≥ 0.075 mV) | II: fracNeg=0.284, ptp=0.356 mV; III: fracNeg=0.62, ptp=0.237 mV; aVF: fracNeg=0.415, ptp=0.282 mV | 0.80 |

### `ventricular_aneurysm_inferior` — 4/4 fallidos (7 errores) · _sin especificación morfológica_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-864` | Aneurisma Ventricular Inferior Post-Infarto (Q + ST↑ Persistente en II/III/aVF · 76 lpm) | II | Duración QRS < 120 ms | II: 166.5 ms | 0.90 |
| `ECG-865` | Aneurisma Ventricular Inferior Discinético Confirmado en Eco (70 lpm) | II | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 100%, amp 0.094 mV); II: positive (presencia 58%, amp 0.102 mV); aVF: positive (presencia 92%, amp 0.089 mV) | 0.97 |
| `ECG-865` | Aneurisma Ventricular Inferior Discinético Confirmado en Eco (70 lpm) | II | Duración QRS < 120 ms | II: 163.3 ms | 0.90 |
| `ECG-866` | Aneurisma Ventricular Inferior Asociado a Ectopia Ventricular Ocasional (82 lpm) | II | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 100%, amp 0.073 mV); II: positive (presencia 64%, amp 0.084 mV); aVF: positive (presencia 93%, amp 0.077 mV) | 0.93 |
| `ECG-866` | Aneurisma Ventricular Inferior Asociado a Ectopia Ventricular Ocasional (82 lpm) | II | Duración QRS < 120 ms | II: 155.9 ms | 0.90 |
| `RHYTHM-ventricular_aneurysm_inferior` | Aneurisma Ventricular Inferior Post-Infarto (Q + ST ↑ Persistente en II, III, aVF) | II | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 100%, amp 0.079 mV); II: positive (presencia 62%, amp 0.11 mV); aVF: positive (presencia 100%, amp 0.075 mV) | 0.94 |
| `RHYTHM-ventricular_aneurysm_inferior` | Aneurisma Ventricular Inferior Post-Infarto (Q + ST ↑ Persistente en II, III, aVF) | II | Duración QRS < 120 ms | II: 161.2 ms | 0.90 |

### `s1q3t3` — 4/4 fallidos (6 errores) · _sin especificación morfológica_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-403` | Patrón S1Q3T3 Clásico en Embolia Pulmonar Aguda (McGinn-White, 114 lpm) | II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 100%, amp 0.105 mV); II: positive (presencia 5%, amp 0.156 mV); aVF: positive (presencia 47%, amp 0.095 mV) | 0.99 |
| `ECG-404` | Sobrecarga Aguda del Ventrículo Derecho en TEP Masivo (130 lpm + Eje Derecho) | II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 91%, amp 0.102 mV); II: positive (presencia 5%, amp 0.158 mV); aVF: positive (presencia 36%, amp 0.096 mV) | 1.00 |
| `ECG-404` | Sobrecarga Aguda del Ventrículo Derecho en TEP Masivo (130 lpm + Eje Derecho) | aVR | P negative con presencia ≥ 65% en aVR | aVR: negative (presencia 46%, amp -0.124 mV) | 1.00 |
| `ECG-968` | Patrón S1Q3T3 (McGinn-White) en Tromboembolia Pulmonar Aguda (116 lpm) | II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 100%, amp 0.105 mV); II: positive (presencia 5%, amp 0.156 mV); aVF: positive (presencia 42%, amp 0.095 mV) | 0.99 |
| `RHYTHM-s1q3t3` | Patrón S1Q3T3 (Sobrecarga Aguda del VD) | II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 84%, amp 0.099 mV); II: positive (presencia 5%, amp 0.155 mV); aVF: positive (presencia 53%, amp 0.092 mV) | 0.99 |
| `RHYTHM-s1q3t3` | Patrón S1Q3T3 (Sobrecarga Aguda del VD) | aVR | P negative con presencia ≥ 65% en aVR | aVR: negative (presencia 53%, amp -0.12 mV) | 1.00 |

### `lbbb_incomplete` — 4/4 fallidos (6 errores) · _sin especificación morfológica_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-811` | Bloqueo Incompleto de Rama Izquierda (BRII) en Hipertenso Crónico (74 lpm) | II | Duración QRS < 120 ms | II: 158.9 ms | 0.90 |
| `ECG-812` | BRII Evolucionando en Estenosis Aórtica Moderada (68 lpm) | aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 100%, amp 0.109 mV); II: positive (presencia 100%, amp 0.149 mV); aVF: none (presencia 0%, amp 0 mV) | 0.96 |
| `ECG-812` | BRII Evolucionando en Estenosis Aórtica Moderada (68 lpm) | II | Duración QRS < 120 ms | II: 144.8 ms | 0.90 |
| `ECG-813` | BRII en Cardiopatía Isquémica Crónica Estable (78 lpm) | II | Duración QRS < 120 ms | II: 170.9 ms | 0.90 |
| `RHYTHM-lbbb_incomplete` | Bloqueo Incompleto de Rama Izquierda (BIRIHH) | aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 100%, amp 0.098 mV); II: positive (presencia 83%, amp 0.134 mV); aVF: none (presencia 0%, amp 0 mV) | 0.96 |
| `RHYTHM-lbbb_incomplete` | Bloqueo Incompleto de Rama Izquierda (BIRIHH) | II | Duración QRS < 120 ms | II: 187.2 ms | 0.90 |

### `atrial_infarction_isolated` — 4/4 fallidos (4 errores) · _sin especificación morfológica_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-858` | Infarto Auricular Aislado (Signos de Liu: Desnivel PTa/PR sin ↑ST Ventricular · 92 lpm) | II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 73%, amp -0.007 mV); II: positive (presencia 7%, amp 0.207 mV); aVF: positive (presencia 13%, amp 0.208 mV) | 0.94 |
| `ECG-859` | Infarto Auricular Aislado de Aurícula Derecha con Ectopia Auricular (98 lpm) | I | P positive con presencia ≥ 65% en I, II, aVF | I: biphasic (presencia 100%, amp -0.009 mV); II: positive (presencia 88%, amp 0.215 mV); aVF: positive (presencia 94%, amp 0.205 mV) | 0.97 |
| `ECG-860` | Infarto Auricular Aislado Precediendo a Fibrilación Auricular Post-Angina (86 lpm) | I, II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 64%, amp 0.01 mV); II: positive (presencia 7%, amp 0.208 mV); aVF: positive (presencia 7%, amp 0.201 mV) | 0.93 |
| `RHYTHM-atrial_infarction_isolated` | Infarto Auricular Aislado (Signos de Liu: Elevación/Descenso PTa + Taquiarritmia) | II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 73%, amp -0.007 mV); II: positive (presencia 7%, amp 0.207 mV); aVF: positive (presencia 13%, amp 0.208 mV) | 0.94 |

### `cabrera_chapman_lbbb` — 4/4 fallidos (4 errores) · _sin especificación morfológica_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-861` | Signo de Cabrera y Chapman sobre BRIHH (Cicatriz Previa Anterior/Lateral · 74 lpm) | II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 100%, amp 0.095 mV); II: biphasic (presencia 33%, amp 0.019 mV); aVF: positive (presencia 62%, amp 0.08 mV) | 0.98 |
| `ECG-862` | Signo de Cabrera Marcado en V3–V4 en Miocardiopatía Isquémica con BRIHH (68 lpm) | II | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 100%, amp 0.095 mV); II: none (presencia 0%, amp 0 mV); aVF: positive (presencia 100%, amp 0.083 mV) | 0.96 |
| `ECG-863` | Signo de Chapman Lateral en Paciente con BRIHH y FEVI Deprimida (78 lpm) | II | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 100%, amp 0.085 mV); II: none (presencia 0%, amp 0 mV); aVF: positive (presencia 67%, amp 0.084 mV) | 0.94 |
| `RHYTHM-cabrera_chapman_lbbb` | Signo de Cabrera y Chapman sobre BRIHH (Necrosis Previa/Subaguda) | II | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 100%, amp 0.095 mV); II: none (presencia 0%, amp 0 mV); aVF: positive (presencia 77%, amp 0.078 mV) | 0.94 |

### `amyloidosis_low_voltage` — 3/3 fallidos (7 errores) · _sin especificación morfológica_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-419` | Amiloidosis Cardíaca (Bajo Voltaje + Pseudoinfarto QS en V1–V3 + PR Largo) | II | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 69%, amp 0.045 mV); II: none (presencia 0%, amp 0 mV); aVF: positive (presencia 100%, amp 0.038 mV) | 0.80 |
| `ECG-419` | Amiloidosis Cardíaca (Bajo Voltaje + Pseudoinfarto QS en V1–V3 + PR Largo) | II | Duración QRS < 120 ms | II: N/A ms | 0.20 |
| `ECG-973` | Amiloidosis Cardíaca (Disociación Microvoltaje ECG vs Hipertrofia en Eco · 76 lpm) | II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 77%, amp 0.043 mV); II: none (presencia 0%, amp 0 mV); aVF: positive (presencia 60%, amp 0.039 mV) | 0.79 |
| `ECG-973` | Amiloidosis Cardíaca (Disociación Microvoltaje ECG vs Hipertrofia en Eco · 76 lpm) | aVR | P negative con presencia ≥ 65% en aVR | aVR: none (presencia 0%, amp 0 mV) | 0.90 |
| `ECG-973` | Amiloidosis Cardíaca (Disociación Microvoltaje ECG vs Hipertrofia en Eco · 76 lpm) | II | Duración QRS < 120 ms | II: N/A ms | 0.20 |
| `RHYTHM-amyloidosis_low_voltage` | Amiloidosis Cardíaca (Bajo Voltaje + Pseudoinfarto V1–V3) | II | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 69%, amp 0.045 mV); II: none (presencia 0%, amp 0 mV); aVF: positive (presencia 100%, amp 0.038 mV) | 0.80 |
| `RHYTHM-amyloidosis_low_voltage` | Amiloidosis Cardíaca (Bajo Voltaje + Pseudoinfarto V1–V3) | II | Duración QRS < 120 ms | II: N/A ms | 0.20 |

### `pericarditis` — 3/5 fallidos (6 errores) · _sin especificación morfológica_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-414` | Pericarditis Aguda Estadio I (ST Cóncavo Difuso + Descenso PR / Signo de Spodick) | I, II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 31%, amp 0.158 mV); II: positive (presencia 31%, amp 0.239 mV); aVF: positive (presencia 56%, amp 0.159 mV) | 1.00 |
| `ECG-414` | Pericarditis Aguda Estadio I (ST Cóncavo Difuso + Descenso PR / Signo de Spodick) | aVR | P negative con presencia ≥ 65% en aVR | aVR: negative (presencia 19%, amp -0.202 mV) | 1.00 |
| `ECG-960` | Pericarditis Aguda Estadio I (ST Cóncavo Difuso + Descenso PR · 98 lpm) | I | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 44%, amp 0.158 mV); II: positive (presencia 69%, amp 0.235 mV); aVF: positive (presencia 75%, amp 0.158 mV) | 1.00 |
| `ECG-960` | Pericarditis Aguda Estadio I (ST Cóncavo Difuso + Descenso PR · 98 lpm) | aVR | P negative con presencia ≥ 65% en aVR | aVR: negative (presencia 44%, amp -0.194 mV) | 1.00 |
| `RHYTHM-pericarditis` | Pericarditis Aguda (Estadio I) | I | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 65%, amp 0.162 mV); II: positive (presencia 82%, amp 0.231 mV); aVF: positive (presencia 77%, amp 0.151 mV) | 1.00 |
| `RHYTHM-pericarditis` | Pericarditis Aguda (Estadio I) | aVR | P negative con presencia ≥ 65% en aVR | aVR: negative (presencia 59%, amp -0.196 mV) | 1.00 |

### `pacemaker_ddd` — 3/3 fallidos (6 errores) · _sin especificación morfológica_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-436` | Marcapasos Bicameral Secuencial (Modo DDD, 72 lpm) | I, II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: none (presencia 0%, amp 0 mV); II: negative (presencia 8%, amp -0.035 mV); aVF: none (presencia 0%, amp 0 mV) | 0.74 |
| `ECG-436` | Marcapasos Bicameral Secuencial (Modo DDD, 72 lpm) | aVR | P negative con presencia ≥ 65% en aVR | aVR: none (presencia 0%, amp 0 mV) | 0.76 |
| `ECG-996` | Marcapasos Bicameral DDD Secuencial Auriculoventricular (74 lpm) | I, II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: none (presencia 0%, amp 0 mV); II: none (presencia 0%, amp 0 mV); aVF: positive (presencia 8%, amp 0.16 mV) | 0.84 |
| `ECG-996` | Marcapasos Bicameral DDD Secuencial Auriculoventricular (74 lpm) | aVR | P negative con presencia ≥ 65% en aVR | aVR: none (presencia 0%, amp 0 mV) | 0.76 |
| `RHYTHM-pacemaker_ddd` | Marcapasos Bicameral Secuencial (Modo DDD) | I, II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: none (presencia 0%, amp 0 mV); II: none (presencia 0%, amp 0 mV); aVF: positive (presencia 17%, amp 0.105 mV) | 0.79 |
| `RHYTHM-pacemaker_ddd` | Marcapasos Bicameral Secuencial (Modo DDD) | aVR | P negative con presencia ≥ 65% en aVR | aVR: none (presencia 0%, amp 0 mV) | 0.76 |

### `lgl_syndrome` — 3/3 fallidos (6 errores) · _sin especificación morfológica_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-585` | Síndrome de Lown-Ganong-Levine (PR Corto sin Onda Delta · 79 lpm) | I, II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: negative (presencia 31%, amp -0.058 mV); II: negative (presencia 39%, amp -0.097 mV); aVF: negative (presencia 46%, amp -0.044 mV) | 0.91 |
| `ECG-585` | Síndrome de Lown-Ganong-Levine (PR Corto sin Onda Delta · 79 lpm) | aVR | P negative con presencia ≥ 65% en aVR | aVR: positive (presencia 46%, amp 0.073 mV) | 0.92 |
| `ECG-841` | Síndrome de Lown-Ganong-Levine (LGL · PR 98 ms + QRS Estrecho) (74 lpm) | I, II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: negative (presencia 31%, amp -0.073 mV); II: biphasic (presencia 23%, amp -0.029 mV); aVF: biphasic (presencia 23%, amp -0.017 mV) | 0.94 |
| `ECG-841` | Síndrome de Lown-Ganong-Levine (LGL · PR 98 ms + QRS Estrecho) (74 lpm) | aVR | P negative con presencia ≥ 65% en aVR | aVR: positive (presencia 31%, amp 0.089 mV) | 0.98 |
| `RHYTHM-lgl_syndrome` | Síndrome de Lown-Ganong-Levine (LGL) | I, II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: negative (presencia 39%, amp -0.064 mV); II: negative (presencia 31%, amp -0.046 mV); aVF: negative (presencia 46%, amp -0.022 mV) | 0.93 |
| `RHYTHM-lgl_syndrome` | Síndrome de Lown-Ganong-Levine (LGL) | aVR | P negative con presencia ≥ 65% en aVR | aVR: positive (presencia 39%, amp 0.079 mV) | 0.94 |

### `dressler_syndrome` — 3/4 fallidos (6 errores) · _sin especificación morfológica_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-867` | Síndrome de Dressler Clásico a las 4 Semanas Post-IAM (98 lpm) | I, II | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 44%, amp 0.151 mV); II: positive (presencia 50%, amp 0.227 mV); aVF: positive (presencia 69%, amp 0.121 mV) | 0.99 |
| `ECG-867` | Síndrome de Dressler Clásico a las 4 Semanas Post-IAM (98 lpm) | aVR | P negative con presencia ≥ 65% en aVR | aVR: negative (presencia 56%, amp -0.192 mV) | 1.00 |
| `ECG-869` | Síndrome de Dressler Subagudo Post-Cirugía de Revascularización (92 lpm) | I, II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 47%, amp 0.15 mV); II: positive (presencia 13%, amp 0.208 mV); aVF: positive (presencia 40%, amp 0.13 mV) | 1.00 |
| `ECG-869` | Síndrome de Dressler Subagudo Post-Cirugía de Revascularización (92 lpm) | aVR | P negative con presencia ≥ 65% en aVR | aVR: negative (presencia 27%, amp -0.177 mV) | 1.00 |
| `RHYTHM-dressler_syndrome` | Síndrome de Dressler (Pericarditis Tardía Post-Infarto) | I, II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 50%, amp 0.153 mV); II: positive (presencia 44%, amp 0.227 mV); aVF: positive (presencia 63%, amp 0.122 mV) | 0.99 |
| `RHYTHM-dressler_syndrome` | Síndrome de Dressler (Pericarditis Tardía Post-Infarto) | aVR | P negative con presencia ≥ 65% en aVR | aVR: negative (presencia 44%, amp -0.192 mV) | 1.00 |

### `sinus_tachy` — 3/15 fallidos (4 errores) · _sin especificación morfológica_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-018` | Taquicardia Sinusal Intensa por Deshidratación (142 lpm) | aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 71%, amp 0.113 mV); II: positive (presencia 71%, amp 0.195 mV); aVF: positive (presencia 58%, amp 0.128 mV) | 1.00 |
| `ECG-019` | Taquicardia Sinusal Rápida por Tirotoxicosis (156 lpm) | I, II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: biphasic (presencia 8%, amp 0.004 mV); II: positive (presencia 8%, amp 0.216 mV); aVF: positive (presencia 19%, amp 0.092 mV) | 0.99 |
| `ECG-019` | Taquicardia Sinusal Rápida por Tirotoxicosis (156 lpm) | aVR | P negative con presencia ≥ 65% en aVR | aVR: negative (presencia 8%, amp -0.183 mV) | 1.00 |
| `ECG-514` | Taquicardia Sinusal Secundaria a Sepsis Febril (136 lpm) | I | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 56%, amp 0.125 mV); II: positive (presencia 70%, amp 0.169 mV); aVF: positive (presencia 70%, amp 0.11 mV) | 1.00 |

### `stemi_anteroseptal` — 3/7 fallidos (4 errores) · _sin especificación morfológica_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-274` | IAMCEST Anteroseptal Severo con Taquicardia Sinusal (114 lpm) | aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 100%, amp 0.105 mV); II: positive (presencia 68%, amp 0.14 mV); aVF: positive (presencia 37%, amp 0.084 mV) | 0.99 |
| `ECG-284` | IAMCEST Anteroseptal con Desviación Izquierda Asociada (-35°) | II | Duración QRS < 120 ms | II: 141.1 ms | 0.91 |
| `ECG-617` | IAMCEST Anteroseptal Agudo V1–V4 (94 lpm) | II | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 88%, amp 0.107 mV); II: positive (presencia 44%, amp 0.156 mV); aVF: positive (presencia 94%, amp 0.093 mV) | 1.00 |
| `ECG-617` | IAMCEST Anteroseptal Agudo V1–V4 (94 lpm) | aVR | P negative con presencia ≥ 65% en aVR | aVR: negative (presencia 63%, amp -0.128 mV) | 1.00 |

### `avb_2_advanced` — 3/7 fallidos (3 errores) · _sin especificación morfológica_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-213` | Bloqueo AV de Alto Grado 3:1 con Bradicardia Severa (P 84 / QRS 28 lpm) | II | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 100%, amp 0.1 mV); II: positive (presencia 44%, amp 0.089 mV); aVF: positive (presencia 100%, amp 0.093 mV) | 0.96 |
| `ECG-491` | Bloqueo AV de Alto Grado 3:1 con Síncope Agudo (26 lpm) | II | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 100%, amp 0.094 mV); II: none (presencia 0%, amp 0 mV); aVF: positive (presencia 100%, amp 0.091 mV) | 0.95 |
| `ECG-589` | Bloqueo AV Avanzado 3:1 con QRS Ancho Infranodal (84 lpm Auricular) | II | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 100%, amp 0.102 mV); II: positive (presencia 50%, amp 0.119 mV); aVF: positive (presencia 100%, amp 0.094 mV) | 0.98 |

### `hypothyroidism` — 3/3 fallidos (3 errores) · _sin especificación morfológica_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-384` | Hipotiroidismo / Mixedema Severo (Bradicardia 48 lpm + Bajo Voltaje + T Aplanadas) | I | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 63%, amp 0.04 mV); II: positive (presencia 100%, amp 0.059 mV); aVF: positive (presencia 75%, amp 0.046 mV) | 0.80 |
| `ECG-928` | Hipotiroidismo Primario Severo / Mixedema (46 lpm + Bajo Voltaje + T Planas) | I | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 63%, amp 0.052 mV); II: positive (presencia 100%, amp 0.06 mV); aVF: positive (presencia 100%, amp 0.042 mV) | 0.82 |
| `RHYTHM-hypothyroidism` | Hipotiroidismo / Mixedema (Bradicardia + Bajo Voltaje + Ondas T Aplanadas) | I | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 63%, amp 0.04 mV); II: positive (presencia 100%, amp 0.059 mV); aVF: positive (presencia 75%, amp 0.046 mV) | 0.80 |

### `asystole` — 3/9 fallidos (3 errores) · _especificada_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-466` | Asistolia con Deriva Basal Respiratoria Pasiva / Movimiento | III, V4 | Amplitud pico-a-pico < 0.15 mV en las 12 derivaciones | ptp(mV)=[I:0.11, II:0.134, III:0.196, aVR:0.093, aVL:0.148, aVF:0.148, V1:0.071, V2:0.067, V3:0.138, V4:0.161, V5:0.145, V6:0.112] | 0.95 |
| `ECG-467` | Asistolia con Artefacto Muscular Fino Superpuesto | III | Amplitud pico-a-pico < 0.15 mV en las 12 derivaciones | ptp(mV)=[I:0.089, II:0.099, III:0.154, aVR:0.062, aVL:0.112, aVF:0.125, V1:0.052, V2:0.056, V3:0.082, V4:0.096, V5:0.095, V6:0.085] | 0.95 |
| `ECG-470` | Asistolia con Oscilación Basal Amplia por Desconexión Parcial | I, II, III, aVL, aVF, V3, V4, V5, V6 | Amplitud pico-a-pico < 0.15 mV en las 12 derivaciones | ptp(mV)=[I:0.169, II:0.206, III:0.297, aVR:0.143, aVL:0.225, aVF:0.225, V1:0.108, V2:0.101, V3:0.211, V4:0.247, V5:0.222, V6:0.171] | 0.95 |

### `ebstein_anomaly` — 3/3 fallidos (3 errores) · _sin especificación morfológica_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-948` | Anomalía de Ebstein (Ondas "P del Himalaya" + PR Largo + BRDHH Atípico · 84 lpm) | I | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 65%, amp 0.3 mV); II: positive (presencia 100%, amp 0.421 mV); aVF: positive (presencia 100%, amp 0.271 mV) | 1.00 |
| `ECG-949` | Anomalía de Ebstein del Adulto con Cianosis Leve y Eje Derecho (78 lpm) | I | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 63%, amp 0.332 mV); II: positive (presencia 100%, amp 0.463 mV); aVF: positive (presencia 100%, amp 0.298 mV) | 1.00 |
| `RHYTHM-ebstein_anomaly` | Anomalía de Ebstein (Ondas "P del Himalaya" + BRDHH Atípico / Polifásico) | I | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 56%, amp 0.299 mV); II: positive (presencia 100%, amp 0.421 mV); aVF: positive (presencia 100%, amp 0.27 mV) | 1.00 |

### `pacemaker_runaway` — 3/4 fallidos (3 errores) · _sin especificación morfológica_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-979` | Marcapasos Desbocado ("Runaway Pacemaker" · Emergencia de Hardware · 168 lpm) | I, aVF | Eje desde I/aVF dentro de -40° ± 35° | Eje medido=0.6° (esperado=-40°, Δ=40.6°, I=0.991 mV, aVF=0.009 mV) | 0.96 |
| `ECG-980` | Marcapasos Desbocado Extremo Post-Electrocauterio (188 lpm) | I, aVF | Eje desde I/aVF dentro de -44° ± 35° | Eje medido=9° (esperado=-44°, Δ=53°, I=0.998 mV, aVF=0.137 mV) | 0.96 |
| `RHYTHM-pacemaker_runaway` | Marcapasos Desbocado ("Runaway Pacemaker" · Emergencia de Generador) | I, aVF | Eje desde I/aVF dentro de -40° ± 35° | Eje medido=6.8° (esperado=-40°, Δ=46.8°, I=0.981 mV, aVF=0.102 mV) | 0.96 |

### `lead_reversal_la_ll` — 3/3 fallidos (3 errores) · _sin especificación morfológica_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-982` | Inversión de Electrodos LA ↔ LL (P en I > P en II · III Invertida · aVR Normal · 72 lpm) | aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 100%, amp 0.126 mV); II: positive (presencia 100%, amp 0.093 mV); aVF: positive (presencia 22%, amp 0.038 mV) | 0.90 |
| `ECG-983` | Inversión Técnica LA ↔ LL con Eje Simulado Izquierdo en Paciente Sano (66 lpm) | aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 100%, amp 0.142 mV); II: positive (presencia 100%, amp 0.1 mV); aVF: none (presencia 0%, amp 0 mV) | 0.92 |
| `RHYTHM-lead_reversal_la_ll` | Inversión de Electrodos (Brazo Izquierdo / Pierna Izquierda: LA ↔ LL) | aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 100%, amp 0.126 mV); II: positive (presencia 100%, amp 0.094 mV); aVF: positive (presencia 22%, amp 0.039 mV) | 0.91 |

### `pacemaker_crt` — 2/2 fallidos (6 errores) · _sin especificación morfológica_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-437` | Marcapasos Resincronizador Biventricular (Modo TRC, R Alta en V1) | I, II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 15%, amp 0.165 mV); II: none (presencia 0%, amp 0 mV); aVF: positive (presencia 8%, amp 0.154 mV) | 0.92 |
| `ECG-437` | Marcapasos Resincronizador Biventricular (Modo TRC, R Alta en V1) | aVR | P negative con presencia ≥ 65% en aVR | aVR: none (presencia 0%, amp 0 mV) | 0.76 |
| `ECG-437` | Marcapasos Resincronizador Biventricular (Modo TRC, R Alta en V1) | I, aVF | Eje desde I/aVF dentro de -18° ± 35° | Eje medido=62.1° (esperado=-18°, Δ=80.1°, I=0.159 mV, aVF=0.26 mV) | 0.97 |
| `RHYTHM-pacemaker_crt` | Marcapasos Biventricular / Resincronización (TRC) | I, II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: none (presencia 0%, amp 0 mV); II: none (presencia 0%, amp 0 mV); aVF: none (presencia 0%, amp 0 mV) | 0.76 |
| `RHYTHM-pacemaker_crt` | Marcapasos Biventricular / Resincronización (TRC) | aVR | P negative con presencia ≥ 65% en aVR | aVR: none (presencia 0%, amp 0 mV) | 0.76 |
| `RHYTHM-pacemaker_crt` | Marcapasos Biventricular / Resincronización (TRC) | I, aVF | Eje desde I/aVF dentro de 42° ± 35° | Eje medido=83.7° (esperado=42°, Δ=41.7°, I=0.049 mV, aVF=0.382 mV) | 0.97 |

### `sick_sinus` — 2/2 fallidos (4 errores) · _sin especificación morfológica_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-033` | Síndrome Taquicardia-Bradicardia (Nodo Sinusal Enfermo) | I, II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 46%, amp 0.078 mV); II: positive (presencia 46%, amp 0.114 mV); aVF: positive (presencia 46%, amp 0.079 mV) | 0.98 |
| `ECG-033` | Síndrome Taquicardia-Bradicardia (Nodo Sinusal Enfermo) | aVR | P negative con presencia ≥ 65% en aVR | aVR: negative (presencia 46%, amp -0.094 mV) | 1.00 |
| `RHYTHM-sick_sinus` | Síndrome del Nodo Sinusal Enfermo | I, II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 50%, amp 0.084 mV); II: positive (presencia 50%, amp 0.116 mV); aVF: positive (presencia 50%, amp 0.077 mV) | 0.97 |
| `RHYTHM-sick_sinus` | Síndrome del Nodo Sinusal Enfermo | aVR | P negative con presencia ≥ 65% en aVR | aVR: negative (presencia 50%, amp -0.097 mV) | 1.00 |

### `low_voltage_limb` — 2/2 fallidos (4 errores) · _sin especificación morfológica_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-418` | Bajo Voltaje Aislado en Miembros (< 5 mm Frontal con Precordiales Normales) | I, II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 23%, amp 0.034 mV); II: positive (presencia 62%, amp 0.04 mV); aVF: positive (presencia 23%, amp 0.036 mV) | 0.71 |
| `ECG-418` | Bajo Voltaje Aislado en Miembros (< 5 mm Frontal con Precordiales Normales) | aVR | P negative con presencia ≥ 65% en aVR | aVR: negative (presencia 15%, amp -0.039 mV) | 0.72 |
| `RHYTHM-low_voltage_limb` | Bajo Voltaje Aislado en Miembros (Plano Frontal < 5 mm) | I, II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 23%, amp 0.034 mV); II: positive (presencia 62%, amp 0.04 mV); aVF: positive (presencia 23%, amp 0.036 mV) | 0.71 |
| `RHYTHM-low_voltage_limb` | Bajo Voltaje Aislado en Miembros (Plano Frontal < 5 mm) | aVR | P negative con presencia ≥ 65% en aVR | aVR: negative (presencia 15%, amp -0.039 mV) | 0.72 |

### `pericarditis_stage2` — 2/7 fallidos (4 errores) · _sin especificación morfológica_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-658` | Pericarditis Aguda Estadio II Urémica Subaguda (92 lpm) | I | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 40%, amp 0.111 mV); II: positive (presencia 73%, amp 0.167 mV); aVF: positive (presencia 73%, amp 0.11 mV) | 1.00 |
| `ECG-658` | Pericarditis Aguda Estadio II Urémica Subaguda (92 lpm) | aVR | P negative con presencia ≥ 65% en aVR | aVR: negative (presencia 53%, amp -0.138 mV) | 1.00 |
| `ECG-660` | Pericarditis Aguda Estadio II Idiopática Temprana (Día 3 · 96 lpm) | I, II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 13%, amp 0.106 mV); II: positive (presencia 13%, amp 0.165 mV); aVF: positive (presencia 19%, amp 0.106 mV) | 1.00 |
| `ECG-660` | Pericarditis Aguda Estadio II Idiopática Temprana (Día 3 · 96 lpm) | aVR | P negative con presencia ≥ 65% en aVR | aVR: negative (presencia 6%, amp -0.133 mV) | 1.00 |

### `avnrt` — 2/13 fallidos (2 errores) · _especificada_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-080` | TRNAV con Descenso Funcional del Segmento ST (188 lpm) | V1 | ≤ 35% de latidos con P' más allá de 70 ms desde inicio QRS | II: 1/31 latidos con P' > 70 ms (RP' medio 176 ms); III: 5/31 latidos con P' > 70 ms (RP' medio 165.2 ms); aVF: 3/31 latidos con P' > 70 ms (RP' medio 124.7 ms); V1: 11/31 latidos con P' > 70 ms (RP' medio 124.7 ms) | 0.82 |
| `ECG-534` | TRNAV Típica con Infradesnivel ST Funcional (188 lpm) | V1 | ≤ 35% de latidos con P' más allá de 70 ms desde inicio QRS | II: 1/31 latidos con P' > 70 ms (RP' medio 154 ms); III: 4/31 latidos con P' > 70 ms (RP' medio 161 ms); aVF: 3/31 latidos con P' > 70 ms (RP' medio 126.7 ms); V1: 14/31 latidos con P' > 70 ms (RP' medio 126.7 ms) | 0.80 |

### `stemi_anterolateral` — 2/5 fallidos (2 errores) · _sin especificación morfológica_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-282` | IAMCEST Anterolateral Extenso con Shock y Taquicardia (122 lpm) | I, aVF | Eje desde I/aVF dentro de 24° ± 35° | Eje medido=-15.9° (esperado=24°, Δ=39.9°, I=1.096 mV, aVF=-0.271 mV) | 0.97 |
| `ECG-287` | IAMCEST Anterolateral con Descenso Especular Inferior Profundo | I, aVF | Eje desde I/aVF dentro de 22° ± 35° | Eje medido=-26° (esperado=22°, Δ=48°, I=1.111 mV, aVF=-0.47 mV) | 0.97 |

### `stemi_lateral` — 2/5 fallidos (2 errores) · _sin especificación morfológica_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-290` | IAMCEST Lateral Severo con Taquicardia (108 lpm, ST +0.40 mV) | II | Duración QRS < 120 ms | II: 130.7 ms | 0.90 |
| `ECG-291` | IAMCEST Lateral con Cambios Recíprocos en Cara Inferior | II | Duración QRS < 120 ms | II: 120.5 ms | 0.90 |

### `stemi_high_lateral` — 2/6 fallidos (2 errores) · _sin especificación morfológica_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-292` | IAMCEST Lateral Alto (Signo de la Bandera Sudafricana: I, aVL, V2) | II | Duración QRS < 120 ms | II: 134.1 ms | 0.90 |
| `ECG-296` | IAMCEST Lateral Alto con Eje Izquierdo (-25°) | II | Duración QRS < 120 ms | II: 131.3 ms | 0.90 |

### `hypomagnesemia` — 2/5 fallidos (2 errores) · _sin especificación morfológica_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-370` | Hipomagnesemia Combinada con Hipopotasemia (QTc > 500 ms) | II | Duración QRS < 120 ms | II: 172.2 ms | 0.90 |
| `RHYTHM-hypomagnesemia` | Hipomagnesemia | aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 93%, amp 0.079 mV); II: positive (presencia 86%, amp 0.1 mV); aVF: positive (presencia 29%, amp 0.076 mV) | 0.97 |

### `copd_emphysema` — 2/2 fallidos (2 errores) · _sin especificación morfológica_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-413` | EPOC / Enfisema Pulmonar (P Pulmonar + Rotación Horaria + S hasta V6) | I | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 60%, amp 0.111 mV); II: positive (presencia 100%, amp 0.152 mV); aVF: positive (presencia 100%, amp 0.098 mV) | 1.00 |
| `RHYTHM-copd_emphysema` | EPOC / Enfisema Pulmonar (P Pulmonar + Rotación Horaria + Bajo Voltaje) | I | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 60%, amp 0.11 mV); II: positive (presencia 100%, amp 0.151 mV); aVF: positive (presencia 100%, amp 0.098 mV) | 1.00 |

### `pacemaker_failure_capture` — 2/3 fallidos (2 errores) · _sin especificación morfológica_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-490` | Bloqueo AV Completo con Fallo de Captura de Marcapasos (Emergencia) | II, V1, V6 | Duración QRS ≥ 120 ms | II: 59.7 ms; V1: 69.8 ms; V6: 65.2 ms | 0.91 |
| `RHYTHM-pacemaker_failure_capture` | Fallo de Captura de Marcapasos | II, V1, V6 | Duración QRS ≥ 120 ms | II: 62.3 ms; V1: 105.7 ms; V6: 62.8 ms | 0.91 |

### `cpvt` — 2/4 fallidos (2 errores) · _sin especificación morfológica_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-774` | TV Polimórfica Catecolaminérgica (CPVT) Inducida por Carrera (166 lpm) | I, aVF | Eje desde I/aVF dentro de 35° ± 35° | Eje medido=-106.4° (esperado=35°, Δ=141.4°, I=-0.033 mV, aVF=-0.097 mV) | 0.47 |
| `ECG-775` | CPVT Desencadenada en Natación con Alternancia Adrenérgica (182 lpm) | II | Amplitud ≤ 5.5 mV, Einthoven/Goldberger coherentes y polaridad frontal acorde al eje | II negativa (-0.31 mV) imposible con eje 45.5° (Δ=14.5°) | 0.46 |

### `pacemaker_pmt` — 2/4 fallidos (2 errores) · _sin especificación morfológica_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-976` | Taquicardia Mediada por Marcapasos (PMT / Asa Sin Fin al Upper Rate · 124 lpm) | I, aVF | Eje desde I/aVF dentro de -35° ± 35° | Eje medido=1.8° (esperado=-35°, Δ=36.8°, I=0.867 mV, aVF=0.024 mV) | 0.97 |
| `RHYTHM-pacemaker_pmt` | Taquicardia Mediada por Marcapasos (PMT / Asa Sin Fin) | I, aVF | Eje desde I/aVF dentro de -35° ± 35° | Eje medido=0.8° (esperado=-35°, Δ=35.8°, I=0.861 mV, aVF=0.01 mV) | 0.97 |

### `old_q_inferior` — 1/3 fallidos (2 errores) · _sin especificación morfológica_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-902` | Cicatriz Antigua Inferior con Q Profunda en II, III y aVF (68 lpm) | II | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 100%, amp 0.099 mV); II: positive (presencia 25%, amp 0.15 mV); aVF: positive (presencia 92%, amp 0.092 mV) | 0.98 |
| `ECG-902` | Cicatriz Antigua Inferior con Q Profunda en II, III y aVF (68 lpm) | II | Duración QRS < 120 ms | II: 181.8 ms | 0.90 |

### `electrical_alternans` — 1/4 fallidos (2 errores) · _sin especificación morfológica_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `RHYTHM-electrical_alternans` | Alternancia Eléctrica (Derrame / Taponamiento) | I, II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 20%, amp 0.091 mV); II: positive (presencia 20%, amp 0.139 mV); aVF: positive (presencia 20%, amp 0.094 mV) | 1.00 |
| `RHYTHM-electrical_alternans` | Alternancia Eléctrica (Derrame / Taponamiento) | aVR | P negative con presencia ≥ 65% en aVR | aVR: negative (presencia 15%, amp -0.117 mV) | 1.00 |

### `phase3_aberrancy` — 1/4 fallidos (2 errores) · _sin especificación morfológica_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-778` | Aberrancia Fase 3 Taquicardia-Dependiente en Estrés Agudo (94 lpm) | I, II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 63%, amp 0.104 mV); II: positive (presencia 63%, amp 0.152 mV); aVF: positive (presencia 63%, amp 0.102 mV) | 1.00 |
| `ECG-778` | Aberrancia Fase 3 Taquicardia-Dependiente en Estrés Agudo (94 lpm) | aVR | P negative con presencia ≥ 65% en aVR | aVR: negative (presencia 63%, amp -0.127 mV) | 1.00 |

### `ventricular_bigeminy` — 1/10 fallidos (1 errores) · _sin especificación morfológica_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-135` | Bigeminismo Ventricular Clásico (72 lpm) | III | Amplitud ≤ 5.5 mV, Einthoven/Goldberger coherentes y polaridad frontal acorde al eje | III negativa (-0.111 mV) imposible con eje 43.6° (Δ=76.4°) | 0.70 |

### `ventricular_couplet` — 1/12 fallidos (1 errores) · _sin especificación morfológica_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-156` | Tripletas Ventriculares con Baja Amplitud Basal (0.76 mV) | III | Amplitud ≤ 5.5 mV, Einthoven/Goldberger coherentes y polaridad frontal acorde al eje | III negativa (-0.535 mV) imposible con eje 44.4° (Δ=75.6°) | 0.79 |

### `wide_tachy` — 1/4 fallidos (1 errores) · _sin especificación morfológica_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-494` | Taquicardia de Complejo Ancho Muy Rápida Inestable (214 lpm) | aVR | Amplitud ≤ 5.5 mV, Einthoven/Goldberger coherentes y polaridad frontal acorde al eje | aVR positiva (+0.381 mV) imposible con eje -25.8° (Δ=124.2°) | 0.79 |

### `nsvt` — 1/7 fallidos (1 errores) · _sin especificación morfológica_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-166` | Taquicardia Ventricular No Sostenida (TVNS) Clásica (Salvas 3–5 latidos) | III | Amplitud ≤ 5.5 mV, Einthoven/Goldberger coherentes y polaridad frontal acorde al eje | III negativa (-0.402 mV) imposible con eje 44° (Δ=76°) | 0.97 |

### `avb_2_mobitz2` — 1/6 fallidos (1 errores) · _sin especificación morfológica_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-208` | Bloqueo AV Mobitz II con PR Basal Largo (220 ms) y Falla Súbita | II | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 100%, amp 0.08 mV); II: none (presencia 0%, amp 0 mV); aVF: positive (presencia 100%, amp 0.075 mV) | 0.94 |

### `rbbb` — 1/6 fallidos (1 errores) · _sin especificación morfológica_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-226` | Bloqueo Completo de Rama Derecha con QRS Muy Ancho (162 ms) | I, aVF | Eje desde I/aVF dentro de 64° ± 35° | Eje medido=99.5° (esperado=64°, Δ=35.5°, I=-0.155 mV, aVF=0.799 mV) | 0.98 |

### `lafb` — 1/4 fallidos (1 errores) · _sin especificación morfológica_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `RHYTHM-lafb` | Hemibloqueo Anterior Izquierdo (HBAI) | II | Duración QRS < 120 ms | II: 125 ms | 0.90 |

### `nstemi` — 1/7 fallidos (1 errores) · _sin especificación morfológica_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-339` | Cambios Isquémicos Dinámicos: Aplanamiento e Inversión T Seriada (76 lpm) | II | Duración QRS < 120 ms | II: 137.1 ms | 0.90 |

### `stemi_anterior` — 1/10 fallidos (1 errores) · _sin especificación morfológica_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-278` | IAMCEST Anterior con Extrasistolia Ventricular Frecuente (102 lpm) | aVR | P negative con presencia ≥ 65% en aVR | aVR: negative (presencia 44%, amp -0.12 mV) | 1.00 |

### `lvh_strain` — 1/7 fallidos (1 errores) · _sin especificación morfológica_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-407` | Hipertrofia Ventricular Izquierda Marcada con Eje Izquierdo (-34°) | II | Duración QRS < 120 ms | II: 141.3 ms | 0.90 |

### `lae` — 1/4 fallidos (1 errores) · _sin especificación morfológica_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-411` | Crecimiento Auricular Izquierdo en Paciente Hipertenso (Eje -18°) | II | Duración QRS < 120 ms | II: 127.2 ms | 0.90 |

### `low_voltage_qrs` — 1/2 fallidos (1 errores) · _sin especificación morfológica_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-417` | Derrame Pericárdico Moderado-Severo con Bajo Voltaje QRS (< 5 mm) | aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 82%, amp 0.047 mV); II: positive (presencia 100%, amp 0.057 mV); aVF: positive (presencia 65%, amp 0.041 mV) | 0.80 |

### `pacemaker` — 1/3 fallidos (1 errores) · _sin especificación morfológica_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-435` | Marcapasos Ventricular (Modo VVI) Normofuncionante (70 lpm) | II, V1, V6 | Duración QRS ≥ 120 ms | II: 76.7 ms; V1: 108.5 ms; V6: 79.8 ms | 0.91 |

### `stemi_posterolateral` — 1/9 fallidos (1 errores) · _sin especificación morfológica_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-610` | IAMCEST Posterolateral Extenso con Eje Desviado a la Izquierda (90 lpm) | II | Duración QRS < 120 ms | II: 130.3 ms | 0.90 |

### `phase4_aberrancy` — 1/3 fallidos (1 errores) · _sin especificación morfológica_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `RHYTHM-phase4_aberrancy` | Aberrancia de Conducción Fase 4 (Bradicardia-Dependiente) | II | Duración QRS < 120 ms | II: 130.6 ms | 0.90 |

### `chagas_cardiomyopathy` — 1/4 fallidos (1 errores) · _sin especificación morfológica_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-946` | Miocardiopatía Chagásica con Alta Carga Ectópica Ventricular y Aneurisma Apical (66 lpm) | I, aVF | Eje desde I/aVF dentro de -66° ± 35° | Eje medido=-102.3° (esperado=-66°, Δ=36.3°, I=-0.184 mV, aVF=-0.73 mV) | 0.94 |

## Advertencias (Warnings)

| ID | RhythmId | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | --- | ---: |
| `ECG-064` | `aflutter` | Flutter Auricular Típico de Circuito Lento por Amiodarona (2:1 a 115 lpm) | II | FC ventricular 2:1 entre 125 y 175 lpm | HR=115 lpm | 0.96 |
| `ECG-065` | `aflutter` | Flutter Auricular Típico con Conducción 1:1 de Alto Riesgo (240 lpm) | II | FC ventricular 2:1 entre 125 y 175 lpm | HR=240 lpm | 0.96 |
| `ECG-081` | `avrt` | TRAV Ortodrómica por Vía Accesoria (190 lpm, RP > 70 ms) | II, V2, V4 | Alternancia eléctrica QRS detectada en alguna de [II, V2, V4] | alternansDetected=false, maxAlternationIndex=0.127 | 0.89 |
| `ECG-082` | `avrt` | TRAV Ortodrómica Rápida con Alternancia Eléctrica (210 lpm) | II, V2, V4 | Alternancia eléctrica QRS detectada en alguna de [II, V2, V4] | alternansDetected=false, maxAlternationIndex=0.097 | 0.89 |
| `ECG-083` | `avrt` | TRAV Ortodrómica Moderada con P' Retrógrada en Cara Inferior (164 lpm) | II, V2, V4 | Alternancia eléctrica QRS detectada en alguna de [II, V2, V4] | alternansDetected=false, maxAlternationIndex=0.121 | 0.89 |
| `ECG-498` | `aflutter` | Flutter Auricular con Conducción 1:1 Inestable (246 lpm) | II | FC ventricular 2:1 entre 125 y 175 lpm | HR=246 lpm | 0.96 |
| `ECG-535` | `avrt` | TRAV Ortodrómica por Haz Oculto Izquierdo (192 lpm) | II, V2, V4 | Alternancia eléctrica QRS detectada en alguna de [II, V2, V4] | alternansDetected=false, maxAlternationIndex=0.124 | 0.89 |
| `ECG-536` | `avrt` | TRAV Ortodrómica con Alternancia Eléctrica del QRS (206 lpm) | II, V2, V4 | Alternancia eléctrica QRS detectada en alguna de [II, V2, V4] | alternansDetected=false, maxAlternationIndex=0.106 | 0.89 |
| `ECG-537` | `avrt` | TRAV Ortodrómica en Portador de WPW Basal (174 lpm) | II, V2, V4 | Alternancia eléctrica QRS detectada en alguna de [II, V2, V4] | alternansDetected=false, maxAlternationIndex=0.111 | 0.89 |
| `ECG-742` | `avrt` | TRAV Ortodrómica Paroxística por Vía Lateral Oculta (182 lpm) | II, V2, V4 | Alternancia eléctrica QRS detectada en alguna de [II, V2, V4] | alternansDetected=false, maxAlternationIndex=0 | 0.89 |
| `ECG-743` | `avrt` | TRAV Ortodrómica con Alternancia Eléctrica Funcional de QRS (196 lpm) | II, V2, V4 | Alternancia eléctrica QRS detectada en alguna de [II, V2, V4] | alternansDetected=false, maxAlternationIndex=0.107 | 0.89 |
| `RHYTHM-avrt` | `avrt` | Taquicardia por Reentrada AV (TRAV) | II, V2, V4 | Alternancia eléctrica QRS detectada en alguna de [II, V2, V4] | alternansDetected=false, maxAlternationIndex=0.116 | 0.89 |
