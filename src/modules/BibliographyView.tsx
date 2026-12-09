import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  BookMarked,
  BookOpen,
  Calculator,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FileText,
  FolderOpen,
  Images,
  Layers,
  Pin,
  Search,
  Sparkles,
  Tag,
  Trash2,
  Upload,
} from 'lucide-react';
import { ClinicalSelect } from '../components/ui/ClinicalSelect';
import {
  MasterclassViewer,
  MedicalPlateVisual,
  getPlateImageSrc,
} from '../components/ui/MedicalPlateVisual';
import { getPlateMasterclass } from '../data/plateTeachingGuides';
import {
  BIBLIOGRAPHY_ATLAS_PLATES,
  BIBLIOGRAPHY_CLINICAL_RULES,
  BIBLIOGRAPHY_SOURCES,
  getBibliographySourceById,
} from '../data/bibliography';
import { RHYTHM_CATALOG, getRhythmById } from '../data/rhythms';
import {
  deleteUploadedBibDoc,
  loadUploadedBibDocs,
  saveUploadedBibDoc,
} from '../persistence/bibliographyDb';
import { useAppStore } from '../store/useAppStore';
import {
  BibliographyAtlasPlate,
  BibliographySourceType,
  UploadedBibliographyDoc,
} from '../types/ecg';
import {
  DocSearchHit,
  ingestBibliographyFile,
  searchBibliographyDocuments,
} from '../utils/docExtractor';
import { resetScrollToTop } from '../utils/scrollUtils';
import { notifySubViewPushed, useBackInterceptor } from '../utils/backNavigation';

type BibTab = 'fuentes' | 'atlas' | 'reglas' | 'documentos';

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

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

