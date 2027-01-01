export const QUALITY_MODES = ['auto','high','low'];
export const MIN_DPR = .75;
export function dprForDevice({deviceDpr=1,narrow=false,budget=2,mode='auto'}) {
 const ceiling=mode==='high'?2:mode==='low'?1:narrow?1.25:1.75;
 return Math.max(MIN_DPR,Math.min(deviceDpr,ceiling,budget));
}
export function reducedDpr(current){
 return Math.max(MIN_DPR,Math.floor((current-.01)*4)/4);
}
// Use observed frame intervals, including very slow frames. Three.js's delta
// can include an idle period on the first demand frame, which is ignored.
export function needsQualityReduction(frames){
 const elapsed=frames.reduce((a,b)=>a+b,0);
 if(frames.length>=3&&elapsed>=900&&frames.filter(n=>n>=220).length>=3)return true;
 if(frames.length<8||elapsed<500)return false;
 const sorted=[...frames].sort((a,b)=>a-b),mean=elapsed/frames.length,p90=sorted[Math.floor(sorted.length*.9)];
 return (mean>65&&p90>80)||(frames.length>=16&&mean>42&&p90>48);
}
export function cameraProgress(start,now,duration){
 return duration<=0?1:Math.max(0,Math.min(1,(now-start)/(duration*1000)));
}
