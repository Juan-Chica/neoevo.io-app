import { useLayoutEffect, useRef, useState } from 'react';
import {analytics} from '../analytics/analyticsClient';
import MonitorIcon from './MonitorIcon';
import { demoScenarios, demoWorkflow, getDemoScenario, MAX_DEMO_MESSAGE, recordDemo, startDemo } from './automationDemo';
import './MonitorAutomationDemo.css';

export default function MonitorAutomationDemo({ run, onChange, onBooking, onDashboard, width }) {
  const [draft, setDraft] = useState('');
  const chatHeading = useRef(null);
  const firstChoice = useRef(null);
  const replyHeading = useRef(null);
  const flowHeading = useRef(null);
  const recordHeading = useRef(null);
  const phase = run?.phase ?? 'idle';
  const compact = width < 520;
  const previous = useRef(phase);
  const scenario = run ? getDemoScenario(run.scenarioId) : null;
  const workflow = demoWorkflow(run);
  // Keep focus and scrolling inside the monitor after the visitor takes a step.
  useLayoutEffect(() => {
    if (previous.current === phase) return;
    previous.current = phase;
    const target = phase === 'idle' ? (compact ? firstChoice.current : chatHeading.current) : phase === 'qualifying' ? replyHeading.current : phase === 'recorded' && compact ? flowHeading.current : phase === 'complete' && !compact ? recordHeading.current : null;
    if (!target) return;
    const scroller = target.closest('.monitor-scroll');
    if (scroller && phase === 'idle') scroller.scrollTop = 0;
    else if (scroller && (target.offsetTop < scroller.scrollTop || target.offsetTop + target.offsetHeight > scroller.scrollTop + scroller.clientHeight)) {
      scroller.scrollTop = Math.max(0, target.offsetTop - 8);
    }
    target.focus({ preventScroll: true });
  }, [phase, compact]);

  const send = (message, id) => {
    const next = startDemo(message, id);
    if (!next || run) return;
    analytics.track('office','engagement','automation_started');
    setDraft('');
    onChange(next);
  };
  const reset = () => {
    setDraft('');
    onChange(null);
  };

  return (
    <div className="automation-demo" data-compact={compact ? 'true' : 'false'} data-phase={phase}>
      <div className="automation-demo-toolbar">
        <p className="automation-demo-disclaimer"><span>Simulation only.</span> No real messages, leads or bookings.</p>
        {run && <button type="button" className="automation-reset" onClick={reset}>Reset demo</button>}
      </div>
      <div className="automation-demo-grid">
        <section className="automation-chat" aria-label="Customer conversation">
          <div className="automation-panel-heading"><MonitorIcon name="message" /><h3 ref={chatHeading} tabIndex={-1}>Customer conversation</h3></div>
          <div className="automation-chat-log" aria-label="Conversation history">
            {!run ? <div className="automation-bubble assistant"><span>Demo assistant</span><p>Hi! How can I help your business today?</p></div> : <>
              <div className="automation-bubble customer"><span>Customer · you</span><p>{run.message}</p></div>
              <div className="automation-bubble assistant"><span>Demo assistant</span><p ref={replyHeading} tabIndex={-1}>{scenario.question}</p></div>
              {run.answer && <div className="automation-bubble customer"><span>Customer · you</span><p>{run.answer}</p></div>}
              {run.phase === 'complete' && <div className="automation-bubble assistant"><span>Demo assistant</span><p>Thanks! Your sample request is ready for review.</p></div>}
            </>}
          </div>
          {!run && <>
            <div className="automation-choices" aria-label="Sample customer messages">
              {demoScenarios.map((item, index) => <button type="button" ref={index === 0 ? firstChoice : undefined} key={item.id} onClick={() => send(item.message, item.id)}>{item.label}<MonitorIcon name="arrow" /></button>)}
            </div>
            <form className="automation-compose" onSubmit={event => { event.preventDefault(); send(draft); }}>
              <label htmlFor="automation-demo-message">Or write a sample message</label>
              <div><input id="automation-demo-message" autoComplete="off" type="text" maxLength={MAX_DEMO_MESSAGE} value={draft} onChange={event => setDraft(event.target.value)} placeholder="I need a website…" /><button type="submit" className="monitor-primary-button" disabled={!draft.trim()}>Send</button></div>
            </form>
          </>}
          {phase === 'qualifying' && <div className="automation-choices" aria-label="Choose a customer reply">
            {scenario.choices.map(choice => <button type="button" key={choice} onClick={() => onChange(recordDemo(run, choice))}>{choice}<MonitorIcon name="arrow" /></button>)}
          </div>}
          {phase === 'recorded' && <p className="automation-processing" role="status">Preparing the demo follow-up…</p>}
        </section>
        <section className="automation-flow" aria-label="Live automation workflow">
          <div className="automation-panel-heading"><MonitorIcon name="automation" /><h3 ref={flowHeading} tabIndex={-1}>Live workflow</h3></div>
          <div className="automation-progress" role="status"><span>{workflow.filter(step => step.status === 'done').length} of 4 steps</span><div aria-hidden="true">{workflow.map(step => <i key={step.title} data-status={step.status} />)}</div></div>
          <ol className="automation-steps">
            {workflow.map((step, index) => <li key={step.title} data-status={step.status} aria-current={step.status === 'active' ? 'step' : undefined}>
              <span className="automation-step-indicator" aria-hidden="true">{step.status === 'done' ? <MonitorIcon name="check" /> : index + 1}</span><div><strong>{step.title}</strong><small>{step.detail}</small></div>
            </li>)}
          </ol>
          {run?.record && <div className="automation-record">
            <div className="automation-record-heading"><h4 ref={recordHeading} tabIndex={-1}>{run.record.type}</h4><span>Sample</span></div>
            {phase === 'complete' && <button type="button" className="monitor-primary-button automation-dashboard-link" onClick={() => onDashboard(run.record.id)}><MonitorIcon name="systems" /> View in dashboard <MonitorIcon name="arrow" /></button>}
            <dl>
              <div><dt>Record</dt><dd>{run.record.id}</dd></div>
              <div><dt>{run.record.field}</dt><dd>{run.record.value}</dd></div>
              <div><dt>Assigned to</dt><dd>{run.record.route}</dd></div>
            </dl>
            {run.followUp && <div className="automation-followup"><strong>Follow-up preview</strong><p>{run.followUp}</p><small>Draft only · not sent</small></div>}
          </div>}
        </section>
      </div>
      {phase === 'complete' && <div className="automation-demo-footer">
        <p>Want a workflow like this for your business?</p>
        <button type="button" className="monitor-primary-button" onClick={onBooking}><MonitorIcon name="calendar" /> Book a consultation <MonitorIcon name="arrow" /></button>
      </div>}
    </div>
  );
}
