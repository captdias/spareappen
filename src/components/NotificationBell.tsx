import { useEffect, useRef, useState } from 'react';
import {
  Bell,
  CheckCheck,
  CheckCircle2,
  Clock,
  MessageSquareWarning,
  PlayCircle,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import { AppNotification } from '../types';
import { formatRelativeTimeNb } from '../utils/storage';

interface NotificationBellProps {
  notifications: AppNotification[];
  activePushBanner: AppNotification | null;
  onDismissBanner: () => void;
  onMarkAsRead: (id: string) => void;
  onMarkAllAsRead: () => void;
  onClearAll: () => void;
  onSimulatePush: () => void;
  onNotificationClick: (notification: AppNotification) => void;
}

export function NotificationBell({
  notifications,
  activePushBanner,
  onDismissBanner,
  onMarkAsRead,
  onMarkAllAsRead,
  onClearAll,
  onSimulatePush,
  onNotificationClick,
}: NotificationBellProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const unreadCount = notifications.filter((n) => !n.read).length;

  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleEscape);
    };
  }, [isOpen]);

  const renderNotificationIcon = (kind: AppNotification['kind']) => {
    switch (kind) {
      case 'started':
        return (
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-sky-500/15 text-sky-400">
            <PlayCircle className="h-4 w-4" aria-hidden="true" />
          </div>
        );
      case 'approved':
        return (
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
          </div>
        );
      case 'pending_approval':
        return (
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-400">
            <Clock className="h-4 w-4" aria-hidden="true" />
          </div>
        );
      case 'returned':
        return (
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-rose-500/15 text-rose-400">
            <MessageSquareWarning className="h-4 w-4" aria-hidden="true" />
          </div>
        );
    }
  };

  return (
    <>
      <div ref={containerRef} className="relative">
        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          aria-expanded={isOpen}
          aria-haspopup="dialog"
          aria-label={`Varsler (${unreadCount} uleste)`}
          className="relative min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-[#1B2434] hover:bg-slate-700/80 border border-slate-700/80 text-slate-200 transition-colors focus-visible:outline-2 focus-visible:outline-emerald-400"
        >
          <Bell className="h-4 w-4" aria-hidden="true" />
          {unreadCount > 0 && (
            <span className="absolute -top-1.5 -right-1.5 min-w-[20px] h-5 px-1 rounded-full bg-emerald-500 text-slate-950 text-[11px] font-mono font-bold tabular-nums flex items-center justify-center shadow-sm">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </button>

        {isOpen && (
          <div
            role="dialog"
            aria-label="Varslingssenter"
            className="fixed sm:absolute left-3 right-3 sm:left-auto sm:right-0 top-[70px] sm:top-full sm:mt-2 sm:w-[380px] z-50 rounded-3xl bg-[#131A26] border border-slate-700/80 shadow-2xl shadow-black/70 overflow-hidden"
          >
            {/* Header */}
            <div className="px-4 py-3.5 border-b border-slate-800/90 flex items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-white">Varsler</h2>
                <p className="text-[11px] text-slate-400 font-mono tabular-nums">
                  {unreadCount} uleste meldinger
                </p>
              </div>

              <div className="flex items-center gap-1">
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={onMarkAllAsRead}
                    className="min-h-[36px] px-2.5 rounded-lg text-xs font-medium text-emerald-400 hover:bg-emerald-500/10 inline-flex items-center gap-1 transition-colors whitespace-nowrap"
                  >
                    <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    Merk lest
                  </button>
                )}
                {notifications.length > 0 && (
                  <button
                    type="button"
                    onClick={onClearAll}
                    aria-label="Tøm varsler"
                    className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  aria-label="Lukk varsler"
                  className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Notification List */}
            <div className="max-h-[320px] overflow-y-auto divide-y divide-slate-800/70">
              {notifications.length === 0 ? (
                <div className="p-6 text-center">
                  <p className="text-sm font-semibold text-white">
                    Ingen varsler ennå
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    Her dukker meldinger opp når oppdrag sendes inn eller godkjennes.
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
                      setIsOpen(false);
                    }}
                    className={`w-full text-left p-3.5 flex items-start gap-3 transition-colors hover:bg-slate-800/40 ${
                      !item.read ? 'bg-emerald-500/[0.04]' : ''
                    }`}
                  >
                    {renderNotificationIcon(item.kind)}

                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <p
                          className={`text-xs font-semibold leading-snug ${
                            !item.read ? 'text-white' : 'text-slate-300'
                          }`}
                        >
                          {item.title}
                        </p>
                        {!item.read && (
                          <span
                            aria-label="Ulest"
                            className="mt-1 h-2 w-2 rounded-full bg-emerald-400 shrink-0"
                          />
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-slate-400 leading-relaxed">
                        {item.message}
                      </p>
                      <p className="mt-1 text-[11px] text-slate-500">
                        {formatRelativeTimeNb(item.createdAt)}
                      </p>
                    </div>
                  </button>
                ))
              )}
            </div>

            {/* Footer: Simulate Push Button */}
            <div className="p-3 border-t border-slate-800/90 bg-[#0B0F17]/60">
              <button
                type="button"
                onClick={onSimulatePush}
                className="w-full min-h-[42px] rounded-xl bg-[#1B2434] hover:bg-slate-700/80 text-slate-200 text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
              >
                <Send className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                Simuler push-varsling
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Simulated Push Notification Banner (Top Float) */}
      {activePushBanner && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-3 left-3 right-3 sm:left-auto sm:right-5 sm:w-[390px] z-50 animate-push-banner"
        >
          <div className="rounded-2xl bg-[#162030]/95 backdrop-blur-md border border-slate-700 p-3.5 shadow-2xl shadow-black/70 flex items-start gap-3">
            {renderNotificationIcon(activePushBanner.kind)}
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-medium text-slate-400">
                MobilMålet · Push-varsel
              </p>
              <p className="mt-0.5 text-xs font-bold text-white">
                {activePushBanner.title}
              </p>
              <p className="mt-0.5 text-xs text-slate-300 leading-snug">
                {activePushBanner.message}
              </p>
            </div>
            <button
              type="button"
              onClick={onDismissBanner}
              aria-label="Lukk push-varsel"
              className="min-h-[36px] min-w-[36px] -mr-1 -mt-1 flex items-center justify-center rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </>
  );
}
