import type { NextApiRequest, NextApiResponse } from "next";
import { clinicEnv, responseError } from "../../../lib/clinic-server";

type Notice = {
  id: string;
  event: string;
  starts_at: string;
  destination: string;
  attempts: number;
};

function sameSecret(input: string, expected: string) {
  const a = new TextEncoder().encode(input);
  const b = new TextEncoder().encode(expected);
  let mismatch = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++)
    mismatch |= (a[i] || 0) ^ (b[i] || 0);
  return mismatch === 0;
}

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse,
) {
  res.setHeader("Cache-Control", "no-store");
  if (!["GET", "POST"].includes(req.method || ""))
    return res.status(405).end();
  const env = clinicEnv();
  const secret = env.CRON_SECRET;
  if (
    !secret ||
    !sameSecret(req.headers.authorization || "", "Bearer " + secret)
  )
    return res.status(401).end();
  try {
    let sent = 0;
    let failed = 0;
    for (const channel of ["email", "whatsapp"] as const) {
      const email = channel === "email";
      const emailKey = env.RESEND_API_KEY;
      const from = env.EMAIL_FROM;
      const waKey = env.WHATSAPP_ACCESS_TOKEN;
      const waId = env.WHATSAPP_PHONE_NUMBER_ID;
      const template = env.WHATSAPP_TEMPLATE_NAME;
      const graph = env.WHATSAPP_GRAPH_VERSION;
      if (email ? !(emailKey && from) : !(waKey && waId && template && graph))
        continue;
      const batch = await env.DB.prepare(
        `UPDATE outbox SET state = 'sending',
           locked_until = strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '+10 minutes'),
           attempts = attempts + 1
         WHERE id IN (
           SELECT id FROM outbox
           WHERE channel = ? AND (
             state = 'pending' OR
             (state = 'sending' AND locked_until < strftime('%Y-%m-%dT%H:%M:%fZ', 'now') AND channel = 'email')
           ) AND attempts < 5
           ORDER BY created_at LIMIT 20
         )
         RETURNING id, event, starts_at, destination, attempts`,
      )
        .bind(channel)
        .all<Notice>();
      for (const item of batch.results) {
        const time =
          new Intl.DateTimeFormat("en-IN", {
            timeZone: "Asia/Kolkata",
            dateStyle: "medium",
            timeStyle: "short",
          }).format(new Date(item.starts_at)) + " IST";
        const body = email
          ? {
              from,
              to: [item.destination],
              subject: "MAHIDENTAL CARE appointment update",
              text:
                "Your appointment for " +
                time +
                " was " +
                item.event +
                ". Sign in to your patient portal for details.",
            }
          : {
              messaging_product: "whatsapp",
              to: item.destination.replace("+", ""),
              type: "template",
              template: {
                name: template,
                language: {
                  code: env.WHATSAPP_TEMPLATE_LANGUAGE || "en",
                },
                components: [
                  {
                    type: "body",
                    parameters: [
                      { type: "text", text: item.event },
                      { type: "text", text: time },
                    ],
                  },
                ],
              },
            };
        let state = "failed";
        try {
          const response = await fetch(
            email
              ? "https://api.resend.com/emails"
              : "https://graph.facebook.com/" + graph + "/" + waId + "/messages",
            {
              method: "POST",
              headers: {
                Authorization: "Bearer " + (email ? emailKey : waKey),
                "Content-Type": "application/json",
                ...(email ? { "Idempotency-Key": item.id } : {}),
              },
              body: JSON.stringify(body),
              signal: AbortSignal.timeout(5000),
            },
          );
          state = response.ok
            ? "sent"
            : response.status === 429 && item.attempts < 5
              ? "pending"
              : "failed";
        } catch (error) {
          console.error("Appointment notification delivery failed", error);
          state = email && item.attempts < 5 ? "pending" : "uncertain";
        }
        const updated = await env.DB.prepare(
          "UPDATE outbox SET state = ?, locked_until = NULL WHERE id = ? AND state = 'sending'",
        )
          .bind(state, item.id)
          .run();
        if (!updated.success)
          return res
            .status(503)
            .json({ error: "Queue state could not be updated." });
        if (state === "sent") sent++;
        else failed++;
      }
    }
    return res.json({ sent, failed });
  } catch (error) {
    const failure = responseError(error);
    return res.status(failure.status).json({ error: failure.error });
  }
}
