import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import EvoReceptionist from "../Components/office/EvoReceptionist";
import useEvoConversation from "../Components/office/useEvoConversation";
import {officeGuideRoute} from "../Components/office/officeEvoJourney";
import {receptionDisplay} from "../Components/office/receptionGeometry";
import { receptionDestination } from '../Components/office/receptionist';
import ShelfExplorer from '../Components/office/ShelfExplorer';
import MonitorIcon from '../Components/office/MonitorIcon';
import {officeDestination, savedAccessibleView, rememberOfficeMode, clearOfficeEntryHash} from '../Components/office/officeHomeRoute';
import {analytics,usePublicAnalytics,useAnalyticsSignal} from '../Components/analytics/analyticsClient';
import AnalyticsPreference from '../Components/analytics/AnalyticsPreference';
import { contactLinks } from '../Components/public/publicContent';
import { SHELF_ITEMS } from '../Components/office/shelfItems';
import CinematicCamera from '../Components/office/CinematicCamera';
import { officeProfile, clearOfficeProfile, officeAssetUrls, DRACO_PATH } from '../Components/office/officeAssets';
import OfficeContextLifetime from '../Components/office/OfficeContextLifetime';
import AdaptiveQuality from '../Components/office/AdaptiveQuality';
import { dprForDevice, reducedDpr, QUALITY_MODES } from '../Components/office/renderQuality';
import { supportsWebGL } from '../Components/office/webglSupport';
import OfficeBoundary from '../Components/office/OfficeBoundary';
import OfficeDiagnostics from '../Components/office/OfficeDiagnostics';
import { MONITORS, VIEWS } from '../Components/office/officeNavigation';
import { createOfficeSessions, updateOfficeSession, finishOfficeAutomation } from '../Components/office/officeSessions';
import OfficeWelcome from '../Components/office/OfficeWelcome';
import OfficeTourDock from '../Components/office/OfficeTourDock';
import OfficeGraphics from '../Components/office/OfficeGraphics';
import OfficeLoadingProgress from '../Components/office/OfficeLoadingProgress';
import { OFFICE_TOUR, tourStepAt, nextTourIndex, tourPreviewSessions, welcomeWasSeen, rememberOfficeWelcome } from '../Components/office/officeTour';
import '../Components/office/OfficeExperience.css';
import '../Components/office/OfficeTour.css';
import '../Components/office/OfficePolish.css';
import '../Components/office/OfficeHomepage.css';
const OfficeScene=lazy(()=>import('../Components/office/OfficeScene'));
const AccessibleHome=lazy(()=>import('./Home'));

