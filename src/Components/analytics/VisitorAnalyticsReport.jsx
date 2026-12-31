import {useEffect,useMemo,useState} from 'react';
import {aggregateAnalytics,LABELS,RANGE_OPTIONS,sampleAnalyticsEvents} from './analyticsModel';
import {analytics,useAnalyticsConsent} from './analyticsClient';
import './VisitorAnalyticsReport.css';

const number = value=>Number(value||0).toLocaleString('en-US');
const percent=(part,total)=>total?Math.round(1000*part/total)/10+'%':'—';
const label=key=>LABELS[key]||key;
function Metric({label:labelText,value,detail,highlight}){
  return <article className="visitor-metric" data-highlight={Boolean(highlight)}><span>{labelText}</span><strong>{value}</strong><small>{detail}</small></article>;
}
function Ranking({title,items={},total,description}){
  const sorted=Object.entries(items).sort((a,b)=>b[1]-a[1]);
  const max=Math.max(1,...sorted.map(([,value])=>value));
  return <section className="visitor-card">
    <h3>{title}</h3>{description&&<p>{description}</p>}
    <ul className="visitor-ranking">{sorted.length?sorted.map(([key,value])=><li key={key}>
      <div><span>{label(key)}</span><strong>{number(value)}</strong>{total>0&&<small>{percent(value,total)}</small>}</div>
      <div className="visitor-bar-track" aria-hidden="true"><i style={{width:(100*value/max)+'%'}}/></div>
    </li>):<li>No activity yet.</li>}</ul>
  </section>;
}
function Trend({data,days}){
  const peak=Math.max(1,...data.map(item=>item.sessions));
  const ticks=Math.min(7,days);
  const labels=Array.from(new Set(Array.from({length:ticks},(_,i)=>Math.round(i*(days-1)/Math.max(1,ticks-1)))));
  return <section className="visitor-card visitor-trend">
    <div className="visitor-card-header"><div><h3>Activity over time</h3><p>Tracked sessions and successful conversion sessions by day (UTC).</p></div><div className="visitor-legend"><span><i/> Sessions</span><span><i/> Conversions</span></div></div>
    <div className="visitor-chart-scroll">
      <div className="visitor-chart" style={{minWidth:days>30?720:280}}>
        <div className="visitor-chart-bars" role="list" aria-label="Daily sessions and conversions">
          {data.map(item=><div key={item.day} role="listitem" aria-label={item.day+': '+item.sessions+' sessions, '+item.converted+' conversions'} title={item.day+' · '+item.sessions+' sessions · '+item.converted+' conversions'} className="visitor-chart-day">
            <i style={{height:(100*item.sessions/peak)+'%'}}/><i style={{height:(100*item.converted/peak)+'%'}}/>
          </div>)}
        </div>
        <div className="visitor-chart-labels">{labels.map(i=><span key={i} style={{left:(100*i/Math.max(1,days-1))+'%'}}>{data[i]?.day.slice(5)}</span>)}</div>
      </div>
    </div>
  </section>;
}
export default function VisitorAnalyticsReport({report}){
  const {totals,categories,surfaces,trend,days}=report;
  const stages=[['Tracked sessions',totals.sessions],['Engaged',totals.engaged],['Contact intent or conversion',totals.intent],['Successful conversion',totals.converted]];
  return <div className="visitor-report">
    <div className="visitor-metric-grid">
      <Metric label="Tracked sessions" value={number(totals.sessions)} detail="Opted-in tabs, not unique people"/>
      <Metric label="Engaged sessions" value={number(totals.engaged)} detail={percent(totals.engaged,totals.sessions)+' of tracked sessions'}/>
      <Metric label="Contact-intent sessions" value={number(totals.intent)} detail="Contact actions or successful requests"/>
      <Metric label="Conversion rate" value={percent(totals.converted,totals.sessions)} detail={number(totals.converted)+' successful conversion sessions'} highlight/>
    </div>
    <Trend data={trend} days={days}/>
    <div className="visitor-report-grid">
      <section className="visitor-card"><h3>Conversion funnel</h3><p>Distinct sessions at each stage; a successful conversion requires a saved booking or sent contact request.</p>
        <ol className="visitor-funnel">{stages.map(([name,count],i)=><li key={name}><div><span>{name}</span><strong>{number(count)}</strong></div><div className="visitor-funnel-track"><i style={{width:(totals.sessions?100*count/totals.sessions:0)+'%',background:['#5399b5','#479fb2','#299eb1','#55d5a4'][i]}}/></div><small>{percent(count,totals.sessions)} of tracked sessions</small></li>)}</ol>
        <div className="visitor-conversion-split"><div><strong>{number(totals.bookings)}</strong><span>Sessions with saved bookings</span></div><div><strong>{number(totals.messages)}</strong><span>Sessions with sent messages</span></div></div>
      </section>
      <Ranking title="Office destinations" items={categories.location} total={totals.sessions} description="Organic office visits; guided tour stops are excluded."/>
      <Ranking title="Contact channels" items={categories.intent} total={totals.sessions} description="Intent signals only; opening a phone or messaging app is not a completed call or message."/>
      <Ranking title="Monitor sections" items={categories.section} total={totals.sessions} description="Which parts of the office and accessible site visitors explore."/>
      <Ranking title="Guided tour" items={categories.tour} total={totals.sessions} description="Starts, completed tours and exits may occur in the same session."/>
      <Ranking title="Project visits & portal" items={categories.outbound} total={totals.sessions} description="External destinations opened; not confirmed sales."/>
      <Ranking title="Visit surfaces" items={surfaces} total={totals.sessions} description="A tab can visit more than one surface."/>
      <Ranking title="Demo engagement" items={categories.engagement} total={totals.sessions} description="Simulation interactions only. Never included as real conversions."/>
    </div>
    <p className="visitor-report-footnote">Range: {report.from} – {report.to} UTC · Session metrics count each action at most once per surface per tab. Totals may overlap across destinations and channels. Unconsented or offline activity is not represented.</p>
  </div>;
}

