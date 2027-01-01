import { useLayoutEffect, useRef } from 'react';
import AnalyticsPreference from '../analytics/AnalyticsPreference';
import MonitorIcon from './MonitorIcon';

export default function OfficeWelcome({ onTour, onExplore, onReception }) {
  const dialog = useRef(null);
  const heading = useRef(null);
  useLayoutEffect(() => {
    const node = dialog.current;
    if (!node) return;
    node.showModal();
    heading.current?.focus({ preventScroll: true });
    return () => { if (node.open) node.close(); };
  }, []);

  return <dialog ref={dialog} className="office-welcome" aria-labelledby="office-welcome-title" aria-describedby="office-welcome-description"
    onCancel={event => { event.preventDefault(); onExplore(); }}>
    <div className="office-welcome-content">
      <div className="office-welcome-brand"><img src="/favicon.png" width="48" height="48" alt="" /><span>NeoEvo</span></div>
      <h2 id="office-welcome-title" ref={heading} tabIndex={-1}>Welcome to NeoEvo.</h2>
      <p id="office-welcome-description">Explore how NeoEvo builds digital systems for growing businesses. Visit our workstations, discover our projects, and see our technology in action.</p>
      <div className="office-welcome-actions">
        <button type="button" className="office-tour-primary" onClick={onTour}>
          <span>Take a guided tour</span><MonitorIcon name="arrow" />
        </button>
        <button type="button" className="office-tour-secondary evo-welcome-action" onClick={onReception}>Meet EVO, your virtual receptionist</button>
        <button type="button" className="office-tour-secondary" onClick={onExplore}>Explore the office freely</button>
      </div>
      <p className="office-welcome-note">Six guided stops · explore at your own pace</p>
      <AnalyticsPreference/>
    </div>
  </dialog>;
}
