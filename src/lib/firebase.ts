/**
 * Safe lazy/singleton Firebase SDK wrapper using modular imports.
 * Never crashes when VITE_FIREBASE_* env vars are absent so Local-Only
 * and GitHub Gist (BYOK) modes continue working seamlessly.
 *
 * NOTE: Strictly NO onSnapshot real-time listeners live in this app.
 */

import { getApp, getApps, initializeApp, type FirebaseApp, type FirebaseOptions } from 'firebase/app';
import { getAuth, GoogleAuthProvider, type Auth } from 'firebase/auth';
import { getFirestore, type Firestore } from 'firebase/firestore';

function readFirebaseConfig(): FirebaseOptions | null {
  const apiKey = import.meta.env.VITE_FIREBASE_API_KEY?.trim();
  const authDomain = import.meta.env.VITE_FIREBASE_AUTH_DOMAIN?.trim();
  const projectId = import.meta.env.VITE_FIREBASE_PROJECT_ID?.trim();
  const storageBucket = import.meta.env.VITE_FIREBASE_STORAGE_BUCKET?.trim();
  const messagingSenderId = import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID?.trim();
  const appId = import.meta.env.VITE_FIREBASE_APP_ID?.trim();

  if (!apiKey || !authDomain || !projectId || !storageBucket || !messagingSenderId || !appId) {
    return null;
  }

  return { apiKey, authDomain, projectId, storageBucket, messagingSenderId, appId };
}

let cachedApp: FirebaseApp | null = null;
let cachedAuth: Auth | null = null;
let cachedDb: Firestore | null = null;
let cachedGoogleProvider: GoogleAuthProvider | null = null;

/** Return true only when all required VITE_FIREBASE_* environment variables are set. */
export function isFirebaseConfigured(): boolean {
  return readFirebaseConfig() !== null;
}

/** Lazy singleton accessor for FirebaseApp (returns null if env vars are missing). */
export function getFirebaseApp(): FirebaseApp | null {
  if (cachedApp) return cachedApp;
  const config = readFirebaseConfig();
  if (!config) return null;
  cachedApp = getApps().length > 0 ? getApp() : initializeApp(config);
  return cachedApp;
}

/** Lazy singleton accessor for Firebase Auth (returns null if unconfigured). */
export function getFirebaseAuth(): Auth | null {
  if (cachedAuth) return cachedAuth;
  const app = getFirebaseApp();
  if (!app) return null;
  cachedAuth = getAuth(app);
  return cachedAuth;
}

/** Lazy singleton accessor for Firestore (returns null if unconfigured). */
export function getFirebaseDb(): Firestore | null {
  if (cachedDb) return cachedDb;
  const app = getFirebaseApp();
  if (!app) return null;
  cachedDb = getFirestore(app);
  return cachedDb;
}

/** Lazy singleton accessor for GoogleAuthProvider configured with account picker prompt. */
export function getGoogleProvider(): GoogleAuthProvider | null {
  if (!isFirebaseConfigured()) return null;
  if (!cachedGoogleProvider) {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    cachedGoogleProvider = provider;
  }
  return cachedGoogleProvider;
}
