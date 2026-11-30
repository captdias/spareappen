import { CheckCircle2 } from 'lucide-react';
import { HistoryEntry } from '../types';
import { formatDateNb, formatNok } from '../utils/storage';

interface HistoryListProps {
  history: HistoryEntry[];
}

export function HistoryList({ history }: HistoryListProps) {
  if (history.length === 0) {
    return (
      <div className="rounded-3xl bg-[#131A26] border border-slate-800/90 p-8 text-center">
        <p className="text-sm font-semibold text-white">Ingen godkjente oppdrag ennå</p>
        <p className="mt-1 text-xs text-slate-400">
          Når oppdrag godkjennes av forelder, vises full oversikt her.
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-3xl bg-[#131A26] border border-slate-800/90 divide-y divide-slate-800/80 overflow-hidden">
      {history.map((entry) => (
        <div
          key={entry.id}
          className="p-4 sm:px-5 flex items-center justify-between gap-4"
        >
          <div className="flex items-start gap-3 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400 mt-0.5">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-white truncate">
                {entry.jobTitle}
              </p>
              <p className="mt-0.5 text-xs text-slate-400">
                {formatDateNb(entry.approvedAt)}
              </p>
            </div>
          </div>

          <div className="text-right shrink-0">
            <p className="text-sm sm:text-base font-bold text-emerald-400 font-mono tabular-nums">
              +{formatNok(entry.earnedNok)}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}
