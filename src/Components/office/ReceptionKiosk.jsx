import { useEffect, useMemo, useState } from 'react';
import { CanvasTexture, SRGBColorSpace } from 'three';
import { useThree } from '@react-three/fiber';
import { Html, RoundedBox, useCursor } from '@react-three/drei';
import { RECEPTION, receptionDisplay } from './receptionGeometry';
import useEvoConversation from './useEvoConversation';
import EvoReceptionist from './EvoReceptionist';

function idleTexture() {
  const canvas=document.createElement('canvas');
  canvas.width=768;canvas.height=604;
  const ctx=canvas.getContext('2d');
  const gradient=ctx.createLinearGradient(0,0,768,604);
  gradient.addColorStop(0,'#142e40');gradient.addColorStop(1,'#07131d');
  ctx.fillStyle=gradient;ctx.fillRect(0,0,768,604);
  ctx.strokeStyle='#224657';ctx.lineWidth=2;ctx.strokeRect(24,24,720,556);
  ctx.textAlign='center';ctx.fillStyle='#a4e5f2';ctx.font='500 25px Arial';ctx.fillText('N E O E V O',384,76);
  ctx.strokeStyle='#72d9ed';ctx.lineWidth=4;ctx.beginPath();ctx.arc(384,214,91,0,Math.PI*2);ctx.stroke();
  [38,75,48].forEach((h,i)=>{ctx.fillStyle='#a5f0ff';ctx.fillRect(350+i*26,214-h/2,13,h);});
  ctx.fillStyle='#effaff';ctx.font='bold 80px Arial';ctx.fillText('EVO',384,400);
  ctx.fillStyle='#b4d4e0';ctx.font='29px Arial';ctx.fillText('Virtual receptionist',384,451);
  ctx.fillStyle='#17475c';ctx.fillRect(160,490,448,73);
  ctx.fillStyle='#dcfaff';ctx.font='600 28px Arial';ctx.fillText('Tap to start',384,536);
  const texture=new CanvasTexture(canvas);texture.colorSpace=SRGBColorSpace;return texture;
}

export default function ReceptionKiosk({active,ready,highlighted,portal,onOpen,topicId,onTopic,onNavigate,onExit,sharedChat}) {
  const {size}=useThree();
  const localChat=useEvoConversation(!sharedChat&&active&&ready);
  const chat=sharedChat||localChat;
  const [hovered,setHovered]=useState(false);
  useCursor(hovered&&!active);
  const texture=useMemo(()=>idleTexture(),[]);
  useEffect(()=>()=>texture.dispose(),[texture]);
  const display=receptionDisplay(size.width,size.height,size.top);
  const accent=active||hovered||highlighted?'#b7f3ff':'#519bb4';
  return <group position={RECEPTION.position} name="EVO reception kiosk"
    onPointerOver={e=>{e.stopPropagation();if(!active)setHovered(true);}}
    onPointerOut={()=>setHovered(false)}
    onClick={e=>{e.stopPropagation();if(!active)onOpen();}}>
    <RoundedBox args={[1.04,.12,.80]} radius={.045} smoothness={2} position={[0,-2.09,-.045]}>
      <meshStandardMaterial color="#182833" metalness={.68} roughness={.36}/>
    </RoundedBox>
    <RoundedBox args={[.42,1.49,.36]} radius={.04} smoothness={2} position={[0,-1.345,-.065]}>
      <meshStandardMaterial color="#17242d" metalness={.66} roughness={.34}/>
    </RoundedBox>
    <mesh position={[0,-1.36,.12]}><boxGeometry args={[.046,1.18,.013]}/><meshBasicMaterial color={accent} toneMapped={false}/></mesh>
    <RoundedBox args={[RECEPTION.frameWidth,RECEPTION.frameHeight,.14]} radius={.035} smoothness={2}>
      <meshStandardMaterial color="#17242f" roughness={.32} metalness={.67}/>
    </RoundedBox>
    <mesh position={[0,0,.0705]}><planeGeometry args={[RECEPTION.width+.032,RECEPTION.height+.032]}/><meshBasicMaterial color={accent} toneMapped={false}/></mesh>
    <mesh name="ReceptionKioskTarget" position={[0,0,RECEPTION.surface]}>
      <planeGeometry args={[RECEPTION.width,RECEPTION.height]}/><meshBasicMaterial map={texture} toneMapped={false}/>
    </mesh>
    {active&&ready&&<Html portal={portal} transform={!display.compact} wrapperClass="neoevo-evo-portal"
      distanceFactor={display.compact?undefined:RECEPTION.width*400/display.width}
      position={[0,0,RECEPTION.htmlSurface]} style={{pointerEvents:'auto',...(display.compact?{}:{width:display.width,height:display.height})}}>
      <EvoReceptionist chat={chat} topicId={topicId} onTopic={onTopic} onNavigate={onNavigate} onExit={onExit} compact={display.compact} width={display.width} height={display.height}/>
    </Html>}
  </group>;
}
