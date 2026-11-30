import { Pencil } from 'lucide-react';
import { SavingsGoal, UserRole } from '../types';
import { formatNok } from '../utils/storage';

interface SavingsDashboardProps {
  goal: SavingsGoal;
  role: UserRole;
  pendingCount: number;
  completedCount: number;
  onEditGoalClick: () => void;
}

export function SavingsDashboard({
  goal,
  role,
  pendingCount,
  completedCount,
  onEditGoalClick,
}: SavingsDashboardProps) {
  const totalPot = goal.earnedSelfNok;
  const rawProgress = goal.targetNok > 0 ? (totalPot / goal.targetNok) * 100 : 0;
  const progressPercent = Math.min(100, Math.max(0, Math.round(rawProgress)));
  const remaining = Math.max(0, goal.targetNok - totalPot);
  const goalReached = totalPot >= goal.targetNok;

  // CSS transform percentage from bottom: 100% = empty, 0% = full
  const visualFillPercent = totalPot > 0 ? Math.max(progressPercent, 5) : 0;
  const fillTranslateY = 100 - visualFillPercent;

  return (
    <section
      aria-label="Sparemål for ny mobil"
      className="rounded-3xl bg-[#131A26] border border-slate-800/90 p-5 sm:p-6 shadow-xl shadow-black/25"
    >
      {/* Top Row: Animated Phone Silhouette + Goal info */}
      <div className="flex items-center gap-5">
        {/* Phone Silhouette Progress Indicator */}
        <div
          className="relative shrink-0 select-none"
          aria-label={`Telefon-fremdrift: ${progressPercent} prosent fylt`}
        >
          {/* Side buttons for unmistakable iPhone silhouette */}
          <span
            aria-hidden="true"
            className="absolute -left-[3px] top-7 h-4 w-[3px] rounded-l-sm bg-slate-700"
          />
          <span
            aria-hidden="true"
            className="absolute -left-[3px] top-13 h-6 w-[3px] rounded-l-sm bg-slate-700"
          />
          <span
            aria-hidden="true"
            className="absolute -right-[3px] top-11 h-8 w-[3px] rounded-r-sm bg-slate-700"
          />

          {/* Outer Titanium Chassis */}
          <div className="relative h-36 w-[74px] sm:h-40 sm:w-[82px] rounded-[20px] bg-[#0B0F17] border-2 border-slate-600/80 p-1 shadow-inner shadow-black/80">
            {/* Inner OLED Screen Container */}
            <div className="relative h-full w-full overflow-hidden rounded-[14px] bg-[#0E1522] border border-slate-800/90 flex items-center justify-center">
              {/* Dynamic Island */}
              <div
                aria-hidden="true"
                className="absolute top-2 left-1/2 -translate-x-1/2 z-20 h-2 w-7 rounded-full bg-[#06090F] border border-slate-800/80"
              />

              {/* Bottom-to-Top Animated Color Fill Layer */}
              <div
                className="absolute inset-0 z-10 transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] will-change-transform"
                style={{ transform: `translateY(${fillTranslateY}%)` }}
              >
                {/* Animated wave crest along top surface of the fill */}
                {visualFillPercent > 0 && visualFillPercent < 100 && (
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 200 18"
                    preserveAspectRatio="none"
                    className="absolute -top-[9px] left-0 h-[10px] w-[200%] animate-phone-wave"
                  >
                    <path
                      d="M0 9 Q 25 1, 50 9 T 100 9 T 150 9 T 200 9 L 200 18 L 0 18 Z"
                      fill="#34D399"
                    />
                  </svg>
                )}

                {/* Main gradient fill inside the phone */}
                <div className="h-full w-full bg-gradient-to-t from-emerald-600 via-emerald-500 to-teal-400 opacity-90" />
              </div>

              {/* Percentage Readout Inside Phone Screen */}
              <div className="relative z-20 text-center px-1">
                <span
                  className={`block text-base sm:text-lg font-extrabold font-mono tabular-nums tracking-tight drop-shadow-sm ${
                    visualFillPercent >= 48 ? 'text-slate-950' : 'text-white'
                  }`}
                >
                  {progressPercent}%
                </span>
                <span
                  className={`block text-[9px] font-semibold tracking-wide ${
                    visualFillPercent >= 42 ? 'text-slate-900/80' : 'text-slate-400'
                  }`}
                >
                  {goalReached ? 'KLAR' : 'FYLT'}
                </span>
              </div>

              {/* Bottom Home Indicator Bar */}
              <div
                aria-hidden="true"
                className="absolute bottom-1.5 left-1/2 -translate-x-1/2 z-20 h-[3px] w-7 rounded-full bg-white/30"
              />
            </div>
          </div>
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-xs font-medium text-slate-400 tracking-wide">
                Sparemål
              </p>
              <h1 className="mt-0.5 text-lg sm:text-xl font-bold text-white tracking-tight text-balance">
                {goal.phoneModel}
              </h1>
            </div>
            {role === 'parent' && (
              <button
                type="button"
                onClick={onEditGoalClick}
                aria-label="Rediger sparemål"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-400 hover:text-white hover:bg-slate-800/80 transition-colors focus-visible:outline-2 focus-visible:outline-emerald-400 shrink-0"
              >
                <Pencil className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="mt-2.5 flex items-baseline gap-2 flex-wrap">
            <span className="text-2xl sm:text-3xl font-extrabold text-white font-mono tabular-nums tracking-tight">
              {formatNok(totalPot)}
            </span>
            <span className="text-sm text-slate-400 font-mono tabular-nums">
              av {formatNok(goal.targetNok)}
            </span>
          </div>

          <p className={`mt-1.5 text-xs font-medium ${goalReached ? 'text-emerald-400' : 'text-slate-400'}`}>
            {goalReached
              ? 'Målet er nådd — klar for ny mobil'
              : `Gjenstår ${formatNok(remaining)} til full telefon`}
          </p>
        </div>
      </div>

      {/* Linear Progress Bar */}
      <div className="mt-5">
        <div
          role="progressbar"
          aria-valuenow={progressPercent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Fremdrift mot sparemålet"
          className="h-3 w-full overflow-hidden rounded-full bg-[#0B0F17] border border-slate-800/80 p-0.5"
        >
          <div
            className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-700 ease-out"
            style={{ width: `${Math.max(progressPercent, totalPot > 0 ? 4 : 0)}%` }}
          />
        </div>

        <div className="mt-1.5 flex justify-between text-[11px] font-mono tabular-nums text-slate-500">
          <span>0 kr</span>
          <span>50%</span>
          <span>{formatNok(goal.targetNok)}</span>
        </div>
      </div>

      {/* Savings Summary */}
      <div className="mt-5 pt-5 border-t border-slate-800/80 grid grid-cols-2 gap-4">
        <div>
          <p className="text-xs text-slate-400">Opptjent totalt</p>
          <p className="mt-1 text-base sm:text-lg font-bold text-emerald-400 font-mono tabular-nums">
            {formatNok(totalPot)}
          </p>
        </div>

        <div className="text-right">
          <p className="text-xs text-slate-400">Gjenstår til mål</p>
          <p className="mt-1 text-base sm:text-lg font-extrabold text-white font-mono tabular-nums">
            {formatNok(remaining)}
          </p>
        </div>
      </div>

      {/* Unboxed Summary Footer */}
      <div className="mt-4 pt-3.5 border-t border-slate-800/80 flex items-center justify-between text-xs text-slate-400">
        <span className="tabular-nums">
          {completedCount} {completedCount === 1 ? 'oppdrag fullført' : 'oppdrag fullført'}
        </span>
        <span aria-hidden="true">·</span>
        <span className={`tabular-nums ${pendingCount > 0 ? 'text-amber-400 font-medium' : ''}`}>
          {pendingCount} til godkjenning
        </span>
      </div>
    </section>
  );
}
