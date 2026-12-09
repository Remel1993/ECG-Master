# Auditoría de Morfología ECG-Master

- **Fecha**: 2026-12-09T00:04:19.922Z
- **Ventana analizada**: 10 s × 12 derivaciones @ 500 Hz
- **Total ECG auditados**: 644
- **Aprobados**: 491 (con warnings: 1)
- **Fallidos**: 153 (230 hallazgos de error, 7 warnings)
- **Cobertura de especificación**: 10 ritmos con especificación morfológica / 134 ritmos marcados "sin especificación morfológica" (solo reglas comunes)

## Resumen de fallos agrupados por `RhythmId` (ordenados de mayor a menor)

| RhythmId | Estado Spec | Auditados | ECG Fallidos | Errores | Warnings |
| --- | --- | ---: | ---: | ---: | ---: |
| `avb_3` | especificada | 8 | 8 | 16 | 0 |
| `wpw` | sin especificación morfológica | 7 | 7 | 19 | 0 |
| `hypokalemia` | sin especificación morfológica | 8 | 7 | 9 | 0 |
| `vt_mono` | especificada | 18 | 7 | 8 | 0 |
| `nsr` | especificada | 17 | 6 | 9 | 0 |
| `vt_poly` | sin especificación morfológica | 8 | 6 | 8 | 0 |
| `lbbb` | sin especificación morfológica | 6 | 6 | 8 | 0 |
| `vfib` | especificada | 13 | 6 | 6 | 0 |
| `ivcd` | sin especificación morfológica | 5 | 5 | 6 | 0 |
| `subendocardial_ischemia` | sin especificación morfológica | 8 | 5 | 5 | 0 |
| `avrt` | especificada | 4 | 4 | 8 | 4 |
| `hyperkalemia_sine_wave` | sin especificación morfológica | 4 | 4 | 8 | 0 |
| `aflutter` | especificada | 10 | 4 | 7 | 3 |
| `bidirectional_vt` | sin especificación morfológica | 4 | 4 | 6 | 0 |
| `tca_toxicity` | sin especificación morfológica | 5 | 3 | 8 | 0 |
| `stemi_tombstone` | sin especificación morfológica | 3 | 3 | 6 | 0 |
| `sgarbossa_lbbb` | sin especificación morfológica | 3 | 3 | 6 | 0 |
| `s1q3t3` | sin especificación morfológica | 3 | 3 | 5 | 0 |
| `torsades` | sin especificación morfológica | 10 | 3 | 4 | 0 |
| `afib` | especificada | 13 | 3 | 3 | 0 |
| `trifascicular_block` | sin especificación morfológica | 3 | 3 | 3 | 0 |
| `asystole` | especificada | 7 | 3 | 3 | 0 |
| `pacemaker_crt` | sin especificación morfológica | 2 | 2 | 6 | 0 |
| `sick_sinus` | sin especificación morfológica | 2 | 2 | 4 | 0 |
| `avb_1` | sin especificación morfológica | 7 | 2 | 4 | 0 |
| `pericarditis` | sin especificación morfológica | 3 | 2 | 4 | 0 |
| `low_voltage_limb` | sin especificación morfológica | 2 | 2 | 4 | 0 |
| `amyloidosis_low_voltage` | sin especificación morfológica | 2 | 2 | 4 | 0 |
| `pacemaker_ddd` | sin especificación morfológica | 2 | 2 | 4 | 0 |
| `sinus_tachy` | sin especificación morfológica | 11 | 2 | 3 | 0 |
| `avb_2_advanced` | sin especificación morfológica | 5 | 2 | 2 | 0 |
| `stemi_anteroseptal` | sin especificación morfológica | 5 | 2 | 2 | 0 |
| `stemi_anterolateral` | sin especificación morfológica | 4 | 2 | 2 | 0 |
| `stemi_lateral` | sin especificación morfológica | 5 | 2 | 2 | 0 |
| `stemi_high_lateral` | sin especificación morfológica | 5 | 2 | 2 | 0 |
| `hypomagnesemia` | sin especificación morfológica | 4 | 2 | 2 | 0 |
| `hypothyroidism` | sin especificación morfológica | 2 | 2 | 2 | 0 |
| `copd_emphysema` | sin especificación morfológica | 2 | 2 | 2 | 0 |
| `pacemaker_failure_capture` | sin especificación morfológica | 2 | 2 | 2 | 0 |
| `electrical_alternans` | sin especificación morfológica | 3 | 1 | 2 | 0 |
| `lgl_syndrome` | sin especificación morfológica | 1 | 1 | 2 | 0 |
| `avnrt` | especificada | 6 | 1 | 1 | 0 |
| `ventricular_bigeminy` | sin especificación morfológica | 7 | 1 | 1 | 0 |
| `ventricular_couplet` | sin especificación morfológica | 11 | 1 | 1 | 0 |
| `wide_tachy` | sin especificación morfológica | 4 | 1 | 1 | 0 |
| `nsvt` | sin especificación morfológica | 6 | 1 | 1 | 0 |
| `avb_2_mobitz2` | sin especificación morfológica | 4 | 1 | 1 | 0 |
| `rbbb` | sin especificación morfológica | 4 | 1 | 1 | 0 |
| `lafb` | sin especificación morfológica | 3 | 1 | 1 | 0 |
| `nstemi` | sin especificación morfológica | 6 | 1 | 1 | 0 |
| `stemi_anterior` | sin especificación morfológica | 9 | 1 | 1 | 0 |
| `lvh_strain` | sin especificación morfológica | 6 | 1 | 1 | 0 |
| `lae` | sin especificación morfológica | 3 | 1 | 1 | 0 |
| `low_voltage_qrs` | sin especificación morfológica | 2 | 1 | 1 | 0 |
| `pacemaker` | sin especificación morfológica | 2 | 1 | 1 | 0 |

## Detalle de fallos por `RhythmId`

### `avb_3` — 8/8 fallidos (16 errores) · _especificada_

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
| `RHYTHM-avb_3` | Bloqueo AV Completo (3.º Grado) | II | CV de intervalos PP ≤ 0.075 | ppCv=0.35 (P detectadas=9) | 1.00 |

### `wpw` — 7/7 fallidos (19 errores) · _sin especificación morfológica_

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
| `RHYTHM-wpw` | Patrón / Síndrome de Wolff-Parkinson-White (WPW) | I, II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: none (presencia 0%, amp 0 mV); II: none (presencia 0%, amp 0 mV); aVF: none (presencia 0%, amp 0 mV) | 0.76 |
| `RHYTHM-wpw` | Patrón / Síndrome de Wolff-Parkinson-White (WPW) | aVR | P negative con presencia ≥ 65% en aVR | aVR: none (presencia 0%, amp 0 mV) | 0.76 |

### `hypokalemia` — 7/8 fallidos (9 errores) · _sin especificación morfológica_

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
| `RHYTHM-hypokalemia` | Hipopotasemia (Onda U Prominente) | II | Duración QRS < 120 ms | II: 153.8 ms | 0.90 |

### `vt_mono` — 7/18 fallidos (8 errores) · _especificada_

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

### `nsr` — 6/17 fallidos (9 errores) · _especificada_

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

