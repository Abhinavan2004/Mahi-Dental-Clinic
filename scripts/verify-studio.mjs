import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { Vector3, OrthographicCamera, Scene } from "three";
import {
  guidedReply,
  concernReply,
  concernTitle,
  treatmentReply,
  ui,
} from "../lib/mahiGuide";
import {
  fdis,
  universal,
  opposingTooth,
  fromNumber,
  atlasModel,
} from "../lib/teeth";
import { SmileCamera, fitPhoto, fitRegion } from "../lib/camera";
import { categories, related, problemGroups } from "../lib/treatments";
import {
  buildArch,
  buildProcedure,
  fullAssets,
  concerns,
  showConcern,
  software,
  release,
} from "./models/dental-scene";
import clinical from "../data/clinical.json";
async function verify() {
  assert.deepEqual(
    fdis,
    [
      18, 17, 16, 15, 14, 13, 12, 11, 21, 22, 23, 24, 25, 26, 27, 28, 48, 47,
      46, 45, 44, 43, 42, 41, 31, 32, 33, 34, 35, 36, 37, 38,
    ],
  );
  assert.deepEqual(
    fdis.map(universal),
    Array.from({ length: 32 }, (_, i) => (i < 16 ? i + 1 : 48 - i)),
  );
  for (const n of fdis) {
    const u = universal(n);
    assert.equal(fromNumber(u, "Universal"), n);
    assert.equal(opposingTooth(opposingTooth(n)), n);
    for (const lang of Object.keys(ui)) {
      for (const [q, system] of [
        ["What is FDI " + n + "?", "fdi"],
        ["Universal #" + u, "universal"],
        ["#" + u, "universal"],
      ]) {
        const reply = guidedReply(q, lang);
        assert.equal(reply.actions[0].route, "explorer/" + n + "/" + system);
        assert(reply.text.includes("FDI " + n + " · Universal #" + u));
      }
    }
  }
  for (const lang of Object.keys(ui)) {
    for (const c of clinical.concerns) {
      assert(concernTitle(c, lang));
      assert.equal(concernReply(c, lang).actions[0].route, "problems/" + c.id);
    }
    for (const p of clinical.procedures) {
      assert.equal(
        treatmentReply(p, lang).actions[0].route,
        "procedure/" + p.id,
      );
      assert.equal(
        guidedReply(p.title, lang)?.actions?.[0]?.route,
        "procedure/" + p.id,
        p.title,
      );
    }
  }
  for (const q of ["Tooth 11", "16", "Tooth 32"])
    assert.equal(guidedReply(q, "English").actions.length, 2);
  for (const q of ["FDI 19", "Universal 33", "FDI 49"])
    assert.equal(guidedReply(q, "English").text, ui.English.invalid);
  for (const q of [
    "I cannot breathe and my tooth 46 hurts",
    "severe tooth pain",
    "मुझे सांस लेने में दिक्कत है",
    "నాకు శ్వాస తీసుకోవడం కష్టం",
  ])
    assert(guidedReply(q, "English").urgent);
  for (const q of ["Tooth pain", "పంటి నొప్పి", "दाँत में दर्द"])
    assert.equal(
      guidedReply(q, "English").actions[0].route,
      "problems/tooth-pain",
    );
  console.log(
    "Passed 32 bidirectional tooth conversions and MAHI AI tests across three languages.",
  );
  assert.equal(categories.length, 12);
  assert.deepEqual(
    categories.flatMap((g) => g.guides.map((p) => p.id)).sort(),
    clinical.procedures.map((p) => p.id).sort(),
  );
  assert.deepEqual(
    problemGroups.flatMap((g) => g.items.map((c) => c.id)).sort(),
    clinical.concerns.map((c) => c.id).sort(),
  );
  const models = {};
  for (const k of fullAssets) {
    const bytes = readFileSync("public/models/" + k + ".glb");
    const glb = await new GLTFLoader().parseAsync(
      bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength),
      "",
    );
    models[k] = glb.scene;
  }
  for (const jaw of ["upper", "lower"]) {
    const arch = buildArch(models, jaw),
      teeth = arch.userData.teeth;
    assert.equal(teeth.size, 16);
    const row = jaw === "upper" ? fdis.slice(0, 16) : fdis.slice(16);
    for (const [idx, n] of row.entries()) {
      const unit = teeth.get(n);
      assert.equal(unit.tooth.userData.number, n);
      assert.equal(unit.digit, n % 10);
      assert.equal(unit.side, idx < 8 ? -1 : 1);
      assert.ok(unit.tooth.getObjectByName("Crown"));
      assert.ok(unit.tooth.getObjectByName("Root"));
      const center = unit.placement.position;
      assert.equal(Math.sign(center.x), unit.side);
      if (idx > 0)
        assert.ok(center.x > teeth.get(row[idx - 1]).placement.position.x);
      if (n % 10 > 1) {
        const before = teeth.get(n - 1).placement.position;
        assert.ok(center.z < before.z);
        const dir = center.clone().sub(before).normalize();
        const tangent = new Vector3(1, 0, 0).applyQuaternion(
          unit.placement.quaternion,
        );
        assert.ok(Math.abs(dir.dot(tangent)) > 0.92);
      }
      const cut = buildArch(models, jaw, { cut: n });
      const specimen = cut.userData.teeth.get(n).tooth;
      for (const part of [
        "Section_Crown",
        "Section_Dentin",
        "Section_Root",
        "Section_Pulp",
        "Section_Nerve0",
      ])
        assert.ok(specimen.getObjectByName(part), n + " " + part);
      release(cut);
    }
    release(arch);
  }
  assert.equal(atlasModel(14), "premolar");
  assert.equal(atlasModel(45), "single-premolar");
  assert.equal(atlasModel(36), "lower-first-molar");
  for (const c of clinical.concerns) {
    assert.deepEqual(concerns[c.id], c.teeth);
    assert.ok(c.teeth.every((n) => fdis.includes(n)));
    assert.ok(
      related[c.id].length &&
        related[c.id].every((id) =>
          clinical.procedures.some((p) => p.id === id),
        ),
    );
    for (const jaw of ["upper", "lower"]) {
      const model = buildArch(models, jaw);
      showConcern(model, c.id);
      release(model);
    }
  }
  const camera = new OrthographicCamera(-2, 2, 2, -2, 0.01, 120);
  camera.position.set(0, 0, 14);
  camera.updateMatrixWorld();
  const ctx = {
    createImageData: (width, height) => ({
      width,
      height,
      data: new Uint8ClampedArray(width * height * 4),
    }),
    putImageData(img) {
      this.visible = img.data.some((x) => x > 0);
    },
  };
  for (const id of [
    ...clinical.procedures.map((p) => p.id),
    "four-implants",
    "partial-dentures",
  ]) {
    const proc = buildProcedure(models, id),
      stage = new Scene(),
      samples = new Set();
    stage.add(proc.group);
    for (const p of [0, 0.25, 0.5, 0.75, 1]) {
      proc.update(p);
      stage.updateMatrixWorld(true);
      const frame = [];
      stage.traverseVisible((o) => {
        if (!o.isMesh) return;
        assert.ok(o.matrixWorld.elements.every(Number.isFinite), id);
        frame.push(...o.matrixWorld.elements, o.material.color.getHex());
      });
      assert.ok(frame.length > 0, id);
      samples.add(frame.join(","));
      if (p === 0.5) {
        software(ctx, stage, camera, 160, 160);
        assert.ok(ctx.visible, id);
      }
    }
    assert.ok(samples.size > 1, id + " should animate");
    release(proc.group);
  }
  console.log(
    "Verified GLBs, 32 positions, section layers, 10 overlays, 12 categories and 28 animation variants.",
  );
  assert.deepEqual(fitPhoto(3000, 4000), [1080, 1440]);
  assert.deepEqual(fitPhoto(800, 440), [800, 440]);
  assert.deepEqual(fitRegion(0, 1, 0.4, 0.1), { x: 0, y: 0.9, w: 0.4, h: 0.1 });
  let stopped = 0,
    ready = 0,
    failed = 0,
    resolve;
  const track = { stop: () => stopped++, addEventListener: () => {} };
  const stream = { getTracks: () => [track], getVideoTracks: () => [track] };
  const device = {
    getUserMedia: (opts) => {
      assert.equal(opts.audio, false);
      return new Promise((r) => {
        resolve = r;
      });
    },
  };
  const capture = new SmileCamera();
  const launch = () =>
    capture.open(
      device,
      () => ready++,
      () => failed++,
    );
  let promise = launch();
  capture.stop();
  resolve(stream);
  await promise;
  assert.equal(stopped, 1);
  assert.equal(ready, 0);
  promise = launch();
  resolve(stream);
  await promise;
  assert.equal(ready, 1);
  capture.stop();
  assert.equal(stopped, 2);
  await capture.open(
    {
      getUserMedia: async () => {
        throw Error("Denied");
      },
    },
    () => ready++,
    () => failed++,
  );
  assert.equal(failed, 1);
  console.log(
    "Verified image proportions, fitting limits, camera cleanup, late permissions and denial handling.",
  );
}
verify().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
