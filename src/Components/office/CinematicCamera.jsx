import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Vector3, MathUtils } from 'three';
import { VIEWS, resolveView, cameraPath, smootherStep } from './officeNavigation';
import { cameraProgress } from './renderQuality';

export default function CinematicCamera({view,reducedMotion,onRest,onStart,paused=false,evoPosition,receptionCompact}) {
 const {camera,invalidate}=useThree();
 const {width,height,top}=useThree(state=>state.size);
 const canvasTop=['center','showroom','reception'].includes(view)?top:0;
 const look=useRef(new Vector3(...VIEWS.overview.target));
 const motion=useRef(null);
 const wasPaused=useRef(false);
 useEffect(()=>{
  if(paused){motion.current=null;wasPaused.current=true;return;}
  const destination=resolveView(view,width/height,{height,width,top:canvasTop,evoPosition,compact:receptionCompact});
  if(wasPaused.current){
   const distance=camera.position.distanceTo(new Vector3(...destination.target));
   look.current.copy(camera.getWorldDirection(new Vector3()).multiplyScalar(Math.max(1,distance)).add(camera.position));
   wasPaused.current=false;
  }
  const path=cameraPath(camera.position,destination.position);
  motion.current={path,startedAt:null,duration:(reducedMotion||camera.position.distanceTo(new Vector3(...destination.position))<1e-5)?0:MathUtils.clamp(path.getLength()/5,1.25,2.8),from:look.current.clone(),to:new Vector3(...destination.target),fov:camera.fov,destination};
  if(motion.current.duration>0)onStart?.();
  invalidate();
 },[camera,view,reducedMotion,width,height,canvasTop,onStart,invalidate,paused,evoPosition,receptionCompact]);
 useFrame(()=>{
  const m=motion.current;if(!m)return;
  // Clock time rather than capped frame deltas keeps slower devices from
  // stretching a 2-second camera move into tens of seconds.
  const now=performance.now();if(m.startedAt===null)m.startedAt=now;
  const t=cameraProgress(m.startedAt,now,m.duration),ease=smootherStep(t);
  camera.position.copy(t===1?new Vector3(...m.destination.position):m.path.getPointAt(ease));
  look.current.lerpVectors(m.from,m.to,ease);camera.lookAt(look.current);
  const fov=MathUtils.lerp(m.fov,m.destination.fov,ease);
  camera.setFocalLength(.5*camera.getFilmHeight()/Math.tan(MathUtils.degToRad(fov)*.5));
  camera.updateMatrixWorld();
  if(t===1){motion.current=null;onRest();}else invalidate();
 });
 return null;
}
