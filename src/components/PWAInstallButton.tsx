import { useState } from 'react';
import { Download, PlusSquare, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  return (
    <div className="rounded-3xl bg-[#131A26] border border-slate-800/90 p-5 sm:p-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
            <Smartphone className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white">
              Lagre på iPhone Hjem-skjerm
            </h3>
            <p className="mt-0.5 text-xs text-slate-400 leading-relaxed">
              Åpne MobilMålet rett fra hjemskjermen som en vanlig app — uten App Store.
            </p>
          </div>
        </div>

        {isInstallable ? (
          <button
            type="button"
            onClick={install}
            className="min-h-[48px] rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm px-5 inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Installer app
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setShowIOSGuide(true)}
            className="min-h-[48px] rounded-2xl bg-[#1B2434] hover:bg-slate-700/80 text-slate-100 font-semibold text-sm px-4 inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0"
          >
            <Share className="h-4 w-4 text-emerald-400" aria-hidden="true" />
            {isIOS ? 'Legg til på Hjem-skjerm' : 'Slik lagrer du på iPhone'}
          </button>
        )}
      </div>

      {showIOSGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="ios-guide-title"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-0 sm:p-4"
        >
          <div className="w-full sm:max-w-sm rounded-t-3xl sm:rounded-3xl bg-[#131A26] border border-slate-800 p-6 shadow-2xl">
            <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-slate-700 sm:hidden" />

            <div className="flex items-center justify-between gap-2">
              <h4 id="ios-guide-title" className="text-base font-bold text-white">
                Lagre MobilMålet på iPhone
              </h4>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                aria-label="Lukk veiledning"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <ol className="mt-4 space-y-3 text-sm text-slate-300">
              <li className="flex items-start gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-400 text-xs font-mono font-bold">
                  1
                </span>
                <span>
                  Åpne denne siden i <strong className="text-white">Safari</strong> på iPhone.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-400 text-xs font-mono font-bold">
                  2
                </span>
                <span className="inline-flex flex-wrap items-center gap-1">
                  Trykk på <strong className="text-white inline-flex items-center gap-1"><Share className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" /> Del-knappen</strong> nederst i Safari.
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-400 text-xs font-mono font-bold">
                  3
                </span>
                <span className="inline-flex flex-wrap items-center gap-1">
                  Velg <strong className="text-white inline-flex items-center gap-1"><PlusSquare className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" /> Legg til på Hjem-skjerm</strong> og trykk <strong className="text-white">Legg til</strong>.
                </span>
              </li>
            </ol>

            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="mt-5 w-full min-h-[48px] rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm transition-colors"
            >
              Skjønner
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
