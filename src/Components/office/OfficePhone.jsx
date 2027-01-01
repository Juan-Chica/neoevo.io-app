import { useEffect, useMemo, useState } from 'react';
import { RoundedBox, useCursor } from '@react-three/drei';
import { CanvasTexture, SRGBColorSpace } from 'three';

// Phone stands on the measured right-hand edge of the existing desktop.
const PHONE_LOCAL_POSITION = [1.93, 1.67, .15];

function screenTexture(mode) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 448;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createLinearGradient(0, 0, 256, 448);
  gradient.addColorStop(0, mode === 'idle' ? '#101c27' : '#123951');
  gradient.addColorStop(1, '#06111a');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 256, 448);

  ctx.textAlign = 'center';
  ctx.fillStyle = mode === 'idle' ? '#96b5c4' : '#b1eff9';
  ctx.font = 'bold 24px Arial';
  ctx.fillText('NEOEVO', 128, 74);

  ctx.beginPath();
  ctx.arc(128, 211, 64, 0, Math.PI * 2);
  ctx.fillStyle = mode === 'idle' ? '#203d50' : '#0c84c1';
  ctx.fill();
  // Handset silhouette, drawn directly into the display texture.
  ctx.save();
  ctx.translate(128, 211);
  ctx.rotate(-Math.PI / 4);
  ctx.strokeStyle = '#e7f6ff';
  ctx.lineWidth = 15;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(0, 0, 29, .13 * Math.PI, .87 * Math.PI);
  ctx.stroke();
  ctx.fillStyle = '#e7f6ff';
  ctx.fillRect(-36, 5, 19, 27);
  ctx.fillRect(17, 5, 19, 27);
  ctx.restore();

  ctx.fillStyle = '#edf6fa';
  ctx.font = 'bold 26px Arial';
  ctx.fillText(mode === 'active' ? 'Tap to call' : 'Call NeoEvo', 128, 337);
  ctx.font = '17px Arial';
  ctx.fillStyle = '#9ec7da';
  ctx.fillText(mode === 'active' ? 'Open phone app' : 'Contact', 128, 370);

  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

export default function OfficePhone({ active, highlighted, preview, ready, onSelect, onCall }) {
  const [hovered, setHovered] = useState(false);
  useCursor(hovered);
  const textures = useMemo(() => ({
    idle: screenTexture('idle'),
    hover: screenTexture('hover'),
    active: screenTexture('active'),
    preview: screenTexture('preview'),
  }), []);
  useEffect(() => () => Object.values(textures).forEach(texture => texture.dispose()), [textures]);
  const mode = preview ? 'preview' : active ? 'active' : (hovered||highlighted) ? 'hover' : 'idle';

  return (
    <group name="NeoEvo contact phone" position={PHONE_LOCAL_POSITION}
      onPointerOver={event => { event.stopPropagation(); setHovered(true); }}
      onPointerOut={() => setHovered(false)}
      onClick={event => {
        event.stopPropagation();
        if (preview) return;
        if (active && ready) onCall();
        else if (!active) onSelect();
      }}>
      <RoundedBox args={[.34, .035, .3]} radius={.012} smoothness={2} position={[0, .018, -.035]}>
        <meshStandardMaterial color="#101b24" roughness={.42} metalness={.35} />
      </RoundedBox>
      <mesh position={[0, .11, -.10]}>
        <boxGeometry args={[.12, .2, .12]} />
        <meshStandardMaterial color="#192a37" metalness={.2} roughness={.55} />
      </mesh>
      <group position={[0, .275, -.02]} rotation={[-.17, 0, 0]}>
        <RoundedBox args={[.28, .49, .062]} radius={.025} smoothness={3}>
          <meshStandardMaterial color="#25333e" roughness={.32} metalness={.6} />
        </RoundedBox>
        <RoundedBox args={[.26, .465, .016]} radius={.019} smoothness={3} position={[0, 0, .035]}>
          <meshStandardMaterial color="#081119" roughness={.2} metalness={.12} />
        </RoundedBox>
        <mesh position={[0, 0, .045]}>
          <planeGeometry args={[.237, .415]} />
          <meshBasicMaterial map={textures[mode]} toneMapped={false} />
        </mesh>
        <mesh position={[0, .22, .045]}>
          <boxGeometry args={[.043, .005, .004]} />
          <meshBasicMaterial color="#748b9b" />
        </mesh>
        <mesh position={[.143, .068, 0]}>
          <boxGeometry args={[.007, .068, .019]} />
          <meshStandardMaterial color="#6b7e8b" metalness={.65} roughness={.3} />
        </mesh>
      </group>
    </group>
  );
}
