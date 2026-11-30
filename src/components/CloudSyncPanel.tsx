import { useState } from 'react';
import { User } from 'firebase/auth';
import {
  Check,
  Cloud,
  Copy,
  LogIn,
  LogOut,
  Users,
  UserPlus,
} from 'lucide-react';
import { FamilyWorkspaceSnapshot } from '../services/familySync';

interface CloudSyncPanelProps {
  user: User | null;
  authLoading: boolean;
  family: FamilyWorkspaceSnapshot | null;
  syncError: string | null;
  busyAction: boolean;
  onSignInGoogle: () => void;
  onSignOut: () => void;
  onCreateFamily: () => void;
  onJoinFamily: (code: string) => Promise<string | null>;
  onLeaveFamily: () => void;
  compactBannerOnly?: boolean;
}

export function CloudSyncPanel({
  user,
  authLoading,
  family,
  syncError,
  busyAction,
  onSignInGoogle,
  onSignOut,
  onCreateFamily,
  onJoinFamily,
  onLeaveFamily,
  compactBannerOnly = false,
}: CloudSyncPanelProps) {
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [joinError, setJoinError] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  const handleCopyCode = async () => {
    if (!family?.joinCode) return;
    try {
      await navigator.clipboard.writeText(family.joinCode);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 2200);
    } catch {
      // Clipboard fallback ignored
    }
  };

  const handleJoinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setJoinError(null);
    const err = await onJoinFamily(joinCodeInput);
    if (err) {
      setJoinError(err);
    } else {
      setJoinCodeInput('');
    }
  };

  if (authLoading) {
    return null;
  }

  // Compact banner shown above workspace when cloud sync isn't connected yet
  if (compactBannerOnly) {
    if (user && family) {
      return null;
    }

    return (
      <div className="rounded-3xl bg-[#131A26] border border-emerald-500/30 p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
              <Cloud className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white">
                {!user
                  ? 'Skysynkronisering mellom forelder og iPhone'
                  : 'Koble sammen familiens telefoner'}
              </h2>
              <p className="mt-0.5 text-xs text-slate-400 leading-relaxed">
                {!user
                  ? 'Logg inn med Google for å synkronisere oppgaver, godkjenning og sparepott mellom dere i sanntid.'
                  : 'Opprett en familiekonto hvis du er forelder, eller skriv inn familiekoden fra forelderens telefon.'}
              </p>
            </div>
          </div>

          {!user && (
            <button
              type="button"
              disabled={busyAction}
              onClick={onSignInGoogle}
              className="min-h-[46px] rounded-2xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-slate-950 font-bold text-sm px-5 inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0"
            >
              <LogIn className="h-4 w-4" aria-hidden="true" />
              Logg inn med Google
            </button>
          )}
        </div>

        {user && !family && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <button
              type="button"
              disabled={busyAction}
              onClick={onCreateFamily}
              className="min-h-[48px] rounded-2xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-slate-950 font-bold text-sm px-4 inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
            >
              <Users className="h-4 w-4" aria-hidden="true" />
              Forelder: Opprett familierom
            </button>

            <form onSubmit={handleJoinSubmit} className="flex gap-2">
              <input
                type="text"
                maxLength={6}
                value={joinCodeInput}
                onChange={(e) =>
                  setJoinCodeInput(
                    e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '')
                  )
                }
                placeholder="Familiekode (6 tegn)"
                aria-label="Familiekode"
                className="flex-1 min-w-0 min-h-[48px] rounded-2xl bg-[#0B0F17] border border-slate-700 px-3.5 text-sm text-white font-mono tracking-widest uppercase placeholder:normal-case placeholder:tracking-normal placeholder:text-slate-500 focus:outline-none focus:border-emerald-400"
              />
              <button
                type="submit"
                disabled={busyAction || joinCodeInput.length < 6}
                className="min-h-[48px] rounded-2xl bg-[#1B2434] hover:bg-slate-700 disabled:opacity-50 text-white font-semibold text-sm px-4 inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
              >
                <UserPlus className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                Bli med
              </button>
            </form>
          </div>
        )}

        {(joinError || syncError) && (
          <p role="alert" className="text-xs font-medium text-rose-400">
            {joinError || syncError}
          </p>
        )}
      </div>
    );
  }

  // Full Settings View
  return (
    <div className="rounded-3xl bg-[#131A26] border border-slate-800/90 p-5 sm:p-6 space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
            <Cloud className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white">
              Skysynkronisering &amp; familie-deling
            </h3>
            <p className="mt-0.5 text-xs text-slate-400">
              {user
                ? `Logget inn som ${user.displayName || user.email}`
                : 'Ikke logget inn — lagrer kun lokalt på denne enheten.'}
            </p>
          </div>
        </div>

        {user && (
          <button
            type="button"
            onClick={onSignOut}
            className="min-h-[40px] rounded-xl bg-[#1B2434] hover:bg-slate-700 text-slate-300 text-xs font-semibold px-3 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            Logg ut
          </button>
        )}
      </div>

      {!user ? (
        <button
          type="button"
          disabled={busyAction}
          onClick={onSignInGoogle}
          className="w-full min-h-[48px] rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm px-5 inline-flex items-center justify-center gap-2 transition-colors"
        >
          <LogIn className="h-4 w-4" aria-hidden="true" />
          Logg inn med Google for skysynkronisering
        </button>
      ) : family ? (
        <div className="rounded-2xl bg-[#0B0F17] border border-slate-800 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs text-slate-400">
                Del denne koden med ungdommens iPhone
              </p>
              <p className="mt-0.5 text-xl font-extrabold font-mono tracking-[0.22em] text-emerald-400">
                {family.joinCode}
              </p>
            </div>

            <button
              type="button"
              onClick={handleCopyCode}
              className="min-h-[44px] rounded-xl bg-[#1B2434] hover:bg-slate-700 text-slate-100 text-xs font-semibold px-4 inline-flex items-center gap-2 transition-colors whitespace-nowrap"
            >
              {copiedCode ? (
                <>
                  <Check className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                  Kopiert!
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" aria-hidden="true" />
                  Kopier kode
                </>
              )}
            </button>
          </div>

          <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between gap-3 text-xs text-slate-400">
            <span className="tabular-nums">
              {family.memberUids.length}{' '}
              {family.memberUids.length === 1 ? 'konto tilkoblet' : 'kontoer tilkoblet'}
            </span>
            <button
              type="button"
              onClick={onLeaveFamily}
              className="text-slate-400 hover:text-rose-400 font-medium transition-colors"
            >
              Bytt familie
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <button
            type="button"
            disabled={busyAction}
            onClick={onCreateFamily}
            className="w-full min-h-[48px] rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm px-5 inline-flex items-center justify-center gap-2 transition-colors"
          >
            <Users className="h-4 w-4" aria-hidden="true" />
            Forelder: Opprett nytt familierom
          </button>

          <form onSubmit={handleJoinSubmit} className="flex gap-2">
            <input
              type="text"
              maxLength={6}
              value={joinCodeInput}
              onChange={(e) =>
                setJoinCodeInput(
                  e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '')
                )
              }
              placeholder="Skriv inn 6-tegns familiekode"
              aria-label="Familiekode"
              className="flex-1 min-w-0 min-h-[48px] rounded-2xl bg-[#0B0F17] border border-slate-700 px-3.5 text-sm text-white font-mono tracking-widest uppercase placeholder:normal-case placeholder:tracking-normal placeholder:text-slate-500 focus:outline-none focus:border-emerald-400"
            />
            <button
              type="submit"
              disabled={busyAction || joinCodeInput.length < 6}
              className="min-h-[48px] rounded-2xl bg-[#1B2434] hover:bg-slate-700 disabled:opacity-50 text-white font-semibold text-sm px-4 whitespace-nowrap shrink-0"
            >
              Bli med
            </button>
          </form>
        </div>
      )}

      {(joinError || syncError) && (
        <p role="alert" className="text-xs font-medium text-rose-400">
          {joinError || syncError}
        </p>
      )}
    </div>
  );
}
