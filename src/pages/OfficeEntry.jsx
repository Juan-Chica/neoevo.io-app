import {lazy,Suspense,useEffect,useState} from 'react';
import {officeModel,clearOfficeProfile} from '../Components/office/officeAssets';
import {supportsWebGL} from '../Components/office/webglSupport';
import {savedAccessibleView,rememberOfficeMode,officeDestination} from '../Components/office/officeHomeRoute';
import useEvoConversation from '../Components/office/useEvoConversation';
import OfficeLoading from '../Components/office/OfficeLoading';

const Office=lazy(()=>import('./Office'));
const Lobby=lazy(()=>import('./ReceptionLobby'));
const AccessibleHome=lazy(()=>import('./Home'));

export default function OfficeEntry(props){
 const [flat,setFlat]=useState(savedAccessibleView);
 // Do not create even a probe WebGL context for an explicitly accessible visit.
 const [available,setAvailable]=useState(()=>flat?null:supportsWebGL());
 const [arrival,setArrival]=useState(()=>({entered:Boolean(props.diagnostics||props.benchmark||officeDestination(window.location.hash)||new URLSearchParams(location.search).get('entry')==='office'),destination:null}));
 const chat=useEvoConversation(!flat&&Boolean(available));
 useEffect(()=>{
  if(flat||!available||!arrival.entered)return;
  const links=['office-chair.glb','neoevo-large-plant.glb'].map(name=>{const link=document.createElement('link');link.rel='preload';link.as='fetch';link.crossOrigin='anonymous';link.href=officeModel(name);document.head.appendChild(link);return link;});
  return()=>links.forEach(link=>link.remove());
 },[flat,available,arrival.entered]);
 useEffect(()=>{
  const mode=new URLSearchParams(window.location.search).get('mode');
  if(mode==='2d'||mode==='3d'){
   try{sessionStorage.setItem('neoevo-office-view',mode);}catch{/* Optional storage. */}
  }
 },[]);
 useEffect(()=>()=>clearOfficeProfile(),[]);
 const enter=()=>{
  rememberOfficeMode('3d');
  setAvailable(supportsWebGL());
  setFlat(false);
 };
 const accessible=()=>{rememberOfficeMode('2d');setFlat(true);};
 if(flat||available===false)return <div data-render-mode="2d"><Suspense fallback={<main className="min-h-screen grid place-items-center text-white" role="status">Loading accessible NeoEvo website…</main>}><AccessibleHome onEnterOffice={enter} unavailable={available===false}/></Suspense></div>;
 return <Suspense fallback={<OfficeLoading onAccessible={accessible}/>}>{arrival.entered?<Office {...props} initialFlat={false} initialAvailable={available} initialDestination={arrival.destination} enteredFromLobby={arrival.fromLobby} skipArrivalWalk={arrival.skip} sharedChat={chat}/>:<Lobby chat={chat} onEnter={(destination,skip)=>setArrival({entered:true,destination,fromLobby:true,skip})} onAccessible={accessible}/>}</Suspense>;
}
