import { randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import {
  getAdminAuth,
  getAdminDb,
  verifyAdminRequest,
} from "@/lib/firebase/admin";

const NO_STORE = { "Cache-Control": "no-store" };

export async function GET(req: NextRequest) {
  if (!(await verifyAdminRequest(req))) {
    return NextResponse.json(
      { error: "Unauthorized" },
      { status: 401, headers: NO_STORE },
    );
  }

  try {
    const snapshot = await getAdminDb()
      .collection("staff")
      .orderBy("createdAt", "desc")
      .limit(200)
      .get();
    const staff = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
    return NextResponse.json({ staff }, { headers: NO_STORE });
  } catch {
    return NextResponse.json(
      { error: "Failed to load staff accounts" },
      { status: 500, headers: NO_STORE },
    );
  }
}

export async function POST(req: NextRequest) {
  const admin = await verifyAdminRequest(req);
  if (!admin) {
    return NextResponse.json(
      { error: "Unauthorized" },
      { status: 401, headers: NO_STORE },
    );
  }

  let body: { name?: unknown; email?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON" },
      { status: 400, headers: NO_STORE },
    );
  }

  const name = typeof body.name === "string" ? body.name.trim() : "";
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  if (
    !name ||
    name.length > 100 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    email.length > 254
  ) {
    return NextResponse.json(
      { error: "Enter a staff name and valid email address." },
      { status: 400, headers: NO_STORE },
    );
  }

  let uid: string | null = null;
  try {
    const authUser = await getAdminAuth().createUser({
      displayName: name,
      email,
      password: randomBytes(32).toString("hex"),
    });
    uid = authUser.uid;
    await getAdminAuth().setCustomUserClaims(uid, { clinicRole: "receptionist" });
    await getAdminDb().collection("staff").doc(uid).set({
      name,
      email,
      role: "receptionist",
      active: true,
      createdBy: {
        uid: admin.uid,
        name: admin.name || admin.email || admin.uid,
      },
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });
    return NextResponse.json(
      { id: uid, name, email, role: "receptionist", active: true },
      { status: 201, headers: NO_STORE },
    );
  } catch {
    if (uid) {
      try {
        await getAdminAuth().deleteUser(uid);
      } catch (cleanupError) {
        console.error("Failed to remove incomplete staff account", cleanupError);
      }
    }
    return NextResponse.json(
      { error: "Could not create receptionist account. Check whether the email is already in use." },
      { status: 500, headers: NO_STORE },
    );
  }
}

export async function PATCH(req: NextRequest) {
  const admin = await verifyAdminRequest(req);
  if (!admin) {
    return NextResponse.json(
      { error: "Unauthorized" },
      { status: 401, headers: NO_STORE },
    );
  }

  let body: { id?: unknown; active?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON" },
      { status: 400, headers: NO_STORE },
    );
  }

  const id = typeof body.id === "string" ? body.id.trim() : "";
  if (!id || typeof body.active !== "boolean") {
    return NextResponse.json(
      { error: "Invalid staff account update." },
      { status: 400, headers: NO_STORE },
    );
  }

  try {
    const staffRef = getAdminDb().collection("staff").doc(id);
    const staff = await staffRef.get();
    if (!staff.exists) {
      return NextResponse.json(
        { error: "Staff account not found." },
        { status: 404, headers: NO_STORE },
      );
    }
    await staffRef.update({
      active: body.active,
      updatedBy: {
        uid: admin.uid,
        name: admin.name || admin.email || admin.uid,
      },
      updatedAt: FieldValue.serverTimestamp(),
    });
    return NextResponse.json(
      { id, active: body.active },
      { headers: NO_STORE },
    );
  } catch {
    return NextResponse.json(
      { error: "Could not update staff account." },
      { status: 500, headers: NO_STORE },
    );
  }
}
