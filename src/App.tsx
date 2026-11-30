import { useEffect, useMemo, useRef, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import {
  BadgeCheck,
  Bell,
  CalendarClock,
  CheckSquare,
  ClipboardList,
  Cloud,
  History,
  Lock,
  SlidersHorizontal,
  UserCheck,
  X,
} from 'lucide-react';
import { auth, googleProvider } from './firebase';
import {
  createFamilyWorkspace,
  ensureUserProfile,
  FamilyWorkspaceSnapshot,
  joinFamilyByCode,
  leaveFamilyWorkspace,
  subscribeToFamilyWorkspace,
  updateFamilyAsParent,
  updateFamilyAsTeen,
} from './services/familySync';
import {
  AppNotification,
  AppState,
  CelebrationData,
  Job,
  MainTab,
  NotificationKind,
  UserRole,
} from './types';
import {
  createPresetScheduleIso,
  formatNok,
  formatScheduledTimeNb,
  generateId,
  loadAppState,
  resetAppState,
  saveAppState,
  toLocalDateTimeInputValue,
} from './utils/storage';
import { createDefaultState } from './data/defaultData';
import { SavingsDashboard } from './components/SavingsDashboard';
import { JobCard } from './components/JobCard';
import { ParentJobManager } from './components/ParentJobManager';
import { HistoryList } from './components/HistoryList';
import { SettingsPanel } from './components/SettingsPanel';
import { PinModal } from './components/PinModal';
import { CelebrationToast } from './components/CelebrationToast';
import { NotificationBell } from './components/NotificationBell';
import { NotificationsView } from './components/NotificationsView';
import { CloudSyncPanel } from './components/CloudSyncPanel';
import {
  installAudioUnlockListeners,
  playNotificationChime,
  showSystemNotification,
} from './utils/notifications';

export default function App() {
  const [state, setState] = useState<AppState>(() => loadAppState());
  const [role, setRole] = useState<UserRole>('teen');
  const [activeTab, setActiveTab] = useState<MainTab>('board');
  const [isPinModalOpen, setIsPinModalOpen] = useState(false);
  const [editingJob, setEditingJob] = useState<Job | null>(null);
  const [celebration, setCelebration] = useState<CelebrationData | null>(null);
  const [activePushBanner, setActivePushBanner] =
    useState<AppNotification | null>(null);

  // Teen multi-select & scheduling state
  const [selectedJobIds, setSelectedJobIds] = useState<string[]>([]);
  const [schedulePreset, setSchedulePreset] = useState<
    'today' | 'tomorrow' | 'weekend' | 'custom'
  >('today');
  const [customScheduleInput, setCustomScheduleInput] = useState(() =>
    toLocalDateTimeInputValue(createPresetScheduleIso('today'))
  );

  // Firebase Auth & Realtime Family Sync State
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [activeFamilyId, setActiveFamilyId] = useState<string>('');
  const [familySnapshot, setFamilySnapshot] =
    useState<FamilyWorkspaceSnapshot | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [busyCloudAction, setBusyCloudAction] = useState(false);

  const stateRef = useRef(state);
  stateRef.current = state;

  const lastSeenNotifIdRef = useRef<string | null>(null);
  const lastEarnedRef = useRef<number | null>(null);
  const isInitialSnapshotRef = useRef(true);
  const triggeredRemindersRef = useRef<Set<string>>(new Set());

  const isCloudConnected = Boolean(user && familySnapshot);
  const isCloudOwner = Boolean(
    user && familySnapshot && user.uid === familySnapshot.ownerUid
  );
  const canUnlockParent = !isCloudConnected || isCloudOwner;
  const canManageData = isCloudConnected ? isCloudOwner : true;

  // Unlock mobile/Safari audio on first user interaction
  useEffect(() => {
    return installAudioUnlockListeners();
  }, []);

  // Save local fallback state only when not using cloud workspace
  useEffect(() => {
    if (!isCloudConnected) {
      saveAppState(state);
    }
  }, [state, isCloudConnected]);

  // Listen to Firebase Auth state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setSyncError(null);

      if (!nextUser) {
        setActiveFamilyId('');
        setFamilySnapshot(null);
        setAuthLoading(false);
        isInitialSnapshotRef.current = true;
        return;
      }

      try {
        const famId = await ensureUserProfile(nextUser);
        setActiveFamilyId(famId);
      } catch {
        setSyncError('Kunne ikke laste brukerprofil fra nettskyen.');
      } finally {
        setAuthLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  // Subscribe to shared family document in Firestore when activeFamilyId is present
  useEffect(() => {
    if (!user || !activeFamilyId) {
      setFamilySnapshot(null);
      isInitialSnapshotRef.current = true;
      return;
    }

    isInitialSnapshotRef.current = true;
    const unsubscribe = subscribeToFamilyWorkspace(
      activeFamilyId,
      (snapshot) => {
        if (!snapshot) {
          setFamilySnapshot(null);
          return;
        }

        setFamilySnapshot(snapshot);
        stateRef.current = snapshot.state;
        setState(snapshot.state);

        // Role alignment for separate devices
        if (user.uid !== snapshot.ownerUid) {
          setRole('teen');
          setActiveTab((prev) => (prev === 'approvals' ? 'board' : prev));
        }

        // Detect newly arrived remote notifications & approvals
        const newestNotif = snapshot.state.notifications[0];
        if (isInitialSnapshotRef.current) {
          isInitialSnapshotRef.current = false;
          lastSeenNotifIdRef.current = newestNotif?.id ?? null;
          lastEarnedRef.current = snapshot.state.goal.earnedSelfNok;
          if (user.uid === snapshot.ownerUid) {
            setRole('parent');
            setActiveTab('approvals');
          }
          return;
        }

        if (
          newestNotif &&
          newestNotif.id !== lastSeenNotifIdRef.current &&
          !newestNotif.read
        ) {
          lastSeenNotifIdRef.current = newestNotif.id;
          setActivePushBanner(newestNotif);
          void playNotificationChime();
          void showSystemNotification(
            newestNotif.title,
            newestNotif.message,
            newestNotif.id
          );
        }

        if (
          lastEarnedRef.current !== null &&
          snapshot.state.goal.earnedSelfNok > lastEarnedRef.current
        ) {
          const delta = snapshot.state.goal.earnedSelfNok - lastEarnedRef.current;
          const latestHist = snapshot.state.history[0];
          setCelebration({
            id: generateId('cel'),
            jobTitle: latestHist?.jobTitle ?? 'Godkjent oppdrag',
            earnedNok: delta,
          });
        }
        lastEarnedRef.current = snapshot.state.goal.earnedSelfNok;
      },
      (err) => {
        console.error(err);
        setSyncError('Mistet forbindelsen med skysynkroniseringen.');
      }
    );

    return () => unsubscribe();
  }, [user, activeFamilyId]);

  useEffect(() => {
    if (!celebration) return;
    const timer = window.setTimeout(() => setCelebration(null), 4500);
    return () => window.clearTimeout(timer);
  }, [celebration]);

  useEffect(() => {
    if (!activePushBanner) return;
    const timer = window.setTimeout(() => setActivePushBanner(null), 4500);
    return () => window.clearTimeout(timer);
  }, [activePushBanner]);

  const commitState = async (
    updater: (prev: AppState) => AppState,
    mutationScope: 'parent' | 'teen'
  ): Promise<boolean> => {
    const nextState = updater(stateRef.current);
    stateRef.current = nextState;
    setState(nextState);

    if (isCloudConnected && familySnapshot) {
      try {
        setSyncError(null);
        if (isCloudOwner && mutationScope === 'parent') {
          await updateFamilyAsParent(familySnapshot.id, nextState);
        } else {
          await updateFamilyAsTeen(
            familySnapshot.id,
            nextState.jobs,
            nextState.notifications
          );
        }
        return true;
      } catch (err) {
        console.error(err);
        setSyncError('Kunne ikke lagre endringen til nettskyen.');
        return false;
      }
    }

    saveAppState(nextState);
    return true;
  };

  const buildNotification = (
    kind: NotificationKind,
    title: string,
    message: string
  ): AppNotification => ({
    id: generateId('notif'),
    kind,
    title,
    message,
    createdAt: new Date().toISOString(),
    read: false,
  });

  const availableJobs = useMemo(
    () => state.jobs.filter((j) => j.status === 'available'),
    [state.jobs]
  );

  const plannedJobs = useMemo(
    () => state.jobs.filter((j) => j.status === 'planned'),
    [state.jobs]
  );

  const teenActiveJobs = useMemo(
    () => state.jobs.filter((j) => j.status === 'active'),
    [state.jobs]
  );

  const pendingJobs = useMemo(
    () => state.jobs.filter((j) => j.status === 'pending'),
    [state.jobs]
  );

  const completedWeeklyCount = useMemo(
    () =>
      state.jobs.filter((j) => j.isWeeklyRecurring && j.status === 'completed')
        .length,
    [state.jobs]
  );

  const unreadNotificationsCount = useMemo(
    () => state.notifications.filter((n) => !n.read).length,
    [state.notifications]
  );

  const selectedAvailableJobs = useMemo(
    () =>
      availableJobs.filter((job) => selectedJobIds.includes(job.id)),
    [availableJobs, selectedJobIds]
  );

  const selectedTotalNok = useMemo(
    () =>
      selectedAvailableJobs.reduce((sum, job) => sum + job.payoutNok, 0),
    [selectedAvailableJobs]
  );

  // Keep selectedJobIds clean if jobs change remotely or get removed
  useEffect(() => {
    setSelectedJobIds((prev) =>
      prev.filter((id) => availableJobs.some((j) => j.id === id))
    );
  }, [availableJobs]);

  // Scheduled execution reminder checker (runs immediately & every 15 seconds)
  useEffect(() => {
    const shouldCheckReminders = isCloudConnected
      ? !isCloudOwner
      : role === 'teen';
    if (!shouldCheckReminders) return;

    const checkDueReminders = () => {
      const now = Date.now();
      const dueJobs = state.jobs.filter(
        (job) =>
          job.status === 'planned' &&
          !job.reminderSent &&
          job.scheduledFor &&
          new Date(job.scheduledFor).getTime() <= now &&
          !triggeredRemindersRef.current.has(job.id)
      );

      if (dueJobs.length === 0) return;

      dueJobs.forEach((job) => triggeredRemindersRef.current.add(job.id));

      const titles = dueJobs.map((j) => j.title).join(', ');
      const notif = buildNotification(
        'reminder',
        dueJobs.length === 1
          ? 'Påminnelse: Tid for oppgave'
          : `Påminnelse: Tid for ${dueJobs.length} oppgaver`,
        `${titles} skal utføres nå. Trykk for å starte og åpne sjekklisten.`
      );

      lastSeenNotifIdRef.current = notif.id;
      setActivePushBanner(notif);
      void playNotificationChime();
      void showSystemNotification(notif.title, notif.message, notif.id);

      const dueSet = new Set(dueJobs.map((j) => j.id));
      void commitState(
        (prev) => ({
          ...prev,
          jobs: prev.jobs.map((job) =>
            dueSet.has(job.id) ? { ...job, reminderSent: true } : job
          ),
          notifications: [notif, ...prev.notifications].slice(0, 25),
        }),
        'teen'
      );
    };

    checkDueReminders();
    const interval = window.setInterval(checkDueReminders, 15000);
    return () => window.clearInterval(interval);
  }, [state.jobs, role, isCloudConnected, isCloudOwner]);

  // Cloud Auth & Family Handlers
  const handleSignInGoogle = async () => {
    setBusyCloudAction(true);
    setSyncError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch {
      setSyncError('Google-innlogging ble avbrutt eller blokkert.');
    } finally {
      setBusyCloudAction(false);
    }
  };

  const handleSignOut = async () => {
    setBusyCloudAction(true);
    try {
      await signOut(auth);
      setRole('teen');
      setActiveTab('board');
    } finally {
      setBusyCloudAction(false);
    }
  };

  const handleCreateFamily = async () => {
    if (!user) return;
    setBusyCloudAction(true);
    setSyncError(null);
    try {
      const { familyId } = await createFamilyWorkspace(user, state);
      setActiveFamilyId(familyId);
      setRole('parent');
      setActiveTab('approvals');
    } catch {
      setSyncError('Kunne ikke opprette familierom.');
    } finally {
      setBusyCloudAction(false);
    }
  };

  const handleJoinFamily = async (code: string): Promise<string | null> => {
    if (!user) return 'Du må logge inn med Google først.';
    setBusyCloudAction(true);
    setSyncError(null);
    try {
      const result = await joinFamilyByCode(user, code);
      if (!result.ok || !result.familyId) {
        return result.errorMessage ?? 'Kunne ikke koble til familien.';
      }
      setActiveFamilyId(result.familyId);
      setRole('teen');
      setActiveTab('board');
      return null;
    } catch {
      return 'Kunne ikke koble til familien akkurat nå.';
    } finally {
      setBusyCloudAction(false);
    }
  };

  const handleLeaveFamily = async () => {
    if (!user) return;
    setBusyCloudAction(true);
    try {
      await leaveFamilyWorkspace(user);
      setActiveFamilyId('');
      setFamilySnapshot(null);
      setState(loadAppState());
      setRole('teen');
      setActiveTab('board');
    } finally {
      setBusyCloudAction(false);
    }
  };

  const handleSwitchRoleClick = () => {
    if (!canUnlockParent) {
      setActiveTab('settings');
      return;
    }

    if (role === 'teen') {
      if (isCloudOwner) {
        setRole('parent');
        if (activeTab !== 'settings') {
          setActiveTab('approvals');
        }
      } else {
        setIsPinModalOpen(true);
      }
    } else {
      setRole('teen');
      setEditingJob(null);
      if (activeTab === 'approvals') {
        setActiveTab('board');
      }
    }
  };

  const handlePinSuccess = () => {
    setIsPinModalOpen(false);
    setRole('parent');
    if (activeTab !== 'settings') {
      setActiveTab('approvals');
    }
  };

  // Teen Actions
  const handleToggleSelectJob = (jobId: string) => {
    setSelectedJobIds((prev) =>
      prev.includes(jobId) ? prev.filter((id) => id !== jobId) : [...prev, jobId]
    );
  };

  const getEffectiveScheduleIso = (): string => {
    if (schedulePreset === 'custom' && customScheduleInput) {
      const parsed = new Date(customScheduleInput);
      if (!Number.isNaN(parsed.getTime())) {
        return parsed.toISOString();
      }
    }
    return createPresetScheduleIso(
      schedulePreset === 'custom' ? 'today' : schedulePreset
    );
  };

  const handleConfirmSelectedJobs = () => {
    if (selectedAvailableJobs.length === 0) return;

    const scheduledIso = getEffectiveScheduleIso();
    const selectedSet = new Set(selectedAvailableJobs.map((j) => j.id));
    const titles = selectedAvailableJobs.map((j) => j.title).join(', ');
    const notif = buildNotification(
      'selected',
      selectedAvailableJobs.length === 1
        ? 'Ungdom har valgt oppgave'
        : `Ungdom har valgt ${selectedAvailableJobs.length} oppgaver`,
      `${titles} (${formatNok(selectedTotalNok)}) · Planlagt ${formatScheduledTimeNb(scheduledIso)}`
    );

    lastSeenNotifIdRef.current = notif.id;
    setActivePushBanner(notif);

    const nowIso = new Date().toISOString();
    selectedAvailableJobs.forEach((j) =>
      triggeredRemindersRef.current.delete(j.id)
    );

    void commitState(
      (prev) => ({
        ...prev,
        jobs: prev.jobs.map((job) =>
          selectedSet.has(job.id)
            ? {
                ...job,
                status: 'planned',
                claimedAt: nowIso,
                scheduledFor: scheduledIso,
                reminderSent: false,
                parentComment: undefined,
                checklist: job.checklist.map((c) => ({ ...c, checked: false })),
              }
            : job
        ),
        notifications: [notif, ...prev.notifications].slice(0, 25),
      }),
      'teen'
    );

    setSelectedJobIds([]);
    setActiveTab('mine');
  };

  const handleStartPlannedJob = (jobId: string) => {
    const targetJob = state.jobs.find((j) => j.id === jobId);
    const notif = targetJob
      ? buildNotification(
          'started',
          'Oppgave startet',
          `${targetJob.title} (${formatNok(targetJob.payoutNok)}) er startet av ungdommen.`
        )
      : null;

    if (notif) {
      lastSeenNotifIdRef.current = notif.id;
    }

    void commitState(
      (prev) => ({
        ...prev,
        jobs: prev.jobs.map((job) =>
          job.id === jobId
            ? {
                ...job,
                status: 'active',
                claimedAt: new Date().toISOString(),
                parentComment: undefined,
                checklist: job.checklist.map((c) => ({ ...c, checked: false })),
              }
            : job
        ),
        notifications: notif
          ? [notif, ...prev.notifications].slice(0, 25)
          : prev.notifications,
      }),
      'teen'
    );
  };

  const handleRescheduleJob = (jobId: string, scheduledIso: string) => {
    triggeredRemindersRef.current.delete(jobId);
    void commitState(
      (prev) => ({
        ...prev,
        jobs: prev.jobs.map((job) =>
          job.id === jobId
            ? {
                ...job,
                scheduledFor: scheduledIso,
                reminderSent: false,
              }
            : job
        ),
      }),
      'teen'
    );
  };

  const handleClaimJob = (jobId: string) => {
    const targetJob = state.jobs.find((j) => j.id === jobId);
    const notif = targetJob
      ? buildNotification(
          'started',
          'Oppgave startet',
          `${targetJob.title} (${formatNok(targetJob.payoutNok)}) er tatt av ungdommen.`
        )
      : null;

    if (notif) {
      lastSeenNotifIdRef.current = notif.id;
      setActivePushBanner(notif);
    }

    void commitState(
      (prev) => ({
        ...prev,
        jobs: prev.jobs.map((job) =>
          job.id === jobId
            ? {
                ...job,
                status: 'active',
                claimedAt: new Date().toISOString(),
                parentComment: undefined,
                checklist: job.checklist.map((c) => ({ ...c, checked: false })),
              }
            : job
        ),
        notifications: notif
          ? [notif, ...prev.notifications].slice(0, 25)
          : prev.notifications,
      }),
      'teen'
    );
    setActiveTab('mine');
  };

  const handleReleaseJob = (jobId: string) => {
    triggeredRemindersRef.current.delete(jobId);
    void commitState(
      (prev) => ({
        ...prev,
        jobs: prev.jobs.map((job) =>
          job.id === jobId
            ? {
                ...job,
                status: 'available',
                claimedAt: undefined,
                scheduledFor: undefined,
                reminderSent: undefined,
                parentComment: undefined,
                checklist: job.checklist.map((c) => ({ ...c, checked: false })),
              }
            : job
        ),
      }),
      'teen'
    );
  };

  const handleToggleChecklist = (jobId: string, itemId: string) => {
    void commitState(
      (prev) => ({
        ...prev,
        jobs: prev.jobs.map((job) =>
          job.id === jobId
            ? {
                ...job,
                checklist: job.checklist.map((item) =>
                  item.id === itemId ? { ...item, checked: !item.checked } : item
                ),
              }
            : job
        ),
      }),
      'teen'
    );
  };

  const handleSubmitForApproval = (jobId: string) => {
    const targetJob = state.jobs.find((j) => j.id === jobId);
    const notif = targetJob
      ? buildNotification(
          'pending_approval',
          'Oppgave venter på godkjenning',
          `${targetJob.title} (${formatNok(targetJob.payoutNok)}) er sendt inn for sjekk.`
        )
      : null;

    if (notif) {
      lastSeenNotifIdRef.current = notif.id;
      setActivePushBanner(notif);
    }

    void commitState(
      (prev) => ({
        ...prev,
        jobs: prev.jobs.map((job) =>
          job.id === jobId
            ? {
                ...job,
                status: 'pending',
                submittedAt: new Date().toISOString(),
                parentComment: undefined,
              }
            : job
        ),
        notifications: notif
          ? [notif, ...prev.notifications].slice(0, 25)
          : prev.notifications,
      }),
      'teen'
    );
  };

  // Parent Actions
  const handleApproveJob = (jobId: string) => {
    const targetJob = state.jobs.find((j) => j.id === jobId);
    if (!targetJob) return;

    const earnedNok = targetJob.payoutNok;
    const notif = buildNotification(
      'approved',
      'Oppgave er godkjent og penger lagt til i potten',
      `${targetJob.title}: +${formatNok(earnedNok)} lagt til i sparepotten.`
    );

    lastSeenNotifIdRef.current = notif.id;
    lastEarnedRef.current = state.goal.earnedSelfNok + earnedNok;
    setActivePushBanner(notif);
    setCelebration({
      id: generateId('cel'),
      jobTitle: targetJob.title,
      earnedNok,
    });

    void commitState((prev) => {
      const updatedJobs = targetJob.isWeeklyRecurring
        ? prev.jobs.map((j) =>
            j.id === jobId
              ? {
                  ...j,
                  status: 'completed' as const,
                  checklist: j.checklist.map((c) => ({ ...c, checked: false })),
                }
              : j
          )
        : prev.jobs.filter((j) => j.id !== jobId);

      return {
        ...prev,
        goal: {
          ...prev.goal,
          earnedSelfNok: prev.goal.earnedSelfNok + earnedNok,
        },
        jobs: updatedJobs,
        history: [
          {
            id: generateId('hist'),
            jobTitle: targetJob.title,
            earnedNok,
            approvedAt: new Date().toISOString(),
          },
          ...prev.history,
        ],
        notifications: [notif, ...prev.notifications].slice(0, 25),
      };
    }, 'parent');
  };

  const handleReturnWithComment = (jobId: string, comment: string) => {
    const targetJob = state.jobs.find((j) => j.id === jobId);
    const notif = targetJob
      ? buildNotification(
          'returned',
          'Tilbakemelding på oppgave',
          `${targetJob.title}: «${comment}»`
        )
      : null;

    if (notif) {
      lastSeenNotifIdRef.current = notif.id;
      setActivePushBanner(notif);
    }

    void commitState(
      (prev) => ({
        ...prev,
        jobs: prev.jobs.map((job) =>
          job.id === jobId
            ? {
                ...job,
                status: 'active',
                parentComment: comment,
              }
            : job
        ),
        notifications: notif
          ? [notif, ...prev.notifications].slice(0, 25)
          : prev.notifications,
      }),
      'parent'
    );
  };

  const handleSaveJob = (jobPayload: Job) => {
    const isNewJob = !stateRef.current.jobs.some((j) => j.id === jobPayload.id);
    const notif = isNewJob
      ? buildNotification(
          'new_jobs',
          'Nytt oppdrag å velge',
          `${jobPayload.title} (${formatNok(jobPayload.payoutNok)}) er lagt ut på tavlen.`
        )
      : null;

    if (notif) {
      lastSeenNotifIdRef.current = notif.id;
    }

    void commitState((prev) => {
      const exists = prev.jobs.some((j) => j.id === jobPayload.id);
      return {
        ...prev,
        jobs: exists
          ? prev.jobs.map((j) => (j.id === jobPayload.id ? jobPayload : j))
          : [jobPayload, ...prev.jobs].slice(0, 40),
        notifications: notif
          ? [notif, ...prev.notifications].slice(0, 25)
          : prev.notifications,
      };
    }, 'parent');
    setEditingJob(null);
  };

  const handlePublishTemplates = (newJobs: Job[]) => {
    if (newJobs.length === 0) return;

    const totalNok = newJobs.reduce((sum, job) => sum + job.payoutNok, 0);
    const titlesPreview =
      newJobs
        .slice(0, 3)
        .map((job) => job.title)
        .join(', ') + (newJobs.length > 3 ? ` +${newJobs.length - 3} til` : '');

    const notif = buildNotification(
      'new_jobs',
      newJobs.length === 1
        ? 'Nytt oppdrag å velge'
        : `${newJobs.length} nye oppdrag å velge`,
      newJobs.length === 1
        ? `${newJobs[0].title} (${formatNok(newJobs[0].payoutNok)}) er lagt ut på tavlen.`
        : `${titlesPreview} (${formatNok(totalNok)} totalt) er lagt ut på tavlen.`
    );

    lastSeenNotifIdRef.current = notif.id;

    void commitState(
      (prev) => ({
        ...prev,
        jobs: [...newJobs, ...prev.jobs].slice(0, 40),
        notifications: [notif, ...prev.notifications].slice(0, 25),
      }),
      'parent'
    );
  };

  const handleDeleteJob = (jobId: string) => {
    void commitState(
      (prev) => ({
        ...prev,
        jobs: prev.jobs.filter((j) => j.id !== jobId),
      }),
      'parent'
    );
  };

  const handleResetWeeklyJobs = () => {
    const resetJobs = stateRef.current.jobs.filter(
      (job) => job.isWeeklyRecurring && job.status === 'completed'
    );
    if (resetJobs.length === 0) return;

    const notif = buildNotification(
      'new_jobs',
      resetJobs.length === 1
        ? 'Ukesoppdrag klart igjen'
        : `${resetJobs.length} ukesoppdrag klare igjen`,
      resetJobs.length === 1
        ? `${resetJobs[0].title} (${formatNok(resetJobs[0].payoutNok)}) kan velges på nytt.`
        : `${resetJobs.length} ukentlige oppdrag er åpnet for en ny uke på tavlen.`
    );

    lastSeenNotifIdRef.current = notif.id;

    void commitState(
      (prev) => ({
        ...prev,
        jobs: prev.jobs.map((job) =>
          job.isWeeklyRecurring && job.status === 'completed'
            ? {
                ...job,
                status: 'available',
                claimedAt: undefined,
                scheduledFor: undefined,
                reminderSent: undefined,
                submittedAt: undefined,
                parentComment: undefined,
                checklist: job.checklist.map((c) => ({ ...c, checked: false })),
              }
            : job
        ),
        notifications: [notif, ...prev.notifications].slice(0, 25),
      }),
      'parent'
    );
  };

  const handleUpdateSettings = async (
    phoneModel: string,
    targetNok: number,
    newPin?: string
  ): Promise<boolean> => {
    return commitState(
      (prev) => ({
        ...prev,
        parentPin: newPin ?? prev.parentPin,
        goal: {
          ...prev.goal,
          phoneModel,
          targetNok,
        },
      }),
      'parent'
    );
  };

  const handleClearAllData = async (): Promise<boolean> => {
    if (isCloudConnected && !isCloudOwner) return false;

    triggeredRemindersRef.current.clear();
    lastSeenNotifIdRef.current = null;
    lastEarnedRef.current = 0;
    setSelectedJobIds([]);
    setEditingJob(null);
    setCelebration(null);
    setActivePushBanner(null);

    return commitState(
      (prev) => ({
        ...prev,
        goal: {
          ...prev.goal,
          earnedSelfNok: 0,
        },
        jobs: [],
        history: [],
        notifications: [],
      }),
      'parent'
    );
  };

  const handleResetDemoData = async (): Promise<boolean> => {
    if (isCloudConnected && !isCloudOwner) return false;

    const fresh = createDefaultState();
    triggeredRemindersRef.current.clear();
    lastSeenNotifIdRef.current = fresh.notifications[0]?.id ?? null;
    lastEarnedRef.current = fresh.goal.earnedSelfNok;
    setSelectedJobIds([]);
    setEditingJob(null);
    setCelebration(null);
    setActivePushBanner(null);

    if (isCloudConnected) {
      return commitState(() => fresh, 'parent');
    }

    const localFresh = resetAppState();
    stateRef.current = localFresh;
    setState(localFresh);
    return true;
  };

  const handleMarkNotificationRead = (id: string) => {
    void commitState(
      (prev) => ({
        ...prev,
        notifications: prev.notifications.map((n) =>
          n.id === id ? { ...n, read: true } : n
        ),
      }),
      isCloudOwner ? 'parent' : 'teen'
    );
  };

  const handleMarkAllNotificationsRead = () => {
    void commitState(
      (prev) => ({
        ...prev,
        notifications: prev.notifications.map((n) => ({ ...n, read: true })),
      }),
      isCloudOwner ? 'parent' : 'teen'
    );
  };

  const handleClearNotifications = () => {
    void commitState(
      (prev) => ({
        ...prev,
        notifications: [],
      }),
      isCloudOwner ? 'parent' : 'teen'
    );
  };

  const handleSimulatePush = () => {
    const mod = state.notifications.length % 4;
    let notif: AppNotification;
    if (mod === 0) {
      const sampleJob = availableJobs[0];
      notif = buildNotification(
        'selected',
        'Ungdom har valgt oppgave',
        sampleJob
          ? `${sampleJob.title} (${formatNok(sampleJob.payoutNok)}) · Planlagt I dag kl. 17:00`
          : 'Støvsuge stue og gang (100 kr) · Planlagt I dag kl. 17:00'
      );
    } else if (mod === 1) {
      const sampleJob = plannedJobs[0] ?? availableJobs[0];
      notif = buildNotification(
        'reminder',
        'Påminnelse: Tid for oppgave',
        sampleJob
          ? `${sampleJob.title} skal utføres nå. Trykk for å starte og åpne sjekklisten.`
          : 'Lage middag til familien skal utføres nå. Trykk for å starte og åpne sjekklisten.'
      );
    } else if (mod === 2) {
      const sampleJob = pendingJobs[0] ?? availableJobs[0];
      notif = buildNotification(
        'pending_approval',
        'Oppgave venter på godkjenning',
        sampleJob
          ? `${sampleJob.title} (${formatNok(sampleJob.payoutNok)}) venter på sjekk fra forelder.`
          : 'Et nytt husoppdrag er sendt inn og venter på godkjenning.'
      );
    } else {
      notif = buildNotification(
        'approved',
        'Oppgave er godkjent og penger lagt til i potten',
        'Lage middag til familien: +150 kr lagt til i sparepotten.'
      );
    }

    lastSeenNotifIdRef.current = notif.id;
    setActivePushBanner(notif);
    void playNotificationChime();
    void showSystemNotification(notif.title, notif.message, notif.id);
    void commitState(
      (prev) => ({
        ...prev,
        notifications: [notif, ...prev.notifications].slice(0, 25),
      }),
      isCloudOwner ? 'parent' : 'teen'
    );
  };

  const handleNotificationClick = (notification: AppNotification) => {
    if (notification.kind === 'new_jobs') {
      setActiveTab('board');
    } else if (notification.kind === 'reminder') {
      setActiveTab(role === 'teen' ? 'mine' : 'approvals');
    } else if (
      notification.kind === 'selected' ||
      notification.kind === 'pending_approval' ||
      notification.kind === 'started'
    ) {
      if (role === 'parent') {
        setActiveTab('approvals');
      } else if (notification.kind === 'selected') {
        setActiveTab('mine');
      } else if (canUnlockParent) {
        setIsPinModalOpen(true);
      } else {
        setActiveTab('mine');
      }
    } else if (notification.kind === 'approved') {
      setActiveTab('history');
    } else if (notification.kind === 'returned') {
      setActiveTab(role === 'teen' ? 'mine' : 'approvals');
    }
  };

  const navItems: { id: MainTab; label: string; mobileLabel: string; count?: number }[] =
    role === 'teen'
      ? [
          {
            id: 'board',
            label: 'Ledige oppdrag',
            mobileLabel: 'Ledige',
            count: availableJobs.length,
          },
          {
            id: 'mine',
            label: 'Mine oppdrag',
            mobileLabel: 'Mine',
            count: plannedJobs.length + teenActiveJobs.length + pendingJobs.length,
          },
          {
            id: 'notifications',
            label: 'Varsler',
            mobileLabel: 'Varsler',
            count: unreadNotificationsCount,
          },
          {
            id: 'history',
            label: 'Historikk',
            mobileLabel: 'Historikk',
          },
          {
            id: 'settings',
            label: 'Innstillinger',
            mobileLabel: 'Valg',
          },
        ]
      : [
          {
            id: 'approvals',
            label: 'Godkjenning',
            mobileLabel: 'Godkjenn',
            count: pendingJobs.length,
          },
          {
            id: 'board',
            label: 'Oppdrag',
            mobileLabel: 'Oppdrag',
            count: availableJobs.length,
          },
          {
            id: 'notifications',
            label: 'Varsler',
            mobileLabel: 'Varsler',
            count: unreadNotificationsCount,
          },
          {
            id: 'history',
            label: 'Historikk',
            mobileLabel: 'Historikk',
          },
          {
            id: 'settings',
            label: 'Innstillinger',
            mobileLabel: 'Valg',
          },
        ];

  const renderMobileIcon = (id: MainTab) => {
    switch (id) {
      case 'board':
        return <ClipboardList className="h-5 w-5" aria-hidden="true" />;
      case 'mine':
        return <CheckSquare className="h-5 w-5" aria-hidden="true" />;
      case 'approvals':
        return <BadgeCheck className="h-5 w-5" aria-hidden="true" />;
      case 'notifications':
        return <Bell className="h-5 w-5" aria-hidden="true" />;
      case 'history':
        return <History className="h-5 w-5" aria-hidden="true" />;
      case 'settings':
        return <SlidersHorizontal className="h-5 w-5" aria-hidden="true" />;
    }
  };

  const hasMultiSelectTray =
    role === 'teen' && activeTab === 'board' && selectedAvailableJobs.length > 0;

  return (
    <div
      className={`min-h-screen bg-[#0B0F17] text-slate-100 lg:pb-12 ${
        hasMultiSelectTray ? 'pb-60' : 'pb-24'
      }`}
    >
      {/* Top Bar Contract: Brand wordmark — Nav links — 1 Primary Action */}
      <header className="border-b border-slate-800/80 bg-[#0B0F17]/95">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab(role === 'parent' ? 'approvals' : 'board');
            }}
            className="text-lg font-extrabold tracking-tight text-white whitespace-nowrap shrink-0"
          >
            MobilMålet
          </a>

          <nav
            aria-label="Hovednavigasjon"
            className="hidden lg:flex items-center gap-6 text-sm font-medium"
          >
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`py-2 whitespace-nowrap shrink-0 transition-colors border-b-2 ${
                    active
                      ? 'text-white border-emerald-400'
                      : 'text-slate-400 border-transparent hover:text-slate-200'
                  }`}
                >
                  {item.label}
                  {typeof item.count === 'number' && item.count > 0 && (
                    <span className="ml-1.5 font-mono tabular-nums text-xs text-emerald-400">
                      ({item.count})
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <NotificationBell
              notifications={state.notifications}
              activePushBanner={activePushBanner}
              onDismissBanner={() => setActivePushBanner(null)}
              onMarkAsRead={handleMarkNotificationRead}
              onMarkAllAsRead={handleMarkAllNotificationsRead}
              onClearAll={handleClearNotifications}
              onSimulatePush={handleSimulatePush}
              onNotificationClick={handleNotificationClick}
            />

            <button
              type="button"
              onClick={handleSwitchRoleClick}
              className={`min-h-[44px] px-3.5 sm:px-4 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-emerald-400 ${
                !canUnlockParent
                  ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/40 hover:bg-emerald-500/25'
                  : role === 'parent'
                    ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/40 hover:bg-emerald-500/25'
                    : 'bg-[#1B2434] text-slate-100 hover:bg-slate-700/80 border border-slate-700/80'
              }`}
            >
              {!canUnlockParent ? (
                <>
                  <Cloud className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                  <span className="hidden sm:inline">Skysynk aktiv</span>
                  <span className="sm:hidden">Synket</span>
                </>
              ) : role === 'teen' ? (
                <>
                  <Lock className="h-4 w-4 text-slate-400" aria-hidden="true" />
                  <span className="hidden sm:inline">Forelder-visning</span>
                  <span className="sm:hidden">Forelder</span>
                </>
              ) : (
                <>
                  <UserCheck className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                  <span className="hidden sm:inline">Ungdom-visning</span>
                  <span className="sm:hidden">Ungdom</span>
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main id="top" className="max-w-6xl mx-auto px-4 sm:px-6 pt-6 sm:pt-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* Left Column: Savings Goal Dashboard */}
          <div className="lg:col-span-5 lg:sticky lg:top-6 space-y-4">
            <SavingsDashboard
              goal={state.goal}
              role={role}
              pendingCount={pendingJobs.length}
              completedCount={state.history.length}
              onEditGoalClick={() => setActiveTab('settings')}
            />
          </div>

          {/* Right Column: Active Workspace */}
          <div className="lg:col-span-7 space-y-6">
            {/* Compact Cloud Sync Onboarding Banner (hides once connected to family) */}
            {activeTab !== 'settings' && (
              <CloudSyncPanel
                compactBannerOnly
                user={user}
                authLoading={authLoading}
                family={familySnapshot}
                syncError={syncError}
                busyAction={busyCloudAction}
                onSignInGoogle={handleSignInGoogle}
                onSignOut={handleSignOut}
                onCreateFamily={handleCreateFamily}
                onJoinFamily={handleJoinFamily}
                onLeaveFamily={handleLeaveFamily}
              />
            )}

            {/* Role context header */}
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-slate-400">
                  {role === 'teen'
                    ? 'Ungdom-visning · Frivillige oppdrag'
                    : 'Forelder-visning · Godkjenning & oppsett'}
                  {isCloudConnected && familySnapshot && (
                    <>
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      <span className="text-emerald-400 font-mono">
                        Kode {familySnapshot.joinCode}
                      </span>
                    </>
                  )}
                </p>
                <h2 className="mt-0.5 text-xl sm:text-2xl font-bold text-white tracking-tight">
                  {navItems.find((n) => n.id === activeTab)?.label}
                </h2>
              </div>
            </div>

            {/* TEEN: AVAILABLE JOB BOARD */}
            {role === 'teen' && activeTab === 'board' && (
              <div className="space-y-4">
                {(plannedJobs.length > 0 || teenActiveJobs.length > 0) && (
                  <div className="rounded-2xl bg-[#131A26] border border-slate-800 p-4 flex items-center justify-between gap-3">
                    <p className="text-xs sm:text-sm text-slate-300">
                      Du har{' '}
                      <span className="font-bold text-white tabular-nums">
                        {plannedJobs.length + teenActiveJobs.length}
                      </span>{' '}
                      {plannedJobs.length + teenActiveJobs.length === 1
                        ? 'valgt oppdrag'
                        : 'valgte oppdrag'}{' '}
                      under «Mine oppdrag».
                    </p>
                    <button
                      type="button"
                      onClick={() => setActiveTab('mine')}
                      className="min-h-[40px] px-3.5 rounded-xl bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors"
                    >
                      Åpne mine oppdrag
                    </button>
                  </div>
                )}

                {availableJobs.length === 0 ? (
                  <div className="rounded-3xl bg-[#131A26] border border-slate-800/90 p-8 text-center">
                    <p className="text-sm font-semibold text-white">
                      Ingen ledige oppdrag akkurat nå
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                      Sjekk «Mine oppdrag» eller be forelder om å legge ut nye oppgaver.
                    </p>
                  </div>
                ) : (
                  availableJobs.map((job) => (
                    <JobCard
                      key={job.id}
                      job={job}
                      role="teen"
                      isSelected={selectedJobIds.includes(job.id)}
                      onToggleSelect={handleToggleSelectJob}
                      onClaim={handleClaimJob}
                    />
                  ))
                )}

                {/* Thumb-zone Multi-select Scheduling Tray */}
                {hasMultiSelectTray && (
                  <div className="fixed bottom-16 left-0 right-0 z-30 lg:static lg:z-auto px-3 pb-2 lg:px-0 lg:pb-0">
                    <div className="max-w-lg mx-auto lg:max-w-none rounded-3xl bg-[#162030]/95 backdrop-blur-md border border-emerald-500/40 p-4 shadow-2xl shadow-black/75 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <CalendarClock
                            className="h-4 w-4 text-emerald-400 shrink-0"
                            aria-hidden="true"
                          />
                          <p className="text-xs sm:text-sm font-bold text-white truncate tabular-nums">
                            {selectedAvailableJobs.length}{' '}
                            {selectedAvailableJobs.length === 1
                              ? 'oppgave valgt'
                              : 'oppgaver valgt'}{' '}
                            · {formatNok(selectedTotalNok)}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setSelectedJobIds([])}
                          aria-label="Fjern valg"
                          className="min-h-[36px] px-2.5 rounded-xl text-xs font-medium text-slate-400 hover:text-white hover:bg-slate-800 inline-flex items-center gap-1 transition-colors shrink-0"
                        >
                          <X className="h-3.5 w-3.5" aria-hidden="true" />
                          Nullstill
                        </button>
                      </div>

                      <div className="space-y-2">
                        <p className="text-[11px] font-medium text-slate-300">
                          Når skal oppgavene utføres? (Du får varsel når det er tid)
                        </p>
                        <div className="grid grid-cols-4 gap-1.5">
                          {(
                            [
                              { id: 'today', label: 'I dag 17' },
                              { id: 'tomorrow', label: 'I morgen 16' },
                              { id: 'weekend', label: 'Helg' },
                              { id: 'custom', label: 'Velg tid' },
                            ] as const
                          ).map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => setSchedulePreset(opt.id)}
                              className={`min-h-[40px] px-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap ${
                                schedulePreset === opt.id
                                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/50'
                                  : 'bg-[#0B0F17]/80 text-slate-300 border border-slate-800 hover:border-slate-700'
                              }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>

                        {schedulePreset === 'custom' && (
                          <input
                            type="datetime-local"
                            value={customScheduleInput}
                            onChange={(e) => setCustomScheduleInput(e.target.value)}
                            aria-label="Velg tidspunkt for utførelse"
                            className="w-full min-h-[44px] rounded-xl bg-[#0B0F17] border border-slate-700 px-3 text-sm text-white focus:outline-none focus:border-emerald-400"
                          />
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={handleConfirmSelectedJobs}
                        className="w-full min-h-[48px] rounded-2xl bg-emerald-500 hover:bg-emerald-400 active:scale-[0.99] text-slate-950 font-bold text-sm px-5 transition-all whitespace-nowrap"
                      >
                        Bekreft valg &amp; varsle forelder
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* TEEN: MY PLANNED, ACTIVE & PENDING JOBS */}
            {role === 'teen' && activeTab === 'mine' && (
              <div className="space-y-6">
                {plannedJobs.length === 0 &&
                teenActiveJobs.length === 0 &&
                pendingJobs.length === 0 ? (
                  <div className="rounded-3xl bg-[#131A26] border border-slate-800/90 p-8 text-center">
                    <p className="text-sm font-semibold text-white">
                      Du har ingen valgte oppdrag ennå
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                      Velg en eller flere oppgaver fra «Ledige oppdrag» og sett når du vil gjøre dem.
                    </p>
                    <button
                      type="button"
                      onClick={() => setActiveTab('board')}
                      className="mt-4 min-h-[44px] rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm px-5 transition-colors"
                    >
                      Se ledige oppdrag
                    </button>
                  </div>
                ) : (
                  <>
                    {teenActiveJobs.length > 0 && (
                      <section aria-label="Oppdrag under utførelse" className="space-y-3">
                        <h3 className="text-sm font-semibold text-emerald-400">
                          Pågår nå · Klar for sjekkliste ({teenActiveJobs.length})
                        </h3>
                        {teenActiveJobs.map((job) => (
                          <JobCard
                            key={job.id}
                            job={job}
                            role="teen"
                            onToggleChecklist={handleToggleChecklist}
                            onSubmitForApproval={handleSubmitForApproval}
                            onRelease={handleReleaseJob}
                          />
                        ))}
                      </section>
                    )}

                    {plannedJobs.length > 0 && (
                      <section aria-label="Planlagte oppdrag" className="space-y-3">
                        <h3 className="text-sm font-semibold text-slate-300">
                          Planlagt · Venter på utførelse ({plannedJobs.length})
                        </h3>
                        {plannedJobs.map((job) => (
                          <JobCard
                            key={job.id}
                            job={job}
                            role="teen"
                            onStartPlanned={handleStartPlannedJob}
                            onReschedule={handleRescheduleJob}
                            onRelease={handleReleaseJob}
                          />
                        ))}
                      </section>
                    )}

                    {pendingJobs.length > 0 && (
                      <section aria-label="Venter på godkjenning" className="space-y-3">
                        <h3 className="text-sm font-semibold text-slate-400">
                          Venter på godkjenning ({pendingJobs.length})
                        </h3>
                        {pendingJobs.map((job) => (
                          <JobCard key={job.id} job={job} role="teen" />
                        ))}
                      </section>
                    )}
                  </>
                )}
              </div>
            )}

            {/* PARENT: PENDING APPROVALS */}
            {role === 'parent' && activeTab === 'approvals' && (
              <div className="space-y-4">
                {pendingJobs.length === 0 ? (
                  <div className="rounded-3xl bg-[#131A26] border border-slate-800/90 p-8 text-center">
                    <p className="text-sm font-semibold text-white">
                      Ingen oppdrag venter på godkjenning
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                      Når ungdommen har krysset av hele sjekklisten og sendt inn et oppdrag, dukker det opp her.
                    </p>
                  </div>
                ) : (
                  pendingJobs.map((job) => (
                    <JobCard
                      key={job.id}
                      job={job}
                      role="parent"
                      onApprove={handleApproveJob}
                      onReturnWithComment={handleReturnWithComment}
                    />
                  ))
                )}

                {plannedJobs.length > 0 && (
                  <div className="pt-2 space-y-3">
                    <h3 className="text-sm font-semibold text-slate-300">
                      Valgt &amp; planlagt av ungdom ({plannedJobs.length})
                    </h3>
                    {plannedJobs.map((job) => (
                      <JobCard key={job.id} job={job} role="parent" />
                    ))}
                  </div>
                )}

                {teenActiveJobs.length > 0 && (
                  <div className="pt-2 space-y-3">
                    <h3 className="text-sm font-semibold text-slate-400">
                      Under arbeid hos ungdom ({teenActiveJobs.length})
                    </h3>
                    {teenActiveJobs.map((job) => (
                      <JobCard key={job.id} job={job} role="parent" />
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* PARENT: MANAGE JOBS */}
            {role === 'parent' && activeTab === 'board' && (
              <div className="space-y-5">
                <ParentJobManager
                  completedWeeklyCount={completedWeeklyCount}
                  existingJobTitles={state.jobs.map((j) => j.title)}
                  editingJob={editingJob}
                  onCancelEdit={() => setEditingJob(null)}
                  onSaveJob={handleSaveJob}
                  onPublishTemplates={handlePublishTemplates}
                  onResetWeeklyJobs={handleResetWeeklyJobs}
                />

                <div className="space-y-4">
                  <h3 className="text-sm font-semibold text-slate-400">
                    Ledige oppdrag på tavlen ({availableJobs.length})
                  </h3>
                  {availableJobs.length === 0 ? (
                    <div className="rounded-3xl bg-[#131A26] border border-slate-800/90 p-6 text-center text-xs text-slate-400">
                      Ingen ledige oppdrag på tavlen. Opprett et nytt oppdrag eller nullstill ukesoppdrag over.
                    </div>
                  ) : (
                    availableJobs.map((job) => (
                      <JobCard
                        key={job.id}
                        job={job}
                        role="parent"
                        onEdit={(j) => setEditingJob(j)}
                        onDelete={handleDeleteJob}
                      />
                    ))
                  )}
                </div>
              </div>
            )}

            {/* SHARED: NOTIFICATIONS TAB (THUMB ZONE) */}
            {activeTab === 'notifications' && (
              <NotificationsView
                notifications={state.notifications}
                onMarkAsRead={handleMarkNotificationRead}
                onMarkAllAsRead={handleMarkAllNotificationsRead}
                onClearAll={handleClearNotifications}
                onSimulatePush={handleSimulatePush}
                onNotificationClick={handleNotificationClick}
              />
            )}

            {/* SHARED: HISTORY LOG */}
            {activeTab === 'history' && <HistoryList history={state.history} />}

            {/* SHARED / PARENT: SETTINGS */}
            {activeTab === 'settings' && (
              <SettingsPanel
                role={role}
                goal={state.goal}
                parentPin={state.parentPin}
                canUnlockParent={canUnlockParent}
                canManageData={canManageData}
                syncError={syncError}
                cloudSyncNode={
                  <CloudSyncPanel
                    user={user}
                    authLoading={authLoading}
                    family={familySnapshot}
                    syncError={syncError}
                    busyAction={busyCloudAction}
                    onSignInGoogle={handleSignInGoogle}
                    onSignOut={handleSignOut}
                    onCreateFamily={handleCreateFamily}
                    onJoinFamily={handleJoinFamily}
                    onLeaveFamily={handleLeaveFamily}
                  />
                }
                onUpdateSettings={handleUpdateSettings}
                onClearAllData={handleClearAllData}
                onResetDemoData={handleResetDemoData}
                onRequestParentUnlock={handleSwitchRoleClick}
              />
            )}
          </div>
        </div>
      </main>

      {/* Mobile Fixed Bottom Tab Bar (Thumb Zone, <= 15% viewport height) */}
      <nav
        aria-label="Mobilnavigasjon"
        className="fixed bottom-0 left-0 right-0 z-40 lg:hidden bg-[#0B0F17]/95 backdrop-blur-md border-t border-slate-800"
      >
        <div className="grid grid-cols-5 h-16 max-w-lg mx-auto">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`relative flex flex-col items-center justify-center min-h-[44px] transition-colors ${
                  active ? 'text-emerald-400' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <div className="relative">
                  {renderMobileIcon(item.id)}
                  {typeof item.count === 'number' && item.count > 0 && (
                    <span className="absolute -top-1.5 -right-3 text-[10px] font-mono font-bold tabular-nums text-emerald-300">
                      {item.count}
                    </span>
                  )}
                </div>
                <span className="mt-1 text-[11px] font-medium tracking-tight whitespace-nowrap">
                  {item.mobileLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      <PinModal
        isOpen={isPinModalOpen}
        expectedPin={state.parentPin}
        onClose={() => setIsPinModalOpen(false)}
        onSuccess={handlePinSuccess}
      />

      <CelebrationToast
        celebration={celebration}
        onDismiss={() => setCelebration(null)}
      />
    </div>
  );
}