export function AnalyticsReview(){
  const [days,setDays]=useState(30);
  const [source,setSource]=useState('sample');
  const [events,setEvents]=useState(()=>analytics.getEvents());
  const consent=useAnalyticsConsent();
  useEffect(()=>analytics.subscribe(()=>setEvents(analytics.getEvents())),[]);
  const report=useMemo(()=>aggregateAnalytics(source==='sample'?sampleAnalyticsEvents():events,days),[source,events,days]);
  return <section className="visitor-analytics">
    <div className="visitor-report-header"><div><h2>Visitor &amp; conversion analytics</h2><p>See how visitors explore NeoEvo and which actions lead to real requests.</p></div>
      <div className="visitor-filter"><label htmlFor="visitor-days">Date range</label><select id="visitor-days" value={days} onChange={e=>setDays(Number(e.target.value))}>{RANGE_OPTIONS.map(n=><option key={n} value={n}>Last {n} days</option>)}</select></div>
    </div>
    <div className="visitor-preview-banner">
      <div><strong>{source==='sample'?'Sample data — illustrative only':'This browser tab — review signals'}</strong><p>{source==='sample'?'Explore the reporting layout using fictional activity. No sample data is stored or sent.':consent?'These are actual interactions captured in this tab after opt-in. They stay in this tab. Use sample data to preview successful requests without submitting a real booking or message.':'Analytics are off in this tab. Enable them in the office and navigate to a few destinations to populate this report.'}</p></div>
      <div className="visitor-source-toggle" role="group" aria-label="Analytics data source"><button type="button" aria-pressed={source==='sample'} onClick={()=>setSource('sample')}>Sample data</button><button type="button" aria-pressed={source==='tab'} onClick={()=>setSource('tab')}>This tab</button></div>
    </div>
    <VisitorAnalyticsReport report={report}/>
  </section>;
}

export function AdminVisitorAnalytics(){
  const [days,setDays]=useState(30);
  const [result,setResult]=useState({status:'idle'});
  const [attempt,retry]=useState(0);
  const live=analytics.mode==='live';
  useEffect(()=>{
    if(!live)return;
    let active=true;
    import('../../lib/supabaseClient').then(async ({supabase})=>{
      const {data,error}=await supabase.rpc('neoevo_visitor_report',{p_days:days});
      if(error||!data||typeof data!=='object'||!data.totals||!data.categories||!Array.isArray(data.trend))throw new Error('Report unavailable');
      if(active)setResult({status:'ready',days,attempt,data});
    }).catch(()=>{if(active)setResult({status:'error',days,attempt});});
    return()=>{active=false;};
  },[live,days,attempt]);
  const status=result.days===days&&result.attempt===attempt?result.status:'loading';
  if(analytics.mode==='preview')return <div className="visitor-analytics admin-visitor-review"><AnalyticsReview/></div>;
  return <section className="visitor-analytics admin-visitor-panel">
    <div className="visitor-report-header"><div><h2>Visitor &amp; conversion analytics</h2><p>Measure engagement with the NeoEvo office.</p></div>{live&&<div className="visitor-filter"><label htmlFor="live-visitor-days">Date range</label><select id="live-visitor-days" value={days} onChange={e=>setDays(Number(e.target.value))}>{RANGE_OPTIONS.map(n=><option key={n} value={n}>Last {n} days</option>)}</select></div>}</div>
    {!live?<div className="visitor-preview-banner"><div><strong>Live collection is not enabled.</strong><p>Analytics are ready for database setup and owner authorization. Your existing booking and project metrics below are unaffected.</p></div></div>:
      status==='loading'?<p role="status">Loading visitor analytics…</p>:status==='error'?<div className="visitor-preview-banner"><div><strong>Visitor report unavailable</strong><p>Check analytics database setup, owner permissions and your session. Existing CRM metrics are separate.</p></div><button type="button" onClick={()=>retry(n=>n+1)}>Retry</button></div>:<VisitorAnalyticsReport report={result.data}/>}
  </section>;
}
