import { useState } from 'react';
import {
  AlarmClock,
  AlertCircle,
  Bell,
  BellRing,
  CalendarCheck2,
  CheckCheck,
  CheckCircle2,
  ClipboardList,
  Clock,
  MessageSquareWarning,
  PlayCircle,
  Send,
  Smartphone,
  Trash2,
} from 'lucide-react';
import { AppNotification } from '../types';
import { formatRelativeTimeNb } from '../utils/storage';
import {
  isIosSafariNotStandalone,
  playNotificationChime,
  showSystemNotification,
  unlockNotificationAudio,
} from '../utils/notifications';

interface NotificationsViewProps {
  notifications: AppNotification[];
  onMarkAsRead: (id: string) => void;
  onMarkAllAsRead: () => void;
  onClearAll: () => void;
  onSimulatePush: () => void;
  onNotificationClick: (notification: AppNotification) => void;
}

export function renderNotificationKindIcon(kind: AppNotification['kind']) {
  switch (kind) {
    case 'new_jobs':
      return (
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
          <ClipboardList className="h-4 w-4" aria-hidden="true" />
        </div>
      );
    case 'selected':
      return (
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
          <CalendarCheck2 className="h-4 w-4" aria-hidden="true" />
        </div>
      );
    case 'reminder':
      return (
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-400">
          <AlarmClock className="h-4 w-4" aria-hidden="true" />
        </div>
      );
    case 'started':
      return (
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-500/15 text-sky-400">
          <PlayCircle className="h-4 w-4" aria-hidden="true" />
        </div>
      );
    case 'approved':
      return (
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
        </div>
      );
    case 'pending_approval':
      return (
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-400">
          <Clock className="h-4 w-4" aria-hidden="true" />
        </div>
      );
    case 'returned':
      return (
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-500/15 text-rose-400">
          <MessageSquareWarning className="h-4 w-4" aria-hidden="true" />
        </div>
      );
  }
}

