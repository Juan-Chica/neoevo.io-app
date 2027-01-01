// All records are fictional, scoped to one office visit, and never sent to an API.
export const SALES_STAGES = ['New', 'Contacted', 'Negotiating', 'Closed'];
const REQUEST_STAGES = ['New', 'In progress', 'Resolved'];
export const RECORD_FILTERS = [
  { id: 'all', label: 'All records' },
  { id: 'lead', label: 'Sales leads', type: 'Sales lead' },
  { id: 'appointment', label: 'Appointment requests', type: 'Appointment request' },
  { id: 'support', label: 'Support tickets', type: 'Support ticket' },
];

const sample = (id, customer, type, intent, field, value, route, status, message, followUp) => ({
  id, customer, type, intent, field, value, route, status, message, followUp, source: 'Sample dataset',
});

export function createBusinessDemo() {
  return {
    records: [
      sample('SAMPLE-001', 'Sample bakery', 'Sales lead', 'Website inquiry', 'Project timeline', 'Next month', 'Website consultation queue', 'New', 'We would like a website for our bakery.', 'A specialist would review the website requirements and prepare a proposal.'),
      sample('SAMPLE-002', 'Sample auto shop', 'Sales lead', 'General inquiry', 'Area of interest', 'Business systems', 'Business inquiry queue', 'Contacted', 'We need a system for organizing service requests.', 'A specialist would arrange a discussion about the current workflow.'),
      sample('SAMPLE-003', 'Sample design studio', 'Sales lead', 'Website inquiry', 'Project timeline', 'This week', 'Website consultation queue', 'Negotiating', 'We are comparing options for a new portfolio website.', 'A specialist would clarify the scope before preparing a proposal.'),
      sample('SAMPLE-004', 'Sample fitness studio', 'Sales lead', 'General inquiry', 'Area of interest', 'Automation', 'Business inquiry queue', 'Closed', 'We want to automate routine client questions.', 'This sample lead has completed the sales pipeline.'),
      sample('SAMPLE-005', 'Sample repair shop', 'Appointment request', 'Appointment request', 'Preferred time', 'Morning', 'Scheduling queue', 'New', 'Could we arrange a consultation?', 'A scheduling assistant would check actual availability before confirming a time.'),
      sample('SAMPLE-006', 'Sample retail store', 'Support ticket', 'Support inquiry', 'Support category', 'Website issue', 'Support queue', 'In progress', 'We need assistance with our existing website.', 'A support specialist would review the ticket and respond with the next steps.'),
    ],
    nextSequence: 1,
    filter: 'all',
    selectedId: null,
  };
}

export function recordStages(record) {
  return record?.type === 'Sales lead' ? SALES_STAGES : REQUEST_STAGES;
}

export function nextAutomationId(dashboard) {
  return 'DEMO-' + String(dashboard.nextSequence).padStart(3, '0');
}

export function captureAutomationRecord(dashboard, run, followUp) {
  if (run?.phase !== 'recorded' || !run.record || dashboard.records.some(record => record.id === run.record.id)) return dashboard;
  const record = {
    ...run.record,
    customer: 'Demo customer',
    source: 'AI automation',
    status: 'New',
    message: run.message,
    followUp,
  };
  return {
    ...dashboard,
    records: [record, ...dashboard.records],
    nextSequence: dashboard.nextSequence + 1,
    filter: 'all',
    selectedId: null,
  };
}

export function dashboardAction(dashboard, action) {
  switch (action?.type) {
    case 'filter':
      return RECORD_FILTERS.some(filter => filter.id === action.id)
        ? { ...dashboard, filter: action.id, selectedId: null } : dashboard;
    case 'select':
      return action.id == null || dashboard.records.some(record => record.id === action.id)
        ? { ...dashboard, selectedId: action.id ?? null } : dashboard;
    case 'status': {
      const record = dashboard.records.find(item => item.id === action.id);
      if (!record || !recordStages(record).includes(action.status) || record.status === action.status) return dashboard;
      return { ...dashboard, records: dashboard.records.map(item => item.id === record.id ? { ...item, status: action.status } : item) };
    }
    default:
      return dashboard;
  }
}

export function filteredRecords(dashboard) {
  const type = RECORD_FILTERS.find(filter => filter.id === dashboard.filter)?.type;
  return type ? dashboard.records.filter(record => record.type === type) : dashboard.records;
}

export function dashboardSummary(records) {
  const leads = records.filter(record => record.type === 'Sales lead');
  return {
    openLeads: leads.filter(record => record.status !== 'Closed').length,
    appointments: records.filter(record => record.type === 'Appointment request' && record.status !== 'Resolved').length,
    support: records.filter(record => record.type === 'Support ticket' && record.status !== 'Resolved').length,
    automationCount: records.filter(record => record.source === 'AI automation').length,
    pipeline: SALES_STAGES.map(stage => ({ stage, count: leads.filter(record => record.status === stage).length })),
    leadsTotal: leads.length,
  };
}
