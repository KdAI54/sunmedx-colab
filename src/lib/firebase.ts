import { initializeApp, type FirebaseApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, type Auth } from 'firebase/auth';
import {
  doc,
  getDocFromServer,
  getFirestore,
  type Firestore,
} from 'firebase/firestore';
import { getStorage, type FirebaseStorage } from 'firebase/storage';
import firebaseConfig from '../../firebase-applet-config.json';

interface RuntimeFirebaseConfig {
  apiKey?: string;
  projectId?: string;
  appId?: string;
  authDomain?: string;
  firestoreDatabaseId?: string;
  storageBucket?: string;
  messagingSenderId?: string;
}

export let app: FirebaseApp | null = null;
export let db!: Firestore;
export let auth: Auth | null = null;
export let storage: FirebaseStorage | null = null;
export let isFirebaseConfigured = false;
export const googleProvider = new GoogleAuthProvider();

let initPromise: Promise<boolean> | null = null;

async function fetchRuntimeConfig(): Promise<RuntimeFirebaseConfig> {
  try {
    const res = await fetch('/api/firebase-config', { cache: 'no-store' });
    if (!res.ok) return {};
    const data = (await res.json()) as RuntimeFirebaseConfig;
    return data && typeof data === 'object' ? data : {};
  } catch {
    return {};
  }
}

export async function testConnection(): Promise<boolean> {
  if (!isFirebaseConfigured || !db) return false;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.includes('the client is offline')
    ) {
      console.error('Please check your Firebase configuration (client is offline).');
      return false;
    }
    return true;
  }
}

export async function initFirebase(): Promise<boolean> {
  if (initPromise) return initPromise;

  initPromise = (async () => {
    const envApiKey = import.meta.env.VITE_FIREBASE_API_KEY?.trim() ?? '';
    let resolvedConfig = {
      ...firebaseConfig,
      apiKey: envApiKey || firebaseConfig.apiKey || '',
    };

    if (!resolvedConfig.apiKey) {
      const runtimeCfg = await fetchRuntimeConfig();
      resolvedConfig = {
        ...resolvedConfig,
        apiKey: runtimeCfg.apiKey?.trim() || '',
        projectId: runtimeCfg.projectId?.trim() || resolvedConfig.projectId,
        appId: runtimeCfg.appId?.trim() || resolvedConfig.appId,
        authDomain: runtimeCfg.authDomain?.trim() || resolvedConfig.authDomain,
        firestoreDatabaseId:
          runtimeCfg.firestoreDatabaseId?.trim() ||
          resolvedConfig.firestoreDatabaseId,
        storageBucket:
          runtimeCfg.storageBucket?.trim() || resolvedConfig.storageBucket,
        messagingSenderId:
          runtimeCfg.messagingSenderId?.trim() ||
          resolvedConfig.messagingSenderId,
      };
    }

    if (!resolvedConfig.apiKey) {
      isFirebaseConfigured = false;
      return false;
    }

    try {
      app = initializeApp(resolvedConfig);
      db = getFirestore(app, resolvedConfig.firestoreDatabaseId);
      auth = getAuth(app);
      storage = getStorage(app);
      isFirebaseConfigured = true;
      void testConnection();
      return true;
    } catch (error) {
      console.error('Firebase initialization failed:', error);
      isFirebaseConfigured = false;
      return false;
    }
  })();

  return initPromise;
}
