import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startDemo, recordDemo } from '../src/Components/office/automationDemo.js';
import { createBusinessDemo, dashboardAction, dashboardSummary, filteredRecords } from '../src/Components/office/businessDemo.js';
import { createOfficeSessions, finishOfficeAutomation, updateOfficeSession } from '../src/Components/office/officeSessions.js';

const start = (state, message, scenario) => updateOfficeSession(state, 'right', { automation: startDemo(message, scenario) });
const answer = (state, choice) => updateOfficeSession(state, 'right', { automation: recordDemo(state.right.automation, choice) });
const change = (state, action) => updateOfficeSession(state, 'center', { dashboardAction: action });
const reset = state => updateOfficeSession(state, 'right', { automation: null });

test('seeded business dashboard derives its metrics and pipeline from actual fictional records', () => {
  const dashboard = createBusinessDemo();
  const summary = dashboardSummary(dashboard.records);
  assert.deepEqual([summary.openLeads, summary.appointments, summary.support, summary.automationCount], [3, 1, 1, 0]);
  assert.deepEqual(summary.pipeline.map(item => item.count), [1, 1, 1, 1]);
  assert.equal(dashboard.records.length, 6);
  assert.equal(new Set(dashboard.records.map(record => record.id)).size, 6);
});

test('right monitor qualification atomically captures one dashboard record, with a matching ID and original message', () => {
  const initial = createOfficeSessions();
  const qualifying = start(initial, 'I want a new website', 'website');
  assert.equal(qualifying.center.dashboard.records.length, 6);
  const captured = answer(qualifying, 'Next month');
  assert.equal(captured.right.automation.record.id, 'DEMO-001');
  assert.equal(captured.center.dashboard.records.length, 7);
  const newRecord = captured.center.dashboard.records[0];
  assert.equal(newRecord.id, 'DEMO-001');
  assert.equal(newRecord.type, 'Sales lead');
  assert.equal(newRecord.source, 'AI automation');
  assert.equal(newRecord.message, 'I want a new website');
  assert.equal(newRecord.value, 'Next month');
  assert.equal(newRecord.status, 'New');
  assert.match(newRecord.followUp, /specialist/);
  const duplicate = updateOfficeSession(captured, 'right', { automation: recordDemo(qualifying.right.automation, 'Next month') });
  assert.equal(duplicate, captured);
  const finished = finishOfficeAutomation(captured, 'DEMO-001');
  assert.equal(finished.right.automation.phase, 'complete');
  assert.equal(finished.center.dashboard.records.length, 7);
  assert.equal(finishOfficeAutomation(finished, 'DEMO-001'), finished);
  assert.equal(initial.center.dashboard.records.length, 6);
});

test('resets preserve shared records, allocate unique IDs and cannot complete a later conversation by mistake', () => {
  let state = answer(start(createOfficeSessions(), 'I need a website', 'website'), 'This week');
  state = reset(state);
  state = answer(start(state, 'I want an appointment', 'appointment'), 'Morning');
  assert.equal(state.right.automation.record.id, 'DEMO-002');
  assert.equal(finishOfficeAutomation(state, 'DEMO-001'), state);
  state = finishOfficeAutomation(state, 'DEMO-002');
  state = reset(state);
  state = answer(start(state, 'My website is broken', 'support'), 'Website issue');
  assert.equal(state.right.automation.record.id, 'DEMO-003');
  assert.deepEqual(state.center.dashboard.records.slice(0, 3).map(record => record.id), ['DEMO-003','DEMO-002','DEMO-001']);
  assert.deepEqual(state.center.dashboard.records.slice(0, 3).map(record => record.type), ['Support ticket','Appointment request','Sales lead']);
  assert.equal(state.center.dashboard.records[1].value, 'Morning');
  assert.match(state.center.dashboard.records[1].followUp, /check actual availability/);
  assert.equal(dashboardSummary(state.center.dashboard.records).automationCount, 3);
});

test('selecting, filtering, and changing a lead status updates actual metrics without affecting the conversation', () => {
  let state = answer(start(createOfficeSessions(), 'New website'), 'Next month');
  state = finishOfficeAutomation(state, 'DEMO-001');
  state = change(state, { type: 'select', id: 'DEMO-001' });
  assert.equal(state.center.dashboard.selectedId, 'DEMO-001');
  state = change(state, { type: 'status', id: 'DEMO-001', status: 'Contacted' });
  assert.deepEqual(dashboardSummary(state.center.dashboard.records).pipeline.map(item => item.count), [1,2,1,1]);
  state = change(state, { type: 'status', id: 'DEMO-001', status: 'Closed' });
  assert.equal(dashboardSummary(state.center.dashboard.records).openLeads, 3);
  assert.equal(state.right.automation.record.id, 'DEMO-001');
  state = change(state, { type: 'filter', id: 'appointment' });
  assert.equal(state.center.dashboard.selectedId, null);
  assert.equal(filteredRecords(state.center.dashboard).length, 1);
  assert.equal(filteredRecords(state.center.dashboard)[0].type, 'Appointment request');
  assert.equal(dashboardAction(state.center.dashboard,{type:'status',id:'SAMPLE-005',status:'Closed'}),state.center.dashboard);
});

test('appointment and support status changes remain simulated and real booking state is isolated', () => {
  let state = createOfficeSessions();
  const booking = { draft: { service_id: 'example' }, step: 'schedule' };
  state = updateOfficeSession(state, 'center', { section: 'Booking', booking });
  state = answer(start(state, 'Schedule an appointment'), 'Afternoon');
  state = change(state, { type: 'status', id: 'DEMO-001', status: 'Resolved' });
  assert.equal(dashboardSummary(state.center.dashboard.records).appointments, 1);
  assert.equal(state.center.booking, booking);
  assert.equal(state.center.section, 'Booking');
  state = updateOfficeSession(state, 'center', { section: 'Dashboard', dashboardAction: { type: 'select', id: 'DEMO-001' } });
  assert.equal(state.center.dashboard.selectedId, 'DEMO-001');
  assert.equal(state.center.booking, booking);
  state = reset(state);
  assert.equal(state.center.dashboard.records.length, 7);
  assert.equal(state.right.automation, null);
});