export function NotificationsView({
  notifications,
  onMarkAsRead,
  onMarkAllAsRead,
  onClearAll,
  onSimulatePush,
  onNotificationClick,
}: NotificationsViewProps) {
  const [browserPermission, setBrowserPermission] = useState<
    NotificationPermission | 'unsupported'
  >(() =>
    typeof window !== 'undefined' && 'Notification' in window
      ? window.Notification.permission
      : 'unsupported'
  );
  const [permissionFeedback, setPermissionFeedback] = useState<string | null>(
    null
  );

  const unreadCount = notifications.filter((n) => !n.read).length;
  const iosNeedsHomeScreen = isIosSafariNotStandalone();

  const handleRequestPermission = async () => {
    // Unlock audio synchronously inside click gesture before async permission prompt
    unlockNotificationAudio();

    if (typeof window === 'undefined' || !('Notification' in window)) {
      setBrowserPermission('unsupported');
      void playNotificationChime();
      return;
    }

    try {
      const result = await window.Notification.requestPermission();
      setBrowserPermission(result);
      if (result === 'granted') {
        const chimePlayed = await playNotificationChime();
        const delivered = await showSystemNotification(
          'MobilMålet',
          'Systemvarsler er nå aktivert! Du får pling og varsel når oppgaver velges, varsles eller godkjennes.',
          'mobilmalet-welcome'
        );
        setPermissionFeedback(
          delivered || chimePlayed
            ? 'Test-pling sendt (sjekk at medievolum er på).'
            : 'Systemvarsler aktivert i nettleseren.'
        );
      } else if (result === 'denied') {
        setPermissionFeedback(
          'Varsler ble avslått. Du kan åpne dem igjen i telefonens innstillinger.'
        );
      }
    } catch {
      setPermissionFeedback(
        'Kunne ikke be om varslingstilgang i denne nettleseren.'
      );
    }
  };

  const handleTestPushAndSound = () => {
    onSimulatePush();
  };

  return (
    <div className="space-y-4">
      {/* Action Header Card */}
      <section className="rounded-3xl bg-[#131A26] border border-slate-800/90 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-bold text-white">
              Varslingsinnboks
            </p>
            <p className="text-xs text-slate-400 font-mono tabular-nums mt-0.5">
              {unreadCount} uleste · {notifications.length} totalt
            </p>
          </div>

          <div className="flex items-center gap-2">
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={onMarkAllAsRead}
                className="min-h-[44px] px-3.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
              >
                <CheckCheck className="h-4 w-4" aria-hidden="true" />
                Merk alle lest
              </button>
            )}
            {notifications.length > 0 && (
              <button
                type="button"
                onClick={onClearAll}
                className="min-h-[44px] px-3.5 rounded-xl bg-[#1B2434] hover:bg-rose-500/15 text-slate-300 hover:text-rose-300 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                Tøm
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          {browserPermission === 'default' && (
            <button
              type="button"
              onClick={handleRequestPermission}
              className="flex-1 min-h-[46px] px-4 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs sm:text-sm inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0"
            >
              <BellRing className="h-4 w-4" aria-hidden="true" />
              Aktiver systemvarsler på telefonen
            </button>
          )}
          {browserPermission === 'granted' && (
            <div className="flex-1 min-h-[44px] px-3.5 py-2 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 text-emerald-300 text-xs font-medium inline-flex items-center gap-2">
              <BellRing className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                Systemvarsler er aktivert
                {permissionFeedback ? ` · ${permissionFeedback}` : ''}
              </span>
            </div>
          )}
          {browserPermission === 'denied' && (
            <div className="flex-1 min-h-[44px] px-3.5 py-2.5 rounded-2xl bg-rose-500/10 border border-rose-500/25 text-rose-200 text-xs leading-relaxed flex items-start gap-2">
              <AlertCircle className="h-4 w-4 text-rose-400 shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                Systemvarsler er blokkert. Gå til Innstillinger → MobilMålet / Safari → Varsler for å slå dem på.
              </span>
            </div>
          )}
          {browserPermission === 'unsupported' && (
            <div className="flex-1 min-h-[44px] px-3.5 py-2.5 rounded-2xl bg-amber-500/10 border border-amber-500/25 text-amber-200 text-xs leading-relaxed flex items-start gap-2">
              <Smartphone className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                {iosNeedsHomeScreen
                  ? 'På iPhone må du først trykke Del → «Legg til på Hjem-skjerm» og åpne appen derfra for å slå på systemvarsler.'
                  : 'Nettleseren støtter ikke systemvarsler. Du får likevel varsler inne i appen.'}
              </span>
            </div>
          )}

          <button
            type="button"
            onClick={handleTestPushAndSound}
            className="min-h-[46px] px-4 rounded-2xl bg-[#1B2434] hover:bg-slate-700/80 text-slate-200 text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0"
          >
            <Send className="h-4 w-4 text-emerald-400" aria-hidden="true" />
            Test varsel og pling
          </button>
        </div>

        <p className="text-[11px] text-slate-400 leading-relaxed">
          Når systemvarsler er på, får du pling og varsel når appen er åpen eller installert på Hjem-skjermen (sjekk at medievolum ikke står på 0). For garantert låseskjerm-varsel selv om appen er helt lukket, trykk «iPhone-varsel (.ics)» på valgte oppgaver.
        </p>
      </section>

      {/* Notification List */}
      <section
        aria-label="Alle varsler"
        className="rounded-3xl bg-[#131A26] border border-slate-800/90 overflow-hidden divide-y divide-slate-800/80"
      >
        {notifications.length === 0 ? (
          <div className="p-8 text-center">
            <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-800/80 text-slate-400">
              <Bell className="h-5 w-5" aria-hidden="true" />
            </div>
            <p className="text-sm font-semibold text-white">Ingen varsler ennå</p>
            <p className="mt-1 text-xs text-slate-400 max-w-sm mx-auto leading-relaxed">
              Her får dere varsler når nye oppgaver legges ut, når oppgaver velges, når de skal utføres, og når de godkjennes.
            </p>
          </div>
        ) : (
          notifications.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onMarkAsRead(item.id);
                onNotificationClick(item);
              }}
              className={`w-full min-h-[68px] text-left p-4 flex items-start gap-3.5 transition-colors hover:bg-slate-800/40 active:bg-slate-800/60 ${
                !item.read ? 'bg-emerald-500/[0.05]' : ''
              }`}
            >
              {renderNotificationKindIcon(item.kind)}

              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <p
                    className={`text-sm font-semibold leading-snug ${
                      !item.read ? 'text-white' : 'text-slate-300'
                    }`}
                  >
                    {item.title}
                  </p>
                  {!item.read && (
                    <span
                      aria-label="Ulest"
                      className="mt-1.5 h-2.5 w-2.5 rounded-full bg-emerald-400 shrink-0"
                    />
                  )}
                </div>
                <p className="mt-1 text-xs sm:text-sm text-slate-300 leading-relaxed">
                  {item.message}
                </p>
                <p className="mt-1.5 text-[11px] text-slate-500">
                  {formatRelativeTimeNb(item.createdAt)} · Trykk for å åpne
                </p>
              </div>
            </button>
          ))
        )}
      </section>
    </div>
  );
}
