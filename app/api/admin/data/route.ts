import { NextRequest, NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { getAdminDb, verifyAdminRequest } from "@/lib/firebase/admin";
import { deleteImage } from "@/lib/cloudinary";

const NO_STORE = { "Cache-Control": "no-store" };
const COLLECTIONS = new Set(["services", "gallery", "clinicSettings"]);

export async function GET(req: NextRequest) {
  const admin = await verifyAdminRequest(req);
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401, headers: NO_STORE });
  }

  const col = req.nextUrl.searchParams.get("collection") || "";
  if (!COLLECTIONS.has(col)) {
    return NextResponse.json({ error: "Invalid collection" }, { status: 400, headers: NO_STORE });
  }

  try {
    const snap = await getAdminDb().collection(col).get();
    const items = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    return NextResponse.json({ items }, { headers: NO_STORE });
  } catch {
    return NextResponse.json({ error: "Failed to load data" }, { status: 500, headers: NO_STORE });
  }
}

export async function POST(req: NextRequest) {
  const admin = await verifyAdminRequest(req);
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401, headers: NO_STORE });
  }

  let body: { collection?: string; id?: string; data?: Record<string, unknown> };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400, headers: NO_STORE });
  }

  const col = String(body.collection || "");
  if (!COLLECTIONS.has(col) || !body.data || typeof body.data !== "object") {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400, headers: NO_STORE });
  }

  try {
    const db = getAdminDb();
    const payload = {
      ...body.data,
      updatedAt: FieldValue.serverTimestamp(),
    };

    if (body.id) {
      await db.collection(col).doc(body.id).set(payload, { merge: true });
      return NextResponse.json({ id: body.id }, { headers: NO_STORE });
    }

    const docRef = await db.collection(col).add({
      ...payload,
      createdAt: FieldValue.serverTimestamp(),
    });
    return NextResponse.json({ id: docRef.id }, { status: 201, headers: NO_STORE });
  } catch {
    return NextResponse.json({ error: "Failed to save item" }, { status: 500, headers: NO_STORE });
  }
}

export async function DELETE(req: NextRequest) {
  const admin = await verifyAdminRequest(req);
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401, headers: NO_STORE });
  }

  let body: { collection?: string; id?: string; publicId?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400, headers: NO_STORE });
  }

  const col = String(body.collection || "");
  const id = String(body.id || "").trim();
  if (!COLLECTIONS.has(col) || !id) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400, headers: NO_STORE });
  }

  try {
    const docRef = getAdminDb().collection(col).doc(id);
    const snap = await docRef.get();
    const docData = snap.data();
    const storedPublicId = docData?.publicId || docData?.imagePublicId;
    if (typeof storedPublicId === "string" && storedPublicId) {
      await deleteImage(storedPublicId);
    }
    await docRef.delete();
    return NextResponse.json({ deleted: id }, { headers: NO_STORE });
  } catch {
    return NextResponse.json({ error: "Failed to delete item" }, { status: 500, headers: NO_STORE });
  }
}
