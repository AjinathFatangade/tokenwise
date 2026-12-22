import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  BookmarkPlus,
  Calculator,
  CheckCircle2,
  ClipboardList,
  Loader2,
  Plus,
  RotateCcw,
  Share2,
  Sparkles,
} from 'lucide-react';
import AppLayout from '../layouts/AppLayout.jsx';
import WorkloadForm from '../components/WorkloadForm.jsx';
import WorkloadCard from '../components/WorkloadCard.jsx';
import AiIntakePanel from '../components/AiIntakePanel.jsx';
import CostDashboard from '../components/CostDashboard.jsx';
import LeadCaptureCard from '../components/LeadCaptureCard.jsx';
import ShareReportModal from '../components/ShareReportModal.jsx';
import { useLocalStorage } from '../hooks/useLocalStorage.js';
import {
  analyzeWorkloadsAPI,
  extractApiError,
  fetchCatalog,
  saveReportAPI,
} from '../services/api.js';
import { createEmptyWorkload } from '../constants/workloads.js';
import { validateWorkloadForm } from '../utils/validation.js';

const STORAGE_KEY_WORKLOADS = 'tokenwise_workloads_v1';
const STORAGE_KEY_TITLE = 'tokenwise_report_title_v1';

export default function Optimizer() {
  const [catalog, setCatalog] = useState(null);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [catalogError, setCatalogError] = useState(null);

  const [workloads, setWorkloads] = useLocalStorage(STORAGE_KEY_WORKLOADS, []);
  const [reportTitle, setReportTitle] = useLocalStorage(
    STORAGE_KEY_TITLE,
    'My LLM Cost Optimization Report'
  );

  // Tabs: 'manual' | 'ai' | 'review'
  const [intakeTab, setIntakeTab] = useState('manual');
  const [aiDescription, setAiDescription] = useState('');

  // Form / Editing / AI review state
  const [draft, setDraft] = useState(() => createEmptyWorkload());
  const [editingId, setEditingId] = useState(null);
  const [inferredFields, setInferredFields] = useState([]);
  const [showFormErrors, setShowFormErrors] = useState(false);

  // Analysis options & results
  const [includeCommittedCapacity, setIncludeCommittedCapacity] = useState(true);
  const [analysis, setAnalysis] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState(null);

  // Save & Share state
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(null);
  const [savedReportMeta, setSavedReportMeta] = useState(null);
  const [shareModalOpen, setShareModalOpen] = useState(false);

  const resultsRef = useRef(null);
  const leadRef = useRef(null);

  useEffect(() => {
    let active = true;
    setCatalogLoading(true);
    fetchCatalog()
      .then((data) => {
        if (!active) return;
        setCatalog(data);
        setCatalogError(null);
      })
      .catch((err) => {
        if (!active) return;
        setCatalogError(
          extractApiError(
            err,
            'Could not reach the TokenWise backend API. Ensure the backend server is running.'
          ).message
        );
      })
      .finally(() => {
        if (active) setCatalogLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const resetDraft = () => {
    setDraft(createEmptyWorkload('openai', 'gpt-4o'));
    setEditingId(null);
    setInferredFields([]);
    setShowFormErrors(false);
  };

  const handleSaveWorkload = () => {
    const errors = validateWorkloadForm(draft);
    if (Object.keys(errors).length > 0) {
      setShowFormErrors(true);
      return;
    }

    const normalized = {
      ...draft,
      id: editingId || draft.id || `wl_${Date.now()}`,
      name: draft.name?.trim() || `${draft.provider.toUpperCase()} ${draft.model}`,
      requestsPerMonth: Number(draft.requestsPerMonth),
      inputTokens: Number(draft.inputTokens),
      outputTokens: Number(draft.outputTokens),
      repeatedPrefixShare: Number(draft.repeatedPrefixShare),
      batchEligibleShare: Number(draft.batchEligibleShare),
    };

    if (editingId) {
      setWorkloads((prev) => prev.map((w) => (w.id === editingId ? normalized : w)));
    } else {
      setWorkloads((prev) => [...prev, normalized]);
    }

    setSavedReportMeta(null);
    setAnalysis(null);
    resetDraft();
    setIntakeTab('manual');
  };

  const handleEditWorkload = (wl) => {
    setDraft({ ...wl });
    setEditingId(wl.id);
    setInferredFields([]);
    setShowFormErrors(false);
    setIntakeTab('manual');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleRemoveWorkload = (id) => {
    setWorkloads((prev) => prev.filter((w) => w.id !== id));
    setAnalysis(null);
    setSavedReportMeta(null);
    if (editingId === id) resetDraft();
  };

  const handleAiExtracted = (extractedWorkload) => {
    setDraft({
      ...createEmptyWorkload(),
      ...extractedWorkload,
      id: `wl_${Date.now()}`,
    });
    setEditingId(null);
    setInferredFields(extractedWorkload.inferredFields || []);
    setShowFormErrors(false);
    setIntakeTab('review');
  };

  const handleAnalyze = async (overrideCommitted = includeCommittedCapacity) => {
    setAnalysisError(null);
    if (workloads.length === 0) {
      setAnalysisError('Add and confirm at least one workload before calculating costs.');
      return;
    }

    setAnalyzing(true);
    try {
      const result = await analyzeWorkloadsAPI(workloads, {
        includeCommittedCapacity: overrideCommitted,
      });
      setAnalysis(result);
      setSavedReportMeta(null);
      setTimeout(() => {
        resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 100);
    } catch (err) {
      setAnalysisError(extractApiError(err, 'Failed to calculate costs.').message);
    } finally {
      setAnalyzing(false);
    }
  };

  const handleSaveReport = async () => {
    if (workloads.length === 0) return null;
    setSaveError(null);
    setSaving(true);
    try {
      const data = await saveReportAPI({
        title: reportTitle.trim() || 'LLM Cost Optimization Report',
        workloads,
        options: { includeCommittedCapacity },
      });
      setSavedReportMeta(data);
      return data;
    } catch (err) {
      const apiErr = extractApiError(err, 'Unable to save report.');
      setSaveError(apiErr.message);
      return null;
    } finally {
      setSaving(false);
    }
  };

  const handleOpenShare = async () => {
    if (savedReportMeta?.report?.publicId) {
      setShareModalOpen(true);
      return;
    }
    const data = await handleSaveReport();
    if (data?.report?.publicId) {
      setShareModalOpen(true);
    }
  };

  const handleClearAll = () => {
    setWorkloads([]);
    setAnalysis(null);
    setSavedReportMeta(null);
    setSaveError(null);
    setAnalysisError(null);
    resetDraft();
  };

  return (
    <AppLayout>
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12">
        {/* Page header */}
        <div className="flex flex-col gap-4 border-b border-slate-800/80 pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="font-mono text-xs font-medium uppercase tracking-wider text-emerald-400">
              TokenWise Optimizer
            </p>
            <h1 className="mt-1 text-3xl font-bold tracking-tight text-white">
              Analyze Your LLM Workloads
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-slate-400">
              Describe your traffic in plain English or add workloads manually. Unfinished entries
              auto-save locally in your browser.
            </p>
          </div>
          {catalog?.lastVerified && (
            <span className="inline-flex items-center gap-1.5 self-start rounded-full border border-slate-800 bg-slate-900 px-3 py-1 font-mono text-[11px] text-slate-300">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
              Pricing verified {catalog.lastVerified}
            </span>
          )}
        </div>

        {/* Backend catalogue loading / error */}
        {catalogLoading ? (
          <div className="mt-10 flex items-center justify-center gap-2 rounded-2xl border border-slate-800 bg-slate-900/50 py-16 text-sm text-slate-400">
            <Loader2 className="h-5 w-5 animate-spin text-emerald-400" />
            Loading verified pricing catalogue…
          </div>
        ) : catalogError ? (
          <div className="mt-10 rounded-2xl border border-rose-500/40 bg-rose-500/10 p-6 text-sm text-rose-200">
            <div className="flex items-start gap-3">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" />
              <div>
                <p className="font-semibold text-white">Backend API Unavailable</p>
                <p className="mt-1 text-xs leading-relaxed text-rose-200/90">{catalogError}</p>
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-8 grid gap-8 lg:grid-cols-12">
            {/* Left column: Intake & Form */}
            <div className="lg:col-span-7">
              <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 sm:p-6">
                {/* Mode Tabs */}
                <div
                  role="tablist"
                  aria-label="Workload input method"
                  className="mb-6 flex flex-wrap gap-2 border-b border-slate-800 pb-4"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={intakeTab === 'manual'}
                    onClick={() => setIntakeTab('manual')}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
                      intakeTab === 'manual'
                        ? 'bg-emerald-500 text-slate-950'
                        : 'border border-slate-800 bg-slate-950 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    {editingId ? 'Edit Workload' : 'Manual Entry'}
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={intakeTab === 'ai'}
                    onClick={() => setIntakeTab('ai')}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
                      intakeTab === 'ai'
                        ? 'bg-emerald-500 text-slate-950'
                        : 'border border-slate-800 bg-slate-950 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    AI Natural-Language Intake
                  </button>
                  {intakeTab === 'review' && (
                    <span className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/15 px-3.5 py-2 text-xs font-semibold text-amber-300">
                      <ClipboardList className="h-3.5 w-3.5" aria-hidden="true" />
                      Review & Confirm AI Fields
                    </span>
                  )}
                </div>

                {intakeTab === 'ai' ? (
                  <AiIntakePanel
                    description={aiDescription}
                    onDescriptionChange={setAiDescription}
                    onExtracted={handleAiExtracted}
                    onSwitchToManual={() => setIntakeTab('manual')}
                  />
                ) : (
                  <WorkloadForm
                    value={draft}
                    onChange={setDraft}
                    catalog={catalog}
                    onSubmit={handleSaveWorkload}
                    onCancel={
                      editingId || intakeTab === 'review'
                        ? () => {
                            resetDraft();
                            setIntakeTab('manual');
                          }
                        : null
                    }
                    submitLabel={
                      intakeTab === 'review'
                        ? 'Confirm & Add Workload'
                        : editingId
                          ? 'Save Changes'
                          : 'Add Workload'
                    }
                    inferredFields={intakeTab === 'review' ? inferredFields : []}
                    showErrors={showFormErrors}
                    isReviewMode={intakeTab === 'review'}
                  />
                )}
              </div>
            </div>

            {/* Right column: Confirmed Workloads List & Calculate Trigger */}
            <div className="space-y-4 lg:col-span-5">
              <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-semibold text-white">
                    Confirmed Workloads ({workloads.length})
                  </h2>
                  {workloads.length > 0 && (
                    <button
                      type="button"
                      onClick={handleClearAll}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-400 hover:text-rose-300"
                    >
                      <RotateCcw className="h-3 w-3" aria-hidden="true" />
                      Clear all
                    </button>
                  )}
                </div>

                <div className="mt-3">
                  <label htmlFor="report-title" className="block text-[11px] text-slate-400">
                    Report title
                  </label>
                  <input
                    id="report-title"
                    type="text"
                    value={reportTitle}
                    onChange={(e) => setReportTitle(e.target.value)}
                    maxLength={160}
                    className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-400/70"
                  />
                </div>

                {workloads.length === 0 ? (
                  <div className="mt-4 rounded-xl border border-dashed border-slate-700 bg-slate-950/40 px-4 py-8 text-center">
                    <p className="text-xs font-medium text-slate-300">No workloads added yet</p>
                    <p className="mt-1 text-[11px] text-slate-500">
                      Add one manually or use AI intake on the left to get started.
                    </p>
                  </div>
                ) : (
                  <div className="mt-4 max-h-[420px] space-y-3 overflow-y-auto pr-1">
                    {workloads.map((wl) => (
                      <WorkloadCard
                        key={wl.id}
                        workload={wl}
                        catalog={catalog}
                        onEdit={() => handleEditWorkload(wl)}
                        onRemove={() => handleRemoveWorkload(wl.id)}
                      />
                    ))}
                  </div>
                )}

                <label className="mt-5 flex cursor-pointer items-start gap-2.5 rounded-xl border border-slate-800 bg-slate-950/70 p-3 text-xs">
                  <input
                    type="checkbox"
                    checked={includeCommittedCapacity}
                    onChange={(e) => {
                      const next = e.target.checked;
                      setIncludeCommittedCapacity(next);
                      if (analysis) handleAnalyze(next);
                    }}
                    className="mt-0.5 accent-emerald-500"
                  />
                  <span>
                    <span className="font-medium text-slate-200">
                      Include Meterline 20% committed-capacity scenario
                    </span>
                    <span className="mt-0.5 block text-[11px] text-slate-500">
                      Flat assignment assumption applied strictly to post-optimization spend.
                    </span>
                  </span>
                </label>

                {analysisError && (
                  <p className="mt-3 rounded-lg border border-rose-500/35 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
                    {analysisError}
                  </p>
                )}

                <button
                  type="button"
                  disabled={analyzing || workloads.length === 0}
                  onClick={() => handleAnalyze(includeCommittedCapacity)}
                  className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-500 px-5 py-3 text-sm font-semibold text-slate-950 transition-colors hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {analyzing ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      Calculating costs…
                    </>
                  ) : (
                    <>
                      <Calculator className="h-4 w-4" aria-hidden="true" />
                      Calculate Cost Optimization
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Results Dashboard */}
        {analysis && (
          <div ref={resultsRef} className="mt-12 scroll-mt-20 space-y-8 border-t border-slate-800 pt-10">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="font-mono text-xs font-medium uppercase tracking-wider text-emerald-400">
                  Results Dashboard
                </p>
                <h2 className="mt-1 text-2xl font-bold tracking-tight text-white">
                  {reportTitle || 'LLM Cost Optimization Report'}
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleSaveReport}
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-4 py-2 text-xs font-semibold text-slate-200 transition-colors hover:border-slate-600 hover:bg-slate-800 disabled:opacity-60"
                >
                  {saving ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : savedReportMeta ? (
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                  ) : (
                    <BookmarkPlus className="h-3.5 w-3.5" />
                  )}
                  {savedReportMeta ? 'Report Saved' : 'Save Report'}
                </button>

                <button
                  type="button"
                  onClick={handleOpenShare}
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-4 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-white disabled:opacity-60"
                >
                  <Share2 className="h-3.5 w-3.5" />
                  Share Public Link
                </button>
              </div>
            </div>

            {saveError && (
              <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 px-4 py-3 text-xs text-amber-200">
                <span className="font-semibold text-amber-300">Could not save report: </span>
                {saveError}
              </div>
            )}

            <CostDashboard
              analysis={analysis}
              publicId={savedReportMeta?.report?.publicId || ''}
              onScrollToLead={() =>
                leadRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
              }
            />

            {/* Lead Capture appears strictly AFTER results are visible */}
            <div ref={leadRef} className="scroll-mt-24 pt-2">
              <LeadCaptureCard
                publicId={savedReportMeta?.report?.publicId || ''}
                onEnsureSaved={handleSaveReport}
                disabledMessage={
                  saveError
                    ? 'Saving reports and capturing leads requires a connected Neon PostgreSQL database.'
                    : ''
                }
              />
            </div>
          </div>
        )}
      </div>

      <ShareReportModal
        isOpen={shareModalOpen}
        onClose={() => setShareModalOpen(false)}
        publicId={savedReportMeta?.report?.publicId}
        shareUrl={savedReportMeta?.shareUrl}
      />
    </AppLayout>
  );
}
