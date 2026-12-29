import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDocFromServer,
  setDoc,
  collection,
  query,
  where,
  orderBy,
  limit,
  onSnapshot,
  addDoc,
  getDocs,
  startAfter,
  type QueryDocumentSnapshot,
  type DocumentData,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid ?? null,
      email: auth.currentUser?.email ?? null,
      emailVerified: auth.currentUser?.emailVerified ?? null,
      isAnonymous: auth.currentUser?.isAnonymous ?? null,
      tenantId: auth.currentUser?.tenantId ?? null,
      providerInfo:
        auth.currentUser?.providerData?.map((p) => ({
          providerId: p.providerId,
          email: p.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

let connectionTested = false;
export async function testFirestoreConnection(): Promise<boolean> {
  if (connectionTested) return true;
  connectionTested = true;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
    return false;
  }
}

export async function syncAdminSettingsToFirestore(payload: Record<string, unknown>): Promise<boolean> {
  if (!auth.currentUser) return false;
  const path = 'adminSettings/public';
  try {
    await setDoc(
      doc(db, 'adminSettings', 'public'),
      {
        ...payload,
        updatedAt: new Date().toISOString(),
      },
      { merge: true }
    );
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function writeAuditLogToFirestore(entry: {
  id: string;
  actor: string;
  action: string;
  target: string;
  oldValue?: string;
  newValue?: string;
  ip?: string;
  timestamp: string;
}): Promise<boolean> {
  if (!auth.currentUser) return false;
  const path = `auditLogs/${entry.id}`;
  try {
    await setDoc(doc(db, 'auditLogs', entry.id), entry, { merge: true });
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export interface FirestoreUserNotification {
  id: string;
  type: 'like' | 'comment' | 'gift' | 'deposit' | 'withdrawal' | 'follow' | 'system';
  title: string;
  body: string;
  read: boolean;
  createdAt: string;
  actorName?: string;
  actorAvatar?: string;
}

export async function fetchUserNotificationsFromFirestore(
  userId: string
): Promise<FirestoreUserNotification[]> {
  if (!auth.currentUser || !userId) return [];
  try {
    const q = query(
      collection(db, 'notifications'),
      where('userId', 'in', [userId, 'all']),
      orderBy('createdAt', 'desc'),
      limit(40)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      const rawType = String(data.type || 'system');
      const allowed = ['like', 'comment', 'gift', 'deposit', 'withdrawal', 'follow', 'system'];
      return {
        id: d.id,
        type: (allowed.includes(rawType) ? rawType : 'system') as FirestoreUserNotification['type'],
        title: String(data.title || 'Notification'),
        body: String(data.body || ''),
        read: Boolean(data.read),
        createdAt: String(data.createdAt || new Date().toISOString()),
        actorName: data.actorName ? String(data.actorName) : undefined,
        actorAvatar: data.actorAvatar ? String(data.actorAvatar) : undefined,
      };
    });
  } catch {
    return [];
  }
}

export async function fetchPaginatedCollection(
  colName: string,
  pageSize = 20,
  cursor?: QueryDocumentSnapshot<DocumentData>
) {
  const path = colName;
  try {
    const colRef = collection(db, colName);
    const q = cursor
      ? query(colRef, orderBy('updatedAt', 'desc'), startAfter(cursor), limit(pageSize))
      : query(colRef, orderBy('updatedAt', 'desc'), limit(pageSize));
    const snap = await getDocs(q);
    return {
      docs: snap.docs.map((d) => ({ id: d.id, ...d.data() })),
      lastDoc: snap.docs[snap.docs.length - 1] ?? null,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export function subscribeLiveRoomMessages(
  roomId: string,
  onData: (messages: Array<{ id: string; senderName: string; text: string; createdAt: string }>) => void
) {
  const path = `liveRooms/${roomId}/messages`;
  const q = query(
    collection(db, path),
    where('roomId', '==', roomId),
    orderBy('createdAt', 'desc'),
    limit(40)
  );
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((d) => {
          const data = d.data();
          return {
            id: d.id,
            senderName: String(data.senderName || 'Guest'),
            text: String(data.text || ''),
            createdAt: String(data.createdAt || ''),
          };
        })
        .reverse();
      onData(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function sendLiveRoomMessageToFirestore(roomId: string, text: string) {
  const user = auth.currentUser;
  if (!user) return false;
  const path = `liveRooms/${roomId}/messages`;
  try {
    await addDoc(collection(db, path), {
      roomId,
      senderId: user.uid,
      senderName: user.displayName || 'SKP Member',
      text: text.slice(0, 1000),
      createdAt: new Date().toISOString(),
    });
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}
