"use client";
import { useEffect, useState } from "react";
import { quadrants, toothName } from "@/lib/teeth";
import {
  Entry,
  errorText,
  sections,
  stamp,
} from "@/lib/clinic";
import {
  clinicRequest,
  deleteClinicUpload,
  uploadClinicReport,
} from "@/lib/clinic-api";
import { Dentist, Slot, SlotPicker, treatments, Visit } from "./Care";
import { Chart } from "./Chart";
import data from "@/data/clinical.json";
type Patient = { patient_id: string; email: string; patient_name: string };
type Audit = {
  id: number;
  action: string;
  resource: string;
  at: string;
  actor: string;
};
export default function Team({
  role,
  dentists,
  slots,
  changed,
}: {
  role: string;
  dentists: Dentist[];
  slots: Slot[];
  changed: () => void;
}) {
  const admin = role === "admin",
    tabs = admin
      ? [
          "Patients",
          "Schedule",
          "Availability",
          "Website content",
          "Revenue",
          "Audit log",
        ]
      : ["Patients", "Schedule", "Approve aftercare"];
  const [tab, view] = useState("Patients"),
    [people, patients] = useState<Patient[]>([]),
    [patient, pick] = useState(""),
    [visits, appointments] = useState<Visit[]>([]),
    [revision, reload] = useState(0),
    [message, note] = useState(""),
    [busy, wait] = useState(false),
    [kind, type] = useState("Note"),
    [entries, content] = useState<(Entry & { published: boolean })[]>([]),
    [editing, edit] = useState(""),
    [logs, audit] = useState<Audit[]>([]),
    [revenue, totals] = useState<
      { month: string; billed: number; received: number }[]
    >([]),
    [procedure, guide] = useState(data.procedures[0].id),
    [slot, choose] = useState(""),
    [visit, modify] = useState(""),
    [action, setAction] = useState(""),
    [reviewText, draft] = useState("");
  const entry = entries.find((e) => e.id === editing);
  useEffect(() => {
    let active = true;
    async function read() {
      if (tab === "Patients" || tab === "Schedule") {
        const result = await clinicRequest<Patient[]>("patient-directory");
        if (!active) return;
        patients(result);
      }
      if (tab === "Schedule") {
        const result = await clinicRequest<Visit[]>("schedule-list");
        if (active) appointments(result);
      }
      if (tab === "Website content") {
        const result = await clinicRequest<
          (Entry & { published: boolean })[]
        >("content-list");
        if (active) content(result);
      }
      if (tab === "Audit log") {
        const result = await clinicRequest<Audit[]>("audit-list");
        if (active) audit(result);
      }
      if (tab === "Revenue") {
        const result = await clinicRequest<
          { month: string; billed: number; received: number }[]
        >("revenue-summary");
        if (active) totals(result);
      }
    }
    read().catch((error) => note(errorText(error)));
    return () => {
      active = false;
    };
  }, [revision, tab]);
  useEffect(() => {
    if (tab !== "Approve aftercare") return;
    let active = true;
    clinicRequest<{ instructions?: string }>("aftercare-read", {
      procedureId: procedure,
    })
      .then((result) => {
        if (active)
          draft(
            result.instructions ||
              data.procedures.find((p) => p.id === procedure)?.draftAftercare ||
              "",
          );
      })
      .catch((error) => {
        if (active) note(errorText(error));
      });
    return () => {
      active = false;
    };
  }, [tab, procedure]);
  async function run(job: () => Promise<void>) {
    if (busy) return;
    wait(true);
    note("");
    try {
      await job();
      note("Saved to the clinic database.");
      reload((v) => v + 1);
      changed();
    } catch (e) {
      note(e instanceof Error ? e.message : "The change could not be saved.");
    } finally {
      wait(false);
    }
  }
  function submit(
    e: React.FormEvent<HTMLFormElement>,
    job: (f: FormData) => Promise<void>,
  ) {
    e.preventDefault();
    const form = e.currentTarget,
      f = new FormData(form);
    run(async () => {
      await job(f);
      form.reset();
    });
  }
  const get = (f: FormData, name: string) => String(f.get(name) || "").trim();
  const patientList = (
    <label>
      Patient
      <select required value={patient} onChange={(e) => pick(e.target.value)}>
        <option value="">Choose a patient</option>
        {people.map((p) => (
          <option key={p.patient_id} value={p.patient_id}>
            {p.patient_name || p.email} · {p.email}
          </option>
        ))}
      </select>
    </label>
  );
  async function saveRecord(f: FormData) {
    let path: string | null = null;
    const file = f.get("report") as File | null;
    if (kind === "Report" && file?.size) {
      if (
        file.size > 10485760 ||
        !["image/png", "image/jpeg", "application/pdf"].includes(file.type)
      )
        throw Error("Upload a PDF, PNG or JPEG up to 10 MB.");
      path = await uploadClinicReport(patient, file);
    }
    try {
      await clinicRequest("record-create", {
        patientId: patient,
        kind,
        title: get(f, "title"),
        body: get(f, "body"),
        tooth: Number(get(f, "tooth")) || null,
        amount: ["Bill", "Receipt"].includes(kind)
          ? Number(get(f, "amount"))
          : null,
        filePath: path,
      });
    } catch (error) {
      if (path) {
        try {
          await deleteClinicUpload(path);
        } catch (cleanupError) {
          console.error("Could not remove the failed report upload", cleanupError);
        }
      }
      throw error;
    }
  }
  return (
    <div className="team">
      <div className="control-strip">
        {tabs.map((s) => (
          <button
            key={s}
            className="chip"
            aria-pressed={tab === s}
            onClick={() => {
              view(s);
              note("");
              modify("");
            }}
          >
            {s}
          </button>
        ))}
      </div>
      {tab === "Patients" && (
        <>
          {patientList}
          {patient && (
            <>
              <Chart key={patient} patient={patient} revision={revision} />
              <h3>Add to patient chart</h3>
              <form className="stack" onSubmit={(e) => submit(e, saveRecord)}>
                <div className="form-grid">
                  <label>
                    Record type
                    <select value={kind} onChange={(e) => type(e.target.value)}>
                      {[
                        "Note",
                        "Plan",
                        "Chart",
                        "Progress",
                        "Report",
                        "Bill",
                        "Receipt",
                        ...(admin ? [] : ["Aftercare"]),
                      ].map((t) => (
                        <option key={t}>{t}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    FDI tooth
                    <select name="tooth">
                      <option value="">Whole mouth</option>
                      {quadrants.map(({ label, teeth }) => (
                        <optgroup key={label} label={label}>
                          {teeth.map((n) => (
                            <option key={n} value={n}>
                              {n} · {toothName(n)}
                            </option>
                          ))}
                        </optgroup>
                      ))}
                    </select>
                  </label>
                </div>
                <label>
                  Title
                  <input required name="title" maxLength={200} />
                </label>
                <label>
                  Details
                  <textarea required name="body" />
                </label>
                {["Bill", "Receipt"].includes(kind) && (
                  <label>
                    Amount in INR
                    <input
                      type="number"
                      required
                      name="amount"
                      min="0"
                      step=".01"
                    />
                  </label>
                )}
                {kind === "Report" && (
                  <label>
                    X-ray or report
                    <input
                      required
                      name="report"
                      type="file"
                      accept="application/pdf,image/jpeg,image/png"
                    />
                  </label>
                )}
                <button disabled={busy} className="btn secondary">
                  {kind === "Aftercare"
                    ? "Approve and save patient instructions"
                    : "Save record"}
                </button>
              </form>
              {admin && (
                <form
                  className="stack"
                  onSubmit={(e) =>
                    submit(e, async (f) =>
                      clinicRequest("care-assign", {
                        patientId: patient,
                        dentistId: get(f, "dentist"),
                      }),
                    )
                  }
                >
                  <label>
                    Assign treating dentist
                    <select required name="dentist">
                      <option value="">Select dentist</option>
                      {dentists.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <button className="chip" disabled={busy}>
                    Save care team assignment
                  </button>
                </form>
              )}
            </>
          )}
        </>
      )}
      {tab === "Schedule" && (
        <>
          {admin && (
            <details>
              <summary>Schedule a visit for a patient</summary>
              <form
                className="stack"
                onSubmit={(e) =>
                  submit(e, async (f) => {
                    await clinicRequest("schedule-patient", {
                      patientId: patient,
                      name: get(f, "name"),
                      mobile: get(f, "mobile"),
                      treatment: get(f, "treatment"),
                      slotId: slot,
                    });
                    choose("");
                  })
                }
              >
                {patientList}
                <label>
                  Patient name
                  <input required name="name" minLength={2} />
                </label>
                <label>
                  Mobile with country code
                  <input required pattern="[+][1-9][0-9]{7,14}" name="mobile" />
                </label>
                <label>
                  Treatment
                  <select name="treatment">
                    {treatments.map((t) => (
                      <option key={t}>{t}</option>
                    ))}
                  </select>
                </label>
                <SlotPicker
                  slots={slots}
                  dentists={dentists}
                  value={slot}
                  onChange={choose}
                />
                <button className="btn secondary" disabled={busy || !slot}>
                  Save appointment
                </button>
              </form>
            </details>
          )}
          {visits.length === 0 && (
            <p className="hint">
              No clinic appointments are visible to this account.
            </p>
          )}
          {visits.map((v) => (
            <article key={v.id} className="entry">
              <small>
                {v.status} · {v.slots && stamp(v.slots.starts_at)}
              </small>
              <h4>{v.patient_name}</h4>
              <p>{v.treatment}</p>
              {v.status === "booked" && (
                <div className="control-strip">
                  {["move", "cancel", "complete"].map((a) => (
                    <button
                      className="chip"
                      key={a}
                      onClick={() => {
                        modify(v.id);
                        setAction(a);
                        choose("");
                      }}
                    >
                      {a === "move"
                        ? "Reschedule"
                        : a === "cancel"
                          ? "Cancel"
                          : "Complete"}
                    </button>
                  ))}
                </div>
              )}
              {visit === v.id && (
                <>
                  {action === "move" && (
                    <SlotPicker
                      slots={slots}
                      dentists={dentists}
                      value={slot}
                      onChange={choose}
                    />
                  )}
                  <button
                    className="btn secondary"
                    disabled={busy || (action === "move" && !slot)}
                    onClick={() =>
                      run(async () => {
                        await clinicRequest("visit-change", {
                          visitId: v.id,
                          change: action,
                          slotId: action === "move" ? slot : undefined,
                        });
                        modify("");
                      })
                    }
                  >
                    Confirm {action}
                  </button>
                </>
              )}
            </article>
          ))}
        </>
      )}
      {tab === "Availability" && (
        <>
          <form
            className="stack"
            onSubmit={(e) =>
              submit(e, async (f) =>
                clinicRequest("dentist-create", { name: get(f, "name") }),
              )
            }
          >
            <label>
              Publish a dentist’s verified name
              <input name="name" required minLength={2} maxLength={120} />
            </label>
            <button disabled={busy} className="chip">
              Add dentist
            </button>
          </form>
          <form
            className="stack"
            onSubmit={(e) =>
              submit(e, async (f) => {
                const date = new Date(get(f, "at") + ":00+05:30");
                if (date.getTime() <= Date.now())
                  throw Error("Choose a future appointment time.");
                await clinicRequest("slot-create", {
                  dentistId: get(f, "d"),
                  startsAt: date.toISOString(),
                });
              })
            }
          >
            <h3>Release appointment times</h3>
            <label>
              Dentist
              <select name="d" required>
                <option value="">Select a dentist</option>
                {dentists.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Visit start · India Standard Time
              <input name="at" type="datetime-local" required />
            </label>
            <button disabled={busy} className="btn secondary">
              Publish time slot
            </button>
          </form>
        </>
      )}
      {tab === "Website content" && (
        <>
          <label>
            Content entry
            <select value={editing} onChange={(e) => edit(e.target.value)}>
              <option value="">Create new entry</option>
              {entries.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.section} · {e.title}
                </option>
              ))}
            </select>
          </label>
          <form
            key={editing + "-" + revision}
            className="stack"
            onSubmit={(e) =>
              submit(e, async (f) => {
                const u = get(f, "url");
                if (u && !u.startsWith("https://"))
                  throw Error("Use an HTTPS link.");
                const row = {
                  id: editing || undefined,
                  section: get(f, "section"),
                  title: get(f, "title"),
                  body: get(f, "body"),
                  url: u || null,
                  published: f.get("published") === "on",
                };
                await clinicRequest("content-save", row);
              })
            }
          >
            <label>
              Section
              <select name="section" defaultValue={entry?.section || "about"}>
                {Object.entries(sections).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Title
              <input name="title" required defaultValue={entry?.title} />
            </label>
            <label>
              Content or verified address
              <textarea name="body" required defaultValue={entry?.body} />
            </label>
            <label>
              Optional HTTPS resource, image or Maps link
              <input type="url" name="url" defaultValue={entry?.url || ""} />
            </label>
            <label className="check">
              <input
                name="published"
                type="checkbox"
                defaultChecked={entry?.published}
              />
              Publish on the public website
            </label>
            <button className="btn secondary" disabled={busy}>
              Save content
            </button>
          </form>
        </>
      )}
      {tab === "Approve aftercare" && (
        <form
          className="stack"
          onSubmit={(e) =>
            submit(
              e,
              async () =>
                clinicRequest("aftercare-save", {
                  procedureId: procedure,
                  instructions: reviewText,
                }),
            )
          }
        >
          <label>
            Procedure
            <select value={procedure} onChange={(e) => guide(e.target.value)}>
              {data.procedures.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </select>
          </label>
          <label>
            Instructions for clinical review
            <textarea
              required
              value={reviewText}
              onChange={(e) => draft(e.target.value)}
            />
          </label>
          <label className="check">
            <input required type="checkbox" />I reviewed these instructions as
            the treating dental professional and approve publication.
          </label>
          <button disabled={busy} className="btn secondary">
            Approve and publish
          </button>
        </form>
      )}
      {tab === "Revenue" && (
        <>
          <h3>Clinic billing by month · INR</h3>
          <table>
            <thead>
              <tr>
                <th>Month</th>
                <th>Billed</th>
                <th>Received</th>
              </tr>
            </thead>
            <tbody>
              {revenue.map((r) => (
                <tr key={r.month}>
                  <td>{r.month}</td>
                  <td>{r.billed}</td>
                  <td>{r.received}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!revenue.length && <p>No bills or receipts recorded.</p>}
        </>
      )}
      {tab === "Audit log" && (
        <>
          <h3>Recent access and changes</h3>
          {logs.map((r) => (
            <article className="entry" key={r.id}>
              <b>
                {r.action} · {r.resource}
              </b>
              <p>
                {stamp(r.at)} · {r.actor || "Database operator"}
              </p>
            </article>
          ))}
          {!logs.length && <p>No audit events recorded.</p>}
        </>
      )}
      {message && (
        <p role="status" className="notice">
          {message}
        </p>
      )}
    </div>
  );
}
