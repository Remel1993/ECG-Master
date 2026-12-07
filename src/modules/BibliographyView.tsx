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
import { notifySubViewPushed, useBackInterceptor } from '../utils/backNavigation';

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
  const viewMemory = useAppStore((s) => s.viewMemory);
  const updateViewMemory = useAppStore((s) => s.updateViewMemory);
  const [activeTab, setActiveTab] = useState<BibTab>(() => viewMemory.bibTab ?? 'fuentes');
  const [tabHistory, setTabHistory] = useState<BibTab[]>([]);
  const [selectedSourceId, setSelectedSourceId] = useState<string>(
    () => viewMemory.bibSourceId ?? BIBLIOGRAPHY_SOURCES[0].id
  );
  const [mobileShowSource, setMobileShowSource] = useState<boolean>(() =>
    Boolean(viewMemory.bibMobileShowSource)
  );
  const [sourceQuery, setSourceQuery] = useState('');
  const prevTabRef = useRef<BibTab>(activeTab);
  const isPoppingTabRef = useRef(false);

  useEffect(() => {
    updateViewMemory({
      bibTab: activeTab,
      bibSourceId: selectedSourceId,
      bibMobileShowSource: mobileShowSource,
    });
    if (mobileShowSource) {
      notifySubViewPushed();
    }
  }, [activeTab, selectedSourceId, mobileShowSource, updateViewMemory]);

  useEffect(() => {
    if (prevTabRef.current !== activeTab) {
      if (!isPoppingTabRef.current) {
        setTabHistory((h) => [...h.slice(-9), prevTabRef.current]);
        notifySubViewPushed();
      }
      isPoppingTabRef.current = false;
      prevTabRef.current = activeTab;
    }
  }, [activeTab]);

  useBackInterceptor(() => {
    if (activeTab === 'fuentes' && mobileShowSource) {
      setMobileShowSource(false);
      return true;
    }
    if (tabHistory.length > 0) {
      const prevTab = tabHistory[tabHistory.length - 1];
      setTabHistory((h) => h.slice(0, -1));
      isPoppingTabRef.current = true;
      setActiveTab(prevTab);
      return true;
    }
    return false;
  });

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
      <section className="border border-[#263B35] bg-[#192824] divide-y divide-[#263B35]">
        <div className="p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm sm:text-base font-semibold text-[#EAF3EF]">
              Biblioteca Bibliográfica y Gestor Documental ECG
            </h2>
            <p className="text-xs text-[#8FA89F] leading-relaxed">
              Fuentes científicas trazables vinculadas a los {RHYTHM_CATALOG.length} patrones del catálogo + carga local de libros y guías PDF/TXT/MD/JSON.
            </p>
          </div>
          <div className="flex items-center border border-[#263B35] bg-[#101A18] divide-x divide-[#263B35]">
            <button
              type="button"
              onClick={() => setActiveTab('fuentes')}
              className={`px-3 py-2 text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
                activeTab === 'fuentes'
                  ? 'bg-[#1F322D] text-[#20D69A]'
                  : 'text-[#8FA89F] hover:text-[#EAF3EF]'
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
                  ? 'bg-[#1F322D] text-[#20D69A]'
                  : 'text-[#8FA89F] hover:text-[#EAF3EF]'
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
                  ? 'bg-[#1F322D] text-[#20D69A]'
                  : 'text-[#8FA89F] hover:text-[#EAF3EF]'
              }`}
            >
              <FolderOpen className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Mis Documentos ({uploadedDocs.length})</span>
            </button>
          </div>
        </div>

        <div className="px-3.5 sm:px-4 py-2 bg-[#13201D] text-[11px] text-[#8FA89F] leading-relaxed">
          Rigor científico y derechos de autor: las referencias pre-indexadas nunca inventan páginas no consultadas y tus archivos cargados se procesan exclusivamente de forma local en tu dispositivo (IndexedDB) para estudio e indexación por capítulos.
        </div>
      </section>

      {activeTab === 'fuentes' ? (
        <div className="border border-[#263B35] bg-[#192824] grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#263B35]">
          {/* Source List */}
          <div className={`lg:col-span-5 bg-[#13201D] divide-y divide-[#263B35] ${mobileShowSource ? 'hidden lg:block' : 'block'}`}>
            <div className="p-3">
              <div className="relative">
                <Search
                  className="w-3.5 h-3.5 text-[#8FA89F] absolute left-2.5 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={sourceQuery}
                  onChange={(e) => setSourceQuery(e.target.value)}
                  placeholder="Filtrar libros, autores, capítulos o temas..."
                  aria-label="Filtrar fuentes bibliográficas"
                  className="w-full min-h-[38px] pl-8 pr-3 py-1.5 bg-[#101A18] border border-[#263B35] text-xs text-[#EAF3EF] focus:outline-none focus:border-[#B8F3D9] rounded-sm"
                />
              </div>
            </div>

            <div className="divide-y divide-[#263B35] lg:max-h-[680px] lg:overflow-y-auto">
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
                        ? 'bg-[#1F322D] lg:border-l-2 lg:border-l-[#20D69A]'
                        : 'hover:bg-[#192824]'
                    }`}
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center justify-between gap-2 text-[11px] font-mono-tabular">
                        <span className="text-[#B8F3D9]">{src.type}</span>
                        <span className="text-[#20D69A]">{linkedCount} ritmos vinculados</span>
                      </div>
                      <div className={`text-sm font-semibold leading-snug ${isSelected ? 'text-[#20D69A]' : 'text-[#EAF3EF]'}`}>
                        {src.title}
                      </div>
                      <div className="text-xs text-[#8FA89F]">
                        {src.author} · {src.edition} ({src.year})
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-[#8FA89F] shrink-0 lg:hidden" aria-hidden="true" />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Source Detail + Linked Rhythms */}
          <div className={`lg:col-span-7 divide-y divide-[#263B35] ${mobileShowSource ? 'block' : 'hidden lg:block'}`}>
            <div className="lg:hidden px-3 py-2.5 bg-[#13201D] flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setMobileShowSource(false)}
                className="min-h-[36px] px-2.5 py-1 bg-[#1F322D] border border-[#263B35] text-xs font-medium text-[#EAF3EF] inline-flex items-center gap-1.5 rounded-sm"
              >
                <ArrowLeft className="w-3.5 h-3.5 text-[#B8F3D9]" />
                <span>Fuentes ({filteredSources.length})</span>
              </button>
              <span className="text-[11px] font-mono-tabular text-[#8FA89F]">{activeSource.type}</span>
            </div>
            <div className="p-4 sm:p-5 space-y-2">
              <div className="text-xs font-mono-tabular text-[#B8F3D9]">
                {activeSource.type} · {activeSource.year}
              </div>
              <h3 className="text-lg font-bold text-[#EAF3EF]">{activeSource.title}</h3>
              <div className="text-xs text-[#CFE0D9]">
                <strong>Autoría:</strong> {activeSource.author} · <strong>Edición:</strong> {activeSource.edition}
              </div>
              <p className="text-xs text-[#8FA89F] leading-relaxed pt-1">{activeSource.notes}</p>
            </div>

            <div className="p-4 sm:p-5 space-y-2.5">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-[#EAF3EF]">
                Capítulos / Secciones Indexadas
              </h4>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs text-[#CFE0D9]">
                {activeSource.chapters.map((ch) => (
                  <li key={ch} className="border border-[#263B35] bg-[#13201D] px-2.5 py-2">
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
                      className="px-3 py-1.5 bg-[#13201D] border border-[#263B35] hover:border-[#20D69A] text-[11px] font-medium text-[#20D69A] inline-flex items-center gap-1.5 rounded-sm transition-colors"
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
                <h4 className="text-xs font-semibold uppercase tracking-wider text-[#EAF3EF]">
                  Trazados y Ritmos Vinculados ({rhythmsForSource.length})
                </h4>
                <span className="text-[11px] font-mono-tabular text-[#8FA89F]">
                  Haz clic para abrir la ficha completa o simular
                </span>
              </div>

              <div className="divide-y divide-[#263B35] border border-[#263B35] max-h-[380px] overflow-y-auto bg-[#101A18]">
                {rhythmsForSource.map((r) => {
                  const cite = r.citations?.find((c) => c.sourceId === activeSource.id);
                  return (
                    <div
                      key={r.id}
                      className="p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="text-xs font-semibold text-[#EAF3EF]">{r.name}</div>
                        <div className="text-[11px] text-[#8FA89F]">
                          Capítulo: {cite?.chapter ?? 'Referencia general'}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => openRhythmInLibrary(r.id)}
                          className="px-2.5 py-1.5 bg-[#192824] border border-[#263B35] hover:border-[#B8F3D9] text-[11px] font-medium text-[#B8F3D9] inline-flex items-center gap-1 rounded-sm"
                        >
                          <BookOpen className="w-3 h-3" />
                          <span>Ficha</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => loadRhythmInSimulator(r.id, true)}
                          className="px-2.5 py-1.5 bg-[#20D69A]/12 border border-[#20D69A]/40 hover:border-[#20D69A] text-[11px] font-medium text-[#20D69A] inline-flex items-center gap-1 rounded-sm"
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
                className="border border-[#263B35] bg-[#192824] divide-y divide-[#263B35]"
              >
                <div className="p-4 sm:p-5 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono-tabular">
                    <span className="text-[#20D69A] uppercase tracking-wider">{rule.category}</span>
                    {src && (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedSourceId(src.id);
                          setActiveTab('fuentes');
                        }}
                        className="text-[#B8F3D9] hover:underline"
                      >
                        {src.author} · {src.title}
                      </button>
                    )}
                  </div>
                  <h3 className="text-base sm:text-lg font-bold text-[#EAF3EF]">{rule.title}</h3>
                  <div className="text-[11px] text-[#8FA89F]">Sección: {rule.chapterRef}</div>
                  <p className="text-xs text-[#CFE0D9] leading-relaxed pt-1">{rule.summary}</p>
                </div>

                <div className="p-4 sm:p-5 grid grid-cols-1 lg:grid-cols-12 gap-4 bg-[#13201D]">
                  <div className="lg:col-span-6 space-y-2">
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-[#EAF3EF]">
                      Procedimiento paso a paso
                    </h4>
                    <ul className="space-y-1.5 text-xs text-[#CFE0D9] leading-relaxed">
                      {rule.steps.map((step) => (
                        <li
                          key={step}
                          className="border border-[#263B35] bg-[#101A18] px-3 py-2"
                        >
                          {step}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="lg:col-span-6 space-y-2">
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-[#EAF3EF]">
                      Tabla de referencia rápida (25 mm/s)
                    </h4>
                    <div className="border border-[#263B35] bg-[#101A18] divide-y divide-[#263B35]">
                      {rule.table.map((row) => (
                        <div
                          key={row.marker}
                          className="px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs font-mono-tabular"
                        >
                          <span className="text-[#CFE0D9]">{row.marker}</span>
                          <div className="flex items-center gap-3">
                            {row.detail && (
                              <span className="text-[11px] text-[#8FA89F]">{row.detail}</span>
                            )}
                            <span className="text-[#20D69A] font-bold">{row.value}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="px-4 sm:px-5 py-3 bg-[#101A18] text-xs text-[#ECC778] leading-relaxed">
                  <strong>Nota clínica y calibración:</strong> {rule.clinicalCaveat}
                </div>
              </section>
            );
          })}
        </div>
      ) : (
        <div className="space-y-4">
          {/* Uploader & Metadata Console */}
          <section className="border border-[#263B35] bg-[#192824] p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-[#EAF3EF]">
                  Cargar Libros, Atlas o Guías Clínicas (PDF, TXT, MD, JSON)
                </h3>
                <p className="text-xs text-[#8FA89F] mt-0.5">
                  Extrae páginas, detecta capítulos automáticamente, clasifica temas electrocardiográficos e indexa texto completo para búsqueda instantánea.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              <label className="space-y-1 block">
                <span className="text-[#8FA89F]">Título del libro o guía (opcional)</span>
                <input
                  type="text"
                  value={metaTitle}
                  onChange={(e) => setMetaTitle(e.target.value)}
                  placeholder="Ej. Manual de Arritmias Urgentes"
                  className="w-full min-h-[38px] px-3 py-1.5 bg-[#101A18] border border-[#263B35] text-[#EAF3EF] focus:outline-none focus:border-[#B8F3D9] rounded-sm"
                />
              </label>
              <label className="space-y-1 block">
                <span className="text-[#8FA89F]">Autor / Institución</span>
                <input
                  type="text"
                  value={metaAuthor}
                  onChange={(e) => setMetaAuthor(e.target.value)}
                  placeholder="Ej. Bayes de Luna / AHA / ESC"
                  className="w-full min-h-[38px] px-3 py-1.5 bg-[#101A18] border border-[#263B35] text-[#EAF3EF] focus:outline-none focus:border-[#B8F3D9] rounded-sm"
                />
              </label>
              <label className="space-y-1 block">
                <span className="text-[#8FA89F]">Edición / Año</span>
                <input
                  type="text"
                  value={metaEdition}
                  onChange={(e) => setMetaEdition(e.target.value)}
                  placeholder="Ej. 5.ª Ed. 2024"
                  className="w-full min-h-[38px] px-3 py-1.5 bg-[#101A18] border border-[#263B35] text-[#EAF3EF] focus:outline-none focus:border-[#B8F3D9] rounded-sm"
                />
              </label>
              <label className="space-y-1 block">
                <span className="text-[#8FA89F]">Clasificación documental</span>
                <select
                  value={metaSourceType}
                  onChange={(e) => setMetaSourceType(e.target.value as BibliographySourceType)}
                  className="w-full min-h-[38px] px-2.5 py-1.5 bg-[#101A18] border border-[#263B35] text-[#EAF3EF] focus:outline-none focus:border-[#B8F3D9] rounded-sm"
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
                className="min-h-[40px] px-4 py-2 bg-[#20D69A] hover:bg-[#2CE2A6] disabled:opacity-50 text-[#071611] text-xs font-semibold inline-flex items-center gap-2 rounded-sm transition-colors"
              >
                <Upload className="w-4 h-4" aria-hidden="true" />
                <span>{isUploading ? 'Procesando documento...' : 'Seleccionar e indexar documento'}</span>
              </button>
              {uploadProgressText && (
                <span className="text-xs font-mono-tabular text-[#B8F3D9]">{uploadProgressText}</span>
              )}
            </div>

            {uploadError && (
              <div className="border border-[#E34F55]/50 bg-[#E34F55]/10 p-3 text-xs text-[#E34F55]">
                {uploadError}
              </div>
            )}
          </section>

          {/* Full-text Document Search Across Uploaded Books */}
          {uploadedDocs.length > 0 && (
            <section className="border border-[#263B35] bg-[#192824] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#EAF3EF]">
                  Búsqueda Semántica y por Términos en tus Documentos Cargados
                </h3>
                <span className="text-[11px] font-mono-tabular text-[#8FA89F]">
                  Cita exacta de libro, capítulo y número de página
                </span>
              </div>
              <div className="relative">
                <Search
                  className="w-4 h-4 text-[#8FA89F] absolute left-3 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={docSearchQuery}
                  onChange={(e) => setDocSearchQuery(e.target.value)}
                  placeholder="Buscar criterio o patología dentro de tus archivos (ej. Brugada, onda delta, Sgarbossa, QT largo)..."
                  className="w-full min-h-[40px] pl-9 pr-3 py-2 bg-[#101A18] border border-[#263B35] text-xs text-[#EAF3EF] focus:outline-none focus:border-[#B8F3D9] rounded-sm"
                />
              </div>

              {docSearchQuery.trim().length > 0 && (
                <div className="divide-y divide-[#263B35] border border-[#263B35] bg-[#101A18] max-h-[320px] overflow-y-auto">
                  {docSearchHits.length === 0 ? (
                    <div className="p-4 text-xs text-[#8FA89F]">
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
                        className="w-full text-left p-3 hover:bg-[#192824] space-y-1 transition-colors"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono-tabular">
                          <span className="text-[#20D69A] font-semibold">
                            {hit.title} · {hit.author} ({hit.edition})
                          </span>
                          <span className="text-[#B8F3D9]">
                            {hit.chapter} · Pág. {hit.pageNumber}
                          </span>
                        </div>
                        <p className="text-xs text-[#CFE0D9] leading-relaxed">{hit.snippet}</p>
                      </button>
                    ))
                  )}
                </div>
              )}
            </section>
          )}

          {/* Uploaded Document List + Page Reader */}
          {uploadedDocs.length === 0 ? (
            <div className="border border-[#263B35] bg-[#13201D] p-6 text-center space-y-1.5">
              <FileText className="w-6 h-6 text-[#8FA89F] mx-auto" aria-hidden="true" />
              <div className="text-xs font-semibold text-[#EAF3EF]">
                Aún no has cargado documentos personales
              </div>
              <p className="text-xs text-[#8FA89F] max-w-xl mx-auto">
                Sube libros de electrocardiografía, manuales o guías en formato PDF, TXT, Markdown o JSON para indexarlos por páginas, detectar temas y consultar citas exactas sin conexión.
              </p>
            </div>
          ) : (
            <div className="border border-[#263B35] bg-[#192824] grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#263B35]">
              <div className="lg:col-span-4 bg-[#13201D] divide-y divide-[#263B35]">
                {uploadedDocs.map((doc) => {
                  const active = selectedDoc?.id === doc.id;
                  return (
                    <div
                      key={doc.id}
                      className={`p-3.5 space-y-2 ${
                        active ? 'bg-[#1F322D] border-l-2 border-l-[#20D69A]' : ''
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
                          <div className="text-xs font-semibold text-[#EAF3EF] break-words">
                            {doc.title}
                          </div>
                          <div className="text-[11px] text-[#8FA89F]">
                            {doc.author} · {doc.edition}
                          </div>
                          <div className="text-[11px] font-mono-tabular text-[#B8F3D9]">
                            {doc.fileFormat.toUpperCase()} · {doc.totalPages} págs.
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteDoc(doc.id)}
                          aria-label={`Eliminar ${doc.title}`}
                          className="p-1.5 text-[#8FA89F] hover:text-[#E34F55]"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {doc.detectedTopics.map((topic) => (
                          <span
                            key={topic}
                            className="px-1.5 py-0.5 bg-[#101A18] border border-[#263B35] text-[10px] text-[#8FA89F]"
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
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#263B35] pb-3">
                    <div>
                      <div className="text-xs font-mono-tabular text-[#B8F3D9]">
                        {selectedDoc.sourceType} · {selectedDoc.detectedChapters.length} secciones detectadas
                      </div>
                      <h4 className="text-base font-bold text-[#EAF3EF]">{selectedDoc.title}</h4>
                    </div>
                    <div className="flex items-center gap-2 text-xs font-mono-tabular">
                      <button
                        type="button"
                        disabled={activePageIndex <= 0}
                        onClick={() => setActivePageIndex((i) => Math.max(0, i - 1))}
                        className="px-2.5 py-1.5 bg-[#101A18] border border-[#263B35] disabled:opacity-40 text-[#EAF3EF] rounded-sm"
                      >
                        Anterior
                      </button>
                      <span className="text-[#8FA89F]">
                        Pág. {selectedDoc.pages[activePageIndex]?.pageNumber ?? 1} / {selectedDoc.totalPages}
                      </span>
                      <button
                        type="button"
                        disabled={activePageIndex >= selectedDoc.pages.length - 1}
                        onClick={() =>
                          setActivePageIndex((i) => Math.min(selectedDoc.pages.length - 1, i + 1))
                        }
                        className="px-2.5 py-1.5 bg-[#101A18] border border-[#263B35] disabled:opacity-40 text-[#EAF3EF] rounded-sm"
                      >
                        Siguiente
                      </button>
                    </div>
                  </div>

                  {selectedDoc.pages[activePageIndex] && (
                    <div className="space-y-2">
                      <div className="text-xs font-semibold text-[#20D69A]">
                        {selectedDoc.pages[activePageIndex].chapter}
                      </div>
                      <div className="border border-[#263B35] bg-[#101A18] p-3.5 text-xs text-[#CFE0D9] leading-relaxed whitespace-pre-wrap max-h-[420px] overflow-y-auto">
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
