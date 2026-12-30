import { useLayoutEffect, useRef } from 'react';
import MonitorIcon from './MonitorIcon';
import { dashboardSummary, filteredRecords, RECORD_FILTERS, recordStages } from './businessDemo';
import './MonitorBusinessDashboard.css';

const statusTone = status => status === 'Closed' || status === 'Resolved' ? 'done' : status === 'New' ? 'new' : 'open';

function Status({ status }) {
  return <span className="business-status" data-tone={statusTone(status)}>{status}</span>;
}

export default function MonitorBusinessDashboard({ dashboard, onAction, onAutomation, width }) {
  const selected = dashboard.records.find(record => record.id === dashboard.selectedId);
  const summary = dashboardSummary(dashboard.records);
  const records = filteredRecords(dashboard);
  const heading = useRef(null);
  const previous = useRef(dashboard.selectedId);
  useLayoutEffect(() => {
    if (previous.current === dashboard.selectedId) return;
    previous.current = dashboard.selectedId;
    const target = heading.current;
    target?.closest('.monitor-scroll')?.scrollTo({ top: 0, behavior: 'instant' });
    target?.focus({ preventScroll: true });
  }, [dashboard.selectedId]);

  const toolbar = <div className="business-demo-toolbar">
    <span className="business-demo-notice">Demo data · resets on reload.</span>
    <button type="button" className="business-automation-link" onClick={onAutomation}><MonitorIcon name="automation" /> AI demo <MonitorIcon name="arrow" /></button>
  </div>;
  return <div className="business-demo" data-compact={width < 520 ? 'true' : 'false'}>
    {!selected && toolbar}
    {selected ? <section className="business-detail" aria-label="Record details">
      <div className="business-detail-top">
        <button type="button" className="business-back" onClick={() => onAction({ type: 'select', id: null })}>← All records</button>
        <span className="business-source" data-automation={selected.source === 'AI automation'}>{selected.source === 'AI automation' ? 'Sample · AI demo' : 'Sample dataset'}</span>
      </div>
      <div className="business-detail-title">
        <div><span className="business-id">{selected.id} · {selected.type}</span><h3 ref={heading} tabIndex={-1}>{selected.intent}</h3><span className="business-customer">{selected.customer}</span></div>
        <span role="status"><Status status={selected.status} /></span>
      </div>
      <div className="business-detail-grid">
        <div className="business-detail-card">
          <div className="business-status-field"><label htmlFor="business-record-status">Update status</label><select id="business-record-status" value={selected.status} onChange={event => onAction({ type: 'status', id: selected.id, status: event.target.value })}>{recordStages(selected).map(stage => <option key={stage} value={stage}>{stage}</option>)}</select></div>
          <dl className="business-record-fields">
            <div><dt>{selected.field}</dt><dd>{selected.value}</dd></div>
            <div><dt>Assigned to</dt><dd>{selected.route}</dd></div>
          </dl>
        </div>
        <div className="business-detail-card business-message-card">
          <h4><MonitorIcon name="message" /> Customer message</h4>
          <p>{selected.message}</p>
          <h4><MonitorIcon name="email" /> Follow-up preview</h4>
          <p>{selected.followUp}</p>
          <small>Draft only · not sent</small>
        </div>
      </div>
      {toolbar}
    </section> : <>
      <div className="business-metrics" aria-label="Dashboard metrics">
        <div><span>Open leads</span><strong data-metric="leads">{summary.openLeads}</strong></div>
        <div><span>Appointment requests</span><strong data-metric="appointments">{summary.appointments}</strong></div>
        <div><span>Open tickets</span><strong data-metric="support">{summary.support}</strong></div>
      </div>
      <div className="business-grid">
        <section className="business-records" aria-label="Business records">
          <div className="business-record-header">
            <h3 ref={heading} tabIndex={-1}>Records <span>{records.length}</span></h3>
            <select className="business-filter" aria-label="Filter records" value={dashboard.filter} onChange={event => onAction({ type: 'filter', id: event.target.value })}>{RECORD_FILTERS.map(filter => <option key={filter.id} value={filter.id}>{filter.label}</option>)}</select>
          </div>
          {summary.automationCount > 0 && <p className="business-connected" role="status"><MonitorIcon name="automation" /> {summary.automationCount} from AI demo</p>}
          {records.length === 0 && <p className="business-empty">No records in this category.</p>}
          <div className="business-record-list">
            {records.map(record => <button type="button" key={record.id} data-source={record.source} className="business-record-row" onClick={() => onAction({ type: 'select', id: record.id })}>
              <span className="business-record-icon"><MonitorIcon name={record.type === 'Sales lead' ? 'systems' : record.type === 'Appointment request' ? 'calendar' : 'message'} /></span>
              <span className="business-record-main"><strong>{record.intent}</strong><span>{record.id} · {record.source === 'AI automation' ? 'AI demo' : record.customer}</span></span>
              <Status status={record.status} /><MonitorIcon name="arrow" />
            </button>)}
          </div>
        </section>
        <section className="business-pipeline" aria-label="Sales pipeline">
          <div className="business-pipeline-title"><MonitorIcon name="systems" /><h3>Sales pipeline</h3><span>{summary.leadsTotal} leads</span></div>
          <ul>{summary.pipeline.map(({ stage, count }) => <li key={stage} data-stage={stage}>
            <div><span>{stage}</span><strong>{count}</strong></div><div className="business-pipeline-track"><i aria-hidden="true" style={{ width: (summary.leadsTotal ? count / summary.leadsTotal * 100 : 0) + '%' }} /></div>
          </li>)}</ul>
        </section>
      </div>
    </>}
  </div>;
}
