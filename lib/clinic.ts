"use client";
import { getApp, getApps, initializeApp } from "firebase/app";
import {
  getAuth,
  isSignInWithEmailLink,
  sendSignInLinkToEmail,
  signInWithEmailLink,
} from "firebase/auth";

const config = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};
export const firebaseConfigured = Object.values(config).every(Boolean);
export const auth = firebaseConfigured
  ? getAuth(getApps().length ? getApp() : initializeApp(config))
  : null;
const emailKey = "clinicSignInEmail";

export async function sendClinicSignInLink(email: string) {
  if (!auth) throw Error("Firebase Authentication is not configured.");
  await sendSignInLinkToEmail(auth, email, {
    url: window.location.origin + window.location.pathname + window.location.hash,
    handleCodeInApp: true,
  });
  window.localStorage.setItem(emailKey, email);
}

export async function completeClinicSignIn() {
  if (!auth || !isSignInWithEmailLink(auth, window.location.href)) return false;
  const email =
    window.localStorage.getItem(emailKey) ||
    window.prompt("Confirm the email address used for sign-in");
  if (!email) throw Error("Enter the email address used to request the sign-in link.");
  await signInWithEmailLink(auth, email, window.location.href);
  window.localStorage.removeItem(emailKey);
  window.history.replaceState(
    null,
    "",
    window.location.pathname + window.location.hash,
  );
  return true;
}

export const staticPreview = process.env.NEXT_PUBLIC_STATIC_PREVIEW === "1";
export type Entry = {
  id: string;
  section: string;
  title: string;
  body: string;
  url: string | null;
};
export const sections: Record<string, string> = {
  about: "About MAHIDENTAL CARE",
  dentists: "Meet our dentists",
  technology: "Dental technology",
  packages: "Treatment packages",
  tour: "Clinic virtual tour",
  testimonials: "Patient testimonials",
  gallery: "Smile gallery",
  blog: "Dental health blog",
  faq: "Frequently asked questions",
  emergency: "Emergency dental care",
  contact: "Contact and location",
  pricing: "Treatment pricing",
};
export function safeUrl(raw: string | null) {
  try {
    const u = new URL(raw || "");
    return u.protocol === "https:" ? u.href : undefined;
  } catch {
    return undefined;
  }
}
export function stamp(t: string) {
  return (
    new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(t)) + " IST"
  );
}
export function errorText(e: unknown) {
  return e instanceof Error
    ? e.message
    : "This request could not be completed.";
}
