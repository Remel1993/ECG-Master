import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  BookMarked,
  BookOpen,
  Calculator,
  ChevronRight,
  FileText,
  FolderOpen,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  BIBLIOGRAPHY_CLINICAL_RULES,
  BIBLIOGRAPHY_SOURCES,
  getBibliographySourceById,
} from '../data/bibliography';
import { RHYTHM_CATALOG } from '../data/rhythms';
import {
  deleteUploadedBibDoc,
  loadUploadedBibDocs,
  saveUploadedBibDoc,
} from '../persistence/bibliographyDb';
import { useAppStore } from '../store/useAppStore';
import { BibliographySourceType, UploadedBibliographyDoc } from '../types/ecg';
import {
  DocSearchHit,
  ingestBibliographyFile,
  searchBibliographyDocuments,
} from '../utils/docExtractor';
import { resetScrollToTop } from '../utils/scrollUtils';

type BibTab = 'fuentes' | 'reglas' | 'documentos';

const SOURCE_TYPES: BibliographySourceType[] = [
  'Libro de ECG',
  'Atlas de Ritmos',
  'Manual de Cardiología',
  'Manual de Emergencias',
  'Electrofisiología',
  'Guía Clínica Internacional',
  'Publicación Científica',
  'Documento Cargado',
];

