"use client";
import { useState } from "react";
import dynamic from "next/dynamic";
import {
  CirclePlay,
  Sparkles,
  Box,
  Focus,
  Layers3,
  RotateCcw,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import data from "@/data/clinical.json";
import {
  fdis,
  purposes,
  toothName,
  type Numbering,
  opposingTooth,
  universal,
  toothCode,
} from "@/lib/teeth";
import ToothChart from "./ToothChart";
import { related, procedureById, problemGroups } from "@/lib/treatments";
import Scene from "./DentalScene";
const FocusTooth = dynamic(() => import("./FocusTooth"), { ssr: false });
export default function Atlas({
  problem,
  target,
  initialSystem,
  go,
}: {
  problem: boolean;
  target?: string;
  initialSystem: Numbering;
  go: (s: string) => void;
}) {
  const entry = problem
    ? (data.concerns.find((c) => c.id === target) ?? data.concerns[0])
    : undefined;
  const [system, setSystem] = useState(initialSystem),
    [last, remember] = useState(entry?.id || "tooth-pain");
  const [tooth, setTooth] = useState(
      entry?.teeth[0] ?? (fdis.includes(Number(target)) ? Number(target) : 16),
    ),
    [jaw, setJaw] = useState<"both" | "upper" | "lower">("both"),
    [op, setOp] = useState(0.65),
    [section, cut] = useState(false),
    [focus, inspect] = useState(false),
    [zoom, z] = useState(1),
    [condition, setCondition] = useState(entry?.id || ""),
    [reset, refresh] = useState(0);
  const [family, highlight] = useState("");
  const concern = data.concerns.find((c) => c.id === condition);
  function pick(id: string) {
    setCondition(id);
    highlight("");
    cut(false);
    z(1);
    refresh((n) => n + 1);
    if (id) remember(id);
    inspect(false);
    const c = data.concerns.find((c) => c.id === id);
    if (c) {
      setTooth(c.teeth[0]);
      setJaw("both");
    }
  }
  function choose(n: number) {
    setTooth(n);
    if (jaw !== "both") setJaw(n < 30 ? "upper" : "lower");
  }
  const overlay = (
    <label>
      Dental concern
      <select value={condition} onChange={(e) => pick(e.target.value)}>
        <option value="">Healthy teeth</option>
        {problemGroups.map((g) => (
          <optgroup label={g.name} key={g.name}>
            {g.items.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
    </label>
  );
  return (
    <div className="modal-body atlas-body">
      {problem && (
        <>
          <div className="concern-groups">
            {problemGroups.map((g) => (
              <div role="group" aria-label={g.name} key={g.name}>
                <h4>{g.name}</h4>
                {g.items.map((c) => (
                  <button
                    className="chip"
                    aria-pressed={c.id === condition}
                    key={c.id}
                    onClick={() => pick(c.id)}
                  >
                    {c.title}
                  </button>
                ))}
              </div>
            ))}
          </div>
          <div className="compact-issues">{overlay}</div>
        </>
      )}
      <div className="split">
        <div>
          {problem && (
            <div className="atlas-comparison">
              <strong>{concern?.title || "Healthy teeth"}</strong>
              <button
                className="chip"
                onClick={() => pick(concern ? "" : last)}
              >
                {concern ? "Show healthy teeth" : "Show example"}
              </button>
            </div>
          )}
          <div className="model-window atlas-window">
            <span className="model-tag">
              <Box size={13} />
              {focus ? "INDIVIDUAL TOOTH" : "PERMANENT DENTITION"} · {system}{" "}
              {toothCode(tooth, system)}
            </span>
            {focus ? (
              section ? (
                <Scene mode="single" tooth={tooth} section />
              ) : (
                <FocusTooth n={tooth} />
              )
            ) : (
              <Scene
                key={reset}
                mode="mouth"
                family={family}
                tooth={tooth}
                jaw={jaw}
                open={op}
                section={section}
                condition={condition}
                zoom={zoom}
                toothlabel={toothCode(tooth, system)}
                onSelect={choose}
              />
            )}
          </div>
          <div className="control-strip">
            <button
              className="chip"
              onClick={() => {
                inspect(!focus);
              }}
            >
              <Focus size={15} />
              {focus ? "Full mouth" : "Isolate tooth"}
            </button>
            <button
              className="chip"
              aria-pressed={section}
              onClick={() => {
                cut(!section);
              }}
            >
              <Layers3 size={15} />
              Cross-section
            </button>
            {!focus && (
              <>
                <button
                  className="icon-btn"
                  aria-label="Zoom in"
                  onClick={() => z(Math.min(zoom + 0.2, 2.4))}
                >
                  <ZoomIn size={17} />
                </button>
                <button
                  className="icon-btn"
                  aria-label="Zoom out"
                  onClick={() => z(Math.max(zoom - 0.2, 0.65))}
                >
                  <ZoomOut size={17} />
                </button>
              </>
            )}
            <button
              className="icon-btn"
              aria-label="Reset camera"
              onClick={() => {
                refresh(reset + 1);
                z(1);
                inspect(false);
                cut(false);
                setJaw("both");
                setOp(0.65);
              }}
            >
              <RotateCcw size={16} />
            </button>
          </div>
          <ToothChart
            system={system}
            onSystem={setSystem}
            tooth={tooth}
            onSelect={choose}
            marked={concern?.teeth}
          />
          <details>
            <summary>How tooth numbers work</summary>
            <p>
              <b>FDI</b> uses two digits for permanent teeth. The first
              identifies the patient’s quadrant. 1 is upper right, 2 upper left,
              3 lower left and 4 lower right.
            </p>
            <p>
              Count from the centre for the second digit. 1 is the central
              incisor, 2 the lateral incisor, 3 the canine, 4 and 5 the
              premolars, 6 and 7 the molars and 8 the third molar or wisdom
              tooth.
            </p>
            <p>
              <b>Universal</b> starts at #1, the patient’s upper right wisdom
              tooth. It runs across to #16 on the upper left, then from #17 on
              the lower left to #32 on the lower right.
            </p>
            <p>
              FDI 11 and Universal #8 both identify the upper right central
              incisor. The model shows 32 permanent teeth. Wisdom teeth and root
              shapes vary between people.
            </p>
          </details>
          <p className="hint">
            Drag to rotate. Pinch or scroll to zoom. Select a tooth in the model
            or chart.
          </p>
        </div>
        <aside className="atlas-info">
          <div aria-live="polite">
            <small className="kicker">
              FDI {tooth} · Universal #{universal(tooth)}
            </small>
            <h3>{toothName(tooth)}</h3>
            <p>{purposes[(tooth % 10) - 1]}</p>
          </div>
          <button
            className="chip tooth-ask"
            onClick={() => go("assistant/" + tooth)}
          >
            <Sparkles size={16} />
            Ask MAHI AI about {system} {toothCode(tooth, system)}
          </button>
          {concern && (
            <div className="condition-note">
              <div className="control-strip">
                <strong>Example locations · {system}</strong>
                {fdis
                  .filter((n) => concern.teeth.includes(n))
                  .map((n) => (
                    <button
                      key={n}
                      className="chip"
                      title={toothName(n)}
                      aria-pressed={n === tooth}
                      onClick={() => {
                        choose(n);
                        inspect(false);
                      }}
                    >
                      {toothCode(n, system)}
                    </button>
                  ))}
              </div>
              <h4>Possible causes</h4>
              <p>{concern.causes}</p>
              <h4>Care options</h4>
              <p>{concern.options}</p>
              <h4>When to seek care</h4>
              <p>{concern.when}</p>
              <h4>Related 3D guides</h4>
              <div className="related-guides">
                {related[concern.id].map(procedureById).map((p) => (
                  <button key={p.id} onClick={() => go("procedure/" + p.id)}>
                    <CirclePlay size={16} />
                    {p.title}
                  </button>
                ))}
              </div>
            </div>
          )}
          <label>
            Jaw view
            <select
              value={jaw}
              onChange={(e) => {
                const next = e.target.value as typeof jaw;
                if (next !== "both" && (next === "upper") !== tooth < 30)
                  setTooth(opposingTooth(tooth));
                setJaw(next);
                inspect(false);
              }}
            >
              <option value="both">Both jaws</option>
              <option value="upper">Upper jaw</option>
              <option value="lower">Lower jaw</option>
            </select>
          </label>
          {jaw === "both" && (
            <label>
              Jaw opening
              <input
                type="range"
                min="0"
                max="1"
                step=".01"
                value={op}
                onChange={(e) => {
                  setOp(+e.target.value);
                  inspect(false);
                }}
              />
            </label>
          )}
          <label>
            Highlight tooth group
            <select
              value={family}
              onChange={(e) => {
                highlight(e.target.value);
                inspect(false);
              }}
            >
              <option value="">All tooth groups</option>
              {[
                ["incisor", "Incisors"],
                ["canine", "Canines"],
                ["premolar", "Premolars"],
                ["molar", "Molars"],
                ["wisdom", "Wisdom teeth"],
              ].map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </label>
          {!problem && overlay}{" "}
          {section && (
            <p className="notice">
              The outer enamel surrounds dentin. Pulp contains nerves and
              vessels that extend through the roots.
            </p>
          )}
          <p className="fine">
            Highlights are examples. Only a dental examination can identify the
            cause of symptoms.
          </p>
        </aside>
      </div>
    </div>
  );
}
