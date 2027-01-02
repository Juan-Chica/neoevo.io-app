import test from 'node:test';
import assert from 'node:assert/strict';
import {PerspectiveCamera,Vector3} from 'three';
import {RECEPTION_TOPICS,receptionTopic,receptionDestination} from '../src/Components/office/receptionist.js';
import {receptionDisplay} from '../src/Components/office/receptionGeometry.js';
import {OFFICE_EVO_HEIGHT,OFFICE_EVO_SCALE,officeGuideRoute} from '../src/Components/office/officeEvoJourney.js';
import {VIEWS,resolveView,cameraPath} from '../src/Components/office/officeNavigation.js';
import {createOfficeSessions,updateOfficeSession} from '../src/Components/office/officeSessions.js';
import {allowedEvent} from '../src/Components/analytics/analyticsModel.js';

test('EVO offers only curated topics with explicit, known in-office destinations',()=>{
  const expected={
    websites:{view:'left',section:'Services'},
    systems:{view:'center',section:'Dashboard'},
    automation:{view:'right',section:'Demo'},
    packages:{view:'left',section:'Packages'},
    portfolio:{view:'showroom'},
    about:{view:'shelf',item:'logo'},
    booking:{view:'center',section:'Booking'},
    contact:{view:'center',section:'Contact'},
  };
  assert.deepEqual(RECEPTION_TOPICS.map(t=>t.id),Object.keys(expected));
  for(const topic of RECEPTION_TOPICS){
    assert.ok(topic.label&&topic.message&&topic.action);
    assert.deepEqual(receptionDestination(topic.id),expected[topic.id]);
    assert.ok(VIEWS[expected[topic.id].view]);
    assert.equal(receptionTopic(topic.id),topic);
  }
  assert.deepEqual(receptionDestination('contact','secondary'),{view:'phone'});
  assert.equal(receptionDestination('booking','secondary'),null);
  assert.equal(receptionDestination('unknown'),null);
  assert.equal(receptionDestination('__proto__'),null);
  assert.equal(receptionDestination('contact','https://example.com'),null);
  assert.equal(receptionTopic(null),null);
});

test('reception destinations preserve booking and contact drafts and demo data',()=>{
  const original=createOfficeSessions();
  original.center.draft={name:'Draft',email:'draft@example.test'};
  original.center.booking={service:'existing'};
  original.right.automation={phase:'qualifying'};
  const stored=JSON.stringify(original);
  for(const topic of RECEPTION_TOPICS){
    const dest=receptionDestination(topic.id);
    if(!dest.section)continue;
    const next=updateOfficeSession(original,dest.view,{section:dest.section,scroll:{...original[dest.view].scroll,[dest.section]:0}});
    assert.equal(next[dest.view].section,dest.section);
    assert.deepEqual(next.center.draft,original.center.draft);
    assert.deepEqual(next.center.booking,original.center.booking);
    assert.equal(next.center.dashboard.records,original.center.dashboard.records);
    assert.equal(next.right.automation,original.right.automation);
  }
  assert.equal(JSON.stringify(original),stored);
  assert.equal(allowedEvent('office','location','reception'),false);
  assert.equal(allowedEvent('office','engagement','evo_conversation'),false);
});

const sizes=[
  {width:1440,height:680,top:0},
  {width:1024,height:420,top:0},
  {width:390,height:450,top:0},
  {width:360,height:250,top:0},
  {width:844,height:232,top:52},
];
test('the reception camera frames EVO at every parking position and reserves conversation panel space',()=>{
  for(const size of sizes){
    const aspect=size.width/size.height;
    const compact=receptionDisplay(size.width,size.height+220).compact;
    for(const target of ['overview','left','center','right','phone','showroom','shelf','reception']){
      const park=officeGuideRoute(target).at(-1);
      const view=resolveView('reception',aspect,{...size,evoPosition:park,compact});
      const camera=new PerspectiveCamera(view.fov,aspect,.05,60);
      camera.position.set(...view.position);camera.lookAt(new Vector3(...view.target));camera.updateMatrixWorld();
      for(const h of [0,OFFICE_EVO_HEIGHT])for(const w of [-.38*OFFICE_EVO_SCALE,.38*OFFICE_EVO_SCALE])for(const depth of [-.35,.35]){
        const point=new Vector3(park[0]+w,h,park[2]+depth).project(camera);
        assert.ok(Math.abs(point.x)<.98&&Math.abs(point.y)<.98&&point.z<1&&point.z>-1,JSON.stringify({target,size,point}));
        if(!compact)assert.ok(point.x>-.28,'EVO must remain clear of the left chat panel');
      }
    }
  }
  assert.equal(receptionDisplay(1440,900).compact,false);
  assert.equal(receptionDisplay(360,800).compact,true);
  assert.equal(receptionDisplay(844,540).compact,true);
});
test('camera rails connect reception to every existing destination',()=>{
  for(const view of Object.values(VIEWS)){
    for(const [start,end] of [[view.position,VIEWS.reception.position],[VIEWS.reception.position,view.position]]){
      const path=cameraPath(new Vector3(...start),end);
      for(let i=0;i<=20;i++)assert.ok(path.getPointAt(i/20).toArray().every(Number.isFinite));
      assert.ok(path.getPointAt(1).distanceTo(new Vector3(...end))<1e-6);
    }
  }
});
