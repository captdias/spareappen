import { useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  MessageSquareWarning,
  Send,
  Trash2,
  RotateCcw,
  Pencil,
} from 'lucide-react';
import { Job, UserRole } from '../types';
import { formatNok } from '../utils/storage';

interface JobCardProps {
  job: Job;
  role: UserRole;
  onClaim?: (jobId: string) => void;
  onRelease?: (jobId: string) => void;
  onToggleChecklist?: (jobId: string, itemId: string) => void;
  onSubmitForApproval?: (jobId: string) => void;
  onApprove?: (jobId: string) => void;
  onReturnWithComment?: (jobId: string, comment: string) => void;
  onDelete?: (jobId: string) => void;
  onEdit?: (job: Job) => void;
}

const QUICK_FEEDBACK_SUGGESTIONS = [
  'Husk å tørke over kjøkkenbenken før godkjenning',
  'Støvsug også under sofaen og i hjørnene',
  'Brett ferdig det siste tøyet først',
];

export function JobCard({
  job,
  role,
  onClaim,
  onRelease,
  onToggleChecklist,
  onSubmitForApproval,
  onApprove,
  onReturnWithComment,
  onDelete,
  onEdit,
}: JobCardProps) {
  const [expandedPreview, setExpandedPreview] = useState(false);
  const [returnMode, setReturnMode] = useState(false);
  const [commentText, setCommentText] = useState('');

  const checkedCount = job.checklist.filter((item) => item.checked).length;
  const totalChecks = job.checklist.length;
  const allChecked = totalChecks > 0 && checkedCount === totalChecks;

  const handleConfirmReturn = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = commentText.trim();
    if (!trimmed || !onReturnWithComment) return;
    onReturnWithComment(job.id, trimmed);
    setCommentText('');
    setReturnMode(false);
  };

  return (
    <article className="rounded-3xl bg-[#131A26] border border-slate-800/90 p-5 transition-colors">
      {/* Header Row */}
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <h3 className="text-base sm:text-lg font-bold text-white leading-snug">
            {job.title}
          </h3>
          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-400">
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
              {job.deadline}
            </span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{totalChecks} sjekkpunkter</span>
            {job.isWeeklyRecurring && (
              <>
                <span aria-hidden="true">·</span>
                <span>Ukesoppdrag</span>
              </>
            )}
          </div>
        </div>

        <div className="text-right shrink-0">
          <p className="text-lg sm:text-xl font-extrabold text-emerald-400 font-mono tabular-nums">
            {formatNok(job.payoutNok)}
          </p>
        </div>
      </div>

      {/* Parent Return Comment Banner (for Teen Active view) */}
      {job.status === 'active' && job.parentComment && (
        <div className="mt-4 rounded-2xl border border-amber-500/35 bg-amber-500/10 p-3.5 flex items-start gap-3">
          <MessageSquareWarning
            className="h-5 w-5 text-amber-400 shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-amber-300">
              Tilbakemelding fra forelder
            </p>
            <p className="mt-0.5 text-sm text-amber-100/95 leading-relaxed">
              {job.parentComment}
            </p>
          </div>
        </div>
      )}

      {/* AVAILABLE STATE */}
      {job.status === 'available' && (
        <div className="mt-4">
          <button
            type="button"
            onClick={() => setExpandedPreview((prev) => !prev)}
            className="min-h-[44px] inline-flex items-center gap-1.5 text-xs font-medium text-slate-300 hover:text-white transition-colors focus-visible:outline-2 focus-visible:outline-emerald-400 rounded-lg"
          >
            {expandedPreview ? (
              <>
                <ChevronUp className="h-4 w-4" aria-hidden="true" />
                Skjul sjekkliste
              </>
            ) : (
              <>
                <ChevronDown className="h-4 w-4" aria-hidden="true" />
                Se sjekkliste ({totalChecks} punkter)
              </>
            )}
          </button>

          {expandedPreview && (
            <ul className="mt-2 mb-4 space-y-2 rounded-2xl bg-[#0B0F17]/70 border border-slate-800/80 p-3.5">
              {job.checklist.map((item) => (
                <li
                  key={item.id}
                  className="flex items-start gap-2.5 text-sm text-slate-300"
                >
                  <span
                    className="mt-1.5 h-1.5 w-1.5 rounded-full bg-slate-500 shrink-0"
                    aria-hidden="true"
                  />
                  <span>{item.label}</span>
                </li>
              ))}
            </ul>
          )}

          <div className="mt-3 flex items-center gap-2.5">
            {role === 'teen' && onClaim && (
              <button
                type="button"
                onClick={() => onClaim(job.id)}
                className="flex-1 min-h-[48px] rounded-2xl bg-emerald-500 hover:bg-emerald-400 active:scale-[0.99] text-slate-950 font-bold text-sm px-5 transition-all whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
              >
                Ta oppdrag
              </button>
            )}

            {role === 'parent' && (
              <div className="flex items-center justify-between w-full pt-2 border-t border-slate-800/70">
                <span className="text-xs text-slate-400">
                  Tilgjengelig på tavlen
                </span>
                <div className="flex items-center gap-1">
                  {onEdit && (
                    <button
                      type="button"
                      onClick={() => onEdit(job)}
                      aria-label={`Rediger ${job.title}`}
                      className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                    >
                      <Pencil className="h-4 w-4" aria-hidden="true" />
                    </button>
                  )}
                  {onDelete && (
                    <button
                      type="button"
                      onClick={() => onDelete(job.id)}
                      aria-label={`Slett ${job.title}`}
                      className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ACTIVE STATE (TEEN CHECKLIST) */}
      {job.status === 'active' && (
        <div className="mt-4">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
            <span>Kvalitetssjekk</span>
            <span className="font-mono tabular-nums text-slate-300">
              {checkedCount} av {totalChecks} utført
            </span>
          </div>

          <div className="space-y-2">
            {job.checklist.map((item) => (
              <button
                key={item.id}
                type="button"
                role="checkbox"
                aria-checked={item.checked}
                disabled={role !== 'teen'}
                onClick={() => onToggleChecklist?.(job.id, item.id)}
                className={`w-full min-h-[48px] flex items-center gap-3.5 text-left px-3.5 py-3 rounded-2xl border transition-all active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-emerald-400 ${
                  item.checked
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-slate-200'
                    : 'bg-[#0B0F17]/70 border-slate-800 text-slate-200 hover:border-slate-700'
                }`}
              >
                <span
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border transition-colors ${
                    item.checked
                      ? 'bg-emerald-500 border-emerald-500 text-slate-950'
                      : 'border-slate-600 bg-transparent'
                  }`}
                >
                  {item.checked && <Check className="h-4 w-4 stroke-[3]" aria-hidden="true" />}
                </span>
                <span
                  className={`text-sm leading-snug ${
                    item.checked ? 'line-through text-slate-400' : 'text-slate-100'
                  }`}
                >
                  {item.label}
                </span>
              </button>
            ))}
          </div>

          {role === 'teen' && (
            <div className="mt-4 flex flex-col sm:flex-row gap-2.5">
              <button
                type="button"
                disabled={!allChecked}
                onClick={() => onSubmitForApproval?.(job.id)}
                className={`flex-1 min-h-[48px] rounded-2xl font-bold text-sm px-5 flex items-center justify-center gap-2 transition-all whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400 ${
                  allChecked
                    ? 'bg-emerald-500 hover:bg-emerald-400 active:scale-[0.99] text-slate-950'
                    : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                }`}
              >
                <Send className="h-4 w-4" aria-hidden="true" />
                {allChecked
                  ? 'Send til godkjenning'
                  : `Kryss av alle (${checkedCount}/${totalChecks})`}
              </button>

              {onRelease && (
                <button
                  type="button"
                  onClick={() => onRelease(job.id)}
                  className="min-h-[48px] rounded-2xl bg-[#1B2434] hover:bg-slate-700/80 text-slate-300 font-medium text-sm px-4 flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  Legg tilbake
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* PENDING APPROVAL STATE */}
      {job.status === 'pending' && (
        <div className="mt-4">
          <ul className="space-y-1.5 rounded-2xl bg-[#0B0F17]/70 border border-slate-800/80 p-3.5">
            {job.checklist.map((item) => (
              <li
                key={item.id}
                className="flex items-center gap-2.5 text-sm text-slate-300"
              >
                <Check className="h-4 w-4 text-emerald-400 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </li>
            ))}
          </ul>

          {role === 'teen' && (
            <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs">
              <span className="text-amber-300 font-medium">
                Sendt til godkjenning · Venter på forelder
              </span>
              <span className="text-slate-500 font-mono tabular-nums">
                +{formatNok(job.payoutNok)} ved godkjenning
              </span>
            </div>
          )}

          {role === 'parent' && (
            <div className="mt-4">
              {!returnMode ? (
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <button
                    type="button"
                    onClick={() => onApprove?.(job.id)}
                    className="flex-1 min-h-[48px] rounded-2xl bg-emerald-500 hover:bg-emerald-400 active:scale-[0.99] text-slate-950 font-bold text-sm px-5 flex items-center justify-center gap-2 transition-all whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
                  >
                    <Check className="h-4 w-4 stroke-[2.5]" aria-hidden="true" />
                    Godkjenn &amp; utbetal
                  </button>

                  <button
                    type="button"
                    onClick={() => setReturnMode(true)}
                    className="min-h-[48px] rounded-2xl bg-[#1B2434] hover:bg-slate-700/80 text-slate-200 font-medium text-sm px-4 transition-colors whitespace-nowrap shrink-0"
                  >
                    Send tilbake med kommentar
                  </button>
                </div>
              ) : (
                <form
                  onSubmit={handleConfirmReturn}
                  className="rounded-2xl bg-[#0B0F17] border border-slate-800 p-4 space-y-3"
                >
                  <label
                    htmlFor={`comment-${job.id}`}
                    className="block text-xs font-semibold text-slate-300"
                  >
                    Hva må fikses før godkjenning?
                  </label>

                  <div className="flex flex-wrap gap-1.5">
                    {QUICK_FEEDBACK_SUGGESTIONS.map((suggestion) => (
                      <button
                        key={suggestion}
                        type="button"
                        onClick={() => setCommentText(suggestion)}
                        className="text-left text-xs px-3 py-2 rounded-xl bg-[#1B2434] hover:bg-slate-700 text-slate-300 transition-colors"
                      >
                        {suggestion}
                      </button>
                    ))}
                  </div>

                  <textarea
                    id={`comment-${job.id}`}
                    rows={2}
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    placeholder="Skriv en kort beskjed..."
                    className="w-full rounded-xl bg-[#131A26] border border-slate-700 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
                  />

                  <div className="flex items-center gap-2">
                    <button
                      type="submit"
                      disabled={!commentText.trim()}
                      className="flex-1 min-h-[44px] rounded-xl bg-amber-500 hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-bold text-sm px-4 transition-colors whitespace-nowrap shrink-0"
                    >
                      Send tilbake
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setReturnMode(false);
                        setCommentText('');
                      }}
                      className="min-h-[44px] rounded-xl px-4 text-sm font-medium text-slate-400 hover:text-white hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
                    >
                      Avbryt
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}
        </div>
      )}
    </article>
  );
}
