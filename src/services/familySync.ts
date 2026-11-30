import { User } from 'firebase/auth';
import {
  arrayUnion,
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  Unsubscribe,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { AppNotification, AppState, HistoryEntry, Job } from '../types';

export interface FamilyWorkspaceSnapshot {
  id: string;
  ownerUid: string;
  memberUids: string[];
  joinCode: string;
  state: AppState;
}

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function createJoinCode(): string {
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
  }
  return code;
}

function sanitizeJobs(jobs: Job[]): Job[] {
  return jobs.slice(0, 40).map((job) => {
    const clean: Job = {
      id: job.id,
      title: job.title.slice(0, 100),
      payoutNok: Math.max(1, Math.min(10000, Math.round(job.payoutNok))),
      deadline: job.deadline.slice(0, 80),
      isWeeklyRecurring: Boolean(job.isWeeklyRecurring),
      status: job.status,
      checklist: job.checklist.slice(0, 20).map((item) => ({
        id: item.id,
        label: item.label.slice(0, 140),
        checked: Boolean(item.checked),
      })),
    };
    if (job.parentComment) clean.parentComment = job.parentComment.slice(0, 300);
    if (job.claimedAt) clean.claimedAt = job.claimedAt;
    if (job.scheduledFor) clean.scheduledFor = job.scheduledFor;
    if (typeof job.reminderSent === 'boolean') clean.reminderSent = job.reminderSent;
    if (job.submittedAt) clean.submittedAt = job.submittedAt;
    return clean;
  });
}

function sanitizeHistory(history: HistoryEntry[]): HistoryEntry[] {
  return history.slice(0, 100).map((entry) => ({
    id: entry.id,
    jobTitle: entry.jobTitle.slice(0, 100),
    earnedNok: Math.max(0, Math.round(entry.earnedNok)),
    approvedAt: entry.approvedAt,
  }));
}

function sanitizeNotifications(
  notifications: AppNotification[]
): AppNotification[] {
  return notifications.slice(0, 30).map((item) => ({
    id: item.id,
    kind: item.kind,
    title: item.title.slice(0, 100),
    message: item.message.slice(0, 240),
    createdAt: item.createdAt,
    read: Boolean(item.read),
  }));
}