### `vt_poly` — 6/8 fallidos (8 errores) · _sin especificación morfológica_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-172` | Taquicardia Ventricular Polimórfica Muy Rápida (224 lpm) | I, aVF | Eje desde I/aVF dentro de -55° ± 35° | Eje medido=0° (esperado=-55°, Δ=55°, I=0.108 mV, aVF=0 mV) | 0.43 |
| `ECG-173` | Taquicardia Ventricular Polimórfica Lenta Inicial (148 lpm) | I, aVF | Eje desde I/aVF dentro de -30° ± 35° | Eje medido=23.2° (esperado=-30°, Δ=53.2°, I=0.062 mV, aVF=0.023 mV) | 0.85 |
| `ECG-174` | Taquicardia Ventricular Polimórfica Catecolaminérgica (196 lpm) | I, aVF | Eje desde I/aVF dentro de -20° ± 35° | Eje medido=34° (esperado=-20°, Δ=54°, I=0.264 mV, aVF=0.154 mV) | 0.42 |
| `ECG-458` | Taquicardia Ventricular Polimórfica Aguda en Tormenta Arrítmica (198 lpm) | I, aVF | Eje desde I/aVF dentro de -38° ± 35° | Eje medido=98.7° (esperado=-38°, Δ=136.7°, I=-0.017 mV, aVF=0.096 mV) | 0.85 |
| `ECG-458` | Taquicardia Ventricular Polimórfica Aguda en Tormenta Arrítmica (198 lpm) | aVL | Amplitud ≤ 5.5 mV, Einthoven/Goldberger coherentes y polaridad frontal acorde al eje | aVL positiva (+0.192 mV) imposible con eje 98.7° (Δ=128.7°) | 0.85 |
| `ECG-459` | Taquicardia Ventricular Polimórfica con Oscilación Caótica (230 lpm) | I, aVF | Eje desde I/aVF dentro de -54° ± 35° | Eje medido=48.6° (esperado=-54°, Δ=102.6°, I=0.106 mV, aVF=0.104 mV) | 0.28 |
| `RHYTHM-vt_poly` | Taquicardia Ventricular Polimórfica | I, aVF | Eje desde I/aVF dentro de 60° ± 35° | Eje medido=-163.2° (esperado=60°, Δ=136.8°, I=-0.092 mV, aVF=-0.024 mV) | 0.62 |
| `RHYTHM-vt_poly` | Taquicardia Ventricular Polimórfica | III | Amplitud ≤ 5.5 mV, Einthoven/Goldberger coherentes y polaridad frontal acorde al eje | III negativa (-0.123 mV) imposible con eje -163.2° (Δ=76.8°) | 0.62 |

### `lbbb` — 6/6 fallidos (8 errores) · _sin especificación morfológica_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-230` | Bloqueo Completo de Rama Izquierda (BRIHH) Clásico (154 ms) | II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 92%, amp 0.078 mV); II: none (presencia 0%, amp 0 mV); aVF: positive (presencia 50%, amp 0.034 mV) | 0.92 |
| `ECG-231` | Bloqueo Completo de Rama Izquierda con Eje Muy Izquierdo (-48°, 160 ms) | II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 100%, amp 0.094 mV); II: none (presencia 0%, amp 0 mV); aVF: positive (presencia 50%, amp 0.08 mV) | 0.95 |
| `ECG-231` | Bloqueo Completo de Rama Izquierda con Eje Muy Izquierdo (-48°, 160 ms) | aVR | P negative con presencia ≥ 65% en aVR | aVR: negative (presencia 40%, amp -0.165 mV) | 1.00 |
| `ECG-232` | Bloqueo Completo de Rama Izquierda con Taquicardia (116 lpm) | II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 79%, amp 0.017 mV); II: none (presencia 0%, amp 0 mV); aVF: none (presencia 0%, amp 0 mV) | 0.87 |
| `ECG-233` | Bloqueo Completo de Rama Izquierda con Voltaje Disminuido (0.76 mV) | II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 92%, amp 0.098 mV); II: none (presencia 0%, amp 0 mV); aVF: none (presencia 0%, amp 0 mV) | 0.93 |
| `ECG-233` | Bloqueo Completo de Rama Izquierda con Voltaje Disminuido (0.76 mV) | aVR | P negative con presencia ≥ 65% en aVR | aVR: negative (presencia 64%, amp -0.119 mV) | 1.00 |
| `ECG-234` | Bloqueo Completo de Rama Izquierda con Bradicardia (52 lpm) | II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 89%, amp 0.098 mV); II: none (presencia 0%, amp 0 mV); aVF: positive (presencia 38%, amp 0.084 mV) | 0.95 |
| `RHYTHM-lbbb` | Bloqueo de Rama Izquierda (BRIHH) | II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 100%, amp 0.097 mV); II: positive (presencia 13%, amp 0.138 mV); aVF: none (presencia 0%, amp 0 mV) | 0.95 |

### `vfib` — 6/13 fallidos (6 errores) · _especificada_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-182` | Fibrilación Ventricular Gruesa Clásica (Ondas > 0.5 mV) | I | Sin QRS identificables (QRS ≤ 0 u org ≤ 0.36) | I: QRS=1, org=0.568; II: QRS=0, org=0.336; III: QRS=0, org=0.257; aVR: QRS=0, org=0.297; aVL: QRS=0, org=0.237; aVF: QRS=0, org=0.258 | 0.78 |
| `ECG-183` | Fibrilación Ventricular Estándar Caótica | aVR | Sin QRS identificables (QRS ≤ 0 u org ≤ 0.36) | I: QRS=0, org=0.568; II: QRS=0, org=0.252; III: QRS=0, org=0.14; aVR: QRS=2, org=0.571; aVL: QRS=0, org=0.286; aVF: QRS=0, org=0.28 | 0.78 |
| `ECG-184` | Fibrilación Ventricular Fina (< 0.2 mV) | II | Sin QRS identificables (QRS ≤ 0 u org ≤ 0.36) | I: QRS=0, org=0.568; II: QRS=1, org=0.568; III: QRS=0, org=0.572; aVR: QRS=0, org=0.568; aVL: QRS=0, org=0.575; aVF: QRS=0, org=0.568 | 0.78 |
| `ECG-443` | Fibrilación Ventricular Gruesa Refractaria Post-Primera Descarga | I | Sin QRS identificables (QRS ≤ 0 u org ≤ 0.36) | I: QRS=1, org=0.568; II: QRS=0, org=0.337; III: QRS=0, org=0.177; aVR: QRS=0, org=0.219; aVL: QRS=0, org=0.214; aVF: QRS=0, org=0.281 | 0.78 |
| `ECG-448` | Fibrilación Ventricular Intermedia Caótica de Amplitud Variable | aVR | Sin QRS identificables (QRS ≤ 0 u org ≤ 0.36) | I: QRS=0, org=0.568; II: QRS=0, org=0.241; III: QRS=0, org=0.199; aVR: QRS=2, org=0.57; aVL: QRS=0, org=0.124; aVF: QRS=0, org=0.275 | 0.78 |
| `RHYTHM-vfib` | Fibrilación Ventricular | aVR | Sin QRS identificables (QRS ≤ 0 u org ≤ 0.36) | I: QRS=0, org=0.568; II: QRS=0, org=0.252; III: QRS=0, org=0.14; aVR: QRS=2, org=0.571; aVL: QRS=0, org=0.286; aVF: QRS=0, org=0.28 | 0.78 |

