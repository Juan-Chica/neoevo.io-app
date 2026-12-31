import test from 'node:test';
import assert from 'node:assert/strict';
import { officeDestination, accessibleSection, wantsAccessibleView } from '../src/Components/office/officeHomeRoute.js';
import { createOfficeSessions } from '../src/Components/office/officeSessions.js';
import { VIEWS } from '../src/Components/office/officeNavigation.js';

test('legacy homepage anchors resolve to existing 3D destinations and accessible sections',()=>{
  const expected={
    services:{view:'left',section:'Services'},
    offers:{view:'left',section:'Packages'},
    work:{view:'showroom'},
    about:{view:'shelf',item:'logo'},
    contact:{view:'center',section:'Contact'},
    booking:{view:'center',section:'Booking'},
    dashboard:{view:'center',section:'Dashboard'},
    automation:{view:'right',section:'Demo'},
    phone:{view:'phone'},
  };
  for(const [name,destination] of Object.entries(expected)){
    assert.deepEqual(officeDestination('#'+name),destination);
    assert.ok(VIEWS[destination.view]);
    assert.ok(accessibleSection('#'+name));
    if(destination.section)assert.equal(createOfficeSessions(destination)[destination.view].section,destination.section);
  }
  assert.deepEqual(officeDestination('#PACKAGES'),expected.offers);
  assert.equal(accessibleSection('#packages'),'offers');
  assert.equal(officeDestination(''),null);
  assert.equal(officeDestination('#unknown'),null);
  assert.equal(officeDestination('#constructor'),null);
  assert.equal(accessibleSection('#__proto__'),null);
});
test('office is default; explicitly choosing 3D overrides a saved accessible preference',()=>{
  assert.equal(wantsAccessibleView('',null),false);
  assert.equal(wantsAccessibleView('', '2d'),true);
  assert.equal(wantsAccessibleView('?mode=2d&quality=high','3d'),true);
  assert.equal(wantsAccessibleView('?mode=3d&quality=low','2d'),false);
  assert.equal(wantsAccessibleView('?quality=low','2d'),true);
});
test('deep-linked booking or contact does not populate demo records or submit anything',()=>{
  const sessions=createOfficeSessions(officeDestination('#booking'));
  assert.equal(sessions.center.section,'Booking');
  assert.equal(sessions.center.dashboard.records.length,6);
  assert.equal(sessions.center.booking,undefined);
  assert.deepEqual(sessions.center.draft,{});
  assert.equal(sessions.right.automation,null);
  assert.equal(createOfficeSessions(officeDestination('#contact')).center.section,'Contact');
});
