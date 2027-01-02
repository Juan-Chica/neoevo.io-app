import {useEffect,useMemo,useRef} from 'react';
import {useFrame,useThree} from '@react-three/fiber';
import {useGLTF,useAnimations} from '@react-three/drei';
import {MathUtils,Vector3} from 'three';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
import {EVO_OFFICE_START,OFFICE_EVO_SCALE,OFFICE_EVO_HEIGHT,OFFICE_GUIDE_SPEED,officeGuidePose,officeGuideDuration} from './officeEvoJourney';
const MODEL='/models/evo/evo-animated.glb';

// Re-create the same animated character in the second scene. No global scene
// mutation or shared skeleton bindings; the office remains demand-rendered.
export default function OfficeEvoGuide({destination,active,reduced,ready,onArrival,onOpen,conversationActive=false,pending=false,replyCount=0,topic=null}){
 const source=useGLTF(MODEL);
 const robot=useMemo(()=>{
  const copy=clone(source.scene);
  // Moving meshes must not leave a permanent shadow in the static shadow bake.
  // Own their geometry/material: OfficeResourceLifetime disposes its scene.
  copy.traverse(node=>{
   if(!node.isMesh)return;
   node.geometry=node.geometry.clone();
   node.material=Array.isArray(node.material)?node.material.map(m=>m.clone()):node.material.clone();
   node.castShadow=false;node.receiveShadow=false;
  });
  return copy;
 },[source.scene]);
 const body=useRef(null),started=useRef(null),current=useRef(null),reported=useRef(false);
 const {actions}=useAnimations(source.animations,robot);
 const {invalidate,camera,size}=useThree();
 const expression=useRef({key:"Idle",until:0,active:false,replyCount:0,topic:null});
 const look=useRef(new Vector3(-.48,OFFICE_EVO_HEIGHT*.5,2.2));
 useEffect(()=>{if(active&&ready)invalidate();},[active,ready,invalidate]);
 useEffect(()=>{
  const before=expression.current;
  const key=!conversationActive||reduced?'Idle':pending?'Think':replyCount>before.replyCount||topic!==before.topic?'Talk':!before.active?'Greeting':'Idle';
  expression.current={key,until:key==='Think'?Infinity:performance.now()+(key==='Greeting'?2900:3900),active:conversationActive,replyCount,topic};
  invalidate();
 },[conversationActive,pending,replyCount,topic,reduced,invalidate]);
 useFrame((_,delta)=>{
  if(!body.current||!ready)return;
  if(active&&started.current===null)started.current=performance.now();
  const duration=officeGuideDuration(destination);
  const elapsed=active&&!reduced?(performance.now()-(started.current??performance.now()))/1000:duration;
  const pose=officeGuidePose(destination,elapsed);
  body.current.position.set(...pose.position);
  if(reduced||!active)body.current.rotation.y=pose.yaw;
  else {
   const difference=pose.yaw-body.current.rotation.y;
   body.current.rotation.y+=Math.atan2(Math.sin(difference),Math.cos(difference))*Math.min(1,delta*9);
  }
  if(active&&!reduced){
   camera.position.set(0,4.05,5.65);
   look.current.lerp(new Vector3(pose.position[0],OFFICE_EVO_HEIGHT*.5,pose.position[2]-.65),1-Math.exp(-6*Math.min(delta,.25)));
   camera.lookAt(look.current);
   const fov=size.width/size.height<.9?75:65;
   camera.setFocalLength(.5*camera.getFilmHeight()/Math.tan(MathUtils.degToRad(fov)*.5));
   camera.updateMatrixWorld();
  }
  const speaking=conversationActive&&!reduced&&performance.now()<expression.current.until;
  const key=pose.walking?'Walk':speaking?expression.current.key:'Idle';
  const action=actions[key];
  if(action&&current.current!==action){
   current.current?.stop();
   action.reset().setEffectiveTimeScale(pose.walking?OFFICE_GUIDE_SPEED/(.569*OFFICE_EVO_SCALE):key==='Idle'?0:1).play();
   current.current=action;
  }
  if(active&&!pose.done||speaking&&key!=='Idle')invalidate();
  if(active&&pose.done&&!reported.current){reported.current=true;onArrival();}
 });
 return <group ref={body} name="EVO office guide" position={EVO_OFFICE_START} rotation={[0,Math.PI,0]} onClick={e=>{e.stopPropagation();if(!active)onOpen();}}>
  <primitive object={robot} scale={OFFICE_EVO_SCALE} dispose={null}/>
  <mesh position={[0,.014,0]} rotation={[-Math.PI/2,0,0]} renderOrder={1} raycast={()=>null}>
   <circleGeometry args={[.39*OFFICE_EVO_SCALE,28]}/><meshBasicMaterial color="#020509" transparent opacity={.16} depthWrite={false}/>
  </mesh>
 </group>;
}