export const BibliographyView: React.FC = () => {
  const viewMemory = useAppStore((s) => s.viewMemory);
  const updateViewMemory = useAppStore((s) => s.updateViewMemory);
  const setActiveModule = useAppStore((s) => s.setActiveModule);
  const openRhythmInLibrary = useAppStore((s) => s.openRhythmInLibrary);
  const loadRhythmInSimulator = useAppStore((s) => s.loadRhythmInSimulator);
  const openPlateInWhiteboard = useAppStore((s) => s.openPlateInWhiteboard);

  const [activeTab, setActiveTab] = useState<BibTab>(() => viewMemory.bibTab ?? 'fuentes');
  const [tabHistory, setTabHistory] = useState<BibTab[]>([]);
  const [selectedSourceId, setSelectedSourceId] = useState<string>(
    () => viewMemory.bibSourceId ?? BIBLIOGRAPHY_SOURCES[0].id
  );
  const [mobileShowSource, setMobileShowSource] = useState<boolean>(() =>
    Boolean(viewMemory.bibMobileShowSource)
  );
  const [sourceQuery, setSourceQuery] = useState('');
  const [selectedChapterFilter, setSelectedChapterFilter] = useState<string | null>(null);
  const [selectedSourcePlateKey, setSelectedSourcePlateKey] = useState<string | null>(null);
  const [atlasFilter, setAtlasFilter] = useState<'all' | 'pathology'>('all');
  const [lightboxPlate, setLightboxPlate] = useState<BibliographyAtlasPlate | null>(null);

  const prevTabRef = useRef<BibTab>(activeTab);
  const isPoppingTabRef = useRef(false);

  // Sync external deep links from openBibliographySource(...)
  useEffect(() => {
    if (viewMemory.bibSourceId && viewMemory.bibSourceId !== selectedSourceId) {
      setSelectedSourceId(viewMemory.bibSourceId);
      setSelectedChapterFilter(null);
    }
    if (viewMemory.bibTab && viewMemory.bibTab !== activeTab) {
      setActiveTab(viewMemory.bibTab);
    }
    if (viewMemory.bibMobileShowSource && !mobileShowSource) {
      setMobileShowSource(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewMemory.bibSourceId, viewMemory.bibTab, viewMemory.bibMobileShowSource]);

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

  useEffect(() => {
    if (!lightboxPlate) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLightboxPlate(null);
      } else if (e.key === 'ArrowRight') {
        const idx = BIBLIOGRAPHY_ATLAS_PLATES.findIndex((p) => p.key === lightboxPlate.key);
        const next = BIBLIOGRAPHY_ATLAS_PLATES[(idx + 1) % BIBLIOGRAPHY_ATLAS_PLATES.length];
        setLightboxPlate(next);
      } else if (e.key === 'ArrowLeft') {
        const idx = BIBLIOGRAPHY_ATLAS_PLATES.findIndex((p) => p.key === lightboxPlate.key);
        const prev =
          BIBLIOGRAPHY_ATLAS_PLATES[
            (idx - 1 + BIBLIOGRAPHY_ATLAS_PLATES.length) % BIBLIOGRAPHY_ATLAS_PLATES.length
          ];
        setLightboxPlate(prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxPlate]);

  useBackInterceptor(() => {
    if (lightboxPlate) {
      setLightboxPlate(null);
      return true;
    }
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
  }, [activeTab, selectedSourceId, mobileShowSource, selectedDocId, activePageIndex, lightboxPlate?.key]);

  const filteredSources = useMemo(() => {
    const q = normalizeText(sourceQuery.trim());
    if (!q) return BIBLIOGRAPHY_SOURCES;
    return BIBLIOGRAPHY_SOURCES.filter(
      (s) =>
        normalizeText(s.title).includes(q) ||
        normalizeText(s.author).includes(q) ||
        normalizeText(s.type).includes(q) ||
        s.topics.some((t) => normalizeText(t).includes(q)) ||
        s.chapters.some((c) => normalizeText(c).includes(q)) ||
        normalizeText(s.notes).includes(q)
    );
  }, [sourceQuery]);

  const activeSource = useMemo(
    () => BIBLIOGRAPHY_SOURCES.find((s) => s.id === selectedSourceId) ?? BIBLIOGRAPHY_SOURCES[0],
    [selectedSourceId]
  );

  // Merge cited rhythms + curated featuredRhythmIds so every one of the 20 sources has rich linked ECGs
  const rhythmsForSource = useMemo(() => {
    const seen = new Set<string>();
    const cited = RHYTHM_CATALOG.filter((r) => {
      const hit = r.citations?.some((cite) => cite.sourceId === activeSource.id);
      if (hit) seen.add(r.id);
      return hit;
    });
    const featured = (activeSource.featuredRhythmIds ?? [])
      .filter((id) => !seen.has(id))
      .map((id) => getRhythmById(id));
    return [...cited, ...featured];
  }, [activeSource.id, activeSource.featuredRhythmIds]);

  const displayedRhythmsForSource = useMemo(() => {
    if (!selectedChapterFilter) return rhythmsForSource;
    const tokens = normalizeText(selectedChapterFilter)
      .split(/[^a-z0-9]+/)
      .filter((w) => w.length >= 4 && !['para', 'sobre', 'entre', 'tipos', 'otras', 'guia', 'bases'].includes(w));
    if (tokens.length === 0) return rhythmsForSource;
    const matched = rhythmsForSource.filter((r) => {
      const citeChapter = r.citations?.find((c) => c.sourceId === activeSource.id)?.chapter ?? '';
      const haystack = normalizeText(
        `${r.name} ${r.category} ${r.subcategory ?? ''} ${r.clinicalRelevance} ${citeChapter}`
      );
      return tokens.some((tok) => haystack.includes(tok));
    });
    return matched.length > 0 ? matched : rhythmsForSource;
  }, [rhythmsForSource, selectedChapterFilter, activeSource.id]);

  const rulesForSource = useMemo(
    () => BIBLIOGRAPHY_CLINICAL_RULES.filter((rule) => rule.sourceId === activeSource.id),
    [activeSource.id]
  );

  const displayedAtlasPlates = useMemo(() => {
    if (atlasFilter === 'pathology') {
      return BIBLIOGRAPHY_ATLAS_PLATES.filter((p) => p.isPathology);
    }
    return BIBLIOGRAPHY_ATLAS_PLATES;
  }, [atlasFilter]);

  const platesForSource = useMemo(() => {
    const list: BibliographyAtlasPlate[] = [];
    const seen = new Set<string>();
    const add = (p: BibliographyAtlasPlate | undefined) => {
      if (!p || seen.has(p.key)) return;
      seen.add(p.key);
      list.push(p);
    };
    // Primary source plate first
    if (activeSource.plateKey) {
      add(BIBLIOGRAPHY_ATLAS_PLATES.find((p) => p.key === activeSource.plateKey));
    }
    // Any pathology / clinical plate explicitly citing this source
    for (const p of BIBLIOGRAPHY_ATLAS_PLATES) {
      if (p.sourceId === activeSource.id) {
        add(p);
      }
    }
    return list;
  }, [activeSource.id, activeSource.plateKey]);

  const activeSourcePlate = useMemo(() => {
    if (selectedSourcePlateKey) {
      const found = platesForSource.find((p) => p.key === selectedSourcePlateKey);
      if (found) return found;
    }
    return platesForSource[0] ?? null;
  }, [platesForSource, selectedSourcePlateKey]);

  useEffect(() => {
    setSelectedSourcePlateKey(null);
  }, [activeSource.id]);

  const selectedDoc = useMemo(
    () => uploadedDocs.find((d) => d.id === selectedDocId) ?? uploadedDocs[0] ?? null,
    [uploadedDocs, selectedDocId]
  );

  const docSearchHits: DocSearchHit[] = useMemo(
    () => searchBibliographyDocuments(uploadedDocs, docSearchQuery, 30),
    [uploadedDocs, docSearchQuery]
  );

  const openSourcePlateInLightbox = () => {
    if (!activeSourcePlate) return;
    const isPrimary = activeSourcePlate.key === activeSource.plateKey;
    setLightboxPlate({
      ...activeSourcePlate,
      title: isPrimary ? (activeSource.plateTitle ?? activeSourcePlate.title) : activeSourcePlate.title,
      caption: isPrimary
        ? (activeSource.plateCaption ?? activeSourcePlate.caption)
        : activeSourcePlate.caption,
      sourceId: activeSource.id,
      rhythmIds:
        activeSourcePlate.rhythmIds.length > 0
          ? activeSourcePlate.rhythmIds
          : (activeSource.featuredRhythmIds?.slice(0, 4) ?? []),
    });
  };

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



  if (lightboxPlate) {
    const currentIndex = BIBLIOGRAPHY_ATLAS_PLATES.findIndex((p) => p.key === lightboxPlate.key);
    const totalPlates = BIBLIOGRAPHY_ATLAS_PLATES.length;
    const goPrev = () => {
      const prev = BIBLIOGRAPHY_ATLAS_PLATES[(currentIndex - 1 + totalPlates) % totalPlates];
      setLightboxPlate(prev);
    };
    const goNext = () => {
      const next = BIBLIOGRAPHY_ATLAS_PLATES[(currentIndex + 1) % totalPlates];
      setLightboxPlate(next);
    };

    return (
      <div className="bg-[#0D1614] border border-[#263B35] min-h-[75vh]">
        {/* Top Classroom Bar */}
        <div className="px-4 sm:px-8 py-3.5 bg-[#13201D] border-b border-[#263B35] flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setLightboxPlate(null)}
              className="px-3.5 py-2 bg-[#192824] border border-[#263B35] hover:border-[#20D69A] text-xs font-semibold text-[#EAF3EF] hover:text-[#20D69A] inline-flex items-center gap-1.5 rounded-sm transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Volver a {activeTab === 'fuentes' ? 'Fuentes' : 'Atlas Visual'}</span>
            </button>
            <div className="min-w-0">
              <div className="text-[11px] font-mono-tabular uppercase tracking-wider text-[#20D69A]">
                Clase Magistral · Lámina {currentIndex + 1} de {totalPlates} · {lightboxPlate.category}
              </div>
              <h2 className="text-sm sm:text-base font-bold text-[#EAF3EF] truncate">
                {lightboxPlate.title}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={goPrev}
              aria-label="Lámina anterior"
              className="px-3 py-1.5 bg-[#192824] border border-[#263B35] hover:border-[#20D69A] text-xs font-medium text-[#EAF3EF] inline-flex items-center gap-1 rounded-sm cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              <span className="hidden sm:inline">Anterior</span>
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label="Siguiente lámina"
              className="px-3 py-1.5 bg-[#192824] border border-[#263B35] hover:border-[#20D69A] text-xs font-medium text-[#EAF3EF] inline-flex items-center gap-1 rounded-sm cursor-pointer"
            >
              <span className="hidden sm:inline">Siguiente</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <MasterclassViewer
          plateKey={lightboxPlate.key}
          titleOverride={lightboxPlate.title}
          captionOverride={lightboxPlate.caption}
          subtitleOverride={lightboxPlate.subtitle}
          categoryOverride={lightboxPlate.category}
          ecgHallmarksOverride={lightboxPlate.ecgHallmarks}
          onOpenWhiteboardWidget={() => {
            const key = lightboxPlate.key;
            setLightboxPlate(null);
            openPlateInWhiteboard(key, 'widget');
          }}
          onOpenWhiteboardBg={() => {
            const key = lightboxPlate.key;
            setLightboxPlate(null);
            openPlateInWhiteboard(key, 'background');
          }}
          practiceSlot={
            <div className="space-y-4 pt-4">
              {lightboxPlate.rhythmIds.length > 0 && (
                <div className="space-y-2.5">
                  <div className="text-xs font-mono-tabular uppercase tracking-wider text-[#20D69A]">
                    Practicar trazados relacionados en el Simulador
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {lightboxPlate.rhythmIds.map((rid) => {
                      const r = getRhythmById(rid);
                      return (
                        <button
                          key={rid}
                          type="button"
                          onClick={() => {
                            setLightboxPlate(null);
                            loadRhythmInSimulator(rid, true);
                          }}
                          className="px-3.5 py-2.5 bg-[#13201D] border border-[#263B35] hover:border-[#20D69A] text-xs sm:text-[13px] font-medium text-[#EAF3EF] hover:text-[#20D69A] inline-flex items-center justify-between gap-2 rounded-sm cursor-pointer text-left"
                        >
                          <span className="truncate">{r.name}</span>
                          <Activity className="w-4 h-4 text-[#20D69A] shrink-0" />
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {getBibliographySourceById(lightboxPlate.sourceId) && (
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedSourceId(lightboxPlate.sourceId);
                      setSelectedChapterFilter(null);
                      setMobileShowSource(true);
                      setActiveTab('fuentes');
                      setLightboxPlate(null);
                    }}
                    className="px-4 py-2.5 border border-[#263B35] hover:border-[#B8F3D9] text-xs sm:text-[13px] font-medium text-[#B8F3D9] inline-flex items-center gap-2 rounded-sm cursor-pointer"
                  >
                    <BookMarked className="w-4 h-4" />
                    <span>
                      Consultar fuente bibliográfica: {getBibliographySourceById(lightboxPlate.sourceId)?.title}
                    </span>
                  </button>
                </div>
              )}
            </div>
          }
        />
      </div>
    );
  }

  return (
    <div className="space-y-3 sm:space-y-4">
      {/* Header & Mode Switch */}
      <section className="border border-[#263B35] bg-[#192824] divide-y divide-[#263B35]">
        <div className="p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm sm:text-base font-semibold text-[#EAF3EF]">
              Biblioteca Bibliográfica, Atlas Visual y Gestor Documental ECG
            </h2>
            <p className="text-xs text-[#8FA89F] leading-relaxed">
              {BIBLIOGRAPHY_SOURCES.length} tratados y guías internacionales + {BIBLIOGRAPHY_ATLAS_PLATES.length} láminas médicas en alta resolución vinculadas a los {RHYTHM_CATALOG.length} patrones del catálogo.
            </p>
          </div>
          <div className="flex flex-wrap items-center border border-[#263B35] bg-[#101A18] divide-x divide-[#263B35]">
            <button
              type="button"
              onClick={() => setActiveTab('fuentes')}
              className={`px-3 py-2 text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                activeTab === 'fuentes'
                  ? 'bg-[#1F322D] text-[#20D69A]'
                  : 'text-[#8FA89F] hover:text-[#EAF3EF]'
              }`}
            >
              <BookMarked className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Fuentes ({BIBLIOGRAPHY_SOURCES.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('atlas')}
              className={`px-3 py-2 text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                activeTab === 'atlas'
                  ? 'bg-[#1F322D] text-[#20D69A]'
                  : 'text-[#8FA89F] hover:text-[#EAF3EF]'
              }`}
            >
              <Images className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Atlas Visual ({BIBLIOGRAPHY_ATLAS_PLATES.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('reglas')}
              className={`px-3 py-2 text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                activeTab === 'reglas'
                  ? 'bg-[#1F322D] text-[#20D69A]'
                  : 'text-[#8FA89F] hover:text-[#EAF3EF]'
              }`}
            >
              <Calculator className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Reglas ECG ({BIBLIOGRAPHY_CLINICAL_RULES.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('documentos')}
              className={`px-3 py-2 text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                activeTab === 'documentos'
                  ? 'bg-[#1F322D] text-[#20D69A]'
                  : 'text-[#8FA89F] hover:text-[#EAF3EF]'
              }`}
            >
              <FolderOpen className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Documentos ({uploadedDocs.length})</span>
            </button>
          </div>
        </div>

        <div className="px-3.5 sm:px-4 py-2 bg-[#13201D] text-[11px] text-[#8FA89F] leading-relaxed">
          Rigor científico y derechos de autor: todas las referencias están vinculadas a trazados interactivos y láminas anatómico-electrofisiológicas sin inventar páginas no consultadas. Tus archivos PDF/TXT/MD/JSON se procesan localmente en tu dispositivo (IndexedDB).
        </div>
      </section>

      {activeTab === 'fuentes' ? (
        <div className="border border-[#263B35] bg-[#192824] grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#263B35]">
          {/* Source List with HD Thumbnails */}
          <div className={`lg:col-span-5 bg-[#13201D] divide-y divide-[#263B35] ${mobileShowSource ? 'hidden lg:block' : 'block'}`}>
            <div className="p-3 space-y-2">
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
              {sourceQuery.trim() && (
                <div className="flex items-center justify-between text-[11px] text-[#8FA89F]">
                  <span>{filteredSources.length} fuentes coinciden con &ldquo;{sourceQuery}&rdquo;</span>
                  <button
                    type="button"
                    onClick={() => setSourceQuery('')}
                    className="text-[#20D69A] hover:underline cursor-pointer"
                  >
                    Limpiar filtro
                  </button>
                </div>
              )}
            </div>

            <div className="divide-y divide-[#263B35] lg:max-h-[820px] lg:overflow-y-auto">
              {filteredSources.map((src) => {
                const isSelected = src.id === activeSource.id;
                const citedIds = new Set(
                  RHYTHM_CATALOG.filter((r) =>
                    r.citations?.some((c) => c.sourceId === src.id)
                  ).map((r) => r.id)
                );
                for (const fid of src.featuredRhythmIds ?? []) {
                  citedIds.add(fid);
                }
                const linkedCount = citedIds.size;
                const thumb = src.plateKey ? getPlateImageSrc(src.plateKey) : null;

                return (
                  <button
                    key={src.id}
                    type="button"
                    onClick={() => {
                      setSelectedSourceId(src.id);
                      setSelectedChapterFilter(null);
                      setMobileShowSource(true);
                    }}
                    className={`w-full text-left p-3 transition-colors flex items-center gap-3 cursor-pointer ${
                      isSelected
                        ? 'bg-[#1F322D] lg:border-l-2 lg:border-l-[#20D69A]'
                        : 'hover:bg-[#192824]'
                    }`}
                  >
                    {thumb && (
                      <div className="w-16 h-11 shrink-0 border border-[#263B35] bg-[#0D1614] overflow-hidden rounded-sm">
                        <img
                          src={thumb}
                          alt={src.plateTitle ?? src.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </div>
                    )}
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex items-center justify-between gap-2 text-[10px] font-mono-tabular">
                        <span className="text-[#B8F3D9] truncate">{src.type}</span>
                        <span className="text-[#20D69A] shrink-0">{linkedCount} ritmos</span>
                      </div>
                      <div
                        className={`text-xs sm:text-sm font-semibold leading-snug line-clamp-2 ${
                          isSelected ? 'text-[#20D69A]' : 'text-[#EAF3EF]'
                        }`}
                      >
                        {src.title}
                      </div>
                      <div className="text-[11px] text-[#8FA89F] truncate">
                        {src.author} · {src.year}
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-[#8FA89F] shrink-0 lg:hidden" aria-hidden="true" />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Source Detail + High-Res Hero Plate + Linked Rhythms */}
          <div className={`lg:col-span-7 divide-y divide-[#263B35] ${mobileShowSource ? 'block' : 'hidden lg:block'}`}>
            <div className="lg:hidden px-3 py-2.5 bg-[#13201D] flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setMobileShowSource(false)}
                className="min-h-[36px] px-2.5 py-1 bg-[#1F322D] border border-[#263B35] text-xs font-medium text-[#EAF3EF] inline-flex items-center gap-1.5 rounded-sm cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5 text-[#B8F3D9]" />
                <span>Fuentes ({filteredSources.length})</span>
              </button>
              <span className="text-[11px] font-mono-tabular text-[#8FA89F]">{activeSource.type}</span>
            </div>

            <div className="p-5 sm:p-7 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono-tabular">
                <span className="text-[#B8F3D9]">
                  {activeSource.type} · {activeSource.year}
                </span>
                {activeSource.isbnOrRef && (
                  <span className="text-[11px] text-[#8FA89F]">{activeSource.isbnOrRef}</span>
                )}
              </div>
              <h3 className="text-lg sm:text-xl font-bold text-[#EAF3EF] leading-snug">
                {activeSource.title}
              </h3>
              <div className="text-xs sm:text-sm text-[#CFE0D9]">
                <strong>Autoría:</strong> {activeSource.author} · <strong>Edición:</strong>{' '}
                {activeSource.edition}
              </div>
              <p className="text-xs sm:text-sm text-[#9FB8AF] leading-relaxed pt-1">
                {activeSource.notes}
              </p>

              {/* Clickable topic tags to filter bibliography */}
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                <Tag className="w-3 h-3 text-[#8FA89F]" aria-hidden="true" />
                {activeSource.topics.map((topic) => (
                  <button
                    key={topic}
                    type="button"
                    onClick={() => {
                      setSourceQuery(sourceQuery === topic ? '' : topic);
                      setMobileShowSource(false);
                    }}
                    className={`px-2 py-0.5 text-[10px] font-mono-tabular border rounded-sm transition-colors cursor-pointer ${
                      sourceQuery === topic
                        ? 'bg-[#20D69A]/15 border-[#20D69A] text-[#20D69A]'
                        : 'bg-[#13201D] border-[#263B35] text-[#8FA89F] hover:border-[#B8F3D9] hover:text-[#EAF3EF]'
                    }`}
                  >
                    #{topic}
                  </button>
                ))}
              </div>
            </div>

            {/* Spacious full-width Plate & unboxed multi-paragraph preview */}
            {activeSourcePlate && (() => {
              const plateTitle =
                activeSourcePlate.key === activeSource.plateKey
                  ? (activeSource.plateTitle ?? activeSourcePlate.title)
                  : activeSourcePlate.title;
              const lecture = getPlateMasterclass(activeSourcePlate.key);
              const introList = lecture?.introParagraphs ?? [
                activeSourcePlate.key === activeSource.plateKey
                  ? (activeSource.plateCaption ?? activeSourcePlate.caption)
                  : activeSourcePlate.caption,
              ];
              return (
                <div className="p-5 sm:p-7 bg-[#13201D] space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs font-mono-tabular uppercase tracking-wider text-[#20D69A]">
                      Lámina y clase clínica asociada
                      {platesForSource.length > 1
                        ? ` (${platesForSource.length} láminas)`
                        : ''}
                    </div>
                    {platesForSource.length > 1 && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        {platesForSource.map((pl, idx) => {
                          const isCurr = pl.key === activeSourcePlate.key;
                          return (
                            <button
                              key={pl.key}
                              type="button"
                              onClick={() => setSelectedSourcePlateKey(pl.key)}
                              className={`px-2.5 py-1 text-[11px] font-medium border rounded-sm transition-colors cursor-pointer ${
                                isCurr
                                  ? 'bg-[#20D69A]/15 border-[#20D69A] text-[#20D69A]'
                                  : 'bg-[#101A18] border-[#263B35] text-[#8FA89F] hover:text-[#EAF3EF]'
                              }`}
                            >
                              {idx + 1}. {pl.title.split(':')[0].split('(')[0].trim().slice(0, 24)}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* 100% pure unobstructed image */}
                  <button
                    type="button"
                    onClick={openSourcePlateInLightbox}
                    aria-label={`Abrir clase magistral completa: ${plateTitle}`}
                    className="block w-full aspect-video bg-[#070E0C] overflow-hidden cursor-pointer rounded-sm focus:outline-none"
                  >
                    <MedicalPlateVisual
                      plateKey={activeSourcePlate.key}
                      alt={plateTitle}
                      className="w-full h-full object-contain bg-[#070E0C]"
                    />
                  </button>

                  {/* Open, unboxed editorial prose */}
                  <div className="space-y-4 text-left">
                    <h4 className="text-base sm:text-lg font-bold text-[#EAF3EF] leading-snug">
                      {plateTitle}
                    </h4>

                    {activeSourcePlate.ecgHallmarks && (
                      <div className="border-l-2 border-[#20D69A] pl-3.5 py-0.5 text-xs sm:text-[13px] font-mono-tabular text-[#B8F3D9] leading-relaxed">
                        <span className="text-[#20D69A] font-bold">ECG clave: </span>
                        {activeSourcePlate.ecgHallmarks}
                      </div>
                    )}

                    <div className="space-y-3 text-sm text-[#D4E3DD] leading-[1.75]">
                      {introList.map((para, idx) => (
                        <p key={`src_intro_${idx}`}>{para}</p>
                      ))}
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5 pt-2">
                      <button
                        type="button"
                        onClick={openSourcePlateInLightbox}
                        className="px-4 py-2.5 bg-[#20D69A] hover:bg-[#19BD87] text-[#08110F] text-xs font-semibold inline-flex items-center gap-1.5 rounded-sm transition-colors cursor-pointer"
                      >
                        <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Abrir clase magistral completa</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => openPlateInWhiteboard(activeSourcePlate.key, 'widget')}
                        className="px-3.5 py-2.5 border border-[#263B35] hover:border-[#20D69A] text-xs font-medium text-[#EAF3EF] hover:text-[#20D69A] inline-flex items-center gap-1.5 rounded-sm transition-colors cursor-pointer"
                      >
                        <Pin className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Pizarra / Live</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => openPlateInWhiteboard(activeSourcePlate.key, 'background')}
                        className="px-3.5 py-2.5 border border-[#263B35] hover:border-[#20D69A] text-xs font-medium text-[#B8F3D9] hover:text-[#20D69A] inline-flex items-center gap-1.5 rounded-sm transition-colors cursor-pointer"
                      >
                        <Layers className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Fondo</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* Key Takeaways */}
            {activeSource.keyTakeaways && activeSource.keyTakeaways.length > 0 && (
              <div className="p-4 sm:p-5 bg-[#13201D] space-y-2">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-[#20D69A] inline-flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Perlas y Aportes Clínicos Clave</span>
                </h4>
                <ul className="space-y-1.5">
                  {activeSource.keyTakeaways.map((point) => (
                    <li
                      key={point}
                      className="text-xs text-[#CFE0D9] leading-relaxed flex items-start gap-2"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#20D69A] shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Interactive Chapters (click to filter linked rhythms below) */}
            <div className="p-4 sm:p-5 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-[#EAF3EF]">
                  Capítulos / Secciones Indexadas
                </h4>
                {selectedChapterFilter ? (
                  <button
                    type="button"
                    onClick={() => setSelectedChapterFilter(null)}
                    className="text-[11px] text-[#20D69A] hover:underline cursor-pointer"
                  >
                    Mostrar todos los ritmos ({rhythmsForSource.length})
                  </button>
                ) : (
                  <span className="text-[10px] font-mono-tabular text-[#8FA89F]">
                    Toca un capítulo para filtrar trazados
                  </span>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs">
                {activeSource.chapters.map((ch) => {
                  const active = selectedChapterFilter === ch;
                  return (
                    <button
                      key={ch}
                      type="button"
                      onClick={() => setSelectedChapterFilter(active ? null : ch)}
                      className={`text-left border px-2.5 py-2 transition-colors flex items-center justify-between gap-2 cursor-pointer rounded-sm ${
                        active
                          ? 'border-[#20D69A] bg-[#20D69A]/12 text-[#EAF3EF]'
                          : 'border-[#263B35] bg-[#13201D] text-[#CFE0D9] hover:border-[#B8F3D9]'
                      }`}
                    >
                      <span className="leading-snug">{ch}</span>
                      <ChevronRight
                        className={`w-3.5 h-3.5 shrink-0 ${
                          active ? 'text-[#20D69A]' : 'text-[#8FA89F]'
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                  );
                })}
              </div>
              {rulesForSource.length > 0 && (
                <div className="pt-2 flex flex-wrap items-center gap-2">
                  {rulesForSource.map((rule) => (
                    <button
                      key={rule.id}
                      type="button"
                      onClick={() => setActiveTab('reglas')}
                      className="px-3 py-1.5 bg-[#13201D] border border-[#263B35] hover:border-[#20D69A] text-[11px] font-medium text-[#20D69A] inline-flex items-center gap-1.5 rounded-sm transition-colors cursor-pointer"
                    >
                      <Calculator className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Ver regla documentada: {rule.title}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Linked Rhythms */}
            <div className="p-4 sm:p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-[#EAF3EF]">
                  Trazados y Ritmos Vinculados ({displayedRhythmsForSource.length}
                  {selectedChapterFilter ? ` de ${rhythmsForSource.length}` : ''})
                </h4>
                <button
                  type="button"
                  onClick={() => setActiveTab('atlas')}
                  className="text-[11px] font-mono-tabular text-[#B8F3D9] hover:text-[#20D69A] hover:underline cursor-pointer"
                >
                  Explorar Atlas Visual →
                </button>
              </div>

              <div className="divide-y divide-[#263B35] border border-[#263B35] max-h-[380px] overflow-y-auto bg-[#101A18]">
                {displayedRhythmsForSource.map((r) => {
                  const cite = r.citations?.find((c) => c.sourceId === activeSource.id);
                  return (
                    <div
                      key={r.id}
                      className="p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 hover:bg-[#13201D] transition-colors"
                    >
                      <button
                        type="button"
                        onClick={() => openRhythmInLibrary(r.id)}
                        className="min-w-0 text-left space-y-0.5 cursor-pointer group"
                      >
                        <div className="text-xs font-semibold text-[#EAF3EF] group-hover:text-[#20D69A] transition-colors">
                          {r.name}
                        </div>
                        <div className="text-[11px] text-[#8FA89F]">
                          {cite?.chapter
                            ? `Capítulo: ${cite.chapter}`
                            : `Patrón destacado · ${r.category}`}
                        </div>
                      </button>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => openRhythmInLibrary(r.id)}
                          className="px-2.5 py-1.5 bg-[#192824] border border-[#263B35] hover:border-[#B8F3D9] text-[11px] font-medium text-[#B8F3D9] inline-flex items-center gap-1 rounded-sm cursor-pointer"
                        >
                          <BookOpen className="w-3 h-3" />
                          <span>Ficha</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => loadRhythmInSimulator(r.id, true)}
                          className="px-2.5 py-1.5 bg-[#20D69A]/12 border border-[#20D69A]/40 hover:border-[#20D69A] text-[11px] font-medium text-[#20D69A] inline-flex items-center gap-1 rounded-sm cursor-pointer"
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
      ) : activeTab === 'atlas' ? (
        <div className="space-y-3">
          <div className="border border-[#263B35] bg-[#192824] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-[#EAF3EF]">
                Atlas Científico y Láminas Electrocardiográficas HD
              </h3>
              <p className="text-xs text-[#8FA89F]">
                Toca cualquier lámina para abrir el visor de alta resolución con acceso directo a la fuente bibliográfica y al simulador.
              </p>
            </div>
            <div className="flex flex-wrap items-center border border-[#263B35] bg-[#101A18] divide-x divide-[#263B35] text-xs">
              <button
                type="button"
                onClick={() => setAtlasFilter('all')}
                className={`px-3 py-1.5 font-medium transition-colors cursor-pointer ${
                  atlasFilter === 'all'
                    ? 'bg-[#1F322D] text-[#20D69A]'
                    : 'text-[#8FA89F] hover:text-[#EAF3EF]'
                }`}
              >
                Todas ({BIBLIOGRAPHY_ATLAS_PLATES.length})
              </button>
              <button
                type="button"
                onClick={() => setAtlasFilter('pathology')}
                className={`px-3 py-1.5 font-medium transition-colors cursor-pointer ${
                  atlasFilter === 'pathology'
                    ? 'bg-[#1F322D] text-[#20D69A]'
                    : 'text-[#8FA89F] hover:text-[#EAF3EF]'
                }`}
              >
                Patologías ({BIBLIOGRAPHY_ATLAS_PLATES.filter((p) => p.isPathology).length})
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {displayedAtlasPlates.map((plate) => {
              const lecture = getPlateMasterclass(plate.key);
              return (
                <article
                  key={plate.key}
                  className="border border-[#263B35] bg-[#192824] flex flex-col overflow-hidden hover:border-[#20D69A]/70 transition-colors"
                >
                  {/* 100% pure unobstructed image — zero badges, buttons, or gradients on top */}
                  <button
                    type="button"
                    onClick={() => setLightboxPlate(plate)}
                    className="group block aspect-video w-full bg-[#070E0C] overflow-hidden cursor-pointer border-b border-[#263B35] focus:outline-none"
                    aria-label={`Abrir clase magistral: ${plate.title}`}
                  >
                    <MedicalPlateVisual
                      plateKey={plate.key}
                      alt={plate.title}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                  </button>

                  <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between gap-4 text-left">
                    <div className="space-y-3">
                      <div className="text-[11px] font-mono-tabular uppercase tracking-wider text-[#20D69A]">
                        {plate.category}
                      </div>
                      <h4 className="text-base sm:text-lg font-bold text-[#EAF3EF] leading-snug">
                        {plate.title}
                      </h4>
                      {plate.ecgHallmarks && (
                        <div className="border-l-2 border-[#20D69A] pl-3 py-0.5 text-xs font-mono-tabular text-[#B8F3D9] leading-relaxed">
                          {plate.ecgHallmarks}
                        </div>
                      )}
                      <p className="text-sm text-[#D4E3DD] leading-[1.72]">
                        {lecture?.introParagraphs[0] ?? lecture?.openingConcept ?? plate.caption}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-[#263B35]/70">
                      <button
                        type="button"
                        onClick={() => setLightboxPlate(plate)}
                        className="px-4 py-2 bg-[#20D69A] hover:bg-[#19BD87] text-[#08110F] text-xs font-semibold inline-flex items-center gap-1.5 rounded-sm transition-colors cursor-pointer"
                      >
                        <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Abrir clase magistral</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => openPlateInWhiteboard(plate.key, 'widget')}
                        className="px-3.5 py-2 border border-[#263B35] hover:border-[#20D69A] text-[#EAF3EF] hover:text-[#20D69A] text-xs font-medium inline-flex items-center gap-1.5 rounded-sm transition-colors cursor-pointer"
                      >
                        <Pin className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Pizarra / Live</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => openPlateInWhiteboard(plate.key, 'background')}
                        className="px-3.5 py-2 border border-[#263B35] hover:border-[#20D69A] text-[#B8F3D9] hover:text-[#20D69A] text-xs font-medium inline-flex items-center gap-1.5 rounded-sm transition-colors cursor-pointer"
                      >
                        <Layers className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Fondo</span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      ) : activeTab === 'reglas' ? (
        <div className="space-y-3">
          {BIBLIOGRAPHY_CLINICAL_RULES.map((rule) => {
            const src = getBibliographySourceById(rule.sourceId);
            const practiceRhythm = rule.practiceRhythmId
              ? getRhythmById(rule.practiceRhythmId)
              : null;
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
                          setSelectedChapterFilter(null);
                          setMobileShowSource(true);
                          setActiveTab('fuentes');
                        }}
                        className="text-[#B8F3D9] hover:text-[#20D69A] hover:underline cursor-pointer"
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

                <div className="px-4 sm:px-5 py-3 bg-[#101A18] flex flex-wrap items-center justify-between gap-3">
                  <div className="text-xs text-[#ECC778] leading-relaxed flex-1 min-w-[240px]">
                    <strong>Nota clínica y calibración:</strong> {rule.clinicalCaveat}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {practiceRhythm && (
                      <button
                        type="button"
                        onClick={() => loadRhythmInSimulator(practiceRhythm.id, true)}
                        className="px-3 py-1.5 bg-[#20D69A]/12 border border-[#20D69A]/40 hover:border-[#20D69A] text-[11px] font-medium text-[#20D69A] inline-flex items-center gap-1.5 rounded-sm cursor-pointer"
                      >
                        <Activity className="w-3.5 h-3.5" />
                        <span>Practicar: {practiceRhythm.name}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setActiveModule('evaluaciones')}
                      className="px-3 py-1.5 bg-[#192824] border border-[#263B35] hover:border-[#B8F3D9] text-[11px] font-medium text-[#B8F3D9] rounded-sm cursor-pointer"
                    >
                      Ir a Evaluaciones
                    </button>
                  </div>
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
              <div className="space-y-1 block">
                <span className="text-[#8FA89F]">Clasificación documental</span>
                <ClinicalSelect<BibliographySourceType>
                  value={metaSourceType}
                  onChange={(val) => setMetaSourceType(val)}
                  title="Clasificación documental"
                  options={SOURCE_TYPES.map((t) => ({ value: t, label: t }))}
                />
              </div>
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
                className="min-h-[40px] px-4 py-2 bg-[#20D69A] hover:bg-[#2CE2A6] disabled:opacity-50 text-[#071611] text-xs font-semibold inline-flex items-center gap-2 rounded-sm transition-colors cursor-pointer"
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
                        className="w-full text-left p-3 hover:bg-[#192824] space-y-1 transition-colors cursor-pointer"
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
                          className="text-left min-w-0 flex-1 space-y-0.5 cursor-pointer"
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
                          className="p-1.5 text-[#8FA89F] hover:text-[#E34F55] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {doc.detectedTopics.map((topic) => (
                          <button
                            key={topic}
                            type="button"
                            onClick={() => setDocSearchQuery(topic)}
                            className="px-1.5 py-0.5 bg-[#101A18] border border-[#263B35] hover:border-[#20D69A] text-[10px] text-[#8FA89F] hover:text-[#20D69A] cursor-pointer"
                          >
                            {topic}
                          </button>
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
                        className="px-2.5 py-1.5 bg-[#101A18] border border-[#263B35] disabled:opacity-40 text-[#EAF3EF] rounded-sm cursor-pointer"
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
                        className="px-2.5 py-1.5 bg-[#101A18] border border-[#263B35] disabled:opacity-40 text-[#EAF3EF] rounded-sm cursor-pointer"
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
