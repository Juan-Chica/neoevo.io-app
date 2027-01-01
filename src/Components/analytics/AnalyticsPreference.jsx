import {useId,useRef} from 'react';
import {analytics,useAnalyticsConsent} from './analyticsClient';
import './AnalyticsPreference.css';

export default function AnalyticsPreference(){
  const consent=useAnalyticsConsent(), dialog=useRef(null), trigger=useRef(null), title=useId();
  if(analytics.mode==='off')return null;
  const review=analytics.mode==='preview';
  const close=()=>{dialog.current?.close();trigger.current?.focus({preventScroll:true});};
  const choose=enabled=>{analytics.setConsent(enabled);close();};
  return <>
    <button type="button" ref={trigger} className="analytics-preference-trigger" onClick={()=>dialog.current?.showModal()}>Privacy &amp; analytics <span aria-hidden="true">· {consent?'On':'Off'}</span></button>
    <dialog className="analytics-preference-dialog" ref={dialog} aria-labelledby={title} onClose={()=>trigger.current?.focus({preventScroll:true})}>
      <header><h2 id={title}>Visitor analytics</h2><button type="button" aria-label="Close analytics preferences" onClick={close}>×</button></header>
      {review?<p className="analytics-preference-note">Review mode: signals stay in this browser tab. No analytics data is sent to NeoEvo.</p>:<p>Help NeoEvo understand which parts of the office are useful and which actions lead to consultation requests.</p>}
      <p>Optional analytics use a random ID for this tab and count interactions, not people. They never collect names, emails, phone numbers, form contents, passwords or demo messages.</p>
      <p>Turn analytics off at any time. {review?'This clears the tab’s captured signals.':'This stops future reporting and clears the tab’s local signals.'} You can use every office feature without analytics.</p>
      <div className="analytics-preference-actions"><button type="button" onClick={()=>choose(false)}>Keep analytics off</button><button type="button" className="analytics-preference-allow" onClick={()=>choose(true)}>Allow analytics</button></div>
      {review&&<a className="analytics-preference-preview" href="/analytics-preview">Review the analytics dashboard →</a>}
    </dialog>
  </>;
}
