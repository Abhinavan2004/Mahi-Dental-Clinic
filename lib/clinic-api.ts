"use client";
import { auth } from "@/lib/clinic";

export async function clinicRequest<T>(
  action: string,
  data: Record<string, unknown> = {},
): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (auth?.currentUser)
    headers.Authorization = "Bearer " + (await auth.currentUser.getIdToken());
  const response = await fetch("/api/clinic", {
    method: "POST",
    headers,
    body: JSON.stringify({ ...data, action }),
  });
  const result = (await response.json().catch(() => ({}))) as {
    error?: unknown;
  } & T;
  if (!response.ok)
    throw Error(
      typeof result.error === "string"
        ? result.error
        : "The clinic service could not complete this request.",
    );
  return result as T;
}

export async function uploadClinicReport(patientId: string, file: File) {
  if (!auth?.currentUser) throw Error("Sign in again before uploading a report.");
  const response = await fetch("/api/clinic/report", {
    method: "POST",
    headers: {
      Authorization: "Bearer " + (await auth.currentUser.getIdToken()),
      "Content-Type": file.type,
      "X-Patient-Id": patientId,
    },
    body: file,
  });
  const result = (await response.json().catch(() => ({}))) as {
    error?: unknown;
    path?: unknown;
  };
  if (!response.ok)
    throw Error(
      typeof result.error === "string"
        ? result.error
        : "The report could not be uploaded.",
    );
  if (typeof result.path !== "string")
    throw Error("The report upload returned an invalid reference.");
  return result.path;
}

export async function openClinicReport(id: string) {
  if (!auth?.currentUser) throw Error("Sign in again to open this report.");
  const response = await fetch(
    "/api/clinic/report?id=" + encodeURIComponent(id),
    {
      headers: {
        Authorization: "Bearer " + (await auth.currentUser.getIdToken()),
      },
    },
  );
  if (!response.ok) {
    const result = (await response.json().catch(() => ({}))) as {
      error?: unknown;
    };
    throw Error(
      typeof result.error === "string"
        ? result.error
        : "Report access is unavailable.",
    );
  }
  return URL.createObjectURL(await response.blob());
}

export async function deleteClinicUpload(path: string) {
  if (!auth?.currentUser) return;
  const response = await fetch(
    "/api/clinic/report?path=" + encodeURIComponent(path),
    {
    method: "DELETE",
    headers: {
      Authorization: "Bearer " + (await auth.currentUser.getIdToken()),
    },
    },
  );
  if (!response.ok)
    throw Error("The unused report upload could not be removed.");
}
