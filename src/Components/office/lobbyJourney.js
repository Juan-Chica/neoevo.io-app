// World units are metres. The path clears the desk and stops inside the doorway.
export const WELCOME=[-.10,0,-1.15];
export const WAYPOINTS=[WELCOME,[1.25,0,-1.15],[2.9,0,-1.15],[2.9,0,-3.4]];
const lengths=WAYPOINTS.slice(1).map((point,i)=>Math.hypot(...point.map((v,j)=>v-WAYPOINTS[i][j])));
export const WALK_DISTANCE=lengths.reduce((sum,n)=>sum+n,0);
export const WALK_SPEED=.9;
export const GUIDE_SECONDS=1.2;
export const JOURNEY_SECONDS=GUIDE_SECONDS+WALK_DISTANCE/WALK_SPEED+.35;
export function guidePose(seconds){
 const distance=Math.max(0,Math.min(WALK_DISTANCE,(seconds-GUIDE_SECONDS)*WALK_SPEED));
 let remaining=distance;
 for(let i=0;i<lengths.length;i++){
  if(remaining<=lengths[i]||i===lengths.length-1){
   const a=WAYPOINTS[i],b=WAYPOINTS[i+1],t=Math.min(1,remaining/lengths[i]);
   return {position:a.map((v,j)=>v+(b[j]-v)*t),yaw:seconds<GUIDE_SECONDS?0:Math.atan2(b[0]-a[0],b[2]-a[2]),walking:seconds>=GUIDE_SECONDS&&distance<WALK_DISTANCE,door:Math.max(0,Math.min(1,(seconds-.65)/1.05)),done:seconds>=JOURNEY_SECONDS};
  }
  remaining-=lengths[i];
 }
}
