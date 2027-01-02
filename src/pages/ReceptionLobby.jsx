import {useCallback,useEffect,useRef,useState,Suspense} from 'react';
import {Canvas} from '@react-three/fiber';
import ReceptionLobbyScene from '../Components/office/ReceptionLobbyScene';
import OfficeBoundary from '../Components/office/OfficeBoundary';
import OfficeContextLifetime from '../Components/office/OfficeContextLifetime';
import EvoReceptionist from '../Components/office/EvoReceptionist';
import {receptionDestination} from '../Components/office/receptionist';
import './ReceptionLobby.css';

export default function ReceptionLobby({chat,onEnter,onAccessible}){
 const [ready,setReady]=useState(false),[chatOpen,setChatOpen]=useState(false);
 const [topic,setTopic]=useState(null),[journey,setJourney]=useState(null);
 const [expression,setExpression]=useState('Idle');
 const [reduced,setReduced]=useState(()=>matchMedia('(prefers-reduced-motion: reduce)').matches);
 const [compact,setCompact]=useState(()=>innerWidth<780||innerHeight<520);
 const meet=useRef(null),entered=useRef(false),lastReply=useRef(chat.messages.length);
 const finish=useCallback((destination,skip=false)=>{
  if(entered.current)return;
  entered.current=true;onEnter(destination,skip);
 },[onEnter]);
 const readyNow=useCallback(()=>setReady(true),[]);
 const enterNow=useCallback(()=>finish(journey?.destination??null),[finish,journey]);
 const skipWalk=()=>finish(journey?.destination??null,true);
 const fallback=useCallback(()=>finish(null,true),[finish]);
 useEffect(()=>{
  const m=matchMedia('(prefers-reduced-motion: reduce)');
  const sync=()=>setReduced(m.matches),resize=()=>setCompact(innerWidth<780||innerHeight<520);
  m.addEventListener('change',sync);window.addEventListener('resize',resize);
  return()=>{m.removeEventListener('change',sync);window.removeEventListener('resize',resize);};
 },[]);
 const open=useCallback(()=>{
  if(entered.current)return;
  setChatOpen(true);setExpression('Greeting');
 },[]);
 const close=()=>{setChatOpen(false);setExpression('Idle');requestAnimationFrame(()=>meet.current?.focus());};
 useEffect(()=>{
  if(!chatOpen||journey)return;
  const next=chat.pending?'Think':chat.messages.length>lastReply.current?'Talk':null;
  const timer=setTimeout(()=>{lastReply.current=chat.messages.length;if(next)setExpression(next);},0);
  return()=>clearTimeout(timer);
 },[chat.pending,chat.messages.length,chatOpen,journey]);
 useEffect(()=>{
  if(!['Greeting','Talk','Listen'].includes(expression))return;
  const timer=setTimeout(()=>setExpression('Idle'),expression==='Greeting'?2800:3900);
  return()=>clearTimeout(timer);
 },[expression]);
 const guide=destination=>{
  if(entered.current||journey)return;
  setChatOpen(false);setExpression('Guide');
  if(reduced||!ready){finish(destination,true);return;}
  setJourney({destination});
 };
 const navigate=(id,action)=>{
  const destination=receptionDestination(id,action);
  if(destination)guide(destination);
 };
 return <main className="reception-lobby" data-lobby-ready={ready} data-lobby-state={journey?'guiding':chatOpen?'conversation':'arrival'}>
  <div className="reception-lobby-scene">
   <OfficeBoundary onUnavailable={fallback}>
    <Canvas dpr={[1,1.5]} camera={{position:[0,2.65,6.8],fov:47,near:.05,far:40}} gl={{antialias:true,toneMappingExposure:1.13}}>
     <OfficeContextLifetime onUnavailable={fallback}/>
     <Suspense fallback={null}><ReceptionLobbyScene chatOpen={chatOpen} expression={expression} journey={journey} reduced={reduced} onReady={readyNow} onEnter={enterNow} onMeet={open}/></Suspense>
    </Canvas>
   </OfficeBoundary>
  </div>
  <header className="reception-lobby-header">
   <div><span className="reception-brand">NEOEVO</span><p>Virtual headquarters · Reception</p></div>
   <button type="button" onClick={onAccessible}>Use accessible view</button>
  </header>
  {!ready&&!journey&&<div className="reception-loading" role="status">Preparing your reception… <span/></div>}
  {chatOpen&&!journey&&<div className="reception-chat">
   <EvoReceptionist chat={chat} topicId={topic} onTopic={id=>{setTopic(id);setExpression('Talk');}} onNavigate={navigate} onExit={close} compact={compact} width="100%" height="100%"/>
  </div>}
  {!chatOpen&&<section className="reception-arrival">
   {journey?<><div><p className="reception-overline">YOUR VISIT</p><h1>Follow EVO</h1><p>Your receptionist is guiding you into the office.</p></div><button type="button" onClick={skipWalk}>Skip walk →</button></>:<>
    <div><p className="reception-overline">WELCOME TO NEOEVO</p><h1>Meet your digital receptionist.</h1><p>Talk to EVO, discover our services, or explore the office at your own pace.</p></div>
    <div className="reception-actions"><button ref={meet} type="button" className="reception-primary" disabled={!ready} onClick={open}>Meet EVO <span>→</span></button><button type="button" onClick={()=>guide(null)}>Explore the office</button></div>
   </>}
  </section>}
 </main>;
}
