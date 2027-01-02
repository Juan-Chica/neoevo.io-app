import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {AnimationMixer,Vector3} from 'three';
import {WELCOME,WAYPOINTS,GUIDE_SECONDS,JOURNEY_SECONDS,guidePose} from '../src/Components/office/lobbyJourney.js';
import {RECEPTION_TOPICS,receptionDestination} from '../src/Components/office/receptionist.js';
import {createOfficeSessions} from '../src/Components/office/officeSessions.js';

test('EVO waits for the guide gesture, clears the desk and opens doors before arrival',()=>{
 assert.deepEqual(guidePose(0).position,WELCOME);
 assert.equal(guidePose(0).walking,false);
 assert.equal(guidePose(0).door,0);
 assert.equal(guidePose(GUIDE_SECONDS+.1).walking,true);
 for(let t=GUIDE_SECONDS;t<JOURNEY_SECONDS;t+=.02){
  const p=guidePose(t);
  // Desk ends at x=.44 and z=-.57. Stay behind it or to its right.
  assert.ok(p.position[2]<=-1.15||p.position[0]>1);
  if(p.position[2]<-2)assert.equal(p.door,1);
 }
 assert.deepEqual(guidePose(JOURNEY_SECONDS).position,WAYPOINTS.at(-1));
 assert.equal(guidePose(JOURNEY_SECONDS).done,true);
 assert.equal(guidePose(JOURNEY_SECONDS).walking,false);
});
test('all receptionist destinations initialize the existing office sessions',()=>{
 for(const topic of RECEPTION_TOPICS){
  const dest=receptionDestination(topic.id);
  assert.ok(dest);
  if(dest.section)assert.equal(createOfficeSessions(dest)[dest.view].section,dest.section);
 }
 assert.equal(receptionDestination('nonexistent'),null);
 assert.equal(receptionDestination('contact','secondary').view,'phone');
});
test('approved GLBs contain doors, markers and playable animation clips',async()=>{
 const load=async name=>{
  const b=fs.readFileSync(new URL('../public/models/evo/'+name+'.glb',import.meta.url));
  return new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');
 };
 const room=await load('reception-lobby'),robot=await load('evo-animated');
 for(const name of ['Door_Left','Door_Right','Visitor_Start','EVO_Welcome','Office_Threshold'])assert.ok(room.scene.getObjectByName(name));
 const origin=room.scene.getObjectByName('EVO_Welcome').getWorldPosition(new Vector3());
 assert.ok(origin.distanceTo(new Vector3(...WELCOME))<.001);
 const mixer=new AnimationMixer(robot.scene);
 for(const name of ['Idle','Greeting','Think','Talk','Listen','Guide','Walk','TalkGesture','FaceTalk']){
  const clip=robot.animations.find(c=>c.name===name);
  assert.ok(clip?.duration>0);
  const action=mixer.clipAction(clip);action.play();mixer.update(.25);action.stop();
 }
});
