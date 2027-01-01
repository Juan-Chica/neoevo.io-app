import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PerspectiveCamera, Vector3 } from 'three';
import { VIEWS, cameraPath, resolveView } from '../src/Components/office/officeNavigation.js';
import { SHOWROOM, showroomLogicalWidth } from '../src/Components/office/showroomGeometry.js';

test('showroom screen sits above the measured sofa and in front of wall trim',()=>{
 assert.ok(SHOWROOM.position[1]-SHOWROOM.frameHeight/2>1.437);
 assert.ok(SHOWROOM.position[0]-.055>-6.580);
 assert.ok(SHOWROOM.position[1]+SHOWROOM.frameHeight/2<5.47);
 assert.ok(SHOWROOM.htmlSurface>SHOWROOM.surface);
 assert.ok(Math.abs(SHOWROOM.width/SHOWROOM.height-16/9)<1e-9);
});

const sizes = [
 {width:1440,height:680,top:0},
 {width:1024,height:548,top:0},
 {width:390,height:584,top:0},
 {width:360,height:330,top:0},
 {width:844,height:232,top:52},
 {width:1920,height:350,top:0},
];

test('camera fit keeps the full showroom frame inside desktop, narrow and landscape viewports',()=>{
 for(const size of sizes){
  const aspect=size.width/size.height,view=resolveView('showroom',aspect,size);
  const c=new PerspectiveCamera(view.fov,aspect,.05,60);
  c.position.set(...view.position);c.lookAt(new Vector3(...view.target));c.updateMatrixWorld();
  for(const y of [-SHOWROOM.frameHeight/2,SHOWROOM.frameHeight/2]){
   for(const horizontal of [-SHOWROOM.frameWidth/2,SHOWROOM.frameWidth/2]){
    const corner=new Vector3(SHOWROOM.position[0]+SHOWROOM.surface,SHOWROOM.position[1]+y,SHOWROOM.position[2]+horizontal).project(c);
    assert.ok(Math.abs(corner.x)<.97,JSON.stringify({size,corner}));
    assert.ok(Math.abs(corner.y)<.92,JSON.stringify({size,corner}));
    assert.ok(corner.z<1&&corner.z>-1);
   }
  }
  const width=showroomLogicalWidth(size.width,size.height,view.fov);
  assert.ok(Number.isFinite(width)&&width>=300&&width<=900);
 }
});

test('showroom camera rails connect smoothly to all existing destinations',()=>{
 for(const view of Object.values(VIEWS)){
  for(const [start,end] of [[view.position,VIEWS.showroom.position],[VIEWS.showroom.position,view.position]]){
   const path=cameraPath(new Vector3(...start),end);
   for(let i=0;i<=20;i++)assert.ok(path.getPointAt(i/20).toArray().every(Number.isFinite));
   assert.ok(path.getPointAt(1).distanceTo(new Vector3(...end))<1e-6);
  }
 }
});