### `ivcd` — 5/5 fallidos (6 errores) · _sin especificación morfológica_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-243` | Retraso Inespecífico de Conducción Intraventricular (IVCD, 134 ms) | II | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 100%, amp 0.109 mV); II: positive (presencia 64%, amp 0.111 mV); aVF: positive (presencia 67%, amp 0.084 mV) | 0.99 |
| `ECG-244` | Retraso Inespecífico de Conducción Intraventricular Severo (156 ms) | II | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 100%, amp 0.104 mV); II: none (presencia 0%, amp 0 mV); aVF: positive (presencia 92%, amp 0.073 mV) | 0.96 |
| `ECG-426` | Miocardiopatía Dilatada con Retraso Intraventricular y Bajo Voltaje Periférico | II | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 100%, amp 0.097 mV); II: positive (presencia 60%, amp 0.141 mV); aVF: positive (presencia 100%, amp 0.087 mV) | 1.00 |
| `ECG-427` | Miocardiopatía Dilatada Avanzada con Taquicardia Sinusal (112 lpm, QRS 146 ms) | I, II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 53%, amp 0.088 mV); II: none (presencia 0%, amp 0 mV); aVF: positive (presencia 53%, amp 0.079 mV) | 0.96 |
| `ECG-427` | Miocardiopatía Dilatada Avanzada con Taquicardia Sinusal (112 lpm, QRS 146 ms) | aVR | P negative con presencia ≥ 65% en aVR | aVR: negative (presencia 47%, amp -0.109 mV) | 1.00 |
| `RHYTHM-ivcd` | Retraso Inespecífico de Conducción Intraventricular | aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 100%, amp 0.107 mV); II: positive (presencia 100%, amp 0.136 mV); aVF: positive (presencia 55%, amp 0.081 mV) | 0.99 |

### `subendocardial_ischemia` — 5/8 fallidos (5 errores) · _sin especificación morfológica_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-252` | Isquemia Subendocárdica Severa Descendente (ST -0.30 mV) | aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 100%, amp 0.094 mV); II: positive (presencia 100%, amp 0.123 mV); aVF: positive (presencia 41%, amp 0.079 mV) | 0.96 |
| `ECG-253` | Isquemia Subendocárdica en Taquicardia de Demanda (118 lpm) | aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 100%, amp 0.094 mV); II: positive (presencia 85%, amp 0.125 mV); aVF: positive (presencia 5%, amp 0.095 mV) | 1.00 |
| `ECG-261` | Isquemia Subendocárdica Post-Esfuerzo en Prueba Ergométrica (130 lpm) | II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 100%, amp 0.095 mV); II: positive (presencia 55%, amp 0.126 mV); aVF: positive (presencia 14%, amp 0.074 mV) | 0.98 |
| `ECG-338` | Cambios Isquémicos Dinámicos: Depresión ST Transitoria durante Dolor (94 lpm) | aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 100%, amp 0.097 mV); II: positive (presencia 100%, amp 0.135 mV); aVF: positive (presencia 13%, amp 0.093 mV) | 0.99 |
| `RHYTHM-subendocardial_ischemia` | Isquemia Subendocárdica Difusa | aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 100%, amp 0.092 mV); II: positive (presencia 94%, amp 0.126 mV); aVF: positive (presencia 13%, amp 0.077 mV) | 0.95 |

### `avrt` — 4/4 fallidos (8 errores) · _especificada_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-081` | TRAV Ortodrómica por Vía Accesoria (190 lpm, RP > 70 ms) | II, aVF | P' negative con presencia ≥ 50% en II, III, aVF | II: negative (presencia 16%, amp -0.052 mV); III: negative (presencia 50%, amp -0.038 mV); aVF: negative (presencia 16%, amp -0.023 mV) | 0.76 |
| `ECG-081` | TRAV Ortodrómica por Vía Accesoria (190 lpm, RP > 70 ms) | II, V4, V5, V6 | Descenso ST ≤ -0.05 mV en J+60 ms a FC ≥ 150 lpm | II: 0.107 mV; V4: 0.186 mV; V5: 0.047 mV; V6: 0.046 mV | 0.58 |
| `ECG-082` | TRAV Ortodrómica Rápida con Alternancia Eléctrica (210 lpm) | II, III, aVF | P' negative con presencia ≥ 50% en II, III, aVF | II: biphasic (presencia 14%, amp -0.012 mV); III: negative (presencia 31%, amp -0.024 mV); aVF: biphasic (presencia 6%, amp -0.002 mV) | 0.76 |
| `ECG-082` | TRAV Ortodrómica Rápida con Alternancia Eléctrica (210 lpm) | II, V4, V5, V6 | Descenso ST ≤ -0.05 mV en J+60 ms a FC ≥ 150 lpm | II: 0.117 mV; V4: 0.204 mV; V5: 0.055 mV; V6: 0.053 mV | 0.57 |
| `ECG-083` | TRAV Ortodrómica Moderada con P' Retrógrada en Cara Inferior (164 lpm) | aVF | P' negative con presencia ≥ 50% en II, III, aVF | II: negative (presencia 78%, amp -0.046 mV); III: negative (presencia 67%, amp -0.038 mV); aVF: negative (presencia 44%, amp -0.039 mV) | 0.80 |
| `ECG-083` | TRAV Ortodrómica Moderada con P' Retrógrada en Cara Inferior (164 lpm) | II, V4, V5, V6 | Descenso ST ≤ -0.05 mV en J+60 ms a FC ≥ 150 lpm | II: 0.07 mV; V4: 0.155 mV; V5: 0.028 mV; V6: 0.023 mV | 0.84 |
| `RHYTHM-avrt` | Taquicardia por Reentrada AV (TRAV) | III, aVF | P' negative con presencia ≥ 50% en II, III, aVF | II: negative (presencia 71%, amp -0.05 mV); III: negative (presencia 39%, amp -0.041 mV); aVF: negative (presencia 36%, amp -0.031 mV) | 0.78 |
| `RHYTHM-avrt` | Taquicardia por Reentrada AV (TRAV) | II, V4, V5, V6 | Descenso ST ≤ -0.05 mV en J+60 ms a FC ≥ 150 lpm | II: 0.084 mV; V4: 0.158 mV; V5: 0.029 mV; V6: 0.028 mV | 0.57 |

### `hyperkalemia_sine_wave` — 4/4 fallidos (8 errores) · _sin especificación morfológica_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-350` | Hiperpotasemia Extrema con Patrón Sinusoidal Clásico (48 lpm) | I, aVF | Eje medido coherente con eje esperado (30° ± 35°) | No se pudo determinar eje neto desde I (0 mV) y aVF (0 mV) | 0.35 |
| `ECG-351` | Patrón Sinusoidal por Hiperpotasemia Rápido (66 lpm) | II, V1, V6 | Duración QRS ≥ 120 ms | II: N/A ms; V1: N/A ms; V6: N/A ms | 0.20 |
| `ECG-351` | Patrón Sinusoidal por Hiperpotasemia Rápido (66 lpm) | I, aVF | Eje medido coherente con eje esperado (35° ± 35°) | No se pudo determinar eje neto desde I (0 mV) y aVF (0 mV) | 0.35 |
| `ECG-352` | Patrón Sinusoidal Terminal Lento (34 lpm) | II, V1, V6 | Duración QRS ≥ 120 ms | II: 96 ms; V1: N/A ms; V6: N/A ms | 0.44 |
| `ECG-352` | Patrón Sinusoidal Terminal Lento (34 lpm) | I, aVF | Eje desde I/aVF dentro de 20° ± 35° | Eje medido=89.5° (esperado=20°, Δ=69.5°, I=0.004 mV, aVF=0.367 mV) | 0.43 |
| `ECG-352` | Patrón Sinusoidal Terminal Lento (34 lpm) | II | Amplitud ≤ 5.5 mV, Einthoven/Goldberger coherentes y polaridad frontal acorde al eje | II negativa (-0.159 mV) imposible con eje 89.5° (Δ=29.5°) | 0.43 |
| `RHYTHM-hyperkalemia_sine_wave` | Hiperpotasemia Extrema (Patrón Sinusoidal) | II, V1, V6 | Duración QRS ≥ 120 ms | II: N/A ms; V1: N/A ms; V6: N/A ms | 0.20 |
| `RHYTHM-hyperkalemia_sine_wave` | Hiperpotasemia Extrema (Patrón Sinusoidal) | I, aVF | Eje medido coherente con eje esperado (60° ± 35°) | No se pudo determinar eje neto desde I (0 mV) y aVF (0 mV) | 0.35 |

