import { useState } from 'react';
import { Plus, RotateCw, Trash2, X } from 'lucide-react';
import { Job } from '../types';
import { generateId } from '../utils/storage';

interface ParentJobManagerProps {
  completedWeeklyCount: number;
  editingJob: Job | null;
  onCancelEdit: () => void;
  onSaveJob: (job: Job) => void;
  onResetWeeklyJobs: () => void;
}

export function ParentJobManager({
  completedWeeklyCount,
  editingJob,
  onCancelEdit,
  onSaveJob,
  onResetWeeklyJobs,
}: ParentJobManagerProps) {
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [payout, setPayout] = useState('150');
  const [deadline, setDeadline] = useState('Innen søndag kl. 18:00');
  const [isWeekly, setIsWeekly] = useState(true);
  const [checklistItems, setChecklistItems] = useState<string[]>([
    '',
    '',
  ]);
  const [resetFeedback, setResetFeedback] = useState(false);

  // Sync form when editingJob changes
  const activeEditingId = editingJob?.id ?? null;
  const [syncedId, setSyncedId] = useState<string | null>(null);

  if (activeEditingId && activeEditingId !== syncedId && editingJob) {
    setSyncedId(activeEditingId);
    setIsFormOpen(true);
    setTitle(editingJob.title);
    setPayout(String(editingJob.payoutNok));
    setDeadline(editingJob.deadline);
    setIsWeekly(editingJob.isWeeklyRecurring);
    setChecklistItems(editingJob.checklist.map((c) => c.label));
  }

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
    setIsFormOpen(true);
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

  return (
    <div className="space-y-4">
      {/* Action Bar */}
      <div className="flex flex-col sm:flex-row gap-2.5">
        <button
          type="button"
          onClick={handleOpenNew}
          className="flex-1 min-h-[48px] rounded-2xl bg-emerald-500 hover:bg-emerald-400 active:scale-[0.99] text-slate-950 font-bold text-sm px-5 flex items-center justify-center gap-2 transition-all whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4 stroke-[2.5]" aria-hidden="true" />
          Nytt oppdrag
        </button>

        <button
          type="button"
          onClick={handleResetWeeklyClick}
          className="min-h-[48px] rounded-2xl bg-[#1B2434] hover:bg-slate-700/80 text-slate-200 font-semibold text-sm px-4 flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0"
        >
          <RotateCw className="h-4 w-4 text-emerald-400" aria-hidden="true" />
          Nullstill ukesoppdrag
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
                step={10}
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
