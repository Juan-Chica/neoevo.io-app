// Coordinates measured against the office furniture's GLB bounds.
// The central aisle is between the lounge table (x <= -1.31) and the desk (x >= .33).
export const EVO_OFFICE_START=[-.48,0,2.85];
const AISLE=[-.48,0,1.35];
const PARKING={
 overview:[-.48,0,-.25],
 left:[.62,0,1.35],
 center:[2.7,0,1.35],
 right:[4.33,0,1.35],
 phone:[4.33,0,1.35],
 showroom:[-3.8,0,1.65],
 shelf:[-1.30,0,-3.35],
 reception:[-.48,0,-2.8],
};
// Existing office furniture is larger than its lobby equivalents.
// EVO is 1.85 m at source scale; the oversized office monitor/chair reach ~3 m.
export const OFFICE_EVO_SCALE=1.8;
export const OFFICE_EVO_HEIGHT=1.85*OFFICE_EVO_SCALE;
export const OFFICE_GUIDE_SPEED=1.05;
const ARRIVAL_PAUSE=0.65;
export function officeGuideRoute(view){
 const destination=PARKING[view]||PARKING.overview;
 const points=[EVO_OFFICE_START,AISLE];
 if(view==='shelf')points.push([-.48,0,-3.35]);
 if(view==='showroom')points.push([-.48,0,1.65]);
 points.push(destination);
 return points.filter((point,i)=>i===0||point.some((n,j)=>n!==points[i-1][j]));
}
export function officeGuideDuration(view){
 const route=officeGuideRoute(view);
 return route.slice(1).reduce((total,point,i)=>total+Math.hypot(point[0]-route[i][0],point[2]-route[i][2]),0)/OFFICE_GUIDE_SPEED+ARRIVAL_PAUSE;
}
export function officeGuidePose(view,seconds){
 const route=officeGuideRoute(view);
 let remaining=Math.max(0,seconds)*OFFICE_GUIDE_SPEED;
 for(let i=1;i<route.length;i++){
  const a=route[i-1],b=route[i],length=Math.hypot(b[0]-a[0],b[2]-a[2]);
  if(remaining<length)return {position:a.map((n,j)=>n+(b[j]-n)*(remaining/length)),yaw:Math.atan2(b[0]-a[0],b[2]-a[2]),walking:true,done:false};
  remaining-=length;
 }
 return {position:route.at(-1),yaw:0,walking:false,done:seconds>=officeGuideDuration(view)};
}