export async function ensureUserProfile(user: User): Promise<string> {
  const userPath = `users/${user.uid}`;
  try {
    const userRef = doc(db, 'users', user.uid);
    const snap = await getDoc(userRef);
    if (snap.exists()) {
      const data = snap.data();
      return typeof data.activeFamilyId === 'string' ? data.activeFamilyId : '';
    }

    const displayName = (user.displayName || user.email || 'Bruker').slice(0, 80);
    await setDoc(userRef, {
      uid: user.uid,
      activeFamilyId: '',
      displayName,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return '';
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }
}

export async function createFamilyWorkspace(
  user: User,
  seedState: AppState
): Promise<{ familyId: string; joinCode: string }> {
  const familyId = `fam_${user.uid.slice(0, 8)}_${Date.now().toString(36)}`;
  const joinCode = createJoinCode();

  try {
    const batch = writeBatch(db);
    const familyRef = doc(db, 'families', familyId);
    const joinCodeRef = doc(db, 'joinCodes', joinCode);
    const userRef = doc(db, 'users', user.uid);

    batch.set(familyRef, {
      id: familyId,
      ownerUid: user.uid,
      memberUids: [user.uid],
      joinCode,
      phoneModel: seedState.goal.phoneModel.slice(0, 80) || 'Nesten ny iPhone 13 / 14',
      targetNok: Math.max(100, Math.min(100000, Math.round(seedState.goal.targetNok))),
      earnedSelfNok: Math.max(0, Math.min(200000, Math.round(seedState.goal.earnedSelfNok))),
      parentPin: /^\d{4}$/.test(seedState.parentPin) ? seedState.parentPin : '1234',
      jobs: sanitizeJobs(seedState.jobs),
      history: sanitizeHistory(seedState.history),
      notifications: sanitizeNotifications(seedState.notifications),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.set(joinCodeRef, {
      code: joinCode,
      familyId,
      ownerUid: user.uid,
      createdAt: serverTimestamp(),
    });

    const userSnap = await getDoc(userRef);
    const displayName = (user.displayName || user.email || 'Forelder').slice(0, 80);
    if (userSnap.exists()) {
      batch.update(userRef, {
        activeFamilyId: familyId,
        displayName,
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(userRef, {
        uid: user.uid,
        activeFamilyId: familyId,
        displayName,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
    return { familyId, joinCode };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `families/${familyId}`);
  }
}

export async function joinFamilyByCode(
  user: User,
  rawCode: string
): Promise<{ ok: boolean; familyId?: string; errorMessage?: string }> {
  const code = rawCode.trim().toUpperCase();
  if (!/^[A-Z0-9]{6}$/.test(code)) {
    return { ok: false, errorMessage: 'Familiekoden må være 6 tegn (bokstaver og tall).' };
  }

  try {
    const joinSnap = await getDoc(doc(db, 'joinCodes', code));
    if (!joinSnap.exists()) {
      return { ok: false, errorMessage: 'Fant ingen familie med denne koden. Sjekk at den er riktig.' };
    }

    const familyId = joinSnap.data().familyId as string;
    const familyRef = doc(db, 'families', familyId);
    const userRef = doc(db, 'users', user.uid);

    // Check if user already is a member (e.g. re-joining)
    let alreadyMember = false;
    try {
      const existingFam = await getDoc(familyRef);
      if (existingFam.exists()) {
        const members = existingFam.data().memberUids as string[] | undefined;
        alreadyMember = Boolean(members && members.includes(user.uid));
      }
    } catch {
      // Expected if user is not in memberUids yet due to Firestore get rule
      alreadyMember = false;
    }

    if (!alreadyMember) {
      await updateDoc(familyRef, {
        memberUids: arrayUnion(user.uid),
        updatedAt: serverTimestamp(),
      });
    }

    const displayName = (user.displayName || user.email || 'Ungdom').slice(0, 80);
    const userSnap = await getDoc(userRef);
    if (userSnap.exists()) {
      await updateDoc(userRef, {
        activeFamilyId: familyId,
        displayName,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(userRef, {
        uid: user.uid,
        activeFamilyId: familyId,
        displayName,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    return { ok: true, familyId };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `joinCodes/${code}`);
  }
}

export async function leaveFamilyWorkspace(user: User): Promise<void> {
  const userPath = `users/${user.uid}`;
  try {
    await updateDoc(doc(db, 'users', user.uid), {
      activeFamilyId: '',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, userPath);
  }
}

export function subscribeToFamilyWorkspace(
  familyId: string,
  onUpdate: (snapshot: FamilyWorkspaceSnapshot | null) => void,
  onError: (error: Error) => void
): Unsubscribe {
  const path = `families/${familyId}`;
  return onSnapshot(
    doc(db, 'families', familyId),
    (snap) => {
      if (!snap.exists()) {
        onUpdate(null);
        return;
      }
      const data = snap.data();
      onUpdate({
        id: snap.id,
        ownerUid: String(data.ownerUid || ''),
        memberUids: Array.isArray(data.memberUids) ? data.memberUids : [],
        joinCode: String(data.joinCode || ''),
        state: {
          parentPin: String(data.parentPin || '1234'),
          goal: {
            phoneModel: String(data.phoneModel || 'Nesten ny iPhone 13 / 14'),
            targetNok: Number(data.targetNok) || 5000,
            earnedSelfNok: Number(data.earnedSelfNok) || 0,
          },
          jobs: Array.isArray(data.jobs) ? (data.jobs as Job[]) : [],
          history: Array.isArray(data.history) ? (data.history as HistoryEntry[]) : [],
          notifications: Array.isArray(data.notifications)
            ? (data.notifications as AppNotification[])
            : [],
        },
      });
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.GET, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function updateFamilyAsParent(
  familyId: string,
  nextState: AppState
): Promise<void> {
  const path = `families/${familyId}`;
  try {
    await updateDoc(doc(db, 'families', familyId), {
      phoneModel: nextState.goal.phoneModel.slice(0, 80) || 'Nesten ny iPhone 13 / 14',
      targetNok: Math.max(100, Math.min(100000, Math.round(nextState.goal.targetNok))),
      earnedSelfNok: Math.max(0, Math.min(200000, Math.round(nextState.goal.earnedSelfNok))),
      parentPin: /^\d{4}$/.test(nextState.parentPin) ? nextState.parentPin : '1234',
      jobs: sanitizeJobs(nextState.jobs),
      history: sanitizeHistory(nextState.history),
      notifications: sanitizeNotifications(nextState.notifications),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateFamilyAsTeen(
  familyId: string,
  jobs: Job[],
  notifications: AppNotification[]
): Promise<void> {
  const path = `families/${familyId}`;
  try {
    await updateDoc(doc(db, 'families', familyId), {
      jobs: sanitizeJobs(jobs),
      notifications: sanitizeNotifications(notifications),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