### `aflutter` — 4/10 fallidos (7 errores) · _especificada_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-060` | Flutter Auricular Típico con Conducción 2:1 (150 lpm) | III, aVF | Ondas F entre 250 y 350/min en ≥ 2 derivaciones inferiores | II: 300/min (ptp 0.382 mV); III: N/A/min (ptp 0.205 mV); aVF: N/A/min (ptp 0.273 mV) | 0.82 |
| `ECG-065` | Flutter Auricular Típico con Conducción 1:1 de Alto Riesgo (240 lpm) | II, III, aVF | Ondas F entre 250 y 350/min en ≥ 2 derivaciones inferiores | II: N/A/min (ptp 0.343 mV); III: N/A/min (ptp 0.238 mV); aVF: N/A/min (ptp 0.276 mV) | 0.82 |
| `ECG-065` | Flutter Auricular Típico con Conducción 1:1 de Alto Riesgo (240 lpm) | II, aVF | Ondas F negativas en ≥ 2 de II, III, aVF (fracNeg ≥ 0.5, ptp ≥ 0.075 mV) | II: fracNeg=0.326, ptp=0.343 mV; III: fracNeg=0.609, ptp=0.238 mV; aVF: fracNeg=0.417, ptp=0.276 mV | 0.80 |
| `ECG-072` | Flutter Auricular Típico con Aberrancia de Rama Basal (148 lpm) | II, III, aVF | Ondas F negativas en ≥ 2 de II, III, aVF (fracNeg ≥ 0.5, ptp ≥ 0.075 mV) | II: fracNeg=0.433, ptp=0.565 mV; III: fracNeg=0.237, ptp=0.302 mV; aVF: fracNeg=0.352, ptp=0.426 mV | 0.80 |
| `ECG-072` | Flutter Auricular Típico con Aberrancia de Rama Basal (148 lpm) | II | Duración QRS < 120 ms | II: 207.9 ms | 0.90 |
| `ECG-498` | Flutter Auricular con Conducción 1:1 Inestable (246 lpm) | II, III, aVF | Ondas F entre 250 y 350/min en ≥ 2 derivaciones inferiores | II: N/A/min (ptp 0.356 mV); III: N/A/min (ptp 0.237 mV); aVF: N/A/min (ptp 0.282 mV) | 0.82 |
| `ECG-498` | Flutter Auricular con Conducción 1:1 Inestable (246 lpm) | II, aVF | Ondas F negativas en ≥ 2 de II, III, aVF (fracNeg ≥ 0.5, ptp ≥ 0.075 mV) | II: fracNeg=0.284, ptp=0.356 mV; III: fracNeg=0.62, ptp=0.237 mV; aVF: fracNeg=0.415, ptp=0.282 mV | 0.80 |

### `bidirectional_vt` — 4/4 fallidos (6 errores) · _sin especificación morfológica_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-175` | Taquicardia Ventricular Bidireccional Clásica (160 lpm) | I, aVF | Eje desde I/aVF dentro de -40° ± 35° | Eje medido=-133.3° (esperado=-40°, Δ=93.3°, I=-1.198 mV, aVF=-1.102 mV) | 0.92 |
| `ECG-175` | Taquicardia Ventricular Bidireccional Clásica (160 lpm) | aVL | Amplitud ≤ 5.5 mV, Einthoven/Goldberger coherentes y polaridad frontal acorde al eje | aVL positiva (+0.339 mV) imposible con eje -133.3° (Δ=103.3°) | 0.92 |
| `ECG-176` | Taquicardia Ventricular Bidireccional Rápida en TVPC (184 lpm) | I, aVF | Eje desde I/aVF dentro de -30° ± 35° | Eje medido=-127.3° (esperado=-30°, Δ=97.3°, I=-0.997 mV, aVF=-1.132 mV) | 0.91 |
| `ECG-464` | Taquicardia Ventricular Bidireccional Inestable en Toxicidad Severa (192 lpm) | I, aVF | Eje desde I/aVF dentro de -42° ± 35° | Eje medido=-125.9° (esperado=-42°, Δ=83.9°, I=-0.611 mV, aVF=-0.73 mV) | 0.89 |
| `RHYTHM-bidirectional_vt` | Taquicardia Ventricular Bidireccional | I, aVF | Eje desde I/aVF dentro de 60° ± 35° | Eje medido=-43.8° (esperado=60°, Δ=103.8°, I=1.115 mV, aVF=-0.927 mV) | 0.44 |
| `RHYTHM-bidirectional_vt` | Taquicardia Ventricular Bidireccional | II | Amplitud ≤ 5.5 mV, Einthoven/Goldberger coherentes y polaridad frontal acorde al eje | II positiva (+0.257 mV) imposible con eje -43.8° (Δ=103.8°) | 0.44 |

### `tca_toxicity` — 3/5 fallidos (8 errores) · _sin especificación morfológica_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-382` | Toxicidad Grave por Antidepresivos Tricíclicos (QRS 148 ms + R Alta en aVR) | I, II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 5%, amp 0.086 mV); II: positive (presencia 5%, amp 0.129 mV); aVF: positive (presencia 5%, amp 0.085 mV) | 1.00 |
| `ECG-382` | Toxicidad Grave por Antidepresivos Tricíclicos (QRS 148 ms + R Alta en aVR) | aVR | P negative con presencia ≥ 65% en aVR | aVR: negative (presencia 18%, amp -0.057 mV) | 0.80 |
| `ECG-382` | Toxicidad Grave por Antidepresivos Tricíclicos (QRS 148 ms + R Alta en aVR) | II | Amplitud ≤ 5.5 mV, Einthoven/Goldberger coherentes y polaridad frontal acorde al eje | II negativa (-0.159 mV) imposible con eje 135.5° (Δ=75.5°) | 0.64 |
| `ECG-500` | Sobredosis Crítica por Antidepresivos Tricíclicos con QRS Muy Ancho (168 ms, 138 lpm) | I, II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 4%, amp 0.088 mV); II: positive (presencia 4%, amp 0.13 mV); aVF: positive (presencia 4%, amp 0.084 mV) | 1.00 |
| `ECG-500` | Sobredosis Crítica por Antidepresivos Tricíclicos con QRS Muy Ancho (168 ms, 138 lpm) | aVR | P negative con presencia ≥ 65% en aVR | aVR: negative (presencia 4%, amp -0.11 mV) | 1.00 |
| `RHYTHM-tca_toxicity` | Intoxicación por Antidepresivos Tricíclicos (Bloqueo Na+) | I, II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 5%, amp 0.084 mV); II: positive (presencia 5%, amp 0.132 mV); aVF: positive (presencia 5%, amp 0.093 mV) | 1.00 |
| `RHYTHM-tca_toxicity` | Intoxicación por Antidepresivos Tricíclicos (Bloqueo Na+) | aVR | P negative con presencia ≥ 65% en aVR | aVR: negative (presencia 5%, amp -0.121 mV) | 1.00 |
| `RHYTHM-tca_toxicity` | Intoxicación por Antidepresivos Tricíclicos (Bloqueo Na+) | II, V1, V6 | Duración QRS ≥ 120 ms | II: 92.3 ms; V1: 112.3 ms; V6: 83.5 ms | 0.91 |

