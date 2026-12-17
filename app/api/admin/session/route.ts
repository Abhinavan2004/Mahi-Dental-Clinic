import { NextRequest, NextResponse } from "next/server";
import { verifyClinicStaffRequest } from "@/lib/firebase/admin";

const NO_STORE = { "Cache-Control": "no-store" };

export async function GET(req: NextRequest) {
  const access = await verifyClinicStaffRequest(req);
  if (!access) {
    return NextResponse.json(
      { error: "Unauthorized" },
      { status: 401, headers: NO_STORE },
    );
  }

  return NextResponse.json(
    {
      role: access.role,
      uid: access.user.uid,
      name: access.user.name || access.user.email || "Clinic staff",
      email: access.user.email || "",
    },
    { headers: NO_STORE },
  );
}
