import { lazy, Suspense } from "react";
import { officeModel, DRACO_PATH } from "./officeAssets";
import { useGLTF } from "@react-three/drei";

const ShelfProps = lazy(() => import("./ShelfProps"));

export default function NeoEvoShelf({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  scale = 1,
  onClick,
  objects,
}) {
  const { scene } = useGLTF(officeModel("neoevo-shelf.glb"), DRACO_PATH);

  return (
    <group
      position={position}
      rotation={rotation}
      scale={scale}
      onClick={(e) => {
        e.stopPropagation();
        onClick?.();
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        document.body.style.cursor = "pointer";
      }}
      onPointerOut={() => {
        document.body.style.cursor = "default";
      }}
    >
      <primitive object={scene} />
      {/* Cabinet-wide interaction surface: spans the measured desktop/mobile GLB.
          Keep behind the individual shelf targets at z=.15. */}
      <mesh name="Shelf cabinet hit area" position={[0, -.015, .143]}>
        <planeGeometry args={[.866, 1.836]} />
        <meshBasicMaterial transparent opacity={0} colorWrite={false} depthWrite={false} />
      </mesh>
      {objects && <Suspense fallback={null}><ShelfProps {...objects} /></Suspense>}
    </group>
  );
}
