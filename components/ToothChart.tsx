"use client";
import { type Numbering, quadrants, toothName, universal } from "@/lib/teeth";
export default function ToothChart({
  tooth,
  onSelect,
  system,
  onSystem,
  marked = [],
  markLabel = "Example location",
}: {
  tooth: number;
  onSelect: (n: number) => void;
  system: Numbering;
  onSystem: (s: Numbering) => void;
  marked?: number[];
  markLabel?: string;
}) {
  return (
    <section className="tooth-chart" aria-label="Permanent tooth chart">
      <div className="chart-heading">
        <strong>Tooth numbers</strong>
        <div
          className="number-switch"
          role="group"
          aria-label="Numbering system"
        >
          {(["FDI", "Universal"] as const).map((s) => (
            <button
              type="button"
              key={s}
              aria-pressed={s === system}
              onClick={() => onSystem(s)}
            >
              {s === "FDI" ? "FDI" : "Universal 1–32"}
            </button>
          ))}
        </div>
      </div>
      <div className="chart-view">
        Facing the patient · Right and left refer to the patient
      </div>
      <div className="quadrant-grid">
        {quadrants.map(({ label, teeth }) => (
          <div className="quadrant" role="group" aria-label={label} key={label}>
            <div className="quadrant-name">{label}</div>
            <div className="number-row">
              {teeth.map((n) => {
                const code = system === "FDI" ? n : universal(n),
                  name = toothName(n),
                  flag = marked.includes(n);
                return (
                  <button
                    key={n}
                    type="button"
                    data-marked={flag}
                    data-fdi={n}
                    title={
                      name + " · FDI " + n + " · Universal #" + universal(n)
                    }
                    aria-label={
                      system +
                      " " +
                      code +
                      ", " +
                      name +
                      (flag ? ", " + markLabel : "")
                    }
                    aria-pressed={n === tooth}
                    onClick={() => onSelect(n)}
                  >
                    {code}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
      <div className="chart-legend">
        {tooth > 0 && (
          <span>
            <i />
            Selected
          </span>
        )}
        {marked.length > 0 && (
          <span>
            <i className="location-dot" />
            {markLabel}
          </span>
        )}
      </div>
    </section>
  );
}
