import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { needsQualityReduction,MIN_DPR } from './renderQuality';
export default function AdaptiveQuality({moving,enabled,dpr,onReduce}) {
 const sample=useRef({last:0,frames:[],lastReduction:0});
 useFrame(()=>{
  const s=sample.current,now=performance.now();
  if(!enabled||!moving||dpr<=MIN_DPR||document.hidden){s.last=0;s.frames=[];return;}
  if(s.last&&now-s.lastReduction>800){
   const interval=now-s.last;
   if(interval>0)s.frames.push(interval);
   if(needsQualityReduction(s.frames)){
    s.lastReduction=now;s.frames=[];onReduce();
   }else if(s.frames.length>=24)s.frames.shift();
  }
  s.last=now;
 });
 return null;
}
