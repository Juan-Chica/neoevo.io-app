import test from 'node:test';
import assert from 'node:assert/strict';
import {EVO_OFFICE_START,OFFICE_EVO_SCALE,officeGuideRoute,officeGuidePose,officeGuideDuration} from '../src/Components/office/officeEvoJourney.js';
import {RECEPTION_TOPICS,receptionDestination} from '../src/Components/office/receptionist.js';

const views=['overview',...new Set(RECEPTION_TOPICS.map(topic=>receptionDestination(topic.id).view)),'phone','reception'];
test('EVO appears at an interior entry and walks to each supported destination',()=>{
 for(const view of views){
  const duration=officeGuideDuration(view),route=officeGuideRoute(view);
  assert.deepEqual(officeGuidePose(view,0).position,EVO_OFFICE_START);
  assert.ok(duration>1&&duration<10,view);
  assert.equal(officeGuidePose(view,.1).walking,true);
  assert.equal(officeGuidePose(view,duration-.05).done,false);
  const final=officeGuidePose(view,duration);
  assert.deepEqual(final.position,route.at(-1));
  assert.equal(final.yaw,0);
  assert.equal(final.walking,false);
  assert.equal(final.done,true);
 }
});
test('the animated path avoids the measured desk, chair and coffee table footprints',()=>{
 const obstacles=[
  [.332,5.062,-2.515,-.785],
  [1.812,3.588,-1.543,.243],
  [-3.985,-1.317,-1.860,-.342],
  [-4.498,-1.903,-5.740,-5.086],
 ];
 const robotRadius=.38*OFFICE_EVO_SCALE;
 for(const view of views){
  for(let t=0;t<officeGuideDuration(view);t+=.02){
   const [x,y,z]=officeGuidePose(view,t).position;
   assert.equal(y,0);
   for(const [minX,maxX,minZ,maxZ] of obstacles){
    assert.ok(x<minX-robotRadius||x>maxX+robotRadius||z<minZ-robotRadius||z>maxZ+robotRadius,view+' collision: '+x+','+z);
   }
  }
 }
});
