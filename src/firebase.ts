import { initializeApp, type FirebaseApp } from "firebase/app";
import { getAuth as getAuthSdk, type Auth } from "firebase/auth";
import { getFirestore, type Firestore } from "firebase/firestore";

function readEnv(key: string): string {
  const v = import.meta.env[key];
  return typeof v === "string" ? v.trim() : "";
}

function buildConfig() {
  return {
    apiKey: readEnv("VITE_FIREBASE_API_KEY"),
    authDomain: readEnv("VITE_FIREBASE_AUTH_DOMAIN"),
    projectId: readEnv("VITE_FIREBASE_PROJECT_ID"),
    storageBucket: readEnv("VITE_FIREBASE_STORAGE_BUCKET"),
    messagingSenderId: readEnv("VITE_FIREBASE_MESSAGING_SENDER_ID"),
    appId: readEnv("VITE_FIREBASE_APP_ID"),
  };
}

/** True when `.env` has the minimum fields to run Auth + Firestore. */
export function isFirebaseConfigured(): boolean {
  const c = buildConfig();
  return Boolean(c.apiKey && c.projectId);
}

let app: FirebaseApp | null = null;
let authInstance: Auth | null = null;
let dbInstance: Firestore | null = null;

export function getFirebaseApp(): FirebaseApp | null {
  if (app) return app;
  if (!isFirebaseConfigured()) return null;
  app = initializeApp(buildConfig());
  return app;
}

export function getFirebaseAuth(): Auth | null {
  if (!authInstance) {
    const f = getFirebaseApp();
    if (!f) return null;
    authInstance = getAuthSdk(f);
  }
  return authInstance;
}

export function getDb(): Firestore | null {
  if (!dbInstance) {
    const f = getFirebaseApp();
    if (!f) return null;
    dbInstance = getFirestore(f);
  }
  return dbInstance;
}