export const BibliographyView: React.FC = () => {
  const [activeTab, setActiveTab] = useState<BibTab>('fuentes');
  const [selectedSourceId, setSelectedSourceId] = useState<string>(BIBLIOGRAPHY_SOURCES[0].id);
  const [mobileShowSource, setMobileShowSource] = useState(false);
  const [sourceQuery, setSourceQuery] = useState('');

  // Personal Document Ingestion State
  const [uploadedDocs, setUploadedDocs] = useState<UploadedBibliographyDoc[]>([]);
  const [selectedDocId, setSelectedDocId] = useState<string | null>(null);
  const [activePageIndex, setActivePageIndex] = useState(0);
  const [docSearchQuery, setDocSearchQuery] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgressText, setUploadProgressText] = useState('');
  const [uploadError, setUploadError] = useState<string | null>(null);

  const [metaTitle, setMetaTitle] = useState('');
  const [metaAuthor, setMetaAuthor] = useState('');
  const [metaEdition, setMetaEdition] = useState('');
  const [metaSourceType, setMetaSourceType] = useState<BibliographySourceType>('Libro de ECG');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const openRhythmInLibrary = useAppStore((s) => s.openRhythmInLibrary);
  const loadRhythmInSimulator = useAppStore((s) => s.loadRhythmInSimulator);

  useEffect(() => {
    void loadUploadedBibDocs().then((docs) => {
      setUploadedDocs(docs);
      if (docs.length > 0) {
        setSelectedDocId(docs[0].id);
      }
    });
  }, []);

  useLayoutEffect(() => {
    resetScrollToTop();
  }, [activeTab, selectedSourceId, mobileShowSource, selectedDocId, activePageIndex]);

  const filteredSources = useMemo(() => {
    const q = sourceQuery.trim().toLowerCase();
    if (!q) return BIBLIOGRAPHY_SOURCES;
    return BIBLIOGRAPHY_SOURCES.filter(
      (s) =>
        s.title.toLowerCase().includes(q) ||
        s.author.toLowerCase().includes(q) ||
        s.type.toLowerCase().includes(q) ||
        s.topics.some((t) => t.toLowerCase().includes(q)) ||
        s.chapters.some((c) => c.toLowerCase().includes(q))
    );
  }, [sourceQuery]);

  const activeSource = useMemo(
    () => BIBLIOGRAPHY_SOURCES.find((s) => s.id === selectedSourceId) ?? BIBLIOGRAPHY_SOURCES[0],
    [selectedSourceId]
  );

  const rhythmsForSource = useMemo(
    () =>
      RHYTHM_CATALOG.filter((r) =>
        r.citations?.some((cite) => cite.sourceId === activeSource.id)
      ),
    [activeSource.id]
  );

  const rulesForSource = useMemo(
    () => BIBLIOGRAPHY_CLINICAL_RULES.filter((rule) => rule.sourceId === activeSource.id),
    [activeSource.id]
  );

  const selectedDoc = useMemo(
    () => uploadedDocs.find((d) => d.id === selectedDocId) ?? uploadedDocs[0] ?? null,
    [uploadedDocs, selectedDocId]
  );

  const docSearchHits: DocSearchHit[] = useMemo(
    () => searchBibliographyDocuments(uploadedDocs, docSearchQuery, 30),
    [uploadedDocs, docSearchQuery]
  );

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    setIsUploading(true);
    setUploadProgressText(`Procesando ${file.name}...`);

    try {
      const doc = await ingestBibliographyFile(
        file,
        {
          title: metaTitle,
          author: metaAuthor,
          edition: metaEdition,
          sourceType: metaSourceType,
        },
        (curr, total) => {
          setUploadProgressText(`Extrayendo texto de página ${curr} de ${total}...`);
        }
      );

      if (doc.pages.length === 0) {
        setUploadError(
          'No se encontró texto extraíble en el archivo (si es un PDF escaneado como imagen sin capa OCR, convierte o adjunta versión con texto).'
        );
      } else {
        await saveUploadedBibDoc(doc);
        setUploadedDocs((prev) => [doc, ...prev]);
        setSelectedDocId(doc.id);
        setActivePageIndex(0);
        setMetaTitle('');
        setMetaAuthor('');
        setMetaEdition('');
      }
    } catch {
      setUploadError('No se pudo procesar el archivo. Verifica que sea PDF, TXT, MD o JSON válido.');
    } finally {
      setIsUploading(false);
      setUploadProgressText('');
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleDeleteDoc = async (docId: string) => {
    await deleteUploadedBibDoc(docId);
    setUploadedDocs((prev) => {
      const next = prev.filter((d) => d.id !== docId);
      if (selectedDocId === docId) {
        setSelectedDocId(next[0]?.id ?? null);
        setActivePageIndex(0);
      }
      return next;
    });
  };

  return (
    <div className="space-y-3 sm:space-y-4">
      {/* Header & Mode Switch */}
      <section className="border border-[#192A37] bg-[#0A131A] divide-y divide-[#192A37]">
        <div className="p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm sm:text-base font-semibold text-[#E6EFF4]">
              Biblioteca Bibliográfica y Gestor Documental ECG
            </h2>
            <p className="text-xs text-[#839BA8] leading-relaxed">
              Fuentes científicas trazables vinculadas a los {RHYTHM_CATALOG.length} patrones del catálogo + carga local de libros y guías PDF/TXT/MD/JSON.
            </p>
          </div>
          <div className="flex items-center border border-[#192A37] bg-[#050A0E] divide-x divide-[#192A37]">
            <button
              type="button"
              onClick={() => setActiveTab('fuentes')}
              className={`px-3 py-2 text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
                activeTab === 'fuentes'
                  ? 'bg-[#0F1B24] text-[#00F068]'
                  : 'text-[#839BA8] hover:text-[#E6EFF4]'
              }`}
            >
              <BookMarked className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Fuentes Verificadas ({BIBLIOGRAPHY_SOURCES.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('reglas')}
              className={`px-3 py-2 text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
                activeTab === 'reglas'
                  ? 'bg-[#0F1B24] text-[#00F068]'
                  : 'text-[#839BA8] hover:text-[#E6EFF4]'
              }`}
            >
              <Calculator className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Reglas de Cálculo ECG ({BIBLIOGRAPHY_CLINICAL_RULES.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('documentos')}
              className={`px-3 py-2 text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
                activeTab === 'documentos'
                  ? 'bg-[#0F1B24] text-[#00F068]'
                  : 'text-[#839BA8] hover:text-[#E6EFF4]'
              }`}
            >
              <FolderOpen className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Mis Documentos ({uploadedDocs.length})</span>
            </button>
          </div>
        </div>

        <div className="px-3.5 sm:px-4 py-2 bg-[#070E14] text-[11px] text-[#839BA8] leading-relaxed">
          Rigor científico y derechos de autor: las referencias pre-indexadas nunca inventan páginas no consultadas y tus archivos cargados se procesan exclusivamente de forma local en tu dispositivo (IndexedDB) para estudio e indexación por capítulos.
        </div>
      </section>

      {activeTab === 'fuentes' ? (
        <div className="border border-[#192A37] bg-[#0A131A] grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#192A37]">
          {/* Source List */}
          <div className={`lg:col-span-5 bg-[#070E14] divide-y divide-[#192A37] ${mobileShowSource ? 'hidden lg:block' : 'block'}`}>
            <div className="p-3">
              <div className="relative">
                <Search
                  className="w-3.5 h-3.5 text-[#839BA8] absolute left-2.5 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={sourceQuery}
                  onChange={(e) => setSourceQuery(e.target.value)}
                  placeholder="Filtrar libros, autores, capítulos o temas..."
                  aria-label="Filtrar fuentes bibliográficas"
                  className="w-full min-h-[38px] pl-8 pr-3 py-1.5 bg-[#050A0E] border border-[#192A37] text-xs text-[#E6EFF4] focus:outline-none focus:border-[#38BDF8] rounded-sm"
                />
              </div>
            </div>

            <div className="divide-y divide-[#192A37] lg:max-h-[680px] lg:overflow-y-auto">
              {filteredSources.map((src) => {
                const isSelected = src.id === activeSource.id;
                const linkedCount = RHYTHM_CATALOG.filter((r) =>
                  r.citations?.some((c) => c.sourceId === src.id)
                ).length;

                return (
                  <button
                    key={src.id}
                    type="button"
                    onClick={() => {
                      setSelectedSourceId(src.id);
                      setMobileShowSource(true);
                    }}
                    className={`w-full text-left p-3.5 transition-colors flex items-center justify-between gap-2 ${
                      isSelected
                        ? 'bg-[#0F1B24] lg:border-l-2 lg:border-l-[#00F068]'
                        : 'hover:bg-[#0A131A]'
                    }`}
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center justify-between gap-2 text-[11px] font-mono-tabular">
                        <span className="text-[#38BDF8]">{src.type}</span>
                        <span className="text-[#00F068]">{linkedCount} ritmos vinculados</span>
                      </div>
                      <div className={`text-sm font-semibold leading-snug ${isSelected ? 'text-[#00F068]' : 'text-[#E6EFF4]'}`}>
                        {src.title}
                      </div>
                      <div className="text-xs text-[#839BA8]">
                        {src.author} · {src.edition} ({src.year})
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-[#839BA8] shrink-0 lg:hidden" aria-hidden="true" />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Source Detail + Linked Rhythms */}
          <div className={`lg:col-span-7 divide-y divide-[#192A37] ${mobileShowSource ? 'block' : 'hidden lg:block'}`}>
            <div className="lg:hidden px-3 py-2.5 bg-[#070E14] flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setMobileShowSource(false)}
                className="min-h-[36px] px-2.5 py-1 bg-[#0F1B24] border border-[#192A37] text-xs font-medium text-[#E6EFF4] inline-flex items-center gap-1.5 rounded-sm"
              >
                <ArrowLeft className="w-3.5 h-3.5 text-[#38BDF8]" />
                <span>Fuentes ({filteredSources.length})</span>
              </button>
              <span className="text-[11px] font-mono-tabular text-[#839BA8]">{activeSource.type}</span>
            </div>
            <div className="p-4 sm:p-5 space-y-2">
              <div className="text-xs font-mono-tabular text-[#38BDF8]">
                {activeSource.type} · {activeSource.year}
              </div>
              <h3 className="text-lg font-bold text-[#E6EFF4]">{activeSource.title}</h3>
              <div className="text-xs text-[#D4E2EA]">
                <strong>Autoría:</strong> {activeSource.author} · <strong>Edición:</strong> {activeSource.edition}
              </div>
              <p className="text-xs text-[#839BA8] leading-relaxed pt-1">{activeSource.notes}</p>
            </div>

            <div className="p-4 sm:p-5 space-y-2.5">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-[#E6EFF4]">
                Capítulos / Secciones Indexadas
              </h4>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs text-[#D4E2EA]">
                {activeSource.chapters.map((ch) => (
                  <li key={ch} className="border border-[#192A37] bg-[#070E14] px-2.5 py-2">
                    {ch}
                  </li>
                ))}
              </ul>
              {rulesForSource.length > 0 && (
                <div className="pt-2 flex flex-wrap items-center gap-2">
                  {rulesForSource.map((rule) => (
                    <button
                      key={rule.id}
                      type="button"
                      onClick={() => setActiveTab('reglas')}
                      className="px-3 py-1.5 bg-[#070E14] border border-[#192A37] hover:border-[#00F068] text-[11px] font-medium text-[#00F068] inline-flex items-center gap-1.5 rounded-sm transition-colors"
                    >
                      <Calculator className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Ver regla documentada: {rule.title}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="p-4 sm:p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-[#E6EFF4]">
                  Trazados y Ritmos Vinculados ({rhythmsForSource.length})
                </h4>
                <span className="text-[11px] font-mono-tabular text-[#839BA8]">
                  Haz clic para abrir la ficha completa o simular
                </span>
              </div>

              <div className="divide-y divide-[#192A37] border border-[#192A37] max-h-[380px] overflow-y-auto bg-[#050A0E]">
                {rhythmsForSource.map((r) => {
                  const cite = r.citations?.find((c) => c.sourceId === activeSource.id);
                  return (
                    <div
                      key={r.id}
                      className="p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="text-xs font-semibold text-[#E6EFF4]">{r.name}</div>
                        <div className="text-[11px] text-[#839BA8]">
                          Capítulo: {cite?.chapter ?? 'Referencia general'}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => openRhythmInLibrary(r.id)}
                          className="px-2.5 py-1.5 bg-[#0A131A] border border-[#192A37] hover:border-[#38BDF8] text-[11px] font-medium text-[#38BDF8] inline-flex items-center gap-1 rounded-sm"
                        >
                          <BookOpen className="w-3 h-3" />
                          <span>Ficha</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => loadRhythmInSimulator(r.id, true)}
                          className="px-2.5 py-1.5 bg-[#00F068]/12 border border-[#00F068]/40 hover:border-[#00F068] text-[11px] font-medium text-[#00F068] inline-flex items-center gap-1 rounded-sm"
                        >
                          <Activity className="w-3 h-3" />
                          <span>Simular</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      ) : activeTab === 'reglas' ? (
        <div className="space-y-3">
          {BIBLIOGRAPHY_CLINICAL_RULES.map((rule) => {
            const src = getBibliographySourceById(rule.sourceId);
            return (
              <section
                key={rule.id}
                className="border border-[#192A37] bg-[#0A131A] divide-y divide-[#192A37]"
              >
                <div className="p-4 sm:p-5 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono-tabular">
                    <span className="text-[#00F068] uppercase tracking-wider">{rule.category}</span>
                    {src && (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedSourceId(src.id);
                          setActiveTab('fuentes');
                        }}
                        className="text-[#38BDF8] hover:underline"
                      >
                        {src.author} · {src.title}
                      </button>
                    )}
                  </div>
                  <h3 className="text-base sm:text-lg font-bold text-[#E6EFF4]">{rule.title}</h3>
                  <div className="text-[11px] text-[#839BA8]">Sección: {rule.chapterRef}</div>
                  <p className="text-xs text-[#D4E2EA] leading-relaxed pt-1">{rule.summary}</p>
                </div>

                <div className="p-4 sm:p-5 grid grid-cols-1 lg:grid-cols-12 gap-4 bg-[#070E14]">
                  <div className="lg:col-span-6 space-y-2">
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-[#E6EFF4]">
                      Procedimiento paso a paso
                    </h4>
                    <ul className="space-y-1.5 text-xs text-[#D4E2EA] leading-relaxed">
                      {rule.steps.map((step) => (
                        <li
                          key={step}
                          className="border border-[#192A37] bg-[#050A0E] px-3 py-2"
                        >
                          {step}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="lg:col-span-6 space-y-2">
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-[#E6EFF4]">
                      Tabla de referencia rápida (25 mm/s)
                    </h4>
                    <div className="border border-[#192A37] bg-[#050A0E] divide-y divide-[#192A37]">
                      {rule.table.map((row) => (
                        <div
                          key={row.marker}
                          className="px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs font-mono-tabular"
                        >
                          <span className="text-[#D4E2EA]">{row.marker}</span>
                          <div className="flex items-center gap-3">
                            {row.detail && (
                              <span className="text-[11px] text-[#839BA8]">{row.detail}</span>
                            )}
                            <span className="text-[#00F068] font-bold">{row.value}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="px-4 sm:px-5 py-3 bg-[#050A0E] text-xs text-[#FBBF24] leading-relaxed">
                  <strong>Nota clínica y calibración:</strong> {rule.clinicalCaveat}
                </div>
              </section>
            );
          })}
        </div>
      ) : (
        <div className="space-y-4">
          {/* Uploader & Metadata Console */}
          <section className="border border-[#192A37] bg-[#0A131A] p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-[#E6EFF4]">
                  Cargar Libros, Atlas o Guías Clínicas (PDF, TXT, MD, JSON)
                </h3>
                <p className="text-xs text-[#839BA8] mt-0.5">
                  Extrae páginas, detecta capítulos automáticamente, clasifica temas electrocardiográficos e indexa texto completo para búsqueda instantánea.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              <label className="space-y-1 block">
                <span className="text-[#839BA8]">Título del libro o guía (opcional)</span>
                <input
                  type="text"
                  value={metaTitle}
                  onChange={(e) => setMetaTitle(e.target.value)}
                  placeholder="Ej. Manual de Arritmias Urgentes"
                  className="w-full min-h-[38px] px-3 py-1.5 bg-[#050A0E] border border-[#192A37] text-[#E6EFF4] focus:outline-none focus:border-[#38BDF8] rounded-sm"
                />
              </label>
              <label className="space-y-1 block">
                <span className="text-[#839BA8]">Autor / Institución</span>
                <input
                  type="text"
                  value={metaAuthor}
                  onChange={(e) => setMetaAuthor(e.target.value)}
                  placeholder="Ej. Bayes de Luna / AHA / ESC"
                  className="w-full min-h-[38px] px-3 py-1.5 bg-[#050A0E] border border-[#192A37] text-[#E6EFF4] focus:outline-none focus:border-[#38BDF8] rounded-sm"
                />
              </label>
              <label className="space-y-1 block">
                <span className="text-[#839BA8]">Edición / Año</span>
                <input
                  type="text"
                  value={metaEdition}
                  onChange={(e) => setMetaEdition(e.target.value)}
                  placeholder="Ej. 5.ª Ed. 2024"
                  className="w-full min-h-[38px] px-3 py-1.5 bg-[#050A0E] border border-[#192A37] text-[#E6EFF4] focus:outline-none focus:border-[#38BDF8] rounded-sm"
                />
              </label>
              <label className="space-y-1 block">
                <span className="text-[#839BA8]">Clasificación documental</span>
                <select
                  value={metaSourceType}
                  onChange={(e) => setMetaSourceType(e.target.value as BibliographySourceType)}
                  className="w-full min-h-[38px] px-2.5 py-1.5 bg-[#050A0E] border border-[#192A37] text-[#E6EFF4] focus:outline-none focus:border-[#38BDF8] rounded-sm"
                >
                  {SOURCE_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.txt,.md,.json,application/pdf,text/plain,text/markdown,application/json"
                onChange={handleFileSelected}
                className="hidden"
                id="bib-file-input"
              />
              <button
                type="button"
                disabled={isUploading}
                onClick={() => fileInputRef.current?.click()}
                className="min-h-[40px] px-4 py-2 bg-[#00F068] hover:bg-[#19F87C] disabled:opacity-50 text-[#041008] text-xs font-semibold inline-flex items-center gap-2 rounded-sm transition-colors"
              >
                <Upload className="w-4 h-4" aria-hidden="true" />
                <span>{isUploading ? 'Procesando documento...' : 'Seleccionar e indexar documento'}</span>
              </button>
              {uploadProgressText && (
                <span className="text-xs font-mono-tabular text-[#38BDF8]">{uploadProgressText}</span>
              )}
            </div>

            {uploadError && (
              <div className="border border-[#EF4444]/50 bg-[#EF4444]/10 p-3 text-xs text-[#EF4444]">
                {uploadError}
              </div>
            )}
          </section>

          {/* Full-text Document Search Across Uploaded Books */}
          {uploadedDocs.length > 0 && (
            <section className="border border-[#192A37] bg-[#0A131A] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#E6EFF4]">
                  Búsqueda Semántica y por Términos en tus Documentos Cargados
                </h3>
                <span className="text-[11px] font-mono-tabular text-[#839BA8]">
                  Cita exacta de libro, capítulo y número de página
                </span>
              </div>
              <div className="relative">
                <Search
                  className="w-4 h-4 text-[#839BA8] absolute left-3 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={docSearchQuery}
                  onChange={(e) => setDocSearchQuery(e.target.value)}
                  placeholder="Buscar criterio o patología dentro de tus archivos (ej. Brugada, onda delta, Sgarbossa, QT largo)..."
                  className="w-full min-h-[40px] pl-9 pr-3 py-2 bg-[#050A0E] border border-[#192A37] text-xs text-[#E6EFF4] focus:outline-none focus:border-[#38BDF8] rounded-sm"
                />
              </div>

              {docSearchQuery.trim().length > 0 && (
                <div className="divide-y divide-[#192A37] border border-[#192A37] bg-[#050A0E] max-h-[320px] overflow-y-auto">
                  {docSearchHits.length === 0 ? (
                    <div className="p-4 text-xs text-[#839BA8]">
                      No se encontraron coincidencias en los documentos cargados para &ldquo;{docSearchQuery}&rdquo;.
                    </div>
                  ) : (
                    docSearchHits.map((hit, idx) => (
                      <button
                        key={`${hit.docId}_${hit.pageNumber}_${idx}`}
                        type="button"
                        onClick={() => {
                          setSelectedDocId(hit.docId);
                          const targetDoc = uploadedDocs.find((d) => d.id === hit.docId);
                          if (targetDoc) {
                            const pIdx = targetDoc.pages.findIndex(
                              (p) => p.pageNumber === hit.pageNumber
                            );
                            if (pIdx >= 0) setActivePageIndex(pIdx);
                          }
                        }}
                        className="w-full text-left p-3 hover:bg-[#0A131A] space-y-1 transition-colors"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono-tabular">
                          <span className="text-[#00F068] font-semibold">
                            {hit.title} · {hit.author} ({hit.edition})
                          </span>
                          <span className="text-[#38BDF8]">
                            {hit.chapter} · Pág. {hit.pageNumber}
                          </span>
                        </div>
                        <p className="text-xs text-[#D4E2EA] leading-relaxed">{hit.snippet}</p>
                      </button>
                    ))
                  )}
                </div>
              )}
            </section>
          )}

          {/* Uploaded Document List + Page Reader */}
          {uploadedDocs.length === 0 ? (
            <div className="border border-[#192A37] bg-[#070E14] p-6 text-center space-y-1.5">
              <FileText className="w-6 h-6 text-[#839BA8] mx-auto" aria-hidden="true" />
              <div className="text-xs font-semibold text-[#E6EFF4]">
                Aún no has cargado documentos personales
              </div>
              <p className="text-xs text-[#839BA8] max-w-xl mx-auto">
                Sube libros de electrocardiografía, manuales o guías en formato PDF, TXT, Markdown o JSON para indexarlos por páginas, detectar temas y consultar citas exactas sin conexión.
              </p>
            </div>
          ) : (
            <div className="border border-[#192A37] bg-[#0A131A] grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#192A37]">
              <div className="lg:col-span-4 bg-[#070E14] divide-y divide-[#192A37]">
                {uploadedDocs.map((doc) => {
                  const active = selectedDoc?.id === doc.id;
                  return (
                    <div
                      key={doc.id}
                      className={`p-3.5 space-y-2 ${
                        active ? 'bg-[#0F1B24] border-l-2 border-l-[#00F068]' : ''
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedDocId(doc.id);
                            setActivePageIndex(0);
                          }}
                          className="text-left min-w-0 flex-1 space-y-0.5"
                        >
                          <div className="text-xs font-semibold text-[#E6EFF4] break-words">
                            {doc.title}
                          </div>
                          <div className="text-[11px] text-[#839BA8]">
                            {doc.author} · {doc.edition}
                          </div>
                          <div className="text-[11px] font-mono-tabular text-[#38BDF8]">
                            {doc.fileFormat.toUpperCase()} · {doc.totalPages} págs.
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteDoc(doc.id)}
                          aria-label={`Eliminar ${doc.title}`}
                          className="p-1.5 text-[#839BA8] hover:text-[#EF4444]"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {doc.detectedTopics.map((topic) => (
                          <span
                            key={topic}
                            className="px-1.5 py-0.5 bg-[#050A0E] border border-[#192A37] text-[10px] text-[#839BA8]"
                          >
                            {topic}
                          </span>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>

              {selectedDoc && (
                <div className="lg:col-span-8 p-4 sm:p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#192A37] pb-3">
                    <div>
                      <div className="text-xs font-mono-tabular text-[#38BDF8]">
                        {selectedDoc.sourceType} · {selectedDoc.detectedChapters.length} secciones detectadas
                      </div>
                      <h4 className="text-base font-bold text-[#E6EFF4]">{selectedDoc.title}</h4>
                    </div>
                    <div className="flex items-center gap-2 text-xs font-mono-tabular">
                      <button
                        type="button"
                        disabled={activePageIndex <= 0}
                        onClick={() => setActivePageIndex((i) => Math.max(0, i - 1))}
                        className="px-2.5 py-1.5 bg-[#050A0E] border border-[#192A37] disabled:opacity-40 text-[#E6EFF4] rounded-sm"
                      >
                        Anterior
                      </button>
                      <span className="text-[#839BA8]">
                        Pág. {selectedDoc.pages[activePageIndex]?.pageNumber ?? 1} / {selectedDoc.totalPages}
                      </span>
                      <button
                        type="button"
                        disabled={activePageIndex >= selectedDoc.pages.length - 1}
                        onClick={() =>
                          setActivePageIndex((i) => Math.min(selectedDoc.pages.length - 1, i + 1))
                        }
                        className="px-2.5 py-1.5 bg-[#050A0E] border border-[#192A37] disabled:opacity-40 text-[#E6EFF4] rounded-sm"
                      >
                        Siguiente
                      </button>
                    </div>
                  </div>

                  {selectedDoc.pages[activePageIndex] && (
                    <div className="space-y-2">
                      <div className="text-xs font-semibold text-[#00F068]">
                        {selectedDoc.pages[activePageIndex].chapter}
                      </div>
                      <div className="border border-[#192A37] bg-[#050A0E] p-3.5 text-xs text-[#D4E2EA] leading-relaxed whitespace-pre-wrap max-h-[420px] overflow-y-auto">
                        {selectedDoc.pages[activePageIndex].text}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
