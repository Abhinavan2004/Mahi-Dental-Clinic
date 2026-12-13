import type { NextApiRequest, NextApiResponse } from "next";
import {
  audit,
  ClinicError,
  clinicEnv,
  requireDentist,
  requireIdentity,
  requirePatientAccess,
  responseError,
  text,
} from "../../../lib/clinic-server";

const maxBytes = 10 * 1024 * 1024;
const extensions: Record<string, string> = {
  "application/pdf": "pdf",
  "image/jpeg": "jpg",
  "image/png": "png",
};

async function readFile(req: NextApiRequest) {
  const chunks: Uint8Array[] = [];
  let length = 0;
  for await (const chunk of req) {
    const bytes =
      typeof chunk === "string" ? new TextEncoder().encode(chunk) : chunk;
    length += bytes.byteLength;
    if (length > maxBytes)
      throw new ClinicError("Upload a PDF, PNG or JPEG up to 10 MB.", 413);
    chunks.push(bytes);
  }
  const file = new Uint8Array(length);
  let offset = 0;
  for (const chunk of chunks) {
    file.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return file;
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse,
) {
  res.setHeader("Cache-Control", "no-store");
  try {
    const env = clinicEnv();
    const user = await requireIdentity(req.headers.authorization);
    if (req.method === "POST") {
      const contentLength = Number(req.headers["content-length"] || 0);
      if (contentLength > maxBytes)
        throw new ClinicError("Upload a PDF, PNG or JPEG up to 10 MB.", 413);
      const patientId = text(req.headers["x-patient-id"], "patient", 1, 128);
      const contentType = String(req.headers["content-type"] || "").toLowerCase();
      const extension = extensions[contentType];
      if (!extension)
        throw new ClinicError("Upload a PDF, PNG or JPEG up to 10 MB.");
      await requireDentist(env.DB, user.uid, patientId);
      const file = await readFile(req);
      if (!file.byteLength)
        throw new ClinicError("Select a report file before uploading.");
      const path = `${patientId}/${crypto.randomUUID()}.${extension}`;
      await env.REPORTS.put(path, file, {
        httpMetadata: { contentType },
      });
      return res.status(201).json({ path });
    }
    if (req.method === "GET") {
      const recordId = text(req.query.id, "report", 1, 128);
      const record = await env.DB.prepare(
        "SELECT patient_id, file_path FROM records WHERE id = ? AND kind = 'Report'",
      )
        .bind(recordId)
        .first<{ patient_id: string; file_path: string | null }>();
      if (!record?.file_path)
        throw new ClinicError("Report not found.", 404);
      await requirePatientAccess(env.DB, user.uid, record.patient_id);
      await audit(env.DB, user.uid, "OPEN", "report", recordId);
      const object = await env.REPORTS.get(record.file_path);
      if (!object) throw new ClinicError("Report file not found.", 404);
      res.setHeader(
        "Content-Type",
        object.httpMetadata?.contentType || "application/octet-stream",
      );
      res.setHeader("Content-Length", String(object.size));
      res.setHeader(
        "Content-Disposition",
        'inline; filename="patient-report"',
      );
      return res.status(200).send(Buffer.from(await object.arrayBuffer()));
    }
    if (req.method === "DELETE") {
      const path = text(req.query.path, "report reference", 1, 300);
      const patientId = path.split("/")[0];
      if (!path.startsWith(patientId + "/"))
        throw new ClinicError("Invalid report reference.", 400);
      await requireDentist(env.DB, user.uid, patientId);
      const referenced = await env.DB.prepare(
        "SELECT 1 FROM records WHERE file_path = ?",
      )
        .bind(path)
        .first();
      if (referenced)
        throw new ClinicError("A saved report cannot be removed this way.", 409);
      await env.REPORTS.delete(path);
      return res.status(200).json({ ok: true });
    }
    return res.status(405).end();
  } catch (error) {
    const failure = responseError(error);
    return res.status(failure.status).json({ error: failure.error });
  }
}

export const config = { api: { bodyParser: false } };