### `stemi_tombstone` — 3/3 fallidos (6 errores) · _sin especificación morfológica_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-279` | IAMCEST Anterior en Lápida ("Tombstoning", ST +0.58 mV) | I, aVF | Eje desde I/aVF dentro de 32° ± 35° | Eje medido=-51.9° (esperado=32°, Δ=83.9°, I=0.665 mV, aVF=-0.734 mV) | 0.94 |
| `ECG-279` | IAMCEST Anterior en Lápida ("Tombstoning", ST +0.58 mV) | II | Amplitud ≤ 5.5 mV, Einthoven/Goldberger coherentes y polaridad frontal acorde al eje | II positiva (+0.088 mV) imposible con eje -51.9° (Δ=111.9°) | 0.94 |
| `ECG-280` | IAMCEST en Lápida Extremo con Bradicardia Relativa (58 lpm) | aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 100%, amp 0.105 mV); II: positive (presencia 100%, amp 0.142 mV); aVF: positive (presencia 53%, amp 0.087 mV) | 0.98 |
| `ECG-280` | IAMCEST en Lápida Extremo con Bradicardia Relativa (58 lpm) | II | Duración QRS < 120 ms | II: 122.4 ms | 0.90 |
| `ECG-280` | IAMCEST en Lápida Extremo con Bradicardia Relativa (58 lpm) | I, aVF | Eje desde I/aVF dentro de 24° ± 35° | Eje medido=-56.6° (esperado=24°, Δ=80.6°, I=0.675 mV, aVF=-0.885 mV) | 0.95 |
| `RHYTHM-stemi_tombstone` | IAMCEST en Lápida ("Tombstoning" Anterior) | I, aVF | Eje desde I/aVF dentro de 60° ± 35° | Eje medido=-4.2° (esperado=60°, Δ=64.2°, I=0.348 mV, aVF=-0.022 mV) | 0.96 |

### `sgarbossa_lbbb` — 3/3 fallidos (6 errores) · _sin especificación morfológica_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-336` | IAM sobre BRIHH (Criterios de Sgarbossa Positivos, Elevación Concordante) | II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 73%, amp 0.073 mV); II: none (presencia 0%, amp 0 mV); aVF: biphasic (presencia 31%, amp 0.033 mV) | 0.88 |
| `ECG-336` | IAM sobre BRIHH (Criterios de Sgarbossa Positivos, Elevación Concordante) | aVR | P negative con presencia ≥ 65% en aVR | aVR: positive (presencia 7%, amp 0.07 mV) | 0.97 |
| `ECG-337` | IAM sobre BRIHH con Taquicardia y Criterios de Sgarbossa Modificados (108 lpm) | II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 100%, amp 0.044 mV); II: positive (presencia 33%, amp 0.19 mV); aVF: negative (presencia 83%, amp -0.02 mV) | 0.94 |
| `ECG-337` | IAM sobre BRIHH con Taquicardia y Criterios de Sgarbossa Modificados (108 lpm) | aVR | P negative con presencia ≥ 65% en aVR | aVR: positive (presencia 83%, amp 0.037 mV) | 0.99 |
| `RHYTHM-sgarbossa_lbbb` | IAM con BRIHH (Criterios de Sgarbossa Modificados) | I | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 40%, amp 0.069 mV); II: positive (presencia 73%, amp 0.115 mV); aVF: positive (presencia 67%, amp 0.087 mV) | 0.98 |
| `RHYTHM-sgarbossa_lbbb` | IAM con BRIHH (Criterios de Sgarbossa Modificados) | aVR | P negative con presencia ≥ 65% en aVR | aVR: negative (presencia 60%, amp -0.111 mV) | 1.00 |

### `s1q3t3` — 3/3 fallidos (5 errores) · _sin especificación morfológica_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-403` | Patrón S1Q3T3 Clásico en Embolia Pulmonar Aguda (McGinn-White, 114 lpm) | II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 100%, amp 0.105 mV); II: positive (presencia 5%, amp 0.156 mV); aVF: positive (presencia 47%, amp 0.095 mV) | 0.99 |
| `ECG-404` | Sobrecarga Aguda del Ventrículo Derecho en TEP Masivo (130 lpm + Eje Derecho) | II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 91%, amp 0.102 mV); II: positive (presencia 5%, amp 0.158 mV); aVF: positive (presencia 36%, amp 0.096 mV) | 1.00 |
| `ECG-404` | Sobrecarga Aguda del Ventrículo Derecho en TEP Masivo (130 lpm + Eje Derecho) | aVR | P negative con presencia ≥ 65% en aVR | aVR: negative (presencia 46%, amp -0.124 mV) | 1.00 |
| `RHYTHM-s1q3t3` | Patrón S1Q3T3 (Sobrecarga Aguda del VD) | II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 84%, amp 0.099 mV); II: positive (presencia 5%, amp 0.155 mV); aVF: positive (presencia 53%, amp 0.092 mV) | 0.99 |
| `RHYTHM-s1q3t3` | Patrón S1Q3T3 (Sobrecarga Aguda del VD) | aVR | P negative con presencia ≥ 65% en aVR | aVR: negative (presencia 53%, amp -0.12 mV) | 1.00 |

### `torsades` — 3/10 fallidos (4 errores) · _sin especificación morfológica_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-181` | Torsades de Pointes por Síndrome de QT Largo Congénito (194 lpm) | I, aVF | Eje desde I/aVF dentro de -42° ± 35° | Eje medido=-178.5° (esperado=-42°, Δ=136.5°, I=-0.171 mV, aVF=-0.004 mV) | 0.85 |
| `ECG-181` | Torsades de Pointes por Síndrome de QT Largo Congénito (194 lpm) | aVR | Amplitud ≤ 5.5 mV, Einthoven/Goldberger coherentes y polaridad frontal acorde al eje | aVR negativa (-0.086 mV) imposible con eje -178.5° (Δ=28.5°) | 0.85 |
| `ECG-462` | Torsades de Pointes Muy Rápida Pre-FV (242 lpm) | I, aVF | Eje desde I/aVF dentro de -50° ± 35° | Eje medido=6.2° (esperado=-50°, Δ=56.2°, I=0.182 mV, aVF=0.017 mV) | 0.85 |
| `RHYTHM-torsades` | Torsades de Pointes | I, aVF | Eje desde I/aVF dentro de 60° ± 35° | Eje medido=125.4° (esperado=60°, Δ=65.4°, I=-0.178 mV, aVF=0.217 mV) | 0.77 |

### `afib` — 3/13 fallidos (3 errores) · _especificada_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-048` | Fibrilación Auricular con Respuesta Ventricular Muy Rápida (166 lpm) | II | CV de RR ≥ 0.09 (irregularmente irregular) | CV RR=0.074 | 0.96 |
| `ECG-050` | Fibrilación Auricular con Respuesta Lenta por Betabloqueo Excesivo (38 lpm) | II | CV de RR ≥ 0.09 (irregularmente irregular) | CV RR=0.069 | 0.96 |
| `ECG-499` | Fibrilación Auricular con Respuesta Ventricular Extrema Inestable (178 lpm) | II | CV de RR ≥ 0.09 (irregularmente irregular) | CV RR=0.074 | 0.96 |

### `trifascicular_block` — 3/3 fallidos (3 errores) · _sin especificación morfológica_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-241` | Bloqueo Trifascicular Clásico (BRD + HBAI + BAV 1.º Grado PR 250 ms) | I, aVF | Eje desde I/aVF dentro de -58° ± 35° | Eje medido=-94.4° (esperado=-58°, Δ=36.4°, I=-0.05 mV, aVF=-0.563 mV) | 0.95 |
| `ECG-242` | Bloqueo Trifascicular Avanzado (BRD + HBAI + PR 295 ms) | I, aVF | Eje desde I/aVF dentro de -66° ± 35° | Eje medido=-104.5° (esperado=-66°, Δ=38.5°, I=-0.185 mV, aVF=-0.62 mV) | 0.96 |
| `RHYTHM-trifascicular_block` | Bloqueo Trifascicular | I, aVF | Eje desde I/aVF dentro de -55° ± 35° | Eje medido=-91.7° (esperado=-55°, Δ=36.7°, I=-0.019 mV, aVF=-0.542 mV) | 0.95 |

