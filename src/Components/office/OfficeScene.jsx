import { useEffect } from "react";
import OfficeResourceLifetime from "./OfficeResourceLifetime";
import FuturisticArchitecture from "./FuturisticArchitecture";
import Desk from "./Desk";
import LoungeArea from "./LoungeArea";
import NeoEvoShelf from "./NeoEvoShelf";
import FuturisticLights from "./FuturisticLights";
import LargePlant from "./LargePlant";
import OfficeEvoGuide from "./OfficeEvoGuide";
import ReceptionKiosk from "./ReceptionKiosk";

export default function OfficeScene({ updateSession, sessions, interactionReady, onDeskClick, onMonitorClick, onShelfClick, shelfObjects, selectedMonitor, highlightedMonitor, onMonitorHover, htmlPortal, onReady, onPhoneClick, onPhoneCall, phoneActive, phoneTourPreview, onBookingClick, onDashboardClick, onAutomationClick, showroom, onShowroomClick, reception, evoGuide }) {
  useEffect(()=>{onReady?.();},[onReady]);
  return (
    <>
      <OfficeResourceLifetime />
      <FuturisticLights />

      <FuturisticArchitecture />
      <LoungeArea showroom={showroom} />
      <NeoEvoShelf
        position={[-3.2, 2.8, -5.5]}
        rotation={[0, 0, 0]}
        scale={3}
        onClick={onShelfClick}
        highlighted={highlightedMonitor==='shelf'}
        objects={shelfObjects}
      />
      <LargePlant 
        position={[-5.5, 1.8, -4.5]} 
        rotation={[0, 0, 0]} 
        scale={1.6} 
      />


      {evoGuide&&<OfficeEvoGuide {...evoGuide} />}
      <ReceptionKiosk {...reception} portal={htmlPortal} />

      <Desk sessions={sessions} updateSession={updateSession} interactionReady={interactionReady}
        position={[2.7, 0, -1.15]}
        onClick={onDeskClick}
        onMonitorClick={onMonitorClick}
        selectedMonitor={selectedMonitor}
        highlightedMonitor={highlightedMonitor}
        onMonitorHover={onMonitorHover}
        htmlPortal={htmlPortal}
        onPhoneClick={onPhoneClick}
        onPhoneCall={onPhoneCall}
        phoneActive={phoneActive}
        phoneTourPreview={phoneTourPreview}
        onBookingClick={onBookingClick}
        onDashboardClick={onDashboardClick}
        onAutomationClick={onAutomationClick}
        onShowroomClick={onShowroomClick}
      />
    </>
  );
}
