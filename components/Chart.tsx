"use client";
import { useEffect, useState } from "react";
import ToothChart from "./ToothChart";
import { type Numbering, toothName } from "@/lib/teeth";
import { db, stamp } from "@/lib/clinic";
type RecordRow = {
  id: string;
  kind: string;
  title: string;
  body: string;
  created_at: string;
  file_path: string | null;
  tooth: number | null;
  amount: number | null;
};
export function Chart({
  patient,
  revision = 0,
}: {
  patient: string;
  revision?: number;
}) {
  const [system, setSystem] = useState<Numbering>("FDI");
  const [rows, set] = useState<RecordRow[]>([]),
    [kind, filter] = useState("All"),
    [tooth, pick] = useState(0),
    [message, note] = useState(""),
    [report, show] = useState("");
  useEffect(() => {
    let active = true;
    set([]);
    show("");
    note("");
    pick(0);
    if (db && patient)
      db.rpc("open_chart", { p_patient: patient }).then((r: any) => {
        if (active) {
          set(r.data || []);
          note(r.error ? "Chart could not be opened." : "");
        }
      });
    return () => {
      active = false;
    };
  }, [patient, revision]);
  async function open(id: string) {
    if (!db) return;
    const r = await db.rpc("report_access", { p_record: id });
    if (r.error || !r.data) {
      note("Report access unavailable.");
      return;
    }
    const { data, error } = await db.storage
      .from("patient-reports")
      .createSignedUrl(r.data, 60);
    if (error) {
      note(error.message);
      return;
    }
    show(data.signedUrl);
    note("This private report link expires in one minute.");
  }
  return (
    <section className="chart">
      <h3>Digital dental chart</h3>
      <ToothChart
        system={system}
        onSystem={setSystem}
        tooth={tooth}
        onSelect={(n) => pick(n === tooth ? 0 : n)}
        marked={rows.flatMap((r) => (r.tooth ? [r.tooth] : []))}
        markLabel="Has records"
      />{" "}
      <div className="subhead">
        <h4>{tooth ? toothName(tooth) : "Patient records"}</h4>
        <select
          value={kind}
          aria-label="Record filter"
          onChange={(e) => filter(e.target.value)}
        >
          {[
            "All",
            "Plan",
            "Chart",
            "Note",
            "Progress",
            "Aftercare",
            "Report",
            "Bill",
            "Receipt",
          ].map((k) => (
            <option key={k}>{k}</option>
          ))}
        </select>
      </div>
      {!rows.filter(
        (r) =>
          (!tooth || r.tooth === tooth) && (kind === "All" || kind === r.kind),
      ).length && <p className="hint">No records for this selection.</p>}
      {rows
        .filter(
          (r) =>
            (!tooth || r.tooth === tooth) &&
            (kind === "All" || r.kind === kind),
        )
        .map((r) => (
          <article className="entry" key={r.id}>
            <small>
              {r.kind} · {stamp(r.created_at)}
            </small>
            <h4>{r.title}</h4>
            <p>{r.body}</p>
            {r.amount !== null && (
              <p>₹{Number(r.amount).toLocaleString("en-IN")}</p>
            )}
            {r.file_path && (
              <button className="chip" onClick={() => open(r.id)}>
                Get private report link
              </button>
            )}
          </article>
        ))}
      {message && <p role="status">{message}</p>}
      {report && (
        <a href={report} target="_blank" rel="noreferrer">
          Open protected report
        </a>
      )}
    </section>
  );
}
