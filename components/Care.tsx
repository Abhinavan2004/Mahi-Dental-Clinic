"use client";
import { useEffect, useState } from "react";
import { onAuthStateChanged, signOut, type User } from "firebase/auth";
import { CalendarDays, LockKeyhole, LogOut, ShieldCheck } from "lucide-react";
import {
  auth,
  completeClinicSignIn,
  errorText,
  firebaseConfigured,
  sendClinicSignInLink,
  stamp,
} from "@/lib/clinic";
import { clinicRequest } from "@/lib/clinic-api";
import data from "@/data/clinical.json";
import Team from "./Team";
import { Chart } from "./Chart";
export type Slot = { id: string; dentist_id: string; starts_at: string };
export type Dentist = { id: string; name: string };
export type Visit = {
  id: string;
  patient_id: string;
  patient_name: string;
  treatment: string;
  status: string;
  slots: { starts_at: string; dentist_id: string } | null;
};
export const treatments = [
  "General consultation",
  ...data.procedures.map((t) => t.title),
];
function dayOf(s: string) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(s));
}
export function SlotPicker({
  slots,
  dentists,
  value,
  onChange,
}: {
  slots: Slot[];
  dentists: Dentist[];
  value: string;
  onChange: (v: string) => void;
}) {
  const [provider, pick] = useState(""),
    [day, date] = useState("");
  const matching = slots.filter((s) => s.dentist_id === provider),
    days = [...new Set(matching.map((s) => dayOf(s.starts_at)))];
  return (
    <div className="form-grid">
      <label>
        Dentist
        <select
          required
          value={provider}
          onChange={(e) => {
            pick(e.target.value);
            date("");
            onChange("");
          }}
        >
          <option value="">Select a dentist</option>
          {dentists.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </select>
      </label>
      <label>
        Available date
        <select
          required
          value={day}
          onChange={(e) => {
            date(e.target.value);
            onChange("");
          }}
        >
          <option value="">Select a date</option>
          {days.map((d) => (
            <option key={d}>{d}</option>
          ))}
        </select>
      </label>
      <label className="span2">
        Appointment time · India
        <select
          required
          value={value}
          onChange={(e) => onChange(e.target.value)}
        >
          <option value="">Select a time</option>
          {matching
            .filter((s) => dayOf(s.starts_at) === day)
            .map((s) => (
              <option key={s.id} value={s.id}>
                {stamp(s.starts_at)}
              </option>
            ))}
        </select>
      </label>
      {provider && !matching.length && (
        <p className="fine span2">
          No upcoming slots have been released for this dentist.
        </p>
      )}
    </div>
  );
}
export default function Care({
  mode,
  go,
  treatment,
}: {
  mode: string;
  go: (s: string) => void;
  treatment?: string;
}) {
  const [session, authUser] = useState<User | null>(null),
    [role, roleOf] = useState(""),
    [email, setEmail] = useState(""),
    [message, note] = useState(""),
    [busy, wait] = useState(false),
    [dentists, roster] = useState<Dentist[]>([]),
    [slots, times] = useState<Slot[]>([]),
    [visits, bookings] = useState<Visit[]>([]),
    [slot, choose] = useState(""),
    [requested, request] = useState(treatment || treatments[0]),
    [name, person] = useState(""),
    [mobile, phone] = useState(""),
    [wa, opt] = useState(false),
    [cancel, action] = useState(""),
    [move, change] = useState(""),
    [newSlot, newTime] = useState(""),
    [refresh, update] = useState(0),
    [ready, loaded] = useState(false);
  useEffect(() => {
    note("");
    choose("");
    action("");
    change("");
  }, [mode]);
  useEffect(() => {
    if (!auth) {
      loaded(true);
      return;
    }
    const unsubscribe = onAuthStateChanged(auth, (s) => {
      authUser(s);
      loaded(true);
      roleOf("");
      bookings([]);
    });
    completeClinicSignIn()
      .then((completed) => {
        if (completed) note("You are signed in.");
      })
      .catch((error) => note(errorText(error)));
    return unsubscribe;
  }, []);
  useEffect(() => {
    let current = true;
    if (!auth) return;
    async function fetchData() {
      const availability = await clinicRequest<{
        dentists: Dentist[];
        slots: Slot[];
      }>("availability");
      if (!current) return;
      roster(availability.dentists || []);
      times(availability.slots || []);
      if (session) {
        const patient = await clinicRequest<{
          role: string;
          visits: Visit[];
        }>("user-data");
        if (!current) return;
        roleOf(patient.role || "patient");
        bookings(patient.visits || []);
      }
    }
    fetchData().catch(() => {
      if (current) note("Clinic data could not be loaded. Please try again.");
    });
    return () => {
      current = false;
    };
  }, [session, refresh]);
  async function sign(e: React.FormEvent) {
    e.preventDefault();
    if (!auth || busy) return;
    wait(true);
    try {
      await sendClinicSignInLink(email.trim());
      note("Check your email for a secure sign-in link. Open it in this browser.");
    } catch (error) {
      note(errorText(error));
    } finally {
      wait(false);
    }
  }
  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!session || !auth || busy) return;
    wait(true);
    note("");
    try {
      const result = await clinicRequest<{ id: string }>("book-visit", {
        slotId: slot,
        name: name.trim(),
        mobile: mobile.replace(/[\s()-]/g, ""),
        treatment: requested,
        whatsapp: wa,
      });
      note(
        "Appointment confirmed. Booking reference " +
          result.id +
          ". Your visit is in the patient portal.",
      );
      choose("");
      person("");
      phone("");
      update((x) => x + 1);
    } catch (error) {
      note(errorText(error));
    } finally {
      wait(false);
    }
  }
  async function modify(id: string, kind: string) {
    if (!auth || busy) return;
    wait(true);
    try {
      await clinicRequest("visit-change", {
        visitId: id,
        change: kind,
        slotId: kind === "move" ? newSlot : undefined,
      });
      note("Your appointment has been updated.");
      action("");
      change("");
      newTime("");
      update((x) => x + 1);
    } catch (error) {
      note(errorText(error));
    } finally {
      wait(false);
    }
  }
  const signed = !!session;
  return (
    <div className="modal-body">
      <div className="account-bar">
        <ShieldCheck size={17} />
        <span>        {signed ? session!.email : "Secure clinic access"}</span>
        {signed && (
          <button
            className="chip"
            onClick={() => auth && signOut(auth)}
          >
            <LogOut size={13} />
            Sign out
          </button>
        )}
      </div>
      {!auth ? (
        <div className="notice">
          <b>Firebase Authentication is not configured</b>
          <p>
            {firebaseConfigured
              ? "The clinic sign-in service could not be initialized."
              : "The clinic must configure Firebase Authentication before patients and staff can sign in."}
          </p>
        </div>
      ) : !ready ? (
        <p>Checking sign-in…</p>
      ) : (
        !signed && (
          <form onSubmit={sign} className="stack">
            <h3>Sign in by email</h3>
            <p>
              Use the secure link sent to your email to access your{" "}
              {mode === "admin" ? "team" : "patient"} account.
            </p>
            <label>
              Email address
              <input
                required
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </label>
            <button className="btn secondary" disabled={busy}>
              <LockKeyhole size={15} />
              Send sign-in link
            </button>
          </form>
        )
      )}
      {mode === "book" && (
        <form className="stack booking-form" onSubmit={save}>
          <label>
            Treatment
            <select value={requested} onChange={(e) => request(e.target.value)}>
              {treatments.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </label>
          <fieldset disabled={!signed || !auth || busy}>
            <div className="form-grid">
              <label>
                Patient name
                <input
                  required
                  maxLength={100}
                  minLength={2}
                  autoComplete="name"
                  placeholder="Full name"
                  value={name}
                  onChange={(e) => person(e.target.value)}
                />
              </label>
              <label>
                Mobile with country code
                <input
                  type="tel"
                  required
                  pattern="[+][1-9][0-9]{7,14}"
                  placeholder="+91…"
                  autoComplete="tel"
                  value={mobile}
                  onChange={(e) => phone(e.target.value)}
                />
              </label>
            </div>
            <SlotPicker
              slots={slots}
              dentists={dentists}
              value={slot}
              onChange={choose}
            />
            <label className="check">
              <input
                type="checkbox"
                checked={wa}
                onChange={(e) => opt(e.target.checked)}
              />
              Send appointment updates to this number on WhatsApp.
            </label>
            <button className="btn secondary" disabled={!slot || busy}>
              <CalendarDays size={16} />
              Confirm appointment
            </button>
          </fieldset>
        </form>
      )}
      {mode === "portal" && signed && (
        <>
          <div className="subhead">
            <h3>Your appointments</h3>
            <button className="chip" onClick={() => go("book")}>
              Book a visit
            </button>
          </div>
          {!visits.length && (
            <p className="notice">You have no saved appointments.</p>
          )}
          {visits.map((v) => {
            const future =
              v.status === "booked" &&
              v.slots &&
              Date.parse(v.slots.starts_at) > Date.now();
            return (
              <article key={v.id} className="entry">
                <span className="kicker">
                  {v.status} · {future ? "Upcoming" : "History"}
                </span>
                <h4>{v.treatment}</h4>
                <p>
                  {v.slots && stamp(v.slots.starts_at)} ·{" "}
                  {dentists.find((d) => d.id === v.slots?.dentist_id)?.name ||
                    "Clinic dentist"}
                </p>
                {future && (
                  <div className="control-strip">
                    <button
                      className="chip"
                      onClick={() => {
                        change(move === v.id ? "" : v.id);
                        action("");
                        newTime("");
                      }}
                    >
                      Reschedule
                    </button>
                    <button
                      className="chip"
                      onClick={() => {
                        action(cancel === v.id ? "" : v.id);
                        change("");
                      }}
                    >
                      Cancel visit
                    </button>
                  </div>
                )}
                {cancel === v.id && (
                  <button
                    disabled={busy}
                    className="btn secondary"
                    onClick={() => modify(v.id, "cancel")}
                  >
                    Confirm cancellation
                  </button>
                )}
                {move === v.id && (
                  <>
                    <SlotPicker
                      value={newSlot}
                      onChange={newTime}
                      dentists={dentists}
                      slots={slots}
                    />
                    <button
                      className="chip"
                      disabled={!newSlot || busy}
                      onClick={() => modify(v.id, "move")}
                    >
                      Save new time
                    </button>
                  </>
                )}
              </article>
            );
          })}
          <Chart patient={session!.uid} />
        </>
      )}
      {mode === "admin" &&
        signed &&
        (role === "admin" || role === "dentist" ? (
          <Team
            role={role}
            dentists={dentists}
            slots={slots}
            changed={() => update((x) => x + 1)}
          />
        ) : (
          role && (
            <p className="notice">
              This account has patient access. A clinic administrator must
              assign a staff role to use this workspace.
            </p>
          )
        ))}
      {message && (
        <p role="status" className="notice">
          {message}
        </p>
      )}
      {mode === "book" && (
        <button className="text-button" onClick={() => go("portal")}>
          Open patient portal
        </button>
      )}
    </div>
  );
}
