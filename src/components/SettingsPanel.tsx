import { ReactNode, useState } from 'react';
import { Lock, RotateCcw, Save } from 'lucide-react';
import { SavingsGoal, UserRole } from '../types';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsPanelProps {
  role: UserRole;
  goal: SavingsGoal;
  parentPin: string;
  cloudSyncNode?: ReactNode;
  canUnlockParent?: boolean;
  onUpdateGoal: (phoneModel: string, targetNok: number) => void;
  onUpdatePin: (newPin: string) => void;
  onResetDemoData: () => void;
  onRequestParentUnlock: () => void;
}

export function SettingsPanel({
  role,
  goal,
  parentPin,
  cloudSyncNode,
  canUnlockParent = true,
  onUpdateGoal,
  onUpdatePin,
  onResetDemoData,
  onRequestParentUnlock,
}: SettingsPanelProps) {
  const [phoneModel, setPhoneModel] = useState(goal.phoneModel);
  const [targetNok, setTargetNok] = useState(String(goal.targetNok));
  const [newPin, setNewPin] = useState(parentPin);
  const [savedNotice, setSavedNotice] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanModel = phoneModel.trim() || 'Nesten ny iPhone 13 / 14';
    const cleanTarget = Math.max(500, Math.round(Number(targetNok) || 5000));

    onUpdateGoal(cleanModel, cleanTarget);

    if (/^\d{4}$/.test(newPin)) {
      onUpdatePin(newPin);
    }

    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2400);
  };

  return (
    <div className="space-y-5">
      {cloudSyncNode}

      {role === 'teen' ? (
        canUnlockParent ? (
          <div className="rounded-3xl bg-[#131A26] border border-slate-800/90 p-6">
            <div className="flex items-start gap-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-800 text-slate-300">
                <Lock className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="flex-1">
                <h2 className="text-base font-bold text-white">
                  Sparemål og foreldre-innstillinger
                </h2>
                <p className="mt-1 text-sm text-slate-400 leading-relaxed">
                  Lås opp Forelder-visning med PIN-kode for å endre mobilmodell eller målpris.
                </p>
                <button
                  type="button"
                  onClick={onRequestParentUnlock}
                  className="mt-4 min-h-[48px] rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm px-5 transition-colors whitespace-nowrap shrink-0"
                >
                  Lås opp Forelder-visning
                </button>
              </div>
            </div>
          </div>
        ) : null
      ) : (
        <form
          onSubmit={handleSaveSettings}
          className="rounded-3xl bg-[#131A26] border border-slate-800/90 p-5 sm:p-6 space-y-5"
        >
          <div>
            <h2 className="text-base font-bold text-white">
              Sparemål og innstillinger
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Tilpass telefonmodell, målpris og PIN-kode for forelder-visning.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="settings-model"
                className="block text-xs font-medium text-slate-400 mb-1.5"
              >
                Mobilmodell
              </label>
              <input
                id="settings-model"
                type="text"
                required
                value={phoneModel}
                onChange={(e) => setPhoneModel(e.target.value)}
                className="w-full min-h-[48px] rounded-xl bg-[#0B0F17] border border-slate-700 px-3.5 text-sm text-white focus:outline-none focus:border-emerald-400"
              />
            </div>

            <div>
              <label
                htmlFor="settings-target"
                className="block text-xs font-medium text-slate-400 mb-1.5"
              >
                Målpris (kr)
              </label>
              <input
                id="settings-target"
                type="number"
                min={500}
                step={100}
                required
                value={targetNok}
                onChange={(e) => setTargetNok(e.target.value)}
                className="w-full min-h-[48px] rounded-xl bg-[#0B0F17] border border-slate-700 px-3.5 text-sm text-white font-mono tabular-nums focus:outline-none focus:border-emerald-400"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="settings-pin"
              className="block text-xs font-medium text-slate-400 mb-1.5"
            >
              PIN-kode for Forelder-visning (4 siffer)
            </label>
            <input
              id="settings-pin"
              type="text"
              inputMode="numeric"
              maxLength={4}
              pattern="\d{4}"
              value={newPin}
              onChange={(e) => setNewPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
              className="w-36 min-h-[48px] rounded-xl bg-[#0B0F17] border border-slate-700 px-3.5 text-sm text-white font-mono tracking-widest focus:outline-none focus:border-emerald-400"
            />
          </div>

          <div className="flex items-center gap-3 pt-1">
            <button
              type="submit"
              className="min-h-[48px] rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm px-6 inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0"
            >
              <Save className="h-4 w-4" aria-hidden="true" />
              Lagre innstillinger
            </button>

            {savedNotice && (
              <span role="status" className="text-xs font-semibold text-emerald-400">
                Lagret!
              </span>
            )}
          </div>
        </form>
      )}

      <PWAInstallButton />

      {/* Demo Data Reset Section */}
      <div className="rounded-3xl bg-[#131A26] border border-slate-800/90 p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-bold text-white">Tilbakestill demo-data</h3>
            <p className="mt-0.5 text-xs text-slate-400">
              Gjenopprett standard oppgaver, målpris (5 000 kr) og startsaldo i nettleseren.
            </p>
          </div>

          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="min-h-[48px] rounded-2xl bg-[#1B2434] hover:bg-slate-700/80 text-slate-200 font-semibold text-sm px-4 inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Tilbakestill demo-data
            </button>
          ) : (
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  onResetDemoData();
                  setConfirmReset(false);
                }}
                className="min-h-[48px] rounded-2xl bg-rose-500 hover:bg-rose-400 text-slate-950 font-bold text-sm px-4 transition-colors whitespace-nowrap shrink-0"
              >
                Bekreft tilbakestilling
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="min-h-[48px] rounded-2xl px-3 text-sm text-slate-400 hover:text-white"
              >
                Avbryt
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
