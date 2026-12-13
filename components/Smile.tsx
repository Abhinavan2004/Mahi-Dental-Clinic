"use client";
import { useEffect, useRef, useState } from "react";
import {
  Camera,
  ImagePlus,
  ShieldCheck,
  Trash2,
  ScanLine,
  MoveHorizontal,
  MoveVertical,
  Sparkles,
  SlidersHorizontal,
  RotateCcw,
  Aperture,
  Check,
  X,
} from "lucide-react";
import { SmileCamera, fitPhoto, fitRegion } from "@/lib/camera";
const styles = [
  "Whiter teeth",
  "Straighter teeth",
  "Gap correction",
  "Veneers",
  "Crown improvements",
  "Smile makeover",
];
type Rect = { x: number; y: number; w: number; h: number };
const sampleBox = { x: 0.126, y: 0.343, w: 0.748, h: 0.31 };
function drawSample(c: CanvasRenderingContext2D, w: number, h: number) {
  const grad = c.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, "#cfcef4");
  grad.addColorStop(0.46, "#f1ecff");
  grad.addColorStop(1, "#b0e5e5");
  c.fillStyle = grad;
  c.fillRect(0, 0, w, h);
  c.save();
  c.scale(w / 800, h / 440);
  c.translate(0, -8);
  const lip = c.createLinearGradient(0, 125, 0, 337);
  lip.addColorStop(0, "#a7526f");
  lip.addColorStop(0.25, "#c77586");
  lip.addColorStop(0.56, "#873958");
  lip.addColorStop(0.82, "#e58d98");
  lip.addColorStop(1, "#b15f76");
  c.fillStyle = lip;
  c.beginPath();
  c.moveTo(89, 145);
  c.bezierCurveTo(205, 180, 293, 98, 399, 144);
  c.bezierCurveTo(501, 101, 603, 181, 711, 145);
  c.bezierCurveTo(582, 390, 209, 396, 89, 145);
  c.shadowColor = "#59316333";
  c.shadowOffsetY = 12;
  c.shadowBlur = 18;
  c.fill();
  c.shadowColor = "transparent";
  c.fillStyle = "#552c43";
  c.beginPath();
  c.moveTo(105, 155);
  c.bezierCurveTo(288, 190, 505, 187, 695, 155);
  c.bezierCurveTo(557, 321, 247, 321, 105, 155);
  c.fill();
  c.clip();
  for (const side of [-1, 1]) {
    let offset = 4;
    [76, 58, 49, 41, 35, 31].forEach((width, i) => {
      c.save();
      c.translate(
        400 + side * (offset + width / 2),
        [262, 249, 245, 234, 220, 209][i],
      );
      c.rotate(side * [-0.014, -0.1, -0.2, -0.26, -0.39, -0.44][i]);
      const g = c.createLinearGradient(-width * 0.52, -3, width * 0.49, -50);
      g.addColorStop(0, "#b59f8b");
      g.addColorStop(0.16, "#efe3cb");
      g.addColorStop(0.53, "#f5e9d3");
      g.addColorStop(1, "#c8bba6");
      c.fillStyle = g;
      c.beginPath();
      c.roundRect(-width / 2, -102, width, 102, [8, 8, 14, 14]);
      c.fill();
      c.fillStyle = "rgba(85,49,67," + i * 0.061 + ")";
      c.fill();
      c.restore();
      offset += width + 0.9;
    });
  }
  const shade = c.createLinearGradient(0, 156, 0, 220);
  shade.addColorStop(0, "#61263e77");
  shade.addColorStop(1, "#61263e00");
  c.fillStyle = shade;
  c.fillRect(90, 150, 620, 120);
  c.restore();
}
export default function Smile() {
  const original = useRef<HTMLCanvasElement>(null),
    result = useRef<HTMLCanvasElement>(null),
    fileInput = useRef<HTMLInputElement>(null),
    mobileInput = useRef<HTMLInputElement>(null),
    video = useRef<HTMLVideoElement>(null),
    pending = useRef(0);
  const [camera] = useState(() => new SmileCamera());
  const [photo, setPhoto] = useState<HTMLCanvasElement | null>(null),
    [consent, allow] = useState(false),
    [mode, view] = useState<"compare" | "align" | "camera">("compare"),
    [ready, setReady] = useState(false),
    [look, style] = useState(styles[0]),
    [split, compare] = useState(50),
    [power, intensity] = useState(0.75),
    [bounds, region] = useState<Rect>(sampleBox),
    [error, warn] = useState(""),
    [fallback, showFallback] = useState(false);
  const mark = mode === "align",
    live = mode === "camera",
    ratio = photo ? photo.width / photo.height : 800 / 440;
  const cx = bounds.x + bounds.w / 2,
    cy = bounds.y + bounds.h / 2;
  function stop() {
    camera.stop();
    setReady(false);
    if (video.current) video.current.srcObject = null;
  }
  useEffect(() => {
    const hide = () => {
      if (live) {
        stop();
        view("compare");
      }
    };
    const onChange = () => {
      if (document.hidden) hide();
    };
    document.addEventListener("visibilitychange", onChange);
    window.addEventListener("pagehide", hide);
    return () => {
      document.removeEventListener("visibilitychange", onChange);
      window.removeEventListener("pagehide", hide);
    };
  }, [camera, live]);
  useEffect(
    () => () => {
      ++pending.current;
      camera.stop();
    },
    [camera],
  );
  function clear() {
    ++pending.current;
    stop();
    setPhoto(null);
    region(sampleBox);
    view("compare");
    warn("");
    showFallback(false);
    compare(50);
  }
  function usePhoto(
    source: HTMLImageElement | HTMLVideoElement,
    width: number,
    height: number,
    mirror = false,
  ) {
    if (!width || !height) {
      warn("Please try a different image.");
      return;
    }
    const buffer = document.createElement("canvas");
    [buffer.width, buffer.height] = fitPhoto(width, height);
    const ctx = buffer.getContext("2d")!;
    if (mirror) {
      ctx.translate(buffer.width, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(source, 0, 0, buffer.width, buffer.height);
    stop();
    warn("");
    showFallback(false);
    setPhoto(buffer);
    region(
      fitRegion(
        0.5,
        0.61,
        0.37,
        Math.min(0.32, Math.max(0.075, (0.125 * buffer.width) / buffer.height)),
      ),
    );
    view("align");
    compare(50);
  }
  function cameraError() {
    stop();
    view("compare");
    showFallback(true);
    warn(
      "Camera unavailable. Allow camera access in a secure browser tab or choose a saved photo.",
    );
  }
  function startCamera() {
    if (!consent) return;
    ++pending.current;
    warn("");
    showFallback(false);
    if (!navigator.mediaDevices?.getUserMedia || !window.isSecureContext) {
      showFallback(true);
      mobileInput.current?.click();
      return;
    }
    view("camera");
    setReady(false);
    camera.open(
      navigator.mediaDevices,
      (stream) => {
        const el = video.current;
        if (!el || document.hidden) {
          cameraError();
          return;
        }
        el.srcObject = stream;
        el.play().catch(() => {
          if (el.srcObject === stream) cameraError();
        });
      },
      cameraError,
    );
  }
  function capture() {
    const el = video.current;
    if (!el || !consent || !ready || !el.srcObject || !live) return;
    try {
      usePhoto(el, el.videoWidth, el.videoHeight, true);
    } catch {
      cameraError();
    }
  }
  function upload(file?: File) {
    if (!consent || !file) return;
    const ticket = ++pending.current;
    warn("");
    if (
      !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
      file.size > 12e6
    ) {
      warn("Choose a JPEG, PNG or WebP up to 12 MB.");
      return;
    }
    const url = URL.createObjectURL(file),
      image = new Image();
    image.src = url;
    image
      .decode()
      .then(() => {
        if (ticket === pending.current)
          usePhoto(image, image.naturalWidth, image.naturalHeight);
      })
      .catch(() => {
        if (ticket === pending.current)
          warn("This photo could not be opened. Try another image.");
      })
      .finally(() => URL.revokeObjectURL(url));
  }
  useEffect(() => {
    const a = original.current!,
      b = result.current!,
      c = a.getContext("2d", { willReadFrequently: true })!,
      d = b.getContext("2d")!;
    const w = photo?.width ?? 800,
      h = photo?.height ?? 440;
    a.width = b.width = w;
    a.height = b.height = h;
    if (photo) c.drawImage(photo, 0, 0);
    else drawSample(c, w, h);
    if (mark || live) return;
    const frame = c.getImageData(0, 0, w, h),
      out = new ImageData(new Uint8ClampedArray(frame.data), w, h),
      data = frame.data;
    const r = bounds,
      cx = (r.x + r.w / 2) * w,
      cy = (r.y + r.h / 2) * h;
    for (
      let y = Math.max(0, Math.floor(r.y * h));
      y < Math.min(h, (r.y + r.h) * h);
      y++
    ) {
      for (
        let x = Math.max(0, Math.floor(r.x * w));
        x < Math.min(w, (r.x + r.w) * w);
        x++
      ) {
        const nx = (x - cx) / ((r.w * w) / 2),
          ny = (y - cy) / ((r.h * h) / 2),
          edge = Math.max(0, Math.min(1, (1 - nx * nx - ny * ny) * 4));
        if (edge === 0) continue;
        let sx = x,
          sy = y;
        const mag = edge * power;
        if (["Straighter teeth", "Smile makeover", "Veneers"].includes(look))
          sy += (Math.exp(-nx * nx * 13) - 0.35) * r.h * h * 0.12 * mag;
        if (["Gap correction", "Smile makeover", "Veneers"].includes(look))
          sx +=
            Math.sign(nx) * Math.exp(-Math.abs(nx) * 7) * r.w * w * 0.017 * mag;
        if (look === "Crown improvements") {
          sx += Math.sin(nx * 6) * r.w * w * 0.015 * mag;
          sy -= Math.exp(-Math.pow(nx * 2, 2)) * r.h * h * 0.045 * mag;
        }
        const idx = (y * w + x) * 4,
          j =
            (Math.max(0, Math.min(h - 1, Math.round(sy))) * w +
              Math.max(0, Math.min(w - 1, Math.round(sx)))) *
            4,
          R = data[j],
          G = data[j + 1],
          B = data[j + 2];
        const lum = (R + G + B) / 3,
          mask =
            Math.min(1, Math.max(0, (lum - 88) / 70)) *
            Math.min(1, Math.max(0, 1 - (R - G) / 65));
        const light =
          mag *
          mask *
          (look === "Whiter teeth"
            ? 0.58
            : look === "Smile makeover"
              ? 0.48
              : look === "Veneers"
                ? 0.4
                : look === "Crown improvements"
                  ? 0.26
                  : 0.04);
        for (let k = 0; k < 3; k++)
          out.data[idx + k] = data[j + k] + (255 - data[j + k]) * light;
      }
    }
    d.putImageData(out, 0, 0);
  }, [photo, bounds, look, power, mark, live]);
  function position(e: React.PointerEvent<HTMLDivElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    region(
      fitRegion(
        (e.clientX - r.left) / r.width,
        (e.clientY - r.top) / r.height,
        bounds.w,
        bounds.h,
      ),
    );
  }
  return (
    <div className="modal-body smile-studio">
      <div className="smile-grid">
        <section className="smile-view">
          <div className="studio-row">
            <span className="studio-status">
              {live ? <Camera size={16} /> : <ScanLine size={16} />}
              {live
                ? "Camera preview"
                : photo
                  ? "Your photo"
                  : "Illustrated sample"}
            </span>
            {!live && !mark && (
              <div
                className="number-switch"
                role="group"
                aria-label="Comparison view"
              >
                {["Before", "Split", "Preview"].map((name, i) => (
                  <button
                    key={name}
                    aria-pressed={
                      i === 0
                        ? split === 100
                        : i === 1
                          ? split > 0 && split < 100
                          : split === 0
                    }
                    onClick={() => compare([100, 50, 0][i])}
                  >
                    {name}
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="smile-stage">
            <video
              hidden={!live}
              className="smile-video"
              ref={video}
              autoPlay
              muted
              playsInline
              aria-label="Live camera preview"
              onCanPlay={() => setReady(!!video.current?.srcObject)}
              onError={() => {
                if (live) cameraError();
              }}
            />
            {live && !ready && (
              <span className="waiting-camera" role="status">
                Waiting for camera access…
              </span>
            )}
            <div
              className="smile-frame"
              hidden={live}
              style={{
                width:
                  "min(100%, " + ratio * 450 + "px, " + ratio * 51 + "dvh)",
              }}
            >
              <canvas ref={original} aria-label="Original smile" />
              <canvas
                ref={result}
                className="smile-after"
                aria-label="Simulated smile"
                style={{
                  clipPath: "inset(0 0 0 " + (mark ? 100 : split) + "%)",
                }}
              />
              {mark ? (
                <div
                  className="fit-target"
                  tabIndex={0}
                  role="group"
                  aria-label="Position over your teeth. Use the arrow keys to move the oval."
                  onKeyDown={(e) => {
                    const key = e.key;
                    if (
                      ![
                        "ArrowRight",
                        "ArrowLeft",
                        "ArrowUp",
                        "ArrowDown",
                      ].includes(key)
                    )
                      return;
                    e.preventDefault();
                    region(
                      fitRegion(
                        cx +
                          (key === "ArrowRight"
                            ? 0.01
                            : key === "ArrowLeft"
                              ? -0.01
                              : 0),
                        cy +
                          (key === "ArrowDown"
                            ? 0.01
                            : key === "ArrowUp"
                              ? -0.01
                              : 0),
                        bounds.w,
                        bounds.h,
                      ),
                    );
                  }}
                  onPointerDown={(e) => {
                    e.currentTarget.setPointerCapture(e.pointerId);
                    position(e);
                  }}
                  onPointerMove={(e) => {
                    if (e.currentTarget.hasPointerCapture(e.pointerId))
                      position(e);
                  }}
                >
                  <span
                    style={{
                      left: bounds.x * 100 + "%",
                      top: bounds.y * 100 + "%",
                      width: bounds.w * 100 + "%",
                      height: bounds.h * 100 + "%",
                    }}
                  />
                </div>
              ) : (
                <>
                  {split > 25 && <b className="before-label">Before</b>}
                  {split < 75 && <b className="after-label">Preview</b>}
                  {split > 0 && split < 100 && (
                    <span className="divider" style={{ left: split + "%" }} />
                  )}
                  <input
                    className="compare-range"
                    aria-label="Drag before and after comparison"
                    aria-valuetext={
                      split + "% original, " + (100 - split) + "% preview"
                    }
                    type="range"
                    value={split}
                    onChange={(e) => compare(+e.target.value)}
                  />
                </>
              )}
            </div>
          </div>
          <p className="hint">
            {live
              ? "Face the light and smile with your teeth visible."
              : mark
                ? "Tap or drag to centre the oval on your teeth. Use the sliders to fit it inside your lips."
                : "Drag the divider to compare your original smile and the preview."}
          </p>
          {live ? (
            <div className="control-strip">
              <button
                className="btn secondary"
                disabled={!ready}
                onClick={capture}
              >
                <Aperture size={17} />
                Capture photo
              </button>
              <button
                className="chip"
                onClick={() => {
                  stop();
                  view("compare");
                }}
              >
                <X size={15} />
                Cancel
              </button>
            </div>
          ) : mark ? (
            <div className="fit-controls">
              <label>
                <span>
                  <MoveHorizontal size={15} />
                  Width
                </span>
                <input
                  type="range"
                  min=".04"
                  max="1"
                  step=".005"
                  value={bounds.w}
                  onChange={(e) =>
                    region(fitRegion(cx, cy, +e.target.value, bounds.h))
                  }
                />
              </label>
              <label>
                <span>
                  <MoveVertical size={15} />
                  Height
                </span>
                <input
                  type="range"
                  min=".015"
                  max=".85"
                  step=".005"
                  value={bounds.h}
                  onChange={(e) =>
                    region(fitRegion(cx, cy, bounds.w, +e.target.value))
                  }
                />
              </label>
              <button
                className="btn secondary"
                onClick={() => {
                  view("compare");
                  compare(50);
                }}
              >
                <Check size={16} />
                Preview smile
              </button>
            </div>
          ) : (
            photo && (
              <button className="chip" onClick={() => view("align")}>
                <ScanLine size={16} />
                Adjust tooth area
              </button>
            )
          )}
          <div className="studio-photo">
            <div className="studio-row">
              <strong>
                <ShieldCheck size={17} />
                Private photo preview
              </strong>
              {photo && (
                <button className="remove-smile" onClick={clear}>
                  <Trash2 size={14} />
                  Remove photo
                </button>
              )}
            </div>
            <label className="check">
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => {
                  allow(e.target.checked);
                  if (!e.target.checked) clear();
                }}
              />
              I consent to using my photo on this device for this preview.
            </label>
            {!live && (
              <div className="photo-buttons">
                <button
                  className="chip"
                  disabled={!consent}
                  onClick={() => fileInput.current?.click()}
                >
                  <ImagePlus size={17} />
                  Upload photo
                </button>
                <button
                  className="chip"
                  disabled={!consent}
                  onClick={startCamera}
                >
                  <Camera size={17} />
                  {photo ? "Take new photo" : "Use camera"}
                </button>
              </div>
            )}
            <input
              ref={fileInput}
              disabled={!consent}
              hidden
              type="file"
              accept="image/png,image/webp,image/jpeg"
              aria-label="Select a photo"
              onChange={(e) => {
                upload(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
            <input
              ref={mobileInput}
              disabled={!consent}
              hidden
              type="file"
              accept="image/*"
              capture="user"
              aria-label="Take a photo on your device"
              onChange={(e) => {
                upload(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
            {error && (
              <p className="fine" role="alert">
                {error}
              </p>
            )}
            {consent && fallback && (
              <button
                className="chip"
                onClick={() => mobileInput.current?.click()}
              >
                Open device camera or photo picker
              </button>
            )}
            <p className="fine">
              The site keeps photos in memory only. Closing the designer clears
              your photo.
            </p>
          </div>
        </section>
        <aside className="studio-panel">
          <div className="studio-row">
            <strong>
              <Sparkles size={18} />
              Smile effects
            </strong>
            <button
              className="icon-btn"
              title="Reset effects"
              aria-label="Reset effects"
              disabled={live || mark}
              onClick={() => {
                style(styles[0]);
                compare(50);
                intensity(0.75);
              }}
            >
              <RotateCcw size={15} />
            </button>
          </div>
          <div className="smile-looks">
            {styles.map((s, i) => (
              <button
                disabled={live || mark}
                className="look-button"
                key={s}
                aria-pressed={s === look}
                onClick={() => {
                  style(s);
                  if (split === 100) compare(50);
                }}
              >
                <span aria-hidden="true" className={"look-icon look-" + i}>
                  <i />
                  <i />
                </span>
                {s}
                {s === look && <Check size={14} />}
              </button>
            ))}
          </div>
          <label className="intensity">
            <span>
              <SlidersHorizontal size={15} />
              Intensity <output>{Math.round(power * 100)}%</output>
            </span>
            <input
              disabled={live || mark}
              type="range"
              min="0"
              max="1"
              step=".01"
              value={power}
              onChange={(e) => intensity(+e.target.value)}
            />
          </label>
          <p className="notice">
            {live
              ? "Capture a photo, then fit the oval around your teeth."
              : mark
                ? "Choose Preview smile to unlock the effects."
                : "These effects simulate colour and shape changes. They cannot predict or guarantee treatment results."}
          </p>
        </aside>
      </div>
    </div>
  );
}