### `asystole` — 3/7 fallidos (3 errores) · _especificada_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-466` | Asistolia con Deriva Basal Respiratoria Pasiva / Movimiento | III, V4 | Amplitud pico-a-pico < 0.15 mV en las 12 derivaciones | ptp(mV)=[I:0.11, II:0.134, III:0.196, aVR:0.093, aVL:0.148, aVF:0.148, V1:0.071, V2:0.067, V3:0.138, V4:0.161, V5:0.145, V6:0.112] | 0.95 |
| `ECG-467` | Asistolia con Artefacto Muscular Fino Superpuesto | III | Amplitud pico-a-pico < 0.15 mV en las 12 derivaciones | ptp(mV)=[I:0.089, II:0.099, III:0.154, aVR:0.062, aVL:0.112, aVF:0.125, V1:0.052, V2:0.056, V3:0.082, V4:0.096, V5:0.095, V6:0.085] | 0.95 |
| `ECG-470` | Asistolia con Oscilación Basal Amplia por Desconexión Parcial | I, II, III, aVL, aVF, V3, V4, V5, V6 | Amplitud pico-a-pico < 0.15 mV en las 12 derivaciones | ptp(mV)=[I:0.169, II:0.206, III:0.297, aVR:0.143, aVL:0.225, aVF:0.225, V1:0.108, V2:0.101, V3:0.211, V4:0.247, V5:0.222, V6:0.171] | 0.95 |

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

### `avb_1` — 2/7 fallidos (4 errores) · _sin especificación morfológica_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-198` | Bloqueo AV de Primer Grado Marcado (PR 330 ms, 64 lpm) | I, II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: negative (presencia 46%, amp -0.042 mV); II: biphasic (presencia 46%, amp -0.07 mV); aVF: biphasic (presencia 73%, amp -0.041 mV) | 0.81 |
| `ECG-198` | Bloqueo AV de Primer Grado Marcado (PR 330 ms, 64 lpm) | aVR | P negative con presencia ≥ 65% en aVR | aVR: positive (presencia 27%, amp 0.049 mV) | 0.76 |
| `ECG-199` | Bloqueo AV de Primer Grado Extremo con P Sobre la T Previa (PR 375 ms) | I, II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: none (presencia 0%, amp 0 mV); II: none (presencia 0%, amp 0 mV); aVF: negative (presencia 8%, amp -0.032 mV) | 0.73 |
| `ECG-199` | Bloqueo AV de Primer Grado Extremo con P Sobre la T Previa (PR 375 ms) | aVR | P negative con presencia ≥ 65% en aVR | aVR: none (presencia 0%, amp 0 mV) | 0.76 |

### `pericarditis` — 2/3 fallidos (4 errores) · _sin especificación morfológica_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-414` | Pericarditis Aguda Estadio I (ST Cóncavo Difuso + Descenso PR / Signo de Spodick) | I, II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 31%, amp 0.158 mV); II: positive (presencia 31%, amp 0.239 mV); aVF: positive (presencia 56%, amp 0.159 mV) | 1.00 |
| `ECG-414` | Pericarditis Aguda Estadio I (ST Cóncavo Difuso + Descenso PR / Signo de Spodick) | aVR | P negative con presencia ≥ 65% en aVR | aVR: negative (presencia 19%, amp -0.202 mV) | 1.00 |
| `RHYTHM-pericarditis` | Pericarditis Aguda (Estadio I) | I | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 65%, amp 0.162 mV); II: positive (presencia 82%, amp 0.231 mV); aVF: positive (presencia 77%, amp 0.151 mV) | 1.00 |
| `RHYTHM-pericarditis` | Pericarditis Aguda (Estadio I) | aVR | P negative con presencia ≥ 65% en aVR | aVR: negative (presencia 59%, amp -0.196 mV) | 1.00 |

### `low_voltage_limb` — 2/2 fallidos (4 errores) · _sin especificación morfológica_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-418` | Bajo Voltaje Aislado en Miembros (< 5 mm Frontal con Precordiales Normales) | I, II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 23%, amp 0.034 mV); II: positive (presencia 62%, amp 0.04 mV); aVF: positive (presencia 23%, amp 0.036 mV) | 0.71 |
| `ECG-418` | Bajo Voltaje Aislado en Miembros (< 5 mm Frontal con Precordiales Normales) | aVR | P negative con presencia ≥ 65% en aVR | aVR: negative (presencia 15%, amp -0.039 mV) | 0.72 |
| `RHYTHM-low_voltage_limb` | Bajo Voltaje Aislado en Miembros (Plano Frontal < 5 mm) | I, II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 23%, amp 0.034 mV); II: positive (presencia 62%, amp 0.04 mV); aVF: positive (presencia 23%, amp 0.036 mV) | 0.71 |
| `RHYTHM-low_voltage_limb` | Bajo Voltaje Aislado en Miembros (Plano Frontal < 5 mm) | aVR | P negative con presencia ≥ 65% en aVR | aVR: negative (presencia 15%, amp -0.039 mV) | 0.72 |

### `amyloidosis_low_voltage` — 2/2 fallidos (4 errores) · _sin especificación morfológica_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-419` | Amiloidosis Cardíaca (Bajo Voltaje + Pseudoinfarto QS en V1–V3 + PR Largo) | II | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 69%, amp 0.045 mV); II: none (presencia 0%, amp 0 mV); aVF: positive (presencia 100%, amp 0.038 mV) | 0.80 |
| `ECG-419` | Amiloidosis Cardíaca (Bajo Voltaje + Pseudoinfarto QS en V1–V3 + PR Largo) | II | Duración QRS < 120 ms | II: N/A ms | 0.20 |
| `RHYTHM-amyloidosis_low_voltage` | Amiloidosis Cardíaca (Bajo Voltaje + Pseudoinfarto V1–V3) | II | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 69%, amp 0.045 mV); II: none (presencia 0%, amp 0 mV); aVF: positive (presencia 100%, amp 0.038 mV) | 0.80 |
| `RHYTHM-amyloidosis_low_voltage` | Amiloidosis Cardíaca (Bajo Voltaje + Pseudoinfarto V1–V3) | II | Duración QRS < 120 ms | II: N/A ms | 0.20 |

### `pacemaker_ddd` — 2/2 fallidos (4 errores) · _sin especificación morfológica_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-436` | Marcapasos Bicameral Secuencial (Modo DDD, 72 lpm) | I, II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: none (presencia 0%, amp 0 mV); II: negative (presencia 8%, amp -0.035 mV); aVF: none (presencia 0%, amp 0 mV) | 0.74 |
| `ECG-436` | Marcapasos Bicameral Secuencial (Modo DDD, 72 lpm) | aVR | P negative con presencia ≥ 65% en aVR | aVR: none (presencia 0%, amp 0 mV) | 0.76 |
| `RHYTHM-pacemaker_ddd` | Marcapasos Bicameral Secuencial (Modo DDD) | I, II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: none (presencia 0%, amp 0 mV); II: none (presencia 0%, amp 0 mV); aVF: positive (presencia 17%, amp 0.105 mV) | 0.79 |
| `RHYTHM-pacemaker_ddd` | Marcapasos Bicameral Secuencial (Modo DDD) | aVR | P negative con presencia ≥ 65% en aVR | aVR: none (presencia 0%, amp 0 mV) | 0.76 |

