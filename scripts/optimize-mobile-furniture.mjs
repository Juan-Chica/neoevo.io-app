// Rebuild the mobile-only LODs from the approved, texture-compressed originals.
// Meshoptimizer preserves seams and weights normals/UVs. Draco retains the existing
// GLB compression format; every original embedded WebP/material is copied verbatim.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import draco from 'draco3d';
import { MeshoptSimplifier as simplifier } from 'three/addons/libs/meshopt_simplifier.module.js';
const root = 'public/models';
const source = path.join(root, 'stage5/mobile');
const destination = path.join(root, 'stage19-furniture/mobile');
const ratios = { 'office-chair.glb': .45, 'office-sofa.glb': .50, 'neoevo-coffee-table.glb': .55, 'neoevo-large-plant.glb': .65 };
await simplifier.ready;
const dec = await draco.createDecoderModule({});
const enc = await draco.createEncoderModule({});
fs.mkdirSync(destination, { recursive: true });
function readGlb(file) {
  const buf=fs.readFileSync(file), len=buf.readUInt32LE(12);
  assert.equal(buf.readUInt32LE(0),0x46546c67);
  return {json:JSON.parse(buf.subarray(20,20+len)),bin:buf.subarray(28+len)};
}
const components = {SCALAR:1,VEC2:2,VEC3:3,VEC4:4};
function decode(data, attributes, accessors) {
  const decoder=new dec.Decoder(), input=new dec.DecoderBuffer(), mesh=new dec.Mesh();
  input.Init(new Int8Array(data),data.length);
  assert.ok(decoder.DecodeBufferToMesh(input,mesh).ok());
  const indices=new Uint32Array(mesh.num_faces()*3), face=new dec.DracoInt32Array();
  for(let i=0;i<mesh.num_faces();i++) {
    decoder.GetFaceFromMesh(mesh,i,face);
    for(let k=0;k<3;k++)indices[i*3+k]=face.GetValue(k);
  }
  const values={};
  for(const [name,id] of Object.entries(attributes)) {
    const attr=decoder.GetAttributeByUniqueId(mesh,id), arr=new dec.DracoFloat32Array();
    const stride=components[accessors[name].type];
    assert.equal(attr.num_components(),stride);
    decoder.GetAttributeFloatForAllPoints(mesh,attr,arr);
    const floats=new Float32Array(arr.size());for(let i=0;i<floats.length;i++)floats[i]=arr.GetValue(i);
    values[name]={floats,stride};dec.destroy(arr);
  }
  dec.destroy(face);dec.destroy(mesh);dec.destroy(input);dec.destroy(decoder);
  return {indices,values};
}
const semantic = {POSITION:'POSITION',NORMAL:'NORMAL',TEXCOORD_0:'TEX_COORD',TEXCOORD_1:'TEX_COORD',COLOR_0:'COLOR'};
const quantization = {POSITION:14,NORMAL:10,TEX_COORD:13,COLOR:8};
function extent(array,stride){
  const min=Array(stride).fill(Infinity),max=Array(stride).fill(-Infinity);
  for(let i=0;i<array.length;i++) {const d=i%stride;min[d]=Math.min(min[d],array[i]);max[d]=Math.max(max[d],array[i]);}
  return {min,max};
}
const padded = (b,fill=0)=>b.length%4?Buffer.concat([b,Buffer.alloc(4-b.length%4,fill)]):b;
for(const [name,ratio] of Object.entries(ratios)){
  const {json,bin}=readGlb(path.join(source,name));
  assert.equal(json.meshes.length,1);assert.equal(json.meshes[0].primitives.length,1);
  const p=json.meshes[0].primitives[0], ext=p.extensions.KHR_draco_mesh_compression;
  const accessorMap=Object.fromEntries(Object.entries(p.attributes).map(([k,i])=>[k,json.accessors[i]]));
  const viewData=i=>{const v=json.bufferViews[i];return bin.subarray(v.byteOffset||0,(v.byteOffset||0)+v.byteLength);};
  const {indices,values}=decode(viewData(ext.bufferView),ext.attributes,accessorMap);
  const pos=values.POSITION.floats,n=pos.length/3;
  const attrs=Object.entries(values).filter(([k])=>k!=='POSITION');
  const stride=attrs.reduce((s,[,v])=>s+v.stride,0), weights=attrs.flatMap(([k,v])=>Array(v.stride).fill(k==='NORMAL'?.35:1));
  const interleaved=new Float32Array(n*stride);
  const {min,max}=extent(pos,3), locks=new Uint8Array(n);
  for(let i=0;i<n;i++){
    let offset=i*stride;
    for(const [,a] of attrs){interleaved.set(a.floats.subarray(i*a.stride,(i+1)*a.stride),offset);offset+=a.stride;}
    for(let d=0;d<3;d++)if(pos[i*3+d]===min[d]||pos[i*3+d]===max[d])locks[i]=1;
  }
  const [reduced,error]=simplifier.simplifyWithAttributes(indices,pos,3,interleaved,stride,weights,locks,Math.floor(indices.length/3*ratio)*3,.004,['LockBorder']);
  const [remap,count]=simplifier.compactMesh(reduced);
  assert.ok(count>0 && reduced.length<indices.length, name);
  const builder=new enc.MeshBuilder(), mesh=new enc.Mesh(), encoder=new enc.Encoder(), output=new enc.DracoInt8Array();
  builder.AddFacesToMesh(mesh,reduced.length/3,reduced);
  const newIds={};
  for(const [k,{floats,stride:s}] of Object.entries(values)){
    assert.ok(semantic[k],k);
    const compact=new Float32Array(count*s);
    for(let i=0;i<n;i++)if(remap[i]<count)compact.set(floats.subarray(i*s,(i+1)*s),remap[i]*s);
    newIds[k]=builder.AddFloatAttributeToMesh(mesh,enc[semantic[k]],count,s,compact);
    encoder.SetAttributeQuantization(enc[semantic[k]],quantization[semantic[k]]);
  }
  encoder.SetEncodingMethod(enc.MESH_EDGEBREAKER_ENCODING);encoder.SetSpeedOptions(5,5);
  const size=encoder.EncodeMeshToDracoBuffer(mesh,output);assert.ok(size>0);
  const bytes=Buffer.alloc(size);for(let i=0;i<size;i++)bytes[i]=output.GetValue(i);
  enc.destroy(output);enc.destroy(encoder);enc.destroy(mesh);enc.destroy(builder);
  const check=decode(bytes,newIds,accessorMap);
  assert.equal(check.indices.length,reduced.length);
  const countDecoded=check.values.POSITION.floats.length/3;
  for(const [k,i] of Object.entries(p.attributes)){
    const a=json.accessors[i];a.count=countDecoded;
    if(a.min||a.max)Object.assign(a,extent(check.values[k].floats,check.values[k].stride));
  }
  const oldBox={min,max}, newBox=extent(check.values.POSITION.floats,3);
  const scale=Math.max(...max.map((x,d)=>x-min[d]));
  for(const f of ['min','max'])for(let d=0;d<3;d++)assert.ok(Math.abs(oldBox[f][d]-newBox[f][d])<scale*.001, name+' bounds');
  json.accessors[p.indices].count=check.indices.length;
  json.accessors[p.indices].componentType=countDecoded>65535?5125:5123;
  delete json.accessors[p.indices].min;delete json.accessors[p.indices].max;
  ext.attributes=newIds;
  let offset=0;
  const parts=json.bufferViews.map((v,i)=>{
    const data=i===ext.bufferView?bytes:viewData(i);
    v.byteOffset=offset;v.byteLength=data.length;
    const part=padded(data);offset+=part.length;return part;
  });
  const binary=Buffer.concat(parts);json.buffers[0].byteLength=binary.length;
  const j=padded(Buffer.from(JSON.stringify(json)),32);
  const head=Buffer.alloc(20);head.writeUInt32LE(0x46546c67);head.writeUInt32LE(2,4);head.writeUInt32LE(28+j.length+binary.length,8);head.writeUInt32LE(j.length,12);head.writeUInt32LE(0x4e4f534a,16);
  const bh=Buffer.alloc(8);bh.writeUInt32LE(binary.length);bh.writeUInt32LE(0x004e4942,4);
  const result=Buffer.concat([head,j,bh,binary]);
  fs.writeFileSync(path.join(destination,name),result);
  console.log(name, indices.length/3,'→',reduced.length/3,'triangles; error',error.toFixed(5),'bytes',fs.statSync(path.join(source,name)).size,'→',result.length);
}
