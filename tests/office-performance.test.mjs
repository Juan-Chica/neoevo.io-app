import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import { cameraProgress,dprForDevice,reducedDpr,needsQualityReduction } from '../src/Components/office/renderQuality.js';

test('cinematic camera progresses by elapsed time, including dropped frames and reduced motion',()=>{
  assert.equal(cameraProgress(1000,1000,2),0);
  assert.equal(cameraProgress(1000,2000,2),.5);
  assert.equal(cameraProgress(1000,6000,2),1);
  assert.equal(cameraProgress(1000,900,2),0);
  assert.equal(cameraProgress(1000,1000,0),1);
});
test('adaptive resolution keeps quality caps and responds to slow frames but not healthy motion',()=>{
  assert.equal(dprForDevice({deviceDpr:3,narrow:true,mode:'auto'}),1.25);
  assert.equal(dprForDevice({deviceDpr:3,narrow:false,mode:'high'}),2);
  assert.equal(dprForDevice({deviceDpr:3,mode:'low'}),1);
  assert.equal(dprForDevice({deviceDpr:1,budget:.75}),.75);
  assert.equal(reducedDpr(1.75),1.5);assert.equal(reducedDpr(1),.75);assert.equal(reducedDpr(.75),.75);
  assert.equal(needsQualityReduction(Array(30).fill(16.7)),false);
  assert.equal(needsQualityReduction([500,500,500]),true);
  assert.equal(needsQualityReduction(Array(10).fill(90)),true);
  assert.equal(needsQualityReduction([500,16,16]),false);
});
function readModel(file){
 const bytes=fs.readFileSync(file),length=bytes.readUInt32LE(12),json=JSON.parse(bytes.subarray(20,20+length)),bin=bytes.subarray(28+length);
 const prim=json.meshes[0].primitives[0];
 const triangles=json.accessors[prim.indices].count/3;
 const bounds=json.accessors[prim.attributes.POSITION];
 const imageHashes=json.images.map(image=>{
  const v=json.bufferViews[image.bufferView];return createHash('sha256').update(bin.subarray(v.byteOffset||0,(v.byteOffset||0)+v.byteLength)).digest('hex');
 });
 return {bytes:bytes.length,triangles,bounds,imageHashes,materials:json.materials,textures:json.textures};
}
test('mobile LODs preserve original texture bytes, materials and furniture bounds while reducing geometry and transfer',()=>{
 const names=['office-chair.glb','office-sofa.glb','neoevo-coffee-table.glb','neoevo-large-plant.glb'];
 let originalBytes=0,newBytes=0,originalTriangles=0,newTriangles=0;
 for(const name of names){
  const prev=readModel(path.join('public/models/stage5/mobile',name));
  const next=readModel(path.join('public/models/stage19-furniture/mobile',name));
  assert.deepEqual(next.imageHashes,prev.imageHashes,name);
  assert.deepEqual(next.materials,prev.materials,name);
  assert.deepEqual(next.textures,prev.textures,name);
  const extent=Math.max(...prev.bounds.max.map((n,i)=>n-prev.bounds.min[i]));
  for(const f of ['min','max'])for(let i=0;i<3;i++)assert.ok(Math.abs(prev.bounds[f][i]-next.bounds[f][i])<extent*.002,name+' bounds');
  assert.ok(next.bytes<prev.bytes&&next.triangles<prev.triangles,name);
  originalBytes+=prev.bytes;newBytes+=next.bytes;originalTriangles+=prev.triangles;newTriangles+=next.triangles;
 }
 assert.ok(newBytes<originalBytes*.65);
 assert.ok(newTriangles<originalTriangles*.56);
});
