import { NextResponse } from "next/server";
import { getAdminDb } from "@/lib/firebase/admin";

export async function GET() {
  try {
    const db = getAdminDb();
    const [settingsDoc, servicesSnap, gallerySnap] = await Promise.all([
      db.collection("clinicSettings").doc("main").get(),
      db.collection("services").where("active", "==", true).get(),
      db.collection("gallery").get(),
    ]);

    return NextResponse.json(
      {
        settings: settingsDoc.exists ? settingsDoc.data() : null,
        services: servicesSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
        gallery: gallerySnap.docs.map((d) => ({ id: d.id, ...d.data() })),
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("Failed to load clinic data", error);
    return NextResponse.json(
      { error: "Failed to load clinic data" },
      { status: 500, headers: { "Cache-Control": "no-store" } },
    );
  }
}
