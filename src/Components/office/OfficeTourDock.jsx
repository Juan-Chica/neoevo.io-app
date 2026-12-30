import { useLayoutEffect, useRef } from 'react';
import MonitorIcon from './MonitorIcon';
import { OFFICE_TOUR } from './officeTour';

export default function OfficeTourDock({ step, index, ready, onBack, onNext, onExplore, onExit }) {
  const heading = useRef(null);
  const last = index === OFFICE_TOUR.length - 1;
  useLayoutEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, [step.id]);

  return <main className="office-tour-panel" aria-label="Guided office tour" data-tour-stop={step.id}>
    <div className="office-tour-heading">
      <div className="office-tour-progress">
        <span>Guided tour · stop {index + 1} of {OFFICE_TOUR.length}</span>
        <div className="office-tour-track" aria-hidden="true">
          {OFFICE_TOUR.map((item, i) => <i key={item.id} data-reached={i <= index} data-current={i === index} />)}
        </div>
      </div>
      <button type="button" className="office-tour-exit" onClick={onExit}>Exit tour <span aria-hidden="true">×</span></button>
    </div>
    <div className="office-tour-story">
      <span className="office-tour-symbol"><MonitorIcon name={step.icon} /></span>
      <div><h2 ref={heading} tabIndex={-1}>{step.title}</h2><p>{step.description}</p></div>
    </div>
    <div className="office-tour-controls">
      <span className="office-tour-state" role="status">{ready ? 'Ready to explore' : 'Moving to this stop…'}</span>
      <button type="button" className="office-tour-secondary office-tour-back" disabled={index === 0 || !ready} onClick={onBack}>← Back</button>
      <button type="button" className="office-tour-secondary office-tour-explore" disabled={!ready} title="Leave the tour and interact with this stop" onClick={onExplore}>Explore this stop</button>
      <button type="button" className="office-tour-primary office-tour-next" disabled={!ready} onClick={onNext}>{last ? 'Finish tour' : 'Next'}<MonitorIcon name={last ? 'check' : 'arrow'} /></button>
    </div>
  </main>;
}
