// Local, deterministic demo data. No lead, email, appointment, or API is created.
export const MAX_DEMO_MESSAGE = 160;

export const demoScenarios = [
  {
    id: 'website',
    label: 'Website quote',
    message: 'I need a new website for my business.',
    intent: 'Website inquiry',
    question: 'When would you like to start?',
    choices: ['This week', 'Next month', 'Just exploring'],
    field: 'Project timeline',
    recordType: 'Sales lead',
    route: 'Website consultation queue',
    followUp: 'A specialist would review your request and share the next steps for your website.',
  },
  {
    id: 'appointment',
    label: 'Appointment request',
    message: 'Can I schedule a consultation?',
    intent: 'Appointment request',
    question: 'What time of day works best for you?',
    choices: ['Morning', 'Afternoon', 'Flexible'],
    field: 'Preferred time',
    recordType: 'Appointment request',
    route: 'Scheduling queue',
    followUp: 'A scheduling assistant would check actual availability before confirming a time.',
  },
  {
    id: 'support',
    label: 'Customer support',
    message: 'I need help with my existing website.',
    intent: 'Support inquiry',
    question: 'What kind of help do you need?',
    choices: ['Website issue', 'Account access', 'Other question'],
    field: 'Support category',
    recordType: 'Support ticket',
    route: 'Support queue',
    followUp: 'A support specialist would review your ticket and respond with the next steps.',
  },
];

const generalScenario = {
  id: 'general',
  intent: 'General inquiry',
  question: 'Which team would you like to speak with?',
  choices: ['Websites', 'Business systems', 'Automation'],
  field: 'Area of interest',
  recordType: 'Sales lead',
  route: 'Business inquiry queue',
  followUp: 'A specialist would review your inquiry and get in touch with relevant options.',
};

export function classifyDemoMessage(message) {
  if (/\b(book|booking|appointment|schedule|scheduling|consultation|reschedule|availability|meeting)\b/i.test(message)) return 'appointment';
  if (/\b(support|issue|problem|broken|help|error|fix|access|existing)\b/i.test(message)) return 'support';
  if (/\b(website|websites|site|web|landing page|redesign|quote)\b/i.test(message)) return 'website';
  return 'general';
}

export function getDemoScenario(id) {
  return demoScenarios.find(scenario => scenario.id === id) ?? generalScenario;
}

export function startDemo(message, scenarioId) {
  const clean = String(message ?? '').trim().slice(0, MAX_DEMO_MESSAGE);
  if (!clean) return null;
  const id = demoScenarios.some(scenario => scenario.id === scenarioId) ? scenarioId : classifyDemoMessage(clean);
  return { phase: 'qualifying', scenarioId: id, message: clean };
}

export function recordDemo(run, answer, recordId = 'DEMO-001') {
  if (run?.phase !== 'qualifying') return run;
  const scenario = getDemoScenario(run.scenarioId);
  if (!scenario.choices.includes(answer)) return run;
  return {
    ...run,
    phase: 'recorded',
    answer,
    record: {
      id: recordId,
      type: scenario.recordType,
      intent: scenario.intent,
      field: scenario.field,
      value: answer,
      route: scenario.route,
    },
  };
}

export function completeDemo(run) {
  if (run?.phase !== 'recorded') return run;
  return { ...run, phase: 'complete', followUp: getDemoScenario(run.scenarioId).followUp };
}

export function demoWorkflow(run) {
  return [
    { title: 'Message received', detail: run ? 'Customer message captured' : 'Waiting for a message', status: run ? 'done' : 'active' },
    { title: 'Intent identified', detail: run ? getDemoScenario(run.scenarioId).intent : 'Identify customer needs', status: run ? 'done' : 'pending' },
    { title: 'Demo record created', detail: run?.record ? run.record.type + ' · ' + run.record.id : 'Collect a preference', status: run?.record ? 'done' : run ? 'active' : 'pending' },
    { title: 'Follow-up prepared', detail: run?.phase === 'complete' ? 'Draft ready for review' : run?.record ? 'Preparing a draft…' : 'Route to the right team', status: run?.phase === 'complete' ? 'done' : run?.record ? 'active' : 'pending' },
  ];
}
