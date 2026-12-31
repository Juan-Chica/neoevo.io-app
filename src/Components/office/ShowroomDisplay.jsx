import { useCallback, useEffect, useMemo, useState } from 'react';
import { Html, RoundedBox, useCursor } from '@react-three/drei';
import { useThree } from '@react-three/fiber';
import { CanvasTexture, SRGBColorSpace } from 'three';
import { portfolioProjects } from './portfolioProjects';
import { SHOWROOM, showroomLogicalWidth, showroomView } from './showroomGeometry';
import ShowroomGallery from './ShowroomGallery';

function createDisplayTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 1280;
  canvas.height = 720;
  const context = canvas.getContext('2d');
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  function draw(images = []) {
    const gradient = context.createLinearGradient(0, 0, 1280, 720);
    gradient.addColorStop(0, '#122c3e');
    gradient.addColorStop(1, '#07121c');
    context.fillStyle = gradient;
    context.fillRect(0, 0, 1280, 720);
    context.fillStyle = '#a5e7f3';
    context.font = '600 28px Arial';
    context.fillText('NEOEVO', 58, 62);
    context.fillStyle = '#edf6fa';
    context.font = '600 64px Arial';
    context.fillText('Portfolio', 58, 145);
    context.fillStyle = '#aac6d4';
    context.font = '27px Arial';
    context.fillText('Select to explore our work', 58, 186);
    for (let i = 0; i < Math.min(2, portfolioProjects.length); i++) {
      const project = portfolioProjects[i];
      const x = 58 + i * 596;
      const y = 228;
      const width = 568;
      const imageHeight = 320;
      context.fillStyle = '#0a1a27';
      context.fillRect(x, y, width, 426);
      const img = images[i];
      if (img?.complete && img.naturalWidth) {
        // The source screenshots already have the same 16:9 ratio.
        context.drawImage(img, x, y, width, imageHeight);
      } else {
        context.fillStyle = '#173a50';
        context.fillRect(x, y, width, imageHeight);
        context.fillStyle = '#94cfdf';
        context.font = '24px Arial';
        context.fillText('Project preview', x + 25, y + 54);
      }
      context.strokeStyle = '#436d83';
      context.lineWidth = 2;
      context.strokeRect(x, y, width, 426);
      context.fillStyle = '#edf6fa';
      context.font = '600 32px Arial';
      context.fillText(project.title, x + 20, y + 365, width - 40);
      context.fillStyle = '#9ed4e5';
      context.font = '24px Arial';
      context.fillText(project.type, x + 20, y + 403, width - 40);
    }
    texture.needsUpdate = true;
  }
  draw();
  return { texture, draw };
}

export default function ShowroomDisplay({ active, highlighted, ready, project, preview, onOpen, onSelect, onBooking, onExit, portal }) {
  const [hovered, setHovered] = useState(false);
  const { size, invalidate } = useThree();
  useCursor(hovered && !active);
  const { texture, draw } = useMemo(() => createDisplayTexture(), []);
  useEffect(() => {
    let live = true;
    const images = portfolioProjects.slice(0, 2).map(item => {
      const img = new window.Image();
      img.src = item.small;
      return img;
    });
    function refresh() {
      if (!live) return;
      draw(images);
      invalidate();
    }
    for (const img of images) { img.onload = refresh; img.onerror = refresh; }
    refresh();
    return () => {
      live = false;
      for (const img of images) { img.onload = null; img.onerror = null; }
      texture.dispose();
    };
  }, [draw, invalidate, texture]);

  // Coordinate with the same camera fit as resolveView, rather than estimating
  // a new camera distance from the size of the DOM screen.
  const target = showroomView(size.width / size.height, {height:size.height,top:size.top});
  const logicalWidth = showroomLogicalWidth(size.width, size.height, target.fov);
  const logicalHeight = logicalWidth * SHOWROOM.height / SHOWROOM.width;
  const open = useCallback(event => {
    event.stopPropagation();
    if (!active) onOpen();
  }, [active, onOpen]);
  const accent = active ? '#b8effa' : (hovered||highlighted) ? '#7de0f3' : '#396f84';

  return <group position={SHOWROOM.position} rotation={[0, SHOWROOM.angle, 0]} name="Lounge portfolio display"
      onClick={open} onPointerOver={event => {event.stopPropagation();setHovered(true);}} onPointerOut={()=>setHovered(false)}>
    {/* Two slim brackets bridge the existing decorative wall and frame. */}
    {[-1.1, 1.1].map(x=><mesh key={x} position={[x,0,-.12]} raycast={()=>null}>
      <boxGeometry args={[.15,1.15,.21]}/><meshStandardMaterial color="#101820" metalness={.5} roughness={.45}/>
    </mesh>)}
    <RoundedBox args={[SHOWROOM.frameWidth, SHOWROOM.frameHeight, .11]} radius={.035} smoothness={3}>
      <meshStandardMaterial color="#101b25" metalness={.68} roughness={.32}/>
    </RoundedBox>
    <mesh position={[0,0,.057]}>
      <planeGeometry args={[SHOWROOM.width+.045, SHOWROOM.height+.045]}/>
      <meshBasicMaterial color={accent} toneMapped={false}/>
    </mesh>
    <mesh name="ShowroomTarget" position={[0,0,SHOWROOM.surface]}>
      <planeGeometry args={[SHOWROOM.width,SHOWROOM.height]}/>
      <meshBasicMaterial map={texture} toneMapped={false}/>
    </mesh>
    {/* Indicator integrated in the bezel; no new point lights. */}
    <mesh position={[0,-SHOWROOM.frameHeight/2+.022,.058]} raycast={()=>null}>
      <planeGeometry args={[.16,.014]}/><meshBasicMaterial color={accent} toneMapped={false}/>
    </mesh>
    {active&&ready&&<Html portal={portal} transform wrapperClass="neoevo-showroom-portal"
      distanceFactor={SHOWROOM.width * 400 / logicalWidth}
      position={[0,0,SHOWROOM.htmlSurface]}
      style={{width:logicalWidth,height:logicalHeight,pointerEvents:'auto'}}>
      <ShowroomGallery key={preview?'tour':'interactive'} preview={preview} width={logicalWidth} height={logicalHeight} project={project} onSelect={onSelect} onBooking={onBooking} onExit={onExit}/>
    </Html>}
  </group>;
}