### `sinus_tachy` — 2/11 fallidos (3 errores) · _sin especificación morfológica_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-018` | Taquicardia Sinusal Intensa por Deshidratación (142 lpm) | aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 71%, amp 0.113 mV); II: positive (presencia 71%, amp 0.195 mV); aVF: positive (presencia 58%, amp 0.128 mV) | 1.00 |
| `ECG-019` | Taquicardia Sinusal Rápida por Tirotoxicosis (156 lpm) | I, II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: biphasic (presencia 8%, amp 0.004 mV); II: positive (presencia 8%, amp 0.216 mV); aVF: positive (presencia 19%, amp 0.092 mV) | 0.99 |
| `ECG-019` | Taquicardia Sinusal Rápida por Tirotoxicosis (156 lpm) | aVR | P negative con presencia ≥ 65% en aVR | aVR: negative (presencia 8%, amp -0.183 mV) | 1.00 |

### `avb_2_advanced` — 2/5 fallidos (2 errores) · _sin especificación morfológica_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-213` | Bloqueo AV de Alto Grado 3:1 con Bradicardia Severa (P 84 / QRS 28 lpm) | II | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 100%, amp 0.1 mV); II: positive (presencia 44%, amp 0.089 mV); aVF: positive (presencia 100%, amp 0.093 mV) | 0.96 |
| `ECG-491` | Bloqueo AV de Alto Grado 3:1 con Síncope Agudo (26 lpm) | II | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 100%, amp 0.094 mV); II: none (presencia 0%, amp 0 mV); aVF: positive (presencia 100%, amp 0.091 mV) | 0.95 |

### `stemi_anteroseptal` — 2/5 fallidos (2 errores) · _sin especificación morfológica_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-274` | IAMCEST Anteroseptal Severo con Taquicardia Sinusal (114 lpm) | aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 100%, amp 0.105 mV); II: positive (presencia 68%, amp 0.14 mV); aVF: positive (presencia 37%, amp 0.084 mV) | 0.99 |
| `ECG-284` | IAMCEST Anteroseptal con Desviación Izquierda Asociada (-35°) | II | Duración QRS < 120 ms | II: 141.1 ms | 0.91 |

### `stemi_anterolateral` — 2/4 fallidos (2 errores) · _sin especificación morfológica_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-282` | IAMCEST Anterolateral Extenso con Shock y Taquicardia (122 lpm) | I, aVF | Eje desde I/aVF dentro de 24° ± 35° | Eje medido=-15.9° (esperado=24°, Δ=39.9°, I=1.096 mV, aVF=-0.271 mV) | 0.97 |
| `ECG-287` | IAMCEST Anterolateral con Descenso Especular Inferior Profundo | I, aVF | Eje desde I/aVF dentro de 22° ± 35° | Eje medido=-26° (esperado=22°, Δ=48°, I=1.111 mV, aVF=-0.47 mV) | 0.97 |

### `stemi_lateral` — 2/5 fallidos (2 errores) · _sin especificación morfológica_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-290` | IAMCEST Lateral Severo con Taquicardia (108 lpm, ST +0.40 mV) | II | Duración QRS < 120 ms | II: 130.7 ms | 0.90 |
| `ECG-291` | IAMCEST Lateral con Cambios Recíprocos en Cara Inferior | II | Duración QRS < 120 ms | II: 120.5 ms | 0.90 |

### `stemi_high_lateral` — 2/5 fallidos (2 errores) · _sin especificación morfológica_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-292` | IAMCEST Lateral Alto (Signo de la Bandera Sudafricana: I, aVL, V2) | II | Duración QRS < 120 ms | II: 134.1 ms | 0.90 |
| `ECG-296` | IAMCEST Lateral Alto con Eje Izquierdo (-25°) | II | Duración QRS < 120 ms | II: 131.3 ms | 0.90 |

### `hypomagnesemia` — 2/4 fallidos (2 errores) · _sin especificación morfológica_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-370` | Hipomagnesemia Combinada con Hipopotasemia (QTc > 500 ms) | II | Duración QRS < 120 ms | II: 172.2 ms | 0.90 |
| `RHYTHM-hypomagnesemia` | Hipomagnesemia | aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 93%, amp 0.079 mV); II: positive (presencia 86%, amp 0.1 mV); aVF: positive (presencia 29%, amp 0.076 mV) | 0.97 |

### `hypothyroidism` — 2/2 fallidos (2 errores) · _sin especificación morfológica_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-384` | Hipotiroidismo / Mixedema Severo (Bradicardia 48 lpm + Bajo Voltaje + T Aplanadas) | I | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 63%, amp 0.04 mV); II: positive (presencia 100%, amp 0.059 mV); aVF: positive (presencia 75%, amp 0.046 mV) | 0.80 |
| `RHYTHM-hypothyroidism` | Hipotiroidismo / Mixedema (Bradicardia + Bajo Voltaje + Ondas T Aplanadas) | I | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 63%, amp 0.04 mV); II: positive (presencia 100%, amp 0.059 mV); aVF: positive (presencia 75%, amp 0.046 mV) | 0.80 |

### `copd_emphysema` — 2/2 fallidos (2 errores) · _sin especificación morfológica_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-413` | EPOC / Enfisema Pulmonar (P Pulmonar + Rotación Horaria + S hasta V6) | I | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 60%, amp 0.111 mV); II: positive (presencia 100%, amp 0.152 mV); aVF: positive (presencia 100%, amp 0.098 mV) | 1.00 |
| `RHYTHM-copd_emphysema` | EPOC / Enfisema Pulmonar (P Pulmonar + Rotación Horaria + Bajo Voltaje) | I | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 60%, amp 0.11 mV); II: positive (presencia 100%, amp 0.151 mV); aVF: positive (presencia 100%, amp 0.098 mV) | 1.00 |

### `pacemaker_failure_capture` — 2/2 fallidos (2 errores) · _sin especificación morfológica_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-490` | Bloqueo AV Completo con Fallo de Captura de Marcapasos (Emergencia) | II, V1, V6 | Duración QRS ≥ 120 ms | II: 59.7 ms; V1: 69.8 ms; V6: 65.2 ms | 0.91 |
| `RHYTHM-pacemaker_failure_capture` | Fallo de Captura de Marcapasos | II, V1, V6 | Duración QRS ≥ 120 ms | II: 62.3 ms; V1: 105.7 ms; V6: 62.8 ms | 0.91 |

### `electrical_alternans` — 1/3 fallidos (2 errores) · _sin especificación morfológica_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `RHYTHM-electrical_alternans` | Alternancia Eléctrica (Derrame / Taponamiento) | I, II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 20%, amp 0.091 mV); II: positive (presencia 20%, amp 0.139 mV); aVF: positive (presencia 20%, amp 0.094 mV) | 1.00 |
| `RHYTHM-electrical_alternans` | Alternancia Eléctrica (Derrame / Taponamiento) | aVR | P negative con presencia ≥ 65% en aVR | aVR: negative (presencia 15%, amp -0.117 mV) | 1.00 |

### `lgl_syndrome` — 1/1 fallidos (2 errores) · _sin especificación morfológica_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `RHYTHM-lgl_syndrome` | Síndrome de Lown-Ganong-Levine (LGL) | I, II, aVF | P positive con presencia ≥ 65% en I, II, aVF | I: negative (presencia 39%, amp -0.064 mV); II: negative (presencia 31%, amp -0.046 mV); aVF: negative (presencia 46%, amp -0.022 mV) | 0.93 |
| `RHYTHM-lgl_syndrome` | Síndrome de Lown-Ganong-Levine (LGL) | aVR | P negative con presencia ≥ 65% en aVR | aVR: positive (presencia 39%, amp 0.079 mV) | 0.94 |

