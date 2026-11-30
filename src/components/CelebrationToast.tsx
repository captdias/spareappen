import { CheckCircle2, X } from 'lucide-react';
import { CelebrationData } from '../types';
import { formatNok } from '../utils/storage';

interface CelebrationToastProps {
  celebration: CelebrationData | null;
  onDismiss: () => void;
}

export function CelebrationToast({ celebration, onDismiss }: CelebrationToastProps) {
  if (!celebration) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 lg:bottom-6 right-4 left-4 sm:left-auto sm:w-[400px] z-50 animate-celebrate"
    >
      <div className="rounded-2xl bg-[#132620] border border-emerald-500/40 p-4 shadow-2xl shadow-emerald-950/60">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500 text-slate-950">
            <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
          </div>

          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold text-white">
              Utbetalt til sparepotten
            </p>
            <p className="mt-0.5 text-xs text-emerald-200/90 truncate">
              {celebration.jobTitle}
            </p>
            <p className="mt-1.5 text-xs font-mono tabular-nums text-emerald-300 font-semibold">
              +{formatNok(celebration.earnedNok)} lagt til i sparepotten
            </p>
          </div>

          <button
            type="button"
            onClick={onDismiss}
            aria-label="Lukk melding"
            className="min-h-[40px] min-w-[40px] -mr-1 -mt-1 flex items-center justify-center rounded-xl text-emerald-300/70 hover:text-white hover:bg-emerald-500/20 transition-colors"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
