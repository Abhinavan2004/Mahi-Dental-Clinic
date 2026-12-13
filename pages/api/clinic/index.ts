import type { NextApiRequest, NextApiResponse } from "next";
import {
  audit,
  ClinicError,
  clinicEnv,
  profile,
  requireAdmin,
  requireDentist,
  requireIdentity,
  requirePatientAccess,
  requireStaff,
  responseError,
  runBatch,
  text,
  phone,
  userRole,
  visitRows,
} from "../../../lib/clinic-server";

type VisitRow = {
  id: string;
  patient_id: string;
  patient_name: string;
  treatment: string;
  status: string;
  slot_starts_at: string | null;
  dentist_id: string | null;
};

const appointmentSelect = `
  SELECT a.id, a.patient_id, a.patient_name, a.treatment, a.status,
         s.starts_at AS slot_starts_at, s.dentist_id
  FROM appointments a LEFT JOIN slots s ON s.id = a.slot_id`;

function statement(
  env: ReturnType<typeof clinicEnv>,
  query: string,
  ...values: unknown[]
) {
  return env.DB.prepare(query).bind(...values);
}

function notice(
  env: ReturnType<typeof clinicEnv>,
  appointmentId: string,
  event: string,
  channel: "email" | "whatsapp",
  destination: string,
  startsAt: string,
) {
  return statement(
    env,
    `INSERT INTO outbox (id, appointment_id, event, channel, destination, starts_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
    crypto.randomUUID(),
    appointmentId,
    event,
    channel,
    destination,
    startsAt,
  );
}

function conditionalNotice(
  env: ReturnType<typeof clinicEnv>,
  appointmentId: string,
  event: string,
  channel: "email" | "whatsapp",
  destination: string,
  startsAt: string,
  status: string,
  slotId: string,
) {
  return statement(
    env,
    `INSERT INTO outbox (id, appointment_id, event, channel, destination, starts_at)
     SELECT ?, ?, ?, ?, ?, ?
     WHERE EXISTS (
       SELECT 1 FROM appointments WHERE id = ? AND status = ? AND slot_id = ?
     )`,
    crypto.randomUUID(),
    appointmentId,
    event,
    channel,
    destination,
    startsAt,
    appointmentId,
    status,
    slotId,
  );
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse,
) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).end();
  try {
    const body = (req.body || {}) as Record<string, unknown>;
    const action = text(body.action, "clinic action", 1, 50);
    const env = clinicEnv();
    if (action === "availability") {
      const [dentists, slots] = await Promise.all([
        env.DB.prepare(
          "SELECT id, name FROM dentists WHERE active = 1 ORDER BY name",
        ).all(),
        env.DB.prepare(
          `SELECT s.id, s.dentist_id, s.starts_at
           FROM slots s JOIN dentists d ON d.id = s.dentist_id
           WHERE d.active = 1 AND datetime(s.starts_at) > datetime('now')
             AND datetime(s.starts_at) < datetime('now', '+120 days')
             AND NOT EXISTS (
               SELECT 1 FROM appointments a
               WHERE a.slot_id = s.id AND a.status <> 'cancelled'
             )
           ORDER BY s.starts_at LIMIT 3000`,
        ).all(),
      ]);
      return res.json({ dentists: dentists.results, slots: slots.results });
    }
    if (action === "public-content") {
      const { results } = await env.DB.prepare(
        "SELECT id, section, title, body, url FROM content WHERE published = 1 ORDER BY title",
      ).all();
      return res.json(results);
    }
    if (action === "aftercare-read") {
      const id = text(body.procedureId, "procedure", 1, 100);
      const row = await env.DB.prepare(
        "SELECT instructions FROM aftercare WHERE procedure_id = ?",
      )
        .bind(id)
        .first<{ instructions: string }>();
      return res.json(row || {});
    }

    const user = await requireIdentity(req.headers.authorization);
    await profile(env.DB, user);
    if (action === "user-data") {
      const [role, rows] = await Promise.all([
        userRole(env.DB, user.uid),
        env.DB.prepare(
          appointmentSelect +
            " WHERE a.patient_id = ? ORDER BY a.created_at DESC",
        )
          .bind(user.uid)
          .all<VisitRow>(),
      ]);
      return res.json({ role, visits: visitRows(rows.results) });
    }
    if (action === "patient-directory") {
      await requireStaff(env.DB, user.uid);
      await audit(env.DB, user.uid, "VIEW", "patient directory");
      const { results } = await env.DB.prepare(
        `SELECT p.id AS patient_id, p.email,
                COALESCE((SELECT a.patient_name FROM appointments a
                  WHERE a.patient_id = p.id ORDER BY a.created_at DESC LIMIT 1), '') AS patient_name
         FROM profiles p
         WHERE EXISTS (
           SELECT 1 FROM team t WHERE t.user_id = ? AND t.role = 'admin'
         ) OR EXISTS (
           SELECT 1 FROM care_team c
           JOIN team t ON t.dentist_id = c.dentist_id
           WHERE c.patient_id = p.id AND t.user_id = ?
         )
         ORDER BY p.created_at DESC LIMIT 1000`,
      )
        .bind(user.uid, user.uid)
        .all();
      return res.json(results);
    }
    if (action === "schedule-list") {
      await requireStaff(env.DB, user.uid);
      const { results } = await env.DB.prepare(
        appointmentSelect +
          ` WHERE EXISTS (
              SELECT 1 FROM team t
              LEFT JOIN care_team c ON c.dentist_id = t.dentist_id
              WHERE t.user_id = ? AND (t.role = 'admin' OR c.patient_id = a.patient_id)
            )
            ORDER BY a.created_at DESC LIMIT 300`,
      )
        .bind(user.uid)
        .all<VisitRow>();
      return res.json(visitRows(results));
    }
    if (action === "content-list") {
      await requireAdmin(env.DB, user.uid);
      const { results } = await env.DB.prepare(
        "SELECT id, section, title, body, url, published FROM content ORDER BY section, title",
      ).all();
      return res.json(
        results.map((row) => ({
          ...row,
          published: Boolean(row.published),
        })),
      );
    }
    if (action === "audit-list") {
      await requireAdmin(env.DB, user.uid);
      const { results } = await env.DB.prepare(
        "SELECT id, action, resource, at, actor FROM audit ORDER BY id DESC LIMIT 100",
      ).all();
      return res.json(results);
    }
    if (action === "revenue-summary") {
      await requireAdmin(env.DB, user.uid);
      const { results } = await env.DB.prepare(
        `SELECT strftime('%Y-%m', created_at) AS month,
                COALESCE(SUM(CASE WHEN kind = 'Bill' THEN amount ELSE 0 END), 0) AS billed,
                COALESCE(SUM(CASE WHEN kind = 'Receipt' THEN amount ELSE 0 END), 0) AS received
         FROM records WHERE kind IN ('Bill', 'Receipt')
         GROUP BY strftime('%Y-%m', created_at) ORDER BY month DESC LIMIT 24`,
      ).all();
      return res.json(results);
    }
    if (action === "chart-read") {
      const patientId = text(body.patientId, "patient", 1, 128);
      await requirePatientAccess(env.DB, user.uid, patientId);
      await audit(env.DB, user.uid, "VIEW", "chart", patientId);
      const { results } = await env.DB.prepare(
        `SELECT id, kind, title, body, created_at, file_path, tooth, amount
         FROM records WHERE patient_id = ? ORDER BY created_at DESC`,
      )
        .bind(patientId)
        .all();
      return res.json(results);
    }
    if (action === "book-visit") {
      const slotId = text(body.slotId, "appointment time", 1, 128);
      const patientName = text(body.name, "patient name", 2, 100);
      const mobile = phone(body.mobile);
      const treatment = text(body.treatment, "treatment", 2, 120);
      const whatsapp = body.whatsapp === true;
      const slot = await env.DB.prepare(
        `SELECT s.id, s.dentist_id, s.starts_at FROM slots s
         JOIN dentists d ON d.id = s.dentist_id
         WHERE s.id = ? AND d.active = 1 AND datetime(s.starts_at) > datetime('now')
           AND NOT EXISTS (SELECT 1 FROM appointments a WHERE a.slot_id = s.id AND a.status <> 'cancelled')`,
      )
        .bind(slotId)
        .first<{ id: string; dentist_id: string; starts_at: string }>();
      if (!slot) throw new ClinicError("Choose a future available time.", 409);
      const id = crypto.randomUUID();
      const statements = [
        statement(
          env,
          `INSERT INTO appointments (id, patient_id, slot_id, patient_name, mobile, treatment, whatsapp)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          id,
          user.uid,
          slotId,
          patientName,
          mobile,
          treatment,
          whatsapp ? 1 : 0,
        ),
        statement(
          env,
          "INSERT OR IGNORE INTO care_team (patient_id, dentist_id) VALUES (?, ?)",
          user.uid,
          slot.dentist_id,
        ),
        statement(
          env,
          "INSERT INTO audit (actor, action, resource, resource_id) VALUES (?, 'INSERT', 'appointments', ?)",
          user.uid,
          id,
        ),
        notice(env, id, "booked", "email", user.email!, slot.starts_at),
      ];
      if (whatsapp)
        statements.push(
          notice(env, id, "booked", "whatsapp", mobile, slot.starts_at),
        );
      await runBatch(env.DB, statements);
      return res.json({ id });
    }
    if (action === "visit-change") {
      const id = text(body.visitId, "appointment", 1, 128);
      const change = text(body.change, "appointment action", 1, 20);
      if (!["move", "cancel", "complete"].includes(change))
        throw new ClinicError("Unsupported appointment action.");
      const current = await env.DB.prepare(
        `SELECT a.id, a.patient_id, a.patient_name, a.mobile, a.whatsapp,
                a.status, a.slot_id, s.starts_at, s.dentist_id
         FROM appointments a JOIN slots s ON s.id = a.slot_id WHERE a.id = ?`,
      )
        .bind(id)
        .first<{
          id: string;
          patient_id: string;
          patient_name: string;
          mobile: string;
          whatsapp: number;
          status: string;
          slot_id: string;
          starts_at: string;
          dentist_id: string;
        }>();
      if (!current) throw new ClinicError("Appointment not found.", 404);
      const role = await userRole(env.DB, user.uid);
      const assigned = await env.DB.prepare(
        `SELECT 1 FROM team t JOIN care_team c ON c.dentist_id = t.dentist_id
         WHERE t.user_id = ? AND t.role = 'dentist' AND c.patient_id = ?`,
      )
        .bind(user.uid, current.patient_id)
        .first();
      const staff = role === "admin" || !!assigned;
      if (current.patient_id !== user.uid && !staff)
        throw new ClinicError("Access denied.", 403);
      if (change === "complete" && !staff)
        throw new ClinicError("Staff access required.", 403);
      if (current.status !== "booked")
        throw new ClinicError("Appointment is already closed.", 409);
      if (Date.parse(current.starts_at) <= Date.now())
        throw new ClinicError("This visit has already started.", 409);
      let nextSlot = current.slot_id;
      let startsAt = current.starts_at;
      let nextDentist = current.dentist_id;
      if (change === "move") {
        nextSlot = text(body.slotId, "new appointment time", 1, 128);
        const slot = await env.DB.prepare(
          `SELECT s.dentist_id, s.starts_at FROM slots s
           JOIN dentists d ON d.id = s.dentist_id
           WHERE s.id = ? AND d.active = 1 AND datetime(s.starts_at) > datetime('now')
             AND NOT EXISTS (SELECT 1 FROM appointments a WHERE a.slot_id = s.id AND a.status <> 'cancelled')`,
        )
          .bind(nextSlot)
          .first<{ dentist_id: string; starts_at: string }>();
        if (!slot) throw new ClinicError("Choose a future available time.", 409);
        startsAt = slot.starts_at;
        nextDentist = slot.dentist_id;
      }
      const nextStatus = change === "cancel" ? "cancelled" : change === "complete" ? "completed" : "booked";
      const statements = [
        statement(
          env,
          `UPDATE appointments SET status = ?, slot_id = ?
           WHERE id = ? AND status = 'booked' AND slot_id = ?`,
          nextStatus,
          nextSlot,
          id,
          current.slot_id,
        ),
        statement(
          env,
          `INSERT INTO audit (actor, action, resource, resource_id)
           SELECT ?, 'UPDATE', 'appointments', ?
           WHERE EXISTS (SELECT 1 FROM appointments WHERE id = ? AND status = ? AND slot_id = ?)`,
          user.uid,
          id,
          id,
          nextStatus,
          nextSlot,
        ),
      ];
      if (change === "move")
        statements.push(
          statement(
            env,
            `INSERT OR IGNORE INTO care_team (patient_id, dentist_id)
             SELECT ?, ? WHERE EXISTS (
               SELECT 1 FROM appointments WHERE id = ? AND status = ? AND slot_id = ?
             )`,
            current.patient_id,
            nextDentist,
            id,
            nextStatus,
            nextSlot,
          ),
        );
      const patientEmail =
        (await env.DB.prepare("SELECT email FROM profiles WHERE id = ?")
          .bind(current.patient_id)
          .first<{ email: string }>())?.email || user.email!;
      statements.push(
        conditionalNotice(
          env,
          id,
          change === "move" ? "rescheduled" : nextStatus,
          "email",
          patientEmail,
          startsAt,
          nextStatus,
          nextSlot,
        ),
      );
      if (current.whatsapp)
        statements.push(
          conditionalNotice(
            env,
            id,
            change === "move" ? "rescheduled" : nextStatus,
            "whatsapp",
            current.mobile,
            startsAt,
            nextStatus,
            nextSlot,
          ),
        );
      await runBatch(env.DB, statements, true);
      return res.json({ id });
    }
    if (action === "record-create") {
      const patientId = text(body.patientId, "patient", 1, 128);
      await requireDentist(env.DB, user.uid, patientId);
      const kind = text(body.kind, "record type", 1, 20);
      if (!["Note", "Plan", "Chart", "Progress", "Aftercare", "Bill", "Receipt", "Report"].includes(kind))
        throw new ClinicError("Unsupported record type.");
      if (kind === "Aftercare" && (await userRole(env.DB, user.uid)) !== "dentist")
        throw new ClinicError("Only the treating dentist can approve aftercare.", 403);
      const title = text(body.title, "record title", 1, 200);
      const detail = text(body.body, "record details", 0, 10000);
      const tooth = body.tooth ? Number(body.tooth) : null;
      if (tooth !== null && (!Number.isInteger(tooth) || tooth < 11 || tooth > 48 || ![1, 2, 3, 4].includes(Math.floor(tooth / 10)) || tooth % 10 < 1 || tooth % 10 > 8))
        throw new ClinicError("Choose a valid tooth number.");
      const amount =
        kind === "Bill" || kind === "Receipt" ? Number(body.amount) : null;
      if (amount !== null && (!Number.isFinite(amount) || amount < 0))
        throw new ClinicError("Enter a valid amount.");
      const filePath = body.filePath
        ? text(body.filePath, "report reference", 1, 300)
        : null;
      if (kind === "Report" && !filePath)
        throw new ClinicError("Upload a report before saving it.");
      if (
        filePath &&
        !filePath.startsWith(patientId + "/")
      )
        throw new ClinicError("Invalid report reference.", 403);
      if (filePath && kind !== "Report")
        throw new ClinicError("Only report records can include a file.", 400);
      const id = crypto.randomUUID();
      await runBatch(env.DB, [
        statement(
          env,
          `INSERT INTO records (id, patient_id, kind, title, body, tooth, amount, file_path, created_by)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          id,
          patientId,
          kind,
          title,
          detail,
          tooth,
          amount,
          filePath,
          user.uid,
        ),
        statement(
          env,
          "INSERT INTO audit (actor, action, resource, resource_id) VALUES (?, 'INSERT', 'records', ?)",
          user.uid,
          id,
        ),
      ]);
      return res.json({ id });
    }
    if (action === "care-assign") {
      await requireAdmin(env.DB, user.uid);
      const patientId = text(body.patientId, "patient", 1, 128);
      const dentistId = text(body.dentistId, "dentist", 1, 128);
      await runBatch(env.DB, [
        statement(
          env,
          "INSERT OR IGNORE INTO care_team (patient_id, dentist_id) VALUES (?, ?)",
          patientId,
          dentistId,
        ),
        statement(
          env,
          "INSERT INTO audit (actor, action, resource, resource_id) VALUES (?, 'INSERT', 'care_team', ?)",
          user.uid,
          patientId,
        ),
      ]);
      return res.json({ ok: true });
    }
    if (action === "schedule-patient") {
      await requireAdmin(env.DB, user.uid);
      const patientId = text(body.patientId, "patient", 1, 128);
      const slotId = text(body.slotId, "appointment time", 1, 128);
      const patientName = text(body.name, "patient name", 2, 100);
      const mobile = phone(body.mobile);
      const treatment = text(body.treatment, "treatment", 2, 120);
      const patient = await env.DB.prepare(
        "SELECT email FROM profiles WHERE id = ?",
      )
        .bind(patientId)
        .first<{ email: string }>();
      if (!patient) throw new ClinicError("Patient account not found.", 404);
      const slot = await env.DB.prepare(
        `SELECT s.dentist_id, s.starts_at FROM slots s
         JOIN dentists d ON d.id = s.dentist_id
         WHERE s.id = ? AND d.active = 1 AND datetime(s.starts_at) > datetime('now')
           AND NOT EXISTS (SELECT 1 FROM appointments a WHERE a.slot_id = s.id AND a.status <> 'cancelled')`,
      )
        .bind(slotId)
        .first<{ dentist_id: string; starts_at: string }>();
      if (!slot) throw new ClinicError("Choose a future available time.", 409);
      const id = crypto.randomUUID();
      const statements = [
        statement(
          env,
          `INSERT INTO appointments (id, patient_id, slot_id, patient_name, mobile, treatment)
           VALUES (?, ?, ?, ?, ?, ?)`,
          id,
          patientId,
          slotId,
          patientName,
          mobile,
          treatment,
        ),
        statement(
          env,
          "INSERT OR IGNORE INTO care_team (patient_id, dentist_id) VALUES (?, ?)",
          patientId,
          slot.dentist_id,
        ),
        statement(
          env,
          "INSERT INTO audit (actor, action, resource, resource_id) VALUES (?, 'INSERT', 'appointments', ?)",
          user.uid,
          id,
        ),
        notice(env, id, "booked", "email", patient.email, slot.starts_at),
      ];
      await runBatch(env.DB, statements);
      return res.json({ id });
    }
    if (action === "dentist-create") {
      await requireAdmin(env.DB, user.uid);
      const id = crypto.randomUUID();
      const name = text(body.name, "dentist name", 2, 120);
      await runBatch(env.DB, [
        statement(env, "INSERT INTO dentists (id, name) VALUES (?, ?)", id, name),
        statement(
          env,
          "INSERT INTO audit (actor, action, resource, resource_id) VALUES (?, 'INSERT', 'dentists', ?)",
          user.uid,
          id,
        ),
      ]);
      return res.json({ id });
    }
    if (action === "slot-create") {
      await requireAdmin(env.DB, user.uid);
      const dentistId = text(body.dentistId, "dentist", 1, 128);
      const startsAt = text(body.startsAt, "appointment time", 1, 50);
      if (!Number.isFinite(Date.parse(startsAt)) || Date.parse(startsAt) <= Date.now())
        throw new ClinicError("Choose a future appointment time.");
      const id = crypto.randomUUID();
      await runBatch(env.DB, [
        statement(
          env,
          "INSERT INTO slots (id, dentist_id, starts_at) VALUES (?, ?, ?)",
          id,
          dentistId,
          new Date(startsAt).toISOString(),
        ),
        statement(
          env,
          "INSERT INTO audit (actor, action, resource, resource_id) VALUES (?, 'INSERT', 'slots', ?)",
          user.uid,
          id,
        ),
      ]);
      return res.json({ id });
    }
    if (action === "content-save") {
      await requireAdmin(env.DB, user.uid);
      const id = body.id ? text(body.id, "content id", 1, 128) : crypto.randomUUID();
      const section = text(body.section, "content section", 1, 100);
      const title = text(body.title, "content title", 1, 200);
      const detail = text(body.body, "content details", 1, 10000);
      const url = body.url ? text(body.url, "HTTPS URL", 1, 2048) : null;
      if (url && !url.startsWith("https://"))
        throw new ClinicError("Use an HTTPS link.");
      const published = body.published === true ? 1 : 0;
      if (body.id) {
        const existing = await env.DB.prepare(
          "SELECT 1 FROM content WHERE id = ?",
        )
          .bind(id)
          .first();
        if (!existing) throw new ClinicError("Content entry not found.", 404);
      }
      const query = body.id
        ? "UPDATE content SET section = ?, title = ?, body = ?, url = ?, published = ? WHERE id = ?"
        : "INSERT INTO content (section, title, body, url, published, id) VALUES (?, ?, ?, ?, ?, ?)";
      await runBatch(env.DB, [
        statement(env, query, section, title, detail, url, published, id),
        statement(
          env,
          "INSERT INTO audit (actor, action, resource, resource_id) VALUES (?, ?, 'content', ?)",
          user.uid,
          body.id ? "UPDATE" : "INSERT",
          id,
        ),
      ]);
      return res.json({ id });
    }
    if (action === "aftercare-save") {
      if ((await userRole(env.DB, user.uid)) !== "dentist")
        throw new ClinicError("Only a dentist can approve aftercare.", 403);
      const procedureId = text(body.procedureId, "procedure", 1, 100);
      const instructions = text(body.instructions, "aftercare instructions", 1, 10000);
      const reviewedAt = new Date().toISOString();
      await runBatch(env.DB, [
        statement(
          env,
          `INSERT INTO aftercare (procedure_id, instructions, reviewer, reviewed_at)
           VALUES (?, ?, ?, ?)
           ON CONFLICT(procedure_id) DO UPDATE SET instructions=excluded.instructions,
             reviewer=excluded.reviewer, reviewed_at=excluded.reviewed_at`,
          procedureId,
          instructions,
          user.uid,
          reviewedAt,
        ),
        statement(
          env,
          "INSERT INTO audit (actor, action, resource, resource_id) VALUES (?, 'UPSERT', 'aftercare', ?)",
          user.uid,
          procedureId,
        ),
      ]);
      return res.json({ ok: true });
    }
    throw new ClinicError("Unknown clinic action.", 404);
  } catch (error) {
    const failure = responseError(error);
    return res.status(failure.status).json({ error: failure.error });
  }
}
