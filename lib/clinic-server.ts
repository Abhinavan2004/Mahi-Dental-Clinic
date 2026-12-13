import { getCloudflareContext } from "@opennextjs/cloudflare";
import { importX509, jwtVerify } from "jose";

export class ClinicError extends Error {
  constructor(
    message: string,
    readonly status = 400,
  ) {
    super(message);
  }
}

export function clinicEnv() {
  return getCloudflareContext().env;
}

type Identity = {
  uid: string;
  email: string | null;
  name: string | null;
};

let certs: Record<string, string> = {};
let certExpires = 0;
async function firebaseCertificates() {
  if (Date.now() < certExpires && Object.keys(certs).length) return certs;
  const response = await fetch(
    "https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com",
  );
  if (!response.ok)
    throw new ClinicError("Firebase token verification is unavailable.", 503);
  certs = (await response.json()) as Record<string, string>;
  const maxAge = response.headers.get("cache-control")?.match(/max-age=(\d+)/);
  certExpires = Date.now() + Math.min(Number(maxAge?.[1] || 300), 21600) * 1000;
  return certs;
}

export async function identityFromAuthorization(
  authorization: string | undefined,
  required = true,
): Promise<Identity | null> {
  if (!authorization?.startsWith("Bearer ")) {
    if (!required) return null;
    throw new ClinicError("Sign in to continue.", 401);
  }
  const project = clinicEnv().FIREBASE_PROJECT_ID;
  if (!project)
    throw new ClinicError("Firebase Authentication is not configured.", 503);
  try {
    const token = authorization.slice(7);
    const header = JSON.parse(
      atob(token.split(".")[0].replace(/-/g, "+").replace(/_/g, "/")),
    ) as { kid?: string; alg?: string };
    if (header.alg !== "RS256" || !header.kid)
      throw new Error("Invalid Firebase token header");
    const cert = (await firebaseCertificates())[header.kid];
    if (!cert) throw new Error("Unknown Firebase signing key");
    const { payload } = await jwtVerify(token, await importX509(cert, "RS256"), {
      algorithms: ["RS256"],
      issuer: "https://securetoken.google.com/" + project,
      audience: project,
    });
    if (
      typeof payload.sub !== "string" ||
      !payload.sub ||
      payload.sub.length > 128 ||
      typeof payload.email !== "string" ||
      payload.email_verified !== true
    )
      throw new Error("Invalid Firebase token claims");
    return {
      uid: payload.sub,
      email: payload.email,
      name: typeof payload.name === "string" ? payload.name : null,
    };
  } catch (error) {
    if (error instanceof ClinicError) throw error;
    throw new ClinicError("Your sign-in has expired. Sign in again.", 401);
  }
}

export async function requireIdentity(authorization?: string) {
  const user = await identityFromAuthorization(authorization);
  if (!user) throw new ClinicError("Sign in to continue.", 401);
  return user;
}

export async function profile(db: D1Database, user: Identity) {
  await db
    .prepare(
      `INSERT INTO profiles (id, email, display_name) VALUES (?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET email=excluded.email, display_name=excluded.display_name`,
    )
    .bind(user.uid, user.email, user.name)
    .run();
}

export async function userRole(db: D1Database, uid: string) {
  return (
    (await db
      .prepare("SELECT role FROM team WHERE user_id = ?")
      .bind(uid)
      .first<{ role: string }>())?.role || "patient"
  );
}

export async function hasPatientAccess(
  db: D1Database,
  uid: string,
  patientId: string,
) {
  if (uid === patientId) return true;
  return !!(await db
    .prepare(
      `SELECT 1 FROM team t
       LEFT JOIN care_team c ON c.dentist_id = t.dentist_id
       WHERE t.user_id = ? AND (t.role = 'admin' OR c.patient_id = ?)`,
    )
    .bind(uid, patientId)
    .first());
}

export async function requireAdmin(db: D1Database, uid: string) {
  if ((await userRole(db, uid)) !== "admin")
    throw new ClinicError("Administrator access required.", 403);
}

export async function requireStaff(db: D1Database, uid: string) {
  if (!["admin", "dentist"].includes(await userRole(db, uid)))
    throw new ClinicError("Staff access required.", 403);
}

export async function requirePatientAccess(
  db: D1Database,
  uid: string,
  patientId: string,
) {
  if (!(await hasPatientAccess(db, uid, patientId)))
    throw new ClinicError("Access denied.", 403);
}

export async function requireDentist(
  db: D1Database,
  uid: string,
  patientId: string,
) {
  if ((await userRole(db, uid)) === "admin") return;
  const match = await db
    .prepare(
      `SELECT 1 FROM team t JOIN care_team c ON c.dentist_id = t.dentist_id
       WHERE t.user_id = ? AND t.role = 'dentist' AND c.patient_id = ?`,
    )
    .bind(uid, patientId)
    .first();
  if (!match) throw new ClinicError("Assigned dental team access required.", 403);
}

export async function audit(
  db: D1Database,
  uid: string | null,
  action: string,
  resource: string,
  resourceId: string | null = null,
) {
  await db
    .prepare(
      "INSERT INTO audit (actor, action, resource, resource_id) VALUES (?, ?, ?, ?)",
    )
    .bind(uid, action, resource, resourceId)
    .run();
}

export function text(
  value: unknown,
  label: string,
  min = 1,
  max = 5000,
) {
  if (typeof value !== "string" || value.trim().length < min || value.length > max)
    throw new ClinicError("Enter a valid " + label + ".");
  return value.trim();
}

export function phone(value: unknown) {
  const number = text(value, "mobile number", 8, 16).replace(/[\s()-]/g, "");
  if (!/^\+[1-9]\d{7,14}$/.test(number))
    throw new ClinicError("Enter a mobile number with country code.");
  return number;
}

export function responseError(error: unknown) {
  if (error instanceof ClinicError)
    return { status: error.status, error: error.message };
  console.error("Clinic API failure", error);
  return { status: 500, error: "The clinic service could not complete this request." };
}

export async function runBatch(
  db: D1Database,
  statements: D1PreparedStatement[],
  requireFirstChange = false,
) {
  const results = await db.batch(statements);
  if (results.some((result) => !result.success))
    throw new ClinicError("The clinic could not save this change.", 409);
  if (requireFirstChange && results[0]?.meta.changes !== 1)
    throw new ClinicError("The appointment changed. Reload and try again.", 409);
}

export function visitRows<T extends {
  slot_starts_at: string | null;
  dentist_id: string | null;
}>(rows: T[]) {
  return rows.map(({ slot_starts_at, dentist_id, ...row }) => ({
    ...row,
    slots:
      slot_starts_at && dentist_id
        ? { starts_at: slot_starts_at, dentist_id }
        : null,
  }));
}
