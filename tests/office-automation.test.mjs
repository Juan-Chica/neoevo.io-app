import { test } from 'node:test';
import assert from 'node:assert/strict';
import { classifyDemoMessage, completeDemo, demoScenarios, demoWorkflow, MAX_DEMO_MESSAGE, recordDemo, startDemo } from '../src/Components/office/automationDemo.js';

test('every sample creates the appropriate fictional record and follows all four steps', () => {
  for (const scenario of demoScenarios) {
    const start = startDemo(scenario.message, scenario.id);
    assert.equal(start.scenarioId, scenario.id);
    assert.equal(start.phase, 'qualifying');
    assert.deepEqual(demoWorkflow(start).map(step => step.status), ['done', 'done', 'active', 'pending']);
    const recorded = recordDemo(start, scenario.choices[0]);
    assert.equal(recorded.phase, 'recorded');
    assert.equal(recorded.record.type, scenario.recordType);
    assert.equal(recorded.record.value, scenario.choices[0]);
    assert.equal(recorded.record.route, scenario.route);
    assert.equal(recorded.record.id, 'DEMO-001');
    assert.deepEqual(demoWorkflow(recorded).map(step => step.status), ['done', 'done', 'done', 'active']);
    const done = completeDemo(recorded);
    assert.equal(done.phase, 'complete');
    assert.equal(done.followUp, scenario.followUp);
    assert.equal(demoWorkflow(done).filter(step => step.status === 'done').length, 4);
    assert.equal(start.phase, 'qualifying');
    assert.equal(recorded.phase, 'recorded');
  }
});

test('typed fictional inquiries route deterministically with a general fallback', () => {
  assert.equal(classifyDemoMessage('Can I book an appointment for a website?'), 'appointment');
  assert.equal(classifyDemoMessage('My website is broken'), 'support');
  assert.equal(classifyDemoMessage('I want a quote for a new website'), 'website');
  const general = startDemo('Can you tell me about your business?');
  assert.equal(general.scenarioId, 'general');
  assert.equal(completeDemo(recordDemo(general, 'Automation')).record.route, 'Business inquiry queue');
});

test('empty and overlong messages and invalid or duplicate workflow steps are handled', () => {
  assert.equal(startDemo('  '), null);
  assert.equal(startDemo('x'.repeat(500)).message.length, MAX_DEMO_MESSAGE);
  assert.deepEqual(demoWorkflow(null).map(step => step.status), ['active', 'pending', 'pending', 'pending']);
  const started = startDemo('I need a website');
  assert.equal(recordDemo(started, 'invalid choice'), started);
  assert.equal(completeDemo(started), started);
  const recorded = recordDemo(started, 'Next month');
  assert.equal(recordDemo(recorded, 'This week'), recorded);
  const completed = completeDemo(recorded);
  assert.equal(completeDemo(completed), completed);
});

test('appointment simulation produces a request and never represents a reserved or confirmed booking', () => {
  const simulated = completeDemo(recordDemo(startDemo('Schedule an appointment'), 'Morning'));
  assert.equal(simulated.record.type, 'Appointment request');
  assert.match(simulated.followUp, /check actual availability before confirming/);
  assert.equal('booking_id' in simulated.record, false);
  assert.equal('email' in simulated.record, false);
});