function useReducedMotion(){
 const [reduced,setReduced]=useState(()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches);
 useEffect(()=>{const q=window.matchMedia('(prefers-reduced-motion: reduce)');const update=e=>setReduced(e.matches);q.addEventListener('change',update);return()=>q.removeEventListener('change',update);},[]);
 return reduced;
}
export default function Office({diagnostics=false,benchmark=false,initialFlat,initialAvailable,initialDestination,enteredFromLobby,skipArrivalWalk,sharedChat}){
 const [entry]=useState(()=>initialDestination||officeDestination(window.location.hash));
 const [sceneReady,setSceneReady]=useState(false);const sceneLoaded=useCallback(()=>setSceneReady(true),[]);
 const [sessions,setSessions]=useState(()=>createOfficeSessions(entry));
 const updateSession=useCallback((id,patch)=>setSessions(all=>updateOfficeSession(all,id,patch)),[]);
 const pendingDemoId=sessions.right.automation?.phase==='recorded'?sessions.right.automation.record.id:null;
 useEffect(()=>{
  if(!pendingDemoId)return;
  const timer=setTimeout(()=>setSessions(all=>finishOfficeAutomation(all,pendingDemoId)),750);
  return()=>clearTimeout(timer);
 },[pendingDemoId]);
 const [arrivalActive,setArrivalActive]=useState(Boolean(enteredFromLobby&&!skipArrivalWalk));
 const [view,setView]=useState(()=>enteredFromLobby&&!skipArrivalWalk?'overview':entry?.view||'overview');const [moving,setMoving]=useState(Boolean(entry));
 const finishArrival=useCallback(()=>{
  setArrivalActive(false);
  setView(entry?.view||'overview');
  setMoving(Boolean(entry?.view&&entry.view!=='overview'));
 },[entry]);
 const [tourIndex,setTourIndex]=useState(null);
 const [receptionTopic,setReceptionTopic]=useState(null);
 const [evoDestination]=useState(()=>enteredFromLobby?entry?.view||'overview':'overview');
 const [evoPosition]=useState(()=>officeGuideRoute(evoDestination).at(-1));
 const [receptionCompact,setReceptionCompact]=useState(()=>receptionDisplay(window.innerWidth,window.innerHeight).compact);
 const localChat=useEvoConversation(!sharedChat&&view==='reception'&&sceneReady);
 const chat=sharedChat||localChat;
 useEffect(()=>{
  const resize=()=>setReceptionCompact(receptionDisplay(window.innerWidth,window.innerHeight).compact);
  window.addEventListener('resize',resize);
  return()=>window.removeEventListener('resize',resize);
 },[]);
 const [receptionJourney,setReceptionJourney]=useState(false);
 const receptionLaunchRef=useRef(null);
 const [welcomeSeen,setWelcomeSeen]=useState(()=>{try{return benchmark||diagnostics||enteredFromLobby||Boolean(entry)||welcomeWasSeen(window.sessionStorage);}catch{return benchmark||diagnostics||enteredFromLobby||Boolean(entry);}});
 const tourLaunchRef=useRef(null),returnTourFocus=useRef(false);
 const dismissWelcome=useCallback(()=>{
  setWelcomeSeen(true);
  try{rememberOfficeWelcome(window.sessionStorage);}catch{/* Storage can be disabled. */}
 },[]);
 const [shelfVisited,setShelfVisited]=useState(entry?.view==='shelf');
 const [showroomProject,setShowroomProject]=useState(null);
 const [shelfItem,setShelfItem]=useState(entry?.item??null);
 const [shelfDestination,setShelfDestination]=useState(null);
 const shelfControls=useRef(null),pendingShelfFocus=useRef(null);
 const [available,setAvailable]=useState(()=>initialAvailable??supportsWebGL());
 const [flat,setFlat]=useState(()=>initialFlat??savedAccessibleView());
 const [narrow,setNarrow]=useState(()=>window.innerWidth<700||window.matchMedia('(pointer: coarse)').matches);
 const [dprBudget,setDprBudget]=useState(2);
 const [qualityMode,setQualityMode]=useState(()=>{
  const requested=new URLSearchParams(location.search).get('quality');
  if(QUALITY_MODES.includes(requested))return requested;
  try{const saved=sessionStorage.getItem('neoevo-office-quality');return QUALITY_MODES.includes(saved)?saved:'auto';}catch{return 'auto';}
 });
 const dpr=dprForDevice({deviceDpr:window.devicePixelRatio||1,narrow,budget:dprBudget,mode:qualityMode});
 const reduceQuality=useCallback(()=>setDprBudget(b=>Math.min(b,reducedDpr(dpr))),[dpr]);
 const changeQuality=mode=>{if(!QUALITY_MODES.includes(mode))return;setQualityMode(mode);setDprBudget(2);try{sessionStorage.setItem('neoevo-office-quality',mode);}catch{/* Optional storage. */}};
 useEffect(()=>{const media=window.matchMedia('(pointer: coarse)');const update=()=>setNarrow(window.innerWidth<700||media.matches);window.addEventListener('resize',update);media.addEventListener('change',update);return()=>{window.removeEventListener('resize',update);media.removeEventListener('change',update);};},[]);
 const [hover,setHover]=useState(null);const [focus,setFocus]=useState(null);
 const systemReduced=useReducedMotion();const [manualReduced,setManualReduced]=useState(false);const reduced=systemReduced||manualReduced;const overviewButton=useRef(null);const htmlLayer=useRef(null);const nav=useRef(null);
 const selected=MONITORS.find(m=>m.id===view);const use3D=available&&!flat;
 const tourStep=use3D?tourStepAt(tourIndex):null;
 const tourActive=Boolean(tourStep);
 const analyticsActive=use3D&&!benchmark&&!diagnostics;
 usePublicAnalytics('office',analyticsActive);
 useAnalyticsSignal('office','location',view,analyticsActive&&sceneReady&&!moving&&!tourActive&&!arrivalActive);
 const officeRoot=useRef(null);
 useLayoutEffect(()=>{
  const root=officeRoot.current,dock=root?.querySelector(tourActive?'.office-tour-panel':'.office-access-panel');
  if(!use3D||!root||!dock)return;
  const measure=()=>root.style.setProperty('--office-dock-reserve',Math.ceil(root.getBoundingClientRect().bottom-dock.getBoundingClientRect().top+6)+'px');
  const observer=new ResizeObserver(measure);observer.observe(root);observer.observe(dock);measure();
  return()=>{observer.disconnect();root.style.removeProperty('--office-dock-reserve');};
 },[use3D,tourActive,view,moving,shelfItem,arrivalActive]);
 const welcomeVisible=use3D&&sceneReady&&!welcomeSeen&&!tourStep&&!benchmark&&!diagnostics;
 const tourReady=Boolean(tourStep&&sceneReady&&!moving&&view===tourStep.view);
 const shelfReady=use3D&&sceneReady&&view==='shelf'&&!moving&&!tourStep;
 const shelfPreviewReady=tourReady&&tourStep.view==='shelf';
 const activeDestination=!tourStep&&shelfDestination?.monitor===view?shelfDestination:null;
 const sceneSessions=tourStep?tourPreviewSessions(sessions,tourStep):activeDestination
  ? {...sessions,[view]:{...sessions[view],shelfDestination:activeDestination}} : sessions;
 useEffect(()=>{
  if(!tourStep&&use3D&&returnTourFocus.current){
   returnTourFocus.current=false;
   tourLaunchRef.current?.focus({preventScroll:true});
  }
 },[tourStep,use3D]);
 useEffect(()=>{
  if(!shelfReady||!pendingShelfFocus.current)return;
  shelfControls.current?.querySelector(`[data-shelf-item="${pendingShelfFocus.current}"]`)?.focus({preventScroll:true});
  pendingShelfFocus.current=null;
 },[shelfReady]);
 const unavailable=useCallback(()=>{
  const urls=officeAssetUrls();setAvailable(false);setMoving(false);setSceneReady(false);setTourIndex(null);
  import('@react-three/drei').then(({useGLTF})=>{urls.forEach(url=>useGLTF.clear(url));}).catch(()=>{});
 },[]);
 useEffect(()=>()=>clearOfficeProfile(),[]);
 useEffect(()=>{
  // A frozen document may resume with an invalid WebGL context after browser Back.
  const resume=e=>{if(e.persisted)window.location.reload();};
  window.addEventListener('pageshow',resume);
  return()=>window.removeEventListener('pageshow',resume);
 },[]);
 useEffect(()=>{
  if(!use3D)return;
  let cancelled=false;
  import('@react-three/drei').then(({useGLTF})=>{if(!cancelled)officeAssetUrls().forEach(url=>useGLTF.preload(url,DRACO_PATH));}).catch(()=>{if(!cancelled)unavailable();});
  return()=>{cancelled=true;};
 },[use3D,unavailable]);
 const select=useCallback(id=>{if(!VIEWS[id])return;clearOfficeEntryHash();if(!welcomeSeen)dismissWelcome();if(view===id)return;setView(id);setMoving(true);},[view,welcomeSeen,dismissWelcome]);
 const motionStarted=useCallback(()=>setMoving(true),[]);
 const rest=useCallback(()=>setMoving(false),[]);

 const go=useCallback(id=>{
  if(id!==view){setShelfDestination(null);pendingShelfFocus.current=null;}
  select(id);
 },[select,view]);
 // Incoming legacy section links work even after the office is mounted.
 useEffect(()=>{
  if(!use3D)return;
  const openHash=()=>{
   const destination=officeDestination(window.location.hash);
   if(!destination)return;
   dismissWelcome();setTourIndex(null);setShelfDestination(null);pendingShelfFocus.current=null;
   if(destination.section)setSessions(all=>updateOfficeSession(all,destination.view,{section:destination.section,scroll:{...all[destination.view].scroll,[destination.section]:0}}));
   if(destination.view==='shelf'){setShelfVisited(true);setShelfItem(destination.item??null);}
   if(destination.view==='showroom')setShowroomProject(null);
   if(view!==destination.view){setView(destination.view);setMoving(true);}
  };
  window.addEventListener('hashchange',openHash);
  return()=>window.removeEventListener('hashchange',openHash);
 },[use3D,view,dismissWelcome]);
 const openReception=()=>{
  if(!sceneReady||tourStep||arrivalActive)return;
  setReceptionJourney(false);
  go('reception');
 };
 const navigateFromReception=(topic,action)=>{
  if(view!=='reception'||moving||tourStep)return;
  const destination=receptionDestination(topic,action);
  if(!destination)return;
  setShelfDestination(null);pendingShelfFocus.current=null;
  if(destination.section){
   updateSession(destination.view,{section:destination.section,scroll:{...sessions[destination.view].scroll,[destination.section]:0},...(destination.section==='Dashboard'?{dashboardAction:{type:'filter',id:'all'}}:{})});
  }else if(destination.view==='shelf'){setShelfVisited(true);setShelfItem(destination.item??null);pendingShelfFocus.current=destination.item??null;}
  else if(destination.view==='showroom')setShowroomProject(null);
  setReceptionJourney(true);select(destination.view);
 };
 const exitReception=()=>{
  setReceptionJourney(false);go('overview');
  requestAnimationFrame(()=>receptionLaunchRef.current?.focus({preventScroll:true}));
 };
 const startTour=()=>{
  if(!use3D||!sceneReady||arrivalActive)return;
  if(analyticsActive)analytics.track('office','tour','started');
  dismissWelcome();
  setReceptionJourney(false);
  setShelfDestination(null);
  pendingShelfFocus.current=null;
  setHover(null);setFocus(null);
  setTourIndex(0);
  select(OFFICE_TOUR[0].view);
 };
 const exitTour=useCallback((completed=false)=>{
  if(analyticsActive)analytics.track('office','tour',completed===true?'completed':'exited');
  returnTourFocus.current=true;
  setTourIndex(null);
  setShelfDestination(null);
  pendingShelfFocus.current=null;
  select('overview');
 },[select,analyticsActive]);
 const moveTour=direction=>{
  if(!tourReady)return;
  const next=nextTourIndex(tourIndex,direction);
  if(next===null){if(direction===1)exitTour(true);return;}
  setTourIndex(next);
  select(OFFICE_TOUR[next].view);
 };
 const exploreTourStop=()=>{
  if(!tourReady)return;
  if(analyticsActive)analytics.track('office','tour','exited');
  const {view:destination,section}=tourStep;
  setTourIndex(null);
  setShelfDestination(null);
  pendingShelfFocus.current=null;
  if(section){
   updateSession(destination,{section,scroll:{...sessions[destination].scroll,[section]:0},...(section==='Dashboard'?{dashboardAction:{type:'filter',id:'all'}}:{})});
  }else if(destination==='showroom'){
   setShowroomProject(null);
  }else if(destination==='shelf'){
   setShelfVisited(true);
   setShelfItem('logo');
   pendingShelfFocus.current='logo';
  }else if(destination==='phone'){
   requestAnimationFrame(()=>document.querySelector('.office-call-link')?.focus({preventScroll:true}));
  }
 };
 const exploreFreely=()=>{
  dismissWelcome();
  requestAnimationFrame(()=>nav.current?.querySelector('button')?.focus({preventScroll:true}));
 };
 const toggleMode=()=>{
  if(tourStep){setTourIndex(null);setView('overview');setShelfDestination(null);pendingShelfFocus.current=null;}
  setSceneReady(false);
  setFlat(!flat);
  setMoving(flat&&available);
  rememberOfficeMode(flat?'3d':'2d');
 };
 const openPhone=()=>go('phone');
 const openShowroom=()=>go('showroom');
 const openBooking=()=>{
  setShelfDestination(null);
  pendingShelfFocus.current=null;
  updateSession('center',{section:'Booking',scroll:{...sessions.center.scroll,Booking:0}});
  select('center');
 };
 const openContact=()=>{
  setShelfDestination(null);pendingShelfFocus.current=null;
  updateSession('center',{section:'Contact',scroll:{...sessions.center.scroll,Contact:0}});
  select('center');
 };
 const openDashboard=recordId=>{
  setShelfDestination(null);
  pendingShelfFocus.current=null;
  updateSession('center',{section:'Dashboard',scroll:{...sessions.center.scroll,Dashboard:0},dashboardAction:{type:'select',id:recordId}});
  select('center');
 };
 const openAutomation=()=>{
  setShelfDestination(null);
  pendingShelfFocus.current=null;
  updateSession('right',{section:'Demo',scroll:{...sessions.right.scroll,Demo:0}});
  select('right');
 };
 const callNeoEvo=()=>{if(analyticsActive)analytics.track('office','intent','call');window.location.href=contactLinks.call;};
 const openShelf=()=>{
  setShelfVisited(true);
  go('shelf');
 };
 const openShelfFromControls=()=>{
  openShelf();
  pendingShelfFocus.current=SHELF_ITEMS[0].id;
 };
 const launchFromShelf=action=>{
  if(!shelfReady)return;
  setShelfDestination(action);
  select(action.monitor);
 };
 const backToShelf=()=>{
  pendingShelfFocus.current=shelfItem;
  setShelfDestination(null);
  select('shelf');
 };
 const reset=useCallback(()=>{
  go('overview');
  setReceptionJourney(false);
  setShelfItem(null);
  overviewButton.current?.focus({preventScroll:true});
 },[go]);
 const handleShelfEscape=event=>{
  if(tourStep||welcomeVisible||event.key!=='Escape'||event.altKey||event.ctrlKey||event.metaKey||event.target.closest('input,textarea,select,[contenteditable="true"]'))return;
  if(!use3D||(!activeDestination&&view!=='shelf'))return;
  event.preventDefault();
  event.stopPropagation();
  if(activeDestination)backToShelf();
  else if(shelfItem){
   shelfControls.current?.querySelector(`[data-shelf-item="${shelfItem}"]`)?.focus({preventScroll:true});
   setShelfItem(null);
  }else reset();
 };
 useEffect(()=>{
  if(!use3D)return;
  const key=e=>{
   if(e.defaultPrevented||e.altKey||e.ctrlKey||e.metaKey)return;
   if(welcomeVisible)return;
   if(arrivalActive){if(e.key==='Escape'){e.preventDefault();finishArrival();}return;}
   if(tourStep){if(e.key==='Escape'){e.preventDefault();exitTour();}return;}
   if(e.target.closest('.monitor-content,.showroom-content,.evo-screen,input,textarea,select,[contenteditable="true"]'))return;
   if(e.key==='Escape'||e.key==='Home'){e.preventDefault();reset();}
   if(['1','2','3'].includes(e.key)){e.preventDefault();go(MONITORS[Number(e.key)-1].id);}
   if(e.key==='4'){e.preventDefault();go('showroom');}
   if(e.key==='5'&&sceneReady){e.preventDefault();setReceptionJourney(false);go('reception');}
  };window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key);
 },[go,reset,tourStep,welcomeVisible,exitTour,use3D,sceneReady,arrivalActive,finishArrival]);
 const interactionCue=id=>({onFocus:()=>setFocus(id),onBlur:()=>setFocus(null),onPointerEnter:()=>setHover(id),onPointerLeave:()=>setHover(null)});
 const navKey=e=>{if(!['ArrowLeft','ArrowRight'].includes(e.key))return;e.preventDefault();const buttons=[...nav.current.querySelectorAll('button')];const i=buttons.indexOf(e.target);buttons[(i+(e.key==='ArrowRight'?1:buttons.length-1))%buttons.length].focus({preventScroll:true});};
 if(!use3D)return <div data-render-mode="2d"><Suspense fallback={<main className="min-h-screen grid place-items-center text-white" role="status">Loading accessible NeoEvo website…</main>}><AccessibleHome unavailable={!available} onEnterOffice={available?toggleMode:()=>{rememberOfficeMode('3d');window.location.reload();}}/></Suspense></div>;
 return <div ref={officeRoot} className="office-experience" onKeyDownCapture={handleShelfEscape} data-asset-profile={officeProfile()} data-quality={qualityMode} data-dpr={dpr} data-frameloop={benchmark?"always":"demand"} data-scene-ready={sceneReady} data-office-view={view} data-camera-state={moving&&use3D?'moving':'settled'} data-motion={reduced?'reduced':'full'} data-render-mode={use3D?'3d':'2d'} data-tour-active={Boolean(tourStep)} data-evo-arrival={arrivalActive?'guiding':'present'}>
  {use3D&&<OfficeBoundary onUnavailable={unavailable}>
   <div className="office-canvas" inert={Boolean(tourStep)||arrivalActive}>
    <Canvas shadows frameloop={benchmark?"always":"demand"} dpr={dpr} camera={{position:VIEWS.overview.position,fov:VIEWS.overview.fov,near:.05,far:60}} gl={{antialias:true,toneMappingExposure:1.3}}
      onCreated={({gl})=>{gl.domElement.tabIndex=-1;gl.domElement.setAttribute('aria-label','NeoEvo 3D office. Use the monitor navigation, Phone, Showroom, Meet EVO and Explore shelf buttons for keyboard access.');}}>
     <OfficeContextLifetime onUnavailable={unavailable} />
     <color attach="background" args={['#05070A']} />
     <Suspense fallback={null}><OfficeScene evoGuide={{destination:evoDestination,active:arrivalActive,reduced,ready:sceneReady,onArrival:finishArrival,onOpen:openReception,conversationActive:view==='reception'&&!moving&&!tourStep,pending:Boolean(chat.pending),replyCount:chat.messages.length,topic:receptionTopic}} sessions={sceneSessions} updateSession={updateSession} interactionReady={!moving&&!arrivalActive} onDeskClick={()=>{if(!arrivalActive)go('center');}} onMonitorClick={id=>{if(!arrivalActive)go(id);}} onShelfClick={openShelf} onPhoneClick={openPhone} onBookingClick={openBooking} onDashboardClick={openDashboard} onAutomationClick={openAutomation} onShowroomClick={openShowroom} showroom={{active:view==='showroom',highlighted:focus==='showroom'||hover==='showroom',ready:!moving,project:tourStep?.view==='showroom'?null:showroomProject,preview:Boolean(tourStep),onOpen:openShowroom,onSelect:setShowroomProject,onBooking:openBooking,onExit:reset,portal:htmlLayer}} onPhoneCall={callNeoEvo} phoneActive={view==='phone'} phoneTourPreview={tourStep?.view==='phone'} shelfObjects={shelfVisited||tourStep?.view==='shelf'?{active:shelfReady||shelfPreviewReady,selected:shelfPreviewReady?'logo':shelfItem,onSelect:setShelfItem}:null} selectedMonitor={selected?.id} highlightedMonitor={tourStep?.view||focus||hover} onMonitorHover={setHover} htmlPortal={htmlLayer} onReady={sceneLoaded} /></Suspense>
     <AdaptiveQuality moving={moving} enabled={qualityMode==='auto'} dpr={dpr} onReduce={reduceQuality} />
     <CinematicCamera evoPosition={evoPosition} receptionCompact={receptionCompact} paused={arrivalActive} view={view} reducedMotion={reduced||!sceneReady} onRest={rest} onStart={motionStarted} />
     {diagnostics&&<OfficeDiagnostics sceneReady={sceneReady} />}
    </Canvas>
   </div>
  </OfficeBoundary>}
  {use3D&&!sceneReady&&<OfficeLoadingProgress/>}
  <div ref={htmlLayer} className="office-html-layer" inert={Boolean(tourStep)} />
  {tourStep&&<div className="office-tour-shield" aria-hidden="true" />}
  <header className="office-header"><div className="office-header-brand"><div><span className="office-eyebrow">NEOEVO</span><h1>Virtual headquarters</h1></div>{use3D&&!tourStep&&!benchmark&&!diagnostics&&<button type="button" ref={tourLaunchRef} className="office-tour-launch" disabled={!sceneReady||arrivalActive} onClick={startTour}>Guided tour <span aria-hidden="true">→</span></button>}</div><div className="office-options">{use3D&&<OfficeGraphics quality={qualityMode} onQuality={changeQuality} dpr={dpr} reduced={reduced} systemReduced={systemReduced} onMotion={setManualReduced} view={view} tourIndex={tourIndex}/>}<button type="button" className="office-mode" disabled={!available} onClick={toggleMode}>{!available?'3D unavailable':use3D?'Use accessible view':'View 3D office'}</button></div></header>
  {arrivalActive?<section className="office-access-panel office-evo-arrival" aria-label="EVO inside the office"><div role="status"><strong>Follow EVO inside</strong><p>{sceneReady?'EVO is taking you to your destination.':'Preparing the main office…'}</p></div><button type="button" className="office-mode" disabled={!sceneReady} onClick={finishArrival}>Skip walk →</button></section>:tourStep?<OfficeTourDock step={tourStep} index={tourIndex} ready={tourReady} onBack={()=>moveTour(-1)} onNext={()=>moveTour(1)} onExplore={exploreTourStop} onExit={exitTour}/>:<main className="office-access-panel">
   <nav ref={nav} className="office-monitor-nav" aria-label="Office monitor navigation" onKeyDown={navKey}>
    {MONITORS.map((m,i)=><button key={m.id} aria-label={m.title+" monitor"} aria-keyshortcuts={String(i+1)} aria-pressed={view===m.id} onClick={()=>go(m.id)} onFocus={()=>setFocus(m.id)} onBlur={()=>setFocus(null)} onPointerEnter={()=>setHover(m.id)} onPointerLeave={()=>setHover(null)}><span className="office-key">{i+1}</span>{m.title}</button>)}
   </nav>
   <div className="office-selection" aria-live="polite" aria-atomic="true"><strong>{selected?.title||(view==='shelf'?'Interactive shelf':view==='phone'?'NeoEvo phone':view==='showroom'?'Lounge portfolio':view==='reception'?'EVO reception':'Office overview')}</strong><p>{selected?.description||(view==='shelf'?'Choose a shelf object to learn more.':view==='phone'?'Select Call NeoEvo to open your phone app.':view==='showroom'?'Select a project on the display to explore our work.':view==='reception'?(moving?'Approaching EVO…':'Ask EVO a question or choose a guided topic.'):'Choose a monitor, the showroom or EVO. Use 1–3 for monitors, 4 for the showroom, 5 for EVO; Escape returns to overview.')}</p></div>
   {view==='overview'&&<div className="office-home-actions" aria-label="Quick contact and client access">
    <button type="button" className="office-home-book" onClick={openBooking}><MonitorIcon name="calendar"/> Book consultation</button>
    <button type="button" onClick={openContact}><MonitorIcon name="message"/> Send a message</button>
    <a href="/login"><MonitorIcon name="external"/> Client portal</a>
   </div>}
   {shelfReady&&<ShelfExplorer selected={shelfItem} onSelect={setShelfItem} onOpen={launchFromShelf} controlsRef={shelfControls}/>}
   <div className="office-shelf-navigation">
    {view!=='reception'&&<button type="button" ref={receptionLaunchRef} className="evo-launch" aria-keyshortcuts="5" disabled={!sceneReady} {...interactionCue('reception')} onClick={openReception}><MonitorIcon name="message"/>{receptionJourney?'Back to EVO':'Meet EVO'}</button>}
    {use3D&&view!=='phone'&&<button type="button" {...interactionCue('phone')} onClick={openPhone}>Phone</button>}
    {use3D&&<button type="button" aria-label="Portfolio showroom" aria-keyshortcuts="4" aria-pressed={view==='showroom'} {...interactionCue('showroom')} onClick={openShowroom}>Showroom</button>}
    {use3D&&view==='phone'&&<a className="office-call-link" href={contactLinks.call}>Call NeoEvo</a>}
    {use3D&&activeDestination&&<button type="button" onClick={backToShelf}>Back to shelf</button>}
    {use3D&&!activeDestination&&view!=='shelf'&&<button type="button" {...interactionCue('shelf')} onClick={openShelfFromControls}>Explore shelf</button>}
    {analyticsActive&&<AnalyticsPreference/>}
    <button type="button" ref={overviewButton} className="office-overview" aria-keyshortcuts="Escape Home" onClick={reset}>Return to overview</button>
   </div>
  </main>}
  {view==='reception'&&sceneReady&&!moving&&!tourStep&&!arrivalActive&&<div className="office-evo-chat">
   <EvoReceptionist chat={chat} topicId={receptionTopic} onTopic={setReceptionTopic} onNavigate={navigateFromReception} onExit={exitReception} compact={receptionCompact} width="100%" height="100%"/>
  </div>}
  {welcomeVisible&&<OfficeWelcome onTour={startTour} onExplore={exploreFreely} onReception={openReception}/>}
 </div>;
}
