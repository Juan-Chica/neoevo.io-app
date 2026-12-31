import { lazy, Suspense, useMemo, useState } from "react";
import { officeModel, DRACO_PATH } from "./officeAssets";
import { useGLTF, useCursor } from "@react-three/drei";

const ShelfProps = lazy(() => import("./ShelfProps"));
const ignoreRay = () => null;
const outline = [[0,.89,.86,.006],[0,-.92,.86,.006],[-.43,-.015,.006,1.81],[.43,-.015,.006,1.81]];

export default function NeoEvoShelf({
  position = [0, 0, 0], rotation = [0, 0, 0], scale = 1, onClick, objects, highlighted,
}) {
  const { scene } = useGLTF(officeModel("neoevo-shelf.glb"), DRACO_PATH);
  // Ray-test the measured cabinet plane, not the imported display mesh.
  const cabinet=useMemo(()=>{const copy=scene.clone(true);copy.traverse(node=>{if(node.isMesh)node.raycast=ignoreRay;});return copy;},[scene]);
  const [hovered,setHovered]=useState(false);
  useCursor(hovered);
  const emphasize=hovered||highlighted||objects?.active;

  return <group position={position} rotation={rotation} scale={scale}
    onClick={e=>{e.stopPropagation();onClick?.();}}
    onPointerOver={e=>{e.stopPropagation();setHovered(true);}}
    onPointerOut={()=>setHovered(false)}>
    <primitive object={cabinet}/>
    <mesh name="Shelf cabinet hit area" position={[0, -.015, .143]}>
      <planeGeometry args={[.866, 1.836]} />
      <meshBasicMaterial transparent opacity={0} colorWrite={false} depthWrite={false} />
    </mesh>
    {/* Thin cabinet-edge accents mark the interactive display without covering its contents. */}
    {outline.map(([x,y,w,h],i)=><mesh key={i} position={[x,y,.147]} raycast={ignoreRay}>
      <planeGeometry args={[w,h]}/><meshBasicMaterial color={emphasize?'#9de8f7':'#285063'} toneMapped={false}/>
    </mesh>)}
    {objects&&<Suspense fallback={null}><ShelfProps {...objects}/></Suspense>}
  </group>;
}