### `avnrt` — 1/6 fallidos (1 errores) · _especificada_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-080` | TRNAV con Descenso Funcional del Segmento ST (188 lpm) | V1 | ≤ 35% de latidos con P' más allá de 70 ms desde inicio QRS | II: 1/31 latidos con P' > 70 ms (RP' medio 176 ms); III: 5/31 latidos con P' > 70 ms (RP' medio 165.2 ms); aVF: 3/31 latidos con P' > 70 ms (RP' medio 124.7 ms); V1: 11/31 latidos con P' > 70 ms (RP' medio 124.7 ms) | 0.82 |

### `ventricular_bigeminy` — 1/7 fallidos (1 errores) · _sin especificación morfológica_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-135` | Bigeminismo Ventricular Clásico (72 lpm) | III | Amplitud ≤ 5.5 mV, Einthoven/Goldberger coherentes y polaridad frontal acorde al eje | III negativa (-0.111 mV) imposible con eje 43.6° (Δ=76.4°) | 0.70 |

### `ventricular_couplet` — 1/11 fallidos (1 errores) · _sin especificación morfológica_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-156` | Tripletas Ventriculares con Baja Amplitud Basal (0.76 mV) | III | Amplitud ≤ 5.5 mV, Einthoven/Goldberger coherentes y polaridad frontal acorde al eje | III negativa (-0.535 mV) imposible con eje 44.4° (Δ=75.6°) | 0.79 |

### `wide_tachy` — 1/4 fallidos (1 errores) · _sin especificación morfológica_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-494` | Taquicardia de Complejo Ancho Muy Rápida Inestable (214 lpm) | aVR | Amplitud ≤ 5.5 mV, Einthoven/Goldberger coherentes y polaridad frontal acorde al eje | aVR positiva (+0.381 mV) imposible con eje -25.8° (Δ=124.2°) | 0.79 |

### `nsvt` — 1/6 fallidos (1 errores) · _sin especificación morfológica_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-166` | Taquicardia Ventricular No Sostenida (TVNS) Clásica (Salvas 3–5 latidos) | III | Amplitud ≤ 5.5 mV, Einthoven/Goldberger coherentes y polaridad frontal acorde al eje | III negativa (-0.402 mV) imposible con eje 44° (Δ=76°) | 0.97 |

### `avb_2_mobitz2` — 1/4 fallidos (1 errores) · _sin especificación morfológica_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-208` | Bloqueo AV Mobitz II con PR Basal Largo (220 ms) y Falla Súbita | II | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 100%, amp 0.08 mV); II: none (presencia 0%, amp 0 mV); aVF: positive (presencia 100%, amp 0.075 mV) | 0.94 |

### `rbbb` — 1/4 fallidos (1 errores) · _sin especificación morfológica_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-226` | Bloqueo Completo de Rama Derecha con QRS Muy Ancho (162 ms) | I, aVF | Eje desde I/aVF dentro de 64° ± 35° | Eje medido=99.5° (esperado=64°, Δ=35.5°, I=-0.155 mV, aVF=0.799 mV) | 0.98 |

### `lafb` — 1/3 fallidos (1 errores) · _sin especificación morfológica_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `RHYTHM-lafb` | Hemibloqueo Anterior Izquierdo (HBAI) | II | Duración QRS < 120 ms | II: 125 ms | 0.90 |

### `nstemi` — 1/6 fallidos (1 errores) · _sin especificación morfológica_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-339` | Cambios Isquémicos Dinámicos: Aplanamiento e Inversión T Seriada (76 lpm) | II | Duración QRS < 120 ms | II: 137.1 ms | 0.90 |

### `stemi_anterior` — 1/9 fallidos (1 errores) · _sin especificación morfológica_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-278` | IAMCEST Anterior con Extrasistolia Ventricular Frecuente (102 lpm) | aVR | P negative con presencia ≥ 65% en aVR | aVR: negative (presencia 44%, amp -0.12 mV) | 1.00 |

### `lvh_strain` — 1/6 fallidos (1 errores) · _sin especificación morfológica_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-407` | Hipertrofia Ventricular Izquierda Marcada con Eje Izquierdo (-34°) | II | Duración QRS < 120 ms | II: 141.3 ms | 0.90 |

### `lae` — 1/3 fallidos (1 errores) · _sin especificación morfológica_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-411` | Crecimiento Auricular Izquierdo en Paciente Hipertenso (Eje -18°) | II | Duración QRS < 120 ms | II: 127.2 ms | 0.90 |

### `low_voltage_qrs` — 1/2 fallidos (1 errores) · _sin especificación morfológica_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-417` | Derrame Pericárdico Moderado-Severo con Bajo Voltaje QRS (< 5 mm) | aVF | P positive con presencia ≥ 65% en I, II, aVF | I: positive (presencia 82%, amp 0.047 mV); II: positive (presencia 100%, amp 0.057 mV); aVF: positive (presencia 65%, amp 0.041 mV) | 0.80 |

### `pacemaker` — 1/2 fallidos (1 errores) · _sin especificación morfológica_

| ID | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | ---: |
| `ECG-435` | Marcapasos Ventricular (Modo VVI) Normofuncionante (70 lpm) | II, V1, V6 | Duración QRS ≥ 120 ms | II: 76.7 ms; V1: 108.5 ms; V6: 79.8 ms | 0.91 |

## Advertencias (Warnings)

| ID | RhythmId | Diagnóstico | Derivación | Qué se esperaba | Qué se midió | Confianza |
| --- | --- | --- | --- | --- | --- | ---: |
| `ECG-064` | `aflutter` | Flutter Auricular Típico de Circuito Lento por Amiodarona (2:1 a 115 lpm) | II | FC ventricular 2:1 entre 125 y 175 lpm | HR=115 lpm | 0.96 |
| `ECG-065` | `aflutter` | Flutter Auricular Típico con Conducción 1:1 de Alto Riesgo (240 lpm) | II | FC ventricular 2:1 entre 125 y 175 lpm | HR=240 lpm | 0.96 |
| `ECG-081` | `avrt` | TRAV Ortodrómica por Vía Accesoria (190 lpm, RP > 70 ms) | II, V2, V4 | Alternancia eléctrica QRS detectada en alguna de [II, V2, V4] | alternansDetected=false, maxAlternationIndex=0.127 | 0.89 |
| `ECG-082` | `avrt` | TRAV Ortodrómica Rápida con Alternancia Eléctrica (210 lpm) | II, V2, V4 | Alternancia eléctrica QRS detectada en alguna de [II, V2, V4] | alternansDetected=false, maxAlternationIndex=0.097 | 0.89 |
| `ECG-083` | `avrt` | TRAV Ortodrómica Moderada con P' Retrógrada en Cara Inferior (164 lpm) | II, V2, V4 | Alternancia eléctrica QRS detectada en alguna de [II, V2, V4] | alternansDetected=false, maxAlternationIndex=0.121 | 0.89 |
| `ECG-498` | `aflutter` | Flutter Auricular con Conducción 1:1 Inestable (246 lpm) | II | FC ventricular 2:1 entre 125 y 175 lpm | HR=246 lpm | 0.96 |
| `RHYTHM-avrt` | `avrt` | Taquicardia por Reentrada AV (TRAV) | II, V2, V4 | Alternancia eléctrica QRS detectada en alguna de [II, V2, V4] | alternansDetected=false, maxAlternationIndex=0.116 | 0.89 |
