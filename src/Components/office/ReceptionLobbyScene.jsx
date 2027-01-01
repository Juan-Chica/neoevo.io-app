import {useEffect,useMemo,useRef} from 'react';
import {useFrame,useThree} from '@react-three/fiber';
import {useGLTF,useAnimations} from '@react-three/drei';
import {Vector3,MathUtils,LoopRepeat} from 'three';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
import {guidePose,WELCOME,WALK_SPEED} from './lobbyJourney';

const LOBBY='/models/evo/reception-lobby.glb';
const EVO='/models/evo/evo-animated.glb';

export default function ReceptionLobbyScene({chatOpen,expression,journey,reduced,onReady,onEnter,onMeet}){
 const roomSource=useGLTF(LOBBY),robotSource=useGLTF(EVO);
 const room=useMemo(()=>clone(roomSource.scene),[roomSource.scene]);
 const robot=useMemo(()=>clone(robotSource.scene),[robotSource.scene]);
 const body=useRef(),startedAt=useRef(null),finished=useRef(false),current=useRef(null);
 const {camera,size}=useThree();
 const {actions}=useAnimations(robotSource.animations,robot);
 const door=useMemo(()=>['Door_Left','Door_Right'].map(name=>{
  const object=room.getObjectByName(name);
  if(!object)throw new Error('Reception lobby door missing: '+name);
  return {object,x:object.position.x};
 }),[room]);
 const pose=useMemo(()=>({camera:new Vector3(),target:new Vector3(),look:new Vector3(0,1.5,-1.1)}),[]);
 const [left,right]=door;
 useEffect(()=>{onReady();},[onReady]);
 useEffect(()=>{
  const action=actions[reduced?'Idle':expression]||actions.Idle;
  if(!action||current.current===action)return;
  current.current?.fadeOut(.2);
  action.reset().setLoop(LoopRepeat,Infinity).setEffectiveTimeScale(reduced?0:1).fadeIn(.2).play();
  if(reduced)action.setEffectiveWeight(1);
  current.current=action;
 },[actions,expression,reduced]);
 useEffect(()=>{if(!journey){startedAt.current=null;finished.current=false;}},[journey]);
 useFrame((_,delta)=>{
  const dt=Math.min(.25,delta);
  const smoothing=reduced?1:1-Math.exp(-4*dt);
  if(journey){
   if(startedAt.current===null)startedAt.current=performance.now();
   const p=guidePose(reduced?100:(performance.now()-startedAt.current)/1000);
   body.current.position.set(...p.position);
   body.current.rotation.y=MathUtils.lerp(body.current.rotation.y,p.yaw,Math.min(1,dt*9));
   left.object.position.setX(left.x-.84*p.door);right.object.position.setX(right.x+.84*p.door);
   const action=actions[p.walking?'Walk':'Guide'];
   if(action&&current.current!==action){
    current.current?.fadeOut(.15);
    action.reset().setEffectiveTimeScale(p.walking?WALK_SPEED/.569:1).fadeIn(.15).play();
    current.current=action;
   }
   pose.camera.set(p.position[0]-.4,2.25,p.position[2]+3.4);
   pose.target.set(p.position[0],1.35,p.position[2]-.7);
   if(p.done&&!finished.current){finished.current=true;onEnter();}
  }else{
   const narrow=size.width<760;
   // Keep EVO visible beside the conversation panel.
   pose.camera.set(chatOpen&&!narrow?-.8:0,narrow?2.75:2.65,narrow?8.5:6.8);
   pose.target.set(chatOpen&&!narrow?-1.65:0,1.35,-1.25);
  }
  camera.position.lerp(pose.camera,smoothing);
  pose.look.lerp(pose.target,smoothing);
  camera.lookAt(pose.look);
 });
 return <>
  <color attach="background" args={['#080e16']}/>
  <hemisphereLight args={['#dae9ff','#5c4636',2]}/>
  <directionalLight position={[1,6,5]} intensity={2.5} color="#e7f1ff"/>
  <pointLight position={[-2.8,2.7,1]} intensity={22} distance={8} color="#dae7ff"/>
  <pointLight position={[2.9,2.6,-2.4]} intensity={8} color="#65baff" distance={5}/>
  <primitive object={room} dispose={null}/>
  <group ref={body} position={WELCOME} onClick={e=>{e.stopPropagation();if(!journey)onMeet();}}>
   <primitive object={robot} dispose={null}/>
  </group>
 </>;
}
