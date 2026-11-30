import { useEffect, useState } from 'react';
import { Lock, X, Delete } from 'lucide-react';

interface PinModalProps {
  isOpen: boolean;
  expectedPin: string;
  onClose: () => void;
  onSuccess: () => void;
}

export function PinModal({ isOpen, expectedPin, onClose, onSuccess }: PinModalProps) {
  const [digits, setDigits] = useState('');
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setDigits('');
      setError(false);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
        return;
      }
      if (e.key === 'Backspace') {
        setDigits((prev) => prev.slice(0, -1));
        setError(false);
        return;
      }
      if (/^\d$/.test(e.key)) {
        handleDigitPress(e.key);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  });

  if (!isOpen) return null;

  const handleDigitPress = (digit: string) => {
    if (digits.length >= 4) return;
    const next = digits + digit;
    setDigits(next);
    setError(false);

    if (next.length === 4) {
      if (next === expectedPin) {
        onSuccess();
      } else {
        setError(true);
        window.setTimeout(() => {
          setDigits('');
        }, 420);
      }
    }
  };

  const handleBackspace = () => {
    setDigits((prev) => prev.slice(0, -1));
    setError(false);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pin-modal-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-0 sm:p-4"
    >
      <div className="w-full sm:max-w-sm rounded-t-3xl sm:rounded-3xl bg-[#131A26] border border-slate-800 p-6 shadow-2xl">
        <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-slate-700 sm:hidden" />

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
              <Lock className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 id="pin-modal-title" className="text-base font-bold text-white">
                Forelder-visning
              </h2>
              <p className="text-xs text-slate-400">Skriv inn 4-sifret PIN-kode</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Lukk"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* PIN Indicators */}
        <div
          className={`mt-6 flex items-center justify-center gap-4 ${error ? 'animate-pin-shake' : ''}`}
          aria-live="polite"
        >
          {[0, 1, 2, 3].map((idx) => {
            const filled = idx < digits.length;
            return (
              <div
                key={idx}
                className={`h-4 w-4 rounded-full border-2 transition-all duration-150 ${
                  error
                    ? 'border-rose-500 bg-rose-500'
                    : filled
                      ? 'border-emerald-400 bg-emerald-400 scale-110'
                      : 'border-slate-600 bg-transparent'
                }`}
              />
            );
          })}
        </div>

        <div className="mt-3 min-h-[20px] text-center">
          {error ? (
            <p className="text-xs font-medium text-rose-400">
              Feil PIN-kode. Prøv igjen.
            </p>
          ) : (
            <p className="text-xs text-slate-500">Standard PIN for demo: 1234</p>
          )}
        </div>

        {/* Touch Keypad */}
        <div className="mt-5 grid grid-cols-3 gap-2.5">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((num) => (
            <button
              key={num}
              type="button"
              onClick={() => handleDigitPress(num)}
              className="min-h-[54px] rounded-2xl bg-[#1B2434] hover:bg-slate-700/80 active:scale-[0.97] text-lg font-semibold text-white font-mono tabular-nums transition-all focus-visible:outline-2 focus-visible:outline-emerald-400"
            >
              {num}
            </button>
          ))}
          <button
            type="button"
            onClick={onClose}
            className="min-h-[54px] rounded-2xl text-sm font-medium text-slate-400 hover:text-white hover:bg-slate-800/60 transition-colors whitespace-nowrap shrink-0"
          >
            Avbryt
          </button>
          <button
            type="button"
            onClick={() => handleDigitPress('0')}
            className="min-h-[54px] rounded-2xl bg-[#1B2434] hover:bg-slate-700/80 active:scale-[0.97] text-lg font-semibold text-white font-mono tabular-nums transition-all focus-visible:outline-2 focus-visible:outline-emerald-400"
          >
            0
          </button>
          <button
            type="button"
            onClick={handleBackspace}
            aria-label="Slett siffer"
            className="min-h-[54px] flex items-center justify-center rounded-2xl text-slate-300 hover:text-white hover:bg-slate-800/60 active:scale-[0.97] transition-all"
          >
            <Delete className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
