/* Local, keyboard-accessible Three.js anatomy viewer. All geometry is original. */
import { atlasModel, fdis } from "../../lib/teeth";
import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

const assets = new Map();
const fetchModel = (name) => {
  if (!assets.has(name)) {
    assets.set(
      name,
      new GLTFLoader()
        .loadAsync("/models/" + name + ".glb")
        .then((x) => x.scene)
        .catch((error) => {
          assets.delete(name);
          throw error;
        }),
    );
  }
  return assets.get(name);
};
const fullAssets = [...new Set(fdis.map(atlasModel)), "arch"];
const limit = (x, a, b) => Math.max(a, Math.min(b, x));
const ease = (p, a, b) => {
  const v = limit((p - a) / (b - a), 0, 1);
  return v * v * (3 - 2 * v);
};
const toothType = (digit) =>
  digit <= 2
    ? "incisor"
    : digit === 3
      ? "canine"
      : digit <= 5
        ? "premolar"
        : digit === 8
          ? "wisdom"
          : "molar";
function add(parent, child, x = 0, y = 0, z = 0) {
  child.position.set(x, y, z);
  parent.add(child);
  return child;
}
function makeMat(color, opts = {}) {
  return new T.MeshStandardMaterial({
    color,
    roughness: 0.32,
    metalness: 0.025,
    ...opts,
  });
}
const library = {
  ceramic: makeMat(0xf9f7f2),
  dentin: makeMat(0xd6a576),
  metal: makeMat(0xb6c0c9, { metalness: 0.84, roughness: 0.24 }),
  gum: makeMat(0xdf9d9f),
  inflamed: makeMat(0xbc646f),
  bone: makeMat(0xe8d6bd),
  filling: makeMat(0xe9dcc9),
  gold: makeMat(0xe6c175, { metalness: 0.45 }),
  decay: makeMat(0x775340, { roughness: 0.65 }),
  calculus: makeMat(0xc7a966),
  shell: makeMat(0x9cdfe2, {
    transparent: true,
    opacity: 0.48,
    roughness: 0.16,
    depthWrite: false,
  }),
  tissue: makeMat(0xde7085),
  graft: makeMat(0xf4d9ac),
  glow: makeMat(0x76e6df, { emissive: 0x46d5c4, emissiveIntensity: 0.32 }),
};
const shapes = {
  sphere: new T.SphereGeometry(1, 22, 14),
  cylinder: new T.CylinderGeometry(1, 1, 1, 28),
  cone: new T.CylinderGeometry(0.6, 1, 1, 32),
  block: new RoundedBoxGeometry(1, 1, 1, 4, 0.18),
  rim: new T.TorusGeometry(1, 0.105, 8, 32),
};
function primitive(parent, kind, material, xyz, size) {
  const obj = add(parent, new T.Mesh(shapes[kind], material), ...xyz);
  obj.scale.set(...size);
  return obj;
}
function tube(parent, points, width, material) {
  const curve = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)));
  const geometry = new T.TubeGeometry(
    curve,
    Math.max(20, points.length * 4),
    width,
    7,
    false,
  );
  geometry.userData.transient = true;
  return add(parent, new T.Mesh(geometry, material));
}
function cloneTooth(models, kind, cut = false, parts = "whole", color) {
  const g = new T.Group();
  models[kind].traverse((obj) => {
    if (!obj.isMesh || obj.name.startsWith("Section_") !== cut) return;
    if (
      (parts === "crown" && !/Crown|Dentin|Pulp/.test(obj.name)) ||
      (parts === "root" && !/Root/.test(obj.name))
    )
      return;
    const item = obj.clone(false);
    item.material = obj.material.clone();
    item.material.userData.transient = true;
    item.material.metalness = 0.035;
    item.material.roughness = /.?Crown/.test(obj.name) ? 0.22 : 0.38;
    item.material.side = T.DoubleSide;
    if (color && /Crown|Root/.test(obj.name)) item.material.color.set(color);
    g.add(item);
  });
  return g;
}
function shade(group, nameMatch, target, t = 1) {
  group.traverse((o) => {
    if (o.isMesh && nameMatch.test(o.name)) {
      if (!o.userData.baseColor)
        o.userData.baseColor = o.material.color.clone();
      o.material.color.copy(o.userData.baseColor).lerp(target, t);
    }
  });
}
const C = (color) => new T.Color(color);
function archPoint(side, index) {
  const t = [0, 0.105, 0.287, 0.47, 0.665, 0.857, 1.059, 1.272, 1.481][index];
  return [
    side * 3.24 * Math.sin(t),
    3.32 * Math.cos(t) - 1.04 * (Math.hypot(t, 0.18) - 0.18) - 0.42,
    side *
      Math.atan2(
        3.32 * Math.sin(t) + (1.04 * t) / Math.hypot(t, 0.18),
        3.24 * Math.cos(t),
      ),
  ];
}
function buildArch(models, jaw, opts = {}) {
  const g = new T.Group(),
    teeth = new Map(),
    gingiva = new T.Group();
  const upper = jaw === "upper";
  models.arch.traverse((obj) => {
    if (!obj.isMesh) return;
    const copy = obj.clone(false);
    if (opts.gumColor) {
      copy.material = obj.material.clone();
      copy.material.userData.transient = true;
      if (obj.name === "Gums") copy.material.color.set(opts.gumColor);
    }
    gingiva.add(copy);
  });
  if (upper) gingiva.scale.y = -1;
  g.add(gingiva);
  for (const side of [-1, 1])
    for (let i = 1; i <= 8; i++) {
      const fdi = (upper ? (side < 0 ? 1 : 2) : side < 0 ? 4 : 3) * 10 + i;
      const [x, z, angle] = archPoint(side, i);
      const placement = add(g, new T.Group(), x, 0, z);
      placement.rotation.y = angle;
      if (upper) placement.rotation.z = Math.PI;
      const tooth = add(
        placement,
        cloneTooth(models, atlasModel(fdi), opts.cut === fdi),
        0,
        -0.06,
        0,
      );
      const sx = [0, 0.55, 0.485, 0.69, 0.63, 0.635, 0.55, 0.55, 0.59][i];
      tooth.scale.set(sx, i < 4 ? 0.7 : 0.79, i < 4 ? 0.81 : 0.76);
      tooth.rotation.x = i < 4 ? (upper ? 0.05 : 0.1) : 0.02;
      tooth.userData.number = fdi;
      tooth.traverse((n) => (n.userData.number = fdi));
      teeth.set(fdi, { tooth, placement, digit: i, side });
    }
  g.userData.teeth = teeth;
  return g;
}
function implant(parent, x, y, z, scale = 1) {
  const fixture = add(parent, new T.Group(), x, y, z);
  primitive(
    fixture,
    "cone",
    library.metal,
    [0, -0.58, 0],
    [0.27, 1.19, 0.27],
  ).rotation.z = Math.PI;
  for (let i = 0; i < 9; i++) {
    const r = 0.3 - i * 0.014;
    const ring = primitive(
      fixture,
      "rim",
      library.metal,
      [0, -0.075 - i * 0.126, 0],
      [r, r, r],
    );
    ring.rotation.x = Math.PI / 2 + 0.09;
  }
  primitive(fixture, "cone", library.metal, [0, 0.15, 0], [0.24, 0.36, 0.24]);
  fixture.scale.setScalar(scale);
  return fixture;
}
function gumBase(g, width = 3.55) {
  const base = new T.Group();
  g.add(base);
  primitive(base, "block", library.bone, [0, -0.92, -0.38], [width, 1.7, 1.05]);
  primitive(
    base,
    "block",
    library.gum,
    [0, -0.065, -0.34],
    [width + 0.06, 0.38, 1.15],
  );
  return base;
}
function buildProcedure(models, id) {
  const g = new T.Group();
  let update = () => {};
  let framing = 3.95;
  const tooth = (
    kind,
    x = 0,
    y = 0,
    z = 0,
    section = false,
    part = "whole",
    tint,
  ) => add(g, cloneTooth(models, kind, section, part, tint), x, y, z);
  const block = () => gumBase(g);
  const segment = (kind = "molar", central = true) => {
    block();
    for (const side of [-1, 1]) {
      const n = tooth(kind, side * 1.12, 0, -0.2);
      n.scale.set(0.73, 0.75, 0.76);
      n.rotation.y = side * -0.21;
    }
    const mid = central ? tooth(kind, 0, 0, 0.15) : null;
    if (mid) mid.scale.set(0.8, 0.85, 0.8);
    return mid;
  };
  const tool = (color = library.metal) => {
    const instrument = add(g, new T.Group());
    primitive(instrument, "cylinder", color, [0, 0.49, 0], [0.075, 0.8, 0.075]);
    primitive(
      instrument,
      "cone",
      library.metal,
      [0, 0, 0],
      [0.036, 0.29, 0.036],
    ).rotation.z = Math.PI;
    return instrument;
  };
  const coat = (kind, x = 0, y = 0, z = 0.15) =>
    tooth(kind, x, y, z, false, "crown");
  const translateTo = (obj, y0, y1, p, a, b) =>
    (obj.position.y = y0 + (y1 - y0) * ease(p, a, b));
  const effect = (obj, p, a, b) =>
    obj.scale.setScalar(Math.max(0.001, ease(p, a, b)));
  if (id === "checkup") {
    framing = 8.55;
    const jaw = add(g, buildArch(models, "lower"), 0, -0.35, -0.42);
    jaw.rotation.x = 0.63;
    const mirror = add(jaw, new T.Group());
    primitive(
      mirror,
      "cylinder",
      library.metal,
      [0, 0, 0],
      [0.46, 0.08, 0.46],
    ).rotation.x = 1;
    primitive(
      mirror,
      "rim",
      library.ceramic,
      [0, 0, 0.033],
      [0.45, 0.45, 0.45],
    ).rotation.x = -0.57;
    tube(
      mirror,
      [
        [0, 0.35, -0.21],
        [0, 0.65, -0.32],
        [0.22, 1.1, -0.47],
        [0.64, 1.8, -0.65],
      ],
      0.057,
      library.metal,
    );
    const track = new T.CatmullRomCurve3(
      [46, 44, 42, 31, 33, 35, 37].map((n) =>
        jaw.userData.teeth.get(n).placement.position.clone(),
      ),
    );
    update = (p) => {
      const at = track.getPoint(ease(p, 0.04, 0.91));
      mirror.position.copy(at);
      mirror.position.y =
        1.42 + 0.55 * (1 - ease(p, 0, 0.08)) + 0.75 * ease(p, 0.9, 1);
      mirror.rotation.y = -0.16 * at.x;
      for (const { placement, tooth } of jaw.userData.teeth.values()) {
        const t = Math.max(0, 1 - at.distanceTo(placement.position) / 1.05);
        shade(tooth, /Crown/, C(0x67d6cb), 0.7 * t * (1 - ease(p, 0.9, 1)));
      }
    };
  } else if (id === "bonding") {
    block();
    const resin = add(g, new T.Group());
    for (const side of [-1, 1]) {
      tooth("incisor", side * 0.69, 0, 0.04).scale.x = 0.92;
      const patch = primitive(
        resin,
        "block",
        library.ceramic.clone(),
        [side * 0.142, 0.664, 0.043],
        [0.245, 0.82, 0.334],
      );
      patch.material.userData.transient = true;
      patch.rotation.z = side * 0.028;
    }
    const applicator = tool(),
      lamp = add(g, new T.Group());
    primitive(
      lamp,
      "cylinder",
      library.metal,
      [0, 0.41, 0],
      [0.135, 0.88, 0.135],
    );
    primitive(
      lamp,
      "cylinder",
      library.glow,
      [0, -0.07, 0],
      [0.16, 0.095, 0.16],
    );
    const beam = primitive(
      lamp,
      "cone",
      library.shell,
      [0, -0.44, 0],
      [0.27, 0.65, 0.27],
    );
    update = (p) => {
      const deposit = ease(p, 0.32, 0.65);
      resin.scale.y = Math.max(0.001, deposit);
      resin.position.y = 0.255 * (1 - deposit);
      resin.visible = p > 0.32;
      applicator.visible = p < 0.69;
      applicator.rotation.z = -0.25;
      applicator.position.set(
        0.04,
        0.46 +
          1.78 * (1 - ease(p, 0.02, 0.32)) +
          0.78 * deposit +
          0.95 * ease(p, 0.57, 0.69),
        0.22,
      );
      lamp.visible = p > 0.65 && p < 0.965;
      lamp.position.set(
        0.13,
        2.41 - 0.82 * ease(p, 0.65, 0.75) + 0.93 * ease(p, 0.87, 0.965),
        0.28,
      );
      lamp.rotation.z = -0.17;
      beam.visible = p > 0.74 && p < 0.9;
      shade(resin, /.*/, C(0x7fdcfa), beam.visible ? 0.5 : 0);
    };
  } else if (
    ["root-canal", "apicoectomy", "filling", "pediatric"].includes(id)
  ) {
    const isCanal = id === "root-canal",
      apical = id === "apicoectomy";
    const central = tooth(
      id === "pediatric" ? "premolar" : "molar",
      0,
      0,
      0,
      isCanal || apical,
    );
    central.rotation.y = -0.13;
    const bur = tool(isCanal ? library.gold : library.metal),
      plug = primitive(
        g,
        "sphere",
        library.filling,
        [0, 0.91, 0.1],
        [0.27, 0.1, 0.25],
      );
    const lesion = primitive(
      g,
      "sphere",
      apical ? library.tissue : library.decay,
      apical ? [-0.55, -1.47, 0.22] : [0.02, 0.92, 0.15],
      apical ? [0.29, 0.3, 0.2] : [0.26, 0.13, 0.2],
    );
    if (apical) {
      bur.rotation.z = 1.09;
      bur.position.set(-1.3, -1.24, 0.36);
    }
    update = (p) => {
      if (apical) {
        const k = ease(p, 0.1, 0.48) * (1 - ease(p, 0.63, 0.93));
        bur.position.x = -1.7 + 0.91 * k;
        bur.visible = p > 0.08 && p < 0.92;
        lesion.scale.setScalar(0.3 * (1 - ease(p, 0.32, 0.7)) + 0.001);
        plug.position.set(-0.55, -1.36, 0.2);
        plug.scale.set(0.085, 0.09, 0.065).multiplyScalar(ease(p, 0.66, 0.92));
        return;
      }
      const down = ease(p, 0.08, 0.42) * (1 - ease(p, 0.58, 0.79));
      bur.position.set(
        0.045 + Math.sin(p * 55) * 0.02,
        1.95 - (isCanal ? 2.03 : 1.01) * down,
        0.19,
      );
      bur.visible = p > 0.08 && p < 0.8;
      bur.rotation.z = -0.13;
      lesion.scale.set(0.26, 0.13, 0.2).multiplyScalar(1 - ease(p, 0.2, 0.57));
      lesion.visible = p < 0.6;
      if (isCanal)
        shade(central, /Canal|Pulp|Nerve/, C(0xf0b175), ease(p, 0.44, 0.83));
      plug.scale.set(0.27, 0.1, 0.25).multiplyScalar(ease(p, 0.63, 0.94));
      if (id === "pediatric") {
        plug.scale.set(0.36, 0.045, 0.3).multiplyScalar(ease(p, 0.56, 0.91));
      }
    };
  } else if (["implant", "bone-graft", "sinus-lift"].includes(id)) {
    segment("molar", false);
    if (id === "implant") {
      const screw = implant(g, 0, 0, 0.12, 0.84),
        cap = coat("molar");
      cap.scale.set(0.81, 0.86, 0.81);
      update = (p) => {
        screw.visible = p > 0.06;
        screw.rotation.y = ease(p, 0.1, 0.56) * Math.PI * 3;
        translateTo(screw, 1.75, -0.19, p, 0.08, 0.56);
        cap.visible = p > 0.52;
        translateTo(cap, 1.8, 0.055, p, 0.54, 0.92);
      };
    } else {
      const grains = new T.Group();
      g.add(grains);
      for (let i = 0; i < 45; i++) {
        const a = i * 2.39,
          r = Math.sqrt(((i % 13) + 0.2) / 14) * 0.53;
        primitive(
          grains,
          "sphere",
          i % 3 ? library.graft : library.bone,
          [
            Math.cos(a) * r,
            -0.38 + ((i * 19) % 31) / 61,
            Math.sin(a) * r + 0.13,
          ],
          [0.095, 0.077, 0.091],
        );
      }
      const membrane = primitive(
        g,
        "sphere",
        library.gum,
        [0, 0.06, 0.06],
        [0.59, 0.13, 0.51],
      );
      if (id === "sinus-lift") {
        const sinus = primitive(
          g,
          "sphere",
          library.shell,
          [0, 0.62, -0.12],
          [0.89, 0.66, 0.59],
        );
        update = (p) => {
          sinus.position.y = 0.46 + ease(p, 0.12, 0.64) * 0.61;
          membrane.position.y = 0.05 + ease(p, 0.16, 0.66) * 0.57;
          grains.scale.set(1, Math.max(0.001, ease(p, 0.22, 0.85)), 1);
          grains.position.y = -0.08 + ease(p, 0.2, 0.85) * 0.37;
        };
      } else {
        update = (p) => {
          grains.scale.setScalar(Math.max(0.001, ease(p, 0.14, 0.8)));
          membrane.scale.x = 0.1 + 0.49 * ease(p, 0.72, 0.98);
          membrane.visible = p > 0.65;
        };
      }
    }
  } else if (["extraction", "wisdom-removal"].includes(id)) {
    const mid = segment(id === "wisdom-removal" ? "wisdom" : "molar");
    if (id === "wisdom-removal") {
      mid.rotation.z = -0.56;
      mid.position.y = -0.34;
    }
    const tissue = primitive(
      g,
      "sphere",
      library.gum,
      [0, -0.03, 0.12],
      [0.51, 0.19, 0.6],
    );
    const forceps = new T.Group();
    g.add(forceps);
    for (const s of [-1, 1])
      tube(
        forceps,
        [
          [s * 0.51, 0.1, 0],
          [s * 0.59, 0.44, 0],
          [s * 0.29, 0.78, 0],
          [s * 0.22, 1.23, 0],
        ],
        0.044,
        library.metal,
      );
    update = (p) => {
      const lift = ease(p, 0.22, 0.69),
        out = ease(p, 0.64, 0.84);
      mid.position.y =
        (id === "wisdom-removal" ? -0.34 : 0) + lift * 1.5 + out * 1.65;
      mid.rotation.z =
        (id === "wisdom-removal" ? -0.56 : 0) * (1 - lift) - lift * 0.13;
      mid.visible = p < 0.83;
      forceps.position.set(
        0,
        0.2 + mid.position.y + 0.63 * (1 - ease(p, 0.05, 0.22)),
        0.17,
      );
      forceps.visible = p > 0.04 && p < 0.79;
      tissue.scale.set(0.51, 0.19, 0.6).multiplyScalar(ease(p, 0.63, 0.94));
    };
  } else if (
    [
      "crown",
      "emax",
      "zirconia",
      "veneers",
      "bridge",
      "rehabilitation",
    ].includes(id)
  ) {
    const kind = ["emax", "veneers"].includes(id) ? "incisor" : "molar";
    const bridge = id === "bridge" || id === "rehabilitation",
      veneer = id === "veneers";
    const xs = bridge ? [-1.08, 0, 1.08] : [0];
    block();
    const pairs = xs.map((x) => {
      const base = tooth(kind, x, 0, -0.12);
      base.scale.set(0.72, 0.8, 0.75);
      if (id === "bridge" && x === 0) base.visible = false;
      const cap = coat(kind, x, 0, 0);
      cap.scale.set(0.75, 0.83, veneer ? 0.14 : 0.77);
      if (id === "zirconia") shade(cap, /Crown/, C(0xe7ebf3), 0.85);
      if (id === "emax")
        cap.traverse((o) => {
          if (o.isMesh) {
            o.material.roughness = 0.17;
            o.material.color.set(0xf6ece3);
          }
        });
      return { x, base, cap };
    });
    const stain = primitive(
      g,
      "sphere",
      library.decay,
      [0.17, 0.58, 0.5],
      [0.15, 0.18, 0.045],
    );
    update = (p) => {
      pairs.forEach(({ x, base, cap }) => {
        const prep = ease(p, 0.13, 0.4);
        base.scale.set(
          0.72 - prep * (veneer ? 0.01 : 0.21),
          0.8 - prep * (veneer ? 0.01 : 0.24),
          0.75 - prep * (veneer ? 0.06 : 0.17),
        );
        cap.visible = p > 0.38;
        if (veneer) {
          cap.position.set(x, 0, 0.55 + 1.06 * (1 - ease(p, 0.44, 0.89)));
        } else translateTo(cap, 1.72, 0.02, p, 0.39, 0.89);
      });
      stain.visible = p < 0.5 && id !== "bridge";
      stain.scale
        .set(0.15, 0.18, 0.045)
        .multiplyScalar(1 - ease(p, 0.16, 0.48));
    };
  } else if (["gum-flap", "laser-gum", "scaling", "whitening"].includes(id)) {
    const mid = segment();
    const film = primitive(
      g,
      "sphere",
      library.inflamed,
      [0, 0.13, 0.53],
      [0.68, 0.17, 0.23],
    );
    const tip = tool();
    tip.rotation.z = -0.82;
    const deposits = new T.Group();
    g.add(deposits);
    for (let i = 0; i < 10; i++) {
      const a = (i / 9) * Math.PI;
      primitive(
        deposits,
        "sphere",
        library.calculus,
        [
          0.6 * Math.cos(a),
          0.22 + 0.035 * Math.cos(i * 4),
          0.15 + 0.49 * Math.sin(a),
        ],
        [0.13, 0.075, 0.11],
      );
    }
    const beam = primitive(
      tip,
      "cylinder",
      library.glow,
      [0, -0.31, 0],
      [0.025, 0.49, 0.025],
    );
    beam.visible = id === "laser-gum";
    update = (p) => {
      const clean = ease(p, 0.2, 0.85);
      deposits.visible = id !== "whitening";
      deposits.scale.setScalar(Math.max(0.001, 1 - clean));
      if (id === "whitening") {
        shade(mid, /Crown/, C(0xcfaa70), 0.78 * (1 - clean));
        film.visible = false;
      } else {
        film.material = library.inflamed;
        film.scale.y = 0.17 - 0.08 * clean;
        film.position.y =
          id === "gum-flap"
            ? 0.11 + 0.45 * Math.sin(clean * Math.PI)
            : 0.11 - 0.08 * clean;
      }
      tip.visible = p > 0.09 && p < 0.89;
      tip.position.set(
        0.6 * Math.cos(clean * Math.PI),
        0.49 + (id === "whitening" ? 0.3 : 0),
        0.15 + 0.59 * Math.sin(clean * Math.PI),
      );
    };
  } else {
    // Arch-wide procedures share the real patient-oriented tooth positions.
    framing = 8.9;
    const upper = buildArch(models, "upper"),
      lower = buildArch(models, "lower");
    add(g, lower, 0, -0.22, 0);
    add(g, upper, 0, 1.43, -0.02);
    lower.scale.setScalar(0.95);
    const showUpper = id === "jaw-surgery";
    upper.visible = showUpper;
    const units = [...lower.userData.teeth.values()];
    const hardware = add(g, new T.Group());
    if (id === "braces" || id === "aligners") {
      const anchors = [];
      for (const { placement, digit, side } of units) {
        if (digit > 6) continue;
        const { x, z } = placement.position;
        const f = Math.abs(x) / 3.4;
        const sx = x + side * f * 0.33,
          sz = z + 0.4 * (1 - f);
        if (id === "braces") {
          primitive(
            hardware,
            "block",
            library.ceramic,
            [sx, 0.12, sz],
            [0.19, 0.18, 0.12],
          );
          anchors.push([sx, 0.12, sz + 0.065]);
        } else {
          const cap = add(
            hardware,
            cloneTooth(models, toothType(digit), false, "crown"),
            x,
            -0.25,
            z,
          );
          cap.rotation.y = placement.rotation.y;
          cap.scale.copy(placement.children[0].scale).multiplyScalar(1.07);
          cap.traverse((o) => {
            if (o.isMesh) {
              o.material.dispose();
              o.material = library.shell;
            }
          });
        }
      }
      anchors.sort((a, b) => a[0] - b[0]);
      if (anchors.length > 2) tube(hardware, anchors, 0.028, library.metal);
      update = (p) => {
        const straighten = ease(p, 0.32, 0.94);
        for (const { tooth, digit, side } of units)
          if (digit < 5) {
            tooth.rotation.z = 0.23 * side * (1 - straighten);
            tooth.position.z = ((digit % 2) * 0.33 - 0.1) * (1 - straighten);
          }
        hardware.visible = p > 0.14 && (id === "aligners" ? true : p < 0.94);
        hardware.position.y = (1 - ease(p, 0.14, 0.38)) * 0.97;
      };
    } else if (id === "jaw-surgery") {
      const plates = new T.Group();
      g.add(plates);
      for (const side of [-1, 1]) {
        const plate = primitive(
          plates,
          "block",
          library.metal,
          [side * 2.94, -0.72, 0.74],
          [0.08, 0.22, 0.63],
        );
        plate.rotation.y = side * -0.32;
      }
      update = (p) => {
        const aligned = ease(p, 0.23, 0.77);
        lower.position.z = 0.89 * (1 - aligned);
        lower.position.x = 0.22 * (1 - aligned);
        plates.visible = p > 0.6;
        plates.position.z = lower.position.z;
      };
    } else if (
      ["dentures", "partial-dentures", "full-arch", "four-implants"].includes(
        id,
      )
    ) {
      const prosthesis = add(g, new T.Group());
      const row = buildArch(models, "lower", { gumColor: 0xd8999e });
      row.scale.set(0.99, 0.85, 0.99);
      prosthesis.add(thin(row));
      function thin(r) {
        r.children[0].traverse((o) => {
          if (o.isMesh && o.name === "Bone") o.visible = false;
        });
        return r;
      }
      for (const unit of units)
        unit.tooth.visible = id === "partial-dentures" && unit.digit < 5;
      if (id === "partial-dentures") {
        for (const unit of row.userData.teeth.values())
          unit.tooth.visible = unit.digit >= 5;
        row.children[0].visible = false;
      }
      if (id === "full-arch" || id === "four-implants")
        for (const side of [-1, 1])
          for (const i of id === "four-implants" ? [3, 6] : [2, 5, 7]) {
            const [x, z] = archPoint(side, i);
            implant(hardware, x, 0.13, z, 0.59);
          }
      update = (p) => {
        prosthesis.visible = p > 0.25;
        hardware.visible = p > 0.06;
        hardware.position.y = 0.73 * (1 - ease(p, 0.08, 0.41));
        translateTo(prosthesis, 1.48, 0.1, p, 0.34, 0.91);
      };
    } else
      update = (p) => {
        lower.rotation.y = 0.25 * Math.sin(p * Math.PI);
      };
  }
  return { group: g, update, framing };
}

