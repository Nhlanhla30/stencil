// Firebase Web SDK — client side, Auth ONLY.
//
// This runs in the browser. It is used purely to sign the user in and obtain
// an ID token, which we exchange for an httpOnly session cookie (see
// /api/auth/session). There is NO client-side Firestore — all data access
// goes through the Admin SDK on the server (lib/store.ts). The config values
// are public by design (NEXT_PUBLIC_*); Firestore is locked by firestore.rules.
import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

export const auth = getAuth(app);
