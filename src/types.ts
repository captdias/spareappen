export type UserRole = 'teen' | 'parent';

export type JobStatus =
  | 'available'
  | 'planned'
  | 'active'
  | 'pending'
  | 'completed';

export type MainTab =
  | 'board'
  | 'mine'
  | 'approvals'
  | 'notifications'
  | 'history'
  | 'settings';

export interface ChecklistItem {
  id: string;
  label: string;
  checked: boolean;
}

export interface Job {
  id: string;
  title: string;
  payoutNok: number;
  deadline: string;
  isWeeklyRecurring: boolean;
  status: JobStatus;
  checklist: ChecklistItem[];
  parentComment?: string;
  claimedAt?: string;
  scheduledFor?: string;
  reminderSent?: boolean;
  submittedAt?: string;
}

export interface HistoryEntry {
  id: string;
  jobTitle: string;
  earnedNok: number;
  approvedAt: string;
}

export interface SavingsGoal {
  phoneModel: string;
  targetNok: number;
  earnedSelfNok: number;
}

export type NotificationKind =
  | 'new_jobs'
  | 'selected'
  | 'reminder'
  | 'started'
  | 'pending_approval'
  | 'approved'
  | 'returned';

export interface AppNotification {
  id: string;
  kind: NotificationKind;
  title: string;
  message: string;
  createdAt: string;
  read: boolean;
}

export interface AppState {
  goal: SavingsGoal;
  jobs: Job[];
  history: HistoryEntry[];
  notifications: AppNotification[];
  parentPin: string;
}

export interface CelebrationData {
  id: string;
  jobTitle: string;
  earnedNok: number;
}
