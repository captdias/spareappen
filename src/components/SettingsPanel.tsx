import { ReactNode, useEffect, useState } from 'react';
import { Info, Lock, RotateCcw, Save, Trash2 } from 'lucide-react';
import { SavingsGoal, UserRole } from '../types';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsPanelProps {
  role: UserRole;
  goal: SavingsGoal;
  parentPin: string;
  cloudSyncNode?: ReactNode;
  canUnlockParent?: boolean;
  canManageData?: boolean;
  syncError?: string | null;
  onUpdateSettings: (
    phoneModel: string,
    targetNok: number,
    newPin?: string
  ) => Promise<boolean>;
  onClearAllData: () => Promise<boolean>;
  onResetDemoData: () => Promise<boolean>;
  onRequestParentUnlock: () => void;
}

export function SettingsPanel({
  role,
  goal,
  parentPin,
  cloudSyncNode,
  canUnlockParent = true,
  canManageData = true,
  syncError = null,
  onUpdateSettings,
  onClearAllData,
  onResetDemoData,
  onRequestParentUnlock,
}: SettingsPanelProps) {
  const [phoneModel, setPhoneModel] = useState(goal.phoneModel);
  const [targetNok, setTargetNok] = useState(String(goal.targetNok));
  const [newPin, setNewPin] = useState(parentPin);
  const [savingSettings, setSavingSettings] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [settingsError, setSettingsError] = useState<string | null>(null);
  const [dataActionMode, setDataActionMode] = useState<'none' | 'clear' | 'reset'>('none');
  const [busyDataAction, setBusyDataAction] = useState(false);
  const [dataStatusMessage, setDataStatusMessage] = useState<string | null>(null);
  const [dataErrorMessage, setDataErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    setPhoneModel(goal.phoneModel);
    setTargetNok(String(goal.targetNok));
  }, [goal.phoneModel, goal.targetNok]);

  useEffect(() => {
    setNewPin(parentPin);
  }, [parentPin]);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSettingsError(null);
    setSavedNotice(false);

    const cleanModel = phoneModel.trim().slice(0, 80) || 'Nesten ny iPhone 13 / 14';
    const parsedTarget = Number(targetNok.replace(/\s+/g, '').replace(',', '.'));
    if (!Number.isFinite(parsedTarget) || parsedTarget < 100 || parsedTarget > 100000) {
      setSettingsError('Skriv inn en målpris mellom 100 kr og 100 000 kr.');
      return;
    }

    const cleanTarget = Math.round(parsedTarget);
    const validPin = /^\d{4}$/.test(newPin) ? newPin : undefined;

    setSavingSettings(true);
    const ok = await onUpdateSettings(cleanModel, cleanTarget, validPin);
    setSavingSettings(false);

    if (ok) {
      setSavedNotice(true);
      window.setTimeout(() => setSavedNotice(false), 2600);
    } else {
      setSettingsError('Kunne ikke lagre til nettskyen. Sjekk internettforbindelsen eller prøv igjen.');
    }
  };

  const handleConfirmClear = async () => {
    setDataErrorMessage(null);
    setBusyDataAction(true);
    const ok = await onClearAllData();
    setBusyDataAction(false);
    setDataActionMode('none');

    if (ok) {
      setDataStatusMessage('Demo-data og saldo er fjernet. Dere starter nå med 0 kr.');
      window.setTimeout(() => setDataStatusMessage(null), 3500);
    } else {
      setDataErrorMessage('Kunne ikke fjerne data fra nettskyen. Prøv igjen.');
    }
  };

  const handleConfirmReset = async () => {
    setDataErrorMessage(null);
    setBusyDataAction(true);
    const ok = await onResetDemoData();
    setBusyDataAction(false);
    setDataActionMode('none');

    if (ok) {
      setDataStatusMessage('Eksempeloppgaver og demo-data er gjenopprettet.');
      window.setTimeout(() => setDataStatusMessage(null), 3500);
    } else {
      setDataErrorMessage('Kunne ikke gjenopprette demo-data i nettskyen. Prøv igjen.');
    }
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
                  Lås opp Forelder-visning med PIN-kode (standard: 1234) for å endre mobilmodell eller målpris.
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
        ) : (
          <div className="rounded-3xl bg-[#131A26] border border-slate-800/90 p-5 flex items-start gap-3">
            <Info className="h-5 w-5 text-slate-400 shrink-0 mt-0.5" aria-hidden="true" />
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Du er koblet til familien som ungdom. Sparemål, målpris og sletting av oppgaver styres fra forelderens Google-konto.
            </p>
          </div>
        )
      ) : (
        <form
          onSubmit={handleSaveSettings}
          noValidate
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
                maxLength={80}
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
                inputMode="numeric"
                min={100}
                max={100000}
                step={1}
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
              value={newPin}
              onChange={(e) => setNewPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
              className="w-36 min-h-[48px] rounded-xl bg-[#0B0F17] border border-slate-700 px-3.5 text-sm text-white font-mono tracking-widest focus:outline-none focus:border-emerald-400"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="submit"
              disabled={savingSettings}
              className="min-h-[48px] rounded-2xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-slate-950 font-bold text-sm px-6 inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0"
            >
              <Save className="h-4 w-4" aria-hidden="true" />
              {savingSettings ? 'Lagrer...' : 'Lagre innstillinger'}
            </button>

            {savedNotice && (
              <span role="status" className="text-xs font-semibold text-emerald-400">
                Sparemål lagret!
              </span>
            )}
          </div>

          {(settingsError || syncError) && (
            <p role="alert" className="text-xs font-medium text-rose-400">
              {settingsError || syncError}
            </p>
          )}
        </form>
      )}

      <PWAInstallButton />

      {/* Clear / Reset Data Section (Parent or Local Mode) */}
      {canManageData && (
        <div className="rounded-3xl bg-[#131A26] border border-slate-800/90 p-5 sm:p-6 space-y-4">
          <div>
            <h3 className="text-sm font-bold text-white">
              Fjern demo-data eller start på nytt
            </h3>
            <p className="mt-0.5 text-xs text-slate-400 leading-relaxed">
              Fjern alle eksempeloppgaver, historikk, varsler og startsaldoen (200 kr) slik at dere starter helt fra 0 kr med deres egne oppgaver.
            </p>
          </div>

          {dataActionMode === 'none' ? (
            <div className="flex flex-col sm:flex-row gap-2.5">
              <button
                type="button"
                disabled={busyDataAction}
                onClick={() => setDataActionMode('clear')}
                className="flex-1 min-h-[48px] rounded-2xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/35 text-rose-300 font-bold text-sm px-4 inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                Fjern demo-data (0 kr)
              </button>

              <button
                type="button"
                disabled={busyDataAction}
                onClick={() => setDataActionMode('reset')}
                className="min-h-[48px] rounded-2xl bg-[#1B2434] hover:bg-slate-700/80 text-slate-200 font-semibold text-sm px-4 inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                Gjenopprett demo-data
              </button>
            </div>
          ) : dataActionMode === 'clear' ? (
            <div className="rounded-2xl bg-rose-500/10 border border-rose-500/30 p-4 space-y-3">
              <p className="text-xs font-medium text-rose-200 leading-relaxed">
                Dette fjerner alle oppgaver, historikk, varsler og setter opptjent beløp til 0 kr (sparemålet beholdes). Vil du fortsette?
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={busyDataAction}
                  onClick={handleConfirmClear}
                  className="min-h-[46px] rounded-xl bg-rose-500 hover:bg-rose-400 disabled:opacity-60 text-slate-950 font-bold text-sm px-4 transition-colors whitespace-nowrap shrink-0"
                >
                  {busyDataAction ? 'Fjerner...' : 'Ja, fjern alt (start på 0 kr)'}
                </button>
                <button
                  type="button"
                  disabled={busyDataAction}
                  onClick={() => setDataActionMode('none')}
                  className="min-h-[46px] rounded-xl px-4 text-sm text-slate-300 hover:text-white hover:bg-slate-800 transition-colors"
                >
                  Avbryt
                </button>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl bg-[#0B0F17] border border-slate-800 p-4 space-y-3">
              <p className="text-xs font-medium text-slate-300 leading-relaxed">
                Dette legger inn de 4 eksempeloppgavene og 200 kr i demo-saldo på nytt.
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={busyDataAction}
                  onClick={handleConfirmReset}
                  className="min-h-[46px] rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-slate-950 font-bold text-sm px-4 transition-colors whitespace-nowrap shrink-0"
                >
                  {busyDataAction ? 'Gjenoppretter...' : 'Bekreft demo-data'}
                </button>
                <button
                  type="button"
                  disabled={busyDataAction}
                  onClick={() => setDataActionMode('none')}
                  className="min-h-[46px] rounded-xl px-4 text-sm text-slate-300 hover:text-white hover:bg-slate-800 transition-colors"
                >
                  Avbryt
                </button>
              </div>
            </div>
          )}

          {dataStatusMessage && (
            <p role="status" className="text-xs font-semibold text-emerald-400">
              {dataStatusMessage}
            </p>
          )}
          {(dataErrorMessage || syncError) && (
            <p role="alert" className="text-xs font-medium text-rose-400">
              {dataErrorMessage || syncError}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
