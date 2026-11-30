import { useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  ListChecks,
  Pencil,
  Plus,
  RotateCw,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import { Job } from '../types';
import { generateId } from '../utils/storage';
import {
  CHORE_TEMPLATE_CATEGORIES,
  CHORE_TEMPLATES,
  ChoreTemplate,
  ChoreTemplateCategory,
  createJobFromTemplate,
} from '../data/choreTemplates';

interface ParentJobManagerProps {
  completedWeeklyCount: number;
  existingJobTitles: string[];
  editingJob: Job | null;
  onCancelEdit: () => void;
  onSaveJob: (job: Job) => void;
  onPublishTemplates: (jobs: Job[]) => void;
  onResetWeeklyJobs: () => void;
}

export function ParentJobManager({
  completedWeeklyCount,
  existingJobTitles,
  editingJob,
  onCancelEdit,
  onSaveJob,
  onPublishTemplates,
  onResetWeeklyJobs,
}: ParentJobManagerProps) {
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isLibraryOpen, setIsLibraryOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] =
    useState<ChoreTemplateCategory>('all');
  const [selectedTemplateIds, setSelectedTemplateIds] = useState<string[]>([]);
  const [expandedTemplateIds, setExpandedTemplateIds] = useState<string[]>([]);
  const [customPayouts, setCustomPayouts] = useState<Record<string, string>>({});
  const [publishFeedback, setPublishFeedback] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [payout, setPayout] = useState('150');
  const [deadline, setDeadline] = useState('Innen søndag kl. 18:00');
  const [isWeekly, setIsWeekly] = useState(true);
  const [checklistItems, setChecklistItems] = useState<string[]>(['', '']);
  const [resetFeedback, setResetFeedback] = useState(false);

  // Sync form when editingJob changes
  const activeEditingId = editingJob?.id ?? null;
  const [syncedId, setSyncedId] = useState<string | null>(null);

  if (activeEditingId && activeEditingId !== syncedId && editingJob) {
    setSyncedId(activeEditingId);
    setIsFormOpen(true);
    setIsLibraryOpen(false);
    setTitle(editingJob.title);
    setPayout(String(editingJob.payoutNok));
    setDeadline(editingJob.deadline);
    setIsWeekly(editingJob.isWeeklyRecurring);
    setChecklistItems(editingJob.checklist.map((c) => c.label));
  }

  const normalizedExistingTitles = new Set(
    existingJobTitles.map((t) => t.trim().toLowerCase())
  );

  const resetFormFields = () => {
    setTitle('');
    setPayout('150');
    setDeadline('Innen søndag kl. 18:00');
    setIsWeekly(true);
    setChecklistItems(['', '']);
    setSyncedId(null);
  };

  const handleOpenNew = () => {
    onCancelEdit();
    resetFormFields();
    setIsLibraryOpen(false);
    setIsFormOpen(true);
  };

  const handleToggleLibrary = () => {
    if (isFormOpen) {
      setIsFormOpen(false);
      resetFormFields();
      onCancelEdit();
    }
    setIsLibraryOpen((prev) => !prev);
  };

  const handleCloseForm = () => {
    setIsFormOpen(false);
    resetFormFields();
    onCancelEdit();
  };

  const handleAddChecklistRow = () => {
    setChecklistItems((prev) => [...prev, '']);
  };

  const handleRemoveChecklistRow = (index: number) => {
    if (checklistItems.length <= 1) return;
    setChecklistItems((prev) => prev.filter((_, i) => i !== index));
  };

  const handleChecklistChange = (index: number, value: string) => {
    setChecklistItems((prev) => prev.map((item, i) => (i === index ? value : item)));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    const cleanPayout = Math.max(10, Math.round(Number(payout) || 0));
    const cleanDeadline = deadline.trim() || 'Etter avtale';
    const cleanChecklist = checklistItems
      .map((label) => label.trim())
      .filter(Boolean);

    if (!cleanTitle || cleanChecklist.length === 0) return;

    const jobPayload: Job = {
      id: editingJob ? editingJob.id : generateId('job'),
      title: cleanTitle,
      payoutNok: cleanPayout,
      deadline: cleanDeadline,
      isWeeklyRecurring: isWeekly,
      status: editingJob ? editingJob.status : 'available',
      checklist: cleanChecklist.map((label, idx) => ({
        id: editingJob?.checklist[idx]?.id ?? generateId('chk'),
        label,
        checked: false,
      })),
    };

    onSaveJob(jobPayload);
    handleCloseForm();
  };

  const handleResetWeeklyClick = () => {
    onResetWeeklyJobs();
    setResetFeedback(true);
    window.setTimeout(() => setResetFeedback(false), 2600);
  };

  const getTemplatePayout = (tpl: ChoreTemplate): number => {
    const raw = customPayouts[tpl.id];
    if (raw === undefined) return tpl.payoutNok;
    const parsed = Math.round(Number(raw));
    return Number.isFinite(parsed) && parsed >= 10 ? parsed : tpl.payoutNok;
  };

  const handleToggleTemplateSelect = (id: string) => {
    setSelectedTemplateIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleToggleTemplateExpand = (id: string) => {
    setExpandedTemplateIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleCustomizeTemplate = (tpl: ChoreTemplate) => {
    onCancelEdit();
    setSyncedId(null);
    setTitle(tpl.title);
    setPayout(String(getTemplatePayout(tpl)));
    setDeadline(tpl.deadline);
    setIsWeekly(tpl.isWeeklyRecurring);
    setChecklistItems([...tpl.checklistLabels]);
    setIsLibraryOpen(false);
    setIsFormOpen(true);
  };

  const handlePublishSingleTemplate = (tpl: ChoreTemplate) => {
    const job = createJobFromTemplate(tpl, getTemplatePayout(tpl));
    onPublishTemplates([job]);
    setSelectedTemplateIds((prev) => prev.filter((id) => id !== tpl.id));
    setPublishFeedback(`«${tpl.title}» er publisert på tavlen.`);
    window.setTimeout(() => setPublishFeedback(null), 3000);
  };

  const handlePublishSelectedTemplates = () => {
    const selectedTemplates = CHORE_TEMPLATES.filter((t) =>
      selectedTemplateIds.includes(t.id)
    );
    if (selectedTemplates.length === 0) return;

    const newJobs = selectedTemplates.map((tpl) =>
      createJobFromTemplate(tpl, getTemplatePayout(tpl))
    );
    onPublishTemplates(newJobs);
    setSelectedTemplateIds([]);
    setPublishFeedback(
      newJobs.length === 1
        ? `«${newJobs[0].title}» er publisert på tavlen.`
        : `${newJobs.length} oppdrag er publisert på tavlen.`
    );
    window.setTimeout(() => setPublishFeedback(null), 3200);
  };

  const filteredTemplates =
    selectedCategory === 'all'
      ? CHORE_TEMPLATES
      : CHORE_TEMPLATES.filter((t) => t.category === selectedCategory);

  return (
    <div className="space-y-4">
      {/* Action Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        <button
          type="button"
          onClick={handleOpenNew}
          className="min-h-[48px] rounded-2xl bg-emerald-500 hover:bg-emerald-400 active:scale-[0.99] text-slate-950 font-bold text-sm px-4 flex items-center justify-center gap-2 transition-all whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4 stroke-[2.5]" aria-hidden="true" />
          Nytt oppdrag
        </button>

        <button
          type="button"
          onClick={handleToggleLibrary}
          aria-expanded={isLibraryOpen}
          className={`min-h-[48px] rounded-2xl font-semibold text-sm px-4 flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 border ${
            isLibraryOpen
              ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/45'
              : 'bg-[#1B2434] hover:bg-slate-700/80 text-slate-100 border-slate-700/60'
          }`}
        >
          <ListChecks className="h-4 w-4 text-emerald-400" aria-hidden="true" />
          Velg fra maler
        </button>

        <button
          type="button"
          onClick={handleResetWeeklyClick}
          className="min-h-[48px] rounded-2xl bg-[#1B2434] hover:bg-slate-700/80 text-slate-200 font-semibold text-sm px-4 flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0"
        >
          <RotateCw className="h-4 w-4 text-emerald-400" aria-hidden="true" />
          Nullstill uke
          {completedWeeklyCount > 0 && (
            <span className="font-mono tabular-nums text-emerald-400">
              ({completedWeeklyCount})
            </span>
          )}
        </button>
      </div>

      {resetFeedback && (
        <div
          role="status"
          className="rounded-2xl border border-emerald-500/35 bg-emerald-500/10 px-4 py-3 text-xs font-medium text-emerald-300"
        >
          Ukesoppdrag er lagt tilbake på tavlen med blank sjekkliste.
        </div>
      )}

      {publishFeedback && (
        <div
          role="status"
          className="rounded-2xl border border-emerald-500/35 bg-emerald-500/10 px-4 py-3 text-xs font-medium text-emerald-300"
        >
          {publishFeedback}
        </div>
      )}

      {/* Chore Template Library */}
      {isLibraryOpen && (
        <section
          aria-label="Malbibliotek med vanlige husgjøremål"
          className="rounded-3xl bg-[#131A26] border border-slate-700/80 p-5 space-y-4"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-white">
                Vanlige husgjøremål &amp; sjekklister
              </h3>
              <p className="mt-0.5 text-xs text-slate-400 leading-relaxed">
                Velg oppgavene du vil legge ut på tavlen, juster beløp hvis du ønsker, eller trykk «Tilpass» for å endre sjekklisten først.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsLibraryOpen(false)}
              aria-label="Lukk malbibliotek"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors shrink-0"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          {/* Category Filter Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 border-b border-slate-800">
            {CHORE_TEMPLATE_CATEGORIES.map((cat) => {
              const active = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`min-h-[40px] px-2.5 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'text-emerald-400 border-emerald-400'
                      : 'text-slate-400 border-transparent hover:text-slate-200'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>

          {/* Template Cards */}
          <div className="space-y-3">
            {filteredTemplates.map((tpl) => {
              const isSelected = selectedTemplateIds.includes(tpl.id);
              const isExpanded = expandedTemplateIds.includes(tpl.id);
              const alreadyExists = normalizedExistingTitles.has(
                tpl.title.trim().toLowerCase()
              );

              return (
                <div
                  key={tpl.id}
                  className={`rounded-2xl border p-4 transition-colors space-y-3 ${
                    isSelected
                      ? 'bg-emerald-500/[0.07] border-emerald-500/60'
                      : 'bg-[#0B0F17]/75 border-slate-800'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <h4 className="text-sm font-bold text-white leading-snug">
                        {tpl.title}
                      </h4>
                      <p className="mt-1 text-xs text-slate-400">
                        {tpl.isWeeklyRecurring ? 'Ukesoppdrag' : 'Engangsoppdrag'}
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        <span className="tabular-nums">
                          {tpl.checklistLabels.length} sjekkpunkter
                        </span>
                        {alreadyExists && (
                          <>
                            <span className="mx-1.5" aria-hidden="true">·</span>
                            <span className="text-emerald-400 font-medium">
                              Allerede på tavlen
                            </span>
                          </>
                        )}
                      </p>
                    </div>

                    {/* Editable NOK Payout */}
                    <div className="flex items-center gap-1.5 shrink-0">
                      <input
                        type="number"
                        inputMode="numeric"
                        min={10}
                        max={10000}
                        step={1}
                        aria-label={`Beløp for ${tpl.title}`}
                        value={customPayouts[tpl.id] ?? String(tpl.payoutNok)}
                        onChange={(e) =>
                          setCustomPayouts((prev) => ({
                            ...prev,
                            [tpl.id]: e.target.value,
                          }))
                        }
                        className="w-20 min-h-[40px] rounded-xl bg-[#131A26] border border-slate-700 px-2.5 text-right text-sm font-bold text-emerald-400 font-mono tabular-nums focus:outline-none focus:border-emerald-400"
                      />
                      <span className="text-xs font-semibold text-slate-400">kr</span>
                    </div>
                  </div>

                  {/* Checklist Preview Toggle */}
                  <div>
                    <button
                      type="button"
                      onClick={() => handleToggleTemplateExpand(tpl.id)}
                      className="min-h-[36px] inline-flex items-center gap-1.5 text-xs font-medium text-slate-300 hover:text-white transition-colors"
                    >
                      {isExpanded ? (
                        <>
                          <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                          Skjul sjekkliste
                        </>
                      ) : (
                        <>
                          <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                          Se sjekkliste ({tpl.checklistLabels.length} punkter)
                        </>
                      )}
                    </button>

                    {isExpanded && (
                      <ul className="mt-2 space-y-1.5 rounded-xl bg-[#131A26] border border-slate-800/80 p-3">
                        {tpl.checklistLabels.map((label, idx) => (
                          <li
                            key={idx}
                            className="flex items-start gap-2 text-xs text-slate-300"
                          >
                            <span
                              className="mt-1.5 h-1.5 w-1.5 rounded-full bg-slate-500 shrink-0"
                              aria-hidden="true"
                            />
                            <span>{label}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  {/* Card Actions */}
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => handleToggleTemplateSelect(tpl.id)}
                      className={`min-h-[44px] px-3.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                        isSelected
                          ? 'bg-emerald-500 text-slate-950'
                          : 'bg-[#1B2434] hover:bg-slate-700/80 text-slate-200'
                      }`}
                    >
                      {isSelected && (
                        <Check className="h-3.5 w-3.5 stroke-[3]" aria-hidden="true" />
                      )}
                      {isSelected ? 'Valgt' : 'Velg'}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleCustomizeTemplate(tpl)}
                      className="min-h-[44px] px-3.5 rounded-xl bg-[#1B2434] hover:bg-slate-700/80 text-slate-200 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                    >
                      <Pencil className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                      Tilpass
                    </button>

                    <button
                      type="button"
                      onClick={() => handlePublishSingleTemplate(tpl)}
                      className="ml-auto min-h-[44px] px-4 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-emerald-300 text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                    >
                      <Send className="h-3.5 w-3.5" aria-hidden="true" />
                      Publiser
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Batch Publish Footer when 1+ templates selected */}
          {selectedTemplateIds.length > 0 && (
            <div className="pt-2 border-t border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-xs font-semibold text-slate-300 tabular-nums">
                {selectedTemplateIds.length}{' '}
                {selectedTemplateIds.length === 1 ? 'oppgave valgt' : 'oppgaver valgt'}
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedTemplateIds([])}
                  className="min-h-[46px] px-3.5 rounded-xl text-xs font-medium text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                >
                  Nullstill
                </button>
                <button
                  type="button"
                  onClick={handlePublishSelectedTemplates}
                  className="flex-1 sm:flex-none min-h-[48px] px-5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
                >
                  <Send className="h-4 w-4" aria-hidden="true" />
                  Publiser valgte ({selectedTemplateIds.length})
                </button>
              </div>
            </div>
          )}
        </section>
      )}

      {/* Add / Edit Form */}
      {isFormOpen && (
        <form
          onSubmit={handleSubmit}
          className="rounded-3xl bg-[#131A26] border border-slate-700/80 p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-white">
              {editingJob ? 'Rediger oppdrag' : 'Opprett nytt oppdrag'}
            </h3>
            <button
              type="button"
              onClick={handleCloseForm}
              aria-label="Lukk skjema"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label
                htmlFor="job-title"
                className="block text-xs font-medium text-slate-400 mb-1.5"
              >
                Oppdragstittel
              </label>
              <input
                id="job-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="F.eks. Klippe plenen"
                className="w-full min-h-[46px] rounded-xl bg-[#0B0F17] border border-slate-700 px-3.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-400"
              />
            </div>

            <div>
              <label
                htmlFor="job-payout"
                className="block text-xs font-medium text-slate-400 mb-1.5"
              >
                Utbetaling (kr)
              </label>
              <input
                id="job-payout"
                type="number"
                min={10}
                step={1}
                required
                value={payout}
                onChange={(e) => setPayout(e.target.value)}
                className="w-full min-h-[46px] rounded-xl bg-[#0B0F17] border border-slate-700 px-3.5 text-sm text-white font-mono tabular-nums focus:outline-none focus:border-emerald-400"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
            <div>
              <label
                htmlFor="job-deadline"
                className="block text-xs font-medium text-slate-400 mb-1.5"
              >
                Frist
              </label>
              <input
                id="job-deadline"
                type="text"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                placeholder="Innen søndag kl. 18:00"
                className="w-full min-h-[46px] rounded-xl bg-[#0B0F17] border border-slate-700 px-3.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-400"
              />
            </div>

            <label className="min-h-[46px] mt-0 sm:mt-5 flex items-center gap-3 px-3.5 rounded-xl bg-[#0B0F17] border border-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={isWeekly}
                onChange={(e) => setIsWeekly(e.target.checked)}
                className="h-4 w-4 accent-emerald-500 rounded"
              />
              <span className="text-sm text-slate-200">Fast ukesoppdrag</span>
            </label>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs font-medium text-slate-400">
                Obligatorisk sjekkliste
              </span>
              <button
                type="button"
                onClick={handleAddChecklistRow}
                className="text-xs font-semibold text-emerald-400 hover:text-emerald-300 py-1 px-2"
              >
                + Legg til punkt
              </button>
            </div>

            <div className="space-y-2">
              {checklistItems.map((item, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <input
                    type="text"
                    required={idx === 0}
                    value={item}
                    onChange={(e) => handleChecklistChange(idx, e.target.value)}
                    placeholder={`Sjekkpunkt ${idx + 1}`}
                    className="flex-1 min-h-[44px] rounded-xl bg-[#0B0F17] border border-slate-700 px-3.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-400"
                  />
                  {checklistItems.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveChecklistRow(idx)}
                      aria-label="Fjern sjekkpunkt"
                      className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2.5 pt-2">
            <button
              type="submit"
              className="flex-1 min-h-[48px] rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm px-5 transition-colors whitespace-nowrap shrink-0"
            >
              {editingJob ? 'Lagre endringer' : 'Publiser oppdrag'}
            </button>
            <button
              type="button"
              onClick={handleCloseForm}
              className="min-h-[48px] rounded-2xl px-4 text-sm font-medium text-slate-400 hover:text-white hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              Avbryt
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
