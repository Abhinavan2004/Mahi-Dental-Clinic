"use client";
import { Suspense, useMemo, useEffect, useState } from "react";
import { Canvas } from "@react-three/fiber";
import {
  Bounds,
  Center,
  Clone,
  OrbitControls,
  useGLTF,
} from "@react-three/drei";
import { atlasModel } from "@/lib/teeth";
import Scene from "./DentalScene";
function Specimen({ type }: { type: string }) {
  const { scene } = useGLTF("/models/" + type + ".glb");
  const solid = useMemo(() => {
    const root = scene.clone(true);
    root.traverse((n) => {
      if (n.name.startsWith("Section_")) n.visible = false;
    });
    return root;
  }, [scene]);
  return <Clone object={solid} />;
}
export default function FocusTooth({ n }: { n: number }) {
  const [hardware, setHardware] = useState<boolean | null>(null);
  useEffect(() => {
    const probe = document.createElement("canvas");
    const gl = probe.getContext("webgl2");
    setHardware(!!gl);
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
  }, []);
  if (hardware === null) return null;
  if (!hardware) return <Scene key={n} mode="single" tooth={n} />;
  const type = atlasModel(n);
  return (
    <Canvas
      dpr={[1, 1.5]}
      camera={{ position: [2, 1.4, 4], fov: 38 }}
      aria-label="Individual tooth model"
    >
      <ambientLight intensity={1.6} />
      <directionalLight position={[-3, 5, 4]} intensity={3} />
      <directionalLight position={[4, -2, -3]} color="#abaaf9" intensity={2} />
      <Suspense fallback={null}>
        <Bounds key={type} fit clip observe margin={1.3}>
          <Center>
            <Specimen type={type} />
          </Center>
        </Bounds>
      </Suspense>
      <OrbitControls enablePan={false} makeDefault />
    </Canvas>
  );
}
