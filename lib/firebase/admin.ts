import { cert, getApps, initializeApp, type App } from "firebase-admin/app";
import { getAuth, type DecodedIdToken } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import type { NextRequest } from "next/server";

function getAdminApp(): App {
  if (getApps().length) return getApps()[0];

  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n");

  if (!projectId || !clientEmail || !privateKey) {
    throw new Error("Missing Firebase Admin environment variables");
  }

  return initializeApp({
    credential: cert({ projectId, clientEmail, privateKey }),
  });
}

export function getAdminAuth() {
  return getAuth(getAdminApp());
}

export function getAdminDb() {
  return getFirestore(getAdminApp());
}

async function getRequestToken(req: NextRequest): Promise<DecodedIdToken | null> {
  const authHeader = req.headers.get("authorization") || "";
  if (!authHeader.startsWith("Bearer ")) return null;
  const token = authHeader.slice(7).trim();
  if (!token) return null;

  try {
    return await getAdminAuth().verifyIdToken(token);
  } catch {
    return null;
  }
}

function isAdmin(decoded: DecodedIdToken): boolean {
  const allowlist = (process.env.ADMIN_EMAILS || "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  return (
    decoded.admin === true ||
    Boolean(
      decoded.email &&
        allowlist.includes(decoded.email.toLowerCase()),
    )
  );
}

export async function verifyAdminRequest(
  req: NextRequest,
): Promise<DecodedIdToken | null> {
  const decoded = await getRequestToken(req);
  return decoded && isAdmin(decoded) ? decoded : null;
}

export type ClinicStaffAccess = {
  user: DecodedIdToken;
  role: "admin" | "receptionist";
};

export async function verifyClinicStaffRequest(
  req: NextRequest,
): Promise<ClinicStaffAccess | null> {
  const decoded = await getRequestToken(req);
  if (!decoded) return null;
  if (isAdmin(decoded)) return { user: decoded, role: "admin" };

  const claims = decoded as DecodedIdToken & { clinicRole?: unknown };
  if (claims.clinicRole !== "receptionist") return null;

  try {
    const staff = await getAdminDb().collection("staff").doc(decoded.uid).get();
    if (
      !staff.exists ||
      staff.data()?.role !== "receptionist" ||
      staff.data()?.active !== true
    ) {
      return null;
    }
    return { user: decoded, role: "receptionist" };
  } catch {
    return null;
  }
}