const concerns = {
  "tooth-pain": [46],
  "yellow-teeth": [11, 12, 21, 22],
  "missing-teeth": [25],
  "broken-teeth": [11],
  "bleeding-gums": [31, 32, 41, 42],
  "crooked-teeth": [32, 31, 41, 42],
  sensitivity: [14, 24],
  "receding-gums": [33, 34, 43, 44],
  "bad-breath": [36, 37, 46, 47],
  cavities: [16, 36],
};
const concernAliases = {
  "tooth sensitivity": "sensitivity",
  "dental cavities": "cavities",
};
const cleanID = (s) =>
  (concernAliases[(s || "").toLowerCase()] || s || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
const procedureAliases = {
  "root-canal-treatment": "root-canal",
  "dental-implant-surgery": "implant",
  "wisdom-tooth-removal": "wisdom-removal",
  "tooth-extraction": "extraction",
  "dental-crown-placement": "crown",
  "zirconia-crowns": "zirconia",
  "e-max-crowns": "emax",
  "dental-bridge-placement": "bridge",
  "bone-grafting": "bone-graft",
  "sinus-lift-surgery": "sinus-lift",
  "gum-flap-surgery": "gum-flap",
  "laser-gum-treatment": "laser-gum",
  "cavity-filling": "filling",
  "teeth-scaling-and-polishing": "scaling",
  "teeth-whitening": "whitening",
  "ceramic-braces": "braces",
  "invisible-aligners": "aligners",
  "full-mouth-rehabilitation": "rehabilitation",
  "dental-veneers": "veneers",
  "pediatric-dental-treatments": "pediatric",
  "complete-and-partial-dentures": "dentures",
  "all-on-4-and-all-on-6-dental-implants": "full-arch",
  "orthognathic-jaw-surgery": "jaw-surgery",
};
function showConcern(g, id) {
  for (const target of concerns[id] || []) {
    const slot = g.userData.teeth.get(target);
    if (!slot) continue;
    const { tooth, placement } = slot;
    if (id === "missing-teeth") {
      tooth.visible = false;
      primitive(
        placement,
        "sphere",
        library.gum,
        [0, -0.01, 0],
        [0.27, 0.1, 0.3],
      );
    } else if (id === "yellow-teeth") shade(tooth, /Crown/, C(0xc0a36d), 0.78);
    else if (id === "crooked-teeth") {
      tooth.rotation.z = -0.36;
      tooth.position.z += 0.23;
    } else if (id === "broken-teeth") {
      tooth.scale.y *= 0.61;
      tooth.rotation.z = 0.08;
      primitive(
        tooth,
        "sphere",
        library.dentin,
        [0.14, 0.99, 0.11],
        [0.22, 0.045, 0.16],
      );
    } else if (id === "cavities" || id === "bad-breath") {
      primitive(
        tooth,
        "sphere",
        id === "cavities" ? library.decay : library.calculus,
        [0.11, id === "cavities" ? 0.88 : 0.18, 0.4],
        [0.23, 0.13, 0.17],
      );
    } else if (id === "bleeding-gums") {
      primitive(
        placement,
        "sphere",
        library.inflamed,
        [0, 0.02, 0.18],
        [0.38, 0.16, 0.35],
      );
    } else if (id === "receding-gums" || id === "sensitivity") {
      tooth.position.y += 0.18;
      primitive(
        tooth,
        "sphere",
        library.dentin,
        [0, 0.05, 0.31],
        [0.29, 0.09, 0.15],
      );
    } else shade(tooth, /Crown/, C(0xf2c387), 0.59);
    placement.traverse((obj) => {
      if (obj.isMesh) obj.userData.number = target;
    });
  }
}
// A small software renderer keeps orbiting and hit-testing available on devices
// with hardware acceleration disabled. Its decimated vertices derive from the GLBs.
const cpuGeometry = new WeakMap();
function compactGeometry(geometry, precise = false) {
  if (cpuGeometry.has(geometry)) return cpuGeometry.get(geometry);
  const source = geometry.attributes.position,
    normals = geometry.attributes.normal,
    ids = geometry.index;
  geometry.computeBoundingBox();
  const box = geometry.boundingBox,
    span = box.getSize(new T.Vector3());
  const cell = Math.max(
    0.018,
    Math.max(span.x, span.y, span.z) / (span.x > 4 ? 60 : 18),
  );
  const bins = new Map(),
    vertices = [],
    vertexNormals = [],
    counts = [],
    aliases = [];
  for (let i = 0; i < source.count; i++) {
    const v = new T.Vector3().fromBufferAttribute(source, i);
    const n = normals
      ? new T.Vector3().fromBufferAttribute(normals, i)
      : new T.Vector3(0, 1, 0);
    const key = precise
      ? i
      : [v.x, v.y, v.z].map((x) => Math.round(x / cell)).join(",");
    let j = bins.get(key);
    if (j === undefined) {
      j = vertices.length;
      bins.set(key, j);
      vertices.push(v);
      vertexNormals.push(n);
      counts.push(1);
    } else {
      vertices[j].add(v);
      vertexNormals[j].add(n);
      counts[j]++;
    }
    aliases.push(j);
  }
  vertices.forEach((v, i) => {
    v.divideScalar(counts[i]);
    vertexNormals[i].normalize();
  });
  const tris = [],
    used = new Set();
  const count = ids ? ids.count : source.count;
  for (let i = 0; i < count; i += 3) {
    const a = aliases[ids ? ids.getX(i) : i],
      b = aliases[ids ? ids.getX(i + 1) : i + 1],
      c = aliases[ids ? ids.getX(i + 2) : i + 2];
    if (a === b || a === c || b === c) continue;
    const k = a + ":" + b + ":" + c;
    if (!used.has(k)) {
      tris.push([a, b, c]);
      used.add(k);
    }
  }
  const result = { vertices, normals: vertexNormals, tris };
  cpuGeometry.set(geometry, result);
  return result;
}
// Interpolate per-pixel depth to keep individual section layers visible.
const buffers = new WeakMap();
function software(ctx, scene, camera, w, h) {
  let buffer = buffers.get(ctx);
  if (!buffer || buffer.image.width !== w || buffer.image.height !== h) {
    buffer = {
      image: ctx.createImageData(w, h),
      depth: new Float32Array(w * h),
    };
    buffers.set(ctx, buffer);
  }
  const { image, depth } = buffer,
    pixels = image.data;
  pixels.fill(0);
  depth.fill(Infinity);
  const m = new T.Matrix4(),
    normal = new T.Matrix3(),
    pv = new T.Matrix4().multiplyMatrices(
      camera.projectionMatrix,
      camera.matrixWorldInverse,
    );
  const light = new T.Vector3(-0.52, 0.68, 0.6).normalize(),
    v = new T.Vector3(),
    n = new T.Vector3();
  scene.updateMatrixWorld(true);
  const opaque = [],
    transparent = [];
  scene.traverseVisible((obj) => {
    if (obj.isMesh) (obj.material.transparent ? transparent : opaque).push(obj);
  });
  for (const obj of [...opaque, ...transparent]) {
    const geo = compactGeometry(obj.geometry, obj.name.startsWith("Section_"));
    m.multiplyMatrices(pv, obj.matrixWorld);
    normal.getNormalMatrix(obj.matrixWorld);
    const pts = geo.vertices.map((vert, i) => {
      v.copy(vert).applyMatrix4(m);
      n.copy(geo.normals[i]).applyMatrix3(normal).normalize();
      if (n.z < 0 && obj.material.side === T.DoubleSide) n.multiplyScalar(-1);
      return [
        ((v.x + 1) * w) / 2,
        ((1 - v.y) * h) / 2,
        v.z,
        0.845 + 0.207 * n.dot(light) + 0.038 * Math.max(0, n.z),
      ];
    });
    const base = obj.material.color.clone().convertLinearToSRGB(),
      alpha = obj.material.transparent ? obj.material.opacity : 1,
      flip = obj.matrixWorld.determinant() < 0 ? -1 : 1;
    for (const [a, b, c] of geo.tris) {
      const A = pts[a],
        B = pts[b],
        D = pts[c];
      const bx = B[0] - A[0],
        by = B[1] - A[1],
        cx = D[0] - A[0],
        cy = D[1] - A[1],
        det = bx * cy - by * cx;
      if (
        Math.abs(det) < 1e-8 ||
        (det * flip > 0 && obj.material.side !== T.DoubleSide)
      )
        continue;
      const x0 = Math.max(0, Math.floor(Math.min(A[0], B[0], D[0]))),
        x1 = Math.min(w - 1, Math.ceil(Math.max(A[0], B[0], D[0])));
      const y0 = Math.max(0, Math.floor(Math.min(A[1], B[1], D[1]))),
        y1 = Math.min(h - 1, Math.ceil(Math.max(A[1], B[1], D[1])));
      for (let y = y0; y <= y1; y++) {
        const dy = y + 0.5 - A[1];
        for (let x = x0; x <= x1; x++) {
          const dx = x + 0.5 - A[0],
            u = (dx * cy - dy * cx) / det;
          if (u < 0 || u > 1) continue;
          const v = (dy * bx - dx * by) / det;
          if (v < 0 || u + v > 1) continue;
          const t = 1 - u - v,
            z = A[2] * t + B[2] * u + D[2] * v,
            at = y * w + x;
          if (z >= depth[at]) continue;
          depth[at] = z;
          const idx = at * 4,
            l = (t * A[3] + u * B[3] + v * D[3]) * 255,
            mix = pixels[idx + 3] ? alpha : 1;
          pixels[idx] = pixels[idx] * (1 - mix) + base.r * l * mix;
          pixels[idx + 1] = pixels[idx + 1] * (1 - mix) + base.g * l * mix;
          pixels[idx + 2] = pixels[idx + 2] * (1 - mix) + base.b * l * mix;
          pixels[idx + 3] = pixels[idx + 3] || alpha * 255;
        }
      }
    }
  }
  ctx.putImageData(image, 0, 0);
}
function release(obj) {
  obj?.traverse((n) => {
    if (n.geometry?.userData.transient) n.geometry.dispose();
    if (n.material?.userData.transient) n.material.dispose();
  });
}
const visualAttrs = [
  "mode",
  "tooth",
  "toothlabel",
  "jaw",
  "open",
  "section",
  "condition",
  "procedure",
  "progress",
  "rotation",
  "zoom",
  "focus",
  "paused",
  "family",
];
export {
  buildArch,
  buildProcedure,
  fullAssets,
  concerns,
  showConcern,
  software,
  release,
};
if (
  typeof customElements !== "undefined" &&
  !customElements.get("dental-scene")
) {
  class DentalSceneElement extends HTMLElement {
    static get observedAttributes() {
      return visualAttrs;
    }
    constructor() {
      super();
      this.attachShadow({ mode: "open" });
      this.ready = false;
      this.visible = false;
      this.version = 0;
      this.raf = 0;
      this.models = {};
      this.yaw = 0;
      this.tilt = 0;
      this.pinchZoom = 1;
      this.points = new Map();
      this.ray = new T.Raycaster();
      this.shadowRoot.innerHTML =
        '<style>:host{display:block;position:relative;width:100%;height:100%;min-width:0;isolation:isolate}canvas{display:block;width:100%;height:100%;outline:none;touch-action:none;cursor:grab}canvas:active{cursor:grabbing}canvas:focus-visible{outline:2px solid #248f8a;outline-offset:-3px;border-radius:12px}.note{position:absolute;inset:auto 1rem 1rem;padding:.5rem .7rem;background:#fff;color:#1b283c;border-radius:8px;font:14px/1.4 system-ui}.note:empty{display:none}:host([mode=hero]) canvas{touch-action:pan-y}</style><canvas tabindex="0" aria-label="Interactive 3D dental model. Drag or use arrow keys to rotate. Use plus and minus to zoom."></canvas><div class="note" role="status"></div>';
      this.marker = document.createElement("span");
      this.marker.hidden = true;
      this.marker.setAttribute("aria-hidden", "true");
      this.marker.style.cssText =
        "position:absolute;pointer-events:none;transform:translate(-50%,-50%);color:#181935;background:#a1f2e3;border:1px solid white;border-radius:16px;font:600 12px/1.2 system-ui;padding:3px 5px;box-shadow:0 2px 9px #14142965";
      this.shadowRoot.appendChild(this.marker);
    }
    get mode() {
      return this.getAttribute("mode") || "hero";
    }
    num(key, fallback) {
      const n = this.getAttribute(key);
      return n !== null && Number.isFinite(+n) ? +n : fallback;
    }
    bool(key) {
      return (
        this.hasAttribute(key) &&
        !["false", "0", "off"].includes(this.getAttribute(key))
      );
    }
    connectedCallback() {
      this.dead = false;
      this.canvas = this.shadowRoot.querySelector("canvas");
      this.aborts = new AbortController();
      this.resizeObs = new ResizeObserver(() => this.resize());
      this.resizeObs.observe(this);
      this.visibility = new IntersectionObserver(
        ([entry]) => {
          this.visible = entry.isIntersecting;
          if (this.visible) {
            if (!this.ready && !this.loading) this.setup();
            else this.request();
          } else if (this.raf) {
            cancelAnimationFrame(this.raf);
            this.raf = 0;
          }
        },
        { rootMargin: "65px" },
      );
      this.visibility.observe(this);
    }
    disconnectedCallback() {
      this.dead = true;
      this.version++;
      this.visibility?.disconnect();
      this.resizeObs?.disconnect();
      this.aborts?.abort();
      if (this.raf) cancelAnimationFrame(this.raf);
      this.raf = 0;
      this.renderer?.dispose();
      this.environment?.dispose();
      release(this.mount);
      this.renderer = null;
      this.ready = false;
      this.loading = false;
    }
    async setup() {
      if (this.loading || this.ready || this.dead) return;
      this.loading = true;
      const profile = this.mode;
      this.shadowRoot.querySelector(".note").textContent = "";
      try {
        const names = profile === "hero" ? ["molar"] : fullAssets;
        const ms = await Promise.all(names.map(fetchModel));
        if (this.dead) return;
        names.forEach((s, i) => (this.models[s] = ms[i]));
        if (this.mode !== profile) {
          this.loading = false;
          return this.setup();
        }
        this.scene = new T.Scene();
        this.camera = new T.OrthographicCamera(-2, 2, 2, -2, 0.01, 120);
        this.camera.position.set(0, 0, 14);
        this.camera.lookAt(0, 0, 0);
        this.camera.updateMatrixWorld();
        try {
          if (
            !this.canvas.getContext("webgl2", {
              alpha: true,
              antialias: true,
              powerPreference: "low-power",
            })
          )
            throw new Error("Software renderer required");
          this.renderer = new T.WebGLRenderer({
            canvas: this.canvas,
            alpha: true,
            antialias: true,
            powerPreference: "low-power",
            preserveDrawingBuffer: false,
          });
          this.renderer.setClearColor(0x000000, 0);
          this.renderer.outputColorSpace = T.SRGBColorSpace;
          this.renderer.toneMapping = T.ACESFilmicToneMapping;
          this.renderer.toneMappingExposure = 1.1;
          const pmrem = new T.PMREMGenerator(this.renderer),
            room = new RoomEnvironment();
          this.environment = pmrem.fromScene(room, 0.04);
          this.scene.environment = this.environment.texture;
          this.scene.environmentIntensity = 0.7;
          room.dispose();
          pmrem.dispose();
          this.scene.add(new T.HemisphereLight(0xeceeff, 0xb8a8aa, 1.35));
          for (const [color, power, x, y, z] of [
            [0xffffff, 2.15, -3.5, 6, 4],
            [0xc6ccff, 1.45, 3, 2, -2],
            [0xffe6cf, 0.5, -3, -2, 3],
          ]) {
            const l = new T.DirectionalLight(color, power);
            l.position.set(x, y, z);
            this.scene.add(l);
          }
        } catch {
          this.renderer?.dispose();
          this.renderer = null;
          const c = this.canvas.cloneNode();
          this.canvas.replaceWith(c);
          this.canvas = c;
          this.context2d = this.canvas.getContext("2d");
          if (!this.context2d) throw new Error("Graphics unavailable");
        }
        this.rig = new T.Group();
        this.scene.add(this.rig);
        this.reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
        this.bindGestures();
        this.ready = true;
        this.loading = false;
        this.build();
        this.resize();
        this.setAttribute("data-ready", "true");
        this.dispatchEvent(new CustomEvent("modelready", { bubbles: true }));
      } catch {
        this.loading = false;
        const msg = this.shadowRoot.querySelector(".note");
        msg.replaceChildren();
        const btn = document.createElement("button");
        btn.type = "button";
        btn.textContent = "Reload 3D model";
        btn.addEventListener("click", () => this.setup(), { once: true });
        msg.append(btn);
      }
    }
    attributeChangedCallback(name, oldValue, newValue) {
      if (oldValue === newValue || !this.ready) return;
      if (
        [
          "mode",
          "procedure",
          "section",
          "condition",
          "tooth",
          "family",
        ].includes(name)
      ) {
        if (name === "mode" && this.mode !== "hero" && !this.models.arch) {
          const token = ++this.version;
          Promise.all(fullAssets.map(fetchModel))
            .then((ms) => {
              if (this.dead || this.version !== token) return;
              fullAssets.forEach((k, i) => (this.models[k] = ms[i]));
              this.build();
            })
            .catch(() => {
              this.shadowRoot.querySelector(".note").textContent =
                "The model could not load. Reopen the viewer to try again.";
            });
        } else if (this.mode === "hero" || this.models.arch) this.build();
      } else this.request();
    }
    build() {
      if (!this.ready || (this.mode !== "hero" && !this.models.arch)) return;
      if (this.mount) {
        this.rig.remove(this.mount);
        release(this.mount);
      }
      this.mount = new T.Group();
      this.rig.add(this.mount);
      this.lower = null;
      this.upper = null;
      this.animateProcedure = null;
      this.trackSelected = null;
      const section = this.bool("section"),
        selected = this.num("tooth", 0);
      if (this.mode === "single") {
        const tooth = cloneTooth(
          this.models,
          atlasModel(selected || 16),
          section,
        );
        add(this.mount, tooth, 0, 0.26, 0);
        this.framing = 3.7;
      } else if (this.mode === "hero") {
        const body = add(
          this.mount,
          cloneTooth(this.models, "molar", section),
          0,
          0.33,
          0,
        );
        body.rotation.z = 0.2;
        this.framing = 3.18;
      } else if (this.mode === "procedure") {
        const raw = cleanID(this.getAttribute("procedure") || "root-canal");
        const proc = buildProcedure(this.models, procedureAliases[raw] || raw);
        this.mount.add(proc.group);
        this.animateProcedure = proc.update;
        this.framing = proc.framing;
        this.mount.position.y = this.framing > 6 ? -0.09 : 0.08;
      } else {
        const id = cleanID(this.getAttribute("condition")),
          current = selected || concerns[id]?.[0] || 0;
        for (const name of ["lower", "upper"]) {
          const arch = buildArch(this.models, name, {
            cut: section ? current || 46 : -1,
          });
          this[name] = arch;
          this.mount.add(arch);
          if (name === "lower") arch.scale.setScalar(0.944);
          const slot = arch.userData.teeth.get(current);
          if (slot) {
            this.trackSelected = slot.tooth;
            if (!concerns[id]?.includes(current))
              shade(slot.tooth, /Crown/, C(0x62c8bd), 0.58);
          }
          const family = this.getAttribute("family");
          if (family)
            for (const t of arch.userData.teeth.values())
              if (toothType(t.digit) === family)
                shade(t.tooth, /Crown/, C(0xab9edc), 0.75);
          showConcern(arch, id);
        }
        this.framing = 7.9;
      }
      this.resize();
      this.request();
    }
    resize() {
      if (!this.ready) return;
      const { width: w, height: h } = this.getBoundingClientRect();
      if (!w || !h) return;
      this.width = w;
      this.height = h;
      const dpr = Math.min(window.devicePixelRatio || 1, w < 640 ? 1.5 : 1.8);
      if (this.renderer) {
        this.renderer.setPixelRatio(dpr);
        this.renderer.setSize(w, h, false);
      } else {
        this.canvas.width = Math.round(w);
        this.canvas.height = Math.round(h);
      }
      this.request();
    }
    bindGestures() {
      const canvas = this.canvas,
        opt = { signal: this.aborts.signal };
      let down = null,
        last = null,
        pinch = 0;
      const spacing = () => {
        const [a, b] = [...this.points.values()];
        return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
      };
      canvas.addEventListener(
        "pointerdown",
        (e) => {
          this.points.set(e.pointerId, { x: e.clientX, y: e.clientY });
          if (this.points.size === 2) {
            pinch = spacing();
            down = null;
            return;
          }
          down = { x: e.clientX, y: e.clientY };
          last = down;
          try {
            canvas.setPointerCapture(e.pointerId);
          } catch {}
        },
        opt,
      );
      canvas.addEventListener(
        "pointermove",
        (e) => {
          if (!this.points.has(e.pointerId)) return;
          this.points.set(e.pointerId, { x: e.clientX, y: e.clientY });
          if (this.points.size === 2) {
            const d = spacing();
            if (pinch && d)
              this.pinchZoom = limit((this.pinchZoom * d) / pinch, 0.62, 3.6);
            pinch = d;
          } else if (last) {
            this.yaw += (e.clientX - last.x) * 0.009;
            this.tilt = limit(
              this.tilt + (e.clientY - last.y) * 0.008,
              -1.4,
              1.35,
            );
          }
          last = { x: e.clientX, y: e.clientY };
          this.request();
        },
        opt,
      );
      canvas.addEventListener(
        "pointerup",
        (e) => {
          if (
            this.points.size === 1 &&
            down &&
            Math.hypot(e.clientX - down.x, e.clientY - down.y) < 6
          )
            this.pick(e);
          this.points.delete(e.pointerId);
          last = null;
          down = null;
        },
        opt,
      );
      canvas.addEventListener(
        "pointercancel",
        (e) => {
          this.points.delete(e.pointerId);
          down = null;
          last = null;
        },
        opt,
      );
      canvas.addEventListener(
        "wheel",
        (e) => {
          if (this.mode === "hero" && !e.ctrlKey) return;
          e.preventDefault();
          this.pinchZoom = limit(
            this.pinchZoom * Math.exp(-e.deltaY * 0.0015),
            0.62,
            3.6,
          );
          this.request();
        },
        { ...opt, passive: false },
      );
      canvas.addEventListener(
        "keydown",
        (e) => {
          if (e.key === "ArrowLeft") this.yaw -= 0.17;
          else if (e.key === "ArrowRight") this.yaw += 0.17;
          else if (e.key === "ArrowUp")
            this.tilt = limit(this.tilt - 0.15, -1.4, 1.35);
          else if (e.key === "ArrowDown")
            this.tilt = limit(this.tilt + 0.15, -1.4, 1.35);
          else if (e.key === "=" || e.key === "+")
            this.pinchZoom = limit(this.pinchZoom * 1.15, 0.62, 3.6);
          else if (e.key === "-")
            this.pinchZoom = limit(this.pinchZoom / 1.15, 0.62, 3.6);
          else if (e.key === "Home") {
            this.yaw = 0;
            this.tilt = 0;
            this.pinchZoom = 1;
          } else return;
          e.preventDefault();
          this.request();
        },
        opt,
      );
    }
    pick(event) {
      if (this.mode !== "mouth") return;
      const box = this.canvas.getBoundingClientRect();
      const p = new T.Vector2(
        ((event.clientX - box.left) / box.width) * 2 - 1,
        1 - ((event.clientY - box.top) / box.height) * 2,
      );
      this.scene.updateMatrixWorld(true);
      this.ray.setFromCamera(p, this.camera);
      const candidates = [];
      this.rig.traverseVisible((o) => {
        if (o.isMesh) candidates.push(o);
      });
      const hit = this.ray.intersectObjects(candidates, false)[0];
      if (!hit?.object.userData.number) return;
      const number = hit.object.userData.number;
      this.setAttribute("tooth", String(number));
      this.dispatchEvent(
        new CustomEvent("toothselect", {
          detail: { number },
          bubbles: true,
          composed: true,
        }),
      );
    }
    request() {
      if (!this.raf && this.ready && this.visible && !this.dead)
        this.raf = requestAnimationFrame((t) => {
          this.raf = 0;
          this.draw(t);
        });
    }
    draw(time) {
      if (
        !this.ready ||
        !this.mount ||
        !this.width ||
        !this.height ||
        !this.visible
      )
        return;
      const hero = this.mode === "hero",
        mouth = this.mode === "mouth";
      const aspect = this.width / this.height;
      let dim = this.framing;
      // Keep the complete arch in frame on portrait screens.
      if (!hero) dim = Math.max(dim, (mouth || dim > 6 ? 7.9 : 3.93) / aspect);
      else dim = Math.max(dim, 2.15 / aspect);
      const zoom = limit(this.num("zoom", 1) * this.pinchZoom, 0.5, 4);
      this.camera.left = (-dim * aspect) / zoom / 2;
      this.camera.right = -this.camera.left;
      this.camera.top = dim / zoom / 2;
      this.camera.bottom = -this.camera.top;
      this.camera.updateProjectionMatrix();
      this.rig.rotation.set(
        (hero ? 0.29 : mouth ? 0.11 : 0.13) + this.tilt,
        (hero ? -0.21 : mouth ? -0.12 : -0.19) +
          this.yaw +
          this.num("rotation", 0),
        0,
        "YXZ",
      );
      this.rig.position.set(0, 0, 0);
      const motion = hero && !this.bool("paused") && !this.reduced.matches;
      if (motion) {
        this.rig.position.y = Math.sin(time * 0.00062) * 0.035;
        this.rig.rotation.y += Math.sin(time * 0.00028) * 0.105;
      }
      if (mouth && this.lower && this.upper) {
        const jaw = this.getAttribute("jaw") || "both",
          opening = limit(this.num("open", 0.65), 0, 1);
        this.lower.visible = jaw !== "upper";
        this.upper.visible = jaw !== "lower";
        this.upper.position.z = jaw === "upper" ? -0.63 : 0;
        this.upper.position.y = jaw === "upper" ? 0.1 : 0.72 + opening * 0.16;
        this.lower.rotation.x = jaw === "both" ? 0.027 + 0.3 * opening : -0.12;
        this.lower.position.set(
          0,
          jaw === "both" ? -0.65 - opening * 0.26 : -0.18,
          jaw === "lower" ? -0.6 : -0.015,
        );
        if (jaw === "upper") this.rig.rotation.x -= 1.3;
        if (jaw === "lower") this.rig.rotation.x += 1.25;
        if (
          (this.bool("focus") || this.num("zoom", 1) > 1.45) &&
          this.trackSelected
        ) {
          this.rig.updateMatrixWorld(true);
          const pos = this.trackSelected.getWorldPosition(new T.Vector3());
          this.rig.position.x = -pos.x * 0.76;
          this.rig.position.y = -pos.y * 0.76;
        }
      }
      this.animateProcedure?.(limit(this.num("progress", 0), 0, 1));
      if (this.renderer) this.renderer.render(this.scene, this.camera);
      else
        software(
          this.context2d,
          this.scene,
          this.camera,
          this.canvas.width,
          this.canvas.height,
        );
      const label = this.getAttribute("toothlabel");
      this.marker.hidden = true;
      if (mouth && label && this.trackSelected) {
        const upper = this.num("tooth", 0) < 30,
          singleJaw = !this.upper.visible || !this.lower.visible;
        const anchor = this.trackSelected
          .localToWorld(new T.Vector3(0, singleJaw ? 0.84 : 0.5, 0))
          .project(this.camera);
        if (
          (upper ? this.upper : this.lower).visible &&
          Math.abs(anchor.x) < 1 &&
          Math.abs(anchor.y) < 1
        ) {
          this.marker.hidden = false;
          this.marker.textContent = label;
          this.marker.style.left =
            limit(((anchor.x + 1) * this.width) / 2, 24, this.width - 24) +
            "px";
          this.marker.style.top =
            limit(
              ((1 - anchor.y) * this.height) / 2 +
                (singleJaw ? 0 : upper ? -22 : 22),
              16,
              this.height - 16,
            ) + "px";
        }
      }
      if (motion && this.renderer) this.request();
    }
  }
  customElements.define("dental-scene", DentalSceneElement);
}
