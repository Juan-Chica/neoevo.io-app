import test from 'node:test';
import assert from 'node:assert/strict';
import { OFFICE_TOUR, OFFICE_WELCOME_KEY, tourStepAt, nextTourIndex, tourPreviewSessions, welcomeWasSeen, rememberOfficeWelcome } from '../src/Components/office/officeTour.js';
import { VIEWS } from '../src/Components/office/officeNavigation.js';
import { createOfficeSessions } from '../src/Components/office/officeSessions.js';

test('tour visits six distinct existing camera destinations; navigation respects bounds', () => {
  assert.deepEqual(OFFICE_TOUR.map(step => step.view), ['left','center','right','showroom','shelf','phone']);
  assert.equal(new Set(OFFICE_TOUR.map(step => step.id)).size, 6);
  OFFICE_TOUR.forEach((step, index) => {
    assert.ok(VIEWS[step.view]);
    assert.equal(tourStepAt(index), step);
    assert.equal(nextTourIndex(index, 1), index < 5 ? index + 1 : null);
    assert.equal(nextTourIndex(index, -1), index > 0 ? index - 1 : null);
  });
  for (const invalid of [null, -1, 6, 1.4, '0', undefined]) assert.equal(tourStepAt(invalid), null);
});

test('welcome is once per tab session, with safe storage failure', () => {
  const values = new Map();
  const storage = { getItem: key => values.get(key), setItem: (key, value) => values.set(key, value) };
  assert.equal(welcomeWasSeen(storage), false);
  rememberOfficeWelcome(storage);
  assert.equal(values.get(OFFICE_WELCOME_KEY), 'yes');
  assert.equal(welcomeWasSeen(storage), true);
  const blocked = { getItem(){throw Error('blocked');}, setItem(){throw Error('blocked');} };
  assert.equal(welcomeWasSeen(blocked), false);
  assert.doesNotThrow(() => rememberOfficeWelcome(blocked));
});

test('preview leaves all existing monitor sessions and dashboard data unchanged', () => {
  const sessions = createOfficeSessions();
  sessions.left = {...sessions.left, section:'Services', scroll:{Services:99,Home:80}};
  sessions.center = {...sessions.center, section:'Booking', scroll:{Booking:35,Dashboard:20}, dashboard:{...sessions.center.dashboard, selectedId:'SAMPLE-005',filter:'appointment'}};
  sessions.right = {...sessions.right, section:'Contact', scroll:{Contact:10,Demo:45}};
  const saved = JSON.stringify(sessions);
  for (const step of OFFICE_TOUR) {
    const preview = tourPreviewSessions(sessions,step);
    if (!step.section) {assert.equal(preview,sessions);continue;}
    assert.equal(preview[step.view].section,step.section);
    assert.equal(preview[step.view].scroll[step.section],0);
    assert.equal(preview[step.view].tourPreview,true);
    for (const key of Object.keys(sessions)) if(key!==step.view) assert.equal(preview[key],sessions[key]);
    if(step.view==='center'){
      assert.equal(preview.center.dashboard.selectedId,null);
      assert.equal(preview.center.dashboard.filter,'all');
      assert.equal(preview.center.dashboard.records,sessions.center.dashboard.records);
    }
  }
  assert.equal(JSON.stringify(sessions),saved);
});
