import { completeDemo, recordDemo } from './automationDemo.js';
import { captureAutomationRecord, createBusinessDemo, dashboardAction, nextAutomationId } from './businessDemo.js';

export function createOfficeSessions(destination) {
  const sessions = Object.fromEntries(['left', 'center', 'right'].map(id => [id, { section: 'Home', scroll: {}, draft: {} }]));
  sessions.center.dashboard = createBusinessDemo();
  sessions.right.automation = null;
  if(destination?.section&&sessions[destination.view])sessions[destination.view].section=destination.section;
  return sessions;
}

// Central, functional updates keep the two monitor applications synchronized.
// The right conversation may be reset; completed records remain in the dashboard.
export function updateOfficeSession(sessions, id, patch) {
  if (!sessions[id]) return sessions;
  if (id === 'center') {
    const { dashboardAction: action, ...fields } = patch;
    return {
      ...sessions,
      center: { ...sessions.center, ...fields, dashboard: action ? dashboardAction(sessions.center.dashboard, action) : sessions.center.dashboard },
    };
  }
  if (id !== 'right' || !Object.hasOwn(patch, 'automation')) {
    return { ...sessions, [id]: { ...sessions[id], ...patch } };
  }

  const previous = sessions.right.automation;
  const { automation, ...fields } = patch;
  if (automation == null) return { ...sessions, right: { ...sessions.right, ...fields, automation: null } };
  if (automation.phase === 'qualifying' && !previous) {
    return { ...sessions, right: { ...sessions.right, ...fields, automation } };
  }
  if (automation.phase !== 'recorded' || previous?.phase !== 'qualifying') return sessions;
  // Do not trust the caller's temporary identifier; allocate exactly one record
  // from the shared sequence inside the same state update as the conversation.
  const run = recordDemo(previous, automation.answer, nextAutomationId(sessions.center.dashboard));
  if (run === previous) return sessions;
  return {
    ...sessions,
    right: { ...sessions.right, ...fields, automation: run },
    center: { ...sessions.center, dashboard: captureAutomationRecord(sessions.center.dashboard, run, completeDemo(run).followUp) },
  };
}

export function finishOfficeAutomation(sessions, recordId) {
  const run = sessions.right.automation;
  if (run?.phase !== 'recorded' || run.record.id !== recordId) return sessions;
  return { ...sessions, right: { ...sessions.right, automation: completeDemo(run) } };
}
